// 「比較」頁：把兩到四個介系詞（概念）擺在一起——圖並排、逐項標出相同與不同、各語言用的是不是同一個字，
// 還可以整頁存成一張圖片。
import { h, fill, CONCEPT, LANG, entry, state, save, stage, go, toast, sheet, say, langName, thumbURL } from './app.js';
import { t, T, isEn, getUI } from './i18n.js';
import { CATS, CONCEPTS, FEAT_DIMS, FEAT_VALS, FEATS, CMP_SETS } from './data-concepts.js';

const MAX = 4;
const big = new Map(); // 大張的圖（換主題就重畫）
// 3D 舞台還沒載好（或這個瀏覽器不能畫 3D）時，先用預先畫好的小圖
function picture(id, px = 420) {
  if (!stage.isReady) return thumbURL(id);
  const k = `${state.theme}|${id}|${px}`; if (!big.has(k)) { try { big.set(k, stage.thumb(id, px, 0.6) || thumbURL(id)); } catch { big.set(k, thumbURL(id)); } } return big.get(k);
}
const feats = (id) => (FEATS[id] || '').split(' ');
const fval = (di, v) => T(FEAT_VALS[FEAT_DIMS[di].id][v] || ['—', '—']);
const words = (code, id) => { const e = entry(code, id); return e.none ? [] : e.alts.map((a) => a.w); };
const norm = (w) => w.toLowerCase().replace(/[\s…〜~().（）]/g, '');

/** 算出比較結果（畫面和存成圖片共用） */
function compute(ids) {
  const rows = FEAT_DIMS.map((d, di) => { const vals = ids.map((id) => feats(id)[di]); return { label: T(d), vals: vals.map((v) => fval(di, v)), same: vals.every((v) => v === vals[0]), raw: vals }; });
  const langs = state.langs.map((code) => {
    const cells = ids.map((id) => words(code, id)); const count = new Map();
    cells.forEach((ws) => new Set(ws.map(norm)).forEach((w) => count.set(w, (count.get(w) || 0) + 1)));
    const shared = cells.map((ws) => ws.map((w) => (count.get(norm(w)) || 0) > 1)); // 這個字在別的概念也用
    return { code, cells, shared, any: shared.some((r) => r.some(Boolean)), all: cells.every((ws) => ws.length && ws.some((w) => count.get(norm(w)) === ids.length)) };
  });
  return { rows, langs, same: rows.filter((r) => r.same), diff: rows.filter((r) => !r.same) };
}
const parseIds = (arg) => [...new Set(String(arg || '').split(',').filter((id) => CONCEPT[id]))].slice(0, MAX);

