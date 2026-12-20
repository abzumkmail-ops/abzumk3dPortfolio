// Render every item (or a chosen list) into out/<item>.mp4, a few at a time.
// Usage: node render-all.mjs [--gpu] [--jobs 2] [--items lime,pizza,... | all] [--fps 30]   (default: the 20 in LINEUP)
// Finished videos are skipped, so you can stop and rerun it any time to resume.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { ITEMS, LINEUP } from './items.js';
const dir = path.dirname(fileURLToPath(import.meta.url)); const argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf('--' + k); return i < 0 ? null : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : ''); };
const items = (opt('items') === 'all' ? Object.keys(ITEMS) : (opt('items') || LINEUP.join(',')).split(',')).filter(Boolean);
const jobs = +(opt('jobs') || (opt('gpu') !== null ? 2 : 1)); const extra = []; if (opt('gpu') !== null) extra.push('--gpu'); if (opt('fps')) extra.push('--fps', opt('fps'));
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
const queue = items.filter(it => !fs.existsSync(path.join(dir, 'out', it + '.mp4'))); const t0 = Date.now(); let done = 0, failed = [];
console.log(`Rendering ${queue.length} of ${items.length} items with ${jobs} job(s)${extra.length ? ' ' + extra.join(' ') : ''}. Skipping ${items.length - queue.length} already done.`);
async function worker() { while (queue.length) { const it = queue.shift(); const t = Date.now();
  const code = await new Promise(res => { const p = spawn(process.execPath, [path.join(dir, 'render.mjs'), '--item', it, '--out', path.join(dir, 'out', it + '.mp4'), ...extra], { stdio: ['ignore', 'pipe', 'inherit'] });
    p.stdout.on('data', d => String(d).split('\n').filter(l => l && !/^frame [1-9]/.test(l)).forEach(l => console.log(`[${it}] ${l}`))); p.on('close', res); });
  done++; if (code) failed.push(it); console.log(`${code ? 'FAILED' : 'done'}: ${it} in ${((Date.now() - t) / 60000).toFixed(1)} min  (${done} finished, ${queue.length} left, ${((Date.now() - t0) / 60000).toFixed(1)} min total)`); } }
await Promise.all(Array.from({ length: jobs }, worker));
console.log(failed.length ? `Finished with failures: ${failed.join(', ')}` : `All done. Videos are in ${path.join(dir, 'out')}`);
