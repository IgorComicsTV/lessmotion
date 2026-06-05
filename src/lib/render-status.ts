import type {RenderChunk, RenderJob} from '@prisma/client';

export type RenderJobWithChunks = RenderJob & {
  chunks: RenderChunk[];
};

export function summarizeRenderJob(job?: RenderJobWithChunks) {
  if (!job) {
    return {
      label: 'No render planned',
      totalChunks: 0,
      completedChunks: 0,
      failedChunks: 0,
      readyToFinalize: false,
      outputPath: null as string | null
    };
  }

  const totalChunks = job.chunks.length;
  const completedChunks = job.chunks.filter((chunk) => chunk.status === 'completed').length;
  const failedChunks = job.chunks.filter((chunk) => chunk.status === 'failed').length;
  const readyToFinalize = totalChunks > 0 && completedChunks === totalChunks && job.status !== 'completed';

  return {
    label: job.status,
    totalChunks,
    completedChunks,
    failedChunks,
    readyToFinalize,
    outputPath: job.outputPath
  };
}
