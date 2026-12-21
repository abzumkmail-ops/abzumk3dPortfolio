// FBX + icons + manifest -> one ZIP.
import { buildFish, textureReady } from './fish-build.js';
import { toRigFBX } from './fbx-rig-writer.js';
import { makeIconRenderer } from './icons.js';
import { makeZip } from './zip.js';
import { PACK } from './models.js';

export const EMBED_TEXTURE = true;
const pad = (n) => String(n).padStart(2, '0');

function README(defs, top) {
  return [
    `Stud Style Pack: ${PACK.title}`,
    '',
    'fbx/          one rigged binary FBX 7.4 per animal: skinned meshes (one per colour), skeleton, bind pose, block.png embedded',
    'animations/   <id>_<slug>_Idle.fbx and <id>_<slug>_Walk.fbx: the same rig with one looping animation (30 fps)',
    '',
    'Skeleton: Root > Body > Head (+ EarL/EarR, Trunk) , LegFL/LegFR/LegBL/LegBR (birds: LegL/LegR, WingL/WingR), Tail',
    'Rigid skinning: every vertex belongs to exactly one bone (weight 1), so nothing stretches.',
    '',
    'Roblox Studio:',
    '  1. Home > Import 3D > pick fbx/<animal>.fbx  (Rig General: on). You get a Model with the MeshParts and Bones.',
    '  2. Avatar > Animation Editor > select the model > ... > Import > From FBX Animation > animations/<animal>_Walk.fbx',
    '     Tick Looping, then Publish to Roblox. Do the same for _Idle.fbx. Copy the two animation ids.',
    '  3. Add an AnimationController with an Animator to the model and play the ids (see ANIMATE.lua).',
    '',
    'icons/   <id>_<slug>_icon_1.png  hero 3/4 view, 512x512, transparent',
    '         <id>_<slug>_icon_2.png  side profile, 512x512, transparent',
    'manifest.json  id, name, group, size, triangles, parts, materials, palette',
    '',
    'Roblox Studio: Home > Import 3D, pick the .fbx',
    'Units metres, Y up, front +Z, origin at the bottom centre (model rests on Y = 0).',
    '',
    ...defs.map((d) => `${pad(d.id)}  ${d.name.padEnd(24)} ${d.group.padEnd(10)} ${d._size ?? d.size} m`),
    '',
  ].join('\n');
}

const LUA = `-- Script inside the imported animal Model (needs an AnimationController + Animator, or a Humanoid)
-- Paste your published animation ids below.
local IDLE_ID = "rbxassetid://0000000000"
local WALK_ID = "rbxassetid://0000000000"

local model = script.Parent
local ctrl = model:FindFirstChildOfClass("AnimationController") or Instance.new("AnimationController", model)
local animator = ctrl:FindFirstChildOfClass("Animator") or Instance.new("Animator", ctrl)

local function load(id)
  local a = Instance.new("Animation"); a.AnimationId = id
  local track = animator:LoadAnimation(a); track.Looped = true; return track
end
local idle, walk = load(IDLE_ID), load(WALK_ID)
idle:Play()

-- call setWalking(true/false) from your movement code
local function setWalking(on)
  if on and not walk.IsPlaying then idle:Stop(.2); walk:Play(.2)
  elseif not on and walk.IsPlaying then walk:Stop(.2); idle:Play(.2) end
end
return setWalking
`;

export async function exportPack(defs, onProgress, label = `${PACK.slug}_pack_${defs.length}`) {
  await textureReady();
  const tex = new Uint8Array(await (await fetch('./textures/block.png')).arrayBuffer());
  const icons = makeIconRenderer(), top = `${label}/`, files = [], manifest = [];
  try {
    for (let i = 0; i < defs.length; i++) {
      const def = defs[i], base = `${pad(def.id)}_${def.slug}`;
      onProgress && onProgress(i, defs.length, def);
      const b = buildFish({ ...def, merge: true });
      b.root.name = base;
      const opt = { texture: EMBED_TEXTURE ? tex : null, texPath: 'block.png', creator: `Stud Style Pack: ${PACK.title}` };
      files.push({ name: `${top}fbx/${base}.fbx`, data: toRigFBX(b, opt) });
      for (const clip of def.clips) files.push({ name: `${top}animations/${base}_${clip.name}.fbx`, data: toRigFBX(b, { ...opt, clip }) });
      const [i1, i2] = await icons.render(b.root, def, 512); // after the FBX: the renderer rotates the root
      files.push({ name: `${top}icons/${base}_icon_1.png`, data: i1 }, { name: `${top}icons/${base}_icon_2.png`, data: i2 });
      const size_m = +Math.max(b.dims.x, b.dims.y, b.dims.z).toFixed(3); def._size = size_m;
      manifest.push({ id: def.id, name: def.name, group: def.group, bones: b.rig.info.map((x) => x.name), animations: def.clips.map((c) => ({ name: c.name, seconds: c.dur, fps: 30, loop: true })), size_m, dims_m: [b.dims.x, b.dims.y, b.dims.z].map((v) => +v.toFixed(3)), triangles: b.tris, parts: b.parts, materials: b.mats, palette: def.pal });
      b.root.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose()));
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally { icons.dispose(); }
  if (!EMBED_TEXTURE) files.push({ name: top + 'fbx/block.png', data: tex });
  files.push({ name: top + 'manifest.json', data: JSON.stringify(manifest, null, 2) });
  files.push({ name: top + 'README.txt', data: README(defs, top) });
  files.push({ name: top + 'ANIMATE.lua', data: LUA });
  return makeZip(files);
}

export function saveBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
