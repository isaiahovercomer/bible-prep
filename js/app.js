// 主程式：狀態、路由、學習頁／全圖／對照表／更多，以及語言選擇。
import { lazyStage } from './stage-lazy.js';
import { LANGS, LANG_GROUPS, LANG_NOTES, WORDS } from './data-langs.js';
import { CATS, CONCEPTS, NOTES, CASES, CHAINS, OVERVIEW_IDS } from './data-concepts.js';
import { t, T, gram, hans, num, setUI, getUI, isEn, loadHans, VERSION, WHATS_NEW, THEMES, IL, PORTAL } from './i18n.js';
import { setPalette, PALETTES } from './palette.js';
import { speak, stopSpeak, canSpeak } from './speech.js';
// 執行到這裏，文字畫面要用的檔案都到齊了，這時才開始下載 3D 那一包（three.js 等）：
// 慢的網路上不跟前面的檔案搶頻寬，文字先出來；快的網路上只差幾十毫秒
for (const u of ['vendor/three.custom.min.js', 'js/stage.js', 'js/scenes.js', 'js/geo.js', 'vendor/OrbitControls.js']) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: u }));
// 測驗、出處、經節、比較四頁用到才載入（閒著的時候會先備好）
const PAGES = { quiz: () => import('./quiz.js'), occ: () => import('./occ.js'), ref: () => import('./ref.js'), cmp: () => import('./cmp.js') };
const mods = {};
const loadPage = (name) => (mods[name] ? Promise.resolve(mods[name]) : PAGES[name]().then((m) => (mods[name] = m)));

export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v); else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
/** 換掉全部子節點（可傳巢狀陣列、null、字串） */
export function fill(el, ...kids) { el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false).map((k) => (k.nodeType ? k : document.createTextNode(k)))); return el; }
/** 加在後面（可傳巢狀陣列、null、字串） */
export function add(el, ...kids) { for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.appendChild(k.nodeType ? k : document.createTextNode(k)); return el; }
export const LANG = Object.fromEntries(LANGS.map((l) => [l.code, l]));
export const CONCEPT = Object.fromEntries(CONCEPTS.map((c) => [c.id, c]));
export const IDS = CONCEPTS.map((c) => c.id);

// ── 狀態 ──
const KEY = 'prep.v1';
const DEFAULT = { ui: null, langs: ['zh', 'en', 'grc', 'hbo'], id: 'in', cat: 'place', tags: true, speed: 1, rotate: false, mapLang: 'zh', seen: false, quiz: {}, theme: 'navy' };
export const state = Object.assign({}, DEFAULT, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
state.langs = (state.langs || []).filter((c) => LANG[c]); if (!state.langs.length) state.langs = [...DEFAULT.langs];
if (!CONCEPT[state.id]) state.id = 'in';
if (!state.ui) { const n = (navigator.language || 'zh-TW').toLowerCase(); state.ui = n.startsWith('zh') ? (/(cn|sg|hans)/.test(n) ? 'zh-Hans' : 'zh-Hant') : 'en'; }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
setUI(state.ui);
// ── 主題：網頁配色（CSS 變數）和 3D 場景配色一起換；要在建立舞台以前先套用 ──
if (!PALETTES[state.theme]) state.theme = 'navy';
function applyThemeBase() {
  const th = THEMES.find((x) => x.id === state.theme) || THEMES[0]; document.documentElement.dataset.theme = th.id; setPalette(th.id);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', th.bar); document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', th.light ? 'light' : 'dark');
}
applyThemeBase();
function changeTheme(v) { if (v === state.theme) return; state.theme = v; save(); applyThemeBase(); stage.applyTheme(); renderPanel(); }

export let lex = {};
const loadLex = () => fetch('data/lex.json').then((r) => r.json()).then((j) => { lex = j; if (route.page === 'learn') renderPanel(); }).catch(() => {});

