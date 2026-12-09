#!/usr/bin/env node
// poster.mjs — deck.json の embed（3D・動く図）に poster（静止画）が無ければ、そのページを開いて撮り、poster に入れる。
// 一覧・PDF・動きを減らす設定で、iframe の代わりに出る絵になる（rich-defaults.md：静止の代替を必ず添える）。
// 使い方: node poster.mjs deck.json --base <slides.html の置き場所> [--force]
//   - embed の src は slides.html から見た場所。撮った絵は <base>/posters/<枚>-<要素>.png に置き、poster に相対の場所を書く。
//   - 3D のページは swiftshader で描く。three.js は手元の node_modules/three があれば使い（THREE_DIR でも指定できる）、無ければ CDN から読む。
//   - 撮れなかった embed は「注意:」として出し、止めない。
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import http from "node:http";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const a = process.argv.slice(2); const deckPath = a[0]; const opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
if (!deckPath) { console.error("usage: node poster.mjs deck.json --base <dir> [--force]"); process.exit(2); }
const base = path.resolve(opt("--base") || path.dirname(deckPath)); const force = a.includes("--force");
const deck = JSON.parse(fs.readFileSync(deckPath, "utf8"));
const todo = [];
deck.slides.forEach((s, i) => (s.els || []).forEach((e) => { if (e.type === "embed" && e.src && (force || !e.poster) && !/^https?:/.test(e.src)) todo.push([i, s, e]); }));
if (!todo.length) { console.log("poster：撮るものはない"); process.exit(0); }
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".css": "text/css; charset=utf-8", ".glb": "model/gltf-binary", ".txt": "text/plain; charset=utf-8", ".wasm": "application/wasm" };
const srv = http.createServer((q, r) => { const f = path.join(base, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (err, d) => { if (err) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }).listen(0);
const port = srv.address().port;
const threeDir = process.env.THREE_DIR || (fs.existsSync("node_modules/three") ? path.resolve("node_modules/three") : null);
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
fs.mkdirSync(path.join(base, "posters"), { recursive: true }); let done = 0;
for (const [i, s, e] of todo) {
  const W = Math.max(320, Math.round(e.w || 960)), H = Math.max(200, Math.round(e.h || 540));
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, colorScheme: deck.dark ? "dark" : "light" });
  if (threeDir) await p.route("https://cdn.jsdelivr.net/npm/three@0.160.0/**", (r) => { const f = r.request().url().split("three@0.160.0/")[1]; r.fulfill({ path: path.join(threeDir, f), contentType: "text/javascript" }); });
  await p.route("https://fonts.**", (r) => r.abort());
  try {
    await p.goto(`http://localhost:${port}/${e.src.replace(/^\.?\//, "")}`, { waitUntil: "load", timeout: 60000 });
    /* スキルのページが用意できた合図（scene3d・anatomy-bio・nn-arch など）を待つ。無ければ時間で待つ */
    await p.waitForFunction(() => window.__micro || window.__msptt || window.__nn || window.__wk || window.__rp || window.__illust || window.__scene || window.__ready === true, null, { timeout: 8000 }).catch(() => {});
    await p.addStyleTag({ content: ".zbar,.drag,.tour-hint,.hint{display:none!important}" }).catch(() => {});
    await p.waitForTimeout(3000);
    const rel = `posters/${String(i + 1).padStart(2, "0")}-${(e.id || "embed").replace(/[^\w-]/g, "")}.png`;
    await p.screenshot({ path: path.join(base, rel) });
    e.poster = rel; done++; console.log(`poster：${i + 1} 枚目「${e.title || e.src}」→ ${rel}`);
  } catch (err) { console.log(`注意: ${i + 1} 枚目の embed（${e.src}）の poster を撮れなかった：${String(err.message || err).slice(0, 120)}`); }
  await p.close();
}
await b.close(); srv.close();
fs.writeFileSync(deckPath, JSON.stringify(deck, null, 1));
console.log(`poster：${done}/${todo.length} 枚を撮って deck.json に入れた`);
