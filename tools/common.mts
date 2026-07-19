// Shared tool helpers: tiny static server + model JSON writer.
import { createServer, Server } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ModelDef, validateModel, ValidationContext } from '../src/index.js';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const MIME: Record<string, string> = {
  '.html': 'text/html',
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.css': 'text/css',
};

export function startStaticServer(port: number): Server {
  return createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = resolve(repoRoot, '.' + path);
      if (!file.startsWith(repoRoot)) { res.writeHead(403); res.end(); return; }
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  }).listen(port);
}

/** Writes a model as JSON for the viewer (base64 grid + meta). */
export async function writeModelJson(
  name: string,
  model: ModelDef,
  meta: (ValidationContext & { voxelSize?: number }) | undefined,
  problems: string[],
): Promise<void> {
  const dir = resolve(repoRoot, 'tools/.tmp');
  await mkdir(dir, { recursive: true });
  const payload = {
    name: model.name,
    sx: model.sx, sy: model.sy, sz: model.sz,
    grid: Buffer.from(model.grid).toString('base64'),
    voxelSize: meta?.voxelSize ?? 1,
    deckY: meta?.deckY,
    waterlineY: meta?.waterlineY,
    anchors: model.anchors,
    masts: model.masts,
    problems,
  };
  await writeFile(resolve(dir, `${name}.json`), JSON.stringify(payload));
}

export interface PreparedModel {
  model: ModelDef;
  problems: string[];
}

/** Builds + validates a model; returns null if validation failed (problems printed). */
export function prepareModel(
  name: string,
  build: () => ModelDef,
  meta: ValidationContext | undefined,
): PreparedModel {
  const model = build();
  const problems = validateModel(model, meta ?? {});
  return { model, problems };
}
