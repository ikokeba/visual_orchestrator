// 学習用のデータを書き出す：node dump.mjs <本数> <出力> <seed0>
import { simulate, stmap, target, ROIS } from "./rppg.mjs"; import fs from "fs";
const [N, out, s0] = [+process.argv[2], process.argv[3], +(process.argv[4] || 1000)]; const sec = 20, n = sec * 30, R = ROIS.length;
const X = new Float32Array(N * 3 * R * n), Y = new Float32Array(N * n), M = new Float32Array(N * 4);
for (let i = 0; i < N; i++) { const r = (k) => { const x = Math.sin((s0 + i) * 9301 + k * 49297) * 233280; return x - Math.floor(x) };
  const p = { seconds: sec, hr: 45 + 105 * r(1), motion: Math.min(1, 1.2 * r(2) ** .8), light: r(3), noise: .1 + .9 * r(4), seed: s0 + i };
  const s = simulate(p); X.set(stmap(s), i * 3 * R * n); Y.set(target(s), i * n); M.set([p.hr, p.motion, p.light, p.noise], i * 4) }
fs.writeFileSync(out + "_X.bin", Buffer.from(X.buffer)); fs.writeFileSync(out + "_Y.bin", Buffer.from(Y.buffer)); fs.writeFileSync(out + "_M.bin", Buffer.from(M.buffer)); console.log("wrote", N, n, R);
