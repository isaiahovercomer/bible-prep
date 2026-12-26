// 從「原文對照聖經」資料庫（interlinear-bible 的 data/）產生每個原文介系詞的聖經出處。
// 用法：node tools/build-occ.mjs /path/to/interlinear-bible/data
// 產出：data/lex.json（總表）＋ data/occ/<鍵>.json（各字的出處、格、恢復本常見譯法、代表經節、字首複合詞）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORDS } from '../js/data-langs.js';
import { KEY_VERSES, GREEK_PREFIX } from '../js/data-concepts.js';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let toHans = (x) => x;
try { const OpenCC = require(process.env.OPENCC || 'opencc-js'); const cv = OpenCC.Converter({ from: 'twp', to: 'cn' }); toHans = (x) => cv(x).replace(/藉着/g, '借着'); } catch { console.warn('（沒有 opencc-js，簡體欄位略過）'); }
const MULTI_CASE = new Set(['G1909', 'G5259', 'G3844', 'G4012', 'G4314', 'G1223', 'G2596', 'G5228', 'G3326']); // 接不同的格、意思不同的介系詞
const PRON_ZH = /^(我|你|他|她|它|祂|我們|你們|他們|她們|它們|自己|他的|你的|我的|其|的)$/;
const PRON_EN = /^(i|me|my|you|your|he|him|his|she|her|it|its|we|us|our|they|them|their|the|a|an|of)$/;

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const D = process.argv[2];
if (!D || !fs.existsSync(path.join(D, 'books.json'))) { console.error('需要 interlinear-bible/data 的路徑'); process.exit(1); }
const books = JSON.parse(fs.readFileSync(path.join(D, 'books.json'), 'utf8')).books;
const rd = (p) => { try { return JSON.parse(fs.readFileSync(path.join(D, p), 'utf8')); } catch { return null; } };

// ---- 收集要建的鍵 ----
const keys = new Map(); // baseKey -> {key, lang, base, req, words:Set}
function addKey(raw, word) {
  if (!raw || raw === '-') return;
  const key = raw.split(':')[0];
  if (!keys.has(key)) {
    const [main, req] = key.split('~');
    const lang = main[0]; // G / H / A
    keys.set(key, { key, lang, base: (lang === 'A' ? 'H' : lang) + main.slice(1), req: req ? 'H' + req : null, words: new Set() });
  }
  if (word) keys.get(key).words.add(word);
}
for (const code of ['grc', 'hbo', 'arc']) {
  for (const v of Object.values(WORDS[code])) {
    if (!v || v.startsWith('=')) continue;
    const f = v.split('|');
    const alts = f[0].split(' / '); const ks = (f[3] || '').split(',');
    ks.forEach((k, i) => addKey(k.trim(), alts[i]));
  }
}
const prefixStrongs = new Map(); // G#### -> stats for compound words
for (const list of Object.values(GREEK_PREFIX)) for (const [w, s] of list) prefixStrongs.set(s, { word: w, n: 0, lemma: new Map(), zh: new Map(), en: new Map() });

const byBase = new Map();
for (const k of keys.values()) { if (!byBase.has(k.base)) byBase.set(k.base, []); byBase.get(k.base).push(k); }

const acc = new Map(); // key -> data
const get = (key) => { if (!acc.has(key)) acc.set(key, { n: 0, lemma: new Map(), books: new Map(), cases: { g: 0, d: 0, a: 0 }, zh: new Map(), en: new Map(), zhc: {}, enc: {}, refs: new Set(), ot: 0, nt: 0 }); return acc.get(key); };
const inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);

