// 把原文經文（STEPBible TAGNT／TAHOT，CC BY 4.0）整理成精簡的逐章檔，供「聖經出處」頁就地顯示原文。
// 用法：node tools/build-verses.mjs /path/to/interlinear-bible/data
// 產出：data/v/<書卷>/<章>.json ＝ { "<節>": [[原文字, Strong, 英文簡釋, 亞蘭文記號?], …] }
// 只收公開授權的原文；恢復本經文不收（請連到「原文對照聖經」閱讀）。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); const D = process.argv[2];
const books = JSON.parse(fs.readFileSync(path.join(D, 'books.json'), 'utf8')).books;
const out = path.join(ROOT, 'data', 'v'); fs.rmSync(out, { recursive: true, force: true });
let files = 0, bytes = 0;
for (const b of books) {
  const ver = b.testament === 'NT' ? 'tagnt' : 'tahot'; fs.mkdirSync(path.join(out, b.osis), { recursive: true });
  for (let ch = 1; ch <= b.ch; ch++) {
    const p = path.join(D, ver, b.osis, `${ch}.json`); if (!fs.existsSync(p)) continue;
    const j = JSON.parse(fs.readFileSync(p, 'utf8')); const o = {};
    for (const v of j.verses) o[v.n] = v.w.map((w) => { const t = ver === 'tahot' ? w.t.replace(/[\u0591-\u05AF\u05BD]/g, '') : w.t; const a = [t, w.s || '', w.g || '']; if ((w.m || '')[0] === 'A') a.push(1); return a; });
    const s = JSON.stringify(o); fs.writeFileSync(path.join(out, b.osis, `${ch}.json`), s); files++; bytes += Buffer.byteLength(s);
  }
}
console.log('chapters', files, 'MB', (bytes / 1e6).toFixed(1));
