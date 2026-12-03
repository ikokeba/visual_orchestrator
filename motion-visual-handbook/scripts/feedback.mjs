#!/usr/bin/env node
/* feedback.mjs — 図へのフィードバックを、対象の部品と一緒にスキルに保存する（motion-visual-handbook）
 *
 * 使い方：
 *   node scripts/feedback.mjs save --json items.json
 *   node scripts/feedback.mjs save --doc <docId> --fig <場所のキー> --rating good|bad --comment "…" [--lesson "…"] [--title "…"] [--no-shot] [--prev]
 *   node scripts/feedback.mjs index        # feedback/INDEX.md を作り直す
 *
 *   items.json は [{ "doc": "…", "fig": "phase-6#2", "rating": "good", "comment": "…", "lesson": "…", "title": "…" }, …]
 *   doc・fig は、図の右上の「フィードバック」ボタンがコピーした文面の「doc:」「場所:」の値（場所は ／ より前）。
 *
 * 保存するもの（feedback/examples/<good|bad>/<日付>-<docId>-<場所>/）：
 *   feedback.md   評価・コメント・教訓・文書と図の情報
 *   section.md    本文のうち、その図が入る項目（または節）の全文
 *   figure.js     figs.js のうち、その図の登録（add の要素1つ）。figs.full.js は依存する定義ごとの全体
 *   origin/       外部の図の元（diagram-design の HTML と生成スクリプト、anatomy の build.mjs）
 *   shot.png      組み上がったページでの図の撮影（anatomy スキルの drive.mjs があるとき）
 *   meta.json     一覧（INDEX.md）を作るための情報
 * 保存のたびに feedback/INDEX.md（良い例・悪い例の一覧）を作り直す。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, readdirSync, unlinkSync } from "node:fs";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";

const SKILL = join(dirname(fileURLToPath(import.meta.url)), "..");
const FB = join(SKILL, "feedback");
const argv = process.argv.slice(2);
const one = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const cmd = argv[0];

// ---------- 取り出し：本文の項目・節 ----------
function sectionText(md, host, profile) {
  md = md.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n/, "");
  const lines = md.split("\n");
  const grab = (startRe, stopRe) => {
    const i = lines.findIndex((l) => startRe.test(l));
    if (i < 0) return null;
    let j = i + 1;
    while (j < lines.length && !stopRe.test(lines[j])) j++;
    return lines.slice(i, j).join("\n").trim();
  };
  let m;
  if ((m = host.match(/^phase-(\d+)$/))) {
    const word = (profile.item && profile.item.word) || "Phase";
    return grab(new RegExp(`^###\\s*${word}\\s*${m[1]}[：:]`), /^#{2,3}\s/);
  }
  if ((m = host.match(/^ch(\d+)$/))) return grab(new RegExp(`^##\\s*第${m[1]}章`), /^##\s/);
  const def = (profile.sections || []).find((s) => s.id === host);
  if (def) return grab(new RegExp(`^##\\s*(?:${def.match.replace(/^\^/, "")})`), /^##\s/);
  return null;
}

// ---------- 取り出し：figs.js の登録（add("host",[…]) か F["host"]=[…]）の要素 ----------
// 文字列・テンプレート文字列・コメント・正規表現を飛ばしながら括弧を数える
function skipToken(s, i) {
  const c = s[i];
  if (c === '"' || c === "'") { i++; while (i < s.length && s[i] !== c) { if (s[i] === "\\") i++; i++; } return i + 1; }
  if (c === "`") {
    i++;
    while (i < s.length && s[i] !== "`") {
      if (s[i] === "\\") { i += 2; continue; }
      if (s[i] === "$" && s[i + 1] === "{") { i = matchClose(s, i + 1) + 1; continue; }
      i++;
    }
    return i + 1;
  }
  if (c === "/" && s[i + 1] === "/") { while (i < s.length && s[i] !== "\n") i++; return i; }
  if (c === "/" && s[i + 1] === "*") { const e = s.indexOf("*/", i + 2); return e < 0 ? s.length : e + 2; }
  if (c === "/") {
    let k = i - 1; while (k >= 0 && /\s/.test(s[k])) k--;
    if (k < 0 || /[(,=:[!&|?{};+\-*%<>~^]/.test(s[k])) {   // 正規表現
      i++; let cls = false;
      while (i < s.length && (s[i] !== "/" || cls)) { if (s[i] === "\\") i++; else if (s[i] === "[") cls = true; else if (s[i] === "]") cls = false; i++; }
      i++; while (/[a-z]/i.test(s[i] || "")) i++; return i;
    }
  }
  return -1;
}
function matchClose(s, open) {
  const pair = { "(": ")", "[": "]", "{": "}" }, stack = [pair[s[open]]];
  let i = open + 1;
  while (i < s.length && stack.length) {
    const j = skipToken(s, i);
    if (j >= 0) { i = j; continue; }
    if (pair[s[i]]) stack.push(pair[s[i]]);
    else if (s[i] === stack[stack.length - 1]) stack.pop();
    i++;
  }
  return i - 1;
}
function topLevelItems(s, open, close) {
  const out = []; let i = open + 1, start = i, depth = 0;
  while (i < close) {
    const j = skipToken(s, i);
    if (j >= 0) { i = j; continue; }
    if ("([{".includes(s[i])) depth++;
    else if (")]}".includes(s[i])) depth--;
    else if (s[i] === "," && depth === 0) { out.push(s.slice(start, i).trim()); start = i + 1; }
    i++;
  }
  const last = s.slice(start, close).trim();
  if (last) out.push(last);
  return out;
}
function figureSnippet(figs, host) {
  const items = [];
  const re = new RegExp(`add\\(\\s*["']${host}["']\\s*,\\s*\\[|F\\[\\s*["']${host}["']\\s*\\]\\s*=\\s*\\[`, "g");
  let m;
  while ((m = re.exec(figs))) {
    const open = m.index + m[0].length - 1, close = matchClose(figs, open);
    let list = topLevelItems(figs, open, close);
    // add("h",[…].map(…)) のように後ろに続く加工は、そのまま注記する
    const tail = figs.slice(close + 1, close + 60).match(/^\.\w+\(/);
    if (tail) list = list.map((x) => `${x}  /* この登録には ${tail[0]}…) が続く */`);
    items.push(...list);
  }
  return items;
}

// ---------- 撮影 ----------
function shoot(page, key, png) {
  const drive = join(homedir(), ".claude/skills/anatomy/scripts/drive.mjs");
  if (!existsSync(drive) || !existsSync(page)) return false;
  const sel = `[data-key="${key}"]`;
  const act = join(dirname(png), "shot-actions.json");
  writeFileSync(act, JSON.stringify([["wait", 2500], ["eval", `(()=>{const s=document.createElement("style");s.textContent=".reveal,.reveal *{opacity:1!important;transform:none!important;animation:none!important}";document.head.append(s);document.querySelector('${sel}').scrollIntoView({block:"center"})})()`], ["wait", 3000], ["shot", png, sel]]));
  spawnSync(process.execPath, [drive, page, "--actions", act, "--width", "1280", "--height", "900"], { encoding: "utf8", timeout: 180000 });
  try { unlinkSync(act); } catch {}
  return existsSync(png);
}

// ---------- 保存 ----------
function save(item) {
  const docs = JSON.parse(readFileSync(join(FB, "docs.json"), "utf8"));
  const doc = docs[item.doc];
  if (!doc) throw new Error(`文書ID が台帳に無い: ${item.doc}（build.mjs で組み立て直すと登録される）`);
  const man = JSON.parse(readFileSync(doc.manifest, "utf8"));
  const rating = /^(good|良)/.test(item.rating) ? "good" : /^(bad|悪)/.test(item.rating) ? "bad" : null;
  if (!rating) throw new Error(`評価は good か bad: ${item.rating}`);
  const [host, nth] = item.fig.split("#");
  const idx = Number(nth || 1) - 1;
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const dir = join(FB, "examples", rating, `${date}-${item.doc}-${item.fig.replace(/[#/\\]/g, "_")}`);
  mkdirSync(dir, { recursive: true });

  const profiles = JSON.parse(readFileSync(join(SKILL, "assets/profiles.json"), "utf8"));
  const profile = profiles[man.profile] || {};
  const files = [];
  // 本文
  const md = existsSync(man.md) ? readFileSync(man.md, "utf8") : "";
  const sec = md ? sectionText(md, host, profile) : null;
  if (sec) { writeFileSync(join(dir, "section.md"), sec + "\n"); files.push("section.md"); }
  // 図の登録
  let snippet = null, made = "figkit", extId = null;
  // --prev：直す前の図を残す（build.mjs が 1 つ前の組み立てを .hb-prev に取ってある）。図を直してから保存するときに付ける
  const prevDir = join(dirname(man.out), ".hb-prev"), usePrev = argv.includes("--prev") && existsSync(join(prevDir, "page.html"));
  if (argv.includes("--prev") && !usePrev) console.warn("--prev：1 つ前の組み立て（.hb-prev）が無いので、今の図を残す");
  const figsPath = usePrev && existsSync(join(prevDir, "figs.js")) ? join(prevDir, "figs.js") : man.figs;
  if (figsPath && existsSync(figsPath)) {
    const figs = readFileSync(figsPath, "utf8");
    const list = figureSnippet(figs, host);
    snippet = list[idx] || null;
    if (snippet) {
      writeFileSync(join(dir, "figure.js"), `// ${man.title} の ${item.fig}（figs.js から取り出した登録）\n${snippet}\n`);
      copyFileSync(man.figs, join(dir, "figs.full.js"));
      files.push("figure.js", "figs.full.js");
      if ((extId = (snippet.match(/\bext\s*:\s*["']([\w-]+)["']/) || [])[1])) made = "ext";
      else if (/\bimg\s*:|\bshot\(/.test(snippet)) made = "img";
    }
  }
  // 外部の図の元
  let ext = null;
  if (extId) {
    ext = man.exts.find((e) => e.id === extId) || null;
    if (ext) {
      const od = join(dir, "origin");
      mkdirSync(od, { recursive: true });
      for (const o of ext.origins || []) {
        if (!existsSync(o)) continue;
        const odir = dirname(o);
        const gens = readdirSync(odir).filter((f) => /^(build\.mjs|make[\w-]*\.(py|mjs))$/.test(f));
        for (const g of gens) { copyFileSync(join(odir, g), join(od, g)); files.push(`origin/${g}`); }
        // diagram-design の図は HTML も小さいので残す。anatomy は生成スクリプトがあれば HTML は残さない
        if (ext.src !== "anatomy" || !gens.length) { copyFileSync(o, join(od, basename(o))); files.push(`origin/${basename(o)}`); }
      }
    }
  }
  const madeLabel = made === "ext" ? `${ext?.src || "外部"}（${extId}）` : made === "img" ? "画像" : "figkit";
  // 撮影
  if (!argv.includes("--no-shot") && shoot(usePrev ? join(prevDir, "page.html") : man.out, item.fig, join(dir, "shot.png"))) files.push("shot.png");

  const meta = { rating, doc: item.doc, docTitle: man.title, profile: man.profile, fig: item.fig, title: item.title || "", made: madeLabel,
    comment: item.comment || "", lesson: item.lesson || "", savedAt: new Date().toISOString(), files: [...new Set(files)] };
  writeFileSync(join(dir, "meta.json"), JSON.stringify(meta, null, 2) + "\n");
  writeFileSync(join(dir, "feedback.md"), [
    `# ${rating === "good" ? "良い例" : "悪い例"}：${meta.title || item.fig}`,
    "",
    `- **文書**：${man.title}（型 ${man.profile}・doc ${item.doc}）`,
    `- **読み手**：${man.reader || "—"}`,
    `- **場所**：${item.fig}`,
    `- **作り**：${madeLabel}`,
    `- **コメント**：${meta.comment || "—"}`,
    `- **教訓**：${meta.lesson || "—"}`,
    "",
    "## 保存した部品",
    "",
    ...meta.files.map((f) => `- [${f}](${f})`),
    "",
  ].join("\n"));
  console.log(`saved ${rating} ${item.fig} → ${dir}`);
}

// ---------- 一覧 ----------
function index() {
  const rows = { good: [], bad: [] };
  for (const r of ["good", "bad"]) {
    const base = join(FB, "examples", r);
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base).sort()) {
      const mp = join(base, d, "meta.json");
      if (existsSync(mp)) rows[r].push({ ...JSON.parse(readFileSync(mp, "utf8")), dir: `examples/${r}/${d}` });
    }
  }
  const line = (m) => `- **${m.made}** [${m.title || m.fig}](${m.dir}/feedback.md)（${m.docTitle}・${m.profile}）— ${m.comment || "—"}${m.lesson ? `\n  - 教訓：${m.lesson}` : ""}`;
  const text = [
    "# 図のフィードバック（良い例・悪い例）",
    "",
    "ユーザーが図の右上の「フィードバック」ボタンで送った評価の一覧。`scripts/feedback.mjs` が保存のたびに作り直す（手で直さない）。",
    "図の指定（下書き）と図を作る前に読み、良い例に倣い、悪い例の教訓を避ける。各例のフォルダに、本文の項目・図の登録・外部の図の元・撮影がある。",
    "",
    `## 良い例（${rows.good.length}）`,
    "",
    ...(rows.good.length ? rows.good.map(line) : ["まだ無い。"]),
    "",
    `## 悪い例（${rows.bad.length}）`,
    "",
    ...(rows.bad.length ? rows.bad.map(line) : ["まだ無い。"]),
    "",
  ].join("\n");
  mkdirSync(FB, { recursive: true });
  writeFileSync(join(FB, "INDEX.md"), text);
  console.log(`wrote feedback/INDEX.md · 良い例 ${rows.good.length} · 悪い例 ${rows.bad.length}`);
}

if (cmd === "save") {
  const items = one("--json") ? JSON.parse(readFileSync(one("--json"), "utf8"))
    : [{ doc: one("--doc"), fig: one("--fig"), rating: one("--rating"), comment: one("--comment"), lesson: one("--lesson"), title: one("--title") }];
  let failed = 0;
  for (const it of items) { try { save(it); } catch (e) { failed++; console.error("失敗: " + (it.fig || "?") + " · " + e.message); } }
  index();
  process.exit(failed ? 1 : 0);
} else if (cmd === "index") {
  index();
} else {
  console.error("usage: node feedback.mjs save --json items.json | save --doc ID --fig KEY --rating good|bad --comment … | index");
  process.exit(1);
}
