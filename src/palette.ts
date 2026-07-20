// Material palette: named indices + color table (single source: palette.json).
import paletteJson from './palette.json' with { type: 'json' };

/** Named voxel materials. Extend by appending to palette.json. */
export const VOX = {
  EMPTY: 0,
  HULL: 1,
  DECK: 2,
  MAST: 3,
  SAIL: 4,
  RAIL: 5,
  CANNON: 6,
  CABIN: 7,
  TRIM: 8,
  CRATE: 9,
  SAND: 10,
  GRASS: 11,
  ROCK: 12,
  DIRT: 13,
  TRUNK: 14,
  LEAVES: 15,
  PLANK: 16,
  WALL: 17,
  ROOF: 18,
  STONE: 19,
  WINDOW: 20,
  DOOR: 21,
  CHEST: 22,
  BANNER: 23,
  PORT: 24,
  HULL_DARK: 25,
  ROOF_DARK: 26,
  LANTERN: 27,
} as const;

export type VoxMaterial = (typeof VOX)[keyof typeof VOX];

/** Hex color per material index (for renderers). */
export const PALETTE: number[] = paletteJson.colors.map((c) => Number(c));
