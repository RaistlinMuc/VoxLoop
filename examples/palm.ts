// Example: Palm tree — non-ship model (shows the DSL beyond hulls).
import { VOX, VoxelBuilder, ModelDef } from '../src/index.js';

export function buildPalm(): ModelDef {
  const b = new VoxelBuilder(9, 14, 9);
  const cz = 4;
  // Trunk with a slight lean (every step face-connected)
  b.column(cz, cz, 0, 8, VOX.TRUNK);
  b.set(cz + 1, 8, cz, VOX.TRUNK);
  b.set(cz + 1, 9, cz, VOX.TRUNK);
  b.set(cz + 2, 9, cz, VOX.TRUNK);
  b.set(cz + 2, 10, cz, VOX.TRUNK);
  // Crown hub
  const tx = cz + 2;
  const ty = 11;
  b.set(tx, ty, cz, VOX.LEAVES);
  b.set(tx, ty + 1, cz, VOX.LEAVES);
  // Fronds: each step stays face-connected (out -> down -> out)
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    b.set(tx + dx, ty, cz + dz, VOX.LEAVES);
    b.set(tx + dx * 2, ty, cz + dz * 2, VOX.LEAVES);
    b.set(tx + dx * 2, ty - 1, cz + dz * 2, VOX.LEAVES);
    b.set(tx + dx * 3, ty - 1, cz + dz * 3, VOX.LEAVES);
    b.set(tx + dx * 3, ty - 2, cz + dz * 3, VOX.LEAVES);
  }
  // Diagonal fronds (L-thickened so every step stays face-connected)
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    b.set(tx + dx, ty - 1, cz + dz, VOX.LEAVES);
    b.set(tx + dx * 2, ty - 1, cz + dz, VOX.LEAVES);
    b.set(tx + dx, ty - 1, cz + dz * 2, VOX.LEAVES);
    b.set(tx + dx * 2, ty - 1, cz + dz * 2, VOX.LEAVES);
    b.set(tx + dx * 2, ty - 2, cz + dz * 2, VOX.LEAVES);
  }
  // Coconuts (attached to the crown)
  b.set(tx - 1, ty - 1, cz, VOX.CRATE);
  b.set(tx + 1, ty - 1, cz, VOX.CRATE);
  return b.build('palm');
}
