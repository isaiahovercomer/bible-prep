// 「經節」頁：選一節經文，列出其中的介系詞，以及用介系詞作字首組成的字（πρό-γνωσις、ἐπί-γνωσις…）。
// 原文與英文簡釋：本站的精簡逐章檔（STEPBible，CC BY 4.0）。字首的組成：data/pfx.json（tools/build-ref.mjs）。
// 恢復本經文不存放在本站；「恢復本常譯」是整本新約統計出來的前兩種譯法，按鈕可連到原文對照聖經看經文。
import { h, fill, CONCEPT, IDS, entry, icon, state, save, stage, go, toast, thumbImg, lex } from './app.js';
import { t, T, isEn, getUI, IL, num } from './i18n.js';
import { GREEK_PREFIX, CHAINS } from './data-concepts.js';

const cache = new Map();
const getJSON = (url) => { if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { cache.delete(url); throw e; })); return cache.get(url); };
let books = null, B = {}, VC = null, PFX = null;
const bookName = (b, short) => (isEn() ? b.en : getUI() === 'zh-Hans' ? (short ? b.abbrS : b.zhS) : (short ? b.abbr : b.zh));
const zhOf = (zh, zhs) => (getUI() === 'zh-Hans' ? zhs || zh : zh) || [];

// 介系詞接在字前面時的寫法（去掉重音以後；長的排前面）
const PREFIX = { G0303: ['ανα', 'αν'], G0473: ['αντι', 'αντ', 'ανθ'], G0575: ['απο', 'απ', 'αφ'], G1223: ['δια', 'δι'], G1519: ['εισ'], G1537: ['εκ', 'εξ'], G1722: ['εν', 'εμ', 'εγ', 'ελ'],
  G1909: ['επι', 'επ', 'εφ'], G2596: ['κατα', 'κατ', 'καθ'], G3326: ['μετα', 'μετ', 'μεθ'], G3844: ['παρα', 'παρ'], G4012: ['περι'], G4253: ['προ'], G4314: ['προσ'], G4862: ['συν', 'συμ', 'συγ', 'συλ', 'συσ', 'συρ', 'συ'], G5228: ['υπερ'], G5259: ['υπο', 'υπ', 'υφ'] };
const PREP_LEMMA = { G0303: 'ἀνά', G0473: 'ἀντί', G0575: 'ἀπό', G1223: 'διά', G1519: 'εἰς', G1537: 'ἐκ', G1722: 'ἐν', G1909: 'ἐπί', G2596: 'κατά', G3326: 'μετά', G3844: 'παρά', G4012: 'περί', G4253: 'πρό', G4314: 'πρός', G4862: 'σύν', G5228: 'ὑπέρ', G5259: 'ὑπό' };
const bare = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');
/** 把字的開頭照字首切開：πρόγνωσιν → ['πρό'] ＋ 'γνωσιν'（動詞過去式的 κατ-έβη、ἀπ-έστειλεν 也切得開） */
function splitWord(text, pks) {
  let nfd = text.normalize('NFD'); const pre = [];
  for (const pk of pks) {
    const b = bare(nfd); const f = PREFIX[pk].find((x) => b.startsWith(x)); if (!f) break;
    let c = 0, i = 0; for (; i < nfd.length; i++) { if (!/\p{M}/u.test(nfd[i])) { if (c === f.length) break; c++; } }
    pre.push(nfd.slice(0, i).normalize('NFC')); nfd = nfd.slice(i);
  }
  return { pre, rest: nfd.normalize('NFC') };
}
/** 希伯來文：前綴介系詞佔的是哪一個子音（連同母音符號） */
function hebSplit(text, parts, base) {
  const cl = text.match(/[\u05D0-\u05EA][^\u05D0-\u05EA]*/g); if (!cl) return null; let ci = 0;
  for (let k = 0; k < parts.length; k++) { const p = parts[k]; if (!/^H9\d\d\d$/.test(p)) break; if (p === 'H9009' && k > 0 && /^H900[345]$/.test(parts[k - 1])) continue; if (p === base) return ci < cl.length - 1 ? { a: cl.slice(0, ci).join(''), m: cl[ci], z: cl.slice(ci + 1).join('') } : null; ci++; }
  return null;
}

