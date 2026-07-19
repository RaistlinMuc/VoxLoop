// Example: Tavern house — walls, pyramid roof, door, windows, sign.
import { VOX, VoxelBuilder, ModelDef } from '../src/index.js';

export function buildTavern(): ModelDef {
  const b = new VoxelBuilder(10, 10, 9);
  const baseY = 0;
  const w = 10, d = 8, h = 5;

  // Floor + walls
  for (let x = 0; x < w; x++) {
    for (let z = 0; z < d; z++) {
      b.set(x, baseY, z, VOX.PLANK);
      const edge = x === 0 || z === 0 || x === w - 1 || z === d - 1;
      if (!edge) continue;
      for (let y = 1; y <= h; y++) {
        // Door gap (front center)
        if (z === d - 1 && x === Math.floor(w / 2) && y <= 2) {
          if (y === 1) b.set(x, baseY + y, z, VOX.DOOR);
          continue;
        }
        // Windows on sides
        if (y === 2 && (x === 0 || x === w - 1) && (z === 2 || z === 5)) {
          b.set(x, baseY + y, z, VOX.WINDOW);
          continue;
        }
        b.set(x, baseY + y, z, VOX.WALL);
      }
    }
  }
  // Pyramid roof (solid layers — hollow rings would float)
  let inset = 0;
  let rw = w, rd = d;
  let ry = baseY + h + 1;
  while (rw > 0 && rd > 0) {
    b.box(inset, ry, inset, inset + rw - 1, ry, inset + rd - 1, VOX.ROOF);
    inset++;
    rw -= 2; rd -= 2; ry++;
  }
  // Tavern sign (banner + barrel)
  b.set(Math.floor(w / 2), baseY + 3, d, VOX.BANNER);
  b.set(Math.floor(w / 2), baseY + 2, d, VOX.CRATE);
  b.anchor('door', Math.floor(w / 2), baseY + 1, d - 1);
  return b.build('tavern');
}
