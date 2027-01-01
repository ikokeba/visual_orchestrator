#!/usr/bin/env node
// figcheck.mjs — 資料（handbook など）の HTML の図（SVG）を、ブラウザなしで 1 枚ずつ PNG にし、文字の重なり・はみ出し・小さすぎる字・線のかかった字を数える。
//   node figcheck.mjs page.html [--out figcheck] [--dark] [--width 960]   （--width：図が表示される幅。小さすぎる字の計算に使う）
// 使うとき：verify.js（motion-visual-handbook、Chromium が要る）を回せない環境。部品は slides/nobrowser.mjs と同じ（足りなければ入れ方を出す）。
// 確かめないもの：ページの配置、スマホの幅、canvas・iframe・動き。仕上げの前に実物のブラウザで 1 回見る。
// 終了コード：0 問題なし／1 指摘あり／4 部品が無い。
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { openPage, missing, HOW } from "./slides/nobrowser.mjs";
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
if (!a[0]) { console.error("usage: node figcheck.mjs page.html [--out figcheck] [--dark] [--width 960]"); process.exit(2); }
if (missing().length) { console.error("要る部品が無い：" + missing().join("・") + "\n   入れ方：" + HOW); process.exit(4); }
const file = path.resolve(a[0]), out = path.resolve(opt("--out", path.join(path.dirname(file), "figcheck"))), width = +opt("--width", 960); fs.mkdirSync(out, { recursive: true });
/* marked など、手元にある CDN の部品だけ差し替えて開く */
const reqs = [createRequire(import.meta.url), createRequire(path.join(process.cwd(), "x.js"))]; let html = fs.readFileSync(file, "utf8"), src = file; const lost = [];
html = html.replace(/<script[^>]*\ssrc="(https?:\/\/[^"]+)"[^>]*>\s*<\/script>/g, (m, u) => { if (/marked/.test(u)) for (const r of reqs) { try { const d = path.dirname(r.resolve("marked/package.json")), f = [path.join(d, "marked.min.js"), path.join(d, "lib/marked.umd.js")].find((x) => fs.existsSync(x)); if (f) return "<script>" + fs.readFileSync(f, "utf8").replace(/<\/script/gi, "<\\/script") + "</script>"; } catch (e) { /* 次へ */ } } lost.push(u.split("/").slice(-1)[0]); return ""; });
src = path.join(path.dirname(file), `.figcheck-${process.pid}.html`); fs.writeFileSync(src, html); let p; try { p = await openPage(src, { dark: a.includes("--dark"), any: true }); } finally { fs.unlinkSync(src); }
const shown = (n) => { for (let e = n; e && e.nodeType === 1; e = e.parentElement) if (p.window.getComputedStyle(e).getPropertyValue("display") === "none") return false; return true; };   // スマホ用など、いまの幅で隠れている図は見ない
/* 線や枠が文字にかかる所：文字を外して描き、文字の場所に、地の色と違う細い物が残るかを数える。白い縁取り（paint-order・太い stroke）のある字と、下に地の札がある字は数えない */
const { loadImage, createCanvas } = (() => { for (const r of reqs) try { return r("@napi-rs/canvas"); } catch (e) { /* 次へ */ } return {}; })();
async function crossed(s, T) {
  if (!loadImage) return []; const ts = [...s.querySelectorAll("text")], cs = (n, k) => p.window.getComputedStyle(n).getPropertyValue(k) || n.getAttribute(k) || "", halo = new Set(ts.filter((n) => /stroke/.test(cs(n, "paint-order")) || (!["", "none"].includes(cs(n, "stroke")) && parseFloat(cs(n, "stroke-width")) >= 2)).map((n) => n.textContent.replace(/\s+/g, "")));
  const spot = ts.map((n) => [n, n.parentNode, n.nextSibling]); spot.forEach(([n]) => n.remove()); let im; try { im = await loadImage(p.fig(s).png); } catch (e) { return []; } finally { spot.reverse().forEach(([n, q, nx]) => q.insertBefore(n, nx)); }
  const c = createCanvas(im.width, im.height), g = c.getContext("2d"); g.drawImage(im, 0, 0); const k = im.width / T.W, out = [];
  for (const t of T.list) { if (halo.has(t.s.replace(/\s+/g, ""))) continue; const h = t.b - t.t, x = Math.round((t.l + 1) * k), y = Math.round((t.t + h * .2) * k), w = Math.round((t.r - t.l - 2) * k), q = Math.round(h * .6 * k); if (w < 4 || q < 4 || x < 0 || y < 0 || x + w > im.width || y + q > im.height) continue;
    const D = g.getImageData(x, y, w, q).data, n = w * q, L = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) L[i * 3 + j] = D[i * 4 + j]; const med = [0, 1, 2].map((j) => { const v = []; for (let i = 0; i < n; i += 3) v.push(L[i * 3 + j]); return v.sort((a, b) => a - b)[v.length >> 1]; });
    let m = 0; for (let i = 0; i < n; i++) if (Math.hypot(L[i * 3] - med[0], L[i * 3 + 1] - med[1], L[i * 3 + 2] - med[2]) > 60) m++; if (m / n > .004) out.push(t); }
  return out; }
