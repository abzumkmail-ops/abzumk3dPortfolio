// 1K Map Builder · 01 Trees (ids 0001-0100)
import { stack, blob, dots, disc, crystal, log, branch, fallen, sparkle, blade, PI, collector } from './shapes.js';
export const PACK = { title: '1K Map Builder · 01 Trees', slug: 'mb1k_01_trees' };
const { add, finish } = collector();

// ---------- palettes ----------
const TR = { trunk: '#8a5a34', bark: '#6b4225' };
const SEASON = {
  Summer: { leaf: '#4fbf45', leaf2: '#7ee05a' },
  Spring: { leaf: '#7ed957', leaf2: '#b8f07a', bloss: '#ffb3d1' },
  Autumn: { leaf: '#ff8a1f', leaf2: '#ffb02a', red: '#e8452c', flatLeaf: '#ff6b3d', flatLeaf2: '#ffc23a' },
  Snowy: { leaf: '#4f9a6a', leaf2: '#6fb88a', snow: '#f4fbff' },
};

// ---------- tree parts ----------
function trunk(T, w, h, { k = 'trunk', kb = 'bark', roots = true, x = 0, z = 0 } = {}) {
  stack(T, null, 'trunk', k, x, 0, z, [[w + .2, .2, w + .2, 0, 0, kb], [w, h, w]]);
  if (roots) for (const s of T.LR) { T.b(null, 'root', kb, w * .5, .18, .3, x + s * (w / 2 + .1), .09, z); T.b(null, 'root', kb, .3, .18, w * .5, x, .09, z + s * (w / 2 + .1)); }
}
// crown blobs [x, y, z, W, H, D]; options add highlights, snow caps, blossom, fruit
function crowns(T, list, { leaf = 'leaf', leaf2 = 'leaf2', ndots = 10, snow, bloss, fruit, red } = {}) {
  list.forEach(([x, y, z, W, H, D], i) => {
    blob(T, null, 'crown', leaf, x, y, z, W, H, D);
    if (i === 0 && ndots) dots(T, 'leaf_tuft', leaf2, x, y, z, W, H, D, ndots, Math.min(.24, W * .1));
    if (snow) T.b(null, 'snow', 'snow', W * .72, .08, D * .72, x, y + H / 2 + .04, z);
  });
  const [x, y, z, W, H, D] = list[0];
  if (bloss) dots(T, 'blossom', 'bloss', x, y, z, W, H, D, 10, .18);
  if (red) dots(T, 'leaf_red', 'red', x, y, z, W, H, D, 6, .22);
  if (fruit) dots(T, 'fruit', 'fruit', x, y, z, W, H, D, 10, .18);
}
function pineTiers(T, n, wb, { y = .8, step = .55, snow = false, top = true, leaf = 'leaf', leaf2 = 'leaf2', shrink } = {}) {
  const dw = shrink ?? (wb - .5) / Math.max(1, n - 1);
  for (let i = 0; i < n; i++) {
    const w = wb - i * dw;
    T.b(null, 'needles', leaf, w, .25, w, 0, y + .125, 0);
    if (snow) T.b(null, 'snow', 'snow', w * .9, .07, w * .9, 0, y + .285, 0);
    T.b(null, 'needles', leaf2, w * .72, .4, w * .72, 0, y + .45, 0);
    y += step;
  }
  if (top) T.b(null, 'tip', snow ? 'snow' : leaf, .28, .3, .28, 0, y + .25, 0);
  return y + .4;
}
function toadstool(T, x, z, s, { stem = 'stem', cap = 'cap', gill = 'gill', spot = 'spot' } = {}) {
  let y = stack(T, null, 'stem', stem, x, 0, z, [[.36 * s, .2 * s, .36 * s], [.3 * s, .45 * s, .3 * s]]);
  T.b(null, 'gill', gill, .8 * s, .06 * s, .8 * s, x, y + .03 * s, z); y += .06 * s;
  T.b(null, 'cap', cap, 1.0 * s, .2 * s, 1.0 * s, x, y + .1 * s, z);
  T.b(null, 'cap', cap, .82 * s, .2 * s, .82 * s, x, y + .3 * s, z);
  T.b(null, 'cap', cap, .52 * s, .12 * s, .52 * s, x, y + .46 * s, z);
  const d = .13 * s;
  for (const [u, v] of [[.25, .25], [-.28, .05], [.05, -.28]]) T.b(null, 'spot', spot, d, d * .4, d, x + u * s, y + .41 * s, z + v * s);
  for (const [u, f] of [[.2, 'z'], [-.22, 'x'], [.1, '-z'], [-.1, '-x']]) {
    const sg = f.startsWith('-') ? -1 : 1, X = f.endsWith('x');
    T.b(null, 'spot', spot, X ? d * .4 : d, d, X ? d : d * .4, x + (X ? sg * .5 * s : u * s), y + .1 * s, z + (X ? u * s : sg * .5 * s));
  }
  T.b(null, 'spot', spot, d, d * .4, d, x, y + .52 * s, z);
}
function pot(T, w = .7, h = .5, k = 'pot', k2 = 'pot2') {
  return stack(T, null, 'pot', k, 0, 0, 0, [[w * .8, .1, w * .8, 0, 0, k2], [w * .9, h - .2, w * .9], [w, .1, w, 0, 0, k2]]);
}

