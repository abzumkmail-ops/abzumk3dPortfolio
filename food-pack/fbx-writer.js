// Binary FBX 7.4 writer: one Model + Geometry + Material per mesh (one per colour),
// positions/normals/UVs baked into root space, block.png texture embedded (or referenced).
import * as THREE from 'three';

const enc = new TextEncoder();
const HEAD = [...enc.encode('Kaydara FBX Binary  '), 0x00, 0x1a, 0x00];
// fixed FileId / CreationTime / footer id combination accepted by the FBX SDK (as written by Blender)
const FILE_ID = [0x28, 0xb3, 0x2a, 0xeb, 0xb6, 0x24, 0xcc, 0xc2, 0xbf, 0xc8, 0xb0, 0x2a, 0xa9, 0x2b, 0xfc, 0xf1];
const FOOT_ID = [0xfa, 0xbc, 0xab, 0x09, 0xd0, 0xc8, 0xd4, 0x66, 0xb1, 0x76, 0xfb, 0x83, 0x1c, 0xf7, 0x26, 0x7e];
const FOOT_MAGIC = [0xf8, 0x5a, 0x8c, 0x6a, 0xde, 0xf5, 0xd9, 0x7e, 0xec, 0xe9, 0x0c, 0xe3, 0x75, 0x8f, 0x29, 0x0b];
const CREATION_TIME = '1970-01-01 10:00:00:000';

// property constructors
const I = (v) => ({ t: 'I', v }), L = (v) => ({ t: 'L', v }), D = (v) => ({ t: 'D', v }), Sx = (v) => ({ t: 'S', v }),
  C = (v) => ({ t: 'C', v }), R = (v) => ({ t: 'R', v }), dA = (v) => ({ t: 'd', v }), iA = (v) => ({ t: 'i', v });
const N = (name, props = [], kids = []) => ({ name, props, kids });
const cls = (name, c) => name + '\x00\x01' + c; // "Name::Class" in binary form

class Out {
  constructor() { this.buf = new Uint8Array(1 << 16); this.len = 0; }
  need(n) { if (this.len + n > this.buf.length) { let s = this.buf.length; while (s < this.len + n) s *= 2; const b = new Uint8Array(s); b.set(this.buf.subarray(0, this.len)); this.buf = b; } }
  bytes(a) { this.need(a.length); this.buf.set(a, this.len); this.len += a.length; }
  dv(n, f) { this.need(n); f(new DataView(this.buf.buffer, this.len, n)); this.len += n; }
  u8(v) { this.dv(1, (d) => d.setUint8(0, v)); }
  u32(v) { this.dv(4, (d) => d.setUint32(0, v, true)); }
  setU32(at, v) { new DataView(this.buf.buffer).setUint32(at, v, true); }
}

