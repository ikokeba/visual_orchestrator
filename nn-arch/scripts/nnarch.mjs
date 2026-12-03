// nnarch.mjs —— AI モデルの構造図の中核（ブラウザと Node の両方で動く。DOM は使わない）
// 1つの定義（JSON）→ normalize → layout（3D の直方体の位置と大きさ）→ renderSVG（論文・特許・図版・画面・映像の静止画）
// three.js の 3D 表示は templates/page.tpl.html が同じ layout を使って組む。
// 座標：x は流れの向き（右）、y は上、z は手前。単位は図の上の任意の長さ。
// 入力と出力の中身（画像・波形・2 次元配列など）は nndata.mjs が描く。層の定義に data を書くと、面とわきのパネルに出る。
import { dataSVG, onFace, aspect, resolve } from "./nndata.mjs";

export const TYPE_STYLE = {   // 種類ごとの色（dataviz の既定パレットの色相）と形。名札も必ず付けるので、色だけで区別させない
  Input: { c: "#9aa3ad", shape: "box", ja: "入力" }, Conv: { c: "#2a78d6", shape: "box", ja: "畳み込み" }, Pool: { c: "#1baf7a", shape: "box", ja: "プーリング" },
  Norm: { c: "#e87ba4", shape: "box", ja: "正規化" }, Act: { c: "#e87ba4", shape: "box", ja: "活性化" }, Up: { c: "#008300", shape: "box", ja: "アップサンプル" },
  Linear: { c: "#6250d6", shape: "box", ja: "全結合" }, Attention: { c: "#eb6834", shape: "box", ja: "注意機構" }, Embed: { c: "#9aa3ad", shape: "box", ja: "埋め込み" },
  Softmax: { c: "#e34948", shape: "box", ja: "出力" }, Output: { c: "#e34948", shape: "box", ja: "出力" },
  Add: { c: "#eda100", shape: "sphere", ja: "加算" }, Concat: { c: "#eda100", shape: "sphere", ja: "結合" }, Custom: { c: "#7d8794", shape: "box", ja: "その他" },
  Group: { c: "#5b6675", shape: "box", ja: "まとまり（畳んだ層）" },
};
const L2 = n => Math.log2(Math.max(1, n));

// ---------- 定義を整える ----------
export function normalize(def) {
  const layers = def.layers.map((l, i) => ({ ...l, i, type: TYPE_STYLE[l.type] ? l.type : "Custom", label: l.label ?? l.id }));
  const ids = new Set(layers.map(l => l.id));
  const conns = (def.connections || []).filter(c => ids.has(c.from) && ids.has(c.to));
  // skips：残差やスキップ接続。conds：条件づけ（時刻・クラス・エンコーダの出力など）。loops：くり返し（拡散のサンプリングなど）
  const skips = [...(def.skips || []), ...(def.conds || []).map(c => ({ route: "down", ...c, kind: "cond" })), ...(def.loops || []).map(c => ({ route: "below", ...c, kind: "loop" }))].filter(c => ids.has(c.from) && ids.has(c.to));
  // 書いていなければ、並んだ順につなぐ
  if (!def.connections) for (let i = 1; i < layers.length; i++) conns.push({ from: layers[i - 1].id, to: layers[i].id });
  return { name: def.name || "model", title: def.title || def.name || "", layers, conns, skips, groups: def.groups || [], note: def.note || "", process: def.process || null, layoutOpt: def.layout || {}, view: def.view || {}, props: def.props || [], arcs: def.arcs || [], style: def.style || {} };
}

// ---------- パラメータ数（分かる種類だけ） ----------
export function params(a) {
  const by = Object.fromEntries(a.layers.map(l => [l.id, l])); const prev = {};
  for (const c of a.conns) (prev[c.to] ||= []).push(by[c.from]);
  for (const l of a.layers) {
    const p = (prev[l.id] || [])[0], cin = l.in ?? (p ? p.shape[p.shape.length - 1] : 0), cout = l.shape[l.shape.length - 1];
    if (l.type === "Conv" && l.kernel) l.params = l.kernel[0] * l.kernel[1] * cin * cout + cout;
    else if (l.type === "Linear") l.params = cin * cout + cout;
    else if (l.type === "Attention") l.params = 4 * cout * cout + 4 * cout;
    else if (l.type === "Norm") l.params = 2 * cout;
    else l.params = l.params ?? 0;
  }
  return a.layers.reduce((s, l) => s + (l.params || 0), 0);
}
export const fmtParams = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "k" : String(n);
export const fmtShape = s => s.join("×");

