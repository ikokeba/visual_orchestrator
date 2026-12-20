#!/usr/bin/env node
// explode.mjs — deck.json の図（fig）を、編集できる部品（箱・線・文字）に分ける（make.py の 2s）。中身は explode.js。
//   node explode.mjs deck.json [--figs 図.js …] [--all] [--dry]
// 分けるのは、種類（kind）が無く、本文域の 15% 以上を占め、結ぶ線（link）の端になっていない図。
// --all は大きさを問わない。--dry は数えるだけで書き換えない。分けた部品は grp に元の図の id を持つ。
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const K = path.dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
if (!a[0]) { console.error("usage: node explode.mjs deck.json [--figs 図.js …] [--all] [--dry]"); process.exit(2); }
const figs = []; { const i = a.indexOf("--figs"); if (i >= 0) for (let j = i + 1; j < a.length && !a[j].startsWith("--"); j++) figs.push(path.resolve(a[j])); }
const ctx = { console }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
const VKstub = "window.VK=window.VK||{};VK.figs=VK.figs||{};VK.layouts=VK.layouts||{};VK.col=t=>(!t||t==='none')?'transparent':(t[0]==='#'?t:'var(--c-'+t+')');";
vm.runInContext(VKstub, ctx);
for (const f of [path.join(K, "..", "biosig.js"), path.join(K, "figs_biosig.js"), path.join(K, "..", "glyphs.js"), path.join(K, "figs_glyphs.js"), path.join(K, "figs_patterns.js"), ...figs, path.join(K, "explode.js")]) {
  try { vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f }); } catch (e) { console.log("注意: 図の定義を読めません", path.basename(f), String(e.message).split("\n")[0]); }
}
const VK = ctx.VK, file = path.resolve(a[0]), deck = JSON.parse(fs.readFileSync(file, "utf8"));
const BODY = [64, 164, 1216, 648], bodyA = (BODY[2] - BODY[0]) * (BODY[3] - BODY[1]);
const clip = e => Math.max(0, Math.min(e.x + e.w, BODY[2]) - Math.max(e.x, BODY[0])) * Math.max(0, Math.min(e.y + e.h, BODY[3]) - Math.max(e.y, BODY[1]));
let n = 0;
deck.slides.forEach((s, i) => {
  const links = s.els.filter(e => e.type === "link");
  const out = [];
  for (const e of s.els) {
    if (!VK.explodable(e, links) || (!a.includes("--all") && !e.explode && clip(e) / bodyA < 0.15)) { out.push(e); continue; }   // explode:true（corefig の拡大図など）は大きさを問わず分ける
    let r; try { r = VK.explode(e, VK.figSVG(e)); } catch (err) { r = { els: [], why: err.message }; }
    if (!r.els.length) { console.log(`注意: ${i + 1} 枚目：図「${e.label || e.name}」を分けられません（${r.why}）`); out.push(e); continue; }
    const c = r.counts; n++;
    console.log(`${i + 1} 枚目：図「${e.label || e.name}」→ 箱 ${c.box}・線 ${c.line}・結ぶ線 ${c.link}・文字 ${c.text}・線画 ${c.blob}`);
    if (e.zoom) r.els.forEach(p => { p.zoom = true; });   // 拡大図の印は分けた部品にも残す（layoutcheck が見る）
    out.push(...r.els);
  }
  s.els = out;
});
if (!a.includes("--dry")) fs.writeFileSync(file, JSON.stringify(deck, null, 1));
console.log(`${path.basename(file)}: 図を部品に分けた ${n} 個` + (a.includes("--dry") ? "（--dry：書き換えていない）" : ""));
