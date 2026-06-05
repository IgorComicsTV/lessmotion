import path from 'node:path';

const root = process.cwd();

export const paths = {
  assets: path.resolve(root, process.env.ASSETS_DIR ?? 'assets'),
  renders: path.resolve(root, process.env.RENDERS_DIR ?? 'renders'),
  tmp: path.resolve(root, process.env.TMP_DIR ?? 'tmp')
};

export const chunkDurationSeconds = Number.parseInt(
  process.env.CHUNK_DURATION_SECONDS ?? '180',
  10
);