// ── 詞彙 ──
/** 取某語言某概念的說法：{none} | {same, alts:[{w,r,g,key}]} */
export function entry(code, id) {
  let raw = WORDS[code]?.[id] ?? ''; let same = null;
  if (raw.startsWith('=')) { same = raw.slice(1); raw = WORDS[code]?.[same] ?? ''; }
  if (!raw) return { none: true, alts: [] };
  const [w, r = '', g = '', k = ''] = raw.split('|');
  const ws = w.split(' / '), rs = r ? r.split(' / ') : [], gs = g ? g.split(' / ') : [], ks = k ? k.split(',') : [];
  return { same, alts: ws.map((x, i) => ({ w: code === 'zh' ? hans(x) : x, r: rs[i] || '', g: gs.length === ws.length ? gs[i] : (gs[0] || ''), key: ks[i] && ks[i].trim() !== '-' ? ks[i].trim() : null })) };
}
/** 短標籤（全圖、選項用）：最多取前 n 個說法 */
export function shortWord(code, id, n = 1) { const e = entry(code, id); return e.none ? '' : e.alts.slice(0, n).map((a) => a.w).join(' / '); }
/** 全圖標籤用的精簡寫法：去掉「…」等佔位符號（中文再去掉開頭的「在」） */
export function mapWord(code, id) { let w = shortWord(code, id).replace(/\s*[…〜~]\s*/g, '').replace(/（[^）]*）|\([^)]*\)/g, '').trim(); if (code === 'zh' && w.length > 2) w = w.replace(/^在/, ''); return w; }
export const langName = (l) => T(l);
export function ttsLang(l) { if (l.code === 'zh' && getUI() === 'zh-Hans') return { ...l, tts: ['zh-CN', 'zh-TW', 'zh'] }; return l; }
export function say(code, words) { const l = LANG[code]; if (!canSpeak) { toast(t('noTTS')); return Promise.resolve(false); } return speak(words, ttsLang(l), { onFail: () => toast(t('noVoice', langName(l))) }); }
export function sayEntry(code, id, n = 9) { const e = entry(code, id); if (!e.none) say(code, e.alts.slice(0, n).map((a) => a.w)); }

