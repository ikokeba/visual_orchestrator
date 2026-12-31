#!/usr/bin/env node
// textlint.mjs — 文章の共通ルール（references/writing.md）を機械で確かめる。yomiyasu の推敲のあとに回す。
//   node kit/textlint.mjs <source.md | slides.md | deck.json> [--slides] [--json] [--style 常体|敬体]
//   import { lintTexts } from "./textlint.mjs"  // [{where, text, kind}] → [{rule, where, msg}]
// 見るもの：数値の単位・指標の名前・条件・値の意味（割合の分母、± の種類）／略語の初出の展開／根拠のない強い言葉／指標の独自の言い方／説明の説明・副次的なラベル／（スライド）結論の表題・本文の文字量
// 機械の目安なので、指摘は「直すか、意図どおりか」を人が決める。誤りの指摘は KNOWN に足して減らす。
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* 展開しなくてよい略語（誰でも知る・単位・形式の名前） */
export const KNOWN = new Set(("PC USB AI IT ID OK NG CPU GPU URL PDF HTML CSS JSON CSV PNG SVG GIF MP4 JPEG API OS SNS QR LED LCD TV DVD GPS WEB Web " +
  "mm cm km kg ms Hz kHz MHz GHz dB dpi px fps MB GB KB TB nm μm V W A mA mV K JP EN UI UX FAQ Q A PR No AM PM ON OFF").split(/\s+/));
const ABBR = /(?<![A-Za-z0-9_\-./])([a-z]?[A-Z][A-Z0-9]{1,}[a-z]?s?)(?![A-Za-z0-9_\-.])/g;
const STRONG = ["大幅に", "大幅な", "最高", "革新的", "圧倒的", "劇的", "画期的", "完璧", "究極", "飛躍的", "抜群", "業界初", "唯一無二", "驚くほど"];
/* 指標の独自の言い方：論文で使う名前か物理量で書く（独自の指標なら数式で定義する） */
export const INFORMAL = JSON.parse(readFileSync(new URL("./terms.json", import.meta.url), "utf8")).terms;
/* 「最高」は語の終わりに来るときだけ強い言葉に数える（「精度は最高」「最高の結果」）。
   後ろに名詞が続く物理量・用語（最高血圧・最高値・最高気温 など）は数えない */
const STRONG_TOP = /最高(?=$|[。、，．！？!?\s）)」』]|です|でし|だ|で|の|に|な|と|を|が|は|も)/;
const META = [/以下では/, /本(稿|資料|スライド|ページ)では/, /この(図|表|スライド)(は|では).{0,20}(示して|表して|説明して)います/, /について(説明|解説)します/, /を(見て|説明して)いきます/, /(図|表)\s?\d+\s?[:：]\s?.{0,20}(の図|の表)です/];
const NOUN_END = ["違い", "流れ", "課題", "概要", "まとめ", "比較", "方法", "仕組み", "目的", "背景", "一覧", "構成", "手順", "結果", "配置", "位置", "特徴", "定義", "とは", "について", "の例"];
const PRED_END = /(る|た|だ|です|ます|ない|ません|れる|せる|できる|なる|する|い|く|う|つ|す|む|ぶ|ぐ|ぬ|。|！|？)$/;

