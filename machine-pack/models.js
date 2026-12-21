// Machine Pack: 20 stud-style game machines (fuse, gold, rainbow...). Front = +Z, Y up, rests on Y = 0.
// Designed in real metres (scale 1): one stud tile = 0.165 m on every model.
export const PACK = { title: 'Machine Pack', slug: 'machine' };

const SQ = Math.SQRT2, PI = Math.PI;

// ---------- pixel symbols (rows top to bottom, '#' = pixel) ----------
const G = {
  plus: ['  #  ', '  #  ', '#####', '  #  ', '  #  '],
  coin: [' ### ', '# # #', '# #  ', ' ### ', '  # #', '# # #', ' ### '],
  gem: [' ### ', '#####', ' ### ', '  #  '],
  star: ['  #  ', '#####', ' ### ', ' # # ', '#   #'],
  up: ['  #  ', ' ### ', '#####', '  #  ', '  #  '],
  bolt: ['  ## ', ' ##  ', '#####', '  ## ', ' ##  '],
  egg: ['  #  ', ' ### ', ' ### ', '#####', ' ### '],
  hammer: ['#### ', '#####', '  #  ', '  #  ', '  #  '],
  loop: ['  ## ', ' ####', '#  ##', '#    ', ' ### '],
  clone: ['###  ', '# ###', '### #', '  # #', '  ###'],
  seven: ['#####', '   # ', '  #  ', ' #   ', ' #   '],
  ring: ['#####', '#   #', '# # #', '#   #', '#####'],
  flask: [' ### ', '  #  ', ' ### ', '#####', '#####'],
  heart: ['## ##', '#####', '#####', ' ### ', '  #  '],
  spark: ['  #  ', '  #  ', '## ##', '  #  ', '  #  '],
  fire: ['  #  ', ' ##  ', ' ### ', '#####', ' ### '],
  clock: [' ### ', '# # #', '# ###', '#   #', ' ### '],
};

// ---------- helpers ----------
function stack(T, par, name, key, x, y, z, layers) {
  for (const [w, h, d, dx = 0, dz = 0, k] of layers) { T.b(par, name, k || key, w, h, d, x + dx, y + h / 2, z + dz); y += h; }
  return y;
}
// symbol on a front face at z (faces +Z), centred at (cx, cy), pixel size px; horizontal runs merged into one box
function glyph(T, par, key, rows, cx, cy, z, px, depth = .05) {
  const H = rows.length, W = rows[0].length;
  rows.forEach((r, j) => {
    for (let i = 0; i < W;) {
      if (r[i] !== '#') { i++; continue; }
      let k = i; while (k < W && r[k] === '#') k++;
      T.b(par, 'symbol', key, (k - i) * px, px, depth, cx + ((i + k) / 2 - W / 2) * px, cy + (H / 2 - j - .5) * px, z + .005);
      i = k;
    }
  });
}
// two-step plinth, returns its top y
function base(T, w, d) { T.b(null, 'base', 'baseT', w, .2, d, 0, .1, 0); T.b(null, 'base', 'base', w - .2, .2, d - .2, 0, .3, 0); return .4; }
// cabinet with proud corner posts and a cap slab, returns top y
function cab(T, x, y, z, w, h, d, body = 'body', trim = 'trim') {
  T.b(null, 'cabinet', body, w, h, d, x, y + h / 2, z);
  for (const a of T.LR) for (const b of T.LR) T.b(null, 'cabinet_post', trim, .2, h - .04, .2, x + a * (w / 2 - .08), y + h / 2, z + b * (d / 2 - .08));
  T.b(null, 'cabinet_cap', trim, w + .12, .16, d + .12, x, y + h + .08, z);
  return y + h + .16;
}
// screen in a frame on a +Z face at zf; returns the screen's front z
function screen(T, x, y, zf, w, h, frame = 'trim', scr = 'glowScreen') {
  T.b(null, 'screen_frame', frame, w + .12, h + .12, .06, x, y, zf);
  T.b(null, 'screen', scr, w, h, .06, x, y, zf + .02);
  return zf + .05;
}
// glass column (octagon from 2 crossed boxes) with caps, returns top y
function chamber(T, x, y, z, r, h, glass, cap = 'trim', knob = true) {
  T.b(null, 'chamber_cap', cap, r + .2, .2, r + .2, x, y + .1, z);
  T.b(null, 'chamber', glass, r, h, r * .7, x, y + .2 + h / 2, z);
  T.b(null, 'chamber', glass, r * .7, h, r, x, y + .2 + h / 2, z);
  T.b(null, 'chamber_cap', cap, r + .2, .2, r + .2, x, y + .3 + h, z);
  if (knob) T.b(null, 'chamber_knob', cap, r * .5, .12, r * .5, x, y + .46 + h, z);
  return y + .4 + h + (knob ? .12 : 0);
}
// axis-aligned pipe through points
function pipe(T, key, pts, s = .16) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], d = [0, 1, 2].map((k) => Math.abs(b[k] - a[k]) + s), c = [0, 1, 2].map((k) => (a[k] + b[k]) / 2);
    T.b(null, 'pipe', key, d[0], d[1], d[2], ...c);
  }
}
// sign board on a post-less frame, symbol on the front
function sign(T, x, y, z, w, h, rows, { board = 'sign', rim = 'trim', sym = 'glowSym' } = {}) {
  T.b(null, 'sign_rim', rim, w + .12, h + .12, .12, x, y, z);
  T.b(null, 'sign', board, w, h, .16, x, y, z);
  const px = Math.min(w / rows[0].length, h / rows.length) * .8;
  glyph(T, null, sym, rows, x, y, z + .08, px);
}
// row of buttons on a +Z face
function buttons(T, x, y, zf, keys, s = .14) {
  keys.forEach((k, i) => T.b(null, 'button', k, s, s, .08, x + (i - (keys.length - 1) / 2) * (s + .08), y, zf + .02));
}
// pull lever on the +X side of a box face at xf
function lever(T, xf, y, z, knob = 'knob') {
  T.b(null, 'lever_mount', 'trim', .1, .3, .3, xf + .03, y, z);
  const g = T.g(null, 'lever', xf + .1, y, z, -.5, 0, 0);
  T.b(g, 'lever', 'steel', .08, .7, .08, 0, .35, 0);
  T.b(g, 'lever_knob', knob, .2, .2, .2, 0, .75, 0);
}
// loose gem: pavilion pyramid + girdle + crown + table, base at y
function gem(T, x, y, z, R, P, k = 'gem', k2 = 'gemTop', k3 = 'gemTable') {
  T.spike(null, 'gem', k, R / SQ, P, x, y + P, z, [0, -1, 0]);
  T.b(null, 'gem', k, R, .08, R, x, y + P + .04, z);
  T.b(null, 'gem', k2, R * .8, .14, R * .8, x, y + P + .15, z);
  T.b(null, 'gem', k3, R * .5, .05, R * .5, x, y + P + .245, z);
}
// crystal shaft + tip
function crystal(T, key, tip, w, h, x, y, z, rx = 0, rz = 0) {
  const g = T.g(null, 'crystal', x, y, z, rx, 0, rz);
  T.b(g, 'crystal', key, w, h, w, 0, h / 2, 0);
  T.spike(g, 'crystal_tip', tip, w / SQ, w * .95, 0, h, 0);
}
// square ring of 4 bars in the XZ plane (or XY with vertical=true)
function ring(T, key, x, y, z, W, t, vertical = false) {
  for (const s of T.LR) {
    if (vertical) { T.b(null, 'ring', key, W, t, t, x, y + s * (W - t) / 2, z); T.b(null, 'ring', key, t, W - 2 * t, t, x + s * (W - t) / 2, y, z); }
    else { T.b(null, 'ring', key, W, t, t, x, y, z + s * (W - t) / 2); T.b(null, 'ring', key, t, t, W - 2 * t, x + s * (W - t) / 2, y, z); }
  }
}
// 4-point star / sparkle facing +Z
function sparkle(T, key, x, y, z, s) {
  T.b(null, 'sparkle', key, s * .3, s, s * .3, x, y, z); T.b(null, 'sparkle', key, s, s * .3, s * .3, x, y, z);
}

