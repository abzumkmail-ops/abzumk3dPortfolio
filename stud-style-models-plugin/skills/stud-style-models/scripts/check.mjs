#!/usr/bin/env node
// One-shot headless check of a stud-style project folder.
//   node check.mjs <projectDir> <outDir> [--quick] [--only=slug1,slug2]
// Prints a stats table (dims, tris, meshes, z-fight pushes, budget flags), writes
//   <outDir>/sheet.png   all icon_1 (top row) and icon_2 (bottom row) on one image  <- look at this
//   <outDir>/viewer.png  screenshot of the viewer
//   <outDir>/pack.zip    the real "Download all" ZIP (skipped with --quick)
// and re-reads every FBX with three's FBXLoader (and `assimp info` if installed).
// Handles the sandbox quirks: three from npm (unpkg is usually blocked), global playwright, swiftshader WebGL.
import { createRequire } from 'module';
import { execSync } from 'child_process';
import fs from 'fs'; import path from 'path'; import http from 'http'; import os from 'os';

const [dir, out, ...flags] = process.argv.slice(2);
if (!dir || !out) { console.error('usage: node check.mjs <projectDir> <outDir> [--quick] [--only=a,b]'); process.exit(1); }
const ROOT = path.resolve(dir), OUT = path.resolve(out), QUICK = flags.includes('--quick');
const ONLY = (flags.find((f) => f.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });

// three@0.184.0 cached locally (once per container)
const CACHE = path.join(os.tmpdir(), 'stud-kit-three');
if (!fs.existsSync(path.join(CACHE, 'node_modules/three/build/three.module.js'))) {
  fs.mkdirSync(CACHE, { recursive: true });
  execSync('npm init -y >/dev/null && npm i three@0.184.0 --silent', { cwd: CACHE, stdio: 'inherit' });
}
const req = createRequire(path.join(execSync('npm root -g').toString().trim(), '/'));
const { chromium } = req('playwright');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const PORT = srv.address().port;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
await page.route(/https:\/\/unpkg\.com\/three@[^/]+\/.*/, (rt) => {
  const rel = rt.request().url().replace(/^.*three@[^/]+\//, '');
  rt.fulfill({ path: path.join(CACHE, 'node_modules/three', rel), contentType: 'text/javascript' });
});
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()} ${r.url()}`));
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => window.__ready, null, { timeout: 180000 }).catch(() => {});
if (errors.length) { console.log('PAGE ERRORS:\n  ' + errors.join('\n  ')); }

const res = await page.evaluate(async (ONLY) => {
  const { DEFS } = await import('./models.js'), { buildFish } = await import('./fish-build.js');
  const { toFBX } = await import('./fbx-writer.js'), { makeIconRenderer } = await import('./icons.js');
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  const defs = ONLY.length ? DEFS.filter((d) => ONLY.includes(d.slug)) : DEFS;
  const tex = new Uint8Array(await (await fetch('./textures/block.png')).arrayBuffer());
  const icons = makeIconRenderer(), W = 256, rows = [];
  const sheet = document.createElement('canvas'); sheet.width = W * defs.length; sheet.height = W * 2;
  const g = sheet.getContext('2d'); g.fillStyle = '#28305a'; g.fillRect(0, 0, sheet.width, sheet.height);
  for (const [i, d] of defs.entries()) {
    const b = buildFish(d), fbx = toFBX(b.root, { texture: tex });
    const back = new FBXLoader().parse(fbx.buffer, './'); let ft = 0, fm = 0;
    back.traverse((o) => o.isMesh && (fm++, ft += o.geometry.attributes.position.count / 3));
    const png = await icons.render(b.root, d, 512);
    for (const [k, u8] of png.entries()) {
      const img = await createImageBitmap(new Blob([u8], { type: 'image/png' }));
      g.drawImage(img, i * W, k * W, W, W);
    }
    g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(`${d.id} ${d.name} · ${b.tris} tris`, i * W + 6, 16);
    rows.push({ id: d.id, slug: d.slug, name: d.name, dims: [b.dims.x, b.dims.y, b.dims.z].map((v) => +v.toFixed(2)), tris: b.tris, meshes: b.mats.length, parts: b.parts, pushes: b.pushes, culled: b.culled, k: +b.k.toFixed(3), fbx: `${fm} meshes / ${ft} tris`, fbxOk: fm === b.mats.length && ft === b.tris });
  }
  icons.dispose();
  return { rows, sheet: sheet.toDataURL('image/png') };
}, ONLY);
fs.writeFileSync(path.join(OUT, 'sheet.png'), Buffer.from(res.sheet.split(',')[1], 'base64'));
await page.screenshot({ path: path.join(OUT, 'viewer.png') });

console.log('\nid  name                       dims (m)             tris  mesh parts push  k      FBX re-read');
for (const r of res.rows) {
  const flag = r.tris > 1500 ? '  !! over 1500' : r.tris > 600 ? '  (over 600: fine for props/creatures)' : '';
  console.log(`${String(r.id).padStart(2)}  ${r.name.padEnd(26)} ${r.dims.join(' x ').padEnd(20)} ${String(r.tris).padStart(5)} ${String(r.meshes).padStart(4)} ${String(r.parts).padStart(5)} ${String(r.pushes).padStart(4)}  ${String(r.k).padEnd(6)} ${r.fbxOk ? 'ok' : 'MISMATCH'} ${r.fbx}${flag}`);
}
console.log('push = coplanar faces fixed by dezfight (0 ideal: means no flush overlapping faces in the design)');

if (!QUICK) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 600000 }), page.click('#dlAll')]);
  const zip = path.join(OUT, 'pack.zip'); await dl.saveAs(zip);
  console.log(`\nZIP ${zip} ${(fs.statSync(zip).size / 1e6).toFixed(2)} MB`);
  try {
    execSync('which assimp', { stdio: 'ignore' });
    const x = path.join(OUT, 'zip'); fs.rmSync(x, { recursive: true, force: true }); fs.mkdirSync(x);
    execSync(`cd "${x}" && unzip -q "${zip}"`);
    for (const f of execSync(`find "${x}" -name '*.fbx' | sort`).toString().trim().split('\n')) {
      const info = execSync(`assimp info "${f}" 2>&1 || true`).toString();
      const m = (k) => (info.match(new RegExp(k + ':\\s+(\\d+)')) || [])[1];
      console.log(`assimp ${path.basename(f)}: meshes ${m('Meshes')}, faces ${m('Faces')}, embedded textures ${m('Textures \\(embed.\\)')}`);
    }
  } catch { console.log('(assimp not installed: apt-get install -y assimp-utils for a second FBX check)'); }
}
if (errors.length) console.log(`\nPAGE ERRORS:\n  ${[...new Set(errors)].join("\n  ")}`);
console.log(`\nLook at ${path.join(OUT, 'sheet.png')}`);
await browser.close(); srv.close();
