const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const cfg=JSON.parse(process.argv[2]||'[[1440,1000,"light","pc"]]');
for(const [w,h,cs,n,act] of cfg){const p=await b.newPage({viewport:{width:w,height:h},colorScheme:cs});
p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/TUNNEL|fonts/.test(m.text()))console.log(m.type(),m.text().slice(0,200))});
await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('three@0.160.0/')[1];r.fulfill({path:(process.env.THREE_DIR||'node_modules/three')+'/'+f,contentType:'text/javascript'})});
await p.route('https://fonts.**',r=>r.abort());
await p.goto('http://127.0.0.1:8766/test.html');await p.waitForFunction(()=>window.__msptt,null,{timeout:120000});await p.evaluate(()=>{__msptt.pause()});
if(act)await p.evaluate(act);await p.waitForTimeout(1500);
console.log(n,await p.evaluate(()=>[document.documentElement.scrollWidth,document.getElementById('vPat').textContent,document.getElementById('vPtt').textContent,document.getElementById('vEar').textContent]));
await p.screenshot({path:'shot-'+n+'.png',fullPage:true});await p.close()}await b.close()})()
