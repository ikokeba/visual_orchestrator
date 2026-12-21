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
E.pickPart("series", 0);
const P = E.panel; const fire = (el, v) => { el.dispatchEvent(new w.Event("focus")); el.value = v; el.dispatchEvent(new w.Event("input")); el.dispatchEvent(new w.Event("change")); };
const area = [...P.querySelectorAll("textarea")].find((t) => t.getAttribute("aria-label") === "系列 1 の値");
ok(!!area, "系列を選ぶと、その系列の値の欄が出る（E2）");
ok(![...P.querySelectorAll("h3")].some((h) => h.textContent === "縦軸"), "系列を選んだときは軸の欄を出さない（E2）");
const before = JSON.stringify(ch.spec.series[0].data);
fire(area, "0, 100\n10, 150\n20, 120");
const ch2 = E.slide().els.find((e) => e.id === ch.id);
ok(JSON.stringify(ch2.spec.series[0].data) === JSON.stringify([[0, 100], [10, 150], [20, 120]]), "値を書き換えると定義が変わる");
const svg = d.querySelector('.vk-canvas .el[data-id="' + ch.id + '"] svg'); ok(!!svg && /vkc-line/.test(svg.outerHTML) && svg.outerHTML.includes("150"), "描き直したグラフに新しい値が出る");
E.pickPart("axisy", null);
const maxIn = [...E.panel.querySelectorAll("label.vk-fld")].find((l) => l.textContent.startsWith("最大"))?.querySelector("input");
ok([...E.panel.querySelectorAll("h3")].some((h) => h.textContent === "縦軸") && !E.panel.querySelector('textarea[aria-label="系列 1 の値"]'), "縦軸を選ぶと縦軸の欄だけが出る（E2）");
if (maxIn) { fire(maxIn, ""); ok(E.slide().els.find((e) => e.id === ch.id).spec.y.max === undefined, "縦軸の最大を空にすると自動になる"); } else ok(false, "縦軸の最大の欄がある");
E.select(ch.id);
ok([...E.panel.querySelectorAll(".vk-parts button")].some((b) => /系列 1/.test(b.textContent)), "グラフ全体の右に部品の一覧が出る（E2）");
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
{ E.select(ch.id); const nb0 = (E.slide().els.find((e) => e.id === ch.id).spec.bands || []).length;
  const addBand = [...E.panel.querySelectorAll(".vk-parts button")].find((b) => b.textContent.includes("＋ 帯")); addBand.click();
  const cb = E.slide().els.find((e) => e.id === ch.id); ok((cb.spec.bands || []).length === nb0 + 1 && E.part() && E.part().p === "band", "＋ 帯で帯が足され、その帯の書式が出る（E2）");
  const toneB = [...E.panel.querySelectorAll(".vk-chip")].find((b) => b.getAttribute("aria-label") === (VK.chart.ROLE_NAMES.warn)); toneB.click();
  ok(E.slide().els.find((e) => e.id === ch.id).spec.bands.at(-1).tone === "warn", "帯の色を選べる（E2）");
  const delB = [...E.panel.querySelectorAll("button")].find((b) => b.textContent === "この帯を消す"); delB.click();
  ok((E.slide().els.find((e) => e.id === ch.id).spec.bands || []).length === nb0 && !E.part(), "帯を消すとグラフ全体に戻る（E2）"); }
/* E3：グラフの横に浮くボタン（＋ 要素・見た目と種類・データ） */
{ E.select(ch.id); const fab = d.querySelectorAll(".vk-cfab button"); ok(fab.length === 3, "グラフを選ぶと横に 3 つのボタンが浮く（E3）");
  const pick = (k, txt) => { d.querySelector('.vk-cfab button[data-k="' + k + '"]').click(); const it = [...d.querySelectorAll(".vk-menu button")].find((b) => b.textContent.includes(txt)); if (it) it.click(); return !!it; };
  const n0 = (E.slide().els.find((e) => e.id === ch.id).spec.rules || []).length;
  ok(pick("add", "＋ 基準の線") && (E.slide().els.find((e) => e.id === ch.id).spec.rules || []).length === n0 + 1 && E.part()?.p === "rule", "＋ 要素から基準の線を足すと、その書式が出る（E3）");
  E.select(ch.id); ok(pick("look", "紺の面") && E.slide().els.find((e) => e.id === ch.id).spec.look === "broadcast", "見た目のボタンで紺の面に替わる（E3）");
  E.select(ch.id); ok(pick("look", "折れ線") && E.slide().els.find((e) => e.id === ch.id).spec.type === "line", "見た目のボタンで種類を替えられる（E3）");
  E.select(ch.id); d.querySelector('.vk-cfab button[data-k="data"]').click(); ok(!!E.sheet() && d.querySelectorAll(".vk-sheet .vk-cell").length > 0, "データのボタンで表が開く（E3・E4）");
  E.select(ch.id); const hadNote = !!E.slide().els.find((e) => e.id === ch.id).spec.note; ok(pick("add", "注") && !!E.slide().els.find((e) => e.id === ch.id).spec.note !== hadNote, "＋ 要素の「注」で注を出し入れできる（E3）"); }
