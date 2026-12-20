// 核の図の雛形：中身を JSON に書くと、見本（samples/core）と同じ組み方の 1 枚になる。
// 使い方：node corefig.mjs 図.corefig.json [--assets 素材のフォルダ] [--out 出力フォルダ] [--html-only]
//   画像・点の JSON の相対パスは --assets のフォルダ（無ければ JSON のあるフォルダ）から引く。
//   → <id>.png（横 1400）・<id>_n.png（横 600 のスマホ用）・<id>.html・<id>_n.html・<id>.layout.json
// 書き方と塊の種類は README.md。字は撮った幅で 22 px 以上、塊どうしの重なり・はみ出し・画像の欠けがあれば止まる（終了 2）。
//   --strict：新しい資料（聞き取りシートの plan.rules が 2026-12-20 以降）。3D の場面（hero）に、変化を描いた拡大図（zoom）が無いと止まる。
//             付けないときは注意だけ（references/figure-craft.md §1）。
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve, isAbsolute } from "node:path";

const argv = process.argv.slice(2);
const opt = k => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
const SPEC = argv.find((a, i) => !a.startsWith("--") && !["--out", "--assets"].includes(argv[i - 1]));
if (!SPEC) { console.error("使い方：node corefig.mjs 図.corefig.json [--assets 素材のフォルダ] [--out 出力フォルダ] [--html-only]"); process.exit(1); }
const S = JSON.parse(readFileSync(SPEC, "utf8")), BASE = resolve(opt("--assets") || dirname(resolve(SPEC)));
const OUT = resolve(opt("--out") || join(BASE, "out")); mkdirSync(OUT, { recursive: true });
const HTML_ONLY = argv.includes("--html-only"), STRICT = argv.includes("--strict");
const MIN_PX = S.min_font_px || 22;
const P = p => (isAbsolute(p) ? p : join(BASE, p));
const problems = [];

/* 色は dataplots の役目の色と同じ（kit/dataplots/dataplots.py の INK・EST・AUX・MUTE） */
const C = { ink: "#18212d", sub: "#4a5360", mute: "#5b6370", main: "#c8571b", mainL: "#fbeadf", aux: "#1f4e8c", auxL: "#e6eef8", alert: "#b0343c", line: "#d3d9e2", grid: "#e4e8ee", panel: "#f3f6fa" };
const tone = t => ({ main: C.main, aux: C.aux, alert: C.alert, ink: C.ink, mute: C.mute }[t || "ink"] || C.ink);
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/(\d) (?=(?:%|％|ms|kHz|Hz|mm|cm|kg|dB|秒|拍|回|点|件|個|人)(?![A-Za-z]))/g, "$1\u00a0");   // 「60 %」のような数と単位の間で折らない
const tex = s => `<span class="tex" data-tex="${esc(s)}">${esc(s)}</span>`;
const img = (src, cls = "") => {
  const f = P(src); if (!existsSync(f)) problems.push(`画像が無い：${src}`);
  return `<img class="${cls}" src="file://${f}">`;
};
const pick = (v, lay) => (v && typeof v === "object" && !Array.isArray(v) && ("wide" in v || "narrow" in v)) ? v[lay] ?? v.wide : v;

/* KaTeX：KATEX に node_modules/katex のフォルダを渡すとそれを、無ければ cdnjs から読む。読めなければ TeX の文字のまま（報告に書く） */
const KX = process.env.KATEX;
const katexCss = KX ? `file://${KX}/dist/katex.min.css` : "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css";
const katexJs = KX ? `file://${KX}/dist/katex.min.js` : "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js";

