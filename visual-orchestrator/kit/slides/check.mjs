#!/usr/bin/env node
// スライドの検査：各スライドを描いて、文字のはみ出し（最小 16px でも入らない）・舞台の外へのはみ出し・
// 安全域の外・空のプレースホルダーを数え、1 枚ずつ撮影する。
// 豊かさ（rich-defaults.md）：表紙の次の核の図・embed の poster・段階表示・ページの切り替えの動きを数え、足りなければ指摘する（embed の数は参考に出すだけ）。
//   front matter の plain（減らした理由）があれば、豊かさの指摘は問題に数えない。
// ブラウザが無い環境では open_page.mjs が代役（nobrowser.mjs）で開く。撮影・はみ出し・空の枠・無い図・文章・豊かさは同じように確かめ、編集画面は開くかだけを見る。
// 使い方: node check.mjs page.html [--out 撮影の置き場所] [--dark]
import path from 'path';import fs from 'fs';import http from 'http';
import {lintTexts,itemsFromDeck} from '../textlint.mjs';import {browser,stand} from './open_page.mjs';
const a=process.argv.slice(2);const file=path.resolve(a[0]);const out=a.includes('--out')?a[a.indexOf('--out')+1]:path.join(path.dirname(file),'check');const dark=a.includes('--dark');
fs.mkdirSync(out,{recursive:true});
const root=path.dirname(file);
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(d)})}).listen(0);
const port=srv.address().port;
let html=fs.readFileSync(file,'utf8');const tmp=path.join(root,`.check-${process.pid}.html`);
if(!/^<!doctype/i.test(html))html='<!doctype html><html lang="ja"><head><meta charset="utf-8"></head><body>'+html+'</body></html>';fs.writeFileSync(tmp,html);
const {b,why}=await browser();const errs=[];const p=b?await b.newPage({viewport:{width:1280,height:720},colorScheme:dark?'dark':'light'}):await stand(file,{dark},why);
if(b){p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/${path.basename(tmp)}`);await p.waitForTimeout(800)}else errs.push(...p.errors);
const shoot=(name,clip)=>b?p.screenshot({path:path.join(out,name),...(clip?{clip:{x:0,y:0,width:1280,height:720}}:{})}):p.shot('#vk-chk .vk-s',path.join(out,name));
const n=await p.evaluate(()=>VK.app.deck.slides.length);let issues=0;const rich={core:[],embed:0,poster:0,step:0,figs:0};
for(let i=0;i<n;i++){
 const r=await p.evaluate(i=>{const D=VK.app.deck,s=D.slides[i];let box=document.getElementById('vk-chk');if(!box){box=document.createElement('div');box.id='vk-chk';box.style.cssText='position:fixed;left:0;top:0;z-index:99';document.body.append(box)}
  const el=VK.renderSlide(s,D,{mode:'show',page:i+1});box.replaceChildren(el);const over=VK.fit(el);
  const out=[],unsafe=[];s.els.forEach(e=>{const x2=e.x+e.w,y2=e.y+e.h;if(e.x<-1||e.y<-1||x2>VK.W+1||y2>VK.H+1)out.push(e.id);else if(e.x<VK.SAFE.x-1||e.y<VK.SAFE.y-1||x2>VK.W-VK.SAFE.x+1||y2>VK.H-VK.SAFE.y+1)unsafe.push(e.id)});
  const empty=s.els.filter(e=>e.type==='ph'||(e.type==='box'&&e.ph&&!e.text)).map(e=>e.ph);
  const miss=[...el.querySelectorAll('.phbox')].map(x=>x.textContent.trim()).filter(t=>/がありません|描けません/.test(t));
  const name=(s.els.find(e=>e.ph==='title')||{}).text||'';
  const units=(VK.units?VK.units(el,s):[]).length,emb=s.els.filter(e=>e.type==='embed'),figs=s.els.filter(e=>['fig','image','embed','chart'].includes(e.type)).length;
  return {core:!!s.core,name:name.replace(/\n/g,' '),over:over.length,out:out.length,unsafe:unsafe.length,empty,layout:s.layout||'',units,emb:emb.length,poster:emb.filter(e=>e.poster).length,figs,miss};
 },i);
 await shoot(`slide-${String(i+1).padStart(2,'0')}.png`,true);
 if(!b)p.orphans('#vk-chk .vk-s').forEach(t=>console.log(`  [折り返し] ${i+1} 枚目：最後の行が 1〜2 字だけ「${t}」。言葉を縮めるか、枠を広げる`));
 const bad=r.over+r.out+r.empty.length+r.miss.length;issues+=bad;
 if(r.core)rich.core.push(i+1);rich.embed+=r.emb;rich.poster+=r.poster;if(r.units>0)rich.step++;if(r.figs)rich.figs++;
 console.log(`${i+1}. ${r.name.slice(0,30)}  ${bad?'要確認':'問題なし'}${r.over?`  文字が入りきらない ${r.over}`:''}${r.out?`  舞台の外 ${r.out}`:''}${r.unsafe?`  安全域の外 ${r.unsafe}（意図なら可）`:''}${r.empty.length?`  空の枠 ${r.empty.join('・')}`:''}${r.miss.length?`  代わりの文字 ${r.miss.length}（${[...new Set(r.miss)].join('・')}。図の定義の js を --figs で渡す）`:''}`);
}
/* 豊かさ（rich-defaults.md）：入口・3D と動く図・poster・段階表示・ページの切り替え */
{const D=await p.evaluate(()=>({transition:VK.app.deck.transition||'fade',plain:VK.app.deck.plain||''}));const notes=[];
 if(!rich.core.length)notes.push('核の図が無い。全体像の 1 枚を表紙の次に置き、<!-- core --> を付ける');else if(rich.core[0]>3)notes.push(`核の図が ${rich.core[0]} 枚目と遅い。表紙の次に置く`);
 if(rich.embed>rich.poster)notes.push(`embed ${rich.embed} 個のうち poster が無いもの ${rich.embed-rich.poster} 個（PDF と一覧で空になる。make.py の poster で撮る）`);
 if(rich.figs>=3&&rich.step===0)notes.push('段階表示（step）の枚が 0。図の枚は主張の順に 1 段ずつ出す');
 if(D.transition==='none'&&!D.plain)notes.push('ページの切り替えの動きを外している（transition: none）。外す理由を front matter の plain に書く');
 console.log(`豊かさ：核の図 ${rich.core.length?rich.core.join('・')+' 枚目':'なし'} ・ embed ${rich.embed}（poster ${rich.poster}）・ 段階表示 ${rich.step}/${rich.figs} 枚 ・ 切り替え ${D.transition}${D.plain?`（減らした理由：${D.plain}）`:''}`);
 notes.forEach(m=>console.log('  [豊かさ] '+m));if(!D.plain)issues+=notes.length;
 if(!rich.embed)console.log('  [参考] 3D・動く図（embed）は 0 個。物のある題材で、3D の方が伝わる枚があるときだけ置く（parts/AVOID.md の 1）');}
/* 核の図を見本と並べる（samples/core の 4 枚の横に、核の図の枚の撮影を置いた 1 枚の HTML）。見比べて、見本との差を 3 つ報告に書く */
if(rich.core.length){const SD=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../../samples/core');
 const smp=fs.existsSync(SD)?fs.readdirSync(SD).filter(f=>/\.(jpe?g|png)$/i.test(f)).sort():[];
 const mine=rich.core.map(k=>`slide-${String(k).padStart(2,'0')}.png`);
 const cell=(src,cap)=>`<figure><img src="${src}"><figcaption>${cap}</figcaption></figure>`;
 fs.writeFileSync(path.join(out,'core_compare.html'),`<!doctype html><html lang="ja"><meta charset="utf-8"><title>核の図と見本</title><style>body{font-family:sans-serif;margin:16px}figure{display:inline-block;vertical-align:top;margin:0 12px 16px 0;width:640px}img{width:100%;border:1px solid #ccc}h2{font-size:16px}</style><h2>作った核の図</h2>${mine.map(f=>cell(f,f)).join('')}<h2>見本（samples/core）</h2>${smp.map(f=>cell('file://'+path.join(SD,f),f)).join('')}</html>`);
 console.log(`核の図を見本と並べた：${path.join(out,'core_compare.html')}（開いて見比べ、見本との差を 3 つ報告に書く${smp.length?'':'。見本の画像が見つからない'}）`);}
/* 文章の検査（textlint）：結論の表題・文字量・略語の初出・強い言葉は知らせるだけ。文体の混ざりは問題に数える */
const deckJson=await p.evaluate(()=>JSON.parse(JSON.stringify(VK.app.deck,(k,v)=>k==='assets'?undefined:v)));
const tl=lintTexts(itemsFromDeck(deckJson),{slides:true,style:deckJson.style||''});tl.forEach(x=>console.log(`  [${x.rule}] ${x.where}：${x.msg}`));console.log(tl.length?`文章の指摘 ${tl.length} 件（文体の混ざりは直す。ほかは意図どおりなら残してよい）`:'文章の指摘 なし');
if(!process.argv.includes('--no-style'))issues+=tl.filter(x=>x.rule==='文体').length;   // make.py は 2c で文体を数えるので --no-style を付けて二重に数えない
/* 編集画面も開いて、誤りと横のはみ出しを見る */
await p.evaluate(()=>{const c=document.getElementById('vk-chk');c&&c.remove();VK.app.edit()});if(b)await p.waitForTimeout(500);
const ed=await p.evaluate(()=>({h:document.documentElement.scrollWidth>innerWidth+1,ok:!!document.querySelector('.vk-ed .vk-canvas .vk-s')}));
if(!ed.ok){errs.push('編集画面が開かない')}if(b&&ed.h)errs.push('編集画面が横にはみ出す');
if(b)await shoot('editor.png');else{p.notes().forEach(m=>console.log('  [参考] '+m));console.log('ブラウザなしの検査：編集画面は開くことだけ確かめた。見え方・3D・動きは、仕上げの前に実物のブラウザで 1 回見る')}
console.log(errs.length?'スクリプトの誤り: '+errs.join(' / '):'スクリプトの誤り なし');
console.log(`撮影: ${out}`);
await (b||p).close();srv.close();fs.unlinkSync(tmp);process.exit(issues||errs.length?1:0);
