// open_page.mjs — スライドの HTML を開く入口。Chromium（Playwright）があれば本物で、無ければ nobrowser.mjs の代役で開く。
// check.mjs と to_pptx.mjs が使う。VK_NOBROWSER=1 を付けると、いつも代役で開く。
import { createRequire } from "node:module"; import path from "node:path";
import * as nb from "./nobrowser.mjs";
export function chromiumOf() { for (const r of [createRequire(import.meta.url), createRequire(path.join(process.cwd(), "x.js"))]) { try { return r("playwright").chromium; } catch (e) { /* 次へ */ } } return null; }
/** 本物のブラウザ。無いときは null と理由 */
export async function browser() {
  if (process.env.VK_NOBROWSER) return { b: null, why: "VK_NOBROWSER の指定" };
  const c = chromiumOf(); if (!c) return { b: null, why: "Playwright が無い" };
  try { return { b: await c.launch(), why: "" }; } catch (e) { return { b: null, why: "Chromium が無い" }; }
}
/** 代役で開く。部品が足りなければ、入れ方を書いて終了コード 4 で止まる */
export async function stand(file, o, why) {
  const m = nb.missing(); if (m.length) { console.error(`！！ ${why}。代わりの検査（nobrowser.mjs）に要る部品も無い：${m.join("・")}\n   入れ方：${nb.HOW}`); process.exit(4); }
  console.log(`（${why}ので、ブラウザなしの検査で代わりに確かめる。3D・アニメーション・編集画面の見え方は確かめられない）`);
  return nb.openPage(file, o);
}