/* ── 塊（block）ごとの HTML ── */
let PTS = {};   // 場面の点（hero が読み、拡大図 zoom の from に使う）
function hero(b, lay, W) {
  const sc = b.scene || {}, AJ = sc.anchors ? JSON.parse(readFileSync(P(sc.anchors), "utf8")) : {}, A = AJ.pts || {};
  PTS = A;
  /* 名札がよける物の外形（illust.mjs の boxes）。絵の 3 割を超える物（人など）は囲みが粗いので除く（corefig2deck.py の BIG_BOX と同じ） */
  const BX = Object.fromEntries(Object.entries(AJ.boxes || {}).filter(([, v]) => (v[2] - v[0]) * (v[3] - v[1]) <= 0.3));
  const at = a => Array.isArray(a) ? a : (A[a] || (problems.push(`点が無い：${a}`), [0.5, 0.5]));
  const sw = pick(b.scene_width, lay) || (lay === "wide" ? 740 : W - 40);
  const tags = (sc.tags || []).map((t, i) => {
    const pos = pick(t.pos, lay) || [0, i * 20];
    return `<div class="tag" id="tag${i}" data-at='${JSON.stringify(at(t.at))}' data-side="${t.side || "auto"}" data-obj="${typeof t.at === "string" ? esc(t.at.split(".")[0]) : ""}" style="left:${pos[0]}%;top:${pos[1]}%;border-color:${tone(t.tone)};color:${tone(t.tone)}">${esc(t.text)}${t.sub ? `<small>${esc(t.sub)}</small>` : ""}</div>`;
  }).join("");
  const halos = (sc.halos || []).map(a => { const p = at(a); return `<div class="halo" style="left:${p[0] * 100}%;top:${p[1] * 100}%"></div>`; }).join("");
  const glows = (sc.glows || []).map(g => { const p = at(g.at); return `<div class="glow" style="left:${p[0] * 100}%;top:${p[1] * 100}%"></div>`; }).join("");
  const scene = sc.image ? `<div class="scn chk" id="scn" data-boxes='${JSON.stringify(BX)}' style="width:${sw}px">${img(sc.image, "scimg")}${glows}${halos}${tags}<svg class="ov"></svg>${sc.note ? `<div class="scnote">${esc(sc.note)}</div>` : ""}</div>` : "";
  const side = (b.side || []).map((s, i) => block(s, lay, W, `side${i}`)).join("");
  return `<div class="hero ${lay}">${scene}<div class="hside">${side}</div></div>`;
}
function stats(b, lay, W, id) {
  return `<div class="stats chk" id="${id}">${(b.items || []).map(s => `<div class="stat"><div class="sl">${esc(s.label)}</div><div class="sv" style="color:${tone(s.tone || "main")}">${esc(s.value)}<small>${esc(s.unit || "")}</small></div>${s.sub ? `<div class="ss">${esc(s.sub)}</div>` : ""}${s.bar ? `<div class="bar"><i style="width:${Math.max(s.bar[0] / s.bar[1], .012) * 100}%;background:${tone(s.tone || "main")}"></i></div>` : ""}</div>`).join("")}</div>`;
}
function result(b, lay, W, id) {
  const cards = (b.cards || []).map(c => `<div class="rc" style="border-color:${c.tone === "mute" ? C.line : tone(c.tone || "main")}"><div class="rt" style="color:${c.tone === "mute" ? C.sub : tone(c.tone || "main")}">${esc(c.title)}</div>
<div class="rb" style="color:${tone(c.tone || "main")}">${esc(c.value)}<small> ${esc(c.unit || "")}</small></div><div class="rs">${(c.lines || []).map(esc).join("<br>")}</div>
${c.bar ? `<div class="bar"><i style="width:${Math.max(c.bar[0] / c.bar[1], .012) * 100}%;background:${tone(c.tone || "main")}"></i></div>` : ""}</div>`).join("");
  return `<div class="res chk" id="${id}">${b.head ? `<div class="rh">${esc(b.head)}</div>` : ""}<div class="rg" style="grid-template-columns:repeat(${(b.cards || []).length},1fr)">${cards}</div>${b.note ? `<div class="rn">${esc(b.note)}</div>` : ""}</div>`;
}
function panels(b, lay, W, id) {
  const items = (b.items || []).map(p => `<div class="pn">${p.head ? `<div class="ph">${p.badge ? `<span class="nc">${esc(p.badge)}</span>` : ""}<b>${esc(p.head)}</b>${p.meta ? `<span class="pm">${esc(p.meta)}</span>` : ""}</div>` : ""}
${p.image ? img(pick(p.image, lay), "pimg") : ""}${(p.lines || []).map(l => `<div class="pl2">${esc(l)}</div>`).join("")}${p.note ? `<div class="pnote">${esc(p.note)}</div>` : ""}</div>`);
  const join_ = b.arrow ? `<div class="parr">→${b.arrow_text ? `<span>${esc(b.arrow_text)}</span>` : ""}</div>` : "";
  return `<div class="panels chk" id="${id}" style="${lay === "wide" ? `grid-template-columns:${items.map(() => "1fr").join(b.arrow ? " auto " : " ")}` : ""}">${items.join(join_)}</div>`;
}
/* 変化を描いた拡大図（references/figure-craft.md §1）。破線の橙の枠・見出し・2 つの状態・プロット。場面の点（from）と破線で結ぶ */
function zoom(b, lay, W, id) {
  const inSide = id.startsWith("side"), across = lay === "wide" && !inSide && (b.items || []).length > 1;
  const at = b.from == null ? null : Array.isArray(b.from) ? b.from : (PTS[b.from] || (problems.push(`拡大図の点が無い：${b.from}`), null));
  const items = (b.items || []).map(it => {
    const pic = it.svg ? img(it.svg, "zimg") : it.image ? img(pick(it.image, lay), "zimg") : "";
    const txt = `<div class="zt">${it.head ? `<b>${esc(pick(it.head, lay))}</b>` : ""}${(it.lines || []).map(l => `<span>${esc(l)}</span>`).join("")}</div>`;
    return `<div class="zi${across ? " col" : ""}">${across ? txt + pic : pic + txt}</div>`;
  }).join("");
  return `<div class="zoom chk" id="${id}"${at ? ` data-from='${JSON.stringify(at)}'` : ""}>${b.head ? `<div class="zh">${esc(pick(b.head, lay))}</div>` : ""}
<div class="zg" style="${across ? `grid-template-columns:repeat(${(b.items || []).length},1fr)` : ""}">${items}</div>
${b.plot ? `${b.plot_head ? `<div class="zph">${esc(pick(b.plot_head, lay))}</div>` : ""}${img(pick(b.plot, lay), "zplot")}` : ""}${b.note ? `<div class="pnote">${esc(pick(b.note, lay))}</div>` : ""}</div>`;
}
function formula(b, lay, W, id) {
  return `<div class="fbox chk" id="${id}">${b.head ? `<div class="fh">${esc(b.head)}</div>` : ""}<div class="fb2">${(b.tex || []).map(t => `<div class="fm">${tex(t)}</div>`).join("")}</div>${b.text ? `<div class="ft">${esc(b.text)}</div>` : ""}</div>`;
}
function steps(b, lay, W, id) {
  const rows = (b.items || []).map((r, i) => {
    const lab = `<span class="nc${r.n ? "" : " in"}">${esc(r.n || "入")}</span>`;
    const fm = (r.tex || []).map(t => `<div class="fm">${tex(t)}</div>`).join("") + (r.tex_note ? `<span class="rd">${esc(r.tex_note)}</span>` : "");
    const plot = r.plot ? img(pick(r.plot, lay), "splot") : "";
    return lay === "wide"
      ? `<div class="row chk" id="${id}_${i}"><div class="lab">${lab}<div><div class="rh2">${esc(r.head)}</div><div class="rd">${esc(r.desc || "")}</div></div></div><div class="rp">${fm ? `<div class="fms">${fm}</div>` : ""}${plot}</div></div>`
      : `<div class="row chk" id="${id}_${i}"><div class="lab">${lab}<div class="rh2">${esc(r.head)}</div></div><div class="rd">${esc(r.desc || "")}</div>${fm}${plot}</div>`;
  }).join("");
  return `<div class="stk"><div class="rail"></div>${rows}</div>`;
}
const flow = (b, lay, W, id) => `<div class="flow chk" id="${id}">↓ ${esc(pick(b.text, lay))}</div>`;
const key = (b, lay, W, id) => `<div class="key chk" id="${id}">${(b.items || []).map(k => `<span><i style="color:${tone(k.tone)}">${esc(k.mark)}</i> ${esc(k.text)}</span>`).join("")}</div>`;
const source = (b, lay, W, id) => `<div class="src chk" id="${id}">${esc(b.text)}</div>`;
const conclusion = (b, lay, W, id) => `<div class="concl chk" id="${id}">→ ${esc(b.text)}</div>`;
const KINDS = { hero, stats, result, panels, zoom, formula, steps, flow, key, source, conclusion };
function block(b, lay, W, id) {
  const f = KINDS[b.type]; if (!f) { problems.push(`知らない塊：${b.type}（使えるのは ${Object.keys(KINDS).join("・")}）`); return ""; }
  return f(b, lay, W, id);
}

