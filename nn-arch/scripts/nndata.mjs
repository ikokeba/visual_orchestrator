// nndata.mjs —— 入力と出力の中身（画像・波形・2 次元配列・クラス・トークン）を SVG で描く（DOM なし、ブラウザと Node の両方）
// 層の定義に data を書くと、renderSVG とページが、層の面とわきのパネルにこの絵を出す。
//   {"kind":"image","gen":"face"}  {"kind":"mask","gen":"face_mask"}  {"kind":"wave","gen":"ppg"|"abp","values":[…],"unit":"mmHg"}
//   {"kind":"heatmap","values":[[…],…] または "channels":[{"name":"G","rows":[[…]]}],"signed":true}
//   {"kind":"classes","labels_ja":[…],"values":[…]}  {"kind":"tokens","tokens":[…]}   どれも "caption_ja" で説明を付けられる
const escD = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const f1 = v => (Math.round(v * 10) / 10).toString();
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("") };
export const PAL = {   // dataviz の既定の色（1 番の青と 2 番の橙）。発散は青↔灰↔橙、順序は青の明→暗
  light: { neg: "#2a78d6", pos: "#eb6834", mid: "#eef0f2", seq0: "#eef3fa", seq1: "#1d4f91", ink: "#1f2328", sub: "#626a73", line: "#c9ced4", panel: "#ffffff" },
  dark: { neg: "#3987e5", pos: "#d95926", mid: "#1a2532", seq0: "#0d1724", seq1: "#7fb6ff", ink: "#e8eef5", sub: "#8b98a8", line: "#2d3b4b", panel: "#07101c" },
};

// ---------- 例のデータを作る（決まった乱数なので毎回同じ絵になる） ----------
function rngf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
function faceAt(x, y) {    // x, y：0〜1。顔の領域を返す：0 背景、1 肌、2 髪、3 目、4 口、5 眉、6 服
  if (ell(x, y, .5, 1.12, .42, .3) < 1) return 6;
  if (ell(x, y, .5, .78, .09, .14) < 1 && y > .7) return 1;           // 首
  const f = ell(x, y, .5, .52, .27, .34);
  if (f < 1) { if (y < .3 && ell(x, y, .5, .42, .3, .3) < 1.08 && y < .33 - .05 * Math.cos((x - .5) * 6)) return 2;
    for (const ex of [.39, .61]) { if (ell(x, y, ex, .5, .055, .025) < 1) return 3; if (Math.abs(y - .43) < .012 && Math.abs(x - ex) < .06) return 5 }
    if (ell(x, y, .5, .72, .08, .022) < 1) return 4; return 1 }
  if (ell(x, y, .5, .44, .31, .32) < 1 && y < .55) return 2;
  return 0 }
