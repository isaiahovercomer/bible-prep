// 「經節」頁要用的資料：
//   data/pfx.json ＝ 新約裏用介系詞作字首組成的字（例：πρόγνωσις ← πρό + γινώσκω），以及它們的字根。
//   data/vc.json  ＝ 每卷書每章有幾節（給書卷／章／節的選單用）。
// 用法：node tools/build-ref.mjs /path/to/interlinear-bible/data
// 字源（由哪兩個字組成）取自 Strong 字典的字源欄（資料庫裏的 dict-zh 只取編號，不取釋義文字）；
// 原形與英文簡釋取自 STEPBible TBESG（CC BY 4.0）；「恢復本常見譯法」是逐字對照統計出來的前兩名，不是經文。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let toHans = (x) => x;
try { const OpenCC = require(process.env.OPENCC || 'opencc-js'); const cv = OpenCC.Converter({ from: 'twp', to: 'cn' }); toHans = (x) => cv(x).replace(/藉着/g, '借着'); } catch { console.warn('（沒有 opencc-js，簡體欄位略過）'); }
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); const D = process.argv[2];
if (!D || !fs.existsSync(path.join(D, 'books.json'))) { console.error('需要 interlinear-bible/data 的路徑'); process.exit(1); }
const books = JSON.parse(fs.readFileSync(path.join(D, 'books.json'), 'utf8')).books;
const rd = (p) => { try { return JSON.parse(fs.readFileSync(path.join(D, p), 'utf8')); } catch { return null; } };

// 18 個可以作字首的介系詞，和它們接在字前面時的寫法（去掉重音以後）
export const PREFIX = { G0303: ['ανα', 'αν'], G0473: ['αντι', 'αντ', 'ανθ'], G0575: ['απο', 'απ', 'αφ'], G1223: ['δια', 'δι'], G1519: ['εισ'], G1537: ['εκ', 'εξ'], G1722: ['εν', 'εμ', 'εγ', 'ελ'],
  G1909: ['επι', 'επ', 'εφ'], G2596: ['κατα', 'κατ', 'καθ'], G3326: ['μετα', 'μετ', 'μεθ'], G3844: ['παρα', 'παρ'], G4012: ['περι'], G4253: ['προ'], G4314: ['προσ'], G4862: ['συν', 'συμ', 'συγ', 'συλ', 'συσ', 'συρ', 'συ'], G5228: ['υπερ'], G5259: ['υπο', 'υπ', 'υφ'] };
const bare = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');
const starts = (lemma, key) => PREFIX[key].find((f) => bare(lemma).startsWith(f)) || null;

// ── 字典 ──
const zhDict = {}, enDict = {};
for (const f of fs.readdirSync(path.join(D, 'dict-zh'))) if (f[0] === 'G') Object.assign(zhDict, rd('dict-zh/' + f));
for (const f of fs.readdirSync(path.join(D, 'dict'))) if (f[0] === 'G') Object.assign(enDict, rd('dict/' + f));
const en = (k) => { let e = enDict[k]; if (e && !e.lemma && e.see) e = e.see.map((s) => enDict[s]).find((x) => x && x.lemma); return e || null; };
const lemmaOf = (k) => (en(k)?.lemma || zhDict[k]?.lemma || '').split(',')[0].trim();
const glossOf = (k) => (en(k)?.gloss || '').trim();

