#!/usr/bin/env node
// chart_pptx_check.mjs — 編集できるグラフ（chart）を PPTX の本物のグラフに書き出せるかを、ブラウザなしで確かめる。
//   npm install --no-save pptxgenjs@4.0.1 jszip   （同梱の vendor/pptxgen.bundle.js と同じ版）
//   node chart_pptx_check.mjs [--out /tmp/charts.pptx] [定義.json …]
// 確かめること：グラフごとに chart*.xml が 1 つでき、種類（散布・棒）が合う／データの数が合う／日本語の書体（a:ea）が入る。
// 区切りの帯（range）は図形で組むので、本物のグラフは作らない。PowerPoint での見た目は pptx_check.ps1 か LibreOffice で見る。
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const here = path.dirname(fileURLToPath(import.meta.url)); const req = createRequire(path.join(process.cwd(), 'x.js'));
let PptxGenJS, JSZip; try { PptxGenJS = req('pptxgenjs'); JSZip = req('jszip'); } catch (e) { console.warn('PPTX の検査を回せなかった（pptxgenjs・jszip が無い）'); process.exit(4); }
globalThis.window = globalThis; eval(fs.readFileSync(path.join(here, 'chart.js'), 'utf8')); eval(fs.readFileSync(path.join(here, 'chart_pptx.js'), 'utf8'));
const a = process.argv.slice(2); const oi = a.indexOf('--out'); const out = oi >= 0 ? a.splice(oi, 2)[1] : '/tmp/chart_check.pptx';
const files = a.length ? a : fs.readdirSync(path.join(here, 'examples/charts')).filter(f => f.endsWith('.json')).sort().map(f => path.join(here, 'examples/charts', f));
const css = fs.readFileSync(path.join(here, 'deck.css'), 'utf8'); const vars = {}; for (const m of css.split('@media')[0].matchAll(/--([\w-]+):([^;]+);/g)) vars[m[1]] = m[2].trim();
const color = (c) => { if (!c) return null; const m = /^var\(--([\w-]+)\)$/.exec(c); if (m) c = vars[m[1]]; if (!c) return null; if (/^#[0-9a-f]{6}$/i.test(c)) return c.slice(1).toUpperCase(); if (/^#[0-9a-f]{3}$/i.test(c)) return c.slice(1).split('').map(x => x + x).join('').toUpperCase(); return null; };
const pptx = new PptxGenJS(); pptx.defineLayout({ name: 'VK', width: 1280 / 96, height: 720 / 96 }); pptx.layout = 'VK';
const fixes = []; const want = [];
for (const f of files) {
  const spec = JSON.parse(fs.readFileSync(f, 'utf8')); const slide = pptx.addSlide(); slide.background = { color: 'FFFFFF' };
  slide.addText(path.basename(f), { x: .3, y: .2, w: 8, h: .4, fontSize: 14, fontFace: 'Yu Gothic UI' });
  VK.chartPptx(pptx, slide, { spec, x: 64, y: 120, w: 1152, h: 540 }, { color, font: 'BIZ UDPGothic', fixes });
  if (spec.type !== 'range') want.push({ f: path.basename(f), type: spec.type, n: (spec.series || []).length });
}
const buf = await pptx.write({ outputType: 'nodebuffer' }); const zip = await JSZip.loadAsync(buf);
await VK.chartPptxFix(zip, fixes);
const outBuf = await zip.generateAsync({ type: 'nodebuffer' }); fs.writeFileSync(out, outBuf);
const z2 = await JSZip.loadAsync(outBuf); const charts = Object.keys(z2.files).filter(n => /^ppt\/charts\/chart\d+\.xml$/.test(n)).sort((p, q) => +p.match(/(\d+)\.xml/)[1] - +q.match(/(\d+)\.xml/)[1]);
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  NG  ') + m); if (!c) bad++; };
ok(charts.length === want.length, `本物のグラフの数 ${charts.length}（期待 ${want.length}）`);
for (let i = 0; i < Math.min(charts.length, want.length); i++) {
  const x = await z2.file(charts[i]).async('string'); const w = want[i];
  const kind = /<c:scatterChart>/.test(x) ? 'scatter' : /<c:barChart>/.test(x) ? 'bar' : '?';
  ok(kind === ((w.type === 'line' || w.type === 'scatter') ? 'scatter' : 'bar'), `${w.f}：種類 ${kind}`);
  ok((x.match(/<c:ser>/g) || []).length === w.n, `${w.f}：系列 ${(x.match(/<c:ser>/g) || []).length}（期待 ${w.n}）`);
  ok(/<a:ea typeface="BIZ UDPGothic"/.test(x), `${w.f}：日本語の書体（a:ea）が選んだ書体`);
}
console.log(`${out}：${bad ? '合わない所 ' + bad + ' 件' : 'すべて合う'}`); process.exit(bad ? 1 : 0);
