// attnarcs.mjs —— 語の列の上に「注意の重み」の弧を描く 1 枚の図（DOM なし、ブラウザと Node の両方）
// 語の箱は nndata.mjs の kind:"tokens" をそのまま使い、見る側の語（query）から各語へ、重みに比例した太さの弧を引く。
// 定義（JSON の最上位に kind を書く）：
//   {"kind":"attention_arcs","tokens":["ネコ","が",…],"query":5,"weights":[0.52,0.03,…],
//    "title_ja":"注意：…","note":"橙の線の太さと下の数字＝…（例の値。足すと 1）",
//    "mix":true,"conclusion_ja":"→「それ」はネコのことだと分かる","layout":"wide"}
// 使い方：import { attentionSVG } from "./attnarcs.mjs"; const { svg, W, H } = attentionSVG(def, { theme: "plate" })
//   theme：plate（既定。白地・色つき）・paper（plate から題と説明を省く）・patent（白黒の線画）・illust（挿絵：文字なし・背景なし）
//   書き出しは export.mjs：node scripts/export.mjs 定義.json <plate|paper|patent|illust> 名前 [倍率]
import { dataSVG, PAL } from "./nndata.mjs";

// 配置の型。wide は 1 行（横長、1600px 幅）、narrow は 2 行に折る（スマホ用の縦長、900px 幅）
const PRESET = {
  wide: { width: 1600, pad: 40, rowH: 160, hMax: 250, hStep: 46, fsN: 30, fsMax: 46, rowGap: 330,
    title: { s: 38, y0: 60, step: 48 }, note: { s: 27, gap: 48, step: 40 }, headGap: 22,
    mix: { s: 31, gap: 102.5, top: 3, split: false }, concl: { s: 34, gap: 54 }, foot: 36 },
  narrow: { width: 900, pad: 30, rowH: 150, hMax: 130, hStep: 36, fsN: 34, fsMax: 46, rowGap: 330,
    title: { s: 42, y0: 58, step: 54 }, note: { s: 31, gap: 52, step: 42 }, headGap: 44,
    mix: { s: 34, gap: 108, top: 2, split: true, step: 52 }, concl: { s: 37, gap: 58 }, foot: 40 },
};
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const lines = v => v == null || v === false ? [] : Array.isArray(v) ? v : [v];

/** 重みを確かめる：語の数とそろっているか、足して 1 か（1 でなければ割って 1 にし、warnings に書く） */
export function checkWeights(def) {
  const warn = [], n = def.tokens.length, q = def.query;
  let w = def.weights;
  if (Array.isArray(w[0])) w = w[q];                       // 行列（全部の語の注意）なら、見る側の行を使う
  if (!Number.isInteger(q) || q < 0 || q >= n) throw new Error(`query は 0〜${n - 1} の語の番号：${q}`);
  if (!w || w.length !== n) throw new Error(`weights の数（${w && w.length}）が tokens の数（${n}）と違う`);
  const s = w.reduce((a, b) => a + b, 0);
  if (Math.abs(s - 1) > .011) { warn.push(`weights の合計が ${s.toFixed(3)}（1 ではない）。合計で割って 1 にした`); w = w.map(v => v / s) }
  return { w, warn };
}

