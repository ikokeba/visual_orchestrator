#!/usr/bin/env node
/* build.mjs — 本文・図・外部の図から、文書の型に合わせた1枚の HTML を組み立てる（motion-visual-handbook）
 *
 *   node scripts/build.mjs --md source.md --figs figs.js --out page.html [--profile explainer] [--ext ext-a.html ext-b.html …]
 *
 * - source.md の先頭の front matter（--- で挟む）に、ヒーローの情報と型を書く：
 *     ---
 *     profile: explainer          # learning / explainer / runbook / proposal / postmortem / tutorial / research / meeting / status
 *     style: 常体                  # 常体 か 敬体（本文を書くときの約束。ページには出ない）
 *     reader: ECHELON を知らない社内の人（用語は初出で補う）   # 聞き取りの結果。書き方を決めるのに使い、ページには出さない（引き算の設計）
 *     title: 装甲車（IFV）設計概要  # 対象＋文書の種類。主張は arch・lead へ
 *     label: 2026年10月            # 任意。日付や分類が要るときだけ。作った道具の名前・型の名前は書かない
 *     pre: ECHELON の設計を図と模型で読む
 *     arch: 無線と像
 *     archAccent: 砲は敵を見ていない
 *     lead: 指揮官が持つのは…
 *     layout: wide               # wide（16:9 の画面に広げ、本文と図を左右に並べる）か read（読み物の幅）。聞き取りで決める
 *     toc: right                 # 目次の位置。right（既定：右。畳むと細い帯になる）／left／off
 *     hero: {"kind":"ext","id":"cabin","poster":"hero.png","cap":"運転席と車内カメラ"}   # 冒頭の核の図（"core":true。rich-defaults.md §0）。kind は ext（--ext の 3D・模型）／video（src と poster）／iframe／image。poster は印刷と動きを減らす設定で出す静止画（ファイルなら埋め込む）。暗い 3D は既定の黒地、白地の絵は "light":true
 *     figside: auto              # wide のときの図の置き方。auto（既定：図を左・横に長い図は全幅）／left（図を左）／right（図を右）
 *     ---
 * - figs.js：図の登録だけを書く（add("節id",[{t,cap,svg|html,ext,poster}]) か F["節id"]=[…]）。poster は iframe の図（3D・dataplots の操作版）の静止の代替で、印刷で代わりに出る。部品（S・T・B・A・chain・lineChart など）はテンプレートにある。
 * - 編集モード：scripts/hbedit.js・hbedit.css を埋め込む（ページに「編集」ボタン。E キーでも入る）。外すときは --no-edit。
 * - --ext：embed.mjs の出力。<body> の先頭に入れる。diagram-design の図があれば、その書体の読み込みも足す。
 * - 題に文書の種類が無い・reader が無い・教示用でない型に手計算や確認問題がある、などは「注意:」として表示する（止めない）。
 * - 文書ID（front matter の docId、無ければ作業フォルダ名＋本文の場所のハッシュ）を振り、出力の隣に feedback-manifest.json（図と元ファイルの対応）を書き、
 *   スキルの feedback/docs.json に登録する。図の右上の「フィードバック」ボタンがコピーする文面は、この文書IDで対応表を引ける（references/feedback.md）。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve, basename } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const SKILL = join(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const one = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
// 「--ext a b c」と「--ext a --ext b」のどちらの書き方でも、全部を集める
const many = (name) => { const out = []; argv.forEach((a, i) => { if (a !== name) return; for (let j = i + 1; j < argv.length && !argv[j].startsWith("--"); j++) out.push(argv[j]); }); return out; };
const mdPath = one("--md"), out = one("--out");
if (!mdPath || !out) { console.error("usage: node build.mjs --md source.md --figs figs.js --out page.html [--profile name] [--ext files…]"); process.exit(1); }

// front matter
let md = readFileSync(mdPath, "utf8").replace(/\r\n/g, "\n");
const meta = {};
const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
if (fm) {
  for (const line of fm[1].split("\n")) {
    const m = line.match(/^(\w+):\s*(.*?)\s*(?:#.*)?$/);
    if (!m) continue;
    let v = m[2];
    if (/^[\[{]/.test(v)) v = JSON.parse(v);
    meta[m[1]] = v;
  }
  md = md.slice(fm[0].length);
}
// 1 行で書いた $$…$$ は、```latex のブロックに直す（引用の中でもよい）
md = md.replace(/^((?:>\s?)*)\$\$(.+?)\$\$[ \t]*$/gm, (_, q, tex) => `${q}\`\`\`latex\n${q}${tex.trim()}\n${q}\`\`\``);
const profiles = JSON.parse(readFileSync(join(SKILL, "assets/profiles.json"), "utf8"));
const profileName = one("--profile") || meta.profile || "learning";
const profile = profiles[profileName];
if (!profile) { console.error(`型が無い: ${profileName}（${Object.keys(profiles).join(" / ")}）`); process.exit(1); }
if (/<\/script/i.test(md)) { console.error("本文に </script が含まれている。コードの中なら <\\/script と書く"); process.exit(1); }
if (!meta.title) { console.error("front matter に title が要る"); process.exit(1); }

// 書き方の検査（止めずに警告する）: 題の形・読み手・型に合わない部品
const warn = [];
if (profile.titleWords && !profile.titleWords.some((w) => String(meta.title).includes(w)))
  warn.push(`題に文書の種類が無い（「対象＋${profile.titleWords[0]}」の形。例: ${profile.titleWords.join("・")}）`);
if (!meta.reader) warn.push("front matter に reader（読み手と前提）が無い。聞き取りの結果を書く");
if (profile.teaching === false) {
  const TEACH = [[/^>\s*\*\*手計算/m, "手計算の枠（> **計算：…** にする）"], [/確認問題|理解度チェック|おさらい/, "確認問題・理解度チェック"],
    [/\*\*つまずきポイント\*\*/, "つまずきポイントの欄"], [/\*\*(確かめ方|クリア条件|ゴール)\*\*/, "確かめ方・クリア条件・ゴールの欄"],
    [/（目安\s*[0-9０-９]+\s*分）/, "読む目安時間"], [/^>\s*\*\*(確認|やること)\*\*/m, "確認・やることの枠"], [/^\s*-\s*\[ \]/m, "チェックボックス"]];
  for (const [re, what] of TEACH) if (re.test(md)) warn.push(`教示用の部品がある: ${what}。${profile.name}は教示用の型ではない`);
}
if (!meta.hero) warn.push("front matter に hero が無い。冒頭には核の図（資料の全体像の 1 枚）を置き、\"core\":true を付ける（rich-defaults.md §0）");
else {
  if (!meta.hero.core) warn.push("hero が核の図になっていない。冒頭は全体像の 1 枚にして \"core\":true を付ける。3D の入口は本文の節に置く（rich-defaults.md §0）");
  // poster・image の src が手元のファイルなら、データ URI にして埋め込む（1 ファイルで配れるように）
  for (const k of ["poster", "src"]) {
    const v = meta.hero[k]; if (!v || /^(data:|https?:)/.test(v) || (k === "src" && meta.hero.kind !== "image")) continue;
    const f = resolve(dirname(resolve(mdPath)), v);
    if (existsSync(f)) { const ext = (f.split(".").pop() || "png").toLowerCase(); meta.hero[k] = `data:image/${ext === "jpg" ? "jpeg" : ext === "svg" ? "svg+xml" : ext};base64,` + readFileSync(f).toString("base64"); }
    else warn.push(`hero の ${k}（${v}）が見つからない`);
  }
  if (!meta.hero.poster && meta.hero.kind !== "image") warn.push("hero に poster（印刷・動きを減らす設定で出す静止画）が無い。kit/illust.mjs か kit/still.js で撮って足す");
}
if (meta.meta) { warn.push("front matter の meta（冒頭の数値の並び）は使わない。数値は本文の中で、意味の分かる文と一緒に出す。ページには出さない"); delete meta.meta; }
if (!meta.layout) warn.push("front matter に layout が無い（wide か read）。聞き取りで決める。今回は wide にする");
const layout = meta.layout === "read" ? "read" : "wide";
for (const w of warn) console.warn("注意: " + w);

