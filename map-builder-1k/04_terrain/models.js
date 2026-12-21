// 1K Map Builder · 04 Terrain & Paths (ids 0301-0400)
// Tiles are 2.64 m square (16 studs) so they snap together; base tiles are 0.33 m thick.
import { stack, blob, disc, bits, crystal, sparkle, ring, glyph, GL, PI, collector } from './shapes.js';
export const PACK = { title: '1K Map Builder · 04 Terrain & Paths', slug: 'mb1k_04_terrain' };
const { add, finish } = collector();

const S = 2.64, H = .33, TOPH = .08;
const G = { grass: '#5fc24a', grass2: '#7ee05a', dirt: '#8a5a34', dirt2: '#6b4225', sand: '#f0d08a', sand2: '#e0b870', snow: '#f4fbff', snow2: '#dfeefa', stone: '#9aa0aa', stone2: '#7f8798', water: '#3fa9ff', water2: '#7fd4ff', wood: '#c98f4f', wood2: '#a8743f' };
// ground tile: side block + top layer (top colour key, side colour key); returns top y
function tile(T, top, side, { h = H, w = S, d = S, x = 0, z = 0, y = 0 } = {}) {
  T.b(null, 'tile_body', side, w, h - TOPH, d, x, y + (h - TOPH) / 2, z);
  T.b(null, 'tile_top', top, w, TOPH, d, x, y + h - TOPH / 2, z);
  return y + h;
}
// a flat inlay strip on a tile top (raised so it never z-fights)
const inlay = (T, k, w, d, x, z, y = H, t = .04) => T.b(null, 'inlay', k, w, t, d, x, y + t / 2 - .015, z);
const PW = .9; // path width

// ===== Flat tiles (14) =====
const FLAT = [
  ['Grass', { top: '#5fc24a', side: '#8a5a34' }], ['Dirt', { top: '#9a6a3e', side: '#7a4b2a' }], ['Sand', { top: '#f0d08a', side: '#e0b870' }], ['Snow', { top: '#f4fbff', side: '#c8d8e8' }],
  ['Gravel', { top: '#a8a8b0', side: '#8a8a94' }], ['Mud', { top: '#6b4a32', side: '#553a26' }], ['Stone Floor', { top: '#9aa0aa', side: '#7f8798' }], ['Cobblestone', { top: '#8a8f9a', side: '#6e7380', c2: '#a9b0c0' }],
  ['Brick Floor', { top: '#c4603a', side: '#a84a2a', c2: '#e8e0d0' }], ['Wood Planks', { top: '#c98f4f', side: '#a8743f', c2: '#8a5a34' }], ['Checker Tiles', { top: '#ffffff', side: '#aab3c4', c2: '#2b2d38' }],
  ['Water', { top: '#3fa9ff', side: '#2f7ad6', c2: '#7fd4ff' }], ['Lava', { top: '#3a2b30', side: '#2b1d22', glowLava: '#ff5a1f' }], ['Ice', { top: '#bdefff', side: '#8ad8f0', c2: '#ffffff' }],
];
for (const [name, pal] of FLAT) add('Ground Tiles', `${name} Tile`, pal, (T) => {
  tile(T, 'top', 'side');
  if (name === 'Cobblestone') for (let i = 0; i < 30; i++) inlay(T, i % 2 ? 'c2' : 'top', .3 + T.r() * .15, .26 + T.r() * .12, (T.r() - .5) * 2.3, (T.r() - .5) * 2.3);
  if (name === 'Brick Floor') for (let r = 0; r < 8; r++) inlay(T, 'c2', S - .04, .03, 0, -S / 2 + (r + .5) * S / 8, H, .02);
  if (name === 'Wood Planks') for (let r = 1; r < 8; r++) inlay(T, 'c2', .03, S - .04, -S / 2 + r * S / 8, 0, H, .02);
  if (name === 'Checker Tiles') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) inlay(T, 'c2', S / 4, S / 4, -S / 2 + (i + .5) * S / 4, -S / 2 + (j + .5) * S / 4, H, .02);
  if (name === 'Water' || name === 'Ice') for (let i = 0; i < 6; i++) inlay(T, 'c2', .5 + T.r() * .4, .08, (T.r() - .5) * 2, (T.r() - .5) * 2, H, .02);
  if (name === 'Lava') for (let i = 0; i < 7; i++) inlay(T, 'glowLava', .3 + T.r() * .7, .2 + T.r() * .5, (T.r() - .5) * 1.8, (T.r() - .5) * 1.8, H, .02);
  if (name === 'Gravel' || name === 'Dirt' || name === 'Sand') bits(T, ['side'], 0, 0, 1.1, 1.1, H, 10, .1, .04);
}, { view: { yaw: .8, pitch: .5 } });

