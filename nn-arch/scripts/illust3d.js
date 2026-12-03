// 3D のページから、背景透明・文字なし・高解像度の挿絵（PNG）を直接撮る。cairosvg は要らない。
// 使い方：node illust3d.js <定義.json か ページの index.html> <出力.png> [--width 2400] [--viewport 2400x1500] [--dpr 2] [--pre "式"] [--at ms] [--keep ページの置き場]
//   定義.json を渡すと、build_page.py --illust でページを作ってから撮る。
// three.js はネットを使わず、ローカルの three@0.160.0 を使う：
//   mkdir -p /tmp/nn-3d && cd /tmp/nn-3d && npm pack three@0.160.0 && tar xzf three-0.160.0.tgz   （./package ができる）
//   THREE_DIR=/tmp/nn-3d/package node illust3d.js ...        （playwright が見つからないときは NODE_PATH を playwright の node_modules に）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
(async () => {
  const a = process.argv.slice(2), pos = [], o = {}; for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) { o[a[i].slice(2)] = a[++i] } else pos.push(a[i]) }
  const [src, out] = pos; if (!src || !out) { console.error('使い方: node illust3d.js <定義.json|index.html> <出力.png> [--width 2400] [--viewport WxH] [--dpr 2] [--pre 式] [--at ms]'); process.exit(2) }
  let page = path.resolve(src);
  if (src.endsWith('.json')) { const d = o.keep ? path.resolve(o.keep) : fs.mkdtempSync(path.join(os.tmpdir(), 'nn-illust-')); execFileSync('python3', [path.join(__dirname, 'build_page.py'), '--def', path.resolve(src), '--out', d, '--illust'], { stdio: 'inherit' }); page = path.join(d, 'index.html') }
  const [W, H] = (o.viewport || '2400x1500').split('x').map(Number), three = process.env.THREE_DIR || path.join(process.cwd(), 'package');
  if (!fs.existsSync(path.join(three, 'build/three.module.js'))) { console.error('three.js が無い：THREE_DIR=<three の package フォルダ>（npm pack three@0.160.0 → tar xzf）'); process.exit(3) }
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(o.dpr || 2), colorScheme: 'light' });
  p.on('console', m => { if (m.type() === 'error' && !/fonts|Failed to load resource/.test(m.text())) console.log('ERR', m.text().slice(0, 200)) }); p.on('pageerror', e => console.log('PE', e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', r => { const f = r.request().url().split('three@0.160.0/')[1]; r.fulfill({ path: path.join(three, f), contentType: 'text/javascript' }) });
  await p.route('https://fonts.**', r => r.abort());
  await p.goto('file://' + page + '?illust=1'); await p.waitForFunction(() => window.__nn, null, { timeout: 60000 });
  await p.evaluate(() => window.__nn.pause()); if (o.pre) await p.evaluate(o.pre);
  await p.waitForTimeout(3000);   // 面や入出力の画像の読み込みを待つ
  const r = await p.evaluate(([w, at]) => window.__nn.snapshot(w, .02, at === undefined ? undefined : +at), [+(o.width || 2400), o.at]);
  fs.writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64')); await b.close(); console.log('wrote', out, r.w + '×' + r.h, '(元の幅', r.srcW + ')');
})();
