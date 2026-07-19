// Example: Galleon @0.5m voxels (3 masts, square rig).
// Black hull with gold stripes, 2 gunport rows, 3 stern galleries.
import { VOX, VoxelBuilder, ModelDef, line3, edgeStripe, gunport, shrouds, crowsNest, squareSail, jibSail, windowRow } from '../src/index.js';

const X0 = 4;
const HALF_WIDTHS = [
  0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0,
  5.5, 6.0, 6.3, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5,
  6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5, 6.5,
  6.5, 6.4, 6.3, 6.1, 5.9, 5.6, 5.3, 5.0, 4.7, 4.4,
  4.1, 3.8, 3.5, 3.2,
];
const DEPTHS = [
  2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5,
  7, 7.5, 8, 8, 8, 8, 8, 8, 8, 8,
  8, 8, 8, 8, 8, 8, 8, 8, 8, 8,
  7.8, 7.5, 7.2, 7, 6.8, 6.5, 6.2, 6, 5.8, 5.5,
  5.2, 5, 4.8, 4.5,
];

function ringZ(x: number): number {
  const hw = HALF_WIDTHS[x - X0];
  let m = 0;
  for (let iz = -Math.ceil(hw); iz <= Math.ceil(hw); iz++) {
    if (Math.abs(iz) <= hw + 0.01) m = Math.max(m, Math.abs(iz));
  }
  return m;
}

export function buildGalleon(): ModelDef {
  const b = new VoxelBuilder(52, 48, 16);
  const cz = b.cz;
  const deck = 10;

  b.hullFromStations({
    x0: X0, halfWidths: HALF_WIDTHS, depths: DEPTHS, deckY: deck,
    hullMat: VOX.HULL_DARK, deckMat: VOX.DECK, railMat: VOX.RAIL,
    bulwarkH: 3, sternCapMat: VOX.HULL_DARK,
  });
  const capX = X0 + HALF_WIDTHS.length;

  edgeStripe(b, 8, 46, deck + 3, VOX.TRIM);
  edgeStripe(b, 10, 44, deck - 1, VOX.TRIM);

  // Sterncastle: 3 levels
  const levels = [
    { x0: 32, x1: 47, wall0: deck + 1, floor: deck + 3 },
    { x0: 38, x1: 47, wall0: deck + 4, floor: deck + 6 },
    { x0: 43, x1: 47, wall0: deck + 7, floor: deck + 9 },
  ];
  for (const e of levels) {
    for (let x = e.x0; x <= e.x1; x++) {
      const rz = Math.min(ringZ(x), 5);
      for (const z of [cz - rz, cz + rz]) {
        b.box(x, e.wall0, z, x, e.floor - 1, z, VOX.CABIN);
        b.box(x, e.floor + 1, z, x, e.floor + 2, z, VOX.RAIL);
      }
      for (let z = cz - rz; z <= cz + rz; z++) b.set(x, e.floor, z, VOX.DECK);
    }
  }
  windowRow(b, capX, deck + 2, cz - 4, cz + 4);
  windowRow(b, capX, deck + 5, cz - 3, cz + 3);
  windowRow(b, capX, deck + 8, cz - 2, cz + 2);
  b.box(capX, deck + 10, cz - 1, capX, deck + 10, cz + 1, VOX.TRIM);
  b.column(capX, cz, 2, 5, VOX.HULL_DARK);

  // Forecastle + beakhead
  for (let x = 4; x <= 10; x++) {
    const rz = Math.min(ringZ(x), 3);
    for (const z of [cz - rz, cz + rz]) {
      b.box(x, deck + 1, z, x, deck + 2, z, VOX.CABIN);
      b.box(x, deck + 4, z, x, deck + 5, z, VOX.RAIL);
    }
    for (let z = cz - rz; z <= cz + rz; z++) b.set(x, deck + 3, z, VOX.DECK);
  }
  b.column(4, cz, deck, deck + 4, VOX.HULL_DARK);
  line3(b, 4, deck + 1, cz, 0, deck + 5, cz, VOX.MAST);
  b.set(0, deck + 6, cz, VOX.MAST);

  b.box(13, deck + 1, cz - 1, 15, deck + 1, cz + 1, VOX.CRATE);
  b.box(22, deck + 1, cz - 1, 24, deck + 1, cz + 1, VOX.CRATE);

  const foreX = 16, mainX = 27, mizX = 39;
  const foreTop = deck + 28, mainTop = deck + 30, mizTop = deck + 24;
  b.column(foreX, cz, deck + 1, foreTop, VOX.MAST);
  b.mast(foreX, cz, deck, foreTop);
  b.column(mainX, cz, deck + 1, mainTop, VOX.MAST);
  b.mast(mainX, cz, deck, mainTop);
  b.column(mizX, cz, deck + 4, mizTop, VOX.MAST);
  b.mast(mizX, cz, deck + 3, mizTop);

  crowsNest(b, foreX, cz, deck + 17);
  crowsNest(b, mainX, cz, deck + 19);
  crowsNest(b, mizX, cz, deck + 14);

  squareSail(b, foreX, cz, deck + 22, 6, 8, 1);
  squareSail(b, foreX, cz, deck + 26, 5, 6, 1);
  squareSail(b, mainX, cz, deck + 24, 6, 9, 1);
  squareSail(b, mainX, cz, deck + 28, 5, 7, 1);
  squareSail(b, mizX, cz, deck + 16, 4, 5, 1);

  // Lateen mizzen
  for (let x = mizX + 1; x <= mizX + 5; x++) {
    const topY = deck + 21 - (x - mizX - 1);
    for (let y = deck + 13; y < topY; y++) b.set(x, y, cz, VOX.SAIL);
  }

  shrouds(b, foreX, cz, deck + 21, deck + 1, 6);
  shrouds(b, mainX, cz, deck + 23, deck + 1, 6);
  shrouds(b, mizX, cz, deck + 15, deck + 4, 5);

  jibSail(b, foreX, deck + 26, 1, deck + 13, 9, deck + 9, cz);
  jibSail(b, foreX, deck + 21, 0, deck + 16, 7, deck + 11, cz);

  for (const [mx, top] of [[foreX, foreTop], [mainX, mainTop], [mizX, mizTop]] as const) {
    b.set(mx + 1, top, cz, VOX.BANNER);
    b.set(mx + 2, top, cz, VOX.BANNER);
  }

  const row1 = [14, 18, 22, 26, 30, 34];
  const row2 = [16, 20, 24, 28, 32, 36];
  for (const x of row1) {
    const rz = ringZ(x);
    gunport(b, x, deck + 1, cz - rz, cz - rz + 1);
    gunport(b, x, deck + 1, cz + rz, cz + rz - 1);
    b.anchor('cannon', x, deck + 1, cz - rz);
    b.anchor('cannon', x, deck + 1, cz + rz);
  }
  for (const x of row2) {
    const rz = ringZ(x);
    b.set(x, deck + 2, cz - rz, VOX.PORT);
    b.set(x, deck + 2, cz + rz, VOX.PORT);
  }

  b.mirrorX();
  return b.build('ship_galleon');
}

export const galleonMeta = {
  deckY: 10,
  waterlineY: 6,
  voxelSize: 0.5,
  requireMasts: true,
  requireCannons: true,
};
