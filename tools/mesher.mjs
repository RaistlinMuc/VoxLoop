// Voxel mesher: grid -> THREE.BufferGeometry (face culling, baked shading).
import * as THREE from 'three';

const FACES = [
  { n: [1, 0, 0], shade: 0.82, c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], shade: 0.72, c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { n: [0, 1, 0], shade: 1.0, c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { n: [0, -1, 0], shade: 0.5, c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], shade: 0.9, c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], shade: 0.66, c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

function vary(hex, x, y, z) {
  const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  const f = 0.92 + (h - Math.floor(h)) * 0.16;
  return new THREE.Color(hex).multiplyScalar(f);
}

export function gridToMesh(sx, sy, sz, at, material, palette, tint = null, voxelSize = 1) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  for (let z = 0; z < sz; z++) {
    for (let y = 0; y < sy; y++) {
      for (let x = 0; x < sx; x++) {
        const v = at(x, y, z);
        if (v === 0) continue;
        let hex = palette[v] ?? 0xff00ff;
        if (tint?.has(v)) hex = tint.get(v);
        const col = vary(hex, x, y, z);
        for (const f of FACES) {
          if (at(x + f.n[0], y + f.n[1], z + f.n[2]) !== 0) continue;
          const base = positions.length / 3;
          for (const c of f.c) {
            positions.push((x + c[0]) * voxelSize, (y + c[1]) * voxelSize, (z + c[2]) * voxelSize);
            normals.push(f.n[0], f.n[1], f.n[2]);
            colors.push(col.r * f.shade, col.g * f.shade, col.b * f.shade);
          }
          indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return new THREE.Mesh(geo, material);
}

let sharedMat = null;
export function voxelMaterial() {
  if (!sharedMat) sharedMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  return sharedMat;
}
