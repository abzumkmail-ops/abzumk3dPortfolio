// Viewer: model list, orbit controls, stats, icon thumbnails, downloads.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildFish, textureReady } from './fish-build.js';
import { makeIconRenderer } from './icons.js';
import { exportPack, saveBlob } from './export.js';
import { DEFS, PACK } from './models.js';

const CHIPS = ['#3fa9ff', '#ff8a1f', '#b07bff', '#2fd8c8', '#7ee05a', '#ff6b3d', '#ffb02a'];
const groups = [...new Set(DEFS.map((d) => d.group))], chip = (g) => CHIPS[groups.indexOf(g) % CHIPS.length];
const $ = (s) => document.querySelector(s);

const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a2038');
scene.add(new THREE.HemisphereLight(0xffffff, 0x4a5a80, 2.0));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 6, 5); scene.add(key);
const fill = new THREE.DirectionalLight(0xbfe0ff, 1.0); fill.position.set(-5, 2, 3); scene.add(fill);
const grid = new THREE.GridHelper(6, 36, 0x3a4478, 0x262d52); scene.add(grid); // 1/6 m cells ~ 1 tile
const cam = new THREE.PerspectiveCamera(35, 1, .05, 200);
const controls = new OrbitControls(cam, canvas); controls.enableDamping = true;

const iconCache = new Map(); let iconR = null;
async function iconsFor(def) {
  if (iconCache.has(def.id)) return iconCache.get(def.id);
  iconR = iconR || makeIconRenderer();
  const b = buildFish(def), png = await iconR.render(b.root, def, 512);
  b.root.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose()));
  const urls = png.map((u8) => URL.createObjectURL(new Blob([u8], { type: 'image/png' })));
  iconCache.set(def.id, urls); return urls;
}

let sel = 0, current = null;
function select(i) {
  sel = (i + DEFS.length) % DEFS.length;
  document.querySelectorAll('#list li').forEach((li, j) => li.classList.toggle('sel', j === sel));
  document.querySelectorAll('#list li')[sel].scrollIntoView({ block: 'nearest' });
  const def = DEFS[sel];
  if (current) { scene.remove(current.root); current.root.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose())); }
  current = buildFish(def); scene.add(current.root); applyWire();
  const d = current.dims, h = d.y;
  const L = Math.max(d.x, d.y, d.z);
  controls.target.set(0, h / 2, 0); cam.position.set(Math.sin(1.05) * 3.6 * L, h * .5 + 1.2 * L, Math.cos(1.05) * 3.6 * L); controls.update();
  $('#info').innerHTML = `<h2>${def.name}</h2><span class="chip" style="background:${chip(def.group)}">${def.group}</span>
    <table style="margin-top:8px">
    <tr><td>Size</td><td>${d.x.toFixed(2)} × ${d.y.toFixed(2)} × ${d.z.toFixed(2)} m (longest ${Math.max(d.x, d.y, d.z).toFixed(2)} m)</td></tr>
    <tr><td>Triangles</td><td>${current.tris}</td></tr>
    <tr><td>Parts</td><td>${current.parts} (${current.culled} faces culled)</td></tr>
    <tr><td>Bones</td><td>${current.rig ? current.rig.info.map((b) => b.name).join(', ') : '-'}</td></tr>
    <tr><td>Animations</td><td>${def.clips.map((c) => `${c.name} ${c.dur}s`).join(' · ')}</td></tr>
    <tr><td>Meshes</td><td>${current.mats.length} · ${current.mats.join(', ')}</td></tr></table>`;
  $('#dlOne').textContent = `Download this model · ${def.name}`;
  $('#icons').innerHTML = '';
  iconsFor(def).then(([a, b]) => { if (DEFS[sel] === def) $('#icons').innerHTML = `<figure><img src="${a}" alt="">icon_1</figure><figure><img src="${b}" alt="">icon_2</figure>`; });
}
function applyWire() { const w = $('#wire').checked; current && current.root.traverse((o) => o.isMesh && (o.material.wireframe = w)); }
$('#wire').onchange = applyWire;

function resize() { const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { select(sel + 1); e.preventDefault(); }
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { select(sel - 1); e.preventDefault(); }
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  if (current) current.root.rotation.y = $('#spin').checked ? t * .5 : 0;
  if (current && current.rig) { // play the selected clip exactly as it is baked into the FBX
    const clip = current.def.clips.find((c) => c.name === $('#clip').value) || current.def.clips[0], f = clip.sample(t % clip.dur);
    current.rig.info.forEach((b, i) => { const B = current.rig.bones[i], s = f[b.name] || {}, pp = b.parent >= 0 ? current.rig.info[b.parent].pos : [0, 0, 0];
      B.rotation.set(...(s.r || [0, 0, 0])); B.position.set(b.pos[0] - pp[0] + ((s.p || [])[0] || 0), b.pos[1] - pp[1] + ((s.p || [])[1] || 0), b.pos[2] - pp[2] + ((s.p || [])[2] || 0)); });
  }
  controls.update(); renderer.render(scene, cam);
});

const dlAll = $('#dlAll'), dlOne = $('#dlOne');
const allLabel = () => `Download all ${DEFS.length} · rigged FBX + Idle/Walk + icons`;
dlAll.onclick = async () => {
  dlAll.disabled = dlOne.disabled = true;
  try {
    const zip = await exportPack(DEFS, (i, n, d) => (dlAll.textContent = `Packing ${i + 1} / ${n} · ${d.name}…`), `${PACK.slug}_pack_${DEFS.length}`);
    saveBlob(zip, `${PACK.slug}_pack_${DEFS.length}.zip`);
  } catch (e) { console.error(e); alert('Export failed: ' + e.message); }
  dlAll.textContent = allLabel(); dlAll.disabled = dlOne.disabled = false;
};
dlOne.onclick = async () => {
  const def = DEFS[sel], base = `${String(def.id).padStart(2, '0')}_${def.slug}`, old = dlOne.textContent;
  dlAll.disabled = dlOne.disabled = true; dlOne.textContent = `Packing · ${def.name}…`;
  try { saveBlob(await exportPack([def], null, base), `${base}.zip`); } catch (e) { console.error(e); alert('Export failed: ' + e.message); }
  dlOne.textContent = old; dlAll.disabled = dlOne.disabled = false;
};

(async () => {
  await textureReady();
  document.title = `${PACK.title} · Stud Style Pack`; $('#title').textContent = PACK.title;
  $('#sub').textContent = `Stud style pack · ${DEFS.length} rigged animals · Idle + Walk`;
  dlAll.textContent = allLabel();
  $('#list').innerHTML = DEFS.map((d) => `<li><img alt=""><div><div class="nm">${d.name}</div><span class="chip" style="background:${chip(d.group)}">${d.group}</span></div></li>`).join('');
  document.querySelectorAll('#list li').forEach((li, i) => (li.onclick = () => select(i)));
  resize(); select(0);
  for (let i = 0; i < DEFS.length; i++) { const [a] = await iconsFor(DEFS[i]); document.querySelectorAll('#list img')[i].src = a; }
  window.__ready = true; // used by scripts/check.mjs
})();