// ===== Oak: 4 shapes x 4 seasons =====
const OAKS = {
  Round: (h) => [[0, h + .9, 0, 2.6, 1.7, 2.6], [.25, h + 1.8, -.2, 1.5, .9, 1.5]],
  Wide: (h) => [[0, h + .8, 0, 3.2, 1.4, 2.8], [-.6, h + 1.5, .3, 1.6, .8, 1.6], [.6, h + 1.5, -.3, 1.5, .8, 1.4]],
  Tall: (h) => [[0, h + .9, 0, 2.0, 1.6, 2.0], [0, h + 2.1, 0, 1.6, 1.2, 1.6], [0, h + 3.0, 0, 1.0, .8, 1.0]],
  Small: (h) => [[0, h + .7, 0, 1.8, 1.3, 1.8], [.1, h + 1.4, 0, 1.0, .6, 1.0]],
};
for (const [shape, cr] of Object.entries(OAKS)) for (const [season, sp] of Object.entries(SEASON)) {
  const th = shape === 'Small' ? 1.1 : 1.6, tw = shape === 'Small' ? .4 : .5;
  add('Oak', `${season} Oak ${shape}`, { ...TR, ...sp }, (T) => {
    trunk(T, tw, th);
    crowns(T, cr(th + .2), { snow: season === 'Snowy', bloss: season === 'Spring', red: season === 'Autumn' });
    if (season === 'Autumn') fallen(T, ['flatLeaf', 'flatLeaf2'], 1.6, 9);
    if (season === 'Spring') fallen(T, ['bloss'], 1.4, 6, .14);
  });
}

// ===== Birch: 3 shapes x 3 seasons =====
const BIRCH = { trunk: '#f2efe6', bark: '#d9d4c8', flatMark: '#2b2d38' };
function birchTrunk(T, h, x = 0, rz = 0) {
  const g = T.g(null, 'birch', x, 0, 0, 0, 0, rz);
  T.b(g, 'trunk', 'trunk', .34, h, .34, 0, h / 2, 0);
  for (let i = 0; i < Math.floor(h / .3); i++) { const y = .3 + i * .3, s = i % 2 ? 1 : -1; if (i % 4 < 2) T.b(g, 'mark', 'flatMark', .18, .05, .04, s * .06, y, .17); else T.b(g, 'mark', 'flatMark', .04, .05, .18, s * .17, y, s * .05); }
  return g;
}
for (const shape of ['Single', 'Twin', 'Tall']) for (const season of ['Summer', 'Autumn', 'Bare']) {
  const sp = season === 'Summer' ? { leaf: '#6fd65a', leaf2: '#a8ec7a' } : season === 'Autumn' ? { leaf: '#ffc21f', leaf2: '#ff9a1f', flatLeaf: '#ffc21f', flatLeaf2: '#ff8a1f' } : {};
  add('Birch', `${season} Birch ${shape}`, { ...BIRCH, ...sp }, (T) => {
    const h = shape === 'Tall' ? 3.6 : 2.6, xs = shape === 'Twin' ? [[-.3, .12], [.3, -.12]] : [[0, 0]];
    T.b(null, 'base', 'bark', shape === 'Twin' ? 1.0 : .5, .18, .5, 0, .09, 0);
    for (const [x, rz] of xs) {
      birchTrunk(T, h, x, rz);
      const cx = x - Math.sin(rz) * h;
      if (season === 'Bare') { branch(T, null, 'trunk', cx, h * .65, 0, .2, -.7, .8, .14); branch(T, null, 'trunk', cx, h * .8, 0, -.3, .7, .7, .12); continue; }
      crowns(T, [[cx, h, 0, 1.6, 1.4, 1.6], [cx, h + 1.0, 0, 1.2, .9, 1.2], [cx, h + 1.65, 0, .7, .5, .7]], { ndots: 8 });
    }
    if (season === 'Autumn') fallen(T, ['flatLeaf', 'flatLeaf2'], 1.2, 7);
  });
}

