// Stud-style build toolkit + pipeline.
// build boxes -> dezfight (world) -> dezfightLocal (per parent) -> normalize -> blockUV -> cullHidden/mergeCull
// Only boxes (12 tris) and 4-sided pyramids (6 tris). One material per palette key.
import * as THREE from 'three';
import { blockTex, textureReady } from './golem-build.js';

export { textureReady };

export const TILE = .165;
const EPS = .004;
const DEFAULT_PAL = { eye: '#ffffff', pupil: '#16131f', shine: '#ffffff', mouth: '#3a1030', tooth: '#ffffff' };
// Untextured keys: eye, pupil, shine, glow* (emissive) and flat* (small flat details, rule 7).
export const untextured = (k) => k === 'eye' || k === 'pupil' || k === 'shine' || k.startsWith('glow') || k.startsWith('flat');

function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

// ---------------------------------------------------------------- toolkit T
function makeToolkit(def, root, parts, anims) {
  const pal = { ...DEFAULT_PAL, ...def.pal };
  const K = (k) => (k in pal ? k : 'body');
  const UP = new THREE.Vector3(0, 1, 0);
  const T = {
    fish: root, pal, LR: [1, -1], PI: Math.PI, r: rng((def.id || 1) * 7919 + 13),
    g(par, name, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); g.rotation.set(rx, ry, rz); (par || root).add(g); return g;
    },
    b(par, name, key, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); (par || root).add(o);
      parts.push({ kind: 'box', obj: o, name, key: K(key), min: [-w / 2, -h / 2, -d / 2], max: [w / 2, h / 2, d / 2] });
      return o;
    },
    // 4-sided pyramid, base centred on (x,y,z), tip along dir
    spike(par, name, key, rad, h, x = 0, y = 0, z = 0, dir = [0, 1, 0]) {
      const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z);
      o.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...dir).normalize()); (par || root).add(o);
      parts.push({ kind: 'pyr', obj: o, name, key: K(key), rad, h });
      return o;
    },
    // stepped taper: n boxes stacked along +Y, each shorter by taper, shifted back by rake
    fin(par, name, key, o = {}) {
      const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, len = .3, h = .3, th = .05, n = 3, rake = 0, taper = .2, tip = null, back = false } = o;
      const g = T.g(par, name, x, y, z, rx, ry, rz), sh = h / n, dir = back ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const L = Math.max(len * .2, len * (1 - taper * i));
        T.b(g, name, tip && i === n - 1 ? tip : key, th, sh * 1.001, L, 0, sh * (i + .5), dir * rake * sh * i);
      }
      return g;
    },
    pecs(par, key, o = {}) {
      const { x = .3, y = 0, z = 0, droop = 0, yaw = 0, name = 'pec' } = o;
      return T.LR.map((s) => T.fin(par, `${name}_${s > 0 ? 'L' : 'R'}`, key, { ...o, x: s * x, y, z, rx: 0, ry: s * yaw, rz: -s * (Math.PI / 2 + droop) }));
    },
    // side eyes on +-X
    eyes(par, x, y, z, size, o = {}) {
      const { yaw = .35, pupil = .62, iris = null, lid = false, style } = o;
      for (const s of T.LR) {
        const g = T.g(par, `eye_${s > 0 ? 'L' : 'R'}`, s * x, y, z, 0, s * (Math.PI / 2 - yaw), 0);
        if (style === 'dot') { T.b(g, 'pupil', 'pupil', size * .5, size * .5, .04, 0, 0, .02); continue; }
        T.b(g, 'eye', 'eye', size, size * 1.15, .06, 0, 0, 0);
        if (iris) T.b(g, 'iris', iris, size * pupil * 1.3, size * pupil * 1.3, .02, 0, -size * .05, .035);
        T.b(g, 'pupil', 'pupil', size * pupil, size * pupil, .02, 0, -size * .05, iris ? .05 : .035);
        T.b(g, 'shine', 'shine', size * .2, size * .2, .02, size * .12, size * .12, iris ? .065 : .05);
        if (lid) T.b(g, 'lid', 'body', size * 1.2, size * .3, .1, 0, size * .62, .01, 0, 0, s * .35);
      }
    },
    // front-facing eyes (+Z)
    feyes(par, x, y, z, size, o = {}) { return T.eyes(par, x, y, z, size, { ...o, yaw: Math.PI / 2 }); },
    teeth(par, n, from, to, size, dir = [0, -1, 0]) {
      for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1); T.spike(par, 'tooth', 'tooth', size, size * 1.4, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t, dir); }
    },
    // stacked slices front (+Z) to back: [len, w, h, y, key?, bellyKey?]
    body(slices, o = {}) {
      const { bf = 0, split = -1 } = o, total = slices.reduce((s, a) => s + a[0], 0);
      let z = total / 2, par = root; const S = [];
      slices.forEach((a, i) => {
        if (i === split) { S.tail = T.g(root, 'tail', 0, 0, z); par = S.tail; }
        const [len, w, h, y = 0, key = 'body', belly] = a, z1 = z, z0 = z - len, zc = (z0 + z1) / 2 - (par === root ? 0 : S.tail.position.z);
        T.b(par, `body_${i}`, key, w, h, len, 0, y, zc);
        if (bf > 0 || belly) T.b(par, `belly_${i}`, belly || 'belly', w * .8, h * (bf || .3), len, 0, y - h / 2 + h * (bf || .3) / 2 - EPS, zc);
        S.push({ i, len, w, h, y, z: (z0 + z1) / 2, z0, z1, top: y + h / 2, bot: y - h / 2, par });
        z = z0;
      });
      S.front = total / 2; S.last = S[S.length - 1];
      return S;
    },
    // skeleton bone: a pivot group whose boxes are skinned to it (rest rotation is always identity)
    bone(par, name, x = 0, y = 0, z = 0) { const g = T.g(par, name, x, y, z); g.userData.bone = true; g.userData.anim = true; return g; },
    anim(group, axis, amp, freq, phase = 0, kind = 'rot') { anims.push({ group, axis, amp, freq, phase, kind }); group.userData.anim = true; },
  };
  return T;
}

