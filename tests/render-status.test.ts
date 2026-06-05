import {describe, expect, it} from 'vitest';
import {summarizeRenderJob} from '../src/lib/render-status';

describe('render status helpers', () => {
  it('summarizes an empty render state', () => {
    expect(summarizeRenderJob()).toMatchObject({
      label: 'No render planned',
      totalChunks: 0,
      readyToFinalize: false
    });
  });

  it('detects completed chunks that are ready to finalize', () => {
    const summary = summarizeRenderJob({
      id: 'job',
      projectId: 'project',
      status: 'chunks_completed',
      timelineVersion: 1,
      outputPath: null,
      log: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      chunks: [
        {
          id: 'chunk-1',
          renderJobId: 'job',
          index: 0,
          startFrame: 0,
          endFrame: 30,
          status: 'completed',
          outputPath: '/tmp/chunk-1.mp4',
          retryCount: 0,
          log: null,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]
    });

    expect(summary).toMatchObject({
      completedChunks: 1,
      totalChunks: 1,
      failedChunks: 0,
      readyToFinalize: true
    });
  });
});
