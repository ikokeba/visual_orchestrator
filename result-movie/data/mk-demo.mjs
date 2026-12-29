// 記録の取り方の見本（合成データ）：真の値 0 の量を、雑音つきで n 回測って平均する。実験 → 計算し直し → 照合 → 記録
import { writeFileSync } from "node:fs";
const rng = (a) => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // 種つきの乱数。Math.random は使わない
const run = (seed, n) => { const r = rng(seed), xs = Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())); return { seed, n, xs, est: xs.reduce((p, q) => p + q, 0) / n }; };
const SEED = 100, N = 200, ns = [5, 10, 20, 40], first = ns.map((n) => Array.from({ length: N }, (_, i) => run(SEED + i, n).est)); // もとの実験（本番では、前に残したファイルから読む）
const med = (a) => [...a].sort((p, q) => p - q)[a.length >> 1], m = med(first[0].map(Math.abs)), k = first[0].map((e, i) => [Math.abs(Math.abs(e) - m), i]).sort((a, b) => a[0] - b[0])[0][1]; // 例は |誤差| が中央値に最も近い種
const A = run(SEED + k, 5), B = run(SEED + k, 20);
writeFileSync(new URL("demo.json", import.meta.url), JSON.stringify({ _source: `mk-demo.mjs、種 ${SEED}〜${SEED + N - 1}（合成データ）`, _check: [{ what: `種 ${A.seed} の 5 回の平均`, want: first[0][k], got: A.est, tol: 1e-12 }, { what: `種 ${B.seed} の 20 回の平均`, want: first[2][k], got: B.est, tol: 1e-12 }], ns, A, B, est: first }));
