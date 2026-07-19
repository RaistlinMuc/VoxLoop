// VoxLoop logic smoke tests: npx tsx test/smoke.ts
import { VoxelBuilder, VOX, line3, countFloatingVoxels, findLeaks, validateModel } from '../src/index.js';
import { EXAMPLES } from '../examples/index.js';

let failures = 0;
const check = (name: string, cond: boolean, detail = ''): void => {
  if (cond) console.log(`  ok  ${name}`);
  else { console.error(`FAIL  ${name} ${detail}`); failures++; }
};

console.log('== DSL ==');
{
  const b = new VoxelBuilder(10, 10, 10);
  b.box(2, 2, 2, 7, 5, 7, VOX.WALL);
  check('box fills', b.get(4, 3, 4) === VOX.WALL && b.get(2, 2, 2) === VOX.WALL);
  check('box bounds respected', b.get(8, 3, 4) === VOX.EMPTY && b.get(4, 6, 4) === VOX.EMPTY);
  check('out of bounds safe', b.get(-1, 0, 0) === VOX.EMPTY && b.get(99, 0, 0) === VOX.EMPTY);

  const m = b.build('t');
  check('connected build has no floaters', countFloatingVoxels(m.sx, m.sy, m.sz, m.grid) === 0);
  b.set(0, 9, 0, VOX.CRATE); // free-floating crate
  const m2 = b.build('t2');
  check('floating crate detected', countFloatingVoxels(m2.sx, m2.sy, m2.sz, m2.grid) > 0);
}
{
  const b = new VoxelBuilder(10, 10, 10);
  line3(b, 0, 0, 0, 9, 9, 9, VOX.MAST);
  const m = b.build('line');
  check('line3 stays connected', countFloatingVoxels(m.sx, m.sy, m.sz, m.grid) === 0);
}

console.log('== Leak test ==');
{
  // Closed box hull: watertight
  const b = new VoxelBuilder(10, 10, 10);
  for (let x = 2; x <= 7; x++)
    for (let y = 2; y <= 7; y++)
      for (let z = 2; z <= 7; z++) {
        const edge = x === 2 || x === 7 || y === 2 || y === 7 || z === 2 || z === 7;
        if (edge) b.set(x, y, z, VOX.HULL);
      }
  const m1 = b.build('closed');
  const r1 = findLeaks(m1, 7);
  check('closed hull is watertight', !r1.leak, `wet=${r1.wetCells}`);

  // Punch a hole -> leak with coordinates
  b.set(4, 2, 4, VOX.EMPTY);
  const m2 = b.build('pierced');
  const r2 = findLeaks(m2, 7);
  check('pierced hull leaks', r2.leak);
  check('leak points reported', r2.pierces.length > 0, `got ${r2.pierces.length}`);
}

console.log('== validateModel rules ==');
{
  const b = new VoxelBuilder(10, 10, 10);
  b.box(1, 1, 1, 8, 5, 8, VOX.HULL);
  b.column(5, 5, 5, 9, VOX.MAST).mast(5, 5, 4, 9);
  b.anchor('cannon', 3, 5, 1).anchor('cannon', 6, 5, 8);
  const m = b.build('shipish');
  const problems = validateModel(m, { deckY: 5, waterlineY: 1, requireMasts: true, requireCannons: true });
  check('valid model passes', problems.length === 0, problems.join(' | '));

  b.set(5, 7, 5, VOX.SAIL); // overwrite mast column -> interrupted
  const m2 = b.build('broken');
  const problems2 = validateModel(m2, { deckY: 5, requireMasts: true });
  check('mast interruption caught', problems2.some((p) => p.includes('interrupted')));
}

console.log('== Examples (all quality gates) ==');
for (const [name, entry] of Object.entries(EXAMPLES)) {
  const model = entry.build();
  const problems = validateModel(model, entry.meta ?? {});
  check(`${name} passes validator`, problems.length === 0, problems.join(' | '));
}

if (failures > 0) {
  console.error(`\n${failures} test(s) failed`);
  process.exit(1);
}
console.log('\nAll tests passed.');
