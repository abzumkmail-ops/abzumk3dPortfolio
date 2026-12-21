// Dumbbell Pack: 10 stud-style dumbbells, level 1 (bad) to level 10 (godly).
// Bar along X, lying on the ground, Y up, front = +Z. Real metres, scale 1.
// Level number sits on the outer face of the -X plate (visible in both icons).
export const PACK = { title: 'Dumbbell Pack', slug: 'dumbbell' };

const SQ = Math.SQRT2;
const DIG = {
  0: ['###', '# #', '# #', '# #', '###'], 1: [' # ', '## ', ' # ', ' # ', '###'], 2: ['###', '  #', '###', '#  ', '###'],
  3: ['###', '  #', '###', '  #', '###'], 4: ['# #', '# #', '###', '  #', '  #'], 5: ['###', '#  ', '###', '  #', '###'],
  6: ['###', '#  ', '###', '# #', '###'], 7: ['###', '  #', ' # ', ' # ', ' # '], 8: ['###', '# #', '###', '# #', '###'],
  9: ['###', '# #', '###', '  #', '###'],
};
const num = (n) => { const d = String(n).split('').map((c) => DIG[c]); return d[0].map((_, r) => d.map((g) => g[r]).join(' ')); };
// digits on a -X face at x = at; right = +Z
function digitsX(T, key, rows, cz, cy, at, px) {
  const H = rows.length, C = rows[0].length;
  rows.forEach((r, j) => {
    for (let i = 0; i < C;) {
      if (r[i] !== '#') { i++; continue; }
      let k = i; while (k < C && r[k] === '#') k++;
      T.b(null, 'level_digit', key, .03, px, (k - i) * px, at - .005, cy + (H / 2 - j - .5) * px, cz + ((i + k) / 2 - C / 2) * px);
      i = k;
    }
  });
}
function crystal(T, key, tip, w, h, x, y, z, rx = 0, rz = 0) {
  const g = T.g(null, 'crystal', x, y, z, rx, 0, rz);
  T.b(g, 'crystal', key, w, h, w, 0, h / 2, 0);
  T.spike(g, 'crystal_tip', tip, w / SQ, w * .95, 0, h, 0);
}
function sparkle(T, key, x, y, z, s) { T.b(null, 'sparkle', key, s * .3, s, s * .3, x, y, z); T.b(null, 'sparkle', key, s, s * .3, s * .3, x, y, z); }

// plates: [radius, thickness, key] from inside out; returns { cy, xo (outer face x), R }
function dumbbell(T, { lvl, plates, hl = .5, handle = 'handle', grip = 'grip', collar = 'collar', digit = 'digit', round = .72 }) {
  const R = Math.max(...plates.map((p) => p[0])), cy = R / 2, tot = .06 + plates.reduce((a, p) => a + p[1], 0);
  T.b(null, 'handle', handle, hl + 2 * tot - .04, .1, .1, 0, cy, 0);
  if (grip) T.b(null, 'grip', grip, hl * .72, .14, .14, 0, cy, 0);
  let xo = 0;
  for (const s of [1, -1]) {
    let x = s * hl / 2;
    if (collar) T.b(null, 'collar', collar, .06, .2, .2, x + s * .03, cy, 0);
    x += s * .06;
    for (const [r, th, k] of plates) {
      T.b(null, 'plate', k, th, r, r * round, x + s * th / 2, cy, 0);
      T.b(null, 'plate', k, th, r * round, r, x + s * th / 2, cy, 0);
      x += s * th;
    }
    xo = Math.abs(x);
  }
  const outer = plates[plates.length - 1][0] * round;
  digitsX(T, digit, num(lvl), 0, cy, -xo, Math.min(.05, outer * .8 / 7));
  return { cy, xo, R };
}

