// Binary FBX 7.4 writer for rigged + animated stud models (Roblox / Blender / Unity).
//   - one Mesh Model + Geometry + Material per colour (same as fbx-writer.js)
//   - a LimbNode skeleton (Root + one bone per T.bone group), rigid skinning (weight 1 per vertex)
//   - Skin / Cluster deformers + BindPose
//   - optional single animation take (AnimationStack "Idle" / "Walk") baked at 30 fps
import * as THREE from 'three';

const enc = new TextEncoder();
const HEAD = [...enc.encode('Kaydara FBX Binary  '), 0x00, 0x1a, 0x00];
const FILE_ID = [0x28, 0xb3, 0x2a, 0xeb, 0xb6, 0x24, 0xcc, 0xc2, 0xbf, 0xc8, 0xb0, 0x2a, 0xa9, 0x2b, 0xfc, 0xf1];
const FOOT_ID = [0xfa, 0xbc, 0xab, 0x09, 0xd0, 0xc8, 0xd4, 0x66, 0xb1, 0x76, 0xfb, 0x83, 0x1c, 0xf7, 0x26, 0x7e];
const FOOT_MAGIC = [0xf8, 0x5a, 0x8c, 0x6a, 0xde, 0xf5, 0xd9, 0x7e, 0xec, 0xe9, 0x0c, 0xe3, 0x75, 0x8f, 0x29, 0x0b];
const CREATION_TIME = '1970-01-01 10:00:00:000';
export const KTIME = 46186158000; // FBX time units per second
export const FPS = 30;

const I = (v) => ({ t: 'I', v }), L = (v) => ({ t: 'L', v }), D = (v) => ({ t: 'D', v }), Sx = (v) => ({ t: 'S', v }),
  C = (v) => ({ t: 'C', v }), R = (v) => ({ t: 'R', v }), dA = (v) => ({ t: 'd', v }), iA = (v) => ({ t: 'i', v }),
  lA = (v) => ({ t: 'l', v }), fA = (v) => ({ t: 'f', v });
const N = (name, props = [], kids = []) => ({ name, props, kids });
const cls = (name, c) => name + '\x00\x01' + c;

class Out {
  constructor() { this.buf = new Uint8Array(1 << 16); this.len = 0; }
  need(n) { if (this.len + n > this.buf.length) { let s = this.buf.length; while (s < this.len + n) s *= 2; const b = new Uint8Array(s); b.set(this.buf.subarray(0, this.len)); this.buf = b; } }
  bytes(a) { this.need(a.length); this.buf.set(a, this.len); this.len += a.length; }
  dv(n, f) { this.need(n); f(new DataView(this.buf.buffer, this.len, n)); this.len += n; }
  u8(v) { this.dv(1, (d) => d.setUint8(0, v)); }
  u32(v) { this.dv(4, (d) => d.setUint32(0, v, true)); }
  setU32(at, v) { new DataView(this.buf.buffer).setUint32(at, v, true); }
}
function arr(o, v, size, set) { o.u32(v.length); o.u32(0); o.u32(v.length * size); o.dv(v.length * size, (d) => v.forEach((x, i) => set(d, i * size, x))); }
function writeProp(o, p) {
  o.u8(p.t.charCodeAt(0));
  switch (p.t) {
    case 'C': o.u8(p.v ? 1 : 0); break;
    case 'I': o.dv(4, (d) => d.setInt32(0, p.v, true)); break;
    case 'L': o.dv(8, (d) => d.setBigInt64(0, BigInt(p.v), true)); break;
    case 'D': o.dv(8, (d) => d.setFloat64(0, p.v, true)); break;
    case 'S': case 'R': { const b = typeof p.v === 'string' ? enc.encode(p.v) : p.v; o.u32(b.length); o.bytes(b); break; }
    case 'd': arr(o, p.v, 8, (d, at, x) => d.setFloat64(at, x, true)); break;
    case 'f': arr(o, p.v, 4, (d, at, x) => d.setFloat32(at, x, true)); break;
    case 'i': arr(o, p.v, 4, (d, at, x) => d.setInt32(at, x, true)); break;
    case 'l': arr(o, p.v, 8, (d, at, x) => d.setBigInt64(at, BigInt(x), true)); break;
    default: throw new Error('prop type ' + p.t);
  }
}
function writeNode(o, n, isLast) {
  const start = o.len; o.u32(0); o.u32(n.props.length); o.u32(0);
  const nm = enc.encode(n.name); o.u8(nm.length); o.bytes(nm);
  const ps = o.len; for (const p of n.props) writeProp(o, p); const plen = o.len - ps;
  if (n.kids.length) { n.kids.forEach((k, i) => writeNode(o, k, i === n.kids.length - 1)); o.bytes(new Uint8Array(13)); }
  else if (!n.props.length && !isLast) o.bytes(new Uint8Array(13));
  o.setU32(start, o.len); o.setU32(start + 8, plen);
}
const P = (name, type, type2, flags, ...vals) => N('P', [Sx(name), Sx(type), Sx(type2), Sx(flags), ...vals]);
const r6 = (x) => Math.round(x * 1e6) / 1e6;
const tr = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const IDENT = tr(0, 0, 0);

