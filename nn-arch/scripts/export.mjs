// 使い方：node export.mjs <定義.json> <paper|patent|plate|cinema|illust|illust3d> <出力の名前> [az el | 幅]
// illust は挿絵（背景なし・文字なし。スライドや資料の箱に添える絵）：SVG と PNG（2000px 幅）だけを書く（PNG は cairosvg で作る）。
// illust3d は 3D のページから直接撮る挿絵：背景透明・文字なし・高解像度の PNG（既定 2400px 幅）。cairosvg は要らない。
//   three.js をローカルに置いて THREE_DIR を指す（scripts/illust3d.js の冒頭）。定義の style・arcs・stack・marks・tokens のブロックは、この道でだけ出る。
// 定義の最上位が "kind":"attention_arcs" なら、語の列の上に注意の重みの弧を描く 1 枚の図（scripts/attnarcs.mjs）。theme は plate・paper・patent・illust、4 つ目は PNG の倍率。
// それ以外は SVG を書き、PDF と PNG（300 dpi 相当）は cairosvg で作る。特許は「符号の説明」も書く。
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url"; import { execFileSync } from "child_process";
import { normalize, layout, renderSVG, params } from "./nnarch.mjs";
const [def, theme, out, az, el] = process.argv.slice(2);
if (theme === "illust3d") {
  const args = [path.join(path.dirname(fileURLToPath(import.meta.url)), "illust3d.js"), def, out + ".png"]; if (az) args.push("--width", az);
  execFileSync("node", args, { stdio: "inherit" }); process.exit(0);
}
{ const d0 = JSON.parse(fs.readFileSync(def, "utf8"));
  if (d0.kind === "attention_arcs") {   // 注意の重みの弧（語の列の上に弧）：attnarcs.mjs。4 つ目の引数は PNG の倍率（既定 2）
    const { attentionSVG, svgToPng } = await import("./attnarcs.mjs"), th = theme || "plate";
    const g = attentionSVG(d0, { theme: th }); g.warnings.forEach(w => console.error("注意：" + w));
    fs.writeFileSync(out + ".svg", g.svg);
    const via = await svgToPng(g.svg, g.W, g.H, out + ".png", { scale: az ? +az : 2, transparent: th === "illust" });
    console.log(out, th, g.W + "×" + g.H, "（PNG は " + via + "）"); process.exit(0);
  } }
const a = layout(normalize(JSON.parse(fs.readFileSync(def, "utf8")))); params(a);
const r0 = renderSVG(a, { theme, title: theme === "paper" ? a.title : (JSON.parse(fs.readFileSync(def, "utf8")).title_ja || a.title), az: az ? +az : undefined, el: el ? +el : undefined });
const r = theme === "illust" ? { ...r0, svg: r0.svg.replace(/<text[\s\S]*?<\/text>/g, "").replace(/<rect width="100%" height="100%" fill="none"\/>/, "") } : r0;
fs.writeFileSync(out + ".svg", r.svg);
if (theme === "patent") fs.writeFileSync(out + "_符号の説明.txt", "【符号の説明】\n" + r.legend.join("\n") + "\n");
try {
  execFileSync("python3", ["-c", "import cairosvg,sys;f=sys.argv[1];theme_illust=sys.argv[2]=='illust';(theme_illust or cairosvg.svg2pdf(url=f,write_to=f[:-4]+'.pdf'));cairosvg.svg2png(url=f,write_to=f[:-4]+'.png',output_width=2000)", out + ".svg", theme], { stdio: ["ignore", "inherit", "pipe"] });
} catch (e) {
  console.error("PNG・PDF は書けなかった（cairosvg が無い）。SVG は書いた：" + out + ".svg\n挿絵の PNG なら、3D のページから直接撮る道がある：node export.mjs " + def + " illust3d " + out);
  process.exitCode = 1;
}
console.log(out, theme, r.size.map(v => Math.round(v)).join("×"));