// 原文編號 → 本站的概念
let IDX = null;
function keyIndex() {
  if (IDX) return IDX; IDX = new Map();
  for (const code of ['grc', 'hbo', 'arc']) for (const id of IDS) {
    const e = entry(code, id); if (e.none || e.same || CONCEPT[id].cat === 'deixis') continue; // 指示詞、來去是動詞和代名詞，這一頁不列
    for (const a of e.alts) { if (!a.key || a.key === '-') continue; const [k, cs = ''] = a.key.split(':'); const [main, req] = k.split('~'); const lang = main[0]; const base = (lang === 'A' ? 'H' : lang) + main.slice(1); if (!IDX.has(base)) IDX.set(base, []); IDX.get(base).push({ id, key: k, cs, lang, base, req: req ? 'H' + req : null }); }
  }
  return IDX;
}
const uniq = (us) => { const seen = new Set(); return us.filter((u) => !seen.has(u.id) && seen.add(u.id)); };
function analyze(ws, nt, chain) {
  const idx = keyIndex(); const items = []; const todo = chain ? chain.items.map((x) => ({ g: bare(x.g), c: x.c })) : []; // 恢復本註解點明的那幾個介系詞，照註解的意思排第一
  ws.forEach((w, i) => {
    const parts = (w[1] || '').split('+').map((p) => p.slice(0, 5)); const lang = nt ? 'G' : (w[3] ? 'A' : 'H'); const cs = w[4] || '';
    let us = [];
    for (const base of parts) for (const u of idx.get(base) || []) {
      if ((u.lang === 'G') !== nt) continue; if (u.lang === 'A' && lang !== 'A') continue; if (u.lang === 'H' && /^H9\d\d\d$/.test(u.base) && lang !== 'H') continue; if (u.req && !parts.includes(u.req)) continue; us.push(u);
    }
    const reqs = new Set(us.filter((u) => u.req).map((u) => u.req)); if (reqs.size) us = us.filter((u) => u.req || !reqs.has(u.base)); // לִפְנֵי 算「在…前面」，不再另算 לְ
    if (cs) { const f = us.filter((u) => !u.cs || u.cs === cs); if (f.length) us = f; }
    if (us.length) { const key = us[0].key, base = us[0].base; let list = rank(uniq(us), w[2]); const ti = todo.findIndex((x) => x.g === bare(PREP_LEMMA[base] || lex[key]?.l || ''));
      if (ti >= 0) { const c = todo.splice(ti, 1)[0].c; list = [list.find((u) => u.id === c) || { id: c, key, cs: '', base }, ...list.filter((u) => u.id !== c)]; }
      items.push({ i, type: 'prep', w, parts, cs, us: list, key, base, e: nt && PFX.w[parts[0]] }); return; }
    if (nt && PFX.w[parts[0]]) items.push({ i, type: 'pfx', w, parts, sk: parts[0], e: PFX.w[parts[0]] });
  });
  return items;
}
const conceptsOf = (pk) => uniq(keyIndex().get(pk) || []);
/** 一個介系詞對到好幾個概念時，用這一節的英文簡釋（according to、through、unto…）挑最貼近的排第一 */
function rank(us, gloss) {
  if (us.length < 2) return us; const g = ' ' + String(gloss || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim() + ' '; let best = 0, bi = -1;
  us.forEach((u, i) => { for (const a of entry('en', u.id).alts || []) { const w = a.w.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); if (w && g.includes(' ' + w + ' ') && w.length > best) { best = w.length; bi = i; } } });
  return bi > 0 ? [us[bi], ...us.filter((_, i) => i !== bi)] : us;
}

