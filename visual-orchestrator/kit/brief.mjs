#!/usr/bin/env node
// 聞き取りシート（brief.yaml）の検査。組み立ての関所。
// 同じ中身が motion-visual-handbook/scripts/brief.mjs にもある。直すときは両方を直す（tools/check_skill_docs.py が食い違いを知らせる）。
//
// 使い方:
//   node brief.mjs brief.yaml [--stage plan|build] [--source slides.md] [--print] [--json]
//   - --stage plan（既定）：推測してはいけない 6 項目が、利用者に聞いた答え（asked）か依頼文の言葉（user_said）か
//   - --stage build：plan に加えて、骨格（絵コンテ・下書き）の了承（plan.approved: yes）があるか
//   - --source：原稿の front matter の style が brief の文体と同じか。原稿に 3D の図（kind=3d・corefig の hero）があれば、content.three_d が「使う：理由」か
//   - --print：利用者に見せる要約の表（既定・推測の行に印）
// 終了コード：0 通った / 2 止まる（理由を出す）
//
// brief.yaml の書き方（2 段まで。値の後ろに「| 出どころ」）:
//   job:
//     form: slides | asked            # slides・page・both・figure・video
//   reader:
//     role: 部課長・決裁者 | asked
//     scope: 社内 | asked             # 社内・社外・論文・特許
//     expertise: 担当者・要点と根拠 | asked
//   voice:
//     style: 敬体 | asked             # 敬体・常体
//   content:
//     subjects: 運転席の人, カメラ 1 台 | asked
//     three_d: 使う：配置 | inferred    # 使わない／使う：理由（配置・形・体）。骨格の図の一覧で見せて了承をもらう
//   plan:
//     file: storyboard.md | default
//     approved: no | default          # 骨格を見せて了承をもらったら yes | asked
//     rules: 2026-12-20 | default      # 決まりの版。この日付以降なら「新しい資料」として新しい検査で止める（無ければ作りかけ＝注意だけ）
// 出どころ：asked（聞いて答えをもらった）・user_said（依頼文・材料に書いてあった）・default（既定）・inferred（推測）
import fs from "node:fs";

export const MUST = [
  ["job.form", "形（資料・スライド・両方・図だけ・説明動画）", ["slides", "page", "both", "figure", "video"]],
  ["reader.role", "読み手の役職・立場", null],
  ["reader.scope", "読み手の場（社内・社外・論文・特許）", ["社内", "社外", "論文", "特許"]],
  ["reader.expertise", "読み手の専門度", null],
  ["voice.style", "文体（敬体・常体）", ["敬体", "常体"]],
  ["content.subjects", "題材として絵に入れる物", null],
];
const OK_SRC = ["asked", "user_said"];
// 3D にしてよい理由（parts/AVOID.md の 1）。どれにも当たらなければ 2D にする
export const THREE_D_WHY = {
  "配置": "物と物の位置・距離・向き（カメラと顔、機器の並び）",
  "形": "立体の形そのもの（器官・部品の形）",
  "体": "体のどこに付けるか・どこを通るか（電極の位置、血管の道）",
};
const THREE_D_RE = [/kind\s*=\s*3d\b/gi, /<!--\s*corefig:[^>]*\|\s*hero\b/gi];

export function threeDInSource(src) {
  return THREE_D_RE.reduce((n, re) => n + (src.match(re) || []).length, 0);
}

export function threeDReasons(v) {
  const m = String(v || "").match(/^使う\s*[：:（(]\s*([^）)]*)/);
  return m ? m[1].split(/[・、,，\s]+/).filter(Boolean) : [];
}
const SRC = ["asked", "user_said", "default", "inferred"];
// 新しい決まり（拡大図・色と文字・形の手がかり。references/figure-craft.md）で止める日付。plan.rules がこの日付以降なら「新しい資料」
export const STRICT_SINCE = "2026-12-20";
export function strictRules(b) {
  const v = (b["plan.rules"] || {}).value || "";
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= STRICT_SINCE;
}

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
  const td = b["content.three_d"];
  const useTD = td && /^使う/.test(td.value);
  if (td && td.value && !/^(使わない|使う)/.test(td.value)) errs.push(`content.three_d の値「${td.value}」は「使わない」か「使う：理由」（理由は ${Object.keys(THREE_D_WHY).join("・")}）`);
  if (useTD) {
    const rs = threeDReasons(td.value), bad = rs.filter(r => !THREE_D_WHY[r]);
    if (!rs.length || bad.length) errs.push(`3D にする理由が${rs.length ? `「${bad.join("・")}」で、決まりに無い` : "書いてない"}。理由は ${Object.entries(THREE_D_WHY).map(([k, d]) => `${k}（${d}）`).join("・")} のどれか。当たらなければ 3D にせず 2D の図にする（parts/AVOID.md 1）`);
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
    const n3 = threeDInSource(source);
    if (n3 && !useTD) errs.push(`原稿に 3D の図が ${n3} か所あるのに、content.three_d が「使う：理由」になっていない。理由（${Object.keys(THREE_D_WHY).join("・")}）を書き、骨格の図の一覧で見せる。当たらなければ 3D をやめて 2D の図にする`);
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
  if (args.includes("--json")) console.log(JSON.stringify({ ok: !errs.length, errors: errs, strict: strictRules(b), brief: b }, null, 1));
  else {
    if (args.includes("--print")) console.log(summary(b));
    for (const e of errs) console.log(`[聞き取り] ${e}`);
    console.log(strictRules(b) ? `新しい資料（plan.rules ${b["plan.rules"].value}）：拡大図・色と文字・形の手がかりの検査で止まる` : "作りかけの資料（plan.rules が無い）：拡大図・色と文字・形の手がかりの検査は注意だけ");
    console.log(errs.length ? `聞き取りシートで止まる：${errs.length} 件` : "聞き取りシート：通った");
  }
  process.exit(errs.length ? 2 : 0);
}
