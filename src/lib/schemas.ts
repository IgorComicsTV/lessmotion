import {z} from 'zod';

export const projectCreateSchema = z.object({
  title: z.string().min(2).max(120),
  theme: z.string().min(4).max(500),
  targetDuration: z.coerce.number().int().min(60).max(4 * 60 * 60),
  tone: z.string().min(2).max(80).default('calm documentary'),
  language: z.string().min(2).max(40).default('Portuguese'),
  visualStyle: z.string().min(2).max(160).default('cinematic nature and slow editorial imagery'),
  notes: z.string().max(1000).optional().default('')
});

export const projectUpdateSchema = z.object({
  title: z.string().min(2).max(120).optional(),
  theme: z.string().min(4).max(500).optional(),
  targetDuration: z.coerce.number().int().min(60).max(4 * 60 * 60).optional(),
  tone: z.string().min(2).max(80).optional(),
  language: z.string().min(2).max(40).optional(),
  visualStyle: z.string().min(2).max(160).optional(),
  notes: z.string().max(1000).nullable().optional()
});

export const sceneUpdateSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  narration: z.string().min(1).max(5000).optional(),
  durationSec: z.coerce.number().int().min(5).max(900).optional(),
  visualQuery: z.string().min(1).max(300).optional(),
  imagePrompt: z.string().max(1000).nullable().optional(),
  status: z.enum(['draft', 'approved']).optional(),
  selectedAssetId: z.string().nullable().optional()
});

export const pexelsSearchSchema = z.object({
  query: z.string().min(1).max(160),
  type: z.enum(['photo', 'video']).default('video'),
  perPage: z.coerce.number().int().min(1).max(40).default(12)
});

export const credentialSaveSchema = z.object({
  provider: z.enum(['kie', 'pexels']),
  apiKey: z.string().min(4).max(500)
});
