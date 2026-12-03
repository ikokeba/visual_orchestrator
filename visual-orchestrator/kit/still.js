// ページの場面を高解像度の静止画にする（2 倍の解像度）。使い方：node still.js <URL> <前処理の式> <出力.png> [幅 高さ 配色]
const {chromium}=require('playwright');(async()=>{const [url,pre,out,W="1600",H="1000",cs="dark"]=process.argv.slice(2);
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:2,colorScheme:cs});
  await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('three@0.160.0/')[1];r.fulfill({path:(process.env.THREE_DIR||'node_modules/three/')+'/'+f,contentType:'text/javascript'})});
  await p.route('https://fonts.**',r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.__micro||window.__msptt||window.__nn||window.__wk||window.__rp,null,{timeout:60000});
  await p.evaluate(()=>{(window.__micro||window.__msptt||window.__nn||window.__wk||window.__rp).pause()});await p.evaluate(pre);await p.addStyleTag({content:'.zbar,.drag{display:none!important}'});await p.waitForTimeout(2500);
  await (await p.$('#stage')).screenshot({path:out});await b.close();console.log('wrote',out)})();
