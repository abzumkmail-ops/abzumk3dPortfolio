// 1K Map Builder · 02 Bushes, Flowers & Plants (ids 0101-0200)
import { stack, blob, dots, disc, column, crystal, blade, fallen, sparkle, PI, collector } from './shapes.js';
export const PACK = { title: '1K Map Builder · 02 Plants', slug: 'mb1k_02_plants' };
const { add, finish } = collector();

const DIRT = '#6b4225';
// ---------- builders ----------
function bush(T, W, H, { k = 'leaf', k2 = 'leaf2', dot = 'leaf2', n = 8, s = .18, snow } = {}) {
  blob(T, null, 'bush', k, 0, H / 2, 0, W, H, W * .92);
  T.b(null, 'bush_top', k2, W * .55, H * .3, W * .5, 0, H + H * .1, 0);
  if (dot) dots(T, 'bush_dot', dot, 0, H / 2, 0, W, H, W * .92, n, s);
  if (snow) { T.b(null, 'snow', 'snow', W * .7, .07, W * .65, 0, H + .035, 0); T.b(null, 'snow', 'snow', W * .45, .06, W * .4, 0, H * 1.25 + .03, 0); }
}
function stemFlower(T, x, z, h, head, { rz = 0, rx = 0, kind = 'cup', stem = 'stem', center = 'center', s = 1 } = {}) {
  const g = T.g(null, 'flower', x, 0, z, rx, 0, rz);
  T.b(g, 'stem', stem, .05 * s, h, .05 * s, 0, h / 2, 0);
  if (kind === 'cup') { T.b(g, 'petal', head, .2 * s, .2 * s, .2 * s, 0, h + .1 * s, 0); for (const a of T.LR) for (const b of T.LR) T.b(g, 'petal', head, .07 * s, .1 * s, .07 * s, a * .07 * s, h + .25 * s, b * .07 * s); }
  if (kind === 'daisy') { T.b(g, 'petal', head, .28 * s, .04 * s, .09 * s, 0, h, 0); T.b(g, 'petal', head, .09 * s, .045 * s, .28 * s, 0, h, 0); T.b(g, 'center', center, .1 * s, .07 * s, .1 * s, 0, h + .02 * s, 0); }
  if (kind === 'ball') T.b(g, 'petal', head, .16 * s, .16 * s, .16 * s, 0, h + .06 * s, 0);
  if (kind === 'spike') for (let i = 0; i < 4; i++) T.b(g, 'petal', head, (.1 - i * .015) * s, .08 * s, (.1 - i * .015) * s, 0, h - .1 * s + i * .09 * s, 0);
  if (kind === 'trumpet') { T.b(g, 'petal', head, .12 * s, .16 * s, .12 * s, 0, h + .06 * s, 0); T.b(g, 'petal', head, .24 * s, .06 * s, .24 * s, 0, h + .16 * s, 0); T.b(g, 'center', center, .08 * s, .06 * s, .08 * s, 0, h + .2 * s, 0); }
  return g;
}
function leaves(T, x, z, n, h = .3, k = 'leaf') { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + .3; blade(T, k, k, x + Math.cos(a) * .05, z + Math.sin(a) * .05, h, Math.sin(a) * .6, -Math.cos(a) * .6, .1); } }
function patch(T, W, D, k = 'dirt', h = .08) { T.b(null, 'ground', k, W, h, D, 0, h / 2, 0); return h; }
function pot(T, w, h, k = 'pot', k2 = 'pot2') { return stack(T, null, 'pot', k, 0, 0, 0, [[w * .8, .1, w * .8, 0, 0, k2], [w * .9, h - .2, w * .9], [w, .1, w, 0, 0, k2]]); }
function toadstool(T, x, z, s, { stem = 'stem', cap = 'cap', gill = 'gill', spot = 'spot', y0 = 0 } = {}) {
  let y = stack(T, null, 'stem', stem, x, y0, z, [[.36 * s, .2 * s, .36 * s], [.3 * s, .45 * s, .3 * s]]);
  T.b(null, 'gill', gill, .8 * s, .06 * s, .8 * s, x, y + .03 * s, z); y += .06 * s;
  T.b(null, 'cap', cap, 1.0 * s, .2 * s, 1.0 * s, x, y + .1 * s, z); T.b(null, 'cap', cap, .82 * s, .2 * s, .82 * s, x, y + .3 * s, z); T.b(null, 'cap', cap, .52 * s, .12 * s, .52 * s, x, y + .46 * s, z);
  if (spot) for (const [u, v] of [[.25, .25], [-.28, .05], [.05, -.28], [0, 0]]) T.b(null, 'spot', spot, .13 * s, .05 * s, .13 * s, x + u * s, y + (u || v ? .41 : .52) * s, z + v * s);
}

