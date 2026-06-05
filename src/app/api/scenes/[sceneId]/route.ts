import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {sceneUpdateSchema} from '@/lib/schemas';

type Context = {params: Promise<{sceneId: string}>};

export async function PATCH(request: Request, context: Context) {
  const {sceneId} = await context.params;
  const input = sceneUpdateSchema.parse(await request.json());
  const scene = await prisma.scene.update({
    where: {id: sceneId},
    data: input
  });

  await prisma.project.update({
    where: {id: scene.projectId},
    data: {timelineVersion: {increment: 1}}
  });

  return NextResponse.json({scene});
}