// ===== Grass with dirt path (5) =====
const PATHS = {
  'Straight': [[PW, S, 0, 0]],
  'Corner': [[PW, S / 2 + PW / 2, 0, -S / 4 + PW / 4], [S / 2 - PW / 2, PW, S / 4 + PW / 4, 0]],
  'T Junction': [[PW, S, 0, 0], [S / 2 - PW / 2, PW, S / 4 + PW / 4, 0]],
  'Crossroads': [[PW, S, 0, 0], [S, PW, 0, 0]],
  'End': [[PW, S / 2 + PW / 2, 0, -S / 4 + PW / 4]],
};
for (const [shape, strips] of Object.entries(PATHS)) add('Path Tiles', `Dirt Path ${shape}`, { ...G }, (T) => {
  tile(T, 'grass', 'dirt');
  strips.forEach(([w, d, x, z]) => inlay(T, 'dirt', w, d, x, z));
  bits(T, ['grass2'], 0, 0, 1.2, 1.2, H, 6, .14, .05, .45);
}, { view: { yaw: .8, pitch: .55 } });
for (const shape of ['Straight', 'Corner', 'T Junction', 'Crossroads']) add('Path Tiles', `Cobble Road ${shape}`, { ...G, cobble: '#8a8f9a', cobble2: '#a9b0c0' }, (T) => {
  tile(T, 'grass', 'dirt');
  PATHS[shape].forEach(([w, d, x, z]) => {
    inlay(T, 'cobble', w + .2, d, x, z);
    for (let i = 0; i < 6; i++) inlay(T, 'cobble2', .2, .18, x + (T.r() - .5) * (w - .1), z + (T.r() - .5) * (d - .2), H + .02, .03);
  });
}, { view: { yaw: .8, pitch: .55 } });
// ===== River tiles (4) =====
for (const shape of ['Straight', 'Corner', 'T Junction', 'End']) add('River Tiles', `River ${shape}`, { ...G, bank: '#6b4225' }, (T) => {
  // grass blocks around a sunken water channel
  T.b(null, 'riverbed', 'dirt', S, H - .14, S, 0, (H - .14) / 2, 0);
  PATHS[shape].forEach(([w, d, x, z]) => T.b(null, 'water', 'water', w + .3, .06, d, x, H - .12, z));
  // grass corner blocks
  const q = (S - PW - .3) / 2;
  const blocks = { Straight: [[-1, 0, q, S], [1, 0, q, S]], Corner: [[-1, 0, q, S], [1, 1, q, q], [1, -1, q, q]], 'T Junction': [[-1, 0, q, S], [1, 1, q, q], [1, -1, q, q]], End: [[-1, 0, q, S], [1, 0, q, S], [0, 1, PW + .3, q]] }[shape];
  for (const [sx, sz, w, d] of blocks) { const x = sx * (S - w) / 2, z = sz * (S - d) / 2; T.b(null, 'bank', 'dirt', w, .14, d, x, H - .13, z); T.b(null, 'bank_top', 'grass', w, TOPH, d, x, H - TOPH / 2 + .02, z); }
  bits(T, ['water2'], 0, 0, .3, 1, H - .06, 4, .25, .02);
}, { view: { yaw: .8, pitch: .55 } });

// ===== Raised blocks, ramps, stairs (12) =====
for (const [name, top, side, hh] of [['Grass Block', 'grass', 'dirt', 1.0], ['Tall Grass Block', 'grass', 'dirt', 2.0], ['Dirt Block', 'dirt', 'dirt2', 1.0], ['Sand Block', 'sand', 'sand2', 1.0], ['Snow Block', 'snow', 'stone2', 1.0], ['Stone Block', 'stone', 'stone2', 1.0]]) {
  add('Blocks', name, { ...G }, (T) => { tile(T, top, side, { h: hh }); if (hh > 1.5) for (let i = 0; i < 4; i++) T.b(null, 'strata', 'dirt2', S + .02, .06, S + .02, 0, .4 + i * .4, 0); });
}
for (const [name, top, side] of [['Grass Ramp', 'grass', 'dirt'], ['Stone Ramp', 'stone', 'stone2'], ['Sand Ramp', 'sand', 'sand2']]) {
  add('Blocks', name, { ...G }, (T) => { for (let i = 0; i < 6; i++) tile(T, top, side, { h: (i + 1) * .165, d: S / 6, z: S / 2 - (i + .5) * S / 6 }); }, { view: { yaw: .9, pitch: .3 } });
}
add('Blocks', 'Stone Stairs', { ...G }, (T) => { for (let i = 0; i < 6; i++) { T.b(null, 'step', i % 2 ? 'stone' : 'stone2', 1.8, (i + 1) * .2, .4, 0, (i + 1) * .1, .9 - i * .4); T.b(null, 'step_edge', 'stone2', 1.82, .04, .06, 0, (i + 1) * .2 - .02, 1.08 - i * .4); } }, { view: { yaw: .9, pitch: .3 } });
add('Blocks', 'Wood Stairs', { ...G }, (T) => { for (const s of T.LR) { const g = T.g(null, 'stringer', s * .85, 0, 1.1, .6, 0, 0); T.b(g, 'stringer', 'wood2', .1, .14, 2.6, 0, 0, -1.3); } for (let i = 0; i < 6; i++) T.b(null, 'tread', 'wood', 1.8, .08, .36, 0, .17 + i * .22, .9 - i * .38); for (const s of T.LR) for (const z of [-1.1, .9]) T.b(null, 'post', 'wood2', .12, z < 0 ? 2.0 : .9, .12, s * .9, (z < 0 ? 2.0 : .9) / 2, z); }, { view: { yaw: .9, pitch: .3 } });
add('Blocks', 'Terraced Grass Steps', { ...G }, (T) => { for (let i = 0; i < 4; i++) tile(T, 'grass', 'dirt', { h: (i + 1) * .35, d: S / 4, z: S / 2 - (i + .5) * S / 4 }); for (let i = 0; i < 4; i++) T.b(null, 'step_stone', 'stone', .9, .06, .4, 0, (i + 1) * .35 + .02, S / 2 - (i + .5) * S / 4); }, { view: { yaw: .9, pitch: .3 } });