// ===== Pine & spruce =====
for (const [n, size] of [[3, 'Small'], [4, 'Medium'], [5, 'Large'], [6, 'Giant']]) for (const snow of [false, true]) {
  add('Pine', `${snow ? 'Snowy ' : ''}Pine ${size}`, { ...TR, leaf: snow ? '#2a8a5c' : '#2f9e5a', leaf2: snow ? '#35a56b' : '#3fbb6a', snow: '#f4fbff' }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.55, .2, .55, 0, 0, 'bark'], [.38, .6, .38]]);
    pineTiers(T, n, .9 + n * .3, { snow });
  });
}
for (const [n, size] of [[5, 'Short'], [7, 'Tall'], [9, 'Towering']]) for (const snow of [false, true]) {
  add('Spruce', `${snow ? 'Snowy ' : ''}Spruce ${size}`, { ...TR, leaf: '#2a7a6a', leaf2: '#3a9a82', snow: '#f4fbff' }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.45, .2, .45, 0, 0, 'bark'], [.3, .5, .3]]);
    pineTiers(T, n, 1.5, { y: .6, step: .42, snow, shrink: 1.1 / n });
  });
}

// ===== Palms =====
function palm(T, segs, lean, x = 0, ry = 0) {
  let y = 0;
  const g = T.g(null, 'palm', x, 0, 0, 0, ry, 0);
  for (let i = 0; i < segs; i++) { const w = i % 2 ? .32 : .4; T.b(g, 'trunk', i % 2 ? 'bark' : 'trunk', w, .46, w, i * i * lean, y + .23, 0); y += .45; }
  const tx = (segs - 1) ** 2 * lean;
  T.b(g, 'crown', 'leaf2', .5, .3, .5, tx, y + .1, 0);
  for (const [a, b] of [[1, 1], [-1, 1], [0, -1]]) T.b(g, 'coconut', 'nut', .22, .22, .22, tx + a * .2, y - .1, b * .15);
  for (let i = 0; i < 6; i++) {
    const f = T.g(g, 'frond', tx, y + .15, 0, 0, i * PI / 3 + .3, 0), k = i % 2 ? 'leaf' : 'leaf2';
    T.b(f, 'frond', k, .42, .08, .7, 0, .05, .5); T.b(f, 'frond', k, .36, .08, .55, 0, -.07, 1.05); T.b(f, 'frond', k, .24, .08, .45, 0, -.28, 1.45);
  }
}
const PALM = { trunk: '#c99a5b', bark: '#a87a42', leaf: '#4fcf4a', leaf2: '#3aab3e', nut: '#6b4225' };
add('Palm', 'Palm Leaning', PALM, (T) => palm(T, 8, .012), { view: { yaw: .9, pitch: .3 } });
add('Palm', 'Palm Straight', PALM, (T) => palm(T, 9, 0), { view: { yaw: .9, pitch: .3 } });
add('Palm', 'Palm Short', { ...PALM, leaf: '#6fdc4a' }, (T) => palm(T, 4, .02), { view: { yaw: .9, pitch: .3 } });
add('Palm', 'Palm Double', PALM, (T) => { palm(T, 7, .015, -.35, PI); palm(T, 9, .01, .35, 0); }, { view: { yaw: .9, pitch: .3 } });

