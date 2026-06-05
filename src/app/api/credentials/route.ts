import {NextResponse} from 'next/server';
import {listCredentialSummaries, saveApiCredential} from '@/lib/credentials';
import {credentialSaveSchema} from '@/lib/schemas';

export async function GET() {
  const credentials = await listCredentialSummaries();
  return NextResponse.json({credentials});
}

export async function POST(request: Request) {
  const input = credentialSaveSchema.parse(await request.json());
  const credential = await saveApiCredential(input.provider, input.apiKey);

  return NextResponse.json({
    credential: {
      provider: credential.provider,
      status: credential.status,
      maskedLabel: credential.maskedLabel,
      lastTestedAt: credential.lastTestedAt
    }
  });
}