export function renderCmp(root, arg) {
  let ids = parseIds(arg); if (ids.length < 2) ids = parseIds((state.cmp || []).join(',')); if (ids.length < 2) ids = ['in', 'into'];
  state.cmp = ids; save();
  const set = (list) => go(`#/cmp/${list.join(',')}`);
  const R = compute(ids);

  const seg = h('div', { class: 'seg' }, h('a', { href: '#/table' }, t('cmp.tabLang')), h('a', { class: 'on', href: `#/cmp/${ids.join(',')}` }, t('cmp.tabCmp')));
  const chosen = h('div', { class: 'chips cmpsel' }, ids.map((id) => h('button', { class: 'on', title: t('cmp.remove'), onclick: () => { if (ids.length <= 2) { toast(t('cmp.min')); return; } set(ids.filter((x) => x !== id)); } }, T(CONCEPT[id]), ids.length > 2 ? ' ×' : '')),
    ids.length < MAX ? h('button', { class: 'add', onclick: () => openPicker() }, `＋ ${t('cmp.add')}`) : null, h('button', { onclick: () => openPicker(true) }, t('cmp.change')));
  const presets = h('div', { class: 'chips cmpsets' }, CMP_SETS.map((s) => h('button', { class: s.join() === ids.join() ? 'on' : '', onclick: () => set(s) }, s.map((id) => T(CONCEPT[id]).replace(/[（(].*$/, '').replace(/…$/, '').trim()).join('｜'))));

  // 圖並排
  const pics = h('div', { class: `cmpgrid n${ids.length}` }, ids.map((id) => h('a', { class: 'cmpcol', href: `#/learn/${id}`, title: t('cmp.open') }, h('img', { class: 'cmppic', alt: '', src: picture(id) }), h('b', {}, T(CONCEPT[id])), h('small', {}, T(CONCEPT[id].def)))));
  if (!stage.isReady) stage.whenReady().then((s) => { if (s && pics.isConnected) pics.querySelectorAll('img.cmppic').forEach((im, k) => { im.src = picture(ids[k]); }); }); // 舞台載好後換成大張的圖

  // 逐項對照
  const legend = h('p', { class: 'cmplegend' }, h('i', { class: 'k same' }), t('cmp.same'), h('i', { class: 'k diff' }), t('cmp.diff'));
  const ftab = h('div', { class: 'cmptab', style: `--n:${ids.length}` }, h('div', { class: 'cmprow head' }, h('span', {}), ids.map((id) => h('span', {}, T(CONCEPT[id])))),
    R.rows.map((r) => h('div', { class: 'cmprow ' + (r.same ? 'same' : 'diff') }, h('span', { class: 'lab' }, r.label), r.vals.map((v) => h('span', {}, v)))));
  const sum = h('div', { class: 'cmpsum' }, R.same.length ? h('p', {}, h('b', { class: 'same' }, t('cmp.sameAt')), R.same.map((r) => `${r.label}（${r.vals[0]}）`).join(isEn() ? '; ' : '；')) : null,
    R.diff.length ? h('p', {}, h('b', { class: 'diff' }, t('cmp.diffAt')), R.diff.map((r) => r.label).join(isEn() ? ', ' : '、')) : h('p', {}, t('cmp.noDiff')));

  // 各語言的說法：同一個字（這種語言不分）還是不同的字
  const ltab = h('div', { class: 'cmptab words', style: `--n:${ids.length}` }, h('div', { class: 'cmprow head' }, h('span', {}), ids.map((id) => h('span', {}, T(CONCEPT[id])))),
    R.langs.map((L) => { const l = LANG[L.code]; const lg = L.code === 'grc' ? 'el' : L.code === 'hbo' || L.code === 'arc' ? 'he' : L.code;
      return h('div', { class: 'cmprow ' + (L.any ? 'shared' : 'apart') }, h('span', { class: 'lab' }, langName(l), h('small', {}, L.any ? t('cmp.oneWord') : t('cmp.apart'))),
        L.cells.map((ws, ci) => h('span', { lang: lg, dir: l.dir || 'ltr' }, ws.length ? ws.map((w, wi) => h('button', { class: 'cw' + (L.shared[ci][wi] ? ' sh' : ''), title: t('speak'), onclick: () => say(L.code, [w]) }, w)) : '—'))); }));

  const save1 = h('button', { class: 'btn primary', type: 'button', onclick: () => exportImage(ids) }, t('cmp.save'));
  const box = h('div', { class: 'page cmpp' }); root.prepend(box);
  fill(box, seg, h('h1', {}, t('cmp.title')), h('p', { class: 'lead' }, t('cmp.lead')), chosen, presets,
    pics, h('h2', {}, t('cmp.h.feat')), legend, ftab, sum, h('h2', {}, t('cmp.h.words')), h('p', { class: 'small' }, t('cmp.wordsHint')), ltab, h('p', { class: 'cmpact' }, save1), h('p', { class: 'small' }, t('cmp.note')));

  function openPicker(replace = false) {
    let sel = replace ? [] : [...ids];
    const box = h('div', { class: 'cmppick' }); let close = () => {};
    const draw = () => fill(box, h('h2', {}, t('cmp.pick')), h('p', { class: 'small' }, t('cmp.pickHint', sel.length)),
      CATS.map((k) => [h('h3', {}, T(k)), h('div', { class: 'chips' }, CONCEPTS.filter((c) => c.cat === k.id).map((c) => h('button', { class: sel.includes(c.id) ? 'on' : '', onclick: () => { if (sel.includes(c.id)) sel = sel.filter((x) => x !== c.id); else if (sel.length < MAX) sel.push(c.id); else { toast(t('cmp.max')); return; } draw(); } }, T(c))))]),
      h('div', { class: 'sheet-actions' }, h('button', { class: 'btn primary', onclick: () => { if (sel.length < 2) { toast(t('cmp.min')); return; } close(); set(sel); } }, t('done'))));
    draw(); close = sheet(box);
  }
}

// ── 存成一張圖片（自己用畫布排版：圖、逐項對照、各語言的說法） ──
const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
function wrap(ctx, text, maxW) { // 中文逐字、英文逐詞折行
  const out = []; let line = '';
  for (const tok of String(text).match(/[A-Za-z0-9\u00C0-\u024F\u0370-\u03FF\u1F00-\u1FFF\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0E00-\u0EFF\u1780-\u17FF\u0900-\u09FF'’\-.,;:!?()]+|\s+|./gu) || []) {
    if (ctx.measureText(line + tok).width > maxW && line.trim()) { out.push(line.trimEnd()); line = tok.trimStart(); } else line += tok;
  }
  if (line.trim()) out.push(line.trimEnd()); return out.length ? out : [''];
}
async function exportImage(ids) {
  const R = compute(ids); const cs = getComputedStyle(document.documentElement); const v = (n) => cs.getPropertyValue(n).trim();
  const C = { bg: v('--bg'), card: v('--card'), card2: v('--card2'), line: v('--line'), text: v('--text'), strong: v('--strong'), muted: v('--muted'), gold: v('--gold'), ok: v('--ok'), thumb: v('--thumb-bg') };
  const FF = `"IL Greek","IL Hebrew",${getComputedStyle(document.body).fontFamily}`; const n = ids.length; const W = 1200, P = 44, G = 16, LAB = 190;
  const colW = (W - 2 * P - G * (n - 1)) / n; const picH = Math.min(colW, 330); const cellW = (W - 2 * P - LAB) / n;
  const imgs = await Promise.all(ids.map((id) => loadImg(picture(id, 480)))); try { await document.fonts?.ready; } catch {}
  const cv = document.createElement('canvas'); const ctx = cv.getContext('2d'); if (!ctx.roundRect) ctx.roundRect = function (x, y, w, hh) { this.rect(x, y, w, hh); }; const font = (px, wt = 400) => { ctx.font = `${wt} ${px}px ${FF}`; };
  // 先量高度，再真的畫
  const plan = (draw) => {
    let y = P; const text = (s, x, yy, color, px, wt, maxW, align = 'left', lh = 1.4) => { font(px, wt); const ls = wrap(ctx, s, maxW); if (draw) { ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top'; ls.forEach((l, i) => ctx.fillText(l, align === 'center' ? x + maxW / 2 : x, yy + i * px * lh)); } return ls.length * px * lh; };
    if (draw) { ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, cv.height); }
    y += text(`${t('cmp.title')}：${ids.map((id) => T(CONCEPT[id])).join(isEn() ? ' / ' : '｜')}`, P, y, C.gold, 34, 700, W - 2 * P) + 18;
    // 圖
    let rowH = 0; ids.forEach((id, i) => { const x = P + i * (colW + G); if (draw) { ctx.fillStyle = C.thumb; ctx.beginPath(); ctx.roundRect(x, y, colW, picH, 18); ctx.fill(); const im = imgs[i]; if (im) { const s = Math.min(colW, picH); ctx.drawImage(im, x + (colW - s) / 2, y + (picH - s) / 2, s, s); } }
      let hh = picH + 12; hh += text(T(CONCEPT[id]), x, y + hh, C.strong, n > 2 ? 24 : 28, 700, colW, 'center') + 4; hh += text(T(CONCEPT[id].def), x, y + hh, C.muted, n > 2 ? 17 : 19, 400, colW, 'center'); rowH = Math.max(rowH, hh); });
    y += rowH + 26;
    const table = (title, head, rows) => {
      y += text(title, P, y, C.gold, 22, 700, W - 2 * P) + 8;
      const line = (cells, colors, bg, px = 19, wt = 400) => { font(px, wt); const hs = cells.map((c, i) => [].concat(c).reduce((sum, part) => sum + wrap(ctx, part, (i ? cellW : LAB) - 20).length, 0) * px * 1.4 + 16); const hh = Math.max(...hs, 44);
        if (draw) { if (bg) { ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(P, y, W - 2 * P, hh - 4, 10); ctx.fill(); } cells.forEach((c, i) => { const x = i ? P + LAB + (i - 1) * cellW : P; let yy = y + 8; for (const part of [].concat(c)) yy += text(part, x + 10, yy, colors[i] || C.text, px, wt, (i ? cellW : LAB) - 20); }); }
        y += hh; };
      line(['', ...head], [C.muted, ...head.map(() => C.strong)], null, 18, 700);
      for (const r of rows) line(r.cells, r.colors, r.bg);
      y += 18;
    };
    const tint = (hex, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex) || /^#?([0-9a-f]{3})$/i.exec(hex); if (!m) return `rgba(128,128,128,${a})`; let x = m[1]; if (x.length === 3) x = [...x].map((c) => c + c).join(''); const nn = parseInt(x, 16); return `rgba(${nn >> 16},${(nn >> 8) & 255},${nn & 255},${a})`; };
    const names = ids.map((id) => T(CONCEPT[id]));
    table(`${t('cmp.h.feat')}　●${t('cmp.same')}　◆${t('cmp.diff')}`, names, R.rows.map((r) => ({ cells: [`${r.same ? '●' : '◆'} ${r.label}`, ...r.vals], colors: [r.same ? C.ok : C.gold, ...r.vals.map(() => (r.same ? C.text : C.strong))], bg: r.same ? tint(C.ok, 0.12) : tint(C.gold, 0.2) })));
    table(t('cmp.h.words'), names, R.langs.map((L) => ({ cells: [[langName(LANG[L.code]), L.any ? t('cmp.oneWord') : t('cmp.apart')], ...L.cells.map((ws) => (ws.length ? ws.join(' / ') : '—'))], colors: [L.any ? C.gold : C.muted, ...L.cells.map((_, ci) => (L.shared[ci].some(Boolean) ? C.gold : C.text))], bg: L.any ? tint(C.gold, 0.14) : C.card })));
    y += text(`${t('app')}　bible-prep.pages.dev`, P, y, C.muted, 18, 400, W - 2 * P, 'center') + P - 10;
    return y;
  };
  cv.width = W; cv.height = 10; const H = Math.ceil(plan(false)); cv.height = H; plan(true);
  const name = `prepositions-${ids.join('-')}.png`; const url = cv.toDataURL('image/png');
  const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
  const file = blob && typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null; const canShare = file && navigator.canShare?.({ files: [file] });
  sheet(h('div', { class: 'cmpshot' }, h('h2', {}, t('cmp.saved')), h('p', { class: 'small' }, t('cmp.savedHint')), h('img', { src: url, alt: '' }),
    h('div', { class: 'sheet-actions' }, h('a', { class: 'btn primary', href: url, download: name }, t('cmp.download')), canShare ? h('button', { class: 'btn', onclick: () => navigator.share({ files: [file], title: t('cmp.title') }).catch(() => {}) }, t('cmp.share')) : null)));
}