/* 略語の初出：最初に出たところで、すぐ後ろの（…）に元の言葉があるか、すぐ前が「…（」で囲まれているか */
function firstUse(items, out) {
  const seen = new Set();
  for (const it of items) {
    const t = it.text || ""; ABBR.lastIndex = 0; let m;
    while ((m = ABBR.exec(t))) {
      const a = m[1], base = a.replace(/s$/, "");
      if (KNOWN.has(a) || KNOWN.has(base) || seen.has(base)) continue;
      seen.add(base);
      const after = t.slice(m.index + a.length, m.index + a.length + 4), before = t.slice(Math.max(0, m.index - 1), m.index);
      const expanded = /^\s?[（(][^）)]{2,}/.test(after) || /[（(]$/.test(before);
      if (!expanded) out.push({ rule: "略語", where: it.where, msg: `「${a}」の初出に元の言葉がありません（例：${a}（… ：…））` });
    }
  }
}
/* ── 数値の文（references/writing.md §1b）：単位・指標の名前・条件 ── */
const TERMS = JSON.parse(readFileSync(new URL("./terms.json", import.meta.url), "utf8"));
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const alt = list => [...list].sort((a, b) => b.length - a.length).map(w => /^[A-Za-z]/.test(w) ? `(?<![A-Za-z])${reEsc(w)}(?![A-Za-z])` : reEsc(w)).join("|");
const UNIT = [...TERMS.units].sort((a, b) => b.length - a.length).map(u => /[A-Za-z]$/.test(u) ? `${reEsc(u)}(?![A-Za-z])` : reEsc(u)).join("|");
const UNIT_HEAD = new RegExp(`^\\s*(?:${UNIT})`);
const UNIT_BRACKET = new RegExp(`[\\[［(（/／]\\s*(?:${UNIT})`);
const QUANT = new RegExp(alt(TERMS.quantities));
const EVAL = new RegExp(alt(TERMS.eval_metrics));
const METRIC = new RegExp(`${alt(TERMS.eval_metrics)}|${alt(TERMS.other_metrics)}|(?<![A-Za-z])r\\s*[=＝]`);
const COND = /における|条件|試行|データ|校正|被験者|実験|評価セット|テスト|検証|の場合|のとき/;
/* 単位を求めるのは、量や指標の話をしている文と、値の増減を言う文の小数だけ（手順の番号や式の定数まで指摘しない） */
const CHANGE = /下が|下げ|上が|上げ|改善|悪化|増え|減っ|減り|縮|精度|ばらつき|外れ|ずれ/;
const NUM = /\d[\d,]*(?:\.\d+)?/g;
/* 単位が要らない数字（日付・版・ID・番号・n・単位のない統計量）は、先に伏せる */
const MASKS = [
  /`[^`]*`/g, /https?:\/\/\S+/g,
  /\d{4}\s*[-/.年]\s*\d{1,2}(?:\s*[-/.月]\s*\d{1,2}\s*日?)?/g, /\d{1,2}:\d{2}(?::\d{2})?/g,
  /(?<![A-Za-z])v\d+(?:\.\d+)*/gi, /\d+\.\d+\.\d+/g,
  /[A-Za-zΔ_][A-Za-z_\-.]*\d[A-Za-z0-9_\-.]*/g, /(?<![\d.])[234]\s*[DK](?![A-Za-z])/g,
  new RegExp(`(?:図|表|式|§|Phase|Step|試行|データ|実験|条件|手順|ステップ|第|型|案|版|方針|レベル|No\\.?|ID|#)\\s*\\d+(?:[.\\-〜]\\d+)*(?!\\d|\\.\\d|\\s*(?:${UNIT}))`, "g"),
  /(?<![A-Za-z])n\s*[=＝]\s*\d[\d,]*/g,
  /(?:(?<![A-Za-z])(?:r|R²|ρ|p|κ|AUC|ICC|F1)|相関係数(?:\s*r)?|正解率|一致率|感度|特異度|適合率|再現率|スコア)\s*(?:[=＝<>＜＞≤≥]|は|が)?\s*[−\-]?(?:0|1)?\.\d+/g,
  /\d+(?:\.\d+)?\s*(?:SD|σ)/g, /^[>\s*]*\d+[.)．）]\s/g, /[(（]\d{1,2}[)）]/g, /[①-⑳]/g,
];
const mask = s => MASKS.reduce((t, r) => t.replace(r, m => " ".repeat(m.length)), s);
const sentences = t => (t || "").replace(/\\n/g, "\n").split(/(?<=[。！？!?])|\n/).map(s => s.trim()).filter(Boolean);
function bareNumbers(s) {
  const m = mask(s), out = []; NUM.lastIndex = 0; let x;
  while ((x = NUM.exec(m))) {
    const after = m.slice(x.index + x[0].length);
    if (UNIT_HEAD.test(after) || /^\s*(?:[〜～–×:：\/±]|対|-\s*\d|から\s*\d)/.test(after) || /[×:：\/]\s*$/.test(m.slice(0, x.index))) continue;
    out.push(x[0]);
  }
  return out;
}
/* 値の種類（writing.md §1b）：割合の増減や成績を言う文に、分母も指標の名前も無い／± がばらつきの種類なしで出てくる */
const RATIO_TOPIC = /精度|成功|失敗|検出|見つけ|見逃|当た|外れ|間違|達成|削減|改善|向上|低下|悪化|増え|増加|減っ|減少|下が|上が/;
const RATIO_SAID = /割合|率|に対する|に対して|のうち|分の|中の?\s*\d|ポイント|比|確率|シェア|区間|誤差|件|人|枚|回/;
const SPREAD_SAID = /SD|SEM|CI|信頼区間|標準偏差|標準誤差|四分位|一致限界|LoA|公差|許容|範囲|以内/;
function checkMeaning(items, out) {
  const pages = {}; for (const it of items) if (it.page) pages[it.page] = (pages[it.page] || "") + " " + (it.rows ? it.rows.flat().join(" ") : it.text || "");
  for (const it of items) { if (["code", "slide-body", "table", "cover"].includes(it.kind)) continue;
    for (const s of sentences(it.text)) {
      if (it.kind !== "source" && /\d\s*[%％]/.test(s) && RATIO_TOPIC.test(s) && !EVAL.test(s) && !RATIO_SAID.test(s.replace(/\d[\d.,]*\s*[%％]/g, ""))) out.push({ rule: "値の意味", where: it.where, msg: `何の何に対する割合か（分母）か、指標の名前がありません：${short(s)}` });
      if (/\d\s*±\s*\d/.test(s) && !SPREAD_SAID.test(s) && !SPREAD_SAID.test(pages[it.page] || "")) out.push({ rule: "値の意味", where: it.where, msg: `「±」が何のばらつきか（SD・SEM・95% CI など）がありません：${short(s)}` });
    } }
}
const short = s => s.length > 28 ? s.slice(0, 28) + "…" : s;
function checkTable(it, pageText, out) {
  const [head = [], ...rows] = it.rows;
  head.forEach((h, k) => {
    if (k === 0) return;
    const values = rows.filter(r => /^[−\-+±]?\d[\d,]*(?:\.\d+)?(?:\s*±\s*\d[\d.]*)?$/.test((r[k] || "").replace(/\*/g, "").trim()));
    if (!values.length) return;
    const unitless = /^(?:n|No\.?|ID|番号|順位|年|版)$|相関|(?<![A-Za-z])(?:r|R²|ρ|p|κ|AUC|ICC|F1)(?![A-Za-z])|番号/.test(h.trim());
    const needsUnit = QUANT.test(h) || EVAL.test(h) || /時間|長さ|周波数|速度|距離|温度/.test(h);      // 量や指標の列だけ（バッチ番号などは問わない）
    if (needsUnit && !unitless && !UNIT_BRACKET.test(h) && !values.every(r => UNIT_BRACKET.test(r[0] || ""))) out.push({ rule: "単位", where: it.where, msg: `列「${h}」：見出しに単位を書く（例：${h} [単位]）` });
    if (QUANT.test(h) && !METRIC.test(h) && !METRIC.test(pageText)) out.push({ rule: "指標", where: it.where, msg: `列「${h}」：何の値か（MAE・ME・測定値など）を見出しに書く` });
  });
}
function checkNumbers(items, opt, out) {
  const pages = {};
  for (const it of items) if (it.page) pages[it.page] = (pages[it.page] || "") + " " + (it.rows ? it.rows.flat().join(" ") : it.text || "");
  const noCond = new Set();
  for (const it of items) {
    const pageText = pages[it.page] || "";
    if (it.kind === "table") { checkTable(it, pageText, out); continue; }
    if (["code", "slide-body", "source", "cover"].includes(it.kind)) continue;
    for (const s of sentences(it.text)) {
      if (/^[−\-+±]?\d[\d,.]*$/.test(s)) continue;                       // 数字だけの部品（表のマス・大きな数字）は別に見る
      const m = mask(s), hasNum = /\d/.test(m), topic = QUANT.test(s) || EVAL.test(s);
      const bare = bareNumbers(s).filter(x => topic || (x.includes(".") && CHANGE.test(s)));
      if (bare.length) out.push({ rule: "単位", where: it.where, msg: `「${bare.join("・")}」に単位がありません：${short(s)}` });
      const measured = bare.length > 0 || /\d\s*(?:mmHg|kPa|bpm|回\/分|拍\/分|ms(?![A-Za-z])|秒|dB)/.test(m);
      if (measured && QUANT.test(s) && !METRIC.test(s)) out.push({ rule: "指標", where: it.where, msg: `何の値か（MAE・ME・測定値など）がありません：${short(s)}` });
      if (hasNum && EVAL.test(s) && /\d\s*(?:mmHg|kPa|bpm|ms(?![A-Za-z])|%|％|dB)/.test(s)) {
        if (!opt.slides && !COND.test(s)) out.push({ rule: "条件", where: it.where, msg: `どの条件（試行・データ・校正の有無）の値かを、文に書く：${short(s)}` });
        if (opt.slides && it.page && !COND.test(pageText) && !noCond.has(it.page)) { noCond.add(it.page); out.push({ rule: "条件", where: `${it.page} 枚目`, msg: "指標の値があるのに、ページに条件がありません（表題・表の見出し・出典の帯のどれかに 1 回書く）" }); }
      }
    }
  }
}
/* 文体：front matter の style（常体・敬体）と違う文末を見つける（motion-visual-handbook/references/style.md の表）。
   「。」で終わる文だけを見る。見出し・表・出典・ノート・引用・コードは見ない。体言止めは数えない */
