// 使い方: node shot3d.js page.html out.png [W H] [前処理の式] [look]  — nn-arch の 3D ページの図だけを撮る
const {chromium}=require('playwright');(async()=>{const [page,out,W="1600",H="1000",pre="",look=""]=process.argv.slice(2);
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:2,colorScheme:'light'});
 p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text())});
 await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('three@0.160.0/')[1];r.fulfill({path:'/tmp/ai-3d/package/'+f,contentType:'text/javascript'})});
 await p.route('https://fonts.**',r=>r.abort());
 await p.goto('file://'+page);await p.waitForFunction(()=>window.__nn,null,{timeout:60000});
 await p.evaluate(()=>window.__nn.pause());
 if(look)await p.evaluate(l=>window.__nn.look(l),look);
 await p.evaluate(()=>window.__nn.t((window.__nn.ranks()*.6+.5)*1000));if(pre)await p.evaluate(pre);
 await p.addStyleTag({content:'.zbar,.drag{display:none!important}*{background:transparent!important}'});await p.waitForTimeout(3000);
 await (await p.$('#stage')).screenshot({path:out,omitBackground:true});await b.close();console.log('wrote',out)})();
