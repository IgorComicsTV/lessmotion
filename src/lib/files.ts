import fs from 'node:fs/promises';
import path from 'node:path';
import {paths} from './config';

export async function ensureRuntimeDirs() {
  await Promise.all([
    fs.mkdir(paths.assets, {recursive: true}),
    fs.mkdir(paths.renders, {recursive: true}),
    fs.mkdir(paths.tmp, {recursive: true})
  ]);
}

export function projectAssetDir(projectId: string) {
  return path.join(paths.assets, projectId);
}

export function projectRenderDir(projectId: string) {
  return path.join(paths.renders, projectId);
}

export async function writeJson(filePath: string, value: unknown) {
  await fs.mkdir(path.dirname(filePath), {recursive: true});
  await fs.writeFile(filePath, JSON.stringify(value, null, 2));
}

export async function downloadToFile(url: string, filePath: string) {
  await fs.mkdir(path.dirname(filePath), {recursive: true});
  const response = await fetch(url);

  if (!response.ok || !response.body) {
    throw new Error(`Failed to download ${url}: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  await fs.writeFile(filePath, Buffer.from(arrayBuffer));
}
