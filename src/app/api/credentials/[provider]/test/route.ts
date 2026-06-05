import {NextResponse} from 'next/server';
import {getProviderApiKey, type CredentialProvider} from '@/lib/credentials';
import {prisma} from '@/lib/db';
import {KieAdapter} from '@/lib/providers/kie';
import {PexelsAdapter} from '@/lib/providers/pexels';

type Context = {params: Promise<{provider: string}>};

export async function POST(_: Request, context: Context) {
  const {provider} = await context.params;

  if (provider !== 'kie' && provider !== 'pexels') {
    return NextResponse.json({error: 'Unknown provider'}, {status: 400});
  }

  const typedProvider = provider as CredentialProvider;
  const apiKey = await getProviderApiKey(typedProvider);
  const result =
    typedProvider === 'pexels'
      ? await new PexelsAdapter(apiKey).testConnection()
      : new KieAdapter(apiKey).testConnection();

  await prisma.apiCredential.updateMany({
    where: {provider: typedProvider},
    data: {
      status: result.status,
      lastTestedAt: new Date()
    }
  });

  return NextResponse.json(result);
}
