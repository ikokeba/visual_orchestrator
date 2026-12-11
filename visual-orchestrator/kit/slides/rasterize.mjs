#!/usr/bin/env node
// rasterize.mjs — 組んだスライドの HTML を描き、PPTX を組むための情報を書き出す（to_pptx.py が呼ぶ）。
//   node rasterize.mjs slides.html --out <作業フォルダ> [--dark]
// 出すもの：<作業フォルダ>/layout.json（要素の位置・字の大きさ・色。1280×720 の px）と、図・3D の静止画などの PNG（3 倍の解像度）。
// 段階表示は全部を出した状態で読む。動きは「動きを減らす設定」で最後の姿にする。
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import http from "node:http";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const a = process.argv.slice(2); const opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
if (!a[0] || !opt("--out")) { console.error("usage: node rasterize.mjs slides.html --out <dir> [--dark]"); process.exit(2); }
const file = path.resolve(a[0]), out = path.resolve(opt("--out")), root = path.dirname(file);
fs.mkdirSync(out, { recursive: true });

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
let html = fs.readFileSync(file, "utf8");
if (!/^<!doctype/i.test(html)) html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"></head><body>' + html + "</body></html>";
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (u === "/.pptx.html") { r.writeHead(200, { "content-type": MIME[".html"] }); return r.end(html); }
  fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[path.extname(u)] || "application/octet-stream" }); r.end(d); });
}).listen(0);

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 3, colorScheme: a.includes("--dark") ? "dark" : "light", reducedMotion: "reduce" });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(`http://localhost:${srv.address().port}/.pptx.html`, { waitUntil: "load" });
await p.waitForFunction(() => window.VK && VK.app && VK.app.deck, null, { timeout: 30000 });
await p.evaluate(() => document.fonts.ready);
const deck = await p.evaluate(() => ({ title: VK.app.deck.title || "", count: VK.app.deck.slides.length }));

/* 画面の道具を消して、スライドだけを左上に描く */
await p.evaluate(() => {
  document.body.replaceChildren();
  for (const e of [document.documentElement, document.body]) e.style.cssText = "margin:0;padding:0;background:transparent";
  const s = document.createElement("style"); s.textContent = "#vk-px{position:fixed;left:0;top:0}"; document.head.append(s);
  const box = document.createElement("div"); box.id = "vk-px"; document.body.append(box);
});

