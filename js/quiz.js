// 測驗：六種題型。動畫、全圖與發音都沿用學習頁的零件。
import { h, fill, add, state, save, stage, entry, mapWord, LANG, CONCEPT, IDS, langName, say, thumbImg, toast, setPickHandler, altsView, icon } from './app.js';
import { CATS } from './data-concepts.js';
import { OVERVIEW_IDS } from './scenes.js';
import { t, T } from './i18n.js';
import { canListen, listen, fold, sayable, stopSpeak } from './speech.js';

const MODES = ['anim', 'word', 'cross', 'listen', 'speak', 'point'];
const NEED = { anim: ['ans'], word: ['ask'], cross: ['ask', 'ans'], listen: ['ask'], speak: ['ans'], point: ['ask'] };
const SKEY = 'prep.stats';
const stats = (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch { return {}; } })();
const bump = (id, ok) => { const s = stats[id] || [0, 0]; s[ok ? 0 : 1]++; stats[id] = s; try { localStorage.setItem(SKEY, JSON.stringify(stats)); } catch {} };

const S = { phase: 'setup', qs: [], i: 0, right: 0, missed: [] };
let root = null;
const cfg = () => {
  const q = state.quiz || (state.quiz = {});
  if (!MODES.includes(q.mode)) q.mode = 'anim';
  if (!state.langs.includes(q.ans)) q.ans = state.langs[0];
  if (!state.langs.includes(q.ask) || (q.mode === 'cross' && q.ask === q.ans)) q.ask = state.langs.find((c) => c !== q.ans) || state.langs[0];
  if (!Array.isArray(q.cats) || !q.cats.length) q.cats = ['place', 'path'];
  if (![5, 10, 20].includes(q.count)) q.count = 10;
  if (q.weak == null) q.weak = true; if (q.auto == null) q.auto = true;
  return q;
};
const sig = (code, id) => fold(entry(code, id).alts[0]?.w || '');
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function pool(q) {
  const langs = NEED[q.mode].map((k) => q[k]);
  let ids = q.mode === 'point' ? [...OVERVIEW_IDS] : IDS.filter((id) => q.cats.includes(CONCEPT[id].cat));
  ids = ids.filter((id) => langs.every((c) => { const e = entry(c, id); return !e.none && !e.same; }));
  const seen = new Set();
  return ids.filter((id) => { const s = langs.map((c) => sig(c, id)).join('|'); if (seen.has(s)) return false; seen.add(s); return true; });
}
function options(q, target, ids) {
  const langs = NEED[q.mode].map((k) => q[k]); const used = langs.map((c) => new Set([sig(c, target)])); const out = [target];
  const same = shuffle(ids.filter((id) => id !== target && CONCEPT[id].cat === CONCEPT[target].cat)); const rest = shuffle(ids.filter((id) => id !== target && CONCEPT[id].cat !== CONCEPT[target].cat));
  for (const id of [...same, ...rest]) { if (out.length >= 4) break; if (langs.some((c, i) => used[i].has(sig(c, id)))) continue; langs.forEach((c, i) => used[i].add(sig(c, id))); out.push(id); }
  return shuffle(out);
}

export function leaveQuiz() { setPickHandler(null); stage.wordFor = (id) => mapWord(state.mapLang, id); stopSpeak(); S.phase = 'setup'; }
export function renderQuiz(panel) { root = h('div', { class: 'page quiz' }); add(panel, root); if (S.phase === 'run') S.phase = 'setup'; draw(); }
function draw() { if (S.phase === 'setup') setup(); else if (S.phase === 'run') question(); else result(); }