// ---------------------------------------------------------------- frame helpers
const _m = new THREE.Matrix4();
// Map frame axis -> {la: local axis, s: sign} if the rotation is an axis permutation, else null.
function axisMap(R) {
  const e = R.elements, map = [];
  for (let j = 0; j < 3; j++) {
    const col = [e[4 * j], e[4 * j + 1], e[4 * j + 2]];
    let a = -1;
    for (let r = 0; r < 3; r++) if (Math.abs(col[r]) > .999) a = r; else if (Math.abs(col[r]) > 1e-3) return null;
    if (a < 0 || map[a]) return null;
    map[a] = { la: j, s: Math.sign(col[a]) };
  }
  return map;
}
function frameBox(p, Finv) {
  const R = _m.multiplyMatrices(Finv, p.obj.matrixWorld), map = axisMap(R);
  if (!map) return null;
  const t = [R.elements[12], R.elements[13], R.elements[14]], lo = [], hi = [];
  for (let a = 0; a < 3; a++) {
    const { la, s } = map[a];
    lo[a] = t[a] + (s > 0 ? p.min[la] : -p.max[la]);
    hi[a] = t[a] + (s > 0 ? p.max[la] : -p.min[la]);
  }
  return { p, map, lo, hi, Finv };
}
const refresh = (it) => Object.assign(it, frameBox(it.p, it.Finv));

// Coplanar, same-facing, overlapping faces: push the later box's face out by eps.
function dezfight(boxes, Finv, eps) {
  const items = boxes.map((p) => frameBox(p, Finv)).filter(Boolean);
  let pushes = 0;
  for (let j = 1; j < items.length; j++) for (let i = 0; i < j; i++) {
    const I = items[i], J = items[j];
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const pi = s > 0 ? I.hi[a] : I.lo[a], pj = s > 0 ? J.hi[a] : J.lo[a];
      if (Math.abs(pi - pj) > 1e-6) continue;
      const b = (a + 1) % 3, c = (a + 2) % 3;
      const ob = Math.min(I.hi[b], J.hi[b]) - Math.max(I.lo[b], J.lo[b]), oc = Math.min(I.hi[c], J.hi[c]) - Math.max(I.lo[c], J.lo[c]);
      if (ob <= 1e-5 || oc <= 1e-5) continue;
      const { la, s: ls } = J.map[a];
      if (s * ls > 0) J.p.max[la] += eps; else J.p.min[la] -= eps;
      refresh(J); pushes++;
    }
  }
  return pushes;
}

// Faces fully buried in / flush against another static box -> culled.
function cullHidden(boxes, Finv) {
  const items = boxes.map((p) => frameBox(p, Finv)).filter(Boolean), tol = 1e-5;
  let n = 0;
  for (const A of items) {
    A.p.cull = A.p.cull || new Set();
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const pl = s > 0 ? A.hi[a] : A.lo[a], b = (a + 1) % 3, c = (a + 2) % 3;
      for (const B of items) {
        if (B === A) continue;
        if (pl < B.lo[a] - tol || pl > B.hi[a] + tol) continue;
        if (B.lo[b] > A.lo[b] + tol || B.hi[b] < A.hi[b] - tol || B.lo[c] > A.lo[c] + tol || B.hi[c] < A.hi[c] - tol) continue;
        const { la, s: ls } = A.map[a]; A.p.cull.add(`${la}${s * ls}`); n++; break;
      }
    }
  }
  return n;
}