const figs0 = one("--figs") ? readFileSync(one("--figs"), "utf8") : "";
/* 図で GLYPHS（概要の模式図）や BIOSIG（生体信号の波形）を使うときは、visual-orchestrator の kit の部品を先に入れる（このスキルの scripts/ に写しもある） */
const kitPart = n => [join(SKILL, "../visual-orchestrator/kit", n), join(SKILL, "scripts", n)].find(existsSync);
const figs = ["GLYPHS:glyphs.js", "BIOSIG:biosig.js"].map(x => x.split(":")).filter(([k]) => figs0.includes(k + ".")).map(([, n]) => { const f = kitPart(n); if (!f) { console.error(`注意: ${n} が見つからない（visual-orchestrator の kit）`); return ""; } return readFileSync(f, "utf8"); }).join("\n") + "\n" + figs0;
// 外部の図：embed.mjs が残した元ファイルの記録（<!--ext-origin:…-->）を対応表に移し、ページからは消す（手元のパスを公開しない）
const extList = many("--ext").map((f) => {
  const raw = readFileSync(f, "utf8");
  const origins = [...raw.matchAll(/<!--ext-origin:(.*?)-->/g)].map((m) => m[1]);
  const id = (raw.match(/<template id="ext-([^"]+)"/) || [])[1] || null;
  const src = (raw.match(/data-ext-src="([^"]+)"/) || [])[1] || null;
  return { id, src, file: resolve(f), origins, html: raw.replace(/<!--ext-origin:.*?-->\n?/g, "") };
});
const exts = extList.map((e) => e.html).join("");
const docId = meta.docId || `${basename(dirname(resolve(mdPath))).replace(/[^\w-]+/g, "-")}-${createHash("sha1").update(resolve(mdPath)).digest("hex").slice(0, 6)}`;
meta.docId = docId;
const style = meta.style;   // 文体は聞き取りで決めて front matter に書く。黙って決めない（references/style.md）
if (!["常体", "敬体"].includes(style)) { console.error(`front matter に style: 常体 か 敬体 を書く（今は ${style ? "「" + style + "」" : "無い"}）。文体は利用者に聞いて決める`); process.exit(2); }

