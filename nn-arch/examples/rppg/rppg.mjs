// rppg.mjs —— 顔の ROI ごとの RGB 輝度を合成し、時空間マップ（ΔI/I の 2 次元配列）を作り、小さな CNN で脈波を推論する
// ブラウザと Node の両方で動く（DOM なし）。学習用のデータもこのファイルで作るので、ページと学習の前提が食い違わない。
export const FS = 30;            // カメラのフレームレート [Hz]
export const AMP = 0.004;        // 緑の脈動の大きさ（ΔI/I、額）。マップはこの値で割って 1 前後にそろえる
export const ROIS = [            // a：脈動の強さ（灌流の目安）、d：脈の遅れ [s]、sh：明るさの係数、px：画素数の目安、side：左右（頭の回転で逆向きに明るさが変わる）
  { id: "forehead", ja: "額",         a: 1.00, d: 0.000, sh: 1.00, px: 1.0, side: 0 },
  { id: "templeL",  ja: "左こめかみ", a: 0.80, d: 0.008, sh: 0.86, px: 0.5, side: -1 },
  { id: "templeR",  ja: "右こめかみ", a: 0.80, d: 0.008, sh: 0.86, px: 0.5, side: 1 },
  { id: "cheekL",   ja: "左頬",       a: 1.10, d: 0.020, sh: 0.95, px: 0.9, side: -1 },
  { id: "cheekR",   ja: "右頬",       a: 1.10, d: 0.020, sh: 0.95, px: 0.9, side: 1 },
  { id: "nose",     ja: "鼻",         a: 0.60, d: 0.015, sh: 1.08, px: 0.6, side: 0 },
  { id: "chin",     ja: "あご",       a: 0.45, d: 0.030, sh: 0.90, px: 0.4, side: 0 },
];
export const CH = ["R", "G", "B"];
const I0 = [182, 124, 98];       // 肌の基準の明るさ（8 bit）
const KC = [0.35, 1.00, 0.55];   // 色ごとの脈動の強さ（血色素の吸収が強い緑で最大）

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const gauss = r => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) };
// 帯域を絞ったなめらかな乱数（いくつかの正弦波の和）
function smooth(r, n, f0, f1, k = 6) { const o = new Float32Array(n), comp = []; for (let i = 0; i < k; i++) comp.push([f0 + (f1 - f0) * r(), 2 * Math.PI * r(), 0.5 + r()]);
  const s = Math.sqrt(comp.reduce((q, c) => q + c[2] * c[2] / 2, 0)); for (let j = 0; j < n; j++) { let v = 0; for (const [f, p, a] of comp) v += a * Math.sin(2 * Math.PI * f * j / FS + p); o[j] = v / s } return o }
// 1 拍の形（位相 0〜1）：収縮期の山と、重複切痕のあとの小さな山
export const beatShape = ph => Math.exp(-(((ph - 0.20) / 0.075) ** 2)) + 0.38 * Math.exp(-(((ph - 0.50) / 0.10) ** 2)) + 0.12 * Math.exp(-(((ph - 0.05) / 0.06) ** 2));

/** simulate({seconds, hr, motion, light, noise, seed}) → {n, bvp, rgb[r][c], hrTrue}
 * motion：頭の動き（0〜1）、light：照明のゆらぎ（0〜1、脈拍の帯域のちらつきを含む）、noise：撮像のノイズ（0〜1） */
export function simulate(o = {}) {
  const sec = o.seconds ?? 20, n = Math.round(sec * FS), r = rng(o.seed ?? 1), hr = o.hr ?? 72, mo = o.motion ?? .4, li = o.light ?? .3, no = o.noise ?? .4;
  // 心拍の位相：呼吸による揺らぎ（0.25 Hz 前後）と、ゆっくりした変化
  const resp = 0.2 + 0.1 * r(), drift = smooth(r, n, 0.01, 0.05, 3); const ph = new Float64Array(n + 60); let p = r();
  const hrAt = j => hr * (1 + 0.035 * Math.sin(2 * Math.PI * resp * j / FS) + 0.03 * drift[Math.min(n - 1, Math.max(0, j))]);
  for (let j = 0; j < n + 60; j++) { ph[j] = p; p += hrAt(j - 30) / 60 / FS }
  const pulseAt = (j, d) => { const x = j + 30 - d * FS, i = Math.floor(x), f = x - i, q = ph[i] * (1 - f) + ph[i + 1] * f; return beatShape(q - Math.floor(q)) };
  const bvp = new Float32Array(n); for (let j = 0; j < n; j++) bvp[j] = pulseAt(j, 0);
  // 照明：ゆっくりした変化＋脈拍の帯域に入るちらつき（白い光なので RGB に同じ比で効く）
  const lSlow = smooth(r, n, 0.02, 0.3, 4), lBand = smooth(r, n, 0.7, 2.5, 3);
  const L = new Float32Array(n); for (let j = 0; j < n; j++) L[j] = 1 + li * (0.03 * lSlow[j] + 0.006 * lBand[j]);
  // 頭の動き：左右の回転で左右の ROI が逆向きに明るさを変え、てかり（白）も乗る
  const yaw = smooth(r, n, 0.2, 2.2, 6), nod = smooth(r, n, 0.2, 2.0, 5);
  const rgb = ROIS.map(R => { const g1 = R.side * (0.8 + 0.4 * r()), g2 = (R.id === "forehead" || R.id === "chin" ? 1 : 0.5) * (r() < .5 ? -1 : 1), sp = 0.4 + 0.6 * r();
    return CH.map((_, c) => { const out = new Float32Array(n), sd = no * 0.22 / Math.sqrt(R.px);
      for (let j = 0; j < n; j++) { const m = mo * 0.010 * (g1 * yaw[j] + g2 * nod[j]); const base = I0[c] * R.sh;
        const v = base * L[j] * (1 + m) * (1 - AMP * R.a * KC[c] * pulseAt(j, R.d)) + mo * 1.2 * sp * Math.max(0, yaw[j] * R.side + .3 * nod[j]) * (R.id === "nose" || R.id === "forehead" ? 1.4 : .5);
        out[j] = v + sd * gauss(r) } return out }) });
  return { n, bvp, rgb, hrTrue: hr, yaw, nod, L, motion: mo };
}