// ===== Bridges (5) =====
add('Bridges', 'Plank Bridge', { ...G, rope: '#c9a46a' }, (T) => {
  for (let i = 0; i < 12; i++) T.b(null, 'plank', i % 2 ? 'wood' : 'wood2', .3, .08, 1.4, -1.65 + i * .3, .5, 0);
  for (const s of T.LR) { T.b(null, 'beam', 'wood2', 3.6, .14, .14, 0, .4, s * .6); for (const x of [-1.7, 0, 1.7]) T.b(null, 'post', 'wood2', .14, 1.3, .14, x, .65, s * .72); T.b(null, 'rail', 'wood', 3.5, .1, .1, 0, 1.25, s * .72); }
}, { view2: { yaw: .1, pitch: .2 } });
add('Bridges', 'Rope Bridge', { ...G, rope: '#c9a46a' }, (T) => {
  for (let i = 0; i < 14; i++) { const x = -1.95 + i * .3, sag = .25 * (1 - (x / 2) ** 2); T.b(null, 'plank', i % 2 ? 'wood' : 'wood2', .24, .06, 1.1, x, 1.0 - sag, 0); }
  for (const s of T.LR) { for (const x of [-2.2, 2.2]) T.b(null, 'post', 'wood2', .16, 1.9, .16, x, .95, s * .6); for (let i = 0; i < 8; i++) { const x = -1.85 + i * .53; T.b(null, 'rope', 'rope', .55, .05, .05, x, 1.7 - .25 * (1 - (x / 2) ** 2), s * .6); } }
}, { view2: { yaw: .1, pitch: .2 } });
add('Bridges', 'Stone Arch Bridge', { ...G }, (T) => {
  for (const s of T.LR) stack(T, null, 'pier', 'stone2', s * 1.6, 0, 0, [[.8, 1.0, 1.6], [.6, .3, 1.6, s * -.1, 0, 'stone']]);
  T.b(null, 'arch', 'stone', 2.4, .3, 1.6, 0, 1.15, 0); T.b(null, 'arch', 'stone', 1.6, .2, 1.6, 0, .9, 0);
  T.b(null, 'deck', 'stone2', 4.0, .2, 1.6, 0, 1.4, 0);
  for (const s of T.LR) T.b(null, 'parapet', 'stone', 4.0, .3, .2, 0, 1.65, s * .7);
}, { view2: { yaw: .1, pitch: .2 } });
add('Bridges', 'Log Bridge', { bark: '#6b4225', wood: '#f0c98a', ring: '#c98f4f' }, (T) => {
  for (const z of [-.25, .25]) { T.b(null, 'log', 'bark', 3.6, .36, .46, 0, .3, z); T.b(null, 'log', 'bark', 3.6, .46, .36, 0, .3, z); for (const s of T.LR) T.b(null, 'log_end', 'wood', .04, .3, .3, s * 1.81, .3, z); }
  T.b(null, 'rope_band', 'ring', .1, .5, 1.0, -1.2, .3, 0); T.b(null, 'rope_band', 'ring', .1, .5, 1.0, 1.2, .3, 0);
}, { view2: { yaw: .1, pitch: .2 } });
add('Bridges', 'Footbridge', { ...G, rail: '#e8452c' }, (T) => {
  for (let i = 0; i < 5; i++) { const x = -1 + i * .5, y = .35 + .18 * (1 - (x) ** 2); T.b(null, 'deck', 'wood', .5, .1, 1.0, x, y, 0); }
  for (const s of T.LR) { for (const x of [-1, 0, 1]) T.b(null, 'post', 'rail', .1, .7, .1, x, .55 + .18 * (1 - x * x), s * .48); T.b(null, 'rail', 'rail', 2.2, .08, .08, 0, .98, s * .48); }
}, { view2: { yaw: .1, pitch: .2 } });

