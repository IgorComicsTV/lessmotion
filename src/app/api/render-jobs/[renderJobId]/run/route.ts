import {NextResponse} from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import {prisma} from '@/lib/db';
import {projectRenderDir} from '@/lib/files';
import {concatenateChunks, renderChunk} from '@/lib/render';
import type {TimelineManifest} from '@/lib/timeline';

type Context = {params: Promise<{renderJobId: string}>};

export async function POST(_: Request, context: Context) {
  const {renderJobId} = await context.params;
  const renderJob = await prisma.renderJob.findUniqueOrThrow({
    where: {id: renderJobId},
    include: {
      chunks: {orderBy: {index: 'asc'}},
      project: true
    }
  });

  await prisma.renderJob.update({
    where: {id: renderJobId},
    data: {status: 'rendering'}
  });

  const manifestPath = path.join(projectRenderDir(renderJob.projectId), 'timeline.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')) as TimelineManifest;
  const outputPaths: string[] = [];

  for (const chunk of renderJob.chunks) {
    if (chunk.status === 'completed' && chunk.outputPath) {
      outputPaths.push(chunk.outputPath);
      continue;
    }

    await prisma.renderChunk.update({
      where: {id: chunk.id},
      data: {status: 'rendering'}
    });

    try {
      const outputPath = await renderChunk(renderJob.projectId, manifest, {
        index: chunk.index,
        startFrame: chunk.startFrame,
        endFrame: chunk.endFrame,
        durationFrames: chunk.endFrame - chunk.startFrame
      });

      await prisma.renderChunk.update({
        where: {id: chunk.id},
        data: {status: 'completed', outputPath}
      });
      outputPaths.push(outputPath);
    } catch (error) {
      await prisma.renderChunk.update({
        where: {id: chunk.id},
        data: {
          status: 'failed',
          retryCount: {increment: 1},
          log: error instanceof Error ? error.message : String(error)
        }
      });
      await prisma.renderJob.update({
        where: {id: renderJobId},
        data: {status: 'failed', log: error instanceof Error ? error.message : String(error)}
      });
      throw error;
    }
  }

  const outputPath = await concatenateChunks(renderJob.projectId, outputPaths);
  await prisma.renderJob.update({
    where: {id: renderJobId},
    data: {status: 'completed', outputPath}
  });
  await prisma.project.update({
    where: {id: renderJob.projectId},
    data: {status: 'rendered'}
  });

  return NextResponse.json({ok: true, outputPath});
}