// ---------- 大きさと並べ方 ----------
export function layout(a, o = {}) {
  o = { ...(a.layoutOpt || {}), ...o };   // 定義の layout（levelGap・gap など）を既定にする
  const S = { k: o.k ?? .92, kc: o.kc ?? .36, min: .45, max: o.max ?? 8.5, gap: o.gap ?? 2.6, level: o.levelGap, rowGap: o.rowGap ?? 1.6 };
  const sz = n => Math.min(S.max, Math.max(S.min * 1.6, S.k * L2(n)));
  for (const l of a.layers) {
    const v = l.visual_size; const st = TYPE_STYLE[l.type];
    if (v) { l.box = { x: v.d ?? v.x, y: v.h, z: v.w }; continue }
    if (st.shape === "sphere") { l.box = { x: 1.4, y: 1.4, z: 1.4, sphere: true }; continue }
    if (l.type === "Group") { const s = l.shape || [1]; l.box = s.length >= 3 ? { x: 2.2, y: sz(s[0]), z: sz(s[1]) } : s.length === 2 ? { x: 2.2, y: sz(s[0]), z: 1.6 } : { x: 2.2, y: 3, z: 1.6 }; l.box.stack = true; continue }
    const s = l.shape;
    if (s.length >= 3) l.box = { x: Math.max(S.min, S.kc * L2(s[2]) + .25), y: sz(s[0]), z: sz(s[1]) };
    else if (s.length === 2) l.box = { x: Math.max(S.min, S.kc * L2(s[1]) + .25), y: sz(s[0]), z: 1.2 };   // [長さ, 次元]（Transformer の列など）
    else l.box = { x: .7, y: Math.min(S.max, S.k * L2(s[0]) * .95), z: .7 };
  }
  // stack（板の重ね）：厚み thickness と枚数 n、隙間 gap から奥行き（x）を決める。thickness を書かなければ、箱の大きさ（visual_size）をそのまま使う
  for (const l of a.layers) if (l.stack && l.stack.thickness > 0) { const n = l.stack.n ?? 4, g = l.stack.gap ?? .55; l.box.x = n * l.stack.thickness + (n - 1) * g }
  if (S.level === undefined) S.level = Math.max(...a.layers.map(l => l.box.y), 0) + 3.5;   // 段の間：いちばん高い箱＋名札の分
  // 段（入力からの最長の距離）
  const by = Object.fromEntries(a.layers.map(l => [l.id, l])), rank = {}, indeg = {};
  for (const l of a.layers) { rank[l.id] = 0; indeg[l.id] = 0 }
  for (const c of a.conns) indeg[c.to]++;
  const order = []; const q = a.layers.filter(l => !indeg[l.id]).map(l => l.id);
  while (q.length) { const u = q.shift(); order.push(u); for (const c of a.conns.filter(c => c.from === u)) { rank[c.to] = Math.max(rank[c.to], rank[u] + 1); if (--indeg[c.to] === 0) q.push(c.to) } }
  for (const l of a.layers) if (l.rank !== undefined) rank[l.id] = l.rank;
  const R = Math.max(...Object.values(rank)); const cols = [...Array(R + 1)].map(() => []);
  for (const l of a.layers) cols[rank[l.id]].push(l);
  let x = 0;
  for (const col of cols) {
    const w = Math.max(...col.map(l => l.box.x), .5);
    // 同じ段に並ぶ層は上下に積む（level があれば、その高さに置く：U-Net の U の字など）
    const free = col.filter(l => l.level === undefined); let tot = free.reduce((s, l) => s + l.box.y, 0) + S.rowGap * (free.length - 1), yy = tot / 2;
    for (const l of col) {
      l.rank = rank[l.id]; const cx = x + w / 2;
      if (l.level !== undefined) l.pos = { x: cx, y: -l.level * S.level, z: 0 };
      else { l.pos = { x: cx, y: yy - l.box.y / 2, z: 0 }; yy -= l.box.y + S.rowGap }
      if (l.offset) { l.pos.x += l.offset[0] || 0; l.pos.y += l.offset[1] || 0; l.pos.z += l.offset[2] || 0 }
    }
    const zmax = Math.max(...col.map(l => l.box.z), 0); x += w + S.gap + .42 * zmax;   // 奥行きのある箱ほど間を空ける（斜めから見て重ならないように）
  }
  a.order = order; a.ranks = R;
  // 線：A の右の面の中心 → B の左の面の中心。高さが違えば途中で折る
  const port = (l, side) => ({ x: l.pos.x + side * l.box.x / 2, y: l.pos.y, z: l.pos.z });
  a.edges = a.conns.map(c => { const A = by[c.from], B = by[c.to], p = port(A, 1), r = port(B, -1);
    const pts = Math.abs(p.y - r.y) < 1e-6 ? [p, r] : [p, { x: (p.x + r.x) / 2, y: p.y, z: 0 }, { x: (p.x + r.x) / 2, y: r.y, z: 0 }, r];
    return { ...c, pts, a: A, b: B } });
  // 飛び越しの線：同じ高さなら上へ弧を描く。高さが違えば（U-Net の横のつなぎ）まっすぐ
  const lo = l => l.pos.y - l.box.y / 2, hiY = l => l.pos.y + l.box.y / 2;
  a.skipEdges = a.skips.map((c, k) => { const A = by[c.from], B = by[c.to], dsh = c.style ? c.style !== "solid" : c.kind !== "cond";
    if (c.route === "below") {   // 下を回る（くり返しの線など）
      const bot = Math.min(...a.layers.map(l => lo(l) - .45 * l.box.z)) - 4.2 - k % 2 * .6;   // 名札の下を通す
      return { ...c, a: A, b: B, pts: [{ x: A.pos.x, y: lo(A), z: 0 }, { x: A.pos.x, y: bot, z: 0 }, { x: B.pos.x, y: bot, z: 0 }, { x: B.pos.x, y: lo(B), z: 0 }], dashed: dsh } }
    if (c.route === "cross") {   // 横に出て、相手の真上から下ろす（エンコーダの出力 → 交差注意など）
      const ys = A.pos.y, ye = hiY(B) + .45 * B.box.z; return { ...c, a: A, b: B, pts: [{ x: A.pos.x + A.box.x / 2, y: ys, z: 0 }, { x: B.pos.x, y: ys, z: 0 }, { x: B.pos.x, y: ye, z: 0 }], dashed: dsh } }
    if (c.route === "down" || c.route === "up") {   // 上（down）または下（up）に置いた条件の層から、縦に下ろす
      const dn = c.route === "down", ys = dn ? lo(A) : hiY(A), ye = dn ? hiY(B) + .45 * B.box.z : lo(B), ym = dn ? Math.max(ys - 1.2, ye + .8) : Math.min(ys + 1.2, ye - .8);
      return { ...c, a: A, b: B, pts: [{ x: A.pos.x, y: ys, z: 0 }, { x: A.pos.x, y: ym, z: 0 }, { x: B.pos.x, y: ym, z: 0 }, { x: B.pos.x, y: ye, z: 0 }], dashed: dsh } }
    if (Math.abs(A.pos.y - B.pos.y) < 1e-6 && (c.route ?? "arc") === "arc") {
      const span = a.layers.filter(l => l.rank >= A.rank && l.rank <= B.rank && Math.abs(l.pos.y - A.pos.y) < 6); const top = Math.max(...span.map(l => l.pos.y + l.box.y / 2 + .45 * l.box.z)) + 1.4 + k % 2 * .8;
      const p = { x: A.pos.x, y: A.pos.y + A.box.y / 2, z: 0 }, r = { x: B.pos.x, y: B.pos.y + B.box.y / 2, z: 0 };
      return { ...c, a: A, b: B, pts: [p, { x: p.x, y: top, z: 0 }, { x: r.x, y: top, z: 0 }, r], dashed: dsh } }
    return { ...c, a: A, b: B, pts: [{ x: A.pos.x + A.box.x / 2, y: A.pos.y, z: 0 }, { x: B.pos.x - B.box.x / 2, y: B.pos.y, z: 0 }], dashed: dsh } });
  return a;
}