const FACE_RGB = { 0: [.82, .86, .9], 1: [.93, .76, .64], 2: [.22, .17, .14], 3: [.15, .13, .13], 4: [.72, .38, .38], 5: [.3, .22, .18], 6: [.32, .44, .6] };
export const GEN = {
  face: (n = 40) => { const px = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (j + .5) / n, y = (i + .5) / n, k = faceAt(x, y); let c = FACE_RGB[k].slice();
      if (k === 1) { const s = .9 + .1 * (1 - ell(x, y, .45, .45, .4, .5)); c = c.map(v => v * clamp(s, .8, 1.02)); if (ell(x, y, .5, .62, .04, .06) < 1) c = c.map(v => v * .93) }
      px.push(c) } return { w: n, h: n, px } },
  face_mask: (n = 40) => { const px = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = faceAt((j + .5) / n, (i + .5) / n); px.push(k === 1 ? 1 : 0) } return { w: n, h: n, px } },
  ppg: (n = 200) => { const v = []; for (let j = 0; j < n; j++) { const ph = (j / n * 3.2) % 1; v.push(Math.exp(-(((ph - .22) / .08) ** 2)) + .38 * Math.exp(-(((ph - .52) / .1) ** 2))) } return v },
  abp: (n = 200) => { const v = []; for (let j = 0; j < n; j++) { const ph = (j / n * 3.2 + .03) % 1; v.push(76 + 42 * Math.exp(-(((ph - .2) / .09) ** 2)) + 10 * Math.exp(-(((ph - .48) / .08) ** 2)) - 6 * ph) } return v },
  // 拡散モデル：x_t = √ᾱ·x0 + √(1−ᾱ)·ε（ᾱ は余弦の予定表、t は 0〜1）。表示は [-1, 1] を [0, 1] に戻す
  noisy: (n = 32, t = .5, seed = 7) => { const f = GEN.face(n), r = rngf(seed), ab = Math.cos((t + .008) / 1.008 * Math.PI / 2) ** 2, g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()) };
    return { w: n, h: n, px: f.px.map(c => c.map(v => clamp(((Math.sqrt(ab) * (2 * v - 1) + Math.sqrt(1 - ab) * g()) + 1) / 2))) } },
  noise: (n = 32, seed = 9) => { const r = rngf(seed), g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()) }; const px = []; for (let i = 0; i < n * n; i++) px.push([0, 0, 0].map(() => clamp(.5 + .22 * g()))); return { w: n, h: n, px } },
  feature: (h = 14, w = 14, seed = 3) => { const r = rngf(seed), c = [...Array(5)].map(() => [r() * w, r() * h, 2 + 3 * r(), r() < .5 ? -1 : 1]); return [...Array(h)].map((_, i) => [...Array(w)].map((_, j) => c.reduce((s, [x, y, s2, g]) => s + g * Math.exp(-((j - x) ** 2 + (i - y) ** 2) / (2 * s2 * s2)), 0))) },
};
export function resolve(d) {   // gen の名前から中身を作る
  if (!d) return null; const o = { ...d };
  if (o.kind === "tokens" && o.words && !o.tokens) o.tokens = o.words.map(w => typeof w === "string" ? w : w.w);   // 色つきの語のブロック（3D）の words を、SVG の語の列にも使う
  if (o.kind === "steps") o.frames = (o.frames || []).map(f => resolve({ kind: "image", ...f }));
  if (o.gen && GEN[o.gen]) { const g = GEN[o.gen](...(o.args || [])); if (o.kind === "wave") o.values ??= g; else if (o.kind === "heatmap") o.values ??= g; else Object.assign(o, g) }
  return o }

