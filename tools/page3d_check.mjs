#!/usr/bin/env node
/**
 * page3d_check.mjs — anatomy-bio と kit/scene3d の 3D のページ（build_page.py の site/index.html）を jsdom で組み、モジュールを最後まで走らせる。
 * WebGL と後処理は空の代役にし、three.js の GLTFLoader は本物を使う。人体（data/body.glb.txt）と臓器の GLB を本当に読み込む。
 * 「人体モデルを読み込み中…」（#load）が消えれば、読み込みは最後まで終わっている。
 *
 *   npm install --no-save jsdom@24 three@0.160.0
 *   node tools/page3d_check.mjs site/index.html [ほかのページ…]
 *
 * 2026-12-19：臓器を足したとき、CFG を宣言より前で使って「読み込み中」のまま止まった（Android の画面で報告）。
 * ブラウザが無い作業場所でも、この止まり方を見つけるための検査。見た目（色・位置・光）は確かめない。
 * 埋め込み（スライドの embed の #stage）の見え方を試すときは、環境変数 PAGE3D_HASH=#stage を付ける。
 * --look で決めた見た目で開くかを試すときは、環境変数 PAGE3D_LOOK=cinema を付ける。
 * 終了コード：0 すべて最後まで／1 止まったページがある／4 道具（jsdom・three）が無い。
 */
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { createRequire } from "node:module";
const req = createRequire(path.join(process.cwd(), "x.js"));
let JSDOM, threeDir;
try { ({ JSDOM } = req("jsdom")); threeDir = path.resolve(path.dirname(req.resolve("three")), ".."); }
catch (e) { console.warn("3D のページの検査を回せなかった（jsdom か three が無い）"); process.exit(4); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "page3d-"));
const threeURL = pathToFileURL(path.join(threeDir, "build/three.module.js")).href;
fs.writeFileSync(path.join(tmp, "three_shim.mjs"), `export * from "${threeURL}";
const noop=()=>{};
export class WebGLRenderer{constructor(){const c=document.createElement("canvas");Object.assign(this,{domElement:c,shadowMap:{},info:{render:{}},capabilities:{},outputColorSpace:"",toneMapping:0,toneMappingExposure:1});
 return new Proxy(this,{get(t,k){if(k in t)return t[k];if(k==="getSize"||k==="getDrawingBufferSize")return v=>v.set(800,500);if(k==="getPixelRatio")return()=>1;if(k==="getRenderTarget")return()=>null;return noop},set(t,k,v){t[k]=v;return true}})}}
`);
for (const n of ["EffectComposer", "RenderPass", "UnrealBloomPass", "OutputPass"]) fs.writeFileSync(path.join(tmp, n + ".mjs"), `export class ${n}{constructor(){return new Proxy(this,{get(t,k){if(k in t)return t[k];return ()=>{}},set(t,k,v){t[k]=v;return true}})}}\n`);
const gltfURL = pathToFileURL(path.join(threeDir, "examples/jsm/loaders/GLTFLoader.js")).href;
// GLTFLoader が import する "three" を本物に向ける（Node は素の名前を node_modules から探すので、作業場所の外でも three を見つけられるようにする）
// 1 ページずつ別の Node で回す（前のページの描画の繰り返しや大域の名前が、次のページに残らないように）
const pages = process.argv.slice(2);
if (pages.length > 1) {
  const { spawnSync } = await import("node:child_process"); let n = 0;
  for (const p of pages) { const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, p], { stdio: "inherit", cwd: process.cwd() }); if (r.status !== 0) n++; }
  process.exit(n ? 1 : 0);
}
let bad = 0;
for (const page of pages) {
  const dir = path.dirname(path.resolve(page)); let html = fs.readFileSync(page, "utf8");
  const m = html.match(/<script type="module"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) { console.log(`${page}：3D のモジュールが無い`); bad++; continue; }
  let code = m[1].replace('from "three";', `from "${pathToFileURL(path.join(tmp, "three_shim.mjs")).href}";`).replace(/from "three\/addons\/loaders\/GLTFLoader.js";/, `from "${gltfURL}";`);
  for (const n of ["EffectComposer", "RenderPass", "UnrealBloomPass", "OutputPass"]) code = code.replace(new RegExp(`from "three/addons/postprocessing/${n}.js";`), `from "${pathToFileURL(path.join(tmp, n + ".mjs")).href}";`);
  code = code.replace(/(from |import\()"three\/addons\/([^"]+)"/g, (_, k, f) => `${k}"${pathToFileURL(path.join(threeDir, "examples/jsm", f)).href}"`);   // scene3d のページが使うほかの部品は本物（2027-01-02）
  html = html.replace(m[0], "");
  const before = (w) => { w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {}, removeEventListener() {} }); w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; w.IntersectionObserver = class { observe() {} disconnect() {} }; w.HTMLCanvasElement.prototype.getContext = function () { return new Proxy({}, { get: (_, k) => /^create.*Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === "measureText" ? (t) => ({ width: String(t).length * 10 }) : /ImageData$/.test(String(k)) ? (a, b, c, d) => ({ data: new Uint8ClampedArray(Math.min(4e6, ((c || a) * (d || b) || 0) * 4)) }) : () => ({ data: [] }), set: () => true }); }; };
  const dom = new JSDOM(html, { pretendToBeVisual: true, runScripts: "dangerously", url: "https://page.invalid/" + path.basename(page) + (process.env.PAGE3D_HASH || ""), beforeParse: before }); const w = dom.window;
  for (const k of Object.getOwnPropertyNames(w)) { if (!(k in globalThis) || k === "window" || k === "document") try { const v = w[k]; globalThis[k] = typeof v === "function" && !/^[A-Z]/.test(k) ? v.bind(w) : v; } catch (e) {} }
  for (const k of ["addEventListener", "removeEventListener", "dispatchEvent", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) globalThis[k] = w[k].bind(w);
  globalThis.window = w; globalThis.document = w.document; globalThis.self = w; globalThis.devicePixelRatio = 1;
  const load = (u) => path.join(dir, String(u).replace(/^https:\/\/page\.invalid\//, ""));
  globalThis.fetch = w.fetch = async (u) => { const p = load(u); if (/^https?:/.test(String(u)) && !String(u).startsWith("https://page.invalid/")) return { ok: false, status: 0, text: async () => { throw new Error("外への取得：" + u); } };
    if (!fs.existsSync(p)) return { ok: false, status: 404, text: async () => { throw new Error("404 " + u); } };
    return { ok: true, status: 200, text: async () => fs.readFileSync(p, "utf8"), arrayBuffer: async () => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } }; };
  let err = null; const onRej = (e) => { err = err || e; }; process.on("unhandledRejection", onRej);
  const file = path.join(tmp, "page_" + Math.random().toString(36).slice(2) + ".mjs"); fs.writeFileSync(file, code);
  try { await import(pathToFileURL(file).href); } catch (e) { err = err || e; }
  await new Promise((r) => setTimeout(r, 1500)); process.off("unhandledRejection", onRej);
  const L = w.document.getElementById("load");
  if (L || err) { bad++; console.log(`止まった：${page}（${L ? L.textContent.trim().slice(0, 60) : "読み込み中の表示は消えた"}）${err ? "\n  エラー：" + String(err.message || err).slice(0, 200) : ""}`); }
  else {
    // 臓器の場面：法線のない臓器（光が当たらず黒く写る）と、強調していない中身（血管・心臓）が出ていないか
    const st = w.__msptt && w.__msptt.state ? w.__msptt.state() : null; const why = [];
    if (st) { for (const [k, o] of Object.entries(st.organs || {})) if (!o.normals) why.push(`臓器 ${k} に法線が無い（黒く写る）`);
      if (st.organ_view && (st.arteries || st.veins)) why.push("臓器の場面で血管が出ている（強調する臓器だけを描く）");
      if (process.env.PAGE3D_LOOK && st.look !== process.env.PAGE3D_LOOK) why.push(`見た目が ${st.look}（--look ${process.env.PAGE3D_LOOK} で開くはず）`); }
    if (why.length) { bad++; console.log(`見た目の問題：${page}\n  ` + why.join("\n  ")); }
    else console.log(`最後まで読み込めた：${page}${st && Object.keys(st.organs || {}).length ? `（臓器 ${Object.keys(st.organs).join("・")}、他の中身は${st.organ_view && !st.arteries ? "出さない" : "出す"}）` : ""}`);
  }
}
process.exit(bad ? 1 : 0);
