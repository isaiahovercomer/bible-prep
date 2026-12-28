// 聖經出處頁：某個希臘文／希伯來文／亞蘭文介系詞出現在哪些經節。
// 統計資料（data/occ/*.json）是建置時從「原文對照聖經」資料庫算出來的；經文本身在點選時纔向該資料庫讀取。
import { h, fill, add, LANG, CONCEPT, IDS, entry, icon, sheet, route, state } from './app.js';
import { t, T, num, isEn, getUI, IL, gram } from './i18n.js';

let books = null; const cache = new Map();
const getJSON = (url) => { if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { cache.delete(url); throw e; })); return cache.get(url); };
const fileOf = (key) => key.replace('~', '_');
const bookName = (b, short) => (isEn() ? b.en : getUI() === 'zh-Hans' ? (short ? b.abbrS : b.zhS) : (short ? b.abbr : b.zh));
const parseBook = (s) => s.split(';').flatMap((chunk) => { const [ch, vs] = chunk.split(':'); return vs.split(',').map((x) => { const m = /^(\d+)([gda]*)$/.exec(x); return { ch: +ch, v: +m[1], cs: m[2] }; }); });

/** 這個鍵在三種聖經語言的詞彙表裏，用在哪些概念 */
function usages(key) {
  const out = [];
  for (const code of ['grc', 'hbo', 'arc']) for (const id of IDS) { const e = entry(code, id); if (e.none || e.same) continue; for (const a of e.alts) if (a.key && a.key.split(':')[0] === key) out.push({ code, id, a, cs: a.key.split(':')[1] || '' }); }
  return out;
}
function matcher(key) {
  const [main, req] = key.split('~'); const lang = main[0]; const base = (lang === 'A' ? 'H' : lang) + main.slice(1); const rq = req ? 'H' + req : null; const prefix = /^H9\d\d\d$/.test(base);
  return (w) => { const parts = (w.s || '').split('+').map((p) => p.slice(0, 5)); if (!parts.includes(base)) return false; if (rq && !parts.includes(rq)) return false; const aram = (w.m || '')[0] === 'A'; if (lang === 'A' && !aram) return false; if (lang === 'H' && prefix && aram) return false; return true; };
}