function page(lay) {
  const W = (S.width || {})[lay] || (lay === "wide" ? 1400 : 600), wide = lay === "wide";
  const body = `<div class="ttl chk" id="ttl"><b>${esc(pick(S.title, lay))}</b>${S.lead ? `<span>${esc(pick(S.lead, lay))}</span>` : ""}</div>` +
    (S.blocks || []).map((b, i) => block(b, lay, W, `b${i}`)).join("");
  const css = `html,body{margin:0;background:#fff}body{width:${W}px;font-family:"Noto Sans CJK JP","Noto Sans JP","Hiragino Sans","Yu Gothic","Meiryo","IPAGothic",sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-size:22px}
#c{position:relative;width:${W}px;box-sizing:border-box;padding:${wide ? "34px 40px 30px" : "22px 20px 24px"};display:flex;flex-direction:column;gap:${wide ? 18 : 14}px}
.ttl b{display:block;font-weight:700;line-height:1.32;font-size:${wide ? 35 : 30}px}.ttl span{display:block;color:${C.sub};line-height:1.5;margin-top:6px;font-size:${wide ? 24 : 22}px}
.hero{display:flex;gap:28px;align-items:stretch}.hero.narrow{flex-direction:column;gap:14px}.hside{flex:1;display:flex;flex-direction:column;gap:14px;justify-content:center}
.scn{position:relative;flex:none}.scn .scimg{display:block;width:100%}.scnote{font-size:22px;color:${C.sub};margin-top:4px}
.ov{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.tag{position:absolute;font-weight:700;font-size:23px;line-height:1.25;background:rgba(255,255,255,.93);border:2px solid;border-radius:8px;padding:4px 10px 5px;white-space:nowrap;z-index:2}
.tag small{display:block;font-weight:400;font-size:22px;color:${C.sub}}
.halo{position:absolute;width:5.2%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:3px solid ${C.main};box-shadow:0 0 0 3px rgba(255,255,255,.8),0 0 14px rgba(200,87,27,.45)}
.glow{position:absolute;width:15%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,110,60,.34),rgba(255,110,60,0) 68%)}
.stats{display:flex;flex-direction:column;gap:10px}.stat{background:${C.auxL};border-radius:12px;padding:12px 18px 14px}.sl{font-size:23px;font-weight:700;color:${C.aux}}
.sv{font-size:${wide ? 52 : 44}px;font-weight:700;line-height:1.15;font-feature-settings:"tnum"}.sv small{font-size:23px;font-weight:400;color:${C.sub};margin-left:4px}.ss{font-size:22px;color:${C.sub};line-height:1.45}
.res{background:${C.auxL};border-radius:14px;padding:${wide ? "20px 24px 18px" : "16px 16px 14px"}}.rh{font-size:24px;font-weight:700;color:${C.aux};margin-bottom:12px;line-height:1.35}
.rg{display:grid;gap:${wide ? 16 : 10}px}.rc{background:#fff;border-radius:10px;padding:12px 14px 14px;border:3px solid}.rt{font-size:23px;font-weight:700}
.rb{font-size:${wide ? 60 : 48}px;font-weight:700;line-height:1.1;font-feature-settings:"tnum"}.rb small{font-size:23px;font-weight:400;color:${C.sub}}
.rs{font-size:23px;line-height:1.4;margin:2px 0 8px}.bar{height:14px;background:${C.grid};border-radius:7px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;border-radius:7px}
.rn{font-size:22px;color:${C.sub};margin-top:12px;line-height:1.5}
.panels{display:grid;gap:16px;align-items:stretch}.pn{border:1px solid ${C.line};border-radius:12px;padding:12px 14px;background:#fff}.ph{display:flex;gap:10px;align-items:center;font-size:24px;margin-bottom:8px}.pm{margin-left:auto;color:${C.sub};font-size:22px}
.pimg{display:block;width:100%;border-radius:6px}.pl2{font-size:22px;line-height:1.45;margin-top:6px}.pnote{font-size:22px;color:${C.sub};margin-top:6px;line-height:1.45}
.parr{align-self:center;font-size:44px;font-weight:700;color:${C.ink};text-align:center}.parr span{display:block;font-size:22px;color:${C.sub};font-weight:400;max-width:120px}
.zoom{border:3px dashed ${C.main};border-radius:14px;padding:12px 16px 14px;background:#fff}.zh{font-size:24px;font-weight:700;color:${C.main};margin-bottom:8px;line-height:1.35}
.zg{display:grid;gap:10px}.zi{display:flex;gap:14px;align-items:center}.zi.col{flex-direction:column;align-items:stretch}.zimg{display:block;width:58%;flex:none}.zi.col .zimg{width:100%}
.zt b{display:block;font-size:23px;line-height:1.35}.zt span{display:block;font-size:22px;line-height:1.45;color:${C.ink}}.zph{font-size:23px;font-weight:700;margin-top:10px}.zplot{display:block;width:100%;margin-top:4px}
.fbox{border:2px solid ${C.ink};border-radius:12px;padding:14px 20px;display:flex;gap:28px;align-items:center;flex-wrap:wrap}.fh{font-size:24px;font-weight:700;color:${C.aux};flex-basis:100%}.ft{flex:1;min-width:260px;font-size:22px;color:${C.sub};line-height:1.5}
.fm{font-size:24px;line-height:1.5;overflow-x:hidden}.tex.raw{font-family:monospace;font-size:22px;color:${C.sub}}
.nc{flex:none;width:42px;height:42px;border-radius:50%;background:${C.aux};color:#fff;font-weight:700;font-size:25px;display:inline-flex;align-items:center;justify-content:center;z-index:1}.nc.in{background:${C.ink};font-size:22px}
.stk{position:relative}.row{padding:${wide ? "12px 0 8px" : "14px 0 6px"};border-top:1px solid ${C.grid}}
${wide ? `.row{display:grid;grid-template-columns:460px 1fr;gap:24px}.lab{display:grid;grid-template-columns:42px 1fr;gap:12px;align-items:start}.fms{display:flex;gap:30px;align-items:baseline;flex-wrap:wrap;margin-bottom:4px}.rail{position:absolute;left:21px;top:30px;bottom:30px;width:4px;background:${C.aux};opacity:.35;border-radius:2px}`
      : `.lab{display:flex;gap:12px;align-items:center;margin-bottom:4px}.rail{display:none}`}
.rh2{font-size:26px;font-weight:700;line-height:1.35}.rd{font-size:22px;color:${C.sub};line-height:1.5}.splot{display:block;max-width:100%}
.flow{font-size:23px;font-weight:700;color:${C.aux};line-height:1.45}
.key{display:flex;flex-wrap:wrap;gap:6px 26px;font-size:22px;color:${C.sub};line-height:1.5;padding-top:12px;border-top:1px solid ${C.grid}}${wide ? "" : ".key{flex-direction:column;gap:2px}"}.key i{font-style:normal;font-weight:700}
.src{font-size:22px;color:${C.sub};line-height:1.55}.concl{font-size:${wide ? 27 : 24}px;font-weight:700;color:${C.main};line-height:1.45}`;
  const script = `<script>
/* 名札が、ほかの名札の指す物の外形や点に重なるときは、近くの空いた所へずらす（corefig2deck.py の tag_obstacles・place_tag と同じ決め方） */
function avoidTags(){const sc=document.getElementById('scn');if(!sc)return;const R=sc.getBoundingClientRect(),BX=JSON.parse(sc.dataset.boxes||'{}'),tg=[...sc.querySelectorAll('.tag')];
 const ov=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
 const info=tg.map(t=>{const p=JSON.parse(t.dataset.at);return [t.dataset.obj,[p[0]*R.width,p[1]*R.height]];});
 const bx=Object.fromEntries(Object.entries(BX).map(([k,v])=>[k,[v[0]*R.width,v[1]*R.height,v[2]*R.width,v[3]*R.height]]));const placed=[];window.__tagLeft=[];
 tg.forEach((t,i)=>{const r=t.getBoundingClientRect(),w=r.width,h=r.height,x=r.left-R.left,y=r.top-R.top,[oid,[ax,ay]]=info[i],obs=[],seen={};
  info.forEach(([tid,[px,py]],j)=>{const b=bx[tid];if(j!==i&&b&&tid&&tid!==oid&&!(b[0]-2<=ax&&ax<=b[2]+2&&b[1]-2<=ay&&ay<=b[3]+2)&&!seen[tid]){seen[tid]=1;obs.push([b[0]-8,b[1]-8,b[2]+8,b[3]+8]);}const q=j===i?12:16;obs.push([px-q,py-q,px+q,py+q]);});
  const cost=(cx,cy)=>{const a=[cx,cy,cx+w,cy+h];let c=0;for(const o of obs)c+=ov(a,o);for(const q of placed)c+=ov(a,[q[0]-6,q[1]-6,q[2]+6,q[3]+6]);return c;};
  let best=[cost(x,y),0,x,y];
  if(best[0]>0)for(let dy=-240;dy<=240;dy+=8)for(let dx=-240;dx<=240;dx+=8){const cx=x+dx,cy=y+dy;if(cx<0||cy<0||cx+w>R.width||cy+h>R.height)continue;const k=[cost(cx,cy),Math.hypot(dx,dy),cx,cy];if(k[0]<best[0]||(k[0]===best[0]&&k[1]<best[1]))best=k;}
  if(best[2]!==x||best[3]!==y){t.style.left=(best[2]/R.width*100)+'%';t.style.top=(best[3]/R.height*100)+'%';}
  if(best[0]>0)window.__tagLeft.push(t.id+'（'+Math.round(best[0])+' px²）');placed.push([best[2],best[3],best[2]+w,best[3]+h]);});}
function lines(){const sc=document.getElementById('scn');if(!sc)return;const R=sc.getBoundingClientRect(),sv=sc.querySelector('.ov');sv.setAttribute('viewBox','0 0 '+R.width+' '+R.height);let h='';
 for(const t of sc.querySelectorAll('.tag')){const r=t.getBoundingClientRect(),p=JSON.parse(t.dataset.at),x1=p[0]*R.width,y1=p[1]*R.height,col=getComputedStyle(t).color;
  const cx=r.left-R.left+r.width/2,cy=r.top-R.top+r.height/2;let x0=cx,y0=cy;const dx=x1-cx,dy=y1-cy;
  if(Math.abs(dx)/r.width>Math.abs(dy)/r.height){x0=dx>0?r.right-R.left:r.left-R.left;}else{y0=dy>0?r.bottom-R.top:r.top-R.top;}
  h+='<line x1="'+x0+'" y1="'+y0+'" x2="'+x1+'" y2="'+y1+'" stroke="'+col+'" stroke-width="3"/><circle cx="'+x1+'" cy="'+y1+'" r="6" fill="#fff" stroke="'+col+'" stroke-width="3"/>';}
 for(const z of document.querySelectorAll('.zoom[data-from]')){const r=z.getBoundingClientRect(),p=JSON.parse(z.dataset.from),x1=p[0]*R.width,y1=p[1]*R.height,col=getComputedStyle(z).borderTopColor;   /* 拡大図の枠と場面の点を破線で結ぶ */
  const x0=r.left-R.left>x1?r.left-R.left:r.right-R.left,y0=Math.min(Math.max(y1,r.top-R.top+24),r.bottom-R.top-24);
  h+='<line x1="'+x0+'" y1="'+y0+'" x2="'+x1+'" y2="'+y1+'" stroke="'+col+'" stroke-width="3" stroke-dasharray="10 7"/><circle cx="'+x1+'" cy="'+y1+'" r="7" fill="none" stroke="'+col+'" stroke-width="3"/>';}
 sv.innerHTML=h;}
function math(){const ts=[...document.querySelectorAll('.tex')];if(!ts.length)return;if(!window.katex){ts.forEach(e=>e.classList.add('raw'));window.__mathRaw=1;return;}
 for(const e of ts){try{katex.render(e.dataset.tex,e,{throwOnError:true,output:'html'});}catch(err){e.classList.add('raw');(window.__mathErr=window.__mathErr||[]).push(e.dataset.tex+'：'+err.message);}}}
Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode().catch(()=>{(window.__imgErr=window.__imgErr||[]).push(i.src)}))]).then(()=>{math();return document.fonts.ready}).then(()=>{avoidTags();lines();window.__done=1});
</script>`;
  return { W, html: `<!doctype html><html lang="ja"><meta charset="utf-8"><link rel="stylesheet" href="${katexCss}"><script src="${katexJs}" onerror="0"></script><style>${css}</style><div id="c">${body}</div>${script}</html>` };
}

