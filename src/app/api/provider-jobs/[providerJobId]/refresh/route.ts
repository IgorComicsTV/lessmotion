import {NextResponse} from 'next/server';
import {getProviderApiKey} from '@/lib/credentials';
import {prisma} from '@/lib/db';
import {KieAdapter} from '@/lib/providers/kie';

type Context = {params: Promise<{providerJobId: string}>};

export async function POST(_: Request, context: Context) {
  const {providerJobId} = await context.params;
  const providerJob = await prisma.providerJob.findUniqueOrThrow({
    where: {id: providerJobId}
  });

  if (providerJob.provider !== 'kie' || !providerJob.externalId) {
    return NextResponse.json({error: 'Provider job is not a refreshable Kie task'}, {status: 400});
  }

  const adapter = new KieAdapter(await getProviderApiKey('kie'));
  const task = await adapter.getTaskDetails(providerJob.externalId);

  const updated = await prisma.providerJob.update({
    where: {id: providerJobId},
    data: {
      status: task.status,
      responseJson: JSON.stringify(task.raw),
      error: task.status === 'failed' ? JSON.stringify(task.raw) : null
    }
  });

  return NextResponse.json({providerJob: updated, output: task.output});
}