let t = readFileSync(join(SKILL, "assets/handbook.template.html"), "utf8");
const put = (key, value) => { if (!t.includes(key)) throw new Error("テンプレートに " + key + " が無い"); t = t.split(key).join(value); };
put("__TITLE__", String(meta.title).replace(/[<&]/g, (c) => ({ "<": "&lt;", "&": "&amp;" }[c])));
put("__META__", JSON.stringify({ ...meta, style }).replace(/</g, "\\u003c"));
put("__PROFILE__", JSON.stringify(profile).replace(/</g, "\\u003c"));
put("/*__FIGS__*/", figs);
put("__MD__", md);
put("__LAYOUT__", layout);
const figside = ["left", "right", "auto"].includes(meta.figside) ? meta.figside : "auto";
if (meta.figside && figside !== meta.figside) warn.push(`figside は auto・left・right のどれか（「${meta.figside}」は使えない）。今回は auto にする`);
put("__FIGSIDE__", figside);
const tocSide = ["right", "left", "off"].includes(meta.toc) ? meta.toc : "right";
if (meta.toc && tocSide !== meta.toc) warn.push(`toc は right・left・off のどれか（「${meta.toc}」は使えない）。今回は right にする`);
put("__TOC__", tocSide);
put("__DOCID__", docId);
// 編集モード（hbedit.js・hbedit.css）：直したことの記録（#hb-edits）と、保存のための元の姿（#hb-snap）を本文の直後に、編集の本体を最後に入れる。--no-edit で外す
{
  const noEdit = argv.includes("--no-edit");
  const css = readFileSync(join(SKILL, "scripts/hbedit.css"), "utf8"), js = readFileSync(join(SKILL, "scripts/overwrite.js"), "utf8") + "\n" + readFileSync(join(SKILL, "scripts/hbedit.js"), "utf8");  // overwrite.js＝上書き保存（Ctrl+S）
  if (/<\/script/i.test(js)) { console.error("hbedit.js に </script が含まれている"); process.exit(1); }
  const snap = `<script id="hb-snap">(function(){var e=function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")};var k=[].slice.call(document.body.childNodes);
window.__hbSnap={html:[].slice.call(document.documentElement.attributes).filter(function(a){return !/^(data-theme|class|style)$/.test(a.name)}).map(function(a){return " "+a.name+'="'+a.value.replace(/"/g,"&quot;")+'"'}).join(""),
head:[].slice.call(document.head.children).filter(function(n){return /^(META|TITLE|STYLE|LINK|TEMPLATE)$/.test(n.tagName)}).map(function(n){return n.outerHTML}).join(""),
body:k.map(function(n){return n.nodeType===1?n.outerHTML:n.nodeType===3?e(n.textContent):n.nodeType===8?"<!--"+n.data+"-->":""}),logAt:k.indexOf(document.getElementById("hb-edits"))};})();</script>`;
  put("<!--__HBEDIT_HEAD__-->", noEdit ? "" : `<!-- 編集モード（scripts/hbedit.js・hbedit.css）：直したことの記録と、保存のための元の姿（描く前の HTML）を控える。__hbWait は、図の置き直しを番号を振るまで待たせる -->\n<script>window.__hbWait=true;</script>\n<style id="hb-ed-css">\n${css}</style>\n<script type="application/json" id="hb-edits">[]</script>\n${snap}`);
  put("<!--__HBEDIT__-->", noEdit ? "" : `<script id="hb-edit">\n${js}</script>`);
}
if (exts) {
  t = t.replace('<div class="progress"', exts + '<div class="progress"');
  if (exts.includes('data-ext-src="diagram-design"')) {
    t = t.replace('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&display=swap">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP');
  }
}
// 数式（```latex のブロック）を、組み立てのときに SVG にして埋め込む（mathjax-full が入っているとき）。
// 入っていなければ、ページを開いたときに外部の配信（MathJax）で組む。届かない環境では数式の元の文字が出る。
{
  const texs = [...new Set([...md.matchAll(/```latex\s*\n([\s\S]*?)```/g)].map((m) => m[1].trim()))], map = {};
  if (texs.length) {
    try {
      const { createRequire } = await import("node:module");
      let req = null;
      for (const base of [process.cwd() + "/", new URL(".", import.meta.url).pathname, ...(process.env.NODE_PATH || "").split(":").filter(Boolean).map((d) => d + "/")]) {
        try { const r = createRequire(base); r.resolve("mathjax-full/js/mathjax.js"); req = r; break; } catch (_) {}
      }
      if (!req) throw new Error("mathjax-full が見つからない");
      const { mathjax } = req("mathjax-full/js/mathjax.js"), { TeX } = req("mathjax-full/js/input/tex.js"), { SVG } = req("mathjax-full/js/output/svg.js"),
        { liteAdaptor } = req("mathjax-full/js/adaptors/liteAdaptor.js"), { RegisterHTMLHandler } = req("mathjax-full/js/handlers/html.js"), { AllPackages } = req("mathjax-full/js/input/tex/AllPackages.js");
      const adaptor = liteAdaptor(); RegisterHTMLHandler(adaptor);
      const doc = mathjax.document("", { InputJax: new TeX({ packages: AllPackages }), OutputJax: new SVG({ fontCache: "none" }) });
      texs.forEach((tex) => { map[tex] = adaptor.innerHTML(doc.convert(tex, { display: true })); });
      console.log(`数式 ${texs.length} 個を SVG にして埋め込んだ`);
    } catch (e) { warn.push(`数式 ${texs.length} 個は埋め込めなかった（${e.message}）。開いたときに外部の配信で組む。埋め込むには npm i mathjax-full@3.2.2`); }
  }
  put("__MATHSVG__", JSON.stringify(map).replace(/</g, "\\u003c"));
}
// 直前の組み立てを .hb-prev に残す（フィードバックを「直す前の図」で保存するため。feedback.mjs save --prev）
if (!/^(nul|\/dev\/null)$/i.test(out)) {
  const od = dirname(resolve(out)), last = join(od, ".hb-last"), prev = join(od, ".hb-prev");
  if (existsSync(join(last, "page.html"))) { mkdirSync(prev, { recursive: true }); for (const f of ["page.html", "figs.js"]) if (existsSync(join(last, f))) writeFileSync(join(prev, f), readFileSync(join(last, f))); }
  mkdirSync(last, { recursive: true }); writeFileSync(join(last, "page.html"), t); if (one("--figs")) writeFileSync(join(last, "figs.js"), readFileSync(one("--figs")));
}
writeFileSync(out, t);

