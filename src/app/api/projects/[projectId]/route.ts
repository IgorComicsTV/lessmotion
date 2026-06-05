import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {projectUpdateSchema} from '@/lib/schemas';

type Context = {params: Promise<{projectId: string}>};

export async function PATCH(request: Request, context: Context) {
  const {projectId} = await context.params;
  const input = projectUpdateSchema.parse(await request.json());
  const project = await prisma.project.update({
    where: {id: projectId},
    data: {
      ...input,
      timelineVersion: input.targetDuration ? {increment: 1} : undefined
    }
  });

  return NextResponse.json({project});
}
