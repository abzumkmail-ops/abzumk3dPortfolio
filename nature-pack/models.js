// Nature Pack: 50 stud-style environment props. Front = +Z, Y up, rests on Y = 0.
// Every model is designed in real metres (scale 1), so one stud tile = 0.165 m everywhere.
export const PACK = { title: 'Nature Pack', slug: 'nature' };

const SQ = Math.SQRT2;

// ---------- shared helpers ----------
// stack boxes upward from y; layer = [w, h, d, dx?, dz?, key?]; returns the top y
function stack(T, par, name, key, x, y, z, layers) {
  for (const [w, h, d, dx = 0, dz = 0, k] of layers) { T.b(par, name, k || key, w, h, d, x + dx, y + h / 2, z + dz); y += h; }
  return y;
}
// rounded lump made of 3 crossed boxes, centred at (x, y, z)
function blob(T, par, name, key, x, y, z, W, H, D) {
  T.b(par, name, key, W * .8, H, D * .8, x, y, z);
  T.b(par, name, key, W, H * .62, D * .6, x, y, z);
  T.b(par, name, key, W * .6, H * .54, D, x, y, z);
}
// small cubes half-sunk into the outside of a blob (leaf highlights, berries, moss)
function dots(T, name, key, x, y, z, W, H, D, n, s = .2) {
  for (let i = 0; i < n; i++) {
    const a = T.r() - .5, b = T.r() - .5, c = i % 5, ss = s * (.8 + T.r() * .4);
    const p = [
      [x + a * W * .6, y + H / 2, z + b * D * .6],
      [x + W / 2, y + a * H * .45, z + b * D * .45],
      [x - W / 2, y + a * H * .45, z + b * D * .45],
      [x + a * W * .45, y + b * H * .45, z + D / 2],
      [x + a * W * .45, y + b * H * .45, z - D / 2],
    ][c];
    T.b(null, name, key, ss, ss, ss, ...p);
  }
}
// crystal: square shaft + pyramid tip, tilted by (rx, rz) around its base
function crystal(T, par, key, tip, w, h, x, y, z, rx = 0, rz = 0, ry = 0) {
  const g = T.g(par, 'crystal', x, y, z, rx, ry, rz);
  T.b(g, 'crystal', key, w, h, w, 0, h / 2, 0);
  T.spike(g, 'crystal_tip', tip, w / SQ, w * .95, 0, h, 0);
  return g;
}
// log lying along X ('x') or Z ('z'), centre (x, y, z), length L, thickness R
function log(T, par, name, keys, L, R, x, y, z, axis = 'x') {
  const { bark, end, ring } = keys, X = axis === 'x';
  const box = (k, l, a, b, ox, oy, oz) => X ? T.b(par, name, k, l, a, b, x + ox, y + oy, z + oz) : T.b(par, name, k, b, a, l, x + oz, y + oy, z + ox);
  box(bark, L, R * .74, R, 0, 0, 0);
  box(bark, L, R, R * .74, 0, 0, 0);
  for (const s of T.LR) {
    box(end, .04, R * .66, R * .66, s * (L / 2 + .005), 0, 0);
    box(ring, .04, R * .3, R * .3, s * (L / 2 + .02), 0, 0);
  }
}
// bare branch with a smaller twig at its end
function branch(T, par, key, x, y, z, rx, rz, len, w, depth = 1) {
  const g = T.g(par, 'branch', x, y, z, rx, 0, rz);
  T.b(g, 'branch', key, w, len, w, 0, len / 2, 0);
  if (depth > 0) branch(T, g, key, 0, len * .75, 0, -rx * .4, rz > 0 ? -.75 : .75, len * .55, w * .7, depth - 1);
  return g;
}
// flat leaves scattered on the ground
function fallen(T, keys, R, n) {
  for (let i = 0; i < n; i++) {
    const a = T.r() * Math.PI * 2, r = R * (.55 + T.r() * .45);
    T.b(null, 'fallen_leaf', keys[i % keys.length], .2, .03, .16, Math.cos(a) * r, .015, Math.sin(a) * r, 0, T.r() * 1.5, 0);
  }
}

// ---------- trees ----------
function oak(T, { trunk = .5, h = 1.7, crowns, dotKey = 'leaf2', ndots = 10 }) {
  stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[trunk + .2, .2, trunk + .2, 0, 0, 'bark'], [trunk, h, trunk]]);
  for (const s of T.LR) { T.b(null, 'root', 'bark', trunk * .5, .18, .3, s * (trunk / 2 + .1), .09, 0); T.b(null, 'root', 'bark', .3, .18, trunk * .5, 0, .09, s * (trunk / 2 + .1)); }
  crowns.forEach(([x, y, z, W, H, D], i) => { blob(T, null, 'crown', 'leaf', x, y, z, W, H, D); if (i === 0) dots(T, 'leaf_tuft', dotKey, x, y, z, W, H, D, ndots, .24); });
}
function pine(T, snow) {
  let y = stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.55, .2, .55, 0, 0, 'bark'], [.38, .6, .38]]);
  [2.3, 1.9, 1.5, 1.1, .7].forEach((w) => {
    T.b(null, 'needles', 'leaf', w, .25, w, 0, y + .125, 0);
    if (snow) T.b(null, 'snow', 'snow', w * .9, .07, w * .9, 0, y + .285, 0);
    T.b(null, 'needles', 'leaf2', w * .72, .4, w * .72, 0, y + .45, 0);
    y += .55;
  });
  T.b(null, 'tip', snow ? 'snow' : 'leaf', .28, .3, .28, 0, y + .25, 0);
}

