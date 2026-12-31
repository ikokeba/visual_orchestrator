// 描く部品（canvas）。g・W・H・DATA は render.mjs が渡す。光のにじみ（shadowBlur・filter）は使わない
const C = { bg: "#12171c", ground: "#20272d", grid: "#293138", wall: "#59656f", track: "#313b43", panel: "rgba(11,17,22,.92)", ink: "#ffffff", sub: "#b9c5cd", dim: "#8b98a2", blue: "#58b0ff", red: "#ff7a63", yel: "#ffd24a", green: "#4fd08a", gray: "#96a3ad" };
const F = (s, w = 700) => `${s}px J${w}L,J${w},J${w}X,sans-serif`; // 太さは 400・700・900
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; }, prog = (t, at, d = .6) => ease((t - at) / d);
// ---- 文字 ----
const tw = (s, size, w = 700) => { g.font = F(size, w); return g.measureText(s).width; };
/** 1 行の文字。o: {al:"left|center|right", c:色, w:太さ, a:濃さ, halo:縁取り, q:重なりの検査から外す} */
function T(s, x, y, size = 20, o = {}) {
  s = String(s); g.save(); g.globalAlpha *= o.a ?? 1; g.font = F(size, o.w); g.textAlign = "left"; g.textBaseline = "alphabetic";
  const w = g.measureText(s).width, X = o.al === "center" ? x - w / 2 : o.al === "right" ? x - w : x;
  if (o.halo) { g.strokeStyle = "#0c1115"; g.lineWidth = 5; g.lineJoin = "round"; g.strokeText(s, X, y); }
  g.fillStyle = o.c ?? C.ink; g.fillText(s, X, y); if (g.globalAlpha > .3) LOG.text(s, X, y, w, size, o.q, g.getTransform()); g.restore(); return w;
}
/** 色つきの 1 行。"ふつう{y:黄色の所}ふつう"（y 黄・b 青・r 赤・g 緑・s 灰） */
const rich = (s) => String(s).split(/(\{\w:[^}]*\})/).filter(Boolean).map((p) => { const m = /^\{(\w):([^}]*)\}$/.exec(p); return m ? [m[2], { y: C.yel, b: C.blue, r: C.red, g: C.green, s: C.sub }[m[1]]] : [p]; });
const rw = (s, size, w) => rich(s).reduce((p, q) => p + tw(q[0], size, w), 0);
function RT(s, x, y, size = 20, o = {}) { const w = rw(s, size, o.w); let X = o.al === "center" ? x - w / 2 : o.al === "right" ? x - w : x; for (const [t, c] of rich(s)) X += T(t, X, y, size, { ...o, al: "left", c: c ?? o.c }); return w; }
/** 何行かの文。行の配列を渡す */
const para = (lines, x, y, size = 21, o = {}) => lines.forEach((l, i) => RT(l, x, y + i * (o.lh ?? size * 1.62), size, o));
// ---- 枠と札 ----
function rr(x, y, w, h, r, fill, stroke, lw = 1) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
function title(s) { const w = tw(s, 24) + 40; rr(W / 2 - w / 2, 12, w, 46, 10, C.panel); T(s, W / 2, 44, 24, { al: "center" }); }
/** 右上の札。映像の種類（「実際の計算の記録から描いた映像」か「図」）と版を書く */
const note = (s) => T(s, W - 16, 24, 13, { al: "right", c: C.dim, w: 400 });
function chip(s, x, y, o = {}) { const z = o.size ?? 17, w = rw(s, z) + 22, h = z + 13, X = o.al === "center" ? x - w / 2 : o.al === "right" ? x - w : x; rr(X, y, w, h, h / 2, o.bg ?? C.panel, o.st); RT(s, X + 11, y + h / 2 + z * .36, z, { c: o.c, q: o.q }); return w; }
/** 下の字幕。1 度に 1 文。[[出す秒, 文], …]（\n で 2 行まで） */
function captions(t, list) {
  const k = list.findLastIndex((c) => t >= c[0]); if (k < 0 || !list[k][1]) return; const a = clamp((t - list[k][0]) / .25), ls = list[k][1].split("\n"), w = Math.max(...ls.map((l) => rw(l, 25))) + 48, h = ls.length * 37 + 20, y = H - 20 - h;
  LOG.caption(ls.map((l) => rich(l).map((p) => p[0]).join("")).join(""), y); g.save(); g.globalAlpha *= a; rr(W / 2 - w / 2, y, w, h, 10, C.panel); ls.forEach((l, i) => RT(l, W / 2, y + 38 + i * 37, 25, { al: "center" })); LOG.caption(); g.restore();
}
function arrow(x0, y0, x1, y1, c = C.sub, lw = 3) { const a = Math.atan2(y1 - y0, x1 - x0), h = 13; g.save(); g.strokeStyle = g.fillStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - Math.cos(a) * 9, y1 - Math.sin(a) * 9); g.stroke(); g.beginPath(); g.moveTo(x1, y1); for (const d of [-.45, .45]) g.lineTo(x1 - h * Math.cos(a + d), y1 - h * Math.sin(a + d)); g.fill(); g.restore(); }
// ---- 上から見た場面 ----
/** 切り抜いた窓。o: {x,y,w,h, cx,cy:真ん中の座標, span:縦に映す長さ, grid:目盛り}。f({X,Y,s}) の X・Y は座標→画素、s は 1 単位の画素数 */
function view(o, f) {
  const s = o.h / o.span, X = (v) => o.x + o.w / 2 + (v - o.cx) * s, Y = (v) => o.y + o.h / 2 + (v - o.cy) * s; g.save(); g.beginPath(); g.roundRect(o.x, o.y, o.w, o.h, o.r ?? 8); g.clip(); g.fillStyle = o.bg ?? C.ground; g.fillRect(o.x, o.y, o.w, o.h);
  if (o.grid) { const hw = o.w / 2 / s, hh = o.span / 2; g.strokeStyle = C.grid; g.lineWidth = 1; g.beginPath(); for (let v = Math.ceil((o.cx - hw) / o.grid) * o.grid; v < o.cx + hw; v += o.grid) { g.moveTo(X(v), o.y); g.lineTo(X(v), o.y + o.h); } for (let v = Math.ceil((o.cy - hh) / o.grid) * o.grid; v < o.cy + hh; v += o.grid) { g.moveTo(o.x, Y(v)); g.lineTo(o.x + o.w, Y(v)); } g.stroke(); }
  f({ X, Y, s }); g.restore();
}
/** 記録のコマの間を補う。frames[k] は数の配列、hz は 1 秒あたりのコマ数。wrap を渡すと、その長さで一周する量として補う */
function between(frames, hz, sec, wrap) { const q = clamp(sec * hz, 0, frames.length - 1), k = Math.floor(q), u = q - k, A = frames[k], B = frames[Math.min(k + 1, frames.length - 1)]; return A.map((a, i) => { let d = B[i] - a; if (wrap) d -= Math.round(d / wrap) * wrap; return a + d * u; }); }
// ---- 全部の結果・グラフ ----
/** 1 回を四角 1 つで並べる。list の値を color(v,i) で塗る。p は 0〜1 で出す割合 */
function tiles(list, o) { const z = o.size ?? 22, gap = o.gap ?? 4; list.slice(0, Math.round(list.length * (o.p ?? 1))).forEach((v, i) => rr(o.x + (i % o.cols) * (z + gap), o.y + Math.floor(i / o.cols) * (z + gap), z, z, 4, o.color(v, i))); }
/** 軸。o: {x,y,w,h, xr:[小,大], yr:[小,大], xt:[目盛り], yt:[目盛り], xl:横軸の名前と単位, yl:縦軸の名前と単位, fx,fy:目盛りの書き方} → {X,Y} */
function axes(o) {
  const X = (v) => o.x + (v - o.xr[0]) / (o.xr[1] - o.xr[0]) * o.w, Y = (v) => o.y + o.h - (v - o.yr[0]) / (o.yr[1] - o.yr[0]) * o.h; g.strokeStyle = C.track; g.lineWidth = 1;
  for (const v of o.yt ?? []) { g.beginPath(); g.moveTo(o.x, Y(v)); g.lineTo(o.x + o.w, Y(v)); g.stroke(); T(o.fy ? o.fy(v) : v, o.x - 10, Y(v) + 5, 15, { al: "right", c: C.sub, w: 400 }); } for (const v of o.xt ?? []) T(o.fx ? o.fx(v) : v, X(v), o.y + o.h + 22, 15, { al: "center", c: C.sub, w: 400 });
  g.strokeStyle = C.dim; g.lineWidth = 1.5; g.beginPath(); g.moveTo(o.x, o.y + o.h); g.lineTo(o.x + o.w, o.y + o.h); g.stroke(); if (o.xl) T(o.xl, o.x + o.w / 2, o.y + o.h + 48, 16, { al: "center", c: C.sub }); if (o.yl) T(o.yl, o.x - 40, o.y - 16, 16, { c: C.sub }); return { ...o, X, Y };
}
const inBox = (A, f) => { g.save(); g.beginPath(); g.rect(A.x, A.y - 2, A.w, A.h + 4); g.clip(); f(); g.restore(); };
/** 折れ線。pts は [[x,y],…]。o: {c, lw, dash, to:この x まで描く} */
function line(A, pts, o = {}) { inBox(A, () => { g.strokeStyle = o.c ?? C.blue; g.lineWidth = o.lw ?? 3; g.lineJoin = "round"; g.setLineDash(o.dash ?? []); g.beginPath(); let on = 0; for (const [x, y] of pts) { if (x > (o.to ?? Infinity)) break; on++ ? g.lineTo(A.X(x), A.Y(y)) : g.moveTo(A.X(x), A.Y(y)); } g.stroke(); }); }
/** 点とばらつき。pts は [[x, 値, 下, 上],…] */
function dots(A, pts, o = {}) { for (const [x, y, lo, hi] of pts) { g.strokeStyle = g.fillStyle = o.c ?? C.blue; if (hi !== undefined) { g.lineWidth = 2; g.beginPath(); g.moveTo(A.X(x), A.Y(lo)); g.lineTo(A.X(x), A.Y(hi)); for (const e of [lo, hi]) { g.moveTo(A.X(x) - 6, A.Y(e)); g.lineTo(A.X(x) + 6, A.Y(e)); } g.stroke(); } g.beginPath(); g.arc(A.X(x), A.Y(y), o.r ?? 6, 0, 7); g.fill(); } }
/** 凡例。[[色, 文, 形],…]。形は、無し＝実線、[6,5]＝破線、"dot"＝点、"box"＝四角 */
function legend(x, y, items, size = 16) { for (const [c, s, k] of items) { g.strokeStyle = g.fillStyle = c; g.lineWidth = 4; g.setLineDash(Array.isArray(k) ? k : []); g.beginPath(); if (k === "dot") { g.arc(x + 20, y - 6, 6, 0, 7); g.fill(); } else if (k === "box") g.fillRect(x + 13, y - 13, 14, 14); else { g.moveTo(x, y - 6); g.lineTo(x + 30, y - 6); g.stroke(); } g.setLineDash([]); x += 40 + T(s, x + 38, y, size, { c: C.sub }) + 26; } }
// ---- 統計（数字は記録から計算する） ----
const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((p, q) => p + (q - m) ** 2, 0) / (a.length - 1)); }, se = (a) => sd(a) / Math.sqrt(a.length);
const quant = (a, p) => { const s = [...a].sort((x, y) => x - y), q = (s.length - 1) * p, k = Math.floor(q); return mix(s[k], s[Math.min(k + 1, s.length - 1)], q - k); };
/** 割合の 95% 信頼区間（Wilson）。n 回中 k 回 → [割合, 下, 上] */
const wilson = (k, n) => { const z = 1.96, p = k / n, d = 1 + z * z / n, m = (p + z * z / 2 / n) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / d; return [p, Math.max(0, m - h), Math.min(1, m + h)]; };
const pct = (x, d = 0) => (x * 100).toFixed(d) + "%", mmss = (s) => `${Math.floor(s / 60)}分${String(Math.floor(s % 60)).padStart(2, "0")}秒`;
// ---- 決まった場面 ----
/** 題名。q は問いの形で 1 行。back(t) は後ろに薄く描く絵 */
function opening(t, q, sub, back) { if (back) { g.save(); g.globalAlpha = .6; back(t); g.restore(); g.fillStyle = "rgba(18,23,28,.5)"; g.fillRect(0, 0, W, H); } T(q, W / 2, 330, Math.min(50, 50 * 1120 / tw(q, 50, 900)), { al: "center", w: 900 }); if (sub) RT(sub, W / 2, 392, 27, { al: "center", a: prog(t, .6) }); }
/** 最後。claim：わかったこと 1 文、why：補足 1 文、limits：言えないこと（配列）、pick：例の選び方、src：記録の名前と版 */
function closing(t, o) { T("わかったこと", W / 2, 128, 24, { al: "center", c: C.sub }); RT(o.claim, W / 2, 186, Math.min(36, 36 * 1160 / rw(o.claim, 36, 900)), { al: "center", w: 900 }); if (o.why) RT(o.why, W / 2, 238, 22, { al: "center", c: C.sub, a: prog(t, .8) }); g.save(); g.globalAlpha = prog(t, 1.8); T("この結果から言えないこと", 200, 330, 21, { c: C.sub }); para(o.limits.map((l) => "・" + l), 200, 370, 20, { c: C.ink, lh: 36 }); g.restore(); const f = [o.pick && "例の選び方：" + o.pick, "記録：" + o.src].filter(Boolean); f.forEach((s, i) => T(s, W / 2, H - 28 - (f.length - 1 - i) * 28, 16, { al: "center", c: C.dim, w: 400 })); }
/** 場面をつなぐ。[{d:長さ（秒）, f(t):場面の中の秒で描く, cut:true で暗転なし}] → render.mjs が使う movie */
function film(sc) { const st = []; let total = 0; for (const s of sc) { st.push(total); total += s.d; } return { total, starts: st, marks: sc.flatMap((s, i) => [st[i] + s.d * .5, st[i] + s.d - .4]), draw(t) { t = clamp(t, 0, total - 1e-6); const i = st.findLastIndex((a) => a <= t), u = t - st[i]; g.globalAlpha = 1; g.setLineDash([]); g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.save(); sc[i].f(u); g.restore(); const k = sc[i].cut ? 1 : Math.min(i ? clamp(u / .3) : 1, i < sc.length - 1 ? clamp((sc[i].d - u) / .25) : 1); if (k < 1) { g.globalAlpha = 1 - k; g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } } }; }