// ---------------------------------------------------------------- geometry
export function blockUV(geo, k, TILE_ = TILE) {
  geo.computeBoundingBox();
  const p = geo.attributes.position, n = geo.attributes.normal, mn = geo.boundingBox.min,
    sz = geo.boundingBox.getSize(new THREE.Vector3());
  const tiles = (s) => Math.max(1, Math.round((s * k) / TILE_)) / 4, U = new Float32Array(p.count * 2);
  const ax = (v, i) => (sz[i] > 1e-6 ? ((v - mn[i]) / sz[i]) * tiles(sz[i]) : 0);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i),
      nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (nx >= ny && nx >= nz) { u = ax(z, 'z'); v = ax(y, 'y'); }
    else if (ny >= nz) { u = ax(x, 'x'); v = ax(z, 'z'); }
    else { u = ax(x, 'x'); v = ax(y, 'y'); }
    U[i * 2] = u; U[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
}

export function pyramid(rad, h) { // 6 tris, non-indexed, flat normals
  const a = rad / Math.SQRT2, B = [[a, 0, a], [-a, 0, a], [-a, 0, -a], [a, 0, -a]], A = [0, h, 0], P = [];
  for (let i = 0; i < 4; i++) P.push(...B[(i + 1) % 4], ...B[i], ...A);
  P.push(...B[0], ...B[1], ...B[2], ...B[0], ...B[2], ...B[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals(); return g;
}

// tangent axes so that t1 x t2 = +axis
const TAN = [[1, 2], [2, 0], [0, 1]];
function boxFaces(p, k, tile, M, out) {
  const nm = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(), nv = new THREE.Vector3();
  const size = [0, 1, 2].map((i) => p.max[i] - p.min[i]);
  const tiles = (i) => Math.max(1, Math.round((size[i] * k) / tile)) / 4;
  const uvAx = [[2, 1], [0, 2], [0, 1]]; // same projection as blockUV
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    if (p.cull && p.cull.has(`${a}${s}`)) continue;
    let [t1, t2] = TAN[a]; if (s < 0) [t1, t2] = [t2, t1];
    const corner = (i, j) => { const c = [0, 0, 0]; c[a] = s > 0 ? p.max[a] : p.min[a]; c[t1] = i ? p.max[t1] : p.min[t1]; c[t2] = j ? p.max[t2] : p.min[t2]; return c; };
    nv.set(0, 0, 0).setComponent(a, s).applyMatrix3(nm).normalize();
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const c = corner(i, j), [ua, va] = uvAx[a];
      out.uv.push((c[ua] - p.min[ua]) / size[ua] * tiles(ua), (c[va] - p.min[va]) / size[va] * tiles(va));
      v.fromArray(c).applyMatrix4(M); out.pos.push(v.x, v.y, v.z); out.nrm.push(nv.x, nv.y, nv.z);
    }
  }
}

export function makeMaterial(key, color, flat = false) {
  const glass = key === 'eye' || key === 'pupil' || key === 'shine';
  const m = new THREE.MeshStandardMaterial({ color, roughness: glass ? .2 : .72, flatShading: true, map: flat || untextured(key) ? null : blockTex() });
  if (key === 'shine') { m.emissive.set('#ffffff'); m.emissiveIntensity = .5; }
  if (key.startsWith('glow')) { m.emissive.set(color); m.emissiveIntensity = 1.5; }
  m.name = key; return m;
}

