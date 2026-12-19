// Usage: node render.mjs --item lime --out out/lime.mp4 [--fps 30] [--stills 0.5,5,9,20]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = path.dirname(fileURLToPath(import.meta.url));
const a = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(' '); return [k, v.join(' ')]; }));
const item = a.item || 'lime', fps = +(a.fps || 30), out = path.resolve(a.out || `out/${item}.mp4`);
fs.mkdirSync(path.dirname(out), { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2' };
const itemfile = a.itemfile ? path.resolve(a.itemfile) : null;
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/custom-item.js' && itemfile ? itemfile : path.join(dir, u);
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const port = srv.address().port;
const extra = Object.entries(a).filter(([k]) => !['item', 'out', 'fps', 'stills', 'itemfile'].includes(k)).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('pageerror', e => console.error('PAGE', e.message)); page.on('console', m => m.type() === 'error' && console.error('CONSOLE', m.text()));
await page.goto(`http://localhost:${port}/scene.html?item=${item}${itemfile ? '&itemfile=1' : ''}${extra}`);
await page.waitForFunction('window.READY', null, { timeout: 600000 });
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
  fs.writeFileSync(evf, JSON.stringify({ duration: dur, events }));
  execFileSync('python3', ['-I', path.join(dir, 'sfx.py'), evf, wav], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  for (const f of [vid, wav, evf]) fs.rmSync(f);
  console.log('wrote', out);
}
await browser.close(); srv.close();
