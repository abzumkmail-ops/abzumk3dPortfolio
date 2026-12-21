// 1K Map Builder · 06 Buildings (ids 0501-0600)
// Real size (a storey is about 2.6 m). Doors face +Z.
import { shade, stack, disc, blob, ring, gem, crystal, sparkle, glyph, GL, PI, collector } from './shapes.js';
export const PACK = { title: '1K Map Builder · 06 Buildings', slug: 'mb1k_06_buildings' };
const { add, finish } = collector();

// ---------- palettes ----------
const P = (wall, trim, roof, extra = {}) => ({ wall, wall2: shade(wall, .86), trim, roof, roof2: shade(roof, .78), door: '#7a4b2a', door2: '#5e3a20', glass: '#8fd6ff', glass2: '#d8f4ff', frame: trim, stone: '#9aa0aa', stone2: '#7f8798', knob: '#ffc21f', brick: '#c4603a', dark: '#26262e', ...extra });
const VIEW = { view: { yaw: .75, pitch: .2 } };

// ---------- building helpers ----------
// flat box on the outside of a W x D footprint: side f(+Z) b(-Z) l(-X) r(+X); u = position along the face
function face(T, W, D, side, name, k, u, y, w, h, t, out = 0) {
  if (side === 'f') T.b(null, name, k, w, h, t, u, y, D / 2 + t / 2 - .02 + out);
  if (side === 'b') T.b(null, name, k, w, h, t, -u, y, -D / 2 - t / 2 + .02 - out);
  if (side === 'l') T.b(null, name, k, t, h, w, -W / 2 - t / 2 + .02 - out, y, u);
  if (side === 'r') T.b(null, name, k, t, h, w, W / 2 + t / 2 - .02 + out, y, -u);
}
function win(T, W, D, side, u, y, w = .7, h = .8, { bars = true, sill = true, shutter } = {}) {
  face(T, W, D, side, 'window_frame', 'frame', u, y, w + .14, h + .14, .06);
  face(T, W, D, side, 'window', 'glass', u, y, w, h, .06, .02);
  if (bars) { face(T, W, D, side, 'window_bar', 'frame', u, y, .05, h, .06, .04); face(T, W, D, side, 'window_bar', 'frame', u, y, w, .05, .06, .04); }
  if (sill) face(T, W, D, side, 'sill', 'frame', u, y - h / 2 - .1, w + .26, .06, .14);
  if (shutter) for (const s of [1, -1]) face(T, W, D, side, 'shutter', shutter, u + s * (w / 2 + .2), y, .24, h + .1, .06);
}
function door(T, W, D, side, u, { w = .9, h = 1.8, k = 'door', y0 = 0, step = true, round = false } = {}) {
  face(T, W, D, side, 'door_frame', 'frame', u, y0 + h / 2 + .04, w + .16, h + .1, .06);
  face(T, W, D, side, 'door', k, u, y0 + h / 2, w, h, .06, .02);
  face(T, W, D, side, 'door_panel', 'door2', u, y0 + h * .3, w * .6, h * .25, .06, .04);
  face(T, W, D, side, 'door_panel', 'door2', u, y0 + h * .68, w * .6, h * .25, .06, .04);
  face(T, W, D, side, 'knob', 'knob', u + w * .32, y0 + h * .5, .08, .08, .06, .06);
  if (round) face(T, W, D, side, 'door_top', k, u, y0 + h + .1, w * .6, .2, .06, .02);
  if (step) face(T, W, D, side, 'step', 'stone', u, y0 + .06, w + .5, .12, .4);
}
function base(T, W, D, k = 'stone', h = .25) { T.b(null, 'foundation', k, W + .16, h, D + .16, 0, h / 2, 0); return h; }
function box(T, W, D, H, y0, k = 'wall') { T.b(null, 'walls', k, W, H, D, 0, y0 + H / 2, 0); return y0 + H; }
// corner posts + floor band trim
function trims(T, W, D, y0, H, k = 'trim') { for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'corner', k, .16, H, .16, a * W / 2, y0 + H / 2, b * D / 2); }
// stepped roofs; return top y
function gable(T, W, D, y, { n = 5, over = .3, h = .3, ridge = 'x', k = 'roof', k2 = 'roof2' } = {}) {
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n, key = i === n - 1 ? k2 : k;
    if (ridge === 'x') T.b(null, 'roof', key, W + over * 2, h, (D + over * 2) * t, 0, y + h / 2 + i * h, 0);
    else T.b(null, 'roof', key, (W + over * 2) * t, h, D + over * 2, 0, y + h / 2 + i * h, 0);
  }
  return y + n * h;
}
function hip(T, W, D, y, { n = 4, over = .3, h = .3, k = 'roof', k2 = 'roof2' } = {}) {
  for (let i = 0; i < n; i++) { const t = 1 - i / (n + .6); T.b(null, 'roof', i === n - 1 ? k2 : k, (W + over * 2) * t, h, (D + over * 2) * t, 0, y + h / 2 + i * h, 0); }
  return y + n * h;
}
function flat(T, W, D, y, k = 'trim', h = .3) { T.b(null, 'roof', 'roof', W, .12, D, 0, y + .06, 0); ring(T, null, k, 0, y + h / 2, 0, W + .1, .18, false, h); return y + h; }
function cornice(T, W, D, y, k = 'trim') { T.b(null, 'cornice', k, W + .2, .16, D + .2, 0, y + .08, 0); return y + .16; }
function chimney(T, x, z, y0, y1, k = 'brick') { T.b(null, 'chimney', k, .5, y1 - y0, .5, x, (y0 + y1) / 2, z); T.b(null, 'chimney_cap', 'stone2', .62, .12, .62, x, y1 + .06, z); }
function awning(T, W, D, y, k1, k2, n = 6, depth = .9) {
  for (let i = 0; i < n; i++) { const g = T.g(null, 'awning', -W / 2 + (i + .5) * W / n, y, D / 2, -.38, 0, 0); T.b(g, 'awning', i % 2 ? k2 : k1, W / n, .06, depth, 0, 0, depth / 2); T.b(g, 'awning_flap', i % 2 ? k2 : k1, W / n, .2, .05, 0, -.1, depth); }
}
function signBoard(T, W, D, y, w, h, k, rows, gk, px) { face(T, W, D, 'f', 'sign', k, 0, y, w, h, .1); if (rows) glyph(T, null, gk, rows, 0, y, D / 2 + .1, px); }
const G2 = {
  coin: [' ### ', '#  # ', ' ##  ', '  ## ', '#  # ', ' ### '],
  cup: ['#### ', '#####', '#### ', ' ##  '],
  bone: ['#   #', '#####', '#   #'],
  drop: ['  #  ', ' ### ', '#####', '#####', ' ### '],
  book: ['## ##', '## ##', '## ##', '#####'],
  bell: ['  #  ', ' ### ', ' ### ', '#####', '  #  '],
  fish: [' ##  #', '######', ' ##  #'],
};

