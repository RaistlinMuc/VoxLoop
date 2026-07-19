// Automated quality gates for voxel models.
// These are the heart of the agent loop: the agent gets exact coordinates
// of problems and self-corrects before a human ever looks.

import { VOX } from './palette.js';
import { ModelDef, Vec3i } from './dsl.js';

/** Connectivity check: every occupied voxel must be connected (6-neighborhood). */
export function countFloatingVoxels(sx: number, sy: number, sz: number, grid: Uint8Array): number {
  const idx = (x: number, y: number, z: number): number => x + sx * (y + sy * z);
  let firstSolid = -1;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== VOX.EMPTY) { firstSolid = i; break; }
  }
  if (firstSolid < 0) return 0;

  const reached = new Uint8Array(grid.length);
  const stack = [firstSolid];
  reached[firstSolid] = 1;
  while (stack.length > 0) {
    const i = stack.pop()!;
    const x = i % sx;
    const y = Math.floor(i / sx) % sy;
    const z = Math.floor(i / (sx * sy));
    const nb = [
      [x + 1, y, z], [x - 1, y, z], [x, y + 1, z],
      [x, y - 1, z], [x, y, z + 1], [x, y, z - 1],
    ];
    for (const [nx, ny, nz] of nb) {
      if (nx < 0 || ny < 0 || nz < 0 || nx >= sx || ny >= sy || nz >= sz) continue;
      const ni = nx + sx * (ny + sy * nz);
      if (!reached[ni] && grid[ni] !== VOX.EMPTY) {
        reached[ni] = 1;
        stack.push(ni);
      }
    }
  }

  let floating = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== VOX.EMPTY && !reached[i]) floating++;
  }
  return floating;
}

export interface LeakResult {
  leak: boolean;
  wetCells: number;   // flooded interior cells
  pierces: Vec3i[];   // leak points (empty cells reachable from both floods, touching hull)
  noInterior: boolean;
}

const HULL_MATS: Set<number> = new Set([
  VOX.HULL, VOX.HULL_DARK, VOX.CABIN, VOX.TRIM, VOX.DECK, VOX.RAIL, VOX.PLANK, VOX.PORT,
]);

function flood(sx: number, sy: number, sz: number, grid: Uint8Array, starts: number[]): Uint8Array {
  const seen = new Uint8Array(grid.length);
  const stack: number[] = [];
  for (const s of starts) {
    if (s >= 0 && s < grid.length && grid[s] === VOX.EMPTY && !seen[s]) {
      seen[s] = 1;
      stack.push(s);
    }
  }
  while (stack.length > 0) {
    const i = stack.pop()!;
    const x = i % sx;
    const y = Math.floor(i / sx) % sy;
    const z = Math.floor(i / (sx * sy));
    const nb = [
      [x + 1, y, z], [x - 1, y, z], [x, y + 1, z],
      [x, y - 1, z], [x, y, z + 1], [x, y, z - 1],
    ];
    for (const [nx, ny, nz] of nb) {
      if (nx < 0 || ny < 0 || nz < 0 || nx >= sx || ny >= sy || nz >= sz) continue;
      const ni = nx + sx * (ny + sy * nz);
      if (!seen[ni] && grid[ni] === VOX.EMPTY) {
        seen[ni] = 1;
        stack.push(ni);
      }
    }
  }
  return seen;
}

/**
 * Watertightness test ("Minecraft water test"): flood from the outside ocean
 * (grid boundary) AND from the bilge (below deck center). Empty cells reached
 * by BOTH floods that touch hull material are the holes in the hull.
 * Returns exact coordinates so agents can patch and re-run.
 */
