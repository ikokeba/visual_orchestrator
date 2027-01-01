#!/usr/bin/env node
/* make.mjs — 資料を 1 コマンドで組み立てて検査する（motion-visual-handbook）
 *
 *   node scripts/make.mjs [作業フォルダ=.] [--draft] [--no-verify] [--no-shot] [--brief brief.yaml] [--no-brief]
 *
 * 作業フォルダの handbook.json を読み、次を順に実行する。
 *   0. 聞き取りシート     brief.mjs（brief.yaml。推測してはいけない項目が聞いた答えか、文体が原稿と同じか。
 *                         本番は下書きの了承 plan.approved: yes も要る。--draft なら了承は要らない）
 *   1. データの差し込み   figs_src（図の登録）の __DATA__ を data（JSON）で置き換え、figs.js を作る（figs_src が無ければ figs をそのまま使う）
 *   2. 組み立て           build.mjs（本文・図・外部の図・数式）
 *   3. 検査               verify.js（3 つの画面幅。問題があれば一覧を出して終了コード 1）
 *   4. 一覧の画像         contact_sheet.py（python3 と Pillow があるとき）
 *
 * handbook.json の例：
 *   { "md": "source.md", "figs_src": "figs_src.js", "data": "data.json", "figs": "figs.js",
 *     "out": "page.html", "ext": ["ext-body.html", "ext-dd1-1.html"], "shots": "shots",
 *     "widths": "1920x1080,1366x768,390x844" }
 *   md と out 以外は省ける。handbook.json が無ければ、source.md・figs.js・page.html・ext-*.html を探して使う。
 *
 * --draft      試しの組み立て。台帳（feedback/docs.json）に登録せず、検査の撮影もしない
 * --no-verify  検査を飛ばす
 * --no-shot    検査はするが、図を撮影しない（速い）
 * --brief      聞き取りシートの場所（既定：作業フォルダの brief.yaml。handbook.json の brief でも指定できる）
 * --no-brief   聞き取りシートの検査を飛ばす（利用者が「聞かずに作って」と言ったときだけ。報告にそう書く）
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const optVal = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const dir = resolve(argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--brief") || ".");
const draft = argv.includes("--draft"), noVerify = argv.includes("--no-verify"), noShot = argv.includes("--no-shot") || draft;
const cfgPath = join(dir, "handbook.json");
const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, "utf8")) : {};
const md = cfg.md || "source.md", out = cfg.out || "page.html", figs = cfg.figs || "figs.js";
const ext = cfg.ext || readdirSync(dir).filter((f) => /^ext-.*\.html$/.test(f)).sort();
if (!existsSync(join(dir, md))) { console.error(`本文が無い：${join(dir, md)}（handbook.json の md で指定する）`); process.exit(2); }
const run = (cmd, args, opt = {}) => { const r = spawnSync(cmd, args, { cwd: dir, stdio: "inherit", ...opt }); return r.status ?? 1; };
const step = (n, s) => console.log(`\n── ${n}. ${s}`);

// 0. 聞き取りシート（brief.yaml）。推測で文体や読み手を決めないための関所
if (argv.includes("--no-brief")) console.warn("\n!! 聞き取りシートの検査を飛ばした（--no-brief）。報告に「聞き取りシートなしで作った」と書く");
else {
  const brief = resolve(dir, optVal("--brief") || cfg.brief || "brief.yaml");
  step(0, `聞き取りシート（${brief}）`);
  const r = run(process.execPath, [join(HERE, "brief.mjs"), brief, "--stage", draft ? "plan" : "build", "--source", join(dir, md)]);
  if (r) { console.error(`\n聞き取りシートで止まりました。利用者に 1 問ずつ聞いて brief.yaml を埋める${draft ? "" : "（本番は、下書きを見せて了承をもらい plan.approved を yes | asked にする）"}`); process.exit(2); }
}

// 1. データの差し込み
if (cfg.figs_src) {
  step(1, `データの差し込み（${cfg.figs_src} → ${figs}）`);
  let src = readFileSync(join(dir, cfg.figs_src), "utf8");
  if (cfg.data) { if (!src.includes("__DATA__")) { console.error(`${cfg.figs_src} に __DATA__ が無い`); process.exit(2); } src = src.replace("__DATA__", () => readFileSync(join(dir, cfg.data), "utf8").trim()); }
  writeFileSync(join(dir, figs), src);
  const chk = spawnSync(process.execPath, ["--check", join(dir, figs)], { encoding: "utf8" });
  if (chk.status) { console.error(chk.stderr); process.exit(2); }
} else step(1, "データの差し込みは無し（figs_src の指定なし）");

// 2. 組み立て
step(2, "組み立て");
const bargs = [join(HERE, "build.mjs"), "--md", md, "--out", out];
if (existsSync(join(dir, figs))) bargs.push("--figs", figs);
if (ext.length) bargs.push("--ext", ...ext);
if (draft) bargs.push("--no-register");
if (run(process.execPath, bargs)) process.exit(2);

// 2b. 文章の検査（visual-orchestrator の kit/textlint.mjs。略語の初出・強い言葉・説明の説明は知らせるだけ。文体の混ざりは止める。--draft なら続ける）
{ const tl = [join(HERE, "../../visual-orchestrator/kit/textlint.mjs"), join(HERE, "textlint.mjs")].find(existsSync);
  if (tl) { step("2b", "文章の検査（textlint）"); const c = run(process.execPath, [tl, md]);
    if (c === 3) { console.error(`\n文体（常体・敬体）が混ざっている。front matter の style に合わせて直す${draft ? "（--draft なので続ける）" : ""}`); if (!draft) process.exit(2); } } }

// 2c. 組み上がりの検査（jsdom で本文を組み、囲みの中身が空でないか・外へのリンクが新しいタブか。ブラウザが無くても回る）
{ step("2c", "組み上がりの検査（jsdom）"); const c = run(process.execPath, [join(HERE, "render_check.mjs"), out]);
  if (c === 1) { console.error("\n囲み（補足・限界・計算など）の中身が空、または外へのリンクが同じタブで開く。テンプレートか本文を直す"); process.exit(2); } }

// 3. 検査
if (noVerify) { console.log("\n検査は飛ばした（--no-verify）"); process.exit(0); }
step(3, "検査（3 つの画面幅）");
// 撮影の道具（Playwright と Chromium）が無い作業場所では、英語の例外で落ちずに理由を 1 行出す（steps/4-build.md の「撮影の検査を回せなかった」）
{ const probe = spawnSync(process.execPath, ["-e", "try{const{chromium}=require('playwright');process.exit(require('fs').existsSync(chromium.executablePath())?0:3)}catch(e){process.exit(4)}"], { cwd: HERE });
  if (probe.status !== 0) {
    console.warn(`撮影の検査を回せなかった（${probe.status === 4 ? "Playwright が無い" : "Chromium が無い"}）。はみ出し・文体・編集画面は確かめていない。撮れる PC で make をもう一度回すか、報告に「確かめていない」と書く`);
    /* 図だけは、ブラウザなしで 1 枚ずつ PNG にして確かめる（visual-orchestrator の kit/figcheck.mjs） */
    const fc = join(HERE, "../../visual-orchestrator/kit/figcheck.mjs");
    if (existsSync(fc)) { step("3b", "図の検査（ブラウザなし）"); const c = run(process.execPath, [fc, out, "--out", join(dirname(out), "figcheck")]);
      if (c === 0) { console.log("\n組み立てと図の検査が済んだ。figcheck の絵を開いて見る。ページの配置・スマホの幅・動きは未確認なので、報告にそう書く"); process.exit(0); }
      if (c === 4) console.warn("図の検査も回せなかった。上の「入れ方」で部品を入れて make をもう一度回す"); else console.error("\n図の検査で問題が見つかった。直してからもう一度 make する"); }
    process.exit(draft ? 0 : 1);
  } }
