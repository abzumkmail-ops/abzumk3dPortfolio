// Item library. An item = a signed-distance shape + skin/inside color functions.
// Units: the board radius is 2.7; a lime is ~1 in radius. y is up, and the item's box is centered at the origin.
// Add a new item by copying one below (or put `export default {...}` in its own file and pass --itemfile).

// ---------- helpers ----------
export const len2 = (a, b) => Math.sqrt(a * a + b * b);
export const len3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const fract = x => x - Math.floor(x);
export const C = hex => { const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a, b, c) => hash3(xi + a, yi + b, zi + c);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), fx), mix(h(0, 1, 0), h(1, 1, 0), fx), fy),
             mix(mix(h(0, 0, 1), h(1, 0, 1), fx), mix(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
export const fbm = (x, y, z, o = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f, z * f); f *= 2.03; a *= .5; } return s / (1 - Math.pow(.5, o)); };
// shapes (return signed distance, negative inside)
export const sphere = (x, y, z, r) => len3(x, y, z) - r;
export function ellipsoid(x, y, z, a, b, c) { const k0 = len3(x / a, y / b, z / c), k1 = len3(x / (a * a), y / (b * b), z / (c * c)); return k0 * (k0 - 1) / k1; }
export function roundCyl(x, y, z, r, h, rr = 0) { const dx = len2(x, z) - r + rr, dy = Math.abs(y) - h + rr; return Math.min(Math.max(dx, dy), 0) + len2(Math.max(dx, 0), Math.max(dy, 0)) - rr; }
export function box(x, y, z, hx, hy, hz, rr = 0) { const qx = Math.abs(x) - hx + rr, qy = Math.abs(y) - hy + rr, qz = Math.abs(z) - hz + rr;
  return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - rr; }
export const torus = (x, y, z, R, r) => len2(len2(x, z) - R, y) - r;
export function smin(a, b, k) { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }
export function smax(a, b, k) { return -smin(-a, -b, k); }

// citrus-style inside: peel, pith, radial segments, vesicles
function citrus(x, y, z, d, o) {
  if (d > -o.peel) return o.peelC;
  if (d > -o.pith) return o.pithC;
  const r = len2(x, z), a = Math.atan2(z, x) + 0.04 * noise(x * 6, y * 6, z * 6);
  const s = fract(a / (2 * Math.PI) * o.seg + .31), m = Math.min(s, 1 - s) * 2 * Math.PI / o.seg * r;
  if (r < o.core || m < o.mem) return o.pithC;
  const v = noise(x * 9, y * 4, z * 9);
  return mixC(o.fleshC, o.flesh2, .25 + .35 * smoothstep(.3, .8, v));
}

