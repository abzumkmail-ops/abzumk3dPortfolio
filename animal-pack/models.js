// Animal Pack: 20 rigged stud-style animals with Idle + Walk animations (Roblox ready).
// Every animal is built on a skeleton (T.bone): Root > Body > Head / legs / tail / ears / wings.
// Front = +Z, Y up, rests on Y = 0. Animal's left side = +X.
export const PACK = { title: 'Animal Pack', slug: 'animal' };

const PI = Math.PI, TAU = PI * 2;
const sh = (hex, f) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
const BASE = { cheek: '#ff8fb0', nose: '#2b2030', mouth: '#3a1030', hoof: '#3a2f2a', white: '#ffffff', black: '#26262e', pink: '#ffb3c6', horn: '#f4ead2', beak: '#ffb02a' };

// ---------------------------------------------------------------- quadruped
function quad(T, o) {
  const { L = 1, W = .6, H = .55, legH = .35, legW = .2, hW = .62, hH = .56, hL = .5, headY = 0, headZ = 0, neck = 0, neckRx = 0,
    leg = 'body', hoof = 'hoof', belly = 'belly', head = 'body', snout = 'snout', sw = .3, shh = .2, sl = .12, eye = .12, ears = 'pointy', earKey = 'body', earIn = 'pink', tail = 'short', tailKey = 'body' } = o;
  const P = { L, W, H, legH, hW, hH, hL };
  P.body = T.bone(null, 'Body', 0, legH + H / 2, 0);
  T.b(P.body, 'body', 'body', W, H, L);
  if (belly) T.b(P.body, 'belly', belly, W + .02, H * .3, L * .8, 0, -H / 2 + H * .15 - .02, 0);
  P.legs = [];
  for (const [fz, n] of [[1, 'F'], [-1, 'B']]) for (const s of T.LR) {
    const g = T.bone(P.body, `Leg${n}${s > 0 ? 'L' : 'R'}`, s * (W / 2 - legW / 2 - .02), -H / 2 + .08, fz * (L / 2 - legW / 2 - .05));
    const lh = legH + .08;
    T.b(g, 'leg', leg, legW, lh, legW, 0, -lh / 2, 0);
    if (hoof) T.b(g, 'foot', hoof, legW + .03, Math.min(.1, legH * .25), legW + .03, 0, -lh + Math.min(.1, legH * .25) / 2, .015);
    P.legs.push(g);
  }
  // head (optionally on a neck that is part of the head bone, so the whole neck sways)
  P.head = T.bone(P.body, 'Head', 0, H / 2 - .12 + headY, L / 2 - .1 + headZ);
  let hy = hH / 2 - .1, hz = hL / 2 - .02;
  if (neck) {
    const ng = T.g(P.head, 'neck_pivot', 0, 0, 0, neckRx, 0, 0);
    T.b(ng, 'neck', 'body', o.neckW || .3, neck + .2, o.neckW || .3, 0, neck / 2, 0);
    if (o.mane) T.b(ng, 'mane', o.mane, .12, neck + .1, .14, 0, neck / 2 + .05, -(o.neckW || .3) / 2 - .03);
    const c = Math.cos(neckRx), s2 = Math.sin(neckRx); hy = neck * c + hH * .2; hz = -neck * s2 + hL / 2 - .12;
  }
  P.hy = hy; P.hz = hz; P.hf = hz + hL / 2;
  T.b(P.head, 'head', head, hW, hH, hL, 0, hy, hz);
  const ey = hy + hH * .12; P.ey = ey;
  T.feyes(P.head, hW * .25, ey, P.hf + .005, eye);
  for (const s of T.LR) T.b(P.head, 'cheek', 'cheek', eye * .9, eye * .45, .02, s * hW * .34, ey - eye * 1.3, P.hf + .006);
  if (snout) {
    const sy = hy - hH * .2; P.sy = sy;
    T.b(P.head, 'snout', snout, sw, shh, sl, 0, sy, P.hf + sl / 2 - .01);
    T.b(P.head, 'nose', 'nose', sw * .42, shh * .34, .04, 0, sy + shh * .26, P.hf + sl);
    T.b(P.head, 'mouth', 'mouth', sw * .36, .03, .02, 0, sy - shh * .22, P.hf + sl - .002);
  }
  // ears
  const eyTop = hy + hH / 2;
  for (const s of T.LR) {
    const n = `Ear${s > 0 ? 'L' : 'R'}`, ex = s * hW * .3;
    if (ears === 'pointy') { const g = T.bone(P.head, n, ex, eyTop - .02, hz - hL * .1); T.b(g, 'ear', earKey, hW * .26, hH * .26, .08, 0, hH * .1, 0); T.b(g, 'ear', earKey, hW * .14, hH * .16, .08, s * -.01, hH * .3, 0); T.b(g, 'ear_in', earIn, hW * .12, hH * .16, .02, 0, hH * .12, .045); }
    if (ears === 'flop') { const g = T.bone(P.head, n, s * (hW / 2 + .02), eyTop - .06, hz - hL * .05); T.b(g, 'ear', earKey, .08, hH * .62, hL * .4, s * .02, -hH * .26, 0); }
    if (ears === 'round') { const g = T.bone(P.head, n, s * hW * .34, eyTop, hz - hL * .1); T.b(g, 'ear', earKey, hW * .26, hW * .24, .1, 0, hW * .08, 0); T.b(g, 'ear_in', earIn, hW * .13, hW * .12, .02, 0, hW * .07, .055); }
    if (ears === 'long') { const g = T.bone(P.head, n, s * hW * .2, eyTop - .02, hz - hL * .15); T.b(g, 'ear', earKey, hW * .24, hH * 1.1, .08, 0, hH * .55, 0); T.b(g, 'ear_in', earIn, hW * .12, hH * .8, .02, 0, hH * .55, .045); }
    if (ears === 'side') { const g = T.bone(P.head, n, s * (hW / 2), eyTop - hH * .22, hz - hL * .15); T.b(g, 'ear', earKey, hW * .3, .1, .16, s * hW * .14, 0, 0); T.b(g, 'ear_in', earIn, hW * .2, .02, .1, s * hW * .16, .05, 0); }
    if (ears === 'big') { const g = T.bone(P.head, n, s * (hW / 2), hy + hH * .05, hz - hL * .15); T.b(g, 'ear', earKey, .08, hH * 1.1, hL * .9, s * .05, 0, -hL * .3); T.b(g, 'ear_in', earIn, .02, hH * .8, hL * .6, s * .095, 0, -hL * .25); }
  }
  // tail
  const tg = T.bone(P.body, 'Tail', 0, H * .22, -L / 2 + .02); P.tail = tg;
  if (tail === 'short') T.b(tg, 'tail', tailKey, .14, .14, .2, 0, .02, -.1);
  if (tail === 'long') { T.b(tg, 'tail', tailKey, .12, .12, .5, 0, .14, -.22, -.6, 0, 0); }
  if (tail === 'bushy') { T.b(tg, 'tail', tailKey, .26, .26, .5, 0, .1, -.26, -.5, 0, 0); T.b(tg, 'tail_tip', 'white', .2, .2, .16, 0, .29, -.54, -.5, 0, 0); }
  if (tail === 'tuft') { T.b(tg, 'tail', tailKey, .07, .07, .55, 0, -.1, -.24, .45, 0, 0); T.b(tg, 'tail_tuft', o.tuft || 'tuft', .14, .2, .14, 0, -.25, -.47); }
  if (tail === 'curl') { T.b(tg, 'tail', tailKey, .07, .07, .16, 0, .04, -.08); T.b(tg, 'tail', tailKey, .07, .16, .07, 0, .1, -.16); T.b(tg, 'tail', tailKey, .07, .07, .1, 0, .16, -.1); }
  if (tail === 'puff') T.b(tg, 'tail', o.puff || 'white', .22, .22, .18, 0, .04, -.06);
  return P;
}
// thin rings around the body (stripes) and flat spots
const ring = (T, P, key, z, l = .07, f = .62) => T.b(P.body, 'stripe', key, P.W + .014, P.H * f + .007, l, 0, P.H * (1 - f) / 2 + .004, z);
const spot = (T, P, key, side, y, z, w, h) => side === 0 ? T.b(P.body, 'spot', key, w, .02, h, y, P.H / 2 + .006, z) : T.b(P.body, 'spot', key, .02, h, w, side * (P.W / 2 + .006), y, z);

