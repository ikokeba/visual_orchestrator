// 元：/mnt/project-files/famous-papers/report/life/section.html の <script>（k4 は「===== k4」から）（2026-12-03 に写した切り出し。元が正。）

(function () {
'use strict';
// ===== CORE-START（計算だけ。DOM を使わない） =====
var HH = { gNa: 120, gK: 36, gL: 0.3, vNa: -115, vK: 12, vL: -10.613, C: 1 };
function hhPhi(T) { return Math.pow(3, (T - 6.3) / 10); }
function hhDtFor(phi) { return phi > 3 ? 0.01 / Math.ceil(phi / 3) : 0.01; }
function hhRates(u, phi, r) {
  var V = -u + 1e-9;
  r[0] = phi * 0.1 * (V + 25) / (Math.exp((V + 25) / 10) - 1);
  r[1] = phi * 4 * Math.exp(V / 18);
  r[2] = phi * 0.07 * Math.exp(V / 20);
  r[3] = phi / (Math.exp((V + 30) / 10) + 1);
  r[4] = phi * 0.01 * (V + 10) / (Math.exp((V + 10) / 10) - 1);
  r[5] = phi * 0.125 * Math.exp(V / 80);
}
// u = -V（脱分極が正、静止 0 mV）。y = [u, m, h, n]
function hhRhs(y, phi, r, d) {
  hhRates(y[0], phi, r);
  var u = y[0], m = y[1], h = y[2], n = y[3], V = -u;
  var iion = HH.gNa * m * m * m * h * (V - HH.vNa) + HH.gK * n * n * n * n * (V - HH.vK) + HH.gL * (V - HH.vL);
  d[0] = iion / HH.C;            // du/dt = -dV/dt = +iion/C
  d[1] = r[0] * (1 - m) - r[1] * m;
  d[2] = r[2] * (1 - h) - r[3] * h;
  d[3] = r[4] * (1 - n) - r[5] * n;
}
function hhRest(phi) {
  var r = [0, 0, 0, 0, 0, 0]; hhRates(0, phi, r);
  return [r[0] / (r[0] + r[1]), r[2] / (r[2] + r[3]), r[4] / (r[4] + r[5])];
}
// RK4。full=true なら全時刻を返す。stop50=true なら 50 mV を超えた時点で打ち切る。
function hhRun(u0, tEnd, dt, phi, full, stop50) {
  var N = Math.round(tEnd / dt), rest = hhRest(phi);
  var y = [u0, rest[0], rest[1], rest[2]], r = [0, 0, 0, 0, 0, 0];
  var k1 = [0, 0, 0, 0], k2 = [0, 0, 0, 0], k3 = [0, 0, 0, 0], k4 = [0, 0, 0, 0], yt = [0, 0, 0, 0];
  var out = null, peak = u0, i, j;
  if (full) { out = { t: new Float64Array(N + 1), u: new Float64Array(N + 1), m: new Float64Array(N + 1), h: new Float64Array(N + 1), n: new Float64Array(N + 1) };
    out.t[0] = 0; out.u[0] = y[0]; out.m[0] = y[1]; out.h[0] = y[2]; out.n[0] = y[3]; }
  for (i = 1; i <= N; i++) {
    hhRhs(y, phi, r, k1);
    for (j = 0; j < 4; j++) yt[j] = y[j] + 0.5 * dt * k1[j];
    hhRhs(yt, phi, r, k2);
    for (j = 0; j < 4; j++) yt[j] = y[j] + 0.5 * dt * k2[j];
    hhRhs(yt, phi, r, k3);
    for (j = 0; j < 4; j++) yt[j] = y[j] + dt * k3[j];
    hhRhs(yt, phi, r, k4);
    for (j = 0; j < 4; j++) y[j] += dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
    if (y[0] > peak) peak = y[0];
    if (full) { out.t[i] = i * dt; out.u[i] = y[0]; out.m[i] = y[1]; out.h[i] = y[2]; out.n[i] = y[3]; }
    if (stop50 && y[0] > 50) return { peak: peak };
  }
  if (full) { out.peak = peak; return out; }
  return { peak: peak };
}
function hhThreshold(phi, dt, iters) {
  var lo = 0, hi = 60, mid, k;
  if (hhRun(hi, 15, dt, phi, false, true).peak <= 50) return null;
  if (hhRun(lo, 15, dt, phi, false, true).peak > 50) return 0;
  for (k = 0; k < iters; k++) {
    mid = (lo + hi) / 2;
    if (hhRun(mid, 15, dt, phi, false, true).peak > 50) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}
var HH_SWEEP = (function () { var d = [], i; for (i = 0; i < 13; i++) d.push(6 * i / 12); for (i = 0; i < 12; i++) d.push(6.05 + 0.55 * i / 11); for (i = 0; i < 14; i++) d.push(7 + 13 * i / 13); return d; })();
function hhSweep(phi, dt) { return HH_SWEEP.map(function (x) { return hhRun(x, 15, dt, phi, false, false).peak; }); }
function hhSolve(u0, T) {
  var phi = hhPhi(T), dt = hhDtFor(phi), s = hhRun(u0, 12, dt, phi, true, false), n = s.t.length, i;
  var gna = new Float64Array(n), gk = new Float64Array(n), a = 0, b = 0, mM = 0, hM = 1, nM = 0;
  for (i = 0; i < n; i++) {
    gna[i] = HH.gNa * Math.pow(s.m[i], 3) * s.h[i]; gk[i] = HH.gK * Math.pow(s.n[i], 4);
    if (gna[i] > gna[a]) a = i; if (gk[i] > gk[b]) b = i;
    if (s.m[i] > mM) mM = s.m[i]; if (s.h[i] < hM) hM = s.h[i]; if (s.n[i] > nM) nM = s.n[i];
  }
  s.gna = gna; s.gk = gk; s.phi = phi; s.dt = dt;
  s.gnaPk = gna[a]; s.tGna = s.t[a]; s.gkPk = gk[b]; s.tGk = s.t[b]; s.mMax = mM; s.hMin = hM; s.nMax = nM;
  return s;
}

// ---- Michaelis–Menten：E + S <=> ES -> E + P（質量作用）。陰的な 2 次の Rosenbrock 法（ROS2）で刻みを自動調整 ----
var MM_E0 = 1e-3, MM_SEED = 20131913, MM_S0S = [2.6, 5.2, 10.4, 20.8, 41.6, 83.3, 166.7, 333.0];
var MM_T = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
var MM_Z = [-0.440203, -1.767414, 1.091565, -0.231318, 0.727474, -0.606297, 0.073054, -0.147136, -0.954504, -1.176498, -1.428813, 0.683149, 0.288162, -2.213879, -0.223575, 0.404057, -0.147528, -0.779269, 0.306664, -1.649631, 1.425122, 0.526349, -1.137114, 0.125269, 0.177086, 1.077747, 0.741156, -0.815224, 0.537846, 0.473968, -0.112137, -0.188134, 1.019635, 0.283126, -0.396838, 0.135156, 0.23593, -0.740948, -0.252179, -1.199207, -0.741087, -0.114536, 0.904327, -0.304434, 0.44801, 0.268633, 0.29644, 1.22958, 0.045145, -0.951961, -1.180884, -0.376521, 1.339081, 1.390424, -0.687594, 0.091104, -1.043748, 0.796873, -1.042394, 1.362102, 0.264405, -0.715047, -0.092933, 0.279286, 1.082543, -0.126054, 0.032066, -0.396241, -1.100677, -0.092569, -0.968407, -0.206593, -1.297149, -0.079715, 0.041912, -1.087243, 1.308147, 0.924191, -0.110105, -0.510926, -0.229916, -0.027871, -0.796696, -1.826666, 0.914463, 0.677997, -0.027976, 0.846119];
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
function normals(seed, n) { var r = mulberry32(seed), z = [], u, v, m; while (z.length < n) { u = 1 - r(); v = r(); m = Math.sqrt(-2 * Math.log(u)); z.push(m * Math.cos(2 * Math.PI * v), m * Math.sin(2 * Math.PI * v)); } return z.slice(0, n); }
function mmPar(Km, Vmax) { var kcat = Vmax / MM_E0, km1 = 100 * kcat; return { kcat: kcat, km1: km1, k1: (km1 + kcat) / Km }; }
function mmF(y, p, d) { var e = MM_E0 - y[1], f = p.k1 * e * y[0] - p.km1 * y[1]; d[0] = -f; d[1] = f - p.kcat * y[1]; }
function ros2(y, h, p, out) {
  var g = 1 + 1 / Math.SQRT2, e = MM_E0 - y[1], s = y[0];
  var j11 = -p.k1 * e, j12 = p.k1 * s + p.km1, j21 = p.k1 * e, j22 = -(p.k1 * s + p.km1 + p.kcat);
  var a11 = 1 - g * h * j11, a12 = -g * h * j12, a21 = -g * h * j21, a22 = 1 - g * h * j22, det = a11 * a22 - a12 * a21;
  var f0 = [0, 0], f1 = [0, 0], k1 = [0, 0], k2 = [0, 0];
  mmF(y, p, f0);
  k1[0] = (a22 * f0[0] - a12 * f0[1]) / det; k1[1] = (-a21 * f0[0] + a11 * f0[1]) / det;
  mmF([y[0] + h * k1[0], y[1] + h * k1[1]], p, f1);
  var b0 = f1[0] - 2 * k1[0], b1 = f1[1] - 2 * k1[1];
  k2[0] = (a22 * b0 - a12 * b1) / det; k2[1] = (-a21 * b0 + a11 * b1) / det;
  out[0] = y[0] + 1.5 * h * k1[0] + 0.5 * h * k2[0]; out[1] = y[1] + 1.5 * h * k1[1] + 0.5 * h * k2[1];
}
// s0 から出発して、times（昇順）での生成物 P の濃さ [mM]
function mmP(s0, times, Km, Vmax) {
  var p = mmPar(Km, Vmax), y = [s0, 0], t = 0, h = 1e-7, res = [], a = [0, 0], b = [0, 0], c = [0, 0], i, err, fac, tgt;
  for (i = 0; i < times.length; i++) {
    tgt = times[i];
    while (t < tgt - 1e-15) {
      if (t + h > tgt) h = tgt - t;
      ros2(y, h, p, a); ros2(y, h / 2, p, b); ros2(b, h / 2, p, c);
      err = Math.max(Math.abs(a[0] - c[0]) / (1e-9 + 1e-8 * Math.abs(c[0])), Math.abs(a[1] - c[1]) / (1e-10 + 1e-7 * Math.abs(c[1]) + 1e-9));
      if (err <= 1) { y[0] = c[0]; y[1] = c[1]; t += h; }
      fac = Math.min(4, Math.max(0.2, 0.9 * Math.pow(1 / Math.max(err, 1e-12), 1 / 3)));
      h *= fac;
    }
    res.push(s0 - y[0] - y[1]);
  }
  return res;
}
function polySlope(x, y) { var n = x.length, mx = 0, my = 0, i, sxx = 0, sxy = 0; for (i = 0; i < n; i++) { mx += x[i]; my += y[i]; } mx /= n; my /= n; for (i = 0; i < n; i++) { sxx += (x[i] - mx) * (x[i] - mx); sxy += (x[i] - mx) * (y[i] - my); } return { slope: sxy / sxx, icpt: my - sxy / sxx * mx }; }
// 8 濃度の初速度（最初の 5 分、30 秒ごと 11 点の直線の傾き）。z は 88 個の標準正規乱数
function mmData(Km, Vmax, noise, Smax, z) {
  var S = MM_S0S.map(function (s) { return s * Smax / 333; }), rows = [], v0 = [], fits = [];
  S.forEach(function (s0, i) {
    var p = mmP(s0, MM_T, Km, Vmax), q = p.map(function (x, k) { return x + noise * z[i * 11 + k]; }), f = polySlope(MM_T, q);
    rows.push(q); v0.push(f.slope); fits.push(f);
  });
  return { S: S, rows: rows, v0: v0, fits: fits };
}
function mmModel(S, V, K) { return V * S / (K + S); }
// curve_fit 相当（Levenberg–Marquardt）と標準誤差
function mmFit(S, v) {
  var n = S.length, V = 1.2 * Math.max.apply(null, v), K = S[Math.floor(n / 2)], lam = 1e-3, it, i, ssr, cur;
  function sse(V, K) { var s = 0, i, r; for (i = 0; i < n; i++) { r = v[i] - mmModel(S[i], V, K); s += r * r; } return s; }
  cur = sse(V, K);
  for (it = 0; it < 300; it++) {
    var a = 0, b = 0, c = 0, g1 = 0, g2 = 0, d1, d2, r;
    for (i = 0; i < n; i++) { d1 = S[i] / (K + S[i]); d2 = -V * S[i] / ((K + S[i]) * (K + S[i])); r = v[i] - V * d1; a += d1 * d1; b += d1 * d2; c += d2 * d2; g1 += d1 * r; g2 += d2 * r; }
    var A = a * (1 + lam), C = c * (1 + lam), det = A * C - b * b, dV = (C * g1 - b * g2) / det, dK = (-b * g1 + A * g2) / det;
    var nV = V + dV, nK = Math.max(K + dK, 1e-6), ns = sse(nV, nK);
    if (ns < cur) { var conv = Math.abs(cur - ns) < 1e-18 + 1e-14 * cur; V = nV; K = nK; cur = ns; lam = Math.max(lam / 5, 1e-12); if (conv && it > 3) break; } else { lam *= 5; if (lam > 1e12) break; }
  }
  var a2 = 0, b2 = 0, c2 = 0, d1b, d2b, mean = 0, sst = 0;
  for (i = 0; i < n; i++) { d1b = S[i] / (K + S[i]); d2b = -V * S[i] / ((K + S[i]) * (K + S[i])); a2 += d1b * d1b; b2 += d1b * d2b; c2 += d2b * d2b; mean += v[i]; }
  mean /= n; for (i = 0; i < n; i++) sst += (v[i] - mean) * (v[i] - mean);
  var det2 = a2 * c2 - b2 * b2, s2 = cur / (n - 2);
  return { V: V, K: K, seV: Math.sqrt(s2 * c2 / det2), seK: Math.sqrt(s2 * a2 / det2), r2: 1 - cur / sst, rmse: Math.sqrt(cur / n) };
}
function mmLB(S, v) {
  var x = [], y = [], i; for (i = 0; i < S.length; i++) if (v[i] > 0) { x.push(1 / S[i]); y.push(1 / v[i]); }
  if (x.length < 3) return null;
  var f = polySlope(x, y); if (!(f.icpt > 0) || !(f.slope > 0)) return { V: NaN, K: NaN, slope: f.slope, icpt: f.icpt, x: x, y: y };
  return { V: 1 / f.icpt, K: f.slope / f.icpt, slope: f.slope, icpt: f.icpt, x: x, y: y };
}
// ===== CORE-END =====

// ===== UI =====
var $ = function (id) { return document.getElementById(id); };
var reduce = false;
try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
function cssColors() {
  var cs = getComputedStyle(document.documentElement), g = function (n, d) { var v = cs.getPropertyValue(n).trim(); return v || d; };
  return { fg: g('--fg', '#1a2230'), mute: g('--mute', '#6b7280'), line: g('--line', '#d6dae1'), bg: g('--bg', '#ffffff'), acc: g('--acc', '#1d5fa8'), acc2: g('--acc2', '#c4561a'), warn: g('--warn', '#b45309'), ok: g('--ok', '#15803d') };
}
function niceTicks(lo, hi, n) {
  var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n))), e = span / n / step;
  if (e >= 7.5) step *= 10; else if (e >= 3.5) step *= 5; else if (e >= 1.5) step *= 2;
  var t = [], v = Math.ceil(lo / step - 1e-9) * step; while (v <= hi + step * 1e-9) { t.push(Math.abs(v) < step * 1e-9 ? 0 : v); v += step; }
  return { t: t, step: step };
}
function fmtTick(v, step) { var d = step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step))); return v.toFixed(d); }
// o: {h, xr, yr, xlabel, ylabel, series:[{x,y,color,w,dash,pts,r,label}], vlines:[{x,color,dash,label}], hlines:[{y,color,dash}], texts:[{x,y,s,color,align}], legend:true}
function draw(cv, o) {
  var C = cssColors(), dpr = window.devicePixelRatio || 1, W = Math.max(200, cv.clientWidth || 300), H = o.h || 240;
  cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  var L = 50, R = 12, T = o.legend ? 30 : 14, B = 38, pw = W - L - R, ph = H - T - B;
  var xr = o.xr, yr = o.yr;
  var X = function (x) { return L + (x - xr[0]) / (xr[1] - xr[0]) * pw; }, Y = function (y) { return T + ph - (y - yr[0]) / (yr[1] - yr[0]) * ph; };
  var col = function (c) { return C[c] || c; };
  ctx.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif'; ctx.lineWidth = 1;
  var tx = niceTicks(xr[0], xr[1], Math.max(3, Math.floor(pw / 80))), ty = niceTicks(yr[0], yr[1], Math.max(3, Math.floor(ph / 45)));
  ctx.strokeStyle = C.line; ctx.fillStyle = C.mute; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  tx.t.forEach(function (v) { var x = Math.round(X(v)) + .5; ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke(); ctx.fillText(fmtTick(v, tx.step), x, T + ph + 4); });
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ty.t.forEach(function (v) { var y = Math.round(Y(v)) + .5; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke(); ctx.fillText(fmtTick(v, ty.step), L - 5, y); });
  ctx.strokeStyle = C.mute; ctx.strokeRect(L + .5, T + .5, pw, ph);
  ctx.fillStyle = C.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(o.xlabel || '', L + pw / 2, H - 2);
  ctx.save(); ctx.translate(12, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textBaseline = 'top'; ctx.fillText(o.ylabel || '', 0, -4); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(L, T, pw, ph); ctx.clip();
  (o.hlines || []).forEach(function (h) { ctx.strokeStyle = col(h.color || 'mute'); ctx.setLineDash(h.dash || [4, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(L, Y(h.y)); ctx.lineTo(L + pw, Y(h.y)); ctx.stroke(); });
  (o.vlines || []).forEach(function (v) { ctx.strokeStyle = col(v.color || 'mute'); ctx.setLineDash(v.dash || [4, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(v.x), T); ctx.lineTo(X(v.x), T + ph); ctx.stroke(); });
  ctx.setLineDash([]);
  (o.series || []).forEach(function (s) {
    var c = col(s.color || 'fg'); ctx.globalAlpha = s.alpha == null ? 1 : s.alpha;
    if (s.pts) { ctx.fillStyle = c; s.x.forEach(function (xv, i) { ctx.beginPath(); ctx.arc(X(xv), Y(s.y[i]), s.r || 3, 0, 6.2832); ctx.fill(); }); }
    else { ctx.strokeStyle = c; ctx.lineWidth = s.w || 2; ctx.setLineDash(s.dash || []); ctx.beginPath(); s.x.forEach(function (xv, i) { if (i) ctx.lineTo(X(xv), Y(s.y[i])); else ctx.moveTo(X(xv), Y(s.y[i])); }); ctx.stroke(); ctx.setLineDash([]); }
    ctx.globalAlpha = 1;
  });
  ctx.restore();
  ctx.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
  (o.vlines || []).forEach(function (v) { if (v.label) { ctx.fillStyle = col(v.color || 'mute'); ctx.textAlign = v.right ? 'right' : 'left'; ctx.textBaseline = 'top'; ctx.fillText(v.label, X(v.x) + (v.right ? -4 : 4), T + 3 + (v.dy || 0)); } });
  (o.texts || []).forEach(function (t) { ctx.fillStyle = col(t.color || 'fg'); ctx.textAlign = t.align || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t.s, X(t.x), Y(t.y)); });
  if (o.legend) {
    var x = L, y = 14; ctx.textBaseline = 'middle';
    (o.series || []).filter(function (s) { return s.label; }).forEach(function (s) {
      var wd = ctx.measureText(s.label).width + 34; if (x + wd > W - 4 && x > L) { x = L; y += 0; }
      ctx.strokeStyle = col(s.color || 'fg'); ctx.fillStyle = col(s.color || 'fg'); ctx.lineWidth = 2; ctx.setLineDash(s.dash || []);
      if (s.pts) { ctx.beginPath(); ctx.arc(x + 9, y, 3.5, 0, 6.2832); ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y); ctx.stroke(); }
      ctx.setLineDash([]); ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.fillText(s.label, x + 22, y); x += wd;
    });
  }
}
function pad(a, f0, f1) { var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a), d = (hi - lo) || 1; return [lo - d * f0, hi + d * f1]; }
function f(x, d) { return x.toFixed(d); }
var redraws = [];
function onRedraw(fn) { redraws.push(fn); }
(function () {
  var tm = null; var again = function () { clearTimeout(tm); tm = setTimeout(function () { redraws.forEach(function (fn) { fn(); }); }, 80); };
  window.addEventListener('resize', again);
  try { var mq = window.matchMedia('(prefers-color-scheme: dark)'); (mq.addEventListener ? mq.addEventListener('change', again) : mq.addListener(again)); } catch (e) {}
  try { new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] }); } catch (e) {}
})();

