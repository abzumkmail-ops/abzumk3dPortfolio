// Usage: node render.mjs --item lime --out out/lime.mp4 [--fps 30] [--stills 0.5,5,9,20]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = path.dirname(fileURLToPath(import.meta.url));
const a = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) if (v[i].startsWith('--')) { const k = v[i].slice(2); a[k] = v[i + 1] && !v[i + 1].startsWith('--') ? v[++i] : ''; } }
const item = a.item || 'lime', fps = +(a.fps || 30), out = path.resolve(a.out || `out/${item}.mp4`);
fs.mkdirSync(path.dirname(out), { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2' };
const itemfile = a.itemfile ? path.resolve(a.itemfile) : null;
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/custom-item.js' && itemfile ? itemfile : path.join(dir, u);
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const port = srv.address().port;
const extra = Object.entries(a).filter(([k]) => !['item', 'out', 'fps', 'stills', 'itemfile', 'gpu'].includes(k)).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('');
// --gpu: draw on the graphics card (much faster). Default: software rendering (works anywhere, no GPU needed).
const gpu = 'gpu' in a;
const browser = await chromium.launch(gpu
  ? { channel: 'chromium', args: process.env.CUT_GPU_ARGS ? process.env.CUT_GPU_ARGS.split(' ') : ['--enable-gpu', '--ignore-gpu-blocklist', process.platform === 'win32' ? '--use-angle=d3d11' : '--use-angle=default'] }
  : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('pageerror', e => console.error('PAGE', e.message)); page.on('console', m => m.type() === 'error' && console.error('CONSOLE', m.text()));
await page.goto(`http://localhost:${port}/scene.html?item=${item}${itemfile ? '&itemfile=1' : ''}${extra}`);
await page.waitForFunction('window.READY', null, { timeout: 600000 });
const glName = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
console.log(`[${item}] renderer: ${glName}`);
if (gpu && /swiftshader|llvmpipe|software/i.test(glName)) console.warn('WARNING: --gpu was requested but the browser is using software rendering. Update the graphics driver, or try without --gpu.');
const shot = () => page.screenshot({ type: 'jpeg', quality: 92 });
if (a.stills) {
  for (const t of a.stills.split(',')) { await page.evaluate(t => renderAt(+t), t); fs.writeFileSync(out.replace(/\.mp4$/, `_${t}.jpg`), await shot()); }
} else {
  const dur = await page.evaluate('DURATION'); await page.evaluate('window.RECORD = true');
  const vid = out.replace(/\.mp4$/, '.video.mp4'), wav = out.replace(/\.mp4$/, '.wav'), evf = out.replace(/\.mp4$/, '.events.json');
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', vid], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(dur * fps), t0 = Date.now();
  for (let f = 0; f < n; f++) {
    await page.evaluate(t => renderAt(t), f / fps);
    if (!ff.stdin.write(await shot())) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 60 === 0) console.log(`frame ${f}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  const events = [...await page.evaluate('EVENTS'), ...await page.evaluate('IMPACTS')];
  fs.writeFileSync(evf, JSON.stringify({ duration: dur, events, sound: await page.evaluate('SOUND') }));
  execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-I', path.join(dir, 'sfx.py'), evf, wav], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  for (const f of [vid, wav, evf]) fs.rmSync(f);
  console.log('wrote', out);
}
await browser.close(); srv.close();