// ===== Willow =====
for (const [name, l, l2] of [['Willow', '#5fbf4a', '#8ed65a'], ['Silver Willow', '#9fc8a0', '#c8e6c0'], ['Autumn Willow', '#e8b42a', '#ffd23a']]) {
  add('Willow', name, { ...TR, leaf: l, leaf2: l2 }, (T) => {
    trunk(T, .55, 1.9);
    crowns(T, [[0, 2.7, 0, 2.8, 1.3, 2.8], [0, 3.4, 0, 1.8, .7, 1.8]], { ndots: 6 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, L = .9 + (i % 3) * .3; T.b(null, 'strand', i % 2 ? 'leaf2' : 'leaf', .14, L, .14, Math.cos(a) * 1.35, 2.3 - L / 2, Math.sin(a) * 1.35); }
  });
}

// ===== Cherry blossom & maple =====
for (const [name, l, l2, pet] of [['Cherry Blossom', '#ffb3d1', '#ffd6e6', '#ff8ab8'], ['White Blossom', '#fff4f8', '#ffd6e6', '#ffffff'], ['Deep Pink Blossom', '#ff6fa8', '#ff9ac8', '#ff4a8a'], ['Small Cherry Blossom', '#ffb3d1', '#ffe0ec', '#ff8ab8']]) {
  const small = name.startsWith('Small');
  add('Blossom', name, { trunk: '#5e3a2a', bark: '#4a2a1e', leaf: l, leaf2: l2, petal: pet }, (T) => {
    trunk(T, small ? .35 : .45, small ? 1.1 : 1.5);
    branch(T, null, 'trunk', .1, small ? .8 : 1.1, 0, 0, -.6, .7, .16, 0);
    const h = small ? 1.3 : 1.7;
    crowns(T, small ? [[0, h + .6, 0, 1.8, 1.0, 1.8]] : [[0, h + .8, 0, 2.8, 1.3, 2.6], [-.5, h + 1.5, .2, 1.5, .8, 1.5], [.6, h + 1.4, -.3, 1.3, .7, 1.3]], { ndots: 10 });
    fallen(T, ['petal'], small ? 1.0 : 1.6, 10, .14);
  });
}
for (const [name, l, l2] of [['Red Maple', '#e8302c', '#ff5a3a'], ['Orange Maple', '#ff7a1f', '#ffa03a'], ['Golden Maple', '#ffc21f', '#ffe066'], ['Green Maple', '#3faf4a', '#6fd65a']]) {
  add('Maple', name, { ...TR, leaf: l, leaf2: l2, flatLeaf: l, flatLeaf2: l2 }, (T) => {
    trunk(T, .45, 1.6);
    crowns(T, [[0, 2.4, 0, 2.6, 1.0, 2.6], [0, 3.2, 0, 2.0, .9, 2.0], [0, 3.9, 0, 1.2, .7, 1.2], [0, 4.4, 0, .5, .4, .5]], { ndots: 10 });
    if (!name.startsWith('Green')) fallen(T, ['flatLeaf', 'flatLeaf2'], 1.6, 8);
  });
}

// ===== Dead trees =====
for (const [name, t, b, extra] of [['Dead Tree Grey', '#7d6a5c', '#5e4e44'], ['Dead Tree Dark', '#4a3a34', '#33282a'], ['Swamp Dead Tree', '#5e5a4a', '#46423a', 'moss'], ['Spooky Tree', '#2b2236', '#1b1622', 'glow']]) {
  add('Dead', name, { trunk: t, bark: b, moss: '#6f9a3a', glowEye: '#c8ff3a' }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.7, .25, .7, 0, 0, 'bark'], [.48, 1.0, .48], [.38, .9, .38, .05], [.26, .7, .26, .08]]);
    branch(T, null, 'trunk', .15, 1.3, 0, .1, -.9, .9, .2);
    branch(T, null, 'trunk', -.12, 1.9, .05, -.2, .8, 1.0, .18);
    branch(T, null, 'bark', 0, 2.3, -.1, -.7, 0, .7, .15, 0);
    for (const s of T.LR) T.b(null, 'root', 'bark', .55, .14, .2, s * .45, .07, s * .1);
    if (extra === 'moss') for (const [x, z, L] of [[.25, .1, .6], [-.2, -.1, .5], [.05, .25, .4]]) T.b(null, 'moss', 'moss', .1, L, .1, x, 1.9 - L / 2, z);
    if (extra === 'glow') { T.b(null, 'hollow', 'bark', .26, .3, .06, 0, .7, .25); for (const s of T.LR) T.b(null, 'eye', 'glowEye', .08, .08, .04, s * .07, .75, .27); }
  });
}

// ===== Cypress / poplar =====
for (const [name, h, l, l2] of [['Cypress Short', 2.2, '#2f7a4a', '#3f9a5a'], ['Cypress Tall', 3.6, '#2f7a4a', '#3f9a5a'], ['Dark Cypress', 3.0, '#1f5a3a', '#2f7a4a'], ['Golden Poplar', 3.2, '#ffc21f', '#ffe066']]) {
  add('Cypress', name, { ...TR, leaf: l, leaf2: l2 }, (T) => {
    trunk(T, .3, .6, { roots: false });
    let y = .5;
    const n = Math.round(h / .55);
    for (let i = 0; i < n; i++) { const t = i / n, w = .9 * (1 - Math.abs(t - .35) * 1.1) + .2; T.b(null, 'crown', i % 2 ? 'leaf2' : 'leaf', w, .6, w, 0, y + .3, 0); y += .55; }
  });
}

