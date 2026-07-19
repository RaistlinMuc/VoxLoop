// Example: Brig @0.5m voxels (square rig, 2 masts).
// Brown hull, red gunports, sterncastle, shrouds, crow's nests.
import { VOX, VoxelBuilder, ModelDef, line3, gunport, shrouds, crowsNest, squareSail, jibSail, windowRow } from '../src/index.js';

const X0 = 4;
const HALF_WIDTHS = [
  0.5, 1.0, 1.5, 2.0, 2.6, 3.2, 3.8, 4.3, 4.8, 5.2,
  5.5, 5.5, 5.5, 5.5, 5.5, 5.5, 5.5, 5.5, 5.5, 5.5,
  5.5, 5.5, 5.5, 5.5, 5.5, 5.4, 5.2, 5.0, 4.8, 4.5,
  4.2, 3.9, 3.5, 3.1,
];
const DEPTHS = [
  2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5,
  7, 7, 7, 7, 7, 7, 7, 7, 7, 7,
  7, 7, 7, 7, 6.8, 6.5, 6.2, 6, 5.8, 5.5,
  5.2, 5, 4.8, 4.5,
];

function ringZ(cz: number, x: number): number {
  const hw = HALF_WIDTHS[x - X0];
  let m = 0;
  for (let iz = -Math.ceil(hw); iz <= Math.ceil(hw); iz++) {
    if (Math.abs(iz) <= hw + 0.01) m = Math.max(m, Math.abs(iz));
  }
  return m;
}

export function buildBrig(): ModelDef {
  const b = new VoxelBuilder(42, 40, 14);
  const cz = b.cz;
  const deck = 8;

  b.hullFromStations({
    x0: X0, halfWidths: HALF_WIDTHS, depths: DEPTHS, deckY: deck,
    hullMat: VOX.HULL, deckMat: VOX.DECK, railMat: VOX.RAIL,
    bulwarkH: 2, sternCapMat: VOX.HULL,
  });
  const capX = X0 + HALF_WIDTHS.length;

  // Sterncastle: quarterdeck (x=27..37) + poop (x=32..37)
  for (let x = 27; x <= 37; x++) {
    const rz = ringZ(cz, x);
    for (const z of [cz - rz, cz + rz]) {
      b.box(x, deck + 1, z, x, deck + 2, z, VOX.CABIN);
      b.box(x, deck + 4, z, x, deck + 5, z, VOX.RAIL);
    }
    for (let z = cz - rz; z <= cz + rz; z++) b.set(x, deck + 3, z, VOX.DECK);
  }
  for (let x = 32; x <= 37; x++) {
    const rz = Math.min(ringZ(cz, x), 4);
    for (const z of [cz - rz, cz + rz]) {
      b.box(x, deck + 4, z, x, deck + 5, z, VOX.CABIN);
      b.box(x, deck + 7, z, x, deck + 8, z, VOX.RAIL);
    }
    for (let z = cz - rz; z <= cz + rz; z++) b.set(x, deck + 6, z, VOX.DECK);
  }
  windowRow(b, capX, deck + 3, cz - 3, cz + 3);
  b.box(capX, deck + 6, cz - 2, capX, deck + 6, cz + 2, VOX.TRIM);
  b.column(capX, cz, 2, 4, VOX.HULL);

  // Forecastle
  for (let x = 4; x <= 8; x++) {
    const rz = ringZ(cz, x);
    for (const z of [cz - rz, cz + rz]) {
      b.box(x, deck + 1, z, x, deck + 2, z, VOX.CABIN);
      b.box(x, deck + 4, z, x, deck + 5, z, VOX.RAIL);
    }
    for (let z = cz - rz; z <= cz + rz; z++) b.set(x, deck + 3, z, VOX.DECK);
  }

  b.column(4, cz, deck, deck + 4, VOX.HULL);
  line3(b, 4, deck + 1, cz, 0, deck + 4, cz, VOX.MAST);
  b.set(0, deck + 5, cz, VOX.MAST);

  b.box(10, deck + 1, cz - 1, 11, deck + 1, cz + 1, VOX.CRATE);
  b.box(18, deck + 1, cz - 1, 19, deck + 1, cz + 1, VOX.CRATE);

  const foreX = 13, mainX = 23;
  const foreTop = deck + 24, mainTop = deck + 26;
  b.column(foreX, cz, deck + 1, foreTop, VOX.MAST);
  b.mast(foreX, cz, deck, foreTop);
  b.column(mainX, cz, deck + 1, mainTop, VOX.MAST);
  b.mast(mainX, cz, deck, mainTop);

  crowsNest(b, foreX, cz, deck + 14);
  crowsNest(b, mainX, cz, deck + 16);

  squareSail(b, foreX, cz, deck + 18, 5, 7, 1);
  squareSail(b, foreX, cz, deck + 22, 4, 5, 1);
  squareSail(b, mainX, cz, deck + 20, 5, 8, 1);
  squareSail(b, mainX, cz, deck + 24, 4, 6, 1);

  shrouds(b, foreX, cz, deck + 17, deck + 1, 5);
  shrouds(b, mainX, cz, deck + 19, deck + 1, 5);

  jibSail(b, foreX, deck + 22, 1, deck + 10, 8, deck + 8, cz);
  jibSail(b, foreX, deck + 18, 0, deck + 12, 6, deck + 10, cz);

  b.set(mainX + 1, mainTop, cz, VOX.BANNER);
  b.set(mainX + 2, mainTop, cz, VOX.BANNER);
  b.set(mainX + 3, mainTop, cz, VOX.BANNER);

  for (const x of [12, 16, 20, 24]) {
    const rz = ringZ(cz, x);
    gunport(b, x, deck + 1, cz - rz, cz - rz + 1);
    gunport(b, x, deck + 1, cz + rz, cz + rz - 1);
    b.anchor('cannon', x, deck + 1, cz - rz);
    b.anchor('cannon', x, deck + 1, cz + rz);
  }

  b.mirrorX();
  return b.build('ship_brig');
}

export const brigMeta = {
  deckY: 8,
  waterlineY: 5,
  voxelSize: 0.5,
  requireMasts: true,
  requireCannons: true,
};
