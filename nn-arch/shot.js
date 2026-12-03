const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const cfg=JSON.parse(process.argv[2]);
for(const [w,h,cs,n,act] of cfg){const p=await b.newPage({viewport:{width:w,height:h},colorScheme:cs});
p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts/.test(m.text()))console.log('ERR',m.text().slice(0,200))});
await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('three@0.160.0/')[1];r.fulfill({path:'/home/claude/bio-trial/node_modules/three/'+f,contentType:'text/javascript'})});
await p.route('https://fonts.**',r=>r.abort());await p.goto('http://127.0.0.1:8771/test.html');await p.waitForFunction(()=>window.__nn,null,{timeout:30000});
await p.evaluate(()=>__nn.pause());if(act)await p.evaluate(act);await p.waitForTimeout(1500);
console.log(n,await p.evaluate(()=>[document.documentElement.scrollWidth,__nn.total()]));
await p.screenshot({path:'shot-'+n+'.png',fullPage:true});await p.close()}await b.close()})();