// ---------------------------------------------------------------- buildFish
export function buildFish(def) {
  const root = new THREE.Group(); root.name = def.slug || 'model';
  const parts = [], anims = [];
  const T = makeToolkit(def, root, parts, anims);
  def.build(T);
  root.updateMatrixWorld(true);
  const eps = def.eps ?? EPS, tile = def.tile ?? TILE, boxes = parts.filter((p) => p.kind === 'box');
  const animated = (p) => { for (let o = p.obj; o; o = o.parent) if (o.userData.anim) return true; return false; };

  // 1. dezfight in world (root) frame, then per parent frame (covers rotated groups)
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  let pushes = dezfight(boxes, rootInv, eps);
  const byParent = new Map();
  for (const p of boxes) if (p.obj.parent !== root) (byParent.get(p.obj.parent) || byParent.set(p.obj.parent, []).get(p.obj.parent)).push(p);
  for (const [par, list] of byParent) pushes += dezfight(list, new THREE.Matrix4().copy(par.matrixWorld).invert(), eps);

  // 2. cullHidden / mergeCull: every static box against every static box, in root space
  const culled = cullHidden(boxes.filter((p) => !animated(p)), rootInv);

  // 3. normalize: longest side = size, centred on X/Z, resting on Y = 0
  const bb = new THREE.Box3(), v = new THREE.Vector3();
  for (const p of parts) {
    const M = _m.multiplyMatrices(rootInv, p.obj.matrixWorld);
    if (p.kind === 'box') { for (let i = 0; i < 8; i++) bb.expandByPoint(v.set(i & 1 ? p.max[0] : p.min[0], i & 2 ? p.max[1] : p.min[1], i & 4 ? p.max[2] : p.min[2]).applyMatrix4(M)); }
    else { const a = p.rad / Math.SQRT2; for (const q of [[a, 0, a], [-a, 0, a], [-a, 0, -a], [a, 0, -a], [0, p.h, 0]]) bb.expandByPoint(v.fromArray(q).applyMatrix4(M)); }
  }
  const dim = bb.getSize(new THREE.Vector3()), k = def.scale ?? def.size / Math.max(dim.x, dim.y, dim.z); // def.scale: fixed scale, size then = result
  const off = def.keep ? new THREE.Vector3() : new THREE.Vector3(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k, -(bb.min.z + bb.max.z) / 2 * k);
  const N = new THREE.Matrix4().makeTranslation(off.x, off.y, off.z).multiply(new THREE.Matrix4().makeScale(k, k, k));

  // 4. bake + blockUV + merge, one mesh per palette key
  const buckets = new Map(), bucket = (key) => buckets.get(key) || buckets.set(key, { pos: [], nrm: [], uv: [], bi: [] }).get(key);
  const boneObjs = []; root.traverse((o) => o.userData.bone && boneObjs.push(o));
  const boneIdx = new Map(boneObjs.map((o, i) => [o, i + 1]));
  const boneOf = (obj) => { for (let o = obj; o; o = o.parent) if (boneIdx.has(o)) return boneIdx.get(o); return 0; };
  const fillBone = (o, b, n0) => { for (let i = n0; i < o.pos.length / 3; i++) o.bi.push(b); };
  for (const p of parts) {
    const M = new THREE.Matrix4().multiplyMatrices(N, _m.multiplyMatrices(rootInv, p.obj.matrixWorld));
    if (p.kind === 'box') { const o = bucket(p.key), n0 = o.pos.length / 3; boxFaces(p, k, tile, M, o); fillBone(o, boneOf(p.obj), n0); continue; }
    const g = pyramid(p.rad, p.h); g.applyMatrix4(M); g.computeVertexNormals(); blockUV(g, 1, tile);
    const o = bucket(p.key), n0 = o.pos.length / 3;
    o.pos.push(...g.attributes.position.array); o.nrm.push(...g.attributes.normal.array); o.uv.push(...g.attributes.uv.array); fillBone(o, boneOf(p.obj), n0);
  }
  const pal = { ...DEFAULT_PAL, ...def.pal }, out = new THREE.Group(); out.name = root.name;
  let tris = 0;
  // skeleton: Root at the origin + one bone per T.bone group, positions in normalized (export) space
  let rig = null;
  if (boneObjs.length) {
    const gp = (o) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(N, _m.multiplyMatrices(rootInv, o.matrixWorld)));
    const info = [{ name: 'Root', parent: -1, pos: [0, 0, 0] }];
    for (const o of boneObjs) { const p = gp(o); let par = 0; for (let q = o.parent; q; q = q.parent) if (boneIdx.has(q)) { par = boneIdx.get(q); break; } info.push({ name: o.name, parent: par, pos: [p.x, p.y, p.z] }); }
    const bones = info.map((b) => { const B = new THREE.Bone(); B.name = b.name; B.rotation.order = 'ZYX'; return B; });
    info.forEach((b, i) => { if (b.parent >= 0) { bones[b.parent].add(bones[i]); const pp = info[b.parent].pos; bones[i].position.set(b.pos[0] - pp[0], b.pos[1] - pp[1], b.pos[2] - pp[2]); } });
    out.add(bones[0]); out.updateMatrixWorld(true);
    rig = { info, bones, skeleton: new THREE.Skeleton(bones) };
  }
  for (const [key, a] of buckets) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(a.nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    let mesh;
    if (rig) {
      const n = a.bi.length, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = a.bi[i]; sw[i * 4] = 1; }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      geo.userData.boneIndex = a.bi;
      mesh = new THREE.SkinnedMesh(geo, makeMaterial(key, pal[key], def.flat)); out.add(mesh); mesh.bind(rig.skeleton, new THREE.Matrix4());
      mesh.frustumCulled = false;
    } else mesh = new THREE.Mesh(geo, makeMaterial(key, pal[key], def.flat));
    mesh.name = key; mesh.userData.key = key; if (!rig) out.add(mesh);
    tris += a.pos.length / 9;
  }
  const size = new THREE.Box3().setFromObject(out).getSize(new THREE.Vector3());
  return { root: out, tris, parts: parts.length, mats: [...buckets.keys()], anims, k, pushes, culled, dims: size, def, rig };
}
