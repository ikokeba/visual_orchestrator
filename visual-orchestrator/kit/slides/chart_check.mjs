#!/usr/bin/env node
// chart_check.mjs — 編集できるグラフ（chart.js）の自己検査。examples/charts の定義を、いくつかの大きさと見た目で描き、
// 定義の検査（VK.chart.check）・NaN・枠の外に出た文字が無いことを確かめる。ブラウザは要らない。
//   node chart_check.mjs [定義.json …]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis; eval(fs.readFileSync(path.join(here, 'chart.js'), 'utf8'));
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(here, 'examples/charts')).filter(f => f.endsWith('.json')).map(f => path.join(here, 'examples/charts', f));
let bad = 0, n = 0;
for (const f of files) {
  const s = JSON.parse(fs.readFileSync(f, 'utf8'));
  const issues = VK.chart.check(s); if (issues.length) { bad++; console.log('止める:', path.basename(f), issues.join(' / ')); }
  for (const [w, h] of [[680, 484], [1152, 440], [420, 300]]) for (const look of ['calm', 'rich', 'broadcast']) {
    n++; const svg = VK.chart.render({ ...s, look }, w, h, { id: 't' });
    if (/NaN|undefined|Infinity/.test(svg)) { bad++; console.log('止める:', path.basename(f), w + 'x' + h, look, '数の無い所（NaN など）'); continue; }
    const xs = [...svg.matchAll(/<text x="(-?[\d.]+)" y="(-?[\d.]+)"/g)].map(m => [+m[1], +m[2]]);
    const out = xs.filter(([x, y]) => x < -2 || y < -2 || x > w + 2 || y > h + 2);
    if (out.length) { bad++; console.log('止める:', path.basename(f), w + 'x' + h, look, `文字が枠の外（${out.length} 個）`); }
    const fsz = [...svg.matchAll(/font-size="([\d.]+)"/g)].map(m => +m[1]); if (Math.min(...fsz) < 12) { bad++; console.log('止める:', path.basename(f), w + 'x' + h, `文字が小さすぎる（${Math.min(...fsz)}px）`); }
  }
}
console.log(`グラフの検査：定義 ${files.length} 件・描画 ${n} 通り・止める ${bad} 件`); process.exit(bad ? 1 : 0);
