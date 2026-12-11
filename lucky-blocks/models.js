// 5 Lucky Blocks in the Stud style. Nose / front = +Z, Y up.
export const PACK = { title: 'Lucky Blocks', slug: 'lucky_blocks' };
// Every block shares the same 7-tile cube, scaled with a fixed `scale` so all frames are 1.28 m.

const S = 1.155;          // cube: 7 tiles
const BAR = .18, OUT = .02; // edge frame: section, how far it stands proud of the cube
const U = .105, DEPTH = .06; // "?" pixel size, thickness (half sunk into the cube)

// "?" on a 5 x 7 pixel grid: [col0, row0, col1, row1) (rows go down)
const QMARK = [[1, 0, 4, 1], [0, 1, 2, 2], [3, 1, 5, 3], [2, 3, 4, 4], [2, 4, 3, 5], [2, 6, 3, 7]];
// face frames: normal n, right u, up v (as seen from outside)
const FACES = {
  '+z': { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  '-z': { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
  '+x': { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  '-x': { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  '+y': { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  '-y': { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
};
const C = S / 2; // cube centre height
const K = 1.3 / (S + DEPTH); // fixed scale: every block (cube + "?" relief) is exactly 1.3 m wide, toppers add height

// put a flat box on a face: (U, V) face coords, du x dv size, raise = how far its outer face sits above the cube face
function onFace(T, name, key, f, Uc, Vc, du, dv, depth, raise) {
  const F = FACES[f], c = C + raise - depth / 2, A = Math.abs;
  const pos = [0, 1, 2].map((i) => F.n[i] * c + F.u[i] * Uc + F.v[i] * Vc + (i === 1 ? C : 0));
  const dim = [0, 1, 2].map((i) => A(F.u[i]) * du + A(F.v[i]) * dv + A(F.n[i]) * depth);
  return T.b(null, name, key, dim[0], dim[1], dim[2], ...pos);
}

function qmark(T, key, f, dy = 0) {
  for (const [c0, r0, c1, r1] of QMARK)
    onFace(T, `qmark_${f}`, key, f, ((c0 + c1) / 2 - 2.5) * U, (3.5 - (r0 + r1) / 2) * U + dy, (c1 - c0) * U, (r1 - r0) * U, DEPTH, DEPTH / 2);
}

// core cube (or stacked rainbow slabs) + 12-bar edge frame + "?" marks
function luckyBlock(T, { core = 'body', slabs = null, trim = 'trim', mark = 'flatMark', faces = Object.keys(FACES) } = {}) {
  if (slabs) { const h = S / slabs.length; slabs.forEach((k, i) => T.b(null, `core_${i}`, k, S, h, S, 0, h * (i + .5), 0)); }
  else T.b(null, 'core', core, S, S, S, 0, C, 0);
  const c = C + OUT - BAR / 2, full = S + 2 * OUT, inner = full - 2 * BAR;
  for (const a of T.LR) for (const b of T.LR) {
    T.b(null, 'edge_x', trim, full, BAR, BAR, 0, C + a * c, b * c);
    T.b(null, 'edge_y', trim, BAR, inner, BAR, a * c, C, b * c);
    T.b(null, 'edge_z', trim, BAR, BAR, inner, a * c, C + b * c, 0);
  }
  for (const f of faces) qmark(T, mark, f);
}

// small square sparkles in the free corners of a face
function sparkles(T, key, f, n = 4) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + .78 + (T.r() - .5) * .3, r = .36 + T.r() * .03, s = .05 + T.r() * .025;
    onFace(T, `star_${f}`, key, f, Math.cos(a) * r, Math.sin(a) * r, s, s, .04, .015);
  }
}

export const DEFS = [
  {
    id: 1, slug: 'lucky_block_classic', name: 'Classic Lucky Block', group: 'Classic', scale: K, merge: true,
    pal: { body: '#ffcb1f', trim: '#e9790f', flatMark: '#ffffff' },
    build(T) { luckyBlock(T); },
  },
  {
    id: 2, slug: 'lucky_block_rainbow', name: 'Rainbow Lucky Block', group: 'Rainbow', scale: K, merge: true,
    pal: { body: '#ffd426', red: '#ff3b4a', orange: '#ff8a1f', yellow: '#ffd426', green: '#5fd65a', blue: '#3fa9ff', indigo: '#5b6bff', violet: '#b07bff', trim: '#ffffff', flatMark: '#ffffff' },
    build(T) { luckyBlock(T, { slabs: ['violet', 'indigo', 'blue', 'green', 'yellow', 'orange', 'red'] }); },
  },
  {
    id: 3, slug: 'lucky_block_galaxy', name: 'Galaxy Lucky Block', group: 'Cosmic', scale: K, merge: true,
    pal: { body: '#2b2370', trim: '#7a4dff', glowMark: '#7ff6ff', glowStar: '#fff2a6', gem: '#5fe3ff', gemTop: '#bdf7ff' },
    view: { yaw: .8, pitch: .26 },
    build(T) {
      luckyBlock(T, { trim: 'trim', mark: 'glowMark', faces: ['+z', '-z', '+x', '-x', '-y'] });
      for (const f of ['+z', '-z', '+x', '-x']) sparkles(T, 'glowStar', f);
      sparkles(T, 'glowStar', '+y', 4);
      // diamond on top: two pyramids meeting at the girdle, on a stepped stand
      const top = S + OUT;
      T.b(null, 'gem_stand', 'trim', .33, .06, .33, 0, top + .03 - OUT, 0);
      T.b(null, 'gem_stand', 'trim', .2, .05, .2, 0, top + .085 - OUT, 0);
      const g = top + .27;
      T.spike(null, 'gem_low', 'gem', .27, .19, 0, g, 0, [0, -1, 0]);
      T.spike(null, 'gem_high', 'gemTop', .27, .22, 0, g, 0, [0, 1, 0]);
    },
  },
  {
    id: 4, slug: 'lucky_block_evil', name: 'Evil Lucky Block', group: 'Evil', scale: K, merge: true,
    pal: { body: '#2a1420', trim: '#c81e2a', glowMark: '#ff3b2f', horn: '#3b1a2b', glowTip: '#ff3b2f', spike: '#c81e2a' },
    view: { yaw: .85, pitch: .2 },
    build(T) {
      luckyBlock(T, { trim: 'trim', mark: 'glowMark', faces: ['+z', '-z', '+x', '-x', '-y'] });
      const top = S + OUT;
      // stepped horns, leaning out and curling up
      for (const s of T.LR) {
        const h = T.g(null, `horn_${s > 0 ? 'L' : 'R'}`, s * .3, top - .03, 0, 0, 0, -s * .42);
        const steps = [[.24, .12], [.19, .11], [.14, .1], [.09, .09]];
        let y = 0;
        // each step shifts back toward the centre, so the horn curls up
        steps.forEach(([w, sh], i) => { T.b(h, 'horn', i === steps.length - 1 ? 'glowTip' : 'horn', w, sh, w, -s * .025 * i * i, y + sh / 2, 0); y += sh; });
      }
      // spikes on the four top corners
      for (const a of T.LR) for (const b of T.LR) T.spike(null, 'spike', 'spike', .09, .16, a * (C - .02), top, b * (C - .02), [a * .35, 1, b * .35]);
      // small spike row along the front/back top edge
      for (const b of T.LR) for (const x of [-.2, 0, .2]) T.spike(null, 'spike', 'spike', .06, .1, x, top, b * (C + OUT - BAR / 2), [0, 1, b * .3]);
    },
  },
  {
    id: 5, slug: 'lucky_block_golden', name: 'Golden Lucky Block', group: 'Golden', scale: K, merge: true,
    pal: { body: '#ffd23d', trim: '#ffe27a', flatMark: '#d98200', crown: '#ffb81f', gemR: '#ff3b5c', gemB: '#3fa9ff', gemG: '#4fe06a' },
    build(T) {
      luckyBlock(T, { faces: ['+z', '-z', '+x', '-x', '-y'] });
      const top = S, W = .825, band = .165, t = .12; // crown: 5 tiles wide, 1 tile band
      // ring band
      for (const s of T.LR) {
        T.b(null, 'crown_band', 'crown', W, band, t, 0, top + band / 2, s * (W - t) / 2);
        T.b(null, 'crown_band', 'crown', t, band, W - 2 * t, s * (W - t) / 2, top + band / 2, 0);
      }
      // stepped points: corners + middles
      const pts = [];
      for (const a of T.LR) for (const b of T.LR) pts.push([a * (W - t) / 2, b * (W - t) / 2, .2]);
      for (const s of T.LR) pts.push([0, s * (W - t) / 2, .26], [s * (W - t) / 2, 0, .26]);
      for (const [x, z, h] of pts) {
        T.b(null, 'crown_point', 'crown', t, h * .55, t, x, top + band + h * .55 / 2, z);
        T.b(null, 'crown_point', 'crown', t * .55, h * .45, t * .55, x, top + band + h * .55 + h * .45 / 2, z);
      }
      // gems on the band (one per side)
      const gems = [['+z', 'gemR'], ['-z', 'gemR'], ['+x', 'gemB'], ['-x', 'gemG']];
      for (const [f, k] of gems) {
        const F = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[f], r = W / 2 + .02 - .02;
        T.b(null, 'crown_gem', k, F[0] ? .04 : .13, .11, F[1] ? .04 : .13, F[0] * r, top + band / 2, F[1] * r);
      }
    },
  },
];