// 移動平均（中心、端は窓を縮める）
export function movmean(x, w) { const n = x.length, o = new Float32Array(n), h = w >> 1, cs = new Float64Array(n + 1); for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + x[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - h), b = Math.min(n, i + h + 1); o[i] = (cs[b] - cs[a]) / (b - a) } return o }
/** 時空間マップ：ROI × 時間 × RGB の ΔI/I（1 秒の移動平均で割って 1 を引く）を AMP で割る → Float32Array [3][R][n] */
export function stmap(sim) { const R = ROIS.length, n = sim.n, out = new Float32Array(3 * R * n);
  for (let c = 0; c < 3; c++) for (let k = 0; k < R; k++) { const x = sim.rgb[k][c], m = movmean(x, FS + 1); for (let j = 0; j < n; j++) out[(c * R + k) * n + j] = Math.max(-6, Math.min(6, (x[j] / m[j] - 1) / AMP)) }
  return out }
/** 正解の脈波を同じ前処理（平均を引いて標準偏差で割る） */
export function target(sim) { const m = movmean(sim.bvp, FS + 1), y = sim.bvp.map((v, j) => v - m[j]); return zs(y) }
export function zs(y) { let s = 0, q = 0; for (const v of y) { s += v; q += v * v } const mu = s / y.length, sd = Math.sqrt(Math.max(1e-12, q / y.length - mu * mu)); return Float32Array.from(y, v => (v - mu) / sd) }

// ---------- 推論（重みは学習済みの JSON）。conv2d：入力 {c,h,w,d}、重み [cout][cin][kh][kw] を平たくしたもの ----------
export function conv(x, L, relu) { const { cout, cin, kh, kw, padH = 0, padW = 0, dil = 1 } = L, W = L.w, B = L.b, ho = x.h + 2 * padH - (kh - 1), wo = x.w + 2 * padW - dil * (kw - 1), o = new Float32Array(cout * ho * wo);
  for (let co = 0; co < cout; co++) for (let i = 0; i < ho; i++) for (let j = 0; j < wo; j++) { let s = B[co];
    for (let ci = 0; ci < cin; ci++) for (let a = 0; a < kh; a++) { const ii = i + a - padH; if (ii < 0 || ii >= x.h) continue; const row = (ci * x.h + ii) * x.w, wb = ((co * cin + ci) * kh + a) * kw;
      for (let b = 0; b < kw; b++) { const jj = j + b * dil - padW; if (jj < 0 || jj >= x.w) continue; s += W[wb + b] * x.d[row + jj] } }
    o[(co * ho + i) * wo + j] = relu ? Math.max(0, s) : s }
  return { c: cout, h: ho, w: wo, d: o } }
/** forward(net, map, n) → {acts:[各層の出力], y:脈波} */
/** 入力の色を選ぶ：cin が 1 なら緑だけ（G の段）を取り出す */
export function pickInput(map, n, cin) { if (cin !== 1) return map; const R = ROIS.length; return map.slice(R * n, 2 * R * n) }
export function forward(net, map, n) { const cin = net.cin ?? 3; let x = { c: cin, h: ROIS.length, w: n, d: pickInput(map, n, cin) }; const acts = [x];
  net.layers.forEach((L, i) => { x = conv(x, L, i < net.layers.length - 1); acts.push(x) }); return { acts, y: zs(x.d) } }

// ---------- 評価：脈拍（スペクトルの山）と相関 ----------
export function hrFFT(y, lo = 40, hi = 180) { const n = y.length; let best = 0, bf = 0; for (let b = lo; b <= hi; b += 0.5) { const f = b / 60; let re = 0, im = 0; for (let j = 0; j < n; j++) { const a = 2 * Math.PI * f * j / FS; re += y[j] * Math.cos(a); im += y[j] * Math.sin(a) } const p = re * re + im * im; if (p > best) { best = p; bf = b } } return bf }
export function pearson(a, b) { const A = zs(a), B = zs(b); let s = 0; for (let i = 0; i < A.length; i++) s += A[i] * B[i]; return s / A.length }
/** 比べる方法：ROI を平均した緑の ΔI/I の符号を反転したもの */
export function greenBaseline(map, n) { const R = ROIS.length, y = new Float32Array(n); for (let k = 0; k < R; k++) for (let j = 0; j < n; j++) y[j] -= map[(1 * R + k) * n + j] / R; return zs(y) }