// ===== Cottages (6) =====
function cottage(T, { chim = true, snow = false } = {}) {
  const W = 4.6, D = 4.0, H = 2.6, y0 = base(T, W, D);
  box(T, W, D, H, y0); trims(T, W, D, y0, H);
  const top = gable(T, W, D, y0 + H, { n: 6, h: .28 });
  if (snow) T.b(null, 'snow', 'snow', W + .5, .14, (D + .6) / 6 + .1, 0, top + .07, 0);
  door(T, W, D, 'f', 0, { y0 });
  for (const u of [-1.4, 1.4]) win(T, W, D, 'f', u, y0 + 1.3, .7, .8, { shutter: 'roof' });
  for (const s of ['l', 'r', 'b']) win(T, W, D, s, 0, y0 + 1.3, .8, .8);
  if (chim) chimney(T, 1.3, -.8, y0 + H, top + .2);
  T.b(null, 'flower_box', 'roof2', .8, .16, .18, -1.4, y0 + .72, D / 2 + .12); T.b(null, 'flowers', 'flower', .7, .1, .12, -1.4, y0 + .84, D / 2 + .12);
}
for (const [name, w, t, r] of [['Red Cottage', '#e8584a', '#fff1e0', '#5b5f6e'], ['Blue Cottage', '#4f8fff', '#ffffff', '#2f3d5e'], ['Yellow Cottage', '#ffd24a', '#ffffff', '#c8482c'], ['Green Cottage', '#6fcf6a', '#fff6e0', '#7a4b2a'], ['Pink Cottage', '#ff9ac6', '#ffffff', '#7a3a5a'], ['White Cottage', '#f4f0e8', '#8a5a34', '#3a6bd0']]) {
  add('Houses', name, P(w, t, r, { flower: '#ff4a7a' }), (T) => cottage(T), VIEW);
}
// ===== Two-storey houses (6) =====
function twoStorey(T, { porch = true } = {}) {
  const W = 5.4, D = 4.6, H = 2.6, y0 = base(T, W, D);
  box(T, W, D, H, y0); box(T, W, D, H, y0 + H, 'wall2'); trims(T, W, D, y0, H * 2);
  T.b(null, 'floor_band', 'trim', W + .1, .14, D + .1, 0, y0 + H, 0);
  const top = hip(T, W, D, y0 + H * 2, { n: 5 });
  door(T, W, D, 'f', -1.4, { y0 });
  win(T, W, D, 'f', .9, y0 + 1.3, 1.6, .9);
  for (const u of [-1.4, 0, 1.4]) win(T, W, D, 'f', u, y0 + H + 1.3, .7, .9);
  for (const s of ['l', 'r']) for (const y of [1.3, H + 1.3]) win(T, W, D, s, 0, y0 + y, .8, .9);
  for (const u of [-1.2, 1.2]) for (const y of [1.3, H + 1.3]) win(T, W, D, 'b', u, y0 + y, .8, .9);
  chimney(T, -1.6, -1.0, y0 + H * 2, top + .3);
  if (porch) { T.b(null, 'porch_roof', 'roof2', 2.0, .14, 1.2, -1.4, y0 + 2.3, D / 2 + .6); for (const s of [1, -1]) T.b(null, 'porch_post', 'trim', .14, 2.2, .14, -1.4 + s * .85, y0 + 1.1, D / 2 + 1.1); T.b(null, 'porch_floor', 'stone', 2.2, .12, 1.3, -1.4, y0 + .06, D / 2 + .62); }
}
for (const [name, w, t, r] of [['Red Family House', '#d94a3a', '#ffffff', '#3a3d4a'], ['Blue Family House', '#5b9be0', '#ffffff', '#2f3d5e'], ['Mint Family House', '#7fdcc0', '#ffffff', '#3a6a7a'], ['Beige Family House', '#e8d4a8', '#8a5a34', '#a84a2a'], ['Grey Family House', '#a9b0c0', '#ffffff', '#c8482c'], ['Lavender Family House', '#c8a8ff', '#ffffff', '#5a3a8a']]) {
  add('Houses', name, P(w, t, r), (T) => twoStorey(T), VIEW);
}
// ===== Townhouses (4) =====
function townhouse(T, { floors = 3 } = {}) {
  const W = 3.4, D = 5, H = 2.6, y0 = base(T, W, D, 'stone', .5);
  for (let f = 0; f < floors; f++) { box(T, W, D, H, y0 + f * H, f % 2 ? 'wall2' : 'wall'); T.b(null, 'floor_band', 'trim', W + .08, .12, D + .08, 0, y0 + (f + 1) * H, 0); }
  const top = cornice(T, W, D, y0 + floors * H); T.b(null, 'roof', 'roof', W - .1, .3, D - .1, 0, top + .15, 0);
  door(T, W, D, 'f', -.7, { y0, round: true });
  for (let i = 0; i < 3; i++) face(T, W, D, 'f', 'stoop', 'stone', -.7, .4 - i * .14 - .07 + .02, 1.3, .14, .3 + i * .3);
  win(T, W, D, 'f', .8, y0 + 1.3, .8, 1.2);
  for (let f = 1; f < floors; f++) for (const u of [-.8, .8]) win(T, W, D, 'f', u, y0 + f * H + 1.3, .8, 1.2);
  for (const s of [1, -1]) T.b(null, 'side_wall', 'brick', .1, floors * H + .3, D, s * (W / 2 + .03), y0 + (floors * H + .3) / 2, 0);
}
for (const [name, w, t] of [['Red Townhouse', '#c4503a', '#f4f0e8'], ['Blue Townhouse', '#3f6bd0', '#ffffff'], ['Green Townhouse', '#3f9a6a', '#ffffff'], ['Cream Townhouse', '#f2e2b8', '#6b4225']]) {
  add('Houses', name, P(w, t, '#3a3d4a'), (T) => townhouse(T), VIEW);
}
// ===== Cabins (3) =====
function cabin(T, { snow = false } = {}) {
  const W = 4.6, D = 3.8, H = 2.4, y0 = base(T, W, D, 'stone', .3);
  for (let i = 0; i < 8; i++) { const y = y0 + .15 + i * .3; T.b(null, 'log', i % 2 ? 'wall' : 'wall2', W + .3, .3, D - .2, 0, y, 0); T.b(null, 'log', i % 2 ? 'wall2' : 'wall', W - .2, .3, D + .3, 0, y, 0); }
  const top = gable(T, W, D, y0 + H, { n: 5, over: .45, h: .32 });
  if (snow) for (let i = 0; i < 2; i++) T.b(null, 'snow', 'snow', W + 1.0, .12, (D + .9) * (1 - (4 - i) / 5) + .1, 0, y0 + H + (4 - i) * .32 + .38, 0);
  door(T, W + .3, D + .3, 'f', -.9, { y0 });
  win(T, W + .3, D + .3, 'f', 1.1, y0 + 1.3, .8, .7);
  for (const s of ['l', 'r']) win(T, W + .3, D + .3, s, 0, y0 + 1.3, .7, .7);
  chimney(T, -1.6, 0, y0, top + .3, 'stone');
  T.b(null, 'porch', 'wall2', W + .3, .14, 1.2, 0, y0 + .07, D / 2 + .7); for (let i = 0; i < 4; i++) T.b(null, 'firewood', 'wall', .24, .24, .5, 1.9, y0 + .26 + (i >> 1) * .24, D / 2 + .5 + (i % 2) * .3, 0, 0, 0);
}
add('Houses', 'Log Cabin', P('#a8743f', '#5e3a20', '#5b5f6e'), (T) => cabin(T), VIEW);
add('Houses', 'Dark Log Cabin', P('#6b4225', '#3a2b20', '#3a6a3a'), (T) => cabin(T), VIEW);
add('Houses', 'Snowy Log Cabin', P('#a8743f', '#5e3a20', '#5b5f6e', { snow: '#f4fbff' }), (T) => cabin(T, { snow: true }), VIEW);
// ===== Special homes (4) =====
add('Houses', 'Mansion', P('#f4f0e8', '#c8c2b8', '#3a3d4a', { gold: '#ffc21f' }), (T) => {
  const W = 9, D = 5.6, H = 2.8, y0 = base(T, W, D, 'stone', .4);
  box(T, W, D, H, y0); box(T, W, D, H, y0 + H, 'wall2'); T.b(null, 'floor_band', 'trim', W + .1, .14, D + .1, 0, y0 + H, 0);
  hip(T, W, D, y0 + H * 2, { n: 5 });
  const C = 3.2; T.b(null, 'portico', 'wall', C, H * 2, 1.4, 0, y0 + H, D / 2 + .7); for (let i = 0; i < 4; i++) T.b(null, 'column', 'trim', .3, H * 2 - .2, .3, -1.3 + i * .87, y0 + H - .1, D / 2 + 1.3);
  gable(T, C, 1.6, y0 + H * 2, { n: 3, over: .1, ridge: 'z', k: 'trim', k2: 'trim' });
  door(T, C, D + 2.8, 'f', 0, { y0, w: 1.2, h: 2.2 });
  for (const u of [-3.4, -2.2, 2.2, 3.4]) for (const y of [1.4, H + 1.4]) win(T, W, D, 'f', u, y0 + y, .7, 1.2, { shutter: 'roof' });
  for (const s of [1, -1]) chimney(T, s * 3.6, 0, y0 + H * 2, y0 + H * 2 + 2.0);
  for (let i = 0; i < 4; i++) T.b(null, 'stairs', 'stone', C + .4 - i * .2, .1, .3, 0, .05 + i * .1, D / 2 + 2.3 - i * .25);
}, VIEW);
add('Houses', 'Beach House', P('#7fd4ff', '#ffffff', '#ff8a5a', { wood: '#c98f4f' }), (T) => {
  const W = 4.6, D = 4.0, H = 2.6, y0 = 1.4;
  for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'stilt', 'wood', .24, y0, .24, a * 2.0, y0 / 2, b * 1.7);
  T.b(null, 'deck', 'wood', W + 1.0, .16, D + 1.6, 0, y0 - .08, .3);
  box(T, W, D, H, y0); gable(T, W, D, y0 + H, { n: 5 });
  for (let i = 0; i < 6; i++) T.b(null, 'siding', 'wall2', W + .01, .04, D + .01, 0, y0 + .4 + i * .4, 0);
  door(T, W, D, 'f', -1.0, { y0, step: false }); win(T, W, D, 'f', 1.0, y0 + 1.3, 1.2, .9);
  for (const s of [1, -1]) T.b(null, 'rail', 'trim', W + 1.0, .08, .08, 0, y0 + .8, s * 0 + D / 2 + 1.06); for (let i = 0; i < 9; i++) T.b(null, 'baluster', 'trim', .06, .8, .06, -2.6 + i * .65, y0 + .4, D / 2 + 1.06);
  for (let i = 0; i < 7; i++) T.b(null, 'stairs', 'wood', 1.0, .1, .3, 2.2, y0 - .2 - i * .2, D / 2 + 1.3 + i * .25);
}, VIEW);
add('Houses', 'Modern House', P('#f4f4f6', '#3a3d4a', '#3a3d4a', { wood: '#c98f4f' }), (T) => {
  const y0 = base(T, 6, 4.6, 'stone2', .2);
  T.b(null, 'block', 'wall', 6, 2.8, 4.6, 0, y0 + 1.4, 0); T.b(null, 'block_upper', 'wood', 4.0, 2.6, 4.2, -1.0, y0 + 2.8 + 1.3, -.2);
  T.b(null, 'roof', 'trim', 6.2, .16, 4.8, 0, y0 + 2.88, 0); T.b(null, 'roof', 'trim', 4.2, .16, 4.4, -1.0, y0 + 5.48, -.2);
  face(T, 6, 4.6, 'f', 'glass_wall', 'glass', 1.2, y0 + 1.3, 3.0, 2.2, .06); for (const u of [0, 1.2, 2.4]) face(T, 6, 4.6, 'f', 'mullion', 'trim', u - .15 + .15 * 0, y0 + 1.3, .06, 2.2, .06, .02);
  face(T, 4.0, 4.2, 'f', 'glass_band', 'glass', -1.0, y0 + 4.2, 3.4, 1.2, .06); T.b(null, 'door', 'trim', 1.0, 2.1, .06, -1.8, y0 + 1.05, 2.33);
  T.b(null, 'balcony', 'glass2', 2.0, .8, .06, 2.0, y0 + 3.3, 1.2); T.b(null, 'balcony_floor', 'trim', 2.0, .1, 2.6, 2.0, y0 + 2.95, 0);
}, VIEW);
add('Houses', 'Modern Villa', P('#e8e0d0', '#3a3d4a', '#3a3d4a', { water: '#3fa9ff', wood: '#c98f4f' }), (T) => {
  const y0 = base(T, 8, 5, 'stone2', .2);
  T.b(null, 'block', 'wall', 5, 3.0, 5, -1.5, y0 + 1.5, 0); T.b(null, 'block_wood', 'wood', 3, 2.6, 4, 2.5, y0 + 1.3, -.5);
  T.b(null, 'roof', 'trim', 8.4, .2, 5.4, 0, y0 + 3.1, 0);
  face(T, 5, 5, 'f', 'glass_wall', 'glass', -1.5, y0 + 1.4, 3.6, 2.4, .06); T.b(null, 'door', 'trim', .9, 2.1, .06, 3.2, y0 + 1.05, 1.53);
  T.b(null, 'pool_rim', 'stone', 3.6, .2, 2.0, -1.5, .1, 3.6); T.b(null, 'pool', 'water', 3.2, .22, 1.6, -1.5, .12, 3.6);
}, { view: { yaw: .75, pitch: .3 } });
// ===== Shops (12) =====
function shop(T, { aw1 = 'aw1', aw2 = 'aw2', rows, roofProp, sideProp } = {}) {
  const W = 4.6, D = 4.0, H = 3.2, y0 = base(T, W, D, 'stone', .2);
  box(T, W, D, H, y0); const top = flat(T, W, D, y0 + H);
  face(T, W, D, 'f', 'shop_window', 'glass', -1.0, y0 + 1.1, 2.2, 1.5, .06); face(T, W, D, 'f', 'shop_window_frame', 'frame', -1.0, y0 + .3, 2.4, .2, .1);
  face(T, W, D, 'f', 'window_bar', 'frame', -1.0, y0 + 1.1, .06, 1.5, .06, .02);
  door(T, W, D, 'f', 1.3, { y0, w: 1.0, h: 2.0, k: 'glass' });
  awning(T, W, D, y0 + 2.4, aw1, aw2, 8);
  signBoard(T, W, D, y0 + 2.85, 3.0, .6, 'sign', rows, 'signText', .1);
  for (const s of ['l', 'r']) win(T, W, D, s, 0, y0 + 1.6, .9, .9);
  if (roofProp) roofProp(T, top);
  if (sideProp) sideProp(T, y0);
  return { W, D, y0, top };
}
const SHOP = (wall, aw1, aw2, sign, signText, extra) => P(wall, '#ffffff', '#3a3d4a', { aw1, aw2, sign, signText, ...extra });
add('Shops', 'Bakery', SHOP('#f2d9b0', '#ff8ab8', '#ffffff', '#8a5a34', '#ffe9b0', { bread: '#e8a050', bread2: '#c8783a' }), (T) => shop(T, { rows: GL.heart, roofProp: (T, y) => { T.b(null, 'bread', 'bread', 2.0, .8, 1.0, 0, y + .4, 0); T.b(null, 'bread', 'bread', 1.8, 1.0, .8, 0, y + .5, 0); for (let i = 0; i < 4; i++) T.b(null, 'bread_cut', 'bread2', .1, .12, .82, -.6 + i * .4, y + 1.0, 0, 0, 0, .4); } }), VIEW);
add('Shops', 'Cafe', SHOP('#a8743f', '#3f9a6a', '#ffffff', '#3a2b20', '#ffffff', { cup: '#ffffff', coffee: '#6b3a22', steam: '#e8f4ff' }), (T) => shop(T, { rows: G2.cup, roofProp: (T, y) => { stack(T, null, 'cup', 'cup', 0, y, 0, [[1.0, .2, 1.0], [1.2, .9, 1.2]]); T.b(null, 'coffee', 'coffee', 1.0, .05, 1.0, 0, y + 1.1, 0); T.b(null, 'handle', 'cup', .14, .5, .4, .7, y + .6, 0); T.b(null, 'steam', 'steam', .14, .5, .14, -.2, y + 1.5, 0); T.b(null, 'steam', 'steam', .14, .4, .14, .2, y + 1.7, 0); }, sideProp: (T, y0) => { for (const x of [-1.6, -.4]) { T.b(null, 'table', 'cup', .6, .06, .6, x, .75, 3.2); T.b(null, 'table_leg', 'dark', .08, .72, .08, x, .38, 3.2); } } }), VIEW);
add('Shops', 'Pizza Shop', SHOP('#f4f0e8', '#e8302c', '#2f9a4a', '#e8302c', '#ffffff', { crust: '#e8b060', cheese: '#ffd24a', pep: '#c8282c' }), (T) => shop(T, { rows: GL.star, roofProp: (T, y) => { const g = T.g(null, 'pizza', 0, y + .9, 0, -.3, 0, 0); for (let i = 0; i < 5; i++) T.b(g, 'pizza', 'cheese', 1.6 - i * .32, .3, .12, 0, .5 - i * .3, 0); T.b(g, 'crust', 'crust', 1.8, .24, .2, 0, .7, 0); for (const [x, yy] of [[-.3, .3], [.3, .2], [0, -.2]]) T.b(g, 'pepperoni', 'pep', .22, .22, .14, x, yy, .02); } }), VIEW);
add('Shops', 'Flower Shop', SHOP('#c8f0d0', '#ff6fb0', '#ffffff', '#3f9a6a', '#ffffff', { pot: '#d9743a', leaf: '#3fae4a', f1: '#ff3b5c', f2: '#ffd23a', f3: '#b07bff' }), (T) => shop(T, { rows: GL.heart, sideProp: (T, y0) => { for (let i = 0; i < 4; i++) { const x = -1.8 + i * .5; stack(T, null, 'pot', 'pot', x, 0, 2.6, [[.36, .34, .36]]); T.b(null, 'leaf', 'leaf', .4, .2, .4, x, .44, 2.6); T.b(null, 'flower', ['f1', 'f2', 'f3', 'f1'][i], .2, .16, .2, x, .6, 2.6); } }, roofProp: (T, y) => { for (const [x, k] of [[-1.2, 'f1'], [0, 'f2'], [1.2, 'f3']]) { T.b(null, 'stem', 'leaf', .1, .7, .1, x, y + .35, 0); T.b(null, 'petals', k, .6, .6, .14, x, y + .9, 0); T.b(null, 'centre', 'f2', .22, .22, .16, x, y + .9, .02); } } }), VIEW);
add('Shops', 'Toy Shop', SHOP('#7fb8ff', '#ffd21f', '#ff3b5c', '#ff3b5c', '#ffffff', { b1: '#ff3b5c', b2: '#3fa9ff', b3: '#5fcf55', b4: '#ffd21f' }), (T) => shop(T, { rows: GL.star, roofProp: (T, y) => { for (const [x, yy, z, k] of [[-.6, 0, 0, 'b1'], [.4, 0, 0, 'b2'], [-.1, .7, 0, 'b3'], [.9, 0, -.8, 'b4'], [-.2, 0, -.8, 'b4']]) T.b(null, 'toy_block', k, .7, .7, .7, x, y + yy + .35, z); glyph(T, null, 'aw1', ['###', '#  ', '###', '  #', '###'].map(r => r.replace(/ /g, ' ')), -.1, y + 1.05, .36, .08); } }), VIEW);
add('Shops', 'Pet Shop', SHOP('#ffe9b0', '#3fa9ff', '#ffffff', '#3fa9ff', '#ffffff', { bone: '#f4f0e8' }), (T) => shop(T, { rows: G2.bone, roofProp: (T, y) => { T.b(null, 'bone', 'bone', 2.0, .4, .4, 0, y + .5, 0); for (const s of [1, -1]) for (const t of [1, -1]) T.b(null, 'bone_end', 'bone', .5, .5, .5, s * 1.0, y + .5 + t * .22, 0); } }), VIEW);
add('Shops', 'Grocery Store', SHOP('#f4f0e8', '#5fcf55', '#ffffff', '#3f9a4a', '#ffffff', { crate: '#c98f4f', apple: '#e8302c', orange: '#ff8a1f', banana: '#ffd24a', melon: '#3fae4a' }), (T) => shop(T, { rows: GL.cross, sideProp: (T) => { for (let i = 0; i < 4; i++) { const x = -1.9 + i * .55; T.b(null, 'crate', 'crate', .5, .4, .5, x, .2, 2.7); T.b(null, 'fruit', ['apple', 'orange', 'banana', 'melon'][i], .42, .14, .42, x, .45, 2.7); } } }), VIEW);
add('Shops', 'Ice Cream Shop', SHOP('#fff0f6', '#ff8ab8', '#ffffff', '#ff6fb0', '#ffffff', { cone: '#e8b060', cream: '#ffb3d1', cream2: '#a8e8c8', cherry: '#e8302c' }), (T) => shop(T, { rows: GL.heart, roofProp: (T, y) => { for (let i = 0; i < 4; i++) T.b(null, 'cone', 'cone', .7 - i * .15, .4, .7 - i * .15, 0, y + 1.4 - i * .4, 0); T.b(null, 'scoop', 'cream', .9, .5, .9, 0, y + 1.85, 0); T.b(null, 'scoop', 'cream2', .8, .45, .8, 0, y + 2.3, 0); T.b(null, 'cherry', 'cherry', .2, .2, .2, 0, y + 2.6, 0); } }), VIEW);
add('Shops', 'Gem Shop', SHOP('#5a4a7a', '#b07bff', '#e2ccff', '#2b2240', '#e2ccff', { gem: '#5ff0ff', gemTop: '#c2fbff' }), (T) => shop(T, { rows: GL.star, roofProp: (T, y) => { gem(T, null, 0, y + .2, 0, 1.4); sparkle(T, 'gemTop', .9, y + 1.8, 0, .3); } }), VIEW);
add('Shops', 'Burger Shop', SHOP('#ffd24a', '#e8302c', '#ffffff', '#e8302c', '#ffd24a', { bun: '#e8a050', patty: '#6b3a22', lettuce: '#5fcf55', cheese: '#ffc21f' }), (T) => shop(T, { rows: GL.star, roofProp: (T, y) => stack(T, null, 'burger', 'bun', 0, y, 0, [[1.4, .3, 1.4], [1.6, .2, 1.6, 0, 0, 'patty'], [1.7, .08, 1.7, 0, 0, 'cheese'], [1.6, .1, 1.6, 0, 0, 'lettuce'], [1.5, .4, 1.5], [1.1, .2, 1.1]]) }), VIEW);
add('Shops', 'Donut Shop', SHOP('#fff0f6', '#ff6fb0', '#ffffff', '#ff6fb0', '#ffffff', { dough: '#e8a050', icing: '#ff8ab8', sprinkle: '#3fa9ff' }), (T) => shop(T, { rows: GL.heart, roofProp: (T, y) => { ring(T, null, 'dough', 0, y + 1.0, 0, 1.8, .5, true, .5); ring(T, null, 'icing', 0, y + 1.0, .06, 1.84, .4, true, .44); for (let i = 0; i < 6; i++) T.b(null, 'sprinkle', 'sprinkle', .14, .05, .05, Math.cos(i) * .7, y + 1.0 + Math.sin(i) * .7, .32); } }), VIEW);
add('Shops', 'Bank', P('#e8e0d0', '#c8c2b8', '#3a3d4a', { gold: '#ffc21f', gold2: '#ffe066' }), (T) => {
  const W = 6, D = 4.6, H = 3.6, y0 = base(T, W, D, 'stone', .4);
  box(T, W, D, H, y0); const top = cornice(T, W, D, y0 + H);
  gable(T, W, 1.4, top, { n: 3, over: .1, ridge: 'x', k: 'trim', k2: 'trim' });
  for (let i = 0; i < 4; i++) T.b(null, 'column', 'trim', .34, H, .34, -2.2 + i * 1.47, y0 + H / 2, D / 2 + .4);
  T.b(null, 'portico_roof', 'trim', W + .2, .3, 1.0, 0, y0 + H + .15, D / 2 + .35);
  door(T, W, D, 'f', 0, { y0, w: 1.2, h: 2.4, k: 'gold' });
  for (const u of [-1.8, 1.8]) win(T, W, D, 'f', u, y0 + 1.8, .7, 1.4);
  glyph(T, null, 'gold', G2.coin, 0, y0 + H + .7, D / 2 + .87, .1);
  for (let i = 0; i < 4; i++) T.b(null, 'steps', 'stone', W - i * .3, .1, .3, 0, .05 + i * .1, D / 2 + 1.3 - i * .25);
}, VIEW);
// ===== Town buildings (10) =====
add('Town', 'Fire Station', P('#e8302c', '#ffffff', '#3a3d4a', { garage: '#d8dce4', garage2: '#aab3c4' }), (T) => {
  const W = 7, D = 5, H = 4.0, y0 = base(T, W, D, 'stone', .15); box(T, W, D, H, y0); flat(T, W, D, y0 + H);
  for (const u of [-1.6, 1.6]) { face(T, W, D, 'f', 'garage_door', 'garage', u, y0 + 1.45, 2.4, 2.9, .06); for (let i = 0; i < 5; i++) face(T, W, D, 'f', 'garage_line', 'garage2', u, y0 + .35 + i * .55, 2.4, .05, .06, .02); }
  signBoard(T, W, D, y0 + 3.4, 4, .6, 'trim', GL.cross, 'wall', .1);
  T.b(null, 'tower', 'wall', 1.6, 3.0, 1.6, -2.6, y0 + H + 1.5, -1.2); hip(T, 1.6, 1.6, y0 + H + 3.0, { n: 3, over: .2 }); T.b(null, 'bell', 'knob', .4, .4, .4, -2.6, y0 + H + 2.4, -.38);
}, VIEW);
add('Town', 'Police Station', P('#3f6bd0', '#ffffff', '#2f3d5e', { glowRed: '#ff2f3f', glowBlue: '#3fa9ff' }), (T) => {
  const W = 6.4, D = 4.6, H = 3.4, y0 = base(T, W, D, 'stone', .3); box(T, W, D, H, y0); const top = flat(T, W, D, y0 + H);
  door(T, W, D, 'f', 0, { y0, w: 1.4, h: 2.2, k: 'glass' }); for (const u of [-2.2, -1.2, 1.2, 2.2]) win(T, W, D, 'f', u, y0 + 1.8, .6, 1.2);
  signBoard(T, W, D, y0 + 2.9, 3.4, .5, 'trim', GL.star, 'wall', .08);
  T.b(null, 'siren', 'glowRed', .5, .3, .5, -.4, top + .15, 0); T.b(null, 'siren', 'glowBlue', .5, .3, .5, .4, top + .15, 0);
}, VIEW);
add('Town', 'Hospital', P('#ffffff', '#d8dce4', '#aab3c4', { red: '#e8302c', glass: '#7fd4ff' }), (T) => {
  const W = 7, D = 5, H = 2.8, y0 = base(T, W, D, 'stone', .2);
  for (let f = 0; f < 3; f++) { box(T, W, D, H, y0 + f * H); for (const u of [-2.6, -1.3, 1.3, 2.6]) if (f) win(T, W, D, 'f', u, y0 + f * H + 1.4, .8, 1.0, { bars: false }); }
  const top = flat(T, W, D, y0 + 3 * H); face(T, W, D, 'f', 'entrance', 'glass', 0, y0 + 1.1, 2.2, 2.2, .06); T.b(null, 'canopy', 'red', 3.0, .2, 1.4, 0, y0 + 2.4, D / 2 + .7);
  T.b(null, 'cross_bg', 'trim', 1.8, 1.8, .1, 0, y0 + 2 * H + 1.4, D / 2 + .05 + .03 * 0); glyph(T, null, 'red', GL.cross, 0, y0 + 2 * H + 1.4, D / 2 + .1, .3);
  T.b(null, 'helipad', 'red', 2.6, .06, 2.6, 0, top + .03, 0); glyph(T, null, 'trim', GL.H, 0, top + .5, 0, .2);
}, VIEW);
add('Town', 'School', P('#c4603a', '#f4f0e8', '#3a3d4a', { clock: '#ffffff', hand: '#26262e', bell: '#ffc21f' }), (T) => {
  const W = 8, D = 5, H = 3.0, y0 = base(T, W, D, 'stone', .3); box(T, W, D, H, y0); box(T, W, D, H, y0 + H, 'wall2'); T.b(null, 'floor_band', 'trim', W + .1, .14, D + .1, 0, y0 + H, 0);
  gable(T, W, D, y0 + 2 * H, { n: 5 });
  door(T, W, D, 'f', 0, { y0, w: 1.6, h: 2.2 }); for (const u of [-3, -1.8, 1.8, 3]) for (const y of [1.6, H + 1.6]) win(T, W, D, 'f', u, y0 + y, .8, 1.2); for (const u of [-.8, .8]) win(T, W, D, 'f', u, y0 + H + 1.6, .6, 1.2);
  T.b(null, 'bell_tower', 'trim', 1.2, 1.4, 1.2, 0, y0 + 2 * H + 2.1, 0); T.b(null, 'bell', 'bell', .5, .5, .5, 0, y0 + 2 * H + 2.0, .4); hip(T, 1.2, 1.2, y0 + 2 * H + 2.8, { n: 3, over: .15 });
  T.b(null, 'clock', 'clock', 1.0, 1.0, .08, 0, y0 + 2 * H + .7, (D + .6) * .4 / 2 + .4); T.b(null, 'hand', 'hand', .06, .4, .1, 0, y0 + 2 * H + .85, (D + .6) * .2 + .44); T.b(null, 'hand', 'hand', .3, .06, .1, .12, y0 + 2 * H + .7, (D + .6) * .2 + .44);
}, VIEW);
add('Town', 'Town Hall', P('#e8e0d0', '#ffffff', '#3f8a7a', { gold: '#ffc21f', flag: '#e8302c' }), (T) => {
  const W = 8, D = 6, H = 4.2, y0 = base(T, W, D, 'stone', .6); box(T, W, D, H, y0); const top = cornice(T, W, D, y0 + H);
  for (let i = 0; i < 6; i++) T.b(null, 'column', 'trim', .4, H, .4, -3.2 + i * 1.28, y0 + H / 2, D / 2 + .5);
  T.b(null, 'portico', 'trim', W, .3, 1.2, 0, y0 + H + .15, D / 2 + .5); gable(T, W, 1.6, top, { n: 3, over: .1, k: 'trim', k2: 'trim' });
  stack(T, null, 'drum', 'wall', 0, top, -.5, [[3.0, 1.0, 3.0], [3.2, .15, 3.2, 0, 0, 'trim']]); stack(T, null, 'dome', 'roof', 0, top + 1.15, -.5, [[2.8, .6, 2.8], [2.2, .5, 2.2], [1.4, .4, 1.4], [.6, .3, .6, 0, 0, 'gold']]);
  T.b(null, 'flag_pole', 'trim', .08, 1.4, .08, 0, top + 3.65, -.5); T.b(null, 'flag', 'flag', .7, .45, .04, .38, top + 4.1, -.5);
  door(T, W, D, 'f', 0, { y0, w: 1.4, h: 2.6 }); for (const u of [-2.6, -1.3, 1.3, 2.6]) win(T, W, D, 'f', u, y0 + 2.0, .7, 1.8);
  for (let i = 0; i < 5; i++) T.b(null, 'steps', 'stone', 4 - i * .3, .12, .3, 0, .06 + i * .12, D / 2 + 1.9 - i * .25);
}, VIEW);
add('Town', 'Library', P('#a8743f', '#f4f0e8', '#3a6a7a', { b1: '#e8302c', b2: '#3f6bd0', b3: '#3f9a4a' }), (T) => {
  const W = 7, D = 5, H = 3.6, y0 = base(T, W, D, 'stone', .4); box(T, W, D, H, y0); const top = cornice(T, W, D, y0 + H); hip(T, W, D, top, { n: 4 });
  for (let i = 0; i < 4; i++) T.b(null, 'column', 'trim', .34, H, .34, -2.6 + i * 1.73, y0 + H / 2, D / 2 + .3);
  door(T, W, D, 'f', 0, { y0, w: 1.2, h: 2.4 }); for (const u of [-1.8, 1.8]) win(T, W, D, 'f', u, y0 + 1.8, 1.0, 1.6);
  signBoard(T, W, D, y0 + 3.15, 2.2, .5, 'trim', null); for (let i = 0; i < 6; i++) face(T, W, D, 'f', 'book', ['b1', 'b2', 'b3'][i % 3], -.6 + i * .24, y0 + 3.15, .16, .36, .06, .08);
  for (let i = 0; i < 3; i++) { stack(T, null, 'book_pile', ['b1', 'b2', 'b3'][i], -2.6 + i * .3, 0, D / 2 + 1.4, [[.6, .14, .4], [.55, .14, .4, 0, 0, ['b2', 'b3', 'b1'][i]]]); }
}, VIEW);
add('Town', 'Post Office', P('#f4f0e8', '#3f6bd0', '#c4503a', { mail: '#e8302c', yellow: '#ffd21f' }), (T) => {
  const W = 5.4, D = 4.2, H = 3.0, y0 = base(T, W, D, 'stone', .2); box(T, W, D, H, y0); gable(T, W, D, y0 + H, { n: 5 });
  door(T, W, D, 'f', 0, { y0 }); for (const u of [-1.7, 1.7]) win(T, W, D, 'f', u, y0 + 1.5, .9, 1.0);
  signBoard(T, W, D, y0 + 2.55, 3.2, .5, 'trim', null); T.b(null, 'envelope', 'wall', .8, .5, .06, 0, y0 + 2.55, D / 2 + .12); T.b(null, 'flap', 'trim', .56, .06, .06, 0, y0 + 2.65, D / 2 + .15, 0, 0, 0);
  stack(T, null, 'mailbox', 'mail', 2.4, 0, D / 2 + .8, [[.5, 1.0, .5], [.56, .2, .56]]); T.b(null, 'slot', 'dark', .3, .05, .05, 2.4, .85, D / 2 + 1.06);
}, VIEW);
add('Town', 'Church', P('#f4f0e8', '#c8c2b8', '#5b5f6e', { gold: '#ffc21f', glassR: '#ff6b6b', glassB: '#3fa9ff', glassY: '#ffd21f' }), (T) => {
  const W = 5, D = 8, H = 4.2, y0 = base(T, W, D, 'stone', .3); box(T, W, D, H, y0); gable(T, W, D, y0 + H, { n: 6, ridge: 'z', h: .4 });
  const tz = D / 2 - .9; T.b(null, 'steeple', 'wall', 2.0, 3.6, 2.0, 0, y0 + H + 1.8, tz); T.b(null, 'belfry', 'dark', .8, 1.0, .06, 0, y0 + H + 2.4, tz + 1.02);
  T.spike(null, 'spire', 'roof', 1.6, 3.4, 0, y0 + H + 3.6, tz); T.b(null, 'cross', 'gold', .12, .8, .12, 0, y0 + H + 7.4, tz); T.b(null, 'cross', 'gold', .5, .12, .12, 0, y0 + H + 7.5, tz);
  door(T, W, D, 'f', 0, { y0, w: 1.4, h: 2.6, round: true });
  for (const s of ['l', 'r']) for (const u of [-2.4, 0, 2.4]) { face(T, W, D, s, 'stained_glass', 'glassB', u, y0 + 2.2, .7, 1.8, .06); face(T, W, D, s, 'stained_glass', 'glassR', u, y0 + 2.5, .7, .5, .06, .02); face(T, W, D, s, 'stained_glass', 'glassY', u, y0 + 1.7, .7, .4, .06, .02); }
}, { view: { yaw: .7, pitch: .2 } });
add('Town', 'Gas Station', P('#f4f0e8', '#e8302c', '#e8302c', { pump: '#e8302c', pump2: '#ffffff', screen: '#26262e', hose: '#26262e', glowSign: '#ffd21f' }), (T) => {
  const W = 4, D = 3.4, H = 3.0, y0 = base(T, W, D, 'stone', .15); box(T, W, D, H, y0); flat(T, W, D, y0 + H, 'trim');
  T.b(null, 'shop_lower', 'pump', 4.0, .2, 3.4, 0, .25, 0); face(T, W, D, 'f', 'shop_window', 'glass', -.6, y0 + 1.2, 2.0, 1.6, .06); door(T, W, D, 'f', 1.2, { y0, k: 'glass' });
  for (const s of [1, -1]) for (const t of [1, -1]) T.b(null, 'canopy_post', 'pump2', .24, 4.0, .24, s * 2.0, 2.0, 4.6 + t * 1.4);
  T.b(null, 'canopy', 'pump2', 5.6, .4, 4.2, 0, 4.2, 4.6); T.b(null, 'canopy_band', 'pump', 5.62, .2, 4.22, 0, 4.1, 4.6);
  for (const x of [-1.0, 1.0]) { T.b(null, 'island', 'stone', .8, .2, 1.8, x, .1, 4.6); stack(T, null, 'pump', 'pump', x, .2, 4.6, [[.5, 1.3, .7], [.54, .16, .74, 0, 0, 'pump2']]); T.b(null, 'pump_screen', 'screen', .4, .3, .04, x, 1.2, 4.97); T.b(null, 'hose', 'hose', .06, .6, .06, x + .28, .9, 4.6); }
  T.b(null, 'price_sign', 'trim', .2, 3.0, .2, 3.4, 1.5, 6.2); T.b(null, 'price_board', 'pump', 1.0, 1.2, .14, 3.4, 3.2, 6.2); glyph(T, null, 'glowSign', G2.drop, 3.4, 3.2, 6.28, .14);
}, { view: { yaw: .9, pitch: .25 } });
add('Town', 'Clock Tower', P('#c8b48a', '#f4f0e8', '#3f6b5a', { clock: '#ffffff', hand: '#26262e', gold: '#ffc21f' }), (T) => {
  const y0 = base(T, 3, 3, 'stone', .4); stack(T, null, 'tower', 'wall', 0, y0, 0, [[3, 3, 3], [2.8, 3, 2.8, 0, 0, 'wall2'], [3.1, .2, 3.1, 0, 0, 'trim'], [2.6, 2.4, 2.6]]);
  const cy = y0 + 7.4; for (const [s, rot] of [['f', 0], ['l', 1], ['r', 1], ['b', 0]]) { face(T, 2.6, 2.6, s, 'clock', 'clock', 0, cy, 1.8, 1.8, .06); face(T, 2.6, 2.6, s, 'clock_rim', 'gold', 0, cy - .95, 1.9, .1, .08); face(T, 2.6, 2.6, s, 'hand', 'hand', 0, cy + .3, .1, .6, .06, .04); face(T, 2.6, 2.6, s, 'hand', 'hand', .2, cy, .5, .1, .06, .04); }
  const top = hip(T, 2.6, 2.6, y0 + 8.8, { n: 5, over: .25, h: .5 }); T.b(null, 'spire', 'gold', .2, 1.2, .2, 0, top + .6, 0);
  door(T, 3, 3, 'f', 0, { y0, w: 1.0, h: 2.0, round: true });
}, VIEW);
// ===== Farm (8) =====
const FARM = P('#c8382c', '#ffffff', '#5b5f6e', { hay: '#e8c44a', metal: '#aab3c4', metal2: '#8a93a6', wood: '#c98f4f', wood2: '#a8743f', glass: '#bdefff', leaf: '#4fc24a' });
add('Farm', 'Red Barn', FARM, (T) => {
  const W = 6, D = 7, H = 3.4, y0 = base(T, W, D, 'stone', .2); box(T, W, D, H, y0); trims(T, W, D, y0, H);
  for (let i = 0; i < 6; i++) T.b(null, 'roof', i % 2 ? 'roof' : 'roof2', (W + .6) * (1 - i / 6.6), .45, D + .5, 0, y0 + H + .225 + i * .45, 0);
  face(T, W, D, 'f', 'barn_gable', 'wall', 0, y0 + H + 1.0, 3.8, 1.6, .06, -.05);
  for (const s of [1, -1]) { const g = T.g(null, 'barn_door', s * 1.3, y0, D / 2 + .05); T.b(g, 'door', 'wall2', 1.3, 2.6, .08, -s * .65, 1.3, 0); T.b(g, 'door_x', 'trim', 1.6, .14, .1, -s * .65, 1.3, .03, 0, 0, s * .9); T.b(g, 'door_x', 'trim', 1.6, .14, .1, -s * .65, 1.3, .03, 0, 0, -s * .9); T.b(g, 'door_frame', 'trim', 1.3, .14, .1, -s * .65, 2.55, .03); }
  face(T, W, D, 'f', 'loft_door', 'wall2', 0, y0 + H + .7, 1.0, 1.0, .06, .02); face(T, W, D, 'f', 'hay', 'hay', 0, y0 + H + .4, .8, .4, .06, .05);
}, VIEW);
add('Farm', 'Silo', FARM, (T) => { for (let i = 0; i < 5; i++) disc(T, null, 'silo', i % 2 ? 'metal' : 'metal2', 0, i * 1.4, 0, 2.4, 1.4); stack(T, null, 'silo_roof', 'roof', 0, 7.0, 0, [[2.5, .4, 2.5, 0, 0, 'metal2'], [1.9, .4, 1.9], [1.2, .4, 1.2], [.5, .3, .5]]); for (let i = 0; i < 14; i++) T.b(null, 'ladder_rung', 'metal2', .4, .05, .05, 0, .3 + i * .5, 1.3); for (const s of [1, -1]) T.b(null, 'ladder_rail', 'metal2', .05, 7.0, .05, s * .2, 3.5, 1.3); });
add('Farm', 'Tool Shed', FARM, (T) => { const W = 2.6, D = 2.2, H = 2.2, y0 = base(T, W, D, 'stone', .1); box(T, W, D, H, y0, 'wood'); for (let i = 0; i < 7; i++) T.b(null, 'plank_line', 'wood2', .04, H, D + .01, -1.2 + i * .4, y0 + H / 2, 0); gable(T, W, D, y0 + H, { n: 4, h: .25 }); door(T, W, D, 'f', 0, { y0, w: 1.0, h: 1.8, k: 'wood2', step: false }); win(T, W, D, 'r', 0, y0 + 1.3, .5, .5); });
add('Farm', 'Chicken Coop', FARM, (T) => { const W = 2.4, D = 1.8, y0 = .8; for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'leg', 'wood2', .14, y0, .14, a * 1.0, y0 / 2, b * .7); box(T, W, D, 1.4, y0, 'wall'); gable(T, W, D, y0 + 1.4, { n: 4, h: .22 }); face(T, W, D, 'f', 'hole', 'dark', -.5, y0 + .45, .4, .5, .06); const g = T.g(null, 'ramp', -.5, y0, D / 2 + .05, .6, 0, 0); T.b(g, 'ramp', 'wood', .4, .06, 1.4, 0, 0, .7); for (let i = 0; i < 4; i++) T.b(g, 'ramp_step', 'wood2', .4, .04, .06, 0, .04, .2 + i * .32); win(T, W, D, 'f', .5, y0 + .8, .5, .4); for (const s of [1, -1]) T.b(null, 'nest_box', 'hay', .5, .3, .5, s * 1.45, y0 + .35, 0); });
add('Farm', 'Horse Stable', FARM, (T) => { const W = 7, D = 3.4, H = 2.6, y0 = base(T, W, D, 'stone', .1); box(T, W, D, H, y0, 'wood'); gable(T, W, D, y0 + H, { n: 5 }); for (const u of [-2.3, 0, 2.3]) { face(T, W, D, 'f', 'stall_door', 'wood2', u, y0 + .65, 1.4, 1.3, .06); face(T, W, D, 'f', 'stall_x', 'trim', u, y0 + .65, 1.5, .1, .06, .02); face(T, W, D, 'f', 'stall_top', 'dark', u, y0 + 1.8, 1.4, .9, .06); } for (let i = 0; i < 3; i++) T.b(null, 'hay_bale', 'hay', .8, .5, .5, 3.9, .25 + (i > 1 ? .5 : 0), (i % 2 ? .3 : -.3)); });
add('Farm', 'Windmill', P('#f4f0e8', '#c8382c', '#c8382c', { wood: '#c98f4f', wood2: '#a8743f', sail: '#ffffff' }), (T) => { const y0 = base(T, 3.4, 3.4, 'stone', .3); stack(T, null, 'tower', 'wall', 0, y0, 0, [[3.4, 2.0, 3.4], [3.0, 2.0, 3.0], [2.6, 2.0, 2.6], [2.8, .2, 2.8, 0, 0, 'trim']]); stack(T, null, 'cap', 'roof', 0, y0 + 6.2, 0, [[2.6, .5, 2.6], [1.8, .5, 1.8], [1.0, .4, 1.0]]); door(T, 3.4, 3.4, 'f', 0, { y0, w: .9, h: 1.8 }); win(T, 3.0, 3.0, 'f', 0, y0 + 3.0, .6, .7); const hub = T.g(null, 'sails', 0, y0 + 5.6, 1.5, 0, 0, .4); T.b(hub, 'hub', 'wood2', .5, .5, .4, 0, 0, 0); for (let i = 0; i < 4; i++) { const a = T.g(hub, 'sail_arm', 0, 0, .1, 0, 0, i * PI / 2); T.b(a, 'arm', 'wood2', .14, 3.2, .1, 0, 1.6, 0); T.b(a, 'sail', 'sail', .8, 2.4, .05, .45, 1.9, -.05); for (let j = 0; j < 4; j++) T.b(a, 'sail_slat', 'wood', .8, .05, .07, .45, .9 + j * .6, -.04); } }, VIEW);
add('Farm', 'Greenhouse', FARM, (T) => { const W = 4, D = 5, y0 = base(T, W, D, 'stone', .3); T.b(null, 'glass', 'glass', W, 2.0, D, 0, y0 + 1.0, 0); for (let i = 0; i < 3; i++) T.b(null, 'roof_glass', 'glass', W * (1 - i / 3.3), .35, D, 0, y0 + 2.175 + i * .35, 0); for (const x of [-2, -1, 0, 1, 2]) for (const z of [-2.5, 2.5]) T.b(null, 'frame', 'trim', .08, 2.0, .08, x * .98, y0 + 1.0, z); for (const z of [-2.5, -1.25, 0, 1.25, 2.5]) for (const s of [1, -1]) T.b(null, 'frame', 'trim', .08, 2.0, .08, s * 2.0, y0 + 1.0, z); T.b(null, 'ridge', 'trim', .12, .12, D + .1, 0, y0 + 3.15, 0); for (const s of [1, -1]) T.b(null, 'eave', 'trim', .1, .1, D + .1, s * 2.0, y0 + 2.0, 0); for (let i = 0; i < 6; i++) T.b(null, 'plant', 'leaf', .5, .5, .5, (i % 2 ? .9 : -.9), y0 + .25, -1.8 + (i >> 1) * 1.6); door(T, W, D, 'f', 0, { y0, k: 'glass', step: false }); }, VIEW);
add('Farm', 'Water Tower', FARM, (T) => { for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'leg', 'wood2', .24, 5.0, .24, a * 1.2, 2.5, b * 1.2); for (const y of [1.5, 3.5]) for (const s of [1, -1]) { T.b(null, 'brace', 'wood', 2.6, .12, .1, 0, y, s * 1.2); T.b(null, 'brace', 'wood', .1, .12, 2.6, s * 1.2, y, 0); } for (let i = 0; i < 3; i++) disc(T, null, 'tank', i % 2 ? 'wood' : 'wood2', 0, 5.0 + i * .8, 0, 3.2, .8); for (const y of [5.4, 6.6]) disc(T, null, 'band', 'metal2', 0, y, 0, 3.26, .1); stack(T, null, 'tank_roof', 'roof', 0, 7.4, 0, [[3.4, .3, 3.4], [2.4, .3, 2.4], [1.2, .3, 1.2]]); });

