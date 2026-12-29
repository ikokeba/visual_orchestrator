// 使い方は SKILL.md の「動かし方」。node tools/render.mjs doctor | 名前 check|text|sheet|shot|mp4|light
import { spawn, spawnSync } from "node:child_process"; import { createRequire } from "node:module"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const me = fileURLToPath(import.meta.url), root = path.join(path.dirname(me), ".."), rq = createRequire(me), P = (...a) => path.join(root, ...a), die = (s) => { console.error("止める: " + s); process.exit(1); };
const av = process.argv.slice(2), pos = av.filter((a, i) => !a.startsWith("--") && !av[i - 1]?.startsWith("--")), opt = (k, d) => { const i = av.indexOf("--" + k); return i < 0 ? d : Number(av[i + 1]); };
const miss = []; let CV; try { CV = await import("@napi-rs/canvas"); } catch { miss.push("描く部品が無い。作業フォルダーで npm install @napi-rs/canvas@1"); }
// 日本語の書体（太さごとに別の名前で登録する。同じ見た目を Windows と Linux で出すため、PC の書体は使わない）
try { const d = path.join(path.dirname(rq.resolve("@fontsource/noto-sans-jp/package.json")), "files"); for (const w of [400, 700, 900]) for (const [set, tag] of [["latin", "L"], ["japanese", ""], ["extra", "X"], ["latin-ext", "X"]]) { const f = path.join(d, `noto-sans-jp-${set}-${w}-normal.woff2`); if (fs.existsSync(f)) CV?.GlobalFonts.registerFromPath(f, `J${w}${tag}`); } } catch { miss.push("書体が無い。作業フォルダーで npm install @fontsource/noto-sans-jp@6"); }
const ffmpeg = (() => { const c = [process.env.FFMPEG_PATH, "ffmpeg"]; try { c.push(rq("ffmpeg-static")); } catch {} return c.find((f) => f && spawnSync(f, ["-version"]).status === 0); })();
const ff = (args) => { const r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", ...args], { stdio: ["ignore", "inherit", "inherit"] }); if (r.status) die("ffmpeg が失敗した"); };
if (pos[0] === "doctor") { const enc = ffmpeg ? spawnSync(ffmpeg, ["-hide_banner", "-encoders"]).stdout.toString() : ""; if (parseInt(process.versions.node) < 20) miss.push("Node が古い（20 以上が要る）"); if (!ffmpeg) miss.push("ffmpeg が無い（SKILL.md の「用意」）"); else if (!/libx264/.test(enc)) miss.push("ffmpeg に libx264 が無い（別の ffmpeg を入れる）"); console.log(`Node ${process.version}・ffmpeg ${ffmpeg ?? "無し"}・webp ${/libwebp_anim/.test(enc) ? "作れる" : "作れない（light は gif にする）"}`); console.log(miss.length ? "足りないもの:\n  " + miss.join("\n  ") : "すべてそろっている"); process.exit(miss.length ? 1 : 0); }
if (miss.length) die(miss.join(" / "));
const [name, cmd = "check", ...rest] = pos; if (!name) die("名前が要る。例: node tools/render.mjs doctor / node tools/render.mjs 名前 check"); if (!ffmpeg && /mp4|light/.test(cmd)) die("ffmpeg が無い（SKILL.md の「用意」）"); fs.mkdirSync(P("out"), { recursive: true });
// ---- 台本を読む。記録は、照合が全部そろっているときだけ渡す ----
const SC = opt("scale", 1), W = 1280, H = 720, cv = CV.createCanvas(W * SC, H * SC), g = cv.getContext("2d"); g.scale(SC, SC);
const log = { texts: [], cap: "" }, LOG = { text: (s, x, y, w, z, q, m) => log.texts.push({ s, x: (m.a * x + m.e) / SC, y: (m.d * y + m.f) / SC, w: w * m.a / SC, z: z * m.d / SC, q, cap: log.on }), caption: (s, top) => { log.on = s !== undefined; if (log.on) { log.cap = s; log.top = top; } } }, seen = {};
function DATA(k) {
  if (seen[k]) return seen[k]; const f = P("data", k + ".json"); if (!fs.existsSync(f)) die(`記録 data/${k}.json が無い`); const D = JSON.parse(fs.readFileSync(f, "utf8"));
  if (!D._source) die(`data/${k}.json に _source（記録の出どころ・種・版）が無い`); if (!D._check?.length) die(`data/${k}.json に _check（元の記録との照合）が無い`);
  for (const c of D._check) if (c.want == null || c.got == null || !(typeof c.want === "number" ? Math.abs(c.want - c.got) <= (c.tol ?? 0) : c.want === c.got)) die(`照合が合わない: ${c.what} 元 ${c.want} / 計算し直し ${c.got}（許す差 ${c.tol ?? 0}）`);
  return (seen[k] = D);
}
if (!fs.existsSync(P("scenes", name + ".js"))) die(`台本 scenes/${name}.js が無い`); const src = fs.readFileSync(P("scenes", name + ".js"), "utf8"), img = {}; for (const m of src.matchAll(/IMG\("([^"]+)"\)/g)) img[m[1]] ??= await CV.loadImage(P("data", m[1])); // 台本の IMG("顔.png") は data/顔.png
const ctx = vm.createContext({ g, W, H, DATA, LOG, console, IMG: (k) => img[k] });
vm.runInContext(fs.readFileSync(P("tools", "lib.js"), "utf8"), ctx, { filename: "lib.js" }); const M = vm.runInContext(`(() => {${src}\n;return movie; })()`, ctx, { filename: name + ".js" }), // 台本の中の名前は、部品の名前と重なってもよい
  png = (f) => { fs.writeFileSync(f, cv.toBuffer("image/png")); console.log(path.relative(process.cwd(), f)); };
function sheet(ts) { const n = Math.ceil(ts.length / 2), s = CV.createCanvas(1600, n * 474), c = s.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, 1600, n * 474); ts.forEach((t, i) => { M.draw(t); const x = (i % 2) * 800, y = Math.floor(i / 2) * 474; c.drawImage(cv, x, y + 24, 796, 448); c.fillStyle = "#fff"; c.font = "700 16px J700L,J700"; c.fillText(t.toFixed(1) + " 秒", x + 6, y + 18); }); return s; }
const times = (s) => s.split(",").map(Number);
if (cmd === "shot") for (const t of times(rest[0])) { M.draw(t); png(P("out", `${name}-${t.toFixed(1)}s.png`)); }
else if (cmd === "sheet") { const ts = rest[0] ? times(rest[0]) : M.marks; for (let p = 0; p < ts.length; p += 6) { const f = P("out", `${name}-${rest[0] ? "pick" : "sheet"}${p / 6 + 1}.png`); fs.writeFileSync(f, sheet(ts.slice(p, p + 6)).toBuffer("image/png")); console.log(path.relative(process.cwd(), f)); } }
else if (cmd === "text") { const all = new Set(); for (let t = 0; t < M.total; t += .5) { log.texts = []; log.cap = ""; M.draw(t); if (log.cap) all.add(log.cap); const L = []; for (const a of log.texts) { if (a.cap) continue; const b = L.at(-1); if (b && a.y === b.y && Math.abs(b.x + b.w - a.x) < 1) { b.s += a.s; b.w += a.w; } else L.push({ ...a }); } for (const a of L) if (/[ぁ-んァ-ヶ一-龠]/.test(a.s)) all.add(a.s); } const f = P("out", name + "-text.md"); fs.writeFileSync(f, [...all].join("\n\n") + "\n"); console.log(path.relative(process.cwd(), f)); }
else if (cmd === "check") {
  const bad = new Map(), add = (k, t) => bad.has(k) || bad.set(k, t), caps = [];
  for (let t = 0; t < M.total; t += .25) {
    log.texts = []; log.cap = ""; M.draw(t); const L = log.texts; if (caps.at(-1)?.s === log.cap) caps.at(-1).d += .25; else caps.push({ s: log.cap, d: .25, t });
    L.forEach((a, i) => { if (a.x < 6 || a.x + a.w > W - 6 || a.y > H - 4 || a.y - a.z < 0) add(`画面からはみ出す「${a.s}」`, t); if (a.z < 13) add(`文字が小さい（${a.z.toFixed(0)}px）「${a.s}」`, t); if (log.cap && !a.cap && a.y > log.top - 2) add(`字幕の高さに文字がある「${a.s}」`, t); if (a.q) return; for (const b of L.slice(i + 1)) { if (b.q || !a.s.trim() || !b.s.trim()) continue; const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y, b.y) - Math.max(a.y - a.z * .8, b.y - b.z * .8); if (ox > 3 && oy > 3) add(`文字が重なる「${a.s}」と「${b.s}」`, t); } });
  }
  for (const c of caps) if (c.s && [...c.s].length / c.d > 8) add(`字幕が速い（1秒に ${([...c.s].length / c.d).toFixed(1)} 字、8 字まで）「${c.s}」`, c.t);
  if (/shadowBlur|\.filter\s*=/.test(src)) add("光のにじみ（shadowBlur・filter）を使っている", 0);
  for (const [k, t] of bad) console.log(`注意 ${t.toFixed(2)}秒: ${k}`); console.log(`長さ ${M.total.toFixed(1)} 秒・場面 ${M.starts.length}・注意 ${bad.size} 件`);
  for (const [k, D] of Object.entries(seen)) console.log(`記録 ${k}: ${D._source}・照合 ${D._check.length} 件すべて一致`);
  const hand = [...src.matchAll(/(["'`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2].replace(/\$\{[^}]*\}/g, "")).filter((s) => /\d/.test(s) && (/[^\x00-\x7f]/.test(s) || /^[\d.,%+\- ]+$/.test(s))); if (hand.length) console.log("台本に手で打った数字（記録と見比べる）:\n  " + hand.join("\n  "));
  process.exit(bad.size ? 2 : 0);
}
else if (cmd === "mp4") {
  const FPS = opt("fps", 30), n = Math.round(M.total * FPS), jobs = Math.max(1, Math.min(opt("jobs", Math.min(4, os.availableParallelism())), n)), part = opt("part", -1), out = P("out", name + ".mp4");
  const write = async (f, a, b) => { const p = spawn(ffmpeg, ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W * SC}x${H * SC}`, "-r", String(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "medium", "-crf", String(opt("crf", 20)), "-threads", "2", "-movflags", "+faststart", f], { stdio: ["pipe", "inherit", "inherit"] }), end = new Promise((r) => p.on("close", r)); for (let i = a; i < b; i++) { M.draw(i / FPS); if (!p.stdin.write(Buffer.from(cv.data()))) await new Promise((r) => p.stdin.once("drain", r)); } p.stdin.end(); if (await end) die("ffmpeg が失敗した"); };
  const cut = (i) => Math.round(n * i / jobs), pf = (i) => P("out", `${name}.part${i}.mp4`);
  if (part >= 0) { await write(pf(part), cut(part), cut(part + 1)); process.exit(0); }
  const t0 = Date.now(); if (jobs === 1) await write(out, 0, n); else { const r = await Promise.all([...Array(jobs).keys()].map((i) => new Promise((ok) => spawn(process.execPath, [me, name, "mp4", "--fps", FPS, "--jobs", jobs, "--part", i, "--scale", SC, "--crf", opt("crf", 20)].map(String), { stdio: "inherit" }).on("close", ok)))); if (r.some(Boolean)) die("書き出しが途中で止まった"); const lst = P("out", name + ".txt"); fs.writeFileSync(lst, [...Array(jobs).keys()].map((i) => `file '${name}.part${i}.mp4'`).join("\n")); ff(["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out]); for (let i = 0; i < jobs; i++) fs.unlinkSync(pf(i)); fs.unlinkSync(lst); }
  console.log(`${path.relative(process.cwd(), out)}  ${W * SC}×${H * SC}・毎秒 ${FPS} コマ・${M.total.toFixed(1)} 秒・${(fs.statSync(out).size / 1e6).toFixed(1)} MB（書き出し ${((Date.now() - t0) / 1000).toFixed(0)} 秒）`);
}
else if (cmd === "light") { // light はじめ 長さ 出力名：記事用の動く画像。3MB 以下になるまで質とコマ数を下げる
  if (!fs.existsSync(P("out", name + ".mp4"))) die("先に mp4 を作る"); if (["scenes/" + name + ".js", "tools/lib.js"].some((f) => fs.statSync(P(f)).mtimeMs > fs.statSync(P("out", name + ".mp4")).mtimeMs)) console.log("注意: 台本が mp4 より新しい。mp4 を作り直す"); const [from = "0", len = "8", o] = rest, enc = spawnSync(ffmpeg, ["-hide_banner", "-encoders"]).stdout.toString(), webp = /libwebp_anim/.test(enc), f = P("out", `${o ?? name}.${webp ? "webp" : "gif"}`); let ok = 0;
  for (const [w, fps, q] of [[960, 10, 70], [960, 10, 50], [800, 10, 50], [800, 8, 40], [640, 8, 40]]) { ff(["-ss", from, "-t", len, "-i", P("out", name + ".mp4"), "-an", ...(webp ? ["-vf", `fps=${fps},scale=${w}:-2:flags=lanczos`, "-c:v", "libwebp_anim", "-loop", "0", "-q:v", String(q), "-compression_level", "6"] : ["-filter_complex", `fps=${fps},scale=${w}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=${q + 26}[p];[b][p]paletteuse=dither=bayer:bayer_scale=5`, "-loop", "0"]), f]); const z = fs.statSync(f).size; if (z <= 3e6) { console.log(`${path.relative(process.cwd(), f)}  幅 ${w}・毎秒 ${fps} コマ・${(z / 1e6).toFixed(2)} MB`); ok = 1; break; } } if (!ok) die("3MB に収まらない。長さを短くする");
}
else die("check・text・sheet・shot・mp4・light のどれか");