// ===== k4 Hodgkin–Huxley =====
(function () {
  var sU = $('k4-u0'), sT = $('k4-T'), cache = { T: null, thr: null, sweep: null, exact: false }, timer = null, lastRun = null;
  function stepsOf(T) { return { phi: hhPhi(T), dt: hhDtFor(hhPhi(T)) }; }
  function exact() {
    var T = +sT.value, p = stepsOf(T);
    cache = { T: T, thr: hhThreshold(p.phi, p.dt, 30), sweep: hhSweep(p.phi, p.dt), exact: true }; render();
  }
  function render() {
    var u0 = +sU.value, T = +sT.value;
    $('k4-u0v').textContent = f(u0, 1) + ' mV'; $('k4-Tv').textContent = f(T, 1) + ' °C';
    var s = hhSolve(u0, T); lastRun = s;
    var spike = s.peak > 50, ok = cache.exact && cache.T === T;
    var tt = Array.prototype.slice.call(s.t);
    var stride = Math.max(1, Math.round(s.t.length / 600)), ts = [], us = [], ms = [], hs = [], ns = [], gn = [], gk = [];
    for (var i = 0; i < s.t.length; i += stride) { ts.push(s.t[i]); us.push(s.u[i]); ms.push(s.m[i]); hs.push(s.h[i]); ns.push(s.n[i]); gn.push(s.gna[i]); gk.push(s.gk[i]); }
    var yr = pad([].concat(us, [0, 100]), .08, .1); yr[0] = Math.min(yr[0], -20);
    draw($('k4-cA'), { h: 230, xr: [0, 12], yr: [yr[0], Math.max(yr[1], 115)], xlabel: '時間 [ms]', ylabel: 'u [mV]', series: [{ x: ts, y: us, color: 'acc', w: 2.2 }], hlines: [{ y: 0, color: 'mute' }] });
    draw($('k4-cB'), { h: 230, xr: [0, 12], yr: [0, 1.05], xlabel: '時間 [ms]', ylabel: '開いている割合', legend: true, series: [{ x: ts, y: ms, color: 'fg', w: 2, label: 'm' }, { x: ts, y: hs, color: 'acc2', w: 2, dash: [6, 3], label: 'h' }, { x: ts, y: ns, color: 'acc', w: 2, dash: [2, 3], label: 'n' }] });
    var gm = Math.max(40, Math.max.apply(null, gn) * 1.1, Math.max.apply(null, gk) * 1.1);
    draw($('k4-cC'), { h: 230, xr: [0, 12], yr: [0, Math.ceil(gm / 10) * 10], xlabel: '時間 [ms]', ylabel: 'g [mS/cm²]', legend: true, series: [{ x: ts, y: gn, color: 'acc2', w: 2, label: 'g_Na' }, { x: ts, y: gk, color: 'acc', w: 2, dash: [5, 3], label: 'g_K' }] });
    var o = { h: 230, xr: [0, 20], yr: [-5, 125], xlabel: '最初の脱分極 u0 [mV]', ylabel: '最大の脱分極 [mV]', series: [], vlines: [] };
    if (ok) { o.series.push({ x: HH_SWEEP, y: cache.sweep, color: 'fg', w: 1.6 }, { x: HH_SWEEP, y: cache.sweep, color: 'fg', pts: true, r: 2.5 });
      if (cache.thr != null) o.vlines.push({ x: cache.thr, color: 'warn', dash: [4, 3], label: 'しきい値 ' + f(cache.thr, 2) + ' mV', dy: 0 }); }
    else o.texts = [{ x: 10, y: 60, s: '計算中…', color: 'mute', align: 'center' }];
    o.series.push({ x: [Math.min(u0, 20)], y: [s.peak], color: 'acc', pts: true, r: 6 });
    draw($('k4-cD'), o);
    var st = $('k4-r-state'); st.textContent = spike ? '起こる' : '起こらない'; st.className = spike ? 'ok' : 'warn';
    $('k4-r-peak').textContent = f(s.peak, 1) + ' mV';
    $('k4-r-thr').textContent = !ok ? '計算中…' : (cache.thr == null ? '60 mV まででは起こらない' : f(cache.thr, 2) + ' mV');
    $('k4-r-gna').textContent = f(s.gnaPk, 1) + ' mS/cm²（' + f(s.tGna, 2) + ' ms）';
    $('k4-r-gk').textContent = f(s.gkPk, 1) + ' mS/cm²（' + f(s.tGk, 2) + ' ms）';
    $('k4-r-gate').textContent = f(s.mMax, 3) + ' ／ ' + f(s.hMin, 3) + ' ／ ' + f(s.nMax, 3);
    $('k4-cA').setAttribute('aria-label', '膜電位のずれの時間変化。最大 ' + f(s.peak, 1) + ' ミリボルト');
  }
  function schedule() { cache.exact = cache.exact && cache.T === +sT.value; render(); if (!cache.exact || cache.T !== +sT.value) { clearTimeout(timer); timer = setTimeout(exact, 140); } }
  sU.addEventListener('input', render);
  sT.addEventListener('input', function () { cache.exact = false; schedule(); });
  $('k4-reset').addEventListener('click', function () { sU.value = 15; sT.value = 6.3; cache.exact = false; schedule(); });
  onRedraw(render);
  cache.exact = false; exact();
  window.__k4 = null;
})();