// ---------- items ----------
export const ITEMS = {
  lime: {
    bg: ['#ffc4b6', '#ff7a86'], shadow: '#6b1a2c',
    size: [1, .97, 1], line: '#f4ffe6', mat: { rough: .42, inRough: .42, clearcoat: .3, bump: 1.4, bumpFreq: 55, inBump: .3 },
    sdf: (x, y, z) => ellipsoid(x, y, z, 1, .97, 1),
    skin: (x, y, z) => { const c = mixC(C('#1f7a16'), C('#3f9f24'), fbm(x * 2, y * 2, z * 2)); return shade(c, .9 + .2 * noise(x * 12, y * 12, z * 12)); },
    inside: (x, y, z, d) => citrus(x, y, z, d, { peel: .025, pith: .075, seg: 10, core: .07, mem: .012,
      peelC: C('#2f8f1e'), pithC: C('#e4efc2'), fleshC: C('#94c840'), flesh2: C('#b4dc62') }),
  },
  orange: {
    bg: ['#b4dcff', '#4c95f0'], shadow: '#0f2d5c',
    size: [1.05, 1, 1.05], line: '#fff4e2', mat: { rough: .45, inRough: .42, clearcoat: .3, bump: 1.6, bumpFreq: 50, inBump: .3 },
    sdf: (x, y, z) => ellipsoid(x, y, z, 1.05, 1, 1.05),
    skin: (x, y, z) => { const c = mixC(C('#e9780f'), C('#ff9b2e'), fbm(x * 2, y * 2, z * 2)); return shade(c, .85 + .3 * noise(x * 40, y * 40, z * 40)); },
    inside: (x, y, z, d) => citrus(x, y, z, d, { peel: .03, pith: .11, seg: 11, core: .09, mem: .014,
      peelC: C('#f08a1c'), pithC: C('#fff2d8'), fleshC: C('#f78a10'), flesh2: C('#ffaa30') }),
  },
  tomato: {
    bg: ['#cdf3d4', '#4fc485'], shadow: '#0f4228',
    size: [1.05, .85, 1.05], line: '#ffe0d6', mat: { rough: .22, inRough: .15, clearcoat: .8, bump: .15, bumpFreq: 20, inBump: .5 },
    sdf: (x, y, z) => { const a = Math.atan2(z, x); return ellipsoid(x, y, z, 1.05 + .025 * Math.cos(5 * a), .85, 1.05 + .025 * Math.cos(5 * a)) + .12 * Math.exp(-len2(x, z) * 6) * smoothstep(0, .8, y); },
    skin: (x, y, z) => { const r = len2(x, z), a = Math.atan2(z, x);
      if (y > .55 && r < .32 * (.55 + .45 * Math.abs(Math.cos(2.5 * a)))) return C('#3e7a22');
      return mixC(C('#c81e14'), C('#e8392a'), fbm(x * 2, y * 2, z * 2)); },
    inside: (x, y, z, d) => { if (d > -.06) return C('#e2361f'); const r = len2(x, z), a = Math.atan2(z, x);
      const s = fract(a / (2 * Math.PI) * 4), wall = Math.min(s, 1 - s) * 2 * Math.PI / 4 * r;
      if (r < .22) return C('#f07a5c'); if (wall < .07 || r > .78) return C('#e5432c');
      return noise(x * 22, y * 22, z * 22) > .78 ? C('#f6d27a') : mixC(C('#f2a052'), C('#f6c06a'), noise(x * 8, y * 8, z * 8)); },
  },
  apple: {
    bg: ['#dff7c9', '#86cf63'], shadow: '#25450f',
    size: [1, .9, 1], line: '#fff7ea', mat: { rough: .3, inRough: .35, clearcoat: .6, bump: .1, bumpFreq: 20, inBump: .2 },
    sdf: (x, y, z) => { let d = ellipsoid(x, y, z, 1, .9, 1); d = smax(d, -sphere(x, y - .98, z, .3), .12); return smax(d, -sphere(x, y + 1.0, z, .22), .1); },
    skin: (x, y, z) => { const a = Math.atan2(z, x); const st = noise(a * 9, y * 1.5, 0);
      return mixC(mixC(C('#b8141f'), C('#d93a2a'), fbm(x * 2, y * 2, z * 2)), C('#e8b040'), smoothstep(.62, .9, st) * .6); },
    inside: (x, y, z, d) => { if (d > -.02) return C('#c41a22'); const r = len2(x, z), a = Math.atan2(z, x);
      const star = .2 + .07 * Math.cos(5 * a); if (r < star && Math.abs(y) < .35) return noise(x * 30, y * 30, z * 30) > .8 ? C('#5a3218') : C('#eadcae');
      return mixC(C('#fbefc8'), C('#f4e2a6'), noise(x * 10, y * 10, z * 10)); },
  },
  watermelon: {
    bg: ['#ffeaa6', '#ffbf3f'], shadow: '#6a4506',
    size: [1.5, 1.05, 1.05], line: '#f4ffe9', mat: { rough: .3, inRough: .25, clearcoat: .5, bump: .2, bumpFreq: 15, inBump: .8 },
    sdf: (x, y, z) => ellipsoid(x, y, z, 1.5, 1.05, 1.05),
    skin: (x, y, z) => { const a = Math.atan2(z, y); const s = fract(a / (2 * Math.PI) * 9 + .12 * fbm(x * 3, y * 3, z * 3));
      return s < .45 ? C('#1d5a22') : mixC(C('#5f9f40'), C('#7cb84e'), noise(x * 5, y * 5, z * 5)); },
    inside: (x, y, z, d) => { if (d > -.04) return C('#2d7a2e'); if (d > -.15) return mixC(C('#d8f0c0'), C('#f2fbe6'), smoothstep(-.04, -.15, d));
      const seedRing = Math.abs(d + .5) < .18; if (seedRing && noise(x * 9, y * 14, z * 14) > .8) return C('#1c120c');
      return mixC(C('#ee2f45'), C('#ff6170'), noise(x * 12, y * 12, z * 12)); },
  },
  pizza: {
    bg: ['#b0efe6', '#36b9ab'], shadow: '#063f3a',
    size: [1.85, .17, 1.85], axes: ['x', 'z'], line: '#fff1d0', mat: { rough: .45, inRough: .7, clearcoat: .25, bump: .5, bumpFreq: 18, inBump: .5 },
    pep: Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = i === 0 ? 0 : .45 + (i % 3) * .38; return [Math.cos(a) * r, Math.sin(a) * r]; }),
    sdf(x, y, z) { let d = smin(roundCyl(x, y + .06, z, 1.75, .08, .03), torus(x, y + .03, z, 1.68, .13), .06);
      for (const [px, pz] of this.pep) d = Math.min(d, roundCyl(x - px, y - .035, z - pz, .21, .018, .012)); return d; },
    skin(x, y, z) { const r = len2(x, z); for (const [px, pz] of this.pep) if (len2(x - px, z - pz) < .215 && y > .01) return shade(mixC(C('#a8261c'), C('#c43a26'), noise(x * 12, 0, z * 12)), noise(x * 30, 0, z * 30) > .75 ? .7 : 1);
      if (r > 1.58) return mixC(C('#c9873e'), C('#8f4f1e'), smoothstep(.45, .85, fbm(x * 4, y * 4, z * 4)));
      if (y < -.1) return C('#c99c5e');
      const n = fbm(x * 3, 0, z * 3), sp = noise(x * 9, 0, z * 9);
      return mixC(mixC(C('#f7d36a'), C('#eeb447'), n), C('#b8662a'), smoothstep(.72, .9, sp) * .8); },
    inside(x, y, z, d) { const r = len2(x, z);
      for (const [px, pz] of this.pep) if (len2(x - px, z - pz) < .21 && y > .015) return C('#a3241a');
      if (r < 1.6 && y > .0) return C('#f6d670'); if (r < 1.6 && y > -.022) return C('#b52e1a');
      return noise(x * 25, y * 25, z * 25) > .78 ? C('#e2c58e') : C('#f3e1b6'); },
  },
  cake: {
    bg: ['#d1dcff', '#7b93ff'], shadow: '#1a2766',
    size: [1.3, .78, 1.3], line: '#fff8f8', mat: { rough: .55, inRough: .75, clearcoat: .1, bump: .25, bumpFreq: 10, inBump: .8 },
    sdf: (x, y, z) => roundCyl(x, y, z, 1.3, .78, .12),
    skin: (x, y, z) => { if (y > .7) { const h = hash3(Math.floor(x * 18), 7, Math.floor(z * 18)); if (h > .86) return [C('#ff4f8b'), C('#4fc3ff'), C('#ffd23f'), C('#7bd36b')][Math.floor(h * 100) % 4]; }
      return mixC(C('#fbe3ea'), C('#f6cfdc'), noise(x * 4, y * 4, z * 4)); },
    inside: (x, y, z, d) => { if (d > -.07) return C('#fbe0e8'); const b = fract((y + .78) / 1.56 * 4);
      if (b < .16) return C('#fff4e6'); const choc = Math.floor((y + .78) / 1.56 * 4) % 2 === 0;
      return shade(choc ? C('#5b3020') : C('#f2d48c'), .88 + .2 * noise(x * 20, y * 20, z * 20)); },
  },
  donut: {
    bg: ['#c9f2ff', '#45bde6'], shadow: '#083c55',
    size: [1.3, .46, 1.3], line: '#fff2f6', mat: { rough: .3, inRough: .8, clearcoat: .7, bump: .2, bumpFreq: 12, inBump: .8 },
    sdf: (x, y, z) => len2(len2(x, z) - .85, y / .92) - .44,
    skin: (x, y, z) => { const lim = -.02 + .1 * fbm(x * 4, 0, z * 4);
      if (y > lim) { const h = hash3(Math.floor(x * 16), Math.floor(y * 16), Math.floor(z * 16)); if (h > .9) return [C('#ffffff'), C('#5fc3ff'), C('#ffd23f'), C('#6fd36b')][Math.floor(h * 100) % 4]; return C('#f37aa8'); }
      return Math.abs(y) < .06 ? C('#f2d9a8') : mixC(C('#c9782e'), C('#e09a4a'), noise(x * 5, y * 5, z * 5)); },
    inside: (x, y, z, d) => (d > -.03 ? C('#d58a3e') : shade(C('#f4e2bb'), .85 + .2 * noise(x * 25, y * 25, z * 25))),
  },
};
