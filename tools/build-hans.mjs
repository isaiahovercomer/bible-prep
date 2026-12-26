// 把所有繁體中文字串轉成簡體，寫成 js/gen-hans.js（執行時用對照表查，不必載入轉換程式）。
// 用法：node tools/build-hans.mjs   （需要 opencc-js；可用環境變數 OPENCC 指定它的路徑）
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const OpenCC = require(process.env.OPENCC || 'opencc-js');
const cv = OpenCC.Converter({ from: 'twp', to: 'cn' }); const FIX = [['藉着', '借着'], ['交互学习', '互动学习'], ['的连接上', '的连线上'], ['拷贝链接', '复制链接'], ['脱机', '离线'], ['数据源', '资料来源'], ['字的数据', '字的资料'], ['全屏幕', '全屏']];
const conv = (s) => FIX.reduce((x, [a, b]) => x.split(a).join(b), cv(s));
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
fs.writeFileSync(path.join(ROOT, 'js/gen-hans.js'), 'export const HANS = {};\n'); // 先放空表，讓下面的 import 能成功
const { LANGS, LANG_GROUPS, LANG_NOTES, WORDS } = await import('../js/data-langs.js');
const C = await import('../js/data-concepts.js'); const I = await import('../js/i18n.js?x=' + Date.now());
const set = new Set(); const add = (s) => { if (typeof s === 'string' && /[\u3400-\u9fff]/.test(s)) set.add(s); };
const walk = (o) => { if (!o) return; if (typeof o === 'string') return; if (Array.isArray(o)) { if (o.length === 2 && typeof o[0] === 'string' && typeof o[1] === 'string') add(o[0]); else o.forEach(walk); return; } if (typeof o === 'object') { if (typeof o.zh === 'string') add(o.zh); Object.values(o).forEach(walk); } };
[LANGS, LANG_GROUPS, LANG_NOTES, C.CATS, C.CONCEPTS, C.NOTES, C.CASES, C.GREEK_PREFIX, C.CHAINS, I.STR, I.WHATS_NEW, I.THEMES].forEach(walk);
for (const v of Object.values(WORDS.zh)) { if (v.startsWith('=')) continue; v.split('|')[0].split(' / ').forEach(add); }
for (const tbl of Object.values(WORDS)) for (const v of Object.values(tbl)) for (const m of v.matchAll(/⟦([^¦⟧]*)¦/g)) add(m[1]);
['全部'].forEach(add);
const out = {}; for (const s of set) { const c = conv(s); if (c !== s) out[s] = c; }
fs.writeFileSync(path.join(ROOT, 'js/gen-hans.js'), '// 自動產生（tools/build-hans.mjs），請勿手改\nexport const HANS = ' + JSON.stringify(out, null, 0) + ';\n');
console.log('strings', set.size, 'converted', Object.keys(out).length);