// ---------------------------------------------------------------- birds (two legs, wings)
function bird(T, o) {
  const { W = .56, H = .6, L = .62, legH = .2, hW = .5, hH = .44, hL = .42, chest = 'belly', legKey = 'beak', wingKey = 'wing', eye = .11, headY = 0, headZ = 0 } = o;
  const P = { W, H, L, legH, hW, hH, hL };
  P.body = T.bone(null, 'Body', 0, legH + H / 2, 0);
  T.b(P.body, 'body', 'body', W, H, L);
  if (chest) T.b(P.body, 'chest', chest, W * .72, H * .7, .04, 0, -H * .08, L / 2 + .01);
  for (const s of T.LR) {
    const g = T.bone(P.body, `Leg${s > 0 ? 'L' : 'R'}`, s * W * .22, -H / 2 + .04, .02);
    T.b(g, 'leg', legKey, .08, legH + .04, .08, 0, -(legH + .04) / 2, 0);
    T.b(g, 'foot', legKey, .2, .05, .26, 0, -legH - .015, .07);
    const w = T.bone(P.body, `Wing${s > 0 ? 'L' : 'R'}`, s * (W / 2), H * .2, -.02);
    T.b(w, 'wing', wingKey, .08, H * .6, L * .62, s * .04, -H * .24, -.04);
    T.b(w, 'wing_tip', o.wingTip || wingKey, .08, H * .2, L * .3, s * .04, -H * .56, -.14);
  }
  P.head = T.bone(P.body, 'Head', 0, H / 2 - .06 + headY, L * .12 + headZ);
  const hy = hH / 2 - .02, hz = .04; P.hy = hy; P.hz = hz; P.hf = hz + hL / 2;
  T.b(P.head, 'head', o.head || 'body', hW, hH, hL, 0, hy, hz);
  T.feyes(P.head, hW * .24, hy + hH * .1, P.hf + .005, eye);
  for (const s of T.LR) T.b(P.head, 'cheek', 'cheek', eye * .8, eye * .4, .02, s * hW * .36, hy - hH * .14, P.hf + .006);
  P.tail = T.bone(P.body, 'Tail', 0, -H * .05, -L / 2);
  return P;
}

