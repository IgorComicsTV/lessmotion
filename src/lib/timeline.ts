import {FPS} from './video';

export type SceneInput = {
  id: string;
  order: number;
  title: string;
  narration: string;
  durationSec: number;
  visualQuery: string;
  selectedAssetId?: string | null;
  asset?: TimelineAsset | null;
};

export type TimelineAsset = {
  id: string;
  type: string;
  localPath?: string | null;
  sourceUrl?: string | null;
  credit?: string | null;
  author?: string | null;
};

export type TimelineScene = SceneInput & {
  startFrame: number;
  durationFrames: number;
  endFrame: number;
};

export type TimelineManifest = {
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  totalDurationSec: number;
  scenes: TimelineScene[];
  attributions: string[];
};

export type RenderChunkPlan = {
  index: number;
  startFrame: number;
  endFrame: number;
  durationFrames: number;
};

export function buildTimelineManifest(
  scenes: SceneInput[],
  options: {width: number; height: number; fps?: number}
): TimelineManifest {
  const fps = options.fps ?? FPS;
  let cursor = 0;
  const ordered = [...scenes].sort((a, b) => a.order - b.order);

  const timelineScenes = ordered.map((scene) => {
    const durationFrames = Math.max(1, Math.round(scene.durationSec * fps));
    const startFrame = cursor;
    const endFrame = startFrame + durationFrames;
    cursor = endFrame;

    return {
      ...scene,
      startFrame,
      durationFrames,
      endFrame
    };
  });

  const attributions = Array.from(
    new Set(
      timelineScenes
        .map((scene) => scene.asset?.credit)
        .filter((credit): credit is string => Boolean(credit))
    )
  );

  return {
    fps,
    width: options.width,
    height: options.height,
    totalFrames: cursor,
    totalDurationSec: Math.round(cursor / fps),
    scenes: timelineScenes,
    attributions
  };
}

export function planRenderChunks(
  totalFrames: number,
  fps: number,
  chunkDurationSeconds: number
): RenderChunkPlan[] {
  const chunkFrames = Math.max(fps, Math.round(chunkDurationSeconds * fps));
  const chunks: RenderChunkPlan[] = [];

  for (let startFrame = 0, index = 0; startFrame < totalFrames; startFrame += chunkFrames, index += 1) {
    const endFrame = Math.min(totalFrames, startFrame + chunkFrames);
    chunks.push({
      index,
      startFrame,
      endFrame,
      durationFrames: endFrame - startFrame
    });
  }

  return chunks;
}

export function sliceManifestForChunk(
  manifest: TimelineManifest,
  chunk: RenderChunkPlan
): TimelineManifest {
  const scenes = manifest.scenes
    .filter((scene) => scene.endFrame > chunk.startFrame && scene.startFrame < chunk.endFrame)
    .map((scene) => ({
      ...scene,
      startFrame: Math.max(0, scene.startFrame - chunk.startFrame),
      endFrame: Math.min(chunk.durationFrames, scene.endFrame - chunk.startFrame)
    }));

  return {
    ...manifest,
    totalFrames: chunk.durationFrames,
    totalDurationSec: Math.round(chunk.durationFrames / manifest.fps),
    scenes
  };
}
