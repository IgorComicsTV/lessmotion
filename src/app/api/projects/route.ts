import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {projectCreateSchema} from '@/lib/schemas';
import {buildMockScenes} from '@/lib/mock';

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: {createdAt: 'desc'},
    include: {
      scenes: {orderBy: {order: 'asc'}},
      assets: {orderBy: {createdAt: 'desc'}},
      renderJobs: {
        orderBy: {createdAt: 'desc'},
        include: {chunks: {orderBy: {index: 'asc'}}}
      }
    }
  });

  return NextResponse.json({projects});
}

export async function POST(request: Request) {
  const input = projectCreateSchema.parse(await request.json());
  const project = await prisma.project.create({
    data: input
  });

  const scenes = buildMockScenes(project);
  await prisma.scene.createMany({
    data: scenes.map((scene) => ({
      ...scene,
      projectId: project.id
    }))
  });

  return NextResponse.json({project}, {status: 201});
}