// ===== Fantasy & world (15) =====
add('Fantasy', 'Wizard Tower', P('#8a93a6', '#5b5f6e', '#5a3fbf', { star: '#ffd21f', glowWin: '#ffd27a' }), (T) => { const y0 = base(T, 3, 3, 'stone2', .3); for (let i = 0; i < 4; i++) disc(T, null, 'tower', i % 2 ? 'wall' : 'wall2', (i % 2 ? .1 : 0), y0 + i * 2, 0, 3 - i * .2, 2); disc(T, null, 'ledge', 'trim', 0, y0 + 8, 0, 3.2, .2); stack(T, null, 'hat', 'roof', 0, y0 + 8.2, 0, [[3.4, .5, 3.4], [2.7, .7, 2.7, .1], [2.0, .8, 2.0, .25], [1.4, .9, 1.4, .45], [.8, .9, .8, .7], [.3, .6, .3, .95]]); for (const [y, u] of [[3, 0], [5, .3], [7, -.2]]) { const i = y >> 1, R = 3 - i * .2; T.b(null, 'window', 'glowWin', .4, .6, .1, u + (i % 2 ? .1 : 0), y0 + y, R / 2 + .03); } glyph(T, null, 'star', GL.star, .5, y0 + 9.2, 1.1, .1); door(T, 2.2, 2.2, 'f', 0, { y0, w: .9, h: 1.8, round: true }); }, VIEW);
add('Fantasy', 'Mushroom House', P('#fff4e0', '#ffd9c2', '#ff3b3f', { spot: '#ffffff', door: '#5fa84a', door2: '#3f8a3a', glass: '#ffe680' }), (T) => { const y0 = 0; stack(T, null, 'stem', 'wall', 0, y0, 0, [[3.0, 1.0, 3.0], [2.7, 1.6, 2.7]]); T.b(null, 'gill', 'trim', 4.4, .2, 4.4, 0, 2.7, 0); stack(T, null, 'cap', 'roof', 0, 2.8, 0, [[5.4, .6, 5.4], [4.8, .6, 4.8], [3.8, .5, 3.8], [2.4, .4, 2.4]]); for (const [x, y, z] of [[1.8, 3.2, 1.8], [-1.7, 3.3, 1.2], [.2, 3.9, 1.8], [-.8, 4.3, -.6], [1.6, 3.6, -1.4], [-2.6, 3.0, -.2], [0, 4.5, .4]]) T.b(null, 'spot', 'spot', .6, .2, .6, x, y, z, 0, 0, 0); door(T, 2.7, 2.7, 'f', 0, { y0, w: .9, h: 1.6, round: true }); for (const s of ['l', 'r']) win(T, 2.7, 2.7, s, 0, 1.6, .6, .6, { bars: true }); }, VIEW);
add('Fantasy', 'Candy House', P('#c8885a', '#ffffff', '#ff8ab8', { c1: '#ff3b5c', c2: '#3fd6b0', c3: '#ffd21f', choco: '#6b3a22', glass: '#ffd9ec' }), (T) => { const W = 4.4, D = 3.6, H = 2.6, y0 = 0; box(T, W, D, H, y0); trims(T, W, D, y0, H, 'trim'); const top = gable(T, W, D, H, { n: 5 }); for (let i = 0; i < 5; i++) T.b(null, 'icing_drip', 'trim', W + .62, .1, (D + .6) * (1 - i / 5) + .02, 0, H + .3 * i + .05, 0); for (let i = 0; i < 8; i++) T.b(null, 'candy', ['c1', 'c2', 'c3'][i % 3], .3, .3, .3, -2 + i * .57, H - .05, D / 2 + .2); door(T, W, D, 'f', 0, { y0, k: 'choco', step: false }); for (const u of [-1.4, 1.4]) win(T, W, D, 'f', u, 1.4, .7, .7); for (const s of [1, -1]) { for (let j = 0; j < 7; j++) T.b(null, 'cane', j % 2 ? 'c1' : 'trim', .2, .24, .2, s * 2.5, .12 + j * .24, D / 2 + .4); T.b(null, 'cane_hook', 'c1', .4, .2, .2, s * 2.5 - s * .1, 1.8, D / 2 + .4); } chimney(T, 1.2, -.6, H, top, 'choco'); }, VIEW);
add('Fantasy', 'Treehouse', P('#c98f4f', '#a8743f', '#3a8a3a', { bark: '#6b4225', leaf: '#4fc24a', leaf2: '#7ee05a', rope: '#c9a46a' }), (T) => { stack(T, null, 'trunk', 'bark', 0, 0, 0, [[1.4, .5, 1.4], [1.1, 6.5, 1.1]]); T.b(null, 'platform', 'trim', 4.2, .2, 4.2, 0, 3.4, 0); const W = 2.8, D = 2.6, y0 = 3.5; T.b(null, 'house', 'wall', W, 2.0, D, 0, y0 + 1.0, .3); gable(T, W, D, y0 + 2.0, { n: 4, h: .25, k: 'roof', k2: 'roof2' }); T.b(null, 'door', 'dark', .7, 1.3, .06, -.6, y0 + .65, D / 2 + .32); T.b(null, 'window', 'glass', .6, .5, .06, .6, y0 + 1.2, D / 2 + .32); for (const s of [1, -1]) T.b(null, 'rail', 'trim', 4.2, .1, .08, 0, 3.9, s * 2.05); for (let i = 0; i < 10; i++) T.b(null, 'ladder_rung', 'trim', .5, .06, .06, 1.5, .3 + i * .32, 2.2); for (const s of [1, -1]) T.b(null, 'ladder_rail', 'trim', .06, 3.4, .06, 1.5 + s * .25, 1.7, 2.2); blob(T, null, 'crown', 'leaf', 0, 7.2, -.4, 4.4, 2.4, 4.0); blob(T, null, 'crown', 'leaf2', .6, 8.4, -.4, 2.6, 1.4, 2.4); }, VIEW);
add('Fantasy', 'Igloo', { ice: '#e8f6ff', ice2: '#c8e4f4', dark: '#3a5a7a' }, (T) => { stack(T, null, 'igloo', 'ice', 0, 0, 0, [[4.0, .7, 4.0], [3.8, .7, 3.8, 0, 0, 'ice2'], [3.2, .6, 3.2], [2.4, .5, 2.4, 0, 0, 'ice2'], [1.2, .3, 1.2]]); for (const y of [.7, 1.4, 2.0]) T.b(null, 'ice_line', 'ice2', 4.02 - y * .5, .04, 4.02 - y * .5, 0, y, 0); stack(T, null, 'tunnel', 'ice', 0, 0, 2.2, [[1.6, 1.2, 1.4], [1.2, .3, 1.4, 0, 0, 'ice2']]); T.b(null, 'entrance', 'dark', .9, .9, .06, 0, .45, 2.92); }, VIEW);
add('Fantasy', 'Camping Tent', { tent: '#ff8a1f', tent2: '#e86a0f', dark: '#3a2b20', pole: '#5b5f6e', rope: '#c9a46a' }, (T) => { for (let i = 0; i < 5; i++) T.b(null, 'tent', i % 2 ? 'tent2' : 'tent', 2.8 * (1 - i / 5.5), .36, 3.4, 0, .18 + i * .36, 0); T.b(null, 'door', 'dark', .9, 1.0, .06, 0, .5, 1.72); T.b(null, 'flap', 'tent2', .5, 1.0, .06, .55, .5, 1.76, 0, 0, -.25); for (const s of [1, -1]) { T.b(null, 'pole', 'pole', .06, 2.0, .06, 0, 1.0, s * 1.75); T.b(null, 'rope', 'rope', .04, .04, 1.4, 0, 1.0, s * 2.3, s * .7, 0, 0); } }, VIEW);
add('Fantasy', 'Teepee', { tent: '#f0dcb0', tent2: '#d8c090', stripe: '#c8382c', stripe2: '#3f6bd0', pole: '#8a5a34', dark: '#3a2b20' }, (T) => { for (let i = 0; i < 7; i++) T.b(null, 'teepee', i === 2 ? 'stripe' : i === 4 ? 'stripe2' : i % 2 ? 'tent2' : 'tent', 3.2 * (1 - i / 7.5), .5, 3.2 * (1 - i / 7.5), 0, .25 + i * .5, 0); for (const [x, z] of [[.2, .2], [-.2, .2], [.2, -.2], [-.2, -.2], [0, .25]]) T.b(null, 'pole', 'pole', .08, 1.2, .08, x, 3.8, z, z * 1.2, 0, -x * 1.2); T.b(null, 'door', 'dark', .7, 1.1, .06, 0, .55, 1.47); }, VIEW);
add('Fantasy', 'Straw Hut', { wall: '#c8a46a', wall2: '#a8844f', straw: '#e8c44a', straw2: '#c8a42a', dark: '#3a2b20', pole: '#8a5a34' }, (T) => { disc(T, null, 'hut', 'wall', 0, 0, 0, 3.6, 2.0); for (let i = 0; i < 6; i++) disc(T, null, 'thatch', i % 2 ? 'straw2' : 'straw', 0, 2.0 + i * .35, 0, (4.6) * (1 - i / 6.6), .35); T.b(null, 'door', 'dark', .8, 1.4, .06, 0, .7, 1.82); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; T.b(null, 'pole', 'pole', .1, 2.0, .1, Math.cos(a) * 1.8, 1.0, Math.sin(a) * 1.8); } }, VIEW);
add('Fantasy', 'Pagoda', P('#e8302c', '#ffc21f', '#2f5a4a', { gold: '#ffc21f' }), (T) => { const y0 = base(T, 5, 5, 'stone', .5); let y = y0; for (let i = 0; i < 3; i++) { const w = 4 - i * .9; box(T, w, w, 1.8, y); for (const s of ['f', 'l', 'r', 'b']) face(T, w, w, s, 'window', 'trim', 0, y + 1.0, w * .4, .8, .06); for (let j = 0; j < 3; j++) T.b(null, 'roof', j === 2 ? 'roof2' : 'roof', w + 1.6 - j * .7, .22, w + 1.6 - j * .7, 0, y + 1.9 + j * .22, 0); for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'eave_tip', 'gold', .2, .2, .2, a * (w / 2 + .8), y + 2.05, b * (w / 2 + .8)); y += 2.5; } stack(T, null, 'finial', 'gold', 0, y, 0, [[.3, .5, .3], [.5, .2, .5], [.2, .8, .2]]); door(T, 4, 4, 'f', 0, { y0, w: 1.0, h: 1.6 }); }, VIEW);
add('Fantasy', 'Desert House', P('#e8c48a', '#c8a46a', '#c8a46a', { cloth: '#3fa9ff', pot: '#d9743a' }), (T) => { const W = 4.4, D = 4, H = 3.0; box(T, W, D, H, 0); T.b(null, 'top_ledge', 'trim', W + .1, .2, D + .1, 0, H + .1, 0); box(T, 2.4, 2.4, 1.6, H + .2); T.b(null, 'top_ledge', 'trim', 2.5, .16, 2.5, 0, H + 1.88, 0); for (let i = 0; i < 4; i++) T.b(null, 'beam_end', 'door', .14, .14, .3, -1.6 + i * 1.07, H - .4, D / 2 + .1); door(T, W, D, 'f', -.8, { step: false }); win(T, W, D, 'f', 1.2, 1.7, .6, .6, { bars: false }); T.b(null, 'awning', 'cloth', 1.6, .06, 1.0, -.8, 2.3, D / 2 + .45, .3, 0, 0); stack(T, null, 'pot', 'pot', 1.9, 0, D / 2 + .5, [[.4, .1, .4], [.5, .4, .5], [.3, .12, .3]]); }, VIEW);
add('Fantasy', 'Pyramid Temple', { sand: '#e8c48a', sand2: '#d4a86a', dark: '#3a2b20', gold: '#ffc21f' }, (T) => { for (let i = 0; i < 8; i++) T.b(null, 'pyramid', i % 2 ? 'sand2' : 'sand', 9 - i * 1.1, .6, 9 - i * 1.1, 0, .3 + i * .6, 0); T.b(null, 'cap', 'gold', .6, .4, .6, 0, 5.0, 0); T.b(null, 'door', 'dark', 1.0, 1.6, .2, 0, .8, 4.45); for (let i = 0; i < 6; i++) T.b(null, 'stairs', 'sand2', 1.6, .3, .6, 0, .15 + i * .6 * 0 + i * .3, 4.4 - i * .3 + 1.2); }, { view: { yaw: .7, pitch: .3 } });
add('Fantasy', 'Castle Keep', P('#9aa0aa', '#7f8798', '#3f6bd0', { flag: '#e8302c', dark: '#141824', door: '#6b4225' }), (T) => { const W = 6, D = 6, H = 6, y0 = base(T, W, D, 'stone2', .4); box(T, W, D, H, y0); for (let i = 0; i < 5; i++) for (const s of [1, -1]) { T.b(null, 'merlon', 'wall', .7, .6, .5, -2.4 + i * 1.2, y0 + H + .3, s * 2.75); T.b(null, 'merlon', 'wall', .5, .6, .7, s * 2.75, y0 + H + .3, -2.4 + i * 1.2); } for (const a of [1, -1]) for (const b of [1, -1]) { stack(T, null, 'turret', 'wall2', a * 3, y0, b * 3, [[1.6, H + 1.4, 1.6]]); stack(T, null, 'turret_roof', 'roof', a * 3, y0 + H + 1.4, b * 3, [[2.0, .4, 2.0], [1.4, .5, 1.4], [.8, .5, .8], [.3, .5, .3]]); } T.b(null, 'gate', 'door', 1.6, 2.4, .1, 0, y0 + 1.2, 3.03); for (const u of [-1.6, 1.6]) T.b(null, 'arrow_slit', 'dark', .2, .9, .06, u, y0 + 3.8, 3.03); T.b(null, 'flag_pole', 'trim', .1, 2.0, .1, 0, y0 + H + 1.0, 0); T.b(null, 'flag', 'flag', 1.0, .6, .05, .55, y0 + H + 1.7, 0); }, VIEW);
add('Fantasy', 'Lighthouse', P('#ffffff', '#e8302c', '#e8302c', { glowLamp: '#ffe066', glass: '#bdefff' }), (T) => { const y0 = base(T, 3.6, 3.6, 'stone', .6); for (let i = 0; i < 6; i++) disc(T, null, 'tower', i % 2 ? 'trim' : 'wall', 0, y0 + i * 1.4, 0, 3.0 - i * .2, 1.4); const t = y0 + 8.4; disc(T, null, 'gallery', 'dark', 0, t, 0, 2.6, .2); ring(T, null, 'wall', 0, t + .5, 0, 2.5, .1, false, .1); disc(T, null, 'lamp_room', 'glass', 0, t + .2, 0, 1.6, 1.2); T.b(null, 'lamp', 'glowLamp', .8, .8, .8, 0, t + .8, 0); stack(T, null, 'lamp_roof', 'roof', 0, t + 1.4, 0, [[1.9, .3, 1.9], [1.3, .3, 1.3], [.6, .3, .6]]); door(T, 3.0, 3.0, 'f', 0, { y0, w: .8, h: 1.7 }); }, VIEW);
add('Fantasy', 'Haunted House', P('#5a4a6a', '#3a2b40', '#2b2230', { glowWin: '#c8ff3a', board: '#6b5a4a', ghost: '#e8f0ff' }), (T) => { const W = 5, D = 4.4, H = 2.6, y0 = base(T, W, D, 'stone2', .3); box(T, W, D, H, y0); box(T, W - .4, D - .4, H, y0 + H, 'wall2'); const top = gable(T, W - .4, D - .4, y0 + 2 * H, { n: 6, h: .35 }); T.b(null, 'tower', 'wall', 1.4, 2.0, 1.4, 1.6, top - .4, .8); T.spike(null, 'tower_roof', 'roof', 1.2, 1.6, 1.6, top + .6, .8); door(T, W, D, 'f', 0, { y0, k: 'trim' }); for (const u of [-1.6, 1.6]) { face(T, W, D, 'f', 'window', 'glowWin', u, y0 + 1.4, .7, .9, .06); face(T, W, D, 'f', 'board', 'board', u, y0 + 1.4, .9, .12, .06, .04); } for (const u of [-1.2, 1.2]) face(T, W - .4, D - .4, 'f', 'window', 'glowWin', u, y0 + H + 1.3, .6, .8, .06); T.b(null, 'ghost', 'ghost', .5, .7, .3, -2.8, 2.6, 1.6); T.b(null, 'ghost_eye', 'dark', .08, .1, .02, -2.9, 2.75, 1.76); T.b(null, 'ghost_eye', 'dark', .08, .1, .02, -2.7, 2.75, 1.76); }, VIEW);
add('Fantasy', 'Crystal Temple', { stone: '#e8e0f4', stone2: '#c8bce0', crystal: '#b07bff', tip: '#e2ccff', glowCore: '#c8a8ff' }, (T) => { for (let i = 0; i < 3; i++) T.b(null, 'steps', i % 2 ? 'stone2' : 'stone', 6 - i * .8, .3, 6 - i * .8, 0, .15 + i * .3, 0); for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'pillar', 'stone', .5, 3.0, .5, a * 1.8, 2.4, b * 1.8); T.b(null, 'roof', 'stone2', 4.6, .4, 4.6, 0, 4.1, 0); T.b(null, 'roof', 'stone', 3.6, .3, 3.6, 0, 4.45, 0); crystal(T, null, 'crystal', 'tip', .9, 1.4, 0, 4.6, 0); crystal(T, null, 'crystal', 'tip', .7, 1.6, 0, .9, 0); T.b(null, 'core', 'glowCore', .4, .4, .4, 0, 1.4, .36); for (let i = 0; i < 4; i++) crystal(T, null, 'crystal', 'tip', .3, .6, (i % 2 ? 1 : -1) * 2.6, .9, (i > 1 ? 1 : -1) * 2.6, .2, .2); }, VIEW);
// ===== Modern (11) =====
const MOD = (wall, glass, extra) => P(wall, '#3a3d4a', '#3a3d4a', { glass, glass2: shade(glass, 1.15), ...extra });
function apartment(T, floors, W = 6, D = 5, { balcony = true } = {}) {
  const H = 2.8, y0 = base(T, W, D, 'stone2', .2);
  for (let f = 0; f < floors; f++) { box(T, W, D, H, y0 + f * H, f % 2 ? 'wall2' : 'wall'); for (const u of [-W / 3, 0, W / 3]) { if (f === 0 && u === 0) continue; win(T, W, D, 'f', u, y0 + f * H + 1.4, 1.0, 1.2, { sill: false }); } for (const s of ['l', 'r']) win(T, W, D, s, 0, y0 + f * H + 1.4, 1.0, 1.2, { sill: false }); if (balcony && f) { T.b(null, 'balcony', 'trim', 1.4, .12, .8, W / 3, y0 + f * H + .5, D / 2 + .4); face(T, 1.4, D + .8, 'f', 'balcony_rail', 'glass', W / 3, y0 + f * H + .85, 1.4, .6, .06); } }
  flat(T, W, D, y0 + floors * H, 'trim'); door(T, W, D, 'f', 0, { y0, w: 1.2, h: 2.2, k: 'glass' }); T.b(null, 'ac_unit', 'stone', .8, .5, .8, -1.5, y0 + floors * H + .4, -1);
}
add('Modern', 'Small Apartment', MOD('#e8c48a', '#7fd4ff'), (T) => apartment(T, 3), VIEW);
add('Modern', 'Apartment Block', MOD('#d8a8a0', '#7fd4ff'), (T) => apartment(T, 5), VIEW);
add('Modern', 'Tall Apartment', MOD('#a8c8e0', '#7fd4ff'), (T) => apartment(T, 8, 6, 6), VIEW);
add('Modern', 'Office Block', MOD('#c8ccd4', '#3fa9ff'), (T) => { const W = 7, D = 6, H = 3.2, y0 = base(T, W, D, 'stone2', .2); for (let f = 0; f < 5; f++) { box(T, W, D, H, y0 + f * H, 'wall'); for (const s of ['f', 'b', 'l', 'r']) face(T, W, D, s, 'window_band', 'glass', 0, y0 + f * H + 1.6, s === 'f' || s === 'b' ? W - .6 : D - .6, 1.8, .06); } flat(T, W, D, y0 + 5 * H); face(T, W, D, 'f', 'entrance', 'trim', 0, y0 + 1.1, 2.4, 2.2, .08, .04); }, VIEW);
add('Modern', 'Office Tower', MOD('#8a93a6', '#5fb8ff'), (T) => { const W = 6, D = 6, H = 3.2, y0 = base(T, W, D, 'stone2', .2); for (let f = 0; f < 10; f++) { box(T, W, D, H, y0 + f * H, 'glass'); T.b(null, 'floor_band', 'wall', W + .06, .4, D + .06, 0, y0 + f * H + .2, 0); } for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'corner', 'wall', .4, 10 * H, .4, a * W / 2, y0 + 5 * H, b * D / 2); const top = flat(T, W, D, y0 + 10 * H, 'wall'); T.b(null, 'antenna', 'trim', .14, 3.0, .14, 1.4, top + 1.5, -1.4); }, VIEW);
add('Modern', 'Glass Skyscraper', MOD('#5b5f6e', '#3fa9ff'), (T) => { let y = base(T, 7, 7, 'stone2', .3); for (const [w, n] of [[7, 8], [5.6, 6], [4.2, 4]]) { for (let f = 0; f < n; f++) { box(T, w, w, 3, y, 'glass'); T.b(null, 'floor_band', 'wall', w + .04, .2, w + .04, 0, y + .1, 0); y += 3; } for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'corner', 'wall', .3, n * 3, .3, a * w / 2, y - n * 1.5, b * w / 2); T.b(null, 'setback', 'wall', w + .2, .3, w + .2, 0, y + .15, 0); y += .3; } T.b(null, 'spire', 'trim', .3, 5, .3, 0, y + 2.5, 0); }, { view: { yaw: .75, pitch: .15 } });
add('Modern', 'Garage', MOD('#f4f0e8', '#7fd4ff', { garage: '#d8dce4', garage2: '#aab3c4' }), (T) => { const W = 4, D = 5, H = 2.8, y0 = base(T, W, D, 'stone2', .1); box(T, W, D, H, y0); flat(T, W, D, y0 + H); face(T, W, D, 'f', 'garage_door', 'garage', 0, y0 + 1.15, 3.0, 2.3, .06); for (let i = 0; i < 5; i++) face(T, W, D, 'f', 'garage_line', 'garage2', 0, y0 + .2 + i * .46, 3.0, .05, .06, .02); T.b(null, 'driveway', 'stone', 3.4, .04, 2.4, 0, .02, D / 2 + 1.2); }, VIEW);
add('Modern', 'Warehouse', MOD('#8a93a6', '#7fd4ff', { garage: '#ffd21f', garage2: '#26262e' }), (T) => { const W = 10, D = 8, H = 5, y0 = base(T, W, D, 'stone2', .2); box(T, W, D, H, y0); for (let i = 0; i < 10; i++) T.b(null, 'ridge_line', 'wall2', .05, H, D + .01, -4.5 + i, y0 + H / 2, 0); gable(T, W, D, y0 + H, { n: 3, h: .4, over: .2 }); for (const u of [-2.5, 2.5]) { face(T, W, D, 'f', 'loading_door', 'garage', u, y0 + 1.6, 3.0, 3.2, .06); for (let i = 0; i < 4; i++) face(T, W, D, 'f', 'stripe', 'garage2', u - 1.2 + i * .8, y0 + .2, .3, .3, .06, .02); } door(T, W, D, 'f', 0, { y0 }); }, VIEW);
add('Modern', 'Factory', MOD('#c4603a', '#7fd4ff', { metal: '#8a93a6', smoke: '#d8dce4' }), (T) => { const W = 9, D = 6, H = 4, y0 = base(T, W, D, 'stone2', .2); box(T, W, D, H, y0); for (let i = 0; i < 4; i++) { const x = -3.4 + i * 2.25; for (let j = 0; j < 3; j++) T.b(null, 'sawtooth', j === 2 ? 'glass' : 'metal', 2.25, .4, D * (1 - j / 3), x, y0 + H + .2 + j * .4, -j * D / 6 * 0); } for (const x of [-2.5, 0]) { disc(T, null, 'chimney', 'wall2', x + 4, y0 + H, -2, 1.0, 4.0); disc(T, null, 'chimney_top', 'metal', x + 4, y0 + H + 4, -2, 1.1, .2); blob(T, null, 'smoke', 'smoke', x + 4, y0 + H + 5.0, -2, 1.2, .8, 1.2); } door(T, W, D, 'f', -3, { y0, w: 2.4, h: 2.8, k: 'metal' }); for (const u of [0, 2, 4]) win(T, W, D, 'f', u - 1, y0 + 2.4, 1.2, 1.0); }, VIEW);
add('Modern', 'Parking Garage', MOD('#c8ccd4', '#7fd4ff', { car1: '#e8302c', car2: '#3fa9ff', car3: '#ffd21f', line: '#ffffff' }), (T) => { const W = 8, D = 6; for (let f = 0; f < 4; f++) { const y = f * 2.4; T.b(null, 'slab', 'wall', W, .3, D, 0, y + .15, 0); if (f < 3) { for (const a of [-3.6, -1.2, 1.2, 3.6]) for (const b of [-2.6, 2.6]) T.b(null, 'column', 'wall2', .4, 2.1, .4, a, y + 1.35, b); T.b(null, 'barrier', 'trim', W, .4, .1, 0, y + .7, D / 2); for (let i = 0; i < 3; i++) { stack(T, null, 'car', ['car1', 'car2', 'car3'][(i + f) % 3], -2.4 + i * 2.4, y + .3, -.5, [[1.4, .5, 2.6], [1.2, .4, 1.4]]); } } } }, VIEW);
add('Modern', 'Corner Shop', MOD('#3f9a6a', '#7fd4ff', { aw1: '#ffffff', aw2: '#3f9a6a', sign: '#ffffff', signText: '#3f9a6a' }), (T) => { const W = 4, D = 4, H = 3.2, y0 = base(T, W, D, 'stone2', .2); box(T, W, D, H, y0); box(T, W, D, H, y0 + H, 'wall2'); flat(T, W, D, y0 + 2 * H); for (const s of ['f', 'r']) { face(T, W, D, s, 'shop_window', 'glass', 0, y0 + 1.2, 2.8, 1.6, .06); awning(T, W, D, y0 + 2.6, 'aw1', 'aw2', 6, .7); } door(T, W, D, 'f', 1.5, { y0, w: .8, k: 'glass' }); for (const u of [-1, 1]) win(T, W, D, 'f', u, y0 + H + 1.4, .8, 1.0); signBoard(T, W, D, y0 + 3.0, 2.4, .4, 'sign', GL.star, 'signText', .07); }, VIEW);
// ===== Stalls & booths (8) =====
function stall(T, a, b, goods) { for (const s of [1, -1]) for (const t of [1, -1]) T.b(null, 'post', 'wood2', .12, 2.4, .12, s * 1.0, 1.2, t * .6); T.b(null, 'counter', 'wood', 2.2, .9, 1.3, 0, .45, 0); T.b(null, 'counter_top', 'wood2', 2.3, .08, 1.4, 0, .94, 0); for (let i = 0; i < 6; i++) { const g = T.g(null, 'canopy', -1.1 + (i + .5) * 2.2 / 6, 2.6, 0, 0, 0, 0); T.b(g, 'canopy', i % 2 ? b : a, 2.2 / 6, .1, 1.7, 0, 0, 0, .2, 0, 0); T.b(g, 'canopy_flap', i % 2 ? b : a, 2.2 / 6, .24, .05, 0, -.2, .85); } goods && goods(T); }
const ST = (a, b, extra) => ({ wood: '#c98f4f', wood2: '#a8743f', a, b, ...extra });
add('Stalls', 'Red Market Stall', ST('#e8302c', '#ffffff', { apple: '#e8302c', pear: '#a8d84a' }), (T) => stall(T, 'a', 'b', (T) => { for (let i = 0; i < 6; i++) T.b(null, 'fruit', i % 2 ? 'apple' : 'pear', .22, .2, .22, -.8 + i * .32, 1.08, .2); }), VIEW);
add('Stalls', 'Blue Market Stall', ST('#3f6bd0', '#ffffff', { fish: '#a8c8e0', ice: '#e8f6ff' }), (T) => stall(T, 'a', 'b', (T) => { T.b(null, 'ice', 'ice', 1.8, .1, 1.0, 0, 1.03, 0); for (let i = 0; i < 4; i++) T.b(null, 'fish', 'fish', .5, .12, .18, -.6 + i * .4, 1.14, .1 - (i % 2) * .2, 0, .3, 0); }), VIEW);
add('Stalls', 'Green Market Stall', ST('#3f9a4a', '#ffffff', { veg1: '#ff8a1f', veg2: '#5fcf55', veg3: '#b04ad8' }), (T) => stall(T, 'a', 'b', (T) => { for (let i = 0; i < 3; i++) T.b(null, 'basket', 'wood2', .5, .2, .5, -.65 + i * .65, 1.08, 0); for (let i = 0; i < 3; i++) T.b(null, 'veg', ['veg1', 'veg2', 'veg3'][i], .42, .16, .42, -.65 + i * .65, 1.24, 0); }), VIEW);
add('Stalls', 'Yellow Market Stall', ST('#ffd21f', '#ff8a1f', { cloth1: '#e8302c', cloth2: '#3fa9ff', cloth3: '#b07bff' }), (T) => stall(T, 'a', 'b', (T) => { for (let i = 0; i < 3; i++) T.b(null, 'cloth', ['cloth1', 'cloth2', 'cloth3'][i], .5, .3, .6, -.65 + i * .65, 1.13, 0); T.b(null, 'hanging', 'cloth1', .5, .8, .04, -.6, 1.9, .6); T.b(null, 'hanging', 'cloth2', .5, .8, .04, .6, 1.9, .6); }), VIEW);
add('Stalls', 'Lemonade Stand', ST('#ffd21f', '#ffffff', { lemon: '#ffe02a', jug: '#e8f6ff', juice: '#ffe680', sign: '#ffffff', text: '#ff8a1f' }), (T) => { T.b(null, 'counter', 'wood', 1.6, .9, .8, 0, .45, 0); T.b(null, 'counter_front', 'a', 1.62, .6, .82, 0, .5, 0); T.b(null, 'top', 'wood2', 1.7, .08, .9, 0, .94, 0); for (const s of [1, -1]) T.b(null, 'post', 'wood2', .1, 1.4, .1, s * .75, 1.6, -.35); T.b(null, 'sign', 'sign', 1.7, .4, .08, 0, 2.3, -.35); glyph(T, null, 'text', GL.heart, 0, 2.3, -.3, .06); T.b(null, 'jug', 'jug', .3, .4, .3, -.4, 1.18, 0); T.b(null, 'juice', 'juice', .24, .3, .24, -.4, 1.14, 0); for (let i = 0; i < 3; i++) T.b(null, 'lemon', 'lemon', .16, .14, .16, .2 + i * .2, 1.05, .1); }, VIEW);
add('Stalls', 'Hot Dog Cart', ST('#e8302c', '#ffd21f', { metal: '#aab3c4', tire: '#26262e', bun: '#e8a050', sausage: '#c8482c' }), (T) => { T.b(null, 'cart', 'metal', 2.0, .9, 1.0, 0, .75, 0); T.b(null, 'cart_stripe', 'a', 2.02, .3, 1.02, 0, .6, 0); for (const s of [1, -1]) { const w = T.g(null, 'wheel', s * .6, .3, .52); T.b(w, 'tire', 'tire', .55, .55, .14); T.b(w, 'hub', 'metal', .2, .2, .16); } T.b(null, 'pole', 'metal', .08, 1.6, .08, 0, 2.0, 0); for (let i = 0; i < 6; i++) T.b(null, 'umbrella', i % 2 ? 'a' : 'b', 2.0 / 6, .1, 2.0, -1.0 + (i + .5) / 3, 2.8, 0); T.b(null, 'umbrella_top', 'a', .9, .14, .9, 0, 2.9, 0); for (let i = 0; i < 3; i++) { T.b(null, 'bun', 'bun', .5, .1, .16, -.5 + i * .5, 1.25, 0); T.b(null, 'sausage', 'sausage', .56, .08, .08, -.5 + i * .5, 1.32, 0); } }, VIEW);
add('Stalls', 'Ticket Booth', ST('#b07bff', '#ffd21f', { glass: '#bdefff', dark: '#26262e' }), (T) => { T.b(null, 'booth', 'a', 1.8, 2.4, 1.6, 0, 1.2, 0); T.b(null, 'window', 'glass', 1.2, .9, .06, 0, 1.5, .82); T.b(null, 'counter', 'b', 1.4, .1, .4, 0, 1.0, .95); stack(T, null, 'roof', 'b', 0, 2.4, 0, [[2.2, .2, 2.0], [1.6, .3, 1.4, 0, 0, 'a'], [.9, .3, .8, 0, 0, 'b']]); glyph(T, null, 'b', GL.star, 0, 2.05, .83, .07); }, VIEW);
add('Stalls', 'Bus Stop', ST('#3f6bd0', '#ffffff', { glass: '#bdefff', metal: '#aab3c4', sign: '#3f6bd0' }), (T) => { for (const s of [1, -1]) T.b(null, 'post', 'metal', .1, 2.4, .1, s * 1.4, 1.2, -.5); T.b(null, 'back', 'glass', 2.8, 1.8, .05, 0, 1.3, -.5); T.b(null, 'roof', 'a', 3.2, .14, 1.4, 0, 2.47, -.1); T.b(null, 'bench', 'metal', 2.2, .08, .4, 0, .5, -.25); for (const s of [1, -1]) T.b(null, 'bench_leg', 'metal', .08, .5, .3, s * .9, .25, -.25); T.b(null, 'sign_pole', 'metal', .08, 2.6, .08, 1.8, 1.3, .3); T.b(null, 'sign', 'sign', .6, .6, .06, 1.8, 2.5, .3); glyph(T, null, 'b', ['###', '# #', '###', '# #', '###'], 1.8, 2.5, .34, .08); }, VIEW);
// ===== Small & extra buildings (13) =====
add('Small Buildings', 'Outhouse', P('#a8743f', '#6b4225', '#5b5f6e', { moon: '#ffd21f' }), (T) => { const W = 1.3, D = 1.3; box(T, W, D, 2.2, 0); for (let i = 0; i < 4; i++) T.b(null, 'plank_line', 'trim', .04, 2.2, D + .01, -.5 + i * .33, 1.1, 0); gable(T, W, D, 2.2, { n: 3, h: .2, ridge: 'z' }); door(T, W, D, 'f', 0, { w: .8, h: 1.8, step: false }); T.b(null, 'moon', 'moon', .2, .26, .02, 0, 1.6, D / 2 + .1); }, VIEW);
add('Small Buildings', 'Dog House', P('#e8302c', '#ffffff', '#3a3d4a', { bowl: '#3fa9ff', bone: '#f4f0e8' }), (T) => { const W = 1.4, D = 1.6; box(T, W, D, 1.0, 0); gable(T, W, D, 1.0, { n: 4, h: .18, ridge: 'z', over: .15 }); face(T, W, D, 'f', 'doorway', 'dark', 0, .4, .6, .7, .06); face(T, W, D, 'f', 'nameplate', 'trim', 0, .95, .6, .16, .06); disc(T, null, 'bowl', 'bowl', .8, 0, 1.2, .4, .12); T.b(null, 'bone', 'bone', .4, .08, .1, -.6, .04, 1.2, 0, .4, 0); }, VIEW);
add('Small Buildings', 'Guard Booth', P('#f4f0e8', '#3f6bd0', '#3f6bd0', { glass: '#bdefff' }), (T) => { const W = 1.6, D = 1.6, H = 2.4; box(T, W, D, H, 0); for (const s of ['f', 'l', 'r']) face(T, W, D, s, 'window', 'glass', 0, 1.6, 1.2, .9, .06); T.b(null, 'roof', 'roof', 2.0, .2, 2.0, 0, H + .1, 0); T.b(null, 'stripe', 'trim', W + .02, .2, D + .02, 0, .8, 0); door(T, W, D, 'b', 0, { w: .7, step: false }); }, VIEW);
add('Small Buildings', 'Lifeguard Tower', P('#ffffff', '#e8302c', '#e8302c', { wood: '#c98f4f', flag: '#ffd21f' }), (T) => { for (const a of [1, -1]) for (const b of [1, -1]) T.b(null, 'leg', 'wood', .14, 2.0, .14, a * .8, 1.0, b * .8); T.b(null, 'platform', 'wood', 2.0, .12, 2.0, 0, 2.06, 0); T.b(null, 'hut', 'wall', 1.6, 1.4, 1.4, 0, 2.82, -.2); T.b(null, 'hut_band', 'trim', 1.62, .3, 1.42, 0, 3.1, -.2); T.b(null, 'roof', 'roof', 2.0, .14, 1.9, 0, 3.6, -.2); T.b(null, 'window', 'dark', 1.0, .5, .06, 0, 2.9, .51); for (let i = 0; i < 6; i++) T.b(null, 'ramp', 'wood', .7, .06, .3, 0, 1.85 - i * .32, 1.2 + i * .28); T.b(null, 'flag_pole', 'wood', .06, 1.2, .06, .9, 4.2, -.9); T.b(null, 'flag', 'flag', .5, .3, .04, 1.17, 4.6, -.9); }, VIEW);
add('Small Buildings', 'Japanese House', P('#f4ead8', '#5e3a20', '#3a3d4a', { paper: '#fff8ec', wood: '#8a5a34' }), (T) => { const W = 6, D = 4.6, H = 2.6, y0 = base(T, W, D, 'stone', .5); box(T, W, D, H, y0); for (const u of [-2, -1, 0, 1, 2]) face(T, W, D, 'f', 'frame', 'trim', u * 1.2 - .0, y0 + H / 2, .1, H, .06); for (const u of [-1.8, -.6, .6, 1.8]) face(T, W, D, 'f', 'shoji', 'paper', u, y0 + 1.2, 1.0, 2.0, .06, .02); for (let i = 0; i < 4; i++) T.b(null, 'roof', i === 3 ? 'roof2' : 'roof', W + 1.8 - i * .4, .22, D + 1.8 - i * 1.2, 0, y0 + H + .11 + i * .22, 0); T.b(null, 'ridge', 'roof2', W + .8, .3, .4, 0, y0 + H + 1.0, 0); T.b(null, 'veranda', 'wood', W + .4, .12, 1.0, 0, y0 - .06, D / 2 + .5); }, VIEW);
add('Small Buildings', 'Viking Longhouse', P('#8a5a34', '#5e3a20', '#c8a46a', { shield1: '#e8302c', shield2: '#3f6bd0', boss: '#aab3c4' }), (T) => { const W = 4.6, D = 8, H = 2.0, y0 = base(T, W, D, 'stone', .3); box(T, W, D, H, y0); for (let i = 0; i < 6; i++) T.b(null, 'roof', i % 2 ? 'roof2' : 'roof', (W + 1.0) * (1 - i / 6.5), .4, D + .4, 0, y0 + H + .2 + i * .4, 0); for (const s of [1, -1]) { T.b(null, 'dragon_beam', 'trim', .2, 1.4, .2, s * .3, y0 + H + 2.4, D / 2 + .3, 0, 0, s * .4); } door(T, W, D, 'f', 0, { y0, w: 1.0, h: 1.7, step: false }); for (const s of ['l', 'r']) for (let i = 0; i < 3; i++) { face(T, W, D, s, 'shield', i % 2 ? 'shield2' : 'shield1', -2.4 + i * 2.4, y0 + 1.0, .7, .7, .06); face(T, W, D, s, 'shield_boss', 'boss', -2.4 + i * 2.4, y0 + 1.0, .2, .2, .06, .03); } }, VIEW);
add('Small Buildings', 'Medieval Inn', P('#f4ead8', '#5e3a20', '#a84a2a', { sign: '#8a5a34', mug: '#ffc21f' }), (T) => { const W = 6, D = 5, H = 2.6, y0 = base(T, W, D, 'stone', .4); box(T, W, D, H, y0, 'stone'); box(T, W + .4, D + .4, H, y0 + H); for (const u of [-2.8, -1.4, 0, 1.4, 2.8]) face(T, W + .4, D + .4, 'f', 'timber', 'trim', u, y0 + H * 1.5, .16, H, .06); face(T, W + .4, D + .4, 'f', 'timber', 'trim', 0, y0 + H + .1, W + .4, .16, .06); for (const u of [-2.1, -.7, .7, 2.1]) face(T, W + .4, D + .4, 'f', 'timber_x', 'trim', u, y0 + H * 1.5, 1.2, .12, .06, .02); const top = gable(T, W + .4, D + .4, y0 + 2 * H, { n: 6, h: .35 }); door(T, W, D, 'f', 0, { y0, round: true }); for (const u of [-1.8, 1.8]) win(T, W, D, 'f', u, y0 + 1.3, .8, .8, { shutter: 'trim' }); chimney(T, 2.2, -1.2, y0 + 2 * H, top + .3, 'stone'); T.b(null, 'sign_arm', 'trim', .1, .1, 1.0, -1.0, y0 + 2.4, D / 2 + .5); T.b(null, 'sign', 'sign', .1, .6, .7, -1.0, y0 + 2.0, D / 2 + .7); T.b(null, 'mug', 'mug', .14, .3, .26, -1.0, y0 + 2.0, D / 2 + .7); }, VIEW);
add('Small Buildings', 'Blacksmith Forge', P('#9aa0aa', '#5e3a20', '#5b5f6e', { glowFire: '#ff7a1f', anvil: '#3a3d4a', wood: '#8a5a34' }), (T) => { const W = 4.4, D = 3.6, H = 2.6, y0 = base(T, W, D, 'stone2', .2); box(T, W, D, H, y0); gable(T, W, D, y0 + H, { n: 4 }); T.b(null, 'awning', 'wood', 3.0, .12, 2.0, 0, y0 + 2.3, D / 2 + 1.0, .2, 0, 0); for (const s of [1, -1]) T.b(null, 'post', 'wood', .14, 2.2, .14, s * 1.4, y0 + 1.1, D / 2 + 1.9); T.b(null, 'furnace', 'stone2', 1.2, 1.2, .8, -.8, y0 + .6, D / 2 + .4); T.b(null, 'fire', 'glowFire', .6, .4, .1, -.8, y0 + .5, D / 2 + .82); chimney(T, -.8, D / 2 + .3, y0 + 1.2, y0 + H + 2.0, 'stone2'); stack(T, null, 'anvil', 'anvil', .8, y0, D / 2 + 1.0, [[.3, .5, .3], [.7, .2, .3]]); T.b(null, 'barrel', 'wood', .6, .7, .6, 1.6, y0 + .35, D / 2 + .6); }, VIEW);
add('Small Buildings', 'Tavern', P('#c98f4f', '#5e3a20', '#3a6a3a', { sign: '#5e3a20', mug: '#ffc21f', barrel: '#8a5a34', band: '#3a3d4a' }), (T) => { const W = 5.4, D = 4.6, H = 2.8, y0 = base(T, W, D, 'stone', .3); box(T, W, D, H, y0); for (let i = 0; i < 7; i++) T.b(null, 'plank_line', 'trim', .05, H, D + .01, -2.4 + i * .8, y0 + H / 2, 0); gable(T, W, D, y0 + H, { n: 5 }); door(T, W, D, 'f', 0, { y0 }); for (const u of [-1.8, 1.8]) win(T, W, D, 'f', u, y0 + 1.4, .8, .8); signBoard(T, W, D, y0 + 2.45, 2.0, .5, 'sign', G2.cup, 'mug', .07); for (const s of [1, -1]) { disc(T, null, 'barrel', 'barrel', s * 3.2, 0, 1.6, .8, 1.0); for (const y of [.2, .8]) disc(T, null, 'band', 'band', s * 3.2, y, 1.6, .84, .06); } }, VIEW);
add('Small Buildings', 'Ruined House', P('#9aa0aa', '#7f8798', '#5b5f6e', { wood: '#6b4225', moss: '#5fc24a' }), (T) => { const W = 5, D = 4.4, y0 = base(T, W, D, 'stone2', .2); for (const [x, z, w, d, h] of [[0, -2.0, 5, .4, 2.8], [-2.3, 0, .4, 4.4, 2.2], [2.3, -.6, .4, 3.2, 1.4], [-1.4, 2.0, 2.2, .4, 1.8], [1.8, 2.0, 1.0, .4, .8]]) T.b(null, 'wall', 'wall', w, h, d, x, y0 + h / 2, z); T.b(null, 'beam', 'wood', 4.6, .2, .2, 0, y0 + 2.4, -1.2, 0, 0, .25); T.b(null, 'beam', 'wood', .2, .2, 3.0, -1.0, y0 + .1, 0, 0, .3, 0); for (let i = 0; i < 6; i++) T.b(null, 'rubble', 'trim', .3 + T.r() * .2, .2, .3, (T.r() - .5) * 3.6, y0 + .1, (T.r() - .5) * 3, 0, T.r(), 0); for (let i = 0; i < 5; i++) T.b(null, 'moss', 'moss', .5, .06, .44, (T.r() - .5) * 4, y0 + 2.83 * 0 + .05, (T.r() - .5) * 3); }, VIEW);
add('Small Buildings', 'Snowy Cottage', P('#c8382c', '#ffffff', '#3a3d4a', { flower: '#ffffff', snow: '#f4fbff', icicle: '#bdefff' }), (T) => { cottage(T, { snow: true }); const top = .25 + 2.6; for (let i = 0; i < 6; i++) T.b(null, 'snow', 'snow', 5.2, .1, (4.6) * (1 - i / 6) + .02, 0, top + .28 * i + .29, 0); for (let i = 0; i < 8; i++) T.b(null, 'icicle', 'icicle', .08, .3, .08, -2.4 + i * .68, top - .15, 2.3); }, VIEW);
add('Small Buildings', 'Hill House', { grass: '#5fc24a', grass2: '#7ee05a', dirt: '#8a5a34', door: '#3f9a4a', door2: '#2f7a3a', knob: '#ffc21f', frame: '#c98f4f', glass: '#ffe680', stone: '#9aa0aa', chimney: '#9aa0aa' }, (T) => { stack(T, null, 'hill', 'grass', 0, 0, 0, [[7, .8, 6], [6.2, .8, 5.4, 0, 0, 'grass2'], [5, .8, 4.6], [3.4, .6, 3.4, 0, 0, 'grass2']]); T.b(null, 'door_wall', 'dirt', 2.4, 2.2, .1, 0, 1.1, 2.75); ring(T, null, 'frame', 0, 1.1, 2.86, 1.8, .16, true, .1); T.b(null, 'door', 'door', 1.48, 1.48, .06, 0, 1.1, 2.84); T.b(null, 'door_mid', 'door2', 1.0, 1.0, .06, 0, 1.1, 2.86); T.b(null, 'knob', 'knob', .14, .14, .06, 0, 1.1, 2.9); for (const s of [1, -1]) { ring(T, null, 'frame', s * 2.0, 1.2, 2.86, .8, .1, true, .1); T.b(null, 'window', 'glass', .62, .62, .06, s * 2.0, 1.2, 2.84); } T.b(null, 'chimney', 'chimney', .4, 1.2, .4, 1.4, 3.4, -1.0); T.b(null, 'path', 'stone', 1.0, .04, 1.6, 0, .02, 3.6); }, VIEW);
add('Small Buildings', 'Watermill', P('#9aa0aa', '#5e3a20', '#a84a2a', { wood: '#8a5a34', wood2: '#a8743f', water: '#3fa9ff', water2: '#7fd4ff' }), (T) => { const W = 4.6, D = 4.0, H = 3.0, y0 = base(T, W, D, 'stone', .3); box(T, W, D, H, y0, 'stone2'); box(T, W, D, 1.4, y0 + H); gable(T, W, D, y0 + H + 1.4, { n: 5 }); door(T, W, D, 'f', -.8, { y0 }); win(T, W, D, 'f', 1.2, y0 + 1.6, .7, .7); const wh = T.g(null, 'wheel', W / 2 + .45, 1.8, 0, 0, 0, 0); T.b(wh, 'axle', 'wood', .6, .3, .3, 0, 0, 0); for (let i = 0; i < 4; i++) { const g = T.g(wh, 'spoke', 0, 0, 0, i * PI / 4, 0, 0); T.b(g, 'spoke', 'wood2', .1, 3.2, .1, 0, 0, 0); T.b(g, 'paddle', 'wood', .5, .2, .3, 0, 1.6, 0); T.b(g, 'paddle', 'wood', .5, .2, .3, 0, -1.6, 0); } T.b(null, 'stream', 'water', 1.6, .1, 6, W / 2 + .5, .05, 0); T.b(null, 'splash', 'water2', 1.0, .2, .6, W / 2 + .5, .2, 1.5); }, VIEW);

export const DEFS = finish(500);
