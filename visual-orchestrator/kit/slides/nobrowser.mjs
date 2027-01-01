// nobrowser.mjs — ブラウザ（Chromium）の無い環境で、スライドの HTML を開いて検査・撮影・PPTX の書き出しをするための代役。
// 1 枚のスライドは絶対座標なので、足りないのは「CSS の値の計算」「文字の折り返し」「絵の描画」だけ。それを次の 4 つで補う。
//   jsdom（DOM と JavaScript）・@napi-rs/canvas（字幅の計測と絵）・@resvg/resvg-js（SVG の描画）・Noto Sans JP の TTF（@expo-google-fonts/noto-sans-jp）
//   入れ方：npm install --no-save jsdom @napi-rs/canvas @resvg/resvg-js @expo-google-fonts/noto-sans-jp
// 分かること：文字のはみ出し・舞台の外・空の枠・無い図・文章・豊かさ、1 枚ずつの絵、PPTX。
// 分からないこと：WebGL の 3D、アニメーション、編集画面の見え方、実物のブラウザとの細かな差（字詰めは palt の表で近づけた推定値）。
// 使う側は open_page.mjs を通す。直接の確認：node nobrowser.mjs slides.html 出力フォルダ [--dark]
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const K = path.dirname(fileURLToPath(import.meta.url));
const reqs = [createRequire(import.meta.url), createRequire(path.join(process.cwd(), "x.js"))];
const load = (n) => { for (const r of reqs) { try { return r(n); } catch (e) { if (!/Cannot find module/.test(e.message)) throw e; } } return null; };
const where = (n) => { for (const r of reqs) { try { return r.resolve(n); } catch (e) { /* 次へ */ } } return null; };
export const NEED = ["jsdom", "@napi-rs/canvas", "@resvg/resvg-js"];
export const missing = () => NEED.filter((n) => !where(n));
export const HOW = "npm install --no-save " + NEED.join(" ") + " @expo-google-fonts/noto-sans-jp";

/* ── 書体 ── */
const FAM = "VKSans"; let CV = null, RS = null, fontFiles = [], fontNote = "";
function fonts() {
  if (CV) return; CV = load("@napi-rs/canvas"); RS = load("@resvg/resvg-js");
  const pkg = where("@expo-google-fonts/noto-sans-jp/package.json"); const got = [];
  const dir = process.env.VK_FONT_DIR || (pkg && path.dirname(pkg));
  if (dir) for (const f of ["400Regular/NotoSansJP_400Regular.ttf", "500Medium/NotoSansJP_500Medium.ttf", "700Bold/NotoSansJP_700Bold.ttf"]) { const p = [path.join(dir, f), path.join(dir, path.basename(f))].find((x) => fs.existsSync(x)); if (p) got.push(p); }
  if (!got.length) { for (const f of ["/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf", "/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf", "C:/Windows/Fonts/YuGothM.ttc", "C:/Windows/Fonts/meiryo.ttc", "/System/Library/Fonts/ヒラギノ角ゴシック W3.ttc"]) if (fs.existsSync(f)) { got.push(f); break; }
    fontNote = got.length ? `書体は ${path.basename(got[0])} で代用（Noto Sans JP が無い。字幅は目安）` : "日本語の書体が見つからない（字幅は目安、絵の日本語は出ない）"; }
  /* 太さごとに別の名前で登録する（同じ名前にすると、最後の太さだけが使われる） */
  const of = (w) => got.find((f) => f.includes(w)); for (const [k, w] of [["400", "400Regular"], ["500", "500Medium"], ["700", "700Bold"]]) if (got.length) CV.GlobalFonts.registerFromPath(of(w) || (k === "700" ? got[got.length - 1] : got[0]), FAM + k);
  fontFiles = [...got]; for (const f of ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/freefont/FreeSans.ttf", "C:/Windows/Fonts/segoeui.ttf", "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"]) if (fs.existsSync(f)) { fontFiles.push(f); break; }   // ₂・⁻¹ など、日本語の書体に無い字の代わり
}
const PALT = JSON.parse(fs.readFileSync(path.join(K, "palt.json"), "utf8")).adj;
let mctx = null; const mcache = new Map();
/** 文字列の幅（px）。palt＝字詰め（deck.css の font-feature-settings: "palt"） */
export function textWidth(s, size, weight = 400, palt = true, ls = 0) {
  if (!s) return 0; if (!mctx) mctx = CV.createCanvas(4, 4).getContext("2d");
  const w = weight >= 600 ? 700 : weight >= 500 ? 500 : 400, key = w + "|" + s; let em = mcache.get(key);
  if (em === undefined) { mctx.font = `100px "${FAM}${w}"`; em = mctx.measureText(s).width / 100; if (mcache.size < 60000) mcache.set(key, em); }
  let a = 0; if (palt) for (const c of s) if (PALT[c]) a += PALT[c][0] / 1000;
  return (em + a) * size + ls * [...s].length;
}
/* ── 折り返し（white-space: pre-wrap、overflow-wrap: anywhere、日本語の行頭・行末の決まり） ── */
const NOHEAD = new Set([..."、。，．・：；？！ー々」』】〕〉》）)]}｝］,.!?:;%％゛゜’”…‥"]), NOTAIL = new Set([..."「『【〔〈《（([{｛［‘“"]);
const isCJK = (c) => /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u30FF]/.test(c);
function units(s) { const out = []; let cur = "";
  const cs = [...s]; for (let i = 0; i < cs.length; i++) { const c = cs[i], n = cs[i + 1]; cur += c; if (n === undefined) break;
    const brk = c === " " ? n !== " " : (isCJK(c) || isCJK(n) || c === "-" || c === "\u2013" || c === "\u2014") && !NOHEAD.has(n) && !NOTAIL.has(c) && n !== " " && !(c === "-" && /\d/.test(n)); if (brk) { out.push(cur); cur = ""; } }
  if (cur) out.push(cur); return out; }
export function wrap(s, width, size, weight, palt, ls) {
  const W = (t) => textWidth(t, size, weight, palt, ls), res = [];
  for (const para of String(s).split("\n")) { let line = "", lw = 0;
    for (let u of units(para)) { let w = W(u), tw = W(u.replace(/ +$/, ""));
      if (lw + tw > width + .01 && line) { res.push(line); line = ""; lw = 0; }
      if (tw > width) { for (const c of u) { const cw = W(c); if (lw + cw > width + .01 && line) { res.push(line); line = ""; lw = 0; } line += c; lw += cw; } continue; }
      line += u; lw += w; }
    res.push(line); }
  return res;
}