// ---------- 投影（平行投影。az：左右の回転、el：見下ろす角度） ----------
export function projector(az = -28, el = 20) {
  const A = az * Math.PI / 180, E = el * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), ce = Math.cos(E), se = Math.sin(E);
  return p => { const x1 = p.x * ca + p.z * sa, z1 = -p.x * sa + p.z * ca; return { x: x1, y: -(p.y * ce - z1 * se), d: p.y * se + z1 * ce } };
}
const hexMix = (h, t, k) => { const a = parseInt(h.slice(1), 16), b = parseInt(t.slice(1), 16); const m = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return "#" + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1) };

// ---------- SVG（論文・特許・図版・画面・映像の静止画） ----------
export const THEMES = {
  paper: { bg: "#ffffff", ink: "#111111", sub: "#555555", edge: "#333333", line: .35, font: "Liberation Sans, Arial, sans-serif", fs: 2.9, unit: "mm", fill: true, glow: false },
  plate: { bg: "#ffffff", ink: "#1f2328", sub: "#626a73", edge: "#3a414a", line: .9, font: "Noto Sans CJK JP, Noto Sans JP, sans-serif", fs: 12, unit: "px", fill: true, glow: false, ja: true },
  // 挿絵（スライド・資料に貼る絵。visual-orchestrator の kit/illust.md）：図版と同じ色で、背景なし・文字なし
  illust: { bg: "none", ink: "#1f2328", sub: "#626a73", edge: "#3a414a", line: .9, font: "Noto Sans CJK JP, Noto Sans JP, sans-serif", fs: 12, unit: "px", fill: true, glow: false, ja: true, bare: true },
  patent: { bg: "#ffffff", ink: "#000000", sub: "#000000", edge: "#000000", line: .4, font: "Liberation Sans, Arial, sans-serif", fs: 5, unit: "mm", fill: false, glow: false },
  screen: { bg: "#f3f5f7", ink: "#1f2328", sub: "#626a73", edge: "#3a414a", line: .9, font: "Noto Sans CJK JP, Noto Sans JP, sans-serif", fs: 12, unit: "px", fill: true, glow: false, ja: true },
  cinema: { bg: "#020812", ink: "#e8eef5", sub: "#8b98a8", edge: "#9fc4ff", line: .9, font: "Noto Sans CJK JP, Noto Sans JP, sans-serif", fs: 12, unit: "px", fill: true, glow: true, ja: true },
};
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** renderSVG(arch, {theme, az, el, width(mm または px), title, numerals}) → {svg, legend}
 * arch は layout 済み。theme：paper（IEEE 両段 7.16 in、英語）・patent（A4 縦、黒の線画、符号）・plate／screen／cinema（日本語の名札） */