const NOM = /^(?:N|T|A|D|R|C|X|K|I|Q|S|F|P)-[123]?([NGDAV])[SP]/;
const PTC = /^V-[0-9A-Z]+-([NGDAV])[SP][MFN]/;
function greekCase(words, i) {
  for (let j = i + 1; j < Math.min(words.length, i + 7); j++) {
    const m = words[j].m || '';
    const r = NOM.exec(m) || PTC.exec(m);
    if (r && 'GDA'.includes(r[1])) return r[1].toLowerCase();
  }
  return '';
}
const PUNCT = /[，。、；：？！「」『』（）“”‘’《》〔〕［］\[\],.;:?!"'()—–-]/g;
function rendering(tokv, idx, sep) {
  if (!tokv || !tokv.tok) return null;
  const parts = []; let last = -2;
  tokv.tok.forEach((t, ti) => {
    if (t.a && t.a.includes(idx)) {
      const s = t.t.replace(PUNCT, '').trim();
      if (!s) return;
      // 中間只隔空白就視為相連
      let gap = false;
      if (parts.length) for (let k = last + 1; k < ti; k++) if (tokv.tok[k].t.trim()) gap = true;
      parts.push((parts.length ? (gap ? '…' : sep) : '') + s); last = ti;
    }
  });
  return parts.length ? parts.join('') : '∅';
}

function scan(ver, testament) {
  for (const b of books) {
    if (b.testament !== testament) continue;
    for (let ch = 1; ch <= b.ch; ch++) {
      const j = rd(`${ver}/${b.osis}/${ch}.json`); if (!j) continue;
      let zh = null, en = null;
      const tokOf = (j2, n) => j2 && j2.verses.find(v => v.n === n);
      for (const v of j.verses) {
        v.w.forEach((w, i) => {
          const parts = (w.s || '').split('+'); const ms = (w.m || '').split('/');
          const lang = testament === 'NT' ? 'G' : (ms[0] && ms[0][0] === 'A' ? 'A' : 'H');
          const bases = parts.map(p => p.slice(0, 5)); const lemmas = (w.l || '').split('+');
          bases.forEach((base, pi) => {
            if (testament === 'NT' && prefixStrongs.has(base)) {
              const ps = prefixStrongs.get(base); ps.n++; inc(ps.lemma, w.l);
              zh ??= rd(`rcv-zh/${b.osis}/${ch}.json`); en ??= rd(`rcv-en/${b.osis}/${ch}.json`);
              const rz = rendering(tokOf(zh, v.n), i, ''); if (rz) inc(ps.zh, rz);
              const re = rendering(tokOf(en, v.n), i, ' '); if (re) inc(ps.en, re.toLowerCase());
            }
            const ks = byBase.get(base); if (!ks) return;
            for (const k of ks) {
              if (k.lang === 'A' && lang !== 'A') continue;
              if (k.lang === 'H' && /^H9\d\d\d$/.test(k.base) && lang !== 'H') continue; // 前綴：希伯來文與亞蘭文分開算
              if (k.req && !bases.includes(k.req)) continue;
              const a = get(k.key); a.n++; if (testament === 'NT') a.nt++; else a.ot++;
              inc(a.lemma, k.req ? w.t.replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3־׃]/g, '') : (lemmas[pi] || w.l));
              let c = '';
              if (testament === 'NT' && MULTI_CASE.has(k.key)) { c = greekCase(v.w, i); if (c) a.cases[c]++; }
              if (!a.books.has(b.osis)) a.books.set(b.osis, new Map());
              const bm = a.books.get(b.osis); const vk = `${ch}:${v.n}`;
              bm.set(vk, (bm.get(vk) || '') + c);
              a.refs.add(`${b.osis}.${ch}.${v.n}`);
              const prefixOnly = /^H9\d\d\d$/.test(k.base) && !k.req;
              if (!prefixOnly) {
                zh ??= rd(`rcv-zh/${b.osis}/${ch}.json`); en ??= rd(`rcv-en/${b.osis}/${ch}.json`);
                const rz = rendering(tokOf(zh, v.n), i, ''); if (rz) { inc(a.zh, rz); if (c) inc((a.zhc[c] ??= new Map()), rz); }
                const re = rendering(tokOf(en, v.n), i, ' '); if (re) { inc(a.en, re.toLowerCase()); if (c) inc((a.enc[c] ??= new Map()), re.toLowerCase()); }
              }
            }
          });
        });
      }
    }
  }
}
scan('tagnt', 'NT');
scan('tahot', 'OT');

