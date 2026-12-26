// 把原文經文（STEPBible TAGNT／TAHOT，CC BY 4.0）整理成精簡的逐章檔，供「聖經出處」頁就地顯示原文。
// 用法：node tools/build-verses.mjs /path/to/interlinear-bible/data
// 產出：data/v/<書卷>/<章>.json ＝ { "<節>": [[原文字, Strong, 英文簡釋, 亞蘭文記號?, 所接的格?], …] }
// 只收公開授權的原文；恢復本經文不收（請連到「原文對照聖經」閱讀）。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); const D = process.argv[2];
const books = JSON.parse(fs.readFileSync(path.join(D, 'books.json'), 'utf8')).books;
const out = path.join(ROOT, 'data', 'v'); fs.rmSync(out, { recursive: true, force: true });
const MULTI_CASE = new Set(['G1909', 'G5259', 'G3844', 'G4012', 'G4314', 'G1223', 'G2596', 'G5228', 'G3326']); // 接不同的格、意思不同的介系詞
const NOM = /^(?:N|T|A|D|R|C|X|K|I|Q|S|F|P)-[123]?([NGDAV])[SP]/, PTC = /^V-[0-9A-Z]+-([NGDAV])[SP][MFN]/;
function greekCase(words, i) { for (let j = i + 1; j < Math.min(words.length, i + 7); j++) { const m = words[j].m || ''; const r = NOM.exec(m) || PTC.exec(m); if (r && 'GDA'.includes(r[1])) return r[1].toLowerCase(); } return ''; }
let files = 0, bytes = 0;
for (const b of books) {
  const ver = b.testament === 'NT' ? 'tagnt' : 'tahot'; fs.mkdirSync(path.join(out, b.osis), { recursive: true });
  for (let ch = 1; ch <= b.ch; ch++) {
    const p = path.join(D, ver, b.osis, `${ch}.json`); if (!fs.existsSync(p)) continue;
    const j = JSON.parse(fs.readFileSync(p, 'utf8')); const o = {};
    for (const v of j.verses) o[v.n] = v.w.map((w, i) => { const t = ver === 'tahot' ? w.t.replace(/[\u0591-\u05AF\u05BD]/g, '') : w.t; const a = [t, w.s || '', w.g || '']; if (ver === 'tahot' && (w.m || '')[0] === 'A') a.push(1); if (ver === 'tagnt' && MULTI_CASE.has((w.s || '').slice(0, 5))) { const c = greekCase(v.w, i); if (c) { a[3] = 0; a[4] = c; } } return a; });
    const s = JSON.stringify(o); fs.writeFileSync(path.join(out, b.osis, `${ch}.json`), s); files++; bytes += Buffer.byteLength(s);
  }
}
console.log('chapters', files, 'MB', (bytes / 1e6).toFixed(1));
