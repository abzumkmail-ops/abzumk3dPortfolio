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
export function ellipsoid(x, y, z, a, b, c) { const k0 = len3(x / a, y / b, z / c), k1 = len3(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }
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
    size: [1.09, .85, 1.09], line: '#ffe0d6', mat: { rough: .22, inRough: .15, clearcoat: .8, bump: .15, bumpFreq: 20, inBump: .5 },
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
    bg: ['#f1fbc4', '#bcdc3c'], shadow: '#3c4a08',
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
    bg: ['#c9f2ff', '#45bde6'], shadow: '#083c55',
    size: [1.3, .78, 1.3], line: '#fff8f8', mat: { rough: .55, inRough: .75, clearcoat: .1, bump: .25, bumpFreq: 10, inBump: .8 },
    sdf: (x, y, z) => roundCyl(x, y, z, 1.3, .78, .12),
    skin: (x, y, z) => { if (y > .7) { const h = hash3(Math.floor(x * 18), 7, Math.floor(z * 18)); if (h > .86) return [C('#ff4f8b'), C('#4fc3ff'), C('#ffd23f'), C('#7bd36b')][Math.floor(h * 100) % 4]; }
      return mixC(C('#fbe3ea'), C('#f6cfdc'), noise(x * 4, y * 4, z * 4)); },
    inside: (x, y, z, d) => { if (d > -.07) return C('#fbe0e8'); const b = fract((y + .78) / 1.56 * 4);
      if (b < .16) return C('#fff4e6'); const choc = Math.floor((y + .78) / 1.56 * 4) % 2 === 0;
      return shade(choc ? C('#5b3020') : C('#f2d48c'), .88 + .2 * noise(x * 20, y * 20, z * 20)); },
  },
  donut: {
    bg: ['#e4d2ff', '#9a6bff'], shadow: '#2c1266',
    size: [1.3, .46, 1.3], line: '#fff2f6', mat: { rough: .3, inRough: .8, clearcoat: .7, bump: .2, bumpFreq: 12, inBump: .8 },
    sdf: (x, y, z) => len2(len2(x, z) - .85, y / .92) - .44,
    skin: (x, y, z) => { const lim = -.02 + .1 * fbm(x * 4, 0, z * 4);
      if (y > lim) { const h = hash3(Math.floor(x * 16), Math.floor(y * 16), Math.floor(z * 16)); if (h > .9) return [C('#ffffff'), C('#5fc3ff'), C('#ffd23f'), C('#6fd36b')][Math.floor(h * 100) % 4]; return C('#f37aa8'); }
      return Math.abs(y) < .06 ? C('#f2d9a8') : mixC(C('#c9782e'), C('#e09a4a'), noise(x * 5, y * 5, z * 5)); },
    inside: (x, y, z, d) => (d > -.03 ? C('#d58a3e') : shade(C('#f4e2bb'), .85 + .2 * noise(x * 25, y * 25, z * 25))),
  },
  // ---------- more items ----------
  lemon: {
    bg: ['#c9ccff', '#5a62e6'], shadow: '#141a5c', size: [1.22, .9, .9], line: '#fffbe6', mat: { rough: .42, inRough: .42, clearcoat: .3, bump: 1.5, bumpFreq: 55, inBump: .3 },
    sdf: (x, y, z) => smin(ellipsoid(x, y, z, 1.05, .88, .88), Math.min(sphere(x - 1.06, y, z, .14), sphere(x + 1.06, y, z, .14)), .22),
    skin: (x, y, z) => shade(mixC(C('#f2c414'), C('#ffe04a'), fbm(x * 2, y * 2, z * 2)), .92 + .16 * noise(x * 12, y * 12, z * 12)),
    inside: (x, y, z, d) => citrus(y, x, z, d, { peel: .025, pith: .08, seg: 9, core: .07, mem: .012,
      peelC: C('#f0c21a'), pithC: C('#fff8dc'), fleshC: C('#f5dc5c'), flesh2: C('#fbec95') }),
  },
  kiwi: {
    bg: ['#ffdcbc', '#ff9a4d'], ink: '#5c2a08', ink2: 'rgba(92,42,8,.7)', shadow: '#5c2a08', size: [.95, .72, .72], line: '#fff6e0', mat: { rough: .9, inRough: .3, clearcoat: 0, bump: 2.2, bumpFreq: 75, inBump: .3 },
    sdf: (x, y, z) => ellipsoid(x, y, z, .95, .72, .72),
    skin: (x, y, z) => mixC(C('#7a5a30'), C('#a8844e'), fbm(x * 4, y * 4, z * 4)),
    inside: (x, y, z, d) => { if (d > -.025) return C('#6b5228'); const r = len2(y, z), a = Math.atan2(z, y);
      if (r < .17) return C('#f3f0d2'); if (r < .3) { const s = fract(a / (2 * Math.PI) * 26); if (s < .3 && hash3(Math.floor(a * 4.1), Math.floor(x * 7), 3) > .25) return C('#1b140c'); }
      return mixC(C('#5ea82e'), C('#9fd45e'), .35 + .4 * noise(a * 3, r * 4, x * 2)); },
  },
  avocado: {
    bg: ['#ffc8e6', '#ff5fae'], shadow: '#5c0a38', size: [.78, 1.02, .78], line: '#f6ffe6', mat: { rough: .7, inRough: .45, clearcoat: .1, bump: 2.5, bumpFreq: 30, inBump: .2 },
    sdf: (x, y, z) => smin(sphere(x, y + .25, z, .75), sphere(x, y - .45, z, .5), .5),
    skin: (x, y, z) => shade(mixC(C('#26341a'), C('#3d5222'), fbm(x * 3, y * 3, z * 3)), .85 + .3 * noise(x * 14, y * 14, z * 14)),
    inside: (x, y, z, d) => { if (d > -.025) return C('#2c4a1c'); const dp = sphere(x, y + .25, z, .37);
      if (dp < 0) return dp > -.03 ? C('#a86a3e') : C('#6b3e22'); if (d > -.09) return C('#86bd3a');
      return mixC(C('#bcd85a'), C('#eceb94'), smoothstep(-.1, -.4, d)); },
  },
  strawberry: {
    bg: ['#4c5fa8', '#1c2552'], shadow: '#05081c', size: [.82, .95, .82], line: '#ffe4e4', mat: { rough: .3, inRough: .3, clearcoat: .7, bump: .6, bumpFreq: 25, inBump: .3 },
    sdf: (x, y, z) => { const k = 1 / (.5 + .5 * smoothstep(-1, .45, y)); return smax(ellipsoid(x * k, y, z * k, .8, .95, .8) / k, y - .74, .12); },
    skin: (x, y, z) => { const a = Math.atan2(z, x), r = len2(x, z);
      if (y > .62 && r < .45 * (.5 + .5 * Math.abs(Math.cos(3 * a)))) return C('#3d7d22');
      const u = a * 2.2, cu = Math.floor(u), v = y * 9 + (cu % 2) * .5;
      if (Math.hypot(fract(u) - .5, fract(v) - .5) < .17) return C('#f2cf58');
      return mixC(C('#c4121f'), C('#e6303a'), fbm(x * 3, y * 3, z * 3)); },
    inside: (x, y, z, d) => { if (d > -.06) return C('#d81c2a'); const r = len2(x, z), k = 1 / (.5 + .5 * smoothstep(-1, .45, y));
      if (r * k < .2) return C('#ffe4df'); return mixC(C('#e2303c'), C('#f9a0a0'), smoothstep(-.06, -.4, d) * .9); },
  },
  peach: {
    bg: ['#3f8f66', '#163d2b'], shadow: '#031a0f', size: [1, .95, 1], line: '#fff0e0', mat: { rough: .75, inRough: .35, clearcoat: .05, bump: .4, bumpFreq: 40, inBump: .3 },
    sdf: (x, y, z) => ellipsoid(x, y, z, 1, .95, 1) + .05 * Math.exp(-x * x / .008) * smoothstep(-.5, .6, z),
    skin: (x, y, z) => mixC(C('#ffac58'), C('#d8382e'), clamp(fbm(x * 1.5, y * 1.5, z * 1.5) * 1.2 + y * .3 - .25, 0, 1)),
    inside: (x, y, z, d) => { if (d > -.015) return C('#f09a40'); const dp = ellipsoid(x, y, z, .28, .36, .24);
      if (dp < 0) return shade(C('#7a4024'), .8 + .3 * noise(x * 14, y * 14, z * 14)); if (dp < .1) return C('#e2603a');
      return mixC(C('#ffbe50'), C('#ffd57c'), noise(x * 6, y * 6, z * 6)); },
  },
  bloodorange: {
    bg: ['#7a3a8c', '#2e1036'], shadow: '#0c0310', size: [1.02, .97, 1.02], line: '#fff0e8', mat: { rough: .45, inRough: .4, clearcoat: .3, bump: 1.6, bumpFreq: 50, inBump: .3 },
    sdf: (x, y, z) => ellipsoid(x, y, z, 1.02, .97, 1.02),
    skin: (x, y, z) => mixC(C('#e2621c'), C('#c8362a'), smoothstep(.4, .8, fbm(x * 2, y * 2, z * 2))),
    inside: (x, y, z, d) => citrus(x, y, z, d, { peel: .03, pith: .1, seg: 10, core: .09, mem: .014,
      peelC: C('#e8641c'), pithC: C('#ffe6d6'), fleshC: C('#a8142a'), flesh2: C('#dc3a3a') }),
  },
  dragonfruit: {
    bg: ['#2a7480', '#0c2e34'], shadow: '#021012', size: [.85, 1.0, .85], line: '#fff0f6', mat: { rough: .4, inRough: .3, clearcoat: .4, bump: .5, bumpFreq: 20, inBump: .2 },
    sdf: (x, y, z) => ellipsoid(x, y, z, .85, 1.0, .85),
    skin: (x, y, z) => { const a = Math.atan2(z, x), u = a / (2 * Math.PI) * 7, v = y * 2.6 + (Math.floor(u) % 2) * .5, fv = fract(v), fu = fract(u);
      if (fv > .72 && Math.abs(fu - .5) < (1 - fv) * 1.4) return C('#8cc43a'); return mixC(C('#e0247a'), C('#ff4d96'), noise(x * 4, y * 4, z * 4)); },
    inside: (x, y, z, d) => { if (d > -.035) return C('#e8387e'); if (noise(x * 16, y * 16, z * 16) > .8) return C('#16110f');
      return mixC(C('#fbf6f0'), C('#f2ebe2'), noise(x * 5, y * 5, z * 5)); },
  },
  cheese: {
    bg: ['#9c3048', '#3e0e1c'], shadow: '#12030a', size: [1.25, .55, 1.25], line: '#fff6d6', mat: { rough: .5, inRough: .55, clearcoat: .1, bump: .3, bumpFreq: 15, inBump: .3 },
    sdf: (x, y, z) => { let d = roundCyl(x, y, z, 1.25, .55, .07); for (const [hx, hy, hz, hr] of HOLES) d = Math.max(d, -sphere(x - hx, y - hy, z - hz, hr)); return d; },
    skin: (x, y, z) => (len2(x, z) < 1.2 && Math.abs(y) < .5 ? shade(C('#f6d36a'), .85) : mixC(C('#e9bf4a'), C('#f2cf62'), noise(x * 3, y * 3, z * 3))),
    inside: (x, y, z, d) => (d > -.03 ? C('#e6b844') : mixC(C('#fbe28c'), C('#f8d778'), noise(x * 5, y * 5, z * 5))),
  },
  burger: {
    bg: ['#ffe2e8', '#ff9fb6'], shadow: '#5c1024', ink: '#5c1024', ink2: 'rgba(92,16,36,.7)', size: [1.15, .95, 1.15], line: '#ffffff', mat: { rough: .55, inRough: .6, clearcoat: .15, bump: .6, bumpFreq: 20, inBump: .6 },
    sdf: (x, y, z) => Math.min(...burgerParts(x, y, z)),
    skin: (x, y, z) => { const p = burgerParts(x, y, z), i = p.indexOf(Math.min(...p));
      if (i === 0) { if (y > .3 && hash3(Math.floor(x * 9), Math.floor(y * 9), Math.floor(z * 9)) > .9) return C('#f6ead0'); return mixC(C('#b8621e'), C('#d8893a'), smoothstep(.1, .8, y) * .6 + .2 * noise(x * 4, y * 4, z * 4)); }
      return [null, C('#4fae30'), C('#d42a1e'), C('#ffb22a'), shade(C('#4a2a18'), .8 + .4 * noise(x * 9, y * 9, z * 9)), C('#d08a3c')][i]; },
    inside: (x, y, z, d) => { const p = burgerParts(x, y, z), i = p.indexOf(Math.min(...p));
      return [d > -.04 ? C('#c06a24') : C('#f3dcaa'), C('#9ed86a'), C('#e84a36'), C('#ffbe3a'), C('#6e3c24'), d > -.04 ? C('#c98238') : C('#f3dcaa')][i]; },
  },
  sushi: {
    bg: ['#8a9bc4', '#36456e'], shadow: '#0c1226', size: [1.2, .62, .62], line: '#ffffff', mat: { rough: .45, inRough: .65, clearcoat: .3, bump: .6, bumpFreq: 30, inBump: .8 },
    sdf: (x, y, z) => roundCyl(y, x, z, .6, 1.2, .05),
    skin: (x, y, z) => (Math.abs(x) > 1.17 ? sushiIn(x, y, z) : shade(C('#1e2e20'), .85 + .3 * noise(x * 10, y * 10, z * 10))),
    inside: (x, y, z) => sushiIn(x, y, z),
  },
  egg: {
    bg: ['#3fcf90', '#0e7a50'], shadow: '#03301c', size: [.76, 1.0, .76], line: '#c9a860', mat: { rough: .25, inRough: .4, clearcoat: .6, bump: .1, bumpFreq: 20, inBump: .1 },
    sdf: (x, y, z) => { const k = 1 - .12 * y; return ellipsoid(x, y, z, .74 * k, 1.0, .74 * k); },
    skin: (x, y, z) => mixC(C('#fbf8f0'), C('#f1ece0'), noise(x * 3, y * 3, z * 3)),
    inside: (x, y, z) => { const r = sphere(x, y + .05, z, .42); if (r < 0) return mixC(C('#f6b022'), C('#ffd458'), smoothstep(0, -.3, r)); return C('#fbfaf4'); },
  },
  bread: {
    bg: ['#4f7dff', '#1a37b0'], shadow: '#040f3c', size: [1.3, .75, .8], line: '#fff4e0', mat: { rough: .7, inRough: .85, clearcoat: 0, bump: 1, bumpFreq: 20, inBump: 1 },
    sdf: (x, y, z) => smin(box(x, y + .25, z, 1.25, .45, .75, .2), ellipsoid(x, y - .05, z, 1.22, .68, .76), .15),
    skin: (x, y, z) => { if (y > .45 && noise(x * 5, 0, z * 5) > .75) return C('#e8d6b8'); return mixC(C('#9a521e'), C('#c47a34'), fbm(x * 3, y * 3, z * 3)); },
    inside: (x, y, z, d) => (d > -.05 ? C('#a05a24') : noise(x * 14, y * 14, z * 14) > .78 ? C('#d9c294') : C('#f2dfb8')),
  },
  // ---------- satisfying non-food items ----------
  kineticsand: {
    bg: ['#cdf3d4', '#4fc485'], ink: '#0f4228', ink2: 'rgba(15,66,40,.7)', shadow: '#0f4228', size: [.95, .95, .95], line: '#ffffff', sound: 'sand',
    mat: { rough: 1, inRough: 1, clearcoat: 0, bump: 3, bumpFreq: 110, inBump: 3 },
    sdf: (x, y, z) => box(x, y, z, .95, .95, .95, .07),
    skin: (x, y, z) => sandLayer(y, .96 + .08 * noise(x * 40, y * 40, z * 40)),
    inside: (x, y, z) => sandLayer(y, .9 + .1 * noise(x * 40, y * 40, z * 40)),
  },
  soap: {
    bg: ['#7a3a8c', '#2e1036'], shadow: '#0c0310', size: [1.25, .45, .8], line: '#ffffff', sound: 'hard',
    mat: { rough: .3, inRough: .4, clearcoat: .6, bump: .15, bumpFreq: 10, inBump: .1 },
    sdf: (x, y, z) => box(x, y, z, 1.25, .45, .8, .26),
    skin: (x, y, z) => mixC(C('#8fe0dc'), C('#b8efe9'), noise(x * 2, y * 2, z * 2)),
    inside: (x, y, z, d) => { if (d > -.04) return C('#9fe6e1'); const sw = Math.sin(x * 3.5 + 2.2 * noise(x * 1.5, y * 3, z * 1.5) * 3) * .5 + .5;
      if (Math.abs(y - .12 + .1 * sw) < .05) return C('#ffffff'); if (sw > .78) return C('#ffb3cf'); return mixC(C('#7fd8d2'), C('#a6ece6'), sw); },
  },
  candle: {
    bg: ['#3f8f66', '#163d2b'], shadow: '#031a0f', size: [.76, 1.0, .76], line: '#fff4f6', sound: 'hard',
    mat: { rough: .35, inRough: .5, clearcoat: .3, bump: .2, bumpFreq: 12, inBump: .2 },
    sdf: (x, y, z) => Math.min(roundCyl(x, y + .04, z, .75, .92, .06), roundCyl(x, y - .92, z, .028, .08, .01)),
    skin: (x, y, z) => (len2(x, z) < .04 && y > .84 ? C('#1c1410') : y > .86 ? C('#f6b6c6') : mixC(C('#e2486e'), C('#ee6a8a'), noise(x * 3, y * 3, z * 3))),
    inside: (x, y, z, d) => (len2(x, z) < .035 ? C('#1c1410') : d > -.07 ? C('#e85a7c') : mixC(C('#fbf0dc'), C('#f4e4c8'), noise(x * 4, y * 9, z * 4))),
  },
  crayon: {
    bg: ['#4f7dff', '#1a37b0'], shadow: '#040f3c', size: [1.2, .55, .75], line: '#ffffff', sound: 'hard',
    mat: { rough: .55, inRough: .6, clearcoat: .15, bump: .3, bumpFreq: 25, inBump: .3 },
    sdf: (x, y, z) => box(x, y, z, 1.2, .55, .75, .06),
    skin: (x, y, z) => rainbow(Math.floor((x + 1.2) / 2.4 * 8), .95 + .08 * noise(x * 10, y * 10, z * 10)),
    inside: (x, y, z) => rainbow(Math.floor((x + 1.2) / 2.4 * 8), .9 + .1 * noise(x * 10, y * 10, z * 10)),
  },
  clayball: {
    bg: ['#f1fbc4', '#bcdc3c'], ink: '#3c4a08', ink2: 'rgba(60,74,8,.7)', shadow: '#3c4a08', size: [1, 1, 1], line: '#ffffff', sound: 'sand',
    mat: { rough: .6, inRough: .55, clearcoat: .05, bump: .5, bumpFreq: 18, inBump: .4 },
    sdf: (x, y, z) => sphere(x, y, z, 1),
    skin: (x, y, z) => rainbow(6, 1),
    inside: (x, y, z) => rainbow(Math.min(6, Math.floor((len3(x, y, z) + .05 * noise(x * 4, y * 4, z * 4)) * 7)), 1),
  },
};
// the 20 videos rendered by default (the rest of ITEMS stay available)
export const LINEUP = ['lime', 'orange', 'watermelon', 'pizza', 'cake', 'donut', 'lemon', 'kiwi', 'avocado', 'strawberry',
  'dragonfruit', 'cheese', 'burger', 'sushi', 'egg', 'kineticsand', 'soap', 'candle', 'crayon', 'clayball'];
