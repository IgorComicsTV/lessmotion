import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {createRenderPlan} from '@/lib/render';
import {buildTimelineManifest} from '@/lib/timeline';
import {HEIGHT, WIDTH} from '@/lib/video';

type Context = {params: Promise<{projectId: string}>};

export async function POST(_: Request, context: Context) {
  const {projectId} = await context.params;
  const project = await prisma.project.findUniqueOrThrow({
    where: {id: projectId},
    include: {
      scenes: {orderBy: {order: 'asc'}},
      assets: true
    }
  });

  const manifest = buildTimelineManifest(
    project.scenes.map((scene) => ({
      ...scene,
      asset: project.assets.find((asset) => asset.id === scene.selectedAssetId) ?? null
    })),
    {width: WIDTH, height: HEIGHT}
  );

  const chunks = await createRenderPlan(projectId, manifest);
  const renderJob = await prisma.renderJob.create({
    data: {
      projectId,
      status: 'planned',
      timelineVersion: project.timelineVersion,
      chunks: {
        create: chunks.map((chunk) => ({
          index: chunk.index,
          startFrame: chunk.startFrame,
          endFrame: chunk.endFrame
        }))
      }
    },
    include: {chunks: true}
  });

  await prisma.project.update({
    where: {id: projectId},
    data: {status: 'render_planned'}
  });

  return NextResponse.json({renderJob});
}
