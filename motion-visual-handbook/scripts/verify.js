/* verify.js — 公開前の検査（motion-visual-handbook）
 * 使い方：
 *   npm i -s playwright@1.47.2 marked@12.0.2      （入っていなければ）
 *   node verify.js page.html [出力フォルダ=shots] [--widths 1920x1080,1366x768,390x844] [--no-shot]
 *   python3 contact_sheet.py shots   # 図を数枚ずつ 1 枚の画像にまとめる
 * 3 つの画面幅で開き、図ごとに次を調べて、問題の一覧（shots/verify.json と画面）を出す。問題が 1 件でもあれば終了コード 1。
 *   文字    SVG の文字が 10px 未満（縮んだあとの実寸）
 *   重なり  SVG の文字どうしが重なる（面積の 25% 以上）
 *   はみ出し 図が横スクロールになる／ページが横スクロールになる／表が枠からはみ出す
 *   凡例    色の違う系列が 2 つ以上あるのに、色の名前を説明する文字（凡例・線の端の名札）が足りない
 *   色だけ  点の系列が 2 色以上あるのに、形が 1 種類だけ
 *   番号    図の番号が読む順に並んでいない
 *   説明    説明文が道具の名前（diagram-design・anatomy・figkit・nn-arch など）から始まる
 *   数式    数式が組めず、元の文字のまま出ている
 *   エラー  ページのエラー
 *   豊かさ  rich-defaults.md の既定の組がそろっているか（1 つ目の幅で数える）：冒頭のヒーローの絵・その poster、動く図、操作できる図、
 *           最初の画面に結論の文（lead・arch）があるか、動きを減らす設定（prefers-reduced-motion）で動きが止まるか。
 *           利用者が減らすと言ったときは --plain-ok "理由" を付ける（豊かさの指摘を問題に数えず、理由を verify.json に残す）。
 *   色と文字 SVG の図（1 つ目の幅）で、文字と下地の明るさの比 4.5 未満（大きな字は 3）・資料の色（:root の --navy など）に無い色・
 *           彩りの強い塗りが図の 25% 超・字の大きさが 5 種類以上（visual-orchestrator/references/figure-craft.md §6）。
 *           --strict（新しい資料。make.mjs が聞き取りシートの plan.rules を見て付ける）のときだけ問題に数える。付けないときは「注意」だけ。
 * 確かめたうえで残す指摘は、figs.js の図に verifyOk:"凡例,色だけ" のように書くと外れる。
 * 外部の図（iframe）の中身は調べない（それぞれのスキルの検査で調べる）。
 * CDN に届かない環境では、marked だけ手元のファイルに差し替える（http で開く）。
 */
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path"); const http = require("http");
const args = process.argv.slice(2); const flag = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const pos = args.filter((a, i) => !a.startsWith("--") && !(i && ["--widths", "--plain-ok"].includes(args[i - 1])));
const page = pos[0], out = pos[1] || "shots", noShot = args.includes("--no-shot"), plainOk = flag("--plain-ok"), strict = args.includes("--strict");
if (!page) { console.error("usage: node verify.js page.html [outdir] [--widths 1920x1080,1366x768,390x844] [--no-shot]"); process.exit(2); }
const VP = (flag("--widths") || "1920x1080,1366x768,390x844").split(",").map(s => s.split("x").map(Number));
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".css": "text/css; charset=utf-8" };
const root = path.dirname(path.resolve(page));
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(d); }); });
const inFig = i => {
  const f = document.querySelectorAll("figure.viz")[i], fr = f.getBoundingClientRect(), body = f.querySelector(".viz-body"), o = { issues: [] };
  o.no = (f.querySelector(".viz-no") || {}).textContent || ""; o.title = (f.querySelector(".viz-title") || {}).textContent || ""; o.key = f.dataset.key || ""; o.w = Math.round(fr.width);
  o.kind = f.querySelector("iframe") ? "iframe" : f.querySelector(".viz-body canvas") ? "canvas" : "svg";
  /* 狭い画面の構造図（外部の図）は、横スクロールを認める（スクロールできることを図の見出しに出している） */
  if (body && body.scrollWidth > body.clientWidth + 2 && !(innerWidth < 700 && f.classList.contains("ext-fig"))) o.issues.push(["はみ出し", `図が横スクロールになる（中身 ${body.scrollWidth}px、枠 ${body.clientWidth}px）`]);
  const cap = (f.querySelector("figcaption") || {}).textContent || "";
  const tool = cap.trim().match(/^(diagram-design|anatomy-bio|anatomy|figkit|nn-arch|bio-micro|dataviz)\b/); if (tool) o.issues.push(["説明", `説明文が道具の名前（${tool[1]}）から始まる。何を見る図かから書く`]);
  if (o.kind === "iframe") return o;
  const labs = [], small = [], cut = []; let texts = "";
  const scrolls = body && body.scrollWidth > body.clientWidth + 2;
  f.querySelectorAll(".viz-body svg text").forEach(e => { const s = e.textContent.trim(); if (!s) return; const m = e.getScreenCTM(), px = parseFloat(getComputedStyle(e).fontSize) * (m ? Math.hypot(m.a, m.b) : 1), r = e.getBoundingClientRect(); if (!r.width) return;
    texts += " " + s; if (px < 9.95) small.push(px); { const sv = e.ownerSVGElement.getBoundingClientRect(); if (r.right > sv.right + 3 || r.left < sv.left - 3) cut.push(s.slice(0, 12)); } labs.push({ s: s.slice(0, 12), l: r.left, t: r.top, r: r.right, b: r.bottom }); });
  if (small.length) o.issues.push(["文字", `10px 未満の文字が ${small.length}/${labs.length} 個（最小 ${Math.min(...small).toFixed(1)}px）`]);
  if (cut.length) o.issues.push(["はみ出し", `文字が図の外に切れる ${cut.length} 個：${cut.slice(0, 3).map(x => "「" + x + "」").join("、")}`]);
  const ov = []; for (let a = 0; a < labs.length; a++) for (let c = a + 1; c < labs.length; c++) { const A = labs[a], B = labs[c], w = Math.min(A.r, B.r) - Math.max(A.l, B.l), h = Math.min(A.b, B.b) - Math.max(A.t, B.t);
    if (w > 2 && h > 2 && w * h > .25 * Math.min((A.r - A.l) * (A.b - A.t), (B.r - B.l) * (B.b - B.t))) ov.push(`「${A.s}」と「${B.s}」`); }
  if (ov.length) o.issues.push(["重なり", `文字が重なる ${ov.length} 組：${ov.slice(0, 3).join("、")}`]);
  // 系列の色（線・折れ線・点）。格子・軸・破線だけの補助線は数えない
  const colOf = e => { const c = (e.getAttribute("class") || "").match(/\b(navy|wine|ok|gold|warn)\b/), st = (e.getAttribute("style") || "").match(/(?:fill|stroke):\s*var\(--(navy|wine|ok|gold|warn)\)/); return c ? c[1] : st ? st[1] : null; };
  const lineCols = new Set(), dotCols = new Set(), shapes = new Set();
  f.querySelectorAll(".viz-body svg polyline").forEach(e => { const c = colOf(e); if (c) lineCols.add(c); });
  f.querySelectorAll(".viz-body svg circle:not(.pkt):not(.tracer), .viz-body svg rect, .viz-body svg path").forEach(e => { const c = colOf(e); if (!c) return; const r = e.getBoundingClientRect(); if (r.width > 16 || r.height > 16 || r.width < 3) return; dotCols.add(c); shapes.add(e.tagName === "circle" ? "dot" : e.tagName === "rect" ? "sq" : "path"); });
  o.lineCols = lineCols.size; o.dotCols = dotCols.size;
  // 凡例：文字つきの短い線（h22）か、印＋文字の並び。線の端の名札（色つきの文字 vn・vw・vg）も数える
  const legendLines = f.querySelectorAll('.viz-body svg path[d*=" h22"]').length + f.querySelectorAll(".viz-body .trio-head b").length, tagged = f.querySelectorAll(".viz-body svg text.vn, .viz-body svg text.vw, .viz-body svg text.vg").length;
  const markLegend = [...f.querySelectorAll(".viz-body svg text.vs")].filter(t => { const p = t.previousElementSibling; return p && /^(circle|rect|path)$/.test(p.tagName) && colOf(p); }).length;
  if (lineCols.size >= 2 && legendLines + tagged < lineCols.size) o.issues.push(["凡例", `線の系列が ${lineCols.size} 色あるのに、凡例（または線の端の名札）が ${legendLines + tagged} 個しかない`]);
  if (dotCols.size >= 2 && markLegend < dotCols.size) o.issues.push(["凡例", `点の系列が ${dotCols.size} 色あるのに、凡例が ${markLegend} 個しかない`]);
  if (dotCols.size >= 2 && shapes.size < 2) o.issues.push(["色だけ", `点の系列を色だけで分けている（${dotCols.size} 色・形は 1 種類）。形も変える`]);
  /* 図の登録に verifyOk:"凡例,色だけ" と書いた検査は、確かめ済みとして外す（行の見出しで系列が分かる図など） */
  const okk = (f.dataset.vok || "").split(/[,、\s]+/).filter(Boolean); o.issues = o.issues.filter(([k]) => !okk.includes(k));
  return o;
};
/* 色と文字（figure-craft.md §6）。SVG の図だけ。図に verifyOk:"色と文字" と書くと外れる */
const colorText = i => {
  const f = document.querySelectorAll("figure.viz")[i], out = [];
  if (!f || f.querySelector("iframe") || (f.dataset.vok || "").includes("色と文字")) return out;
  const rgb = s => { const m = String(s || "").match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); return m && (m[4] === undefined || +m[4] > 0.5) ? [m[1] / 255, m[2] / 255, m[3] / 255] : null; };
  const lin = v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, L = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
  const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const hue = c => { const mx = Math.max(...c), mn = Math.min(...c), d = mx - mn; if (!d) return 0; let h = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; h *= 60; return h < 0 ? h + 360 : h; };
  const chroma = c => Math.max(...c) - Math.min(...c), hd = (a, b) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); };
  let bg = null; for (let e = f.querySelector(".viz-body") || f; e && !bg; e = e.parentElement) bg = rgb(getComputedStyle(e).backgroundColor);
  bg = bg || [1, 1, 1];
  const root = getComputedStyle(document.documentElement), pal = [];
  for (const v of ["--navy", "--wine", "--ok", "--gold", "--ink", "--muted"]) { let h = root.getPropertyValue(v).trim(); if (/^#[0-9a-f]{3}$/i.test(h)) h = h.replace(/#(.)(.)(.)/, "#$1$1$2$2$3$3"); if (/^#[0-9a-f]{6}$/i.test(h)) pal.push([1, 3, 5].map(k => parseInt(h.substr(k, 2), 16) / 255)); }
  const cpal = pal.filter(c => chroma(c) > .12);
  const svg = f.querySelectorAll(".viz-body svg"); if (!svg.length) return out;
  const low = [], sizes = new Set(), off = new Set(); let loud = 0, area = 0;
  /* 文字の下地：文字より前に描かれ、文字の枠の半分以上を覆う塗りを、奥から順に重ねた色。無ければ図の背景（箱に載せた白い文字を、背景の白と比べない） */
  const fills = [...f.querySelectorAll(".viz-body svg :is(rect, circle, ellipse, polygon, path)")].map(e => {
    const r = e.getBoundingClientRect(), st = getComputedStyle(e), m = String(st.fill).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    if (!m || !r.width || !r.height || st.visibility === "hidden") return null;
    let a = (m[4] === undefined ? 1 : +m[4]) * +(st.fillOpacity || 1); for (let p = e; p && p.tagName !== "FIGURE"; p = p.parentElement) { const o = getComputedStyle(p).opacity; a *= o === "" ? 1 : +o; }
    return a > 0 ? { e, r, a, c: [m[1] / 255, m[2] / 255, m[3] / 255] } : null; }).filter(Boolean);
  const ground = t => { const q = t.getBoundingClientRect(); let u = bg;
    for (const { e, r, a, c } of fills) {
      if (!(e.compareDocumentPosition(t) & 4)) continue;
      const w = Math.min(q.right, r.right) - Math.max(q.left, r.left), h = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top);
      if (w <= 0 || h <= 0 || w * h < q.width * q.height / 2) continue;
      if (e.tagName !== "rect" && e.isPointInFill && e.getScreenCTM()) { const p = new DOMPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2).matrixTransform(e.getScreenCTM().inverse()); if (!e.isPointInFill(p)) continue; }
      u = u.map((v, k) => a * c[k] + (1 - a) * v); }
    return u; };
  f.querySelectorAll(".viz-body svg text").forEach(t => { const s = t.textContent.trim(); if (!s || !t.getBoundingClientRect().width) return;
    const st = getComputedStyle(t), c = rgb(st.fill), px = parseFloat(st.fontSize) * (t.getScreenCTM() ? Math.hypot(t.getScreenCTM().a, t.getScreenCTM().b) : 1); sizes.add(Math.round(px));
    if (c) { const r = ratio(c, ground(t)), need = px >= 24 || (+st.fontWeight >= 600 && px >= 19) ? 3 : 4.5; if (r < need) low.push(`「${s.slice(0, 8)}」${r.toFixed(1)}`); } });
  f.querySelectorAll(".viz-body svg rect, .viz-body svg circle, .viz-body svg path, .viz-body svg polygon, .viz-body svg ellipse, .viz-body svg line, .viz-body svg polyline").forEach(e => {
    const st = getComputedStyle(e), r = e.getBoundingClientRect(), a = r.width * r.height;
    for (const k of ["fill", "stroke"]) { const c = rgb(st[k]); if (c && chroma(c) > .18 && cpal.length && Math.min(...cpal.map(p => hd(c, p))) > 25) off.add(st[k]); }
    if (e.tagName === "rect") { area += a; const c = rgb(st.fill); if (c && chroma(c) > .35 && +st.fillOpacity > .5) loud += a; } });
  const fr = (f.querySelector(".viz-body") || f).getBoundingClientRect(), fa = fr.width * fr.height;
  if (low.length) out.push(["色と文字", `文字と下地の明るさの比が足りない ${low.length} 個（${low.slice(0, 3).join("・")}。4.5 以上、大きな字は 3 以上）`]);
  if (off.size) out.push(["色と文字", `資料の色（:root の --navy など）に無い色 ${off.size} 種類（${[...off].slice(0, 3).join("・")}）`]);
  if (fa && loud / fa > .25) out.push(["色と文字", `彩りの強い塗りが図の ${Math.round(loud / fa * 100)}%（25% まで）。塗りは淡く、強い色は鍵の部品だけに`]);
  if (sizes.size >= 5) out.push(["色と文字", `字の大きさが ${sizes.size} 種類（${[...sizes].sort((a, b) => a - b).join("・")} px）。4 種類までに`]);
  return out;
};
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port, url = `http://localhost:${port}/${path.basename(page)}`;
  let marked = null; try { marked = require.resolve("marked/marked.min.js"); } catch (_) { try { const d = path.dirname(require.resolve("marked/package.json")); if (fs.existsSync(path.join(d, "marked.min.js"))) marked = path.join(d, "marked.min.js"); } catch (_) {} }
  const exe = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
  const b = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ["--headless=new", "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  fs.mkdirSync(out, { recursive: true }); const rep = { page: path.resolve(page), widths: [], issues: [] }; let titles = [];
  for (const [w, h] of VP) { const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = [];
    p.on("pageerror", e => errs.push(e.message.slice(0, 160)));
    await p.route("**/*", r => { const u = r.request().url(); if (u.startsWith(`http://localhost:${port}/`)) return r.continue(); if (marked && u.includes("marked.min.js")) return r.fulfill({ path: marked, contentType: "text/javascript" });
      /* 手元に marked が無ければ、CDN（cdnjs）だけは通す。ほかの外部読み込みは止める */
      if (!marked && u.startsWith("https://cdnjs.cloudflare.com/")) return r.continue(); return r.abort(); });
    await p.goto(url); await p.waitForTimeout(2200);
    if (await p.locator("#content .boot").count()) { console.error("本文が描けていない（marked を読み込めなかった）。npm i marked@12.0.2 を入れるか、ネットワークを確かめる"); process.exit(2); }
    const n = await p.locator("figure.viz").count(), W = { w, h, figures: n, issues: [] }; const add = (fig, kind, msg) => { W.issues.push({ fig, kind, msg }); rep.issues.push({ w, fig, kind, msg }); };
    for (let i = 0; i < n; i++) { const l = p.locator("figure.viz").nth(i); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(noShot ? 500 : 1400);
      const r = await p.evaluate(inFig, i); r.issues.forEach(([k, m]) => add(`${r.no}「${r.title.slice(0, 22)}」`, k, m));
      if (w === VP[0][0]) { let ct = []; try { ct = await p.evaluate(colorText, i); } catch (e) { ct = [["色と文字", "検査を回せなかった（" + String(e.message).slice(0, 80) + "）"]]; }
        ct.forEach(([k, m]) => strict ? add(`${r.no}「${r.title.slice(0, 22)}」`, k, m) : (rep.lintNotes = rep.lintNotes || []).push(`${r.no}「${r.title.slice(0, 22)}」${m}`)); }
      if (!noShot) await l.screenshot({ path: `${out}/${w}-${String(i + 1).padStart(2, "0")}.png` }).catch(() => {}); }
    const g = await p.evaluate(() => ({ hscroll: document.documentElement.scrollWidth > innerWidth + 1,
      tables: [...document.querySelectorAll(".table-wrap")].filter(wr => wr.scrollWidth > wr.clientWidth + 2).length,
      nos: [...document.querySelectorAll("figure.viz")].map(f => [f.dataset.lab || "図", +((f.querySelector(".viz-no") || {}).textContent || "").replace(/\D+/g, "")]),
      rawMath: document.querySelectorAll(".math.raw").length, titles: [...document.querySelectorAll("figure.viz .viz-title")].map(e => e.textContent),
      motion: { packets: document.querySelectorAll(".pkt").length, tracers: document.querySelectorAll(".tracer").length, litDiagrams: document.querySelectorAll("svg.lit-seq").length } }));
    if (g.hscroll) add("ページ", "はみ出し", "ページ全体が横スクロールになる");
    if (g.tables && w >= 700) add("ページ", "はみ出し", `表 ${g.tables} 個が枠からはみ出す`);
    if (g.rawMath) add("ページ", "数式", `数式 ${g.rawMath} 個が組めず、元の文字のまま出ている`);
    { const last = {}; let bad = false; g.nos.forEach(([lab, k]) => { if (last[lab] && k !== last[lab] + 1) bad = true; last[lab] = k; }); if (bad) add("ページ", "番号", "図の番号が読む順に並んでいない：" + g.nos.map(x => x[1]).join(" ")); }
    errs.forEach(e => add("ページ", "エラー", e)); W.motion = g.motion; titles = g.titles; rep.widths.push(W);
    if (w === VP[0][0]) {   /* 豊かさ（rich-defaults.md）：1 つ目の幅でだけ数える */
      /* iframe の図（dataplots の操作版・3D）は遅延読み込みなので、先に読ませてから中も数える */
      await p.evaluate(() => document.querySelectorAll("figure.viz iframe[loading=lazy]").forEach(f => { f.loading = "eager"; })).catch(() => {});
      await p.waitForTimeout(2500);
      const R = await p.evaluate(() => { const figs = [...document.querySelectorAll("figure.viz")];
        const inner = f => { const fr = f.querySelector("iframe"); try { const d = fr && fr.contentDocument; return !!(d && d.querySelector(".vz-in,.vz-grow,.vz-growy,.vz-pop,[data-anim],.anim")); } catch (_) { return false; } };   // 操作版のグラフの描き込みなど
        const moving = figs.filter(f => f.querySelector(".pkt,.tracer,svg.lit-seq,[data-anim],.anim,video") || (f.classList.contains("ext-fig") && f.querySelector("svg animate,svg animateMotion,[class*=anim]")) || inner(f)).length;
        const interactive = figs.filter(f => f.querySelector("iframe,input,select,button,svg[data-export],[data-interactive]")).length;
        const three = figs.filter(f => f.querySelector("iframe")).length;
        const noPoster = figs.filter(f => f.querySelector("iframe") && !f.classList.contains("has-poster")).length;   // 印刷で空になる iframe の図
        const hv = document.querySelector(".hero-visual"), lead = document.querySelector(".hero .lead,.hero .arch");
        const leadTop = lead ? lead.getBoundingClientRect().top + scrollY : 1e9;
        return { figures: figs.length, moving, interactive, three, hero: !!hv, heroPoster: !!(hv && (hv.querySelector(".hv-poster") || hv.querySelector("video[poster]") || (hv.querySelector("img") && !hv.querySelector("iframe,video,.hv-live")))), leadInFirstScreen: leadTop < innerHeight, noPoster }; });
      const rm = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
      await rm.route("**/*", r => { const u = r.request().url(); if (u.startsWith(`http://localhost:${port}/`) || u.startsWith("https://cdnjs.cloudflare.com/")) return r.continue(); if (marked && u.includes("marked.min.js")) return r.fulfill({ path: marked, contentType: "text/javascript" }); return r.abort(); });
      await rm.goto(url); await rm.waitForTimeout(1500);
      R.reducedRunning = await rm.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && !(a.effect && a.effect.getTiming && a.effect.getTiming().duration === 0)).length + [...document.querySelectorAll("video")].filter(v => !v.paused).length);
      await rm.close();
      rep.richness = R; if (plainOk) rep.plainOk = plainOk;
      const rich = (m) => plainOk ? (rep.richNotes = rep.richNotes || []).push(m) : add("ページ", "豊かさ", m);
      if (!R.hero) rich("冒頭の核の図が無い（front matter の hero に全体像の図を置く）");
      else if (!R.heroPoster) rich("ヒーローに poster（印刷・動きを減らす設定の静止画）が無い");
      if (R.figures && !R.moving) rich(`動く図が 0 枚（図 ${R.figures} 枚）。流れ・段・変化のある図を動かす`);
      if (R.figures >= 3 && !R.interactive) rich(`操作できる図が 0 枚（図 ${R.figures} 枚）。データは操作版のグラフ、仕組みは模型や 3D を`);
      if (!R.leadInFirstScreen) rich("最初の画面に結論の文（lead・arch）が無い");
      if (R.noPoster) rich(`iframe の図 ${R.noPoster} 枚に静止の代替が無い（印刷で空になる）。figs.js の図に poster:"静止画.png" を書く（dataplots の操作版なら同じ名前の .png）`);
      if (R.reducedRunning) add("ページ", "豊かさ", `動きを減らす設定でも ${R.reducedRunning} 個の動きが止まらない`);
    }
    if (!noShot && w === VP[0][0]) { const hero = p.locator("header").first(); if (await hero.count()) await hero.screenshot({ path: `${out}/00_hero.png` }).catch(() => {}); }
    await p.close(); }
  fs.writeFileSync(`${out}/titles.txt`, titles.map((t, i) => `${i + 1} ${t}`).join("\n")); fs.writeFileSync(`${out}/verify.json`, JSON.stringify(rep, null, 1));
  await b.close(); srv.close();
  const by = {}; rep.issues.forEach(i => { const k = i.kind + "｜" + i.fig + "｜" + i.msg.replace(/[\d.]+px/g, "#px").replace(/\d+\/\d+/g, "#"); (by[k] = by[k] || { ...i, ws: [] }).ws.push(i.w); });
  const rows = Object.values(by); console.log(`図 ${rep.widths[0].figures} 枚 ・ 幅 ${VP.map(v => v[0]).join("/")} ・ 問題 ${rows.length} 件`);
  if (rep.richness) { const R = rep.richness; console.log(`  豊かさ：ヒーロー ${R.hero ? "あり" : "なし"}${R.hero ? (R.heroPoster ? "（poster あり）" : "（poster なし）") : ""} ・ 動く図 ${R.moving} ・ 操作できる図 ${R.interactive}（うち iframe ${R.three}）・ 最初の画面に結論 ${R.leadInFirstScreen ? "あり" : "なし"} ・ 動きを減らす設定で止まらない動き ${R.reducedRunning}${rep.plainOk ? `（減らした理由：${rep.plainOk}）` : ""}`); (rep.richNotes || []).forEach(m => console.log("    （認めた）" + m)); }
  rows.forEach(r => console.log(`  [${r.kind}] ${r.fig}（幅 ${r.ws.join("・")}）${r.msg}`));
  (rep.lintNotes || []).forEach(m => console.log(`  注意（色と文字・作りかけの資料なので問題に数えない）：${m}`));
  if (!rows.length) console.log("  問題なし"); process.exit(rows.length ? 1 : 0);
})();
