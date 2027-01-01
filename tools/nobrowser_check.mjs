#!/usr/bin/env node
/**
 * nobrowser_check.mjs — ブラウザなしの検査（kit/slides/nobrowser.mjs）が働くかを確かめる。
 *   npm install --no-save jsdom@24 @napi-rs/canvas @resvg/resvg-js @expo-google-fonts/noto-sans-jp
 *   node tools/nobrowser_check.mjs
 * 試すこと：見本の 7 枚が絵になる（白紙でない）／長すぎる文を「はみ出し」と数える／短い文は数えない／PPTX が文字・グラフの部品つきで出る。
 * 終了コード：0 合う／1 合わない／4 部品が無い。
 */
import { execFileSync, spawnSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), K = path.join(R, "visual-orchestrator/kit/slides"), D = fs.mkdtempSync(path.join(os.tmpdir(), "nb-"));
const nb = await import(pathToFileURL(path.join(K, "nobrowser.mjs")).href); if (nb.missing().length) { console.warn("部品が無いので回せなかった：" + nb.missing().join("・") + "（" + nb.HOW + "）"); process.exit(4); }
let bad = 0; const ok = (c, m) => { console.log((c ? "  ok  " : "  NG  ") + m); if (!c) bad++; };
const env = { ...process.env, VK_NOBROWSER: "1", PYTHONUTF8: "1" }, py = process.platform === "win32" ? "python" : "python3";
const deck = path.join(D, "c.deck.json"), html = path.join(D, "c.html");
execFileSync(py, [path.join(K, "md2deck.py"), path.join(K, "examples/charts.slides.md"), "--out", deck, "--html", html, "--standalone"], { env, stdio: "pipe" });
let r = spawnSync("node", [path.join(K, "check.mjs"), html, "--out", path.join(D, "check")], { env, encoding: "utf8" });
const pics = fs.readdirSync(path.join(D, "check")).filter((f) => /^slide-\d+\.png$/.test(f)); ok(pics.length === 7, `見本 7 枚が絵になる（${pics.length} 枚）`);
ok(pics.every((f) => fs.statSync(path.join(D, "check", f)).size > 4000), "どの絵も白紙でない"); ok(!/文字が入りきらない/.test(r.stdout), "入っている文を、はみ出しと数えない");
r = spawnSync("node", [path.join(K, "to_pptx.mjs"), html], { env, encoding: "utf8" }); const m = /文字 (\d+).*グラフ (\d+)/.exec(r.stdout) || []; ok(+m[1] >= 20 && +m[2] >= 5, `PPTX に、直せる文字 ${m[1]}・グラフ ${m[2]} が入る`);
const j = JSON.parse(fs.readFileSync(deck, "utf8")); const el = (h, text) => ({ id: "t" + h, type: "box", x: 64, y: 164, w: 300, h, size: "body", text }); j.slides = [{ id: "a", layout: "blank", els: [el(60, "この文は枠の高さに比べて長いので、最小の文字の大きさまで縮めても入りきりません。検査はこれを、はみ出しとして数える必要があります。数えなければ、読めない資料がそのまま渡ってしまいます。")] }, { id: "b", layout: "blank", els: [el(200, "短い文です")] }];
fs.writeFileSync(deck, JSON.stringify(j)); execFileSync(py, [path.join(K, "build.py"), deck, "--out", html, "--standalone"], { env, stdio: "pipe" });
r = spawnSync("node", [path.join(K, "check.mjs"), html, "--out", path.join(D, "c2")], { env, encoding: "utf8" });
ok(/^1\. .*文字が入りきらない 1/m.test(r.stdout), "長すぎる文を、はみ出しと数える"); ok(/^2\. .*問題なし/m.test(r.stdout), "短い文は問題なし");
/* 資料の図（figcheck）：線のかかった字を数え、離れた字と縁取りのある字は数えない */
const fc = (body) => { const f = path.join(D, "f.html"); fs.writeFileSync(f, `<!doctype html><html lang="ja"><body><figure><svg viewBox="0 0 400 200" width="400" height="200"><rect x="0" y="0" width="400" height="200" fill="#fff"/><path d="M200 10 V190" stroke="#445" stroke-width="1.6" stroke-dasharray="5 4"/><circle cx="30" cy="30" r="5"/>${body}</svg></figure></body></html>`); return spawnSync("node", [path.join(R, "visual-orchestrator/kit/figcheck.mjs"), f, "--out", path.join(D, "fc")], { env, encoding: "utf8" }).stdout; };
ok(/線や枠が文字にかかる 1 か所/.test(fc('<text x="150" y="100" font-size="16">線がかかる字の例</text>')), "線のかかった字を数える"); ok(/指摘 0 件/.test(fc('<text x="215" y="100" font-size="16">離れた字の例</text><text x="150" y="150" font-size="16" style="paint-order:stroke;stroke:#fff;stroke-width:4px">縁取りの字の例</text>')), "離れた字と、縁取りのある字は数えない");
fs.rmSync(D, { recursive: true, force: true }); console.log(bad ? `合わない ${bad} 件` : "ブラウザなしの検査は働いている"); process.exit(bad ? 1 : 0);