// ---------------------------------------------------------------- animation clips
// sample(t) -> { boneName: { r:[rx,ry,rz], p:[dx,dy,dz] } }, every curve loops (integer multiples of the base frequency)
function clips(kind, S, o = {}) {
  const leg = o.leg ?? .45, bob = (o.bob ?? .025) * S;
  const idle = { name: 'Idle', dur: o.idleDur ?? 3, sample(t) {
    const w = TAU * t / this.dur, tw = Math.max(0, Math.sin(w * 3 - 1)) ** 8;
    const f = { Body: { p: [0, .008 * S * Math.sin(w * 2), 0], r: [.015 * Math.sin(w * 2), 0, 0] },
      Head: { r: [.06 * Math.sin(w * 2) - .02, .28 * Math.sin(w), .05 * Math.sin(w)] },
      Tail: { r: [.08 * Math.sin(w * 2), (o.tailWag ?? .25) * Math.sin(w * 3), 0] },
      EarL: { r: [-.25 * tw, 0, .12 * tw] }, EarR: { r: [-.1 * tw, 0, -.05 * tw] },
      WingL: { r: [0, 0, .06 * Math.sin(w * 2)] }, WingR: { r: [0, 0, -.06 * Math.sin(w * 2)] },
      Trunk: { r: [.12 * Math.sin(w * 2), .15 * Math.sin(w), 0] } };
    if (kind === 'bird') f.Head.p = [0, 0, .015 * S * Math.sin(w * 4)];
    return f;
  } };
  let walk;
  if (kind === 'hop') walk = { name: 'Walk', dur: o.walkDur ?? .8, sample(t) {
    const w = TAU * t / this.dur, h = Math.max(0, Math.sin(w)), c = Math.sin(w);
    return { Body: { p: [0, .18 * S * h, 0], r: [-.25 * c, 0, 0] }, LegFL: { r: [-.6 * h, 0, 0] }, LegFR: { r: [-.6 * h, 0, 0] },
      LegBL: { r: [.7 * h, 0, 0] }, LegBR: { r: [.7 * h, 0, 0] }, EarL: { r: [-.35 * h, 0, 0] }, EarR: { r: [-.35 * h, 0, 0] }, Head: { r: [.15 * c, 0, 0] }, Tail: { r: [.2 * h, 0, 0] } };
  } };
  else if (kind === 'bird') walk = { name: 'Walk', dur: o.walkDur ?? .8, sample(t) {
    const w = TAU * t / this.dur, s = Math.sin(w), wad = o.waddle ?? .1;
    return { Body: { p: [0, bob * Math.abs(Math.cos(w)), 0], r: [0, .06 * s, wad * s] },
      LegL: { r: [leg * s, 0, 0] }, LegR: { r: [-leg * s, 0, 0] },
      WingL: { r: [0, 0, (o.flap ?? .18) * (1 - Math.cos(w * 2)) / 2] }, WingR: { r: [0, 0, -(o.flap ?? .18) * (1 - Math.cos(w * 2)) / 2] },
      Head: { p: [0, 0, (o.peck ?? .03) * S * Math.sin(w * 2)], r: [0, 0, -wad * .6 * s] }, Tail: { r: [0, .25 * s, 0] } };
  } };
  else walk = { name: 'Walk', dur: o.walkDur ?? 1, sample(t) {
    const w = TAU * t / this.dur, a = leg * Math.sin(w), b2 = leg * Math.sin(w + PI);
    return { Body: { p: [0, bob * (1 - Math.cos(w * 2)) / 2, 0], r: [.02 * Math.sin(w * 2), 0, .03 * Math.sin(w)] },
      LegFL: { r: [a, 0, 0] }, LegBR: { r: [a, 0, 0] }, LegFR: { r: [b2, 0, 0] }, LegBL: { r: [b2, 0, 0] },
      Head: { r: [.07 * Math.sin(w * 2 + .6), .05 * Math.sin(w), 0] }, Tail: { r: [.1 * Math.sin(w * 2), (o.tailWag ?? .3) * Math.sin(w * 2), 0] },
      EarL: { r: [.12 * Math.sin(w * 2), 0, 0] }, EarR: { r: [.12 * Math.sin(w * 2 + .5), 0, 0] }, Trunk: { r: [.2 * Math.sin(w), .1 * Math.sin(w * 2), 0] } };
  } };
  return [idle, walk];
}