// ===== Bushes (13) =====
for (const [name, W, H, l, l2, snow] of [
  ['Green Bush Small', .9, .7, '#46b94a', '#7ee05a'], ['Green Bush Medium', 1.3, .95, '#46b94a', '#7ee05a'], ['Green Bush Large', 1.9, 1.3, '#46b94a', '#7ee05a'],
  ['Dark Bush Small', .9, .7, '#2f8a44', '#4fae55'], ['Dark Bush Medium', 1.3, .95, '#2f8a44', '#4fae55'], ['Dark Bush Large', 1.9, 1.3, '#2f8a44', '#4fae55'],
  ['Light Bush Small', .9, .7, '#7ed957', '#b8f07a'], ['Light Bush Large', 1.6, 1.1, '#7ed957', '#b8f07a'],
  ['Autumn Bush Orange', 1.3, .95, '#ff8a1f', '#ffb02a'], ['Autumn Bush Yellow', 1.3, .95, '#ffc21f', '#ffe066'], ['Autumn Bush Red', 1.3, .95, '#e8302c', '#ff6b3d'],
  ['Snowy Bush Small', .9, .7, '#4f9a6a', '#6fb88a', true], ['Snowy Bush Large', 1.6, 1.1, '#4f9a6a', '#6fb88a', true]]) {
  add('Bush', name, { leaf: l, leaf2: l2, snow: '#f4fbff' }, (T) => bush(T, W, H, { snow, n: Math.round(W * 7) }));
}
// ===== Berry & flowering bushes (7) =====
for (const [name, l, b, s] of [['Red Berry Bush', '#3aa84a', '#ff2f5a', .13], ['Blueberry Bush', '#2f9a5a', '#3f6bff', .12], ['Purple Berry Bush', '#3aa84a', '#9a3fff', .12], ['Yellow Berry Bush', '#3aa84a', '#ffd21f', .12],
  ['White Flower Bush', '#3aa84a', '#ffffff', .16], ['Pink Flower Bush', '#3aa84a', '#ff6fb0', .16], ['Orange Flower Bush', '#2f9a4a', '#ff8a1f', .16]]) {
  add('Bush', name, { leaf: l, leaf2: '#5fcf55', berry: b }, (T) => { bush(T, 1.3, .95, { dot: null }); dots(T, 'berry', 'berry', 0, .475, 0, 1.3, .95, 1.2, 16, s); });
}
// ===== Hedges (9) =====
const HEDGE = { leaf: '#3fae4a', leaf2: '#5fcf55', dirt: DIRT, bloss: '#ff8ab8', wood: '#c98f4f' };
function hedge(T, L, H, D = .82, x = 0, z = 0, alongZ = false) {
  const b = (n, k, w, h, d, y) => alongZ ? T.b(null, n, k, d, h, w, x, y, z) : T.b(null, n, k, w, h, d, x, y, z);
  b('hedge', 'leaf', L, H - .2, D, .1 + (H - .2) / 2); b('hedge', 'leaf', L - .2, H, D - .16, H / 2 + .02); b('hedge_base', 'dirt', L - .1, .12, D - .1, .06);
  b('hedge_top', 'leaf2', L - .3, .08, D - .3, H + .06);
}
add('Hedge', 'Hedge Short', HEDGE, (T) => hedge(T, 1.6, 1.0));
add('Hedge', 'Hedge Long', HEDGE, (T) => hedge(T, 3.3, 1.0));
add('Hedge', 'Hedge Low', HEDGE, (T) => hedge(T, 2.5, .6, .6));
add('Hedge', 'Hedge Tall', HEDGE, (T) => hedge(T, 2.5, 2.0, 1.0));
add('Hedge', 'Hedge Corner', HEDGE, (T) => { hedge(T, 2.0, 1.0, .82, -.2, 0); hedge(T, 1.6, 1.0, .82, .39, -.8, true); });
add('Hedge', 'Hedge T Junction', HEDGE, (T) => { hedge(T, 3.0, 1.0); hedge(T, 1.2, 1.0, .82, 0, -.95, true); });
add('Hedge', 'Hedge End Post', HEDGE, (T) => { hedge(T, 1.0, 1.0); blob(T, null, 'ball', 'leaf2', 0, 1.35, 0, .6, .5, .6); });
add('Hedge', 'Flowering Hedge', HEDGE, (T) => { hedge(T, 2.5, 1.0); dots(T, 'flower', 'bloss', 0, .5, 0, 2.5, 1.0, .82, 18, .12); });
add('Hedge', 'Hedge Arch', HEDGE, (T) => { for (const s of T.LR) { T.b(null, 'pillar', 'leaf', .8, 2.4, .8, s * 1.0, 1.2, 0); T.b(null, 'pillar', 'leaf2', .66, 2.5, .66, s * 1.0, 1.25, 0); T.b(null, 'pillar_base', 'dirt', .7, .12, .7, s * 1.0, .06, 0); } T.b(null, 'arch', 'leaf', 2.8, .6, .8, 0, 2.7, 0); T.b(null, 'arch', 'leaf2', 2.4, .2, .6, 0, 3.08, 0); dots(T, 'flower', 'bloss', 0, 2.7, 0, 2.8, .6, .8, 8, .12); }, { view: { yaw: .5, pitch: .15 } });
// ===== Topiary (6) =====
const TOP = { leaf: '#2f9a4a', leaf2: '#4fbb5a', dirt: DIRT, stone: '#c8c8d0', bloss: '#ff6fb0' };
add('Topiary', 'Cube Topiary', TOP, (T) => { patch(T, 1.1, 1.1, 'stone', .12); T.b(null, 'cube', 'leaf', 1.0, 1.0, 1.0, 0, .62, 0); T.b(null, 'cube_top', 'leaf2', .8, .06, .8, 0, 1.15, 0); });
add('Topiary', 'Double Ball Topiary', TOP, (T) => { patch(T, .9, .9, 'stone', .12); T.b(null, 'stem', 'dirt', .12, 1.6, .12, 0, .9, 0); blob(T, null, 'ball', 'leaf', 0, .75, 0, .8, .7, .8); blob(T, null, 'ball', 'leaf2', 0, 1.75, 0, .6, .55, .6); });
add('Topiary', 'Spiral Topiary', TOP, (T) => { patch(T, .9, .9, 'stone', .12); for (let i = 0; i < 8; i++) { const w = .8 - i * .08, a = i * .8; T.b(null, 'spiral', i % 2 ? 'leaf2' : 'leaf', w, .28, w, Math.cos(a) * .05, .26 + i * .28, Math.sin(a) * .05, 0, a * .3, 0); } });
add('Topiary', 'Tiered Topiary', TOP, (T) => { patch(T, .9, .9, 'stone', .12); T.b(null, 'stem', 'dirt', .12, 2.0, .12, 0, 1.1, 0); for (const [y, w] of [[.6, .8], [1.4, .6], [2.1, .4]]) blob(T, null, 'tier', 'leaf', 0, y, 0, w, w * .8, w); });
add('Topiary', 'Heart Topiary', TOP, (T) => {
  patch(T, .9, .6, 'stone', .12); T.b(null, 'stem', 'dirt', .12, .5, .12, 0, .35, 0);
  for (const [w, y, xs] of [[.4, .7, 0], [.8, .9, 0], [1.1, 1.15, 0], [.45, 1.42, .27], [.45, 1.42, -.27]]) T.b(null, 'heart', 'leaf', w, .26, .35, xs, y, 0);
  dots(T, 'flower', 'bloss', 0, 1.05, 0, 1.0, .7, .35, 6, .1);
}, { view: { yaw: .4, pitch: .15 } });
add('Topiary', 'Cone Topiary', TOP, (T) => { patch(T, .9, .9, 'stone', .12); [[.9, .35], [.74, .35], [.58, .35], [.42, .35], [.26, .3]].reduce((y, [w, h], i) => { T.b(null, 'cone', i % 2 ? 'leaf2' : 'leaf', w, h, w, 0, y + h / 2, 0); return y + h; }, .12); });
// ===== Flowers (22) =====
const FL = { stem: '#3aa84a', leaf: '#4fc24a', dirt: '#7a4b2a', center: '#ffcb1f' };
for (const [c, hex] of [['Red', '#ff3b4a'], ['Pink', '#ff6fb0'], ['Yellow', '#ffd23a'], ['Purple', '#a05cff'], ['White', '#ffffff']]) {
  add('Flowers', `${c} Tulips`, { ...FL, head: hex }, (T) => { patch(T, .9, .7); for (const [x, z, h, r] of [[-.25, .1, .55, .1], [.05, -.12, .7, 0], [.28, .14, .5, -.12], [0, .22, .45, .05]]) { stemFlower(T, x, z, h, 'head', { rz: r }); } leaves(T, 0, 0, 5, .35); });
}
for (const [c, hex] of [['Red', '#e8202c'], ['Pink', '#ff8ab8'], ['White', '#fff4f4']]) {
  add('Flowers', `${c} Rose Bush`, { leaf: '#2f8a44', leaf2: '#3fa34a', rose: hex, rose2: hex }, (T) => { bush(T, 1.1, .85, { dot: null }); dots(T, 'rose', 'rose', 0, .425, 0, 1.1, .85, 1.0, 14, .16); });
}
add('Flowers', 'Sunflower', { ...FL, petal: '#ffd21f', center: '#7a4b2a' }, (T) => {
  T.b(null, 'stem', 'stem', .1, 1.6, .1, 0, .8, 0);
  for (const s of T.LR) { const l = T.g(null, 'leaf', 0, .6 + (s > 0 ? 0 : .3), 0, 0, 0, -s * 1.1); T.b(l, 'leaf', 'leaf', .16, .42, .06, 0, .25, 0); }
  const h = T.g(null, 'head', 0, 1.75, .05, -.2, 0, 0);
  for (const r of [0, PI / 4]) { const p = T.g(h, 'petals', 0, 0, 0, 0, 0, r); T.b(p, 'petal', 'petal', .16, .8, .05, 0, 0, 0); T.b(p, 'petal', 'petal', .8, .16, .05, 0, 0, .002); }
  T.b(h, 'center', 'center', .38, .38, .1, 0, 0, .04);
}, { view: { yaw: .6, pitch: .15 } });
add('Flowers', 'Sunflower Patch', { ...FL, petal: '#ffd21f', center: '#7a4b2a' }, (T) => {
  patch(T, 1.4, 1.0);
  for (const [x, z, h] of [[-.4, .1, 1.2], [.1, -.2, 1.5], [.45, .2, 1.0]]) { T.b(null, 'stem', 'stem', .08, h, .08, x, h / 2, z); T.b(null, 'petal', 'petal', .5, .5, .05, x, h + .1, z + .05); T.b(null, 'petal', 'petal', .36, .62, .04, x, h + .1, z + .04); T.b(null, 'center', 'center', .26, .26, .08, x, h + .1, z + .09); }
}, { view: { yaw: .5, pitch: .15 } });
for (const [name, hex, kind, n, h] of [['White Daisies', '#ffffff', 'daisy', 7, .35], ['Yellow Daisies', '#ffd23a', 'daisy', 7, .35], ['Lavender', '#9a6bff', 'spike', 9, .5], ['Poppies', '#ff3b2f', 'cup', 6, .45],
  ['Bluebells', '#5b7bff', 'ball', 9, .35], ['Orange Lilies', '#ff8a1f', 'trumpet', 5, .6], ['Daffodils', '#ffe02a', 'trumpet', 6, .45], ['Forget Me Nots', '#6fb8ff', 'ball', 12, .22], ['Red Hibiscus', '#ff2f4a', 'trumpet', 4, .55]]) {
  add('Flowers', name, { ...FL, head: hex, center: kind === 'trumpet' ? '#ffcb1f' : '#ffcb1f', grass: '#5fcf55' }, (T) => {
    patch(T, 1.0, .82, 'grass');
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = .12 + (i % 3) * .1; stemFlower(T, Math.cos(a) * r, Math.sin(a) * r, h * (.8 + T.r() * .4), 'head', { kind, rz: (T.r() - .5) * .3 }); }
    if (kind !== 'daisy') leaves(T, 0, 0, 4, h * .6);
  });
}
for (const [name, cols] of [['Wildflower Meadow', ['#ff3b4a', '#ffd23a', '#ffffff', '#a05cff']], ['Pastel Wildflowers', ['#ffb3d1', '#b3e0ff', '#fff2a6', '#d8b3ff']], ['Warm Wildflowers', ['#ff8a1f', '#ffd23a', '#ff3b2f', '#ffffff']]]) {
  add('Flowers', name, { ...FL, grass: '#5fcf55', f0: cols[0], f1: cols[1], f2: cols[2], f3: cols[3] }, (T) => {
    patch(T, 1.6, 1.2, 'grass');
    for (let i = 0; i < 14; i++) { const x = (T.r() - .5) * 1.4, z = (T.r() - .5) * 1.0; stemFlower(T, x, z, .2 + T.r() * .3, `f${i % 4}`, { kind: i % 3 ? 'ball' : 'daisy', center: 'f1' }); }
    for (let i = 0; i < 6; i++) blade(T, 'stem', 'leaf', (T.r() - .5) * 1.4, (T.r() - .5) * 1.0, .4, (T.r() - .5) * .5, (T.r() - .5) * .5, .07);
  });
}
// ===== Beds & planters (4) =====
add('Planters', 'Tulip Bed', { wood: '#a8743f', wood2: '#8a5a34', dirt: '#6b4225', stem: '#3aa84a', red: '#ff3b4a', yellow: '#ffd23a', pink: '#ff6fb0' }, (T) => {
  for (const s of T.LR) { T.b(null, 'bed_edge', 'wood', 2.0, .3, .12, 0, .15, s * .5); T.b(null, 'bed_edge', 'wood2', .12, .3, .88, s * .94, .15, 0); }
  T.b(null, 'soil', 'dirt', 1.76, .24, .88, 0, .12, 0);
  for (let i = 0; i < 12; i++) { const x = -.75 + (i % 6) * .3, z = i < 6 ? -.2 : .2; stemFlower(T, x, z, .3 + (i % 2) * .08, ['red', 'yellow', 'pink'][i % 3], { s: .9 }).position.y = .24; }
});
add('Planters', 'Round Stone Bed', { stone: '#9aa0aa', stone2: '#7f8798', dirt: '#6b4225', stem: '#3aa84a', head: '#ff6fb0', leaf: '#4fc24a', head2: '#ffffff' }, (T) => {
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; T.b(null, 'stone', i % 2 ? 'stone' : 'stone2', .4, .3, .3, Math.cos(a) * .7, .15, Math.sin(a) * .7, 0, -a, 0); }
  disc(T, null, 'soil', 'dirt', 0, 0, 0, 1.3, .24);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, r = i ? .35 : 0; stemFlower(T, Math.cos(a) * r, Math.sin(a) * r, .35, i % 2 ? 'head' : 'head2', { kind: i % 2 ? 'cup' : 'daisy', center: 'head' }).position.y = .24; }
});
add('Planters', 'Window Box', { box: '#3fa9ff', box2: '#1f7ad6', dirt: '#6b4225', stem: '#3aa84a', leaf: '#4fc24a', head: '#ff3b4a', head2: '#ffd23a' }, (T) => {
  stack(T, null, 'box', 'box', 0, 0, 0, [[1.4, .3, .4], [1.5, .06, .46, 0, 0, 'box2']]);
  T.b(null, 'soil', 'dirt', 1.3, .04, .32, 0, .37, 0);
  for (let i = 0; i < 6; i++) stemFlower(T, -.55 + i * .22, 0, .25, i % 2 ? 'head' : 'head2', { kind: 'cup', s: .8 }).position.y = .36;
  for (const s of T.LR) T.b(null, 'trail', 'leaf', .08, .3, .06, s * .5, .2, .24);
}, { view: { yaw: .5, pitch: .2 } });
add('Planters', 'Barrel Planter', { wood: '#a8743f', band: '#5b5f6e', dirt: '#6b4225', leaf: '#3fae4a', leaf2: '#5fcf55', head: '#ff8ab8' }, (T) => {
  column(T, null, 'barrel', 'wood', 0, 0, 0, .9, .6); for (const y of [.12, .45]) disc(T, null, 'band', 'band', 0, y, 0, .92, .06);
  blob(T, null, 'plants', 'leaf', 0, .8, 0, .8, .5, .8); dots(T, 'flower', 'head', 0, .8, 0, .8, .5, .8, 10, .12);
});
// ===== Potted plants (8) =====
const POT = { pot: '#d9743a', pot2: '#b85a2a', dirt: '#5a3a22' };
add('Potted', 'Snake Plant', { ...POT, leaf: '#2f8a44', leaf2: '#c8e05a' }, (T) => { const y = pot(T, .5, .45); for (let i = 0; i < 6; i++) { const a = i * 1.1; const g = T.g(null, 'leaf', Math.cos(a) * .08, y, Math.sin(a) * .08, Math.sin(a) * .15, 0, -Math.cos(a) * .15); T.b(g, 'leaf', 'leaf', .1, .7 + (i % 3) * .15, .04, 0, .4, 0); T.b(g, 'leaf_edge', 'leaf2', .12, .04, .05, 0, .3, 0); } });
add('Potted', 'Potted Fern', { ...POT, leaf: '#3faf4a', leaf2: '#6fd65a' }, (T) => { const y = pot(T, .55, .45); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, g = T.g(null, 'frond', 0, y, 0, 0, a, 0); T.b(g, 'frond', i % 2 ? 'leaf' : 'leaf2', .14, .05, .4, 0, .12, .2, -.5, 0, 0); T.b(g, 'frond', 'leaf', .1, .05, .3, 0, .1, .48, .3, 0, 0); } });
add('Potted', 'Monstera', { ...POT, pot: '#e8ecf6', pot2: '#aab3c4', leaf: '#2f9a4a', leaf2: '#4fbb5a', stem: '#3a8a3a' }, (T) => { const y = pot(T, .6, .5); for (let i = 0; i < 5; i++) { const a = i * 1.3, g = T.g(null, 'leaf', 0, y, 0, Math.sin(a) * .5, 0, -Math.cos(a) * .5); T.b(g, 'stem', 'stem', .05, .6, .05, 0, .3, 0); T.b(g, 'leaf', i % 2 ? 'leaf' : 'leaf2', .4, .06, .34, 0, .62, 0); T.b(g, 'leaf_split', 'leaf', .3, .065, .1, .05, .62, .2); } });
add('Potted', 'Potted Cactus', { ...POT, cactus: '#5fc24a', rib: '#3fa34a', flower: '#ff6fb0' }, (T) => { const y = pot(T, .5, .4); column(T, null, 'cactus', 'cactus', 0, y, 0, .3, .55); T.b(null, 'rib', 'rib', .32, .5, .06, 0, y + .25, 0); T.b(null, 'arm', 'cactus', .14, .2, .14, .2, y + .3, 0); T.b(null, 'arm', 'cactus', .12, .14, .12, .24, y + .42, 0); T.b(null, 'flower', 'flower', .1, .06, .1, 0, y + .58, 0); });
add('Potted', 'Succulent Pot', { ...POT, pot: '#8ad8ff', pot2: '#3fa9ff', leaf: '#7fd6a0', leaf2: '#b0f0c8', tip: '#ff8ab8' }, (T) => { const y = pot(T, .6, .3); for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const a = i / (6 - r) * PI * 2 + r, d = .2 - r * .07; T.b(null, 'rosette', r % 2 ? 'leaf2' : 'leaf', .12, .1, .12, Math.cos(a) * d, y + .05 + r * .07, Math.sin(a) * d, 0, a, 0); } T.b(null, 'tip', 'tip', .08, .08, .08, 0, y + .26, 0); });
add('Potted', 'Red Flower Pot', { ...POT, stem: '#3aa84a', leaf: '#4fc24a', head: '#ff3b4a' }, (T) => { const y = pot(T, .5, .4); for (let i = 0; i < 5; i++) { const a = i * 1.26, r = i ? .12 : 0; stemFlower(T, Math.cos(a) * r, Math.sin(a) * r, .3, 'head').position.y = y; } leaves(T, 0, 0, 4, .25); });
add('Potted', 'Yellow Flower Pot', { ...POT, pot: '#3fa9ff', pot2: '#1f7ad6', stem: '#3aa84a', leaf: '#4fc24a', head: '#ffd23a', center: '#ff8a1f' }, (T) => { const y = pot(T, .5, .4); for (let i = 0; i < 5; i++) { const a = i * 1.26, r = i ? .13 : 0; stemFlower(T, Math.cos(a) * r, Math.sin(a) * r, .3, 'head', { kind: 'daisy' }).position.y = y; } });
add('Potted', 'Hanging Basket', { basket: '#a8743f', chain: '#5b5f6e', leaf: '#3fae4a', leaf2: '#5fcf55', head: '#ff6fb0', head2: '#ffffff' }, (T) => {
  stack(T, null, 'basket', 'basket', 0, .5, 0, [[.4, .12, .4], [.6, .2, .6]]);
  blob(T, null, 'plants', 'leaf', 0, .9, 0, .7, .3, .7); dots(T, 'flower', 'head', 0, .9, 0, .7, .3, .7, 8, .1); dots(T, 'flower', 'head2', 0, .9, 0, .7, .3, .7, 5, .1);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; T.b(null, 'trail', 'leaf2', .07, .45, .07, Math.cos(a) * .3, .55, Math.sin(a) * .3); }
  for (const a of [0, 2.1, 4.2]) T.b(null, 'chain', 'chain', .03, .9, .03, Math.cos(a) * .25, 1.25, Math.sin(a) * .25);
  T.b(null, 'hook', 'chain', .1, .1, .1, 0, 1.72, 0);
});
// ===== Ferns & grass (10) =====
for (const [name, l, l2, s] of [['Fern Small', '#3faf4a', '#6fd65a', .7], ['Fern Large', '#3faf4a', '#6fd65a', 1.2], ['Dark Fern', '#2a7a3a', '#3f9a4a', 1.0]]) {
  add('Ground Cover', name, { leaf: l, leaf2: l2, dirt: DIRT }, (T) => { for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, g = T.g(null, 'frond', 0, 0, 0, 0, a, 0); for (let j = 0; j < 3; j++) T.b(g, 'frond', j % 2 ? 'leaf2' : 'leaf', (.22 - j * .05) * s, .05, .3 * s, 0, (.25 - j * .1) * s, (.2 + j * .28) * s, -.4 + j * .35, 0, 0); } });
}
for (const [name, g1, g2, n, h, W] of [['Grass Tuft', '#5fcf55', '#8ee86a', 9, .5, .5], ['Dry Grass Tuft', '#c8b85a', '#e0d27a', 9, .5, .5], ['Blue Grass Tuft', '#4fb8a0', '#7fd6c0', 9, .5, .5], ['Tall Grass', '#4fb84a', '#7fd65a', 14, 1.1, .8], ['Grass Patch', '#5fcf55', '#8ee86a', 24, .4, 1.6]]) {
  add('Ground Cover', name, { grass: g1, grass2: g2, dirt: DIRT }, (T) => { T.b(null, 'dirt', 'dirt', W, .06, W * .9, 0, .03, 0); for (let i = 0; i < n; i++) { const x = (T.r() - .5) * W * .8, z = (T.r() - .5) * W * .7, a = Math.atan2(z, x); blade(T, i % 2 ? 'grass' : 'grass2', 'grass2', x, z, h * (.7 + T.r() * .5), Math.sin(a) * .3, -Math.cos(a) * .3); } });
}
add('Ground Cover', 'Cattail Reeds', { grass: '#4fb84a', grass2: '#7fd65a', stem: '#5a9a3a', tail: '#7a4b2a', mud: '#5a3f2e' }, (T) => {
  T.b(null, 'mud', 'mud', .8, .06, .7, 0, .03, 0);
  for (const [x, z, h, r] of [[-.15, .05, 1.3, .08], [.1, -.08, 1.5, -.05], [.22, .15, 1.1, -.12], [-.3, -.15, 1.0, .15]]) { const g = T.g(null, 'cattail', x, 0, z, 0, 0, r); T.b(g, 'stem', 'stem', .05, h, .05, 0, h / 2, 0); T.b(g, 'cattail', 'tail', .12, .32, .12, 0, h - .1, 0); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; blade(T, 'grass', 'grass2', Math.cos(a) * .22, Math.sin(a) * .2, .7 + T.r() * .4, Math.sin(a) * .3, -Math.cos(a) * .3); }
});
add('Ground Cover', 'Reeds', { grass: '#7aa84a', grass2: '#a8c86a', mud: '#5a3f2e' }, (T) => { T.b(null, 'mud', 'mud', .8, .06, .7, 0, .03, 0); for (let i = 0; i < 14; i++) { const x = (T.r() - .5) * .6, z = (T.r() - .5) * .5; blade(T, 'grass', 'grass2', x, z, 1.0 + T.r() * .6, (T.r() - .5) * .3, (T.r() - .5) * .3, .07); } });
// ===== Vines (2) =====
add('Vines', 'Ivy Wall', { stone: '#9aa0aa', stone2: '#7f8798', leaf: '#3fae4a', leaf2: '#5fcf55' }, (T) => {
  T.b(null, 'wall', 'stone', 2.0, 2.0, .3, 0, 1.0, 0);
  for (let i = 0; i < 6; i++) T.b(null, 'brick_line', 'stone2', 2.02, .04, .32, 0, .33 * (i + 1), 0);
  for (let i = 0; i < 40; i++) { const x = (T.r() - .5) * 1.8, y = .1 + T.r() * 1.85 * (1 - Math.abs(x) * .35); T.b(null, 'ivy', i % 3 ? 'leaf' : 'leaf2', .16, .14, .06, x, y, .17); }
}, { view: { yaw: .45, pitch: .15 } });
add('Vines', 'Vine Trellis', { wood: '#e8dcc8', leaf: '#3fae4a', leaf2: '#5fcf55', head: '#b07bff' }, (T) => {
  for (const s of T.LR) T.b(null, 'post', 'wood', .1, 2.2, .1, s * .7, 1.1, 0);
  for (let i = 0; i < 5; i++) T.b(null, 'slat', 'wood', 1.5, .06, .06, 0, .4 + i * .42, 0);
  for (const x of [-.35, 0, .35]) T.b(null, 'slat', 'wood', .06, 2.0, .06, x, 1.1, 0);
  for (let i = 0; i < 30; i++) { const x = (T.r() - .5) * 1.4, y = .1 + T.r() * 2.0; T.b(null, 'vine', i % 3 ? 'leaf' : 'leaf2', .14, .12, .08, x, y, .07); if (i % 4 === 0) T.b(null, 'flower', 'head', .1, .1, .06, x + .06, y + .05, .1); }
}, { view: { yaw: .45, pitch: .15 } });
// ===== Water plants (4) =====
const WATER = { pad: '#3faf4a', pad2: '#2f8a44', water: '#3fa9ff', petal: '#ff9ad0', petal2: '#ffffff', center: '#ffd23a' };
const lilyPad = (T, x, z, s, ry) => { const g = T.g(null, 'lily_pad', x, 0, z, 0, ry, 0); T.b(g, 'pad', 'pad', .6 * s, .04, .44 * s, 0, .02, 0); T.b(g, 'pad', 'pad', .44 * s, .04, .6 * s, 0, .02, 0); T.b(g, 'notch', 'pad2', .1 * s, .045, .3 * s, .1 * s, .02, .15 * s); };
const lily = (T, x, z, k) => { T.b(null, 'lily', k, .22, .1, .22, x, .09, z); for (const a of T.LR) for (const b of T.LR) T.b(null, 'lily_petal', k, .08, .14, .08, x + a * .09, .16, z + b * .09); T.b(null, 'center', 'center', .08, .06, .08, x, .17, z); };
add('Water Plants', 'Lily Pad', WATER, (T) => lilyPad(T, 0, 0, 1.4, .3));
add('Water Plants', 'Lily Pad with Flower', WATER, (T) => { lilyPad(T, 0, 0, 1.4, .3); lily(T, -.1, -.05, 'petal'); });
add('Water Plants', 'Lily Pad Cluster', WATER, (T) => { lilyPad(T, 0, 0, 1.2, .3); lilyPad(T, .7, .3, .8, 1.5); lilyPad(T, -.6, .4, .9, 2.5); lilyPad(T, .2, -.7, .7, 4); lily(T, .7, .3, 'petal2'); lily(T, -.1, -.05, 'petal'); });
add('Water Plants', 'Lotus', { ...WATER, stem: '#3a8a3a' }, (T) => { lilyPad(T, .3, .2, 1.0, .5); T.b(null, 'stem', 'stem', .05, .5, .05, 0, .25, 0); stack(T, null, 'lotus', 'petal', 0, .5, 0, [[.3, .12, .3], [.42, .1, .42], [.3, .1, .3, 0, 0, 'petal2'], [.12, .06, .12, 0, 0, 'center']]); });
// ===== Desert plants (6) =====
const DES = { cactus: '#4fb84a', rib: '#3a9a3e', flower: '#ff6fb0', sand: '#f0d08a' };
function cactusCol(T, x, y, z, w, h) { T.b(null, 'cactus', 'cactus', w, h, w * .78, x, y + h / 2, z); T.b(null, 'cactus', 'cactus', w * .78, h, w, x, y + h / 2, z); T.b(null, 'rib', 'rib', w * 1.04, h - .06, w * .16, x, y + h / 2 - .03, z); T.b(null, 'cactus_cap', 'cactus', w * .6, .1, w * .6, x, y + h + .05, z); }
add('Desert', 'Saguaro', DES, (T) => { patch(T, .9, .9, 'sand', .06); cactusCol(T, 0, 0, 0, .5, 2.6); for (const [s, y, h] of [[1, .9, .9], [-1, 1.3, .7]]) { T.b(null, 'arm', 'cactus', .34, .34, .5, 0, y, s * .45); cactusCol(T, 0, y - .1, s * .62, .32, h); } T.b(null, 'flower', 'flower', .16, .1, .16, .08, 2.75, .05); });
add('Desert', 'Barrel Cactus', { ...DES, flower: '#ffd23a' }, (T) => { patch(T, .9, .9, 'sand', .06); for (const [w, h, y] of [[.5, .12, .06], [.7, .44, .18], [.55, .12, .62]]) { T.b(null, 'barrel', 'cactus', w, h, w * .78, 0, y + h / 2, 0); T.b(null, 'barrel', 'cactus', w * .78, h, w, 0, y + h / 2, 0); } T.b(null, 'rib', 'rib', .74, .4, .1, 0, .4, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; T.b(null, 'flower', 'flower', .1, .1, .1, Math.cos(a) * .14, .79, Math.sin(a) * .14); } });
add('Desert', 'Prickly Pear', { ...DES, cactus: '#6fcf55', rib: '#4fb84a', fruit: '#ff3f8a' }, (T) => {
  patch(T, .9, .6, 'sand', .06);
  const pad = (par, x, y, rz, w, h) => { const g = T.g(par, 'pad', x, y, 0, 0, 0, rz); T.b(g, 'pad', 'cactus', w, h, .14, 0, h / 2, 0); T.b(g, 'pad', 'rib', w * .7, h * .85, .17, 0, h / 2, 0); return g; };
  const p = pad(null, 0, .04, 0, .5, .66), l = pad(p, -.1, .6, .55, .42, .52), r = pad(p, .1, .6, -.5, .4, .5); pad(l, .05, .45, -.25, .3, .36);
  for (const [g, x, y] of [[r, -.08, .52], [r, .1, .48], [l, .12, .5], [p, .2, .64]]) T.b(g, 'fruit', 'fruit', .1, .12, .1, x, y, 0);
}, { view: { yaw: .5, pitch: .18 } });
add('Desert', 'Agave', { leaf: '#6fa88a', leaf2: '#8fc8a8', sand: '#f0d08a' }, (T) => { patch(T, 1.0, 1.0, 'sand', .06); for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + r * .45, g = T.g(null, 'leaf', 0, .06, 0, 0, a, 0); T.b(g, 'leaf', r ? 'leaf2' : 'leaf', .16, .7 - r * .2, .08, 0, .3, .12, .55 - r * .3, 0, 0); } });
add('Desert', 'Aloe', { leaf: '#5fa86a', leaf2: '#7fc88a', spot: '#d8f0d8', pot: '#d9743a', pot2: '#b85a2a', dirt: '#5a3a22' }, (T) => { const y = pot(T, .55, .35); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, g = T.g(null, 'leaf', 0, y, 0, 0, a, 0); T.b(g, 'leaf', i % 2 ? 'leaf' : 'leaf2', .1, .5, .06, 0, .22, .1, .5, 0, 0); } });
add('Desert', 'Desert Shrub', { twig: '#a8844f', leaf: '#a8b85a', leaf2: '#c8c87a', sand: '#f0d08a' }, (T) => { patch(T, 1.0, 1.0, 'sand', .06); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, g = T.g(null, 'twig', 0, .05, 0, Math.sin(a) * .7, 0, -Math.cos(a) * .7); T.b(g, 'twig', 'twig', .05, .6, .05, 0, .3, 0); T.b(g, 'tuft', i % 2 ? 'leaf' : 'leaf2', .16, .14, .16, 0, .6, 0); } });
// ===== Mushrooms (4) =====
const MUSH = { stem: '#fff4e0', cap: '#ff3b3f', gill: '#ffd9c2', spot: '#ffffff', dirt: DIRT, moss: '#5fc24a' };
add('Mushrooms', 'Red Toadstool', MUSH, (T) => toadstool(T, 0, 0, 1));
add('Mushrooms', 'Brown Mushrooms', { ...MUSH, cap: '#9a5a2e', gill: '#e8c79a', stem: '#f2dcb0' }, (T) => { toadstool(T, 0, 0, .7, { spot: null }); toadstool(T, .45, .3, .45, { spot: null }); toadstool(T, -.4, .25, .35, { spot: null }); });
add('Mushrooms', 'Mushroom Ring', MUSH, (T) => { T.b(null, 'moss', 'moss', 1.6, .04, 1.6, 0, .02, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; toadstool(T, Math.cos(a) * .6, Math.sin(a) * .6, .22 + (i % 3) * .05, { y0: .04 }); } });
add('Mushrooms', 'Glow Mushrooms', { stem: '#e6f4ff', cap: '#2f63c9', gill: '#a6d8ff', glowSpot: '#3ff6ff', dirt: '#3a2b4a' }, (T) => { patch(T, .9, .7, 'dirt'); toadstool(T, -.1, -.08, .5, { spot: 'glowSpot', y0: .08 }); toadstool(T, .3, .18, .32, { spot: 'glowSpot', y0: .08 }); toadstool(T, -.32, .24, .24, { spot: 'glowSpot', y0: .08 }); });
// ===== Fantasy plants (5) =====
add('Fantasy', 'Glow Flower', { stem: '#2f8a6a', leaf: '#3faf8a', glowPetal: '#3ff6ff', glowCore: '#ffffff' }, (T) => { T.b(null, 'stem', 'stem', .08, 1.0, .08, 0, .5, 0); leaves(T, 0, 0, 4, .4); for (const a of T.LR) for (const b of T.LR) T.b(null, 'petal', 'glowPetal', .16, .1, .16, a * .12, 1.05, b * .12); T.b(null, 'core', 'glowCore', .14, .14, .14, 0, 1.08, 0); });
add('Fantasy', 'Crystal Flower', { stem: '#5b5f7a', crystal: '#b07bff', tip: '#e2ccff', leaf: '#7a5fbf' }, (T) => { T.b(null, 'stem', 'stem', .08, .8, .08, 0, .4, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; crystal(T, null, 'crystal', 'tip', .1, .25, Math.cos(a) * .1, .8, Math.sin(a) * .1, Math.sin(a) * .7, -Math.cos(a) * .7); } crystal(T, null, 'crystal', 'tip', .12, .3, 0, .8, 0); leaves(T, 0, 0, 3, .3); });
add('Fantasy', 'Venus Flytrap', { stem: '#3a9a3a', trap: '#5fcf4a', inner: '#ff4a6a', tooth: '#ffffff', pot: '#7a5a3e', pot2: '#5e432e', dirt: '#3a2b20' }, (T) => {
  const y = pot(T, .7, .45);
  for (const [x, rz, h] of [[0, 0, .5], [-.18, .4, .35], [.18, -.4, .38]]) {
    const g = T.g(null, 'trap', x, y, 0, 0, 0, rz); T.b(g, 'stem', 'stem', .06, h, .06, 0, h / 2, 0);
    for (const s of T.LR) { const j = T.g(g, 'jaw', 0, h, 0, s * .45, 0, 0); T.b(j, 'jaw', 'trap', .22, .06, .2, 0, 0, s * .1); T.b(j, 'jaw_inner', 'inner', .18, .065, .16, 0, s * .005, s * .09); for (const t of [-.06, 0, .06]) T.b(j, 'tooth', 'tooth', .025, .06, .025, t, 0, s * .2); }
  }
});
add('Fantasy', 'Giant Flower', { stem: '#3a9a3a', leaf: '#4fc24a', petal: '#ff3b5c', spot: '#ffffff', center: '#ffcb1f' }, (T) => {
  T.b(null, 'stem', 'stem', .18, 1.6, .18, 0, .8, 0);
  for (const s of T.LR) { const l = T.g(null, 'leaf', 0, .5, 0, 0, 0, -s * 1.0); T.b(l, 'leaf', 'leaf', .3, .8, .08, 0, .4, 0); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, g = T.g(null, 'petal', 0, 1.65, 0, 0, a, 0); T.b(g, 'petal', 'petal', .45, .1, .6, 0, 0, .45, -.25, 0, 0); T.b(g, 'petal_spot', 'spot', .12, .11, .12, 0, .02, .5, -.25, 0, 0); }
  T.b(null, 'center', 'center', .4, .2, .4, 0, 1.75, 0);
});
add('Fantasy', 'Moon Flower', { stem: '#2a4a6a', leaf: '#3a6a8a', glowPetal: '#d8e8ff', glowCore: '#fff2a6' }, (T) => {
  T.b(null, 'stem', 'stem', .07, .9, .07, 0, .45, 0); leaves(T, 0, 0, 5, .35);
  T.b(null, 'petal', 'glowPetal', .5, .06, .2, 0, .95, 0); T.b(null, 'petal', 'glowPetal', .2, .06, .5, 0, .95, 0); T.b(null, 'petal', 'glowPetal', .36, .07, .36, 0, .95, 0, 0, PI / 4, 0);
  T.b(null, 'core', 'glowCore', .12, .1, .12, 0, 1.02, 0); sparkle(T, 'glowCore', .35, 1.3, .1, .12);
});

export const DEFS = finish(100);