const D = (lvl, name, group, pal, build, more = {}) => ({
  id: lvl, slug: `lvl${String(lvl).padStart(2, '0')}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, name: `Lv ${lvl} ${name}`, group, scale: 1, merge: true,
  pal: { handle: '#aab3c4', grip: '#2b2d38', collar: '#5b5f6e', digit: '#ffffff', ...pal }, build, view: { yaw: .75, pitch: .3 }, view2: { yaw: .12, pitch: .14 }, ...more,
});

export const DEFS = [
  D(1, 'Stick and Rocks', 'Bad', { handle: '#8a5a34', grip: '#c9a46a', rock: '#8d95a8', rock2: '#747c90', digit: '#2b2d38' }, (T) => {
    // a stick with a lumpy rock tied on each end
    T.b(null, 'stick', 'handle', 1.0, .09, .09, 0, .24, 0);
    for (const s of T.LR) T.b(null, 'rope', 'grip', .08, .13, .13, s * .27, .24, 0);
    for (const s of T.LR) {
      const x = s * .42;
      T.b(null, 'rock', 'rock', .26, .46, .36, x, .23, 0); T.b(null, 'rock', 'rock', .3, .34, .46, x, .21, .02); T.b(null, 'rock', 'rock2', .2, .16, .22, x + s * .04, .5, -.05);
    }
    T.b(null, 'level_plate', 'rock2', .04, .2, .22, -.57, .24, .02);
    digitsX(T, 'digit', num(1), .02, .24, -.59, .035);
  }),
  D(2, 'Wooden Dumbbell', 'Bad', { handle: '#8a5a34', grip: '#6b4225', collar: '#6b4225', wood: '#c98f4f', wood2: '#a8743f', digit: '#5e3a1e' }, (T) => {
    dumbbell(T, { lvl: 2, plates: [[.5, .16, 'wood'], [.4, .06, 'wood2']], collar: null });
  }),
  D(3, 'Rusty Dumbbell', 'Bad', { handle: '#8a8f9a', grip: '#6e7380', collar: '#6e7380', iron: '#7a7f8a', rust: '#c46a2a', rust2: '#8a4a22', digit: '#e8d0b0' }, (T) => {
    const { cy } = dumbbell(T, { lvl: 3, plates: [[.5, .14, 'iron'], [.42, .08, 'iron']] });
    for (const [x, y, z, s] of [[.36, cy + .2, .14, .1], [-.36, cy - .12, -.18, .08], [.4, cy - .2, .02, .08], [0, cy + .07, 0, .06]]) T.b(null, 'rust', s > .07 ? 'rust' : 'rust2', s, s, s, x, y, z);
  }),
  D(4, 'Iron Dumbbell', 'Basic', { iron: '#3a3d4a', iron2: '#2b2d38', digit: '#ffffff' }, (T) => {
    dumbbell(T, { lvl: 4, plates: [[.52, .1, 'iron'], [.44, .08, 'iron2'], [.36, .06, 'iron']] });
  }),
  D(5, 'Chrome Dumbbell', 'Basic', { handle: '#e8eef6', grip: '#3fa9ff', collar: '#3f6bff', chrome: '#d9dee6', chrome2: '#aab3c4', stripe: '#3fa9ff', digit: '#1f3a9a' }, (T) => {
    dumbbell(T, { lvl: 5, plates: [[.55, .1, 'chrome'], [.5, .04, 'stripe'], [.46, .1, 'chrome2']], round: .62 });
  }),
  D(6, 'Gold Dumbbell', 'Rare', { handle: '#ffd23a', grip: '#8a4f0e', collar: '#d98a12', gold: '#ffc21f', gold2: '#e09a12', gemR: '#ff2f4f', digit: '#8a4f0e' }, (T) => {
    const { cy, xo } = dumbbell(T, { lvl: 6, plates: [[.58, .12, 'gold'], [.5, .08, 'gold2'], [.42, .06, 'gold']] });
    T.b(null, 'gem', 'gemR', .08, .14, .14, xo + .02, cy, 0);
  }),
  D(7, 'Diamond Dumbbell', 'Rare', { handle: '#bdf7ff', grip: '#1f7ad6', collar: '#1f7ad6', gem: '#5fe3ff', gem2: '#3fb8ff', tip: '#e0fdff', digit: '#ffffff' }, (T) => {
    const { cy, xo } = dumbbell(T, { lvl: 7, plates: [[.6, .12, 'gem'], [.5, .1, 'gem2']], round: .6 });
    // diamond points on the +X end, crystals sprouting off the plates
    T.spike(null, 'diamond_point', 'tip', .22, .2, xo, cy, 0, [1, 0, 0]);
    for (const s of T.LR) crystal(T, 'gem', 'tip', .1, .2, s * .38, cy + .28, .05, .3 * s, -s * .4);
  }),
  D(8, 'Lava Dumbbell', 'Epic', { handle: '#3a3240', grip: '#ff5a1f', collar: '#ff8a1f', rock: '#3a2b30', rock2: '#4a3a3e', glowLava: '#ff4a00', glowFire: '#ffb01f', digit: '#ffb01f' }, (T) => {
    const { cy } = dumbbell(T, { lvl: 8, plates: [[.6, .12, 'rock'], [.66, .03, 'glowLava'], [.52, .12, 'rock2']] });
    for (const s of T.LR) { T.spike(null, 'flame', 'glowFire', .1, .26, s * .42, cy + .3, 0); T.spike(null, 'flame', 'glowLava', .07, .18, s * .42, cy + .3, .12); }
  }),
  D(9, 'Void Dumbbell', 'Epic', { handle: '#241d3f', grip: '#a020ff', collar: '#7a3dff', void: '#14102e', void2: '#241d3f', glowVoid: '#8a00ff', glowStar: '#fff2a6', glowOrb: '#c06bff', digit: '#d58bff' }, (T) => {
    const { cy, xo } = dumbbell(T, { lvl: 9, plates: [[.62, .12, 'void'], [.68, .03, 'glowVoid'], [.55, .12, 'void2'], [.6, .03, 'glowVoid']] });
    T.b(null, 'orb', 'glowOrb', .16, .2, .2, xo + .1, cy, 0); T.b(null, 'orb', 'glowOrb', .2, .14, .14, xo + .1, cy, 0);
    for (const [x, y, z, s] of [[-.2, cy + .5, .2, .14], [.25, cy + .55, -.2, .12], [.55, cy + .45, .3, .1]]) sparkle(T, 'glowStar', x, y, z, s);
  }),
  D(10, 'Godly Dumbbell', 'Godly', { handle: '#ffffff', grip: '#b07bff', collar: '#ffc21f', gold: '#ffc21f', white: '#ffffff', glowRim: '#ff2fb0', glowHalo: '#ffc400', feather: '#ffffff', feather2: '#fff2a6', gem: '#5fe3ff', gemTop: '#e0fdff', gemR: '#ff3b5c', glowStar: '#fff2a6', digit: '#7a4dff' }, (T) => {
    const { cy, xo } = dumbbell(T, { lvl: 10, plates: [[.66, .12, 'gold'], [.72, .03, 'glowRim'], [.58, .1, 'white'], [.5, .06, 'gold']] });
    // wings on top of each plate
    for (const s of T.LR) {
      const g = T.g(null, 'wing', s * .4, cy + .3, -.1, -.4, 0, 0);
      [[.5, .14], [.42, .12], [.3, .1]].forEach(([len, h], i) => T.b(g, 'wing', i % 2 ? 'feather2' : 'feather', .08, len, h, 0, len / 2, -i * .11));
    }
    // halo over the bar
    const hy = cy + .78, w = .5;
    for (const s of T.LR) { T.b(null, 'halo', 'glowHalo', w, .06, .08, 0, hy, s * (w - .08) / 2); T.b(null, 'halo', 'glowHalo', .08, .06, w - .16, s * (w - .08) / 2, hy, 0); }
    // gem on the grip, gem point on the +X end
    T.b(null, 'grip_gem', 'gemR', .12, .1, .12, 0, cy + .1, 0);
    T.spike(null, 'gem_point', 'gem', .22, .2, xo, cy, 0, [1, 0, 0]);
    for (const [x, y, z, s] of [[-.3, cy + .7, .25, .16], [.3, cy + .65, .3, .14], [.62, cy + .5, -.2, .12]]) sparkle(T, 'glowStar', x, y, z, s);
  }),
];
