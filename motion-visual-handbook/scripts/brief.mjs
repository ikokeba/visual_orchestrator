#!/usr/bin/env node
// 聞き取りシート（brief.yaml）の検査。組み立ての関所。
// 同じ中身が motion-visual-handbook/scripts/brief.mjs にもある。直すときは両方を直す（tools/check_skill_docs.py が食い違いを知らせる）。
//
// 使い方:
//   node brief.mjs brief.yaml [--stage plan|build] [--source slides.md] [--print] [--json]
//   - --stage plan（既定）：推測してはいけない 5 項目が、利用者に聞いた答え（asked）か依頼文の言葉（user_said）か
//   - --stage build：plan に加えて、骨格（絵コンテ・下書き）の了承（plan.approved: yes）があるか
//   - --source：原稿の front matter の style が brief の文体と同じか
//   - --print：利用者に見せる要約の表（既定・推測の行に印）
// 終了コード：0 通った / 2 止まる（理由を出す）
//
// brief.yaml の書き方（2 段まで。値の後ろに「| 出どころ」）:
//   job:
//     form: slides | asked            # slides・page・both・figure
//   reader:
//     role: 部課長・決裁者 | asked
//     scope: 社内 | asked             # 社内・社外・論文・特許
//     expertise: 担当者・要点と根拠 | asked
//   voice:
//     style: 敬体 | asked             # 敬体・常体
//   content:
//     subjects: 運転席の人, カメラ 1 台 | asked
//   plan:
//     file: storyboard.md | default
//     approved: no | default          # 骨格を見せて了承をもらったら yes | asked
// 出どころ：asked（聞いて答えをもらった）・user_said（依頼文・材料に書いてあった）・default（既定）・inferred（推測）
import fs from "node:fs";

export const MUST = [
  ["job.form", "形（資料・スライド・両方・図だけ）", ["slides", "page", "both", "figure"]],
  ["reader.role", "読み手の役職・立場", null],
  ["reader.scope", "読み手の場（社内・社外・論文・特許）", ["社内", "社外", "論文", "特許"]],
  ["reader.expertise", "読み手の専門度", null],
  ["voice.style", "文体（敬体・常体）", ["敬体", "常体"]],
  ["content.subjects", "題材として絵に入れる物", null],
];
const OK_SRC = ["asked", "user_said"];
const SRC = ["asked", "user_said", "default", "inferred"];

export function parseBrief(text) {
  const out = {}; let sec = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, "");
    if (!line.trim()) continue;
    const top = line.match(/^([A-Za-z_][\w-]*):\s*$/);
    if (top) { sec = top[1]; continue; }
    const kv = line.match(/^\s+([A-Za-z_][\w-]*):\s*(.*)$/) || line.match(/^([A-Za-z_][\w-]*):\s*(.+)$/);
    if (!kv) continue;
    const key = /^\s/.test(line) && sec ? `${sec}.${kv[1]}` : kv[1];
    let v = kv[2].trim(), src = "";
    const m = v.match(/^(.*?)\s*\|\s*([a-z_]+)\s*$/);
    if (m) { v = m[1].trim(); src = m[2]; }
    v = v.replace(/^["']|["']$/g, "");
    out[key] = { value: v, source: src };
  }
  return out;
}

export function styleOfSource(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return "";
  const s = m[1].match(/^style:\s*(.+)$/m);
  return s ? s[1].trim() : "";
}

export function checkBrief(b, { stage = "plan", source = null } = {}) {
  const errs = [];
  for (const [k, label, allowed] of MUST) {
    const f = b[k];
    if (!f || !f.value) { errs.push(`${k}（${label}）が無い。利用者に選択肢つきで 1 問ずつ聞いて書く`); continue; }
    if (!SRC.includes(f.source)) { errs.push(`${k} の出どころが無いか読めない（「値 | asked」のように書く）`); continue; }
    if (!OK_SRC.includes(f.source)) errs.push(`${k}（${label}）が「${f.source}」のまま。推測や既定で埋めてはいけない項目なので、利用者に聞く`);
    if (allowed && !allowed.includes(f.value)) errs.push(`${k} の値「${f.value}」は ${allowed.join("・")} のどれか`);
  }
  if (stage === "build") {
    const a = b["plan.approved"];
    if (!a || !/^(yes|はい|了承)$/.test(a.value)) errs.push("骨格（絵コンテ・下書き）の了承が無い（plan.approved: yes | asked）。骨格を見せて了承をもらってから本番を組む");
    else if (!OK_SRC.includes(a.source)) errs.push("plan.approved の出どころが asked でない。了承は利用者の言葉でもらう");
  }
  if (source) {
    const st = styleOfSource(source), want = b["voice.style"]?.value;
    if (want && st && st !== want) errs.push(`原稿の style「${st}」が聞き取りシートの文体「${want}」と違う`);
    if (want && !st) errs.push(`原稿の front matter に style: ${want} を書く`);
  }
  return errs;
}

export function summary(b) {
  const rows = [["項目", "値", "出どころ"]];
  for (const [k, f] of Object.entries(b)) rows.push([k, f.value, (["default", "inferred"].includes(f.source) ? "※" : "") + f.source]);
  return rows.map(r => "| " + r.join(" | ") + " |").join("\n") + "\n（※ は既定か推測。利用者に見せて了承をもらう）";
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("brief.mjs")) {
  const args = process.argv.slice(2);
  const VAL = ["--stage", "--source"], pos = [];
  for (let i = 0; i < args.length; i++) { if (VAL.includes(args[i])) i++; else if (!args[i].startsWith("--")) pos.push(args[i]); }
  const file = pos[0];
  const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
  if (!file || !fs.existsSync(file)) {
    console.error(`聞き取りシートが無い（${file || "brief.yaml"}）。聞き取りの答えを brief.yaml に書いてから進める（書き方は brief.mjs の先頭）`);
    process.exit(2);
  }
  const b = parseBrief(fs.readFileSync(file, "utf8"));
  const srcPath = opt("--source");
  const errs = checkBrief(b, { stage: opt("--stage") || "plan", source: srcPath ? fs.readFileSync(srcPath, "utf8") : null });
  if (args.includes("--json")) console.log(JSON.stringify({ ok: !errs.length, errors: errs, brief: b }, null, 1));
  else {
    if (args.includes("--print")) console.log(summary(b));
    for (const e of errs) console.log(`[聞き取り] ${e}`);
    console.log(errs.length ? `聞き取りシートで止まる：${errs.length} 件` : "聞き取りシート：通った");
  }
  process.exit(errs.length ? 2 : 0);
}
