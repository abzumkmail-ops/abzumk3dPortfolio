// 1K Map Builder · 03 Rocks & Cliffs (ids 0201-0300)
import { stack, blob, crystal, PI, collector } from './shapes.js';
export const PACK = { title: '1K Map Builder · 03 Rocks', slug: 'mb1k_03_rocks' };
const { add, finish } = collector();

// ---------- stone types ----------
const MATS = {
  'Grey': { rock: '#8d95a8', rock2: '#747c90', rock3: '#a9b0c0' },
  'Basalt': { rock: '#4a4e5e', rock2: '#3a3d4a', rock3: '#5e6276' },
  'Sandstone': { rock: '#e8b47a', rock2: '#d49a5a', rock3: '#f2c896' },
  'Red Rock': { rock: '#c4603a', rock2: '#a84a2a', rock3: '#d8784a' },
  'Mossy': { rock: '#7f8798', rock2: '#666e80', rock3: '#959cad', moss: '#5fc24a', moss2: '#3fa34a' },
  'Snowy': { rock: '#8d95a8', rock2: '#747c90', rock3: '#a9b0c0', snow: '#f4fbff' },
  'Volcanic': { rock: '#3a3240', rock2: '#2b2430', rock3: '#4a4050', glowLava: '#ff4a0f' },
  'Marble': { rock: '#eceef4', rock2: '#aab0c4', rock3: '#ffffff' },
  'Ice': { rock: '#8fd8ff', rock2: '#6fc0ee', rock3: '#e8faff' },
};

// every rock body box is recorded so the mossy / snowy / volcanic / marble / ice finish can be laid on top
function rocks(T, mod) {
  const boxes = [];
  const rk = (k, w, h, d, x, y, z, ry = 0, cap = true) => { T.b(null, 'rock', k, w, h, d, x, y, z, 0, ry, 0); if (cap) boxes.push({ w, h, d, x, y, z, ry }); };
  // irregular lump: offset lower body, two crossing side slabs, small tilted cap
  const lump = (k, x, y, z, W, H, D) => {
    rk(k, W * .82, H * .7, D * .8, x, y - H * .15, z, .12);
    T.b(null, 'rock', k, W, H * .5, D * .62, x + W * .02, y - H * .2, z + D * .05, 0, -.1, 0);
    T.b(null, 'rock', k, W * .62, H * .45, D, x - W * .08, y - H * .225, z, 0, .2, 0);
    rk(k === 'rock' ? 'rock3' : 'rock', W * .58, H * .32, D * .56, x + W * .07, y + H * .34, z - D * .05, .32);
  };
  const done = () => {
    for (const a of boxes) {
      const top = a.h / 2, g = T.g(null, 'detail', a.x, a.y, a.z, 0, a.ry, 0);
      const covered = boxes.some((b) => b !== a && b.y - b.h / 2 < a.y + top + .02 && b.y + b.h / 2 > a.y + top - .02 && Math.abs(b.x - a.x) < b.w / 2 && Math.abs(b.z - a.z) < b.d / 2);
      if (!covered) {
        if (mod === 'Mossy') { T.b(g, 'moss', 'moss', a.w * .75, .06, a.d * .75, 0, top + .03, 0); if (a.h > .4) T.b(g, 'moss_drip', 'moss2', .2, .18, .06, a.w * .2, top - .08, a.d / 2 + .02); }
        if (mod === 'Snowy') { T.b(g, 'snow', 'snow', a.w * .84, .09, a.d * .84, 0, top + .045, 0); if (a.h > .4) T.b(g, 'snow_drip', 'snow', .24, .14, .06, -a.w * .2, top - .05, a.d / 2 + .02); }
        if (mod === 'Volcanic') T.b(g, 'lava_vent', 'glowLava', a.w * .3, .02, .07, a.w * .05, top + .006, 0, 0, .5, 0);
      }
      if (a.h > .28) {
        if (mod === 'Volcanic') { T.b(g, 'lava_crack', 'glowLava', .06, a.h * .62, .03, a.w * .18, -a.h * .05, a.d / 2 + .01, 0, 0, .25); T.b(g, 'lava_crack', 'glowLava', .03, a.h * .45, .06, a.w / 2 + .01, a.h * .05, -a.d * .1, .2, 0, 0); }
        if (mod === 'Marble') { T.b(g, 'vein', 'rock2', .04, a.h * .75, .02, -a.w * .15, 0, a.d / 2 + .008, 0, 0, .45); T.b(g, 'vein', 'rock2', .02, a.h * .5, .04, a.w / 2 + .008, -a.h * .1, a.d * .15, -.5, 0, 0); }
        if (mod === 'Ice') { T.b(g, 'ice_shine', 'rock3', .07, a.h * .6, .02, -a.w * .25, a.h * .05, a.d / 2 + .008, 0, 0, .3); T.b(g, 'ice_shine', 'rock3', .04, a.h * .4, .02, -a.w * .12, a.h * .1, a.d / 2 + .008, 0, 0, .3); }
      }
    }
  };
  return { rk, lump, done };
}

