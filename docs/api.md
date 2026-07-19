# VoxLoop API Reference

## `VoxelBuilder`

The declarative builder. Grid coordinates are integers; material is a `VOX` index.

```ts
const b = new VoxelBuilder(sx, sy, sz);   // grid size; cz = floor(sz/2) centerline
```

| Method | Purpose |
|---|---|
| `set(x, y, z, v)` / `get(x, y, z)` | single voxel (out-of-bounds safe) |
| `box(x0, y0, z0, x1, y1, z1, v)` | filled box, inclusive |
| `column(x, z, y0, y1, v)` | vertical column |
| `hullFromStations(opts)` | lofted hull: per-station half-width + depth; closed outer ring per station, stepped connected bottom, deck, bulwark, optional transom |
| `mirrorX()` / `mirrorZ()` | mirror the whole model (convention: **bow at high x, stern at low x** — call `mirrorX()` last if you built it the other way) |
| `anchor(name, x, y, z)` | named anchor point (`cannon`, `door`, `pivot_armL`, …) |
| `mast(x, z, baseY, topY)` | register a mast (validated for contiguity; used by damage models) |
| `build(name)` | → `ModelDef { name, sx, sy, sz, grid, anchors, masts }` |

## Helpers (`voxloop/helpers`)

| Function | Purpose |
|---|---|
| `line3(b, x0, y0, z0, x1, y1, z1, v)` | connected 3D line (Manhattan path) — rigging, stays |
| `edgeStripe(b, x0, x1, y, mat)` | replace outermost voxel of a row (gold trim) |
| `gunport(b, x, y, zEdge, zInnen)` | red port frame + black cannon |
| `shrouds(b, mastX, cz, yTop, yBottom, halfW)` | rope ladders + channel platforms |
| `crowsNest(b, mastX, cz, y)` | platform around the mast (keeps column intact) |
| `squareSail(b, mastX, cz, yardY, halfW, sailH, bellyX)` | yard + sail, rounded corners, optional belly |
| `jibSail(b, topX, topY, lowX, lowY, clewX, clewY, cz)` | staysail triangle (never overwrites MAST) |
| `windowRow(b, x, y, z0, z1)` | window gallery with gold frame |

## Validators (`voxloop`)

```ts
import { validateModel, countFloatingVoxels, findLeaks } from 'voxloop';
```

### `validateModel(model, ctx): string[]`

Returns problems (empty = pass). Checks:

- **Connectivity** — nothing floats in mid-air
- **Watertightness** (if `ctx.deckY` set) — flood-fill leak test
- **Mast contiguity** (if `ctx.requireMasts`)
- **Cannon symmetry** (if `ctx.requireCannons`)
- **Below-waterline hull** (if `ctx.waterlineY` set)

```ts
validateModel(model, {
  deckY: 7, waterlineY: 4,
  requireMasts: true, requireCannons: true,
});
```

### `findLeaks(model, deckY, bilgeHint?): LeakResult`

The "Minecraft water test": floods empty cells from the outside ocean (grid boundary) and from the bilge (below deck). Cells reached by **both** floods that touch hull material are your leaks.

```ts
{ leak: boolean, wetCells: number, pierces: Vec3i[], noInterior: boolean }
```

## Tools

| Command | Purpose |
|---|---|
| `npm run render [-- name]` | validate + 8 views → `docs/gallery/<name>/` |
| `npm run turntable [-- name]` | validate + animated GIF → `docs/gallery/<name>.gif` |
| `npm run debug -- <name>` | list floating voxels + leak points |
| `npm run viewer -- <name>` | interactive spinning viewer |
| `npm test` | logic smoke tests |
