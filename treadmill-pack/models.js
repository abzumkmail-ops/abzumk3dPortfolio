// Treadmill Pack: 20 stud-style treadmills, level 1 (junk) to level 20 (godly).
// Front (console end) = +Z, the runner faces +Z, Y up, rests on Y = 0. Real metres, scale 1.
// Every treadmill shares one body (1.1 m x 2.6 m deck), so they swap 1:1 in a game. Higher levels add decorations.
export const PACK = { title: 'Treadmill Pack', slug: 'treadmill' };

const SQ = Math.SQRT2;
const W = 1.1, L = 2.6;

// ---------- 3x5 digits ----------
const DIG = {
  0: ['###', '# #', '# #', '# #', '###'], 1: [' # ', '## ', ' # ', ' # ', '###'], 2: ['###', '  #', '###', '#  ', '###'],
  3: ['###', '  #', '###', '  #', '###'], 4: ['# #', '# #', '###', '  #', '  #'], 5: ['###', '#  ', '###', '  #', '###'],
  6: ['###', '#  ', '###', '# #', '###'], 7: ['###', '  #', ' # ', ' # ', ' # '], 8: ['###', '# #', '###', '# #', '###'],
  9: ['###', '# #', '###', '  #', '###'],
};
const num = (n) => { const d = String(n).split('').map((c) => DIG[c]); return d[0].map((_, r) => d.map((g) => g[r]).join(' ')); };

// pixel rows on a face. face '+z' (in par's frame, at depth `at`) or '-x'
function glyph(T, par, key, rows, cu, cv, at, px, face = '+z', depth = .04) {
  const H = rows.length, C = rows[0].length;
  rows.forEach((r, j) => {
    for (let i = 0; i < C;) {
      if (r[i] !== '#') { i++; continue; }
      let k = i; while (k < C && r[k] === '#') k++;
      const u = cu + ((i + k) / 2 - C / 2) * px, v = cv + (H / 2 - j - .5) * px, len = (k - i) * px;
      if (face === '+z') T.b(par, 'level_digit', key, len, px, depth, u, v, at + .005);
      else T.b(par, 'level_digit', key, depth, px, len, at - .005, v, u); // -x face: right = +Z
      i = k;
    }
  });
}
function stack(T, par, name, key, x, y, z, layers) {
  for (const [w, h, d, dx = 0, dz = 0, k] of layers) { T.b(par, name, k || key, w, h, d, x + dx, y + h / 2, z + dz); y += h; }
  return y;
}
function crystal(T, par, key, tip, w, h, x, y, z, rx = 0, rz = 0) {
  const g = T.g(par, 'crystal', x, y, z, rx, 0, rz);
  T.b(g, 'crystal', key, w, h, w, 0, h / 2, 0);
  T.spike(g, 'crystal_tip', tip, w / SQ, w * .95, 0, h, 0);
}
function gem(T, par, x, y, z, R, k = 'gem', k2 = 'gemTop') {
  T.spike(par, 'gem', k, R / SQ, R * .6, x, y + R * .6, z, [0, -1, 0]);
  T.b(par, 'gem', k2, R * .8, R * .25, R * .8, x, y + R * .6 + R * .125, z);
}
function sparkle(T, key, x, y, z, s) { T.b(null, 'sparkle', key, s * .3, s, s * .3, x, y, z); T.b(null, 'sparkle', key, s, s * .3, s * .3, x, y, z); }
// stepped wing on the side s, feathers spreading out and back
function wing(T, s, k1, k2, big = 1) {
  const g = T.g(null, `wing_${s > 0 ? 'R' : 'L'}`, s * .55, 1.25, .75, 0, s * .5, 0);
  [[1.1, .2], [.95, .2], [.75, .18], [.5, .16]].forEach(([len, h], i) => T.b(g, 'wing', i % 2 ? k2 : k1, len * big, h * big, .1, s * len * big / 2, -i * h * big * .95 + .2, -i * .02));
}
function halo(T, key, y, z, w = .7) {
  for (const s of T.LR) { T.b(null, 'halo', key, w, .08, .1, 0, y, z + s * (w - .1) / 2); T.b(null, 'halo', key, .1, .08, w - .2, s * (w - .1) / 2, y, z); }
}
function horn(T, par, key, tip, x, y, z, s) {
  const g = T.g(par, 'horn', x, y, z, 0, 0, -s * .35);
  [[.16, .14], [.12, .14], [.08, .12]].reduce((yy, [w, h], i) => { T.b(g, 'horn', i === 2 ? tip : key, w, h, w, s * i * .03, yy + h / 2, 0); return yy + h; }, 0);
}

