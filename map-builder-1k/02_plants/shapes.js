// Shared shape helpers for the 1K Map Builder pack (copied into every sub-pack folder).
// All sizes in real metres; one stud tile = 0.165 m. Front = +Z, Y up, models rest on Y = 0.
export const SQ = Math.SQRT2, PI = Math.PI;

// ---------- colour ----------
const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const shade = (c, f) => toHex(hx(c).map((v) => v * f));
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };

// ---------- primitives ----------
// boxes stacked upward from y; layer = [w, h, d, dx?, dz?, key?]; returns top y
export function stack(T, par, name, key, x, y, z, layers) {
  for (const [w, h, d, dx = 0, dz = 0, k] of layers) { T.b(par, name, k || key, w, h, d, x + dx, y + h / 2, z + dz); y += h; }
  return y;
}
// round slab lying flat (2 crossed boxes), bottom at y; returns top y
export function disc(T, par, name, key, x, y, z, R, h, r = .72) {
  T.b(par, name, key, R, h, R * r, x, y + h / 2, z); T.b(par, name, key, R * r, h, R, x, y + h / 2, z); return y + h;
}
// round column (2 crossed boxes) standing up, bottom at y
export const column = (T, par, name, key, x, y, z, R, h, r = .72) => disc(T, par, name, key, x, y, z, R, h, r);
// rounded lump made of 3 crossed boxes, centred at (x, y, z)
export function blob(T, par, name, key, x, y, z, W, H, D) {
  T.b(par, name, key, W * .8, H, D * .8, x, y, z);
  T.b(par, name, key, W, H * .62, D * .6, x, y, z);
  T.b(par, name, key, W * .6, H * .54, D, x, y, z);
}
// small cubes half-sunk into the outside of a blob
export function dots(T, name, key, x, y, z, W, H, D, n, s = .2) {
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
// small flat bits scattered on a horizontal surface at height y
export function bits(T, keys, cx, cz, rx, rz, y, n, s = .06, h = .03, avoid = 0) {
  for (let i = 0; i < n; i++) {
    let x, z, g = 0; do { x = (T.r() - .5) * 2 * rx; z = (T.r() - .5) * 2 * rz; g++; } while (Math.hypot(x / rx, z / rz) < avoid && g < 20);
    T.b(null, 'bit', keys[i % keys.length], s, h, s * (.6 + T.r() * .6), cx + x, y + h / 2 - .01, cz + z, 0, T.r() * 1.5, 0);
  }
}
// crystal: square shaft + pyramid tip, tilted around its base
export function crystal(T, par, key, tip, w, h, x, y, z, rx = 0, rz = 0, ry = 0) {
  const g = T.g(par, 'crystal', x, y, z, rx, ry, rz);
  T.b(g, 'crystal', key, w, h, w, 0, h / 2, 0);
  T.spike(g, 'crystal_tip', tip, w / SQ, w * .95, 0, h, 0);
  return g;
}
// loose gem: pavilion pyramid + girdle + crown
export function gem(T, par, x, y, z, R, k = 'gem', k2 = 'gemTop') {
  T.spike(par, 'gem', k, R / SQ, R * .6, x, y + R * .6, z, [0, -1, 0]);
  T.b(par, 'gem', k2, R * .8, R * .25, R * .8, x, y + R * .6 + R * .125, z);
}
// log lying along X or Z, centre (x, y, z), length L, thickness R
export function log(T, par, name, keys, L, R, x, y, z, axis = 'x') {
  const { bark, end, ring } = keys, X = axis === 'x';
  const box = (k, l, a, b, ox, oy, oz) => X ? T.b(par, name, k, l, a, b, x + ox, y + oy, z + oz) : T.b(par, name, k, b, a, l, x + oz, y + oy, z + ox);
  box(bark, L, R * .74, R, 0, 0, 0); box(bark, L, R, R * .74, 0, 0, 0);
  for (const s of [1, -1]) { box(end, .04, R * .66, R * .66, s * (L / 2 + .005), 0, 0); box(ring, .04, R * .3, R * .3, s * (L / 2 + .02), 0, 0); }
}
// bare branch with a smaller twig at its end
export function branch(T, par, key, x, y, z, rx, rz, len, w, depth = 1) {
  const g = T.g(par, 'branch', x, y, z, rx, 0, rz);
  T.b(g, 'branch', key, w, len, w, 0, len / 2, 0);
  if (depth > 0) branch(T, g, key, 0, len * .75, 0, -rx * .4, rz > 0 ? -.75 : .75, len * .55, w * .7, depth - 1);
  return g;
}
// flat leaves / petals scattered on the ground
export function fallen(T, keys, R, n, s = .2) {
  for (let i = 0; i < n; i++) {
    const a = T.r() * PI * 2, r = R * (.55 + T.r() * .45);
    T.b(null, 'fallen', keys[i % keys.length], s, .03, s * .8, Math.cos(a) * r, .015, Math.sin(a) * r, 0, T.r() * 1.5, 0);
  }
}
// 4-point sparkle facing +Z
export function sparkle(T, key, x, y, z, s) { T.b(null, 'sparkle', key, s * .3, s, s * .3, x, y, z); T.b(null, 'sparkle', key, s, s * .3, s * .3, x, y, z); }
// square ring lying flat (XZ) or standing (XY)
export function ring(T, par, key, x, y, z, W, t, vertical = false, h = t) {
  for (const s of [1, -1]) {
    if (vertical) { T.b(par, 'ring', key, W, t, h, x, y + s * (W - t) / 2, z); T.b(par, 'ring', key, t, W - 2 * t, h, x + s * (W - t) / 2, y, z); }
    else { T.b(par, 'ring', key, W, h, t, x, y, z + s * (W - t) / 2); T.b(par, 'ring', key, t, h, W - 2 * t, x + s * (W - t) / 2, y, z); }
  }
}
// thin blade / leaf strip tilted out from its base
export function blade(T, key, key2, x, z, h, rx, rz, w = .09) {
  const g = T.g(null, 'blade', x, 0, z, rx, 0, rz);
  T.b(g, 'blade', key, w, h * .6, w * .55, 0, h * .3, 0);
  T.b(g, 'blade', key2, w * .6, h * .4, w * .5, 0, h * .8, 0);
}
// pixel symbol on a +Z face at z (rows top to bottom, '#' = pixel)
export function glyph(T, par, key, rows, cx, cy, z, px, depth = .04) {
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
export const GL = {
  up: ['  #  ', ' ### ', '#####', '  #  ', '  #  '],
  right: ['  #  ', '   # ', '#####', '   # ', '  #  '],
  left: ['  #  ', ' #   ', '#####', ' #   ', '  #  '],
  bang: ['  #  ', '  #  ', '  #  ', '     ', '  #  '],
  x: ['#   #', ' # # ', '  #  ', ' # # ', '#   #'],
  star: ['  #  ', '#####', ' ### ', ' # # ', '#   #'],
  heart: ['## ##', '#####', '#####', ' ### ', '  #  '],
  cross: ['  #  ', '#####', '  #  ', '  #  ', '  #  '],
  skull: [' ### ', '# # #', '#####', ' # # '],
  P: ['### ', '#  #', '### ', '#   ', '#   '],
  H: ['#  #', '#  #', '####', '#  #', '#  #'],
};

// ---------- pack plumbing ----------
// collect defs; finish() gives every def a global id and a unique slug
export function collector() {
  const defs = [];
  const add = (group, name, pal, build, extra = {}) => defs.push({ group, name, pal, build, scale: 1, merge: true, ...extra });
  const finish = (offset, want = 100) => {
    if (defs.length !== want) console.warn(`pack has ${defs.length} models, expected ${want}`);
    const seen = new Set();
    return defs.map((d, i) => {
      let slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), s = slug, n = 2;
      while (seen.has(s)) s = `${slug}_${n++}`;
      seen.add(s);
      return { ...d, id: offset + i + 1, slug: s };
    });
  };
  return { defs, add, finish };
}