const FORMS = {
  Pebbles: (T, R) => [[0, 0, .36, .22, .3, 'rock'], [.38, .15, .24, .16, .22, 'rock3'], [-.32, .2, .28, .18, .24, 'rock2'], [.1, -.35, .2, .14, .2, 'rock3'], [-.25, -.3, .16, .12, .18, 'rock']].forEach(([x, z, w, h, d, k], i) => R.rk(k, w, h, d, x, h / 2, z, i * .7)),
  'Small Rock': (T, R) => { R.lump('rock', 0, .25, 0, .8, .5, .66); R.rk('rock2', .45, .16, .4, .08, .58, -.02); },
  Boulder: (T, R) => { R.lump('rock', 0, .5, 0, 1.6, 1.0, 1.35); R.rk('rock2', .9, .3, .75, -.1, 1.15, .05); R.rk('rock2', .55, .5, .55, .72, .25, .35); },
  'Big Boulder': (T, R) => { R.lump('rock', 0, .8, 0, 2.6, 1.6, 2.2); R.rk('rock2', 1.5, .5, 1.2, -.15, 1.85, .1); R.rk('rock3', .8, .3, .7, .1, 2.25, 0); R.rk('rock2', .9, .8, .8, 1.2, .4, .6); },
  'Flat Slab': (T, R) => { R.rk('rock', 2.0, .3, 1.5, 0, .15, 0, 0, false); R.rk('rock2', 1.4, .2, 1.0, .1, .4, -.05); R.rk('rock3', .5, .15, .4, -.7, .375, .45); },
  Pillar: (T, R) => { let y = 0; for (const [w, h, dx, k] of [[1.0, .7, 0, 'rock'], [.8, .8, .06, 'rock2'], [.85, .7, -.06, 'rock'], [.6, .5, .04, 'rock3']]) { R.rk(k, w, h, w * .9, dx, y + h / 2, 0, 0, false); y += h; } R.rk('rock2', .4, .2, .36, .04, y + .1, 0); },
  Cluster: (T, R) => { R.lump('rock', -.3, .45, 0, 1.2, .9, 1.0); R.lump('rock2', .6, .3, .3, .8, .6, .7); R.lump('rock3', .2, .22, -.6, .6, .44, .5); },
  'Cliff Chunk': (T, R) => { let y = 0; for (const [w, h, d, dx, dz, k] of [[3.2, .8, 1.6, 0, 0, 'rock2'], [2.9, .9, 1.4, .1, -.05, 'rock'], [2.5, .7, 1.2, -.15, -.1, 'rock'], [1.8, .5, .9, .1, -.15, 'rock3']]) { R.rk(k, w, h, d, dx, y + h / 2, dz); y += h; } R.rk('rock3', .6, .3, .4, -1.1, .95, .65); },
  'Stepping Stones': (T, R) => { for (let i = 0; i < 5; i++) R.rk(i % 2 ? 'rock3' : 'rock', .5 + (i % 2) * .1, .12, .45, (i % 2 ? .2 : -.2), .06, -1.2 + i * .6, i * .5); },
  Spire: (T, R) => { let y = 0; for (const [w, h, k] of [[1.1, .8, 'rock2'], [.85, .9, 'rock'], [.65, .9, 'rock'], [.45, .7, 'rock3']]) { R.rk(k, w, h, w, (y ? .05 : 0), y + h / 2, 0, 0, false); y += h; } T.spike(null, 'tip', 'rock3', .22, .5, .05, y, 0); },
};
for (const [mat, pal] of Object.entries(MATS)) for (const [form, fn] of Object.entries(FORMS)) {
  add(mat, `${mat} ${form}`, pal, (T) => { const R = rocks(T, mat); fn(T, R); R.done(); }, form === 'Stepping Stones' ? { view2: { yaw: .1, pitch: .5 } } : {});
}

