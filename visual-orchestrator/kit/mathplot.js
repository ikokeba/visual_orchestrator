// mathplot.js —— 数式とグラフの共通キット（visual-orchestrator 配下）
// ・数式：KaTeX を MathML で出す（CSS も字形ファイルも要らない。Artifact でもそのまま動く）。
//   <span class="tex" data-tex="C\frac{dP}{dt}"></span>（行内）、<div class="tex" data-display data-tex="..."></div>（別行）
// ・グラフ：線グラフ lineChart・分布 histChart・散布と BA 図 scatterChart・横棒 barHChart・色の面 heatChart（どれも十字線かツールチップ、表で見る、
//   役目の色 role、見えたときの描き込みの動き。動きを減らす設定と印刷では最後の姿）。chartFromSpec は dataplots の操作版の JSON から描く。
// ・線グラフは dataviz の規則どおり。2px の線、控えめな格子、凡例（2本以上）、線の端に直接の名札、
//   十字線とツールチップ、表で見る切り替え。y 軸は1つだけ（単位の違う量は別のグラフにして、十字線をそろえる）。
// ・配色：役割の名前（--viz-s1〜s3、--viz-ink など）で書き、見た目（画面用・図版用・映像用）は CSS で切り替える。
//   系列の色は dataviz の既定パレットの1〜3番（青・橙・緑）。検証済み：明るい面・暗い面とも全組で合格。
//   緑は明るい面で 3:1 未満なので、名札と表を必ず出す（このキットは常に出す）。
// 依存：KaTeX 0.16.9（cdnjs）。読み込めないときは TeX の元の文字を等幅で見せる。