const slides = [];
for (let i = 0; i < deck.count; i++) {
  const info = await p.evaluate(async (i) => {
    const D = VK.app.deck, s = D.slides[i], box = document.getElementById("vk-px");
    const root = VK.renderSlide(s, D, { mode: "print", page: i + 1 }); box.replaceChildren(root); VK.fit(root);
    await Promise.all([...root.querySelectorAll("img")].map((m) => m.decode().catch(() => {})));
    const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true });
    const rgb = (c) => { if (!c || c === "transparent") return null; cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return d[3] < 8 ? null : { hex: [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join(""), a: +(d[3] / 255).toFixed(3) }; };
    const rect = (n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const textStyle = (n) => { const c = getComputedStyle(n); return { size: parseFloat(c.fontSize), color: rgb(c.color), bold: +c.fontWeight >= 600, lh: parseFloat(c.lineHeight) || parseFloat(c.fontSize) * 1.55 }; };
    const items = []; let k = 0;
    for (const n of root.children) {
      const id = `s${i + 1}-${k++}`; n.dataset.px = id;
      if (n.classList.contains("deco")) {
        const c = getComputedStyle(n), fill = rgb(c.backgroundColor);
        if (fill) items.push({ kind: "rect", ...rect(n), fill });
        /* 下の帯：会の名前と、中に入れ子の出典表記（小さい字）を別々の文字にする */
        for (const sp of n.querySelectorAll("span")) {
          const node = [...sp.childNodes].find((c) => c.nodeType === 3 && c.textContent.trim()); if (!node) continue;
          const range = document.createRange(); range.selectNodeContents(node); const r = rect(range);
          items.push({ kind: "text", ...r, valign: "middle", align: sp === n.lastElementChild ? "right" : "left", pad: 0, nowrap: true, lines: [{ text: node.textContent.trim(), ...textStyle(sp), lh: textStyle(sp).size * 1.2 }] });
        }
        continue;
      }
      const e = VK.norm(s.els.find((x) => x.id === n.dataset.id) || {});
      const base = { x: e.x, y: e.y, w: e.w, h: e.h, rot: e.rot || 0 };
      if (e.type === "box") {
        const shape = n.querySelector(".shape"), tx = n.querySelector(".tx");
        if (shape) { const c = getComputedStyle(shape); items.push({ kind: "shape", ...base, shape: e.shape, radius: e.radius || 12, fill: rgb(c.backgroundColor), stroke: parseFloat(c.borderTopWidth) > 0 ? rgb(c.borderTopColor) : null, sw: parseFloat(c.borderTopWidth) }); }
        if (tx && e.text) {
          const lines = [...tx.querySelectorAll(".ln")].map((l) => ({ text: l.textContent.replace(/​/g, ""), sub: l.classList.contains("sub"), bullet: tx.classList.contains("list") && !l.classList.contains("blank"), gap: parseFloat(getComputedStyle(l).marginBottom) || 0, ...textStyle(l) }));
          items.push({ kind: "text", ...base, align: e.align, valign: e.valign, pad: parseFloat(getComputedStyle(tx).paddingLeft) || 0, bulletColor: rgb(getComputedStyle(n).getPropertyValue("--c-acc").trim()), lines });
        }
      } else if (e.type === "line") {
        const l = n.querySelector("line"); items.push({ kind: "line", ...base, stroke: rgb(getComputedStyle(l).stroke), sw: e.sw, arrow: e.arrow, dash: !!e.dash });
      } else if (e.type === "table") {
        const tb = n.querySelector("table"), trs = [...tb.querySelectorAll("tr")];
        items.push({ kind: "table", ...base, cols: [...(trs[0] ? trs[0].children : [])].map((td) => td.getBoundingClientRect().width),
          rows: trs.map((tr) => ({ h: tr.getBoundingClientRect().height, cells: [...tr.children].map((td) => { const c = getComputedStyle(td); return { text: td.textContent, ...textStyle(td), padX: parseFloat(c.paddingLeft), padY: parseFloat(c.paddingTop), border: rgb(c.borderBottomColor), bw: parseFloat(c.borderBottomWidth) }; }) })) });
      } else if (e.type === "image") {
        const img = n.querySelector("img"), data = img.getAttribute("src") || "";
        if (/^data:image\/(png|jpe?g);base64,/.test(data) && img.naturalWidth) items.push({ kind: "image", ...base, data, nw: img.naturalWidth, nh: img.naturalHeight, fit: e.fit || "contain", alt: e.alt || "" });
        else items.push({ kind: "shot", id, alt: e.alt || "画像" });
      } else if (e.type === "fig" || e.type === "link") items.push({ kind: "shot", id, alt: e.alt || (e.type === "fig" ? `図：${e.name}` : "結ぶ線") });
      else if (e.type === "embed") items.push({ kind: "shot", id, alt: e.title || "3D・動く図", embed: true, hasPoster: !!e.poster });
    }
    const cs = getComputedStyle(root);
    return { items, bg: rgb(cs.backgroundColor) || { hex: "ffffff", a: 1 }, bgImage: cs.backgroundImage !== "none", notes: s.notes || "" };
  }, i);

  /* 絵にする要素は、ほかを隠して背景を透かして撮る（重なった文字が絵に焼き付かないように） */
  for (const it of info.items.filter((x) => x.kind === "shot")) {
    const clip = await p.evaluate((id) => {
      const root = document.querySelector("#vk-px .vk-s"); root.style.background = "transparent";
      for (const n of root.children) n.style.visibility = n.dataset.px === id ? "visible" : "hidden";
      const n = root.querySelector(`[data-px="${id}"]`); let r = n.getBoundingClientRect(), x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
      for (const c of n.querySelectorAll("svg *")) { const q = c.getBoundingClientRect(); if (!q.width && !q.height) continue; x1 = Math.min(x1, q.left); y1 = Math.min(y1, q.top); x2 = Math.max(x2, q.right); y2 = Math.max(y2, q.bottom); }
      x1 = Math.max(0, Math.floor(x1 - 2)); y1 = Math.max(0, Math.floor(y1 - 2)); x2 = Math.min(1280, Math.ceil(x2 + 2)); y2 = Math.min(720, Math.ceil(y2 + 2));
      return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
    }, it.id);
    if (clip.width <= 0 || clip.height <= 0) { it.kind = "none"; continue; }
    await p.screenshot({ path: path.join(out, `${it.id}.png`), clip, omitBackground: true });
    Object.assign(it, { file: `${it.id}.png`, x: clip.x, y: clip.y, w: clip.width, h: clip.height });
  }
  /* 背景に模様があるトーン（設計図など）は、背景だけを 1 枚の絵にする */
  if (info.bgImage) {
    await p.evaluate(() => { const root = document.querySelector("#vk-px .vk-s"); root.style.background = ""; for (const n of root.children) n.style.visibility = "hidden"; });
    info.bgFile = `s${i + 1}-bg.png`; await p.screenshot({ path: path.join(out, info.bgFile) });
  }
  slides.push(info);
}
await b.close(); srv.close();
fs.writeFileSync(path.join(out, "layout.json"), JSON.stringify({ title: deck.title, slides }));
if (errs.length) console.log("注意: スクリプトの誤り " + errs.slice(0, 3).join(" ／ "));
console.log(`rasterize：${slides.length} 枚を読み取った`);