// ── 小工具 ──
let toastTimer;
export function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200); }
const ICON = {
  play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>', rotate: '<path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8L3 12zm4.5-5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>', home: '<path d="M12 3 3 11h2.5v9h5v-6h3v6h5v-9H21z"/>',
  cube: '<path d="M12 2 3 7v10l9 5 9-5V7l-9-5zm0 2.3 6.5 3.6L12 11.5 5.5 7.9 12 4.3zM5 9.6l6 3.3v6.6l-6-3.3V9.6zm8 9.9v-6.6l6-3.3v6.6l-6 3.3z"/>',
  ref: '<path d="M21 5c-1.1-.35-2.3-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.42-4.03-8-9-8zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>',
  cam: '<path d="M9 4 7.5 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.5L15 4H9zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z"/>', full: '<path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z"/>',
  vol: '<path d="M4 9v6h4l5 4V5L8 9H4zm11.5 3a4 4 0 0 0-2-3.5v7a4 4 0 0 0 2-3.5zm-2-8.3v2.1a7 7 0 0 1 0 12.4v2.1a9 9 0 0 0 0-16.6z"/>', book: '<path d="M5 3h11a3 3 0 0 1 3 3v15H7a2 2 0 0 1-2-2V3zm2 2v12.2c.3-.1.6-.2 1-.2h9V6a1 1 0 0 0-1-1H7zm1 14a1 1 0 0 0 0 2h9v-2H8z"/>',
  left: '<path d="m14 6-6 6 6 6 1.4-1.4L10.8 12l4.6-4.6z"/>', right: '<path d="m10 6-1.4 1.4L13.2 12l-4.6 4.6L10 18l6-6z"/>', globe: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15 15 0 0 0-1.3-3.5A8 8 0 0 1 18.9 8zM12 4c.8 1 1.5 2.4 1.9 4h-3.8c.4-1.6 1.1-3 1.9-4zM4.3 14a8 8 0 0 1 0-4h3.4a17 17 0 0 0 0 4H4.3zm.8 2h3a15 15 0 0 0 1.3 3.5A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.300-3.5A15 15 0 0 0 8.100 8zM12 20c-.8-1-1.5-2.400-1.900-4h3.800c-.4 1.600-1.100 3-1.900 4zm2.300-6H9.700a15 15 0 0 1 0-4h4.600a15 15 0 0 1 0 4zm.300 5.500A15 15 0 0 0 15.900 16h3a8 8 0 0 1-4.300 3.500zM16.300 14a17 17 0 0 0 0-4h3.400a8 8 0 0 1 0 4h-3.400z"/>',
  learn: '<path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3zm-7 9.800V17c0 1.700 3.100 3 7 3s7-1.300 7-3v-4.200l-7 3.800-7-3.800z"/>', map: '<path d="m9 3-6 2v16l6-2 6 2 6-2V3l-6 2-6-2zm0 2.200 6 2v11.600l-6-2V5.200z"/>', table: '<path d="M3 4h18v16H3V4zm2 2v3h5V6H5zm7 0v3h7V6h-7zM5 11v3h5v-3H5zm7 0v3h7v-3h-7zm-7 5v2h5v-2H5zm7 0v2h7v-2h-7z"/>',
  quiz: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 15.500a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600zm1.900-6.300c-.7.600-.9 1-.9 1.800h-2c0-1.500.5-2.300 1.500-3.100.8-.6 1.100-1 1.100-1.700 0-.8-.6-1.400-1.600-1.400s-1.700.6-1.800 1.600H8.200C8.300 6.300 9.800 5 12 5c2.300 0 3.700 1.300 3.700 3.100 0 1.300-.6 2.200-1.800 3.100z"/>', more: '<path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/>',
};
export const icon = (n) => h('span', { class: 'ic', html: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>` });

// ── 3D 舞台 ──
const labelText = (k) => t('l.' + k);
export const stage = lazyStage($('#stage'), { labelText, wordFor: (id) => mapWord(state.mapLang, id) }, {
  onReady() {
    $('#stageLoad')?.remove(); $('#stage canvas').setAttribute('aria-label', t('dragHint'));
    $('#stage canvas').addEventListener('pointerdown', () => { $('#dragHint').classList.add('gone'); }, { once: true });
    setTimeout(() => $('#dragHint').classList.add('gone'), 9000);
  },
  onFail() { // 不支援 3D（WebGL 被關掉、瀏覽器太舊）或程式沒載到：其餘照常，舞台換成一段說明
    const ext = `${location.origin}${location.pathname}?openExternalBrowser=1${location.hash}`;
    $('#dragHint').classList.add('gone'); $('#stageCtl').hidden = true; $('#stageWrap').classList.add('no3d');
    fill($('#stage'), h('div', { class: 'no3d', role: 'note' }, h('b', {}, t('no3d.h')), h('p', {}, t('no3d.p')),
      h('p', {}, h('a', { class: 'btn primary', href: ext, target: '_blank', rel: 'noopener' }, t('inapp.open')), ' ', h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, t('reload')))));
  },
});
stage.showTags = state.tags; stage.setSpeed(state.speed); stage.setAutoRotate(state.rotate);
stage.onKey = (k) => { if (k === 'toggle') togglePlay(); else if (route.page === 'learn') step(k === 'next' ? 1 : -1); };
stage.onPick = (id) => { if (route.page === 'map') go(`#/learn/${id}`); else pickHandler?.(id); };
let pickHandler = null; export const setPickHandler = (fn) => { pickHandler = fn; };

// 縮圖：預先畫好的圖檔（thumbs/主題/概念.webp，由 tools/build-thumbs.mjs 產生），捲到才下載；
// 圖檔拿不到時（很舊的瀏覽器不支援 WebP、離線又還沒快取）才請 3D 舞台現場畫一張
export const thumbURL = (id) => `thumbs/${state.theme}/${id}.webp`;
const live = new Map();
// 網路慢的時候讓 3D 先下載：縮圖和希臘文／希伯來文字型等舞台好了才開始抓（最多等 2.5 秒；這一頁沒有舞台就不等）
let assetsGo = false; const held = [];
function releaseAssets() {
  if (assetsGo) return; assetsGo = true;
  for (const [img, id] of held.splice(0)) if (img.isConnected) img.src = thumbURL(id);
  document.head.append(h('link', { rel: 'stylesheet', href: 'css/fonts.css' }));
}
export function thumbImg(id, cls = 'thumb') {
  const img = h('img', { class: cls, alt: '', width: 84, height: 84, loading: 'lazy', decoding: 'async' });
  if (assetsGo) img.src = thumbURL(id); else held.push([img, id]);
  img.addEventListener('error', () => { const k = `${state.theme}|${id}`; stage.whenReady().then((s) => { if (!s) return; if (!live.has(k)) live.set(k, s.thumb(id, 168)); img.src = live.get(k); }); }, { once: true });
  return img;
}
function togglePlay() { stage.setPaused(!stage.paused); syncControls(); }
function syncControls() {
  const p = $('#cPlay'); fill(p, icon(stage.paused ? 'play' : 'pause')); p.title = t(stage.paused ? 'c.play' : 'c.pause'); p.setAttribute('aria-label', p.title);
  $('#cSpeed').textContent = `${state.speed}×`; $('#cRotate').classList.toggle('on', !!state.rotate); $('#cTags').classList.toggle('on', !!state.tags);
}
const VIEWS = ['iso', 'front', 'side', 'top']; let viewIx = 0;
function buildControls() {
  const bar = $('#stageCtl'); const btn = (id, ic, key, fn) => h('button', { id, class: 'cbtn', title: t(key), 'aria-label': t(key), onclick: fn }, ic ? icon(ic) : '');
  fill(bar, 
    btn('cPlay', 'pause', 'c.pause', togglePlay),
    h('button', { id: 'cSpeed', class: 'cbtn txt', title: t('c.speed'), 'aria-label': t('c.speed'), onclick: () => { const o = [0.5, 1, 2]; state.speed = o[(o.indexOf(state.speed) + 1) % o.length]; stage.setSpeed(state.speed); save(); syncControls(); } }),
    btn('cRotate', 'rotate', 'c.rotate', () => { state.rotate = !state.rotate; stage.setAutoRotate(state.rotate); save(); syncControls(); }),
    btn('cTags', 'tag', 'c.tags', () => { state.tags = !state.tags; stage.setTags(state.tags); save(); syncControls(); }),
    btn('cView', 'cube', 'c.view', () => { viewIx = (viewIx + 1) % VIEWS.length; if (VIEWS[viewIx] === 'iso') stage.resetView(); else stage.view(VIEWS[viewIx]); toast(t('v.' + VIEWS[viewIx])); }),
    btn('cReset', 'home', 'c.reset', () => { viewIx = 0; stage.resetView(); }),
    btn('cShot', 'cam', 'c.shot', () => { const url = stage.snapshot(); if (!url) return; const a = h('a', { href: url, download: `prepositions-${route.page === 'map' ? 'map' : state.id}.png` }); a.click(); }),
    btn('cFull', 'full', 'c.full', () => { const el = $('#stageWrap'); if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen?.().catch(() => {}); }),
  );
  syncControls();
}

// ── 路由 ──
export const route = { page: 'learn', arg: null, q: {} };
export function go(hash) { if (location.hash === hash) onRoute(); else location.hash = hash; }
function parse() {
  const [path, qs = ''] = (location.hash.replace(/^#\/?/, '') || 'learn').split('?'); const [page, ...rest] = path.split('/');
  const q = Object.fromEntries(new URLSearchParams(qs));
  let arg = null; if (rest.length) { try { arg = decodeURIComponent(rest.join('/')); } catch { arg = null; } } // 網址裏的 % 寫壞了就當作沒帶參數
  if (arg && (arg.length > 120 || /[\\<>"'`]|\.\./.test(arg))) arg = null;
  return { page: ['learn', 'map', 'ref', 'table', 'cmp', 'quiz', 'occ', 'more'].includes(page) ? page : 'learn', arg, q };
}
let lastPage = null;
function onRoute() {
  const r = parse(); Object.assign(route, r); stopSpeak();
  if (lastPage === 'quiz' && r.page !== 'quiz') mods.quiz?.leaveQuiz();
  if (r.q.l) { const ls = r.q.l.split(',').filter((c) => LANG[c]); if (ls.length) { state.langs = ls; save(); } }
  if (r.page === 'learn' && r.arg && CONCEPT[r.arg]) { state.id = r.arg; state.cat = CONCEPT[r.arg].cat; save(); }
  const showStage = ['learn', 'map', 'quiz', 'ref'].includes(r.page);
  document.body.dataset.page = r.page; $('#stageWrap').hidden = !showStage; stage.visible = showStage;
  document.querySelectorAll('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.page === (r.page === 'occ' ? 'learn' : r.page === 'cmp' ? 'table' : r.page)));
  setPickHandler(null);
  if (showStage) { stage.resize(); if (r.page === 'learn') stage.load(state.id); else if (r.page === 'map') loadMap(); }
  renderPanel(); lastPage = r.page;
  $('#panel').scrollTop = 0; document.title = (r.page === 'learn' ? T(CONCEPT[state.id]) + '｜' : '') + t('app');
}
function loadMap() { if (!state.langs.includes(state.mapLang)) state.mapLang = state.langs[0]; stage.loadOverview(OVERVIEW_IDS.filter((id) => shortWord(state.mapLang, id))); }

let panelSeq = 0;
function renderPanel() {
  const p = $('#panel'); const pg = route.page; const seq = ++panelSeq;
  if (pg === 'learn') fill(p, renderLearn(), footer());
  else if (pg === 'map') fill(p, renderMap(), footer());
  else if (pg === 'table') fill(p, renderTable(), footer());
  else if (PAGES[pg]) {
    const draw = (m) => {
      if (pg === 'quiz') { fill(p); m.renderQuiz(p); p.append(footer()); } else if (pg === 'occ') { fill(p); m.renderOcc(p, route.arg, route.q); p.append(footer()); }
      else if (pg === 'ref') { fill(p, footer()); m.renderRef(p, route.arg); } else { fill(p, footer()); m.renderCmp(p, route.arg); }
    };
    if (mods[pg]) draw(mods[pg]);
    else {
      fill(p, h('p', { class: 'small pageload', role: 'status' }, t('occ.loading')), footer());
      loadPage(pg).then((m) => { if (seq === panelSeq) draw(m); }, () => { if (seq === panelSeq) fill(p, h('p', { class: 'warn' }, t('page.fail')), h('p', {}, h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, t('reload'))), footer()); });
    }
  } else fill(p, renderMore(), footer());
}
export const footer = () => h('footer', { class: 'foot' }, `${t('app')} · v${VERSION}`);

// ── 學習頁 ──
function step(d) { const list = CONCEPTS.filter((c) => c.cat === state.cat); const i = list.findIndex((c) => c.id === state.id); const n = list[(i + d + list.length) % list.length]; go(`#/learn/${n.id}`); }
export function altsView(code, e, { big = true, onWord } = {}) {
  const l = LANG[code];
  return e.alts.map((a) => h('div', { class: 'alt' },
    h('button', { class: 'w' + (big ? ' big' : ''), lang: code === 'grc' ? 'el' : code === 'hbo' || code === 'arc' ? 'he' : code, dir: l.dir || 'ltr', title: t('speak'), onclick: (ev) => { ev.stopPropagation(); onWord ? onWord(a) : say(code, [a.w]); } }, a.w),
    a.r ? h('span', { class: 'rom' }, a.r) : null,
    a.g ? h('span', { class: 'gram', dir: 'auto' }, gram(a.g)) : null,
    a.key && lex[a.key.split(':')[0]] ? occChip(a.key) : null));
}
function occChip(key) {
  const [base, cs] = key.split(':'); const L = lex[base]; let n = L.n;
  if (cs && L.c) n = [...cs].reduce((s, c) => s + (L.c['gda'.indexOf(c)] || 0), 0);
  return h('a', { class: 'occ', href: `#/occ/${encodeURIComponent(base)}?from=${state.id}${cs ? '&c=' + cs : ''}`, title: t('bibleRefs') }, icon('book'), t('times', num(n)));
}
function wordCard(code, id) {
  const l = LANG[code]; const e = entry(code, id); const note = NOTES[`${code}.${id}`];
  const head = h('header', {}, h('button', { class: 'lname', title: t('langNote'), onclick: () => showLangNote(code) }, langName(l), l.native !== langName(l) ? h('small', {}, l.native) : null),
    e.none ? null : h('button', { class: 'spk', title: t('speak'), 'aria-label': `${t('speak')} ${langName(l)}`, onclick: () => say(code, e.alts.map((a) => a.w)) }, icon('vol')));
  const body = e.none ? h('p', { class: 'none' }, '—', h('small', {}, t(l.bible ? 'notAttested' : 'noSeparate')))
    : [altsView(code, e), e.same ? h('p', { class: 'same' }, t('sameAs', T(CONCEPT[e.same]))) : null];
  return h('article', { class: 'wcard g-' + l.group }, head, body, note ? h('p', { class: 'wnote' }, T(note)) : null);
}
function conceptStrip() {
  const list = CONCEPTS.filter((c) => c.cat === state.cat);
  const strip = h('div', { class: 'strip', role: 'listbox' }, list.map((c) => h('a', { class: 'sc' + (c.id === state.id ? ' on' : ''), href: `#/learn/${c.id}`, role: 'option', 'aria-selected': c.id === state.id }, thumbImg(c.id), h('span', {}, T(c)))));
  requestAnimationFrame(() => strip.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }));
  return strip;
}
function renderLearn() {
  const c = CONCEPT[state.id];
  const cats = h('div', { class: 'cats' }, CATS.map((k) => h('button', { class: k.id === state.cat ? 'on' : '', title: T(k.hint), onclick: () => { state.cat = k.id; const first = CONCEPTS.find((x) => x.cat === k.id); go(`#/learn/${first.id}`); } }, T(k))));
  const head = h('div', { class: 'chead' },
    h('button', { class: 'nav', 'aria-label': t('prev'), title: t('prev'), onclick: () => step(-1) }, icon('left')),
    h('div', {}, h('h1', {}, T(c)), h('p', { class: 'def' }, T(c.def))),
    h('button', { class: 'nav', 'aria-label': t('next'), title: t('next'), onclick: () => step(1) }, icon('right')));
  const cards = h('div', { class: 'cards n' + Math.min(state.langs.length, 4) }, state.langs.map((code) => wordCard(code, c.id)));
  const extra = [];
  if (c.note) extra.push(h('section', { class: 'note' }, h('h2', {}, t('insight')), h('p', {}, T(c.note))));
  const chains = CHAINS.filter((k) => k.items.some((x) => x.c === c.id));
  if (chains.length) extra.push(h('section', { class: 'chains' }, h('h2', {}, t('chains')), h('p', { class: 'small' }, t('chainsHint')), chains.map((k) => h('div', { class: 'chain' },
    h('div', { class: 'chainhead' }, h('a', { href: `#/ref/${k.ref}`, title: t('ref.title') }, T(k)), h('span', {}, T(k.about))),
    h('div', { class: 'chainitems' }, k.items.map((x) => h('a', { class: 'chainitem' + (x.c === c.id ? ' on' : ''), href: `#/learn/${x.c}` }, h('b', { lang: 'grc' }, x.g), h('span', {}, T(x)), h('small', {}, T(x.role)))))))));
  if (c.see?.length) extra.push(h('section', { class: 'see' }, h('h2', {}, t('seeAlso')), h('p', {}, h('a', { class: 'btn', href: `#/cmp/${[c.id, ...c.see.filter((id) => CONCEPT[id])].slice(0, 4).join(',')}` }, t('cmp.fromLearn'))), h('div', { class: 'seelist' }, c.see.filter((id) => CONCEPT[id]).map((id) => h('a', { href: `#/learn/${id}` }, thumbImg(id, 'thumb sm'), h('span', {}, T(CONCEPT[id])))))));
  return h('div', { class: 'learn' }, cats, conceptStrip(), head, cards, extra);
}
function showLangNote(code) { const l = LANG[code]; sheet(h('div', {}, h('h2', {}, langName(l), ' ', h('small', {}, l.native)), h('p', {}, T(LANG_NOTES[code])))); }

// ── 全圖 ──
function renderMap() {
  const pick = h('div', { class: 'chips' }, state.langs.map((code) => h('button', { class: code === state.mapLang ? 'on' : '', onclick: () => { state.mapLang = code; save(); loadMap(); renderPanel(); } }, langName(LANG[code]))));
  const list = h('div', { class: 'maplist' }, OVERVIEW_IDS.map((id) => { const e = entry(state.mapLang, id); return h('a', { href: `#/learn/${id}`, class: e.none ? 'dim' : '' }, thumbImg(id, 'thumb sm'), h('span', { class: 'mw', dir: LANG[state.mapLang].dir || 'ltr' }, e.none ? '—' : e.alts[0].w), h('small', {}, T(CONCEPT[id]))); }));
  return h('div', { class: 'page' }, h('h1', {}, t('map.title')), h('p', { class: 'lead' }, t('map.desc')), h('h2', {}, t('map.lang')), pick, list);
}

// ── 對照表＋搜尋 ──
let tableCat = 'all', tableQ = '';
function renderTable() {
  const wrap = h('div', { class: 'page wide' });
  const search = h('input', { type: 'search', class: 'search', placeholder: t('search'), value: tableQ, 'aria-label': t('search'), oninput: (e) => { tableQ = e.target.value; fill(body, buildBody()); } });
  const cats = h('div', { class: 'chips' }, [{ id: 'all', zh: '全部', en: 'All' }, ...CATS].map((k) => h('button', { class: k.id === tableCat ? 'on' : '', onclick: () => { tableCat = k.id; renderPanel(); } }, T(k))));
  const body = h('div', {});
  function buildBody() {
    const q = tableQ.trim().toLowerCase();
    if (q) { // 搜尋：所有語言
      const hits = [];
      for (const l of LANGS) for (const id of IDS) { const e = entry(l.code, id); if (e.none || e.same) continue; if (e.alts.some((a) => a.w.toLowerCase().includes(q) || a.r.toLowerCase().includes(q))) hits.push([l, id, e]); }
      for (const cpt of CONCEPTS) if ((cpt.zh + ' ' + hans(cpt.zh) + ' ' + cpt.en).toLowerCase().includes(q) && !hits.some((x) => x[1] === cpt.id && x[0].code === 'zh')) hits.push([LANG.zh, cpt.id, entry('zh', cpt.id)]);
      if (!hits.length) return h('p', { class: 'empty' }, t('noResult'));
      return h('div', { class: 'hits' }, hits.slice(0, 80).map(([l, id, e]) => h('a', { href: `#/learn/${id}` }, thumbImg(id, 'thumb sm'), h('span', { class: 'hw', dir: l.dir || 'ltr' }, e.alts.map((a) => a.w).join(' / ')), h('small', {}, `${langName(l)} · ${T(CONCEPT[id])}`))));
    }
    const rows = CONCEPTS.filter((c) => tableCat === 'all' || c.cat === tableCat);
    const table = h('table', { class: 'cmp' },
      h('thead', {}, h('tr', {}, h('th', { class: 'c0' }, t('concept')), state.langs.map((code) => h('th', {}, h('button', { onclick: () => showLangNote(code) }, langName(LANG[code])))))),
      h('tbody', {}, rows.map((c) => h('tr', {}, h('th', { class: 'c0' }, h('a', { href: `#/learn/${c.id}` }, thumbImg(c.id, 'thumb xs'), h('span', {}, T(c)))),
        state.langs.map((code) => { const e = entry(code, c.id); const l = LANG[code]; return h('td', { class: e.same ? 'same' : '' }, e.none ? h('span', { class: 'dash' }, '—') : h('button', { class: 'cw', dir: l.dir || 'ltr', onclick: () => say(code, e.alts.map((a) => a.w)) }, e.alts.map((a) => h('span', {}, a.w)), e.alts[0].r ? h('small', {}, e.alts.map((a) => a.r).filter(Boolean).join(' / ')) : null, e.alts[0].g ? h('small', { class: 'gr' }, gram(e.alts.map((a) => a.g).filter((g, i, arr) => g && arr.indexOf(g) === i).join(' / '))) : null)); })))));
    return h('div', { class: 'tablewrap' }, table);
  }
  body.append(buildBody());
  wrap.append(h('div', { class: 'seg' }, h('a', { class: 'on', href: '#/table' }, t('cmp.tabLang')), h('a', { href: `#/cmp/${(state.cmp || ['in', 'into']).join(',')}` }, t('cmp.tabCmp'))), h('h1', {}, t('table.title')), h('p', { class: 'lead' }, t('table.hint')), search, cats, body);
  return wrap;
}

// ── 更多 ──
function renderMore() {
  const uiSel = h('div', { class: 'chips' }, [['zh-Hant', '繁體中文'], ['zh-Hans', '简体中文'], ['en', 'English']].map(([v, n]) => h('button', { class: v === state.ui ? 'on' : '', onclick: () => changeUI(v) }, n)));
  const themeSel = h('div', { class: 'themes' }, THEMES.map((th) => h('button', { class: 'theme' + (th.id === state.theme ? ' on' : ''), 'aria-pressed': String(th.id === state.theme), onclick: () => changeTheme(th.id) },
    h('i', { style: `background:${th.sw[0]}` }, h('b', { style: `background:${th.sw[1]}` }), h('u', { style: `background:${th.sw[2]}` })), h('span', {}, T(th)), h('small', {}, T(th.sub)))));
  const share = h('button', { class: 'btn', onclick: async () => { const url = `${location.origin}${location.pathname}#/learn/${state.id}?l=${state.langs.join(',')}`; try { if (navigator.share) await navigator.share({ title: t('app'), text: t('app'), url }); else { await navigator.clipboard.writeText(`${t('app')}\n${url}`); toast(t('copied')); } } catch {} } }, t('more.share'));
  return h('div', { class: 'page' },
    h('h1', {}, t('app')), h('p', { class: 'lead' }, t('tagline')),
    h('h2', {}, t('more.ui')), uiSel,
    h('h2', {}, t('more.theme')), themeSel,
    h('h2', {}, t('langs')), h('button', { class: 'btn', onclick: openLangSheet }, `${t('langs')}（${state.langs.length}）`), ' ', share,
    h('h2', {}, t('more.howto')), h('ul', {}, ['more.h5', 'more.h1', 'more.h2', 'more.h3', 'more.h4'].map((k) => h('li', {}, t(k)))), h('p', { class: 'small' }, t('more.voice')),
    h('h2', {}, t('more.new')), WHATS_NEW.map((w) => h('div', { class: 'new' }, h('h3', {}, `v${w.v} · ${w.date}`), h('ul', {}, w.items.map((it) => h('li', {}, T(it)))))),
    h('h2', {}, t('more.cases')), h('table', { class: 'mini' }, CASES.map((c) => h('tr', {}, h('th', {}, c.k), h('td', {}, T(c))))),
    h('h2', {}, t('more.sources')), h('ul', {}, ['more.src1', 'more.src2', 'more.src3', 'more.src4'].map((k) => h('li', {}, t(k)))),
    h('h2', {}, t('more.links')), h('p', {}, h('a', { class: 'btn', href: IL, target: '_blank', rel: 'noopener' }, t('more.il')), ' ', h('a', { class: 'btn', href: PORTAL, target: '_blank', rel: 'noopener' }, t('more.portal'))));
}
function changeUI(v) {
  const apply = () => { state.ui = v; save(); setUI(v); applyChrome(); stage.refreshLabels(); if (route.page === 'learn') stage.load(state.id); renderPanel(); showInApp(); };
  if (v === 'zh-Hans') loadHans().then(apply, apply); else apply(); // 簡體字表用到才載入
}

// ── 語言選擇 ──
export function sheet(content, { onClose } = {}) {
  const s = $('#sheet'); const close = () => { s.hidden = true; fill(s, ); onClose?.(); };
  fill(s, h('div', { class: 'sheet-bg', onclick: close }), h('div', { class: 'sheet-box', role: 'dialog', 'aria-modal': 'true' }, h('button', { class: 'x', 'aria-label': t('close'), onclick: close }, '×'), content));
  s.hidden = false; return close;
}
const PRESETS = { bible: ['zh', 'en', 'grc', 'hbo', 'arc'], asia: ['zh', 'ja', 'ko', 'vi', 'th', 'lo', 'km'], europe: ['en', 'es', 'fr', 'pt', 'de', 'it', 'ru'], all: LANGS.map((l) => l.code) };
function openLangSheet() {
  let sel = [...state.langs];
  const box = h('div', { class: 'langsheet' });
  const draw = () => {
    fill(box, h('h2', {}, t('pickLangs')), h('p', { class: 'small' }, t('pickHint')),
      h('div', { class: 'chips' }, Object.keys(PRESETS).map((k) => h('button', { onclick: () => { sel = [...PRESETS[k]]; draw(); } }, t('preset.' + k))), h('button', { onclick: () => { sel = []; draw(); } }, t('clear'))),
      LANG_GROUPS.map((g) => h('section', {}, h('h3', {}, T(g)), h('div', { class: 'lgrid' }, LANGS.filter((l) => l.group === g.id).map((l) => { const on = sel.includes(l.code);
        return h('button', { class: 'lopt' + (on ? ' on' : ''), 'aria-pressed': on, onclick: () => { sel = on ? sel.filter((c) => c !== l.code) : [...sel, l.code]; draw(); } }, on ? h('b', {}, String(sel.indexOf(l.code) + 1)) : h('b', { class: 'off' }, ''), h('span', {}, langName(l)), h('small', {}, l.native)); })))),
      h('div', { class: 'sheet-actions' }, h('button', { class: 'btn primary', onclick: () => { if (!sel.length) { toast(t('needOne')); return; } state.langs = sel; state.seen = true; if (!sel.includes(state.mapLang)) state.mapLang = sel[0]; save(); close(); applyChrome(); if (route.page === 'map') loadMap(); renderPanel(); } }, `${t('done')}（${sel.length}）`)));
  };
  draw(); const close = sheet(box, { onClose: () => { if (!state.seen) { state.seen = true; save(); } } });
}

// ── 外框文字（依介面語言） ──
function applyChrome() {
  $('#brandText').textContent = t('app'); fill($('#btnLangs'), icon('globe'), h('span', {}, `${t('langs')} ${state.langs.length}`)); $('#btnLangs').title = t('pickLangs');
  $('#uiSel').value = state.ui; $('#dragHint').textContent = t('dragHint'); fill($('#btnTheme'), icon('palette')); $('#btnTheme').title = t('more.theme'); $('#btnTheme').setAttribute('aria-label', t('more.theme'));
  document.querySelectorAll('.tabs a').forEach((a) => { fill(a, icon(a.dataset.page), h('span', {}, t('tab.' + a.dataset.page))); });
  $('#stage canvas')?.setAttribute('aria-label', t('dragHint')); buildControls();
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('tagline'));
}

// ── 啟動 ──
$('#btnLangs').addEventListener('click', openLangSheet);
$('#uiSel').addEventListener('change', (e) => changeUI(e.target.value));
$('#btnTheme').addEventListener('click', () => { const n = THEMES[(THEMES.findIndex((x) => x.id === state.theme) + 1) % THEMES.length]; changeTheme(n.id); toast(`${t('more.theme')}：${T(n)}`); });
addEventListener('hashchange', onRoute);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#sheet').hidden) $('#sheet .x')?.click(); });
// App 內建瀏覽器（LINE 等）：發音、麥克風常常不能用，給一條提示和「改用瀏覽器開啟」
const UA = navigator.userAgent || ''; const inApp = /\bLine\//i.test(UA) ? 'line' : /FBAN|FBAV|FB_IAB|Instagram|MicroMessenger/i.test(UA) ? 'other' : '';
function showInApp() {
  const bar = $('#inapp'); if (!inApp || state.inAppOk) { bar.hidden = true; return; }
  const ext = `${location.origin}${location.pathname}?openExternalBrowser=1${location.hash}`;
  fill(bar, h('span', {}, t(inApp === 'line' ? 'inapp.line' : 'inapp.other')), inApp === 'line' ? h('a', { href: ext, target: '_blank', rel: 'noopener' }, t('inapp.open')) : null,
    h('button', { type: 'button', 'aria-label': t('close'), onclick: () => { state.inAppOk = true; save(); bar.hidden = true; } }, '×'));
  bar.hidden = false;
}
if (/[?&]openExternalBrowser=/.test(location.search) && !inApp) history.replaceState(null, '', location.pathname + location.hash); // 已經在外部瀏覽器了，把參數拿掉
// 先把文字畫面畫出來；3D（three.js）、小字典、其餘頁面、離線快取都排在後面，不擋第一個畫面
const idle = (fn, ms = 1200) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: ms + 1500 }) : setTimeout(fn, ms));
function start() {
  applyChrome(); onRoute();
  if (!state.seen) openLangSheet();
  showInApp();
  window.__ready = true; $('#boot').hidden = true;
  let began = false; const rest = () => {
    if (began) return; began = true; loadLex();
    if ($('#stageWrap').hidden) releaseAssets(); else setTimeout(releaseAssets, 2500);
    stage.whenReady().then(releaseAssets);
    stage.whenReady().then(() => idle(() => { Object.keys(PAGES).forEach((k) => loadPage(k).catch(() => {})); registerSW(); }));
  };
  requestAnimationFrame(() => setTimeout(rest, 0)); setTimeout(rest, 800); // 分頁在背景時 requestAnimationFrame 不會跑，所以另外保底
}
function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  // 有新版時：剛打開不久就自動換成新版，免得一直看到舊的；已經用了一陣子就只提示
  const had = !!navigator.serviceWorker.controller, t0 = Date.now(); let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || reloaded) return; reloaded = true; if (Date.now() - t0 < 20000 && route.page !== 'quiz') location.reload(); else toast(t('newVersion')); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (getUI() === 'zh-Hans') loadHans().then(start, start); else start();