const shots = cfg.shots || "shots", vargs = [join(HERE, "verify.js"), out, shots];
if (cfg.widths) vargs.push("--widths", cfg.widths);
if (noShot) vargs.push("--no-shot");
{ /* 新しい資料（聞き取りシートの plan.rules が 2026-12-20 以降）は、色と文字の検査も問題に数える（visual-orchestrator/references/figure-craft.md §6） */
  const bf = resolve(dir, optVal("--brief") || cfg.brief || "brief.yaml"), m = existsSync(bf) ? readFileSync(bf, "utf8").match(/^\s+rules:\s*(\d{4}-\d{2}-\d{2})/m) : null;
  if (m && m[1] >= "2026-12-20") vargs.push("--strict"); }
const bad = run(process.execPath, vargs);
if (bad === 2) process.exit(2);

// 4. 一覧の画像
if (!noShot) { step(4, "一覧の画像"); run(process.platform === "win32" ? "python" : "python3", [join(HERE, "contact_sheet.py"), shots], { stdio: ["ignore", "inherit", "ignore"] }); }
console.log(bad ? "\n検査で問題が見つかった。直してからもう一度 make する（確かめ済みの指摘は、図に verifyOk を書く）。" : "\n組み立てと検査が済んだ。");
process.exit(bad ? 1 : 0);