// ---------- the shared treadmill body ----------
// P: { lvl, belt, under, grips, cup, fan, tilt, screen }
function treadmill(T, P) {
  const { lvl } = P;
  for (const a of T.LR) for (const b of T.LR) T.b(null, 'foot', 'frame', .18, .1, .18, a * .42, .05, b * 1.12);
  T.b(null, 'deck', 'deck', W, .22, L, 0, .21, 0);
  for (const s of T.LR) T.b(null, 'deck_rail', 'trim', .14, .1, L - .1, s * (W / 2 - .05), .37, -.02);
  T.b(null, 'belt', P.belt || 'belt', W - .28, .06, L - .7, 0, .35, -.2);
  T.b(null, 'motor_hood', 'body', W, .3, .55, 0, .47, L / 2 - .275);
  if (P.under) { T.b(null, 'glow_strip', P.under, W + .06, .04, L + .04, 0, .14, 0); }
  // level plate on the -X side (visible in both icons)
  T.b(null, 'level_plate', 'plate', .04, .2, .5, -W / 2 - .01, .21, -.35);
  glyph(T, null, 'digit', num(lvl), -.35, .21, -W / 2 - .03, .032, '-x');
  // uprights
  const tilt = P.tilt ?? 0;
  for (const s of T.LR) { const u = T.g(null, `upright_${s > 0 ? 'R' : 'L'}`, s * .45, .6, 1.15, -.2, 0, 0); T.b(u, 'upright', 'frame', .12, 1.05, .12, 0, .52, 0); }
  // handles
  for (const s of T.LR) {
    T.b(null, 'handle', 'frame', .1, .1, .62, s * .45, 1.22, .72);
    if (P.grips !== false) T.b(null, 'grip', 'grip', .14, .14, .24, s * .45, 1.22, .5);
  }
  // console, screen faces the runner (-Z) and up
  const c = T.g(null, 'console', 0, 1.66, .94, .5, 0, tilt);
  T.b(c, 'console', 'body', 1.05, .4, .24, 0, 0, 0);
  T.b(c, 'console_trim', 'trim', 1.13, .08, .3, 0, .2, 0);
  T.b(c, 'screen', P.screen || 'glowScreen', .62, .24, .04, 0, .02, -.125);
  for (const s of T.LR) T.b(c, 'console_button', 'trim', .1, .1, .04, s * .41, -.06, -.125);
  // level number on the console front (+Z)
  glyph(T, c, 'digit', num(lvl), 0, 0, .12, .045);
  if (P.cup) T.b(null, 'cup_holder', 'trim', .26, .14, .2, .62, 1.22, .72);
  if (P.fan) { T.b(null, 'fan', 'trim', .34, .34, .06, 0, 1.25, .95); T.b(null, 'fan_blade', 'frame', .26, .06, .04, 0, 1.25, .91); T.b(null, 'fan_blade', 'frame', .06, .26, .04, 0, 1.25, .91); }
  return c;
}

