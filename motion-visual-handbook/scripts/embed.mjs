#!/usr/bin/env node
/* embed.mjs — diagram-design・anatomy で作った図を、handbook のページに差し込める形にする（motion-visual-handbook）
 *
 * 使い方：
 *   node embed.mjs dd <図.html> --id <id> [--dark <ダーク版.html>]            > ext-<id>.html
 *   node embed.mjs anatomy <模型.html> --id <id> --out <出力フォルダ> [--src <iframe の相対パス>]  > ext-<id>.html
 *
 * どちらも標準出力に <template id="ext-<id>">…</template> を出す。これをページの <body> の先頭（メインスクリプトより前）に貼り、
 * F["節id"]=[{t,cap,ext:"<id>",html:()=>extFig("<id>")}] で登録する（extFig() は scripts/external.js）。
 *
 * - dd：最初の <svg> を取り出し、id と url(#…)・href="#…" に接頭辞を付ける（同じページに何枚あっても衝突しない）。
 *   --dark があればダーク版も入れ、ページのテーマで出し分ける。無ければライト版を自前の紙の色のまま見せる。
 * - anatomy：模型のページを <出力フォルダ>/<id>.html に書き出し、iframe で読み込む形にする（スクリプト・CSS・id を隔離）。
 *   書き出すページには、余白を詰める CSS、キャプションを隠す CSS（キャプションは handbook 側が持つ）、
 *   親ページからテーマを受け取るスクリプト、自分の高さを親へ知らせるスクリプトを足す。
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, basename, resolve } from "node:path";

const [, , kind, file, ...rest] = process.argv;
const opt = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : null; };
const id = opt("--id");
if (!kind || !file || !id || !/^[a-z0-9-]+$/.test(id)) {
  console.error("usage: node embed.mjs dd <file.html> --id <id> [--dark <dark.html>]\n       node embed.mjs anatomy <file.html> --id <id> --out <dir> [--src <path>]\n  id は英小文字・数字・ハイフンだけ");
  process.exit(1);
}

// 最初の <svg>…</svg> を入れ子を数えて取り出す
function firstSvg(html) {
  const start = html.search(/<svg[\s>]/);
  if (start < 0) throw new Error("svg が見つからない: " + file);
  const re = /<\/?svg[\s>]/g;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(start, html.indexOf(">", m.index) + 1);
  }
  throw new Error("svg が閉じていない: " + file);
}

// id とその参照に接頭辞を付ける
function prefixIds(svg, prefix) {
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  let out = svg;
  for (const old of new Set(ids)) {
    const neu = `${prefix}-${old}`;
    const esc = old.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out
      .replace(new RegExp(`(\\sid=")${esc}(")`, "g"), `$1${neu}$2`)
      .replace(new RegExp(`url\\(#${esc}\\)`, "g"), `url(#${neu})`)
      .replace(new RegExp(`((?:xlink:)?href=")#${esc}(")`, "g"), `$1#${neu}$2`)
      .replace(new RegExp(`(aria-(?:labelledby|describedby)="[^"]*?)\\b${esc}\\b`, "g"), `$1${neu}`);
  }
  return out;
}

if (kind === "dd") {
  const light = prefixIds(firstSvg(readFileSync(file, "utf8")), `x${id}`);
  const darkFile = opt("--dark");
  const dark = darkFile ? prefixIds(firstSvg(readFileSync(darkFile, "utf8")), `x${id}d`) : null;
  const body = dark
    ? `<div class="ext-dd" data-ext-src="diagram-design"><div class="ext-light">${light}</div><div class="ext-dark">${dark}</div></div>`
    : `<div class="ext-dd ext-paper" data-ext-src="diagram-design"><div class="ext-light">${light}</div></div>`;
  // 元ファイルの場所は build.mjs が対応表に移し、ページからは消す
  process.stdout.write(`<!--ext-origin:${resolve(file)}-->\n${darkFile ? `<!--ext-origin:${resolve(darkFile)}-->\n` : ""}<template id="ext-${id}">${body}</template>\n`);
} else if (kind === "anatomy") {
  const outDir = opt("--out");
  if (!outDir) { console.error("anatomy には --out が要る"); process.exit(1); }
  const src = opt("--src") ?? `${basename(outDir)}/${id}.html`;
  let html = readFileSync(file, "utf8");
  const bridgeCss = `<style data-ext-bridge>html,body{background:transparent!important;overflow:hidden}html{color-scheme:light!important}html:has(body[data-theme="dark"]){color-scheme:dark!important}.iso-page{width:100%!important;margin:0!important}.iso-figure{margin:0}.iso-caption{display:none!important}</style>`;
  const bridgeJs = `<script data-ext-bridge>(()=>{const post=()=>parent.postMessage({type:"ext-height",id:${JSON.stringify(id)},h:Math.ceil(document.documentElement.scrollHeight)},"*");
addEventListener("message",(e)=>{const d=e.data||{};if(d.type==="ext-theme"&&(d.theme==="light"||d.theme==="dark")){document.body.dataset.theme=d.theme;post();}});
addEventListener("load",post);new ResizeObserver(post).observe(document.documentElement);post();})();<\/script>`;
  // 埋め込まれたスクリプトの中にも "</body>" という文字列があり得るので、最後のものの手前に入れる
  // Artifact に載せる形のページ（<html> や <body> を書かない。bio-micro・anatomy-bio の site/index.html など）は、外側を補ってから入れる
  if (!/<\/body>/.test(html)) html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + html + "</body></html>";
  const end = html.lastIndexOf("</body>");
  html = html.slice(0, end) + bridgeJs + html.slice(end);
  html = html.replace("</head>", bridgeCss + "</head>");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${id}.html`), html);
  const body = `<div class="ext-anatomy" data-ext-src="anatomy"><iframe src="${src}" title="${id}" loading="lazy" data-ext-id="${id}" style="height:520px"></iframe></div>`;
  process.stdout.write(`<!--ext-origin:${resolve(file)}-->\n<template id="ext-${id}">${body}</template>\n`);
  console.error(`wrote ${join(outDir, id + ".html")}（公開時は Artifact の files に ${src} として含める）`);
} else {
  console.error("kind は dd か anatomy");
  process.exit(1);
}
