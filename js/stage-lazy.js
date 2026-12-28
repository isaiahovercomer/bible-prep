// 3D 舞台的替身。three.js 很大（佔全站程式的一半以上），所以文字畫面先出來，舞台隨後才載入；
// 載入以前對舞台的呼叫先記下來，載好後照順序補做。載不起來（瀏覽器不支援 WebGL）時其餘功能照常。
const SCENE = new Set(['load', 'blank', 'loadOverview']); // 換場景：前面排著的場景和視角就不用做了
const VIEW = new Set(['markAnchor', 'resetView', 'view']);
const QUEUED = ['load', 'blank', 'loadOverview', 'markAnchor', 'setSpeed', 'setAutoRotate', 'resetView', 'view', 'setTags', 'setPaused', 'resize', 'refreshLabels', 'applyTheme'];
const PROPS = ['showTags', 'visible', 'onKey', 'onPick', 'wordFor', 'paused'];

export function lazyStage(el, opts = {}, { onReady, onFail } = {}) {
  let real = null, failed = false, promise = null; const queue = [];
  const props = { showTags: true, visible: true, onKey: null, onPick: null, wordFor: opts.wordFor, paused: false };
  const api = {
    get isReady() { return !!real; }, get failed() { return failed; },
    /** 開始載入（只會載一次）；回傳的 Promise 一定會完成：成功給舞台，失敗給 null */
    whenReady() {
      return promise || (promise = import('./stage.js').then((m) => new Promise((r) => setTimeout(() => r(m), 0))).then(({ Stage }) => { // three.js 剛執行完，先讓畫面喘口氣再建舞台
        const s = new Stage(el, opts); for (const k of PROPS) s[k] = props[k];
        for (const [name, args] of queue) s[name](...args); queue.length = 0;
        real = s; onReady?.(s); return s;
      }).catch((e) => { failed = true; queue.length = 0; console.warn('3D stage unavailable:', e); onFail?.(e); return null; }));
    },
    thumb: (...a) => (real ? real.thumb(...a) : ''),
    snapshot: () => (real ? real.snapshot() : ''),
  };
  for (const k of PROPS) Object.defineProperty(api, k, { get: () => (real ? real[k] : props[k]), set: (v) => { props[k] = v; if (real) real[k] = v; } });
  for (const name of QUEUED) {
    api[name] = (...args) => {
      if (real) return real[name](...args);
      if (failed) return undefined;
      if (name === 'setPaused') props.paused = args[0]; if (name === 'setTags') props.showTags = args[0];
      if (SCENE.has(name)) for (let i = queue.length - 1; i >= 0; i--) if (SCENE.has(queue[i][0]) || VIEW.has(queue[i][0])) queue.splice(i, 1);
      queue.push([name, args]); return undefined;
    };
  }
  return api;
}
