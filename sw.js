// 離線快取。改版時把 VERSION 跟著 js/i18n.js 的版本號一起改，舊快取就會清掉。
const VERSION = 'prep-1.6.0';
const SHELL = ['./', 'index.html', 'css/app.css', 'css/fonts.css', 'manifest.webmanifest',
  'js/boot.js', 'js/app.js', 'js/stage-lazy.js', 'js/palette.js', 'js/stage.js', 'js/scenes.js', 'js/geo.js', 'js/i18n.js', 'js/gen-hans.js', 'js/data-langs.js', 'js/data-concepts.js', 'js/speech.js', 'js/quiz.js', 'js/occ.js', 'js/ref.js', 'js/cmp.js',
  'vendor/three.custom.min.js', 'vendor/OrbitControls.js', 'fonts/ILGreek-Regular.woff2', 'fonts/ILHebrew-Regular.woff2',
  'icons/favicon.svg', 'icons/icon-192.png', 'data/lex.json', 'data/books.json', 'data/vc.json'];
// 安裝：整套檔案直接向伺服器要（cache: 'reload' 不經過瀏覽器自己的快取），確保這一版的檔案全部是同一版
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return; const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 自己的檔案：先給快取（立刻顯示），同時在背景更新；只收正常的回應（200、同源），壞掉的不存
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
    const net = fetch(req).then((r) => { if (r.ok && r.status === 200 && r.type === 'basic') c.put(req, r.clone()).catch(() => {}); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
