// 最先執行的小程式（放在 <head>，不是 module）：
// 1. 先套上次選的主題，畫面才不會先閃一下深藍色
// 2. 簡體介面：字表先開始下載
// 3. 網頁開不起來時（瀏覽器太舊、檔案沒載完）顯示說明和「用瀏覽器開啟」，不要只留一片空白
(function () {
  var st = {}; try { st = JSON.parse(localStorage.getItem('prep.v1') || '{}') || {}; } catch (e) {}
  if (typeof st.theme === 'string' && /^[a-z]{1,12}$/.test(st.theme)) document.documentElement.setAttribute('data-theme', st.theme);
  if (st.ui === 'zh-Hans') { var l = document.createElement('link'); l.rel = 'modulepreload'; l.href = 'js/gen-hans.js'; document.head.appendChild(l); }

  var shown = false;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function show() {
    if (shown || window.__ready) return; shown = true;
    var en = !/^zh/i.test(navigator.language || 'zh'), url = location.origin + location.pathname, box = document.getElementById('boot'); if (!box) return;
    var card = el('div', 'bootcard');
    card.appendChild(el('h1', '', en ? 'This page could not open' : '網頁打不開'));
    card.appendChild(el('p', '', en ? 'The page did not finish loading: the browser may be too old, or the connection was interrupted.' : '網頁沒有載入完成：可能是瀏覽器版本太舊，或網路中斷。'));
    card.appendChild(el('p', '', en ? 'Please open it in Chrome or Safari.' : '請改用 Chrome 或 Safari 開啟。'));
    var row = el('p'), a = el('a', 'btn primary', en ? 'Open in browser' : '用瀏覽器開啟'), b = el('button', 'btn', en ? 'Reload' : '重新載入');
    a.href = url + '?openExternalBrowser=1'; a.target = '_blank'; a.rel = 'noopener'; b.type = 'button'; b.addEventListener('click', function () { location.reload(); });
    row.appendChild(a); row.appendChild(document.createTextNode(' ')); row.appendChild(b); card.appendChild(row);
    card.appendChild(el('p', 'small bootlink', url));
    box.textContent = ''; box.appendChild(card); box.hidden = false;
  }
  window.__bootFail = show;
  // 只管程式本身出錯（module 載不到、語法太新）；圖片、字型載不到不算
  window.addEventListener('error', function (e) { var tg = e && e.target; if (window.__ready) return; if (tg && tg !== window && tg.tagName && tg.tagName !== 'SCRIPT') return; show(); }, true);
  setTimeout(show, 15000);
})();