// ── 出處的寫法 ──
const CN = '〇一二三四五六七八九';
function cn(s) { if (/^\d+$/.test(s)) return +s; const val = (c) => (c === '○' || c === '零' ? 0 : CN.indexOf(c)); if (/[十百]/.test(s)) { let n = 0, cur = 0; for (const c of s) { if (c === '百') { n += (cur || 1) * 100; cur = 0; } else if (c === '十') { n += (cur || 1) * 10; cur = 0; } else cur = val(c); } return n + cur; } return +[...s].map(val).join(''); }
const toCn = (n) => (n <= 10 ? (n === 10 ? '十' : CN[n]) : n < 20 ? '十' + CN[n - 10] : n % 10 === 0 && n < 100 ? CN[n / 10] + '十' : [...String(n)].map((d) => CN[+d]).join(''));
const label = (o, c, v, short = true) => (isEn() ? `${B[o].en} ${c}:${v}` : short ? `${bookName(B[o], true)}${toCn(c)}${v}` : `${bookName(B[o])} ${c}:${v}`);
function parseRef(s) {
  s = String(s || '').trim().replace(/\s+/g, ' '); if (!s) return null;
  const m0 = /^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/.exec(s); if (m0 && B[m0[1]]) return [m0[1], +m0[2], +m0[3]];
  const low = s.toLowerCase(); const cand = [];
  for (const b of books) for (const n of [b.zh, b.zhS, b.abbr, b.abbrS, b.en, b.en.replace(/ /g, ''), b.osis]) cand.push([n.toLowerCase(), b]);
  cand.sort((a, b) => b[0].length - a[0].length); let hit = cand.find(([n]) => low.startsWith(n)); let used = hit ? hit[0].length : 0;
  if (!hit) { const m = /^([1-3]?\s?[a-z]{2,})\.?/.exec(low); if (m) { const k = m[1].replace(/\s/g, ''); const b = books.find((x) => x.en.toLowerCase().replace(/\s/g, '').startsWith(k) || x.osis.toLowerCase().startsWith(k)); if (b) { hit = [k, b]; used = m[0].length; } } }
  if (!hit) return null; const b = hit[1]; const rest = s.slice(used).replace(/^[\s.．第]+/, '');
  const N = '[0-9]+|[〇○零一二三四五六七八九十百]+'; const m = new RegExp(`^(${N})\\s*(?:[:：.．,，章篇\\s]\\s*)?(?:第)?(${N})?`).exec(rest); if (!m) return [b.osis, 1, 1];
  let ch = cn(m[1]), v = m[2] ? cn(m[2]) : 0; if (!v && VC[b.osis].length === 1) { v = ch; ch = 1; }
  return [b.osis, ch, v || 1];
}
function clamp(o, c, v) { const cs = VC[o]; c = Math.min(Math.max(1, c || 1), cs.length); v = Math.min(Math.max(1, v || 1), cs[c - 1] || 1); return [o, c, v]; }
function step(o, c, v, d) { // 上一節／下一節（跨章、跨卷）
  let bi = books.findIndex((b) => b.osis === o); v += d;
  if (v < 1) { c--; if (c < 1) { bi--; if (bi < 0) return null; o = books[bi].osis; c = VC[o].length; } v = VC[o][c - 1]; } else if (v > VC[o][c - 1]) { c++; v = 1; if (c > VC[o].length) { bi++; if (bi >= books.length) return null; o = books[bi].osis; c = 1; } }
  return [o, c, v];
}
const EXAMPLES = ['1Pet.1.2', '2Pet.1.2', 'Rom.11.36', 'John.1.1', 'Eph.4.6', 'Acts.2.38', 'Rom.8.29', 'Gen.1.1'];