const RAINBOW = ['#e8344a', '#ff8a2a', '#ffd43a', '#5cc85a', '#2fb4e8', '#4a62e0', '#9a52d8', '#ff6fb0'].map(C);
function rainbow(i, k) { return shade(RAINBOW[clamp(i, 0, 7)], k); }
function sandLayer(y, k) { const L = ['#f7a8c8', '#c9a8f2', '#9cc8f5', '#8fe0d0']; return shade(C(L[clamp(Math.floor((y + .95) / 1.9 * 4), 0, 3)]), k); }

// helpers for the multi-part items
const HOLES = Array.from({ length: 16 }, (_, i) => { const a = hash3(i, 1, 1) * 6.28, r = Math.sqrt(hash3(i, 2, 2)) * 1.05;
  return [Math.cos(a) * r, (hash3(i, 3, 3) - .5) * .8, Math.sin(a) * r, .1 + .14 * hash3(i, 4, 4)]; });
function burgerParts(x, y, z) {
  const a = Math.atan2(z, x);
  return [smax(ellipsoid(x, y + .03, z, 1.05, .93, 1.05), -(y + .02), .06), // 0 top bun
    roundCyl(x, y + .13, z, 1.1 + .06 * Math.sin(9 * a), .045, .04),         // 1 lettuce
    roundCyl(x, y + .07, z, .95, .035, .03),                                 // 2 tomato
    box(x, y + .2, z, .98, .025, .98, .02),                                  // 3 cheese
    roundCyl(x, y + .38, z, 1.08, .16, .1),                                  // 4 patty
    roundCyl(x, y + .72, z, 1.0, .2, .15)];                                  // 5 bottom bun
}
function sushiIn(x, y, z) { const r = len2(y, z);
  if (r > .56) return C('#1a2a1c'); if (r > .25) return shade(C('#f6f3ea'), .92 + .1 * noise(x * 14, y * 14, z * 14));
  return Math.atan2(z, y) > 0 ? C('#ff8a5b') : (r < .12 ? C('#a8d860') : C('#5fae3a')); }