// ---------- 描く：dataSVG(d, x, y, w, h, {dark, patent, compact}) → SVG の断片 ----------
export function dataSVG(d0, X, Y, W, H, o = {}) {
  const d = resolve(d0), P = o.dark ? PAL.dark : PAL.light, pat = !!o.patent, out = [], lw = o.lw ?? (W / 160);
  const ink = pat ? "#000" : P.ink, sub = pat ? "#000" : P.sub;
  if (!d) return "";
  if (d.kind === "steps") {   // 過程の帯：小さな画像を矢印でつなぎ、下に名前
    const n = d.frames.length, gap = W * .045, cw = Math.min((W - gap * (n - 1)) / n, H * .78), x0 = X + (W - (cw * n + gap * (n - 1))) / 2, fs = Math.min(H * .13, cw * .2);
    d.frames.forEach((f, i) => { const x = x0 + i * (cw + gap); out.push(dataSVG(f, x, Y, cw, cw, { ...o, compact: true }));
      if (d.labels && d.labels[i] !== undefined) out.push(`<text x="${f1(x + cw / 2)}" y="${f1(Y + cw + fs * 1.3)}" font-size="${f1(fs)}" text-anchor="middle" fill="${sub}">${escD(d.labels[i])}</text>`);
      if (i < n - 1) { const ax = x + cw + gap * .15, bx = x + cw + gap * .85, ay = Y + cw / 2; out.push(`<path d="M${f1(ax)} ${f1(ay)} L${f1(bx)} ${f1(ay)} M${f1(bx - gap * .25)} ${f1(ay - gap * .22)} L${f1(bx)} ${f1(ay)} L${f1(bx - gap * .25)} ${f1(ay + gap * .22)}" fill="none" stroke="${sub}" stroke-width="${f1(lw * 1.2)}"/>`) } });
    return out.join("") }
  if (d.kind === "patches") {   // 画像をパッチに分けたところ：パッチの境目に隙間を入れる
    out.push(dataSVG({ ...d, kind: "image" }, X, Y, W, H, o)); const g = d.grid || 8, sw = Math.max(lw * 1.6, W / g * .12);
    for (let k = 1; k < g; k++) { const x = X + k * W / g, y = Y + k * H / g; out.push(`<path d="M${f1(x)} ${f1(Y)} L${f1(x)} ${f1(Y + H)} M${f1(X)} ${f1(y)} L${f1(X + W)} ${f1(y)}" stroke="${pat ? "#fff" : (o.dark ? PAL.dark.panel : "#ffffff")}" stroke-width="${f1(sw)}"/>`) }
    if (pat) out.push(`<rect x="${f1(X)}" y="${f1(Y)}" width="${f1(W)}" height="${f1(H)}" fill="none" stroke="#000" stroke-width="${f1(lw)}"/>`);
    return out.join("") }
  if (d.kind === "image" || d.kind === "mask") {
    const cw = W / d.w, ch = H / d.h;
    for (let i = 0; i < d.h; i++) { let j = 0; while (j < d.w) {   // 同じ色が続くところは 1 本の長方形にまとめる
      const col = pix(d, i, j, pat, P); let k = j + 1; while (k < d.w && pix(d, i, k, pat, P) === col) k++;
      if (col !== "none") out.push(`<rect x="${f1(X + j * cw)}" y="${f1(Y + i * ch)}" width="${f1((k - j) * cw + .3)}" height="${f1(ch + .3)}" fill="${col}"/>`); j = k } }
    out.push(`<rect x="${f1(X)}" y="${f1(Y)}" width="${f1(W)}" height="${f1(H)}" fill="none" stroke="${pat ? "#000" : P.line}" stroke-width="${f1(lw)}"/>`);
  } else if (d.kind === "wave") {
    const v = d.values, lo = Math.min(...v), hi = Math.max(...v), pad = H * .12, sy = (H - 2 * pad) / ((hi - lo) || 1);
    const pts = v.map((y, j) => `${f1(X + j / (v.length - 1) * W)},${f1(Y + H - pad - (y - lo) * sy)}`).join(" ");
    out.push(`<line x1="${f1(X)}" y1="${f1(Y + H - pad * .4)}" x2="${f1(X + W)}" y2="${f1(Y + H - pad * .4)}" stroke="${pat ? "#000" : P.line}" stroke-width="${f1(lw * .8)}"/>`);
    out.push(`<polyline points="${pts}" fill="none" stroke="${pat ? "#000" : (d.color || (o.dark ? "#7fb6ff" : "#2a78d6"))}" stroke-width="${f1(lw * 2)}" stroke-linejoin="round"/>`);
    if (d.ref) { const q = d.ref.map((y, j) => `${f1(X + j / (d.ref.length - 1) * W)},${f1(Y + H - pad - (y - lo) * sy)}`).join(" "); out.push(`<polyline points="${q}" fill="none" stroke="${sub}" stroke-width="${f1(lw * 1.2)}" stroke-dasharray="${f1(lw * 3)} ${f1(lw * 2)}"/>`) }
    if (d.unit && !o.compact) out.push(`<text x="${f1(X)}" y="${f1(Y + pad * .7)}" font-size="${f1(H * .09)}" fill="${sub}">${f1(hi)} ${escD(d.unit)}</text>`);
  } else if (d.kind === "heatmap") {
    const chans = d.channels || [{ name: "", rows: d.values }], gap = chans.length > 1 ? H * .05 : 0, hh = (H - gap * (chans.length - 1)) / chans.length;
    let m = 0; for (const c of chans) for (const r of c.rows) for (const v of r) m = Math.max(m, Math.abs(v)); m = d.range || m || 1;
    chans.forEach((c, k) => { const y0 = Y + k * (hh + gap), R = c.rows.length, C = c.rows[0].length, cw = W / C, rh = hh / R;
      if (pat) { // 特許：行ごとの線（滝の図）
        c.rows.forEach((r, i) => { const yc = y0 + (i + .5) * rh; out.push(`<polyline points="${r.map((v, j) => `${f1(X + (j + .5) * cw)},${f1(yc - v / m * rh * .45)}`).join(" ")}" fill="none" stroke="#000" stroke-width="${f1(lw)}"/>`) });
      } else c.rows.forEach((r, i) => r.forEach((v, j) => out.push(`<rect x="${f1(X + j * cw)}" y="${f1(y0 + i * rh)}" width="${f1(cw + .25)}" height="${f1(rh + .25)}" fill="${cmap(v / m, d.signed !== false && !d.relu, P)}"/>`)));
      out.push(`<rect x="${f1(X)}" y="${f1(y0)}" width="${f1(W)}" height="${f1(hh)}" fill="none" stroke="${pat ? "#000" : P.line}" stroke-width="${f1(lw)}"/>`);
      if (c.name && !o.compact) out.push(`<text x="${f1(X - W * .02)}" y="${f1(y0 + hh / 2 + hh * .12)}" font-size="${f1(Math.min(hh * .4, W * .07))}" text-anchor="end" fill="${sub}" font-weight="600">${escD(c.name)}</text>`) });
  } else if (d.kind === "classes") {
    const L = d.labels_ja || d.labels || [], v = d.values, n = v.length, rh = H / n, bw = W * .42, fs = Math.min(rh * .45, W * .085), mx = Math.max(...v);
    v.forEach((p, i) => { const y = Y + i * rh; out.push(`<text x="${f1(X + W * .5)}" y="${f1(y + rh * .62)}" font-size="${f1(fs)}" text-anchor="end" fill="${ink}">${escD(L[i] ?? i)}</text>`);
      out.push(`<rect x="${f1(X + W * .53)}" y="${f1(y + rh * .2)}" width="${f1(Math.max(.5, bw * p / mx))}" height="${f1(rh * .6)}" rx="${f1(Math.min(2, rh * .15))}" fill="${pat ? "#fff" : (p === mx ? (o.dark ? "#3987e5" : "#2a78d6") : (o.dark ? "#3a4a5e" : "#b9c6d6"))}" ${pat ? `stroke="#000" stroke-width="${f1(lw)}"` : ""}/>`);
      out.push(`<text x="${f1(X + W * .55 + bw * p / mx)}" y="${f1(y + rh * .62)}" font-size="${f1(fs * .85)}" fill="${sub}">${Math.round(p * 100)}%</text>`) });
  } else if (d.kind === "tokens") {
    const t = d.tokens, n = t.length, cw = W / n, fs = Math.min(H * .32, cw * .32);
    t.forEach((s, i) => { out.push(`<rect x="${f1(X + i * cw + cw * .06)}" y="${f1(Y + H * .25)}" width="${f1(cw * .88)}" height="${f1(H * .5)}" rx="${f1(H * .08)}" fill="${pat ? "#fff" : (o.dark ? "#1a2532" : "#eef3fa")}" stroke="${pat ? "#000" : (o.dark ? "#3987e5" : "#2a78d6")}" stroke-width="${f1(lw)}"/>`);
      out.push(`<text x="${f1(X + (i + .5) * cw)}" y="${f1(Y + H * .5 + fs * .36)}" font-size="${f1(fs)}" text-anchor="middle" fill="${ink}">${escD(s)}</text>`) });
  }
  return out.join("") }
