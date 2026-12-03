#!/usr/bin/env node
// illust.mjs — 挿絵（スライドや資料の箱に添える絵）を、スキルのページから撮る。決まりは kit/illust.md。
//   node kit/illust.mjs <page.html> --out <名前> [--set '{"view":"front","az":0,"el":0,"hide":[...]}'] [--anchors a,b,c] [--size 1400x1000] [--pad 16] [--crop x0,y0,x1,y1]（余白を詰めた絵の 0〜1 で切り出す）
// 出力：<名前>.png（背景なし、2 倍の解像度、余白を詰める）／<名前>.anchors.json（点の位置。絵の幅と高さに対する 0〜1）／<名前>.credits.txt（出典があれば）
// ページの側に window.__illust(opts) と window.__anchors(names) の口が要る（scene3d にある）。
import { createRequire } from "node:module"; import { writeFileSync, readFile, existsSync } from "node:fs"; import { join, dirname, basename, resolve } from "node:path"; import http from "node:http"; import { spawnSync } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
const page = a.find(x => x.endsWith(".html")), out = opt("--out"); if (!page || !out) { console.error("usage: node illust.mjs page.html --out name [--set json] [--anchors a,b] [--size WxH]"); process.exit(2); }
const crop = (opt("--crop") || "0,0,1,1").split(",").map(Number), set = JSON.parse(opt("--set") || "{}"), names = (opt("--anchors") || "").split(",").filter(Boolean), [W, H] = (opt("--size") || "1400x1000").split("x").map(Number), pad = +(opt("--pad") || 16);
const root = dirname(resolve(page));
const srv = http.createServer((q, r) => readFile(join(root, decodeURIComponent(q.url.split("?")[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": q.url.endsWith(".html") ? "text/html; charset=utf-8" : /\.m?js$/.test(q.url.split("?")[0]) ? "text/javascript" : q.url.endsWith(".json") ? "application/json" : "application/octet-stream" }); r.end(d); }));
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DSF||3) }); const errs = []; p.on("pageerror", e => errs.push(e.message));
await p.goto(`http://localhost:${srv.address().port}/${basename(page)}`);
await p.waitForFunction(() => typeof window.__illust === "function" && (window.__ready === undefined || window.__ready === true), null, { timeout: 60000 });
const r = await p.evaluate(o => window.__illust(o), set); await p.waitForTimeout(400);
/* 絵は canvas の画素をそのまま取る（背景が透ける）。canvas でない口は要素を撮る */
const shot = await p.evaluate(sel => { const c = document.querySelector(sel); if (c && c.toDataURL) { const r = c.getBoundingClientRect(); return { url: c.toDataURL("image/png"), k: c.width / r.width }; } return null; }, r.shoot);
let k = +(process.env.DSF||3);
if (shot) { writeFileSync(out + ".png", Buffer.from(shot.url.split(",")[1], "base64")); k = shot.k; }
else { await (await p.$(r.shoot)).screenshot({ path: out + ".png", omitBackground: true }); }
const pts = names.length ? await p.evaluate(n => window.__anchors(n), names) : [];
const credits = await p.evaluate(() => window.__credits || []);
await b.close(); srv.close();
/* 余白を詰めて、点の位置を絵の大きさに対する 0〜1 に直す */
const py = `
import json,sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGBA');bb=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox() or (0,0,im.width,im.height)
pad=int(float(sys.argv[2]));x0,y0,x1,y1=max(0,bb[0]-pad),max(0,bb[1]-pad),min(im.width,bb[2]+pad),min(im.height,bb[3]+pad)
c=[float(v) for v in sys.argv[3].split(',')];w,h=x1-x0,y1-y0
X0,Y0,X1,Y1=x0+int(c[0]*w),y0+int(c[1]*h),x0+int(c[2]*w),y0+int(c[3]*h)
im.crop((X0,Y0,X1,Y1)).save(sys.argv[1]);print(json.dumps([X0,Y0,X1-X0,Y1-Y0]))`;
const c = spawnSync("python3", ["-c", py, out + ".png", String(pad * k), crop.join(",")], { encoding: "utf8" }); if (c.status) { console.error(c.stderr); process.exit(1); }
const [cx, cy, cw, ch] = JSON.parse(c.stdout);
const anchors = { size: [cw / k, ch / k], pts: Object.fromEntries(pts.map(q => [q.name, [+((q.x * k - cx) / cw).toFixed(4), +((q.y * k - cy) / ch).toFixed(4)]])) };
writeFileSync(out + ".anchors.json", JSON.stringify(anchors, null, 1));
if (credits.length) writeFileSync(out + ".credits.txt", credits.join("\n") + "\n");
console.log(`${out}.png ${Math.round(cw / k)}×${Math.round(ch / k)} ・ 点 ${pts.length} 個${credits.length ? " ・ 出典あり" : ""}${errs.length ? " ・ ページの誤り: " + errs.join(" / ") : ""}`);