// b = buildFish() result with b.rig; clip = { name, dur, sample(t) -> { boneName: { r:[rx,ry,rz] rad, p:[dx,dy,dz] m } } } or null
export function toRigFBX(b, { texture = null, texPath = 'block.png', creator = 'Stud Style Pack', clip = null } = {}) {
  const root = b.root, rig = b.rig;
  root.updateMatrixWorld(true);
  let nextId = 1000000; const id = () => nextId++;
  const objects = [], conns = [], meshes = [];
  root.traverse((m) => m.isMesh && meshes.push(m));

  // ---- texture
  let texId = null;
  if (meshes.some((m) => m.material.map)) {
    texId = id(); const vidId = id();
    const vid = N('Video', [L(vidId), Sx(cls('block', 'Video')), Sx('Clip')], [
      N('Type', [Sx('Clip')]), N('Properties70', [], [P('Path', 'KString', 'XRefUrl', '', Sx(texPath))]),
      N('UseMipMap', [I(0)]), N('Filename', [Sx(texPath)]), N('RelativeFilename', [Sx(texPath)])]);
    if (texture) vid.kids.push(N('Content', [R(texture)]));
    objects.push(vid);
    objects.push(N('Texture', [L(texId), Sx(cls('block', 'Texture')), Sx('')], [
      N('Type', [Sx('TextureVideoClip')]), N('Version', [I(202)]), N('TextureName', [Sx(cls('block', 'Texture'))]),
      N('Properties70', [], [P('UseMaterial', 'bool', '', '', I(1))]), N('Media', [Sx(cls('block', 'Video'))]),
      N('FileName', [Sx(texPath)]), N('RelativeFilename', [Sx(texPath)]), N('ModelUVTranslation', [D(0), D(0)]), N('ModelUVScaling', [D(1), D(1)]),
      N('Texture_Alpha_Source', [Sx('None')]), N('Cropping', [I(0), I(0), I(0), I(0)])]));
    conns.push(['OO', vidId, texId]);
  }

  // ---- skeleton
  const info = rig.info, boneIds = [], poseNodes = [];
  info.forEach((bn, i) => {
    const attrId = id(), mId = id(); boneIds.push(mId);
    const pp = bn.parent >= 0 ? info[bn.parent].pos : [0, 0, 0], lt = bn.pos.map((v, j) => r6(v - pp[j]));
    objects.push(N('NodeAttribute', [L(attrId), Sx(cls(bn.name, 'NodeAttribute')), Sx('LimbNode')], [
      N('Properties70', [], [P('Size', 'double', 'Number', '', D(10))]), N('TypeFlags', [Sx('Skeleton')])]));
    objects.push(N('Model', [L(mId), Sx(cls(bn.name, 'Model')), Sx('LimbNode')], [
      N('Version', [I(232)]),
      N('Properties70', [], [
        P('PreRotation', 'Vector3D', 'Vector', '', D(0), D(0), D(0)), P('RotationActive', 'bool', '', '', I(1)),
        P('InheritType', 'enum', '', '', I(1)), P('ScalingMax', 'Vector3D', 'Vector', '', D(0), D(0), D(0)), P('DefaultAttributeIndex', 'int', 'Integer', '', I(0)),
        P('Lcl Translation', 'Lcl Translation', '', 'A', D(lt[0]), D(lt[1]), D(lt[2])),
        P('Lcl Rotation', 'Lcl Rotation', '', 'A', D(0), D(0), D(0)), P('Lcl Scaling', 'Lcl Scaling', '', 'A', D(1), D(1), D(1))]),
      N('MultiLayer', [I(0)]), N('MultiTake', [I(0)]), N('Shading', [C(true)]), N('Culling', [Sx('CullingOff')])]));
    conns.push(['OO', attrId, mId], ['OO', mId, bn.parent >= 0 ? boneIds[bn.parent] : 0]);
    poseNodes.push([mId, tr(...bn.pos.map(r6))]);
  });

  // ---- meshes, materials, skin
  const v = new THREE.Vector3();
  for (const mesh of meshes) {
    const g = mesh.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, bi = g.userData.boneIndex;
    const vmap = new Map(), verts = [], vbone = [], umap = new Map(), uvs = [], pvi = [], uvi = [], nrm = [];
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i);
      // a vertex shared by two bones must stay two vertices, so the bone is part of the key
      const kv = `${r6(v.x)},${r6(v.y)},${r6(v.z)},${bi[i]}`;
      let vi = vmap.get(kv); if (vi === undefined) { vi = verts.length / 3; vmap.set(kv, vi); verts.push(r6(v.x), r6(v.y), r6(v.z)); vbone.push(bi[i]); }
      pvi.push(i % 3 === 2 ? ~vi : vi);
      v.fromBufferAttribute(na, i); nrm.push(r6(v.x), r6(v.y), r6(v.z));
      const u0 = r6(ua.getX(i)), u1 = r6(ua.getY(i)), ku = u0 + ',' + u1;
      let ui = umap.get(ku); if (ui === undefined) { ui = uvs.length / 2; umap.set(ku, ui); uvs.push(u0, u1); }
      uvi.push(ui);
    }
    const name = mesh.name || 'mesh', gId = id(), mId = id(), matId = id(), skinId = id();
    objects.push(N('Geometry', [L(gId), Sx(cls(name, 'Geometry')), Sx('Mesh')], [
      N('Properties70'), N('GeometryVersion', [I(124)]), N('Vertices', [dA(verts)]), N('PolygonVertexIndex', [iA(pvi)]),
      N('LayerElementNormal', [I(0)], [N('Version', [I(101)]), N('Name', [Sx('')]), N('MappingInformationType', [Sx('ByPolygonVertex')]), N('ReferenceInformationType', [Sx('Direct')]), N('Normals', [dA(nrm)])]),
      N('LayerElementUV', [I(0)], [N('Version', [I(101)]), N('Name', [Sx('UVMap')]), N('MappingInformationType', [Sx('ByPolygonVertex')]), N('ReferenceInformationType', [Sx('IndexToDirect')]), N('UV', [dA(uvs)]), N('UVIndex', [iA(uvi)])]),
      N('LayerElementMaterial', [I(0)], [N('Version', [I(101)]), N('Name', [Sx('')]), N('MappingInformationType', [Sx('AllSame')]), N('ReferenceInformationType', [Sx('IndexToDirect')]), N('Materials', [iA([0])])]),
      N('Layer', [I(0)], [N('Version', [I(100)]),
        N('LayerElement', [], [N('Type', [Sx('LayerElementNormal')]), N('TypedIndex', [I(0)])]),
        N('LayerElement', [], [N('Type', [Sx('LayerElementUV')]), N('TypedIndex', [I(0)])]),
        N('LayerElement', [], [N('Type', [Sx('LayerElementMaterial')]), N('TypedIndex', [I(0)])])])]));
    objects.push(N('Model', [L(mId), Sx(cls(name, 'Model')), Sx('Mesh')], [
      N('Version', [I(232)]),
      N('Properties70', [], [P('Lcl Translation', 'Lcl Translation', '', 'A', D(0), D(0), D(0)), P('DefaultAttributeIndex', 'int', 'Integer', '', I(0)), P('InheritType', 'enum', '', '', I(1))]),
      N('MultiLayer', [I(0)]), N('MultiTake', [I(0)]), N('Shading', [C(true)]), N('Culling', [Sx('CullingOff')])]));
    const mat = mesh.material, col = mat.color.getRGB({}, THREE.SRGBColorSpace), em = mat.emissive.getRGB({}, THREE.SRGBColorSpace), rgb = (c) => [D(c.r), D(c.g), D(c.b)];
    objects.push(N('Material', [L(matId), Sx(cls(mat.name || name, 'Material')), Sx('')], [
      N('Version', [I(102)]), N('ShadingModel', [Sx('Phong')]), N('MultiLayer', [I(0)]),
      N('Properties70', [], [
        P('DiffuseColor', 'Color', '', 'A', ...rgb(col)), P('DiffuseFactor', 'Number', '', 'A', D(1)),
        P('EmissiveColor', 'Color', '', 'A', ...rgb(em)), P('EmissiveFactor', 'Number', '', 'A', D(mat.emissiveIntensity || 0)),
        P('AmbientColor', 'Color', '', 'A', D(0), D(0), D(0)), P('SpecularColor', 'Color', '', 'A', D(.2), D(.2), D(.2)),
        P('SpecularFactor', 'Number', '', 'A', D(1 - mat.roughness)), P('Shininess', 'Number', '', 'A', D((1 - mat.roughness) * 40)),
        P('Opacity', 'Number', '', 'A', D(1)), P('Diffuse', 'Vector3D', 'Vector', '', ...rgb(col)), P('Emissive', 'Vector3D', 'Vector', '', ...rgb(em))])]));
    conns.push(['OO', mId, 0], ['OO', gId, mId], ['OO', matId, mId]);
    if (mat.map && texId) conns.push(['OP', texId, matId, 'DiffuseColor']);
    poseNodes.push([mId, IDENT]);

    // Skin + one Cluster per bone that owns vertices of this mesh
    objects.push(N('Deformer', [L(skinId), Sx(cls(name, 'Deformer')), Sx('Skin')], [N('Version', [I(101)]), N('Link_DeformAcuracy', [D(50)])]));
    conns.push(['OO', skinId, gId]);
    const byBone = new Map(); vbone.forEach((bb, vi) => (byBone.get(bb) || byBone.set(bb, []).get(bb)).push(vi));
    for (const [bb, idx] of byBone) {
      const clId = id(), p = info[bb].pos.map(r6);
      objects.push(N('Deformer', [L(clId), Sx(cls(info[bb].name, 'SubDeformer')), Sx('Cluster')], [
        N('Version', [I(100)]), N('UserData', [Sx(''), Sx('')]),
        N('Indexes', [iA(idx)]), N('Weights', [dA(idx.map(() => 1))]),
        N('Transform', [dA(tr(-p[0], -p[1], -p[2]))]), N('TransformLink', [dA(tr(p[0], p[1], p[2]))])]));
      conns.push(['OO', clId, skinId], ['OO', boneIds[bb], clId]);
    }
  }

  // ---- bind pose
  const poseId = id();
  objects.push(N('Pose', [L(poseId), Sx(cls('BindPose', 'Pose')), Sx('BindPose')], [
    N('Type', [Sx('BindPose')]), N('Version', [I(100)]), N('NbPoseNodes', [I(poseNodes.length)]),
    ...poseNodes.map(([nid, m]) => N('PoseNode', [], [N('Node', [L(nid)]), N('Matrix', [dA(m)])]))]));

  // ---- animation take
  let stop = KTIME;
  if (clip) {
    const frames = Math.round(clip.dur * FPS); stop = Math.round(clip.dur * KTIME);
    const times = [...Array(frames + 1).keys()].map((f) => Math.round((f / FPS) * KTIME));
    const samples = times.map((_, f) => clip.sample((f / frames) * clip.dur));
    const stackId = id(), layerId = id();
    objects.push(N('AnimationStack', [L(stackId), Sx(cls(clip.name, 'AnimStack')), Sx('')], [N('Properties70', [], [
      P('LocalStart', 'KTime', 'Time', '', L(0)), P('LocalStop', 'KTime', 'Time', '', L(stop)),
      P('ReferenceStart', 'KTime', 'Time', '', L(0)), P('ReferenceStop', 'KTime', 'Time', '', L(stop))])]));
    objects.push(N('AnimationLayer', [L(layerId), Sx(cls('BaseLayer', 'AnimLayer')), Sx('')]));
    conns.push(['OO', layerId, stackId]);
    const curve = (vals) => {
      const cId = id();
      objects.push(N('AnimationCurve', [L(cId), Sx(cls('', 'AnimCurve')), Sx('')], [
        N('Default', [D(vals[0])]), N('KeyVer', [I(4009)]), N('KeyTime', [lA(times)]), N('KeyValueFloat', [fA(vals)]),
        N('KeyAttrFlags', [iA([4])]), N('KeyAttrDataFloat', [fA([0, 0, 0, 0])]), N('KeyAttrRefCount', [iA([times.length])])]));
      return cId;
    };
    info.forEach((bn, i) => {
      const pp = bn.parent >= 0 ? info[bn.parent].pos : [0, 0, 0], rest = bn.pos.map((x, j) => x - pp[j]);
      const rv = [0, 1, 2].map((a) => samples.map((s) => r6(((s[bn.name] && s[bn.name].r && s[bn.name].r[a]) || 0) * 180 / Math.PI)));
      const pv = [0, 1, 2].map((a) => samples.map((s) => r6(rest[a] + ((s[bn.name] && s[bn.name].p && s[bn.name].p[a]) || 0))));
      for (const [prop, short, vals, still] of [['Lcl Rotation', 'R', rv, rv.every((c) => c.every((x) => x === 0))], ['Lcl Translation', 'T', pv, pv.every((c, a) => c.every((x) => x === r6(rest[a])))]]) {
        if (still) continue;
        const cnId = id();
        objects.push(N('AnimationCurveNode', [L(cnId), Sx(cls(short, 'AnimCurveNode')), Sx('')], [N('Properties70', [], [
          P('d|X', 'Number', '', 'A', D(vals[0][0])), P('d|Y', 'Number', '', 'A', D(vals[1][0])), P('d|Z', 'Number', '', 'A', D(vals[2][0]))])]));
        conns.push(['OO', cnId, layerId], ['OP', cnId, boneIds[i], prop]);
        ['X', 'Y', 'Z'].forEach((ax, a) => conns.push(['OP', curve(vals[a]), cnId, 'd|' + ax]));
      }
    });
  }

  const types = ['Model', 'NodeAttribute', 'Geometry', 'Material', 'Texture', 'Video', 'Deformer', 'Pose', 'AnimationStack', 'AnimationLayer', 'AnimationCurveNode', 'AnimationCurve'];
  const count = (t) => objects.filter((o) => o.name === t).length;
  const defs = N('Definitions', [], [N('Version', [I(100)]), N('Count', [I(objects.length + 1)]),
    N('ObjectType', [Sx('GlobalSettings')], [N('Count', [I(1)])]),
    ...types.filter(count).map((t) => N('ObjectType', [Sx(t)], [N('Count', [I(count(t))])]))]);

  const now = new Date();
  const tree = [
    N('FBXHeaderExtension', [], [
      N('FBXHeaderVersion', [I(1003)]), N('FBXVersion', [I(7400)]), N('EncryptionType', [I(0)]),
      N('CreationTimeStamp', [], [N('Version', [I(1000)]), N('Year', [I(now.getFullYear())]), N('Month', [I(now.getMonth() + 1)]), N('Day', [I(now.getDate())]),
        N('Hour', [I(now.getHours())]), N('Minute', [I(now.getMinutes())]), N('Second', [I(now.getSeconds())]), N('Millisecond', [I(0)])]),
      N('Creator', [Sx(creator)])]),
    N('FileId', [R(new Uint8Array(FILE_ID))]), N('CreationTime', [Sx(CREATION_TIME)]), N('Creator', [Sx(creator)]),
    N('GlobalSettings', [], [N('Version', [I(1000)]), N('Properties70', [], [
      P('UpAxis', 'int', 'Integer', '', I(1)), P('UpAxisSign', 'int', 'Integer', '', I(1)),
      P('FrontAxis', 'int', 'Integer', '', I(2)), P('FrontAxisSign', 'int', 'Integer', '', I(1)),
      P('CoordAxis', 'int', 'Integer', '', I(0)), P('CoordAxisSign', 'int', 'Integer', '', I(1)),
      P('OriginalUpAxis', 'int', 'Integer', '', I(1)), P('OriginalUpAxisSign', 'int', 'Integer', '', I(1)),
      P('UnitScaleFactor', 'double', 'Number', '', D(100)), P('OriginalUnitScaleFactor', 'double', 'Number', '', D(100)),
      P('AmbientColor', 'ColorRGB', 'Color', '', D(0), D(0), D(0)), P('DefaultCamera', 'KString', '', '', Sx('Producer Perspective')),
      P('TimeMode', 'enum', '', '', I(6)), P('CustomFrameRate', 'double', 'Number', '', D(FPS)),
      P('TimeSpanStart', 'KTime', 'Time', '', L(0)), P('TimeSpanStop', 'KTime', 'Time', '', L(stop))])]),
    N('Documents', [], [N('Count', [I(1)]), N('Document', [L(id()), Sx('Scene'), Sx('Scene')], [
      N('Properties70', [], [P('SourceObject', 'object', '', ''), P('ActiveAnimStackName', 'KString', '', '', Sx(clip ? clip.name : ''))]), N('RootNode', [L(0)])])]),
    N('References'), defs,
    N('Objects', [], objects),
    N('Connections', [], conns.map(([t, a, b2, p]) => N('C', [Sx(t), L(a), L(b2), ...(p ? [Sx(p)] : [])]))),
    N('Takes', [], [N('Current', [Sx(clip ? clip.name : '')]), ...(clip ? [N('Take', [Sx(clip.name)], [
      N('FileName', [Sx(clip.name + '.tak')]), N('LocalTime', [L(0), L(stop)]), N('ReferenceTime', [L(0), L(stop)])])] : [])]),
  ];
  const o = new Out();
  o.bytes(HEAD); o.u32(7400);
  tree.forEach((n) => writeNode(o, n, false));
  o.bytes(new Uint8Array(13));
  o.bytes(FOOT_ID); o.bytes(new Uint8Array(4));
  let pad = ((o.len + 15) & ~15) - o.len; if (pad === 0) pad = 16;
  o.bytes(new Uint8Array(pad)); o.u32(7400); o.bytes(new Uint8Array(120)); o.bytes(FOOT_MAGIC);
  return o.buf.slice(0, o.len);
}
