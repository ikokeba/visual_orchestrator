/* stage.js — 操作できる 3D・可視化のページに共通の振る舞い（visual-orchestrator の kit）。fit.js のあとに入れる。
 *   vkStage({ root: ページの外枠, cap: 説明の要素（.cap など）, capTitle: "読み方と出どころ" })
 * - 外枠に vk-ui を付ける（stage.css の決まりが効く）。資料に埋め込まれていれば vk-embedded も付ける。
 * - 説明（cap）を <details> に包む。埋め込まれているとき・画面が低いとき（900px 未満）は畳んでおき、図と操作を 1 画面に収める。
 *   単体で、画面が高いときは開いておく。開閉は見る人が選べる。
 * - vkStage.loading(stage, "読み込み中…") は、読み込みの表示を出し、消す関数を返す。 */
function vkStage(o) {
  const root = o.root; if (!root) return; root.classList.add("vk-ui");
  const embedded = (() => { try { return self !== top; } catch (_) { return true; } })(); if (embedded) root.classList.add("vk-embedded");
  const cap = o.cap; if (cap && !cap.closest("details")) { const d = document.createElement("details"); d.className = "vk-cap"; const s = document.createElement("summary"); s.textContent = o.capTitle || "読み方と出どころ";
    cap.before(d); d.append(s, cap); d.open = !embedded && innerHeight >= 900 && o.capOpen !== false; }
  return { embedded };
}
vkStage.loading = (stage, text) => { const d = document.createElement("div"); d.className = "vk-load"; d.textContent = text || "読み込み中…"; stage.appendChild(d); return () => d.remove(); };