// ===== Specials (10) =====
const GREY = MATS.Grey;
function oreNode(T, ore = 'ore', ore2 = 'ore2') {
  blob(T, null, 'rock', 'rock', 0, .5, 0, 1.6, 1.0, 1.35);
  T.b(null, 'rock_top', 'rock2', .9, .3, .75, -.1, 1.1, .05); T.b(null, 'rock_chunk', 'rock2', .55, .5, .55, .72, .25, .35);
  [[-.25, .42, .675, .24], [.25, .2, .675, .18], [.8, .45, -.15, .24], [-.8, .3, .2, .2], [0, .5, -.675, .22], [.45, 1, .3, .2], [-.4, 1, -.35, .18], [-.12, 1.25, .1, .18], [.98, .3, .35, .16]]
    .forEach(([x, y, z, s], i) => T.b(null, 'ore', i % 3 === 2 ? ore2 : ore, s, s, s, x, y, z));
  T.b(null, 'ore_nugget', ore, .17, .17, .17, .55, .085, 1.0, 0, .4, 0);
}
for (const [name, o, o2] of [['Coal Ore', '#26262e', '#3a3a46'], ['Iron Ore', '#e6b08a', '#c98a64'], ['Copper Ore', '#ff8a3d', '#3fd6b0'], ['Gold Ore', '#ffcc1f', '#ffe680'], ['Diamond Ore', '#5ff0ff', '#c2fbff'], ['Emerald Ore', '#2fd86a', '#a8ffc6']]) {
  add('Ore', name, { ...GREY, ore: o, ore2: o2 }, (T) => oreNode(T));
}
add('Special', 'Rock Arch', { ...GREY }, (T) => {
  for (const s of T.LR) stack(T, null, 'pillar', 'rock', s * 1.05, 0, 0, [[1.0, .6, .9], [.8, .7, .75, s * .05], [.9, .55, .8, -s * .05, 0, 'rock2']]);
  T.b(null, 'arch', 'rock3', 3.1, .55, .9, 0, 2.12, 0); T.b(null, 'arch', 'rock', 2.0, .3, .65, -.1, 2.55, 0);
}, { view: { yaw: .6, pitch: .2 } });
add('Special', 'Cave Entrance', { ...GREY, dark: '#141824', moss: '#5fc24a' }, (T) => {
  stack(T, null, 'cave', 'rock2', 0, 0, -.3, [[4.0, 1.2, 2.4], [3.6, 1.0, 2.2, 0, 0, 'rock'], [2.8, .8, 1.8, .1, 0, 'rock'], [1.8, .5, 1.2, -.1, 0, 'rock3']]);
  T.b(null, 'cave_mouth', 'dark', 1.6, 1.8, .1, 0, .9, .92);
  for (const s of T.LR) T.b(null, 'cave_frame', 'rock3', .5, 2.0, .5, s * 1.0, 1.0, .85);
  T.b(null, 'cave_lintel', 'rock3', 2.5, .5, .55, 0, 2.1, .85);
  T.b(null, 'moss', 'moss', 2.0, .06, .5, 0, 2.38, .85);
}, { view: { yaw: .5, pitch: .2 } });
add('Special', 'Mesa', { sand1: '#e8945a', sand2: '#d4773f', sand3: '#f2b47a', rock: '#c46a3a' }, (T) => {
  stack(T, null, 'mesa', 'sand1', 0, 0, 0, [[3.4, .6, 2.6], [3.1, .5, 2.4, .05, 0, 'sand2'], [2.9, .8, 2.2, -.05, .05, 'sand3'], [2.8, .5, 2.1, .05, 0, 'sand2'], [2.9, .25, 2.2, 0, 0, 'sand1']]);
  T.b(null, 'boulder', 'rock', .6, .5, .55, 1.8, .25, .9);
});
add('Special', 'Geode Rock', { ...GREY, crystal: '#b07bff', tip: '#e2ccff', inner: '#5b3f8a' }, (T) => {
  blob(T, null, 'rock', 'rock', 0, .6, 0, 1.6, 1.2, 1.4);
  T.b(null, 'geode_inside', 'inner', 1.0, .8, .06, 0, .65, .72);
  for (const [x, y, h, rz] of [[-.25, .35, .4, .4], [0, .35, .5, 0], [.25, .35, .35, -.4], [-.1, .7, .3, .3], [.2, .7, .25, -.2]]) crystal(T, null, 'crystal', 'tip', .14, h, x, y, .72, PI / 2 - .3, rz);
}, { view: { yaw: .5, pitch: .2 } });

export const DEFS = finish(200);
