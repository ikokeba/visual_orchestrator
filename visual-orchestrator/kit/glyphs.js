/* glyphs.js — 概要を伝える「代表的な構造の模式図」（visual-orchestrator の kit）。
 * そのページで言いたいことが「どんな仕組みか（概要）」のときに使う線画。内部の層・形・数を説明するなら nn-arch、
 * 測った値なら mathplot（dataviz の作法）、体や機器の配置なら anatomy-bio・scene3d の挿絵（kit/illust.md）。
 *   GLYPHS.draw(名前, {labels:"key"|"none"|"all", w, h}) → {svg, pts, w, h}   pts は点（0〜1）。結ぶ線の端に使える
 *   GLYPHS.list() → [{name, label, group}]
 * 名札：key（既定。その図で読ませたい所だけ）／none（名札なし。箱の一言と組み合わせる）／all（略語つきで全部）。
 * 色は CSS 変数（--c-fg・--c-acc・--c-acc2・--c-warn・--c-mute・--c-line・--c-bg）。無い所では既定の色。 */
(function (root) {
  "use strict";
  const C = { fg: "var(--c-fg,#18212d)", mute: "var(--c-mute,#5a6677)", line: "var(--c-line,#cfd7e2)", acc: "var(--c-acc,#1f4e8c)", acc2: "var(--c-acc2,#0f7b6c)", warn: "var(--c-warn,#b4541a)", bg: "var(--c-bg,#fff)", weak: "var(--c-acc-weak,#dce7f5)" };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const f = n => (Math.round(n * 10) / 10);
  /* 部品 */
  const ln = (x1, y1, x2, y2, o = {}) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${o.c || C.fg}" stroke-width="${o.w || 2.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linecap="round"${o.arrow ? ' marker-end="url(#ga)"' : ""}${o.arrow2 ? ' marker-start="url(#gb)"' : ""}/>`;
  const pa = (d, o = {}) => `<path d="${d}" fill="${o.fill || "none"}" stroke="${o.c || C.fg}" stroke-width="${o.w || 2.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linejoin="round" stroke-linecap="round"${o.arrow ? ' marker-end="url(#ga)"' : ""}/>`;
  const ci = (x, y, r, o = {}) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${o.fill || C.bg}" stroke="${o.c || C.fg}" stroke-width="${o.w || 2.2}"/>`;
  const dot = (x, y, r, c) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"/>`;
  const rc = (x, y, w, h, o = {}) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${o.r ?? 6}" fill="${o.fill || C.bg}" stroke="${o.c || C.fg}" stroke-width="${o.w || 2.2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
  const tx = (x, y, s, o = {}) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${o.a || "middle"}" font-size="${o.s || 17}" font-weight="${o.b ? 700 : 500}" fill="${o.c || C.fg}" dominant-baseline="middle">${esc(s)}</text>`;
  const axes = (x0, y0, x1, y1) => ln(x0, y1, x1, y1, { arrow: 1, w: 2 }) + ln(x0, y1, x0, y0, { arrow: 1, w: 2 });
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const wrap = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;font-family:var(--vk-font,'Noto Sans JP',sans-serif)"><defs><marker id="ga" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke"/></marker><marker id="gb" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M10 0 L0 5 L10 10 z" fill="context-stroke"/></marker></defs>${body}</svg>`;
  const G = {};
  const def = (name, label, group, w, h, fn) => { G[name] = { name, label, group, w, h, fn }; };

  /* ── 機械学習：概要の模式図 ── */
  def("tree", "決定木", "ml", 360, 260, L => { let s = ""; const N = [[180, 40], [100, 115], [260, 115], [55, 195], [145, 195], [215, 195], [305, 195]];
    [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => s += ln(...N[a], ...N[b]));
    N.forEach((p, i) => s += i < 3 ? ci(...p, 16, { fill: C.weak, c: C.acc }) : rc(p[0] - 30, p[1] - 15, 60, 30, { fill: i % 2 ? C.bg : C.weak, c: i % 2 ? C.warn : C.acc }));
    if (L !== "none") s += tx(122, 72, "はい", { s: 14, c: C.mute }) + tx(240, 72, "いいえ", { s: 14, c: C.mute }) + (L === "all" ? tx(180, 245, "条件で分けていく", { s: 15, c: C.mute }) : "");
    return { s, pts: { root: [.5, 40 / 260] } }; });
  def("linreg", "線形回帰", "ml", 360, 260, L => { const r = rng(7); let s = axes(40, 20, 340, 230);
    for (let i = 0; i < 18; i++) { const x = 60 + i * 15.5, y = 210 - (x - 50) * .55 + (r() - .5) * 46; s += dot(x, y, 5, C.acc); }
    s += ln(50, 210, 330, 55, { c: C.warn, w: 3 }); if (L === "all") s += tx(330, 248, "特徴量", { s: 14, a: "end", c: C.mute }) + tx(34, 12, "予測値", { s: 14, a: "start", c: C.mute });
    if (L !== "none") s += tx(270, 52, "y = ax + b", { s: 17, c: C.warn, a: "end" }); return { s, pts: { line: [.5, .5] } }; });
  def("svm", "SVM（サポートベクターマシン）", "ml", 360, 260, L => { const r = rng(11); let s = axes(40, 20, 340, 230);
    for (let i = 0; i < 9; i++) s += dot(70 + r() * 90, 40 + r() * 80, 5, C.warn); for (let i = 0; i < 9; i++) s += dot(200 + r() * 110, 130 + r() * 80, 5, C.acc);
    s += ln(70, 225, 330, 20, { w: 3 }) + ln(45, 195, 300, 0 + 10, { w: 1.6, dash: "6 6", c: C.mute }) + ln(100, 230, 340, 45, { w: 1.6, dash: "6 6", c: C.mute });
    if (L === "all") s += tx(330, 248, "境界と余白（マージン）", { s: 14, a: "end", c: C.mute }); return { s, pts: { boundary: [.55, .5] } }; });
  def("kmeans", "k-means（クラスタリング）", "ml", 360, 260, L => { const r = rng(5); let s = axes(40, 20, 340, 230); const cs = [[115, 140, C.acc], [255, 85, C.warn], [250, 185, C.acc2]];
    cs.forEach(([cx, cy, c]) => { s += `<ellipse cx="${cx}" cy="${cy}" rx="58" ry="42" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="5 5"/>`; for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = r() * 34; s += dot(cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d, 4.5, c); } s += `<path d="M${cx - 8} ${cy - 8} L${cx + 8} ${cy + 8} M${cx + 8} ${cy - 8} L${cx - 8} ${cy + 8}" stroke="${C.fg}" stroke-width="3.5"/>`; });
    if (L === "all") s += tx(330, 248, "× が各まとまりの中心", { s: 14, a: "end", c: C.mute }); return { s, pts: {} }; });
  def("mlp", "MLP（多層パーセプトロン）", "ml", 360, 260, L => { const cols = [3, 5, 5, 2], X = [50, 140, 230, 315]; let s = ""; const P = cols.map((n, i) => Array.from({ length: n }, (_, j) => [X[i], 130 + (j - (n - 1) / 2) * 42]));
    for (let i = 0; i < 3; i++) P[i].forEach(a => P[i + 1].forEach(b => s += ln(a[0] + 14, a[1], b[0] - 14, b[1], { w: 1.1, c: C.mute })));
    P.forEach((col, i) => col.forEach(p => s += ci(...p, 14, { fill: i === 0 ? C.weak : i === 3 ? C.bg : C.bg, c: i === 0 ? C.acc : i === 3 ? C.warn : C.fg })));
    if (L !== "none") s += tx(50, 250, "入力", { s: 15, c: C.mute }) + tx(185, 250, "中間の層", { s: 15, c: C.mute }) + tx(315, 250, "出力", { s: 15, c: C.mute });
    return { s, pts: { in: [50 / 360, .5], out: [315 / 360, .5] } }; });
  def("forest", "ランダムフォレスト", "ml", 360, 260, L => { let s = ""; const t = (x, y, k) => { const N = [[x, y], [x - 22, y + 30], [x + 22, y + 30], [x - 34, y + 60], [x - 10, y + 60], [x + 10, y + 60], [x + 34, y + 60]]; [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => s += ln(...N[a], ...N[b], { w: 1.8 })); N.forEach(p => s += ci(...p, 7, { c: k, w: 1.8 })); };
    t(70, 25, C.acc); t(70, 105, C.acc2); t(70, 185, C.warn); s += rc(240, 105, 100, 50, { fill: C.weak, c: C.acc, r: 10 });
    [55, 135, 215].forEach(y => s += ln(120, y + 5, 236, 130, { arrow: 1, w: 1.8, c: C.mute }));
    if (L !== "none") s += tx(290, 130, "多数決", { s: 16, b: 1, c: C.acc }); return { s, pts: { out: [340 / 360, .5] } }; });
  def("attention", "注意機構（Attention）", "ml", 360, 260, L => { let s = ""; const K = [["Q", C.warn], ["K", C.acc], ["V", C.acc2]];
    K.forEach(([k, c], i) => { const x = 60 + i * 120; s += rc(x - 40, 190, 80, 40, { fill: C.bg, c, w: 2.6 }) + tx(x, 210, k, { b: 1, c, s: 18 }); });
    s += rc(60, 95, 240, 50, { fill: C.weak, c: C.acc, r: 10 }) + ln(60, 188, 120, 147, { arrow: 1, w: 2, c: C.warn }) + ln(180, 188, 180, 147, { arrow: 1, w: 2, c: C.acc }) + ln(300, 188, 240, 147, { arrow: 1, w: 2, c: C.acc2 }) + ln(180, 93, 180, 30, { arrow: 1, w: 2.4 });
    if (L !== "none") s += tx(180, 120, "どこに注目するか", { s: 16, b: 1, c: C.acc }); if (L === "all") s += tx(180, 18, "文脈を混ぜた出力", { s: 14, c: C.mute });
    return { s, pts: { out: [.5, 30 / 260] } }; });
  def("diffusion", "拡散モデル", "ml", 360, 260, L => { const r = rng(3); let s = ""; const box = (x, k) => { let b = rc(x, 70, 90, 90, { fill: C.bg, c: C.fg }); for (let i = 0; i < 70 * k; i++) b += dot(x + 6 + r() * 78, 76 + r() * 78, 1.8, C.mute); return b; };
    s += box(15, 1) + box(135, .45) + rc(255, 70, 90, 90, { fill: C.bg, c: C.fg }) + pa("M272 140 Q290 95 300 120 Q310 140 328 92", { c: C.acc, w: 3.5 });
    s += ln(110, 115, 130, 115, { arrow: 1, w: 2 }) + ln(230, 115, 250, 115, { arrow: 1, w: 2 });
    if (L !== "none") s += tx(60, 185, "雑音", { s: 15, c: C.mute }) + tx(180, 185, "少しずつ消す", { s: 15, c: C.mute }) + tx(300, 185, "生成", { s: 15, c: C.mute }); return { s, pts: {} }; });
  def("pca", "PCA（主成分分析）", "ml", 360, 260, L => { const r = rng(9); let s = axes(40, 20, 340, 230);
    for (let i = 0; i < 26; i++) { const u = (r() - .5) * 220, v = (r() - .5) * 50; s += dot(190 + u * .85 - v * .5, 125 - u * .45 - v * .85, 4.2, C.mute); }
    s += ln(190, 125, 300, 66, { arrow: 1, c: C.acc, w: 3.2 }) + ln(190, 125, 168, 83, { arrow: 1, c: C.warn, w: 3.2 });
    if (L !== "none") s += tx(310, 58, "第1", { s: 15, b: 1, c: C.acc, a: "start" }) + tx(160, 70, "第2", { s: 15, b: 1, c: C.warn, a: "end" }); return { s, pts: {} }; });
  def("cnn", "CNN（畳み込みニューラルネット）", "ml", 360, 260, L => { let s = ""; const sl = (x, y, w, h, n, c) => { for (let i = n - 1; i >= 0; i--) s += rc(x + i * 7, y - i * 7, w, h, { fill: C.bg, c, r: 3, w: 1.8 }); };
    sl(14, 80, 80, 80, 1, C.fg); s += rc(34, 100, 26, 26, { fill: C.weak, c: C.acc, r: 2 }); sl(120, 92, 56, 56, 4, C.acc); sl(205, 104, 34, 34, 6, C.acc); s += ln(275, 120, 300, 120, { arrow: 1, w: 2 });
    [100, 120, 140].forEach(y => s += ci(320, y, 8, { c: C.warn, w: 2 })); s += ln(60, 113, 120, 108, { c: C.acc, w: 1.4, dash: "4 4" });
    if (L !== "none") s += tx(55, 190, "画像", { s: 15, c: C.mute }) + tx(190, 190, "特徴を抽出", { s: 15, c: C.mute }) + tx(320, 190, "判定", { s: 15, c: C.mute });
    return { s, pts: { in: [54 / 360, 120 / 260], out: [320 / 360, 120 / 260] } }; });
  def("rnn", "RNN（再帰型ニューラルネット）", "ml", 360, 260, L => { let s = ""; [60, 150, 240].forEach((x, i) => { s += rc(x - 30, 100, 60, 50, { fill: C.weak, c: C.acc }) + ln(x, 200, x, 152, { arrow: 1, w: 2 }) + ln(x, 98, x, 50, { arrow: 1, w: 2 }); if (i < 2) s += ln(x + 32, 125, x + 58, 125, { arrow: 1, w: 2.4, c: C.warn }); });
    s += ln(272, 125, 320, 125, { arrow: 1, w: 2.4, c: C.warn, dash: "5 5" });
    if (L !== "none") s += tx(150, 225, "時刻ごとの入力", { s: 15, c: C.mute }) + tx(300, 105, "記憶", { s: 15, c: C.warn }); return { s, pts: {} }; });
  def("transformer", "Transformer", "ml", 360, 260, L => { let s = rc(110, 30, 140, 200, { fill: C.bg, c: C.fg, r: 12 }) + rc(130, 150, 100, 50, { fill: C.weak, c: C.acc }) + rc(130, 60, 100, 50, { fill: C.bg, c: C.acc2 });
    s += ln(180, 245, 180, 202, { arrow: 1 }) + ln(180, 148, 180, 112, { arrow: 1 }) + ln(180, 58, 180, 12, { arrow: 1 }) + pa("M180 228 Q260 228 255 175 L234 175", { arrow: 1, w: 1.8, c: C.mute }) + tx(285, 130, "× N", { s: 18, b: 1, c: C.mute });
    if (L !== "none") s += tx(180, 175, "注意", { s: 15, b: 1, c: C.acc }) + tx(180, 85, "変換", { s: 15, b: 1, c: C.acc2 }); return { s, pts: { in: [.5, 1], out: [.5, 0] } }; });
  def("autoencoder", "オートエンコーダー", "ml", 360, 260, L => { let s = pa("M30 50 L150 100 L150 160 L30 210 Z", { fill: C.weak, c: C.acc }) + rc(155, 100, 50, 60, { fill: C.bg, c: C.warn }) + pa("M330 50 L210 100 L210 160 L330 210 Z", { fill: C.weak, c: C.acc2 });
    if (L !== "none") s += tx(85, 130, "圧縮", { s: 15, b: 1, c: C.acc }) + tx(180, 180, "要約", { s: 14, c: C.warn }) + tx(275, 130, "復元", { s: 15, b: 1, c: C.acc2 }); return { s, pts: { in: [30 / 360, .5], out: [330 / 360, .5] } }; });
  def("unet", "U-Net", "ml", 360, 260, L => { let s = ""; const L1 = [[20, 30, 30, 160], [70, 80, 26, 110], [115, 130, 22, 70]], R1 = [[310, 30, 30, 160], [264, 80, 26, 110], [223, 130, 22, 70]];
    L1.forEach(b => s += rc(...b, { fill: C.weak, c: C.acc, r: 3 })); R1.forEach(b => s += rc(...b, { fill: C.bg, c: C.acc2, r: 3 })); s += rc(160, 175, 40, 50, { fill: C.bg, c: C.warn, r: 3 });
    [[50, 110, 70, 135], [96, 160, 115, 180], [137, 200, 160, 205], [200, 205, 223, 200], [245, 180, 264, 160], [290, 135, 310, 110]].forEach(q => s += ln(...q, { arrow: 1, w: 1.8 }));
    [[50, 60, 310], [96, 105, 264], [137, 150, 223]].forEach(([x1, y, x2]) => s += ln(x1, y, x2, y, { arrow: 1, w: 1.6, dash: "6 5", c: C.mute }));
    if (L !== "none") s += tx(180, 245, "縮めて広げる（同じ大きさどうしをつなぐ）", { s: 14, c: C.mute }); return { s, pts: {} }; });

  /* ── 生体信号：各部の名前が内容になる図（名札を残す） ── */
  /* 脈波 1 拍の模式：立ち上がり → 収縮期の山 → 重複切痕 → 拡張期の山 → 終わり */
  const ppgY = t => { const g = (m, sd) => Math.exp(-((t - m) ** 2) / (2 * sd * sd)); const rise = t < .2 ? .5 - .5 * Math.cos(Math.PI * t / .2) : 1;
    const v = t < .2 ? rise : .78 * Math.exp(-(t - .2) / .2) + .22 * Math.exp(-(t - .2) / .05) + .3 * g(.56, .07); return Math.max(0, v * (t > .85 ? 1 - (t - .85) / .15 * .9 : 1)) * (t > .85 ? 1 : 1); };
  const argm = (a, b, sign) => { let bt = a, bv = sign * ppgY(a); for (let t = a; t <= b; t += .002) { const v = sign * ppgY(t); if (v > bv) { bv = v; bt = t; } } return bt; };
  def("ppg_parts", "脈波（PPG）の各部", "bio", 640, 380, L => { const X = t => 70 + t * 500, Y = v => 290 - v * 200; let d = ""; for (let i = 0; i <= 240; i++) { const t = i / 240; d += (i ? "L" : "M") + f(X(t)) + " " + f(Y(ppgY(t))); }
    const tp = argm(.1, .3, 1), tn = argm(.3, .56, -1), td = argm(tn, .8, 1), pk = Y(ppgY(tp)), nt = Y(ppgY(tn)), dp = Y(ppgY(td)), te = 1, ye = Y(ppgY(te));
    let s = pa(d, { w: 3.5 }); s += dot(X(0), Y(0), 6, C.acc) + dot(X(tp), pk, 6, C.warn) + dot(X(tn), nt, 6, C.acc2) + dot(X(td), dp, 6, C.acc2) + dot(X(te), ye, 6, C.acc);
    if (L !== "none") { const lab = (x, y, t, a, c) => tx(x, y, t, { s: 16, b: 1, c: c || C.fg, a: a || "middle" });
      s += lab(X(0), Y(0) + 24, "立ち上がり", "middle", C.acc) + lab(X(tp) - 12, pk - 4, "収縮期の山", "end", C.warn) + lab(X(tn), nt + 28, "重複切痕", "middle", C.acc2) + lab(X(td) + 12, dp - 20, "拡張期の山", "start", C.acc2);
      const by = 338; s += ln(X(0), by, X(tp), by, { arrow: 1, arrow2: 1, w: 1.8, c: C.mute }) + tx((X(0) + X(tp)) / 2, by + 20, "立ち上がりの時間", { s: 14, c: C.mute }) + ln(X(tp), by, X(te), by, { arrow: 1, arrow2: 1, w: 1.8, c: C.mute }) + tx((X(tp) + X(te)) / 2, by + 20, "山から終わりまで", { s: 14, c: C.mute });
      s += ln(X(tp), 36, X(td), 36, { arrow: 1, arrow2: 1, w: 1.8, c: C.mute }) + tx((X(tp) + X(td)) / 2, 18, "山と山の間隔", { s: 14, c: C.mute }) + ln(X(tp), 40, X(tp), pk - 10, { w: 1, c: C.line, dash: "3 4" }) + ln(X(td), 40, X(td), dp - 34, { w: 1, c: C.line, dash: "3 4" });
      s += ln(40, Y(0), 40, pk, { arrow: 1, arrow2: 1, w: 1.8, c: C.mute }) + `<text x="26" y="${f((Y(0) + pk) / 2)}" font-size="14" fill="${C.mute}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 26 ${f((Y(0) + pk) / 2)})">振幅</text>`;
      if (L === "all") s += tx(X(te), ye + 24, "終わり", { s: 15, c: C.acc }); }
    return { s, pts: { begin: [X(0) / 640, Y(0) / 380], peak: [X(tp) / 640, pk / 380], notch: [X(tn) / 640, nt / 380], dpeak: [X(td) / 640, dp / 380], end: [X(te) / 640, ye / 380] } }; });
  def("ecg_parts", "心電図（ECG）の各部", "bio", 640, 340, L => { const g = (t, m, sd, a) => a * Math.exp(-((t - m) ** 2) / (2 * sd * sd)); const T = .62;
    const b1 = t => g(t, .14, .03, .14) + g(t, .29, .009, -.12) + g(t, .31, .011, 1) + g(t, .33, .01, -.25) + g(t, .52, .05, .28), v = t => b1(t) + b1(t - T);
    const X = t => 40 + t * 560, Y = y => 220 - y * 150; let d = ""; for (let i = 0; i <= 320; i++) { const t = i / 320; d += (i ? "L" : "M") + f(X(t)) + " " + f(Y(v(t))); }
    let s = pa(d, { w: 3.2 }); const r1 = X(.31), r2 = X(.31 + T);
    if (L !== "none") { s += tx(X(.14), Y(.14) - 24, "P 波", { s: 16, b: 1, c: C.acc2 }) + tx(r1 + 14, Y(1) + 4, "R 波", { s: 16, b: 1, c: C.warn, a: "start" }) + tx(X(.31), Y(-.25) + 22, "QRS", { s: 15, c: C.mute }) + tx(X(.52), Y(.28) - 24, "T 波", { s: 16, b: 1, c: C.acc });
      s += ln(r1, 40, r1, Y(1) - 10, { w: 1, c: C.line, dash: "3 4" }) + ln(r2, 40, r2, Y(1) - 10, { w: 1, c: C.line, dash: "3 4" }) + ln(r1, 40, r2, 40, { arrow: 1, arrow2: 1, w: 1.8, c: C.mute }) + tx((r1 + r2) / 2, 22, "心拍の間隔（RR）", { s: 14, c: C.mute }); }
    s += dot(r1, Y(1), 6, C.warn) + dot(r2, Y(1), 6, C.warn); return { s, pts: { r: [r1 / 640, Y(1) / 340], r2: [r2 / 640, Y(1) / 340], start: [40 / 640, Y(0) / 340] } }; });

  function draw(name, o = {}) { const g = G[name]; if (!g) throw new Error("glyphs：知らない図「" + name + "」（使えるのは " + Object.keys(G).join("・") + "）"); const L = o.labels || "key"; const r = g.fn(L);
    return { svg: wrap(g.w, g.h, r.s), pts: r.pts || {}, w: g.w, h: g.h, label: g.label }; }
  const API = { draw, list: () => Object.values(G).map(({ name, label, group }) => ({ name, label, group })) };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.GLYPHS = API;
})(typeof window !== "undefined" ? window : globalThis);
