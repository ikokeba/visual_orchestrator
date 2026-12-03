#!/usr/bin/env node
/* export.mjs — scene3d のページから、資料に貼る静止画を書き出す（visual-orchestrator の kit）
 *   node export.mjs site/test.html [出力フォルダ=out] [--width 1600]
 * 出力：<name>-3view.svg（3 面図と一覧表）・<name>-3view.png・<name>-3d.png・<name>-top.png・<name>-side.png・<name>-front.png
 * 人の模型や取り込んだ 3D モデルを使った図は、<name>-credits.txt（出典の文）も出す。静止画を貼る資料に、この文を必ず載せる。
 * playwright が要る（npm i -s playwright@1.47.2）。 */
import { createRequire } from "node:module"; import { mkdirSync, writeFileSync } from "node:fs"; import { resolve, join, basename, dirname } from "node:path"; import http from "node:http"; import { readFile } from "node:fs";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const args = process.argv.slice(2), page = args.find(a => !a.startsWith("--") && a.endsWith(".html")), out = args.filter(a => !a.startsWith("--") && a !== page && !/^\d+$/.test(a))[0] || "out", W = +(args[args.indexOf("--width") + 1] || 1600) || 1600;
if (!page) { console.error("usage: node export.mjs site/test.html [out] [--width 1600]"); process.exit(2); }
const root = dirname(resolve(page)), srv = http.createServer((q, r) => readFile(join(root, decodeURIComponent(q.url.split("?")[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": q.url.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }); r.end(d); }));
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: W, height: Math.round(W * 0.62) }, deviceScaleFactor: 2 });
await p.goto(`http://localhost:${srv.address().port}/${basename(page)}`); await p.waitForFunction("window.__ready===true", null, { timeout: 30000 }); await p.waitForTimeout(600);
mkdirSync(out, { recursive: true }); const name = await p.evaluate(() => window.__name || "layout");
const svg = await p.evaluate(() => window.__threeViewSVG()); writeFileSync(join(out, `${name}-3view.svg`), svg);
await p.locator("#sv svg").screenshot({ path: join(out, `${name}-3view.png`) });
for (const v of ["3d", "top", "side", "front"]) { await p.evaluate(v => window.__setView(v), v); await p.waitForTimeout(500); await p.locator("#stage").screenshot({ path: join(out, `${name}-${v}.png`) }); }
const credits = await p.evaluate(() => window.__credits || []); if (credits.length) writeFileSync(join(out, `${name}-credits.txt`), credits.join("\n") + "\n");   // 静止画を資料に貼るときは、この出典の文も載せる
await b.close(); srv.close(); console.log(`wrote ${out}/${name}-3view.svg ・ -3view.png ・ -3d/top/side/front.png`);
