// Lists floating voxels + leak points of a model.
// Usage: npm run debug -- <modelname>
import { EXAMPLES } from '../examples/index.js';
import { countFloatingVoxels, findLeaks, VOX } from '../src/index.js';

const name = process.argv[2] ?? 'ship_sloop';
const entry = EXAMPLES[name];
if (!entry) {
  console.error('unknown:', name, '-> registry:', Object.keys(EXAMPLES).join(', '));
  process.exit(1);
}
const m = entry.build();
const { sx, sy, sz, grid } = m;
const idx = (x: number, y: number, z: number): number => x + sx * (y + sy * z);
const solid = (x: number, y: number, z: number): boolean =>
  x >= 0 && y >= 0 && z >= 0 && x < sx && y < sy && z < sz && grid[idx(x, y, z)] !== VOX.EMPTY;

let first = -1;
for (let i = 0; i < grid.length; i++) if (grid[i] !== VOX.EMPTY) { first = i; break; }
const reached = new Uint8Array(grid.length);
const stack = [first];
reached[first] = 1;
while (stack.length) {
  const i = stack.pop()!;
  const x = i % sx, y = Math.floor(i / sx) % sy, z = Math.floor(i / (sx * sy));
  for (const [nx, ny, nz] of [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]]) {
    if (!solid(nx, ny, nz)) continue;
    const ni = nx + sx * (ny + sy * nz);
    if (!reached[ni]) { reached[ni] = 1; stack.push(ni); }
  }
}
const names: Record<number, string> = Object.fromEntries(Object.entries(VOX).map(([k, v]) => [v, k]));
let n = 0;
for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
  const i = idx(x, y, z);
  if (grid[i] !== VOX.EMPTY && !reached[i]) {
    console.log(`  floating (${x}, ${y}, ${z}) ${names[grid[i]] ?? grid[i]}`);
    n++;
  }
}
console.log(`${n} floating voxels`);

if (entry.meta?.deckY !== undefined) {
  const leak = findLeaks(m, entry.meta.deckY);
  if (!leak.leak) {
    console.log(`leak test: WATERTIGHT${leak.noInterior ? ' (solid hull)' : ''}`);
  } else {
    console.log(`leak test: LEAKY — ${leak.wetCells} cells flooded, ${leak.pierces.length} leak points:`);
    for (const p of leak.pierces.slice(0, 25)) {
      console.log(`  leak at (${p.x}, ${p.y}, ${p.z})`);
    }
  }
}