// ===== Savanna & desert trees =====
for (const [name, l, l2] of [['Acacia', '#7cb84a', '#9fd65a'], ['Dry Acacia', '#a8a84a', '#c8c86a'], ['Sunset Acacia', '#e8942a', '#ffb84a']]) {
  add('Savanna', name, { trunk: '#8a6a44', bark: '#6b5236', leaf: l, leaf2: l2 }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.6, .2, .6, 0, 0, 'bark'], [.36, 1.4, .36]]);
    for (const s of T.LR) { const g = T.g(null, 'fork', 0, 1.5, 0, 0, 0, -s * .6); T.b(g, 'fork', 'trunk', .24, 1.2, .24, 0, .6, 0); }
    blob(T, null, 'crown', 'leaf', 0, 2.7, 0, 3.8, .55, 3.0);
    blob(T, null, 'crown', 'leaf2', .2, 3.1, -.1, 2.4, .4, 2.0);
  });
}
for (const [name, crown] of [['Baobab', '#6fbf4a'], ['Bare Baobab', null]]) {
  add('Savanna', name, { trunk: '#b08a66', bark: '#8a6a4e', leaf: crown || '#6fbf4a' }, (T) => {
    const top = stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[1.4, .3, 1.4, 0, 0, 'bark'], [1.3, 1.2, 1.3], [1.1, 1.0, 1.1], [.8, .5, .8]]);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * PI * 2, g = T.g(null, 'branch', Math.cos(a) * .25, top - .1, Math.sin(a) * .25, Math.sin(a) * .7, 0, -Math.cos(a) * .7);
      T.b(g, 'branch', 'trunk', .2, .8, .2, 0, .4, 0);
      if (crown) blob(T, g, 'crown', 'leaf', 0, .9, 0, .7, .45, .7);
    }
  });
}

// ===== Fruit trees =====
for (const [name, fruit] of [['Apple Tree', '#ff2f3f'], ['Orange Tree', '#ff8a1f'], ['Lemon Tree', '#ffe02a'], ['Peach Tree', '#ffa07a']]) {
  add('Fruit', name, { ...TR, leaf: '#3faf4a', leaf2: '#6fd65a', fruit }, (T) => {
    trunk(T, .4, 1.3);
    crowns(T, [[0, 2.2, 0, 2.3, 1.5, 2.3], [.1, 3.0, 0, 1.3, .7, 1.3]], { fruit: true, ndots: 6 });
    for (const [x, z] of [[.8, .5], [-.6, .7], [.4, -.9]]) T.b(null, 'fallen_fruit', 'fruit', .18, .18, .18, x, .09, z);
  });
}

