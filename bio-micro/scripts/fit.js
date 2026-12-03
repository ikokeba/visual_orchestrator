/* fit.js — 操作部品が画面に収まるよう、図（stage）の高さを決める（visual-orchestrator の kit）
 * 16:9 の画面でも、見出し・操作・図・右の欄が 1 画面に収まり、図を見ながらスクロールせずに操作できるようにする。
 *
 *   fitStage(stage, {ratio: 9/16, min: 300, max: 1100, reserve: 16, side: asideElement, mode: "height"|"width"})
 *
 * - 図の高さ = min(幅 × ratio, 画面の高さ − 図の上端 − reserve)。min を下回るときは min（狭い画面では縦に流す）。
 * - mode: "width" は、中身の縦横比が決まっていて高さを変えられない図（viewBox の SVG など）向け。幅を絞って中央に置く。
 * - side を渡すと、右の欄の高さを図にそろえ、はみ出す分は欄の中でスクロールさせる（横に並んでいるときだけ）。
 * - iframe に埋め込まれたとき（motion-visual-handbook など）は、自分の高さではなく親の画面の高さで決める。
 *   親は {type:"ext-theme", vh: innerHeight} を送る（handbook の external.js が送る）。届くまでは幅 × ratio だけで決める。
 *   自分の高さで決めると、親が iframe の高さを中身に合わせるたびに図が伸び縮みして止まらなくなるため。
 * - 図の大きさが変わったら "fit" イベントを stage に送る（描き直しはページ側の ResizeObserver で行う）。
 */
(function () {
  const FIT = (window.FIT = window.FIT || { vh: null, items: [] });
  const embedded = (() => { try { return window.self !== window.top; } catch (_) { return true; } })();
  addEventListener("message", (e) => { const d = e.data || {}; if (d.type === "ext-theme" && d.vh > 0 && d.vh !== FIT.vh) { FIT.vh = d.vh; FIT.items.forEach(run); } });
  function run(it) {
    const { stage, o } = it, w = o.mode === "width" ? stage.parentElement.clientWidth : stage.clientWidth; if (!w) return;
    let h = w * (o.ratio ?? 9 / 16);
    const top = stage.getBoundingClientRect().top + scrollY;
    const vh = embedded ? (FIT.vh ? FIT.vh * 0.9 : null) : innerHeight;
    if (vh) h = Math.min(h, vh - (embedded ? Math.min(top, vh * 0.25) : top) - (o.reserve ?? 16));
    h = Math.round(Math.max(o.min ?? 300, Math.min(o.max ?? 1100, h)));
    if (o.mode === "width") {   // 中身の縦横比が決まっている図（SVG の viewBox など）：高さの代わりに幅を絞り、左右の中央に置く
      const mw = Math.round(h / (o.ratio ?? 9 / 16)); if (stage.style.maxWidth !== mw + "px") { stage.style.maxWidth = mw + "px"; stage.style.width = "100%"; stage.style.marginInline = "auto"; stage.style.alignSelf = "start"; stage.dispatchEvent(new Event("fit")); }
      h = stage.clientHeight;
    } else if (Math.abs(stage.clientHeight - h) > 1) { stage.style.aspectRatio = "auto"; stage.style.height = h + "px"; stage.dispatchEvent(new Event("fit")); }
    if (o.side) { const beside = o.side.getBoundingClientRect().left > stage.getBoundingClientRect().left + 10; o.side.style.maxHeight = beside ? h + "px" : ""; o.side.style.overflowY = beside ? "auto" : ""; }
  }
  window.fitStage = function (stage, o = {}) {
    const it = { stage, o }; FIT.items.push(it); run(it);
    let raf = 0; const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => run(it)); };
    addEventListener("resize", again); new ResizeObserver(again).observe(stage.parentElement || stage);
    return () => run(it);
  };
})();