const DEFS_RAW = [];
const A = (group, name, size, pal, kind, build, co = {}, extra = {}) => DEFS_RAW.push({ group, name, size, pal: { ...BASE, ...pal }, kind, build, co, ...extra });

// ---------------------------------------------------------------- Pets & farm
A('Pets', 'Dog', 1.0, { body: '#e0a24a', belly: '#fff0d6', snout: '#fff0d6', ear: '#a8682a', collar: '#e8302c', tag: '#ffd21f' }, 'quad', (T) => {
  const P = quad(T, { ears: 'flop', earKey: 'ear', tail: 'long', snout: 'snout', sw: .32, shh: .2, sl: .14 });
  T.b(P.head, 'collar', 'collar', P.hW * .7, .08, .2, 0, P.hy - P.hH / 2 - .02, P.hz - .05); T.b(P.head, 'tag', 'tag', .08, .08, .03, 0, P.hy - P.hH / 2 - .08, P.hz + .06);
  T.b(P.head, 'tongue', 'pink', .1, .03, .08, 0, P.sy - .12, P.hf + .1);
  spot(T, P, 'ear', 1, .05, -.15, .26, .22); spot(T, P, 'ear', 0, .1, -.25, .22, .2);
});
A('Pets', 'Cat', .8, { body: '#ff9a3a', belly: '#fff1dc', snout: '#fff1dc', stripe: '#d8641a', whisker: '#ffffff' }, 'quad', (T) => {
  const P = quad(T, { L: .9, W: .5, H: .45, legH: .3, legW: .16, hW: .56, hH: .5, hL: .42, ears: 'pointy', tail: 'long', sw: .24, shh: .14, sl: .06, eye: .12 });
  for (const z of [-.25, 0, .25]) ring(T, P, 'stripe', z);
  for (const s of T.LR) for (const y of [0, .04]) T.b(P.head, 'whisker', 'whisker', .14, .015, .015, s * .2, P.sy + y, P.hf + .07);
  T.b(P.head, 'forehead_stripe', 'stripe', .06, .12, .02, 0, P.hy + P.hH * .34, P.hf + .006);
}, { tailWag: .4 });
A('Farm', 'Cow', 2.0, { body: '#ffffff', belly: '#ffffff', snout: '#ffb3c6', spot: '#2b2d38', tuft: '#2b2d38', udder: '#ffb3c6', bell: '#ffc21f', earIn: '#ffb3c6' }, 'quad', (T) => {
  const P = quad(T, { L: 1.3, W: .7, H: .62, legH: .45, legW: .22, hW: .6, hH: .54, hL: .48, ears: 'side', earIn: 'earIn', tail: 'tuft', sw: .5, shh: .24, sl: .14, belly: null, snout: 'snout' });
  for (const s of T.LR) { T.b(P.head, 'horn', 'horn', .08, .14, .08, s * P.hW * .3, P.hy + P.hH / 2 + .06, P.hz - .1); T.b(P.head, 'horn_tip', 'horn', .06, .06, .06, s * P.hW * .36, P.hy + P.hH / 2 + .14, P.hz - .1); }
  for (const s of T.LR) T.b(P.head, 'nostril', 'nose', .06, .05, .02, s * .1, P.sy + .03, P.hf + .14);
  spot(T, P, 'spot', 1, .08, .2, .4, .3); spot(T, P, 'spot', -1, -.02, -.25, .36, .32); spot(T, P, 'spot', 0, -.18, -.35, .3, .4); spot(T, P, 'spot', 0, .2, .3, .26, .28);
  T.b(P.body, 'udder', 'udder', .3, .12, .3, 0, -P.H / 2 - .05, -.3); for (const s of T.LR) T.b(P.head, 'bell', 'bell', .14, .14, .14, 0, P.hy - P.hH / 2 - .08, P.hz - .02);
  T.b(P.head, 'head_spot', 'spot', .2, .16, .02, .12, P.hy + .1, P.hf + .006);
}, { leg: .35, walkDur: 1.2, tailWag: .2 });
A('Farm', 'Pig', 1.2, { body: '#ffa8c0', belly: '#ffc4d4', snout: '#ff8aa8', nose: '#c85a7a', earIn: '#ff8aa8' }, 'quad', (T) => {
  const P = quad(T, { L: 1.0, W: .7, H: .6, legH: .22, legW: .18, hW: .64, hH: .56, hL: .46, ears: 'pointy', earIn: 'earIn', tail: 'curl', sw: .3, shh: .22, sl: .12, hoof: 'nose' });
  for (const s of T.LR) T.b(P.head, 'nostril', 'mouth', .06, .08, .02, s * .065, P.sy, P.hf + .12);
  T.b(P.body, 'mud', 'nose', .02, .14, .24, -P.W / 2 - .006, -.08, .1);
}, { leg: .5, walkDur: .8, bob: .02 });
A('Farm', 'Sheep', 1.2, { body: '#f8f6f0', wool: '#ffffff', face: '#3a3240', snout: '#3a3240', belly: '#ece8de', earIn: '#ff9ab4', leg: '#3a3240' }, 'quad', (T) => {
  const P = quad(T, { L: 1.0, W: .72, H: .66, legH: .32, legW: .16, hW: .46, hH: .5, hL: .42, head: 'face', leg: 'leg', ears: 'side', earKey: 'face', earIn: 'earIn', tail: 'puff', sw: .24, shh: .16, sl: .06, snout: null, belly: null, eye: .1 });
  for (const [x, y, z] of [[.2, .3, .2], [-.2, .3, .25], [0, .32, -.05], [.22, .28, -.3], [-.22, .3, -.25], [0, .3, .4], [.36, .05, 0], [-.36, .05, .1], [.36, 0, -.3], [-.36, 0, -.32]]) T.b(P.body, 'wool', 'wool', .3, .22, .3, x, y, z);
  T.b(P.head, 'wool_top', 'wool', .42, .16, .3, 0, P.hy + P.hH / 2 + .02, P.hz - .02);
  T.b(P.head, 'mouth', 'mouth', .1, .03, .02, 0, P.hy - P.hH * .3, P.hf + .006); T.b(P.head, 'nose', 'pink', .1, .06, .02, 0, P.hy - P.hH * .18, P.hf + .006);
}, { leg: .4, walkDur: 1.0 });
A('Farm', 'Horse', 2.4, { body: '#a8683a', belly: '#c88a5a', snout: '#d8a878', mane: '#4a2a18', tuft: '#4a2a18', hoof: '#2b2420', blaze: '#ffffff' }, 'quad', (T) => {
  const P = quad(T, { L: 1.4, W: .56, H: .56, legH: .8, legW: .18, hW: .38, hH: .4, hL: .62, neck: .55, neckRx: -.35, neckW: .3, mane: 'mane', headY: -.05, headZ: -.02, ears: 'pointy', earIn: 'mane', tail: 'tuft', tailKey: 'mane', tuft: 'mane', sw: .34, shh: .24, sl: .06, eye: .09 });
  T.b(P.head, 'blaze', 'blaze', .1, .26, .02, 0, P.hy + .02, P.hf + .006);
  T.b(P.head, 'forelock', 'mane', .16, .12, .1, 0, P.hy + P.hH / 2, P.hz + .08);
  T.b(P.tail, 'tail_long', 'mane', .14, .55, .14, 0, -.25, -.14, .2, 0, 0);
}, { leg: .38, walkDur: 1.1, bob: .03 });
A('Pets', 'Bunny', .6, { body: '#f4f0f2', belly: '#ffffff', snout: '#ffffff', earIn: '#ffb3c6', nose: '#ff7aa0' }, 'hop', (T) => {
  const P = quad(T, { L: .62, W: .5, H: .46, legH: .14, legW: .16, hW: .5, hH: .46, hL: .42, headY: .08, ears: 'long', earIn: 'earIn', tail: 'puff', sw: .2, shh: .12, sl: .06, hoof: null, eye: .12 });
  for (const s of T.LR) T.b(P.head, 'tooth', 'white', .04, .06, .02, s * .025, P.sy - .1, P.hf + .05);
  for (const g of P.legs.slice(2)) T.b(g, 'big_foot', 'body', .18, .08, .3, 0, -.18, .08);
});
A('Pets', 'Turtle', .8, { body: '#7ed05a', belly: '#f4e6a0', shell: '#3f8a3a', shell2: '#2f6a2a', snout: '#7ed05a', hoof: '#5aa83f' }, 'quad', (T) => {
  const P = quad(T, { L: .7, W: .56, H: .26, legH: .12, legW: .18, hW: .32, hH: .3, hL: .32, headY: -.04, headZ: .08, ears: 'none', tail: 'short', snout: null, belly: 'belly', eye: .09 });
  for (const [w, h, d, y] of [[.86, .12, .96, .17], [.72, .12, .8, .29], [.5, .08, .56, .38]]) T.b(P.body, 'shell', 'shell', w, h, d, 0, y, 0);
  for (const [x, z] of [[0, 0], [.22, .2], [-.22, .2], [.22, -.2], [-.22, -.2]]) T.b(P.body, 'scute', 'shell2', .16, .02, .16, x, x === 0 ? .43 : .355, z);
  T.b(P.head, 'smile', 'mouth', .1, .025, .02, 0, P.hy - .08, P.hf + .005);
}, { leg: .35, walkDur: 2.0, bob: .006, tailWag: .3 });

