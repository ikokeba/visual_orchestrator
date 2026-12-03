// 使い方: node shoot.mjs <サイトのフォルダ> <出力.png> [wide|narrow] [クエリ]
import { createRequire } from "node:module"; import http from "node:http"; import { readFile } from "node:fs"; import { join } from "node:path";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const [root, out, mode = "wide", q = ""] = process.argv.slice(2); const nar = mode === "narrow";
const W = nar ? 600 : 1400, H = nar ? 1060 : 800;
const mime = u => u.endsWith(".html") ? "text/html; charset=utf-8" : /\.m?js$/.test(u) ? "text/javascript" : u.endsWith(".css") ? "text/css" : u.endsWith(".json") ? "application/json" : "text/plain";
const srv = http.createServer((r, s) => { const u = decodeURIComponent(r.url.split("?")[0]); readFile(join(root, u), (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": mime(u) }); s.end(d); }); });
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DSF || 1) }); const errs = [];
p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
await p.goto(`http://localhost:${srv.address().port}/index.html?n=${nar ? 1 : 0}&${q}`);
await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 }).catch(e => errs.push("timeout"));
await p.waitForTimeout(500);
await p.locator("#stage").screenshot({ path: out });
console.log(out, errs.join(" | ")); await b.close(); srv.close();
