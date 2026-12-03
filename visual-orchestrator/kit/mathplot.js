// mathplot.js —— 数式とグラフの共通キット（visual-orchestrator 配下）
// ・数式：KaTeX を MathML で出す（CSS も字形ファイルも要らない。Artifact でもそのまま動く）。
//   <span class="tex" data-tex="C\frac{dP}{dt}"></span>（行内）、<div class="tex" data-display data-tex="..."></div>（別行）
// ・グラフ：dataviz の規則どおりの線グラフ。2px の線、控えめな格子、凡例（2本以上）、線の端に直接の名札、
//   十字線とツールチップ、表で見る切り替え。y 軸は1つだけ（単位の違う量は別のグラフにして、十字線をそろえる）。
// ・配色：役割の名前（--viz-s1〜s3、--viz-ink など）で書き、見た目（画面用・図版用・映像用）は CSS で切り替える。
//   系列の色は dataviz の既定パレットの1〜3番（青・橙・緑）。検証済み：明るい面・暗い面とも全組で合格。
//   緑は明るい面で 3:1 未満なので、名札と表を必ず出す（このキットは常に出す）。
// 依存：KaTeX 0.16.9（cdnjs）。読み込めないときは TeX の元の文字を等幅で見せる。

export const VIZ_CSS = `
.vz{--viz-surface:#fcfcfb;--viz-ink:#0b0b0b;--viz-ink2:#52514e;--viz-muted:#898781;--viz-grid:#e1e0d9;--viz-axis:#c3c2b7;
  --viz-s1:#2a78d6;--viz-s2:#eb6834;--viz-s3:#1baf7a;--viz-cur:#52514e;--viz-tip:#ffffff}
.vz-dark .vz,.vz.vz-dark{--viz-surface:#0a1420;--viz-ink:#eef2f6;--viz-ink2:#b8c2cc;--viz-muted:#7e8a97;--viz-grid:#1b2633;--viz-axis:#2c3a49;
  --viz-s1:#3987e5;--viz-s2:#d95926;--viz-s3:#199e70;--viz-cur:#b8c2cc;--viz-tip:#101b28}
.vz-plate .vz,.vz.vz-plate{--viz-surface:#ffffff;--viz-grid:#e6e6e6;--viz-axis:#9a9a9a}
.vz{position:relative;font-family:system-ui,-apple-system,"Segoe UI","Noto Sans JP",sans-serif;color:var(--viz-ink)}
.vz-head{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;justify-content:space-between;margin:0 0 4px}
.vz-title{font-size:13px;font-weight:600;margin:0}
.vz-legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--viz-ink2);margin:0;padding:0;list-style:none}
.vz-legend i{display:inline-block;width:14px;height:2px;border-radius:1px;vertical-align:4px;margin-right:5px}
.vz-legend i.dash{background:none!important;border-top:2px dashed currentColor;height:0}
.vz-tbl-btn{font:inherit;font-size:12px;color:var(--viz-ink2);background:none;border:1px solid var(--viz-axis);border-radius:6px;padding:1px 8px;cursor:pointer}
.vz svg{display:block;width:100%;height:auto;touch-action:pan-y}
.vz-tip{position:absolute;pointer-events:none;background:var(--viz-tip);color:var(--viz-ink);border:1px solid var(--viz-axis);border-radius:6px;padding:4px 8px;font-size:12px;line-height:1.45;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.12);display:none;z-index:5}
.vz-tip b{font-variant-numeric:tabular-nums;font-weight:600}.vz-tip i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}
.vz-table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums;margin-top:4px}
.vz-table th,.vz-table td{border-bottom:1px solid var(--viz-grid);padding:2px 6px;text-align:right}.vz-table th:first-child,.vz-table td:first-child{text-align:left}
.vz-tblwrap{max-height:220px;overflow:auto}
.tex math{font-size:1.08em}.tex[data-display] math{font-size:1.12em}
.tex.tex-fallback{font-family:ui-monospace,Menlo,monospace;font-size:.92em;color:var(--viz-ink2,#555)}
`;

