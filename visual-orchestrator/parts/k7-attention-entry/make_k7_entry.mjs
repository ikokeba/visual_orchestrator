// k7（Attention Is All You Need）の入口の絵：語の列の上に、注意の重みの弧を描く「一目で分かる」図。
// 語のブロックは nn-arch の nndata.mjs（kind:"tokens"）をそのまま使い、弧（太さ＝重み）と右の構成図（論文の図 1 を簡単に描き直したもの）を足す。
// 使い方: NN=<nn-arch のフォルダ> node make_k7_entry.mjs <出力フォルダ>   → k7_s1.png（横長）・k7_s1n.png（スマホ用の縦長）・*.svg
// 重みは説明のための例の値（学習したモデルの値ではない）。図の中にも「例の値」と書く。
import { writeFileSync } from "node:fs"; import { createRequire } from "node:module"; import { dirname, join, resolve } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const NN = process.env.NN || resolve(dirname(fileURLToPath(import.meta.url)), "../../../nn-arch");
const { dataSVG, PAL } = await import(pathToFileURL(resolve(NN, "scripts/nndata.mjs")).href);
const OUT = process.argv[2] || ".";
const P = PAL.light, ORA = P.pos, BLUE = P.neg, INK = P.ink, SUB = P.sub;
const TOK = ["ネコ", "が", "魚", "を", "食べた", "それ", "は", "満腹", "だった"];
const Q = 5;                                   // 見る側の語（それ）
const W8 = [0.52, 0.03, 0.14, 0.03, 0.12, 0.04, 0.02, 0.08, 0.02]; // 例の値（合計 1）
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 30}" font-weight="${o.b ? 700 : 400}" fill="${o.c || INK}" text-anchor="${o.a || "middle"}"${o.ls ? ` letter-spacing="${o.ls}"` : ""}>${esc(s)}</text>`;
const r = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 10}" fill="${o.f || "#fff"}" stroke="${o.c || P.line}" stroke-width="${o.w || 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
const arrow = (x1, y1, x2, y2, c = SUB, w = 3) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" marker-end="url(#ah)"/>`;
const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${SUB}"/></marker></defs>`;

const fmt = w => w.toFixed(2);
/** 語のブロック（nn-arch の tokens をそのまま描く）を行ごとに置き、「それ」から各語へ重みの線を引く。
 *  rows：[[語の番号…], …]、各行の左上 (x, y)。cw はブロック 1 つの幅、H は帯の高さ。fsMax で語の字の大きさの上限 */
function attn(rows, cw, H, o = {}) {
  const s = [], pos = {}, fsT = Math.min(H * .32, cw * .26, o.fsMax || 99);
  rows.forEach(rw => {
    const svg = dataSVG({ kind: "tokens", tokens: rw.ids.map(i => TOK[i]) }, rw.x, rw.y, cw * rw.ids.length, H, { lw: 2.4 })
      .replace(/font-size="[\d.]+"/g, `font-size="${fsT.toFixed(1)}"`);   // 3 文字の語が枠からはみ出さないよう、字を枠の幅に合わせる
    s.push(svg);
    rw.ids.forEach((i, k) => pos[i] = { x: rw.x + (k + .5) * cw, top: rw.y + H * .25, bot: rw.y + H * .75, row: rw });
  });
  // 見る側（それ）は橙で塗り、いちばん重い先（ネコ）は橙の縁
  const q = pos[Q], hb = H * .5, bx = i => pos[i].x - cw * .44;
  s.push(`<rect x="${bx(Q)}" y="${q.top}" width="${cw * .88}" height="${hb}" rx="${H * .08}" fill="${ORA}"/>`,
    `<text x="${q.x}" y="${q.top + hb / 2 + fsT * .36}" font-size="${fsT.toFixed(1)}" font-weight="700" text-anchor="middle" fill="#fff">${TOK[Q]}</text>`,
    `<rect x="${bx(0)}" y="${pos[0].top}" width="${cw * .88}" height="${hb}" rx="${H * .08}" fill="none" stroke="${ORA}" stroke-width="5"/>`);
  const mx = Math.max(...W8), lines = [], nums = [];
  const order = W8.map((w, i) => i).filter(i => i !== Q).sort((a, b) => W8[a] - W8[b]);
  for (const i of order) {
    const w = W8[i], p = pos[i], sw = 2 + 30 * w / mx, op = (.3 + .7 * w / mx).toFixed(2);
    let d;
    if (p.row === q.row) {             // 同じ行：上に弧（下の行では下に弧）
      const up = !o.belowSameRow, n = Math.abs(p.row.ids.indexOf(i) - p.row.ids.indexOf(Q)), h = Math.min(o.hMax || 260, 36 + n * (o.hStep || 50));
      const y0 = up ? q.top - 2 : q.bot + 2, x1 = up ? q.x + (p.x < q.x ? -1 : 1) * Math.min(cw * .25, 8 + n * 4) : q.x + cw * .22 + n * 4, yy = up ? y0 - h : y0 + h;
      d = `M${x1} ${y0} C ${x1} ${yy}, ${p.x} ${yy}, ${p.x} ${y0}`;
    } else {                            // 上の行へ：それの上端から、相手の下端へ
      const y0 = q.top - 2, y1 = p.bot + 2, my = (y0 + y1) / 2;
      d = `M${q.x} ${y0} C ${q.x} ${my}, ${p.x} ${my}, ${p.x} ${y1}`;
    }
    lines.push(`<path d="${d}" fill="none" stroke="${ORA}" stroke-width="${sw.toFixed(1)}" stroke-opacity="${op}" stroke-linecap="round"/>`);
  }
  // 重みの数字：各語の枠のすぐ上か下
  const fsN = o.fsN || 30;
  for (let i = 0; i < TOK.length; i++) {
    const p = pos[i], below = o.numBelow ? o.numBelow(i) : true, y = below ? p.bot + fsN * 1.25 : p.top - fsN * .45, top = W8[i] === mx, nx = o.selfLeft && i === Q ? p.x - cw * .2 : p.x;
    nums.push(`<text x="${nx}" y="${y}" font-size="${top ? fsN * 1.15 : fsN}" font-weight="${top || i === Q ? 700 : 400}" fill="${top || i === Q ? ORA : SUB}" text-anchor="middle">${fmt(W8[i])}</text>`);
  }
  return { svg: lines.join("") + s.join("") + nums.join(""), pos };
}

/** 構成図：論文の図 1 を簡単に描き直したもの（横に並べる。訳す前の文 → 読む側 → 書く側 → 訳した文） */
function arch(X, Y, Wd, o = {}) {
  const s = [], fs = o.fs || 27, bh = o.bh || 200, gap = o.gap || 70, inW = o.inW || 210, bw = (Wd - 2 * inW - 3 * gap) / 2;
  const ex = X + inW + gap, dx = ex + bw + gap, ox = dx + bw + gap, cy = Y + bh / 2;
  const blk = (x, y, w, h, label, c, b) => r(x, y, w, h, { f: "#fff", c, w: b ? 3 : 2 }) + t(x + w / 2, y + h / 2 + fs * .36, label, { s: fs - 2, b, c: b ? ORA : INK });
  s.push(t(X + inW / 2, cy - 4, "ネコが魚を…", { s: fs }), t(X + inW / 2, cy + fs * 1.3, "（訳す前の文）", { s: fs - 6, c: SUB }));
  s.push(arrow(X + inW + 6, cy, ex - 8, cy));
  s.push(r(ex, Y, bw, bh, { f: "#eef3fa", c: BLUE, w: 2.5, rx: 14 }), t(ex + bw / 2, Y + fs * 1.35, "読む側 × 6 段", { s: fs, b: 1, c: BLUE }));
  const ih = (bh - fs * 2.2 - 24) / 2;
  s.push(blk(ex + 16, Y + fs * 2.1, bw - 32, ih, "自己注意", ORA, 1), blk(ex + 16, Y + fs * 2.1 + ih + 8, bw - 32, ih, "変換", BLUE, 0));
  s.push(r(dx, Y, bw, bh, { f: "#fdf0e9", c: ORA, w: 2.5, rx: 14 }), t(dx + bw / 2, Y + fs * 1.35, "書く側 × 6 段", { s: fs, b: 1, c: ORA }));
  const jh = (bh - fs * 2.2 - 30) / 3;
  s.push(blk(dx + 16, Y + fs * 2.1, bw - 32, jh, "自己注意", ORA, 1), blk(dx + 16, Y + fs * 2.1 + jh + 6, bw - 32, jh, "交差注意", ORA, 1), blk(dx + 16, Y + fs * 2.1 + 2 * jh + 12, bw - 32, jh, "変換", BLUE, 0));
  const ya = Y + fs * 2.1 + jh * 1.5 + 6;
  s.push(`<path d="M${ex + bw} ${ya} L ${dx + 12} ${ya}" fill="none" stroke="${SUB}" stroke-width="3" marker-end="url(#ah)"/>`);
  s.push(arrow(dx + bw + 6, cy, ox - 8, cy));
  s.push(t(ox + inW / 2, cy - 4, "The cat ate…", { s: fs }), t(ox + inW / 2, cy + fs * 1.3, "（訳した文）", { s: fs - 6, c: SUB }));
  return s.join("");
}

function wide() {
  const Wv = 1600, Hv = 1040, s = [defs, `<rect width="${Wv}" height="${Hv}" fill="#fff"/>`];
  s.push(t(40, 60, "注意：ある語が、文の中のどの語を見るかを「重み」で決める", { s: 38, b: 1, a: "start" }));
  s.push(t(40, 108, "橙の線の太さと下の数字＝「それ」が各語を見る重み（説明のための例の値。足すと 1）", { s: 27, c: SUB, a: "start" }));
  const cw = 1520 / 9, A = attn([{ ids: [0, 1, 2, 3, 4, 5, 6, 7, 8], x: 40, y: 380 }], cw, 160, { hMax: 250, hStep: 46, fsN: 30 });
  s.push(A.svg);
  s.push(t(40, 640, "重みで混ぜると、「それ」の中身は  0.52 × ネコ ＋ 0.14 × 魚 ＋ 0.12 × 食べた ＋ …", { s: 31, a: "start" }));
  s.push(`<text x="40" y="694" font-size="34" font-weight="700" fill="${ORA}">→「それ」はネコのことだと分かる</text>`);
  s.push(`<line x1="40" y1="745" x2="1560" y2="745" stroke="${P.line}" stroke-width="2"/>`);
  s.push(t(40, 795, "Transformer は、これを全部の語で同時に行い、段を重ねる（論文の図 1 を簡単に描き直した）", { s: 28, b: 1, a: "start" }));
  s.push(arch(40, 820, 1520, { bh: 200, fs: 27, inW: 230, gap: 64 }));
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${Wv}" height="${Hv}" viewBox="0 0 ${Wv} ${Hv}" font-family="Noto Sans CJK JP, Noto Sans JP, sans-serif">${s.join("")}</svg>`, W: Wv, H: Hv };
}

function narrow() {
  const Wv = 900, s = [defs];
  s.push(t(30, 58, "注意：ある語が、どの語を", { s: 42, b: 1, a: "start" }), t(30, 112, "見るかを「重み」で決める", { s: 42, b: 1, a: "start" }));
  s.push(t(30, 164, "橙の線の太さと数字＝「それ」が", { s: 31, c: SUB, a: "start" }), t(30, 206, "各語を見る重み（例の値。足すと 1）", { s: 31, c: SUB, a: "start" }));
  const cw = 168, A = attn([{ ids: [0, 1, 2, 3, 4], x: 30, y: 250 }, { ids: [5, 6, 7, 8], x: 30, y: 580 }], cw, 150,
    { belowSameRow: true, hMax: 130, hStep: 36, fsN: 34, fsMax: 46, selfLeft: true, numBelow: i => i === Q });
  s.push(A.svg);
  s.push(t(30, 900, "重みで混ぜると、「それ」の中身は", { s: 34, a: "start" }), t(30, 952, "0.52 × ネコ ＋ 0.14 × 魚 ＋ …", { s: 34, a: "start" }));
  s.push(`<text x="30" y="1010" font-size="37" font-weight="700" fill="${ORA}">→「それ」はネコのことだと分かる</text>`);
  s.push(`<line x1="30" y1="1056" x2="870" y2="1056" stroke="${P.line}" stroke-width="2"/>`);
  s.push(t(30, 1110, "Transformer は、これを全部の語で", { s: 33, b: 1, a: "start" }), t(30, 1156, "同時に行い、段を重ねる", { s: 33, b: 1, a: "start" }));
  s.push(t(30, 1198, "（論文の図 1 を簡単に描き直した）", { s: 28, c: SUB, a: "start" }));
  // 縦に積む構成図
  const fs = 32, X = 110, bw = 680, y0 = 1240;
  s.push(t(450, y0 + 30, "ネコが魚を…（訳す前の文）", { s: fs }));
  s.push(arrow(450, y0 + 50, 450, y0 + 92));
  s.push(r(X, y0 + 100, bw, 170, { f: "#eef3fa", c: BLUE, w: 2.5, rx: 14 }), t(450, y0 + 146, "読む側 × 6 段", { s: fs, b: 1, c: BLUE }));
  s.push(r(X + 20, y0 + 170, bw / 2 - 30, 80, { f: "#fff", c: ORA, w: 3 }), t(X + 20 + (bw / 2 - 30) / 2, y0 + 222, "自己注意", { s: fs - 2, b: 1, c: ORA }));
  s.push(r(X + bw / 2 + 10, y0 + 170, bw / 2 - 30, 80, { f: "#fff", c: BLUE }), t(X + bw / 2 + 10 + (bw / 2 - 30) / 2, y0 + 222, "変換", { s: fs - 2 }));
  s.push(arrow(450, y0 + 274, 450, y0 + 318));
  s.push(r(X, y0 + 326, bw, 170, { f: "#fdf0e9", c: ORA, w: 2.5, rx: 14 }), t(450, y0 + 372, "書く側 × 6 段", { s: fs, b: 1, c: ORA }));
  const cwb = (bw - 60) / 3;
  [["自己注意", 1], ["交差注意", 1], ["変換", 0]].forEach(([l, b], k) => { const x = X + 15 + k * (cwb + 15); s.push(r(x, y0 + 396, cwb, 80, { f: "#fff", c: b ? ORA : BLUE, w: b ? 3 : 2 }), t(x + cwb / 2, y0 + 448, l, { s: fs - 4, b, c: b ? ORA : INK })); });
  s.push(arrow(450, y0 + 500, 450, y0 + 544));
  s.push(t(450, y0 + 580, "The cat ate…（訳した文）", { s: fs }));
  const Hv = y0 + 620;
  s.unshift(`<rect width="${Wv}" height="${Hv}" fill="#fff"/>`);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${Wv}" height="${Hv}" viewBox="0 0 ${Wv} ${Hv}" font-family="Noto Sans CJK JP, Noto Sans JP, sans-serif">${s.join("")}</svg>`, W: Wv, H: Hv };
}

const require = createRequire("/opt/node-tools/x.js"), { chromium } = require("playwright");
const b = await chromium.launch();
for (const [name, f, dpr] of [["k7_s1", wide, 1], ["k7_s1n", narrow, 1]]) {
  const g = f(); writeFileSync(join(OUT, name + ".svg"), g.svg);
  const p = await b.newPage({ viewport: { width: g.W, height: g.H }, deviceScaleFactor: dpr });
  await p.setContent(`<html><body style="margin:0">${g.svg}</body></html>`); await p.waitForTimeout(300);
  await p.screenshot({ path: join(OUT, name + ".png"), clip: { x: 0, y: 0, width: g.W, height: g.H } });
  console.log("wrote", name, g.W, g.H); await p.close();
}
await b.close();