const d = p.window.document, svgs = [...d.querySelectorAll("svg")].filter((s) => !s.parentElement.closest("svg") && s.querySelector("path,rect,line,circle,polyline,polygon,text") && (s.querySelectorAll("*").length > 6 || s.closest("figure")) && shown(s)); let bad = 0; const cells = [];
for (const [i, s] of svgs.entries()) { const fig = s.closest("figure"), name = (((fig && (fig.querySelector(".viz-title,figcaption") || {}).textContent) || s.getAttribute("aria-label") || "").trim() || "図").slice(0, 40); const T = p.texts(s), msg = [];
  const over = []; for (let k = 0; k < T.list.length; k++) for (let j = k + 1; j < T.list.length; j++) { const A = T.list[k], B = T.list[j], w = Math.min(A.r, B.r) - Math.max(A.l, B.l), h = Math.min(A.b, B.b) - Math.max(A.t, B.t); if (w > 2 && h > 2 && w * h > .25 * Math.min((A.r - A.l) * (A.b - A.t), (B.r - B.l) * (B.b - B.t))) over.push(`「${A.s.slice(0, 12)}」と「${B.s.slice(0, 12)}」`); }
  const cut = T.list.filter((t) => t.l < -3 || t.r > T.W + 3 || t.t < -3 || t.b > T.H + 3), k = Math.min(1, width / T.W), small = T.list.filter((t) => t.size * k < 9.95);
  if (over.length) msg.push(`文字の重なり ${over.length} 組：${over.slice(0, 3).join("、")}`); if (cut.length) msg.push(`図の外に出る文字 ${cut.length} 個：${cut.slice(0, 3).map((t) => "「" + t.s.slice(0, 12) + "」").join("、")}`); if (small.length) msg.push(`幅 ${width}px で 10px 未満の文字 ${small.length}/${T.list.length} 個（最小 ${Math.min(...small.map((t) => t.size * k)).toFixed(1)}px）`);
  const line = await crossed(s, T); if (line.length) msg.push(`線や枠が文字にかかる ${line.length} か所：${line.slice(0, 4).map((t) => "「" + t.s.slice(0, 12) + "」").join("、")}（文字を離すか、字に地の色の縁取りを付ける）`);
  const f = `fig-${String(i + 1).padStart(2, "0")}.png`; try { const im = p.fig(s); fs.writeFileSync(path.join(out, f), im.png); cells.push(`<figure style="background:${im.bg}"><img src="${f}"><figcaption>${i + 1}. ${name.replace(/</g, "&lt;")}</figcaption></figure>`); } catch (e) { msg.push("描けない：" + e.message); }
  bad += msg.length; console.log(`${i + 1}. ${name}  ${msg.length ? "要確認  " + msg.join(" ／ ") : "問題なし"}`); }
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><html lang="ja"><meta charset="utf-8"><title>図の一覧</title><style>body{font-family:sans-serif;display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:12px}figure{margin:0;border:1px solid #ccc;padding:8px}img{width:100%}</style>${cells.join("")}</html>`);
p.errors.slice(0, 5).forEach((e) => console.log("  [参考] ページの誤り：" + e.slice(0, 160))); if (lost.length) console.log("  [参考] 読み込まなかった外の部品：" + lost.join("・")); p.notes().forEach((m) => console.log("  [参考] " + m));
const n3 = d.querySelectorAll("canvas,iframe").length; console.log(`図 ${svgs.length} 枚・指摘 ${bad} 件 → ${out}${n3 ? `（canvas・iframe ${n3} 個は見ていない）` : ""}`); console.log("ページの配置・スマホの幅・動きは未確認。仕上げの前に実物のブラウザで 1 回見る"); process.exit(bad ? 1 : 0);
