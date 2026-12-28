// 預先畫好每個概念的縮圖：thumbs/<主題>/<概念>.webp（60 個概念 × 4 套主題）。
// 網頁直接用這些圖檔，手機就不用一打開先花好幾秒現場畫 60 張小圖。
// 場景（js/scenes.js）、配色（js/palette.js）或舞台畫法（js/stage.js）有改，就要重跑一次：
//   PLAYWRIGHT=/opt/npm-tools/node_modules/playwright/index.mjs node tools/build-thumbs.mjs
// 需要 Chrome（Playwright）和 Python 的 Pillow（把圖壓成小的 WebP：每張約 4 KB）。
import http from 'node:http';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const ROOT = resolve(new URL('..', import.meta.url).pathname); const PX = 168;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer(async (req, res) => {
  try { let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'; const f = join(ROOT, p); if (!f.startsWith(ROOT)) throw new Error('outside'); const buf = await readFile(f); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(buf); } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}/index.html`;
const { PALETTES } = await import(join(ROOT, 'js/palette.js'));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let total = 0;
for (const theme of Object.keys(PALETTES)) {
  const ctx = await browser.newContext({ viewport: { width: 600, height: 800 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  await page.addInitScript((v) => localStorage.setItem('prep.v1', v), JSON.stringify({ ui: 'zh-Hant', seen: true, theme }));
  await page.goto(base); await page.waitForFunction(() => window.__ready);
  const shots = await page.evaluate(async (px) => { const m = await import('./js/app.js'); const s = await m.stage.whenReady(); if (!s) throw new Error('no WebGL'); return m.IDS.map((id) => [id, s.thumb(id, px, 0.6, 'image/png')]); }, PX);
  const dir = join(ROOT, 'thumbs', theme); await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
  for (const [id, url] of shots) { if (!/^data:image\/png;base64,/.test(url)) throw new Error(`${theme}/${id}: not png`); await writeFile(join(dir, `${id}.png`), Buffer.from(url.split(',')[1], 'base64')); total++; }
  console.log(theme, shots.length); await ctx.close();
}
await browser.close(); server.close();
// PNG → WebP（品質 60、透明度 50、最慢最省的壓法），壓完把 PNG 刪掉
const py = `
import glob, os, sys
from PIL import Image
n = 0
for f in glob.glob(os.path.join(sys.argv[1], 'thumbs', '*', '*.png')):
    Image.open(f).convert('RGBA').save(f[:-4] + '.webp', 'WEBP', quality=60, alpha_quality=50, method=6); os.remove(f); n += os.path.getsize(f[:-4] + '.webp')
print(n)
`;
const bytes = Number(execFileSync('python3', ['-c', py, ROOT], { encoding: 'utf8' }).trim());
console.log(`thumbs: ${total} files, ${(bytes / 1024).toFixed(0)} KB, avg ${(bytes / total / 1024).toFixed(1)} KB`);
