#!/usr/bin/env node
// textlint.mjs — 文章の共通ルール（references/writing.md）を機械で確かめる。yomiyasu の推敲のあとに回す。
//   node kit/textlint.mjs <source.md | slides.md | deck.json> [--slides] [--json] [--style 常体|敬体]
//   import { lintTexts } from "./textlint.mjs"  // [{where, text, kind}] → [{rule, where, msg}]
// 見るもの：略語の初出の展開／根拠のない強い言葉／指標の独自の言い方／説明の説明・副次的なラベル／（スライド）結論の表題・本文の文字量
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
  firstUse(items.filter(i => i.kind !== "code"), out);
  for (const it of items) {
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
  const items = []; let n = 0, body = [], inCode = false;
  const flush = () => { if (slides && body.length) items.push({ where: `${n} 枚目`, kind: "slide-body", text: body.join("") }); body = []; };
  src.replace(/^---\n[\s\S]*?\n---\n/, m => "\n".repeat(m.split("\n").length - 1)).split("\n").forEach((ln, i) => {
    if (/^```/.test(ln)) { inCode = !inCode; return; } if (inCode) return;
    if (/^-{3,}\s*$/.test(ln)) { flush(); n++; return; }
    if (/^\s*<!--/.test(ln) || /^Note:/.test(ln)) return;
    const h = ln.match(/^(#{1,3})\s+(.*)$/);
    if (h) { if (slides && n === 0) n = 1; items.push({ where: slides ? `${n} 枚目の表題` : `${i + 1} 行`, kind: h[1] === "#" && slides ? "cover" : "title", text: h[2] }); return; }
    if (!ln.trim()) return; if (slides && n === 0) n = 1;
    const t = ln.replace(/^\s*[-*]\s+/, "").replace(/\s\|\s.*$/, "").replace(/\{step\}/g, "").replace(/^(kicker|sub|num):\s*/, "");
    items.push({ where: slides ? `${n} 枚目` : `${i + 1} 行`, kind: "text", text: t }); if (slides && !/^\s*\|/.test(ln)) body.push(t);
  }); flush();
  return items;
}
export function itemsFromDeck(deck) {
  const items = [];
  deck.slides.forEach((s, i) => { const w = `${i + 1} 枚目`; let body = "";
    s.els.forEach(e => { if (e.type === "box" && e.text) { const title = e.ph === "title" && s.layout !== "title" && s.layout !== "section"; items.push({ where: title ? w + "の表題" : w, kind: title ? "title" : "text", text: e.text }); if (!title && !["kicker", "sub", "source"].includes(e.ph)) body += e.text; }
      if (e.type === "table") e.rows.forEach(r => items.push({ where: w + "の表", kind: "text", text: r.join(" ") })); });
    items.push({ where: w, kind: "slide-body", text: body }); });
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