// ---------- 数式 ----------
let _katex = null;
export async function loadKatex(url = "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js") {
  if (_katex) return _katex;
  if (window.katex) return (_katex = window.katex);
  await new Promise(res => { const s = document.createElement("script"); s.src = url; s.onload = res; s.onerror = res; document.head.appendChild(s) });
  return (_katex = window.katex || null);
}
export async function renderMath(root = document) {
  const k = await loadKatex();
  for (const el of root.querySelectorAll(".tex[data-tex]")) {
    const src = el.dataset.tex, disp = el.hasAttribute("data-display");
    if (k) { try { k.render(src, el, { output: "mathml", displayMode: disp, throwOnError: false }); el.classList.remove("tex-fallback"); continue } catch (e) { } }
    el.textContent = src; el.classList.add("tex-fallback");
  }
}

// ---------- 線グラフ ----------
const NS = "http://www.w3.org/2000/svg";
const mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e };
function niceTicks(lo, hi, n = 5) {
  const span = hi - lo || 1, step0 = span / n, mag = 10 ** Math.floor(Math.log10(step0)), f = step0 / mag;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag; const t = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) t.push(+v.toFixed(10)); return { t, step };
}
const fmt = (v, d) => (Math.abs(v) < 1e-12 ? 0 : v).toFixed(d);
const GROUPS = {};   // 同じ group の十字線をそろえる

/** lineChart(host, opt)
 * opt: {title, x:{label, unit, dec, min, max}, y:{label, unit, dec, min, max, zero}, height,
 *       series:[{name, slot:1..3 | color:"var(--viz-ink2)", dash:true, data:[[x,y],...]}], group:"t", band:[[x0,x1,"収縮期"]] }
 * 戻り値：{update(series), cursor(x), svg}
 */
