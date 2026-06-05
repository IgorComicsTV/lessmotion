import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {concatenateChunks} from '@/lib/render';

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

  const missing = renderJob.chunks.filter((chunk) => chunk.status !== 'completed' || !chunk.outputPath);
  if (missing.length > 0) {
    return NextResponse.json({error: `${missing.length} chunks are not completed yet`}, {status: 409});
  }

  const outputPath = await concatenateChunks(
    renderJob.projectId,
    renderJob.chunks.map((chunk) => chunk.outputPath as string)
  );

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