// ===== Ponds & water features (7) =====
function pond(T, W, D, { k = 'water', rim = 'stone', ice = false } = {}) {
  T.b(null, 'pond', k, W, .06, D, 0, .05, 0); T.b(null, 'pond', k, W * .8, .06, D * 1.15, 0, .05, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; T.b(null, 'pond_rim', i % 2 ? rim : 'stone2', .34, .2, .3, Math.cos(a) * W * .58, .1, Math.sin(a) * D * .62, 0, -a, 0); }
  if (!ice) bits(T, ['water2'], 0, 0, W * .3, D * .3, .08, 4, .3, .02);
}
add('Water', 'Small Pond', { ...G }, (T) => pond(T, 1.6, 1.3));
add('Water', 'Big Pond', { ...G, reed: '#4fb84a' }, (T) => { pond(T, 3.0, 2.4); for (let i = 0; i < 6; i++) T.b(null, 'reed', 'reed', .06, .7, .06, 1.6 + (i % 3) * .1, .35, .4 + i * .1); });
add('Water', 'Lily Pond', { ...G, pad: '#3faf4a', petal: '#ff9ad0' }, (T) => { pond(T, 2.2, 1.8); for (const [x, z] of [[.3, .2], [-.4, -.3], [.1, -.5]]) { T.b(null, 'pad', 'pad', .4, .03, .3, x, .095, z); T.b(null, 'pad', 'pad', .3, .03, .4, x, .095, z); } T.b(null, 'lily', 'petal', .16, .1, .16, .3, .15, .2); });
add('Water', 'Frozen Pond', { ...G, ice: '#bdefff', ice2: '#ffffff' }, (T) => { pond(T, 2.4, 2.0, { k: 'ice', rim: 'snow', ice: true }); for (let i = 0; i < 4; i++) inlay(T, 'ice2', .6, .05, (T.r() - .5) * 1.2, (T.r() - .5) * 1.0, .06, .02); });
add('Water', 'Puddle', { ...G }, (T) => { T.b(null, 'puddle', 'water', 1.0, .03, .7, 0, .015, 0); T.b(null, 'puddle', 'water', .7, .03, 1.0, .1, .015, .05); T.b(null, 'shine', 'water2', .3, .035, .06, -.1, .02, .1); });
add('Water', 'Waterfall', { ...G, foam: '#ffffff' }, (T) => {
  stack(T, null, 'cliff', 'stone2', 0, 0, -.6, [[3.0, 1.5, 1.2], [2.6, 1.2, 1.1, 0, 0, 'stone'], [2.2, .3, 1.0, 0, 0, 'grass']]);
  T.b(null, 'falls', 'water', 1.0, 2.6, .2, 0, 1.4, .02); T.b(null, 'falls', 'water2', .6, 2.5, .21, .1, 1.4, .03);
  pond(T, 2.0, 1.2); for (let i = 0; i < 5; i++) T.b(null, 'foam', 'foam', .24, .14, .24, -.4 + i * .2, .14, .25);
}, { view: { yaw: .5, pitch: .2 } });
add('Water', 'Tall Waterfall', { ...G, foam: '#ffffff' }, (T) => {
  stack(T, null, 'cliff', 'stone2', 0, 0, -.7, [[3.4, 2.2, 1.4], [3.0, 2.0, 1.3, 0, 0, 'stone'], [2.6, .3, 1.2, 0, 0, 'grass']]);
  T.b(null, 'falls', 'water', 1.2, 4.4, .2, 0, 2.3, .02); T.b(null, 'falls', 'water2', .7, 4.3, .21, .1, 2.3, .03);
  pond(T, 2.4, 1.4); for (let i = 0; i < 6; i++) T.b(null, 'foam', 'foam', .26, .16, .26, -.5 + i * .2, .15, .25);
}, { view: { yaw: .5, pitch: .2 } });
// ===== Hills & mounds (7) =====
const hill = (T, W, h, top, side, n = 4) => { for (let i = 0; i < n; i++) { const w = W * (1 - i / n * .85); tile(T, top, side, { h: h / n, w, d: w * .9, y: i * h / n }); } };
add('Hills', 'Small Grass Mound', { ...G }, (T) => hill(T, 2.0, .6, 'grass', 'dirt', 3));
add('Hills', 'Grass Hill', { ...G }, (T) => hill(T, 4.0, 1.6, 'grass', 'dirt', 5));
add('Hills', 'Dirt Mound', { ...G }, (T) => hill(T, 1.6, .6, 'dirt', 'dirt2', 3));
add('Hills', 'Sand Dune', { ...G }, (T) => { for (let i = 0; i < 4; i++) T.b(null, 'dune', i % 2 ? 'sand2' : 'sand', 3.6 - i * .7, .25, 2.0 - i * .3, i * .3, .125 + i * .25, 0); });
add('Hills', 'Snow Drift', { ...G }, (T) => hill(T, 2.2, .7, 'snow', 'snow2', 3));
add('Hills', 'Crater', { ...G, dark: '#4a3a2e' }, (T) => { ring(T, null, 'dirt2', 0, .2, 0, 2.6, .6, false, .4); ring(T, null, 'dirt', 0, .45, 0, 2.3, .4, false, .1); T.b(null, 'crater_floor', 'dark', 1.4, .06, 1.4, 0, .03, 0); bits(T, ['stone'], 0, 0, .5, .5, .06, 4, .16, .1); });
add('Hills', 'Mine Entrance', { ...G, dark: '#141824', rail: '#5b5f6e' }, (T) => {
  hill(T, 3.6, 2.4, 'grass', 'dirt', 4);
  T.b(null, 'opening', 'dark', 1.4, 1.6, .1, 0, .8, 1.62);
  for (const s of T.LR) T.b(null, 'frame', 'wood2', .22, 1.8, .22, s * .8, .9, 1.62); T.b(null, 'frame', 'wood2', 1.9, .22, .24, 0, 1.85, 1.62);
  for (const s of T.LR) T.b(null, 'rail', 'rail', .06, .06, 1.2, s * .3, .03, 2.1);
  for (let i = 0; i < 4; i++) T.b(null, 'sleeper', 'wood', .9, .05, .14, 0, .025, 1.6 + i * .3);
}, { view: { yaw: .6, pitch: .25 } });

