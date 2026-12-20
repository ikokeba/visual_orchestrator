#!/usr/bin/env node
/**
 * overwrite_check.mjs — 編集画面の「上書き保存」（kit/dbsave/overwrite.js）を jsdom で確かめる。資料（hbedit）とスライド（editor）の両方。
 *
 *   npm install --no-save jsdom@24 marked@12.0.2
 *   node motion-visual-handbook/scripts/build.mjs --md tools/examples/callouts/source.md --out /tmp/ow-hb.html --no-register
 *   python3 visual-orchestrator/kit/slides/build.py visual-orchestrator/kit/slides/examples/sample.deck.json --out /tmp/ow-deck.html --standalone
 *   node tools/overwrite_check.mjs /tmp/ow-hb.html /tmp/ow-deck.html
 *
 * 試すこと（Claude の画面の capability と、ブラウザの File System Access は代役）：
 *   1. Claude のページ：publish が files の形（index.html）で 1 回呼ばれ、中身は doctype から始まる完全な HTML。
 *      画面が後から差し込んだスクリプト（#injected）は入らない。資料は直した記録（#hb-edits）が入る
 *   2. files の形が使えない所では html の形で出す
 *   3. 書けない人（not_writer）は、ダウンロード（downloads の capability）に回る
 *   4. 先に保存された（conflict）ときは、ダウンロードせず、保存できなかった内容を控える
 *   5. 手元のファイル（Claude の画面の外、showSaveFilePicker がある）：1 回目だけ選び、2 回目は同じファイルに書く
 *   6. どちらも無い：今までどおりのダウンロード（a[download]）
 * 実物のブラウザ・claude.ai での確認の代わりにはならない（初回は実物で確かめる）。
 * 終了コード：0 すべて合う／1 合わない所がある／4 道具（jsdom・marked）が無い。
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
const req = createRequire(path.join(process.cwd(), "x.js"));
let JSDOM, VirtualConsole, markedSrc;
try { ({ JSDOM, VirtualConsole } = req("jsdom")); markedSrc = readFileSync(req.resolve("marked/marked.min.js"), "utf8"); }
catch (e) { console.warn("上書き保存の検査を回せなかった（jsdom か marked が無い）"); process.exit(4); }

const files = process.argv.slice(2);
if (!files.length) { console.error("usage: node tools/overwrite_check.mjs page.html [deck.html]"); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (c, m) => { console.log((c ? "  ok  " : "  NG  ") + m); if (!c) bad++; };

/* env：{claude:{publish(arg), downloads}|null, fsa:bool} */
function open(file, env) {
  let html = readFileSync(file, "utf8");
  html = html.replace(/<script src="https:\/\/cdnjs[^"]*marked[^"]*"><\/script>/, () => `<script>${markedSrc}</script>`);
  const rec = { publish: [], dl: [], anchor: [], picker: 0, writes: [] };
  const vc = new VirtualConsole();
  const dom = new JSDOM(html, {
    url: "https://example.test/dir/" + path.basename(file), runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {}, removeEventListener() {} });
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.scrollTo = () => {}; w.confirm = () => true;
      w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
      w.HTMLAnchorElement.prototype.click = function () { rec.anchor.push(this.download); };
      if (env.claude) {
        const c = env.claude;
        w.claude = { use: async (n) => {
          if (n === "artifact") return { publish: async (arg) => { rec.publish.push(arg); const e = c.publish(arg); if (e) throw e; return { version: "v2" }; } };
          if (n === "downloads") return c.downloads ? { save: async (o) => { rec.dl.push(o.filename); } } : null;
          return null;
        } };
      }
      if (env.fsa) {
        const store = new Map();
        w.indexedDB = { open() { const r = {}; setTimeout(() => { r.result = { createObjectStore() {}, transaction() { return { objectStore() { return {
          get(k) { const q = {}; setTimeout(() => { q.result = store.get(k); q.onsuccess && q.onsuccess(); }); return q; },
          put(v, k) { store.set(k, v); }, delete(k) { store.delete(k); } }; } }; } }; r.onsuccess && r.onsuccess(); }); return r; } };
        w.showSaveFilePicker = async () => { rec.picker++; return { name: "picked.html", queryPermission: async () => "granted",
          createWritable: async () => ({ write: async (d) => rec.writes.push(String(d)), close: async () => {} }) }; };
      }
    },
  });
  return { dom, w: dom.window, rec };
}
/* 画面が後から差し込むスクリプトの代役（保存に入ってはいけない） */
const inject = (w) => { const s = w.document.createElement("script"); s.id = "injected"; s.textContent = "/*runtime*/"; w.document.body.append(s); };
const pubHtml = (a) => (typeof a === "string" ? a : a && a["index.html"] && a["index.html"].content) || "";

