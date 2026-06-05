import {describe, expect, it} from 'vitest';
import {buildTimelineManifest, planRenderChunks, sliceManifestForChunk} from '../src/lib/timeline';

const scenes = [
  {
    id: 'a',
    order: 1,
    title: 'Second',
    narration: 'Second scene',
    durationSec: 10,
    visualQuery: 'mountain',
    asset: {
      id: 'asset-a',
      type: 'video',
      credit: 'Video by Test on Pexels'
    }
  },
  {
    id: 'b',
    order: 0,
    title: 'First',
    narration: 'First scene',
    durationSec: 20,
    visualQuery: 'forest'
  }
];

describe('timeline manifest', () => {
  it('orders scenes and calculates deterministic frame ranges', () => {
    const manifest = buildTimelineManifest(scenes, {width: 1920, height: 1080, fps: 30});

    expect(manifest.totalFrames).toBe(900);
    expect(manifest.scenes.map((scene) => scene.id)).toEqual(['b', 'a']);
    expect(manifest.scenes[0]).toMatchObject({startFrame: 0, endFrame: 600});
    expect(manifest.scenes[1]).toMatchObject({startFrame: 600, endFrame: 900});
    expect(manifest.attributions).toEqual(['Video by Test on Pexels']);
  });
});

describe('render chunks', () => {
  it('splits long videos into bounded chunks', () => {
    const chunks = planRenderChunks(1500, 30, 20);

    expect(chunks).toEqual([
      {index: 0, startFrame: 0, endFrame: 600, durationFrames: 600},
      {index: 1, startFrame: 600, endFrame: 1200, durationFrames: 600},
      {index: 2, startFrame: 1200, endFrame: 1500, durationFrames: 300}
    ]);
  });

  it('slices a manifest into chunk-local scene timing', () => {
    const manifest = buildTimelineManifest(scenes, {width: 1920, height: 1080, fps: 30});
    const chunk = {index: 0, startFrame: 450, endFrame: 750, durationFrames: 300};
    const sliced = sliceManifestForChunk(manifest, chunk);

    expect(sliced.totalFrames).toBe(300);
    expect(sliced.scenes.map((scene) => scene.id)).toEqual(['b', 'a']);
    expect(sliced.scenes[0]).toMatchObject({startFrame: 0, endFrame: 150});
    expect(sliced.scenes[1]).toMatchObject({startFrame: 150, endFrame: 300});
  });
});
