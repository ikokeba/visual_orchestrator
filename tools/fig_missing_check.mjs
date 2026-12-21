#!/usr/bin/env node
/**
 * fig_missing_check.mjs — スライドの HTML を jsdom で描き、図の定義が見つからない所（「図「mark」がありません」などの代わりの文字）を数える。
 *   npm install --no-save jsdom@24
 *   node tools/fig_missing_check.mjs page.html
 * 2026-12-21：試しのページで番号の丸（mark）の定義が入らず、代わりの文字が 6 か所出た。実物のブラウザの check.mjs も同じものを数える。
 * 終了コード：0 無い／1 ある／4 jsdom が無い。
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const req = createRequire(path.join(process.cwd(), "x.js"));
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = req("jsdom")); } catch (e) { console.warn("図の欠けの検査を回せなかった（jsdom が無い）"); process.exit(4); }
const file = process.argv[2]; if (!file) { console.error("usage: node tools/fig_missing_check.mjs page.html"); process.exit(2); }
const vc = new VirtualConsole();
const dom = new JSDOM(readFileSync(file, "utf8"), { runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc, url: "http://localhost/",
  beforeParse(w) { w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; w.Element.prototype.scrollIntoView = function () {}; w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })); } });
await new Promise((r) => setTimeout(r, 300));
const w = dom.window, VK = w.VK, D = VK.app.deck; let n = 0;
D.slides.forEach((s, i) => {
  const el = VK.renderSlide(s, D, { mode: "show", page: i + 1 });
  const miss = [...el.querySelectorAll(".phbox")].map((x) => x.textContent.trim()).filter((t) => /がありません|描けません/.test(t));
  if (miss.length) { n += miss.length; console.log(`  ${i + 1} 枚目：代わりの文字 ${miss.length}（${[...new Set(miss)].join("・")}）`); }
});
/* 点に留めた要素（pin）：描いた後、留めた点を中心に置かれているか（点が見つからないと元の位置のまま＝ずれる） */
let pins = 0, pinBad = 0;
D.slides.forEach((s, i) => { s.els.filter((e) => e.pin).forEach((e) => { pins++; const c = VK.point(s, e.pin); const n = VK.norm(e);
  if (!c || c[3] || Math.abs(n.x + n.w / 2 - c[0]) > 1.5 || Math.abs(n.y + n.h / 2 - c[1]) > 1.5) { pinBad++; console.log(`  ${i + 1} 枚目：点に留めた要素が点に無い（${e.pin}）`); } }); });
if (pins) console.log(`点に留めた要素：${pins} 個・ずれ ${pinBad} 個`); n += pinBad;
console.log(`図の欠けの検査：${D.slides.length} 枚・代わりの文字 ${n} か所${n ? "（図の定義の js を build.py の --figs で渡す）" : ""}`);
process.exit(n ? 1 : 0);