const top = (m, n = 10, drop = null) => [...m.entries()].filter(([k]) => k !== '∅' && !(drop && drop.test(k))).sort((a, b) => b[1] - a[1]).slice(0, n);
const outDir = path.join(ROOT, 'data', 'occ'); fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
const lex = {};
const fileOf = (key) => key.replace('~', '_');
for (const k of keys.values()) {
  const a = acc.get(k.key);
  if (!a) { console.warn('！沒有出處：', k.key, [...k.words].join(' / ')); continue; }
  const lemma = top(a.lemma, 1)[0][0];
  const bookArr = [];
  for (const b of books) {
    const bm = a.books.get(b.osis); if (!bm) continue;
    let cur = null; const chs = [];
    for (const [vk, cs] of bm) {
      const [c, v] = vk.split(':'); const uniq = [...new Set(cs)].sort().join('');
      if (c !== cur) { chs.push(`${c}:${v}${uniq}`); cur = c; } else chs[chs.length - 1] += `,${v}${uniq}`;
    }
    bookArr.push([b.osis, [...bm.keys()].length, chs.join(';')]);
  }
  const kv = (KEY_VERSES[k.key] || []).filter(r => { const ok = a.refs.has(r); if (!ok) console.warn('！代表經節不含此字，剔除：', k.key, r); return ok; });
  const hasCase = a.cases.g + a.cases.d + a.cases.a > 0;
  const pfx = (GREEK_PREFIX[k.key] || []).map(([w, s, parts, gloss]) => {
    const ps = prefixStrongs.get(s); const dbLemma = ps && top(ps.lemma, 1)[0]?.[0];
    if (!ps || !ps.n) console.warn('！字首例字找不到：', w, s); else if (dbLemma.slice(0, 4) !== w.slice(0, 4)) console.warn('！字首例字與資料庫不同：', w, s, '資料庫是', dbLemma);
    const z = top(ps?.zh || new Map(), 1).map(x => x[0]);
    return { w, s, parts, gloss, n: ps?.n || 0, zh: z, zhs: z.map(toHans), en: top(ps?.en || new Map(), 1).map(x => x[0]) };
  });
  const rcvc = {}; for (const c of Object.keys(a.zhc)) { const zh = top(a.zhc[c], 10); rcvc[c] = { zh, zhs: zh.map(([w, n]) => [toHans(w), n]), en: top(a.enc[c] || new Map(), 10) }; }
  const data = { key: k.key, lang: k.lang, lemma, n: a.n, v: a.refs.size, ot: a.ot, nt: a.nt, ...(hasCase ? { cases: a.cases } : {}), books: bookArr,
    rcv: (() => { const ot = k.lang !== 'G'; const ok = (l) => (!ot || (l.length && l[0][1] >= 3 && l[0][1] / a.n >= 0.15) ? l : []); // 舊約對齊品質較低：最常見的譯法不到一成五就不列
      const zh = ok(top(a.zh, 8, ot ? PRON_ZH : null).filter(x => x[1] >= 2 || a.n < 12)); return { zh, zhs: zh.map(([w, n]) => [toHans(w), n]), en: ok(top(a.en, 8, ot ? PRON_EN : null).filter(x => x[1] >= 2 || a.n < 12)) }; })(), ...(hasCase ? { rcvc } : {}), kv, ...(pfx.length ? { pfx } : {}) };
  fs.writeFileSync(path.join(outDir, fileOf(k.key) + '.json'), JSON.stringify(data));
  lex[k.key] = { l: lemma, n: a.n, v: a.refs.size, ...(hasCase ? { c: [a.cases.g, a.cases.d, a.cases.a] } : {}) };
  console.log(k.key.padEnd(12), String(a.n).padStart(6), lemma.padEnd(14), '←', [...k.words].join(' / '), hasCase ? JSON.stringify(a.cases) : '', '|', top(a.zh, 4).map(x => x.join('×')).join(' '));
}
fs.writeFileSync(path.join(ROOT, 'data', 'lex.json'), JSON.stringify(lex));
fs.writeFileSync(path.join(ROOT, 'data', 'books.json'), JSON.stringify(books.map(b => ({ osis: b.osis, zh: b.zh, zhS: toHans(b.zh), abbr: b.zhAbbr, abbrS: toHans(b.zhAbbr), en: b.en, t: b.testament }))));
console.log('keys', Object.keys(lex).length);