/** 図を描く。返り値 { svg, W, H, warnings } */
export function attentionSVG(def, o = {}) {
  const theme = o.theme || "plate", ill = theme === "illust", pat = theme === "patent", noHead = ill || theme === "paper";
  const L = { ...PRESET[def.layout === "narrow" ? "narrow" : "wide"], ...(def.options || {}) };
  const { w: W8, warn } = checkWeights(def), TOK = def.tokens, Q = def.query, n = TOK.length;
  const P = PAL.light, ORA = pat ? "#000" : (def.color || P.pos), INK = pat ? "#000" : P.ink, SUB = pat ? "#000" : P.sub;
  // 行に分ける：定義の rows（語の番号の配列の配列）か、narrow なら半分で折る（前半が 1 行目）
  let rows = def.rows || (def.layout === "narrow" ? [[...Array(Math.ceil(n / 2)).keys()], [...Array(n - Math.ceil(n / 2)).keys()].map(i => i + Math.ceil(n / 2))] : [[...Array(n).keys()]]);
  const multi = rows.length > 1, qRow = rows.findIndex(r => r.includes(Q)), sameBelow = multi && qRow > 0;
  if (multi && qRow !== rows.length - 1) warn.push("折った図では、見る側の語を最後の行に置く（rows で決める）。そうでないと、見る側の数字に下の行への弧が重なる");
  const cw = (L.width - 2 * L.pad) / Math.max(...rows.map(r => r.length)), H = L.rowH;
  const t = (x, y, s, oo = {}) => `<text x="${x}" y="${y}" font-size="${oo.s || 30}" font-weight="${oo.b ? 700 : 400}" fill="${oo.c || INK}" text-anchor="${oo.a || "middle"}">${esc(s)}</text>`;
  const out = [];
  // 見出し：題（太字）と説明（灰）。配列なら 1 要素 1 行
  let y = L.pad;
  if (!noHead) {
    const T = lines(def.title_ja || def.title), N = lines(def.note_ja || def.note);
    T.forEach((s, i) => { y = L.title.y0 + i * L.title.step; out.push(t(L.pad, y, s, { s: L.title.s, b: 1, a: "start" })) });
    N.forEach((s, i) => { y = (T.length ? y + (i ? L.note.step : L.note.gap) : L.title.y0 + i * L.note.step); out.push(t(L.pad, y, s, { s: L.note.s, c: SUB, a: "start" })) });
  }
  // 弧の高さの上限（実際に使う分）から、最初の行の上端を決める
  const qr = rows[qRow], maxN = Math.max(...qr.map(i => Math.abs(qr.indexOf(i) - qr.indexOf(Q)))), hUsed = Math.min(L.hMax, 36 + maxN * L.hStep);
  let y0;
  if (multi) y0 = noHead ? (ill ? L.pad * .5 : L.pad + L.fsN * 1.2) - H * .25 : y + L.headGap;   // 挿絵は上の余白を詰める。paper は 1 行目の上の数字の分をあける
  else y0 = noHead ? L.pad + hUsed * .75 + 4 - H * .25 : y + L.headGap + hUsed;
  rows = rows.map((ids, k) => ({ ids, k, x: L.pad, y: y0 + k * L.rowGap }));
  // 語の箱（nndata の tokens）を行ごとに置く
  const fsT = Math.min(H * .32, cw * .26, L.fsMax), pos = {}, boxes = [];
  rows.forEach(rw => {
    let s = dataSVG({ kind: "tokens", tokens: rw.ids.map(i => TOK[i]) }, rw.x, rw.y, cw * rw.ids.length, H, { lw: 2.4, patent: pat })
      .replace(/font-size="[\d.]+"/g, `font-size="${fsT.toFixed(1)}"`);   // 長い語が枠からはみ出さないよう、字を枠の幅に合わせる
    if (ill) s = s.replace(/<text[\s\S]*?<\/text>/g, "");
    boxes.push(s);
    rw.ids.forEach((i, k) => pos[i] = { x: rw.x + (k + .5) * cw, top: rw.y + H * .25, bot: rw.y + H * .75, row: rw });
  });
  // 見る側は塗り、いちばん重い先は縁
  const q = pos[Q], hb = H * .5, bx = i => pos[i].x - cw * .44;
  const topI = W8.map((v, i) => i).filter(i => i !== Q).reduce((a, b) => W8[b] > W8[a] ? b : a);
  boxes.push(`<rect x="${bx(Q)}" y="${q.top}" width="${cw * .88}" height="${hb}" rx="${H * .08}" fill="${ORA}"/>`);
  if (!ill) boxes.push(`<text x="${q.x}" y="${q.top + hb / 2 + fsT * .36}" font-size="${fsT.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#fff">${esc(TOK[Q])}</text>`);
  boxes.push(`<rect x="${bx(topI)}" y="${pos[topI].top}" width="${cw * .88}" height="${hb}" rx="${H * .08}" fill="none" stroke="${ORA}" stroke-width="5"/>`);
  // 弧：軽い順に描いて、重い弧を上に重ねる。太さと濃さは重みに比例
  const mx = Math.max(...W8), arcs = [], order = W8.map((v, i) => i).filter(i => i !== Q).sort((a, b) => W8[a] - W8[b]);
  let lowest = q.bot;
  for (const i of order) {
    const w = W8[i], p = pos[i], sw = 2 + 30 * w / mx, op = (.3 + .7 * w / mx).toFixed(2);
    let d;
    if (p.row === q.row) {             // 同じ行：上に弧（折った図で見る側が 2 行目以降なら下に弧）
      const up = !sameBelow, k = Math.abs(p.row.ids.indexOf(i) - p.row.ids.indexOf(Q)), h = Math.min(L.hMax, 36 + k * L.hStep);
      const ya = up ? q.top - 2 : q.bot + 2, x1 = up ? q.x + (p.x < q.x ? -1 : 1) * Math.min(cw * .25, 8 + k * 4) : q.x + cw * .22 + k * 4, yy = up ? ya - h : ya + h;
      if (!up) lowest = Math.max(lowest, ya + h * .75);
      d = `M${x1} ${ya} C ${x1} ${yy}, ${p.x} ${yy}, ${p.x} ${ya}`;
    } else if (p.row.k < q.row.k) {    // 上の行へ：見る側の上端から、相手の下端へ
      const ya = q.top - 2, yb = p.bot + 2, my = (ya + yb) / 2;
      d = `M${q.x} ${ya} C ${q.x} ${my}, ${p.x} ${my}, ${p.x} ${yb}`;
    } else {                            // 下の行へ：見る側の下端から、相手の上端へ
      const ya = q.bot + 2, yb = p.top - 2, my = (ya + yb) / 2;
      d = `M${q.x} ${ya} C ${q.x} ${my}, ${p.x} ${my}, ${p.x} ${yb}`;
    }
    arcs.push(`<path d="${d}" fill="none" stroke="${ORA}" stroke-width="${sw.toFixed(1)}" stroke-opacity="${op}" stroke-linecap="round"/>`);
  }
  // 重みの数字：1 行なら各語の下。折った図では、見る側の行の弧が下を通るので上（見る側だけ下、少し左へ）
  const nums = [], fsN = L.fsN, dec = def.decimals ?? 2;
  if (!ill && def.numbers !== false) for (let i = 0; i < n; i++) {
    const p = pos[i], below = !multi ? true : i === Q ? true : p.row.k < qRow ? false : p.row.k > qRow ? true : !sameBelow;
    const yy = below ? p.bot + fsN * 1.25 : p.top - fsN * .45, top = i === topI, nx = sameBelow && i === Q ? p.x - cw * .2 : p.x;
    if (below) lowest = Math.max(lowest, yy);
    nums.push(`<text x="${nx}" y="${yy}" font-size="${top ? fsN * 1.15 : fsN}" font-weight="${top || i === Q ? 700 : 400}" fill="${top || i === Q ? ORA : SUB}" text-anchor="middle">${W8[i].toFixed(dec)}</text>`);
  }
  out.push(arcs.join("") + boxes.join("") + nums.join(""));
  // 下の文：重みで混ぜた式（mix）と結び（conclusion_ja）
  let yb = Math.max(lowest, rows.at(-1).y + H * .75);
  if (!noHead) {
    const tops = W8.map((v, i) => i).filter(i => i !== Q).sort((a, b) => W8[b] - W8[a]).slice(0, L.mix.top);
    const expr = tops.map(i => `${W8[i].toFixed(dec)} × ${TOK[i]}`).join(" ＋ ") + (n - 1 > L.mix.top ? " ＋ …" : "");
    const head = `重みで混ぜると、「${TOK[Q]}」の中身は`;
    const M = def.mix === false ? [] : typeof def.mix === "string" || Array.isArray(def.mix) ? lines(def.mix) : L.mix.split ? [head, expr] : [head + "  " + expr];
    let yy = yb;
    M.forEach((s, i) => { yy = i ? yy + L.mix.step : yb + L.mix.gap; out.push(t(L.pad, yy, s, { s: L.mix.s, a: "start" })) });
    const C = lines(def.conclusion_ja);
    C.forEach((s, i) => { yy = yy + (i ? L.concl.s * 1.4 : M.length ? L.concl.gap : L.mix.gap); out.push(`<text x="${L.pad}" y="${yy}" font-size="${L.concl.s}" font-weight="700" fill="${ORA}">${esc(s)}</text>`) });
    yb = yy + (M.length || C.length ? L.foot : 0);
  }
  if (noHead) yb = Math.max(yb, ...Object.values(pos).map(p => p.bot)) + (ill ? L.pad * .5 : L.pad);
  const Wv = L.width, Hv = Math.ceil(yb);
  const bg = ill ? "" : `<rect width="${Wv}" height="${Hv}" fill="#fff"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wv}" height="${Hv}" viewBox="0 0 ${Wv} ${Hv}" font-family="Noto Sans CJK JP, Noto Sans JP, sans-serif">${bg}${out.join("")}</svg>`;
  return { svg, W: Wv, H: Hv, warnings: warn };
}