function pix(d, i, j, pat, P) { const v = d.px[i * d.w + j];
  if (d.kind === "mask") return pat ? (v > .5 ? "#000" : "none") : (v > .5 ? (d.color || "#1baf7a") : "#f3f5f7");
  const [r, g, b] = v; if (pat) return (.3 * r + .59 * g + .11 * b) < .45 ? "#000" : "none";
  const q = x => Math.round(clamp(x) * 15) * 17;   // 色を 16 段にまとめて、長方形を減らす
  return "#" + [r, g, b].map(x => q(x).toString(16).padStart(2, "0")).join("") }
export function cmap(t, signed, P) { t = clamp(t, -1, 1); if (signed) return t < 0 ? mix(P.mid, P.neg, -t) : mix(P.mid, P.pos, t); return mix(P.seq0, P.seq1, clamp(t)) }
/** 1 枚の SVG 文書にする（three.js の面に貼るときなど） */
export function dataDoc(d, W, H, o = {}) { const bg = o.bg ?? (o.dark ? PAL.dark.panel : "#ffffff");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Noto Sans CJK JP, Noto Sans JP, sans-serif">${bg === "none" ? "" : `<rect width="${W}" height="${H}" fill="${bg}"/>`}${dataSVG(d, o.pad ?? 0, o.pad ?? 0, W - 2 * (o.pad ?? 0), H - 2 * (o.pad ?? 0), o)}</svg>` }
/** 面に貼るのに向く種類か（波形・クラス・トークンはわきのパネルだけに出す） */
export const onFace = d => d && ["image", "mask", "heatmap", "patches"].includes(d.kind);
/** パネルの縦横比（幅 1 に対する高さ） */
export const aspect = d => { if (!d) return 1; if (d.kind === "steps") return .3; if (d.kind === "image" || d.kind === "mask" || d.kind === "patches") { const r = resolve(d); return r.h / r.w } if (d.kind === "wave") return .5; if (d.kind === "classes") return .14 * d.values.length + .04; if (d.kind === "tokens") return .26;
  if (d.kind === "heatmap") { const ch = d.channels ? d.channels.length : 1, rows = d.channels ? d.channels[0].rows : d.values; return Math.min(1.1, Math.max(.3, ch * rows.length / rows[0].length * 1.6 + (ch - 1) * .05)) } return .6 };