export function renderSVG(a, o = {}) {
  o = { ...o, az: o.az ?? a.view?.az, el: o.el ?? a.view?.el };   // 定義の view（az・el）を既定の向きにする
  const T = THEMES[o.theme || "plate"], P = projector(o.az ?? -28, o.el ?? 20), pat = o.theme === "patent";
  const corners = l => { const { x, y, z } = l.pos, b = l.box, h = { x: b.x / 2, y: b.y / 2, z: b.z / 2 }; const C = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) C.push({ x: x + sx * h.x, y: y + sy * h.y, z: z + sz * h.z }); return C };
  // 面（外向きの法線と4つの角の番号）
  const FACES = [[[1, 0, 0], [4, 5, 7, 6]], [[-1, 0, 0], [0, 2, 3, 1]], [[0, 1, 0], [2, 6, 7, 3]], [[0, -1, 0], [0, 1, 5, 4]], [[0, 0, 1], [1, 3, 7, 5]], [[0, 0, -1], [0, 4, 6, 2]]];
  const view = (() => { const A = (o.az ?? -28) * Math.PI / 180, E = (o.el ?? 20) * Math.PI / 180; return [-Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)] })();
  const light = [-.35, .85, .4];
  // 範囲
  const all = []; for (const l of a.layers) for (const c of corners(l)) all.push(P(c)); for (const e of [...a.edges, ...a.skipEdges]) for (const p of e.pts) all.push(P(p));
  let x0 = Math.min(...all.map(p => p.x)), x1 = Math.max(...all.map(p => p.x)), y0 = Math.min(...all.map(p => p.y)), y1 = Math.max(...all.map(p => p.y));
  // 入力と出力のパネル（最初の段と最後の段の層に data があるとき）。投影した図の左右に置く
  const panels = o.io === false ? [] : ioPanels(a).map(q => { const C = corners(q.l).map(P), cy = (Math.min(...C.map(p => p.y)) + Math.max(...C.map(p => p.y))) / 2, pw = Math.max(5, .2 * (x1 - x0)) * (q.d.kind === "tokens" ? 1.6 : q.d.kind === "classes" ? 1.15 : 1), ph = pw * aspect(q.d), g = Math.max(2.5, .05 * (x1 - x0));
    const px = q.side < 0 ? x0 - g - pw : Math.max(...C.map(p => p.x)) + g;   // 入力のパネルは図の左端にそろえる
    return { ...q, px, py: cy - ph / 2, pw, ph, cy } });
  for (const q of panels) { x0 = Math.min(x0, q.px); x1 = Math.max(x1, q.px + q.pw); y0 = Math.min(y0, q.py); y1 = Math.max(y1, q.py + q.ph * 1.25) }
  // くり返しの線（loop）は、名札より下の帯を通して、出力のパネルから入力のパネルへ戻す（画面の上で直角に描く）
  const loops = a.skipEdges.filter(e => e.kind === "loop"), loopY = loops.length ? y1 + .085 * (x1 - x0) : null; if (loops.length) y1 = loopY + .01 * (x1 - x0);
  // 過程の帯（拡散のサンプリングなど）：図の下に横長に置く
  let proc = null; if (a.process && o.io !== false) { const pw = .62 * (x1 - x0), ph = pw * aspect(a.process); proc = { d: resolve(a.process), px: (x0 + x1) / 2 - pw / 2, py: y1 + .06 * (x1 - x0), pw, ph }; y1 = proc.py + ph * 1.12 }
  const W = o.width ?? (o.theme === "paper" ? 182 : pat ? 170 : 1200), padL = T.fs * 2, padT = T.fs * (pat ? 7 : 5), padB = T.fs * (pat ? 4 : 6.5);
  const sc = (W - 2 * padL) / (x1 - x0), H = (y1 - y0) * sc + padT + padB;
  const X = p => (p.x - x0) * sc + padL, Y = p => (p.y - y0) * sc + padT;
  const out = []; const lw = T.line;
  const pageW = pat ? 210 : W, pageH = pat ? 297 : H, ox = pat ? 20 : 0, oy = pat ? 30 : 0;
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${pageW}${T.unit}" height="${pageH.toFixed(1)}${T.unit}" viewBox="0 0 ${pageW} ${pageH.toFixed(1)}" font-family="${T.font}">`);
  out.push(`<rect width="100%" height="100%" fill="${T.bg}"/>`);
  if (T.glow) out.push(`<defs><filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${2.5}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`);
  out.push(`<g transform="translate(${ox} ${oy})">`);
  if (o.title && !pat) out.push(`<text x="${padL}" y="${T.fs * 1.6}" font-size="${T.fs * 1.15}" font-weight="700" fill="${T.ink}">${esc(o.title)}</text>`);
  // 枠のまとまり（Encoder・Decoder など）
  for (const g of a.groups) {
    const mem = a.layers.filter(l => g.members.includes(l.id)); if (!mem.length) continue; const pts = mem.flatMap(l => corners(l).map(P));
    const gx0 = Math.min(...pts.map(p => X(p))) - T.fs * .6, gx1 = Math.max(...pts.map(p => X(p))) + T.fs * .6, gy0 = Math.min(...pts.map(p => Y(p))) - T.fs * .6, gy1 = Math.max(...pts.map(p => Y(p))) + T.fs * 2.8;
    out.push(`<rect x="${gx0.toFixed(1)}" y="${gy0.toFixed(1)}" width="${(gx1 - gx0).toFixed(1)}" height="${(gy1 - gy0).toFixed(1)}" rx="${T.fs * .5}" fill="none" stroke="${T.sub}" stroke-width="${lw * .7}" stroke-dasharray="${T.fs * .5} ${T.fs * .4}"/>`);
    if (!pat) out.push(`<text x="${(gx0 + T.fs * .4).toFixed(1)}" y="${(gy0 - T.fs * .4).toFixed(1)}" font-size="${T.fs * .9}" fill="${T.sub}">${esc(T.ja ? (g.ja || g.label) : g.label)}</text>`);
  }
  // 線（直方体の後ろに描く）
  const arrow = (pts, dashed, col, w) => { const Q = pts.map(P).map(p => [X(p), Y(p)]); const n = Q.length; const [ax, ay] = Q[n - 2], [bx, by] = Q[n - 1]; const ang = Math.atan2(by - ay, bx - ax), h = T.fs * .55;
    out.push(`<path d="M${Q.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" L")}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" ${dashed ? `stroke-dasharray="${T.fs * .45} ${T.fs * .3}"` : ""} ${T.glow ? 'filter="url(#g)"' : ""}/>`);
    out.push(`<path d="M${bx.toFixed(1)} ${by.toFixed(1)} L${(bx - h * Math.cos(ang - .4)).toFixed(1)} ${(by - h * Math.sin(ang - .4)).toFixed(1)} L${(bx - h * Math.cos(ang + .4)).toFixed(1)} ${(by - h * Math.sin(ang + .4)).toFixed(1)}Z" fill="${col}"/>`) };
  for (const e of a.edges) arrow(e.pts, false, T.edge, lw);
  for (const e of a.skipEdges) if (e.kind !== "loop") arrow(e.pts, e.dashed, edgeColor(e, T, pat), lw);
  // 線の名札（label_ja／label）：いちばん長い区間の中ほどに、背景色の縁取りをつけて置く
  const edgeLabels = []; for (const e of [...a.edges, ...a.skipEdges]) { const t = T.ja ? (e.label_ja ?? (e.kind ? e.label : null)) : e.label; if (!t || pat) continue;
    const Q = e.pts.map(P).map(p => [X(p), Y(p)]); let bi = 1, bl = -1; for (let i = 1; i < Q.length; i++) { const L = Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); if (L > bl) { bl = L; bi = i } }
    const mx = Q[bi - 1][0] + (Q[bi][0] - Q[bi - 1][0]) * .62, my = Q[bi - 1][1] + (Q[bi][1] - Q[bi - 1][1]) * .62; if (e.kind === "loop" || edgeLabels.some(([x, y, s]) => s === t)) continue; edgeLabels.push([mx, my, t]);
    for (const ex of [`fill="${T.bg}" stroke="${T.bg}" stroke-width="${T.fs * .35}" stroke-linejoin="round"`, `fill="${edgeColor(e, T, pat)}"`]) out.push(`<text x="${mx.toFixed(1)}" y="${(my - T.fs * .45).toFixed(1)}" font-size="${(T.fs * .82).toFixed(1)}" text-anchor="middle" ${ex}>${esc(t)}</text>`) }
  // 直方体（奥から順に）
  const items = a.layers.map(l => ({ l, d: P(l.pos).d })).sort((p, q) => p.d - q.d);
  const nums = {}; let n0 = 10; for (const l of a.layers) { nums[l.id] = n0; n0 += 2 }
  for (const { l } of items) {
    const st = TYPE_STYLE[l.type], base = st.c; out.push(`<g class="nnl" data-l="${esc(l.id)}">`);
    if (l.box.sphere) { const c = P(l.pos), r = l.box.x / 2 * sc; out.push(`<circle cx="${X(c).toFixed(1)}" cy="${Y(c).toFixed(1)}" r="${r.toFixed(1)}" fill="${pat ? "#fff" : base}" stroke="${pat ? "#000" : hexMix(base, "#000000", .35)}" stroke-width="${lw}" ${T.glow ? 'filter="url(#g)"' : ""}/>`);
      const sym = l.type === "Concat" ? "C" : "+"; out.push(`<text x="${X(c).toFixed(1)}" y="${(Y(c) + T.fs * .35).toFixed(1)}" font-size="${T.fs}" text-anchor="middle" fill="${pat ? "#000" : "#fff"}" font-weight="700">${sym}</text>`); out.push("</g>"); continue }
    const C = corners(l);
    // 畳んだまとまり：後ろに 2 枚ずらして重ね、何層かが入っていることを示す
    if (l.box.stack) for (const k of [2, 1]) { const sh = { x: .45 * k, y: .45 * k, z: -.45 * k }, G = C.map(c => ({ x: c.x + sh.x, y: c.y + sh.y, z: c.z + sh.z }));
      for (const [nv, idx] of FACES) { if (nv[0] * view[0] + nv[1] * view[1] + nv[2] * view[2] <= 0) continue; const d = idx.map(i => P(G[i])).map(p => `${X(p).toFixed(1)} ${Y(p).toFixed(1)}`).join(" L");
        out.push(`<path d="M${d}Z" fill="${pat ? "#fff" : T.glow ? hexMix(base, "#000000", .7) : hexMix(base, "#ffffff", .7 - .15 * k)}" stroke="${pat ? "#000" : hexMix(base, T.glow ? "#000000" : "#ffffff", .25)}" stroke-width="${lw * .7}" stroke-linejoin="round"/>`) } }
    for (const [nv, idx] of FACES) {
      if (nv[0] * view[0] + nv[1] * view[1] + nv[2] * view[2] <= 0) continue;
      const k = Math.max(0, nv[0] * light[0] + nv[1] * light[1] + nv[2] * light[2]);
      const f = pat ? "#ffffff" : T.glow ? hexMix(base, "#000000", .55 - .25 * k) : hexMix(base, "#ffffff", .15 + .45 * k);
      const d = idx.map(i => P(C[i])).map(p => `${X(p).toFixed(1)} ${Y(p).toFixed(1)}`).join(" L");
      out.push(`<path d="M${d}Z" fill="${f}" fill-opacity="${T.glow ? .85 : 1}" stroke="${pat ? "#000" : T.glow ? base : hexMix(base, "#000000", .3)}" stroke-width="${pat ? lw : lw * .8}" stroke-linejoin="round" ${T.glow ? 'filter="url(#g)"' : ""}/>`);
    }
    // 中身を見える側の面（流れの向きに直交する面）に貼る：面の上の (u, v) を画面へ写す 1 次の変換
    if (onFace(l.data) && o.faces !== false) { const sx = view[0] >= 0 ? 1 : -1, h = { x: l.box.x / 2, y: l.box.y / 2, z: l.box.z / 2 }, k = .94, at = (y, z) => { const q = P({ x: l.pos.x + sx * h.x, y: l.pos.y + y * h.y * k, z: l.pos.z + z * h.z * k }); return [X(q), Y(q)] };
      const O = at(1, sx), U = at(1, -sx), V = at(-1, sx);
      out.push(`<g transform="matrix(${[(U[0] - O[0]) / 100, (U[1] - O[1]) / 100, (V[0] - O[0]) / 100, (V[1] - O[1]) / 100, O[0], O[1]].map(v => v.toFixed(4)).join(" ")})"${T.glow ? ' opacity=".92"' : ""}>${dataSVG(l.data, 0, 0, 100, 100, { compact: true, patent: pat, dark: T.glow, lw: .5 })}</g>`) }
    out.push("</g>");
  }
  // 名札：箱の下に名前と形。特許は符号を上に、引き出し線つき
  const used = [];
  const MINOR = new Set(["Add", "Concat", "Norm", "Act"]), lmode = o.labels || "all";
  for (const l of a.layers) {
    if (lmode === "none" || (lmode === "main" && MINOR.has(l.type) && !pat)) continue;
    const C = corners(l).map(P), bx = (Math.min(...C.map(X)) + Math.max(...C.map(X))) / 2, by1 = Math.max(...C.map(Y)), by0 = Math.min(...C.map(Y));
    if (pat) { let ty = by0 - T.fs * 1.6; const tx = bx; while (used.some(u => Math.abs(u[0] - tx) < T.fs * 1.6 && Math.abs(u[1] - ty) < T.fs * 1.1)) ty -= T.fs * 1.1; used.push([tx, ty]);
      out.push(`<path d="M${bx.toFixed(1)} ${(by0 + T.fs * .1).toFixed(1)} L${tx.toFixed(1)} ${(ty + T.fs * .25).toFixed(1)}" stroke="#000" stroke-width="0.2"/>`);
      for (const ex of ['fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"', 'fill="#000"']) out.push(`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${T.fs}" text-anchor="middle" ${ex}>${nums[l.id]}</text>`); continue }
    const name = T.ja ? (l.label_ja || l.label) : l.label, shape = l.type === "Group" ? (T.ja ? `${l.n} 層をまとめた` : `${l.n} layers`) : l.shape ? fmtShape(l.shape) : "";
    const tw = t => [...String(t)].reduce((w, c) => w + (c.charCodeAt(0) > 0x2000 ? 1 : .56), 0) * T.fs, hw = Math.max(tw(name), tw(shape) * .8) / 2 + T.fs * .3; /* 名札の幅：全角 1、半角 0.56 文字分 */ let ty = by1 + T.fs * 1.3; while (used.some(u => Math.abs(u[0] - bx) < (u[2] ?? T.fs * 2.2) + hw && Math.abs(u[1] - ty) < T.fs * 2.2)) ty += T.fs * 2.3; used.push([bx, ty, hw]);
    out.push(`<text x="${bx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${T.fs}" text-anchor="middle" fill="${T.ink}" font-weight="600">${esc(name)}</text>`);
    if (shape && !l.box.sphere) out.push(`<text x="${bx.toFixed(1)}" y="${(ty + T.fs * 1.05).toFixed(1)}" font-size="${T.fs * .8}" text-anchor="middle" fill="${T.sub}">${shape}</text>`);
  }
  // 入力と出力のパネル：枠・中身・説明・層への引き出し線
  panels.forEach((q, i) => { const px = X({ x: q.px }), py = Y({ y: q.py }), pw = q.pw * sc, ph = q.ph * sc, C = corners(q.l).map(P), bx = q.side < 0 ? Math.min(...C.map(X)) : Math.max(...C.map(X)), byc = Y({ y: q.cy }), ex = q.side < 0 ? px + pw : px;
    out.push(`<path d="M${ex.toFixed(1)} ${byc.toFixed(1)} L${bx.toFixed(1)} ${byc.toFixed(1)}" stroke="${pat ? "#000" : T.sub}" stroke-width="${lw}" stroke-dasharray="${T.fs * .4} ${T.fs * .3}"/>`);
    out.push(`<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="${(T.fs * .4).toFixed(1)}" fill="${pat ? "#fff" : T.glow ? "#07101c" : "#ffffff"}" stroke="${pat ? "#000" : T.glow ? "#2d3b4b" : "#c9ced4"}" stroke-width="${lw}"/>`);
    const pad = pw * .06, padL = q.d.kind === "heatmap" && q.d.channels ? pw * .1 : pad;
    out.push(dataSVG(q.d, px + padL, py + pad, pw - padL - pad, ph - 2 * pad, { patent: pat, dark: T.glow, lw: lw * .9 }));
    if (pat) { const tx = px + pw / 2, ty = py - T.fs * .8; out.push(`<path d="M${tx.toFixed(1)} ${py.toFixed(1)} L${tx.toFixed(1)} ${(ty + T.fs * .25).toFixed(1)}" stroke="#000" stroke-width="0.2"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${T.fs}" text-anchor="middle">${q.num}</text>`) }
    else { const cap = T.ja ? (q.d.caption_ja || (q.side < 0 ? "入力" : "出力")) : (q.d.caption || (q.side < 0 ? "Input" : "Output")); out.push(`<text x="${(q.side < 0 ? px : px + pw).toFixed(1)}" y="${(py + ph + T.fs * 1.3).toFixed(1)}" font-size="${(T.fs * .9).toFixed(1)}" text-anchor="${q.side < 0 ? "start" : "end"}" fill="${T.ink}">${esc(cap)}</text>`) } });
  for (const e of loops) { const end = l => { const q = panels.find(q => q.l === l); if (q) return [X({ x: q.px + q.pw / 2 }), Y({ y: q.py + q.ph }) + (pat ? 0 : T.fs * 1.8)]; const C = corners(l).map(P); return [(Math.min(...C.map(X)) + Math.max(...C.map(X))) / 2, Math.max(...C.map(Y))] };
    const [ax, ay] = end(e.a), [bx, by] = end(e.b), yy = Y({ y: loopY }), col = edgeColor(e, T, pat), h = T.fs * .55;
    out.push(`<path d="M${ax.toFixed(1)} ${ay.toFixed(1)} L${ax.toFixed(1)} ${yy.toFixed(1)} L${bx.toFixed(1)} ${yy.toFixed(1)} L${bx.toFixed(1)} ${(by + h).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${lw}" stroke-dasharray="${T.fs * .45} ${T.fs * .3}"/><path d="M${bx.toFixed(1)} ${by.toFixed(1)} L${(bx - h * .45).toFixed(1)} ${(by + h).toFixed(1)} L${(bx + h * .45).toFixed(1)} ${(by + h).toFixed(1)}Z" fill="${col}"/>`);
    const t = T.ja ? (e.label_ja || e.label) : e.label; if (t && !pat) out.push(`<text x="${((ax + bx) / 2).toFixed(1)}" y="${(yy - T.fs * .5).toFixed(1)}" font-size="${(T.fs * .85).toFixed(1)}" text-anchor="middle" fill="${col}">${esc(t)}</text>`) }
  if (proc) { const px = X({ x: proc.px }), py = Y({ y: proc.py }), pw = proc.pw * sc, ph = proc.ph * sc;
    if (!pat) out.push(`<text x="${px.toFixed(1)}" y="${(py - T.fs * .6).toFixed(1)}" font-size="${(T.fs * .9).toFixed(1)}" fill="${T.ink}" font-weight="600">${esc(T.ja ? (proc.d.caption_ja || "過程") : (proc.d.caption || "Process"))}</text>`);
    else out.push(`<text x="${(px - T.fs * .4).toFixed(1)}" y="${(py + ph * .4).toFixed(1)}" font-size="${T.fs}" text-anchor="end">6</text>`);
    out.push(dataSVG(proc.d, px, py, pw, ph, { patent: pat, dark: T.glow, lw: lw * .9 })) }
  out.push("</g>");
  if (pat) out.push(`<text x="105" y="${(oy + H + 14).toFixed(1)}" font-size="5" text-anchor="middle" font-family="Noto Sans CJK JP">【図${o.fig || 1}】</text>`);
  out.push("</svg>");
  const legend = [...(proc ? [`6　${proc.d.caption_ja || "過程"}`] : []), ...panels.map(q => `${q.num}　${q.side < 0 ? "入力データ" : "出力データ"}${q.d.caption_ja ? "（" + q.d.caption_ja + "）" : ""}`), ...a.layers.map(l => `${nums[l.id]}　${l.label_ja || l.label}${l.shape ? "（" + fmtShape(l.shape) + "）" : ""}`)];
  legend.sort((p, q) => parseInt(p) - parseInt(q));
  return { svg: out.join("\n"), legend, size: [pageW, pageH] };
}