const BASE = { base: '#3a3d4a', baseT: '#2b2d38', steel: '#aab3c4', knob: '#ff3b4a', flatSym: '#ffffff' };
const D = (id, name, group, pal, build, extra = {}) => ({ id, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name, group, scale: 1, merge: true, pal: { ...BASE, ...pal }, build, ...extra });

export const DEFS = [
  // 1 ---------------------------------------------------------------
  D(1, 'Fuse Machine', 'Upgrade', { body: '#7a4dff', trim: '#4a2aa8', glowL: '#ff1a9e', glowR: '#0a7cff', glowCore: '#8a1fff', pipe: '#aab3c4', sign: '#2b2370', glowSym: '#ffe14a', glowScreen: '#7ff6ff' }, (T) => {
    const y = base(T, 3.4, 1.8);
    for (const [s, k] of [[-1, 'glowL'], [1, 'glowR']]) {
      const top = chamber(T, s * 1.15, y, 0, .6, 1.2, k);
      pipe(T, 'pipe', [[s * 1.15, top - .06, 0], [s * 1.15, 2.45, 0], [s * .5, 2.45, 0]]);
    }
    const t = cab(T, 0, y, 0, 1.3, 1.0, 1.2);
    screen(T, 0, y + .55, .6, .8, .45);
    glyph(T, null, 'glowSym', G.plus, 0, y + .55, .65, .07);
    const ct = chamber(T, 0, t, 0, .8, 1.1, 'glowCore');
    T.b(null, 'sign_post', 'trim', .14, .3, .14, 0, ct + .15, 0);
    sign(T, 0, ct + .62, 0, 1.2, .6, G.plus);
  }),
  // 2 ---------------------------------------------------------------
  D(2, 'Gold Machine', 'Upgrade', { body: '#ffc21f', trim: '#d98a12', glowGold: '#ff9d00', coin: '#ffd23a', coin2: '#e8a512', sign: '#8a4f0e', glowSym: '#fff2a6', glowScreen: '#fff2a6', flatSym: '#b86e0a' }, (T) => {
    const y = base(T, 3.2, 1.9);
    const t = cab(T, 0, y, 0, 1.9, 1.3, 1.3);
    screen(T, 0, y + .7, .65, .9, .7);
    glyph(T, null, 'flatSym', G.coin, 0, y + .7, .7, .08);
    const ct = chamber(T, 0, t, 0, 1.0, .9, 'glowGold', 'trim', false);
    // big standing coin on top
    T.b(null, 'coin_big', 'coin', .8, .55, .14, 0, ct + .42, 0); T.b(null, 'coin_big', 'coin', .55, .8, .14, 0, ct + .42, 0);
    glyph(T, null, 'flatSym', G.coin, 0, ct + .42, .07, .07, .04);
    // coin stacks and gold bars on the plinth
    for (const s of T.LR) {
      for (let i = 0; i < 4; i++) T.b(null, 'coin_stack', i % 2 ? 'coin2' : 'coin', .32, .08, .32, s * 1.3, y + .04 + i * .08, .45 - (i % 2) * .01);
      T.b(null, 'gold_bar', 'coin2', .42, .14, .22, s * 1.25, y + .07, -.35); T.b(null, 'gold_bar', 'coin', .3, .08, .14, s * 1.25, y + .18, -.35);
    }
  }),
  // 3 ---------------------------------------------------------------
  D(3, 'Rainbow Machine', 'Upgrade', { body: '#f4f6ff', trim: '#3fa9ff', red: '#ff3b4a', orange: '#ff8a1f', yellow: '#ffd426', green: '#5fd65a', blue: '#3fa9ff', violet: '#b07bff', cloud: '#ffffff', glowRain: '#ff2f9a', glowScreen: '#bde8ff', glowSym: '#ff4ad8' }, (T) => {
    const y = base(T, 3.4, 1.8);
    const t = cab(T, 0, y, 0, 1.8, 1.1, 1.2);
    screen(T, 0, y + .58, .6, .8, .55);
    glyph(T, null, 'glowSym', G.heart, 0, y + .58, .65, .08);
    const ct = chamber(T, 0, t, 0, .7, .7, 'glowRain', 'trim', false);
    // nested rainbow arch behind the chamber
    ['red', 'orange', 'yellow', 'green', 'blue', 'violet'].forEach((k, i) => {
      const W = 3.0 - i * .32, H = 2.1 - i * .16, th = .16;
      for (const s of T.LR) T.b(null, 'rainbow', k, th, H, .2, s * (W / 2 - th / 2), t + H / 2 - .4, -.45);
      T.b(null, 'rainbow', k, W, th, .2, 0, t + H - .4 - th / 2, -.45);
    });
    for (const s of T.LR) { T.b(null, 'cloud', 'cloud', .7, .35, .5, s * 1.3, y + .175, -.45); T.b(null, 'cloud', 'cloud', .45, .25, .4, s * 1.3, y + .47, -.45); }
    void ct;
  }, { view: { yaw: .75, pitch: .2 } }),
  // 4 ---------------------------------------------------------------
  D(4, 'Diamond Machine', 'Upgrade', { body: '#3fd0ff', trim: '#1f7ad6', gem: '#5fe3ff', gemTop: '#bdf7ff', gemTable: '#ffffff', crystal: '#7ff0ff', glowTip: '#e0fdff', glowScreen: '#e0fdff', flatSym: '#1f7ad6' }, (T) => {
    const y = base(T, 2.8, 2.0);
    const t = cab(T, 0, y, 0, 1.8, 1.2, 1.4);
    screen(T, 0, y + .62, .7, .8, .6);
    glyph(T, null, 'flatSym', G.gem, 0, y + .62, .75, .1);
    const p = stack(T, null, 'pedestal', 'trim', 0, t, 0, [[.8, .12, .8], [.5, .2, .5, 0, 0, 'body']]);
    gem(T, 0, p - .02, 0, 1.0, .7);
    for (const a of T.LR) for (const b of T.LR) crystal(T, 'crystal', 'glowTip', .2, .4, a * 1.15, y, b * .75, b * .3, -a * .3);
  }),
  // 5 ---------------------------------------------------------------
  D(5, 'Shiny Machine', 'Upgrade', { body: '#e8ecf6', trim: '#b07bff', glowShine: '#ffc400', glowStar: '#ffe14a', glowScreen: '#fff6c8', sign: '#5b3fbf', glowSym: '#fff38a' }, (T) => {
    const y = base(T, 2.8, 1.8);
    const t = cab(T, 0, y, 0, 1.8, 1.2, 1.2);
    screen(T, 0, y + .62, .6, .9, .55);
    glyph(T, null, 'trim', G.star, 0, y + .62, .65, .09);
    const ct = chamber(T, 0, t, 0, .9, 1.0, 'glowShine');
    sign(T, 0, ct + .4, 0, .8, .6, G.star);
    for (const [x, yy, s] of [[-1.05, t + .3, .4], [1.1, t + .8, .5], [-.9, t + 1.4, .3], [.95, t - .5, .3]]) sparkle(T, 'glowStar', x, yy, .1, s);
  }),
  // 6 ---------------------------------------------------------------
  D(6, 'Enchant Altar', 'Magic', { stone: '#4a3a6e', stone2: '#3a2b58', trim: '#b07bff', cover: '#7a2a8a', page: '#fff4e0', crystal: '#c06bff', glowTip: '#f0c8ff', glowRune: '#d58bff', wax: '#fff4e0', glowFlame: '#ffb01f' }, (T) => {
    const y = stack(T, null, 'altar', 'stone2', 0, 0, 0, [[2.8, .3, 2.0], [2.4, .5, 1.7, 0, 0, 'stone'], [1.9, .25, 1.4, 0, 0, 'trim']]);
    glyph(T, null, 'glowRune', G.spark, 0, .55, .85, .07); glyph(T, null, 'glowRune', G.star, -.75, .55, .85, .05); glyph(T, null, 'glowRune', G.star, .75, .55, .85, .05);
    T.b(null, 'book_stand', 'stone', .5, .3, .4, 0, y + .15, 0);
    for (const s of T.LR) {
      const g = T.g(null, 'book', 0, y + .32, 0, 0, 0, s * .22);
      T.b(g, 'book_cover', 'cover', .55, .06, .7, s * .29, 0, 0); T.b(g, 'book_page', 'page', .5, .06, .64, s * .28, .05, 0);
    }
    for (const a of T.LR) for (const b of T.LR) {
      const p = stack(T, null, 'pillar', 'stone', a * 1.2, .3, b * .75, [[.3, .5, .3], [.36, .12, .36, 0, 0, 'trim']]);
      crystal(T, 'crystal', 'glowTip', .2, .5 + (a * b > 0 ? .2 : 0), a * 1.2, p, b * .75);
    }
    for (const s of T.LR) { T.b(null, 'candle', 'wax', .1, .22, .1, s * .6, y + .11, .45); T.b(null, 'flame', 'glowFlame', .06, .1, .06, s * .6, y + .27, .45); }
  }, { view: { yaw: .9, pitch: .3 } }),
  // 7 ---------------------------------------------------------------
  D(7, 'Upgrade Machine', 'Upgrade', { body: '#5fd65a', trim: '#2f9e4a', glowScreen: '#1b3a2a', glowBar: '#7cff5a', sign: '#1f6a34', glowSym: '#c8ff3a', b1: '#ff3b4a', b2: '#ffd23a', b3: '#3fa9ff' }, (T) => {
    const y = base(T, 2.6, 1.6);
    const t = cab(T, 0, y, 0, 2.0, 2.0, 1.2);
    const zf = screen(T, 0, y + 1.25, .6, 1.4, .9);
    [.2, .35, .5, .65, .8].forEach((h, i) => T.b(null, 'progress', 'glowBar', .18, h, .04, -.48 + i * .24, y + .85 + h / 2, zf + .01));
    buttons(T, 0, y + .45, .6, ['b1', 'b2', 'b3']);
    lever(T, 1.0, y + 1.0, 0);
    T.b(null, 'sign_post', 'trim', .14, .3, .14, 0, t + .15, 0);
    sign(T, 0, t + .7, 0, .9, .8, G.up);
  }),
  // 8 ---------------------------------------------------------------
  D(8, 'Mutation Machine', 'Lab', { body: '#4a5260', trim: '#2b2d38', glowToxic: '#2fd40a', hazard: '#ffd21f', hazard2: '#2b2d38', pipe: '#8a93a6', sign: '#2b2d38', glowSym: '#7cff3a', glowScreen: '#7cff3a' }, (T) => {
    const y = base(T, 3.2, 2.0);
    // hazard band plinth
    for (let i = 0; i < 8; i++) T.b(null, 'hazard', i % 2 ? 'hazard2' : 'hazard', .34, .2, .06, -1.19 + i * .34, y - .1, .92);
    const top = chamber(T, 0, y, 0, 1.2, 1.7, 'glowToxic', 'body');
    for (const s of T.LR) {
      const tt = chamber(T, s * 1.15, y, -.3, .45, .8, 'glowToxic', 'body', false);
      pipe(T, 'pipe', [[s * 1.15, tt + .05, -.3], [s * 1.15, tt + .4, -.3], [s * .75, tt + .4, -.3]]);
    }
    T.b(null, 'console', 'body', .9, .6, .4, 0, y + .3, .95);
    screen(T, 0, y + .35, 1.15, .6, .3, 'trim', 'glowScreen');
    sign(T, 0, top + .4, 0, .7, .6, G.flask);
  }),
  // 9 ---------------------------------------------------------------
  D(9, 'Egg Incubator', 'Pets', { body: '#ffb3d1', trim: '#ff6fa8', egg: '#fff4e0', spot: '#7fd4ff', glowLamp: '#ffb01f', glowSym: '#ffffff', sign: '#ff6fa8' }, (T) => {
    const y = stack(T, null, 'base', 'trim', 0, 0, 0, [[2.2, .2, 2.2], [1.9, .4, 1.9, 0, 0, 'body'], [1.5, .12, 1.5]]);
    glyph(T, null, 'glowSym', G.egg, 0, .4, .95, .08);
    // egg
    const e = stack(T, null, 'egg', 'egg', 0, y, 0, [[.6, .15, .6], [.8, .35, .8], [.72, .35, .72], [.55, .2, .55], [.32, .12, .32]]);
    for (const [x, yy, z] of [[.4, y + .35, .1], [-.2, y + .55, .36], [.1, y + .82, -.28], [-.36, y + .3, -.2]]) T.b(null, 'egg_spot', 'spot', .14, .14, .14, x, yy, z);
    // frame + heat lamp hood
    for (const a of T.LR) for (const b of T.LR) T.b(null, 'frame_post', 'trim', .14, 1.4, .14, a * .65, y + .7, b * .65);
    const h = stack(T, null, 'hood', 'body', 0, y + 1.4, 0, [[1.5, .2, 1.5, 0, 0, 'trim'], [1.1, .25, 1.1], [.5, .15, .5, 0, 0, 'trim']]);
    T.b(null, 'lamp', 'glowLamp', .6, .06, .6, 0, y + 1.38, 0);
    void e; void h;
  }),
  // 10 --------------------------------------------------------------
  D(10, 'Crafting Bench', 'Workshop', { wood: '#c98f4f', wood2: '#8a5a34', trim: '#5e4e44', steel: '#aab3c4', arm: '#ffb02a', armJ: '#3a3d4a', claw: '#aab3c4', flatSym: '#5e3a1e', gear: '#8a93a6', tool: '#ff6b3d' }, (T) => {
    T.b(null, 'bench_top', 'wood', 2.6, .2, 1.3, 0, 1.0, 0);
    for (const a of T.LR) for (const b of T.LR) T.b(null, 'bench_leg', 'wood2', .2, .9, .2, a * 1.1, .45, b * .5);
    T.b(null, 'bench_shelf', 'wood2', 2.2, .1, .9, 0, .3, 0);
    T.b(null, 'apron', 'wood2', 2.2, .2, .06, 0, .8, .56);
    glyph(T, null, 'flatSym', G.hammer, 0, .8, .6, .03);
    // tools on the bench
    T.b(null, 'hammer', 'wood2', .5, .06, .06, -.6, 1.13, .2, 0, .3, 0); T.b(null, 'hammer_head', 'steel', .1, .1, .22, -.38, 1.15, .13, 0, .3, 0);
    T.b(null, 'block', 'tool', .25, .25, .25, .1, 1.225, .25);
    // robot arm
    const p = stack(T, null, 'arm_base', 'armJ', .85, 1.1, -.35, [[.45, .15, .45], [.3, .3, .3, 0, 0, 'arm']]);
    const g1 = T.g(null, 'arm_upper', .85, p, -.35, 0, 0, .5);
    T.b(g1, 'arm', 'arm', .2, .8, .2, 0, .4, 0); T.b(g1, 'arm_joint', 'armJ', .28, .28, .28, 0, .8, 0);
    const g2 = T.g(g1, 'arm_fore', 0, .8, 0, 0, 0, 1.3);
    T.b(g2, 'arm', 'arm', .18, .7, .18, 0, .35, 0);
    for (const s of T.LR) T.b(g2, 'claw', 'claw', .06, .22, .14, s * .08, .78, 0);
    // gears on the side
    for (const [x, z, r] of [[-1.31, 0, .5], [-1.31, -.35, .3]]) { T.b(null, 'gear', 'gear', .06, r, r * .4, x, 1.5 + r / 2 - .2, z); T.b(null, 'gear', 'gear', .06, r * .4, r, x, 1.5 + r / 2 - .2, z); T.b(null, 'gear', 'gear', .07, r * .7, r * .7, x, 1.5 + r / 2 - .2, z); }
  }),
  // 11 --------------------------------------------------------------
  D(11, 'Recycler', 'Workshop', { body: '#3fbf6a', trim: '#2a8a4a', hole: '#1b1f2a', chute: '#aab3c4', bin: '#3fa9ff', junk1: '#ff8a1f', junk2: '#b07bff', junk3: '#ffd23a', flatSym: '#ffffff', glowScreen: '#c8ffd8' }, (T) => {
    const y = base(T, 2.6, 2.0);
    const t = cab(T, 0, y, -.1, 1.8, 1.3, 1.4);
    glyph(T, null, 'flatSym', G.loop, 0, y + .85, .6, .1);
    // hopper on top
    const h = stack(T, null, 'hopper', 'trim', 0, t, -.1, [[.9, .2, .8], [1.3, .2, 1.2, 0, 0, 'body'], [1.7, .25, 1.5]]);
    T.b(null, 'hopper_hole', 'hole', 1.3, .04, 1.1, 0, h + .01, -.1);
    for (const [x, z, k] of [[-.3, -.2, 'junk1'], [.25, .05, 'junk2'], [.05, -.4, 'junk3']]) T.b(null, 'junk', k, .25, .25, .25, x, h + .1, z, 0, x * 2, 0);
    // output chute + bin
    T.b(null, 'chute_hole', 'hole', .7, .35, .06, 0, y + .35, .61);
    const g = T.g(null, 'chute', 0, y + .2, .6, .35, 0, 0); T.b(g, 'chute', 'chute', .8, .06, .6, 0, 0, .3);
    T.b(null, 'bin', 'bin', .9, .2, .5, 0, .1, 1.25);
    T.b(null, 'cube_out', 'junk3', .22, .22, .22, .15, .31, 1.25);
  }),
  // 12 --------------------------------------------------------------
  D(12, 'Void Machine', 'Magic', { body: '#241d3f', trim: '#7a3dff', glowVoid: '#b04dff', hole: '#0e0b1a', glowOrb: '#a020ff', prong: '#5b3fbf', glowCube: '#7ff6ff' }, (T) => {
    const y = base(T, 2.8, 1.8);
    const t = cab(T, 0, y, 0, 2.1, 1.7, 1.2);
    T.b(null, 'portal_hole', 'hole', 1.2, 1.2, .06, 0, y + .85, .6);
    ring(T, 'glowVoid', 0, y + .85, .63, 1.4, .14, true);
    ring(T, 'glowVoid', 0, y + .85, .64, .7, .08, true);
    for (const a of [-1, 0, 1]) T.spike(null, 'prong', 'prong', .1, .5, a * .35, t, a ? 0 : -.3, [a * .4, 1, a ? 0 : -.3]);
    T.b(null, 'orb', 'glowOrb', .6, .44, .44, 0, t + .75, 0); T.b(null, 'orb', 'glowOrb', .44, .6, .44, 0, t + .75, 0); T.b(null, 'orb', 'glowOrb', .44, .44, .6, 0, t + .75, 0);
    for (const [x, yy, z, s] of [[-1.3, t + .3, .3, .16], [1.3, t + .6, -.2, .2], [1.35, y + .4, .6, .14]]) T.b(null, 'void_cube', 'glowCube', s, s, s, x, yy, z, .6, .6, 0);
  }),
  // 13 --------------------------------------------------------------
  D(13, 'Time Machine', 'Lab', { body: '#c98a4a', trim: '#7a4b2a', brass: '#ffcc5a', face: '#fff4e0', hand: '#2b2d38', glowTime: '#0096ff', pipe: '#ffcc5a', steam: '#e8eef6' }, (T) => {
    const y = base(T, 3.0, 2.0);
    const t = cab(T, 0, y, 0, 2.1, 1.5, 1.3);
    // big clock face (octagon) on the front
    const cy = y + .85, zf = .65;
    T.b(null, 'clock_rim', 'brass', 1.2, .9, .08, 0, cy, zf); T.b(null, 'clock_rim', 'brass', .9, 1.2, .08, 0, cy, zf);
    T.b(null, 'clock_face', 'face', 1.0, .76, .08, 0, cy, zf + .02); T.b(null, 'clock_face', 'face', .76, 1.0, .08, 0, cy, zf + .02);
    T.b(null, 'clock_hand', 'hand', .07, .36, .04, 0, cy + .16, zf + .07); T.b(null, 'clock_hand', 'hand', .28, .07, .04, .12, cy, zf + .075);
    for (const [x, yy] of [[0, .4], [0, -.4], [.4, 0], [-.4, 0]]) T.b(null, 'clock_tick', 'hand', .08, .08, .04, x, cy + yy, zf + .07);
    // gears on the sides
    for (const s of T.LR) { const x = s * 1.08; T.b(null, 'gear', 'brass', .06, .7, .3, x, y + .9, 0); T.b(null, 'gear', 'brass', .06, .3, .7, x, y + .9, 0); T.b(null, 'gear', 'brass', .07, .5, .5, x, y + .9, 0); T.b(null, 'gear_hub', 'trim', .08, .16, .16, x, y + .9, 0); }
    const ct = chamber(T, 0, t, 0, .8, .8, 'glowTime', 'brass');
    for (const s of T.LR) { pipe(T, 'pipe', [[s * .8, t, -.4], [s * .8, t + .9, -.4]], .14); T.b(null, 'steam', 'steam', .2, .2, .2, s * .8, t + 1.05, -.4); T.b(null, 'steam', 'steam', .14, .14, .14, s * .85, t + 1.25, -.38); }
    void ct;
  }),
  // 14 --------------------------------------------------------------
  D(14, 'Cloning Machine', 'Lab', { body: '#e8ecf6', trim: '#3fa9ff', glowClone: '#00c2d9', dish: '#aab3c4', glowScreen: '#1b2a3a', glowSym: '#7ff6ff', pod: '#c8d0de' }, (T) => {
    const y = base(T, 3.6, 1.8);
    for (const s of T.LR) {
      const top = chamber(T, s * 1.2, y, 0, .85, 1.7, 'glowClone', 'trim', false);
      stack(T, null, 'pod_dome', 'pod', s * 1.2, top, 0, [[.8, .15, .8], [.5, .15, .5], [.2, .1, .2, 0, 0, 'trim']]);
      for (const a of T.LR) T.b(null, 'pod_rail', 'pod', .08, 1.7, .08, s * 1.2 + a * .38, y + 1.05, .38);
    }
    const t = cab(T, 0, y, 0, 1.2, 1.2, 1.0);
    const zf = screen(T, 0, y + .7, .5, .8, .5);
    glyph(T, null, 'glowSym', G.clone, 0, y + .7, zf, .07);
    pipe(T, 'trim', [[-.8, y + 1.0, 0], [-.6, y + 1.0, 0]]); pipe(T, 'trim', [[.6, y + 1.0, 0], [.8, y + 1.0, 0]]);
    // dish antenna
    T.b(null, 'mast', 'dish', .12, .4, .12, 0, t + .2, 0);
    const d = T.g(null, 'dish', 0, t + .45, 0, -.5, 0, 0);
    T.b(d, 'dish', 'dish', .7, .06, .5, 0, 0, 0); T.b(d, 'dish', 'dish', .5, .06, .7, 0, 0, 0); T.b(d, 'dish_tip', 'trim', .08, .3, .08, 0, .15, 0);
  }),
  // 15 --------------------------------------------------------------
  D(15, 'Slot Machine', 'Luck', { body: '#e8452c', trim: '#ffcb1f', reel: '#ffffff', glowScreen: '#1b1730', flatR: '#e8452c', flatS: '#ffb01f', flatC: '#3fa9ff', glowBulb: '#fff07a', glowBulb2: '#ff6fb0', tray: '#aab3c4', knob: '#ff3b4a' }, (T) => {
    const y = base(T, 2.2, 1.6);
    const t = cab(T, 0, y, 0, 1.8, 2.3, 1.2);
    const zf = screen(T, 0, y + 1.45, .6, 1.4, .7);
    [['flatR', G.seven], ['flatS', G.star], ['flatC', G.gem]].forEach(([k, g], i) => { const x = (i - 1) * .44; T.b(null, 'reel', 'reel', .38, .6, .04, x, y + 1.45, zf + .0); glyph(T, null, k, g, x, y + 1.45, zf + .02, .06, .04); });
    T.b(null, 'coin_tray', 'tray', 1.1, .18, .3, 0, y + .35, .72); T.b(null, 'coin_slot', 'trim', .3, .08, .06, .5, y + .9, .61);
    buttons(T, -.2, y + .85, .6, ['knob', 'trim', 'knob']);
    lever(T, .9, y + 1.3, 0);
    // light bar
    T.b(null, 'topper', 'body', 1.6, .5, .9, 0, t + .25, 0);
    for (let i = 0; i < 6; i++) T.b(null, 'bulb', i % 2 ? 'glowBulb2' : 'glowBulb', .14, .14, .1, -.6 + i * .24, t + .25, .47);
    glyph(T, null, 'trim', G.seven, 0, t + .75, .05, .06);
    T.b(null, 'seven_back', 'body', .44, .44, .1, 0, t + .75, 0);
  }),
  // 16 --------------------------------------------------------------
  D(16, 'Gacha Machine', 'Luck', { body: '#ff3b5c', trim: '#ffffff', glass: '#d8f2ff', c1: '#ffd23a', c2: '#3fa9ff', c3: '#5fd65a', c4: '#b07bff', c5: '#ff8a1f', hole: '#1b1730', steel: '#aab3c4' }, (T) => {
    const t = stack(T, null, 'stand', 'body', 0, 0, 0, [[1.5, .2, 1.5, 0, 0, 'trim'], [1.3, 1.0, 1.3], [1.5, .14, 1.5, 0, 0, 'trim']]);
    T.b(null, 'dispense', 'hole', .4, .35, .06, 0, .45, .65); T.b(null, 'flap', 'steel', .44, .06, .2, 0, .3, .72);
    // crank
    T.b(null, 'crank_plate', 'steel', .4, .4, .06, 0, .95, .66); T.b(null, 'crank', 'trim', .5, .1, .1, 0, .95, .72); T.b(null, 'crank_knob', 'body', .12, .12, .14, .22, .95, .8);
    // glass globe
    const g = t + .75;
    T.b(null, 'globe', 'glass', 1.3, 1.0, 1.0, 0, g, 0); T.b(null, 'globe', 'glass', 1.0, 1.0, 1.3, 0, g, 0); T.b(null, 'globe', 'glass', 1.0, 1.3, 1.0, 0, g, 0);
    const ks = ['c1', 'c2', 'c3', 'c4', 'c5'];
    let n = 0;
    for (const [x, yy, z] of [[.66, -.2, .1], [.66, .2, -.25], [-.66, 0, .2], [-.66, -.25, -.2], [.2, -.2, .66], [-.25, .15, .66], [.15, .25, -.66], [-.2, -.2, -.66], [.3, .66, .1], [-.2, .66, -.2], [.32, .1, .5], [-.4, -.1, .5]]) T.b(null, 'capsule', ks[n++ % 5], .2, .2, .2, x, g + yy, z);
    stack(T, null, 'lid', 'body', 0, g + .65, 0, [[.7, .12, .7], [.3, .12, .3, 0, 0, 'trim']]);
  }),
  // 17 --------------------------------------------------------------
  D(17, 'Smelter Forge', 'Workshop', { stone: '#7a7f92', stone2: '#5e6276', trim: '#3a3d4a', glowFire: '#ff5a1f', glowHot: '#ffb01f', iron: '#3a3d4a', iron2: '#5b5f6e', sign: '#3a3d4a', glowSym: '#ff8a1f' }, (T) => {
    const y = stack(T, null, 'furnace', 'stone2', 0, 0, 0, [[2.4, .3, 1.8], [2.2, 1.5, 1.6, 0, 0, 'stone'], [2.4, .2, 1.8, 0, 0, 'stone2']]);
    T.b(null, 'mouth_frame', 'trim', 1.1, .8, .06, 0, .85, .8);
    T.b(null, 'mouth_fire', 'glowFire', .9, .6, .06, 0, .8, .82); T.b(null, 'mouth_hot', 'glowHot', .5, .25, .06, 0, .63, .84);
    for (const [x, yy] of [[-.7, .5], [.65, 1.3], [-.4, 1.5], [.8, .4]]) T.b(null, 'brick', 'stone2', .34, .16, .06, x, yy, .8);
    const c = stack(T, null, 'chimney', 'stone2', -.5, y, -.3, [[.8, .9, .8, 0, 0, 'stone'], [.66, .6, .66], [.86, .14, .86, 0, 0, 'trim']]);
    T.b(null, 'smoke_glow', 'glowHot', .4, .04, .4, -.5, c + .01, -.3);
    // anvil in front-right
    stack(T, null, 'anvil', 'iron', .75, 0, 1.4, [[.5, .2, .4], [.26, .3, .24, 0, 0, 'iron2'], [.7, .2, .34]]);
    T.b(null, 'hot_ingot', 'glowHot', .3, .08, .14, .75, .74, 1.4);
    sign(T, .6, y + .45, .2, .6, .5, G.fire);
  }, { view: { yaw: .8, pitch: .22 } }),
  // 18 --------------------------------------------------------------
  D(18, 'Potion Brewer', 'Magic', { iron: '#3a3d4a', iron2: '#555a6a', glowBrew: '#e010b8', glowBub: '#ffb3f0', glowFire: '#ff8a1f', wood: '#8a5a34', p1: '#3fd6ff', p2: '#7cff3a', p3: '#ffd23a', cork: '#c98f4f', glass: '#e6f4ff' }, (T) => {
    for (const a of T.LR) for (const b of T.LR) T.b(null, 'cauldron_leg', 'iron', .2, .3, .2, a * .55, .15, b * .55);
    const y = stack(T, null, 'cauldron', 'iron', 0, .25, 0, [[1.3, .2, 1.3], [1.7, .7, 1.7, 0, 0, 'iron2']]);
    for (const k of T.LR) { T.b(null, 'rim', 'iron', 1.9, .16, .2, 0, y + .08, k * .85); T.b(null, 'rim', 'iron', .2, .16, 1.5, k * .85, y + .08, 0); }
    T.b(null, 'brew', 'glowBrew', 1.5, .06, 1.5, 0, y + .03, 0);
    for (const [x, z, s, h] of [[.2, .1, .2, .14], [-.3, -.2, .16, .3], [.05, -.35, .12, .5], [-.1, .3, .14, .12]]) T.b(null, 'bubble', 'glowBub', s, s, s, x, y + h, z);
    T.b(null, 'fire', 'glowFire', .8, .14, .8, 0, .1, 0);
    // potion shelf on the right
    T.b(null, 'shelf_post', 'wood', .12, 1.4, .12, 1.25, .7, -.2);
    T.b(null, 'shelf_post', 'wood', .12, 1.4, .12, 1.95, .7, -.2);
    T.b(null, 'shelf_board', 'wood', .8, .08, .5, 1.6, .7, -.2); T.b(null, 'shelf_board', 'wood', .8, .08, .5, 1.6, 1.36, -.2);
    [['p1', 1.35], ['p2', 1.6], ['p3', 1.85]].forEach(([k, x], i) => {
      const b = i % 2 ? 1.4 : .74;
      stack(T, null, 'potion', k, x, b, -.15, [[.18, .2, .18], [.08, .08, .08, 0, 0, 'glass'], [.1, .05, .1, 0, 0, 'cork']]);
    });
  }, { view: { yaw: .8, pitch: .3 } }),
  // 19 --------------------------------------------------------------
  D(19, 'Teleporter', 'Magic', { base: '#3a3d4a', body: '#5b6bff', trim: '#2b2370', glowPad: '#3ff6ff', glowRing: '#7ff6ff', glowTip: '#b04dff', sign: '#2b2370', glowSym: '#3ff6ff' }, (T) => {
    const y = stack(T, null, 'pad', 'baseT', 0, 0, 0, [[2.6, .2, 2.0], [2.2, .2, 2.2, 0, 0, 'base'], [1.8, .12, 1.8, 0, 0, 'body']]);
    T.b(null, 'pad_glow', 'glowPad', 1.2, .04, 1.2, 0, y + .01, 0);
    ring(T, 'glowPad', 0, y, 0, 1.7, .1);
    for (const [h, w] of [[.6, 1.3], [1.2, 1.1], [1.8, .9]]) ring(T, 'glowRing', 0, y + h, 0, w, .07);
    for (const s of T.LR) {
      const p = stack(T, null, 'pillar', 'body', s * 1.2, .2, -.3, [[.4, .2, .4, 0, 0, 'trim'], [.3, 2.2, .3], [.4, .2, .4, 0, 0, 'trim']]);
      T.spike(null, 'pillar_tip', 'glowTip', .2, .3, s * 1.2, p, -.3);
    }
    T.b(null, 'beam', 'trim', 2.2, .24, .24, 0, 2.5, -.3);
    sign(T, 0, 2.9, -.3, .7, .5, G.spark);
  }),
  // 20 --------------------------------------------------------------
  D(20, 'Vending Machine', 'Luck', { body: '#3f6bff', trim: '#1f3a9a', glass: '#1b2a3a', shelf: '#aab3c4', i1: '#ff3b4a', i2: '#ffd23a', i3: '#5fd65a', i4: '#b07bff', i5: '#ff8a1f', key: '#e8ecf6', hole: '#0e0b1a', glowSign: '#bde8ff', flatSym: '#1f3a9a' }, (T) => {
    const t = cab(T, 0, 0, 0, 1.6, 2.6, 1.1);
    // window with shelves and items
    T.b(null, 'window_frame', 'trim', 1.1, 1.9, .06, -.2, 1.5, .55);
    T.b(null, 'window', 'glass', 1.0, 1.8, .06, -.2, 1.5, .57);
    const ks = ['i1', 'i2', 'i3', 'i4', 'i5'];
    for (let r = 0; r < 4; r++) {
      const yy = .75 + r * .44;
      T.b(null, 'shelf', 'shelf', 1.0, .04, .1, -.2, yy, .62);
      for (let c = 0; c < 3; c++) T.b(null, 'item', ks[(r * 3 + c) % 5], .2, .26, .12, -.5 + c * .3, yy + .15, .64);
    }
    // keypad
    T.b(null, 'keypad', 'trim', .3, .5, .06, .55, 1.6, .55);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) T.b(null, 'key', 'key', .08, .08, .04, .5 + c * .11, 1.46 + r * .13, .59);
    T.b(null, 'coin_slot', 'hole', .14, .04, .04, .55, 1.25, .57);
    T.b(null, 'tray', 'hole', 1.0, .3, .06, -.2, .3, .56);
    // lit sign on top
    T.b(null, 'top_sign', 'glowSign', 1.4, .3, .1, 0, t - .3, .56);
    glyph(T, null, 'flatSym', G.coin, 0, t - .3, .61, .035, .03);
  }),
];