// ── 設定 ──
function setup() {
  const q = cfg(); stage.load(state.id); setPickHandler(null);
  const set = (k, v) => { q[k] = v; save(); setup(); };
  const langChips = (k) => h('div', { class: 'chips' }, state.langs.map((c) => h('button', { class: q[k] === c ? 'on' : '', onclick: () => set(k, c) }, langName(LANG[c]))));
  const uses = NEED[q.mode]; const n = pool(q).length;
  fill(root, 
    h('h1', {}, t('quiz.title')),
    h('h2', {}, t('quiz.mode')),
    h('div', { class: 'modes' }, MODES.map((m) => h('button', { class: 'mode' + (q.mode === m ? ' on' : ''), onclick: () => set('mode', m) }, h('b', {}, t('q.' + m)), h('small', {}, t('q.' + m + 'D'))))),
    uses.includes('ask') ? [h('h2', {}, t('quiz.ask')), langChips('ask')] : null,
    uses.includes('ans') ? [h('h2', {}, t('quiz.ans')), langChips('ans')] : null,
    q.mode === 'point' ? null : [h('h2', {}, t('quiz.cats')), h('div', { class: 'chips' }, CATS.map((c) => h('button', { class: q.cats.includes(c.id) ? 'on' : '', onclick: () => { const has = q.cats.includes(c.id); const next = has ? q.cats.filter((x) => x !== c.id) : [...q.cats, c.id]; if (next.length) set('cats', next); } }, T(c))))],
    h('h2', {}, t('quiz.count')), h('div', { class: 'chips' }, [5, 10, 20].map((c) => h('button', { class: q.count === c ? 'on' : '', onclick: () => set('count', c) }, String(c)))),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: q.weak, onchange: (e) => { q.weak = e.target.checked; save(); } }), t('quiz.weak')),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: q.auto, onchange: (e) => { q.auto = e.target.checked; save(); } }), t('quiz.auto')),
    q.mode === 'cross' && state.langs.length < 2 ? h('p', { class: 'warn' }, t('quiz.need2')) : n < 4 ? h('p', { class: 'warn' }, t('quiz.few')) : null,
    h('div', { class: 'actions' }, h('button', { class: 'btn primary big', disabled: n < 4 || (q.mode === 'cross' && (state.langs.length < 2 || q.ask === q.ans)), onclick: start }, t('quiz.start'))));
}
function start() {
  const q = cfg(); const ids = pool(q);
  let order = shuffle([...ids]);
  if (q.weak) order = order.map((id) => { const s = stats[id] || [0, 0]; return [id, Math.random() / (1 + (2 * s[1]) / (s[0] + 1))]; }).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  S.qs = order.slice(0, Math.min(q.count, order.length)).map((id) => ({ id, opts: ['speak', 'point'].includes(q.mode) ? [] : options(q, id, ids) }));
  S.i = 0; S.right = 0; S.missed = []; S.phase = 'run'; S.ids = ids; draw();
}