// ===== Giant mushrooms =====
for (const [name, pal] of [['Red Mushroom Tree', { stem: '#fff4e0', cap: '#ff3b3f', gill: '#ffd9c2', spot: '#ffffff' }], ['Blue Glow Mushroom Tree', { stem: '#e6f4ff', cap: '#2f63c9', gill: '#a6d8ff', spot: '#3ff6ff', glowSpot: '#3ff6ff' }], ['Purple Mushroom Tree', { stem: '#f6ecd8', cap: '#a05cff', gill: '#e6d2ff', spot: '#f4e9ff' }]]) {
  add('Fantasy', name, pal, (T) => { toadstool(T, 0, 0, 3.2, { spot: pal.glowSpot ? 'glowSpot' : 'spot' }); toadstool(T, 1.1, .7, .9, { spot: pal.glowSpot ? 'glowSpot' : 'spot' }); });
}
// ===== Magic crystal trees =====
for (const [name, l, g] of [['Crystal Tree Blue', '#2f63c9', '#3ff6ff'], ['Crystal Tree Purple', '#6a2fc9', '#d58bff'], ['Crystal Tree Pink', '#c92f8a', '#ff8ad8'], ['Crystal Tree Gold', '#c98a1f', '#ffe14a']]) {
  add('Fantasy', name, { trunk: '#3a3050', bark: '#2b2440', leaf: l, leaf2: l, glowLeaf: g, crystal: g, tip: '#ffffff' }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.7, .2, .7, 0, 0, 'bark'], [.44, .8, .44], [.38, .7, .38, .1], [.34, .6, .34, -.05]]);
    crowns(T, [[0, 2.8, 0, 2.4, 1.4, 2.4], [0, 3.6, 0, 1.4, .8, 1.4]], { leaf2: 'glowLeaf', ndots: 14 });
    for (const [x, z, h, rz] of [[.6, .5, .5, -.3], [-.55, .4, .4, .3], [.2, -.6, .35, 0]]) crystal(T, null, 'crystal', 'tip', .16, h, x, .05, z, 0, rz);
  });
}
// ===== Jungle =====
for (const [name, l, l2] of [['Jungle Tree', '#2f9e3a', '#4fc24a'], ['Rainforest Giant', '#1f8a3a', '#3faf4a'], ['Vine Jungle Tree', '#3faf3a', '#6fd65a']]) {
  const big = name.includes('Giant');
  add('Jungle', name, { trunk: '#7a5a3e', bark: '#5e432e', leaf: l, leaf2: l2, vine: '#3a8a2a' }, (T) => {
    const h = big ? 4.2 : 3.2;
    T.b(null, 'trunk', 'trunk', .6, h, .6, 0, h / 2, 0);
    for (let i = 0; i < 4; i++) { const g = T.g(null, 'buttress', 0, 0, 0, 0, i * PI / 2 + .4, 0); T.b(g, 'buttress', 'bark', .14, .9, .7, 0, .45, .5); }
    crowns(T, [[0, h + .3, 0, big ? 4.2 : 3.4, .9, big ? 3.8 : 3.0], [.3, h + .9, -.2, 2.2, .6, 2.0]], { ndots: 12 });
    const nv = name.startsWith('Vine') ? 9 : 4;
    for (let i = 0; i < nv; i++) { const a = i / nv * PI * 2 + .3, L = .8 + (i % 3) * .5; T.b(null, 'vine', 'vine', .08, L, .08, Math.cos(a) * 1.3, h - .1 - L / 2, Math.sin(a) * 1.2); }
  });
}
// ===== Garden trees =====
const POT = { pot: '#d9743a', pot2: '#b85a2a' };
add('Garden', 'Bonsai', { ...POT, trunk: '#6b4225', bark: '#4a2a18', leaf: '#3f9a4a', leaf2: '#6fc25a' }, (T) => {
  const y = pot(T, .9, .4);
  const g = T.g(null, 'bonsai', 0, y, 0, 0, 0, .35); T.b(g, 'trunk', 'trunk', .16, .5, .16, 0, .25, 0);
  const g2 = T.g(g, 'bonsai', 0, .45, 0, 0, 0, -.9); T.b(g2, 'trunk', 'trunk', .13, .45, .13, 0, .22, 0);
  blob(T, null, 'pad', 'leaf', -.3, y + .55, 0, .6, .2, .5); blob(T, null, 'pad', 'leaf2', .15, y + .85, .05, .55, .2, .45); blob(T, null, 'pad', 'leaf', -.1, y + 1.05, -.05, .4, .16, .4);
});
add('Garden', 'Ball Topiary', { ...POT, trunk: '#6b4225', leaf: '#3faf4a', leaf2: '#6fd65a' }, (T) => {
  const y = pot(T, .8, .55); T.b(null, 'stem', 'trunk', .12, .7, .12, 0, y + .35, 0);
  blob(T, null, 'ball', 'leaf', 0, y + 1.1, 0, .9, .8, .9); blob(T, null, 'ball', 'leaf', 0, y + 1.85, 0, .6, .55, .6);
});
add('Garden', 'Cone Topiary', { ...POT, trunk: '#6b4225', leaf: '#2f9a4a', leaf2: '#4fbb5a' }, (T) => {
  const y = pot(T, .8, .55);
  [[.8, .3], [.66, .3], [.52, .3], [.38, .3], [.24, .25]].reduce((yy, [w, h], i) => { T.b(null, 'cone', i % 2 ? 'leaf2' : 'leaf', w, h, w, 0, yy + h / 2, 0); return yy + h; }, y);
});
// ===== Saplings =====
add('Sapling', 'Oak Sapling', { ...TR, leaf: '#4fbf45', leaf2: '#7ee05a', dirt: '#6b4225' }, (T) => { T.b(null, 'dirt', 'dirt', .5, .08, .5, 0, .04, 0); T.b(null, 'trunk', 'trunk', .1, .7, .1, 0, .43, 0); blob(T, null, 'crown', 'leaf', 0, .9, 0, .6, .45, .6); });
add('Sapling', 'Pine Sapling', { ...TR, leaf: '#2f9e5a', leaf2: '#3fbb6a', dirt: '#6b4225' }, (T) => { T.b(null, 'dirt', 'dirt', .5, .08, .5, 0, .04, 0); T.b(null, 'trunk', 'trunk', .1, .3, .1, 0, .23, 0); pineTiers(T, 3, .7, { y: .3, step: .28, shrink: .2 }); });
add('Sapling', 'Palm Sapling', { ...PALM, dirt: '#c9a46a' }, (T) => {
  T.b(null, 'dirt', 'dirt', .5, .08, .5, 0, .04, 0); T.b(null, 'trunk', 'trunk', .14, .5, .14, 0, .33, 0);
  for (let i = 0; i < 5; i++) { const f = T.g(null, 'frond', 0, .58, 0, 0, i * PI * .4, 0); T.b(f, 'frond', i % 2 ? 'leaf' : 'leaf2', .16, .05, .4, 0, 0, .2); T.b(f, 'frond', 'leaf', .1, .05, .25, 0, -.08, .45); }
});
add('Sapling', 'Birch Sapling', { ...BIRCH, leaf: '#6fd65a', leaf2: '#a8ec7a', dirt: '#6b4225' }, (T) => { T.b(null, 'dirt', 'dirt', .5, .08, .5, 0, .04, 0); T.b(null, 'trunk', 'trunk', .1, 1.0, .1, 0, .58, 0); blob(T, null, 'crown', 'leaf', 0, 1.15, 0, .45, .5, .45); blob(T, null, 'crown', 'leaf2', 0, 1.5, 0, .3, .3, .3); });
// ===== Festive =====
for (const [name, snow] of [['Christmas Tree', false], ['Snowy Christmas Tree', true]]) {
  add('Festive', name, { ...TR, leaf: '#2a8a4a', leaf2: '#35a55a', snow: '#f4fbff', glowA: '#ff3b3b', glowB: '#ffd23a', glowC: '#3fa9ff', glowStar: '#ffe14a', box1: '#e8302c', box2: '#3fa9ff', ribbon: '#ffd23a' }, (T) => {
    stack(T, null, 'trunk', 'trunk', 0, 0, 0, [[.55, .2, .55, 0, 0, 'bark'], [.38, .6, .38]]);
    const top = pineTiers(T, 5, 2.4, { snow, top: false });
    for (let i = 0; i < 16; i++) { const t = i / 16, w = (2.4 - t * 1.9) / 2, a = i * 2.4; T.b(null, 'light', ['glowA', 'glowB', 'glowC'][i % 3], .1, .1, .1, Math.cos(a) * w * .78, .95 + t * 2.6, Math.sin(a) * w * .78); }
    sparkle(T, 'glowStar', 0, top, 0, .45);
    for (const [x, z, s, k] of [[.6, .9, .4, 'box1'], [-.7, .7, .32, 'box2']]) { T.b(null, 'present', k, s, s, s, x, s / 2, z); T.b(null, 'ribbon', 'ribbon', s + .02, s * .2, s * .2 + .02, x, s / 2, z); }
  });
}
// ===== Swamp =====
for (const [name, l] of [['Mangrove', '#3f9a4a'], ['Swamp Cypress', '#5f8a3a']]) {
  add('Swamp', name, { trunk: '#6a5a44', bark: '#4e4232', leaf: l, leaf2: '#7fb85a', moss: '#8aa85a' }, (T) => {
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, g = T.g(null, 'prop_root', Math.cos(a) * .8, 0, Math.sin(a) * .8, -Math.sin(a) * .5, 0, Math.cos(a) * .5); T.b(g, 'root', 'bark', .14, 1.1, .14, 0, .55, 0); }
    T.b(null, 'trunk', 'trunk', .5, 2.0, .5, 0, 1.9, 0);
    crowns(T, [[0, 3.2, 0, 2.8, 1.1, 2.6]], { ndots: 8 });
    for (const [x, z, L] of [[.9, .3, .8], [-.8, -.4, 1.0], [.2, .9, .7], [-.3, -1.0, .6]]) T.b(null, 'moss', 'moss', .1, L, .1, x, 2.7 - L / 2, z);
  });
}
// ===== Candy =====
add('Fantasy', 'Lollipop Tree', { trunk: '#ffffff', stripe: '#ff3b5c', pink: '#ff6fb0', white: '#fff0f6', yellow: '#ffd23a' }, (T) => {
  T.b(null, 'stick', 'trunk', .2, 2.0, .2, 0, 1.0, 0);
  for (let i = 0; i < 6; i++) T.b(null, 'stripe', 'stripe', .22, .1, .22, 0, .2 + i * .3, 0);
  [[1.6, 'pink'], [1.2, 'white'], [.8, 'pink'], [.4, 'yellow']].forEach(([W, k], i) => { T.b(null, 'candy', k, W, W * .72, .3 + i * .03, 0, 2.6, 0); T.b(null, 'candy', k, W * .72, W, .3 + i * .03, 0, 2.6, 0); });
}, { view: { yaw: .5, pitch: .15 } });
add('Fantasy', 'Cotton Candy Tree', { trunk: '#fff4e0', bark: '#f0d6b0', leaf: '#ff9ad8', leaf2: '#8ad8ff' }, (T) => {
  trunk(T, .3, 1.5);
  blob(T, null, 'fluff', 'leaf', 0, 2.2, 0, 1.8, 1.2, 1.8); blob(T, null, 'fluff', 'leaf2', .5, 2.9, .2, 1.1, .8, 1.1); blob(T, null, 'fluff', 'leaf', -.4, 3.1, -.2, .9, .7, .9);
});
// ===== Fallen & bamboo =====
add('Fallen', 'Fallen Oak', { bark: '#6b4225', wood: '#f0c98a', ring: '#c98f4f', leaf: '#4fbf45', leaf2: '#7ee05a' }, (T) => {
  log(T, null, 'log', { bark: 'bark', end: 'wood', ring: 'ring' }, 3.0, .6, -.3, .3, 0);
  blob(T, null, 'crown', 'leaf', 1.6, .55, 0, 1.4, 1.1, 1.6); dots(T, 'leaf_tuft', 'leaf2', 1.6, .55, 0, 1.4, 1.1, 1.6, 6, .2);
  T.b(null, 'branch', 'bark', .16, .5, .16, -.6, .75, .1);
}, { view2: { yaw: .1, pitch: .2 } });
add('Fallen', 'Fallen Pine', { bark: '#5e432e', wood: '#e8c48a', ring: '#b88f5a', leaf: '#2f9e5a' }, (T) => {
  log(T, null, 'log', { bark: 'bark', end: 'wood', ring: 'ring' }, 3.4, .5, 0, .25, 0);
  for (const x of [-1, -.3, .4, 1.1]) for (const s of T.LR) T.b(null, 'stub', 'bark', .1, .1, .35, x, .3, s * .4);
  T.b(null, 'needles', 'leaf', .5, .4, .7, 1.9, .3, 0);
}, { view2: { yaw: .1, pitch: .2 } });
for (const [name, n, h] of [['Bamboo Short', 4, 2.2], ['Bamboo Tall', 5, 3.8], ['Bamboo Grove', 9, 3.2]]) {
  add('Bamboo', name, { stalk: '#7fc24a', node: '#5a9a3a', leaf: '#4fb84a', dirt: '#6b4225' }, (T) => {
    T.b(null, 'dirt', 'dirt', .9, .08, .9, 0, .04, 0);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = i ? .2 + (i % 3) * .1 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = h * (.75 + T.r() * .25);
      T.b(null, 'stalk', 'stalk', .1, hh, .1, x, hh / 2, z);
      for (let y = .5; y < hh; y += .5) T.b(null, 'node', 'node', .13, .04, .13, x, y, z);
      for (const s of T.LR) T.b(null, 'leaf', 'leaf', .3, .04, .1, x + s * .17, hh - .15, z, 0, 0, s * -.3);
    }
  });
}
// ===== The big one =====
add('Oak', 'Ancient Oak', { ...TR, leaf: '#3a9a40', leaf2: '#6fd65a', moss: '#7fb85a' }, (T) => {
  trunk(T, 1.1, 2.6);
  for (const s of T.LR) T.b(null, 'branch', 'trunk', 1.2, .4, .4, s * 1.0, 2.5, s * .1);
  crowns(T, [[0, 3.7, 0, 4.4, 2.2, 4.0], [-1.1, 4.9, .3, 2.4, 1.4, 2.4], [1.1, 4.8, -.4, 2.3, 1.3, 2.1], [0, 5.6, 0, 1.8, 1.0, 1.8]], { ndots: 18 });
  for (const [x, z] of [[.56, .2], [-.56, -.3]]) T.b(null, 'moss', 'moss', .06, .6, .4, x, 1.0, z);
});

export const DEFS = finish(0);