export function findLeaks(model: ModelDef, deckY: number, bilgeHint?: Vec3i): LeakResult {
  const { sx, sy, sz, grid } = model;
  const cz = Math.floor(sz / 2);
  const idx = (x: number, y: number, z: number): number => x + sx * (y + sy * z);
  const at = (x: number, y: number, z: number): number =>
    x >= 0 && y >= 0 && z >= 0 && x < sx && y < sy && z < sz ? grid[idx(x, y, z)] : -1;

  // Bilge seed: empty cell below deck near the center (or explicit hint)
  let bilge = -1;
  if (bilgeHint && at(bilgeHint.x, bilgeHint.y, bilgeHint.z) === VOX.EMPTY) {
    bilge = idx(bilgeHint.x, bilgeHint.y, bilgeHint.z);
  } else {
    const cx = Math.floor(sx / 2);
    outer:
    for (let dy = 0; dy <= 2; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const y = deckY - 1 - dy;
          if (y < 0) break;
          if (at(cx + dx, y, cz + dz) === VOX.EMPTY) { bilge = idx(cx + dx, y, cz + dz); break outer; }
        }
      }
    }
  }
  if (bilge < 0) {
    return { leak: false, wetCells: 0, pierces: [], noInterior: true };
  }

  // Flood A: ocean (all empty boundary cells)
  const starts: number[] = [];
  for (let x = 0; x < sx; x++) {
    for (let y = 0; y < sy; y++) {
      for (let z = 0; z < sz; z++) {
        if (x === 0 || y === 0 || z === 0 || x === sx - 1 || y === sy - 1 || z === sz - 1) {
          if (grid[idx(x, y, z)] === VOX.EMPTY) starts.push(idx(x, y, z));
        }
      }
    }
  }
  const flutA = flood(sx, sy, sz, grid, starts);
  const flutB = flood(sx, sy, sz, grid, [bilge]);

  if (!flutA[bilge]) return { leak: false, wetCells: 0, pierces: [], noInterior: false };

  const pierces: Vec3i[] = [];
  let wetCells = 0;
  for (let z = 0; z < sz; z++) {
    for (let y = 0; y < sy; y++) {
      for (let x = 0; x < sx; x++) {
        const i = idx(x, y, z);
        if (!flutB[i]) continue;
        wetCells++;
        if (!flutA[i]) continue;
        const nb = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
        for (const [dx, dy, dz] of nb) {
          const v = at(x + dx, y + dy, z + dz);
          if (v >= 0 && HULL_MATS.has(v)) {
            pierces.push({ x, y, z });
            break;
          }
        }
        if (pierces.length >= 40) return { leak: true, wetCells, pierces, noInterior: false };
      }
    }
  }
  return { leak: true, wetCells, pierces, noInterior: false };
}

// ------------------------------------------------------------------
// Model validation rules (generic + domain rules as composable checks)
// ------------------------------------------------------------------

export interface ValidationContext {
  deckY?: number;         // enables leak test + stand-area check
  waterlineY?: number;    // enables below-waterline hull check
  requireMasts?: boolean;
  requireCannons?: boolean;
  hullMats?: Set<number>; // which materials count as hull (default ship set)
}

/** Full model validation. Returns a list of problems (empty = pass). */
export function validateModel(model: ModelDef, ctx: ValidationContext = {}): string[] {
  const problems: string[] = [];
  const { sx, sy, sz, grid } = model;
  const cz = Math.floor(sz / 2);
  const at = (x: number, y: number, z: number): number =>
    x >= 0 && y >= 0 && z >= 0 && x < sx && y < sy && z < sz ? grid[x + sx * (y + sy * z)] : VOX.EMPTY;

  // 1. Connectivity ("flag floating in mid-air" class of bugs)
  const floating = countFloatingVoxels(sx, sy, sz, grid);
  if (floating > 0) problems.push(`${floating} voxels are floating in mid-air (not connected)`);

  // 2. Watertightness
  if (ctx.deckY !== undefined) {
    const leak = findLeaks(model, ctx.deckY);
    if (leak.leak) {
      const pts = leak.pierces.slice(0, 4).map((p) => `(${p.x},${p.y},${p.z})`).join(' ');
      problems.push(`LEAK: ${leak.wetCells} interior cells flooded. Leak e.g. at ${pts}`);
    }
  }

  // 3. Masts contiguous
  if (ctx.requireMasts) {
    if (model.masts.length === 0) problems.push('no mast registered (builder.mast(...) missing)');
    for (const m of model.masts) {
      for (let y = m.baseY + 1; y <= m.topY; y++) {
        if (at(m.x, y, m.z) !== VOX.MAST) {
          problems.push(`mast at x=${m.x}: column interrupted at y=${y}`);
          break;
        }
      }
    }
  }

  // 4. Cannons symmetric
  if (ctx.requireCannons) {
    const cannons = model.anchors['cannon'] ?? [];
    const left = cannons.filter((c) => c.z < cz).length;
    const right = cannons.filter((c) => c.z >= cz).length;
    if (cannons.length === 0) problems.push('no cannon anchors (anchor("cannon", ...))');
    else if (left !== right) problems.push(`cannons asymmetric: ${left} left / ${right} right`);
  }

  // 5. Below-waterline hull present
  if (ctx.waterlineY !== undefined) {
    let hullBelow = 0;
    const hullMats = ctx.hullMats ?? HULL_MATS;
    for (let z = 0; z < sz; z++) {
      for (let y = 0; y <= ctx.waterlineY; y++) {
        for (let x = 0; x < sx; x++) {
          if (hullMats.has(at(x, y, z))) hullBelow++;
        }
      }
    }
    if (hullBelow < 5) problems.push(`too little hull below waterline (${hullBelow} voxels)`);
  }

  return problems;
}