// ===== Paths without tiles (4) =====
add('Paths', 'Stepping Stone Path', { ...G }, (T) => { for (let i = 0; i < 6; i++) T.b(null, 'stone', i % 2 ? 'stone' : 'stone2', .55, .1, .5, (i % 2 ? .18 : -.18), .05, -1.5 + i * .6, 0, i * .4, 0); }, { view2: { yaw: .1, pitch: .5 } });
add('Paths', 'Gravel Path', { ...G, gravel: '#a8a8b0' }, (T) => { T.b(null, 'path', 'gravel', 1.0, .06, 2.64, 0, .03, 0); for (const s of T.LR) T.b(null, 'edge', 'stone2', .1, .1, 2.64, s * .55, .05, 0); bits(T, ['stone2', 'stone'], 0, 0, .4, 1.2, .06, 12, .08, .03); });
add('Paths', 'Boardwalk', { ...G }, (T) => { for (let i = 0; i < 9; i++) T.b(null, 'board', i % 2 ? 'wood' : 'wood2', 1.2, .06, .28, 0, .33, -1.2 + i * .3); for (const s of T.LR) for (const z of [-1.1, 0, 1.1]) T.b(null, 'stilt', 'wood2', .12, .3, .12, s * .5, .15, z); }, { view2: { yaw: .1, pitch: .3 } });
add('Paths', 'Stone Path Curve', { ...G }, (T) => { for (let i = 0; i < 8; i++) { const a = i / 7 * PI / 2; T.b(null, 'slab', i % 2 ? 'stone' : 'stone2', .7, .08, .45, Math.cos(a) * 1.6 - .8, .04, Math.sin(a) * 1.6 - .8, 0, -a, 0); } });

