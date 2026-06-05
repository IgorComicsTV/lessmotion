import {execFile} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import {chunkDurationSeconds} from './config';
import {HEIGHT, WIDTH} from './video';
import {ensureRuntimeDirs, projectRenderDir, writeJson} from './files';
import {planRenderChunks, sliceManifestForChunk, type RenderChunkPlan, type TimelineManifest} from './timeline';

const execFileAsync = promisify(execFile);

export async function createRenderPlan(projectId: string, manifest: TimelineManifest) {
  await ensureRuntimeDirs();
  const renderDir = projectRenderDir(projectId);
  await fs.mkdir(renderDir, {recursive: true});
  await writeJson(path.join(renderDir, 'timeline.json'), manifest);

  return planRenderChunks(manifest.totalFrames, manifest.fps, chunkDurationSeconds);
}

export async function renderChunk(projectId: string, manifest: TimelineManifest, chunk: RenderChunkPlan) {
  const renderDir = projectRenderDir(projectId);
  const chunkManifest = sliceManifestForChunk(manifest, chunk);
  const propsPath = path.join(renderDir, `chunk-${chunk.index + 1}.props.json`);
  const outputPath = path.join(renderDir, `chunk-${chunk.index + 1}.mp4`);

  await writeJson(propsPath, {manifest: chunkManifest});
  await execFileAsync('npx', [
    'remotion',
    'render',
    'remotion/index.ts',
    'LessMotion',
    outputPath,
    '--props',
    propsPath,
    '--codec',
    'h264'
  ]);

  return outputPath;
}

export async function concatenateChunks(projectId: string, chunkPaths: string[]) {
  const renderDir = projectRenderDir(projectId);
  const listPath = path.join(renderDir, 'chunks.txt');
  const outputPath = path.join(renderDir, 'final.mp4');
  const list = chunkPaths.map((chunkPath) => `file '${chunkPath.replaceAll("'", "'\\''")}'`).join('\n');
  await fs.writeFile(listPath, list);
  await execFileAsync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputPath]);
  return outputPath;
}

export function defaultVideoSettings() {
  return {
    width: WIDTH,
    height: HEIGHT,
    fps: 30
  };
}
