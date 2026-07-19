// GIF encoding: PNG frames -> animated GIF, pure JS (no ffmpeg needed).
// Quantizes to a uniform 6x6x6 RGB cube (216 colors) — perfect for flat voxel colors.
import { readFile, writeFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { GifWriter } from 'omggif';

const LEVELS = 6;
const STEP = 255 / (LEVELS - 1);

// Build the 6x6x6 palette as 24-bit ints (padded to 256, omggif needs power of 2)
const PAL: number[] = new Array(256).fill(0);
let p = 0;
for (let r = 0; r < LEVELS; r++) {
  for (let g = 0; g < LEVELS; g++) {
    for (let b = 0; b < LEVELS; b++) {
      PAL[p++] = (Math.round(r * STEP) << 16) | (Math.round(g * STEP) << 8) | Math.round(b * STEP);
    }
  }
}

export async function encodeGif(
  framePaths: string[],
  outPath: string,
  fps = 12,
): Promise<void> {
  const first = PNG.sync.read(await readFile(framePaths[0]));
  const { width, height } = first;
  const outBuf = Buffer.alloc(width * height * 8);
  const gif = new GifWriter(outBuf, width, height, { loop: 0 });
  const delayCs = Math.round(100 / fps);

  for (const path of framePaths) {
    const png = PNG.sync.read(await readFile(path));
    const idx = new Uint8Array(width * height);
    const d = png.data;
    for (let i = 0, k = 0; i < d.length; i += 4, k++) {
      const r = Math.min(LEVELS - 1, Math.floor((d[i] * LEVELS) / 256));
      const g = Math.min(LEVELS - 1, Math.floor((d[i + 1] * LEVELS) / 256));
      const b = Math.min(LEVELS - 1, Math.floor((d[i + 2] * LEVELS) / 256));
      idx[k] = r * 36 + g * 6 + b;
    }
    gif.addFrame(0, 0, width, height, idx, { palette: PAL, delay: delayCs });
  }
  const pos = gif.end();
  await writeFile(outPath, outBuf.subarray(0, pos));
}