// ===== Decorated ground tiles (4) =====
add('Ground Tiles', 'Flower Meadow Tile', { ...G, f1: '#ff6fb0', f2: '#ffd23a', f3: '#ffffff' }, (T) => { tile(T, 'grass', 'dirt'); bits(T, ['f1', 'f2', 'f3'], 0, 0, 1.2, 1.2, H, 26, .1, .1); bits(T, ['grass2'], 0, 0, 1.2, 1.2, H, 10, .16, .08); }, { view: { yaw: .8, pitch: .55 } });
add('Ground Tiles', 'Rocky Grass Tile', { ...G }, (T) => { tile(T, 'grass', 'dirt'); for (let i = 0; i < 6; i++) { const s = .2 + T.r() * .3; T.b(null, 'rock', i % 2 ? 'stone' : 'stone2', s, s * .6, s * .8, (T.r() - .5) * 2.2, H + s * .3 - .02, (T.r() - .5) * 2.2, 0, T.r() * 2, 0); } }, { view: { yaw: .8, pitch: .55 } });
add('Ground Tiles', 'Autumn Leaves Tile', { ...G, grass: '#8aa84a', l1: '#ff8a1f', l2: '#ffc21f', l3: '#e8452c' }, (T) => { tile(T, 'grass', 'dirt'); bits(T, ['l1', 'l2', 'l3'], 0, 0, 1.25, 1.25, H, 40, .16, .03); }, { view: { yaw: .8, pitch: .55 } });
add('Ground Tiles', 'Puddle Tile', { ...G }, (T) => { tile(T, 'dirt', 'dirt2'); for (const [x, z, w] of [[.5, .4, .8], [-.6, -.5, .6], [-.3, .7, .4]]) { inlay(T, 'water', w, w * .7, x, z); inlay(T, 'water', w * .7, w, x, z); } }, { view: { yaw: .8, pitch: .55 } });
// ===== Edges & transitions (6) =====
add('Edges', 'Grass Curb', { ...G }, (T) => { T.b(null, 'curb', 'stone', 2.64, .2, .2, 0, .1, 0); T.b(null, 'curb_top', 'stone2', 2.64, .04, .22, 0, .22, 0); });
add('Edges', 'Stone Curb Corner', { ...G }, (T) => { T.b(null, 'curb', 'stone', 1.4, .2, .2, -.6, .1, 0); T.b(null, 'curb', 'stone', .2, .2, 1.2, 0, .1, -.7); });
add('Edges', 'Wooden Border', { ...G }, (T) => { T.b(null, 'border', 'wood', 2.64, .18, .12, 0, .09, 0); for (const x of [-1.2, 0, 1.2]) T.b(null, 'stake', 'wood2', .12, .26, .14, x, .13, 0); });
add('Edges', 'Sand to Water Tile', { ...G }, (T) => { T.b(null, 'tile_body', 'sand2', S, H - TOPH, S, 0, (H - TOPH) / 2, 0); T.b(null, 'sand', 'sand', S, TOPH, S / 2, 0, H - TOPH / 2, -S / 4); T.b(null, 'water', 'water', S, TOPH - .04, S / 2, 0, H - TOPH / 2 - .02, S / 4); T.b(null, 'foam', 'snow', S, .06, .14, 0, H - .03, .02); }, { view: { yaw: .8, pitch: .55 } });
add('Edges', 'Grass to Sand Tile', { ...G }, (T) => { T.b(null, 'tile_body', 'dirt', S, H - TOPH, S, 0, (H - TOPH) / 2, 0); T.b(null, 'grass', 'grass', S, TOPH, S / 2, 0, H - TOPH / 2, -S / 4); T.b(null, 'sand', 'sand', S, TOPH, S / 2, 0, H - TOPH / 2, S / 4); bits(T, ['grass'], 0, .15, 1.2, .15, H, 8, .14, .04); }, { view: { yaw: .8, pitch: .55 } });
add('Edges', 'Snow to Grass Tile', { ...G }, (T) => { T.b(null, 'tile_body', 'dirt', S, H - TOPH, S, 0, (H - TOPH) / 2, 0); T.b(null, 'snow', 'snow', S, TOPH, S / 2, 0, H - TOPH / 2, -S / 4); T.b(null, 'grass', 'grass', S, TOPH, S / 2, 0, H - TOPH / 2, S / 4); bits(T, ['snow'], 0, .15, 1.2, .15, H, 8, .18, .04); }, { view: { yaw: .8, pitch: .55 } });
// ===== Floating islands (4) =====
function island(T, W, { tree = false, top = 'grass', side = 'dirt' } = {}) {
  const base = W * .55;
  [[W * .3, .3], [W * .55, .35], [W * .8, .4]].forEach(([w, h], i) => T.b(null, 'island_rock', i % 2 ? 'stone2' : 'stone', w, h, w * .9, 0, .15 + [0, .32, .69][i] + h / 2 - .15, 0));
  tile(T, top, side, { w: W, d: W * .9, h: .35, y: 1.05 });
  if (tree) { T.b(null, 'trunk', 'dirt2', .3, 1.0, .3, .2, 1.9, 0); blob(T, null, 'crown', 'grass2', .2, 2.6, 0, 1.3, 1.0, 1.3); }
  return base;
}
add('Islands', 'Floating Island Small', { ...G }, (T) => island(T, 1.8));
add('Islands', 'Floating Island Large', { ...G }, (T) => { island(T, 3.2); bits(T, ['grass2'], 0, 0, 1.2, 1.0, 1.4, 8, .2, .1); });
add('Islands', 'Floating Island with Tree', { ...G }, (T) => island(T, 2.4, { tree: true }));
add('Islands', 'Floating Snow Island', { ...G }, (T) => island(T, 2.2, { top: 'snow', side: 'stone2' }));
// ===== Special floors (9) =====
add('Floors', 'Lava Rocks Tile', { top: '#3a2b30', side: '#2b1d22', glowLava: '#ff5a1f', rock: '#4a3a3e' }, (T) => { tile(T, 'glowLava', 'side', { h: H - .1 }); for (let i = 0; i < 6; i++) { const s = .4 + T.r() * .4; T.b(null, 'rock', 'rock', s, .2, s * .8, (T.r() - .5) * 2, H - .05, (T.r() - .5) * 2, 0, T.r(), 0); } }, { view: { yaw: .8, pitch: .55 } });
add('Floors', 'Lava River Tile', { top: '#3a2b30', side: '#2b1d22', glowLava: '#ff5a1f', glowHot: '#ffb01f' }, (T) => { tile(T, 'top', 'side'); inlay(T, 'glowLava', 1.1, S, 0, 0); inlay(T, 'glowHot', .4, S, .1, 0, H + .02, .03); }, { view: { yaw: .8, pitch: .55 } });
add('Floors', 'Plowed Field Tile', { ...G }, (T) => { tile(T, 'dirt', 'dirt2'); for (let i = 0; i < 6; i++) T.b(null, 'furrow', 'dirt2', S - .1, .1, .2, 0, H + .03, -1.1 + i * .44); }, { view: { yaw: .8, pitch: .55 } });
add('Floors', 'Garden Soil Tile', { ...G, sprout: '#7ee05a' }, (T) => { tile(T, 'dirt', 'dirt2'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) T.b(null, 'sprout', 'sprout', .08, .14, .08, -.9 + i * .6, H + .06, -.9 + j * .6); }, { view: { yaw: .8, pitch: .55 } });
add('Floors', 'Cave Floor Tile', { top: '#4a4e5e', side: '#3a3d4a', rock: '#5e6276' }, (T) => { tile(T, 'top', 'side'); bits(T, ['rock', 'side'], 0, 0, 1.1, 1.1, H, 10, .2, .06); }, { view: { yaw: .8, pitch: .55 } });
add('Floors', 'Crystal Floor Tile', { top: '#4a3a6e', side: '#3a2b58', crystal: '#b07bff', tip: '#e2ccff' }, (T) => { tile(T, 'top', 'side'); for (let i = 0; i < 5; i++) crystal(T, null, 'crystal', 'tip', .14, .2 + T.r() * .3, (T.r() - .5) * 2, H, (T.r() - .5) * 2, (T.r() - .5) * .6, (T.r() - .5) * .6); }, { view: { yaw: .8, pitch: .45 } });
add('Floors', 'Mossy Stone Floor', { top: '#8a8f9a', side: '#6e7380', moss: '#5fc24a' }, (T) => { tile(T, 'top', 'side'); for (let i = 1; i < 4; i++) { inlay(T, 'side', S - .04, .03, 0, -S / 2 + i * S / 4, H, .02); inlay(T, 'side', .03, S - .04, -S / 2 + i * S / 4, 0, H, .02); } bits(T, ['moss'], 0, 0, 1.1, 1.1, H, 9, .3, .03); }, { view: { yaw: .8, pitch: .55 } });
add('Floors', 'Cracked Stone Floor', { top: '#9aa0aa', side: '#7f8798', crack: '#4a4e5e' }, (T) => { tile(T, 'top', 'side'); for (let i = 0; i < 5; i++) T.b(null, 'crack', 'crack', .5 + T.r() * .5, .03, .05, (T.r() - .5) * 1.8, H + .005, (T.r() - .5) * 1.8, 0, T.r() * 3, 0); }, { view: { yaw: .8, pitch: .55 } });
add('Floors', 'Temple Floor', { top: '#e8d8a8', side: '#c8b480', gold: '#ffc21f', blue: '#2f63c9' }, (T) => { tile(T, 'top', 'side'); ring(T, null, 'blue', 0, H + .005, 0, 2.2, .14, false, .03); ring(T, null, 'gold', 0, H + .005, 0, 1.4, .12, false, .03); inlay(T, 'gold', .4, .4, 0, 0); }, { view: { yaw: .8, pitch: .55 } });
// ===== Roads (6) =====
const ROAD = { asphalt: '#3a3d4a', asphalt2: '#2b2d38', line: '#ffffff', yellow: '#ffd21f', walk: '#b8bfcc', walk2: '#9aa0aa' };
add('Roads', 'Road Straight', ROAD, (T) => { tile(T, 'asphalt', 'asphalt2'); for (let i = 0; i < 3; i++) inlay(T, 'yellow', .1, .5, 0, -1 + i * 1.0, H, .02); for (const s of T.LR) inlay(T, 'line', .08, S, s * 1.15, 0, H, .02); }, { view: { yaw: .8, pitch: .55 } });
add('Roads', 'Road Corner', ROAD, (T) => { tile(T, 'asphalt', 'asphalt2'); inlay(T, 'line', .08, 1.3, -1.15, -.66, H, .02); inlay(T, 'line', 1.3, .08, .66, 1.15, H, .02); inlay(T, 'line', .08, .2, 1.15, -1.22, H, .02); inlay(T, 'line', .2, .08, -1.22, 1.15, H, .02); }, { view: { yaw: .8, pitch: .55 } });
add('Roads', 'Road T Junction', ROAD, (T) => { tile(T, 'asphalt', 'asphalt2'); inlay(T, 'line', .08, S, -1.15, 0, H, .02); for (let i = 0; i < 3; i++) inlay(T, 'yellow', .1, .5, 0, -1 + i * 1.0, H, .02); }, { view: { yaw: .8, pitch: .55 } });
add('Roads', 'Crosswalk', ROAD, (T) => { tile(T, 'asphalt', 'asphalt2'); for (let i = 0; i < 6; i++) inlay(T, 'line', .24, 1.6, -1.0 + i * .4, 0, H, .02); }, { view: { yaw: .8, pitch: .55 } });
add('Roads', 'Sidewalk Tile', ROAD, (T) => { tile(T, 'walk', 'walk2', { h: H + .1 }); for (let i = 1; i < 4; i++) { inlay(T, 'walk2', S - .04, .03, 0, -S / 2 + i * S / 4, H + .1, .02); inlay(T, 'walk2', .03, S - .04, -S / 2 + i * S / 4, 0, H + .1, .02); } }, { view: { yaw: .8, pitch: .55 } });
add('Roads', 'Parking Tile', ROAD, (T) => { tile(T, 'asphalt', 'asphalt2'); for (const s of T.LR) inlay(T, 'line', .08, S, s * 1.2, 0, H, .02); inlay(T, 'line', S - .2, .08, 0, -1.2, H, .02); GL.P.forEach((r, j) => [...r].forEach((c, i) => c === '#' && inlay(T, 'line', .16, .16, (i - 1.5) * .16, (j - 2) * .16, H + .01, .02))); }, { view: { yaw: .8, pitch: .55 } });
// ===== Rails, tunnels, cliffs, obby pads (9) =====
const TRACK = { wood: '#7a4b2a', rail: '#8a93a6', gravel: '#9a9aa2', bumper: '#e8452c', stripe: '#ffd21f' };
add('Rails', 'Train Track', TRACK, (T) => { T.b(null, 'ballast', 'gravel', 1.6, .1, S, 0, .05, 0); for (let i = 0; i < 6; i++) T.b(null, 'sleeper', 'wood', 1.4, .08, .2, 0, .14, -1.1 + i * .44); for (const s of T.LR) T.b(null, 'rail', 'rail', .08, .1, S, s * .45, .23, 0); });
add('Rails', 'Track End Bumper', TRACK, (T) => { T.b(null, 'ballast', 'gravel', 1.6, .1, S, 0, .05, 0); for (let i = 0; i < 6; i++) T.b(null, 'sleeper', 'wood', 1.4, .08, .2, 0, .14, -1.1 + i * .44); for (const s of T.LR) T.b(null, 'rail', 'rail', .08, .1, S, s * .45, .23, 0); T.b(null, 'bumper', 'bumper', 1.2, .5, .3, 0, .5, -1.1); for (let i = 0; i < 3; i++) T.b(null, 'stripe', 'stripe', .2, .52, .31, -.4 + i * .4, .5, -1.1); });
add('Tunnels', 'Stone Tunnel', { ...G, dark: '#141824' }, (T) => { for (const s of T.LR) T.b(null, 'wall', 'stone', .6, 2.4, 2.6, s * 1.3, 1.2, 0); T.b(null, 'roof', 'stone2', 3.2, .6, 2.6, 0, 2.7, 0); T.b(null, 'arch', 'stone', 2.0, .3, 2.6, 0, 2.25, 0); T.b(null, 'back', 'dark', 2.0, 2.1, .1, 0, 1.05, -1.25); T.b(null, 'grass_top', 'grass', 3.2, .1, 2.6, 0, 3.05, 0); for (const s of T.LR) T.b(null, 'arch_trim', 'stone2', .2, 2.4, .2, s * 1.1, 1.2, 1.31); T.b(null, 'arch_trim', 'stone2', 2.4, .2, .2, 0, 2.5, 1.31); T.b(null, 'keystone', 'stone', .4, .4, .24, 0, 2.6, 1.33); }, { view: { yaw: .45, pitch: .15 } });
add('Tunnels', 'Mine Tunnel', { ...G, dark: '#141824', rail: '#5b5f6e' }, (T) => { for (const z of [-1, 0, 1]) { for (const s of T.LR) T.b(null, 'post', 'wood2', .2, 2.0, .2, s * .9, 1.0, z); T.b(null, 'beam', 'wood2', 2.0, .2, .22, 0, 2.1, z); } T.b(null, 'floor', 'dirt', 2.2, .08, 2.6, 0, .04, 0); for (const s of T.LR) T.b(null, 'rail', 'rail', .06, .06, 2.6, s * .3, .11, 0); });
add('Cliffs', 'Cliff Wall', { ...G }, (T) => { let y = 0; for (const [w, h, d, k] of [[2.64, 1.0, 1.0, 'stone2'], [2.64, 1.2, .9, 'stone'], [2.64, 1.0, .8, 'stone2']]) { T.b(null, 'cliff', k, w, h, d, 0, y + h / 2, -(1.0 - d) / 2); y += h; } T.b(null, 'grass', 'grass', 2.64, .12, .8, 0, y + .06, -.1); for (let i = 0; i < 4; i++) T.b(null, 'ledge', 'stone', .5, .2, .2, -1 + i * .65, .5 + i * .6, .55); });
add('Cliffs', 'Cliff Corner', { ...G }, (T) => { for (const [w, d, x, z] of [[2.64, 1.0, 0, 0], [1.0, 2.64, .82, .82]]) { let y = 0; for (const [h, k] of [[1.0, 'stone2'], [1.2, 'stone'], [1.0, 'stone2']]) { T.b(null, 'cliff', k, w, h, d, x, y + h / 2, z); y += h; } T.b(null, 'grass', 'grass', w, .12, d, x, y + .06, z); } });
const PAD = { base: '#3a3d4a', glowPad: '#3fa9ff', glowCheck: '#5fd65a', glowFinish: '#ffd21f', flag: '#ffffff', pole: '#aab3c4' };
add('Obby', 'Spawn Pad', PAD, (T) => { disc(T, null, 'pad', 'base', 0, 0, 0, 2.4, .3); disc(T, null, 'pad_glow', 'glowPad', 0, .3, 0, 1.8, .05); sparkle(T, 'glowPad', 0, .9, 0, .5); });
add('Obby', 'Checkpoint Pad', PAD, (T) => { disc(T, null, 'pad', 'base', 0, 0, 0, 2.0, .3); disc(T, null, 'pad_glow', 'glowCheck', 0, .3, 0, 1.5, .05); T.b(null, 'pole', 'pole', .08, 1.6, .08, .8, 1.1, 0); T.b(null, 'flag', 'glowCheck', .6, .4, .04, 1.1, 1.65, 0); });
add('Obby', 'Finish Pad', PAD, (T) => { disc(T, null, 'pad', 'base', 0, 0, 0, 2.4, .3); disc(T, null, 'pad_glow', 'glowFinish', 0, .3, 0, 1.8, .05); for (const s of T.LR) T.b(null, 'post', 'pole', .14, 2.4, .14, s * 1.1, 1.5, 0); T.b(null, 'banner', 'flag', 2.3, .5, .06, 0, 2.5, 0); for (let i = 0; i < 6; i++) T.b(null, 'check', 'base', .19, .25, .07, -.95 + i * .38, 2.5 + (i % 2 ? .12 : -.12), 0); });

export const DEFS = finish(300);