/* ── 書き出しと検査 ── */
const name = S.id || "corefig", jobs = [["wide", name], ["narrow", name + "_n"]];
const pages = jobs.map(([lay, n]) => { const p = page(lay); writeFileSync(join(OUT, n + ".html"), p.html); return { lay, n, ...p }; });
{ /* 3D の場面があるのに、変化を描いた拡大図（zoom）が無い（references/figure-craft.md §1） */
  const bl = S.blocks || [], has3d = bl.some(b => b.type === "hero" && (b.scene || {}).image), hasZoom = bl.some(b => b.type === "zoom" || (b.side || []).some(s => s.type === "zoom"));
  if (has3d && !hasZoom) { const m = "3D の場面に、変化そのものを描いた拡大図（塊 zoom）が無い。2 つの状態を並べ、場面の点と破線で結ぶ"; if (STRICT) problems.push(m); else console.log("注意: " + m + "（作りかけの資料なので注意だけ。新しい資料は --strict で止まる）"); } }
if (problems.length) { console.error("止めた：\n- " + [...new Set(problems)].join("\n- ")); process.exit(2); }
if (HTML_ONLY) { console.log(`HTML だけ書いた：${pages.map(p => join(OUT, p.n + ".html")).join("・")}（撮影と検査はしていない）`); process.exit(0); }

