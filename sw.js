// 離線快取。改版時把 VERSION 跟著 js/i18n.js 的版本號一起改，舊快取就會清掉。
const VERSION = 'prep-1.0.0';
const SHELL = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/app.js', 'js/stage.js', 'js/scenes.js', 'js/geo.js', 'js/i18n.js', 'js/gen-hans.js', 'js/data-langs.js', 'js/data-concepts.js', 'js/speech.js', 'js/quiz.js', 'js/occ.js',
  'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'fonts/ILGreek-Regular.woff2', 'fonts/ILHebrew-Regular.woff2',
  'icons/favicon.svg', 'icons/icon-192.png', 'data/lex.json', 'data/books.json'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'prep-verses').map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return; const url = new URL(req.url);
  if (url.origin === location.origin) {
    // 自己的檔案：先給快取（立刻顯示），同時在背景更新
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
      const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  } else if (/\/data\/(tagnt|tahot|rcv-zh|rcv-en)\//.test(url.pathname)) {
    // 原文聖經的經文：先連線，連不上再用看過的
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open('prep-verses').then((c) => c.put(req, cp)); } return r; }).catch(() => caches.match(req)));
  }
});
