#!/usr/bin/env node
// illust.mjs — 挿絵（スライドや資料の箱に添える絵）を、スキルのページから撮る。決まりは kit/illust.md。
//   node kit/illust.mjs <page.html> --out <名前> [--set '{"view":"front","az":0,"el":0,"hide":[...]}'] [--anchors a,b,c] [--size 1400x1000] [--pad 16] [--crop x0,y0,x1,y1]（余白を詰めた絵の 0〜1 で切り出す）
//   高解像度：--scale N（絵の解像度の倍率。既定は環境変数 DSF か 2）／--width PX（絵の幅が PX 以上になる倍率を自動で決める。入口の絵は 2400 以上）。
//     WebGL のバッファの上限（__limits）を超えるときは、倍率を自動で下げて警告する（scene3d のページ。ほかのページは dsf で撮るだけ）。--max-mp で総画素の上限（既定 90 メガ画素）。
//   --anchors-uv：名札のある部品（scene3d の定義の label_ja）の点を、絵の左上 0,0・右下 1,1 の `@u,v` で <名前>.uv.md に書く（`- 名札 | @0.42,0.33` の形。kit/slides の名札にそのまま貼れる）。--anchors の点も一緒に書く。
// 出力：<名前>.png（背景なし、既定は 2 倍の解像度、余白を詰める）／<名前>.anchors.json（点の位置と、部品の外形 boxes。絵の幅と高さに対する 0〜1）／<名前>.credits.txt（出典があれば）
// ページの側に window.__illust(opts) と window.__anchors(names) の口が要る（scene3d にある）。
import { createRequire } from "node:module"; import { writeFileSync, unlinkSync, readFile, existsSync } from "node:fs"; import { join, dirname, basename, resolve } from "node:path"; import http from "node:http"; import { spawnSync } from "node:child_process";
const PY = process.env.PYTHON || (["python3", "python"].find(c => spawnSync(c, ["-c", "import PIL"], { encoding: "utf8" }).status === 0) ?? "python3");   // Windows の python3 は空の入口のことがあるので、PIL が読める方を使う
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
const page = a.find(x => x.endsWith(".html")), out = opt("--out"); if (!page || !out) { console.error("usage: node illust.mjs page.html --out name [--set json] [--anchors a,b] [--size WxH]"); process.exit(2); }
const asv = a.includes("--anchors-uv"), wantW = +(opt("--width") || 0), maxMP = +(opt("--max-mp") || 90), crop = (opt("--crop") || "0,0,1,1").split(",").map(Number), set = JSON.parse(opt("--set") || "{}"), names = (opt("--anchors") || "").split(",").filter(Boolean), [W, H] = (opt("--size") || "1400x1000").split("x").map(Number), pad = +(opt("--pad") || 16);
const root = dirname(resolve(page));
const srv = http.createServer((q, r) => readFile(join(root, decodeURIComponent(q.url.split("?")[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": q.url.endsWith(".html") ? "text/html; charset=utf-8" : /\.m?js$/.test(q.url.split("?")[0]) ? "text/javascript" : q.url.endsWith(".json") ? "application/json" : "application/octet-stream" }); r.end(d); }));
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errs = [], url = `http://localhost:${srv.address().port}/${basename(page)}`;
const openPage = async dsf => { const q = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf }); q.on("pageerror", e => errs.push(e.message)); await q.goto(url);
  await q.waitForFunction(() => typeof window.__illust === "function" && (window.__ready === undefined || window.__ready === true), null, { timeout: 60000 }); return q; };
let scale = +(opt("--scale") || process.env.DSF || 2), p = await openPage(1);
const lim = await p.evaluate(() => typeof window.__limits === "function" ? window.__limits() : null);   /* scene3d は倍率をページの内で変えられる（dpr）。ほかのページは dsf で開き直す */
if (wantW && !lim) scale = Math.max(1, Math.ceil(wantW / W));
const clampScale = sc => { const ceil = Math.floor(lim.max / Math.max(lim.w, lim.h)), mp = Math.floor(Math.sqrt(maxMP * 1e6 / (lim.w * lim.h))), ns = Math.max(1, Math.min(sc, ceil, mp));
  if (ns < sc) console.error(`警告：倍率 ${sc}（キャンバスの幅 ${Math.round(lim.w * sc)}px）は WebGL のバッファの上限（${lim.max}px）か総画素の上限（${maxMP} メガ画素）を超えるので、${ns}（${Math.round(lim.w * ns)}px）に下げた。もっと大きい絵が要るときは --size を小さくして、余白を詰めた絵の割合を上げる。`); return ns; };
if (lim) { scale = clampScale(scale); set.dpr = scale; }
else { await p.close(); p = await openPage(scale); }
let r = await p.evaluate(o => window.__illust(o), set); await p.waitForTimeout(400);
if (wantW && lim) {   /* --width は、余白を詰めて切り出したあとの絵の幅。試しに撮って外形の幅を測り、足りなければ倍率を上げて撮り直す */
  const tmp = out + ".trial.png"; writeFileSync(tmp, Buffer.from((await p.evaluate(sel => document.querySelector(sel).toDataURL("image/png"), r.shoot)).split(",")[1], "base64"));
  const m = spawnSync(PY, ["-c", "import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');b=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox() or (0,0,im.width,im.height);c=[float(v) for v in sys.argv[2].split(',')];print((b[2]-b[0]+2*int(sys.argv[3]))*(c[2]-c[0]))", tmp, crop.join(","), String(pad * scale)], { encoding: "utf8" }); try { unlinkSync(tmp); } catch (e) {}
  const bw = +m.stdout; if (bw > 0 && bw < wantW) { const ns = clampScale(Math.ceil(scale * wantW / bw)); if (ns > scale) { scale = ns; set.dpr = ns; r = await p.evaluate(o => window.__illust(o), set); await p.waitForTimeout(400); } } }
/* 絵は canvas の画素をそのまま取る（背景が透ける）。canvas でない口は要素を撮る */
const shot = await p.evaluate(sel => { const c = document.querySelector(sel); if (c && c.toDataURL) { const r = c.getBoundingClientRect(); return { url: c.toDataURL("image/png"), k: c.width / r.width }; } return null; }, r.shoot);
let k = scale;
if (shot) { writeFileSync(out + ".png", Buffer.from(shot.url.split(",")[1], "base64")); k = shot.k; }
else { await (await p.$(r.shoot)).screenshot({ path: out + ".png", omitBackground: true }); }
const pts = names.length ? await p.evaluate(n => window.__anchors(n), names) : [], lps = asv && lim ? await p.evaluate(() => window.__labelPoints()) : [];
const boxes = await p.evaluate(() => (window.__boxes ? window.__boxes() : []));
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
const c = spawnSync(PY, ["-c", py, out + ".png", String(pad * k), crop.join(",")], { encoding: "utf8" }); if (c.status) { console.error(c.stderr); process.exit(1); }
const [cx, cy, cw, ch] = JSON.parse(c.stdout);
const anchors = { size: [cw / k, ch / k], pts: Object.fromEntries(pts.map(q => [q.name, [+((q.x * k - cx) / cw).toFixed(4), +((q.y * k - cy) / ch).toFixed(4)]])) };
if (boxes.length) {   /* 部品の外形（0〜1、絵の外は切る）。corefig が名札を物から離して置くのに使う */
  const cl = v => +Math.min(1, Math.max(0, v)).toFixed(4);
  anchors.boxes = Object.fromEntries(boxes.map(q => [q.name, [cl((q.x0 * k - cx) / cw), cl((q.y0 * k - cy) / ch), cl((q.x1 * k - cx) / cw), cl((q.y1 * k - cy) / ch)]]).filter(([, b]) => b[2] > b[0] && b[3] > b[1]));
}
const uv = q => [+((q.x * k - cx) / cw).toFixed(3), +((q.y * k - cy) / ch).toFixed(3)];
if (asv) { const rows = [...lps.map(q => [q.label, uv(q)]), ...pts.map(q => [q.name, uv(q)])].filter(([, [u, v]]) => u >= 0 && u <= 1 && v >= 0 && v <= 1);
  writeFileSync(out + ".uv.md", rows.map(([n, [u, v]]) => `- ${n} | @${u},${v}`).join("\n") + "\n"); anchors.labels = Object.fromEntries(lps.map(q => [q.label, uv(q)])); }
writeFileSync(out + ".anchors.json", JSON.stringify(anchors, null, 1));
if (credits.length) writeFileSync(out + ".credits.txt", credits.join("\n") + "\n");
console.log(`${out}.png ${cw}×${ch}px（倍率 ${scale}）・ 点 ${pts.length} 個${asv ? " ・ " + out + ".uv.md" : ""}${credits.length ? " ・ 出典あり" : ""}${errs.length ? " ・ ページの誤り: " + errs.join(" / ") : ""}`);
