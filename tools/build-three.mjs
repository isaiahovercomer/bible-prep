// 把 three.js 瘦身：只留這個網站用到的類別（原本整包 655 KB，瘦身後約 500 KB；傳輸量少約兩成）。
// 會自動掃 js/*.js 裏的 THREE.xxx 和 vendor/OrbitControls.js 的 import，所以用到新的類別後重跑一次就好：
//   mkdir /tmp/three-build && cd /tmp/three-build && npm init -y && npm i three@0.160.1 esbuild
//   THREE_BUILD_DIR=/tmp/three-build node tools/build-three.mjs
// 產生 vendor/three.custom.min.js（版本固定在 three r160；要換版本就改上面的版本號）。
import { readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
const ROOT = resolve(new URL('..', import.meta.url).pathname); const DIR = process.env.THREE_BUILD_DIR;
if (!DIR) { console.error('請設定 THREE_BUILD_DIR（裏面要有 node_modules/three 和 node_modules/esbuild）'); process.exit(1); }
const names = new Set();
for (const f of (await readdir(join(ROOT, 'js'))).filter((x) => x.endsWith('.js'))) for (const m of (await readFile(join(ROOT, 'js', f), 'utf8')).matchAll(/\bTHREE\.([A-Za-z_][A-Za-z0-9_]*)/g)) names.add(m[1]);
const orbit = await readFile(join(ROOT, 'vendor/OrbitControls.js'), 'utf8');
for (const m of orbit.match(/import\s*\{([^}]*)\}\s*from/)[1].split(',')) if (m.trim()) names.add(m.trim());
const list = [...names].sort();
const entry = join(DIR, 'three-entry.js'); await writeFile(entry, `export { ${list.join(', ')} } from 'three/src/Three.js';\n`);
const esbuild = await import(join(DIR, 'node_modules/esbuild/lib/main.js'));
const out = join(ROOT, 'vendor/three.custom.min.js');
const ver = JSON.parse(await readFile(join(DIR, 'node_modules/three/package.json'), 'utf8')).version;
await esbuild.build({ entryPoints: [entry], bundle: true, minify: true, format: 'esm', target: 'es2019', legalComments: 'none', outfile: out, absWorkingDir: DIR,
  banner: { js: `/* three.js ${ver}（MIT License, Copyright 2010-2024 Three.js Authors）— 只含本站用到的 ${list.length} 個匯出，由 tools/build-three.mjs 產生 */` } });
const mod = await import(out); const missing = list.filter((n) => !(n in mod)); if (missing.length) { console.error('瘦身後少了：', missing.join(', ')); process.exit(1); }
console.log(`three ${ver}: ${list.length} exports → vendor/three.custom.min.js ${((await stat(out)).size / 1024).toFixed(0)} KB`);
