/* external.js — diagram-design・anatomy の図をページに組み込む実行時の部品（motion-visual-handbook）
 * ページのメインスクリプトで、図の登録（F[...]）より前に貼る。前提：embed.mjs が出した <template id="ext-…"> が、このスクリプトより前（<body> の先頭）にあること。
 *
 *   F["節id"]=[{t:"主張のタイトル",cap:"読み方",ext:"mortar",html:()=>extFig("mortar")}];
 *
 * - extFig(id)：<template id="ext-id"> の中身を複製して返す。テンプレートが無ければ「図が見つからない」旨の枠を返す（ページは壊さない）。
 * - 図の挿入処理は、f.ext があれば figure に class "ext-fig" を付けること（テンプレートの place() で対応済み）。
 *   ext-fig の図には、handbook の自動モーション（矢印の粒・なぞり点・順次点灯）と文字の書体の上書きを掛けない。
 * - テーマの橋渡し：ページの実効テーマ（:root の data-theme か prefers-color-scheme）を、anatomy の iframe へ送る。
 * - 高さの橋渡し：anatomy の iframe が知らせてくる高さで iframe の高さを合わせる。
 */
const extFig = (id) => {
  const t = document.getElementById("ext-" + id);
  if (!t) { const d = document.createElement("div"); d.className = "ext-missing"; d.textContent = "図「" + id + "」が見つかりません（embed.mjs の出力を貼り忘れていないか確認）"; return d; }
  return t.content.cloneNode(true).firstElementChild;
};
(() => {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const themeOf = () => document.documentElement.dataset.theme || (dark.matches ? "dark" : "light");
  const send = (f) => { try { f.contentWindow.postMessage({ type: "ext-theme", theme: themeOf(), vh: innerHeight }, "*"); } catch (_) {} };   // vh：中の図が画面に収まる高さを決めるのに使う（fit.js）
  const all = () => document.querySelectorAll(".ext-anatomy iframe").forEach(send);
  document.addEventListener("load", (e) => { if (e.target.matches && e.target.matches(".ext-anatomy iframe")) send(e.target); }, true);
  dark.addEventListener("change", all);
  let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(all, 200); });
  new MutationObserver(all).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("message", (e) => {
    const d = e.data || {};
    if (d.type !== "ext-height" || !(d.h > 0)) return;
    document.querySelectorAll(".ext-anatomy iframe").forEach((f) => { if (f.contentWindow === e.source) { f.style.height = Math.min(d.h, 1400) + "px"; if (!f.dataset.themed) { f.dataset.themed = "1"; send(f); } } });
  });
})();
