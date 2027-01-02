#!/usr/bin/env node
/* 資料の検査（motion-visual-handbook/scripts/verify.js の「色と文字」）が、SVG の文字の下地の色を正しく選ぶかを確かめる。
 * 使い方：npm i --no-save jsdom@24 && node tools/textground_check.mjs [調べる verify.js]
 * ブラウザは使わない。位置と計算後の色は、四角と文字の属性から求めた代役を渡す（丸や道筋の形の内外は見ない）。
 * 終了コード：食い違いがあれば 1、無ければ 0。 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const file = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), "../motion-visual-handbook/scripts/verify.js");
const src = readFileSync(file, "utf8").match(/const colorText = (i => \{[\s\S]*?\n\});/);
if (!src) { console.error("verify.js に colorText が見つからない"); process.exit(1); }

const R = (fill, x = 0, w = 200, more = "") => `<rect x="${x}" y="0" width="${w}" height="60" fill="${fill}" ${more}/>`;
const T = fill => `<text x="20" y="10" width="160" height="40" fill="${fill}">見本の文字</text>`;
const NAVY = "rgb(31, 78, 140)", INK = "rgb(24, 33, 45)", WHITE = "rgb(255, 255, 255)", PALE = "rgb(238, 242, 247)";
const CASES = [   // 名前, SVG の中身（後ろほど手前）, 比の不足を知らせるか
  ["濃い箱に載せた白い文字", R(NAVY) + T(WHITE), false],
  ["濃い箱に載せた濃い文字", R(NAVY) + T(INK), true],
  ["背景に置いた白い文字", T(WHITE), true],
  ["背景に置いた濃い文字", T(INK), false],
  ["濃い箱の上に淡い箱、その上の白い文字", R(NAVY) + R(PALE) + T(WHITE), true],
  ["離れた濃い箱と白い文字", R(NAVY, 400) + T(WHITE), true],
  ["文字より手前の濃い箱は下地にしない", T(WHITE) + R(NAVY), true],
  ["ごく薄い濃色の箱に載せた白い文字", R(NAVY, 0, 200, 'fill-opacity="0.1"') + T(WHITE), true],
  ["ごく薄い濃色の箱に載せた濃い文字", R(NAVY, 0, 200, 'fill-opacity="0.1"') + T(INK), false],
  ["見えない組の中の濃い箱と白い文字", `<g opacity="0">${R(NAVY)}</g>` + T(WHITE), true],
];

let bad = 0;
for (const [name, body, want] of CASES) {
  const { window } = new JSDOM(`<figure class="viz"><div class="viz-body"><svg>${body}</svg></div></figure>`), { document } = window;
  const at = (e, k, d) => e.getAttribute(k) ?? d;
  window.Element.prototype.getBoundingClientRect = function () {
    const [x, y, w, h] = ["x", "y", "width", "height"].map(k => +at(this, k, 0)); return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h }; };
  window.SVGElement.prototype.getScreenCTM = () => null;
  const style = e => ({ fill: at(e, "fill", "none"), stroke: at(e, "stroke", "none"), fillOpacity: at(e, "fill-opacity", "1"), opacity: at(e, "opacity", "1"), visibility: "visible",
    fontSize: "16px", fontWeight: "400", backgroundColor: "rgba(0, 0, 0, 0)", getPropertyValue: () => "" });
  const out = new Function("document", "getComputedStyle", `return (${src[1]})(0)`)(document, style);
  const got = out.some(([, m]) => m.includes("明るさの比"));
  if (got !== want) { bad++; console.log(`食い違い：${name}　期待 ${want ? "知らせる" : "通る"}・結果 ${got ? "知らせる" : "通る"}`); }
}
console.log(`資料の文字の下地：${CASES.length} 通り ・ 食い違い ${bad} 件`);
process.exit(bad ? 1 : 0);