const KEITAI_END = /(です|ます|ません|でした|ました|ましょう|ください|でしょう|でしょうか)$/;
const JOTAI_END = /(である|だ|ない|[うくすつぬむぶぐるた]|しい|たい|やすい|にくい|[高低多良悪早速遅強弱長短広狭近遠重軽深浅]い|よい|大きい|小さい)$/;
export function styleIssues(items, style) {
  if (!["常体", "敬体"].includes(style)) return [];
  const out = [];
  for (const it of items) {
    if (it.kind !== "text" || /^\s*>/.test(it.text || "")) continue;
    const sents = (it.text || "").replace(/[「『][^」』]*[」』]/g, "「」").replace(/`[^`]*`/g, "x").split(/(?<=[。！？])/).map(s => s.trim()).filter(s => /[。！？]$/.test(s));
    const bad = sents.find(s => { const e = s.replace(/[。！？）)」』\s]+$/, ""); return style === "常体" ? KEITAI_END.test(e) : !KEITAI_END.test(e) && JOTAI_END.test(e); });
    if (bad) out.push({ rule: "文体", where: it.where, msg: `${style}の資料に${style === "常体" ? "敬体" : "常体"}の文末があります：${bad.length > 40 ? "…" + bad.slice(-40) : bad}` });
  }
  return out;
}
/* front matter から style を読む（無ければ ""） */
export function styleOf(src) { const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/); const s = m && m[1].match(/^style:\s*(\S+)/m); return s ? s[1] : ""; }
export function lintTexts(items, opt = {}) {
  const out = [];
  firstUse(items.filter(i => !["code", "table", "source", "note"].includes(i.kind)), out);
  checkNumbers(items, opt, out);
  checkMeaning(items, out);
  for (const it of items) {
    if (it.kind === "table" || it.kind === "source") continue;
    const t = it.text || "";
    for (const w of STRONG) if (w === "最高" ? STRONG_TOP.test(t) : t.includes(w)) out.push({ rule: "強い言葉", where: it.where, msg: `「${w}」：良さは数値と条件で書く` });
    for (const [w, alt] of Object.entries(INFORMAL)) if (t.includes(w) && !Object.keys(INFORMAL).some(l => l !== w && l.includes(w) && t.includes(l))) out.push({ rule: "指標の名前", where: it.where, msg: `「${w}」：指標は正式な名前で（${alt}）。独自の指標なら数式で定義する` });
    for (const r of META) { const m = t.match(r); if (m) out.push({ rule: "説明の説明", where: it.where, msg: `「${m[0]}」：消しても読めるなら消す` }); }
    if (opt.slides && it.kind === "title") {
      const s = t.replace(/\s+/g, "").replace(/\\n/g, "");
      if (s && (!PRED_END.test(s) || NOUN_END.some(e => s.endsWith(e)))) out.push({ rule: "結論の表題", where: it.where, msg: `「${t}」：上の行は、そのページの結論を 1 文で` });
    }
    if (opt.slides && it.kind === "slide-body") { const n = t.replace(/\s+/g, "").length; if (n > 90) out.push({ rule: "文字量", where: it.where, msg: `本文の文字が ${n} 字：90 字までにして、残りは絵かノートへ` }); }
  }
  if (opt.style) out.push(...styleIssues(items, opt.style));
  return out;
}

/* ファイルから文章を取り出す */
export function itemsFromMarkdown(src, slides) {
  const items = []; let n = 0, body = [], inCode = false, inNote = false, table = null;
  const flush = () => { if (slides && body.length) items.push({ where: `${n} 枚目`, kind: "slide-body", text: body.join("") }); body = []; };
  const endTable = () => { if (table && table.rows.length > 1) items.push(table); table = null; };
  src.replace(/^---\n[\s\S]*?\n---\n/, m => "\n".repeat(m.split("\n").length - 1)).split("\n").forEach((ln, i) => {
    if (/^```/.test(ln)) { inCode = !inCode; return; } if (inCode) return;
    if (!/^\s*\|/.test(ln)) endTable();
    if (/^-{3,}\s*$/.test(ln)) { flush(); n++; inNote = false; return; }
    const src1 = ln.match(/^\s*<!--\s*source\s*:\s*(.*?)\s*-->/);
    if (src1) { if (slides && n === 0) n = 1; items.push({ where: `${n} 枚目の出典`, page: n, kind: "source", text: src1[1] }); return; }
    if (/^\s*<!--/.test(ln)) return;
    if (slides && /^Note:/.test(ln)) inNote = true;
    if (!ln.trim()) return; if (slides && n === 0) n = 1;
    const page = slides ? n : 0, where = slides ? `${n} 枚目${inNote ? "のノート" : ""}` : `${i + 1} 行`;
    if (inNote) { items.push({ where, page, kind: "note", text: ln.replace(/^Note:\s*/, "") }); return; }
    if (/^\s*\|/.test(ln)) {
      if (/^\s*\|[\s|:-]+\|\s*$/.test(ln)) return;
      const cells = ln.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      if (!table) table = { where: slides ? `${n} 枚目の表` : `${i + 1} 行の表`, page, kind: "table", rows: [] };
      table.rows.push(cells); if (slides) items.push({ where, page, kind: "cell", text: "" }); return;
    }
    const h = ln.match(/^(#{1,3})\s+(.*)$/);
    if (h) { items.push({ where: slides ? `${n} 枚目の表題` : `${i + 1} 行`, page, kind: h[1] === "#" && slides ? "cover" : "title", text: h[2] }); return; }
    let t = ln.replace(/^\s*[-*]\s+/, "").replace(/\{step\}/g, "").replace(/^(kicker|sub|num):\s*/, "");
    const big = t.match(/^((?:約\s*)?[−\-+±]?\d[\d.,]*)\s*\|\s*([^|]*)\|\s*([^|]*)(?:\|\s*(.*))?$/);   // 大きな数字：数値 | 単位 | 何の値か | 条件
    t = big ? `${big[3].trim()} ${big[1]} ${big[2].trim()} ${(big[4] || "").trim()}` : t.replace(/\s\|\s.*$/, "");
    items.push({ where, page, kind: "text", text: t }); if (slides) body.push(t);
  }); endTable(); flush();
  return items;
}
export function itemsFromDeck(deck) {
  const items = [];
  deck.slides.forEach((s, i) => { const w = `${i + 1} 枚目`, page = i + 1; let body = "";
    s.els.forEach(e => { if (e.type === "box" && e.text) { const title = e.ph === "title" && s.layout !== "title" && s.layout !== "section", source = e.ph === "source";
        items.push({ where: title ? w + "の表題" : source ? w + "の出典" : w, page, kind: title ? "title" : source ? "source" : "text", text: e.text }); if (!title && !["kicker", "sub", "source"].includes(e.ph)) body += e.text + "\n"; }
      if (e.type === "table") items.push({ where: w + "の表", page, kind: "table", rows: e.rows });
      if (e.type === "fig" && e.name === "num") items.push({ where: w, page, kind: "source", text: `${e.params.text} ${e.params.unit || ""}` }); });
    if (s.table) items.push({ where: w + "の表", page, kind: "table", rows: s.table });   // 型 table は箱に分けて置くので、元の表を patterns.py が残す
    if (s.notes) items.push({ where: w + "のノート", page, kind: "note", text: s.notes });
    if (!s.corefig && !/^p-(org|squads|kpitree|portfolio|roadmap|swimlane|layers|asistobe|graph|matrix|flow|summary|limits|table)$/.test(s.layout || "")) items.push({ where: w, kind: "slide-body", text: body }); });   // 部品で組む型（込んだ図・比べる表・流れ・要約・分かっていること）と、核の図の雛形を部品にした枚（corefig）は文字量を数えない。文字を画像に焼くより部品で置く方を選ばせる
  return items;
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {  // 直接実行（リンク経由の道でも）
  const a = process.argv.slice(2), f = a.find((x, i) => !x.startsWith("--") && a[i - 1] !== "--style"), slides = a.includes("--slides") || /slides?\.md$|deck\.json$/.test(f || "");
  if (!f) { console.error("usage: node textlint.mjs <file.md|deck.json> [--slides] [--json] [--style 常体|敬体]"); process.exit(2); }
  const src = readFileSync(f, "utf8");
  const items = f.endsWith(".json") ? itemsFromDeck(JSON.parse(src)) : itemsFromMarkdown(src, slides);
  const style = (a.includes("--style") ? a[a.indexOf("--style") + 1] : "") || (f.endsWith(".json") ? JSON.parse(src).style || "" : styleOf(src));
  const r = lintTexts(items, { slides, style });
  if (a.includes("--json")) console.log(JSON.stringify(r, null, 1));
  else { r.forEach(x => console.log(`  [${x.rule}] ${x.where}：${x.msg}`)); console.log(r.length ? `指摘 ${r.length} 件（意図どおりなら残してよい）` : "指摘なし"); }
  process.exit(r.some(x => x.rule === "文体") ? 3 : r.length ? 1 : 0);   // 3＝文体の混ざり（make が止める）、1＝ほかの指摘（知らせるだけ）
}