export function lineChart(host, opt) {
  host.classList.add("vz"); host.innerHTML = "";
  const head = document.createElement("div"); head.className = "vz-head"; host.appendChild(head);
  const ttl = document.createElement("p"); ttl.className = "vz-title"; ttl.textContent = opt.title || ""; head.appendChild(ttl);
  const right = document.createElement("div"); right.style.cssText = "display:flex;gap:10px;align-items:center;flex-wrap:wrap"; head.appendChild(right);
  const leg = document.createElement("ul"); leg.className = "vz-legend"; right.appendChild(leg);
  const tb = document.createElement("button"); tb.type = "button"; tb.className = "vz-tbl-btn"; tb.textContent = "表で見る"; tb.setAttribute("aria-pressed", "false"); right.appendChild(tb);
  const W = 640, H = opt.height || 220, M = { l: 50, r: 96, t: 24, b: 34 };
  const svg = mk("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": opt.title || "グラフ", "data-export": opt.id || "" }, host);
  const tip = document.createElement("div"); tip.className = "vz-tip"; host.appendChild(tip);
  const tw = document.createElement("div"); tw.className = "vz-tblwrap"; tw.hidden = true; host.appendChild(tw);
  tb.onclick = () => { tw.hidden = !tw.hidden; tb.setAttribute("aria-pressed", String(!tw.hidden)); if (!tw.hidden) table() };
  let S = opt.series, X, Y, xr, yr;
  const col = s => s.color || `var(--viz-s${s.slot || 1})`;
  function scales() {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of S) for (const [x, y] of s.data) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    if (opt.x.min !== undefined) x0 = opt.x.min; if (opt.x.max !== undefined) x1 = opt.x.max;
    if (opt.y.zero) y0 = Math.min(0, y0); if (opt.y.min !== undefined) y0 = opt.y.min; if (opt.y.max !== undefined) y1 = opt.y.max;
    const pad = (y1 - y0) * .08 || 1; if (opt.y.min === undefined && !opt.y.zero) y0 -= pad; if (opt.y.max === undefined) y1 += pad;
    xr = [x0, x1]; yr = [y0, y1];
    X = x => M.l + (x - x0) / (x1 - x0) * (W - M.l - M.r); Y = y => H - M.b - (y - y0) / (y1 - y0) * (H - M.t - M.b);
  }
  let cur = null, curDot = [];
  function draw() {
    svg.innerHTML = ""; scales(); leg.innerHTML = "";
    const g = mk("g", {}, svg);
    for (const [a, b, lab] of opt.band || []) {   // 区間の帯（収縮期など）
      mk("rect", { x: X(Math.max(a, xr[0])), y: M.t, width: Math.max(0, X(Math.min(b, xr[1])) - X(Math.max(a, xr[0]))), height: H - M.t - M.b, fill: "var(--viz-grid)", opacity: .55 }, g);
      if (lab) { const t = mk("text", { x: X(Math.max(a, xr[0])) + 4, y: M.t - 4, "font-size": 10, fill: "var(--viz-muted)" }, g); t.textContent = lab }
    }
    const yt = niceTicks(yr[0], yr[1], 4), xt = niceTicks(xr[0], xr[1], 6);
    for (const v of yt.t) { mk("line", { x1: M.l, x2: W - M.r, y1: Y(v), y2: Y(v), stroke: "var(--viz-grid)", "stroke-width": 1 }, g); const t = mk("text", { x: M.l - 6, y: Y(v) + 4, "font-size": 11, "text-anchor": "end", fill: "var(--viz-muted)", style: "font-variant-numeric:tabular-nums" }, g); t.textContent = fmt(v, yt.step < 1 ? 1 : 0) }
    for (const v of xt.t) { const t = mk("text", { x: X(v), y: H - M.b + 15, "font-size": 11, "text-anchor": "middle", fill: "var(--viz-muted)", style: "font-variant-numeric:tabular-nums" }, g); t.textContent = fmt(v, xt.step < 1 ? 1 : 0) }
    mk("line", { x1: M.l, x2: W - M.r, y1: H - M.b, y2: H - M.b, stroke: "var(--viz-axis)" }, g);
    const xl = mk("text", { x: W - M.r, y: H - 4, "font-size": 11, "text-anchor": "end", fill: "var(--viz-muted)" }, g); xl.textContent = `${opt.x.label}（${opt.x.unit}）`;
    const yl = mk("text", { x: 4, y: 12, "font-size": 11, fill: "var(--viz-muted)" }, g); yl.textContent = opt.y.unit;
    // 線（2px）と線の端の名札（重なれば上下にずらす）
    const ends = [];
    for (const s of S) {
      const d = s.data.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join("");
      mk("path", { d, fill: "none", stroke: col(s), "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": s.dash ? "5 4" : "" }, g);
      const last = s.data[s.data.length - 1]; ends.push({ s, y: Y(last[1]) });
      if (S.length >= 2) { const li = document.createElement("li"); li.innerHTML = `<i class="${s.dash ? "dash" : ""}" style="background:${col(s)};color:${col(s)}"></i>${s.name}`; leg.appendChild(li) }
    }
    ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
    const over = ends.length ? ends[ends.length - 1].y - (H - M.b - 2) : 0; if (over > 0) for (const e of ends) e.y -= over;
    if (S.length <= 4) for (const e of ends) { mk("circle", { cx: W - M.r, cy: Y(e.s.data[e.s.data.length - 1][1]), r: 2.5, fill: col(e.s) }, g); const t = mk("text", { x: W - M.r + 6, y: e.y + 4, "font-size": 11, fill: "var(--viz-ink2)" }, g); t.textContent = e.s.short || e.s.name }
    // 十字線
    cur = mk("line", { y1: M.t, y2: H - M.b, stroke: "var(--viz-cur)", "stroke-width": 1, "stroke-dasharray": "3 3", visibility: "hidden" }, g);
    curDot = S.map(s => mk("circle", { r: 4, fill: col(s), stroke: "var(--viz-surface)", "stroke-width": 2, visibility: "hidden" }, g));
    const hit = mk("rect", { x: M.l, y: M.t, width: W - M.l - M.r, height: H - M.t - M.b, fill: "transparent" }, g);
    const move = e => { const r = svg.getBoundingClientRect(); const x = xr[0] + ((e.clientX - r.left) / r.width * W - M.l) / (W - M.l - M.r) * (xr[1] - xr[0]); broadcast(Math.min(xr[1], Math.max(xr[0], x)), true) };
    hit.addEventListener("pointermove", move); hit.addEventListener("pointerdown", move); hit.addEventListener("pointerleave", () => broadcast(null));
    if (!tw.hidden) table();
  }
  function at(s, x) { const d = s.data; let lo = 0, hi = d.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (d[m][0] < x) lo = m; else hi = m } const [x0, y0] = d[lo], [x1, y1] = d[hi]; return y0 + (y1 - y0) * ((x - x0) / ((x1 - x0) || 1)) }
  function cursor(x, showTip) {
    if (x === null) { cur.setAttribute("visibility", "hidden"); curDot.forEach(c => c.setAttribute("visibility", "hidden")); tip.style.display = "none"; return }
    cur.setAttribute("x1", X(x)); cur.setAttribute("x2", X(x)); cur.setAttribute("visibility", "visible");
    S.forEach((s, i) => { curDot[i].setAttribute("cx", X(x)); curDot[i].setAttribute("cy", Y(at(s, x))); curDot[i].setAttribute("visibility", "visible") });
    if (!showTip) { tip.style.display = "none"; return }
    tip.innerHTML = `${opt.x.label} <b>${fmt(x, opt.x.dec ?? 2)}</b> ${opt.x.unit}<br>` + S.map(s => `<i style="background:${col(s)}"></i>${s.name} <b>${fmt(at(s, x), opt.y.dec ?? 0)}</b> ${opt.y.unit}`).join("<br>");
    tip.style.display = "block"; const r = svg.getBoundingClientRect(), hr = host.getBoundingClientRect(); const px = (X(x) / W) * r.width + (r.left - hr.left);
    tip.style.left = Math.min(hr.width - tip.offsetWidth - 4, px + 12) + "px"; tip.style.top = (r.top - hr.top + 8) + "px";
  }
  function broadcast(x, me) { for (const c of (GROUPS[opt.group] || [api])) c._cursor(x, c === api && me) }
  function table() {
    const xs = S[0].data.filter((_, i) => i % Math.max(1, Math.round(S[0].data.length / 60)) === 0).map(d => d[0]);
    tw.innerHTML = `<table class="vz-table"><thead><tr><th>${opt.x.label}（${opt.x.unit}）</th>${S.map(s => `<th>${s.name}（${opt.y.unit}）</th>`).join("")}</tr></thead><tbody>` +
      xs.map(x => `<tr><td>${fmt(x, opt.x.dec ?? 2)}</td>${S.map(s => `<td>${fmt(at(s, x), opt.y.dec ?? 0)}</td>`).join("")}</tr>`).join("") + "</tbody></table>";
  }
  const api = { svg, update(series) { S = series; draw() }, cursor(x) { cursor(x, false) }, _cursor: cursor };
  if (opt.group) (GROUPS[opt.group] ||= []).push(api);
  draw(); return api;
}

// ---------- 書き出し用：CSS の変数を実の色に置き換えた SVG の文字列 ----------
export function svgForExport(svg) {
  const cs = getComputedStyle(svg.closest(".vz") || svg); const c = svg.cloneNode(true);
  for (const el of c.querySelectorAll("*")) for (const a of ["fill", "stroke"]) { const v = el.getAttribute(a); if (v && v.startsWith("var(")) el.setAttribute(a, cs.getPropertyValue(v.slice(4, -1).split(",")[0].trim()).trim() || v) }
  c.setAttribute("xmlns", NS); c.setAttribute("font-family", "Liberation Sans, Arial, Noto Sans CJK JP, sans-serif"); return c.outerHTML;
}
