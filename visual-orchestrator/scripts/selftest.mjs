#!/usr/bin/env node
/* selftest.mjs — 配下のスキルの見本を全部組み立てて、3 つの画面幅で検査する（visual-orchestrator）
 *
 *   node scripts/selftest.mjs --root <スキルの並ぶフォルダ> [--work <作業フォルダ>] [--only nn-arch,scene3d] [--shots]
 *
 * 対象：nn-arch（雛形）・anatomy-bio（場所）・bio-micro（題材）・scene3d（見本と小道具の一覧）・motion-visual-handbook（同梱の見本）・slides（見本の原稿）。
 * 検査：ページのエラー／ページの横スクロール／主な操作と図が 1 画面に収まるか（PC の幅）／11px 未満の文字／30px 未満の触る的（スマホ幅）。
 *       handbook は scripts/verify.js をそのまま使う。
 * 問題が 1 件でもあれば終了コード 1。リリースの前に必ず通す。playwright・python3 が要る。 */
import { createRequire } from "node:module"; import { spawnSync } from "node:child_process"; import http from "node:http";
import { mkdirSync, cpSync, existsSync, readFile, writeFileSync, readFileSync, rmSync } from "node:fs"; import { join, resolve, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const ROOT = resolve(opt("--root") || "."), WORK = resolve(opt("--work") || "selftest-work"), only = (opt("--only") || "").split(",").filter(Boolean), shots = argv.includes("--shots");
const S = n => join(ROOT, n), py = (cwd, ...a) => { const r = spawnSync("python3", a, { cwd, encoding: "utf8" }); if (r.status) throw new Error(a.join(" ") + "\n" + (r.stderr || r.stdout).slice(-600)); };
rmSync(WORK, { recursive: true, force: true }); mkdirSync(WORK, { recursive: true });
const want = n => !only.length || only.includes(n), PAGES = [], fails = [];
const prep = (name, fn) => { if (!want(name) || !existsSync(S(name === "scene3d" ? "visual-orchestrator" : name))) return; try { fn(); } catch (e) { fails.push(`[組み立て] ${name}：${e.message.split("\n")[0]}`); console.log(e.message); } };
prep("nn-arch", () => { py(S("nn-arch"), "scripts/build_page.py", "--samples", "--out", join(WORK, "nn")); PAGES.push({ id: "nn-arch", url: "nn/test.html", sel: "#preset" }); });
prep("anatomy-bio", () => { const w = join(WORK, "bio"); mkdirSync(join(w, "site", "data"), { recursive: true }); cpSync(S("anatomy-bio/templates/page.tpl.html"), join(w, "page.tpl.html")); cpSync(S("anatomy-bio/assets/scene_meta.json"), join(w, "scene_meta.json"));
  writeFileSync(join(w, "site", "data", "body.glb.txt"), readFileSync(S("anatomy-bio/assets/body.glb")).toString("base64")); py(w, S("anatomy-bio/scripts/build_page.py"), "--samples", "--measure", "full"); PAGES.push({ id: "anatomy-bio", url: "bio/site/test.html", sel: "#place", wait: 2600 }); });
prep("bio-micro", () => { const w = join(WORK, "micro"); mkdirSync(w, { recursive: true }); mkdirSync(join(WORK, "cg"), { recursive: true }); cpSync(S("bio-micro/templates/page.tpl.html"), join(w, "page.tpl.html"));
  for (const f of ["data.json", "viz_traces.json"]) cpSync(S("bio-micro/assets/" + f), join(w, f)); cpSync(S("bio-micro/assets/scene.json"), join(WORK, "cg", "scene.json")); for (const f of ["micro3d.js", "hb.js", "copy.json"]) cpSync(S("bio-micro/scripts/" + f), join(w, f));
  py(w, S("bio-micro/scripts/build_page.py"), "--samples"); PAGES.push({ id: "bio-micro", url: "micro/site/test.html", modes: ["finger", "wrist", "face"], wait: 2400 }); });
prep("scene3d", () => { const k = S("visual-orchestrator/kit/scene3d"); py(k, "build_page.py", "--def", "examples/cabin_dms.json", "--out", join(WORK, "s3")); py(k, "build_page.py", "--def", "examples/bench_no_person.json", "--out", join(WORK, "s3b")); py(k, "build_page.py", "--catalog", "--out", join(WORK, "s3cat"));
  PAGES.push({ id: "scene3d", url: "s3/test.html", views: ["3d", "top", "side", "front"], wait: 4000 }, { id: "scene3d 人なし", url: "s3b/test.html", views: ["3d", "top", "side", "front"] }, { id: "scene3d の一覧", url: "s3cat/test.html", wait: 2500 }); });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".json": "application/json" };
