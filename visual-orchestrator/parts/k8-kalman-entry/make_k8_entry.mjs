// k8（Kalman）の入口の絵：3D の場面（車・衛星・GPS の点・推定のピン）と、予測・観測・ゲイン・更新の式を、引き出し線で 1 枚につなぐ。
// 3D の絵は ../s1_3d で撮った k8_s1_3d_only.png（scene3d）をそのまま使う。式は KaTeX（HTML）で組み、playwright で撮る。
// 使い方: node make_k8_entry.mjs <出力フォルダ>   → k8_s1.png（横長）・k8_s1n.png（スマホ用の縦長）
import { writeFileSync, mkdirSync } from "node:fs"; import { createRequire } from "node:module"; import { join, dirname, resolve } from "node:path"; import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = resolve(process.argv[2] || join(HERE, "out")); mkdirSync(OUT, { recursive: true });
const KX = process.env.KATEX || "/tmp/claude-0/katex/node_modules/katex";
const require = createRequire("/opt/node-tools/x.js"), katex = require(KX), { chromium } = require("playwright");
const IMG = join(HERE, "../s1_3d/k8_s1_3d_only.png"), IW = 1600, IH = 1171;
const BLUE = "#1d5fa8", ORA = "#c4561a", INK = "#1f2430", SUB = "#5d6676", GRAY = "#5d6676";
const tx = (s, d = true) => katex.renderToString(s, { displayMode: d, throwOnError: true, output: "html" });
const cB = s => `\\textcolor{${BLUE}}{${s}}`, cO = s => `\\textcolor{${ORA}}{${s}}`;
// 3D の絵の中の点（元の絵の画素、1600×1171）
const A = { car: [520, 840], pin: [960, 790], ring: [930, 1022], ringL: [852, 990], dot: [1045, 975], dot2: [865, 970], sat: [1200, 440], ringB: [1062, 1028] };
// 式の箱
const BOX = {
  b1: { n: "①", t: "予測：車の動きから先を読む", c: GRAY,
    eq: [`${cO("\\hat{x}^{-}")} = F\\,${cO("\\hat{x}")}`, `${cO("P^{-}")} = F\\,${cO("P")}\\,F^{\\top} + Q`],
    w: "前の推定 x̂ を、動きのきまり F（位置＋速さ×1 秒）で進める。予想のばらつき P は Q の分だけ広がる。" },
  b2: { n: "②", t: "観測：GPS の位置", c: BLUE,
    eq: [`${cB("z")} = H\\,x + v,\\quad v \\sim \\mathcal{N}(0,\\, ${cB("R")})`],
    w: "衛星から測る位置 z（青い点）は、毎回ずれる。ずれの大きさが R。" },
  b3: { n: "③", t: "混ぜる割合：カルマンゲイン", c: INK,
    eq: [`K = ${cO("P^{-}")} H^{\\top}\\left(H\\,${cO("P^{-}")}H^{\\top} + ${cB("R")}\\right)^{-1}`],
    w: "予想のばらつき P⁻（橙の輪）が大きいほど GPS を、GPS のずれ R（青い輪）が大きいほど予想を信じる。" },
  b4: { n: "④", t: "更新：橙のピン", c: ORA,
    eq: [`${cO("\\hat{x}")} = ${cO("\\hat{x}^{-}")} + K\\left(${cB("z")} - H\\,${cO("\\hat{x}^{-}")}\\right)`, `${cO("P")} = \\left(I - K H\\right)${cO("P^{-}")}`],
    w: "予想を、GPS とのずれの K 倍だけ動かす。輪（ばらつき）は縮む。" },
};
// 引き出し線：from（箱と辺と位置 0〜1）→ 途中の点（任意、キャンバスの座標）→ 絵の中の点。label は点のそばの記号
function page(L) {
  const s = L.scale, P = ([x, y]) => [L.img[0] + x * s, L.img[1] + y * s];
  const boxes = Object.entries(L.boxes).map(([k, [x, y, w]]) => { const b = BOX[k];
    return `<div class="box" id="${k}" style="left:${x}px;top:${y}px;width:${w}px;border-color:${b.c}"><div class="hd" style="color:${b.c}">${b.n} ${b.t}</div>${b.eq.map(e => `<div class="eq">${tx(e)}</div>`).join("")}<div class="w">${b.w}</div></div>`; }).join("");
  const leaders = JSON.stringify(L.leaders.map(l => ({ ...l, to: P(A[l.to]), via: (l.via || []) })));
  return `<!doctype html><html lang="ja"><meta charset="utf-8"><link rel="stylesheet" href="file://${KX}/dist/katex.min.css">
<style>body{margin:0;background:#fff;font-family:"Noto Sans CJK JP","Noto Sans JP",sans-serif;color:${INK}}
#c{position:relative;width:${L.W}px;height:${L.H}px;overflow:hidden;background:#fff}
#c>img{position:absolute;left:${L.img[0]}px;top:${L.img[1]}px;width:${IW * s}px}
.ttl{position:absolute;left:${L.title[0]}px;top:${L.title[1]}px;width:${L.title[2]}px}
.ttl b{display:block;font-size:${L.fs * 1.32}px;line-height:1.35}.ttl span{display:block;color:${SUB};font-size:${L.fs * .9}px;line-height:1.5;margin-top:4px}
.box{position:absolute;box-sizing:border-box;background:#fff;border:3px solid;border-radius:14px;padding:${L.fs * .45}px ${L.fs * .6}px}
.hd{font-weight:700;font-size:${L.fs}px;line-height:1.35}
.eq{font-size:${L.fs * 1.08}px;margin:${L.fs * .2}px 0}.eq .katex-display{margin:0;text-align:left}.eq .katex-display>.katex{text-align:left}
.w{font-size:${L.fs * .82}px;line-height:1.55;color:${SUB}}
svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.lab{position:absolute;font-size:${L.fs * 1.1}px;background:rgba(255,255,255,.88);border-radius:6px;padding:0 4px;line-height:1.25}
</style><div id="c"><img src="file://${IMG}"><div class="ttl"><b>${L.titleText}</b><span>${L.subText}</span></div>${boxes}<svg id="sv"></svg></div>
<script>
const LS=${leaders};const c=document.getElementById('c'),sv=document.getElementById('sv');const C=c.getBoundingClientRect();
const lab=${JSON.stringify(Object.fromEntries(L.leaders.filter(l => l.label).map(l => [l.label, tx(l.label, false)])))};
let h='';for(const l of LS){const r=document.getElementById(l.box).getBoundingClientRect();const [sd,f]=l.from;
 const p0=sd==='left'?[r.left-C.left,r.top-C.top+r.height*f]:sd==='right'?[r.right-C.left,r.top-C.top+r.height*f]:sd==='top'?[r.left-C.left+r.width*f,r.top-C.top]:[r.left-C.left+r.width*f,r.bottom-C.top];
 const pts=[p0,...l.via.map(v=>v.map((q,i)=>q==='x'?p0[0]:q==='y'?p0[1]:q)),l.to];
 h+='<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+l.c+'" stroke-width="${L.lw}" stroke-linejoin="round" stroke-dasharray="'+(l.dash||'')+'"/>';
 h+='<circle cx="'+l.to[0]+'" cy="'+l.to[1]+'" r="${L.lw * 2.6}" fill="#fff" stroke="'+l.c+'" stroke-width="${L.lw}"/><circle cx="'+l.to[0]+'" cy="'+l.to[1]+'" r="${L.lw * 1.1}" fill="'+l.c+'"/>';
 if(l.label){const d=document.createElement('div');d.className='lab';d.style.color=l.c;d.innerHTML=lab[l.label];c.append(d);const w=d.offsetWidth,hh=d.offsetHeight;const o=l.lo||[12,-hh-8];d.style.left=(l.to[0]+o[0])+'px';d.style.top=(l.to[1]+o[1])+'px'}}
sv.innerHTML=h;window.__done=true;
</script></html>`;
}
const wideL = {
  W: 1600, H: 1130, fs: 25, lw: 3, scale: .70, img: [0, 300],
  title: [24, 18, 1000], titleText: "3D の場面と式のつながり（カルマンフィルタ）", subText: "①予測 → ②観測 → ③割合を決める → ④更新 を、1 秒ごとにくり返す。橙は推定、青は GPS。",
  boxes: { b1: [24, 112, 560], b2: [1130, 112, 450], b3: [1130, 400, 450], b4: [1130, 700, 450] },
  leaders: [
    { box: "b1", from: ["bottom", .12], via: [["x", 900]], to: "car", c: GRAY, label: "F", lo: [-46, -54] },
    { box: "b2", from: ["left", .55], to: "sat", c: BLUE },
    { box: "b2", from: ["left", .85], via: [[1000, "y"], [870, 760]], to: "dot", c: BLUE, label: "z", lo: [14, -50] },
    { box: "b3", from: ["left", .62], via: [[1110, "y"], [1110, 1092], [651, 1092]], to: "ring", c: ORA, label: "P^{-}", lo: [-78, 4] },
    { box: "b3", from: ["left", .9], via: [[1088, "y"], [1088, 1020]], to: "ringB", c: BLUE, label: "R", lo: [14, 4] },
    { box: "b4", from: ["left", .3], via: [[880, "y"]], to: "pin", c: ORA, label: "\\hat{x}", lo: [16, -60] },
  ],
};
const narrowL = {
  W: 900, H: 2110, fs: 33, lw: 4, scale: .5625, img: [0, 790],
  title: [22, 18, 860], titleText: "3D の場面と式のつながり", subText: "①予測 → ②観測 → ③割合 → ④更新 を 1 秒ごとにくり返す。橙は推定、青は GPS。",
  boxes: { b1: [44, 196, 834], b2: [44, 520, 834], b3: [22, 1480, 856], b4: [22, 1790, 856] },
  leaders: [
    { box: "b1", from: ["left", .7], via: [[20, "y"], [20, 1262]], to: "car", c: GRAY, label: "F", lo: [-50, -60] },
    { box: "b2", from: ["bottom", .9], to: "sat", c: BLUE },
    { box: "b2", from: ["bottom", .86], via: [["x", 1250], [690, 1250]], to: "dot", c: BLUE, label: "z", lo: [16, -54] },
    { box: "b3", from: ["top", .4], via: [["x", 1458], [523, 1458]], to: "ring", c: ORA, label: "P^{-}", lo: [-104, 8] },
    { box: "b3", from: ["top", .72], via: [["x", 1430]], to: "ringB", c: BLUE, label: "R", lo: [18, -12] },
    { box: "b4", from: ["right", .25], via: [[886, "y"], [886, 1234]], to: "pin", c: ORA, label: "\\hat{x}", lo: [-70, -70] },
  ],
};
const b = await chromium.launch();
for (const [name, L] of [["k8_s1", wideL], ["k8_s1n", narrowL]]) {
  const f = join(OUT, name + ".html"); writeFileSync(f, page(L));
  const p = await b.newPage({ viewport: { width: L.W, height: L.H }, deviceScaleFactor: 1 });
  p.on("pageerror", e => console.log("ERR", e.message)); p.on("console", m => m.type() === "error" && console.log("ERR", m.text()));
  await p.goto("file://" + f); await p.waitForFunction(() => window.__done); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  // 箱の下端が次の箱や絵にかからないかを知らせる
  const ov = await p.evaluate(() => [...document.querySelectorAll('.box')].map(e => { const r = e.getBoundingClientRect(); return [e.id, Math.round(r.top), Math.round(r.bottom), Math.round(r.right)]; }));
  console.log(name, JSON.stringify(ov));
  await p.screenshot({ path: join(OUT, name + ".png"), clip: { x: 0, y: 0, width: L.W, height: L.H } }); await p.close();
}
await b.close();
