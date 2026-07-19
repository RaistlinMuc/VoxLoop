// Example: Sloop @0.5m voxels (gaff rig) — watertight, walkable cabin.
import { VOX, VoxelBuilder, ModelDef } from '../src/index.js';

export function buildSloop(): ModelDef {
  // 36 stations x=4..39: 18 m at 0.5m voxels
  const halfWidths = [
    0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.4, 3.8, 4.2, 4.5,
    4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.5,
    4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.5, 4.4,
    4.3, 4.2, 4.0, 3.8, 3.5, 3.2,
  ];
  const depths = [
    2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6,
    6, 6, 6, 6, 6, 6, 6, 6, 6, 6,
    6, 6, 6, 6, 6, 6, 6, 5.8, 5.5, 5.2,
    5, 4.8, 4.5, 4.2, 4, 4,
  ];

  const b = new VoxelBuilder(44, 30, 12);
  const cz = b.cz;
  const deck = 7;

  b.hullFromStations({
    x0: 4, halfWidths, depths, deckY: deck,
    hullMat: VOX.HULL, deckMat: VOX.DECK, railMat: VOX.RAIL,
    bulwarkH: 2, sternCapMat: VOX.HULL,
  });

  b.box(40, deck + 3, cz - 3, 40, deck + 3, cz + 3, VOX.TRIM);
  b.column(40, cz, 1, 3, VOX.HULL);
  b.column(4, cz, deck, deck + 4, VOX.HULL);
  b.set(3, deck + 1, cz, VOX.MAST);
  b.set(2, deck + 1, cz, VOX.MAST);
  b.set(2, deck + 2, cz, VOX.MAST);
  b.set(1, deck + 2, cz, VOX.MAST);
  b.set(1, deck + 3, cz, VOX.MAST);
  b.set(0, deck + 3, cz, VOX.MAST);
  b.set(0, deck + 4, cz, VOX.MAST);

  // Walkable cabin (hollow, with door)
  for (let x = 28; x <= 34; x++) {
    for (let z = cz - 2; z <= cz + 2; z++) {
      const edge = x === 28 || x === 34 || z === cz - 2 || z === cz + 2;
      if (!edge) continue;
      for (let y = deck + 1; y <= deck + 3; y++) b.set(x, y, z, VOX.CABIN);
    }
  }
  b.set(28, deck + 1, cz, VOX.DOOR);
  b.set(28, deck + 2, cz, VOX.EMPTY);
  for (const [wx, wz] of [[30, cz - 2], [32, cz - 2], [30, cz + 2], [32, cz + 2]] as const) {
    b.set(wx, deck + 2, wz, VOX.WINDOW);
  }
  b.box(27, deck + 4, cz - 2, 35, deck + 4, cz + 2, VOX.PLANK);

  b.set(16, deck + 1, cz + 1, VOX.CRATE);
  b.set(24, deck + 1, cz - 1, VOX.CRATE);

  const mastX = 20;
  const mastTop = deck + 16;
  b.column(mastX, cz, deck + 1, mastTop, VOX.MAST);
  b.mast(mastX, cz, deck, mastTop);

  b.box(mastX, deck + 3, cz, 30, deck + 3, cz, VOX.MAST);
  b.set(mastX, deck + 15, cz, VOX.MAST);
  b.set(mastX + 1, deck + 15, cz, VOX.MAST);
  b.set(mastX + 2, deck + 14, cz, VOX.MAST);
  b.set(mastX + 3, deck + 14, cz, VOX.MAST);
  b.set(mastX + 4, deck + 13, cz, VOX.MAST);
  b.set(mastX + 5, deck + 13, cz, VOX.MAST);
  b.set(mastX + 6, deck + 12, cz, VOX.MAST);
  b.set(mastX + 7, deck + 12, cz, VOX.MAST);

  for (let x = mastX + 1; x <= mastX + 7; x++) {
    const gaffY = deck + 16 - Math.floor((x - mastX) / 2);
    for (let y = deck + 4; y < gaffY; y++) b.set(x, y, cz, VOX.SAIL);
  }
  for (let x = 5; x <= mastX - 1; x++) {
    const topY = Math.round(11 + x * 0.6);
    const bottomY = 9 + Math.floor((x - 5) / 4);
    for (let y = bottomY; y < topY; y++) b.set(x, y, cz, VOX.SAIL);
  }

  b.set(mastX + 1, mastTop, cz, VOX.BANNER);
  b.set(mastX + 2, mastTop, cz, VOX.BANNER);
  b.set(mastX + 3, mastTop, cz, VOX.BANNER);

  for (const x of [12, 24]) {
    b.set(x, deck + 1, 2, VOX.CANNON);
    b.set(x, deck + 1, b.sz - 3, VOX.CANNON);
    b.anchor('cannon', x, deck + 1, 2);
    b.anchor('cannon', x, deck + 1, b.sz - 3);
  }

  b.mirrorX();
  return b.build('ship_sloop');
}

export const sloopMeta = {
  deckY: 7,
  waterlineY: 4,
  voxelSize: 0.5,
  requireMasts: true,
  requireCannons: true,
};