// ── 出題 ──
const optLabel = (code, id) => { const e = entry(code, id); const l = LANG[code]; return h('span', { class: 'ow', dir: l.dir || 'ltr' }, e.alts.slice(0, 2).map((a) => a.w).join(' / '), e.alts[0].r ? h('small', {}, e.alts.slice(0, 2).map((a) => a.r).join(' / ')) : null); };
function question() {
  const q = cfg(); const cur = S.qs[S.i]; const id = cur.id; let done = false; setPickHandler(null);
  const bar = h('div', { class: 'qbar' }, h('span', {}, t('quiz.qn', S.i + 1, S.qs.length)), h('div', { class: 'prog' }, h('i', { style: `width:${(S.i / S.qs.length) * 100}%` })), h('button', { class: 'link', onclick: () => { S.phase = 'setup'; draw(); } }, t('quiz.quit')));
  const prompt = h('div', { class: 'prompt' }); const area = h('div', { class: 'opts' }); const fb = h('div', { class: 'fb', 'aria-live': 'polite' });
  fill(root, bar, prompt, area, fb);
  const promptWord = (code) => { const e = entry(code, id); return h('div', { class: 'pw' }, h('small', {}, langName(LANG[code])), altsView(code, e, { big: true })); };

  const finish = (ok, chosen) => {
    if (done) return; done = true; bump(id, ok); if (ok) S.right++; else S.missed.push(id);
    area.querySelectorAll('button.opt').forEach((b) => { b.disabled = true; if (b.dataset.id === id) b.classList.add('ok'); else if (b.dataset.id === chosen) b.classList.add('bad'); });
    const showCode = q.mode === 'anim' || q.mode === 'speak' || q.mode === 'cross' ? q.ans : q.ask;
    if (q.mode === 'point') { stage.wordFor = (x) => mapWord(q.ask, x); stage.markAnchor(id, 'ok'); if (chosen && chosen !== id) stage.markAnchor(chosen, 'bad'); }
    else if (q.mode !== 'anim' && q.mode !== 'speak') stage.load(id);
    const last = S.i === S.qs.length - 1;
    fill(fb, h('p', { class: ok ? 'good' : 'oops' }, t(ok ? 'quiz.correct' : 'quiz.wrong')),
      h('div', { class: 'answer' }, h('b', {}, T(CONCEPT[id])), altsView(showCode, entry(showCode, id), { big: false })),
      h('p', { class: 'def' }, T(CONCEPT[id].def)),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary big', onclick: () => { if (last) S.phase = 'done'; else S.i++; draw(); } }, t(last ? 'quiz.finish' : 'quiz.next'))));
    if (q.auto) say(showCode, [entry(showCode, id).alts[0].w]);
    fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const optBtn = (oid, content) => h('button', { class: 'opt', dataset: { id: oid }, onclick: () => finish(oid === id, oid) }, content);

  if (q.mode === 'anim') {
    stage.load(id); add(prompt, h('p', { class: 'ask' }, t('quiz.which')), h('small', {}, langName(LANG[q.ans])));
    add(area, cur.opts.map((o) => optBtn(o, optLabel(q.ans, o))));
  } else if (q.mode === 'word') {
    stage.blank(); add(prompt, h('p', { class: 'ask' }, t('quiz.whichAnim')), promptWord(q.ask)); area.classList.add('pics');
    add(area, cur.opts.map((o) => optBtn(o, thumbImg(o, 'thumb lg'))));
  } else if (q.mode === 'cross') {
    stage.blank(); add(prompt, h('p', { class: 'ask' }, t('quiz.whichCross', langName(LANG[q.ans]))), promptWord(q.ask));
    add(area, cur.opts.map((o) => optBtn(o, optLabel(q.ans, o))));
  } else if (q.mode === 'listen') {
    stage.blank(); const play = () => say(q.ask, [entry(q.ask, id).alts[0].w]);
    add(prompt, h('p', { class: 'ask' }, t('quiz.whichListen')), h('small', {}, langName(LANG[q.ask])), h('button', { class: 'btn big', onclick: play }, icon('vol'), ' ', t('quiz.replay')));
    add(area, cur.opts.map((o) => optBtn(o, h('span', { class: 'ow' }, T(CONCEPT[o]))))); setTimeout(play, 250);
  } else if (q.mode === 'point') {
    stage.wordFor = (x) => mapWord(q.ask, x); stage.loadOverview(S.ids, { hideWords: true });
    add(prompt, h('p', { class: 'ask' }, t('quiz.pointIt')), promptWord(q.ask));
    setPickHandler((pid) => { if (!done) finish(pid === id, pid); });
  } else { // speak
    stage.load(id); const e = entry(q.ans, id); const l = LANG[q.ans];
    // 可接受的答案：每個說法去掉「…」後最長的那一段（例如「在…裏面」只要聽到「裏面」）
    const cores = e.alts.map((a) => a.w.split(/[…〜~]/).map((x) => fold(sayable(x))).sort((x, y) => y.length - x.length)[0]).filter(Boolean);
    const heard = h('p', { class: 'heard' });
    const selfCheck = () => { fill(area, h('div', { class: 'answer' }, altsView(q.ans, e, { big: true })), h('div', { class: 'actions' }, h('button', { class: 'btn primary', onclick: () => finish(true) }, t('quiz.right')), h('button', { class: 'btn', onclick: () => finish(false) }, t('quiz.miss')))); };
    const mic = h('button', { class: 'btn primary big mic', onclick: async () => {
      mic.disabled = true; mic.lastChild.textContent = ' ' + t('quiz.listening'); mic.classList.add('live');
      try {
        const lang = l.code === 'zh' && state.ui === 'zh-Hans' ? { ...l, tts: ['zh-CN'] } : l; const got = await listen(lang);
        if (!got.length) { heard.textContent = t('quiz.micErr'); } else { heard.textContent = t('quiz.heard') + got[0]; const ok = got.some((g) => cores.some((c) => fold(g).includes(c))); if (ok) return finish(true); add(heard, ' ✗'); }
      } catch { heard.textContent = t('quiz.noMic'); }
      mic.disabled = false; mic.classList.remove('live'); mic.lastChild.textContent = ' ' + t('quiz.mic');
    } }, icon('vol'), ' ' + t('quiz.mic'));
    add(prompt, h('p', { class: 'ask' }, t('quiz.sayIt', langName(l))));
    if (canListen()) add(area, mic, heard, h('button', { class: 'link', onclick: selfCheck }, t('quiz.show')));
    else { add(area, h('p', { class: 'small' }, t('quiz.noMic')), h('button', { class: 'btn', onclick: selfCheck }, t('quiz.show'))); }
  }
}

// ── 結果 ──
function result() {
  stage.load(state.id); setPickHandler(null); const n = S.qs.length; const miss = [...new Set(S.missed)];
  fill(root, h('h1', {}, t('quiz.score', S.right, n)), h('div', { class: 'ring', style: `--p:${n ? S.right / n : 0}` }, h('b', {}, `${Math.round((S.right / Math.max(1, n)) * 100)}%`)),
    miss.length ? [h('h2', {}, t('quiz.review')), h('div', { class: 'seelist' }, miss.map((id) => h('a', { href: `#/learn/${id}` }, thumbImg(id, 'thumb sm'), h('span', {}, T(CONCEPT[id])))))] : h('p', { class: 'good' }, t('quiz.perfect')),
    h('div', { class: 'actions' }, h('button', { class: 'btn primary big', onclick: start }, t('quiz.again')), h('button', { class: 'btn', onclick: () => { S.phase = 'setup'; draw(); } }, t('quiz.back'))));
  if (!miss.length && n) toast(t('quiz.perfect'));
}