const srv = http.createServer((q, r) => readFile(join(WORK, decodeURIComponent(q.url.split("?")[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(q.url.split("?")[0])] || "application/octet-stream" }); r.end(d); }));
await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`;
const check = () => { const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== "hidden" && c.display !== "none" && +c.opacity > 0.05; }, o = { hscroll: document.documentElement.scrollWidth > innerWidth + 1 };
  const st = document.getElementById("stage"), sr = st && vis(st) ? st.getBoundingClientRect() : null;
  const ctr = [...document.querySelectorAll(".head button,.head select,.ctl button,.ctl select,.bar button,#stage button,.side input,.side button,aside input,aside button,header button,header select")].filter(vis).map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute("aria-label") || e.id).trim().slice(0, 12), y: r.top + scrollY, w: r.width, h: r.height, x: r.left }; });
  if (sr && ctr.length) { const top = Math.min(sr.top + scrollY, ...ctr.map(c => c.y)), bot = Math.max(sr.bottom + scrollY, ...ctr.map(c => c.y + c.h)); o.span = Math.round(bot - top); o.fits = bot - top <= innerHeight + 1; }
  o.tap = innerWidth < 500 ? ctr.filter(c => Math.min(c.w, c.h) < 30).map(c => c.t) : []; o.off = ctr.filter(c => c.x < -1 || c.x + c.w > innerWidth + 1).map(c => c.t);
  const small = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { const s = n.textContent.trim(), e = n.parentElement; if (!s || !e || !vis(e) || e.closest("script,style,[hidden],details:not([open])")) continue; let px = parseFloat(getComputedStyle(e).fontSize); if (e instanceof SVGElement) { const m = e.getScreenCTM(); if (m) px *= Math.hypot(m.a, m.b); }
    const r = e.getBoundingClientRect(); if (r.right < 0 || r.left > innerWidth) continue; if (px < 9.95) small.push(px.toFixed(1) + ":" + s.slice(0, 10)); }
  o.small = small; return o; };
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let nScreens = 0;
if (shots) mkdirSync(join(WORK, "shots"), { recursive: true });
for (const P of PAGES) for (const [w, h] of [[1920, 1080], [1366, 768], [390, 844]]) { const p = await b.newPage({ viewport: { width: w, height: h } }), errs = []; p.on("pageerror", e => errs.push(e.message.slice(0, 140)));
  await p.goto(base + P.url); await p.waitForTimeout(P.wait || 1600);
  const states = P.sel ? await p.$$eval(P.sel + " option", o => o.map(x => x.value)) : P.modes || P.views || ["-"];
  for (const s of states) { try { if (P.sel) await p.selectOption(P.sel, s); else if (P.modes) await p.click(`button[data-mode="${s}"]`); else if (P.views) await p.click(`#views button[data-v="${s}"]`); } catch (e) { errs.push("切り替え " + s + "：" + e.message.slice(0, 80)); }
    await p.waitForTimeout(P.wait ? 1500 : 900); const r = await p.evaluate(check), at = `${P.id}・${s}・幅 ${w}`; nScreens++;
    errs.splice(0).forEach(e => fails.push(`[エラー] ${at}：${e}`)); if (r.hscroll) fails.push(`[はみ出し] ${at}：ページが横スクロールになる`); if (r.off.length) fails.push(`[はみ出し] ${at}：操作が画面の外（${r.off.join("・")}）`);
    if (w >= 900 && r.fits === false) fails.push(`[収まり] ${at}：操作と図が 1 画面に収まらない（${r.span}px ／ 画面 ${h}px）`);
    if (r.small.length) fails.push(`[文字] ${at}：10px 未満の文字 ${r.small.length} 個（${r.small.slice(0, 3).join("、")}）`); if (r.tap.length) fails.push(`[的] ${at}：30px 未満の触る的（${r.tap.slice(0, 4).join("・")}）`);
    if (shots) await p.screenshot({ path: join(WORK, "shots", `${P.id}-${s}-${w}.png`.replace(/[^\w.\-]+/g, "_")) }); }
  await p.close(); }
await b.close(); srv.close();
/* handbook：同梱の見本を make.mjs で組み立てて検査する */
if (want("motion-visual-handbook") && existsSync(S("motion-visual-handbook"))) { const ex = S("motion-visual-handbook/examples/echelon-explainer"), w = join(WORK, "hb"); cpSync(ex, w, { recursive: true });
  const r = spawnSync(process.execPath, [S("motion-visual-handbook/scripts/make.mjs"), w, "--draft"], { encoding: "utf8" }); const out = (r.stdout || "") + (r.stderr || ""); nScreens += 3;
  if (r.status) out.split("\n").filter(l => /^\s+\[/.test(l)).forEach(l => fails.push("[handbook] " + l.trim())); if (r.status === 2) fails.push("[組み立て] motion-visual-handbook：" + out.slice(-300)); }
/* スライド：見本の原稿から組み立てて、kit/slides/check.mjs で検査する */
if (want("slides") && existsSync(S("visual-orchestrator/kit/slides"))) { const k = S("visual-orchestrator/kit/slides"), w = join(WORK, "slides"); mkdirSync(w, { recursive: true });
  try { py(k, "md2deck.py", "examples/sample.slides.md", "--out", join(w, "deck.json"), "--html", join(w, "slides.html"), "--standalone");
    const r = spawnSync(process.execPath, [join(k, "check.mjs"), join(w, "slides.html"), "--out", join(w, "check")], { encoding: "utf8" }); nScreens += 6;
    if (r.status) ((r.stdout || "") + (r.stderr || "")).split("\n").filter(l => /要確認|誤り: |Error/.test(l)).forEach(l => fails.push("[slides] " + l.trim())); }
  catch (e) { fails.push("[組み立て] slides：" + e.message.split("\n")[0]); } }
console.log(`\n自己検査：${PAGES.length + (want("motion-visual-handbook") ? 1 : 0)} ページ ・ ${nScreens} 画面 ・ 問題 ${fails.length} 件`);
const by = {}; fails.forEach(f => { const k = f.replace(/・幅 \d+/, ""); (by[k] = by[k] || []).push((f.match(/幅 (\d+)/) || [])[1]); });
Object.entries(by).slice(0, 60).forEach(([k, ws]) => console.log("  " + k + (ws[0] ? `（幅 ${[...new Set(ws)].join("・")}）` : "")));
if (!fails.length) console.log("  問題なし"); process.exit(fails.length ? 1 : 0);
