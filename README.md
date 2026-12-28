# 主恢復多語言介係詞互動學習

用 3D 動畫把各種語言的介係詞（以及時間、關係、指示詞、來去）畫出來：小球是「主體」，方塊是「參照物」。有四種主題（星空藍、黑板、教科書、可愛科普），網頁配色和 3D 場景配色一起換：CSS 變數在 `css/app.css` 開頭，3D 配色在 `js/geo.js` 的 `PALETTES`，主題清單在 `js/i18n.js` 的 `THEMES`。
中文為主，並排對照 20 種世界主要語言、希臘文、希伯來文、亞蘭文、拉丁文與世界語；每個字可發音，可測驗，
希臘文／希伯來文／亞蘭文的字並附聖經出處與恢復本常見譯法。

網址：https://bible-prep.pages.dev/ （Cloudflare Pages，連動這個 repo 的 main 分支；純靜態，不需要建置）。

## 檔案

| 位置 | 內容 |
| --- | --- |
| `index.html`、`css/app.css`、`css/fonts.css` | 頁面外框與樣式；希臘文、希伯來文字型（`fonts.css` 等 3D 好了才載入） |
| `js/boot.js` | 最先執行的小程式：先套主題、開不起來時顯示說明（網頁裏不放任何行內程式，才能用嚴格的 CSP） |
| `js/data-concepts.js` | 60 個「概念」：名稱、判別條件、跨語言觀察、容易混淆的概念、希臘文字首例字、代表經節、恢復本裏連用的介系詞（`CHAINS`） |
| `js/cmp.js` | 「介系詞比較」：兩到四個概念的圖並排、逐項標出相同與不同（特徵在 `js/data-concepts.js` 的 `FEATS`）、各語言是否共用一個字；可存成一張圖片 |
| `js/ref.js` | 「經節」頁：選一節經文，列出其中的介系詞和用介系詞作字首的字（資料：`data/pfx.json`、`data/vc.json`，由 `tools/build-ref.mjs` 產生） |
| `js/data-langs.js` | 28 種語言的詞彙表（每格：`詞|拼音|文法|聖經出處鍵`） |
| `js/scenes.js` | 每個概念的 3D 場景，以及「方位全圖」 |
| `js/stage.js`、`js/geo.js` | 3D 引擎：鏡頭、鍵盤、標籤、縮圖 |
| `js/stage-lazy.js`、`js/palette.js` | 3D 舞台的替身（文字先出來，three.js 隨後才載入；載不起來時其餘照常）、四套配色 |
| `thumbs/<主題>/<概念>.webp` | 預先畫好的縮圖（60 個概念 × 4 套主題，由 `tools/build-thumbs.mjs` 產生） |
| `vendor/three.custom.min.js` | 瘦身過的 three.js r160（只含本站用到的類別，由 `tools/build-three.mjs` 產生）；`vendor/OrbitControls.js` 是鏡頭控制 |
| `js/app.js`、`js/quiz.js`、`js/occ.js`、`js/speech.js` | 各頁面、測驗、聖經出處、發音與語音辨識 |
| `js/i18n.js` | 介面文字（繁體／英文）、版本號、新功能介紹 |
| `js/gen-hans.js` | 簡體中文對照表（自動產生） |
| `data/lex.json`、`data/occ/*.json`、`data/books.json` | 聖經出處統計（自動產生） |
| `data/v/<書卷>/<章>.json` | 精簡的逐章原文（STEPBible TAGNT／TAHOT，自動產生），供經節視窗顯示 |
| `sw.js`、`manifest.webmanifest`、`icons/` | 離線快取、加到主畫面、圖示與連結預覽圖 |
| `_headers` | Cloudflare Pages 的回應標頭：安全標頭（CSP 等）與快取時間 |

## 怎麼改

- **加一種語言**：在 `js/data-langs.js` 的 `LANGS` 加一筆，再在 `WORDS` 加一張 60 格的表。
- **加一個概念**：在 `js/data-concepts.js` 的 `CONCEPTS` 加一筆、`js/scenes.js` 的 `SCENES` 加同名的場景，並在每種語言的表補上那一格。
- **改了中文字**：重新產生簡體對照表 `OPENCC=<opencc-js 的路徑> node tools/build-hans.mjs`。
- **改了希臘文／希伯來文／亞蘭文的出處鍵**：`node tools/build-occ.mjs <interlinear-bible>/data` 重新統計。
- **原文資料庫更新了**：`node tools/build-verses.mjs <interlinear-bible>/data` 重新產生逐章原文。
- **改了場景、配色或舞台畫法**（`js/scenes.js`、`js/palette.js`、`js/stage.js`）：重畫縮圖 `PLAYWRIGHT=<playwright 的 index.mjs> node tools/build-thumbs.mjs`（需要 Chrome 和 Python 的 Pillow）。
- **用到新的 three.js 類別**（程式裏出現新的 `THREE.xxx`）：重新瘦身 `THREE_BUILD_DIR=<裝了 three@0.160.1 和 esbuild 的資料夾> node tools/build-three.mjs`，否則會出現「THREE.xxx is not a constructor」。
- **加了新的 js／css 檔**：記得加進 `sw.js` 的 `SHELL`；一開始就要用到的再加進 `index.html` 的 `modulepreload`。
- **改版**：`js/i18n.js` 的 `VERSION` 與 `sw.js` 的 `VERSION` 一起改，並在 `WHATS_NEW`（只放新增的功能）與 `CHANGELOG.md`（工作日誌）各記一筆。
- **連結預覽圖**：用瀏覽器開 `tools/og.html`（1200×630）截圖，存成 `icons/og-image.png`。

## 資料來源與授權

- 原文經文、Strong 編號：STEPBible TAGNT／TAHOT（CC BY 4.0），經由「原文對照聖經」資料庫。
- 聖經恢復本（© Living Stream Ministry／台灣福音書房）的經文不存放在本站；經節視窗的按鈕連到「原文對照聖經」對照閱讀。
  「恢復本常見譯法」的次數是由該資料庫的逐字對照統計而來。
- three.js（MIT）；希臘文、希伯來文字型是 Gentium Plus／Ezra SIL 的子集（SIL OFL 1.1，見 `fonts/LICENSE`）。
