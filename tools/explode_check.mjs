#!/usr/bin/env node
/* explode_check.mjs — explode.js（図を箱・線・文字に分ける）の検査。リポジトリの外の道具（スキルの zip には入らない）。
 *   node tools/explode_check.mjs [図の名前 …] [--out=フォルダ] [DBG=1 で部品の枠も描く]
 * 登録した全部の図（labels があれば key と all の 2 通り）を分け、部品が図の枠の中にあり大きさがあるかを確かめる。
 * 元の図と、分けた部品だけで描き直した図を同じ大きさの SVG で書く。重ねて比べるのは tools/explode_diff.py（cairosvg・Pillow）。 */
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
const DBG=!!process.env.DBG;
import { fileURLToPath } from "node:url";
const K = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "visual-orchestrator", "kit", "slides");
const OUT = path.resolve(process.argv.find(a => a.startsWith("--out="))?.slice(6) || "explode-check");
fs.mkdirSync(OUT, { recursive: true });
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext("window.VK={figs:{},layouts:{}};VK.col=t=>(!t||t==='none')?'transparent':(t[0]==='#'?t:'var(--c-'+t+')');", ctx);
for (const f of ["../biosig.js", "figs_biosig.js", "../glyphs.js", "figs_glyphs.js", "figs_patterns.js", "explode.js"]) vm.runInContext(fs.readFileSync(path.join(K, f), "utf8"), ctx);
const VK = ctx.VK;
const SIZES = { title: 56, h: 36, lead: 30, body: 26, small: 20, note: 16, mini: 14, tiny: 12 };
const nost=x=>x.replace(/width:100%;height:100%;?/g,"");
const col = t => (!t || t === "none") ? "none" : (t[0] === "#" ? t : "var(--c-" + t + ")");
function partsSVG(els) {
  const pt = ref => { const [id, uv] = String(ref).split(/\.(.+)/); const b = els.find(x => x.id === id); if (!b) return null; const [u, v] = (uv || "0.5,0.5").split(",").map(Number); return [b.x + u * b.w, b.y + v * b.h]; };
  return els.map(e => {
    if (e.type === "link") { const a = pt(e.from), b = pt(e.to); if (!a || !b) return ""; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col(e.stroke)}" stroke-width="${e.sw}"${e.dash ? ' stroke-dasharray="6 4"' : ''}/>${e.arrow !== 'none' ? `<circle cx="${b[0]}" cy="${b[1]}" r="${e.sw * 2}" fill="${col(e.stroke)}"/>` : ''}`; }
    if (e.type === "box") {
      let s = "";
      if (e.shape && e.shape !== "none") {
        const st = `fill="${col(e.fill)}" stroke="${col(e.stroke)}" stroke-width="${e.stroke && e.stroke !== 'none' ? e.sw : 0}"`;
        s += e.shape === "ellipse" ? `<ellipse cx="${e.x + e.w / 2}" cy="${e.y + e.h / 2}" rx="${e.w / 2}" ry="${e.h / 2}" ${st}/>` : `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.shape === 'round' ? e.radius || 12 : 0}" ${st}/>`;
      }
      if (e.text) { const px = SIZES[e.size] || 20; const ls = e.text.split("\n"); const lh = px * 1.55; const x = e.align === "center" ? e.x + e.w / 2 : e.align === "right" ? e.x + e.w : e.x; const a = e.align === "center" ? "middle" : e.align === "right" ? "end" : "start";
        const y0 = e.y + e.h / 2 - (ls.length - 1) * lh / 2;
        ls.forEach((l, i) => s += `<text x="${x}" y="${y0 + i * lh}" font-size="${px}" font-weight="${e.bold ? 700 : 400}" text-anchor="${a}" dominant-baseline="middle" fill="${col(e.color)}">${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`); }
      if(DBG) s += `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="none" stroke="#f0f" stroke-width="0.6" stroke-dasharray="2 2"/>`;
      return s;
    }
    if (e.type === "line") { const cx = e.x + e.w / 2, cy = e.y + e.h / 2; return `<g transform="rotate(${e.rot || 0} ${cx} ${cy})"><line x1="${e.x}" y1="${cy}" x2="${e.x + e.w}" y2="${cy}" stroke="${col(e.stroke)}" stroke-width="${e.sw}"${e.dash ? ' stroke-dasharray="6 4"' : ''}/>${e.arrow !== 'none' ? `<circle cx="${e.x + e.w}" cy="${cy}" r="${e.sw * 2}" fill="${col(e.stroke)}"/>` : ''}</g>`; }
    if (e.type === "fig") { const svg = nost(VK.figSVG(e)).replace("<svg ", `<svg x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" `); return svg + (DBG?`<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="none" stroke="#0a0" stroke-width="0.8" stroke-dasharray="3 2"/>`:""); }
    return "";
  }).join("");
}
/* 中身を外から渡す図（既定は空）には、確かめ用の中身を渡す。svgraw は拡大図（corefig の zoom）の SVG を入れる器 */
const SAMPLE = { svgraw: { svg: '<svg viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="20" width="160" height="90" rx="8" fill="#eef2f7" stroke="#1f4e8c"/><text x="100" y="70" text-anchor="middle" font-size="20">前</text><rect x="220" y="20" width="160" height="90" rx="8" fill="#fbeadf" stroke="#c8571b"/><text x="300" y="70" text-anchor="middle" font-size="20">後</text><line x1="180" y1="65" x2="220" y2="65" stroke="#18212d" stroke-width="2"/></svg>' } };
const names = process.argv.slice(2).filter(a=>!a.startsWith("--")).length ? process.argv.slice(2).filter(a=>!a.startsWith("--")) : Object.keys(VK.figs).filter(n => !n.startsWith("_") && !["mark", "num", "frame", "leader"].includes(n));
const rep = []; let bad = 0;
for (const n of names) {
  for (const labels of ["key", "all"]) {
    const f = VK.figs[n]; const e = { id: "e0", type: "fig", name: n, params: Object.assign({ labels }, SAMPLE[n] || {}), x: 20, y: 20, w: 680, h: Math.round(680 * f.h / f.w), step: 0 };
    if (labels === "all" && !("labels" in (f.params || {}))) continue;
    const orig = nost(VK.figSVG(e)).replace("<svg ", `<svg x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" `);
    const r = VK.explode(e, VK.figSVG(e));
    const W = 720, H = e.h + 40;
    fs.writeFileSync(`${OUT}/${n}_${labels}_a.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${orig}</svg>`);
    fs.writeFileSync(`${OUT}/${n}_${labels}_b.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${partsSVG(r.els)}</svg>`);
    const bb = p => { if (!p.rot) return [p.x, p.y, p.x + p.w, p.y + p.h]; const r = p.rot * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)), cx = p.x + p.w / 2, cy = p.y + p.h / 2, hw = (p.w * c + (p.type === "line" ? 0 : p.h * s)) / 2, hh = (p.w * s + (p.type === "line" ? 0 : p.h * c)) / 2; return [cx - hw, cy - hh, cx + hw, cy + hh]; };
    const outside = r.els.filter(p => p.type !== "link").filter(p => { const [x1, y1, x2, y2] = bb(p); return x1 < e.x - 12 || y1 < e.y - 12 || x2 > e.x + e.w + 12 || y2 > e.y + e.h + 12 || !(p.w > 0) || !(p.h > 0); });
    outside.forEach(p => console.error(`  ${n} ${labels}: ${p.type} ${p.text ? "「" + p.text + "」" : ""} ${bb(p).map(Math.round)} 枠 ${[e.x, e.y, e.x + e.w, e.y + e.h]}`));
    const loose = r.els.filter(p => p.type === "link" && [p.from, p.to].some(t => !r.els.some(x => x.id === String(t).split(".")[0])));
    if (loose.length) console.error(`  ${n} ${labels}: 端の無い結ぶ線 ${loose.length}`);
    if (!r.els.length || outside.length || loose.length) bad++;
    rep.push(`${n} ${labels}: 箱 ${r.counts.box}・線 ${r.counts.line}・結ぶ線 ${r.counts.link}・文字 ${r.counts.text}・線画 ${r.counts.blob}` + (outside.length ? `  ！枠の外・大きさ 0：${outside.length} 個` : "") + (r.why ? "  " + r.why : ""));
  }
}
fs.writeFileSync(path.join(OUT, "report.txt"), rep.join("\n")); console.log(rep.join("\n"));
console.log(`${rep.length} 通り・問題 ${bad} 件。元の図（_a.svg）と分けた部品（_b.svg）を ${OUT} に書いた。重ねて比べるのは explode_diff.py`);
if (bad) process.exit(1);