// ---------------------------------------------------------------- Wild
A('Wild', 'Fox', .9, { body: '#ff7a1f', belly: '#ffffff', snout: '#ffffff', sock: '#2b2030', earIn: '#2b2030' }, 'quad', (T) => {
  const P = quad(T, { L: .9, W: .46, H: .42, legH: .3, legW: .14, hW: .52, hH: .46, hL: .44, ears: 'pointy', earIn: 'earIn', tail: 'bushy', leg: 'sock', hoof: 'sock', sw: .22, shh: .14, sl: .16, eye: .11 });
  T.b(P.head, 'face_white', 'white', P.hW * .8, P.hH * .3, .02, 0, P.hy - P.hH * .3, P.hf + .005);
}, { tailWag: .35 });
A('Wild', 'Bear', 1.8, { body: '#8a5232', belly: '#c89068', snout: '#d8a878', earIn: '#c89068' }, 'quad', (T) => {
  const P = quad(T, { L: 1.2, W: .8, H: .72, legH: .36, legW: .26, hW: .66, hH: .6, hL: .5, ears: 'round', earIn: 'earIn', tail: 'short', sw: .3, shh: .22, sl: .14, hoof: 'snout', eye: .11 });
  T.b(P.body, 'hump', 'body', P.W * .8, .12, .4, 0, P.H / 2 + .04, .25);
}, { leg: .35, walkDur: 1.2, bob: .03 });
A('Wild', 'Panda', 1.6, { body: '#ffffff', belly: '#ffffff', snout: '#ffffff', black: '#26262e', earIn: '#3a3a44', bamboo: '#7ed05a' }, 'quad', (T) => {
  const P = quad(T, { L: 1.1, W: .8, H: .7, legH: .32, legW: .26, hW: .68, hH: .62, hL: .52, leg: 'black', hoof: 'black', ears: 'round', earKey: 'black', earIn: 'earIn', tail: 'short', tailKey: 'black', sw: .28, shh: .2, sl: .1, eye: .1, belly: null });
  T.b(P.body, 'shoulder_band', 'black', P.W + .014, P.H * .5, .3, 0, -P.H * .05, .32);
  for (const s of T.LR) T.b(P.head, 'eye_patch', 'black', .2, .22, .02, s * P.hW * .25, P.ey - .02, P.hf + .002, 0, 0, s * -.3);
  T.b(P.head, 'bamboo', 'bamboo', .5, .05, .05, .1, P.sy - .08, P.hf + .12);
  for (const x of [-.1, .2]) T.b(P.head, 'bamboo_leaf', 'bamboo', .12, .02, .07, x + .1, P.sy - .02, P.hf + .14, 0, .5, 0);
}, { leg: .32, walkDur: 1.3 });
A('Wild', 'Lion', 2.0, { body: '#f2b24a', belly: '#ffe0a0', snout: '#ffe0a0', mane: '#b8621f', mane2: '#8a4a1a', tuft: '#8a4a1a', earIn: '#b8621f' }, 'quad', (T) => {
  const P = quad(T, { L: 1.3, W: .62, H: .58, legH: .5, legW: .2, hW: .56, hH: .52, hL: .46, ears: 'round', earIn: 'earIn', tail: 'tuft', sw: .3, shh: .22, sl: .1, hoof: 'snout', eye: .1 });
  const z = P.hz - .06;
  T.b(P.head, 'mane', 'mane', P.hW + .36, P.hH + .36, .26, 0, P.hy, z - .12);
  for (const [x, y] of [[.42, .24], [-.42, .24], [.42, -.2], [-.42, -.2], [0, .44], [0, -.38]]) T.b(P.head, 'mane_tuft', 'mane2', .22, .22, .2, x, P.hy + y, z - .14);
}, { leg: .38, walkDur: 1.1, tailWag: .2 });
A('Wild', 'Tiger', 2.0, { body: '#ff8a2a', belly: '#ffffff', snout: '#ffffff', stripe: '#26262e', earIn: '#ffffff' }, 'quad', (T) => {
  const P = quad(T, { L: 1.4, W: .58, H: .52, legH: .44, legW: .2, hW: .58, hH: .52, hL: .46, ears: 'round', earIn: 'earIn', tail: 'long', sw: .32, shh: .2, sl: .1, hoof: 'snout', eye: .1 });
  for (const z of [-.45, -.2, .05, .3]) ring(T, P, 'stripe', z, .08, .7);
  for (const s of T.LR) T.b(P.head, 'cheek_stripe', 'stripe', .02, .06, .14, s * (P.hW / 2 + .006), P.hy, P.hz + .05);
  T.b(P.head, 'brow_stripe', 'stripe', .12, .04, .02, 0, P.hy + P.hH * .36, P.hf + .006);
  T.b(P.tail, 'tail_ring', 'stripe', .14, .14, .08, 0, .2, -.34, -.6, 0, 0);
}, { leg: .38, walkDur: 1.1 });
A('Wild', 'Elephant', 3.2, { body: '#9aa3b8', belly: '#b8c0d0', snout: '#9aa3b8', earIn: '#ffb3c6', tusk: '#fff8e6', hoof: '#e8e2d4', tuft: '#5b6170' }, 'quad', (T) => {
  const P = quad(T, { L: 1.5, W: 1.0, H: .9, legH: .55, legW: .34, hW: .76, hH: .72, hL: .56, headY: .05, ears: 'big', earIn: 'earIn', tail: 'tuft', snout: null, eye: .11 });
  const tr = T.bone(P.head, 'Trunk', 0, P.hy - P.hH * .2, P.hf - .02);
  [[.24, .22, .2], [.2, .22, .18], [.17, .24, .16], [.14, .22, .14]].forEach(([w, h, d], i) => T.b(tr, 'trunk', 'body', w, h, d, 0, -i * .2 - .02, .08 + i * .03));
  T.b(tr, 'trunk_tip', 'snout', .16, .08, .2, 0, -.78, .2);
  for (const s of T.LR) { T.b(P.head, 'tusk', 'tusk', .07, .07, .26, s * .2, P.hy - P.hH * .36, P.hf + .08, .4, 0, 0); }
}, { leg: .28, walkDur: 1.5, bob: .015, tailWag: .2 });
A('Wild', 'Giraffe', 4.2, { body: '#ffc84a', belly: '#fff0c8', snout: '#f4d8a0', spot: '#a85a1f', hoof: '#5a3a20', horn: '#a85a1f', mane: '#a85a1f', earIn: '#ffe0a0' }, 'quad', (T) => {
  const P = quad(T, { L: 1.1, W: .5, H: .54, legH: 1.1, legW: .16, hW: .32, hH: .32, hL: .5, neck: 1.6, neckRx: -.18, neckW: .24, mane: 'mane', headZ: .02, ears: 'side', earIn: 'earIn', tail: 'tuft', tuft: 'mane', sw: .26, shh: .16, sl: .04, eye: .08 });
  for (const s of T.LR) { T.b(P.head, 'ossicone', 'horn', .06, .16, .06, s * .08, P.hy + P.hH / 2 + .08, P.hz - .12); T.b(P.head, 'ossicone_tip', 'mane', .09, .06, .09, s * .08, P.hy + P.hH / 2 + .18, P.hz - .12); }
  for (const [s, y, z] of [[1, .05, .3], [1, -.1, -.1], [1, .12, -.35], [-1, 0, .25], [-1, .12, -.15], [-1, -.08, -.38], [0, .3, .2], [0, -.2, -.1]]) spot(T, P, 'spot', s, y, z, .2, .16);
  const ng = P.head.children.find((c) => c.name === 'neck_pivot');
  for (const [s, y] of [[1, .4], [-1, .8], [1, 1.2], [-1, 1.5]]) T.b(ng, 'neck_spot', 'spot', .02, .16, .16, s * .126, y, 0);
}, { leg: .32, walkDur: 1.4, bob: .015, tailWag: .25 });
A('Wild', 'Deer', 1.8, { body: '#c07a3a', belly: '#f4e0c8', snout: '#2b2030', spot: '#fff4e0', antler: '#e8d4a8', earIn: '#f4e0c8' }, 'quad', (T) => {
  const P = quad(T, { L: 1.0, W: .46, H: .46, legH: .7, legW: .13, hW: .38, hH: .38, hL: .44, neck: .3, neckRx: -.25, neckW: .2, ears: 'pointy', earIn: 'earIn', tail: 'puff', sw: .16, shh: .1, sl: .04, eye: .09, hoof: 'snout' });
  for (const s of T.LR) { const a = T.g(P.head, 'antler', s * .1, P.hy + P.hH / 2, P.hz - .08, 0, 0, s * -.3); T.b(a, 'antler', 'antler', .05, .36, .05, 0, .18, 0); T.b(a, 'antler_tine', 'antler', .05, .05, .2, 0, .24, .08); T.b(a, 'antler_tine', 'antler', .16, .05, .05, s * .06, .34, 0); }
  for (const [s, y, z] of [[1, .1, .2], [1, .14, -.15], [-1, .1, .15], [-1, .14, -.2], [0, .12, .2], [0, -.1, -.1], [0, .14, -.3]]) spot(T, P, 'spot', s, y, z, .08, .08);
}, { leg: .4, walkDur: 1.0 });
A('Wild', 'Monkey', .9, { body: '#8a5a3a', belly: '#e8c49a', snout: '#e8c49a', face: '#e8c49a', earIn: '#e8c49a', banana: '#ffd21f' }, 'quad', (T) => {
  const P = quad(T, { L: .7, W: .46, H: .5, legH: .3, legW: .14, hW: .54, hH: .5, hL: .44, headY: .06, ears: 'round', earIn: 'earIn', tail: 'long', sw: .3, shh: .16, sl: .08, hoof: 'face', eye: .12 });
  T.b(P.head, 'face_patch', 'face', P.hW * .7, P.hH * .5, .02, 0, P.ey - .02, P.hf + .003);
  T.b(P.tail, 'tail_curl', 'body', .1, .22, .1, 0, .36, -.42); T.b(P.tail, 'tail_curl', 'body', .1, .1, .16, 0, .45, -.36);
  T.b(P.head, 'banana', 'banana', .06, .2, .06, .2, P.sy - .04, P.hf + .12, 0, 0, .6);
}, { tailWag: .3 });
A('Wild', 'Frog', .6, { body: '#5fd04a', belly: '#e8f8a0', snout: '#5fd04a', spot: '#3fa83a' }, 'hop', (T) => {
  const P = quad(T, { L: .6, W: .6, H: .32, legH: .12, legW: .14, hW: .6, hH: .3, hL: .4, headY: -.02, headZ: -.06, ears: 'none', tail: 'none', snout: null, hoof: null, eye: .14 });
  for (const s of T.LR) T.b(P.head, 'eye_bump', 'body', .2, .14, .18, s * .2, P.hy + .16, P.hz + .02);
  T.b(P.head, 'smile', 'mouth', .36, .03, .02, 0, P.hy - .07, P.hf + .005);
  for (const g of P.legs.slice(2)) T.b(g, 'frog_foot', 'body', .2, .06, .26, 0, -.17, .1);
  for (const [x, z] of [[.12, .1], [-.15, -.12], [.1, -.2]]) spot(T, P, 'spot', 0, x, z, .1, .1);
});