function writeProp(o, p) {
  o.u8(p.t.charCodeAt(0));
  switch (p.t) {
    case 'C': o.u8(p.v ? 1 : 0); break;
    case 'I': o.dv(4, (d) => d.setInt32(0, p.v, true)); break;
    case 'L': o.dv(8, (d) => d.setBigInt64(0, BigInt(p.v), true)); break;
    case 'D': o.dv(8, (d) => d.setFloat64(0, p.v, true)); break;
    case 'S': case 'R': { const b = typeof p.v === 'string' ? enc.encode(p.v) : p.v; o.u32(b.length); o.bytes(b); break; }
    case 'd': o.u32(p.v.length); o.u32(0); o.u32(p.v.length * 8); o.dv(p.v.length * 8, (d) => p.v.forEach((x, i) => d.setFloat64(i * 8, x, true))); break;
    case 'i': o.u32(p.v.length); o.u32(0); o.u32(p.v.length * 4); o.dv(p.v.length * 4, (d) => p.v.forEach((x, i) => d.setInt32(i * 4, x, true))); break;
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

// Properties70 entry
const P = (name, type, type2, flags, ...vals) => N('P', [Sx(name), Sx(type), Sx(type2), Sx(flags), ...vals]);

const r6 = (x) => Math.round(x * 1e6) / 1e6;

export function toFBX(root, { texture = null, texPath = 'block.png', creator = 'Stud Style Pack' } = {}) {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  let nextId = 1000000;
  const id = () => nextId++;
  const objects = [], conns = [], meshes = [];
  root.traverse((m) => m.isMesh && meshes.push(m));

  // texture (shared by every textured material)
  let texId = null;
  const anyTex = meshes.some((m) => m.material.map);
  if (anyTex) {
    texId = id(); const vidId = id();
    const vid = N('Video', [L(vidId), Sx(cls('block', 'Video')), Sx('Clip')], [
      N('Type', [Sx('Clip')]),
      N('Properties70', [], [P('Path', 'KString', 'XRefUrl', '', Sx(texPath))]),
      N('UseMipMap', [I(0)]),
      N('Filename', [Sx(texPath)]),
      N('RelativeFilename', [Sx(texPath)]),
    ]);
    if (texture) vid.kids.push(N('Content', [R(texture)]));
    objects.push(vid);
    objects.push(N('Texture', [L(texId), Sx(cls('block', 'Texture')), Sx('')], [
      N('Type', [Sx('TextureVideoClip')]),
      N('Version', [I(202)]),
      N('TextureName', [Sx(cls('block', 'Texture'))]),
      N('Properties70', [], [P('UseMaterial', 'bool', '', '', I(1))]),
      N('Media', [Sx(cls('block', 'Video'))]),
      N('FileName', [Sx(texPath)]),
      N('RelativeFilename', [Sx(texPath)]),
      N('ModelUVTranslation', [D(0), D(0)]),
      N('ModelUVScaling', [D(1), D(1)]),
      N('Texture_Alpha_Source', [Sx('None')]),
      N('Cropping', [I(0), I(0), I(0), I(0)]),
    ]));
    conns.push(['OO', vidId, texId]);
  }

  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let nMat = 0;
  for (const mesh of meshes) {
    const M = new THREE.Matrix4().multiplyMatrices(rootInv, mesh.matrixWorld); nm.getNormalMatrix(M);
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
    // dedupe positions and UVs
    const vmap = new Map(), verts = [], umap = new Map(), uvs = [], pvi = [], uvi = [], nrm = [];
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(M);
      const kv = `${r6(v.x)},${r6(v.y)},${r6(v.z)}`;
      let vi = vmap.get(kv); if (vi === undefined) { vi = verts.length / 3; vmap.set(kv, vi); verts.push(r6(v.x), r6(v.y), r6(v.z)); }
      pvi.push(i % 3 === 2 ? ~vi : vi);
      v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nrm.push(r6(v.x), r6(v.y), r6(v.z));
      const u0 = ua ? r6(ua.getX(i)) : 0, u1 = ua ? r6(ua.getY(i)) : 0, ku = u0 + ',' + u1;
      let ui = umap.get(ku); if (ui === undefined) { ui = uvs.length / 2; umap.set(ku, ui); uvs.push(u0, u1); }
      uvi.push(ui);
    }
    const name = mesh.name || 'mesh', gId = id(), mId = id(), matId = id();
    objects.push(N('Geometry', [L(gId), Sx(cls(name, 'Geometry')), Sx('Mesh')], [
      N('Properties70'),
      N('GeometryVersion', [I(124)]),
      N('Vertices', [dA(verts)]),
      N('PolygonVertexIndex', [iA(pvi)]),
      N('LayerElementNormal', [I(0)], [N('Version', [I(101)]), N('Name', [Sx('')]), N('MappingInformationType', [Sx('ByPolygonVertex')]), N('ReferenceInformationType', [Sx('Direct')]), N('Normals', [dA(nrm)])]),
      N('LayerElementUV', [I(0)], [N('Version', [I(101)]), N('Name', [Sx('UVMap')]), N('MappingInformationType', [Sx('ByPolygonVertex')]), N('ReferenceInformationType', [Sx('IndexToDirect')]), N('UV', [dA(uvs)]), N('UVIndex', [iA(uvi)])]),
      N('LayerElementMaterial', [I(0)], [N('Version', [I(101)]), N('Name', [Sx('')]), N('MappingInformationType', [Sx('AllSame')]), N('ReferenceInformationType', [Sx('IndexToDirect')]), N('Materials', [iA([0])])]),
      N('Layer', [I(0)], [N('Version', [I(100)]),
        N('LayerElement', [], [N('Type', [Sx('LayerElementNormal')]), N('TypedIndex', [I(0)])]),
        N('LayerElement', [], [N('Type', [Sx('LayerElementUV')]), N('TypedIndex', [I(0)])]),
        N('LayerElement', [], [N('Type', [Sx('LayerElementMaterial')]), N('TypedIndex', [I(0)])])]),
    ]));
    objects.push(N('Model', [L(mId), Sx(cls(name, 'Model')), Sx('Mesh')], [
      N('Version', [I(232)]),
      N('Properties70', [], [P('Lcl Translation', 'Lcl Translation', '', 'A', D(0), D(0), D(0)), P('DefaultAttributeIndex', 'int', 'Integer', '', I(0)), P('InheritType', 'enum', '', '', I(1))]),
      N('MultiLayer', [I(0)]), N('MultiTake', [I(0)]), N('Shading', [C(true)]), N('Culling', [Sx('CullingOff')]),
    ]));
    const mat = mesh.material, col = mat.color.getRGB({}, THREE.SRGBColorSpace), em = mat.emissive.getRGB({}, THREE.SRGBColorSpace);
    const rgb = (c) => [D(c.r), D(c.g), D(c.b)];
    objects.push(N('Material', [L(matId), Sx(cls(mat.name || name, 'Material')), Sx('')], [
      N('Version', [I(102)]), N('ShadingModel', [Sx('Phong')]), N('MultiLayer', [I(0)]),
      N('Properties70', [], [
        P('DiffuseColor', 'Color', '', 'A', ...rgb(col)), P('DiffuseFactor', 'Number', '', 'A', D(1)),
        P('EmissiveColor', 'Color', '', 'A', ...rgb(em)), P('EmissiveFactor', 'Number', '', 'A', D(mat.emissiveIntensity || 0)),
        P('AmbientColor', 'Color', '', 'A', D(0), D(0), D(0)),
        P('SpecularColor', 'Color', '', 'A', D(.2), D(.2), D(.2)), P('SpecularFactor', 'Number', '', 'A', D(1 - mat.roughness)),
        P('Shininess', 'Number', '', 'A', D((1 - mat.roughness) * 40)), P('Opacity', 'Number', '', 'A', D(1)),
        P('Diffuse', 'Vector3D', 'Vector', '', ...rgb(col)), P('Emissive', 'Vector3D', 'Vector', '', ...rgb(em)),
      ]),
    ]));
    conns.push(['OO', mId, 0], ['OO', gId, mId], ['OO', matId, mId]);
    if (mat.map && texId) conns.push(['OP', texId, matId, 'DiffuseColor']);
    nMat++;
    if (g !== mesh.geometry) g.dispose();
  }

  const count = (t) => objects.filter((o) => o.name === t).length;
  const defs = N('Definitions', [], [N('Version', [I(100)]), N('Count', [I(objects.length + 1)]),
    N('ObjectType', [Sx('GlobalSettings')], [N('Count', [I(1)])]),
    ...['Model', 'Geometry', 'Material', 'Texture', 'Video'].filter(count).map((t) => N('ObjectType', [Sx(t)], [N('Count', [I(count(t))])]))]);

  const now = new Date();
  const tree = [
    N('FBXHeaderExtension', [], [
      N('FBXHeaderVersion', [I(1003)]), N('FBXVersion', [I(7400)]), N('EncryptionType', [I(0)]),
      N('CreationTimeStamp', [], [N('Version', [I(1000)]), N('Year', [I(now.getFullYear())]), N('Month', [I(now.getMonth() + 1)]), N('Day', [I(now.getDate())]),
        N('Hour', [I(now.getHours())]), N('Minute', [I(now.getMinutes())]), N('Second', [I(now.getSeconds())]), N('Millisecond', [I(0)])]),
      N('Creator', [Sx(creator)]),
    ]),
    N('FileId', [R(new Uint8Array(FILE_ID))]),
    N('CreationTime', [Sx(CREATION_TIME)]),
    N('Creator', [Sx(creator)]),
    N('GlobalSettings', [], [N('Version', [I(1000)]), N('Properties70', [], [
      P('UpAxis', 'int', 'Integer', '', I(1)), P('UpAxisSign', 'int', 'Integer', '', I(1)),
      P('FrontAxis', 'int', 'Integer', '', I(2)), P('FrontAxisSign', 'int', 'Integer', '', I(1)),
      P('CoordAxis', 'int', 'Integer', '', I(0)), P('CoordAxisSign', 'int', 'Integer', '', I(1)),
      P('OriginalUpAxis', 'int', 'Integer', '', I(1)), P('OriginalUpAxisSign', 'int', 'Integer', '', I(1)),
      P('UnitScaleFactor', 'double', 'Number', '', D(100)), P('OriginalUnitScaleFactor', 'double', 'Number', '', D(100)),
      P('AmbientColor', 'ColorRGB', 'Color', '', D(0), D(0), D(0)),
      P('DefaultCamera', 'KString', '', '', Sx('Producer Perspective')),
      P('TimeMode', 'enum', '', '', I(11)), P('TimeSpanStart', 'KTime', 'Time', '', L(0)), P('TimeSpanStop', 'KTime', 'Time', '', L(46186158000)),
    ])]),
    N('Documents', [], [N('Count', [I(1)]), N('Document', [L(id()), Sx('Scene'), Sx('Scene')], [
      N('Properties70', [], [P('SourceObject', 'object', '', ''), P('ActiveAnimStackName', 'KString', '', '', Sx(''))]), N('RootNode', [L(0)])])]),
    N('References'),
    defs,
    N('Objects', [], objects),
    N('Connections', [], conns.map(([t, a, b, p]) => N('C', [Sx(t), L(a), L(b), ...(p ? [Sx(p)] : [])]))),
    N('Takes', [], [N('Current', [Sx('')])]),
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
