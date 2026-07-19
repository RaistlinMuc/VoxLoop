// Voxel model DSL: declarative primitives for curated models.
// Agents write text -> the validator checks -> the viewer renders -> humans curate.
// Pure data, no rendering dependencies.

import { VOX } from './palette.js';

export interface Vec3i { x: number; y: number; z: number }

export interface MastDef {
  x: number;
  z: number;
  baseY: number;
  topY: number;
}

export interface ModelDef {
  name: string;
  sx: number;
  sy: number;
  sz: number;
  grid: Uint8Array;
  anchors: Record<string, Vec3i[]>;
  masts: MastDef[];
}

export class VoxelBuilder {
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly cz: number;
  private grid: Uint8Array;
  private anchors: Record<string, Vec3i[]> = {};
  private mastDefs: MastDef[] = [];

  constructor(sx: number, sy: number, sz: number) {
    this.sx = sx;
    this.sy = sy;
    this.sz = sz;
    this.cz = Math.floor(sz / 2);
    this.grid = new Uint8Array(sx * sy * sz);
  }

  idx(x: number, y: number, z: number): number {
    return x + this.sx * (y + this.sy * z);
  }

  inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz;
  }

  set(x: number, y: number, z: number, v: number): this {
    if (this.inBounds(x, y, z)) this.grid[this.idx(x, y, z)] = v;
    return this;
  }

  get(x: number, y: number, z: number): number {
    return this.inBounds(x, y, z) ? this.grid[this.idx(x, y, z)] : VOX.EMPTY;
  }

  /** Filled box (inclusive bounds). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, v: number): this {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) {
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
          this.set(x, y, z, v);
        }
      }
    }
    return this;
  }

  /** Vertical column. */
  column(x: number, z: number, y0: number, y1: number, v: number): this {
    return this.box(x, y0, z, x, y1, z, v);
  }

  /**
   * Hull shell from station profiles: per x-station a half-width and a depth.
   * Emits: outer shell (sides + rounded bottom), deck at deckY, bulwark around deck.
   * The outermost ring per station always forms a closed wall — no "dead bands"
   * at fractional widths (found by the leak test in production).
   */
  hullFromStations(opts: {
    x0: number;                 // first station (bow)
    halfWidths: number[];       // half width per station
    depths: number[];           // hull depth (voxels below deck) per station
    deckY: number;
    hullMat: number;
    deckMat: number;
    railMat: number;
    bulwarkH?: number;          // bulwark height above deck (default 1)
    sternCapMat?: number;       // transom material (last station), optional
  }): this {
    const { x0, halfWidths, depths, deckY, hullMat, deckMat, railMat } = opts;
    const bulwark = opts.bulwarkH ?? 1;
    for (let i = 0; i < halfWidths.length; i++) {
      const x = x0 + i;
      const hw = halfWidths[i];
      const depth = depths[i];
      const zMax = Math.ceil(hw);
      // Existing columns + outermost ring (guaranteed closed wall per station)
      const izList: number[] = [];
      for (let iz = -zMax; iz <= zMax; iz++) {
        if (Math.abs(iz) <= hw + 0.01) izList.push(iz);
      }
      const maxAbs = izList.length > 0 ? Math.max(...izList.map((v) => Math.abs(v))) : 0;
      // Per-column bottom depth (stepped, connected hull bottom)
      const bottoms = new Map<number, number>();
      for (const iz of izList) {
        const depthHere = 1 + Math.floor(depth * Math.sqrt(Math.max(0, 1 - (iz / (hw + 0.5)) ** 2)));
        bottoms.set(iz, deckY - depthHere);
      }
      for (const [iz, bottom] of bottoms) {
        const isEdge = Math.abs(iz) === maxAbs;
        // Fill up to deepest neighbor bottom (else diagonal = "floating"/leaky)
        let fillTo = bottom;
        for (const dz of [-1, 1]) {
          const nb = bottoms.get(iz + dz);
          if (nb !== undefined) fillTo = Math.max(fillTo, nb);
        }
        if (isEdge) {
          // Side wall: from bottom up to below deck
          for (let y = bottom; y <= deckY - 1; y++) this.set(x, y, this.cz + iz, hullMat);
        } else {
          for (let y = bottom; y <= fillTo; y++) this.set(x, y, this.cz + iz, hullMat);
        }
        // Deck + bulwark
        this.set(x, deckY, this.cz + iz, deckMat);
        if (isEdge) {
          for (let b = 1; b <= bulwark; b++) this.set(x, deckY + b, this.cz + iz, railMat);
        }
      }
      // Transom: close last station
      if (opts.sternCapMat !== undefined && i === halfWidths.length - 1) {
        const y0 = deckY - Math.ceil(depths[i]);
        for (let y = y0; y <= deckY + bulwark; y++) {
          for (let iz = -zMax; iz <= zMax; iz++) {
            if (Math.abs(iz) <= hw) this.set(x + 1, y, this.cz + iz, opts.sternCapMat);
          }
        }
      }
    }
    return this;
  }

  /** Mirrors everything on the x axis (convention: bow at high x, stern at low x). */
  mirrorX(): this {
    const copy = new Uint8Array(this.grid);
    for (let x = 0; x < this.sx; x++) {
      for (let y = 0; y < this.sy; y++) {
        for (let z = 0; z < this.sz; z++) {
          this.grid[this.idx(this.sx - 1 - x, y, z)] = copy[this.idx(x, y, z)];
        }
      }
    }
    this.mastDefs = this.mastDefs.map((m) => ({ ...m, x: this.sx - 1 - m.x }));
    for (const k of Object.keys(this.anchors)) {
      this.anchors[k] = this.anchors[k].map((a) => ({ ...a, x: this.sx - 1 - a.x }));
    }
    return this;
  }

  /** Mirrors everything on the z mid-plane (symmetric hulls/superstructures). */
  mirrorZ(): this {
    for (let z = 0; z < Math.floor(this.sz / 2); z++) {
      for (let y = 0; y < this.sy; y++) {
        for (let x = 0; x < this.sx; x++) {
          this.grid[this.idx(x, y, this.sz - 1 - z)] = this.grid[this.idx(x, y, z)];
        }
      }
    }
    return this;
  }

  /** Registers an anchor point (e.g. 'cannon', 'flag', 'door', 'pivot_armL'). */
  anchor(name: string, x: number, y: number, z: number): this {
    (this.anchors[name] ??= []).push({ x, y, z });
    return this;
  }

  /** Registers a mast (for damage models: break detection). */
  mast(x: number, z: number, baseY: number, topY: number): this {
    this.mastDefs.push({ x, z, baseY, topY });
    return this;
  }

  build(name: string): ModelDef {
    return {
      name,
      sx: this.sx, sy: this.sy, sz: this.sz,
      grid: this.grid,
      anchors: this.anchors,
      masts: this.mastDefs,
    };
  }
}