// ---------------------------------------------------------------- Birds
A('Birds', 'Chicken', .6, { body: '#ffffff', belly: '#ffffff', wing: '#f0ece4', comb: '#e8302c', beak: '#ffb02a' }, 'bird', (T) => {
  const P = bird(T, { chest: null, W: .5, H: .5, L: .56, hW: .4, hH: .4, hL: .36, headZ: .06, eye: .1 });
  T.b(P.head, 'beak', 'beak', .12, .08, .12, 0, P.hy - .02, P.hf + .05);
  T.b(P.head, 'wattle', 'comb', .07, .1, .04, 0, P.hy - .12, P.hf + .02);
  for (let i = 0; i < 3; i++) T.b(P.head, 'comb', 'comb', .06, .1 + (i === 1 ? .04 : 0), .08, 0, P.hy + P.hH / 2 + .05, P.hz + .08 - i * .09);
  T.b(P.tail, 'tail', 'body', .3, .26, .14, 0, .18, -.04, -.4, 0, 0); T.b(P.tail, 'tail', 'wing', .2, .2, .12, 0, .3, -.1, -.6, 0, 0);
}, { leg: .5, peck: .05, waddle: .06 });
A('Birds', 'Duck', .6, { body: '#ffffff', belly: '#ffffff', wing: '#eef0f4', beak: '#ff9a1f', head: '#ffffff' }, 'bird', (T) => {
  const P = bird(T, { chest: null, W: .5, H: .42, L: .7, legH: .14, hW: .38, hH: .36, hL: .34, headZ: .1, eye: .09 });
  T.b(P.head, 'bill', 'beak', .2, .07, .18, 0, P.hy - .06, P.hf + .08);
  T.b(P.tail, 'tail', 'body', .3, .14, .16, 0, .12, -.04, -.5, 0, 0);
}, { leg: .45, waddle: .14, peck: .02 });
A('Birds', 'Penguin', .9, { body: '#2b2d3a', belly: '#ffffff', wing: '#2b2d3a', beak: '#ff9a1f', head: '#2b2d3a' }, 'bird', (T) => {
  const P = bird(T, { W: .56, H: .7, L: .5, legH: .1, hW: .5, hH: .38, hL: .42, eye: .1 });
  T.b(P.head, 'face_white', 'belly', P.hW * .7, P.hH * .5, .02, 0, P.hy - .02, P.hf + .003);
  T.b(P.head, 'beak', 'beak', .1, .07, .12, 0, P.hy - .06, P.hf + .06);
  T.b(P.tail, 'tail', 'body', .2, .1, .12, 0, -.24, -.04);
}, { leg: .3, waddle: .22, flap: .35, peck: .01, walkDur: .7 });
A('Birds', 'Owl', .7, { body: '#a8743f', belly: '#f4e0c0', wing: '#8a5a2a', beak: '#ffb02a', head: '#a8743f', disk: '#f4e0c0', iris: '#ffd21f' }, 'bird', (T) => {
  const P = bird(T, { W: .56, H: .56, L: .46, legH: .1, hW: .6, hH: .46, hL: .42, eye: .14 });
  T.b(P.head, 'face_disk', 'disk', P.hW * .86, P.hH * .7, .02, 0, P.hy, P.hf + .002);
  T.b(P.head, 'beak', 'beak', .08, .1, .06, 0, P.hy - .1, P.hf + .03);
  for (const s of T.LR) T.b(P.head, 'ear_tuft', 'wing', .1, .16, .1, s * .22, P.hy + P.hH / 2 + .06, P.hz - .05, 0, 0, s * -.3);
  for (const y of [-.1, .05]) for (const x of [-.1, .1]) T.b(P.body, 'chest_mark', 'wing', .06, .03, .02, x, y, P.L / 2 + .035);
  T.b(P.tail, 'tail', 'wing', .3, .12, .14, 0, -.12, -.04);
}, { leg: .3, waddle: .12, flap: .3, peck: .01 });

export const DEFS = DEFS_RAW.map((d, i) => ({
  id: i + 1, slug: d.name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name: d.name, group: d.group, size: d.size, pal: d.pal,
  build: d.build, merge: true, view: { yaw: .75, pitch: .2 }, clips: clips(d.kind, d.size, d.co), kind: d.kind,
}));
