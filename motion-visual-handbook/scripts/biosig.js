/* biosig.js — 生体信号の波形（心電図 ECG・脈波 PPG・顔の rPPG）を、模式の SVG にする共通の部品（visual-orchestrator の kit）。
 * スライド（kit/slides の図）と資料（handbook の図）で同じ形の波形を使うためのもの。数値の測定結果のグラフは mathplot.js を使う。
 *   BIOSIG.wave({kind:"ecg"|"ppg"|"rppg", w:600, h:160, hr:72, delay:0, beats:2.2, color:"var(--c-fg)", marks:true})
 *     → {svg, pts}  pts は点の位置（図の幅・高さに対する 0〜1）：start（左端の基線）・end・r1, r2…（R 波の頂点）・foot1…（脈波の立ち上がり）・peak1…
 *   BIOSIG.ecg(t,hr) / BIOSIG.ppg(t,hr) … 1 拍の形（t は ms。拍の頭からの時間）
 * 形は教科書の模式（ガウスの山の和）。測った波形ではないので、数値の主張には使わない。
 * 読み込み：<script> で BIOSIG が入る。node では module.exports。 */
(function (root) {
  "use strict";
  const G = (t, m, s, a) => a * Math.exp(-((t - m) * (t - m)) / (2 * s * s));
  /* 心電図 1 拍（ms）：P・Q・R・S・T */
  function ecg(t, hr) { const T = 60000 / (hr || 72); t = ((t % T) + T) % T;
    return G(t, 90, 22, .12) + G(t, 182, 7, -.14) + G(t, 200, 8, 1) + G(t, 218, 8, -.25) + G(t, 430, 45, .28); }
  /* 指先の脈波 1 拍（ms）：立ち上がり（拍の頭）から、収縮期の山と、重複切痕のあとの小さい山 */
  function ppg(t, hr) { const T = 60000 / (hr || 72); t = ((t % T) + T) % T;
    const up = t < 120 ? .5 - .5 * Math.cos(Math.PI * t / 120) : 0;
    const v = t < 120 ? up : Math.exp(-(t - 120) / 260) * .92 + .08 * Math.exp(-(t - 120) / 60) + G(t, 360, 45, .16);
    return Math.max(0, v * (1 - Math.min(1, Math.max(0, (t - T + 60) / 60)))); }
  /* 顔の rPPG：指先より振幅が小さく、なめらかで、少し雑音が乗る */
  function rppg(t, hr) { const T = 60000 / (hr || 72); const b = ppg(t, hr); const k = Math.sin(t / 37) * .03 + Math.sin(t / 13.7) * .015; return b * .9 + k; }
  const F = { ecg, ppg, rppg };
  function wave(o) {
    o = Object.assign({ kind: "ecg", w: 600, h: 160, hr: 72, delay: 0, beats: 2.2, color: "var(--c-fg)", sw: 3, marks: false, accent: "var(--c-acc)", pad: 10 }, o || {});
    const T = 60000 / o.hr, span = T * o.beats, f = F[o.kind] || ecg, n = 400, pad = o.pad, W = o.w, H = o.h;
    const lo = o.kind === "ecg" ? -.3 : -.05, hi = o.kind === "ecg" ? 1.05 : 1.05;
    const X = t => pad + (W - 2 * pad) * t / span, Y = v => H - pad - (H - 2 * pad) * (v - lo) / (hi - lo);
    const t0 = o.kind === "ecg" ? 0 : -o.delay; let d = "";
    for (let i = 0; i <= n; i++) { const t = span * i / n; const v = o.kind === "ecg" ? f(t - 0, o.hr) : f(t + t0 - 200 + 0, o.hr) * (t + t0 - 200 >= 0 || o.delay === 0 ? 1 : 1); d += (i ? "L" : "M") + X(t).toFixed(1) + " " + Y(v).toFixed(1); }
    const pts = { start: [X(0) / W, Y(0) / H], end: [X(span) / W, Y(0) / H] }; let marks = "";
    for (let k = 0; k * T < span; k++) {
      if (o.kind === "ecg") { const t = k * T + 200; if (t < span) { pts["r" + (k + 1)] = [X(t) / W, Y(1) / H]; if (o.marks) marks += `<circle cx="${X(t).toFixed(1)}" cy="${Y(1).toFixed(1)}" r="5" fill="${o.accent}"/>`; } }
      else { const t = k * T + 200 + o.delay; if (t < span) { pts["foot" + (k + 1)] = [X(t) / W, Y(0) / H]; pts["peak" + (k + 1)] = [X(t + 150) / W, Y(f(150, o.hr)) / H]; if (o.marks) marks += `<circle cx="${X(t).toFixed(1)}" cy="${Y(0).toFixed(1)}" r="5" fill="${o.accent}"/>`; } }
    }
    const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${o.label || o.kind}"><path d="${d}" fill="none" stroke="${o.color}" stroke-width="${o.sw}" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${marks}</svg>`;
    return { svg, pts, X, Y, span };
  }
  const API = { ecg, ppg, rppg, wave };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.BIOSIG = API;
})(typeof window !== "undefined" ? window : globalThis);
