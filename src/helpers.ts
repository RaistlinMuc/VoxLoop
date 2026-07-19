// Ship-building helpers: connected rigging lines, stripes, gunports, sail shapes.
import { VOX } from './palette.js';
import { VoxelBuilder } from './dsl.js';

/**
 * Fully connected 3D line (Manhattan path between rounded points).
 * For shrouds, stays, yard lines.
 */
export function line3(
  b: VoxelBuilder,
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number,
  v: number,
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 1);
  let px = x0, py = y0, pz = z0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    const z = Math.round(z0 + (z1 - z0) * t);
    // Manhattan connector from last point (guarantees face contact)
    while (px !== x) { b.set(px, py, pz, v); px += Math.sign(x - px); }
    while (py !== y) { b.set(px, py, pz, v); py += Math.sign(y - py); }
    while (pz !== z) { b.set(px, py, pz, v); pz += Math.sign(z - pz); }
    b.set(px, py, pz, v);
  }
}

/**
 * Outside stripe: replaces the outermost voxel of a height row
 * (gold trim along the hull). Only where the side is exposed.
 */
export function edgeStripe(b: VoxelBuilder, x0: number, x1: number, y: number, mat: number): void {
  for (let x = x0; x <= x1; x++) {
    for (const dir of [-1, 1] as const) {
      for (let z = dir === -1 ? 0 : b.sz - 1; z >= 0 && z < b.sz; z -= dir) {
        if (b.get(x, y, z) !== VOX.EMPTY) {
          b.set(x, y, z, mat);
          break;
        }
      }
    }
  }
}

/** Cannon gunport: red frame outside, black cannon behind. */
export function gunport(b: VoxelBuilder, x: number, y: number, zEdge: number, zInnen: number): void {
  b.set(x, y, zEdge, VOX.PORT);
  b.set(x, y, zInnen, VOX.CANNON);
}

/**
 * Shrouds (rope ladders): slanted strands from masthead to the channels.
 * Creates 3 strands per side + channel platform.
 */
export function shrouds(
  b: VoxelBuilder,
  mastX: number, cz: number, yTop: number, yBottom: number, halfWidth: number,
): void {
  for (const dir of [-1, 1] as const) {
    const zSchan = cz + dir * (halfWidth + 1);
    b.box(mastX - 1, yBottom, zSchan, mastX + 1, yBottom, zSchan, VOX.PLANK);
    for (const dx of [-1, 0, 1]) {
      line3(b, mastX + dx, yTop, cz, mastX + dx, yBottom + 1, zSchan, VOX.MAST);
    }
  }
}

/** Crow's nest — leaves the mast column free. */
export function crowsNest(b: VoxelBuilder, mastX: number, cz: number, y: number): void {
  for (let x = mastX - 1; x <= mastX + 1; x++) {
    for (let z = cz - 1; z <= cz + 1; z++) {
      if (x === mastX && z === cz) continue;
      b.set(x, y, z, VOX.PLANK);
    }
  }
  b.set(mastX - 1, y + 1, cz - 1, VOX.RAIL);
  b.set(mastX + 1, y + 1, cz - 1, VOX.RAIL);
  b.set(mastX - 1, y + 1, cz + 1, VOX.RAIL);
  b.set(mastX + 1, y + 1, cz + 1, VOX.RAIL);
}

/**
 * Square sail: hangs below a yard (z-plane at mast x), with rounded lower
 * corners and a slight belly (middle rows shifted 1 voxel toward the bow).
 */
export function squareSail(
  b: VoxelBuilder,
  mastX: number, cz: number, yardY: number, halfW: number, sailH: number, bellyX = 0,
): void {
  b.box(mastX, yardY, cz - halfW, mastX, yardY, cz + halfW, VOX.MAST);
  for (let dy = 1; dy <= sailH; dy++) {
    const y = yardY - dy;
    const belly = dy > 1 && dy < sailH - 1 ? bellyX : 0;
    for (let iz = -halfW + 1; iz <= halfW - 1; iz++) {
      if (iz === 0 && belly === 0) continue; // keep mast column intact
      if (dy === sailH && Math.abs(iz) >= halfW - 2) continue;
      if (dy === sailH - 1 && Math.abs(iz) === halfW - 1) continue;
      b.set(mastX + belly, y, cz + iz, VOX.SAIL);
    }
  }
}

/** Staysail (triangle) between two points. Never overwrites MAST. */
export function jibSail(
  b: VoxelBuilder,
  topX: number, topY: number,
  lowX: number, lowY: number,
  clewX: number, clewY: number,
  cz: number,
): void {
  const steps = Math.max(Math.abs(topX - lowX), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(lowX + (topX - lowX) * t);
    const yTop = Math.round(lowY + (topY - lowY) * t);
    const yBot = Math.round(lowY + (clewY - lowY) * t);
    for (let y = yBot; y <= yTop - 1; y++) {
      if (b.get(x, y, cz) === VOX.MAST) continue;
      b.set(x, y, cz, VOX.SAIL);
    }
  }
}

/** Window row with gold frame (stern gallery). */
export function windowRow(
  b: VoxelBuilder, x: number, y: number, z0: number, z1: number,
): void {
  b.box(x, y - 1, z0, x, y - 1, z1, VOX.TRIM);
  b.box(x, y + 1, z0, x, y + 1, z1, VOX.TRIM);
  for (let z = z0; z <= z1; z++) {
    b.set(x, y, z, (z - z0) % 2 === 0 ? VOX.WINDOW : VOX.CABIN);
  }
}
