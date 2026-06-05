import {prisma} from './db';

export type CredentialProvider = 'kie' | 'pexels';

export function maskApiKey(apiKey: string) {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 8) {
    return `${trimmed.slice(0, 2)}••••`;
  }

  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export function selectProviderApiKey(storedKey?: string | null, fallbackKey?: string) {
  return storedKey?.trim() ? storedKey : fallbackKey;
}

export async function saveApiCredential(provider: CredentialProvider, apiKey: string) {
  const cleanKey = apiKey.trim();

  return prisma.apiCredential.upsert({
    where: {provider},
    create: {
      provider,
      apiKey: cleanKey,
      maskedLabel: maskApiKey(cleanKey),
      status: 'saved'
    },
    update: {
      apiKey: cleanKey,
      maskedLabel: maskApiKey(cleanKey),
      status: 'saved'
    }
  });
}

export async function getProviderApiKey(provider: CredentialProvider) {
  const credential = await prisma.apiCredential.findUnique({
    where: {provider}
  });

  return selectProviderApiKey(
    credential?.apiKey,
    provider === 'kie' ? process.env.KIE_API_KEY : process.env.PEXELS_API_KEY
  );
}

export async function listCredentialSummaries() {
  const credentials = await prisma.apiCredential.findMany({
    orderBy: {provider: 'asc'}
  });

  return credentials.map((credential) => ({
    provider: credential.provider,
    status: credential.status,
    maskedLabel: credential.maskedLabel,
    lastTestedAt: credential.lastTestedAt?.toISOString() ?? null
  }));
}
