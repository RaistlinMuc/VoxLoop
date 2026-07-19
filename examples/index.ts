// Example registry: everything the render/debug/turntable tools can build.
import { ModelDef, ValidationContext } from '../src/index.js';
import { buildSloop, sloopMeta } from './sloop.js';
import { buildBrig, brigMeta } from './brig.js';
import { buildGalleon, galleonMeta } from './galleon.js';
import { buildPalm } from './palm.js';
import { buildTavern } from './tavern.js';

export interface ExampleEntry {
  build: () => ModelDef;
  meta?: ValidationContext & { voxelSize?: number };
}

export const EXAMPLES: Record<string, ExampleEntry> = {
  ship_sloop: { build: buildSloop, meta: sloopMeta },
  ship_brig: { build: buildBrig, meta: brigMeta },
  ship_galleon: { build: buildGalleon, meta: galleonMeta },
  palm: { build: buildPalm },
  tavern: { build: buildTavern },
};