// 字源：只取第一句裏的 Strong 編號（「參 ####」「近似 ####」是旁證，不算）
const deriv = new Map();
for (const [k, e] of Object.entries(zhDict)) {
  let clause = String(e.def || '').split(/[;；\n]/)[0]; if (/TDNT|AV\b|欽定本/.test(clause)) continue;
  clause = clause.replace(/H\s?\d+/g, '').replace(/[參参]\s*G?\d+/g, '').replace(/近似\s*G?\d+/g, '');
  const nums = [...clause.matchAll(/\d{1,5}/g)].map((m) => 'G' + String(+m[0]).padStart(4, '0')).filter((x) => x !== k);
  if (nums.length) deriv.set(k, { nums, cog: /同源/.test(clause) });
}
// 後備：Abbott-Smith 的詞條把字首用連字號分開（παρά-κλητος），沒有連字號的看括號裏的來源字（< παρακαλέω）
const byBare = new Map(); for (const k of Object.keys(enDict)) { const e = en(k); if (e?.lemma) for (const l of e.lemma.split(',')) { const b0 = bare(l.trim()); if (b0 && !byBare.has(b0)) byBare.set(b0, k.slice(0, 5)); } }
function fromHead(k, depth = 0) {
  const e = en(k); if (!e?.def || depth > 3) return null; const text = e.def.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const head = text.split(/[ ,]/)[0];
  if (head.includes('-')) { const seg = bare(head.split('-')[0]); const pk = Object.keys(PREFIX).find((x) => PREFIX[x].includes(seg)); if (pk && !((seg === 'αν' || seg === 'δι') && !/^G:V/.test(e.m || ''))) return { p: [pk], base: null, via: null }; return null; }
  const m = /^\S+(?:, [^()]{0,24})?\s*\(\s*(?:<\s*)?([\p{L}\p{M}]+)/u.exec(text); if (!m) return null;
  const src = byBare.get(bare(m[1])); if (!src || src === k) return null; const sub = resolve(src, depth + 1) || fromHead(src, depth + 1); return sub ? { p: sub.p, base: sub.base, via: sub.via || src } : null;
}
function resolve(k, depth = 0) {
  const d = deriv.get(k); if (!d || depth > 4) return null; const first = d.nums[0];
  if (PREFIX[first] && !d.cog) { let i = 1; const p = [first]; while (PREFIX[d.nums[i]]) p.push(d.nums[i++]); const base = d.nums[i] || null; return { p, base, via: null, sub: base ? resolve(base, depth + 1) : null }; } // 直接由「介系詞（一或兩個）＋某字」組成
  if (d.nums.length === 1 || d.cog) { const sub = resolve(first, depth + 1); if (sub) return { ...sub, via: sub.via || first }; }
  return null;
}

// ── 掃新約：出現次數、原形、恢復本常見譯法 ──
const PUNCT = /[，。、；：？！「」『』（）“”‘’《》〔〕［］\[\],.;:?!"'()—–-]/g;
function rendering(tokv, idx) {
  if (!tokv || !tokv.tok) return null; const parts = []; let last = -2;
  tokv.tok.forEach((t, ti) => { if (t.a && t.a.includes(idx)) { const s = t.t.replace(PUNCT, '').trim(); if (!s) return; let gap = false; if (parts.length) for (let k = last + 1; k < ti; k++) if (tokv.tok[k].t.trim()) gap = true; parts.push((parts.length ? (gap ? '…' : '') : '') + s); last = ti; } });
  return parts.length ? parts.join('') : null;
}
const stat = new Map(); const st = (k) => { if (!stat.has(k)) stat.set(k, { n: 0, lemma: new Map(), zh: new Map() }); return stat.get(k); };
const inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
const vc = {};
for (const b of books) {
  const ver = b.testament === 'NT' ? 'tagnt' : 'tahot'; vc[b.osis] = [];
  for (let ch = 1; ch <= b.ch; ch++) {
    const j = rd(`${ver}/${b.osis}/${ch}.json`); if (!j) { vc[b.osis].push(0); continue; }
    vc[b.osis].push(Math.max(...j.verses.map((v) => +v.n || 0)));
    if (b.testament !== 'NT') continue;
    const zh = rd(`rcv-zh/${b.osis}/${ch}.json`);
    for (const v of j.verses) { const tv = zh && zh.verses.find((x) => x.n === v.n); v.w.forEach((w, i) => { const k = (w.s || '').slice(0, 5); if (!k) return; const s = st(k); s.n++; inc(s.lemma, w.l || ''); const r = rendering(tv, i); if (r && r.length <= 8) inc(s.zh, r); }); }
  }
}
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]);
const topLemma = (k) => (stat.has(k) ? top(stat.get(k).lemma, 1)[0] : '') || lemmaOf(k);

// ── 組出結果 ──
const W = {}, B = {}; let dropped = 0; const odd = [];
for (const [k, s] of stat) {
  if (PREFIX[k]) continue; const r = resolve(k) || fromHead(k); if (!r) continue;
  const lemma = topLemma(k); let rest = bare(lemma); const f0 = PREFIX[r.p[0]].find((x) => rest.startsWith(x));
  if (!f0) { dropped++; if (odd.length < 12) odd.push(`${k} ${lemma} ≠ ${lemmaOf(r.p[0])}`); continue; }
  const p = [r.p[0]]; rest = rest.slice(f0.length); let base = r.base, cur = r;
  for (const pk of r.p.slice(1)) { const f = PREFIX[pk].find((x) => rest.startsWith(x)); if (!f) break; p.push(pk); rest = rest.slice(f.length); }
  while (cur.sub && !cur.sub.via && PREFIX[cur.sub.p[0]] && cur.base && !PREFIX[cur.base]) { // 雙重字首：συγ-κατα-βαίνω
    const f = PREFIX[cur.sub.p[0]].find((x) => rest.startsWith(x)); if (!f) break; p.push(cur.sub.p[0]); rest = rest.slice(f.length); base = cur.sub.base; cur = cur.sub;
  }
  const zh = top(s.zh, 2); const e = [lemma, glossOf(k), p, base && !PREFIX[base] ? base : null, zh, zh.map(toHans), s.n]; if (r.via) e.push(r.via);
  W[k] = e;
}
for (const e of Object.values(W)) for (const k of [e[3], e[7]]) if (k && !B[k] && !W[k]) { const s = stat.get(k); const zh = s ? top(s.zh, 2) : []; B[k] = [topLemma(k), glossOf(k), zh, zh.map(toHans)]; }
fs.writeFileSync(path.join(ROOT, 'data', 'pfx.json'), JSON.stringify({ w: W, b: B }));
fs.writeFileSync(path.join(ROOT, 'data', 'vc.json'), JSON.stringify(vc));
const per = {}; for (const e of Object.values(W)) per[e[2][0]] = (per[e[2][0]] || 0) + 1;
console.log('字首複合詞', Object.keys(W).length, '字根', Object.keys(B).length, '寫法對不上而略過', dropped, '｜KB', (fs.statSync(path.join(ROOT, 'data', 'pfx.json')).size / 1024).toFixed(0));
console.log(Object.entries(per).map(([k, n]) => `${lemmaOf(k)} ${n}`).join('　'));
console.log('略過的例子：', odd.join('；'));
for (const k of ['G4268', 'G1922', 'G3875', 'G1242', 'G4893', 'G1967', 'G1883', 'G4785', 'G3857', 'G1249', 'G5258', 'G3954', 'G1352', 'G2531', 'G0444']) console.log(k, lemmaOf(k), JSON.stringify(W[k] || null));
