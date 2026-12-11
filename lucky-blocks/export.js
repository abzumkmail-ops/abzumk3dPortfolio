// FBX + icons + manifest -> one ZIP.
import { buildFish, textureReady } from './fish-build.js';
import { toFBX } from './fbx-writer.js';
import { makeIconRenderer } from './icons.js';
import { makeZip } from './zip.js';

export const EMBED_TEXTURE = true;
const pad = (n) => String(n).padStart(2, '0');

function README(defs, top) {
  return [
    'Stud Style Pack: Lucky Blocks',
    '',
    'fbx/     one optimized binary FBX 7.4 per model (one mesh per colour, block.png ' + (EMBED_TEXTURE ? 'embedded' : 'beside the FBX files') + ')',
    'icons/   <id>_<slug>_icon_1.png  hero 3/4 view, 512x512, transparent',
    '         <id>_<slug>_icon_2.png  side profile, 512x512, transparent',
    'manifest.json  id, name, group, size, triangles, parts, materials, palette',
    '',
    'Roblox Studio: Home > Import 3D, pick the .fbx',
    'Units metres, Y up, front +Z, origin at the bottom centre (model rests on Y = 0).',
    'Every block shares the same 1.155 m cube; size = longest side including toppers.',
    '',
    ...defs.map((d) => `${pad(d.id)}  ${d.name.padEnd(22)} ${d.group.padEnd(8)} ${d.size} m`),
    '',
  ].join('\n');
}

export async function exportPack(defs, onProgress, label = `stud_style_pack_${defs.length}`) {
  await textureReady();
  const tex = new Uint8Array(await (await fetch('./textures/block.png')).arrayBuffer());
  const icons = makeIconRenderer(), top = `${label}/`, files = [], manifest = [];
  try {
    for (let i = 0; i < defs.length; i++) {
      const def = defs[i], base = `${pad(def.id)}_${def.slug}`;
      onProgress && onProgress(i, defs.length, def);
      const b = buildFish({ ...def, merge: true });
      b.root.name = base;
      files.push({ name: `${top}fbx/${base}.fbx`, data: toFBX(b.root, { texture: EMBED_TEXTURE ? tex : null, texPath: 'block.png', creator: 'Stud Style Pack' }) });
      const [i1, i2] = await icons.render(b.root, def, 512); // after the FBX: the renderer rotates the root
      files.push({ name: `${top}icons/${base}_icon_1.png`, data: i1 }, { name: `${top}icons/${base}_icon_2.png`, data: i2 });
      manifest.push({ id: def.id, name: def.name, group: def.group, size_m: def.size, triangles: b.tris, parts: b.parts, materials: b.mats, palette: def.pal });
      b.root.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose()));
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally { icons.dispose(); }
  if (!EMBED_TEXTURE) files.push({ name: top + 'fbx/block.png', data: tex });
  files.push({ name: top + 'manifest.json', data: JSON.stringify(manifest, null, 2) });
  files.push({ name: top + 'README.txt', data: README(defs, top) });
  return makeZip(files);
}

export function saveBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