export async function renderOcc(panel, key, q = {}) {
  const root = h('div', { class: 'page occp' }, h('p', { class: 'lead' }, t('occ.loading'))); add(panel, root);
  const back = h('a', { class: 'link back', href: `#/learn/${CONCEPT[q.from] ? q.from : state.id}` }, icon('left'), t('occ.back'));
  let data;
  if (!/^[A-Za-z0-9~_:+-]{1,40}$/.test(key || '')) { fill(root, back, h('p', { class: 'warn' }, t('occ.none'))); return; } // 網址帶來的字只收編號的寫法，才拿去組檔名
  try { [data, books] = await Promise.all([getJSON(`data/occ/${fileOf(key || '')}.json`), books || getJSON('data/books.json')]); } catch { fill(root, back, h('p', { class: 'warn' }, t('occ.none'))); return; }
  if (route.page !== 'occ' || route.arg !== key) return;
  const B = Object.fromEntries(books.map((b) => [b.osis, b]));
  const uses = usages(key); const first = uses[0]; const code = first?.code || (data.lang === 'G' ? 'grc' : data.lang === 'A' ? 'arc' : 'hbo'); const L = LANG[code];
  const bare = (x) => x.replace(/[\u0591-\u05c7]/g, '').length; const us = [...uses].sort((x, y) => bare(x.a.w) - bare(y.a.w)); const words = [...new Set(us.map((u) => u.a.w))]; const roms = [...new Set(us.map((u) => u.a.r).filter(Boolean))]; // 標題用最短的寫法
  let filter = (q.c || '').replace(/[^gda]/g, ''); if (!data.cases) filter = '';
  const lg = code === 'grc' ? 'el' : 'he';

  const head = h('header', { class: 'ohead' }, h('div', { class: 'lemma', lang: lg, dir: L.dir || 'ltr' }, words[0] || data.lemma),
    h('div', {}, h('p', { class: 'rom' }, roms.join(' · ')), h('p', { class: 'small' }, `${T(L)} · ${key.replace(/^A/, 'H').replace('~', ' + H')}${words.length > 1 ? ' · ' + words.slice(1).join(' / ') : ''}`)));
  const stat = h('p', { class: 'lead' }, t('occ.count', num(data.n), num(data.v)), data.ot && data.nt ? `（${t('occ.ot')} ${num(data.ot)}・${t('occ.nt')} ${num(data.nt)}）` : '');
  const sections = [];
  if (uses.length) sections.push(h('section', {}, h('h2', {}, t('occ.usage')), h('div', { class: 'usechips' }, uses.map((u) => h('a', { href: `#/learn/${u.id}` }, h('b', {}, T(CONCEPT[u.id])), u.a.g ? h('small', { dir: 'auto' }, gram(u.a.g)) : null)))));

  const listBox = h('div', {});
  const drawList = () => {
    const pass = (x) => !filter || [...filter].some((c) => x.cs.includes(c));
    const rows = data.books.map(([osis, , s]) => ({ b: B[osis], osis, vs: parseBook(s).filter(pass) })).filter((r) => r.vs.length);
    const max = Math.max(1, ...rows.map((r) => r.vs.length));
    fill(listBox, h('p', { class: 'small' }, t('occ.tap')), rows.map((r) => {
      const chips = h('div', { class: 'vchips' }); let open = false;
      const row = h('button', { class: 'brow', 'aria-expanded': 'false', onclick: () => { open = !open; row.setAttribute('aria-expanded', String(open)); if (open && !chips.childElementCount) add(chips, r.vs.map((x) => h('button', { onclick: () => openVerse(r.osis, x.ch, x.v) }, `${x.ch}:${x.v}`))); chips.hidden = !open; } },
        h('span', { class: 'bn' }, bookName(r.b)), h('span', { class: 'bbar' }, h('i', { style: `width:${Math.max(3, (r.vs.length / max) * 100)}%` })), h('span', { class: 'bc' }, num(r.vs.length)));
      chips.hidden = true; return [row, chips];
    }));
  };
  if (data.cases) {
    const tot = data.cases.g + data.cases.d + data.cases.a; const chip = (c, label, n) => h('button', { class: filter === c ? 'on' : '', onclick: () => { filter = c; caseChips.replaceWith(caseChips = mk()); drawList(); drawRcv(); } }, `${label} ${num(n)}`);
    const mk = () => h('div', { class: 'chips' }, chip('', t('occ.all'), tot), ['g', 'd', 'a'].filter((c) => data.cases[c]).map((c) => chip(c, t('occ.' + c), data.cases[c])), filter.length > 1 ? chip(filter, [...filter].map((c) => t('occ.' + c)).join('＋'), [...filter].reduce((s, c) => s + data.cases[c], 0)) : null);
    let caseChips = mk(); sections.push(h('section', {}, h('h2', {}, t('occ.cases')), caseChips, h('p', { class: 'small' }, t('occ.caseNote'))));
  }
  const rcvBox = h('div', {});
  const pickRcv = (o) => (isEn() ? o?.en : getUI() === 'zh-Hans' ? (o?.zhs || o?.zh) : o?.zh) || [];
  const drawRcv = () => { // 選了某一種格，就只列那一種格的譯法
    const rcv = pickRcv(filter.length === 1 && data.rcvc?.[filter] ? data.rcvc[filter] : data.rcv); if (!rcv.length) { fill(rcvBox); return; } const max = rcv[0][1];
    fill(rcvBox, h('section', {}, h('h2', {}, t('occ.rcv'), filter.length === 1 && data.rcvc?.[filter] ? `（＋${t('occ.' + filter)}）` : ''), h('div', { class: 'bars' }, rcv.map(([w, n]) => h('div', { class: 'barrow' }, h('span', { class: 'bw' }, w), h('span', { class: 'bbar' }, h('i', { style: `width:${Math.max(3, (n / max) * 100)}%` })), h('span', { class: 'bc' }, num(n))))), h('p', { class: 'small' }, t(data.lang === 'G' ? 'occ.rcvNote' : 'occ.rcvNoteOT'))));
  };
  drawRcv(); sections.push(rcvBox);
  if (data.kv?.length) sections.push(h('section', {}, h('h2', {}, t('occ.key')), h('div', { class: 'vchips open' }, data.kv.map((r) => { const [o, c, v] = r.split('.'); return h('button', { onclick: () => openVerse(o, +c, +v) }, `${bookName(B[o], true)}${isEn() ? ' ' : ''}${c}:${v}`); }))));
  if (data.pfx?.length) sections.push(h('section', {}, h('h2', {}, t('occ.prefix')), h('div', { class: 'pfx' }, data.pfx.map((p) => h('div', {}, h('b', { lang: 'el' }, p.w), h('small', { lang: 'el' }, p.parts), h('span', {}, T(p.gloss)), (isEn() ? p.en : getUI() === 'zh-Hans' ? p.zhs || p.zh : p.zh)?.[0] ? h('em', {}, `${t('occ.rcvIs')}${(isEn() ? p.en : getUI() === 'zh-Hans' ? p.zhs || p.zh : p.zh)[0]}`) : null, h('small', {}, t('times', num(p.n))))))));
  sections.push(h('section', {}, h('h2', {}, t('occ.books')), listBox)); drawList();
  fill(root, back, head, stat, sections);

  const match = matcher(key);
  // 經文視窗：原文取自本站的精簡逐章檔（STEPBible，CC BY 4.0）；恢復本經文不存放在本站，按鈕連到原文對照聖經。
  async function openVerse(osis, ch, v) {
    const b = B[osis]; const title = h('h2', {}, `${bookName(b)} ${ch}:${v}`); const rtl = b.t !== 'NT';
    let close = () => {};
    const link = () => h('p', {}, h('a', { class: 'btn primary', href: `${IL}#${osis}.${ch}.${v}`, target: '_blank', rel: 'noopener' }, t('occ.open')), ' ', h('a', { class: 'btn', href: `#/ref/${osis}.${ch}.${v}`, onclick: () => close() }, t('ref.all')));
    const box = h('div', { class: 'verse' }, title, h('p', { class: 'small' }, t('occ.loading'))); close = sheet(box);
    try {
      const chap = await getJSON(`data/v/${osis}/${ch}.json`); const ws = chap[v]; if (!ws) throw new Error('no verse');
      const hit = ws.map((w) => match({ s: w[1], m: w[3] ? 'A' : '' })); const lg = rtl ? 'he' : 'el';
      const line = h('p', { class: 'orig', lang: lg, dir: rtl ? 'rtl' : 'ltr' }, ws.map((w, i) => [h('span', { class: hit[i] ? 'hl' : '' }, w[0]), /־$/.test(w[0]) ? '' : ' ']));
      const grid = h('div', { class: 'ilw', dir: rtl ? 'rtl' : 'ltr' }, ws.map((w, i) => h('span', { class: hit[i] ? 'on' : '' }, h('b', { lang: lg }, w[0]), h('small', { dir: 'ltr' }, w[2] || '·'))));
      fill(box, title, line, grid, link());
    } catch { fill(box, title, h('p', { class: 'warn' }, t('occ.fail')), link()); }
  }
}