let chromium;
for (const base of [process.cwd() + "/", import.meta.url, ...(process.env.NODE_PATH || "").split(":").filter(Boolean).map(d => join(d, "x.js")), "/opt/node22/lib/node_modules/x.js"]) {
  try { ({ chromium } = createRequire(base)("playwright")); break; } catch { }
}
if (!chromium) { console.error("playwright が見つからない。HTML だけなら --html-only。撮るには playwright と Chromium が要る（手順 5-4）。"); process.exit(2); }
let br; try { br = await chromium.launch(); } catch (e) { console.error("Chromium が起動しない（" + String(e.message).split("\n")[0] + "）。HTML だけなら --html-only。撮影は手順 5-4。"); process.exit(2); }
const report = {}; let bad = 0;
for (const { lay, n, W } of pages) {
  const pg = await br.newPage({ viewport: { width: W, height: 1000 }, deviceScaleFactor: 2 }); pg.on("pageerror", e => console.log("ページのエラー", e.message));
  await pg.goto("file://" + join(OUT, n + ".html")); await pg.waitForFunction(() => window.__done, null, { timeout: 60000 }); await pg.waitForTimeout(300);
  const rep = await pg.evaluate(MIN => {
    const c = document.getElementById("c").getBoundingClientRect(), bad = [];
    const els = [...document.querySelectorAll(".chk")].filter(e => !e.parentElement.closest(".chk")).map(e => [e.id, e.getBoundingClientRect()]);
    for (const [id, r] of els) if (r.right > c.right + .5 || r.left < c.left - .5) bad.push("はみ出し " + id);
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const [a, A] = els[i], [b, B] = els[j]; if (A.left < B.right - 1 && B.left < A.right - 1 && A.top < B.bottom - 1 && B.top < A.bottom - 1) bad.push(`重なり ${a}×${b}`); }
    const tg = [...document.querySelectorAll(".tag")].map(e => [e.id, e.getBoundingClientRect()]), sc = document.getElementById("scn")?.getBoundingClientRect();
    for (let i = 0; i < tg.length; i++) for (let j = i + 1; j < tg.length; j++) { const [a, A] = tg[i], [b, B] = tg[j]; if (A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom) bad.push(`名札の重なり ${a}×${b}`); }
    for (const [id, r] of tg) if (sc && (r.right > sc.right + 1 || r.left < sc.left - 1 || r.top < sc.top - 1 || r.bottom > sc.bottom + 1)) bad.push("名札が絵の外 " + id);
    for (const e of document.querySelectorAll(".fm,.splot,.pimg")) { const r = e.getBoundingClientRect(), p = e.closest(".chk")?.getBoundingClientRect(); if (p && r.right > p.right + 1) bad.push("式か図が枠からはみ出し " + (e.closest(".chk").id)); if (e.classList.contains("fm")) { const rg = document.createRange(); rg.selectNodeContents(e); const q = rg.getBoundingClientRect(); if (q.width && q.right > r.right + 4) bad.push("式が切れている " + e.closest(".chk").id); } else if (e.scrollWidth > e.clientWidth + 1) bad.push("図が切れている " + e.closest(".chk").id); }   // 式は KaTeX の見えない支え（strut）で scrollWidth が膨らむので、字の範囲で測る
    let min = 99, minAt = ""; for (const e of document.querySelectorAll("#c *")) { if (e.closest("svg") || e.closest(".katex") || !e.textContent.trim() || [...e.childNodes].every(n => n.nodeType !== 3 || !n.textContent.trim())) continue; const s = parseFloat(getComputedStyle(e).fontSize); if (s < min) { min = s; minAt = e.className || e.tagName; } }
    if (min < MIN) bad.push(`字が小さい ${min}px（${minAt}）`);
    if (window.__imgErr) bad.push("画像が読めない " + window.__imgErr.join(" "));
    if (window.__mathErr) bad.push("式の誤り " + window.__mathErr.join(" / "));
    if (window.__tagLeft && window.__tagLeft.length) bad.push("名札が物か名札に重なったまま（pos を変える） " + window.__tagLeft.join(" "));
    return { H: Math.ceil(c.height), bad, minFont: min, mathRaw: !!window.__mathRaw };
  }, MIN_PX);
  if (rep.mathRaw) rep.bad.push("KaTeX が読めず、式を TeX の文字のまま出した（KATEX=…/node_modules/katex を渡すか、ネットにつなぐ）");
  console.log(`${n}：横 ${W}・縦 ${rep.H}・最小の字 ${rep.minFont}px・${rep.bad.length ? "直す所 " + rep.bad.join(" / ") : "重なり・はみ出しなし"}`);
  bad += rep.bad.length; report[n] = rep;
  await pg.setViewportSize({ width: W, height: rep.H }); await pg.screenshot({ path: join(OUT, n + ".png"), clip: { x: 0, y: 0, width: W, height: rep.H } }); await pg.close();
}
await br.close(); writeFileSync(join(OUT, name + ".layout.json"), JSON.stringify(report, null, 1));
console.log(`撮った：${jobs.map(([, n]) => join(OUT, n + ".png")).join("・")}（2 倍の解像度）。次は samples/core の 4 枚と並べて見比べる（手順 5）。`);
process.exit(bad ? 2 : 0);