// ---------- rocks / ores ----------
function boulder(T, key, key2, s = 1) {
  blob(T, null, 'rock', key, 0, .5 * s, 0, 1.6 * s, 1.0 * s, 1.35 * s);
  T.b(null, 'rock_top', key2, .9 * s, .3 * s, .75 * s, -.1 * s, 1.1 * s, .05 * s);
  T.b(null, 'rock_chunk', key2, .55 * s, .5 * s, .55 * s, .72 * s, .25 * s, .35 * s);
}
function oreNode(T, ore = 'ore', ore2 = 'ore2') {
  boulder(T, 'rock', 'rock2');
  const C = [[-.25, .42, .675, .24], [.25, .2, .675, .18], [.8, .45, -.15, .24], [-.8, .3, .2, .2], [0, .5, -.675, .22],
    [.45, 1, .3, .2], [-.4, 1, -.35, .18], [-.12, 1.25, .1, .18], [.98, .3, .35, .16]];
  C.forEach(([x, y, z, s], i) => T.b(null, 'ore', i % 3 === 2 ? ore2 : ore, s, s, s, x, y, z));
  T.b(null, 'ore_nugget', ore, .17, .17, .17, .55, .085, 1.0, 0, .4, 0);
  T.b(null, 'ore_nugget', ore2, .13, .13, .13, -.55, .065, .9, 0, .9, 0);
}

// ---------- plants ----------
function toadstool(T, x, z, s, { stem = 'stem', cap = 'cap', gill = 'gill', spot = 'spot', ry = 0, y0 = 0 } = {}) {
  const g = T.g(null, 'mushroom', x, y0, z, 0, ry, 0);
  let y = stack(T, g, 'stem', stem, 0, 0, 0, [[.36 * s, .2 * s, .36 * s], [.3 * s, .45 * s, .3 * s]]);
  T.b(g, 'gill', gill, .8 * s, .06 * s, .8 * s, 0, y + .03 * s, 0); y += .06 * s;
  T.b(g, 'cap', cap, 1.0 * s, .2 * s, 1.0 * s, 0, y + .1 * s, 0);
  T.b(g, 'cap', cap, .82 * s, .2 * s, .82 * s, 0, y + .3 * s, 0);
  T.b(g, 'cap', cap, .52 * s, .12 * s, .52 * s, 0, y + .46 * s, 0);
  if (!spot) return;
  const d = .13 * s;
  for (const [u, v] of [[.25, .25], [-.28, .05], [.05, -.28]]) T.b(g, 'spot', spot, d, d * .4, d, u * s, y + .4 * s + .01 * s, v * s);
  for (const [u, f] of [[.2, 'z'], [-.22, 'x'], [.1, '-z'], [-.1, '-x']]) {
    const sg = f.startsWith('-') ? -1 : 1, X = f.endsWith('x');
    T.b(g, 'spot', spot, X ? d * .4 : d, d, X ? d : d * .4, X ? sg * .5 * s : u * s, y + .1 * s, X ? u * s : sg * .5 * s);
  }
  T.b(g, 'spot', spot, d, d * .4, d, 0, y + .52 * s, 0);
}
function blade(T, key, key2, x, z, h, rx, rz) {
  const g = T.g(null, 'blade', x, 0, z, rx, 0, rz);
  T.b(g, 'blade', key, .09, h * .6, .05, 0, h * .3, 0);
  T.b(g, 'blade', key2, .055, h * .4, .045, 0, h * .8, 0);
}
function tulip(T, x, z, h, key, rz = 0) {
  const g = T.g(null, 'tulip', x, 0, z, 0, 0, rz);
  T.b(g, 'stem', 'stem', .06, h, .06, 0, h / 2, 0);
  T.b(g, 'tulip_cup', key, .22, .22, .22, 0, h + .11, 0);
  for (const a of T.LR) for (const b of T.LR) T.b(g, 'tulip_petal', key, .07, .1, .07, a * .075, h + .27, b * .075);
  for (const s of T.LR) { const l = T.g(g, 'leaf', s * .03, .02, 0, 0, 0, -s * .35); T.b(l, 'leaf', 'leaf', .06, .36, .14, 0, .18, 0); }
}
function cactusCol(T, par, x, y, z, w, h) { // ribbed column
  T.b(par, 'cactus', 'cactus', w, h, w * .78, x, y + h / 2, z);
  T.b(par, 'cactus', 'cactus', w * .78, h, w, x, y + h / 2, z);
  T.b(par, 'cactus_rib', 'rib', w * 1.04, h - .06, w * .16, x, y + h / 2 - .03, z);
  T.b(par, 'cactus_rib', 'rib', w * .16, h - .06, w * 1.04, x, y + h / 2 - .03, z);
  T.b(par, 'cactus_cap', 'cactus', w * .6, .1, w * .6, x, y + h + .05, z);
}

const TRUNK = { trunk: '#8a5a34', bark: '#6b4225' };
const ROCK = { rock: '#8d95a8', rock2: '#747c90' };
const LOGK = { bark: 'bark', end: 'wood', ring: 'ring' };
const WOOD = { bark: '#7a4b2a', wood: '#f0c98a', ring: '#c98f4f' };

