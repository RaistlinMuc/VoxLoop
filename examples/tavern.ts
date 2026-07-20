// Example: Medieval tavern — timber-framed upper floor with jetty, stone base,
// steep slate roof with dormers, beer-sign, porch with lanterns, two annexes.
import { VOX, VoxelBuilder, ModelDef } from '../src/index.js';

export function buildTavern(): ModelDef {
  const b = new VoxelBuilder(44, 22, 17);
  const cz = 8;

  // ================= main house =================
  // ground floor: x 12..31, z 2..13 | stone walls y1..3, beam plate y4
  for (let x = 12; x <= 31; x++) {
    for (let z = 2; z <= 13; z++) {
      const edge = x === 12 || x === 31 || z === 2 || z === 13;
      b.set(x, 0, z, VOX.STONE); // foundation slab
      if (!edge) continue;
      for (let y = 1; y <= 3; y++) b.set(x, y, z, VOX.STONE);
      b.set(x, 4, z, VOX.RAIL); // beam plate
    }
  }
  // door (front center) + steps
  b.set(21, 1, 13, VOX.DOOR);
  b.set(21, 2, 13, VOX.EMPTY);
  b.set(21, 3, 13, VOX.RAIL);
  b.set(21, 0, 14, VOX.STONE);
  b.set(21, 0, 15, VOX.STONE);
  b.anchor('door', 21, 1, 13);
  // ground windows (front + sides)
  for (const [wx, wz] of [[16, 13], [26, 13], [12, 6], [31, 7]] as const) {
    b.set(wx, 2, wz, VOX.WINDOW);
  }
  // barrels next to door
  b.set(18, 1, 14, VOX.CRATE);
  b.set(24, 1, 14, VOX.CRATE);

  // upper floor with jetty: x 11..32, z 1..14 | floor y5, walls y6..8
  b.box(11, 5, 1, 32, 5, 14, VOX.PLANK); // jetty floor
  // corbels under the jetty edge
  for (let x = 13; x <= 30; x += 4) {
    b.set(x, 4, 1, VOX.RAIL);
    b.set(x, 4, 14, VOX.RAIL);
  }
  for (let x = 11; x <= 32; x++) {
    for (let z = 1; z <= 14; z++) {
      const edge = x === 11 || x === 32 || z === 1 || z === 14;
      if (!edge) continue;
      for (let y = 6; y <= 8; y++) {
        // timber frame: corners + verticals every 4, plates top/bottom
        const post = x === 11 || x === 32 || z === 1 || z === 14
          && ((x - 11) % 4 === 0 || x === 32);
        b.set(x, y, z, y === 8 || y === 6 || post ? VOX.RAIL : VOX.WALL);
      }
    }
  }
  // upper windows front (3 lattice windows) + gable sides
  for (const wx of [16, 21, 26]) {
    b.set(wx, 7, 14, VOX.WINDOW);
    b.set(wx, 6, 14, VOX.RAIL);
    b.set(wx, 8, 14, VOX.RAIL);
  }
  b.set(11, 7, 7, VOX.WINDOW);
  b.set(32, 7, 7, VOX.WINDOW);

  // ================= steep slate roof (ridge along x) =================
  const roofY = 9;
  for (let s = 0; s <= 7; s++) {
    const z0 = s, z1 = 15 - s;
    for (let x = 10; x <= 33; x++) {
      for (let z = z0; z <= z1; z++) {
        b.set(x, roofY + s, z, VOX.ROOF_DARK);
      }
    }
    // gable-end walls (triangle, timber-framed)
    if (s <= 6) {
      for (const gx of [11, 32]) {
        for (let z = s + 1; z <= 14 - s; z++) {
          const beamEdge = z === s + 1 || z === 14 - s;
          b.set(gx, roofY + s, z, beamEdge ? VOX.RAIL : VOX.WALL);
        }
      }
    }
  }
  // ridge beam trim
  for (let x = 10; x <= 33; x++) {
    b.set(x, roofY + 7, 7, VOX.RAIL);
    b.set(x, roofY + 7, 8, VOX.RAIL);
  }
  // roof edge trim (eaves)
  for (let x = 10; x <= 33; x++) {
    b.set(x, roofY, 0, VOX.RAIL);
    b.set(x, roofY, 15, VOX.RAIL);
  }

  // dormers on the front slope (z high side)
  for (const dx of [16, 25]) {
    for (let x = dx; x <= dx + 2; x++) {
      for (let y = 11; y <= 12; y++) {
        b.set(x, y, 12, VOX.WALL);
        b.set(x, y, 13, VOX.WALL);
      }
    }
    b.set(dx + 1, 12, 13, VOX.WINDOW);
    // dormer mini-gable
    for (let x = dx - 1; x <= dx + 3; x++) {
      b.set(x, 13, 12, VOX.ROOF_DARK);
      b.set(x, 13, 13, VOX.ROOF_DARK);
    }
    b.set(dx + 1, 14, 12, VOX.ROOF_DARK);
    b.set(dx + 1, 14, 13, VOX.ROOF_DARK);
  }

  // chimney
  b.column(28, 8, 15, 18, VOX.STONE);
  b.set(28, 19, 8, VOX.STONE);
  b.set(29, 19, 8, VOX.STONE);

  // ================= beer sign over the door (prominent, hangs on bracket) =================
  b.set(21, 6, 14, VOX.RAIL);      // bracket out of the wall
  b.set(21, 6, 15, VOX.RAIL);
  b.set(21, 6, 16, VOX.RAIL);
  b.set(21, 5, 16, VOX.BANNER);    // foam
  b.set(22, 5, 16, VOX.BANNER);
  b.set(21, 4, 16, VOX.TRIM);      // mug body
  b.set(22, 4, 16, VOX.TRIM);
  b.set(23, 4, 16, VOX.TRIM);      // handle
  b.set(23, 5, 16, VOX.TRIM);

  // ================= porch (front) =================
  for (const px of [13, 29]) {
    b.column(px, 15, 1, 4, VOX.RAIL);
    b.set(px, 5, 15, VOX.LANTERN); // lantern under porch roof
  }
  b.box(13, 5, 14, 29, 5, 15, VOX.PLANK); // porch roof
  // railing between posts (door gap in the middle)
  for (let x = 14; x <= 28; x++) {
    if (x >= 19 && x <= 23) continue;
    b.set(x, 2, 15, VOX.RAIL);
  }
  b.set(14, 1, 15, VOX.LANTERN);
  b.set(28, 1, 15, VOX.LANTERN);

  // ================= annexes =================
  const annex = (ax0: number, open: boolean): void => {
    const ax1 = ax0 + 8;
    for (let x = ax0; x <= ax1; x++) {
      for (let z = 3; z <= 12; z++) {
        const edge = x === ax0 || x === ax1 || z === 3 || z === 12;
        b.set(x, 0, z, VOX.STONE);
        if (!edge) continue;
        // open annex (stable): no front wall
        if (open && z === 12 && x > ax0 + 1 && x < ax1 - 1) continue;
        b.set(x, 1, z, VOX.STONE);
        b.set(x, 2, z, (x - ax0) % 3 === 0 || z === 3 || z === 12 ? VOX.RAIL : VOX.WALL);
        b.set(x, 3, z, VOX.RAIL);
      }
    }
    // roof: gable along z (slate), ridge along z
    for (let s = 0; s <= 4; s++) {
      for (let x = ax0 - 1 + s; x <= ax1 + 1 - s; x++) {
        for (let z = 2; z <= 13; z++) {
          b.set(x, 4 + s, z, VOX.ROOF_DARK);
        }
      }
    }
    // ridge trim
    for (let z = 2; z <= 13; z++) b.set(ax0 + 4, 8, z, VOX.RAIL);
  };
  annex(3, false);
  annex(32, true);
  // hay in the open annex
  b.set(35, 1, 10, VOX.CRATE);
  b.set(36, 1, 10, VOX.CRATE);

  // ================= ivy patches =================
  for (const [ix, iy, iz] of [[12, 1, 13], [12, 2, 2], [31, 1, 13], [3, 1, 12], [40, 1, 3]] as const) {
    b.set(ix, iy, iz, VOX.LEAVES);
  }

  return b.build('tavern');
}
