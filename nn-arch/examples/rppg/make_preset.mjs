// rPPG の推論ネットワークの定義（presets/rppg_stmap.json）を、実際の入力・各層の出力・推論結果つきで書き出す
import * as P from "./rppg.mjs"; import fs from "fs"; import path from "path";
// node make_preset.mjs [g]：g を付けると緑だけ（1ch）版（weights_1ch.json → presets/rppg_stmap_1ch.json）
const G1 = process.argv[2] === "g", H = path.dirname(new URL(import.meta.url).pathname), net = JSON.parse(fs.readFileSync(path.join(H, G1 ? "weights_1ch.json" : "weights.json")));
const s = P.simulate({ seconds: 20, hr: 78, motion: .5, light: .4, noise: .4, seed: 11 }), M = P.stmap(s), f = P.forward(net, M, s.n), y = P.target(s);
const T0 = 150, T = 256, DS = 4, R = P.ROIS.length, r2 = v => Math.round(v * 100) / 100;
const cut = (arr, ds = DS) => { const o = []; for (let j = T0; j < T0 + T; j += ds) { let q = 0; for (let k = 0; k < ds; k++) q += arr[j + k]; o.push(r2(q / ds)) } return o };
const row = (d, n, w, h, c) => d.slice(((c * h) + n) * w, ((c * h) + n + 1) * w);
const chans = (G1 ? [1] : [0, 1, 2]).map(c => ({ name: P.CH[c], rows: [...Array(R)].map((_, k) => cut(row(M, k, s.n, R, c))) }));
// 各層の出力：いちばんよく動くチャネルを 1 つ選んで面に貼る
const act = a => { let best = 0, bv = -1; for (let c = 0; c < a.c; c++) { let q = 0, m = 0; const n = a.h * a.w; for (let i = 0; i < n; i++) { const v = a.d[c * n + i]; m += v; q += v * v } const v = q / n - (m / n) ** 2; if (v > bv) { bv = v; best = c } }
  return { kind: "heatmap", relu: true, signed: false, values: [...Array(a.h)].map((_, i) => cut(row(a.d, i, a.w, a.h, best))) } };
const def = { name: G1 ? "RppgSTMapNet1ch" : "RppgSTMapNet", title: G1 ? "rPPG from a green-only spatio-temporal map" : "rPPG from a spatio-temporal map", title_ja: G1 ? "顔の時空間マップ（緑だけ）から脈波を推論する" : "顔の時空間マップから脈波を推論する",
  note: "学習：合成データ 2000 本（20 秒ずつ）。重みは examples/rppg/" + (G1 ? "weights_1ch.json" : "weights.json"),
  layers: [
    { id: "in", type: "Input", shape: [R, T, G1 ? 1 : 3], label: "STMap", label_ja: G1 ? "時空間マップ（緑）" : "時空間マップ", data: { kind: "heatmap", channels: chans, caption_ja: G1 ? "7 つの ROI の ΔI/I（緑 × 256 フレーム）" : "7 つの ROI の ΔI/I（RGB × 256 フレーム）", caption: G1 ? "ΔI/I of 7 ROIs (green × 256 frames)" : "ΔI/I of 7 ROIs (RGB × 256 frames)" } },
    { id: "t1", type: "Conv", shape: [R, T, 16], kernel: [1, 7], label: "Temporal conv 1", label_ja: "時間の畳み込み 1", data: act(f.acts[1]) },
    { id: "t2", type: "Conv", shape: [R, T, 16], kernel: [1, 7], label: "Temporal conv 2", label_ja: "時間の畳み込み 2", data: act(f.acts[2]) },
    { id: "fu", type: "Conv", shape: [1, T, 16], kernel: [R, 1], label: "ROI fusion", label_ja: "ROI をまとめる", data: act(f.acts[3]) },
    { id: "t3", type: "Conv", shape: [1, T, 16], kernel: [1, 7], label: "Dilated conv", label_ja: "時間の畳み込み（間引き 2）", data: act(f.acts[4]) },
    { id: "out", type: "Output", shape: [1, T, 1], params: 17, label: "BVP", label_ja: "脈波", data: { kind: "wave", values: cut(f.y, 1), ref: cut(y, 1), caption_ja: "推論した脈波（点線は正解）", caption: "Predicted BVP (dashed: reference)" } }] };
fs.writeFileSync(path.join(H, "../../presets/" + (G1 ? "rppg_stmap_1ch.json" : "rppg_stmap.json")), JSON.stringify(def)); console.log("r", P.pearson(f.y, y).toFixed(3));
