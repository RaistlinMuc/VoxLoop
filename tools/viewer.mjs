// VoxLoop model viewer: renders a model JSON written by the render tool.
// Params: ?data=<name>&az=30&el=18&dist=auto&anchors=1&dark=1&water=1&bg=light&spin=1
import * as THREE from 'three';
import { gridToMesh, voxelMaterial } from './mesher.mjs';

const params = new URLSearchParams(location.search);
const dataName = params.get('data') ?? 'ship_sloop';
const az = (Number(params.get('az') ?? 30) * Math.PI) / 180;
const el = (Number(params.get('el') ?? 18) * Math.PI) / 180;
const showAnchors = params.get('anchors') === '1';
const dark = params.get('dark') === '1';
const showWater = params.get('water') !== '0';
const spin = params.get('spin') === '1';
const lightBg = params.get('bg') === 'light';

const [model, paletteJson] = await Promise.all([
  fetch(`/tools/.tmp/${dataName}.json`).then((r) => r.json()),
  fetch(`/src/palette.json`).then((r) => r.json()),
]);
const palette = paletteJson.colors.map((c) => Number(c));
// grid as base64 -> Uint8Array
const bin = atob(model.grid);
const grid = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) grid[i] = bin.charCodeAt(i);

if (lightBg) document.body.classList.add('light');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(dark ? 0x05070a : lightBg ? 0xdfe6ec : 0x22303c);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);

if (!dark) {
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
  sun.position.set(-40, 60, 30);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbfd8e8, 0.8);
  fill.position.set(50, 20, -40);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0x50607a, 0.7));
}

const gridHelper = new THREE.GridHelper(40, 40, 0x3a4a5a, 0x2a3a48);
if (!dark && !lightBg) scene.add(gridHelper);

const vs = model.voxelSize ?? 1;
const sizeMax = Math.max(model.sx, model.sy, model.sz) * vs;
const at = (x, y, z) => {
  if (x < 0 || y < 0 || z < 0 || x >= model.sx || y >= model.sy || z >= model.sz) return 0;
  return grid[x + model.sx * (y + model.sy * z)];
};
const mesh = gridToMesh(model.sx, model.sy, model.sz, at, voxelMaterial(), palette, null, vs);
mesh.position.set(-model.sx / 2 * vs, 0, -model.sz / 2 * vs);
scene.add(mesh);

const info = [];
if (model.deckY !== undefined && showWater) {
  const wl = (model.waterlineY + 1) * vs;
  const wGeo = new THREE.PlaneGeometry(sizeMax * 2.2, sizeMax * 2.2);
  wGeo.rotateX(-Math.PI / 2);
  const wasser = new THREE.Mesh(wGeo, new THREE.MeshBasicMaterial({
    color: 0x2a6fb0, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false,
  }));
  wasser.position.y = wl;
  scene.add(wasser);
  info.push(`waterline at y=${wl.toFixed(2)} (voxelSize ${vs})`);
}

if (dark && model.deckY !== undefined) {
  const bilge = new THREE.PointLight(0xffe0a0, 60, sizeMax * 2, 1.6);
  bilge.position.set(0, (model.deckY - 1.5) * vs, 0);
  scene.add(bilge);
  scene.add(new THREE.AmbientLight(0x101018, 0.3));
  info.push('bilge light on — leaks would glow');
}

if (showAnchors && model.anchors) {
  const colors = { cannon: 0xff4040, flag: 0x40ff80, door: 0x4080ff };
  let i = 0;
  for (const [name, list] of Object.entries(model.anchors)) {
    for (const a of list) {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.5),
        new THREE.MeshBasicMaterial({ color: colors[name] ?? 0xffff40 }),
      );
      marker.position.set((a.x + 0.5 - model.sx / 2) * vs, (a.y + 0.5) * vs, (a.z + 0.5 - model.sz / 2) * vs);
      scene.add(marker);
      i++;
    }
  }
  info.push(`anchors: ${i}`);
}

let solid = 0;
for (let k = 0; k < grid.length; k++) if (grid[k] !== 0) solid++;
info.push(`${model.name}: ${model.sx}×${model.sy}×${model.sz} @${vs}m, ${solid} voxels`);
info.unshift(model.problems?.length ? `Validator: ${model.problems.length} problem(s):\n- ${model.problems.join('\n- ')}` : 'Validator: OK');

const dist = params.get('dist') && params.get('dist') !== 'auto'
  ? Number(params.get('dist'))
  : sizeMax * 1.35;
const cy = Math.max(2, model.sy * vs * 0.45);

function renderFrame(time = 0) {
  const azNow = spin ? az + time * 0.0005 : az;
  camera.position.set(
    Math.cos(azNow) * Math.cos(el) * dist,
    Math.sin(el) * dist + 2,
    Math.sin(azNow) * Math.cos(el) * dist,
  );
  camera.lookAt(0, cy * 0.6, 0);
  renderer.render(scene, camera);
}

document.getElementById('info').textContent = info.join('\n');

if (spin) {
  renderer.setAnimationLoop((t) => renderFrame(t));
} else {
  renderFrame();
  window.__vpReady = true;
}
