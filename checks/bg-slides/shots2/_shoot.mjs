import { createRequire } from "node:module"; import http from "node:http"; import {readFile,writeFileSync} from "node:fs"; import {join,resolve} from "node:path";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const root=resolve(process.argv[2]);
const srv=http.createServer((q,r)=>readFile(join(root,decodeURIComponent(q.url.split("?")[0])),(e,d)=>{if(e){r.writeHead(404);return r.end();}const u=q.url.split("?")[0];r.writeHead(200,{"content-type":u.endsWith(".html")?"text/html; charset=utf-8":/\.m?js$/.test(u)?"text/javascript":u.endsWith(".json")?"application/json":"application/octet-stream"});r.end(d);}));
await new Promise(r=>srv.listen(0,r));
const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
const jobs=[["figs/body/organs.html","3d-organs"],["figs/body/effects.html","3d-effects"],["figs/body/sites.html","3d-sites"],["figs/plots/a1c.html","plot-a1c"],["figs/plots/iso.html","plot-iso"],["figs/plots/lag.html","plot-lag"]];
const out={};
for(const [f,n] of jobs){const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[],fails=[];p.on("pageerror",e=>errs.push(e.message));p.on("requestfailed",r=>fails.push(r.url().slice(0,90)));p.on("console",m=>{if(m.type()==="error")errs.push("console: "+m.text().slice(0,120))});
 await p.goto(`http://localhost:${srv.address().port}/${f}`);await p.waitForTimeout(9000);
 const info=await p.evaluate(()=>({ready:window.__ready,loading:[...document.querySelectorAll("*")].filter(e=>/読み込み中|loading/i.test(e.textContent)&&e.children.length===0&&e.offsetParent).map(e=>e.textContent.trim().slice(0,30)),canvas:document.querySelectorAll("canvas").length}));
 await p.screenshot({path:`shots2/${n}.png`});out[n]={...info,errs,fails};await p.close();}
console.log(JSON.stringify(out,null,1));await b.close();srv.close();