// ===== k5 Michaelis–Menten =====
(function () {
  var sK = $('k5-km'), sV = $('k5-vm'), sN = $('k5-sd'), sS = $('k5-sm'), view = 2, seed = null, zs = MM_Z, timer = null;
  function setView(v) { view = v; [1, 2, 3].forEach(function (i) { $('k5-v' + i).setAttribute('aria-pressed', i === v ? 'true' : 'false'); }); render(); }
  function compute() {
    var Km = +sK.value, Vm = +sV.value, sd = +sN.value, Sm = +sS.value;
    var d = mmData(Km, Vm, sd, Sm, zs), fit = mmFit(d.S, d.v0), lb = mmLB(d.S, d.v0);
    return { Km: Km, Vm: Vm, sd: sd, Sm: Sm, d: d, fit: fit, lb: lb };
  }
  function render() {
    var r = compute(), d = r.d, fit = r.fit, lb = r.lb;
    $('k5-kmv').textContent = f(r.Km, 1) + ' mM'; $('k5-vmv').textContent = f(r.Vm, 2); $('k5-sdv').textContent = f(r.sd, 3); $('k5-smv').textContent = r.Sm + ' mM';
    var cv = $('k5-c'), o;
    if (view === 1) {
      $('k5-title').textContent = '生成物 P の濃さ [mM]（最初の 5 分。点が測定値、線が初速度の直線）';
      var all = [].concat.apply([], d.rows), ser = [], txt = [], lastY = -1e9, n = d.S.length, i, ymax = Math.max.apply(null, all) * 1.08 + 1e-9;
      for (i = 0; i < n; i++) {
        var a = .35 + .65 * i / (n - 1);
        ser.push({ x: [0, 5], y: [d.fits[i].icpt, d.fits[i].icpt + 5 * d.fits[i].slope], color: 'acc', w: 1.4, alpha: a });
        ser.push({ x: MM_T, y: d.rows[i], color: 'acc', pts: true, r: 2.6, alpha: a });
      }
      for (i = n - 1; i >= 0; i--) { var yy = d.fits[i].icpt + 5 * d.fits[i].slope; if (Math.abs(yy - lastY) > ymax * .06) { txt.push({ x: 5.08, y: yy, s: f(d.S[i], d.S[i] < 10 ? 1 : 0) + ' mM', color: 'fg' }); lastY = yy; } }
      o = { h: 300, xr: [0, 6.2], yr: [Math.min(0, Math.min.apply(null, all) * 1.1), ymax], xlabel: '時間 [min]', ylabel: 'P [mM]', series: ser, texts: txt };
    } else if (view === 2) {
      $('k5-title').textContent = '初速度 v₀ [mM/min] と基質の濃さ [S] [mM]';
      var sx = [], sy = [], tx = [], ty = [], k, xm = r.Sm * 1.04;
      for (k = 0; k <= 200; k++) { var x = xm * k / 200; sx.push(x); sy.push(mmModel(x, fit.V, fit.K)); tx.push(x); ty.push(mmModel(x, r.Vm, r.Km)); }
      var ym = Math.max(r.Vm, fit.V, Math.max.apply(null, d.v0)) * 1.2;
      o = { h: 300, xr: [0, xm], yr: [0, ym], xlabel: '基質の最初の濃さ [S] [mM]', ylabel: 'v₀ [mM/min]', legend: true,
        series: [{ x: tx, y: ty, color: 'mute', w: 1.5, dash: [5, 4], label: '真の式' }, { x: sx, y: sy, color: 'acc2', w: 2.2, label: '当てはめた式' }, { x: d.S, y: d.v0, color: 'fg', pts: true, r: 4.5, label: '測定した初速度' }],
        hlines: [{ y: fit.V, color: 'mute' }], vlines: [{ x: fit.K, color: 'mute', label: 'Km ' + f(fit.K, 1) + ' mM', right: false, dy: 0 }], texts: [{ x: xm * .98, y: fit.V * 1.04, s: 'Vmax ' + f(fit.V, 3), color: 'fg', align: 'right' }] };
    } else {
      $('k5-title').textContent = '逆数の図：1/v₀ [min/mM] と 1/[S] [1/mM]';
      if (!lb) { o = { h: 300, xr: [0, 1], yr: [0, 1], xlabel: '1/[S]', ylabel: '1/v₀', texts: [{ x: .5, y: .5, s: '初速度が 0 以下の点が多く、描けません', color: 'mute', align: 'center' }] }; }
      else {
        var xmax = Math.max.apply(null, lb.x) * 1.08, ymx = Math.max.apply(null, lb.y), lines = [];
        ymx = Math.max(ymx, lb.icpt + lb.slope * xmax * 0, 0) * 1.15;
        var yl = Math.min(ymx, Math.max(lb.icpt + lb.slope * xmax, 0) * 1.0 + 0) ; ymx = Math.max(ymx, lb.icpt + lb.slope * xmax) * 1.05;
        o = { h: 300, xr: [0, xmax], yr: [0, ymx], xlabel: '1/[S]　[1/mM]', ylabel: '1/v₀　[min/mM]', legend: true,
          series: [{ x: [0, xmax], y: [1 / r.Vm, 1 / r.Vm + r.Km / r.Vm * xmax], color: 'mute', w: 1.5, dash: [5, 4], label: '真の直線' }, { x: [0, xmax], y: [lb.icpt, lb.icpt + lb.slope * xmax], color: 'acc2', w: 2.2, label: '最小二乗の直線' }, { x: lb.x, y: lb.y, color: 'fg', pts: true, r: 4.5, label: '測定した初速度の逆数' }] };
      }
    }
    draw(cv, o);
    $('k5-r-km').textContent = f(fit.K, 2) + ' ± ' + f(fit.seK, 2) + ' mM（' + f(r.Km, 1) + '）';
    $('k5-r-vm').textContent = f(fit.V, 4) + ' ± ' + f(fit.seV, 4) + ' mM/min（' + f(r.Vm, 2) + '）';
    $('k5-r-r2').textContent = f(fit.r2, 5) + ' ／ ' + f(fit.rmse, 4) + ' mM/min';
    $('k5-r-lb').textContent = lb && isFinite(lb.K) ? f(lb.K, 1) + ' mM ／ ' + f(lb.V, 3) + ' mM/min' : '求まらない';
    var tv = mmModel(d.S[0], r.Vm, r.Km);
    $('k5-r-thin').textContent = f(d.v0[0], 4) + ' mM/min（' + f(tv, 4) + '、' + f((d.v0[0] / tv - 1) * 100, 1) + ' %）';
    $('k5-r-seed').textContent = seed == null ? '種 ' + MM_SEED + '（numpy、論文の再現）' : '種 ' + seed + '（自前の乱数）';
    cv.setAttribute('aria-label', 'Michaelis–Menten の図。当てはめの Km は ' + f(fit.K, 1) + ' mM、Vmax は ' + f(fit.V, 3) + ' mM/min');
  }
  function sched() { clearTimeout(timer); timer = setTimeout(render, 0); }
  [sK, sV, sN, sS].forEach(function (s) { s.addEventListener('input', render); });
  [1, 2, 3].forEach(function (i) { $('k5-v' + i).addEventListener('click', function () { setView(i); }); });
  $('k5-again').addEventListener('click', function () { seed = (Math.floor(Math.random() * 1e9) + 1); zs = normals(seed, 88); render(); });
  $('k5-reset').addEventListener('click', function () { sK.value = 16.7; sV.value = 0.76; sN.value = 0.02; sS.value = 333; seed = null; zs = MM_Z; render(); });
  onRedraw(render);
  render();
})();

})();
