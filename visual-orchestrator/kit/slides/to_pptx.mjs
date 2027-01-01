#!/usr/bin/env node
// to_pptx.mjs — スライドの HTML を開いて、画面の「PPTX で保存」と同じ処理で .pptx を作る。
//   node to_pptx.mjs slides.html [--out slides.pptx] [--dark]
// 書き出しの中身は pptx_export.js。書き出し機能の無い古い HTML には、ここから読み込ませる。
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { fileURLToPath } from "node:url";
import { browser, stand } from "./open_page.mjs";   // Chromium が無ければ nobrowser.mjs の代役で開く（文字・表・線・グラフは同じ部品になる）
const K = path.dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2); const opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
if (!a[0]) { console.error("usage: node to_pptx.mjs slides.html [--out slides.pptx] [--dark]"); process.exit(2); }
const file = path.resolve(a[0]), root = path.dirname(file), out = path.resolve(opt("--out") || file.replace(/\.html?$/i, "") + ".pptx");

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
let html = fs.readFileSync(file, "utf8");
if (!/^<!doctype/i.test(html)) html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"></head><body>' + html + "</body></html>";
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (u === "/.pptx.html") { r.writeHead(200, { "content-type": MIME[".html"] }); return r.end(html); }
  fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[path.extname(u)] || "application/octet-stream" }); r.end(d); });
}).listen(0);

const { b, why } = await browser(), dark = a.includes("--dark");
const p = b ? await b.newPage({ viewport: { width: 1280, height: 780 }, colorScheme: dark ? "dark" : "light", reducedMotion: "reduce" }) : await stand(file, { dark }, why);
if (b) { await p.goto(`http://localhost:${srv.address().port}/.pptx.html`, { waitUntil: "load" });
  await p.waitForFunction(() => window.VK && VK.app && VK.app.deck, null, { timeout: 30000 }); }
if (!(await p.evaluate(() => !!VK.pptx))) for (const f of ["vendor/pptxgen.bundle.js", "pptx_export.js", "chart.js", "chart_pptx.js"]) { const c = fs.readFileSync(path.join(K, f), "utf8"); if (b) await p.addScriptTag({ content: c }); else p.script(c); }
const r = await p.evaluate(async () => {
  const { blob, warnings, counts } = await VK.pptx(VK.app.deck);
  const data = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.readAsDataURL(blob); });
  return { data, warnings, counts, n: VK.app.deck.slides.length };
});
if (!b) p.notes().forEach((m) => console.log("参考: " + m));
await (b || p).close(); srv.close();
fs.writeFileSync(out, Buffer.from(r.data, "base64"));
r.warnings.forEach((w) => console.log("注意: " + w));
const c = r.counts;
console.log(`${out} ・ スライド ${r.n} 枚 ・ 直せる部品：文字 ${c.text}・表 ${c.table}・線 ${c.line + (c.link || 0)}・図形 ${c.shape}・グラフ ${c.chart || 0} ／ 画像 ${c.picture}`);
if (!b) process.exit(0);