async function hb(file) {
  console.log(`資料（hbedit）：${path.basename(file)}`);
  const doSave = async (w) => { w.HBEDIT.start(); const p = w.document.querySelector("#content p[data-hb]"); p.dispatchEvent(new w.FocusEvent("focusin", { bubbles: true })); p.textContent = "上書きの試験"; await w.HBEDIT.save("html"); await sleep(50); };
  { const { w, rec } = open(file, { claude: { publish: () => null } }); await sleep(1500); ok(!!w.VKOW && !!w.HBEDIT, "上書き保存（VKOW）と編集（HBEDIT）が入っている");
    inject(w); await doSave(w);
    const a = rec.publish[0], h = pubHtml(a);
    ok(rec.publish.length === 1 && typeof a === "object" && a["index.html"], "1. Claude のページ：files の形（index.html）で 1 回出した");
    ok(/^<!doctype html>/i.test(h) && /<\/html>\s*$/.test(h), "1. 出した HTML は doctype から </html> まで");
    ok(!h.includes("/*runtime*/"), "1. 画面が後から差し込んだスクリプトは入っていない");
    ok(/id="hb-edits">\[\{/.test(h) && h.includes("上書きの試験"), "1. 直した記録（#hb-edits）が入っている");
    ok(h.includes("window.VKOW") && h.includes('id="hb-edit"'), "1. 出した HTML にも編集と上書き保存が入っている（次に開いても上書きできる）");
    ok(rec.dl.length === 0 && rec.anchor.length === 0, "1. ダウンロードはしていない");
    const side = a && a["_saved/edits.json"] && JSON.parse(a["_saved/edits.json"].content);
    ok(side && side.ops && side.ops.length >= 1 && side.changes, "1. 直した記録を _saved/edits.json にも出した（Claude が原稿に当てる用）"); }
  { const { w, rec } = open(file, { claude: { publish: (a) => (typeof a === "object" ? { code: "capability_disabled" } : null) } }); await sleep(1500); await doSave(w);
    ok(rec.publish.length === 2 && typeof rec.publish[1] === "string" && /^<!doctype html>/i.test(rec.publish[1]), "2. files の形が使えない所では html の形で出した"); }
  { const { w, rec } = open(file, { claude: { publish: () => ({ code: "not_writer" }), downloads: true } }); await sleep(1500); await doSave(w);
    ok(rec.dl.length === 1 && /\.html$/.test(rec.dl[0]), "3. 書けない人はダウンロードに回った"); }
  { const { w, rec } = open(file, { claude: { publish: () => ({ code: "conflict" }), downloads: true } }); await sleep(1500); await doSave(w);
    const keys = Object.keys(w.sessionStorage); ok(rec.dl.length === 0 && keys.some((k) => /vkow:.*:hb$/.test(k)), "4. 先に保存されていたときはダウンロードせず、内容を控えた"); }
  { const { w, rec } = open(file, { fsa: true }); await sleep(1500); await doSave(w); await doSave(w);
    ok(rec.picker === 1 && rec.writes.length === 2 && /^<!doctype html>/i.test(rec.writes[1]), "5. 手元のファイル：1 回目だけ選び、2 回とも同じファイルに書いた"); }
  { const { w, rec } = open(file, {}); await sleep(1500); await doSave(w);
    ok(rec.anchor.length === 1 && rec.publish.length === 0, "6. どちらも無いときはダウンロード"); }
}

async function deck(file) {
  console.log(`スライド（editor）：${path.basename(file)}`);
  const doSave = async (w) => { await w.VK.app.save("html", () => {}); await sleep(50); };
  { const { w, rec } = open(file, { claude: { publish: () => null } }); await sleep(1500); ok(!!w.VKOW && !!(w.VK && w.VK.app), "上書き保存（VKOW）とスライド（VK.app）が入っている");
    inject(w); await doSave(w);
    const h = pubHtml(rec.publish[0]);
    ok(rec.publish.length === 1 && /^<!doctype html>/i.test(h), "1. Claude のページ：files の形で完全な HTML を出した");
    ok(!h.includes("/*runtime*/") && h.includes('id="vk-deck"') && h.includes("window.VKOW"), "1. 差し込みは入らず、スライドのデータと上書き保存が入っている");
    const sd = rec.publish[0] && rec.publish[0]["_saved/deck.json"]; ok(sd && JSON.parse(sd.content).slides, "1. スライドのデータを _saved/deck.json にも出した");
    ok(rec.dl.length === 0 && rec.anchor.length === 0, "1. ダウンロードはしていない"); }
  { const { w, rec } = open(file, { claude: { publish: () => ({ code: "not_writer" }), downloads: true } }); await sleep(1500); await doSave(w);
    ok(rec.dl.length === 1, "3. 書けない人はダウンロードに回った"); }
  { const { w, rec } = open(file, { claude: { publish: () => ({ code: "conflict" }), downloads: true } }); await sleep(1500); await doSave(w);
    ok(rec.dl.length === 0 && Object.keys(w.sessionStorage).some((k) => /vkow:.*:vk$/.test(k)), "4. 先に保存されていたときはダウンロードせず、内容を控えた"); }
  { const { w, rec } = open(file, { fsa: true }); await sleep(1500); await doSave(w); await doSave(w);
    ok(rec.picker === 1 && rec.writes.length === 2, "5. 手元のファイル：1 回目だけ選び、2 回とも同じファイルに書いた"); }
  { const { w, rec } = open(file, {}); await sleep(1500); await doSave(w);
    ok(rec.anchor.length === 1, "6. どちらも無いときはダウンロード"); }
}

for (const f of files) { const s = readFileSync(f, "utf8"); if (s.includes('id="vk-deck"')) await deck(f); else await hb(f); }
console.log(bad ? `合わない所 ${bad} 件` : "すべて合う");
process.exit(bad ? 1 : 0);