/** SVG を PNG にする（Node）。playwright（Chromium）があればそれで、無ければ cairosvg で。透明な背景は illust のとき */
export async function svgToPng(svg, W, H, file, o = {}) {
  const { createRequire } = await import("node:module"), { writeFileSync } = await import("node:fs"), { join } = await import("node:path");
  let pw = null;
  for (const base of [process.cwd(), ...(process.env.NODE_PATH || "").split(":").filter(Boolean), "/opt/node-tools"]) { try { pw = createRequire(join(base, "x.js"))("playwright"); break } catch (e) { } }
  if (pw) {
    const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: o.scale || 2 });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`); await p.waitForTimeout(300);
    await p.screenshot({ path: file, clip: { x: 0, y: 0, width: W, height: H }, omitBackground: !!o.transparent }); await b.close(); return "playwright";
  }
  const { execFileSync } = await import("node:child_process"), tmp = file.replace(/\.png$/, "") + ".tmp.svg";
  writeFileSync(tmp, svg);
  execFileSync("python3", ["-c", "import cairosvg,sys;cairosvg.svg2png(url=sys.argv[1],write_to=sys.argv[2],output_width=int(sys.argv[3]))", tmp, file, String(Math.round(W * (o.scale || 2)))]);
  return "cairosvg";
}