/* ── CSS：必要な分だけの読み取りと計算 ── */
const split = (s, sep) => { const o = []; let d = 0, q = "", b = ""; for (const c of s) { if (q) { if (c === q) q = ""; b += c; continue; } if (c === '"' || c === "'") { q = c; b += c; continue; } if (c === "(" || c === "[") d++; if (c === ")" || c === "]") d--; if (!d && (sep === " " ? /\s/.test(c) : c === sep)) { if (sep !== " " || b) o.push(b); b = ""; } else b += c; } if (b.trim() || sep !== " ") o.push(b); return o.map((x) => x.trim()); };
const SIDES = ["top", "right", "bottom", "left"], BSTY = /^(none|solid|dashed|dotted|double|hidden)$/, BW = /^(0|[\d.]+(px|em|rem)|thin|medium|thick|calc\(.*\))$/;
function expand(p, v) { // 一括の指定を、個別の指定に開く
  const box = (n, suf = "") => { const t = split(v, " "); const x = [t[0], t[1] ?? t[0], t[2] ?? t[0], t[3] ?? t[1] ?? t[0]]; return SIDES.map((s, i) => [n ? `${n}-${s}${suf}` : s, x[i]]); };
  if (p === "padding" || p === "margin") return box(p); if (p === "inset") return box("");
  if (p === "border-width") return box("border", "-width"); if (p === "border-color") return box("border", "-color"); if (p === "border-style") return box("border", "-style");
  const m = /^border(-top|-right|-bottom|-left)?$/.exec(p);
  if (m) { let w = "medium", s = "none", c = "currentcolor"; for (const t of split(v, " ")) { if (BSTY.test(t)) s = t; else if (BW.test(t)) w = t; else c = t; } if (v === "0") w = "0px"; if (s === "none") w = "0px";
    return (m[1] ? [m[1].slice(1)] : SIDES).flatMap((x) => [[`border-${x}-width`, w], [`border-${x}-style`, s], [`border-${x}-color`, c]]); }
  if (p === "background") { const ly = split(v, ","), im = ly.filter((l) => /gradient\(|url\(/.test(l)), last = split(ly[ly.length - 1], " ").filter((t) => !/gradient\(|url\(/.test(t)); return [["background-image", im.length ? im.join(",") : "none"], ["background-color", last[0] && !/^(no-repeat|repeat|center|top|left|0)$/.test(last[0]) ? last[0] : "transparent"]]; }
  if (p === "font") { const mm = /^(?:(italic|normal)\s+)?(?:(\d{3}|bold|normal)\s+)?([\d.]+(?:px|em|rem)|calc\([^)]*\))(?:\/([\d.a-z]+))?\s+(.+)$/.exec(v); return mm ? [["font-weight", mm[2] || "400"], ["font-size", mm[3]], ["line-height", mm[4] || "normal"], ["font-family", mm[5]]] : []; }
  return [[p, v]];
}
export function decls(t) { const o = []; for (const d of split(t.replace(/\/\*[\s\S]*?\*\//g, ""), ";")) { const i = d.indexOf(":"); if (i < 1) continue; let p = d.slice(0, i).trim(), v = d.slice(i + 1).trim(); if (!p.startsWith("--")) p = p.toLowerCase(); const imp = /\s*!important$/i.test(v); if (imp) v = v.replace(/\s*!important$/i, ""); o.push([p, v, imp]); } return o; }
const spec = (s) => { let a = 0, b = 0, c = 0; const t = s.replace(/:(?:not|is|has)\(/g, "(").replace(/::[\w-]+/g, () => { c++; return ""; }).replace(/\[[^\]]*\]/g, () => { b++; return ""; }).replace(/#[\w-]+/g, () => { a++; return ""; }).replace(/\.[\w-]+/g, () => { b++; return ""; }).replace(/:[\w-]+(\([^)]*\))?/g, () => { b++; return ""; }); c += (t.match(/[a-z][\w-]*/gi) || []).length; return a * 1e6 + b * 1e3 + c; };
function parseCSS(css, media, out, order) { css = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@(import|charset)\s+(url\(("[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*')[^;{}]*;/g, ""); let i = 0;
  while (i < css.length) { const b = css.indexOf("{", i); if (b < 0) break; const semi = css.indexOf(";", i); if (semi >= 0 && semi < b && css.slice(i, b).trim().startsWith("@")) { i = semi + 1; continue; }
    let d = 1, e = b + 1; while (e < css.length && d) { if (css[e] === "{") d++; else if (css[e] === "}") d--; e++; }
    const head = css.slice(i, b).trim(), body = css.slice(b + 1, e - 1); i = e;
    if (head.startsWith("@media")) { if (media(head.slice(6))) parseCSS(body, media, out, order); continue; }
    if (head.startsWith("@supports") || head.startsWith("@layer")) { parseCSS(body, media, out, order); continue; } if (head.startsWith("@")) continue;
    const ds = decls(body).flatMap(([p, v, imp]) => expand(p, v).map(([q, w]) => [q, w, imp]));
    for (const sel of split(head, ",")) { const pe = /::?(before|after)$/.exec(sel); if (/::/.test(sel) && !pe) continue; out.push({ sel: pe ? sel.slice(0, pe.index) || "*" : sel, pe: pe ? pe[1] : "", s: spec(sel), n: order.n++, ds }); } } }
const INH = new Set("color font-family font-size font-weight font-style line-height letter-spacing text-align white-space visibility text-anchor dominant-baseline paint-order fill fill-opacity stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin marker-start marker-mid marker-end cursor font-variant-numeric".split(" "));
const ATTR = new Set("fill fill-opacity stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin opacity color font-family font-size font-weight font-style letter-spacing text-anchor dominant-baseline paint-order visibility display marker-start marker-mid marker-end stop-color stop-opacity".split(" "));
const INIT = { "background-color": "rgba(0, 0, 0, 0)", "background-image": "none", "background-size": "auto", "background-position": "0% 0%", "background-repeat": "repeat", color: "rgb(0, 0, 0)", "font-size": "16px", "font-weight": "400", "line-height": "normal", display: "block", visibility: "visible", position: "static", transform: "none", filter: "none", opacity: "1", "text-align": "left" };
for (const s of SIDES) { INIT["padding-" + s] = INIT["margin-" + s] = INIT[`border-${s}-width`] = "0px"; INIT[`border-${s}-style`] = "none"; INIT[s] = "auto"; }
const kebab = (k) => k.startsWith("--") ? k : k === "cssFloat" ? "float" : k.replace(/^webkit(?=[A-Z])/, "-webkit").replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

export async function openPage(file, { dark = false, any = false } = {}) {   // any：スライドでないページ（資料の HTML）も開く
  const miss = missing(); if (miss.length) throw new Error("ブラウザなしの検査に要る部品が無い：" + miss.join("・") + "（" + HOW + "）");
  fonts(); const { JSDOM, VirtualConsole } = load("jsdom"); const base = path.dirname(path.resolve(file)); const errs = [];
  let html = fs.readFileSync(file, "utf8"); if (!/^<!doctype/i.test(html)) html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"></head><body>' + html + "</body></html>";
  const vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (!/Not implemented|Could not load|Could not parse CSS/.test(e.message)) errs.push(String((e.detail && e.detail.message) || e.message)); });
  const warn = new Set(); let api;
  const dom = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc, url: "http://localhost/", beforeParse: (w) => { api = shim(w, { dark, base, warn }); } });
  const w = dom.window; if (any) await new Promise((r) => setTimeout(r, 1500)); else for (let i = 0; i < 100 && !(w.VK && w.VK.app && w.VK.app.deck); i++) await new Promise((r) => setTimeout(r, 50));
  return { kind: "nobrowser", errors: errs, window: w,
    notes: () => [...(fontNote ? [fontNote] : []), ...warn],
    evaluate: async (fn, arg) => { const f = w.eval("(" + (typeof fn === "string" ? fn : fn.toString()) + ")"); return f(arg); },
    script: (code) => { w.eval(code); },
    shot: async (node, out, scale = 1) => { const n = typeof node === "string" ? w.document.querySelector(node) : node; const c = await api.paint(n, scale); fs.writeFileSync(out, c.toBuffer("image/png")); return c; },
    svg: (node, o) => api.svgPNG(node, o), debug: (n) => api.text(n), fig: (n, zoom) => api.fig(n, zoom), texts: (n) => api.texts(n), orphans: (sel) => api.orphans(w.document.querySelector(sel)), close: async () => { w.close(); } };
}

function shim(w, { dark, base, warn }) {
  const media = (q) => { q = q.toLowerCase(); if (/print/.test(q) && !/not\s+print/.test(q)) return false; if (/prefers-color-scheme:\s*dark/.test(q)) return dark; if (/prefers-color-scheme:\s*light/.test(q)) return !dark; if (/prefers-reduced-motion:\s*reduce/.test(q)) return true;
    const mx = /max-width:\s*([\d.]+)px/.exec(q), mn = /min-width:\s*([\d.]+)px/.exec(q); if (mx && 1280 > +mx[1]) return false; if (mn && 1280 < +mn[1]) return false; return !/hover|pointer/.test(q); };
  w.matchMedia = (q) => ({ matches: media(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  for (const n of ["ResizeObserver", "IntersectionObserver"]) w[n] = class { observe() {} unobserve() {} disconnect() {} };
  w.setImmediate = (f, ...x) => setImmediate(() => f(...x)); w.clearImmediate = clearImmediate;   // JSZip（PPTX の圧縮）が使う。無いと待ち続ける
  w.Element.prototype.scrollIntoView = function () {}; w.HTMLImageElement.prototype.decode = async () => {}; w.scrollTo = () => {};
  /* style 属性：jsdom の解釈は var() を捨てるので、文字のまま持つ */
  const parse = (el) => { const m = new Map(); for (const [p, v, i] of decls(el.getAttribute("style") || "")) m.set(p, i ? v + " !important" : v); return m; };
  const put = (el, m) => { const t = [...m].map(([p, v]) => `${p}: ${v};`).join(" "); if (t) el.setAttribute("style", t); else el.removeAttribute("style"); };
  const SC = new WeakMap(); const styleOf = (el) => { let p = SC.get(el); if (p) return p; const api = {
    getPropertyValue: (k) => (parse(el).get(k) || "").replace(/\s*!important$/, ""), setProperty: (k, v, pr) => { const m = parse(el); if (v == null || v === "") m.delete(k); else m.set(k, String(v) + (pr ? " !important" : "")); put(el, m); }, removeProperty: (k) => { const m = parse(el); m.delete(k); put(el, m); } };
    p = new Proxy(api, { get: (t, k) => { if (k in t) return t[k]; if (typeof k !== "string") return undefined; if (k === "cssText") return el.getAttribute("style") || ""; if (k === "length") return parse(el).size; const m = parse(el), q = kebab(k); if (m.has(q)) return m.get(q); const hit = [...m].flatMap(([a, b]) => expand(a, b)).filter((x) => x[0] === q).pop(); return hit ? hit[1] : ""; },
      set: (t, k, v) => { if (k === "cssText") { const m = new Map(); decls(String(v)).forEach(([a, b, i]) => { m.delete(a); m.set(a, i ? b + " !important" : b); }); put(el, m); } else api.setProperty(kebab(k), v == null ? "" : String(v)); return true; } }); SC.set(el, p); return p; };
  for (const C of [w.HTMLElement, w.SVGElement]) Object.defineProperty(C.prototype, "style", { configurable: true, get() { return styleOf(this); }, set(v) { styleOf(this).cssText = v; } });

  /* 決まり（style 要素）の一覧 */
  let ruleKey = "", rules = [], RC = new WeakMap();
  const allRules = () => { const st = [...w.document.querySelectorAll("style")]; const key = st.map((s) => s.textContent.length).join(","); if (key !== ruleKey) { ruleKey = key; rules = []; const o = { n: 0 }; st.forEach((s) => parseCSS(s.textContent, media, rules, o)); RC = new WeakMap(); } return rules; };
  const m1 = (el, sel) => { const i = sel.indexOf(":has("); if (i < 0) { try { return el.matches(sel); } catch (e) { return false; } }
    let d = 1, j = i + 5; while (j < sel.length && d) { if (sel[j] === "(") d++; if (sel[j] === ")") d--; j++; } const a = sel.slice(0, i), inner = sel.slice(i + 5, j - 1), rest = sel.slice(j);
    if (!rest) return m1(el, a) && !!el.querySelector(inner); if (!/^\s/.test(rest)) return false; if (!m1(el, a + rest)) return false; const host = el.parentElement && el.parentElement.closest(a); return !!host && !!host.querySelector(inner); };
  const sig = (el) => { let s = ""; for (let e = el; e && e.nodeType === 1; e = e.parentElement) s += e.tagName + "." + (e.getAttribute("class") || "") + "#" + e.id + (e.hidden ? "h" : "") + "/"; return s + (el.closest(".vk-s") ? (el.closest(".vk-s").querySelector('.tx[style*="font-size: 56px"]') ? "T" : "") : "") + (el.classList.contains("tx") ? el.getAttribute("style") : ""); };
  const matched = (el, pe) => { const R = allRules(), k = sig(el) + pe; let c = RC.get(el); if (c && c[pe || "_"] && c[pe || "_"].k === k) return c[pe || "_"].v; const v = new Map(); const hit = R.filter((r) => r.pe === pe && m1(el, r.sel)).sort((a, b) => a.s - b.s || a.n - b.n);
    for (const imp of [false, true]) for (const r of hit) for (const [p, x, i] of r.ds) if (!!i === imp) v.set(p, { v: x, i }); if (!c) RC.set(el, c = {}); c[pe || "_"] = { k, v }; return v; };
  const raw = (el, p, pe) => { const m = matched(el, pe || ""), a = m.get(p); if (!pe) { let inl; for (const [q, v, i] of decls(el.getAttribute("style") || "")) for (const [q2, v2] of expand(q, v)) if (q2 === p && (!inl || i || !inl.i)) inl = { v: v2, i }; if (inl && !(a && a.i && !inl.i)) return inl.v; } if (a) return a.v;
    if (!pe && ATTR.has(p) && el.namespaceURI === "http://www.w3.org/2000/svg") { const x = el.getAttribute(p); if (x != null && x !== "") return x; } return undefined; };
  const subst = (el, v, depth = 0) => { if (depth > 12 || !v.includes("var(")) return v; const i = v.indexOf("var("); let d = 1, j = i + 4; while (j < v.length && d) { if (v[j] === "(") d++; if (v[j] === ")") d--; j++; } const [n, ...fb] = split(v.slice(i + 4, j - 1), ","); const x = val(el, n) || fb.join(","); return subst(el, v.slice(0, i) + x + v.slice(j), depth + 1); };
  const mix = (v) => { const i = v.indexOf("color-mix("); if (i < 0) return v; let d = 1, j = i + 10; while (j < v.length && d) { if (v[j] === "(") d++; if (v[j] === ")") d--; j++; } const [, a, b] = split(v.slice(i + 10, j - 1), ","); const P = (t) => { const m = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(t.trim()); return [rgba(mix(m[1])), m[2] === undefined ? null : +m[2] / 100]; }; let [ca, pa] = P(a), [cb, pb] = P(b); if (pa === null) pa = pb === null ? .5 : 1 - pb; pb = 1 - pa; const al = ca[3] * pa + cb[3] * pb, ch = [0, 1, 2].map((k) => al ? Math.round((ca[k] * ca[3] * pa + cb[k] * cb[3] * pb) / al) : 0); return v.slice(0, i) + `rgba(${ch.join(", ")}, ${+al.toFixed(3)})` + v.slice(j); };
  let pc = null; const cc = new Map(); const rgba = (c) => { if (cc.has(c)) return cc.get(c); if (!pc) pc = CV.createCanvas(1, 1).getContext("2d", { willReadFrequently: true }); pc.clearRect(0, 0, 1, 1); pc.fillStyle = "rgba(0,0,0,0)"; try { pc.fillStyle = c; } catch (e) { /* 読めない色 */ } pc.fillRect(0, 0, 1, 1); const d = pc.getImageData(0, 0, 1, 1).data, r = [d[0], d[1], d[2], d[3] / 255]; cc.set(c, r); return r; };
  const px = (v, fs, ref) => { v = String(v).trim(); const c = /^calc\((.*)\)$/.exec(v); if (c) { const t = c[1].replace(/(-?[\d.]+)(px|em|rem|%)?/g, (m, n, u) => u ? px(n + u, fs, ref) : n); return /^[-+*/().\d\s]+$/.test(t) ? Function("return (" + t + ")")() : 0; } const m = /^(-?[\d.]+)(px|em|rem|%|pt)?$/.exec(v); if (!m) return v === "medium" ? 3 : v === "thin" ? 1 : v === "thick" ? 5 : 0; const n = +m[1]; return m[2] === "em" ? n * fs : m[2] === "rem" ? n * 16 : m[2] === "%" ? n / 100 * (ref ?? fs) : m[2] === "pt" ? n * 4 / 3 : n; };
  const fsize = (el, pe) => { const v = raw(el, "font-size", pe); const pa = pe ? el : el.parentElement; if (v === undefined) return pa ? fsize(pa) : 16; if (v === "inherit") return fsize(pa); return px(subst(el, v), pa ? fsize(pa) : 16); };
  function val(el, p, pe) { // 計算した値
    if (p === "font-size") return +fsize(el, pe).toFixed(4) + "px"; let v = raw(el, p, pe), at = el;
    if (v === undefined || v === "inherit") { if (p.startsWith("--") || INH.has(p) || v === "inherit") { if (pe) return val(el, p); return el.parentElement ? val(el.parentElement, p) : (p.startsWith("--") ? "" : INIT[p] ?? ""); } if (p === "display" && el.hidden) return "none"; return INIT[p] ?? ""; }
    v = subst(at, v).trim(); if (p.startsWith("--")) return v; if (v.includes("color-mix(")) v = mix(v);
    if (/^currentcolor$/i.test(v)) return p === "color" ? (el.parentElement ? val(el.parentElement, "color") : INIT.color) : val(el, "color");
    if (p === "line-height") return v; if (p === "font-weight") return v === "bold" ? "700" : v === "normal" ? "400" : v;
    if (/^(padding|margin|border)-\w+(-width)?$/.test(p) && !/style|color/.test(p)) return px(v, fsize(el, pe)) + "px"; return v; }
  const lineH = (el) => { const v = val(el, "line-height"), fs = fsize(el); if (v === "normal") return fs * 1.45; return /^[\d.]+$/.test(v) ? +v * fs : px(v, fs); };
  const CS = (el, pe) => new Proxy({}, { get: (t, k) => { if (typeof k !== "string") return undefined; if (k === "getPropertyValue") return (n) => k2(el, n, pe); if (k === "length") return 0; return k2(el, kebab(k), pe); }, has: () => true });
  const k2 = (el, p, pe) => p === "line-height" ? lineH(el) + "px" : p === "width" || p === "height" ? rectOf(el)[p === "width" ? "w" : "h"] + "px" : val(el, p, pe);
  w.getComputedStyle = (el, pe) => CS(el, pe ? pe.replace(/^:+/, "") : "");

  /* ── 配置：スライド（.vk-s）の左上を 0,0 とする座標 ── */
  const N = (el, p) => parseFloat(val(el, p)) || 0;
  const txBox = (tx) => { const r = rectOf(tx), pt = N(tx, "padding-top"), pb = N(tx, "padding-bottom"), pl = N(tx, "padding-left"), pr = N(tx, "padding-right"); const iw = r.w - pl - pr; let y = 0; const L = [];
    for (const ln of tx.children) { const fs = fsize(ln), ml = N(ln, "margin-left"), mb = N(ln, "margin-bottom"), ip = N(ln, "padding-left"), we = +val(ln, "font-weight") || 400, lh = lineH(ln), ls = val(ln, "letter-spacing"), lsp = ls && ls !== "normal" ? px(ls, fs) : 0, cw = iw - ml - ip;
      const rows = wrap(ln.textContent.replace(/\u200b/g, ""), cw, fs, we, true, lsp), h = Math.max(rows.length * lh, px(val(ln, "min-height") || "0", fs)); const wide = Math.max(0, ...rows.map((t) => textWidth(t.replace(/ +$/, ""), fs, we, true, lsp)));
      L.push({ ln, x: r.x + pl + ml, y, w: iw - ml, h, pad: ip, rows, lh, fs, we, wide: wide + ip, ls: lsp }); y += h + mb; }
    const last = tx.children.length ? N(tx.children[tx.children.length - 1], "margin-bottom") : 0; const free = r.h - pt - pb - y, jc = val(tx, "justify-content"), off = r.y + pt + (jc === "center" ? free / 2 : jc === "flex-end" ? free : 0); L.forEach((l) => { l.y += off; }); return { r, L, need: y - last }; };
  const tbBox = (tb) => { const p = rectOf(tb.parentElement), rows = [...tb.querySelectorAll("tr")], cols = Math.max(1, ...rows.map((r) => r.children.length)), cw = p.w / cols; let y = p.y; const R = rows.map((tr) => { const cells = [...tr.children].map((td, k) => { const fs = fsize(td), we = +val(td, "font-weight") || 400, pl = N(td, "padding-left"), pr = N(td, "padding-right"), pt = N(td, "padding-top"), pb = N(td, "padding-bottom"), bw = N(td, "border-bottom-width"), lh = lineH(td); const t = wrap(td.textContent, cw - pl - pr, fs, we, true, 0); return { td, x: p.x + k * cw, w: cw, rows: t, fs, we, pl, pt, bw, lh, h: Math.max(t.length, 1) * lh + pt + pb + bw }; }); const h = Math.max(0, ...cells.map((c) => c.h)); const o = { tr, y, h, cells }; y += h; return o; }); return { R, x: p.x, y: p.y, w: p.w, h: y - p.y }; };
  const inkCache = new WeakMap();
  function rectOf(n) { if (!n || n.nodeType !== 1) return { x: 0, y: 0, w: 1280, h: 720 }; if (n.classList.contains("vk-s")) return { x: 0, y: 0, w: 1280, h: 720 }; const root = n.closest(".vk-s"); if (!root) return { x: 0, y: 0, w: 1280, h: 720 };
    const tag = n.tagName.toLowerCase(); const svg = n.namespaceURI === "http://www.w3.org/2000/svg" && tag !== "svg" ? n.closest("svg") : null;
    if (svg) { let top = svg; while (top.parentElement.closest("svg")) top = top.parentElement.closest("svg"); if (n !== top.querySelector("*")) return { x: 0, y: 0, w: 0, h: 0 }; return ink(top); }
    if (tag === "svg" && n.parentElement.closest("svg")) return { x: 0, y: 0, w: 0, h: 0 };
    if (n.classList.contains("ln")) { const b = txBox(n.parentElement).L.find((l) => l.ln === n); return { x: b.x, y: b.y, w: b.w, h: b.h }; }
    if (tag === "table") return tbBox(n); if (tag === "tr" || tag === "td") { const b = tbBox(n.closest("table")); for (const r of b.R) { if (r.tr === n) return { x: b.x, y: r.y, w: b.w, h: r.h }; const c = r.cells.find((q) => q.td === n); if (c) return { x: c.x, y: r.y, w: c.w, h: r.h }; } }
    if (tag === "span" && n.closest(".deco")) { const d = n.closest(".deco"), r = rectOf(d); const ow = (e) => [...e.childNodes].reduce((s, c) => s + (c.nodeType === 3 ? textWidth(c.textContent, fsize(e), +val(e, "font-weight") || 400) : c.nodeType === 1 ? ow(c) + N(c, "margin-left") : 0), 0); const wd = ow(n); if (n.parentElement !== d) { const pr = rectOf(n.parentElement); return { x: pr.x + pr.w - wd, y: r.y, w: wd, h: r.h }; } return { x: n === d.lastElementChild ? r.x + r.w - wd : r.x, y: r.y, w: wd, h: Math.min(r.h, lineH(n)) }; }
    let cb = n.parentElement; while (cb && !cb.classList.contains("vk-s") && val(cb, "position") === "static") cb = cb.parentElement; const C = rectOf(cb && val(n, "position") === "static" ? n.parentElement : cb), fs = fsize(n);
    if (val(n, "position") === "static") { const W1 = val(n, "width"), H1 = val(n, "height"); return { x: C.x, y: C.y, w: W1 && W1 !== "auto" ? px(W1, fs, C.w) : C.w, h: H1 && H1 !== "auto" ? px(H1, fs, C.h) : C.h }; }
    const g = (p, ref) => { const v = val(n, p); return v === "" || v === "auto" ? null : px(v, fs, ref); }; const l = g("left", C.w), r = g("right", C.w), t = g("top", C.h), b = g("bottom", C.h); let W = g("width", C.w), H = g("height", C.h); if (W === null) W = l !== null && r !== null ? C.w - l - r : C.w; if (H === null) H = t !== null && b !== null ? C.h - t - b : C.h;
    return { x: C.x + (l !== null ? l : r !== null ? C.w - r - W : 0), y: C.y + (t !== null ? t : b !== null ? C.h - b - H : 0), w: W, h: H }; }
  const DR = (r) => ({ x: r.x, y: r.y, left: r.x, top: r.y, width: r.w, height: r.h, right: r.x + r.w, bottom: r.y + r.h });
  w.Element.prototype.getBoundingClientRect = function () { return DR(rectOf(this)); }; w.Range.prototype.getBoundingClientRect = function () { const n = this.startContainer; const e = n.nodeType === 1 ? n : n.parentElement, r = rectOf(e); return DR(n.nodeType === 3 ? { ...r, w: textWidth(n.textContent, fsize(e), +val(e, "font-weight") || 400) } : r); };
  const G = (C, p, f) => Object.defineProperty(C.prototype, p, { configurable: true, get() { return f(this); } });
  const par = (n) => n.parentElement ? rectOf(n.parentElement) : { x: 0, y: 0 };
  G(w.HTMLElement, "offsetTop", (n) => rectOf(n).y - par(n).y); G(w.HTMLElement, "offsetLeft", (n) => rectOf(n).x - par(n).x); G(w.HTMLElement, "offsetHeight", (n) => rectOf(n).h); G(w.HTMLElement, "offsetWidth", (n) => rectOf(n).w);
  G(w.Element, "clientHeight", (n) => rectOf(n).h); G(w.Element, "clientWidth", (n) => rectOf(n).w);
  G(w.Element, "scrollWidth", (n) => n.classList.contains("ln") && n.closest(".vk-s") ? Math.max(rectOf(n).w, Math.ceil(txBox(n.parentElement).L.find((l) => l.ln === n).wide)) : rectOf(n).w); G(w.Element, "scrollHeight", (n) => rectOf(n).h);
  w.SVGElement.prototype.getComputedTextLength = function () { return textWidth(this.textContent, fsize(this), +val(this, "font-weight") || 400, false); };
  w.SVGElement.prototype.getScreenCTM = w.SVGElement.prototype.getCTM = function () { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; }, multiply() { return this; } }; };
  w.SVGElement.prototype.getBBox = function () { const f = fsize(this), tw = textWidth(this.textContent, f, +val(this, "font-weight") || 400, false), a = (k) => +(this.getAttribute(k) || 0); return this.tagName === "text" ? { x: a("x"), y: a("y") - f * .88, width: tw, height: f * 1.2 } : { x: a("x"), y: a("y"), width: a("width"), height: a("height") }; };

  /* ── SVG：画面の CSS を書き写してから resvg で描く ── */
  const SVGP = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "stroke-linejoin", "opacity", "color", "font-size", "font-weight", "font-style", "letter-spacing", "text-anchor", "dominant-baseline", "paint-order", "visibility", "display", "marker-start", "marker-mid", "marker-end", "stop-color", "stop-opacity", "transform", "transform-origin", "filter"];
  const own = (a, b) => { let s = ""; for (const p of SVGP) { const v = val(a, p); if (v === "" || (INIT[p] === v && p !== "visibility" && p !== "color")) continue; if ((p === "transform" || p === "filter") && v === "none") continue; s += p + ":" + v + ";"; } b.setAttribute("style", s); for (let i = 0; i < a.children.length; i++) if (b.children[i]) own(a.children[i], b.children[i]); };
  /* 矢じり（marker）の context-stroke は resvg が読めないので、使う線の色ごとに矢じりを写す */
  const ctxMarker = (c) => { let k = 0; for (const e of c.querySelectorAll("[style*='marker']")) { let st = e.getAttribute("style"); const col = /(?:^|;)stroke:([^;]+)/.exec(st); st = st.replace(/(marker-(?:start|mid|end)):url\(["']?#([^)"']+)["']?\)/g, (m, a, id) => { const mk = [...c.querySelectorAll("marker")].find((q) => q.id === id); if (!mk || !/context-(stroke|fill)/.test(mk.outerHTML)) return m; const n = mk.cloneNode(true); n.id = id + "-c" + k++; for (const q of n.querySelectorAll("*")) { for (const at of ["style", "fill", "stroke"]) if (/context-/.test(q.getAttribute(at) || "")) q.setAttribute(at, q.getAttribute(at).replace(/context-(stroke|fill)/g, col ? col[1] : "#000")); } mk.parentNode.append(n); return `${a}:url(#${n.id})`; }); e.setAttribute("style", st); } };
  const clean = (t) => { if (/context-(stroke|fill)/.test(t) && !/id="[^"]*-c\d+"/.test(t)) { const d = new w.DOMParser().parseFromString(t, "image/svg+xml"); if (!d.querySelector("parsererror")) { ctxMarker(d.documentElement); t = new w.XMLSerializer().serializeToString(d); } } if (/<foreignObject/i.test(t)) warn.add("図の中の foreignObject は描けない（ブラウザで確かめる）"); // resvg に渡す前の整え：書体を 1 つにそろえ、CSS の transform の単位を外し、灰色の下地用の属性を消す
    return t.replace(/\sxmlns=""/g, "").replace(/(<\/?)fedropshadow/g, "$1feDropShadow").replace(/font-family\s*:\s*[^;"]*(&quot;[^;"]*&quot;[^;"]*)*;?/g, "").replace(/\sfont-family="[^"]*"/g, "").replace(/(transform:[^;"]*)/g, (m) => m.replace(/(deg|px)\b/g, "")).replace(/<style[\s\S]*?<\/style>/g, "").replace(/letter-spacing:normal;/g, ""); };
  const rs = (t, zoom, bg) => new RS.Resvg(clean(t), { ...(bg ? { background: bg } : {}), fitTo: { mode: "zoom", value: zoom }, font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Noto Sans JP", sansSerifFamily: "Noto Sans JP", serifFamily: "Noto Sans JP", monospaceFamily: "Noto Sans JP" }, imageRendering: 0 }).render();
  const wrapSVG = (svg, W, H, dx = 0, dy = 0) => { const r = rectOf(svg), c = svg.cloneNode(true); own(svg, c); ctxMarker(c); c.setAttribute("x", r.x + dx); c.setAttribute("y", r.y + dy); c.setAttribute("width", r.w); c.setAttribute("height", r.h); c.setAttribute("overflow", "visible"); c.setAttribute("style", (c.getAttribute("style") || "") + "overflow:visible"); return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">${new w.XMLSerializer().serializeToString(c)}</svg>`; };
  const ink = (svg) => { const key = svg.outerHTML.length; const hit = inkCache.get(svg); if (hit && hit.key === key) return hit.r; let r = rectOf(svg); try { const im = rs(wrapSVG(svg, 1280, 720), .5), d = im.pixels; let x1 = 1e9, y1 = 1e9, x2 = -1, y2 = -1; for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 8) { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; } if (x2 >= 0) r = { x: x1 * 2, y: y1 * 2, w: (x2 - x1 + 1) * 2, h: (y2 - y1 + 1) * 2 }; } catch (e) { warn.add("描けない図がある：" + e.message); } inkCache.set(svg, { key, r }); return r; };

  /* ── 絵：画像・canvas・fetch の代役（pptx_export.js が使う） ── */
  const readSrc = async (src) => { if (src.startsWith("data:")) { const i = src.indexOf(","), h = src.slice(0, i), b = src.slice(i + 1); return { buf: /;base64/.test(h) ? Buffer.from(b, "base64") : Buffer.from(decodeURIComponent(b)), svg: /svg/.test(h) }; } if (/^https?:\/\/(?!localhost)/.test(src)) throw new Error("外の画像は読まない：" + src.slice(0, 60)); const f = path.join(base, decodeURIComponent(src.replace(/^https?:\/\/localhost[^/]*\//, "").split("?")[0])); return { buf: fs.readFileSync(f), svg: /\.svg$/i.test(f) }; };
  const picture = async (src, zoom = 3) => { const { buf, svg } = await readSrc(src); if (!svg) { const im = await CV.loadImage(buf); return { im, w: im.width, h: im.height }; } const t = buf.toString("utf8"); const fo = /<foreignObject[^>]*><div[^>]*style="([^"]*)"/.exec(t); if (fo) { const c = CV.createCanvas(1280, 720), x = c.getContext("2d"); const m = new Map(decls(fo[1].replace(/&amp;/g, "&")).map(([a, b]) => [a, b])); background(x, m.get("background-color"), m.get("background-image"), m.get("background-size"), 1280, 720); return { im: c, w: 1280, h: 720 }; }
    let r = rs(t, 1); if (zoom !== 1) r = rs(t, Math.min(zoom, 3840 / r.width)); const im = await CV.loadImage(r.asPng()); const vb = /<svg[^>]*\swidth="([\d.]+)(?:px)?"[^>]*\sheight="([\d.]+)/.exec(t); const v2 = /viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(t); const q = vb || v2; return { im, w: q ? +q[1] : im.width, h: q ? +q[2] : im.height }; };
  w.Image = class { constructor() { this.naturalWidth = this.naturalHeight = 0; } set src(v) { this._s = v; picture(v).then((p) => { this._im = p.im; this.naturalWidth = this.width = p.w; this.naturalHeight = this.height = p.h; this.complete = true; this.onload && this.onload(); }, (e) => { this.onerror && this.onerror(e); }); } get src() { return this._s; } decode() { return Promise.resolve(); } };
  const ce = w.document.createElement.bind(w.document); w.document.createElement = (t, o) => { if (String(t).toLowerCase() !== "canvas") return ce(t, o); const c = CV.createCanvas(300, 150), g = c.getContext.bind(c); c.getContext = (k, op) => { if (k !== "2d") return null; const x = g("2d", op); if (!x._p) { const di = x.drawImage.bind(x); x.drawImage = (im, ...a) => di(im && im._im ? im._im : im, ...a); x._p = 1; } return x; }; return c; };
  w.HTMLCanvasElement.prototype.getContext = function (k) { if (k !== "2d") return null; if (!this._cx) { const c = w.document.createElement("canvas"); this._cx = c.getContext("2d"); if (!this._cx.canvas) Object.defineProperty(this._cx, "canvas", { value: this }); } return this._cx; };   // ページに元からある canvas（描いた絵は使わないが、止まらないように）
  w.fetch = async (u) => { const { buf, svg } = await readSrc(String(u)); return { ok: true, blob: async () => new w.Blob([new w.Uint8Array(buf)], { type: svg ? "image/svg+xml" : "image/png" }), text: async () => buf.toString("utf8"), json: async () => JSON.parse(buf.toString("utf8")) }; };
  if (!w.structuredClone) w.structuredClone = (v) => w.JSON.parse(JSON.stringify(v));

  /* 背景：単色・方眼・点・2 色の移り変わり（トーンの台帳にある形だけ） */
  function background(x, col, img, size, W, H) { if (col && rgba(col)[3]) { x.fillStyle = col; x.fillRect(0, 0, W, H); } if (!img || img === "none") return; const ls = split(img, ","), sz = split(size || "auto", ",");
    for (let i = ls.length - 1; i >= 0; i--) { const m = /^(linear|radial)-gradient\((.*)\)$/.exec(ls[i]); if (!m) { warn.add("背景の画像は描いていない"); continue; } const a = split(m[2], ","); const s = split(sz[i % sz.length] || "auto", " ").map((t) => px(t, 16, W)), bx = s[0] || W, by = s[1] || s[0] || H; const st = a.filter((t) => !/^(-?[\d.]+deg|to |circle|ellipse)/.test(t)).map((t) => { const k = split(t, " "); const c = k[0]; return { c, p: k[1] }; });
      if (m[1] === "radial" && s[0]) { x.fillStyle = st[0].c; const r = px(st[0].p || "1px", 16); for (let u = bx / 2; u < W; u += bx) for (let v = by / 2; v < H; v += by) { x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); } }
      else if (s[0] && st[0].p && /px/.test(st[0].p)) { x.fillStyle = st[0].c; const t = px(st[0].p, 16); if (/^90deg/.test(a[0])) for (let u = 0; u < W; u += bx) x.fillRect(u, 0, t, H); else for (let v = 0; v < H; v += by) x.fillRect(0, v, W, t); }
      else { const dg = /^(-?[\d.]+)deg/.exec(a[0]), th = ((dg ? +dg[1] : 180) - 90) * Math.PI / 180, L = Math.abs(W * Math.cos(th)) + Math.abs(H * Math.sin(th)); const g = x.createLinearGradient(W / 2 - Math.cos(th) * L / 2, H / 2 - Math.sin(th) * L / 2, W / 2 + Math.cos(th) * L / 2, H / 2 + Math.sin(th) * L / 2); const S = st.map((q, k) => [q.p && /%/.test(q.p) ? parseFloat(q.p) / 100 : k / Math.max(1, st.length - 1), rgba(q.c)]); // CSS は不透明度を掛けてから混ぜるので、間を細かく刻む
        S.forEach(([p0, c0], k) => { const nx = S[k + 1]; for (let j = 0; j < (nx ? 8 : 1); j++) { const u = j / 8, al = nx ? c0[3] * (1 - u) + nx[1][3] * u : c0[3], ch = [0, 1, 2].map((q) => al ? Math.round((c0[q] * c0[3] * (1 - u) + (nx ? nx[1][q] * nx[1][3] * u : 0)) / al) : 0); g.addColorStop(Math.min(1, Math.max(0, nx ? p0 + (nx[0] - p0) * u : p0)), `rgba(${ch.join(",")},${al})`); } }); x.fillStyle = g; x.fillRect(0, 0, W, H); } } }
  const say = (x, t, X, Y, fs, we, ls = 0) => { x.font = `${fs}px "${FAM}${we >= 600 ? 700 : we >= 500 ? 500 : 400}"`; let u = X, run = ""; const flush = () => { if (run) { x.fillText(run, u, Y); u += x.measureText(run).width; run = ""; } }; for (const c of t) { const a = PALT[c]; if (a || ls) { flush(); x.fillText(c, u + (a ? a[1] / 1000 * fs : 0), Y); u += textWidth(c, fs, we, true, ls); } else run += c; } flush(); };
  const put1 = (x, rows, X, Y, W, lh, fs, we, al, ls) => rows.forEach((t, i) => { const s = t.replace(/ +$/, ""), wd = textWidth(s, fs, we, true, ls); say(x, s, al === "center" ? X + (W - wd) / 2 : al === "right" ? X + W - wd : X, Y + i * lh + lh / 2 + fs * .36, fs, we, ls); });
  async function paint(root, k = 1) { const c = CV.createCanvas(Math.round(1280 * k), Math.round(720 * k)), x = c.getContext("2d"); x.scale(k, k); x.textBaseline = "alphabetic";
    background(x, val(root, "background-color"), val(root, "background-image"), val(root, "background-size"), 1280, 720);
    if (/^["']{2}$/.test(val(root, "content", "before") || "")) { const g = (p) => { const v = raw(root, p, "before"); return v === undefined || v === "auto" ? null : px(subst(root, v), 16, 1280); }; const l = g("left"), r = g("right"), t = g("top"), b = g("bottom"), W = g("width") ?? 1280, H = g("height") ?? 720; x.fillStyle = val(root, "background-color", "before"); x.fillRect(l ?? 1280 - (r || 0) - W, t ?? 720 - (b || 0) - H, W, H); }
    const rr = (r, rad) => { x.beginPath(); x.roundRect(r.x, r.y, r.w, r.h, Math.min(rad, r.w / 2, r.h / 2)); };
    const dash = (r, t) => { x.setLineDash([8, 6]); x.strokeStyle = val(root, "--c-line"); x.lineWidth = 2; x.strokeRect(r.x, r.y, r.w, r.h); x.setLineDash([]); x.fillStyle = val(root, "--c-mute"); const q = wrap(t, r.w - 32, 22, 400, true, 0); put1(x, q, r.x + 16, r.y + r.h / 2 - q.length * 17, r.w - 32, 34, 22, 400, "center", 0); };
    for (const n of root.children) { if (n.classList.contains("step-pre")) continue; const r = rectOf(n);
      if (n.classList.contains("deco")) { const bg = val(n, "background-color"); if (rgba(bg)[3]) { x.fillStyle = bg; x.fillRect(r.x, r.y, r.w, r.h); } for (const s of n.querySelectorAll("span")) { const t = [...s.childNodes].filter((q) => q.nodeType === 3).map((q) => q.textContent).join(""); if (!t.trim()) continue; const f = fsize(s), R = rectOf(s); x.fillStyle = val(s, "color"); say(x, t, R.x, r.y + lineH(s) / 2 + f * .36, f, +val(s, "font-weight") || 400); } continue; }
      x.save(); const rot = /rotate\((-?[\d.]+)deg\)/.exec(n.getAttribute("style") || ""); if (rot) { x.translate(r.x + r.w / 2, r.y + r.h / 2); x.rotate(+rot[1] * Math.PI / 180); x.translate(-r.x - r.w / 2, -r.y - r.h / 2); } const op = val(n, "opacity"); if (op && +op < 1) x.globalAlpha = +op;
      const sh = n.querySelector(":scope>.shape"); if (sh) { const st = val(sh, "border-top-left-radius") || raw(sh, "border-radius") || "0", ell = /%/.test(st), bw = N(sh, "border-top-width"), bg = val(sh, "background-color"); const go = (q, rad) => ell ? (x.beginPath(), x.ellipse(q.x + q.w / 2, q.y + q.h / 2, q.w / 2, q.h / 2, 0, 0, 7)) : rr(q, rad); const rad = ell ? 0 : px(subst(sh, st), 16); if (rgba(bg)[3]) { x.fillStyle = bg; go(r, rad); x.fill(); } if (bw > 0) { x.strokeStyle = val(sh, "border-top-color"); x.lineWidth = bw; if (val(sh, "border-top-style") === "dashed") x.setLineDash([bw * 3, bw * 2.2]); go({ x: r.x + bw / 2, y: r.y + bw / 2, w: Math.max(0, r.w - bw), h: Math.max(0, r.h - bw) }, Math.max(0, rad - bw / 2)); x.stroke(); x.setLineDash([]); } }
      const tx = n.querySelector(":scope>.tx"); if (tx) { const B = txBox(tx), al = val(tx, "text-align"), li = tx.classList.contains("list"); x.save(); x.beginPath(); x.rect(B.r.x - 2, B.r.y - 2, B.r.w + 4, B.r.h + 4); x.clip(); for (const l of B.L) { if (li && !l.ln.classList.contains("blank")) { const sub = l.ln.classList.contains("sub"), d = l.fs * .32; x.beginPath(); x.arc(l.x + l.fs * .12 + d / 2, l.y + l.fs * .62 + d / 2, sub ? d / 2 - 1 : d / 2, 0, 7); if (sub) { x.strokeStyle = val(root, "--c-mute"); x.lineWidth = 2; x.stroke(); } else { x.fillStyle = val(root, "--c-acc"); x.fill(); } } x.fillStyle = val(l.ln, "color"); put1(x, l.rows, l.x + l.pad, l.y, l.w - l.pad, l.lh, l.fs, l.we, al, l.ls); } x.restore(); }
      const tb = n.querySelector(":scope>table"); if (tb) for (const q of tbBox(tb).R) for (const d of q.cells) { x.fillStyle = val(d.td, "color"); put1(x, d.rows, d.x + d.pl, q.y + d.pt, d.w, d.lh, d.fs, d.we, "left", 0); if (d.bw) { x.fillStyle = val(d.td, "border-bottom-color"); x.fillRect(d.x, q.y + q.h - d.bw, d.w, d.bw); } }
      for (const s of n.querySelectorAll("svg")) { if (s.parentElement.closest("svg")) continue; try { const im = await CV.loadImage(rs(wrapSVG(s, 1280, 720), k).asPng()); x.drawImage(im, 0, 0, 1280, 720); } catch (e) { warn.add("描けない図がある：" + e.message); dash(r, "図を描けない"); } }
      const im = n.querySelector("img"), src = im && im.getAttribute("src"); if (src) try { const p = await picture(src), R = r, f = val(im, "object-fit"), q = f === "cover" ? Math.max(R.w / p.w, R.h / p.h) : Math.min(R.w / p.w, R.h / p.h); x.beginPath(); x.rect(R.x, R.y, R.w, R.h); x.clip(); x.drawImage(p.im, R.x + (R.w - p.w * q) / 2, R.y + (R.h - p.h * q) / 2, p.w * q, p.h * q); } catch (e) { warn.add("読めない画像がある：" + e.message.slice(0, 80)); dash(r, "画像を読めない"); }
      const fr = n.querySelector("iframe"); if (fr) { const id = n.dataset.id, e = w.VK.app.deck.slides.flatMap((s) => s.els).find((q) => q.id === id); if (e && e.poster) try { const p = await picture(e.poster), q = Math.max(r.w / p.w, r.h / p.h); x.beginPath(); x.rect(r.x, r.y, r.w, r.h); x.clip(); x.drawImage(p.im, r.x + (r.w - p.w * q) / 2, r.y + (r.h - p.h * q) / 2, p.w * q, p.h * q); } catch (er) { dash(r, "3D・動く図"); } else { dash(r, "3D・動く図：" + (fr.title || "")); warn.add("3D・動く図（embed）は描けない。静止画（poster）も無い"); } }
      const ph = n.querySelector(".phbox"); if (ph) dash(r, ph.textContent); x.restore(); }
    return c; }
  /* 最後の行が 1〜2 字だけ残る文（言葉の途中の折り返しに見える） */
  const orphans = (root) => [...root.querySelectorAll(".tx")].flatMap((t) => txBox(t).L).filter((l) => l.rows.length > 1 && [...l.rows[l.rows.length - 1].trim()].length <= 2).map((l) => l.rows.join("／"));
  /* スライドでない図（資料の中の SVG）：viewBox の大きさで描く。文字の位置は、属性の座標と transform から計算する */
  const figBox = (svg) => { const v = (svg.getAttribute("viewBox") || "").split(/[ ,]+/).map(Number); return v.length === 4 && v.every((n) => !isNaN(n)) ? v : [0, 0, parseFloat(svg.getAttribute("width")) || 720, parseFloat(svg.getAttribute("height")) || 400]; };
  const fig = (svg, zoom = 1.5) => { const [, , W, H] = figBox(svg), c = svg.cloneNode(true); own(svg, c); ctxMarker(c); c.setAttribute("width", W); c.setAttribute("height", H); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); const bg = [svg, svg.closest("figure"), w.document.body].map((e) => e && val(e, "background-color")).find((b) => b && rgba(b)[3] > 0) || (dark ? "#161c26" : "#fff"); const im = rs(new w.XMLSerializer().serializeToString(c), zoom, bg); return { png: im.asPng(), w: im.width, h: im.height, bg }; };
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const trans = (t) => { let m = [1, 0, 0, 1, 0, 0]; for (const [, f, a] of (t || "").matchAll(/(\w+)\(([^)]*)\)/g)) { const n = a.split(/[ ,]+/).filter(Boolean).map(parseFloat); let k = [1, 0, 0, 1, 0, 0]; if (f === "translate") k = [1, 0, 0, 1, n[0], n[1] || 0]; else if (f === "scale") k = [n[0], 0, 0, n[1] ?? n[0], 0, 0]; else if (f === "matrix") k = n; else if (f === "rotate") { const q = n[0] * Math.PI / 180, c = Math.cos(q), s = Math.sin(q); k = [c, s, -s, c, 0, 0]; if (n.length > 1) k = mul(mul([1, 0, 0, 1, n[1], n[2]], k), [1, 0, 0, 1, -n[1], -n[2]]); } m = mul(m, k); } return m; };
  const texts = (svg) => { const out = [], [vx, vy, W, H] = figBox(svg); for (const t of svg.querySelectorAll("text")) { if (t.closest("defs")) continue; let m = [1, 0, 0, 1, 0, 0], hid = false; for (let e = t; e && e !== svg; e = e.parentElement) { m = mul(trans(e.getAttribute("transform")), m); if (val(e, "display") === "none" || +val(e, "opacity") === 0) hid = true; } if (hid || val(t, "visibility") === "hidden") continue;
      const run = (e, x, y, s) => { if (!s.trim()) return; const f = fsize(e), wd = textWidth(s.trim(), f, +val(e, "font-weight") || 400, false), an = val(e, "text-anchor"), db = val(e, "dominant-baseline"), x0 = an === "middle" ? x - wd / 2 : an === "end" ? x - wd : x, y0 = /middle|central/.test(db) ? y - f * .5 : y - f * .82; const P = [[x0, y0], [x0 + wd, y0], [x0, y0 + f], [x0 + wd, y0 + f]].map(([a, b]) => [m[0] * a + m[2] * b + m[4], m[1] * a + m[3] * b + m[5]]); const X = P.map((p) => p[0]), Y = P.map((p) => p[1]); out.push({ s: s.trim(), l: Math.min(...X) - vx, r: Math.max(...X) - vx, t: Math.min(...Y) - vy, b: Math.max(...Y) - vy, size: f * Math.hypot(m[0], m[1]) }); };
      const n1 = (e, k) => { const v = e.getAttribute(k); return v === null ? null : px(split(v, " ")[0], fsize(e)); }; let x = (n1(t, "x") || 0) + (n1(t, "dx") || 0), y = (n1(t, "y") || 0) + (n1(t, "dy") || 0); const sp = [...t.children].filter((c) => c.tagName === "tspan"); if (!sp.some((c) => c.hasAttribute("x") || c.hasAttribute("dy") || c.hasAttribute("y"))) run(t, x, y, t.textContent); else { const own0 = [...t.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(""); run(t, x, y, own0); for (const c of sp) { x = n1(c, "x") ?? x; y = (n1(c, "y") ?? y) + (n1(c, "dy") || 0); run(c, x, y, c.textContent); } } } return { W, H, list: out }; };
  return { paint, fig, texts, orphans, text: (n) => clean(wrapSVG(n, 1280, 720)), svgPNG: (n, o) => { const s = typeof n === "string" ? n : new w.XMLSerializer().serializeToString(n); return rs(s, (o && o.zoom) || 1).asPng(); } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [f, out] = process.argv.slice(2); if (!f || !out) { console.error("usage: node nobrowser.mjs slides.html 出力フォルダ [--dark]"); process.exit(2); }
  fs.mkdirSync(out, { recursive: true }); const p = await openPage(f, { dark: process.argv.includes("--dark") }); const n = await p.evaluate(() => window.VK.app.deck.slides.length);
  for (let i = 0; i < n; i++) { await p.evaluate((i) => { let b = document.getElementById("vk-chk"); if (!b) { b = document.createElement("div"); b.id = "vk-chk"; document.body.append(b); } const el = window.VK.renderSlide(window.VK.app.deck.slides[i], window.VK.app.deck, { mode: "show", page: i + 1 }); b.replaceChildren(el); window.VK.fit(el); }, i); await p.shot("#vk-chk .vk-s", path.join(out, `slide-${String(i + 1).padStart(2, "0")}.png`)); }
  p.errors.forEach((e) => console.log("誤り: " + e)); p.notes().forEach((e) => console.log("参考: " + e)); console.log(`${n} 枚 → ${out}`); await p.close(); process.exit(0);
}
