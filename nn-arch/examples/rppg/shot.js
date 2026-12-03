const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const cfg=JSON.parse(process.argv[2]);
for(const [w,h,cs,n,act] of cfg){const p=await b.newPage({viewport:{width:w,height:h},colorScheme:cs});
p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_FAILED/.test(m.text()))console.log('ERR',m.text().slice(0,200))});
await p.route('https://fonts.**',r=>r.abort());await p.route('https://cdnjs.**',r=>r.abort());await p.goto('http://127.0.0.1:8772/test.html');await p.waitForFunction(()=>window.__rp,null,{timeout:30000});
await p.evaluate(()=>__rp.pause());if(act)await p.evaluate(act);await p.waitForTimeout(800);
console.log(n,await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]));
await p.screenshot({path:'/tmp/claude-0/rp-'+n+'.png',fullPage:true});await p.close()}await b.close()})();
