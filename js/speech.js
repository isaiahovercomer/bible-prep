// 發音（裝置內建語音）與語音辨識（測驗的口說題）
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
export const canSpeak = !!synth && typeof window.SpeechSynthesisUtterance === 'function';
const norm = (s) => String(s || '').replace(/_/g, '-').toLowerCase();
let voices = [];
function load() { voices = synth ? synth.getVoices() : []; return voices; }
if (synth) { load(); synth.addEventListener?.('voiceschanged', load); }

function waitVoices(ms = 900) {
  if (!synth) return Promise.resolve([]);
  if (load().length) return Promise.resolve(voices);
  return new Promise((res) => { const t0 = Date.now(); const iv = setInterval(() => { if (load().length || Date.now() - t0 > ms) { clearInterval(iv); res(voices); } }, 120); });
}
/** 依語言的 tts 候選清單挑語音（清單越前面越優先） */
export function pickVoice(lang) {
  for (const tag of lang.tts) {
    const tg = norm(tag); const base = tg.split('-')[0];
    const exact = voices.find((v) => norm(v.lang) === tg); if (exact) return exact;
    if (tg === base || tg.length <= 3) { const loose = voices.find((v) => norm(v.lang).split('-')[0] === base); if (loose) return loose; }
  }
  for (const tag of lang.tts) { const base = norm(tag).split('-')[0]; const loose = voices.find((v) => norm(v.lang).split('-')[0] === base); if (loose) return loose; }
  return null;
}
/** 把顯示用的字整理成可以念的字：去掉「…」「〜」、括號說明、連字號 */
export function sayable(w) {
  return String(w).replace(/（[^）]*）|\([^)]*\)/g, ' ').replace(/[…〜~]/g, ' ').replace(/(^|\s)-+/g, ' ').replace(/-+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
}
let token = 0;
/** 依序念出 texts；回傳是否真的發出聲音 */
export async function speak(texts, lang, { rate = 0.85, onFail } = {}) {
  if (!synth) { onFail?.(); return false; }
  const my = ++token; synth.cancel(); await waitVoices();
  const v = pickVoice(lang); let started = false, failed = false;
  const list = texts.map(sayable).filter(Boolean); if (!list.length) return false;
  if (!v && voices.length) {
    // 有語音清單、卻沒有這個語言：多半念不出來，直接告知（Android 少數情況仍可念，照樣試一次）
    failed = true;
  }
  for (const text of list) {
    if (my !== token) return started;
    await new Promise((res) => {
      const u = new SpeechSynthesisUtterance(text); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang.tts[0];
      u.rate = rate; let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onstart = () => { started = true; }; u.onend = fin; u.onerror = () => { fin(); };
      synth.speak(u); setTimeout(fin, 6000);
    });
    if (my === token) await new Promise((r) => setTimeout(r, 140));
  }
  if (!started || (failed && !started)) onFail?.();
  return started;
}
export function stopSpeak() { token++; synth?.cancel(); }

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = () => !!SR;
/** 聽一句話，回傳辨識到的候選字串（可能是空陣列） */
export function listen(lang, { ms = 7000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error('unsupported'));
    const r = new SR(); r.lang = lang.tts[0]; r.interimResults = false; r.maxAlternatives = 5; let got = false;
    const timer = setTimeout(() => { try { r.stop(); } catch {} }, ms);
    r.onresult = (e) => { got = true; clearTimeout(timer); const out = []; for (const res of e.results) for (const alt of res) out.push(alt.transcript); resolve(out); };
    r.onerror = (e) => { clearTimeout(timer); if (!got) reject(new Error(e.error || 'error')); };
    r.onend = () => { clearTimeout(timer); if (!got) resolve([]); };
    try { r.start(); } catch (err) { clearTimeout(timer); reject(err); }
  });
}
/** 比對用：去掉聲調符號、標點、空白，統一「裡／裏」等異體 */
export function fold(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f\u0591-\u05c7\u064b-\u065f\u0670]/g, '').toLowerCase()
    .replace(/[裡里]/g, '裏').replace(/[著]/g, '着').replace(/[\s.,;:!?'"’‘“”…〜~\-－—·、，。！？（）()]/g, '');
}
