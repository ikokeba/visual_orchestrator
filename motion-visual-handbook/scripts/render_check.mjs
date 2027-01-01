#!/usr/bin/env node
/**
 * render_check.mjs — 組み立てたページを jsdom で実際に組み、本文の囲み（補足・限界・計算などの .box）の中身が空でないかを確かめる。
 *
 *   node scripts/render_check.mjs page.html
 *
 * 2026-12-19、血糖値の解説の試運転：「> **限界**」の次の行に本文を続けて書くと、囲みの中身がすべて空で表示された。
 * marked は見出しと本文を 1 つの段落にするのに、テンプレートが見出しの段落ごと消していたため。ブラウザが無い作業場所でも見つけられるよう、ここで止める。
 *
 * jsdom と marked（テンプレートと同じ 12.0.2）が必要。どちらも無ければ理由を 1 行出して終了コード 4（make.mjs は知らせて続ける）。
 * 終了コード：0 問題なし／1 中身が空の囲みがある／4 道具が無い。
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module"; import { join as joinPath } from "node:path";
const reqs = [createRequire(import.meta.url), createRequire(joinPath(process.cwd(), "x.js"))];   // スキルの隣に無ければ、作業フォルダの node_modules も探す
const require = (n) => { let err; for (const r of reqs) { try { return r(n); } catch (e) { err = e; } } throw err; };
const resolveAny = (n) => { let err; for (const r of reqs) { try { return r.resolve(n); } catch (e) { err = e; } } throw err; };
let JSDOM, VirtualConsole, markedSrc;
try {
  ({ JSDOM, VirtualConsole } = require("jsdom"));
  markedSrc = readFileSync(resolveAny("marked/marked.min.js"), "utf8");
} catch (e) {
  console.warn("組み上がりの検査を回せなかった（jsdom か marked が無い）。囲みの中身は確かめていない");
  process.exit(4);
}
const file = process.argv[2];
if (!file) { console.error("usage: node render_check.mjs page.html"); process.exit(2); }
let html = readFileSync(file, "utf8");
// 外の配信（cdnjs）の marked を、手元の同じ版に差し替える（作業場所から外へ出ずに組むため）
html = html.replace(/<script src="https:\/\/cdnjs[^"]*marked[^"]*"><\/script>/, () => `<script>${markedSrc}</script>`);
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => { const s = String(e); if (!/Not implemented|getContext|fillStyle|IntersectionObserver|ResizeObserver|matchMedia/.test(s)) errors.push(s.slice(0, 200)); });
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {}, removeEventListener() {} });
    w.HTMLCanvasElement.prototype.getContext = () => null;
    w.scrollTo = () => {};
  },
});
setTimeout(() => {
  const d = dom.window.document;
  const content = d.querySelector("#content");
  if (!content || !content.textContent.trim()) { console.error("本文が組まれなかった（#content が空）"); process.exit(1); }
  const boxes = [...content.querySelectorAll(".box")];
  const empty = boxes.filter((b) => { const h = b.querySelector(".box-head"); return !b.textContent.replace(h ? h.textContent : "", "").trim(); });
  for (const b of empty) { const h = b.querySelector(".box-head"); console.error(`  中身が空の囲み：${(h ? h.textContent : b.className).trim()}`); }
  const ext = [...content.querySelectorAll('a[href^="http"]')];
  const sameTab = ext.filter((a) => a.target !== "_blank");
  console.log(`囲み ${boxes.length} 個（中身が空 ${empty.length} 個）、外へのリンク ${ext.length} 個（新しいタブでないもの ${sameTab.length} 個）`);
  for (const e of errors) console.warn(`  ページの JS のエラー：${e}`);
  process.exit(empty.length || sameTab.length ? 1 : 0);
}, 1500);
