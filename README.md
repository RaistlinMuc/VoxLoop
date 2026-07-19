# VoxLoop

**The agent-in-the-loop voxel studio.** Declarative voxel models as code, automated quality gates, headless renders — **an agent builds, the machine validates, a human curates.**

![Galleon turntable](docs/gallery/ship_galleon.gif)

## Why VoxLoop?

Formula-driven procedural generation gives you *mediocre blobs* (we tried — the ships looked like bathtubs with masts). Hand-editing in a GUI editor doesn't fit how agents work: **agents are strongest with text in, feedback out.**

VoxLoop is the missing loop:

```
agent writes model code (DSL)
        │
        ▼
┌── Validator (automated quality gates) ─────────┐
│ • voxels floating in mid-air?                   │
│ • hull watertight? (flood-fill leak test)       │
│ • masts contiguous? cannons symmetric?          │
│ → problems returned with EXACT coordinates      │
        │
        ▼
┌── Headless render loop ────────────────────────┐
│ 8 PNG views + turntable GIFs                    │
│ (waterline plane, bilge-light leak view)        │
        │
        ▼
agent inspects renders → improves the code
        │
        ▼
human curates: "good" / "rework"
```

Every failure is reported with coordinates, so an agent can fix it and re-run — before a human ever looks. In practice this caught: 18 floating voxels in a first-draft sloop, a silently failing stern cap, wall-less hull stations at fractional widths, and sails overwriting mast columns.

## Features

- **Declarative DSL** (`VoxelBuilder`): `box`, `column`, `hullFromStations` (station-lofted hulls with guaranteed closed outer ring), `mirrorX/mirrorZ`, anchors (`cannon`, `door`, `pivot_*`), mast registration
- **Quality gates**: connectivity (nothing floats), **watertightness leak test** (two-flood method: ocean floods in from outside, bilge from inside — the intersection is your leak, with coordinates), mast integrity, cannon symmetry, below-waterline hull presence
- **Shipwright helpers**: connected 3D rigging lines, edge stripes, gunports, shrouds, crow's nests, square sails, jibs, window galleries
- **Headless rendering**: 8 standard views per model (three.js + puppeteer), including waterline plane and a **bilge-light shot** (point light inside the hull — leaks literally glow)
- **Turntable GIFs**: pure-JS GIF encoder (no ffmpeg), light background, README-ready
- **Debug CLI**: lists floating voxels and leak points
- Examples included: **3 sailing ships** (sloop, brig, galleon — watertight, 0.5 m voxels), palm tree, tavern

## Quick start

```bash
npm install
npm test            # logic smoke tests
npm run render      # validate all examples + render 8 views each -> docs/gallery/<name>/
npm run turntable   # validate + animated turntable GIFs -> docs/gallery/<name>.gif
npm run debug -- ship_galleon   # list floating voxels + leak points
npm run viewer -- ship_brig     # interactive spinning viewer in your browser
```

Build your own model:

```ts
import { VoxelBuilder, VOX, validateModel } from 'voxloop';

const b = new VoxelBuilder(12, 8, 8);
b.box(1, 0, 1, 10, 3, 6, VOX.WALL);
b.box(1, 4, 1, 10, 4, 6, VOX.ROOF);
b.set(5, 1, 6, VOX.DOOR).anchor('door', 5, 1, 6);

const model = b.build('my_hut');
const problems = validateModel(model, {});   // [] = pass
```

Register it in `examples/index.ts` and run `npm run render -- my_hut`.

## Gallery

| Galleon | Brig | Sloop |
|---|---|---|
| ![galleon](docs/gallery/ship_galleon.gif) | ![brig](docs/gallery/ship_brig.gif) | ![sloop](docs/gallery/ship_sloop.gif) |

| Tavern | Palm |
|---|---|
| ![tavern](docs/gallery/tavern.gif) | ![palm](docs/gallery/palm.gif) |

All five models pass every quality gate: zero floating voxels, watertight hulls (ships), contiguous masts, symmetric cannons.

## Docs

- [API reference](docs/api.md) — DSL primitives, helpers, validators
- [The agent-loop workflow](docs/workflow.md) — how to run agent+human model production

## Requirements

- Node.js ≥ 20
- Chrome/Chromium for headless rendering (`CHROME_PATH` env var if not at the macOS default)
- No other native dependencies (GIF encoding is pure JS)

## License

MIT © RaistlinMuc
