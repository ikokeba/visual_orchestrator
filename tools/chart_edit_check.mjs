#!/usr/bin/env node
/**
 * chart_edit_check.mjs — 編集画面のグラフ（chart）の値の欄を jsdom で確かめる。
 *   npm install --no-save jsdom@24
 *   python3 visual-orchestrator/kit/slides/md2deck.py visual-orchestrator/kit/slides/examples/charts.slides.md --out /tmp/charts.deck.json --html /tmp/charts.html --standalone
 *   node tools/chart_edit_check.mjs /tmp/charts.html
 * 試すこと：グラフを選ぶと値の欄が出る／系列の値を書き換えると定義が変わり描き直す／縦軸の最大を空にすると自動になる／
 * 種類を縦棒に変えると項目が足される／JSON を当てる／取り消し（Ctrl+Z）で戻る。実物のブラウザでの確認の代わりにはならない。
 * 終了コード：0 合う／1 合わない／4 jsdom が無い。
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const req = createRequire(path.join(process.cwd(), "x.js"));
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = req("jsdom")); } catch (e) { console.warn("グラフの編集の検査を回せなかった（jsdom が無い）"); process.exit(4); }
const file = process.argv[2]; if (!file) { console.error("usage: node tools/chart_edit_check.mjs charts.html"); process.exit(2); }
let bad = 0; const ok = (c, m) => { console.log((c ? "  ok  " : "  NG  ") + m); if (!c) bad++; };
const errs = []; const vc = new VirtualConsole(); vc.on("jsdomError", (e) => errs.push(String(e.message || e)));
const dom = new JSDOM(readFileSync(file, "utf8"), { runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc, url: "http://localhost/",
  beforeParse(w) { w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; w.Element.prototype.scrollIntoView = function () {}; w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })); } });
const w = dom.window, d = w.document; await new Promise((r) => setTimeout(r, 300));
const VK = w.VK; VK.app.edit(); const E = VK.app.editor();
const si = VK.app.deck.slides.findIndex((s) => s.els.some((e) => e.type === "chart" && (e.spec || {}).type === "line"));
E.go(si); const ch = E.slide().els.find((e) => e.type === "chart"); E.select(ch.id);
const P = E.panel; const fire = (el, v) => { el.dispatchEvent(new w.Event("focus")); el.value = v; el.dispatchEvent(new w.Event("input")); el.dispatchEvent(new w.Event("change")); };
const area = [...P.querySelectorAll("textarea")].find((t) => t.getAttribute("aria-label") === "系列 1 の値");
ok(!!area, "グラフを選ぶと、系列の値の欄が出る");
const before = JSON.stringify(ch.spec.series[0].data);
fire(area, "0, 100\n10, 150\n20, 120");
const ch2 = E.slide().els.find((e) => e.id === ch.id);
ok(JSON.stringify(ch2.spec.series[0].data) === JSON.stringify([[0, 100], [10, 150], [20, 120]]), "値を書き換えると定義が変わる");
const svg = d.querySelector('.vk-canvas .el[data-id="' + ch.id + '"] svg'); ok(!!svg && /vkc-line/.test(svg.outerHTML) && svg.outerHTML.includes("150"), "描き直したグラフに新しい値が出る");
const maxIn = [...P.querySelectorAll("label.vk-fld")].filter((l) => l.textContent.startsWith("最大"))[1]?.querySelector("input");
if (maxIn) { fire(maxIn, ""); ok(E.slide().els.find((e) => e.id === ch.id).spec.y.max === undefined, "縦軸の最大を空にすると自動になる"); } else ok(false, "縦軸の最大の欄がある");
const sel = [...E.panel.querySelectorAll("select")].find((s) => [...s.options].some((o) => o.value === "barh")); sel.value = "bar"; sel.dispatchEvent(new w.Event("change"));
const ch3 = E.slide().els.find((e) => e.id === ch.id); ok(ch3.spec.type === "bar" && (ch3.spec.x.cats || []).length === 3, "縦棒に変えると項目の名前が足される");
const det = E.panel.querySelector("details textarea"); det.value = JSON.stringify({ ...ch3.spec, title: "直した題" });
[...E.panel.querySelectorAll("details button")][0].click(); ok(E.slide().els.find((e) => e.id === ch.id).spec.title === "直した題", "JSON を当てると定義が替わる");
d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
ok(E.slide().els.find((e) => e.id === ch.id).spec.title !== "直した題", "取り消しで前の定義に戻る");
/* E1：グラフの部品を押して選ぶ（2026-12-21 案1） */
{ const cl = E.slide().els.find((e) => e.id === ch.id); const sv = d.querySelector('.vk-canvas .el[data-id="' + ch.id + '"] svg');
  ok(!!sv && sv.querySelector('[data-part="series"][data-i="0"]') && sv.querySelector('[data-part="axisy"]'), "描いたグラフに部品の印（data-part）がある");
  w.Element.prototype.setPointerCapture = w.Element.prototype.setPointerCapture || function () {};
  const down = (t) => t.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 10, clientY: 10 }));
  const up = (t) => t.dispatchEvent(new w.MouseEvent("pointerup", { bubbles: true, button: 0, clientX: 10, clientY: 10 }));
  E.select(null); let s0 = d.querySelector('.vk-canvas .el[data-id="' + ch.id + '"] [data-part="series"][data-i="0"]'); down(s0); up(s0);
  ok(!E.part(), "1 回目はグラフ全体を選ぶ");
  s0 = d.querySelector('.vk-canvas .el[data-id="' + ch.id + '"] [data-part="series"][data-i="0"]'); down(s0); up(s0);
  ok(E.part() && E.part().p === "series" && E.part().i === 0, "2 回目は押した系列を選ぶ");
  ok(/系列 1/.test(E.panel.querySelector(".vk-part")?.textContent || ""), "右に選んだ部品の名前が出る");
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  ok(!E.part(), "Esc でグラフ全体に戻る"); }
ok(!errs.filter((e) => !/ResizeObserver|scrollIntoView|getContext|elementsFromPoint/.test(e)).length, "スクリプトの誤りが無い" + (errs.length ? "（" + errs.slice(0, 3).join(" / ") + "）" : ""));
console.log(bad ? `グラフの編集：合わない所 ${bad} 件` : "グラフの編集：すべて合う"); process.exit(bad ? 1 : 0);