// フィードバック用の対応表（出力の隣）と、スキル側の台帳への登録
if (!/^(nul|\/dev\/null)$/i.test(out)) {
  const manifest = { docId, title: meta.title, profile: profileName, reader: meta.reader || "", builtAt: new Date().toISOString(),
    md: resolve(mdPath), figs: one("--figs") ? resolve(one("--figs")) : null, out: resolve(out),
    exts: extList.map(({ id, src, file, origins }) => ({ id, src, file, origins })) };
  writeFileSync(join(dirname(resolve(out)), "feedback-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  const regDir = join(SKILL, "feedback"), reg = join(regDir, "docs.json");
  if (argv.includes("--no-register")) console.log("台帳（feedback/docs.json）には登録していない（--no-register）");
  else {
    mkdirSync(regDir, { recursive: true });
    const docs = existsSync(reg) ? JSON.parse(readFileSync(reg, "utf8")) : {};
    docs[docId] = { title: meta.title, profile: profileName, manifest: join(dirname(resolve(out)), "feedback-manifest.json"), builtAt: manifest.builtAt };
    writeFileSync(reg, JSON.stringify(docs, null, 2) + "\n");
  }
}
console.log(`wrote ${out} · 型 ${profileName}（${profile.name}）· 文体 ${style} · ${(t.length / 1024).toFixed(0)} KB · doc ${docId}`);