export const VIZ_CSS = `
.vz{--viz-surface:#fcfcfb;--viz-ink:#18212d;--viz-ink2:#5b6370;--viz-muted:#8a94a3;--viz-grid:#e4e8ee;--viz-axis:#c3c9d2;
  --viz-s1:#1f4e8c;--viz-s2:#c8571b;--viz-s3:#0f7b6c;--viz-cur:#5b6370;--viz-tip:#ffffff}
.vz-dark .vz,.vz.vz-dark{--viz-surface:#0a1420;--viz-ink:#eef2f6;--viz-ink2:#b8c2cc;--viz-muted:#7e8a97;--viz-grid:#1b2633;--viz-axis:#2c3a49;
  --viz-s1:#6f9fd8;--viz-s2:#e08a5a;--viz-s3:#4fb3a2;--viz-cur:#b8c2cc;--viz-tip:#101b28}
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
.vz-pt{cursor:default}.vz-bar{transform-box:fill-box}
/* 見えたときに描き込む（rich-defaults.md：動きは変化を運ぶ）。動きを減らす設定と印刷では最後の姿 */
.vz .vz-in{stroke-dasharray:1;stroke-dashoffset:1;animation:vzDraw 1.1s cubic-bezier(.3,.6,.2,1) forwards}
.vz .vz-grow{transform-origin:left center;transform:scaleX(0);animation:vzGrow .8s cubic-bezier(.3,.6,.2,1) forwards}
.vz .vz-growy{transform-origin:center bottom;transform:scaleY(0);animation:vzGrowY .8s cubic-bezier(.3,.6,.2,1) forwards}
.vz .vz-pop{opacity:0;animation:vzPop .5s ease-out forwards}
.vz.vz-wait .vz-in,.vz.vz-wait .vz-grow,.vz.vz-wait .vz-growy,.vz.vz-wait .vz-pop{animation-play-state:paused}
@keyframes vzDraw{to{stroke-dashoffset:0}}@keyframes vzGrow{to{transform:scaleX(1)}}@keyframes vzGrowY{to{transform:scaleY(1)}}@keyframes vzPop{to{opacity:1}}
@media (prefers-reduced-motion:reduce){.vz .vz-in,.vz .vz-grow,.vz .vz-growy,.vz .vz-pop{animation:none;stroke-dashoffset:0;transform:none;opacity:1}}
@media print{.vz .vz-in,.vz .vz-grow,.vz .vz-growy,.vz .vz-pop{animation:none;stroke-dashoffset:0;transform:none;opacity:1}.vz-tbl-btn{display:none}}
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
const fmt = (v, d) => (Math.abs(v) < 1e-12 ? 0 : v).toFixed(d).replace("-", "−");   // 負の数は「−」（FIGURE_RULES R5）
const GROUPS = {};   // 同じ group の十字線をそろえる
/* 役目の色（kit/dataplots/FIGURE_RULES.md C2 と同じ）：真値・主＝墨、推定＝橙、補助＝青、当てはめ＝緑、基準＝灰の点線 */
const ROLE = { true: "var(--viz-ink)", main: "var(--viz-ink)", est: "var(--viz-s2)", aux: "var(--viz-s1)", fit: "var(--viz-s3)", ref: "var(--viz-muted)" };
export const roleColor = s => s.color || (s.role && ROLE[s.role]) || `var(--viz-s${s.slot || 1})`;
const isDash = s => s.dash || s.role === "ref";
/* 画面に入ったときに描き込みを始める（入る前は止めておく） */
function playWhenSeen(host) {
  if (typeof IntersectionObserver === "undefined") return;
  host.classList.add("vz-wait");
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { host.classList.remove("vz-wait"); io.disconnect() } }, { threshold: .25 });
  io.observe(host);
}
/* 見出し・凡例・表で見る・SVG・ツールチップの共通の枠 */
function frame(host, opt, W, H) {
  host.classList.add("vz"); host.innerHTML = "";
  const head = document.createElement("div"); head.className = "vz-head"; host.appendChild(head);
  const ttl = document.createElement("p"); ttl.className = "vz-title"; ttl.textContent = opt.title || ""; head.appendChild(ttl);
  const right = document.createElement("div"); right.style.cssText = "display:flex;gap:10px;align-items:center;flex-wrap:wrap"; head.appendChild(right);
  const leg = document.createElement("ul"); leg.className = "vz-legend"; right.appendChild(leg);
  const tb = document.createElement("button"); tb.type = "button"; tb.className = "vz-tbl-btn"; tb.textContent = "表で見る"; tb.setAttribute("aria-pressed", "false"); right.appendChild(tb);
  const svg = mk("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": opt.title || "グラフ", "data-export": opt.id || "" }, host);
  const tip = document.createElement("div"); tip.className = "vz-tip"; host.appendChild(tip);
  const tw = document.createElement("div"); tw.className = "vz-tblwrap"; tw.hidden = true; host.appendChild(tw);
  const legend = items => { leg.innerHTML = ""; for (const s of items) { const li = document.createElement("li"); li.innerHTML = `<i class="${isDash(s) ? "dash" : ""}" style="background:${roleColor(s)};color:${roleColor(s)}"></i>${s.name}`; leg.appendChild(li) } };
  const showTip = (html, px, py) => { tip.innerHTML = html; tip.style.display = "block"; const r = svg.getBoundingClientRect(), hr = host.getBoundingClientRect();
    const x = (px / W) * r.width + (r.left - hr.left), y = (py / H) * r.height + (r.top - hr.top);
    tip.style.left = Math.max(2, Math.min(hr.width - tip.offsetWidth - 4, x + 12)) + "px"; tip.style.top = Math.max(2, y - tip.offsetHeight - 8) + "px" };
  const hideTip = () => { tip.style.display = "none" };
  playWhenSeen(host);
  return { svg, tb, tw, legend, showTip, hideTip };
}
function axes(g, W, H, M, xr, yr, X, Y, opt, xTicks = true) {
  const yt = niceTicks(yr[0], yr[1], 4), xt = niceTicks(xr[0], xr[1], 6);
  for (const v of yt.t) { mk("line", { x1: M.l, x2: W - M.r, y1: Y(v), y2: Y(v), stroke: "var(--viz-grid)", "stroke-width": 1 }, g); const t = mk("text", { x: M.l - 6, y: Y(v) + 4, "font-size": 11, "text-anchor": "end", fill: "var(--viz-muted)", style: "font-variant-numeric:tabular-nums" }, g); t.textContent = fmt(v, opt.y.dec ?? (yt.step < 1 ? 1 : 0)) }
  if (xTicks) for (const v of xt.t) { const t = mk("text", { x: X(v), y: H - M.b + 15, "font-size": 11, "text-anchor": "middle", fill: "var(--viz-muted)", style: "font-variant-numeric:tabular-nums" }, g); t.textContent = fmt(v, opt.x.dec ?? (xt.step < 1 ? 1 : 0)) }
  mk("line", { x1: M.l, x2: W - M.r, y1: H - M.b, y2: H - M.b, stroke: "var(--viz-axis)" }, g);
  const xl = mk("text", { x: W - M.r, y: H - 4, "font-size": 11, "text-anchor": "end", fill: "var(--viz-muted)" }, g); xl.textContent = opt.x.unit ? `${opt.x.label} [${opt.x.unit}]` : opt.x.label;
  const yl = mk("text", { x: 4, y: 12, "font-size": 11, fill: "var(--viz-muted)" }, g); yl.textContent = opt.y.unit ? `${opt.y.label || ""} [${opt.y.unit}]`.trim() : (opt.y.label || "");
}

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
  const col = roleColor;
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
      const pa = mk("path", { d, fill: "none", stroke: col(s), "stroke-width": s.role === "true" || s.role === "main" ? 2.6 : 2, "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": isDash(s) ? "5 4" : "" }, g);
      if (!isDash(s) && opt.animate !== false) { pa.setAttribute("pathLength", "1"); pa.setAttribute("class", "vz-in") }
      const last = s.data[s.data.length - 1]; ends.push({ s, y: Y(last[1]) });
      if (S.length >= 2) { const li = document.createElement("li"); li.innerHTML = `<i class="${isDash(s) ? "dash" : ""}" style="background:${col(s)};color:${col(s)}"></i>${s.name}`; leg.appendChild(li) }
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
  if (opt.animate !== false) playWhenSeen(host);
  draw(); return api;
}

/** histChart(host, opt) —— 分布（誤差の分布など）。系列ごとに棒を重ね、平均と SD の線を引く。棒に触れると区間と数。
 * opt: {title, id, x:{label, unit, dec}, y:{label:"件数"}, bins:20 | binWidth:2, height,
 *       series:[{name, role:"est"|..., values:[...]}], ref:[{x:0, label:"0"}], stats:true}
 */
export function histChart(host, opt) {
  const W = 640, H = opt.height || 240, M = { l: 50, r: 24, t: 24, b: 34 };
  const F = frame(host, opt, W, H); const S = opt.series; opt.y = opt.y || { label: "件数" };
  const all = S.flatMap(s => s.values); let lo = opt.x.min ?? Math.min(...all), hi = opt.x.max ?? Math.max(...all);
  const bw = opt.binWidth || (niceTicks(lo, hi, opt.bins || 20).step); lo = Math.floor(lo / bw) * bw; hi = Math.ceil(hi / bw) * bw + (hi % bw === 0 ? bw : 0);
  const nb = Math.max(1, Math.round((hi - lo) / bw)); const counts = S.map(s => { const c = new Array(nb).fill(0); for (const v of s.values) { const i = Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / bw))); c[i]++ } return c });
  const ymax = Math.max(1, ...counts.flat()) * 1.1, xr = [lo, hi], yr = [0, ymax];
  const X = x => M.l + (x - lo) / (hi - lo) * (W - M.l - M.r), Y = y => H - M.b - y / ymax * (H - M.t - M.b);
  const g = mk("g", {}, F.svg); axes(g, W, H, M, xr, yr, X, Y, opt);
  const stat = v => { const m = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1)); return { m, sd } };
  S.forEach((s, k) => { const c = counts[k], col = roleColor(s);
    c.forEach((n, i) => { if (!n) return; const r = mk("rect", { x: X(lo + i * bw) + .5, y: Y(n), width: Math.max(1, X(lo + (i + 1) * bw) - X(lo + i * bw) - 1), height: Y(0) - Y(n), fill: col, "fill-opacity": S.length > 1 ? .45 : .8, class: "vz-bar vz-growy", style: `animation-delay:${(i / nb * .5).toFixed(2)}s` }, g);
      r.addEventListener("pointerenter", () => F.showTip(`${fmt(lo + i * bw, opt.x.dec ?? 1)}〜${fmt(lo + (i + 1) * bw, opt.x.dec ?? 1)} ${opt.x.unit || ""}<br><i style="background:${col}"></i>${s.name} <b>${n}</b> 件`, X(lo + (i + .5) * bw), Y(n)));
      r.addEventListener("pointerleave", F.hideTip) });
    if (opt.stats !== false && s.values.length > 2) { const { m, sd } = stat(s.values);
      for (const [v, lab, dash] of [[m, `平均 ${fmt(m, opt.x.dec ?? 1)}`, ""], [m - sd, "", "3 3"], [m + sd, `±SD ${fmt(sd, opt.x.dec ?? 1)}`, "3 3"]]) {
        if (v < lo || v > hi) continue; mk("line", { x1: X(v), x2: X(v), y1: M.t, y2: H - M.b, stroke: col, "stroke-width": dash ? 1.2 : 2, "stroke-dasharray": dash }, g);
        if (lab) { const t = mk("text", { x: X(v) + 4, y: M.t + 10 + k * 13, "font-size": 11, fill: col }, g); t.textContent = lab } } } });
  for (const r of opt.ref || []) { mk("line", { x1: X(r.x), x2: X(r.x), y1: M.t, y2: H - M.b, stroke: "var(--viz-muted)", "stroke-dasharray": "5 4" }, g); if (r.label) { const t = mk("text", { x: X(r.x) - 4, y: M.t - 6, "font-size": 10, "text-anchor": "end", fill: "var(--viz-muted)" }, g); t.textContent = r.label } }
  if (S.length > 1) F.legend(S);
  F.tb.onclick = () => { F.tw.hidden = !F.tw.hidden; F.tb.setAttribute("aria-pressed", String(!F.tw.hidden));
    if (!F.tw.hidden) F.tw.innerHTML = `<table class="vz-table"><thead><tr><th>${opt.x.label}（${opt.x.unit || ""}）</th>${S.map(s => `<th>${s.name}（件）</th>`).join("")}</tr></thead><tbody>` +
      counts[0].map((_, i) => `<tr><td>${fmt(lo + i * bw, opt.x.dec ?? 1)}〜${fmt(lo + (i + 1) * bw, opt.x.dec ?? 1)}</td>${counts.map(c => `<td>${c[i]}</td>`).join("")}</tr>`).join("") + "</tbody></table>" };
  return { svg: F.svg };
}

/** scatterChart(host, opt) —— 推定と真値の散布（x=y の線）か、BA 図（mode:"ba"：平均と差、偏りと ±1.96SD の帯）。点に触れると値と名前。
 * opt: {title, id, mode:"xy"|"ba", x:{label, unit, dec}, y:{label, unit, dec}, height, identity:true,
 *       series:[{name, role:"est", data:[[x, y, "名前"], ...]}]}
 */
export function scatterChart(host, opt) {
  const W = 640, H = opt.height || 320, M = { l: 54, r: 24, t: 24, b: 34 };
  const F = frame(host, opt, W, H); const ba = opt.mode === "ba";
  const S = opt.series.map(s => ({ ...s, pts: ba ? s.data.map(([a, b, n]) => [(a + b) / 2, b - a, n]) : s.data }));
  const xs = S.flatMap(s => s.pts.map(p => p[0])), ys = S.flatMap(s => s.pts.map(p => p[1]));
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (!ba && opt.identity !== false) { x0 = y0 = Math.min(x0, y0); x1 = y1 = Math.max(x1, y1) }
  const px = (x1 - x0) * .06 || 1, py = (y1 - y0) * .1 || 1; x0 -= px; x1 += px; y0 -= py; y1 += py;
  let bias = 0, sd = 0; if (ba) { const d = ys; bias = d.reduce((a, b) => a + b, 0) / d.length; sd = Math.sqrt(d.reduce((a, b) => a + (b - bias) ** 2, 0) / Math.max(1, d.length - 1)); y0 = Math.min(y0, bias - 2.2 * sd); y1 = Math.max(y1, bias + 2.2 * sd) }
  const X = x => M.l + (x - x0) / (x1 - x0) * (W - M.l - M.r), Y = y => H - M.b - (y - y0) / (y1 - y0) * (H - M.t - M.b);
  const g = mk("g", {}, F.svg); axes(g, W, H, M, [x0, x1], [y0, y1], X, Y, opt);
  if (!ba && opt.identity !== false) { const l = mk("line", { x1: X(x0), y1: Y(x0), x2: X(x1), y2: Y(x1), stroke: "var(--viz-muted)", "stroke-dasharray": "5 4" }, g); const t = mk("text", { x: X(x1) - 4, y: Y(x1) + 14, "font-size": 10, "text-anchor": "end", fill: "var(--viz-muted)" }, g); t.textContent = "x = y" }
  if (ba) { mk("rect", { x: M.l, y: Y(bias + 1.96 * sd), width: W - M.l - M.r, height: Y(bias - 1.96 * sd) - Y(bias + 1.96 * sd), fill: "var(--viz-grid)", opacity: .5 }, g);
    for (const [v, lab, w] of [[bias, `偏り ${fmt(bias, opt.y.dec ?? 1)}`, 2], [bias + 1.96 * sd, `+1.96SD ${fmt(bias + 1.96 * sd, opt.y.dec ?? 1)}`, 1.2], [bias - 1.96 * sd, `−1.96SD ${fmt(bias - 1.96 * sd, opt.y.dec ?? 1)}`, 1.2]]) {
      mk("line", { x1: M.l, x2: W - M.r, y1: Y(v), y2: Y(v), stroke: "var(--viz-ink2)", "stroke-width": w, "stroke-dasharray": w < 2 ? "4 3" : "" }, g); const t = mk("text", { x: W - M.r - 4, y: Y(v) - 4, "font-size": 11, "text-anchor": "end", fill: "var(--viz-ink2)" }, g); t.textContent = lab } }
  const SHAPES = ["circle", "rect", "diamond"];
  S.forEach((s, k) => { const col = roleColor(s), shape = s.shape || SHAPES[k % 3];
    s.pts.forEach(([x, y, n], i) => { const cx = X(x), cy = Y(y); let e;
      if (shape === "rect") e = mk("rect", { x: cx - 3.5, y: cy - 3.5, width: 7, height: 7 }, g);
      else if (shape === "diamond") e = mk("path", { d: `M${cx} ${cy - 4.5}L${cx + 4.5} ${cy}L${cx} ${cy + 4.5}L${cx - 4.5} ${cy}Z` }, g);
      else e = mk("circle", { cx, cy, r: 3.8 }, g);
      e.setAttribute("fill", col); e.setAttribute("fill-opacity", ".75"); e.setAttribute("stroke", "var(--viz-surface)"); e.setAttribute("stroke-width", ".8");
      e.setAttribute("class", "vz-pt vz-pop"); e.setAttribute("style", `animation-delay:${Math.min(1.2, i * 1.2 / s.pts.length).toFixed(2)}s`);
      e.addEventListener("pointerenter", () => F.showTip(`${n ? `<b>${n}</b><br>` : ""}<i style="background:${col}"></i>${s.name}<br>${ba ? "平均" : opt.x.label} <b>${fmt(x, opt.x.dec ?? 1)}</b> ${opt.x.unit || ""}<br>${ba ? "差" : opt.y.label} <b>${fmt(y, opt.y.dec ?? 1)}</b> ${opt.y.unit || ""}`, cx, cy));
      e.addEventListener("pointerleave", F.hideTip) }) });
  if (S.length > 1) F.legend(S);
  F.tb.onclick = () => { F.tw.hidden = !F.tw.hidden; F.tb.setAttribute("aria-pressed", String(!F.tw.hidden));
    if (!F.tw.hidden) F.tw.innerHTML = `<table class="vz-table"><thead><tr><th>系列</th><th>名前</th><th>${ba ? "平均" : opt.x.label}</th><th>${ba ? "差" : opt.y.label}</th></tr></thead><tbody>` +
      S.flatMap(s => s.pts.map(([x, y, n]) => `<tr><td>${s.name}</td><td>${n || ""}</td><td>${fmt(x, opt.x.dec ?? 1)}</td><td>${fmt(y, opt.y.dec ?? 1)}</td></tr>`)).join("") + "</tbody></table>" };
  return { svg: F.svg, bias, sd };
}

/** barHChart(host, opt) —— 横棒（条件別・項目別の比べ）。0 から。値は棒の端に書く。誤差の棒（err）も描ける。
 * opt: {title, id, x:{label, unit, dec}, height, sort:"desc"|"asc"|false,
 *       items:[{name, value, role:"est", err:1.2}], ref:{x, label}}
 */
export function barHChart(host, opt) {
  let I = [...opt.items]; if (opt.sort) I.sort((a, b) => opt.sort === "asc" ? a.value - b.value : b.value - a.value);
  const rowH = 26, W = 640, M = { l: 150, r: 64, t: 18, b: 34 }, H = opt.height || (M.t + M.b + I.length * rowH);
  const F = frame(host, opt, W, H); opt.y = opt.y || {};
  const vmax = Math.max(0, ...I.map(i => i.value + (i.err || 0))) * 1.08 || 1, vmin = Math.min(0, ...I.map(i => i.value - (i.err || 0)));
  const X = x => M.l + (x - vmin) / (vmax - vmin) * (W - M.l - M.r), Y = k => M.t + k * rowH;
  const g = mk("g", {}, F.svg); const xt = niceTicks(vmin, vmax, 5);
  for (const v of xt.t) { mk("line", { x1: X(v), x2: X(v), y1: M.t, y2: H - M.b, stroke: "var(--viz-grid)" }, g); const t = mk("text", { x: X(v), y: H - M.b + 15, "font-size": 11, "text-anchor": "middle", fill: "var(--viz-muted)" }, g); t.textContent = fmt(v, opt.x.dec ?? (xt.step < 1 ? 1 : 0)) }
  const xl = mk("text", { x: W - M.r, y: H - 4, "font-size": 11, "text-anchor": "end", fill: "var(--viz-muted)" }, g); xl.textContent = opt.x.unit ? `${opt.x.label} [${opt.x.unit}]` : opt.x.label;
  I.forEach((it, k) => { const col = roleColor(it.role || it.color ? it : { slot: 1 }), y = Y(k) + 4, h = rowH - 8;
    const nm = mk("text", { x: M.l - 8, y: y + h / 2 + 4, "font-size": 12, "text-anchor": "end", fill: "var(--viz-ink2)" }, g); nm.textContent = it.name;
    const r = mk("rect", { x: X(Math.min(0, it.value)), y, width: Math.abs(X(it.value) - X(0)), height: h, fill: col, "fill-opacity": .85, class: "vz-bar vz-grow", style: `animation-delay:${(k * .06).toFixed(2)}s` }, g);
    if (it.err) mk("line", { x1: X(it.value - it.err), x2: X(it.value + it.err), y1: y + h / 2, y2: y + h / 2, stroke: "var(--viz-ink)", "stroke-width": 1.4 }, g);
    const t = mk("text", { x: X(Math.max(it.value, it.value + (it.err || 0))) + 5, y: y + h / 2 + 4, "font-size": 11, fill: "var(--viz-ink)", style: "font-variant-numeric:tabular-nums" }, g); t.textContent = fmt(it.value, opt.x.dec ?? 1) + (it.err ? ` ±${fmt(it.err, opt.x.dec ?? 1)}` : "");
    r.addEventListener("pointerenter", () => F.showTip(`<b>${it.name}</b><br>${opt.x.label} <b>${fmt(it.value, opt.x.dec ?? 1)}</b> ${opt.x.unit || ""}${it.err ? `（±${fmt(it.err, opt.x.dec ?? 1)}${opt.errLabel ? " " + opt.errLabel : ""}）` : ""}`, X(it.value), y));
    r.addEventListener("pointerleave", F.hideTip) });
  mk("line", { x1: X(0), x2: X(0), y1: M.t, y2: H - M.b, stroke: "var(--viz-ink)", "stroke-width": 1.2 }, g);
  if (opt.ref) { mk("line", { x1: X(opt.ref.x), x2: X(opt.ref.x), y1: M.t - 4, y2: H - M.b, stroke: "var(--viz-muted)", "stroke-dasharray": "5 4" }, g); const t = mk("text", { x: X(opt.ref.x) + 4, y: M.t - 4, "font-size": 10, fill: "var(--viz-muted)" }, g); t.textContent = opt.ref.label || "" }
  F.tb.onclick = () => { F.tw.hidden = !F.tw.hidden; F.tb.setAttribute("aria-pressed", String(!F.tw.hidden));
    if (!F.tw.hidden) F.tw.innerHTML = `<table class="vz-table"><thead><tr><th>項目</th><th>${opt.x.label}（${opt.x.unit || ""}）</th>${I.some(i => i.err) ? `<th>誤差${opt.errLabel ? "（" + opt.errLabel + "）" : ""}</th>` : ""}</tr></thead><tbody>` +
      I.map(i => `<tr><td>${i.name}</td><td>${fmt(i.value, opt.x.dec ?? 1)}</td>${I.some(j => j.err) ? `<td>${i.err ? fmt(i.err, opt.x.dec ?? 1) : "—"}</td>` : ""}</tr>`).join("") + "</tbody></table>" };
  return { svg: F.svg };
}

/** heatChart(host, opt) —— 空間の分布（平面・断面）や日 × 時刻の一覧。色の目盛りつき。マスに触れると位置と値。
 * opt: {title, x:{label, unit, dec}, y:{label, unit, dec}, v:{label, unit, dec}, xs:[中心…], ys:[中心…], values:[行＝y][列＝x]（null は抜き）,
 *       stops:["#…"…]（packs/scales.json の段）, range:[下, 上], aspect:"equal", flipY:true（上が小さい値）, yNames:["3/8（水）"…], height}
 */
export function heatChart(host, opt) {
  const nx = opt.xs.length, ny = opt.ys.length, W = 640, M = { l: opt.yNames ? 84 : 50, r: 74, t: 24, b: 34 }, step = (a) => a.length > 1 ? Math.abs(a[1] - a[0]) : 1;
  const sx = step(opt.xs), sy = step(opt.ys), x0 = Math.min(...opt.xs) - sx / 2, x1 = Math.max(...opt.xs) + sx / 2, y0 = Math.min(...opt.ys) - sy / 2, y1 = Math.max(...opt.ys) + sy / 2;
  let pw = W - M.l - M.r, ph = opt.height ? opt.height - M.t - M.b : 220; if (opt.aspect === "equal") { ph = pw * (y1 - y0) / (x1 - x0); if (ph > 420) { ph = 420; pw = ph * (x1 - x0) / (y1 - y0) } }
  const H = Math.round(ph + M.t + M.b), F = frame(host, opt, W, H), R = M.l + pw, X = x => M.l + (x - x0) / (x1 - x0) * pw, Y = y => opt.flipY ? M.t + (y - y0) / (y1 - y0) * ph : M.t + ph - (y - y0) / (y1 - y0) * ph;
  const S = opt.stops.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), [lo, hi] = opt.range, N = 48, rgb = t => { t = Math.max(0, Math.min(1, t)) * (S.length - 1); const i = Math.min(S.length - 2, Math.floor(t)), f = t - i; return `rgb(${S[i].map((c, k) => Math.round(c + (S[i + 1][k] - c) * f))})` };
  const g = mk("g", {}, F.svg), lev = Array.from({ length: N }, () => []), cw = pw / nx + .4, ch = ph / ny + .4;   // 同じ色のマスを 1 本の道にまとめる（数千マスでも軽い）
  opt.values.forEach((r, j) => r.forEach((v, i) => { if (v == null) return; const k = Math.max(0, Math.min(N - 1, Math.floor((v - lo) / (hi - lo || 1) * N))); lev[k].push(`M${(X(opt.xs[i]) - pw / nx / 2).toFixed(1)} ${(Y(opt.ys[j]) - ph / ny / 2).toFixed(1)}h${cw.toFixed(1)}v${ch.toFixed(1)}h${(-cw).toFixed(1)}z`) }));
  lev.forEach((d, k) => { if (d.length) mk("path", { d: d.join(""), fill: rgb((k + .5) / N), class: "vz-pop" }, g) });
  const txt = (x, y, s, a = "middle", f = "var(--viz-muted)") => { const t = mk("text", { x, y, "font-size": 11, "text-anchor": a, fill: f, style: "font-variant-numeric:tabular-nums" }, g); t.textContent = s };
  const nm = a => a.unit ? `${a.label || ""} [${a.unit}]`.trim() : (a.label || ""), xt = niceTicks(x0, x1, 6), yt = niceTicks(y0, y1, 5), vt = niceTicks(lo, hi, 5);
  for (const v of xt.t) if (v >= x0 - 1e-9 && v <= x1 + 1e-9) txt(X(v), M.t + ph + 15, fmt(v, opt.x.dec ?? (xt.step < 1 ? 1 : 0)));
  if (opt.yNames) { const k = Math.max(1, Math.ceil(ny / 16)); opt.yNames.forEach((n, j) => { if (j % k === 0) txt(M.l - 6, Y(opt.ys[j]) + 4, n, "end") }) } else for (const v of yt.t) if (v >= y0 - 1e-9 && v <= y1 + 1e-9) txt(M.l - 6, Y(v) + 4, fmt(v, opt.y.dec ?? (yt.step < 1 ? 1 : 0)), "end");
  txt(R, H - 4, nm(opt.x), "end"); txt(4, 12, nm(opt.y), "start"); txt(W - 2, 12, nm(opt.v), "end");
  for (let k = 0; k < N; k++) mk("rect", { x: R + 14, y: M.t + ph * (1 - (k + 1) / N), width: 10, height: ph / N + .5, fill: rgb((k + .5) / N) }, g);
  for (const v of vt.t) if (v >= lo - 1e-9 && v <= hi + 1e-9) txt(R + 28, M.t + ph * (1 - (v - lo) / (hi - lo || 1)) + 4, fmt(v, opt.v.dec ?? (vt.step < 1 ? 1 : 0)), "start");
  const box = mk("rect", { width: cw, height: ch, fill: "none", stroke: "var(--viz-ink)", "stroke-width": 1.5, visibility: "hidden" }, g), hit = mk("rect", { x: M.l, y: M.t, width: pw, height: ph, fill: "transparent" }, g), dec = opt.v.dec ?? 1;
  const near = (a, v) => a.reduce((b, c, i) => Math.abs(c - v) < Math.abs(a[b] - v) ? i : b, 0), yn = j => opt.yNames ? opt.yNames[j] : `${opt.y.label || "縦"} <b>${fmt(opt.ys[j], opt.y.dec ?? 1)}</b> ${opt.y.unit || ""}`;
  const move = e => { const b = F.svg.getBoundingClientRect(), px = (e.clientX - b.left) / b.width * W, py = (e.clientY - b.top) / b.height * H, i = near(opt.xs, x0 + (px - M.l) / pw * (x1 - x0)), j = near(opt.ys, opt.flipY ? y0 + (py - M.t) / ph * (y1 - y0) : y1 - (py - M.t) / ph * (y1 - y0)), v = opt.values[j][i], cx = X(opt.xs[i]), cy = Y(opt.ys[j]);
    box.setAttribute("x", cx - cw / 2); box.setAttribute("y", cy - ch / 2); box.setAttribute("visibility", "visible"); F.showTip(`${opt.x.label || "横"} <b>${fmt(opt.xs[i], opt.x.dec ?? 1)}</b> ${opt.x.unit || ""}<br>${yn(j)}<br>${opt.v.label || "値"} <b>${v == null ? "値なし" : fmt(v, dec)}</b> ${v == null ? "" : opt.v.unit || ""}`, cx, cy) };
  hit.addEventListener("pointermove", move); hit.addEventListener("pointerdown", move); hit.addEventListener("pointerleave", () => { box.setAttribute("visibility", "hidden"); F.hideTip() });
  F.tb.onclick = () => { F.tw.hidden = !F.tw.hidden; F.tb.setAttribute("aria-pressed", String(!F.tw.hidden)); const kx = Math.ceil(nx / 24), ky = Math.ceil(ny / 60), I = opt.xs.map((_, i) => i).filter(i => i % kx === 0);
    if (!F.tw.hidden) F.tw.innerHTML = `<table class="vz-table"><thead><tr><th>${nm(opt.y)} ＼ ${nm(opt.x)}</th>${I.map(i => `<th>${fmt(opt.xs[i], opt.x.dec ?? 1)}</th>`).join("")}</tr></thead><tbody>` + opt.ys.map((y, j) => j % ky ? "" : `<tr><td>${opt.yNames ? opt.yNames[j] : fmt(y, opt.y.dec ?? 1)}</td>${I.map(i => `<td>${opt.values[j][i] == null ? "—" : fmt(opt.values[j][i], dec)}</td>`).join("")}</tr>`).join("") + "</tbody></table>" };
  return { svg: F.svg };
}

/** chartFromSpec(host, spec) —— dataplots の interactive=True が書く JSON（{kind:"line"|"hist"|"scatter"|"ba"|"barh"|"heat", ...}）から描く */
export function chartFromSpec(host, spec) {
  const k = spec.kind; if (k === "line") return lineChart(host, spec); if (k === "hist") return histChart(host, spec);
  if (k === "scatter") return scatterChart(host, { ...spec, mode: "xy" }); if (k === "ba") return scatterChart(host, { ...spec, mode: "ba" });
  if (k === "barh") return barHChart(host, spec); if (k === "heat") return heatChart(host, spec); host.textContent = "知らない種類のグラフ：" + k;
}

// ---------- 書き出し用：CSS の変数を実の色に置き換えた SVG の文字列 ----------
export function svgForExport(svg) {
  const cs = getComputedStyle(svg.closest(".vz") || svg); const c = svg.cloneNode(true);
  for (const el of c.querySelectorAll("*")) for (const a of ["fill", "stroke"]) { const v = el.getAttribute(a); if (v && v.startsWith("var(")) el.setAttribute(a, cs.getPropertyValue(v.slice(4, -1).split(",")[0].trim()).trim() || v) }
  c.setAttribute("xmlns", NS); c.setAttribute("font-family", "Liberation Sans, Arial, Noto Sans CJK JP, sans-serif"); return c.outerHTML;
}