const D = (id, group, name, pal, build, extra = {}) => ({ id, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name, group, scale: 1, merge: true, pal, build, ...extra });

export const DEFS = [
  // ===== Trees =====
  D(1, 'Trees', 'Oak Tree', { ...TRUNK, leaf: '#4fbf45', leaf2: '#7ee05a' }, (T) => oak(T, { crowns: [[0, 2.6, 0, 2.6, 1.7, 2.6], [.25, 3.5, -.2, 1.5, .9, 1.5]] })),
  D(2, 'Trees', 'Big Oak Tree', { ...TRUNK, leaf: '#3faa45', leaf2: '#6fd65a' }, (T) => {
    oak(T, { trunk: .8, h: 2.3, crowns: [[0, 3.3, 0, 3.4, 2.0, 3.2], [-.85, 4.4, .25, 1.9, 1.2, 1.9], [.85, 4.3, -.35, 1.8, 1.1, 1.7], [0, 5.0, 0, 1.3, .8, 1.3]], ndots: 14 });
    for (const s of T.LR) T.b(null, 'branch', 'trunk', .9, .3, .3, s * .75, 2.25, s * .1);
  }),
  D(3, 'Trees', 'Pine Tree', { ...TRUNK, leaf: '#2f9e5a', leaf2: '#3fbb6a' }, (T) => pine(T, false)),
  D(4, 'Trees', 'Snowy Pine', { ...TRUNK, leaf: '#2a8a5c', leaf2: '#35a56b', snow: '#f4fbff' }, (T) => pine(T, true)),
  D(5, 'Trees', 'Palm Tree', { trunk: '#c99a5b', bark: '#a87a42', leaf: '#4fcf4a', leaf2: '#3aab3e', nut: '#6b4225' }, (T) => {
    let y = 0;
    for (let i = 0; i < 8; i++) { const w = i % 2 ? .34 : .42; T.b(null, 'trunk', i % 2 ? 'bark' : 'trunk', w, .46, w, i * i * .012, y + .23, 0); y += .45; }
    const tx = 49 * .012;
    T.b(null, 'crown', 'leaf2', .5, .3, .5, tx, y + .1, 0);
    for (const [a, b] of [[1, 1], [-1, 1], [0, -1]]) T.b(null, 'coconut', 'nut', .22, .22, .22, tx + a * .2, y - .1, b * .15);
    for (let i = 0; i < 6; i++) {
      const g = T.g(null, 'frond', tx, y + .15, 0, 0, i * Math.PI / 3 + .3, 0), k = i % 2 ? 'leaf' : 'leaf2';
      T.b(g, 'frond', k, .42, .08, .7, 0, .05, .5); T.b(g, 'frond', k, .36, .08, .55, 0, -.07, 1.05); T.b(g, 'frond', k, .24, .08, .45, 0, -.28, 1.45);
    }
  }, { view: { yaw: .9, pitch: .3 } }),
  D(6, 'Trees', 'Dead Tree', { trunk: '#7d6a5c', bark: '#5e4e44' }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.7, .25, .7, 0, 0, 'bark'], [.48, 1.0, .48], [.38, .9, .38, .05], [.26, .7, .26, .08]]);
    branch(T, null, 'trunk', .15, 1.3, 0, .1, -.9, .9, .2);
    branch(T, null, 'trunk', -.12, 1.9, .05, -.2, .8, 1.0, .18);
    branch(T, null, 'bark', 0, 2.3, -.1, -.7, 0, .7, .15, 0);
    branch(T, null, 'bark', .05, 2.3, .1, .6, -.3, .6, .13, 0);
    for (const s of T.LR) T.b(null, 'root', 'bark', .55, .14, .2, s * .45, .07, s * .1);
  }),
  D(7, 'Trees', 'Autumn Oak', { ...TRUNK, leaf: '#ff8a1f', leaf2: '#ffb02a', red: '#e8452c', flatLeaf: '#ff6b3d', flatLeaf2: '#ffc23a' }, (T) => {
    oak(T, { crowns: [[0, 2.6, 0, 2.6, 1.7, 2.6], [-.25, 3.5, .2, 1.5, .9, 1.5]], ndots: 12 });
    dots(T, 'leaf_red', 'red', 0, 2.6, 0, 2.6, 1.7, 2.6, 6, .22);
    fallen(T, ['flatLeaf', 'flatLeaf2'], 1.6, 9);
  }),
  D(8, 'Trees', 'Autumn Birch', { trunk: '#f2efe6', flatMark: '#2b2d38', leaf: '#ffc21f', leaf2: '#ff9a1f', flatLeaf: '#ffc21f', flatLeaf2: '#ff8a1f' }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.46, .2, .46], [.36, 2.4, .36]]);
    for (let i = 0; i < 8; i++) { const y = .4 + i * .27, s = i % 2 ? 1 : -1; if (i % 4 < 2) T.b(null, 'mark', 'flatMark', .2, .05, .04, s * .06, y, .18); else T.b(null, 'mark', 'flatMark', .04, .05, .2, s * .18, y, s * .05); }
    blob(T, null, 'crown', 'leaf', 0, 2.6, 0, 1.9, 1.5, 1.9);
    blob(T, null, 'crown', 'leaf', 0, 3.6, 0, 1.4, 1.0, 1.4);
    T.b(null, 'crown', 'leaf', .8, .5, .8, 0, 4.3, 0);
    dots(T, 'leaf_tuft', 'leaf2', 0, 2.6, 0, 1.9, 1.5, 1.9, 9, .22);
    fallen(T, ['flatLeaf', 'flatLeaf2'], 1.2, 7);
  }),

  // ===== Rocks =====
  D(9, 'Rocks', 'Pebbles', { ...ROCK, rock3: '#a9b0c0' }, (T) => {
    [[0, 0, .36, .22, .3, 'rock'], [.38, .15, .24, .16, .22, 'rock3'], [-.32, .2, .28, .18, .24, 'rock2'], [.1, -.35, .2, .14, .2, 'rock3'], [-.25, -.3, .16, .12, .18, 'rock']]
      .forEach(([x, z, w, h, d, k], i) => T.b(null, 'pebble', k, w, h, d, x, h / 2, z, 0, i * .7, 0));
  }),
  D(10, 'Rocks', 'Small Rock', { ...ROCK }, (T) => {
    blob(T, null, 'rock', 'rock', 0, .25, 0, .8, .5, .66);
    T.b(null, 'rock_top', 'rock2', .45, .16, .4, .08, .55, -.02);
  }),
  D(11, 'Rocks', 'Boulder', { ...ROCK }, (T) => boulder(T, 'rock', 'rock2')),
  D(12, 'Rocks', 'Mossy Boulder', { ...ROCK, moss: '#5fc24a', moss2: '#3fa34a' }, (T) => {
    boulder(T, 'rock', 'rock2');
    T.b(null, 'moss', 'moss', 1.1, .08, .9, -.1, 1.02, .05);
    T.b(null, 'moss', 'moss2', .7, .06, .55, -.1, 1.28, .05);
    for (const [x, z] of [[.55, .2], [-.5, -.3], [.0, .45]]) T.b(null, 'moss_drip', 'moss', .26, .18, .26, x, .95, z);
  }),
  D(13, 'Rocks', 'Rock Formation', { ...ROCK, rock3: '#a3aabb' }, (T) => {
    boulder(T, 'rock', 'rock2', 1.4);
    blob(T, null, 'rock', 'rock3', .1, 2.05, -.1, 1.3, .9, 1.1);
    T.b(null, 'rock', 'rock2', .6, .5, .55, -.05, 2.7, -.1);
    blob(T, null, 'rock', 'rock2', -1.25, .35, .5, .9, .7, .8);
  }),
  D(14, 'Rocks', 'Rock Arch', { ...ROCK, rock3: '#a3aabb' }, (T) => {
    for (const s of T.LR) stack(T, null, 'pillar', 'rock', s * 1.05, 0, 0, [[1.0, .6, .9], [.8, .7, .75, s * .05], [.9, .55, .8, -s * .05, 0, 'rock2']]);
    T.b(null, 'arch', 'rock3', 3.1, .55, .9, 0, 2.12, 0);
    T.b(null, 'arch', 'rock', 2.0, .3, .65, -.1, 2.55, 0);
    T.b(null, 'rubble', 'rock2', .35, .25, .3, .3, .125, .6, 0, .5, 0);
    T.b(null, 'rubble', 'rock3', .25, .2, .25, -.2, .1, .75, 0, .2, 0);
  }, { view: { yaw: .6, pitch: .2 } }),

  // ===== Plants =====
  D(15, 'Plants', 'Round Bush', { leaf: '#46b94a', leaf2: '#7ee05a' }, (T) => {
    blob(T, null, 'bush', 'leaf', 0, .48, 0, 1.3, .96, 1.2);
    T.b(null, 'bush', 'leaf', .7, .3, .65, .05, 1.06, 0);
    dots(T, 'leaf_tuft', 'leaf2', 0, .48, 0, 1.3, .96, 1.2, 8, .18);
  }),
  D(16, 'Plants', 'Berry Bush', { leaf: '#3aa84a', leaf2: '#5fcf55', berry: '#ff2f5a' }, (T) => {
    blob(T, null, 'bush', 'leaf', 0, .48, 0, 1.3, .96, 1.2);
    T.b(null, 'bush', 'leaf2', .7, .3, .65, -.05, 1.06, 0);
    dots(T, 'berry', 'berry', 0, .48, 0, 1.3, .96, 1.2, 12, .13);
  }),
  D(17, 'Plants', 'Hedge', { leaf: '#3fae4a', leaf2: '#5fcf55', dirt: '#6b4225' }, (T) => {
    T.b(null, 'hedge', 'leaf', 2.5, 1.0, .82, 0, .6, 0);
    T.b(null, 'hedge', 'leaf', 2.3, 1.15, .66, 0, .62, 0);
    T.b(null, 'hedge_base', 'dirt', 2.4, .12, .72, 0, .06, 0);
    T.b(null, 'hedge_top', 'leaf2', 2.2, .1, .6, 0, 1.24, 0);
  }),
  D(18, 'Plants', 'Tulips', { stem: '#3aa84a', leaf: '#4fc24a', red: '#ff3b4a', pink: '#ff6fb0', yellow: '#ffd23a', dirt: '#7a4b2a' }, (T) => {
    T.b(null, 'dirt', 'dirt', .8, .08, .6, 0, .04, 0);
    tulip(T, -.22, .05, .55, 'red', .1); tulip(T, .05, -.12, .7, 'pink', 0); tulip(T, .25, .12, .5, 'yellow', -.12);
  }),
  D(19, 'Plants', 'Sunflower', { stem: '#3aa84a', leaf: '#4fc24a', petal: '#ffd21f', center: '#7a4b2a', back: '#3aa84a' }, (T) => {
    T.b(null, 'stem', 'stem', .1, 1.6, .1, 0, .8, 0);
    for (const s of T.LR) { const l = T.g(null, 'leaf', 0, .6 + (s > 0 ? 0 : .3), 0, 0, 0, -s * 1.1); T.b(l, 'leaf', 'leaf', .16, .42, .06, 0, .25, 0); }
    const h = T.g(null, 'head', 0, 1.75, .05, -.2, 0, 0);
    T.b(h, 'head_back', 'back', .34, .34, .1, 0, 0, -.06);
    for (const r of [0, Math.PI / 4]) { const p = T.g(h, 'petals', 0, 0, 0, 0, 0, r); T.b(p, 'petal', 'petal', .16, .8, .05, 0, 0, 0); T.b(p, 'petal', 'petal', .8, .16, .05, 0, 0, .002); }
    T.b(h, 'center', 'center', .38, .38, .1, 0, 0, .04);
  }, { view: { yaw: .6, pitch: .15 } }),
  D(20, 'Plants', 'Daisy Patch', { grass: '#5fcf55', stem: '#3aa84a', petal: '#ffffff', center: '#ffcb1f' }, (T) => {
    T.b(null, 'grass', 'grass', 1.0, .08, .82, 0, .04, 0);
    for (const [x, z, h] of [[-.28, .2, .3], [.1, .25, .4], [.3, -.1, .34], [-.15, -.2, .44], [.05, -.02, .26]]) {
      T.b(null, 'stem', 'stem', .04, h, .04, x, .08 + h / 2, z);
      T.b(null, 'petal', 'petal', .27, .04, .09, x, .1 + h, z); T.b(null, 'petal', 'petal', .09, .045, .27, x, .1 + h, z);
      T.b(null, 'center', 'center', .1, .07, .1, x, .12 + h, z);
    }
  }),
  D(21, 'Plants', 'Grass Tuft', { grass: '#5fcf55', grass2: '#8ee86a', dirt: '#6b4225' }, (T) => {
    T.b(null, 'dirt', 'dirt', .5, .06, .45, 0, .03, 0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = i % 3 ? .15 : .04; blade(T, i % 2 ? 'grass' : 'grass2', 'grass2', Math.cos(a) * r, Math.sin(a) * r, .45 + T.r() * .3, Math.sin(a) * .35, -Math.cos(a) * .35); }
  }),
  D(22, 'Plants', 'Cattail Reeds', { grass: '#4fb84a', grass2: '#7fd65a', stem: '#5a9a3a', tail: '#7a4b2a', mud: '#5a3f2e' }, (T) => {
    T.b(null, 'mud', 'mud', .7, .06, .6, 0, .03, 0);
    for (const [x, z, h, r] of [[-.12, .05, 1.2, .08], [.1, -.06, 1.45, -.05], [.18, .15, 1.0, -.12]]) {
      const g = T.g(null, 'cattail', x, 0, z, 0, 0, r);
      T.b(g, 'stem', 'stem', .05, h, .05, 0, h / 2, 0); T.b(g, 'cattail', 'tail', .12, .32, .12, 0, h - .1, 0); T.b(g, 'stem', 'stem', .03, .14, .03, 0, h + .12, 0);
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; blade(T, 'grass', 'grass2', Math.cos(a) * .2, Math.sin(a) * .18, .6 + T.r() * .4, Math.sin(a) * .3, -Math.cos(a) * .3); }
  }),

  // ===== Mushrooms =====
  D(23, 'Mushrooms', 'Red Toadstool', { stem: '#fff4e0', cap: '#ff3b3f', gill: '#ffd9c2', spot: '#ffffff' }, (T) => toadstool(T, 0, 0, 1)),
  D(24, 'Mushrooms', 'Brown Mushroom', { stem: '#f2dcb0', cap: '#9a5a2e', cap2: '#7a4422', gill: '#e8c79a' }, (T) => {
    let y = stack(T, null, 'stem', 'stem', 0, 0, 0, [[.5, .2, .5], [.46, .25, .46], [.38, .2, .38]]);
    T.b(null, 'gill', 'gill', .8, .06, .8, 0, y + .03, 0); y += .06;
    T.b(null, 'cap', 'cap', 1.0, .16, 1.0, 0, y + .08, 0);
    T.b(null, 'cap', 'cap2', .78, .16, .78, 0, y + .24, 0);
  }),
  D(25, 'Mushrooms', 'Mushroom Cluster', { stem: '#fff4e0', cap: '#ff4a3a', gill: '#ffd9c2', spot: '#ffffff', dirt: '#6b4225', moss: '#5fc24a' }, (T) => {
    T.b(null, 'dirt', 'dirt', 1.0, .1, .8, 0, .05, 0); T.b(null, 'moss', 'moss', .8, .04, .6, -.05, .12, 0);
    toadstool(T, -.15, -.1, .55, { y0: .1 }); toadstool(T, .3, .15, .35, { ry: .4, y0: .1 }); toadstool(T, -.38, .28, .28, { ry: -.3, y0: .1 }); toadstool(T, .32, -.25, .22, { ry: .8, spot: null, y0: .1 });
  }),
  D(26, 'Mushrooms', 'Giant Mushroom', { stem: '#f6ecd8', cap: '#a05cff', gill: '#e6d2ff', spot: '#f4e9ff', moss: '#5fc24a' }, (T) => {
    toadstool(T, 0, 0, 3);
    for (const s of T.LR) T.b(null, 'root', 'stem', .4, .3, .5, s * .65, .15, s * .15);
  }),
  D(27, 'Mushrooms', 'Glow Mushrooms', { stem: '#e6f4ff', cap: '#2f63c9', gill: '#a6d8ff', glowSpot: '#3ff6ff', dirt: '#3a2b4a' }, (T) => {
    T.b(null, 'dirt', 'dirt', .9, .08, .7, 0, .04, 0);
    toadstool(T, -.1, -.08, .5, { spot: 'glowSpot', y0: .08 }); toadstool(T, .3, .18, .32, { spot: 'glowSpot', ry: .5, y0: .08 }); toadstool(T, -.32, .24, .24, { spot: 'glowSpot', ry: -.4, y0: .08 });
  }),

  // ===== Crystals =====
  D(28, 'Crystals', 'Blue Crystal Cluster', { crystal: '#3fa9ff', tip: '#9fdcff', base: '#5b5f7a' }, (T) => {
    T.b(null, 'base', 'base', .9, .16, .8, 0, .08, 0);
    crystal(T, null, 'crystal', 'tip', .33, 1.0, 0, .1, 0);
    crystal(T, null, 'crystal', 'tip', .25, .65, .28, .1, .1, 0, -.45);
    crystal(T, null, 'crystal', 'tip', .22, .55, -.26, .1, .05, .1, .5);
    crystal(T, null, 'crystal', 'tip', .18, .4, .05, .1, .3, .55, 0);
  }),
  D(29, 'Crystals', 'Amethyst Geode', { crystal: '#b07bff', tip: '#e2ccff', rock: '#7a7f92', rock2: '#62667a' }, (T) => {
    blob(T, null, 'rock', 'rock', 0, .3, 0, 1.3, .6, 1.1); T.b(null, 'rock', 'rock2', .7, .2, .6, .15, .7, -.15);
    crystal(T, null, 'crystal', 'tip', .3, .8, -.1, .5, .1, .1, .15);
    crystal(T, null, 'crystal', 'tip', .24, .6, .25, .5, .2, .25, -.4);
    crystal(T, null, 'crystal', 'tip', .2, .45, -.4, .45, -.2, -.3, .5);
    crystal(T, null, 'crystal', 'tip', .16, .35, .45, .3, .45, .6, -.3);
  }),
  D(30, 'Crystals', 'Pink Crystal Spire', { crystal: '#ff5cb8', tip: '#ffc2e6', base: '#5b5f7a' }, (T) => {
    T.b(null, 'base', 'base', .66, .16, .66, 0, .08, 0);
    crystal(T, null, 'crystal', 'tip', .4, 1.7, 0, .1, 0);
    crystal(T, null, 'crystal', 'tip', .22, .7, .26, .1, .2, .2, -.35);
    crystal(T, null, 'crystal', 'tip', .2, .5, -.25, .1, -.1, -.15, .4);
  }),
  D(31, 'Crystals', 'Emerald Cluster', { crystal: '#2fd86a', tip: '#a8ffc6', base: '#5b5f7a' }, (T) => {
    T.b(null, 'base', 'base', 1.0, .16, .8, 0, .08, 0);
    for (const [w, h, x, z, rx, rz] of [[.3, .85, -.15, 0, 0, .15], [.26, .75, .2, -.05, -.1, -.2], [.2, .5, .38, .2, .4, -.5], [.18, .45, -.4, .15, .35, .45], [.16, .35, 0, .3, .6, 0]])
      crystal(T, null, 'crystal', 'tip', w, h, x, .1, z, rx, rz);
  }),
  D(32, 'Crystals', 'Ruby Gem', { gem: '#ff2f4f', gemTop: '#ff7a8a', table: '#ffc2cc' }, (T) => {
    const P = .4, R = .6;
    T.spike(null, 'pavilion', 'gem', R / SQ, P, 0, P, 0, [0, -1, 0]);
    T.b(null, 'girdle', 'gem', R, .1, R, 0, P + .05, 0);
    T.b(null, 'crown', 'gemTop', R * .78, .12, R * .78, 0, P + .16, 0);
    T.b(null, 'table', 'table', R * .48, .05, R * .48, 0, P + .245, 0);
  }, { view: { yaw: .8, pitch: .35 } }),
  D(33, 'Crystals', 'Diamond Gem', { gem: '#5fe3ff', gemTop: '#bdf7ff', table: '#ffffff' }, (T) => {
    const P = .5, R = .6;
    T.spike(null, 'pavilion', 'gem', R / SQ, P, 0, P, 0, [0, -1, 0]);
    T.b(null, 'girdle', 'gem', R, .08, R, 0, P + .04, 0, 0, Math.PI / 4, 0);
    T.b(null, 'girdle', 'gemTop', R * .9, .14, R * .9, 0, P + .15, 0);
    T.b(null, 'table', 'table', R * .5, .05, R * .5, 0, P + .245, 0);
  }, { view: { yaw: .8, pitch: .35 } }),

  // ===== Ores =====
  D(34, 'Ores', 'Coal Ore', { ...ROCK, ore: '#26262e', ore2: '#3a3a46' }, (T) => oreNode(T)),
  D(35, 'Ores', 'Iron Ore', { ...ROCK, ore: '#e6b08a', ore2: '#c98a64' }, (T) => oreNode(T)),
  D(36, 'Ores', 'Copper Ore', { ...ROCK, ore: '#ff8a3d', ore2: '#3fd6b0' }, (T) => oreNode(T)),
  D(37, 'Ores', 'Gold Ore', { ...ROCK, ore: '#ffcc1f', ore2: '#ffe680' }, (T) => oreNode(T)),
  D(38, 'Ores', 'Diamond Ore', { ...ROCK, ore: '#5ff0ff', ore2: '#c2fbff' }, (T) => oreNode(T)),

  // ===== Wood =====
  D(39, 'Wood', 'Log', { ...WOOD }, (T) => {
    log(T, null, 'log', LOGK, 2.0, .5, 0, .25, 0);
    T.b(null, 'branch_stub', 'bark', .16, .2, .16, .4, .55, .05);
  }, { view2: { yaw: .15, pitch: .15 } }),
  D(40, 'Wood', 'Mossy Log', { ...WOOD, moss: '#5fc24a', stem: '#fff4e0', cap: '#ff9a3a', gill: '#ffe0b0' }, (T) => {
    log(T, null, 'log', LOGK, 2.0, .5, 0, .25, 0);
    T.b(null, 'moss', 'moss', 1.2, .05, .32, -.2, .52, 0); T.b(null, 'moss', 'moss', .5, .2, .06, .3, .35, .26);
    toadstool(T, .55, .05, .2, { spot: null, y0: .45 });
  }, { view2: { yaw: .15, pitch: .15 } }),
  D(41, 'Wood', 'Tree Stump', { ...WOOD }, (T) => {
    T.b(null, 'stump', 'bark', .9, .66, .72, 0, .33, 0); T.b(null, 'stump', 'bark', .72, .66, .9, 0, .33, 0);
    for (const s of T.LR) { T.b(null, 'root', 'bark', .3, .2, .3, s * .55, .1, .1 * s); T.b(null, 'root', 'bark', .3, .16, .3, -.1 * s, .08, s * .55); }
    T.b(null, 'top', 'wood', .66, .04, .66, 0, .67, 0); T.b(null, 'ring', 'ring', .36, .04, .36, 0, .685, 0); T.b(null, 'ring', 'wood', .14, .04, .14, 0, .7, 0);
  }),
  D(42, 'Wood', 'Stump with Axe', { ...WOOD, handle: '#c98f4f', steel: '#aab3c4', edge: '#e8eef6' }, (T) => {
    T.b(null, 'stump', 'bark', .9, .66, .72, 0, .33, 0); T.b(null, 'stump', 'bark', .72, .66, .9, 0, .33, 0);
    for (const s of T.LR) T.b(null, 'root', 'bark', .3, .2, .3, s * .55, .1, .1 * s);
    T.b(null, 'top', 'wood', .66, .04, .66, 0, .67, 0); T.b(null, 'ring', 'ring', .36, .04, .36, 0, .685, 0);
    const a = T.g(null, 'axe', .05, .58, 0, 0, 0, -.45);
    T.b(a, 'axe_head', 'steel', .12, .3, .5, 0, .2, .08); T.b(a, 'axe_edge', 'edge', .09, .1, .54, 0, .06, .08);
    T.b(a, 'axe_handle', 'handle', .1, .8, .1, 0, .6, -.12);
  }),
  D(43, 'Wood', 'Firewood Stack', { ...WOOD }, (T) => {
    const R = .3, L = .9;
    [[-.33, 0], [0, 0], [.33, 0], [-.165, 1], [.165, 1], [0, 2]].forEach(([x, r]) => log(T, null, 'firewood', LOGK, L, R, x, R / 2 + r * R * .86, 0, 'z'));
  }, { view: { yaw: .5, pitch: .22 } }),
  D(44, 'Wood', 'Campfire', { ...WOOD, rock: '#8d95a8', rock2: '#747c90', ash: '#3a3240', glowFire: '#ff5a1f', glowFlame: '#ffb01f', glowCore: '#fff07a' }, (T) => {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; T.b(null, 'stone', i % 2 ? 'rock' : 'rock2', .26, .18, .3, Math.cos(a) * .55, .09, Math.sin(a) * .55, 0, -a, 0); }
    T.b(null, 'ash', 'ash', .7, .04, .7, 0, .02, 0);
    for (let i = 0; i < 4; i++) { const g = T.g(null, 'stick', 0, .05, 0, 0, i * Math.PI / 2 + .4, 0); T.b(g, 'stick', 'bark', .14, .14, .6, 0, .12, .2, -.25, 0, 0); }
    stack(T, null, 'fire', 'glowFire', 0, .06, 0, [[.4, .2, .4], [.3, .2, .3, .02], [.2, .18, .2, -.02, 0, 'glowFlame'], [.1, .14, .1, .02, 0, 'glowCore']]);
    T.b(null, 'flame', 'glowFlame', .12, .2, .12, .16, .3, .1); T.b(null, 'flame', 'glowFlame', .1, .16, .1, -.14, .28, -.1);
  }),

  // ===== Desert =====
  D(45, 'Desert', 'Saguaro Cactus', { cactus: '#4fb84a', rib: '#3a9a3e', flower: '#ff6fb0', sand: '#f0d08a' }, (T) => {
    T.b(null, 'sand', 'sand', .9, .06, .9, 0, .03, 0);
    cactusCol(T, null, 0, 0, 0, .5, 2.6);
    for (const [s, y, h] of [[1, .9, .9], [-1, 1.3, .7]]) {
      T.b(null, 'arm', 'cactus', .34, .34, .5, 0, y, s * .45);
      cactusCol(T, null, 0, y - .1, s * .62, .32, h);
    }
    T.b(null, 'flower', 'flower', .16, .1, .16, .08, 2.75, .05); T.b(null, 'flower', 'flower', .12, .08, .12, -.1, 2.73, -.08);
  }),
  D(46, 'Desert', 'Barrel Cactus', { cactus: '#5fc24a', rib: '#3fa34a', flower: '#ffd23a', flower2: '#ff6b3d', sand: '#f0d08a' }, (T) => {
    T.b(null, 'sand', 'sand', .9, .06, .9, 0, .03, 0);
    for (const [w, h, y] of [[.5, .12, .06], [.7, .44, .18], [.55, .12, .62]]) { T.b(null, 'barrel', 'cactus', w, h, w * .78, 0, y + h / 2, 0); T.b(null, 'barrel', 'cactus', w * .78, h, w, 0, y + h / 2, 0); }
    T.b(null, 'rib', 'rib', .74, .4, .1, 0, .4, 0); T.b(null, 'rib', 'rib', .1, .4, .74, 0, .4, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; T.b(null, 'flower', i % 2 ? 'flower' : 'flower2', .1, .1, .1, Math.cos(a) * .14, .79, Math.sin(a) * .14); }
  }),
  D(47, 'Desert', 'Prickly Pear', { cactus: '#6fcf55', rib: '#4fb84a', fruit: '#ff3f8a', sand: '#f0d08a' }, (T) => {
    T.b(null, 'sand', 'sand', .9, .06, .6, 0, .03, 0);
    const pad = (par, x, y, rz, w, h) => { const g = T.g(par, 'pad', x, y, 0, 0, 0, rz); T.b(g, 'pad', 'cactus', w, h, .14, 0, h / 2, 0); T.b(g, 'pad', 'rib', w * .7, h * .85, .17, 0, h / 2, 0); return g; };
    const p = pad(null, 0, .04, 0, .5, .66);
    const l = pad(p, -.1, .6, .55, .42, .52), r = pad(p, .1, .6, -.5, .4, .5);
    pad(l, .05, .45, -.25, .3, .36);
    for (const [g, x, y] of [[r, -.08, .52], [r, .1, .48], [l, .12, .5], [p, .2, .64]]) T.b(g, 'fruit', 'fruit', .1, .12, .1, x, y, 0);
  }, { view: { yaw: .5, pitch: .18 } }),
  D(48, 'Desert', 'Cow Skull', { bone: '#f4ead6', bone2: '#ddcfb2', horn: '#c9b48a', flatHole: '#3a2b30' }, (T) => {
    T.b(null, 'skull', 'bone', .55, .38, .45, 0, .19, -.1);
    T.b(null, 'snout', 'bone2', .36, .24, .42, 0, .12, .3);
    T.b(null, 'snout_tip', 'bone', .3, .18, .1, 0, .1, .54);
    for (const s of T.LR) {
      T.b(null, 'eye_hole', 'flatHole', .14, .12, .04, s * .14, .26, .13);
      T.b(null, 'nose_hole', 'flatHole', .06, .06, .03, s * .07, .13, .6);
      const h = T.g(null, 'horn', s * .27, .3, -.15, 0, 0, -s * .5);
      T.b(h, 'horn', 'bone2', .14, .14, .14, s * .05, 0, 0); T.b(h, 'horn', 'horn', .12, .2, .12, s * .1, .12, 0); T.b(h, 'horn', 'horn', .08, .16, .08, s * .08, .28, 0);
    }
  }, { view: { yaw: .7, pitch: .35 } }),
  D(49, 'Desert', 'Sandstone Butte', { sand1: '#e8945a', sand2: '#d4773f', sand3: '#f2b47a', rock: '#c46a3a' }, (T) => {
    stack(T, null, 'butte', 'sand1', 0, 0, 0, [[2.4, .45, 1.8], [2.2, .4, 1.65, .05, 0, 'sand2'], [2.0, .5, 1.5, -.05, .05, 'sand3'], [1.5, .35, 1.15, .1, 0, 'sand2'], [1.1, .2, .8, .05, 0, 'sand1']]);
    T.b(null, 'boulder', 'rock', .5, .4, .45, 1.3, .2, .6); T.b(null, 'boulder', 'sand2', .35, .3, .35, -1.35, .15, -.5);
  }),
  D(50, 'Desert', 'Tumbleweed', { weed: '#c9a46a', weed2: '#a8844f' }, (T) => {
    const c = .5, R = .4;
    [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2], [Math.PI / 4, Math.PI / 4, 0], [-Math.PI / 4, Math.PI / 4, 0]].forEach(([rx, ry, rz], j) => {
      const g = T.g(null, 'ring', 0, c, 0, rx, ry, rz);
      for (let i = 0; i < 8; i++) { const a = (i + j * .5) / 8 * Math.PI * 2; T.b(g, 'twig', (i + j) % 2 ? 'weed' : 'weed2', .05, .05, .36, Math.cos(a) * R, 0, Math.sin(a) * R, 0, -a, 0); }
    });
    blob(T, null, 'core', 'weed2', 0, c, 0, .36, .32, .36);
  }),
];