const D = (lvl, name, group, pal, P, extra, more = {}) => ({
  id: lvl, slug: `lvl${String(lvl).padStart(2, '0')}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, name: `Lv ${lvl} ${name}`, group, scale: 1, merge: true,
  pal: { grip: '#2b2d38', belt: '#2b2d38', plate: '#2b2d38', digit: '#ffffff', glowScreen: '#7ff6ff', ...pal },
  build(T) { const c = treadmill(T, { lvl, ...P }); extra && extra(T, c); }, view: { yaw: .9, pitch: .24 }, ...more,
});

export const DEFS = [
  // ===== Junk (1-3) =====
  D(1, 'Cardboard Treadmill', 'Junk', { body: '#c9a06a', trim: '#a87c4a', frame: '#b88d55', deck: '#d4ac74', belt: '#8a7a6a', tape: '#e8e0c8', plate: '#8a6a40', digit: '#fff4e0', glowScreen: '#3a3d4a' },
    { grips: false, tilt: .12 }, (T) => {
      for (const z of [-.6, .3]) T.b(null, 'tape', 'tape', W + .04, .04, .14, 0, .3, z); // tape bands over the deck
      T.b(null, 'tape', 'tape', .14, .32, .04, .2, .47, L / 2 + .01);
      T.b(null, 'flap', 'body', .5, .04, .3, -.25, .64, 1.0, 0, 0, .3);
    }),
  D(2, 'Wooden Treadmill', 'Junk', { body: '#a8743f', trim: '#7a4b2a', frame: '#8a5a34', deck: '#c98f4f', belt: '#6b4225', roller: '#5e3a1e', ring: '#f0c98a', plate: '#5e3a1e', digit: '#f0c98a', glowScreen: '#3a2b20' },
    { grips: false }, (T) => {
      for (const s of T.LR) { T.b(null, 'roller', 'roller', W - .2, .26, .26, 0, .3, s * 1.18); } // log rollers
      for (const z of [-.9, -.3, .3]) T.b(null, 'plank_line', 'trim', .02, .2, .04, -W / 2 - .01, .21, z + .25);
    }),
  D(3, 'Rusty Treadmill', 'Junk', { body: '#8a8f9a', trim: '#6e7380', frame: '#7a7f8a', deck: '#9aa0aa', rust: '#c46a2a', rust2: '#8a4a22', glowScreen: '#2b3a2b' },
    { tilt: -.1 }, (T) => {
      for (const [x, y, z, s] of [[-.56, .26, .4, .16], [-.56, .16, -1.0, .12], [.3, .63, 1.1, .18], [.56, .22, .7, .14], [-.2, .63, 1.2, .1]]) T.b(null, 'rust', s > .13 ? 'rust' : 'rust2', s, s, s, x, y, z);
      T.b(null, 'crack', 'rust2', .3, .03, .03, 0, 1.75, .85, .5, 0, .4);
    }),

  // ===== Basic (4-7) =====
  D(4, 'Basic Treadmill', 'Basic', { body: '#b8bfcc', trim: '#8a93a6', frame: '#9aa2b2', deck: '#5b5f6e' }, {}, null),
  D(5, 'Home Treadmill', 'Basic', { body: '#f2f4f8', trim: '#3fa9ff', frame: '#c8d0de', deck: '#3a3d4a', plate: '#3fa9ff' }, { cup: true }, (T) => {
    for (const s of T.LR) T.b(null, 'stripe', 'trim', .03, .06, 1.6, s * (W / 2 + .005), .25, -.3);
  }),
  D(6, 'Gym Treadmill', 'Basic', { body: '#2b2d38', trim: '#e8452c', frame: '#3a3d4a', deck: '#1b1d26', grip: '#e8452c', plate: '#e8452c', glowScreen: '#ff8a5a' }, { cup: true }, (T) => {
    for (const s of T.LR) T.b(null, 'stripe', 'trim', .03, .06, 1.6, s * (W / 2 + .005), .25, -.3);
  }),
  D(7, 'Sport Treadmill', 'Basic', { body: '#ff8a1f', trim: '#2b2d38', frame: '#3a3d4a', deck: '#2b2d38', stripe: '#ffd23a', plate: '#ff8a1f', glowScreen: '#fff2a6' }, { cup: true, fan: true }, (T) => {
    for (const s of T.LR) { T.b(null, 'stripe', 'stripe', .03, .05, 1.8, s * (W / 2 + .005), .28, -.3); T.b(null, 'stripe', 'body', .03, .05, 1.8, s * (W / 2 + .005), .18, -.3); }
  }),

  // ===== Pro (8-10) =====
  D(8, 'Steel Pro Treadmill', 'Pro', { body: '#d9dee6', trim: '#3f6bff', frame: '#aab3c4', deck: '#4a5260', grip: '#1f3a9a', plate: '#1f3a9a', glowScreen: '#7fd4ff', glowUnder: '#3fa9ff' }, { cup: true, fan: true, under: 'glowUnder' }, (T) => {
    T.b(null, 'speaker', 'trim', .2, .2, .06, -.5, .47, L / 2 + .01); T.b(null, 'speaker', 'trim', .2, .2, .06, .5, .47, L / 2 + .01);
  }),
  D(9, 'Gold Treadmill', 'Pro', { body: '#ffc21f', trim: '#d98a12', frame: '#ffd23a', deck: '#b86e0a', belt: '#5e3a1e', grip: '#8a4f0e', plate: '#8a4f0e', digit: '#ffe680', glowScreen: '#fff2a6', glowUnder: '#ffd84a', coin: '#ffe14a' }, { cup: true, under: 'glowUnder' }, (T, c) => {
    T.b(c, 'coin', 'coin', .24, .24, .06, 0, .38, 0); T.b(c, 'coin', 'trim', .12, .12, .07, 0, .38, 0);
    for (const s of T.LR) T.b(null, 'gold_bar', 'coin', .22, .1, .4, s * .62, .3, 1.15);
  }),
  D(10, 'Diamond Treadmill', 'Pro', { body: '#5fe3ff', trim: '#1f7ad6', frame: '#bdf7ff', deck: '#1f5aa8', belt: '#1b2a3a', grip: '#1f7ad6', plate: '#1f7ad6', glowScreen: '#e0fdff', glowUnder: '#5fe3ff', gem: '#5fe3ff', gemTop: '#e0fdff' }, { cup: true, under: 'glowUnder' }, (T, c) => {
    gem(T, c, 0, .24, 0, .34);
    for (const s of T.LR) crystal(T, null, 'gem', 'gemTop', .16, .3, s * .5, .62, 1.18, 0, -s * .3);
  }),

  // ===== Elemental (11-14) =====
  D(11, 'Neon Treadmill', 'Elemental', { body: '#1b1730', trim: '#ff2f9a', frame: '#2b2370', deck: '#0e0b1a', belt: '#1b1730', glowBelt: '#00a8ff', grip: '#ff2f9a', plate: '#ff2f9a', glowUnder: '#ff2f9a', glowLine: '#00e0ff', glowScreen: '#00e0ff' }, { belt: 'glowBelt', under: 'glowUnder', cup: true }, (T) => {
    for (const s of T.LR) T.b(null, 'neon_line', 'glowLine', .04, .04, 1.0, s * .45, 1.29, .72);
  }),
  D(12, 'Lava Treadmill', 'Elemental', { body: '#3a2b30', trim: '#ff5a1f', frame: '#2b1d22', deck: '#1b1216', glowBelt: '#ff4a00', grip: '#ff8a1f', plate: '#ff5a1f', glowUnder: '#ffb01f', rock: '#4a3a3e', glowScreen: '#ffb01f', glowFire: '#ffd23a' }, { belt: 'glowBelt', under: 'glowUnder' }, (T, c) => {
    for (const [x, z, s] of [[.62, .9, .3], [-.64, .2, .24], [.6, -.7, .22]]) { T.b(null, 'lava_rock', 'rock', s, s * .8, s, x, s * .4, z, 0, x * 2, 0); T.b(null, 'lava_glow', 'glowFire', s * .5, .05, s * .5, x, s * .8 + .02, z, 0, x * 2, 0); }
    for (const s of T.LR) T.spike(c, 'flame', 'glowFire', .08, .26, s * .4, .24, 0);
  }),
  D(13, 'Ice Treadmill', 'Elemental', { body: '#bdefff', trim: '#3fa9ff', frame: '#e6f8ff', deck: '#7fd4ff', glowBelt: '#5fd0ff', grip: '#3fa9ff', plate: '#1f7ad6', ice: '#9fe6ff', iceTip: '#ffffff', snow: '#ffffff', glowUnder: '#7ff6ff', glowScreen: '#e0fdff' }, { belt: 'glowBelt', under: 'glowUnder' }, (T, c) => {
    for (const [x, z, h, rz] of [[.6, 1.0, .6, -.3], [.65, .7, .4, -.5], [-.62, -.9, .5, .35], [-.6, .9, .35, .4]]) crystal(T, null, 'ice', 'iceTip', .16, h, x, .3, z, 0, rz);
    T.b(c, 'snow', 'snow', .9, .06, .24, 0, .27, 0);
    for (const s of T.LR) T.b(null, 'icicle', 'ice', .06, .14, .06, s * .3, .27, L / 2 + .02);
  }),
  D(14, 'Cyber Treadmill', 'Elemental', { body: '#2b3040', trim: '#00e0ff', frame: '#3a4256', deck: '#141824', glowBelt: '#00b4e0', grip: '#00e0ff', plate: '#00a0c8', glowUnder: '#00e0ff', glowHolo: '#7ff6ff', fin: '#3a4256', glowScreen: '#7ff6ff' }, { belt: 'glowBelt', under: 'glowUnder', fan: true }, (T, c) => {
    T.b(c, 'holo_screen', 'glowHolo', .8, .4, .02, 0, .48, -.05);
    T.b(c, 'holo_post', 'fin', .08, .12, .08, 0, .25, -.05);
    for (const s of T.LR) { T.b(null, 'fin', 'fin', .06, .3, .5, s * .6, .45, -1.0); T.b(null, 'fin_glow', 'glowUnder', .07, .06, .5, s * .6, .58, -1.0); }
  }),

  // ===== Mythic (15-18) =====
  D(15, 'Rainbow Treadmill', 'Mythic', { body: '#ffffff', trim: '#b07bff', frame: '#f4f6ff', deck: '#5b6bff', glowBelt: '#ff2fb0', grip: '#ff6fb0', plate: '#b07bff', glowUnder: '#ffd23a', red: '#ff3b4a', orange: '#ff8a1f', yellow: '#ffd426', green: '#5fd65a', blue: '#3fa9ff', violet: '#b07bff', cloud: '#ffffff', glowScreen: '#ffe6fa' }, { belt: 'glowBelt', under: 'glowUnder', cup: true }, (T) => {
    ['red', 'orange', 'yellow', 'green', 'blue', 'violet'].forEach((k, i) => { // rainbow arch over the runner
      const A = 1.7 - i * .2, H = 2.5 - i * .1, t = .1;
      for (const s of T.LR) T.b(null, 'rainbow', k, t, H - .4, .14, s * (A / 2 - t / 2), .4 + (H - .4) / 2, -.6);
      T.b(null, 'rainbow', k, A, t, .14, 0, H - t / 2, -.6);
    });
    for (const s of T.LR) { T.b(null, 'cloud', 'cloud', .5, .3, .4, s * .85, .15, -.6); T.b(null, 'cloud', 'cloud', .3, .2, .3, s * .85, .4, -.6); }
  }),
  D(16, 'Galaxy Treadmill', 'Mythic', { body: '#2b2370', trim: '#7a4dff', frame: '#3a2b8a', deck: '#14102e', glowBelt: '#8a1fff', grip: '#7a4dff', plate: '#7a4dff', glowUnder: '#7ff6ff', glowStar: '#fff2a6', planet: '#ff8a5a', ringP: '#ffd23a', glowScreen: '#d0b8ff' }, { belt: 'glowBelt', under: 'glowUnder' }, (T, c) => {
    // planet with a ring above the console
    const y = 2.35, z = .95;
    T.b(null, 'planet', 'planet', .4, .3, .3, 0, y, z); T.b(null, 'planet', 'planet', .3, .4, .3, 0, y, z); T.b(null, 'planet', 'planet', .3, .3, .4, 0, y, z);
    T.b(null, 'planet_ring', 'ringP', .7, .04, .14, 0, y, z, 0, 0, .3);
    T.b(null, 'planet_post', 'frame', .06, .3, .06, 0, 2.0, z);
    for (const [x, yy, zz, s] of [[-.75, 1.9, .3, .2], [.8, 1.6, -.2, .16], [-.7, .9, -1.0, .14], [.75, 2.2, .7, .12], [-.2, 2.5, .2, .1]]) sparkle(T, 'glowStar', x, yy, zz, s);
    void c;
  }),
  D(17, 'Angel Treadmill', 'Mythic', { body: '#ffffff', trim: '#ffcb1f', frame: '#fff4d6', deck: '#f0e6c8', glowBelt: '#ffc400', grip: '#ffcb1f', plate: '#ffcb1f', digit: '#ffffff', glowUnder: '#fff2a6', feather: '#ffffff', feather2: '#e8f0ff', glowHalo: '#ffc400', glowScreen: '#fffbe0' }, { belt: 'glowBelt', under: 'glowUnder' }, (T) => {
    for (const s of T.LR) wing(T, s, 'feather', 'feather2');
    halo(T, 'glowHalo', 2.2, .95);
  }),
  D(18, 'Demon Treadmill', 'Mythic', { body: '#2a1420', trim: '#c81e2a', frame: '#3b1a2b', deck: '#1b0e14', glowBelt: '#ff2a00', grip: '#c81e2a', plate: '#c81e2a', glowUnder: '#ff3b2f', horn: '#3b1a2b', glowTip: '#ff5a1f', spike: '#c81e2a', bat: '#3b1a2b', glowScreen: '#ff8a5a' }, { belt: 'glowBelt', under: 'glowUnder' }, (T, c) => {
    for (const s of T.LR) horn(T, c, 'horn', 'glowTip', s * .4, .2, 0, s);
    for (const s of T.LR) for (const z of [-.9, -.3, .3]) T.spike(null, 'rail_spike', 'spike', .06, .16, s * (W / 2 - .05), .42, z);
    for (const s of T.LR) wing(T, s, 'bat', 'trim', .8);
  }),

  // ===== Godly (19-20) =====
  D(19, 'Void Treadmill', 'Godly', { body: '#14102e', trim: '#a020ff', frame: '#241d3f', deck: '#0a0816', glowBelt: '#8a00ff', grip: '#a020ff', plate: '#a020ff', glowUnder: '#d58bff', glowOrb: '#9a20ff', glowCube: '#7ff6ff', prong: '#5b3fbf', glowScreen: '#d58bff' }, { belt: 'glowBelt', under: 'glowUnder' }, (T) => {
    const y = 2.4, z = .9;
    for (const a of [-1, 0, 1]) T.spike(null, 'prong', 'prong', .08, .3, a * .2, 1.95, z + (a ? 0 : -.15), [a * .4, 1, a ? 0 : -.3]);
    T.b(null, 'orb', 'glowOrb', .44, .32, .32, 0, y, z); T.b(null, 'orb', 'glowOrb', .32, .44, .32, 0, y, z); T.b(null, 'orb', 'glowOrb', .32, .32, .44, 0, y, z);
    for (const [x, yy, zz, s] of [[-.75, 1.7, .2, .16], [.8, 2.0, -.3, .18], [-.7, .9, -1.0, .14], [.75, 1.0, .9, .12]]) T.b(null, 'void_cube', 'glowCube', s, s, s, x, yy, zz, .6, .6, 0);
    for (const s of T.LR) wing(T, s, 'frame', 'trim', .85);
  }),
  D(20, 'Godly Treadmill', 'Godly', { body: '#ffd23a', trim: '#ffffff', frame: '#fff2a6', deck: '#7a4dff', glowBelt: '#ff2fb0', grip: '#b07bff', plate: '#7a4dff', digit: '#fff2a6', glowUnder: '#7ff6ff', feather: '#ffffff', feather2: '#fff2a6', glowHalo: '#ffc400', crown: '#ffc21f', gemR: '#ff3b5c', gemB: '#3fa9ff', gemG: '#4fe06a', glowStar: '#fff2a6', gem: '#5fe3ff', gemTop: '#e0fdff', red: '#ff3b4a', yellow: '#ffd426', blue: '#3fa9ff', glowScreen: '#fffbe0' }, { belt: 'glowBelt', under: 'glowUnder', cup: true, fan: true }, (T, c) => {
    for (const s of T.LR) wing(T, s, 'feather', 'feather2', 1.25);
    // crown on the console
    const cw = .6, ct = .08;
    for (const s of T.LR) { T.b(c, 'crown', 'crown', cw, .14, ct, 0, .31, s * (.2 - ct / 2)); }
    for (const s of T.LR) T.b(c, 'crown', 'crown', ct, .14, .4 - 2 * ct, s * (cw - ct) / 2, .31, 0);
    for (const x of [-.26, 0, .26]) for (const z of [-.16, .16]) T.b(c, 'crown_point', 'crown', ct, x ? .14 : .2, ct, x, .45 + (x ? 0 : .03), z);
    T.b(c, 'crown_gem', 'gemR', .1, .08, .03, 0, .31, .21); T.b(c, 'crown_gem', 'gemB', .1, .08, .03, -.2, .31, .21); T.b(c, 'crown_gem', 'gemG', .1, .08, .03, .2, .31, .21);
    halo(T, 'glowHalo', 2.45, .95, .8);
    // floating gems and sparkles
    for (const s of T.LR) gem(T, null, s * .85, 1.55, 1.0, .26);
    for (const [x, yy, zz, sz] of [[-.8, 2.2, .2, .2], [.85, 2.4, -.3, .18], [-.75, 1.0, -1.0, .14], [.8, .9, -.9, .14]]) sparkle(T, 'glowStar', x, yy, zz, sz);
    // stripes on the deck sides
    for (const [k, y] of [['red', .27], ['yellow', .21], ['blue', .15]]) T.b(null, 'stripe', k, .03, .05, 1.0, W / 2 + .005, y, .2);
  }),
];