/* E4：データの表 */
{ const sh = d.querySelector(".vk-sheet"); const cur = () => E.slide().els.find((e) => e.id === ch.id).spec;
  const cell = (r, c) => sh.querySelector('.vk-cell[data-r="' + r + '"][data-c="' + c + '"]');
  const typ = (i, v) => { i.dispatchEvent(new w.Event("focus")); i.value = v; i.dispatchEvent(new w.Event("input")); i.dispatchEvent(new w.Event("change")); };
  const kind = E.sheet().tb.kind; const vcol = kind === "xy" || kind === "cat" ? 1 : 1;
  typ(cell(0, vcol), "123"); ok(JSON.stringify(cur().series[0].data).includes("123"), "表のマスを直すと定義が変わる（E4）");
  const nr = E.sheet().tb.rows.length; const last = cell(nr - 1, vcol); last.dispatchEvent(new w.Event("focus")); last.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  ok(E.sheet().tb.rows.length === nr + 1, "最後の行で Enter を押すと行が増える（E4）");
  const ns = cur().series.length; [...sh.querySelectorAll(".vk-sheet-t button")].find((b) => b.textContent === "系列を足す").click(); ok(cur().series.length === ns + 1, "系列を足すと列と系列が増える（E4）");
  const ev = new w.Event("paste", { bubbles: true, cancelable: true }); ev.clipboardData = { getData: () => "1\t2\n3\t4\n5\t6" };
  const r0 = E.sheet().tb.rows.length; cell(0, 0).dispatchEvent(ev); ok(E.sheet().tb.rows.length >= 3 && String(E.sheet().tb.rows[2][1]) === "6" && ev.defaultPrevented, "表計算から貼り付けると広がって入る（E4）");
  d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true })); ok(!!E.sheet() && String(E.sheet().tb.rows[2]?.[1]) !== "6", "取り消すと表も戻る（E4）");
  cell(0, 0).dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); ok(!E.sheet() && !d.querySelector(".vk-sheet"), "Esc で表を閉じる（E4）"); }
/* E5：文字をその場で直す・強調の点を引いて動かす */
{ E.select(ch.id); const inp = E.textEdit("xlabel"); ok(!!inp && d.querySelector(".vk-ctext"), "横軸の名前をその場で直す欄が出る（E5）");
  if (inp) { inp.value = "新しい横軸"; inp.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); }
  ok(E.slide().els.find((e) => e.id === ch.id).spec.x.label === "新しい横軸" && !d.querySelector(".vk-ctext"), "Enter で名前が替わり、欄が消える（E5）");
  const inp2 = E.textEdit("xlabel"); inp2.value = "取り消す"; inp2.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  ok(E.slide().els.find((e) => e.id === ch.id).spec.x.label === "新しい横軸", "Esc では替わらない（E5）"); }
{ const si2 = VK.app.deck.slides.findIndex((s) => s.els.some((e) => e.type === "chart" && (e.spec.marks || []).length)); E.go(si2);
  const c2 = E.slide().els.find((e) => e.type === "chart" && (e.spec.marks || []).length); E.select(c2.id); E.pickPart("mark", 0);
  const m0 = JSON.stringify(c2.spec.marks[0]); const n2 = VK.norm(c2); const g2 = VK.chart.geom(c2.spec, n2.w, n2.h);
  const px = n2.x + g2.P.x + g2.P.w * 0.3, py = n2.y + g2.P.y + g2.P.h * 0.4; const sc = d.querySelector(".vk-canvas").getBoundingClientRect();
  const mk = d.querySelector('.vk-canvas .el[data-id="' + c2.id + '"] [data-part="mark"][data-i="0"]');
  const pe = (t, x, y) => new w.MouseEvent(t, { bubbles: true, button: 0, clientX: x, clientY: y });
  mk.dispatchEvent(pe("pointerdown", n2.x + 5, n2.y + 5)); d.querySelector(".vk-stage, .vk-canvas").dispatchEvent(pe("pointermove", px, py));
  await new Promise((r) => setTimeout(r, 60)); mk.ownerDocument.querySelector(".vk-canvas").dispatchEvent(pe("pointerup", px, py));
  const m1 = E.slide().els.find((e) => e.id === c2.id).spec.marks[0]; const want = VK.chart.invert(c2.spec, n2.w, n2.h, px - n2.x, py - n2.y);
  const gy = VK.chart.geom(c2.spec, n2.w, n2.h).Y, gx = VK.chart.geom(c2.spec, n2.w, n2.h).X;
  ok(JSON.stringify(m1) !== m0 && m1.y >= gy.lo - 1e-9 && m1.y <= gy.hi + 1e-9 && m1.x >= gx.lo - 1e-9 && m1.x <= gx.hi + 1e-9 && E.part()?.p === "mark", "選んだ強調の点を引くと値が動き、軸の範囲に収まる（E5）"); void want; }
ok(!errs.filter((e) => !/ResizeObserver|scrollIntoView|getContext|elementsFromPoint/.test(e)).length, "スクリプトの誤りが無い" + (errs.length ? "（" + errs.slice(0, 3).join(" / ") + "）" : ""));
console.log(bad ? `グラフの編集：合わない所 ${bad} 件` : "グラフの編集：すべて合う"); process.exit(bad ? 1 : 0);