/** 入力と出力のパネルにする層：最初の段と最後の段で data を持つもの（side：-1 左、1 右、num：特許の符号） */
export function ioPanels(a) { const R = Math.max(...a.layers.map(l => l.rank)), q = [];
  const ins = a.layers.filter(l => l.data && (l.rank === 0 || l.type === "Input")), o = [...a.layers].reverse().find(l => l.rank === R && l.data && !ins.includes(l));
  ins.forEach((l, k) => q.push({ l, d: resolve(l.data), side: -1, num: 2 + k })); if (o) q.push({ l: o, d: resolve(o.data), side: 1, num: 2 + ins.length }); return q }

/** 線の色：残差は橙、条件づけは紫、くり返しは灰色（特許は黒） */
export function edgeColor(e, T, pat) { if (pat) return T.edge; if (e.kind === "cond") return T.glow ? "#a99bff" : "#6250d6"; if (e.kind === "loop") return T.sub; return T.glow ? "#ffb25c" : "#c98500" }

/** 定義の groups に id を付けて返す（id が無ければ g0, g1 …） */
export const groupsOf = def => (def.groups || []).map((g, i) => ({ ...g, id: g.id || "g" + i }));
/** 既定で畳むまとまり：定義の collapsed、無ければ層が 18 を超えるときに全部 */
export const defaultCollapsed = def => def.collapsed ?? (def.layers.length > 18 ? groupsOf(def).map(g => g.id) : []);
/** collapse(def, ids) → まとまり ids を 1 つの箱（type: "Group"）に畳んだ新しい定義。つなぎは箱へ付け替え、中だけの線は消す */
export function collapse(def, ids) {
  const gs = groupsOf(def).filter(g => ids.includes(g.id)); if (!gs.length) return def;
  const full = layout(normalize(def)); params(full); const F = Object.fromEntries(full.layers.map(l => [l.id, l]));
  const owner = {}; for (const g of gs) for (const m of g.members) if (F[m] && !owner[m]) owner[m] = g.id;
  // 段：畳んだ層しか無い段は詰める（定義で段を指定した層だけ、ずらす必要がある）
  const byRank = {}; for (const l of full.layers) (byRank[l.rank] ||= []).push(l);
  const gRank = Object.fromEntries(gs.map(g => [g.id, Math.min(...g.members.filter(m => F[m]).map(m => F[m].rank))]));
  const removed = Object.keys(byRank).map(Number).filter(r => byRank[r].every(l => owner[l.id]) && !Object.values(gRank).includes(r));
  const shift = r => r - removed.filter(q => q < r).length;
  const layers = [], seen = new Set();
  for (const l of def.layers) { const g = owner[l.id];
    if (!g) { layers.push(l.rank !== undefined ? { ...l, rank: shift(l.rank) } : l); continue }
    if (seen.has(g)) continue; seen.add(g); const G = gs.find(x => x.id === g), mem = G.members.filter(m => F[m]), last = F[mem[mem.length - 1]], first = def.layers.find(x => x.id === mem[0]);
    const gl = { id: g, type: "Group", label: G.label, label_ja: G.ja || G.label, shape: last.shape, n: mem.length, params: mem.reduce((s, m) => s + (F[m].params || 0), 0), group: true };
    if (first.level !== undefined) gl.level = first.level; if (mem.some(m => def.layers.find(x => x.id === m).rank !== undefined)) gl.rank = shift(gRank[g]); layers.push(gl) }
  const conns0 = def.connections || def.layers.slice(1).map((l, i) => ({ from: def.layers[i].id, to: l.id }));
  const remap = (list, keepSelf) => { const out = [], key = new Set(); for (const c of list || []) { const f = owner[c.from] || c.from, t = owner[c.to] || c.to; if (f === t && !keepSelf) continue; const k = f + ">" + t; if (key.has(k)) continue; key.add(k); out.push({ ...c, from: f, to: t }) } return out };
  return { ...def, layers, connections: remap(conns0), skips: remap(def.skips), conds: remap(def.conds), loops: remap(def.loops),
    groups: groupsOf(def).filter(g => !ids.includes(g.id)).map(g => ({ ...g, members: g.members.filter(m => !owner[m]) })), _collapsed: ids };
}