export async function renderRef(root, arg) {
  const box = h('div', { class: 'page refp' }, h('h1', {}, t('ref.title')), h('p', { class: 'small' }, t('occ.loading'))); root.prepend(box);
  try { [books, VC, PFX] = await Promise.all([getJSON('data/books.json'), getJSON('data/vc.json'), getJSON('data/pfx.json')]); } catch { fill(box, h('h1', {}, t('ref.title')), h('p', { class: 'warn' }, t('occ.fail'))); stage.blank(); return; }
  B = Object.fromEntries(books.map((b) => [b.osis, b]));
  let [o, c, v] = clamp(...(parseRef(arg) || parseRef(state.ref) || ['1Pet', 1, 2])); const here = `${o}.${c}.${v}`;
  if (state.ref !== here) { state.ref = here; save(); }
  const b = B[o]; const nt = b.t === 'NT'; const lg = nt ? 'el' : 'he';
  const goRef = (r) => { if (r) go(`#/ref/${r[0]}.${r[1]}.${r[2]}`); };

  // 選擇出處
  const selB = h('select', { 'aria-label': t('ref.book'), onchange: (e) => goRef(clamp(e.target.value, 1, 1)) }, ['OT', 'NT'].map((tt) => h('optgroup', { label: t(tt === 'OT' ? 'ref.ot' : 'ref.nt') }, books.filter((x) => x.t === tt).map((x) => h('option', { value: x.osis, selected: x.osis === o }, bookName(x))))));
  const selC = h('select', { 'aria-label': t('ref.ch'), onchange: (e) => goRef(clamp(o, +e.target.value, 1)) }, VC[o].map((_, i) => h('option', { value: i + 1, selected: i + 1 === c }, isEn() ? `ch. ${i + 1}` : `${i + 1} ${t('ref.ch')}`)));
  const selV = h('select', { 'aria-label': t('ref.v'), onchange: (e) => goRef(clamp(o, c, +e.target.value)) }, Array.from({ length: VC[o][c - 1] || 1 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === v }, isEn() ? `v. ${i + 1}` : `${i + 1} ${t('ref.v')}`)));
  const inp = h('input', { type: 'search', class: 'search', placeholder: t('ref.ph'), 'aria-label': t('ref.ph'), enterkeyhint: 'search' });
  const submit = () => { const r = parseRef(inp.value); if (!r) { toast(t('ref.bad')); return; } goRef(clamp(...r)); };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  const picker = h('div', { class: 'refbox' }, h('div', { class: 'refpick' }, selB, selC, selV), h('div', { class: 'refgo' }, inp, h('button', { class: 'btn primary', type: 'button', onclick: submit }, t('ref.go'))),
    h('div', { class: 'chips refex' }, EXAMPLES.map((r) => { const [eo, ec, ev] = r.split('.'); return h('button', { class: r === here ? 'on' : '', onclick: () => go(`#/ref/${r}`) }, label(eo, +ec, +ev)); })));
  const head = h('div', { class: 'chead' }, h('button', { class: 'nav', 'aria-label': t('ref.prev'), title: t('ref.prev'), onclick: () => goRef(step(o, c, v, -1)) }, icon('left')),
    h('div', {}, h('h1', {}, `${bookName(b)} ${c}:${v}`), h('p', { class: 'def' }, t('ref.tap'))), h('button', { class: 'nav', 'aria-label': t('ref.next'), title: t('ref.next'), onclick: () => goRef(step(o, c, v, 1)) }, icon('right')));
  const body = h('div', {}, h('p', { class: 'small' }, t('occ.loading')));
  const open = h('p', {}, h('a', { class: 'btn', href: `${IL}#${o}.${c}.${v}`, target: '_blank', rel: 'noopener' }, t('occ.open')));
  fill(box, picker, head, body, open, h('p', { class: 'small' }, t('ref.lead')), h('p', { class: 'small' }, t('ref.src')));
  document.title = `${label(o, c, v, false)}｜${t('app')}`;

  let ws; try { ws = (await getJSON(`data/v/${o}/${c}.json`))[v]; if (!ws) throw new Error('no verse'); } catch { fill(body, h('p', { class: 'warn' }, t('occ.fail'))); stage.blank(); return; }
  const items = analyze(ws, nt, CHAINS.find((k) => k.ref === here)); const byWord = new Map(items.map((it, n) => [it.i, n]));
  let cur = { n: -1, id: null };
  const wordNode = (w, it) => {
    if (it?.type === 'pfx') { const sp = splitWord(w[0], it.e[2]); if (sp.pre.length) return h('b', { lang: lg }, sp.pre.map((x) => h('em', {}, x)), sp.rest); }
    if (it?.type === 'prep' && !nt) { const hs = hebSplit(w[0], it.parts, it.base); if (hs) return h('b', { lang: lg }, hs.a, h('em', {}, hs.m), hs.z); }
    return h('b', { lang: lg }, w[0]);
  };
  const grid = h('div', { class: 'ilw refwords', dir: nt ? 'ltr' : 'rtl' }, ws.map((w, i) => { const n = byWord.get(i); const it = n == null ? null : items[n]; const whole = it?.type === 'prep' && !(!nt && hebSplit(w[0], it.parts, it.base));
    return h('span', { class: (it ? 'hit' : '') + (whole ? ' on' : ''), dataset: n == null ? {} : { n }, role: it ? 'button' : null, tabindex: it ? 0 : null, onclick: it ? () => pick(n, null, true) : null }, wordNode(w, it), h('small', { dir: 'ltr' }, w[2] || '·')); }));
  const cards = h('div', { class: 'ritems' });
  const CASE = { g: 'gen.', d: 'dat.', a: 'acc.' };
  const chips = (n, us, pk) => h('div', { class: 'rcon' }, us.map((u) => h('button', { class: 'rchip' + (cur.n === n && cur.id === u.id && (cur.pk || null) === (pk || null) ? ' on' : ''), type: 'button', onclick: () => pick(n, u.id, false, pk) }, thumbImg(u.id, 'thumb sm'), h('span', {}, T(CONCEPT[u.id])))));
  const occLink = (key, id, cs) => { const cnt = lex[key]?.n; return h('a', { class: 'occ', href: `#/occ/${encodeURIComponent(key)}?from=${id}${cs ? '&c=' + cs : ''}`, title: t('bibleRefs') }, icon('book'), cnt ? `${t('bibleRefs')} ${t('times', num(cnt))}` : t('bibleRefs')); };
  const partsLine = (it) => { // πρόγνωσις（foreknowledge · 恢復本：先見）＝ πρό ＋ γινώσκω（to know）
    const e = it.e; const base = e[3] && (PFX.w[e[3]] || PFX.b[e[3]]); const via = e[7] && (PFX.w[e[7]] || PFX.b[e[7]]); const zh = zhOf(e[4], e[5]); const bz = base ? zhOf(base[4] || base[2], base[5] || base[3]) : [];
    const cur8 = (GREEK_PREFIX[e[2][0]] || []).find((x) => x[1] === (it.sk || it.parts[0]));
    return [h('p', { class: 'rparts' }, h('b', { lang: 'el' }, e[0]), e[1] ? ` ${e[1]}` : '', !isEn() && zh.length ? h('span', { class: 'rcv' }, `${t('ref.rcv')}${zh.join('、')}`) : null),
      h('p', { class: 'rparts eq' }, '＝ ', e[2].map((pk, k) => [k ? ' ＋ ' : '', h('em', { lang: 'el' }, PREP_LEMMA[pk])]), base ? [' ＋ ', h('b', { lang: 'el' }, base[0]), base[1] ? h('small', {}, ` ${base[1]}${!isEn() && bz[0] ? '・' + bz[0] : ''}`) : null] : ` ＋ ${t('ref.root')}`, via && via[0] !== e[0] ? h('small', {}, `（${t('ref.via')} ${via[0]}）`) : null),
      cur8 ? h('p', { class: 'rparts note' }, T(cur8[3])) : null];
  };
  function draw() {
    fill(cards, items.map((it, n) => {
      const on = cur.n === n;
      if (it.type === 'prep') return h('div', { class: 'ritem' + (on ? ' on' : ''), dataset: { n } },
        h('div', { class: 'rhead' }, h('span', { class: 'rk' }, t('ref.prep')), wordNode(it.w, it), it.w[2] ? h('small', {}, it.w[2]) : null, it.cs ? h('span', { class: 'case' }, '+' + CASE[it.cs]) : null),
        chips(n, it.us), it.e && nt ? partsLine(it) : null,
        h('div', { class: 'rlinks' }, occLink(it.key, (on && cur.id) || it.us[0].id, it.cs)));
      return h('div', { class: 'ritem px' + (on ? ' on' : ''), dataset: { n } },
        h('div', { class: 'rhead' }, h('span', { class: 'rk' }, t('ref.pfx')), wordNode(it.w, it), it.w[2] ? h('small', {}, it.w[2]) : null),
        partsLine(it),
        it.e[2].map((pk) => { const us = conceptsOf(pk); return h('div', { class: 'rpre' }, h('b', { lang: 'el' }, PREP_LEMMA[pk]), us.length ? chips(n, us, pk) : null, us.length ? h('div', { class: 'rlinks' }, occLink(pk, us[0].id, '')) : null); }));
    }));
    grid.querySelectorAll('span.hit').forEach((s) => s.classList.toggle('sel', +s.dataset.n === cur.n));
  }
  function pick(n, id, scroll, pk) {
    const it = items[n]; if (!it) return; const us = it.type === 'prep' ? it.us : conceptsOf(pk || it.e[2][0]);
    cur = { n, id: id || us[0]?.id || null, pk: it.type === 'pfx' ? (pk || it.e[2][0]) : null };
    if (cur.id) stage.load(cur.id); else stage.blank();
    draw(); if (scroll) cards.querySelector(`.ritem[data-n="${n}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  fill(body, grid, h('h2', {}, t('ref.items', num(items.length))), items.length ? cards : h('p', { class: 'lead' }, t('ref.none')));
  if (items.length) pick(0); else stage.blank();
}
