#!/usr/bin/env node
// スライドの検査：各スライドを描いて、文字のはみ出し（最小 16px でも入らない）・舞台の外へのはみ出し・
// 安全域の外・空のプレースホルダーを数え、1 枚ずつ撮影する。
// 豊かさ（rich-defaults.md）：表紙の次の scene（入口）・3D や動く図の embed と poster・段階表示・ページの切り替えの動きを数え、足りなければ指摘する。
//   front matter の plain（減らした理由）があれば、豊かさの指摘は問題に数えない。
// 使い方: node check.mjs page.html [--out 撮影の置き場所] [--dark]
import { createRequire } from 'module';import path from 'path';import fs from 'fs';import http from 'http';
const require=createRequire(import.meta.url);import {lintTexts,itemsFromDeck} from '../textlint.mjs';const {chromium}=require('playwright');
const a=process.argv.slice(2);const file=path.resolve(a[0]);const out=a.includes('--out')?a[a.indexOf('--out')+1]:path.join(path.dirname(file),'check');const dark=a.includes('--dark');
fs.mkdirSync(out,{recursive:true});
const root=path.dirname(file);
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(d)})}).listen(0);
const port=srv.address().port;
let html=fs.readFileSync(file,'utf8');const tmp=path.join(root,'.check.html');
if(!/^<!doctype/i.test(html))html='<!doctype html><html lang="ja"><head><meta charset="utf-8"></head><body>'+html+'</body></html>';fs.writeFileSync(tmp,html);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720},colorScheme:dark?'dark':'light'});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(`http://localhost:${port}/.check.html`);await p.waitForTimeout(800);
const n=await p.evaluate(()=>VK.app.deck.slides.length);let issues=0;const rich={scene:[],embed:0,poster:0,step:0,figs:0};
for(let i=0;i<n;i++){
 const r=await p.evaluate(i=>{const D=VK.app.deck,s=D.slides[i];let box=document.getElementById('vk-chk');if(!box){box=document.createElement('div');box.id='vk-chk';box.style.cssText='position:fixed;left:0;top:0;z-index:99';document.body.append(box)}
  const el=VK.renderSlide(s,D,{mode:'show',page:i+1});box.replaceChildren(el);const over=VK.fit(el);
  const out=[],unsafe=[];s.els.forEach(e=>{const x2=e.x+e.w,y2=e.y+e.h;if(e.x<-1||e.y<-1||x2>VK.W+1||y2>VK.H+1)out.push(e.id);else if(e.x<VK.SAFE.x-1||e.y<VK.SAFE.y-1||x2>VK.W-VK.SAFE.x+1||y2>VK.H-VK.SAFE.y+1)unsafe.push(e.id)});
  const empty=s.els.filter(e=>e.type==='ph'||(e.type==='box'&&e.ph&&!e.text)).map(e=>e.ph);
  const name=(s.els.find(e=>e.ph==='title')||{}).text||'';
  const units=(VK.units?VK.units(el,s):[]).length,emb=s.els.filter(e=>e.type==='embed'),figs=s.els.filter(e=>['fig','image','embed'].includes(e.type)).length;
  return {name:name.replace(/\n/g,' '),over:over.length,out:out.length,unsafe:unsafe.length,empty,layout:s.layout||'',units,emb:emb.length,poster:emb.filter(e=>e.poster).length,figs};
 },i);
 await p.screenshot({path:path.join(out,`slide-${String(i+1).padStart(2,'0')}.png`),clip:{x:0,y:0,width:1280,height:720}});
 const bad=r.over+r.out+r.empty.length;issues+=bad;
 if(/^p-scene/.test(r.layout))rich.scene.push(i+1);rich.embed+=r.emb;rich.poster+=r.poster;if(r.units>0)rich.step++;if(r.figs)rich.figs++;
 console.log(`${i+1}. ${r.name.slice(0,30)}  ${bad?'要確認':'問題なし'}${r.over?`  文字が入りきらない ${r.over}`:''}${r.out?`  舞台の外 ${r.out}`:''}${r.unsafe?`  安全域の外 ${r.unsafe}（意図なら可）`:''}${r.empty.length?`  空の枠 ${r.empty.join('・')}`:''}`);
}
/* 豊かさ（rich-defaults.md）：入口・3D と動く図・poster・段階表示・ページの切り替え */
{const D=await p.evaluate(()=>({transition:VK.app.deck.transition||'fade',plain:VK.app.deck.plain||''}));const notes=[];
 if(!rich.scene.length)notes.push('入口の図（scene）が無い。表紙の次に 3D か模型の scene を置く');else if(rich.scene[0]>3)notes.push(`入口の図（scene）が ${rich.scene[0]} 枚目と遅い。表紙の次に置く`);
 if(!rich.embed)notes.push('3D・動く図（embed）が 0 枚。入口や仕組みの枚に回せる 3D・操作できるグラフを embed で置く');
 if(rich.embed>rich.poster)notes.push(`embed ${rich.embed} 個のうち poster が無いもの ${rich.embed-rich.poster} 個（PDF と一覧で空になる。make.py の poster で撮る）`);
 if(rich.figs>=3&&rich.step===0)notes.push('段階表示（step）の枚が 0。図の枚は主張の順に 1 段ずつ出す');
 if(D.transition==='none'&&!D.plain)notes.push('ページの切り替えの動きを外している（transition: none）。外す理由を front matter の plain に書く');
 console.log(`豊かさ：入口 ${rich.scene.length?rich.scene.join('・')+' 枚目':'なし'} ・ embed ${rich.embed}（poster ${rich.poster}）・ 段階表示 ${rich.step}/${rich.figs} 枚 ・ 切り替え ${D.transition}${D.plain?`（減らした理由：${D.plain}）`:''}`);
 notes.forEach(m=>console.log('  [豊かさ] '+m));if(!D.plain)issues+=notes.length;}
/* 文章の検査（textlint）：結論の表題・文字量・略語の初出・強い言葉。止めずに知らせる */
const deckJson=await p.evaluate(()=>JSON.parse(JSON.stringify(VK.app.deck,(k,v)=>k==='assets'?undefined:v)));
const tl=lintTexts(itemsFromDeck(deckJson),{slides:true});tl.forEach(x=>console.log(`  [${x.rule}] ${x.where}：${x.msg}`));console.log(tl.length?`文章の指摘 ${tl.length} 件（意図どおりなら残してよい）`:'文章の指摘 なし');
/* 編集画面も開いて、誤りと横のはみ出しを見る */
await p.evaluate(()=>{const c=document.getElementById('vk-chk');c&&c.remove();VK.app.edit()});await p.waitForTimeout(500);
const ed=await p.evaluate(()=>({h:document.documentElement.scrollWidth>innerWidth+1,ok:!!document.querySelector('.vk-ed .vk-canvas .vk-s')}));
if(!ed.ok){errs.push('編集画面が開かない')}if(ed.h)errs.push('編集画面が横にはみ出す');
await p.screenshot({path:path.join(out,'editor.png')});
console.log(errs.length?'スクリプトの誤り: '+errs.join(' / '):'スクリプトの誤り なし');
console.log(`撮影: ${out}`);
await b.close();srv.close();fs.unlinkSync(tmp);process.exit(issues||errs.length?1:0);
