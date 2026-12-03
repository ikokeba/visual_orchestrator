// 使い方: NODE_PATH=/opt/node22/lib/node_modules node shoot.mjs <サイト> <出力.png> <wide|narrow> [query]
import { createRequire } from "node:module"; import http from "node:http"; import { readFile } from "node:fs"; import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const [root, out, layout = "wide", q = ""] = process.argv.slice(2);
const dim = layout === "narrow" ? { w: 600, h: 900, dsf: 1.5 } : { w: 1400, h: 860, dsf: 1 };
const types = { html: "text/html; charset=utf-8", js: "text/javascript", mjs: "text/javascript", json: "application/json" };
const srv = http.createServer((r, s) => { const u = decodeURIComponent(r.url.split("?")[0]); readFile(join(root, u), (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": types[u.split(".").pop()] || "text/plain" }); s.end(d); }); });
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: dim.w, height: dim.h }, deviceScaleFactor: dim.dsf }); const errs = [];
p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
await p.goto(`http://localhost:${srv.address().port}/index.html?layout=${layout}&dpr=${dim.dsf}&${q}`);
await p.waitForFunction(() => window.__ready === true || window.__err, null, { timeout: 150000 }).catch(e => errs.push("timeout"));
await p.waitForTimeout(400);
console.log("errs:", errs.join(" | ")); await p.screenshot({ path: out, clip: { x: 0, y: 0, width: dim.w, height: dim.h } });
console.log(out, errs.join(" | ")); await b.close(); srv.close();
