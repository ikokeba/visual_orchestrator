/* kit/slides editor.js — PowerPoint 型の編集。キーは PowerPoint に合わせる。
   Alt＝吸着の一時解除／Ctrl＝中心から拡大・ドラッグで複製／Shift＝比率固定・15°刻み・縦横だけに移動。
   変更はすべて change()／begin()→commit() を通し、ドラッグ 1 回を取り消しの 1 手にまとめる。 */
(function(){
'use strict';
const VK=window.VK;const {W,H,SAFE,SIZES,SIZE_NAMES,COLORS,COLOR_NAMES,MIN_FONT}=VK;const $=VK.$,$$=VK.$$,el=VK.h,esc=VK.esc,uid=VK.uid;
const isMac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
const CTRL=isMac?'⌘':'Ctrl';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rad=d=>d*Math.PI/180;
const TYPE_NAMES={box:'文字・図形',link:'結ぶ線',line:'線',image:'画像',fig:'図',embed:'3D・動く図',table:'表',ph:'図の枠'};

VK.Editor=function(app){
 const E={};const D=()=>app.deck;
 let cur=0,sel=[],inner=null,cpart=null,editing=null,hist=[],redo=[],tx=null,clip=null,snapOn=true,showSafe=true,scale=1,lastNudge=0,announce='';
 /* ── 画面 ── */
 const root=el('div','vk-ed');root.setAttribute('aria-label','スライドの編集');
 const tb=el('div','vk-tb');tb.setAttribute('role','toolbar');tb.setAttribute('aria-label','編集の道具');
 const strip=el('div','vk-strip');strip.setAttribute('aria-label','スライドの一覧');
 const center=el('div','vk-center');const sw=el('div','vk-sw');
 const canvas=el('div','vk-canvas');canvas.setAttribute('role','application');canvas.setAttribute('aria-roledescription','スライド編集領域');canvas.tabIndex=0;
 const ov=el('div','vk-ov');sw.append(canvas);
 const noteb=el('div','vk-noteb');const nh=el('div','hdr');const nl=el('label','','発表者ノート');const status=el('span','vk-msg');status.setAttribute('role','status');nh.append(nl,status);const nta=el('textarea');nta.id='vk-notes';nl.htmlFor='vk-notes';nta.placeholder='話す内容のメモ（発表のとき N キーで出せます）';noteb.append(nh,nta);
 center.append(sw,noteb);
 const panel=el('div','vk-panel');panel.setAttribute('aria-label','選んだものの値');
 const live=el('div','vk-live');live.setAttribute('aria-live','polite');
 root.append(tb,strip,center,panel,live);
 let slideEl=null;
 const say=t=>{status.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>status.textContent='',5000)};
 const speak=t=>{live.textContent=t};

 /* ── 取り消し ── */
 const snap=()=>JSON.stringify(D().slides);
 function begin(label){if(tx)return;tx={b:snap(),label,sel:sel.slice(),cur}}
 function commit(){if(!tx)return;const a=snap();if(a!==tx.b){hist.push({b:tx.b,a,label:tx.label,cur,sel:sel.slice(),t:Date.now()});if(hist.length>200)hist.shift();redo=[]}tx=null;syncUndo();thumbsSoon()}
 function cancel(){if(!tx)return;D().slides=JSON.parse(tx.b);tx=null;draw()}
 function change(label,fn,keepSel){begin(label);fn();commit();draw(keepSel)}
 function undo(){if(editing)exitText();if(tx)commit();const h=hist.pop();if(!h)return;redo.push(h);D().slides=JSON.parse(h.b);cur=clamp(h.cur,0,D().slides.length-1);sel=h.sel.filter(id=>find(id));drawAll();syncUndo();syncSheet();say('元に戻しました：'+h.label)}
 function redoF(){const h=redo.pop();if(!h)return;hist.push(h);D().slides=JSON.parse(h.a);cur=clamp(h.cur,0,D().slides.length-1);sel=h.sel.filter(id=>find(id));drawAll();syncUndo();syncSheet();say('やり直しました：'+h.label)}
 function syncUndo(){if(typeof syncShare==='function')syncShare();bUndo.disabled=!hist.length;bRedo.disabled=!redo.length;bUndo.title='元に戻す（'+CTRL+'+Z）'+(hist.length?'：'+hist[hist.length-1].label:'')}

 /* ── データの手がかり ── */
 const S=()=>D().slides[cur];
 const find=id=>S()&&S().els.find(e=>e.id===id);
 const sels=()=>sel.map(find).filter(Boolean);
 /* まとまり（grp）：同じ grp の要素は、1 回目のクリックでまとめて選ぶ。選んだまとまりをもう一度押すと中の 1 つ（PowerPoint と同じ）。Esc で外へ。
    inner は今入っているまとまり（その中では 1 つずつ選ぶ） */
 const grpIds=e=>e&&e.grp&&e.grp!==inner?S().els.filter(x=>x.grp===e.grp).map(x=>x.id):[e.id];
 const fullGroups=()=>[...new Set(sels().map(e=>e.grp).filter(Boolean))].filter(g=>g!==inner&&S().els.filter(x=>x.grp===g).every(x=>sel.includes(x.id)));
 const boxOf=list=>{const l=list.filter(x=>x.type!=='link');return union(l.length?l:list)};
 const norm=VK.norm;
 function aabb(e){e=norm(e);if(!e.rot)return {x:e.x,y:e.y,w:e.w,h:e.h};const c=Math.cos(rad(e.rot)),s=Math.sin(rad(e.rot));const w=Math.abs(e.w*c)+Math.abs(e.h*s),h=Math.abs(e.w*s)+Math.abs(e.h*c);return {x:e.x+e.w/2-w/2,y:e.y+e.h/2-h/2,w,h}}
 function union(list){if(!list.length)return null;let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;list.forEach(e=>{const b=aabb(e);x1=Math.min(x1,b.x);y1=Math.min(y1,b.y);x2=Math.max(x2,b.x+b.w);y2=Math.max(y2,b.y+b.h)});return {x:x1,y:y1,w:x2-x1,h:y2-y1}}
 const R=v=>Math.round(v*10)/10;

 /* ── 描画 ── */
 function fitCanvas(){const w=sw.clientWidth,h=sw.clientHeight;scale=Math.max(.1,Math.min((w-40)/W,(h-40)/H));canvas.style.transform='scale('+scale+')';canvas.style.left=((w-W*scale)/2)+'px';canvas.style.top=((h-H*scale)/2)+'px';ov.style.setProperty('--k',1/scale);overlay()}
 function draw(keepFocus){
  if(!S())cur=0;const s=S();if(editing)return;
  slideEl=VK.renderSlide(s,D(),{mode:'edit',page:cur+1});canvas.replaceChildren(slideEl,ov);
  VK.fit(slideEl);sel=sel.filter(id=>find(id));
  if(document.activeElement!==nta)nta.value=s.notes||'';
  overlay();renderPanel();syncTools();
 }
 function drawAll(){draw();renderStrip()}
 let thT=0;function thumbsSoon(){clearTimeout(thT);thT=setTimeout(()=>{const b=$('.vk-cell[data-i="'+cur+'"] .vk-thumb',strip);if(b){const r=VK.renderSlide(S(),D(),{mode:'thumb',page:cur+1});b.replaceChildren(r);VK.thumbScale(b.parentNode)}},120)}
 /* 重ね：安全域・選択枠・ハンドル・警告・出る順 */
 const HANDLES=[[-1,-1,'nwse'],[0,-1,'ns'],[1,-1,'nesw'],[1,0,'ew'],[1,1,'nwse'],[0,1,'ns'],[-1,1,'nesw'],[-1,0,'ew']];
 function overlay(guides,mq,tip){
  ov.replaceChildren();if(!S())return;
  if(showSafe){const sf=el('div','safe');ov.append(sf)}
  const over=slideEl?$$('.el.over',slideEl).map(d=>d.dataset.id):[];
  S().els.forEach(e0=>{const e=norm(e0);const b=aabb(e);
   if(over.includes(e.id)){const g=el('div','badge');g.textContent='文字が入りきりません';g.style.left=b.x+'px';g.style.top=(b.y+b.h+4)+'px';ov.append(g)}
   else if(b.x<-1||b.y<-1||b.x+b.w>W+1||b.y+b.h>H+1){const g=el('div','badge o');g.textContent='はみ出し';g.style.left=Math.max(0,b.x)+'px';g.style.top=Math.max(0,b.y)+'px';ov.append(g)}
   if(e.step>0){const n=el('div','stepn');n.textContent=e.step;n.style.left=(b.x-10/scale)+'px';n.style.top=(b.y-10/scale)+'px';ov.append(n)}
  });
  const list=sels();
  if(cpart&&!(list.length===1&&list[0].id===cpart.id))cpart=null;
  if(sheet&&!(list.length===1&&list[0].id===sheet.id)){sheet.el.remove();sheet=null}
  if(cpart){const e=norm(list[0]);const bb=partBox(e,cpart);if(bb){const f=el('div','selb part');f.style.cssText='left:'+(e.x+bb.x-3)+'px;top:'+(e.y+bb.y-3)+'px;width:'+(bb.w+6)+'px;height:'+(bb.h+6)+'px';
   const t=el('div','partn');t.textContent=VK.chart.partName(e.spec||{},cpart.p,cpart.i);f.append(t);ov.append(f)}}
  if(list.length===1&&!list[0].locked){const e=norm(list[0]);const f=el('div','selb');f.style.cssText='left:'+e.x+'px;top:'+e.y+'px;width:'+e.w+'px;height:'+e.h+'px;'+(e.rot?'transform:rotate('+e.rot+'deg)':'');
   if(editing!==e.id&&e.type!=='link'){HANDLES.forEach(([hx,hy,c])=>{if(e.type==='line'&&hy!==0)return;const h=el('div','hd');h.dataset.hx=hx;h.dataset.hy=hy;h.style.left=((hx+1)/2*100)+'%';h.style.top=((hy+1)/2*100)+'%';h.style.cursor=cursorFor(c,e.rot);f.append(h)});
    const st=el('div','stem');st.style.top=(-26/scale)+'px';st.style.height=(26/scale)+'px';f.append(st);
    const r=el('div','hd rot');r.dataset.rot=1;r.style.left='50%';r.style.top=(-26/scale)+'px';r.title='回す（Shift で 15° ずつ）';f.append(r)}
   ov.append(f);if(e.type==='chart'&&!e.rot&&editing!==e.id)ov.append(chartFab(e))}
  else if(list.length>1){const fg=fullGroups();list.forEach(e0=>{if(e0.grp&&fg.includes(e0.grp))return;const e=norm(e0);const f=el('div','selb multi');f.style.cssText='left:'+e.x+'px;top:'+e.y+'px;width:'+e.w+'px;height:'+e.h+'px;'+(e.rot?'transform:rotate('+e.rot+'deg)':'');ov.append(f)})}
  /* まとまりの枠：まるごと選んだまとまりは点線の大きな枠、中に入っているときは薄い枠 */
  const gbox=(g,c)=>{const b=boxOf(S().els.filter(x=>x.grp===g));if(!b)return;const f=el('div','selb grpb'+(c?' '+c:''));f.style.cssText='left:'+(b.x-6)+'px;top:'+(b.y-6)+'px;width:'+(b.w+12)+'px;height:'+(b.h+12)+'px';ov.append(f)};
  fullGroups().forEach(g=>gbox(g));if(inner&&list.some(e=>e.grp===inner))gbox(inner,'in');
  (guides||[]).forEach(g=>{const l=el('div','gl '+g.k);if(g.k==='v')l.style.left=g.v+'px';else l.style.top=g.v+'px';ov.append(l)});
  if(mq){const m=el('div','mq');m.style.cssText='left:'+mq.x+'px;top:'+mq.y+'px;width:'+mq.w+'px;height:'+mq.h+'px';ov.append(m)}
  if(tip){const t=el('div','tip');t.textContent=tip.t;t.style.left=tip.x+'px';t.style.top=tip.y+'px';ov.append(t)}
 }
 function cursorFor(c,rot){const a=['ns','nesw','ew','nwse'];const base={ns:0,nesw:1,ew:2,nwse:3}[c];const k=(base+Math.round(((rot||0)%180+180)%180/45))%4;return a[k]+'-resize'}

 /* ── 座標 ── */
 function pt(ev){const r=canvas.getBoundingClientRect();return {x:(ev.clientX-r.left)/scale,y:(ev.clientY-r.top)/scale}}

 /* ── 吸着（スマートガイド）：端と中心を、ほかの要素・舞台の中心・安全域にそろえる ── */
 function targets(excl){const xs=[0,W/2,W,SAFE.x,W-SAFE.x],ys=[0,H/2,H,SAFE.y,H-SAFE.y];S().els.forEach(e=>{if(excl.includes(e.id)||e.type==='link')return;const b=aabb(e);xs.push(b.x,b.x+b.w/2,b.x+b.w);ys.push(b.y,b.y+b.h/2,b.y+b.h)});return {xs,ys}}
 function snapBox(b,tg,axis,which){
  const th=6/scale;let best={x:null,y:null};
  if(axis!=='y'){const cand=which?which.x:[b.x,b.x+b.w/2,b.x+b.w];cand.forEach(v=>tg.xs.forEach(t=>{const d=t-v;if(Math.abs(d)<=th&&(best.x===null||Math.abs(d)<Math.abs(best.x.d)))best.x={d,v:t}}))}
  if(axis!=='x'){const cand=which?which.y:[b.y,b.y+b.h/2,b.y+b.h];cand.forEach(v=>tg.ys.forEach(t=>{const d=t-v;if(Math.abs(d)<=th&&(best.y===null||Math.abs(d)<Math.abs(best.y.d)))best.y={d,v:t}}))}
  return best;
 }

 /* ── ポインター操作 ── */
 let ses=null;
 sw.addEventListener('pointerdown',ev=>{
  if(ev.button===2)return;closeMenu();
  const h=ev.target.closest('.hd');const d=ev.target.closest('.vk-s .el');
  if(editing){if(d&&d.dataset.id===editing&&ev.target.closest('[contenteditable]'))return;exitText()}
  const p=pt(ev);
  if(h){const e=find(sel[0]);if(!e)return;ev.preventDefault();sw.setPointerCapture(ev.pointerId);
   ses={k:h.dataset.rot?'rot':'size',p0:p,e0:JSON.parse(JSON.stringify(norm(e))),hx:+h.dataset.hx,hy:+h.dataset.hy,id:e.id,moved:false};return}
  if(d&&!d.closest('.vk-thumb')){const id=d.dataset.id;const e=find(id);if(!e)return;
   if(e.type==='embed'&&d.classList.contains('live'))return;
   ev.preventDefault();canvas.focus({preventScroll:true});
   const G=grpIds(e);let descend=null;const wasOnly=sel.length===1&&sel[0]===id;
   if(ev.shiftKey){const all=G.every(x=>sel.includes(x));sel=all?sel.filter(x=>!G.includes(x)):[...new Set(sel.concat(G))]}
   else if(!sel.includes(id)){sel=G;if(e.grp!==inner)inner=null}
   else if(G.length>1&&sel.length===G.length)descend=id;
   /* グラフ：選んであるグラフをもう一度押すと、押した部品（系列・軸・凡例・帯など）を選ぶ（PowerPoint と同じ 2 段） */
   cpart=null;if(e.type==='chart'&&wasOnly&&!ev.shiftKey){const q=ev.target.closest('[data-part]');if(q&&q.dataset.part!=='chart')cpart={id,p:q.dataset.part,i:q.dataset.i!=null?+q.dataset.i:null}}
   overlay();renderPanel();syncTools();if(cpart)announcePart();else announceSel();
   if(!sel.includes(id)||sels().some(x=>x.locked))return;
   /* 選んだ強調の点は、引くと値ごと動く（グラフ全体は動かさない） */
   if(cpart&&cpart.p==='mark'&&!e.rot){const q=ev.target.closest('[data-part="mark"]');if(q&&+q.dataset.i===cpart.i){sw.setPointerCapture(ev.pointerId);ses={k:'cmark',p0:p,id,i:cpart.i,moved:false};return}}
   sw.setPointerCapture(ev.pointerId);
   ses={k:'move',p0:p,start:sels().filter(x=>x.type!=='link').map(x=>({id:x.id,x:x.x,y:x.y})),moved:false,dup:ev.ctrlKey||ev.metaKey,descend};return}
  ev.preventDefault();canvas.focus({preventScroll:true});
  if(!ev.shiftKey){sel=[];cpart=null;overlay();renderPanel();syncTools()}
  sw.setPointerCapture(ev.pointerId);ses={k:'mq',p0:p,base:sel.slice()};
 });
 let raf=0,lastEv=null;
 sw.addEventListener('pointermove',ev=>{
  if(!ses){hover(ev);return}lastEv=ev;if(raf)return;raf=requestAnimationFrame(()=>{raf=0;step(lastEv)});
 });
 function step(ev){if(!ses)return;const p=pt(ev);let dx=p.x-ses.p0.x,dy=p.y-ses.p0.y;
  if(!ses.moved&&Math.hypot(dx,dy)*scale<3)return;
  if(!ses.moved){ses.moved=true;document.body.classList.add('vk-drag');
   if(ses.k!=='mq')begin(ses.k==='move'?(ses.dup?'複製して移動':'移動'):ses.k==='size'?'大きさ':ses.k==='cmark'?'点を動かす':'回転');
   if(ses.k==='move'&&ses.dup){const copies=cloneEls(sels(),0);S().els.push(...copies);sel=copies.map(e=>e.id);ses.start=copies.filter(x=>x.type!=='link').map(x=>({id:x.id,x:x.x,y:x.y}));draw()}}
  if(ses.k==='mq'){const x=Math.min(p.x,ses.p0.x),y=Math.min(p.y,ses.p0.y),w=Math.abs(dx),h=Math.abs(dy);
   const inside=S().els.filter(e=>{const b=aabb(e);return b.x>=x&&b.y>=y&&b.x+b.w<=x+w&&b.y+b.h<=y+h}).map(e=>e.id);
   sel=[...new Set(ses.base.concat(inside))];overlay(null,{x,y,w,h});return}
  if(ses.k==='move'){
   if(ev.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0}
   const moving=ses.start.map(s=>Object.assign({},find(s.id),{x:s.x+dx,y:s.y+dy}));
   let g=[];if(snapOn&&!ev.altKey){const b=union(moving);const r=snapBox(b,targets(sel),ev.shiftKey?(dx===0?'y':'x'):null);if(r.x){dx+=r.x.d;g.push({k:'v',v:r.x.v})}if(r.y){dy+=r.y.d;g.push({k:'h',v:r.y.v})}}
   ses.start.forEach(s=>{const e=find(s.id);delete e.pin;e.x=R(s.x+dx);e.y=R(s.y+dy);const d=$('.el[data-id="'+e.id+'"]',slideEl);if(d){d.style.left=e.x+'px';d.style.top=e.y+'px'}});
   const b=union(sels());overlay(g,null,{t:'X '+Math.round(b.x)+'　Y '+Math.round(b.y),x:b.x,y:b.y-26/scale});return}
  if(ses.k==='size'){resize(p,ev);return}
  if(ses.k==='cmark'){const e=find(ses.id);if(!e)return;const n=VK.norm(e),C=VK.chart,s=e.spec,m=(s.marks||[])[ses.i];if(!m)return;
   const P=C.geom(s,n.w,n.h).P;const v=C.invert(s,n.w,n.h,clamp(p.x-n.x,P.x,P.x+P.w),clamp(p.y-n.y,P.y,P.y+P.h));m.x=C.snapValue(s,n.w,n.h,'x',v[0]);m.y=ev.shiftKey?m.y:C.snapValue(s,n.w,n.h,'y',v[1]);
   const d=$('.el[data-id="'+e.id+'"]',slideEl);if(d){const nd=VK.renderEl(e,D(),{mode:'edit'});d.replaceWith(nd)}
   overlay(null,null,{t:'x '+m.x+'　y '+m.y,x:p.x+12/scale,y:p.y-30/scale});return}
  if(ses.k==='rot'){const e=find(ses.id),e0=ses.e0;const cx=e0.x+e0.w/2,cy=e0.y+e0.h/2;let a=Math.atan2(p.y-cy,p.x-cx)*180/Math.PI+90;
   if(ev.shiftKey)a=Math.round(a/15)*15;else{const m=Math.round(a/90)*90;if(Math.abs(a-m)<3)a=m}
   a=((Math.round(a)%360)+360)%360;if(a>180)a-=360;e.rot=a;const d=$('.el[data-id="'+e.id+'"]',slideEl);if(d)d.style.transform=a?'rotate('+a+'deg)':'';overlay(null,null,{t:a+'°',x:cx,y:e0.y-60/scale});}
 }
 function resize(p,ev){
  const e=find(ses.id),e0=ses.e0,hx=ses.hx,hy=ses.hy,th=rad(e0.rot||0),c=Math.cos(th),s=Math.sin(th);
  const gx=p.x-ses.p0.x,gy=p.y-ses.p0.y;const lx=gx*c+gy*s,ly=-gx*s+gy*c;
  const center=ev.ctrlKey||ev.metaKey;const k=center?2:1;
  let w=e0.w+hx*lx*k,h=e0.h+hy*ly*k;
  const ratioDefault=['image','embed','fig'].includes(e0.type)&&hx&&hy;const keep=(ev.shiftKey?!ratioDefault:ratioDefault)&&hx!==0&&hy!==0;
  if(keep){const sx=w/e0.w,sy=h/e0.h;const sc=Math.abs(sx-1)>Math.abs(sy-1)?sx:sy;w=e0.w*sc;h=e0.h*sc}
  const mn=e0.type==='line'?8:16;w=Math.max(mn,w);h=Math.max(e0.type==='line'?e0.h:mn,h);if(e0.type==='line')h=e0.h;
  let g=[];
  /* 回っていないときだけ、動かしている辺を吸着させる */
  if(snapOn&&!ev.altKey&&!e0.rot&&!keep&&!center){const tg=targets([e.id]);
   if(hx){const edge=hx>0?e0.x+w:e0.x+e0.w-w;const r=snapBox({x:0,y:0,w:0,h:0},tg,'x',{x:[edge],y:[]});if(r.x){w+=hx*r.x.d;g.push({k:'v',v:r.x.v})}}
   if(hy){const edge=hy>0?e0.y+h:e0.y+e0.h-h;const r=snapBox({x:0,y:0,w:0,h:0},tg,'y',{x:[],y:[edge]});if(r.y){h+=hy*r.y.d;g.push({k:'h',v:r.y.v})}}}
  let cx=e0.x+e0.w/2,cy=e0.y+e0.h/2;
  if(!center){const ox=hx?(w-e0.w)*hx/2:0,oy=hy?(h-e0.h)*hy/2:0;cx+=ox*c-oy*s;cy+=ox*s+oy*c}
  e.w=R(w);e.h=R(h);e.x=R(cx-w/2);e.y=R(cy-h/2);
  const d=$('.el[data-id="'+e.id+'"]',slideEl);
  if(d){const nd=VK.renderEl(e,D(),{mode:'edit'});d.replaceWith(nd);VK.fit(nd.parentNode===slideEl?slideEl:slideEl)}
  overlay(g,null,{t:Math.round(e.w)+' × '+Math.round(e.h),x:e.x+e.w/2,y:e.y+e.h+8/scale});
 }
 function endPointer(ev,cancelled){if(!ses)return;const s=ses;ses=null;document.body.classList.remove('vk-drag');
  if(raf){cancelAnimationFrame(raf);raf=0;if(lastEv&&!cancelled)step(lastEv)}
  if(s.k==='mq'){overlay();renderPanel();syncTools();announceSel();return}
  if(!s.moved){
   /* 動かさずに離した：まるごと選んであったまとまりなら、押した 1 つに入る */
   if(s.descend){const e=find(s.descend);if(e){inner=e.grp||null;sel=[e.id];overlay();renderPanel();syncTools();announceSel()}}
   return}
  if(cancelled)cancel();else{commit();draw()}announceSel()}
 sw.addEventListener('pointerup',ev=>endPointer(ev,false));sw.addEventListener('pointercancel',ev=>endPointer(ev,true));
 sw.addEventListener('lostpointercapture',ev=>{if(ses)endPointer(ev,false)});
 function hover(ev){}
 sw.addEventListener('dblclick',ev=>{if(editing)return;const d=document.elementsFromPoint(ev.clientX,ev.clientY).map(n=>n.closest&&n.closest('.vk-canvas .el')).find(Boolean);if(!d)return;const e=find(d.dataset.id);if(!e)return;sel=[e.id];if(e.grp)inner=e.grp;dbl(e,ev)});
 function dbl(e,ev){if(e.type==='chart'){const q=document.elementsFromPoint(ev.clientX,ev.clientY).map(n=>n.closest&&n.closest('[data-part]')).find(Boolean);if(q&&q.dataset.part!=='chart'){const i=q.dataset.i!=null?+q.dataset.i:null;cpart={id:e.id,p:q.dataset.part,i};overlay();renderPanel();chartTextEdit(e,q.dataset.part,i,ev.target)}return}
  if(e.type==='ph'){overlay();renderPanel();insertMenu(ev.clientX,ev.clientY);return}if(e.type==='embed'){toggleLive(e.id);return}if(e.type==='box'||e.type==='table')enterText(e.id,ev)}
 sw.addEventListener('contextmenu',ev=>{ev.preventDefault();const d=ev.target.closest('.vk-s .el');if(d&&!sel.includes(d.dataset.id)){sel=[d.dataset.id];overlay();renderPanel();syncTools()}ctxMenu(ev.clientX,ev.clientY)});

 /* ── 文字の編集（ダブルクリック・Enter・F2 で入る、Esc で抜ける） ── */
 let composing=false,compEnd=0;
 function enterText(id,ev){
  const e=find(id);if(!e||e.locked)return;editing=id;sel=[id];const d=$('.el[data-id="'+id+'"]',slideEl);d.classList.add('editing');
  begin('文字');
  if(e.type==='table'){$$('td',d).forEach(td=>{td.setAttribute('contenteditable',ce())});const td=ev&&ev.target.closest('td')||$('td',d);td.focus();placeEnd(td)}
  else{const t=$('.tx',d);d.classList.remove('ph-empty');t.innerHTML=VK.textHTML(e.text,e.list);t.setAttribute('contenteditable',ce());t.spellcheck=false;t.focus();
   if(ev&&document.caretRangeFromPoint){const r=document.caretRangeFromPoint(ev.clientX,ev.clientY);if(r){const s=getSelection();s.removeAllRanges();s.addRange(r)}else placeEnd(t)}else placeEnd(t)}
  overlay();renderPanel();say('文字の編集中：Esc で終わる');
 }
 function ce(){const t=document.createElement('div');t.contentEditable='plaintext-only';return t.contentEditable==='plaintext-only'?'plaintext-only':'true'}
 function placeEnd(n){const r=document.createRange();r.selectNodeContents(n);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r)}
 function readText(t){/* 行の span と改行をそのまま文字列に戻す */
  const parts=[];const walk=(n)=>{n.childNodes.forEach(c=>{if(c.nodeType===3)parts.push(c.nodeValue);else if(c.nodeName==='BR')parts.push('\n');else{const blk=c.classList&&c.classList.contains('ln')||/^(DIV|P)$/.test(c.nodeName);if(blk&&parts.length&&!/\n$/.test(parts.join('')))parts.push('\n');if(c.classList&&c.classList.contains('sub'))parts.push('  ');walk(c)}})};walk(t);
  return parts.join('').replace(/​/g,'').replace(/\n$/,'')}
 function exitText(){if(!editing)return;const id=editing;const e=find(id);const d=$('.el[data-id="'+id+'"]',slideEl);editing=null;
  if(e&&d){if(e.type==='table'){e.rows=$$('tr',d).map(tr=>$$('td',tr).map(td=>td.innerText.replace(/\n+$/,'')))}else{e.text=readText($('.tx',d))}}
  commit();draw();canvas.focus({preventScroll:true})}
 root.addEventListener('compositionstart',()=>{composing=true});
 root.addEventListener('compositionend',()=>{composing=false;compEnd=Date.now()});
 root.addEventListener('input',ev=>{if(editing&&!composing){const d=$('.el[data-id="'+editing+'"]',slideEl);if(d)VK.fit(slideEl)}});
 root.addEventListener('paste',ev=>{
  const t=ev.target;
  if(editing&&t.closest&&t.closest('[contenteditable]')){ev.preventDefault();const s=(ev.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,s);return}
  if(/^(INPUT|TEXTAREA)$/.test(t.tagName))return;
  const items=[...(ev.clipboardData&&ev.clipboardData.files||[])].filter(f=>/^image\//.test(f.type));
  if(items.length){ev.preventDefault();addImage(items[0]);return}
  if(clip&&clip.internal){ev.preventDefault();paste();return}
  const s=ev.clipboardData&&ev.clipboardData.getData('text/plain');if(s){ev.preventDefault();addBox({text:s.trim()})}
 });

 /* ── キー（PowerPoint 準拠） ── */
 function key(ev){
  if(!root.isConnected)return;const t=ev.target;const k=ev.key;const mod=ev.ctrlKey||ev.metaKey;
  if(editing){
   if(ev.isComposing||ev.keyCode===229||composing||Date.now()-compEnd<80)return;
   if(k==='Escape'){ev.preventDefault();exitText();return}
   if(mod&&(k==='z'||k==='Z')){return}
   return}
  if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)){if(k==='Escape')t.blur();return}
  if(ses&&k==='Escape'){ev.preventDefault();const was=ses;endPointer(null,true);if(was.k==='mq'){sel=was.base;overlay()}say('操作を取り消しました');return}
  if(menuEl&&k==='Escape'){closeMenu();return}
  if(dlg&&k==='Escape'){closeDlg();return}
  const inStrip=t&&strip.contains(t);
  if(mod&&(k==='z'||k==='Z')&&!ev.shiftKey){ev.preventDefault();undo();return}
  if(mod&&(k==='y'||k==='Y'||((k==='z'||k==='Z')&&ev.shiftKey))){ev.preventDefault();redoF();return}
  if(mod&&ev.shiftKey&&(k==='s'||k==='S')){ev.preventDefault();if(SH())shareSave();else say('公開ページに保存できる状態ではありません');return}
  if(mod&&(k==='s'||k==='S')){ev.preventDefault();app.save('html',say);return}
  if(mod&&(k==='m'||k==='M')){ev.preventDefault();addSlide(S().layout==='title'?'content':S().layout);return}
  if(k==='F5'){ev.preventDefault();app.present(ev.shiftKey?cur:0);return}
  if((k==='?'||(mod&&k==='/'))){ev.preventDefault();help();return}
  if(inStrip){
   if(k==='ArrowDown'||k==='ArrowUp'){ev.preventDefault();const d=k==='ArrowDown'?1:-1;if(mod)moveSlide(d);else goSlide(cur+d);focusThumb();return}
   if(k==='Delete'||k==='Backspace'){ev.preventDefault();delSlide();focusThumb();return}
   if(mod&&(k==='d'||k==='D')){ev.preventDefault();dupSlide();focusThumb();return}
   if(mod&&(k==='c'||k==='C')){clip={internal:true,slides:[JSON.parse(JSON.stringify(S()))]};say('スライドをコピーしました');return}
   if(mod&&(k==='v'||k==='V')&&clip&&clip.slides){ev.preventDefault();pasteSlides();focusThumb();return}
   return}
  if(mod&&(k==='a'||k==='A')){ev.preventDefault();inner=null;sel=S().els.filter(e=>!e.locked).map(e=>e.id);overlay();renderPanel();syncTools();announceSel();return}
  if(k==='Escape'&&cpart){cpart=null;overlay();renderPanel();announceSel();return}
  if(k==='Escape'){if(inner){const g=inner;inner=null;const ids=S().els.filter(x=>x.grp===g).map(x=>x.id);if(ids.length&&sel.length&&sel.every(x=>ids.includes(x))){sel=ids;overlay();renderPanel();syncTools();announceSel();return}}if(sel.length){sel=[];overlay();renderPanel();syncTools();announceSel()}return}
  if(k==='Tab'&&t===canvas){ev.preventDefault();/* まとまりは 1 つと数える */const units=[],seen={};S().els.forEach(e=>{const key=e.grp&&e.grp!==inner?'g:'+e.grp:e.id;if(seen[key])return;seen[key]=1;units.push(grpIds(e))});if(!units.length)return;const last=sel[sel.length-1];const i=sel.length?units.findIndex(u=>u.includes(last)):-1;const j=((ev.shiftKey?i-1:i+1)+units.length)%units.length;sel=units[j];overlay();renderPanel();syncTools();announceSel();return}
  if(!sel.length)return;
  if(k==='Delete'||k==='Backspace'){ev.preventDefault();delSel();return}
  if(mod&&ev.shiftKey&&(k==='g'||k==='G')){ev.preventDefault();ungroupKey();return}
  if(mod&&!ev.shiftKey&&(k==='g'||k==='G')){ev.preventDefault();groupSel();return}
  if(mod&&ev.shiftKey&&(k==='k'||k==='K')){ev.preventDefault();connectSel();return}
  if(mod&&(k==='d'||k==='D')){ev.preventDefault();dup();return}
  if(mod&&(k==='c'||k==='C')){copy();return}
  if(mod&&(k==='x'||k==='X')){copy();delSel('切り取り');return}
  if(mod&&(k==='v'||k==='V')){if(clip&&clip.internal){ev.preventDefault();paste()}return}
  if(mod&&(k===']'||k==='}'||k==='[' ||k==='{')){ev.preventDefault();order(k===']'||k==='}'?(ev.shiftKey?'front':'fwd'):(ev.shiftKey?'back':'bwd'));return}
  if(k==='Enter'||k==='F2'){const e=sels()[0];if(e&&(e.type==='box'||e.type==='table')){ev.preventDefault();enterText(e.id)}else if(e&&e.type==='ph'){const r=canvas.getBoundingClientRect();insertMenu(r.left+40,r.top+40,true)}return}
  if(/^Arrow/.test(k)){ev.preventDefault();
   if(ev.altKey&&(k==='ArrowLeft'||k==='ArrowRight')){nudgeRot(k==='ArrowRight'?(ev.shiftKey?1:15):(ev.shiftKey?-1:-15));return}
   const st=mod?1:8;const dx=k==='ArrowLeft'?-st:k==='ArrowRight'?st:0,dy=k==='ArrowUp'?-st:k==='ArrowDown'?st:0;nudge(dx,dy);return}
 }
 function nudge(dx,dy){const now=Date.now();const merge=hist.length&&hist[hist.length-1].label==='少し動かす'&&now-lastNudge<600&&!redo.length;
  const b=snap();sels().forEach(e=>{if(!e.locked){e.x=R(e.x+dx);e.y=R(e.y+dy)}});
  if(merge){hist[hist.length-1].a=snap();hist[hist.length-1].t=now}else{hist.push({b,a:snap(),label:'少し動かす',cur,sel:sel.slice(),t:now});redo=[]}
  lastNudge=now;syncUndo();draw();thumbsSoon();const u=union(sels());speak('X '+Math.round(u.x)+'、Y '+Math.round(u.y))}
 function nudgeRot(d){change('回転',()=>sels().forEach(e=>{let a=(e.rot||0)+d;a=((a%360)+360)%360;if(a>180)a-=360;e.rot=a}))}

 /* ── 要素の操作 ── */
 function addEl(e,label){e=Object.assign({id:uid(),rot:0},e);change(label||'追加',()=>S().els.push(e));sel=[e.id];draw();announceSel();return e}
 function freeSpot(w,h){/* 舞台の中央から少しずつずらす */let x=(W-w)/2,y=(H-h)/2;for(let i=0;i<20;i++){if(!S().els.some(e=>Math.abs(e.x-x)<4&&Math.abs(e.y-y)<4))break;x+=24;y+=24}return {x:R(x),y:R(y)}}
 function phTarget(){const e=sels()[0];return e&&e.type==='ph'?e:null}
 function placeInto(e,label){const p=phTarget();if(p){change(label,()=>{const i=S().els.indexOf(p);Object.assign(e,{id:uid(),x:p.x,y:p.y,w:p.w,h:p.h,rot:0,ph:p.ph,phHint:p.hint});
   if(e.ratio){const r=e.ratio;let w=p.w,h=p.w/r;if(h>p.h){h=p.h;w=h*r}e.x=R(p.x+(p.w-w)/2);e.y=R(p.y+(p.h-h)/2);e.w=R(w);e.h=R(h)}delete e.ratio;
   S().els.splice(i,1,e)});sel=[e.id];draw();announceSel();return e}
  const r=e.ratio;delete e.ratio;if(r){e.w=e.w||480;e.h=R(e.w/r)}const s=freeSpot(e.w,e.h);return addEl(Object.assign(e,s),label)}
 function addBox(o){return addEl(Object.assign({type:'box',w:480,h:120},VK.defaults.box,o||{},freeSpot((o&&o.w)||480,(o&&o.h)||120)),'文字の追加')}
 function addShape(shape){if(shape==='line'||shape==='arrow')return addEl(Object.assign({type:'line',w:320,h:24},VK.defaults.line,{arrow:shape==='arrow'?'end':'none'},freeSpot(320,24)),'線の追加');
  return addEl(Object.assign({type:'box',w:280,h:160},VK.defaults.box,{shape,fill:'acc-weak',stroke:'acc',sw:2,valign:'middle',align:'center',size:'small'},freeSpot(280,160)),'図形の追加')}
 function addTable(){return addEl(Object.assign({type:'table',w:900,h:220},JSON.parse(JSON.stringify(VK.defaults.table)),freeSpot(900,220)),'表の追加')}
 function addChart(type){const sp=VK.chart?VK.chart.sample(type):{};placeInto({type:'chart',kind:'plot',spec:sp,w:680,h:448},'グラフの追加')}
 function addFig(name){const f=VK.figs[name];if(!f)return;placeInto({type:'fig',name,params:JSON.parse(JSON.stringify(f.params||{})),w:f.w||640,h:f.h||440,ratio:(f.w||640)/(f.h||440)},'図の追加')}
 function addEmbed(item){placeInto({type:'embed',src:item&&item.src||'',title:item&&item.title||'',poster:item&&item.poster||'',w:640,h:400},'3D の追加');if(!(item&&item.src))setTimeout(()=>{const i=$('#vk-p-src',panel);i&&i.focus()},50)}
 const fileIn=el('input');fileIn.type='file';fileIn.accept='image/*';fileIn.hidden=true;root.append(fileIn);
 fileIn.onchange=()=>{const f=fileIn.files[0];fileIn.value='';if(f)addImage(f)};
 function addImage(file){const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{
   const mx=1920;let w=img.naturalWidth,h=img.naturalHeight;const k=Math.min(1,mx/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);
   let url=fr.result;if(k<1||file.size>600000){const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0,w,h);url=/png|gif|svg/.test(file.type)&&file.size<600000?cv.toDataURL('image/png'):cv.toDataURL('image/jpeg',.86)}
   const id='a'+uid();D().assets[id]=url;const r=w/h;const ww=Math.min(560,w);placeInto({type:'image',asset:id,fit:'contain',alt:file.name.replace(/\.[^.]+$/,''),w:ww,h:R(ww/r),ratio:r},'画像の追加');
   const mb=VK.size(D())/1048576;if(mb>12)say('全体の大きさが '+mb.toFixed(1)+' MB です。16 MB を超えると公開できません');
  };img.src=fr.result};fr.readAsDataURL(file)}
 function delSel(label){const ids=sels().filter(e=>!e.locked).map(e=>e.id);if(!ids.length)return;
  /* 消す要素につながる結ぶ線も消す（端の無い線を残さない） */
  const keys=new Set(sels().filter(e=>!e.locked).flatMap(e=>[e.id,e.label,e.name].filter(Boolean)));S().els.forEach(l=>{if(l.type==='link'&&[l.from,l.to].some(t=>keys.has(String(t||'').split('.')[0])))ids.push(l.id)});
  change(label||'削除',()=>{S().els=S().els.map(e=>{if(!ids.includes(e.id))return e;
   /* レイアウトの枠に入れた図を消したら、空の枠に戻す */
   if(e.ph&&['image','fig','embed'].includes(e.type)){const L=VK.layouts[S().layout];const p=L&&L.ph.find(q=>q.ph===e.ph);if(p)return VK.phEl(p)}
   return null}).filter(Boolean)});sel=[];draw();say('削除しました（'+CTRL+'+Z で戻せます）')}
 function dup(){const list=sels();if(!list.length)return;const copies=cloneEls(list,24);change('複製',()=>S().els.push(...copies));sel=copies.map(e=>e.id);draw();announceSel()}
 /* 選んだ 2 つを結ぶ線（矢印）でつなぐ。点を書かないので、相手の方を向いた縁に付き、動かすとついてくる */
 function connectSel(){/* まるごと選んだまとまりは 1 つと数え、その中のいちばん大きな箱（色の付いた四角）に結ぶ */
  const fg=fullGroups(),rep=g=>{const m=S().els.filter(x=>x.grp===g&&x.type!=='link');const a=x=>x.w*x.h;return m.filter(x=>x.type==='box'&&x.shape&&x.shape!=='none').sort((p,q)=>a(q)-a(p))[0]||m.sort((p,q)=>a(q)-a(p))[0]};
  const l=[];sels().forEach(e=>{if(e.type==='link')return;const u=e.grp&&fg.includes(e.grp)?rep(e.grp):e;if(u&&!l.includes(u))l.push(u)});if(l.length!==2){say('結ぶには、要素を 2 つ選んでください（Shift+クリック）');return}
  const ln={id:uid(),type:'link',from:l[0].id,to:l[1].id,stroke:'mute',sw:2,arrow:'end',route:'straight',dash:false,x:0,y:0,w:1,h:1,rot:0,step:Math.max(l[0].step||0,l[1].step||0)};
  change('線で結ぶ',()=>S().els.push(ln));sel=[ln.id];draw();renderPanel();syncTools();say('線で結びました。右のパネルで矢印の向き・かぎ形・色を変えられます')}
 /* 写し：新しい id。まとまり（grp）は写しどうしで新しいまとまりに、写した中どうしの結ぶ線は写しにつなぎ直す */
 function cloneEls(list,off){const idm={},gm={};list.forEach(e=>idm[e.id]=uid());
  return list.map(e=>{const c=JSON.parse(JSON.stringify(e));c.id=idm[e.id];c.x=e.x+off;c.y=e.y+off;c.ph=undefined;if(c.grp)c.grp=gm[c.grp]||(gm[c.grp]='g'+uid());
   if(c.type==='link')['from','to'].forEach(k=>{const [nm,pt]=String(c[k]||'').split(/\.(.+)/);if(idm[nm])c[k]=idm[nm]+(pt?'.'+pt:'')});return c})}
 /* まとめる（Ctrl+G）・まとまりを解く（Ctrl+Shift+G。図を 1 つ選んでいるときは部品に分ける） */
 function groupSel(){const l=sels().filter(e=>!e.locked);if(l.length<2){say('まとめるには、要素を 2 つ以上選んでください（Shift+クリック）');return}
  const g='g'+uid();change('まとめる',()=>l.forEach(e=>e.grp=g));inner=null;sel=l.map(e=>e.id);draw();say(l.length+' 個を 1 つのまとまりにしました。もう一度押すと中の 1 つを選べます（'+CTRL+'+Shift+G で解く）')}
 function ungroupSel(){const l=sels().filter(e=>e.grp);if(!l.length){say('まとまりを選んでいません');return}
  change('まとまりを解く',()=>l.forEach(e=>{delete e.grp}));inner=null;draw();say('まとまりを解きました（'+l.length+' 個）')}
 function ungroupKey(){const l=sels();if(l.length===1&&canExplode(l[0]))explodeSel();else if(l.some(e=>e.grp))ungroupSel();else explodeSel()}
 /* 図（fig）を箱・線・文字に分ける（explode.js）。分けた部品は grp に元の図の id を持つ（1 つのまとまりになる） */
 function canExplode(e){return !!(e&&e.type==='fig'&&VK.explode&&VK.figs[e.name]&&!/^_/.test(e.name))}
 function explodeSel(){const e=sels()[0];if(sels().length!==1||!canExplode(e)){say('分けられるのは、用意した図（fig）を 1 つ選んだときだけです');return}
  if(e.rot){say('回した図は分けられません。回転を 0 にしてから分けてください');return}
  const keys=[e.id,e.label,e.name].filter(Boolean);if(S().els.some(l=>l.type==='link'&&[l.from,l.to].some(t=>keys.includes(String(t||'').split('.')[0])))){say('この図には結ぶ線がつながっています。線を外してから分けてください');return}
  let r;try{r=VK.explode(e,VK.figSVG(e))}catch(err){r={els:[],why:err.message}}
  if(!r.els.length){say('分けられませんでした（'+(r.why||'部品がありません')+'）');return}
  change('部品に分ける',()=>{const i=S().els.indexOf(e);S().els.splice(i,1,...r.els)});sel=r.els.filter(x=>x.type!=='fig').map(x=>x.id);if(!sel.length)sel=r.els.map(x=>x.id);draw();renderPanel();syncTools();
  const c=r.counts;inner=null;sel=r.els.map(x=>x.id);overlay();renderPanel();
  say('部品に分けました：箱 '+c.box+'・線 '+(c.line+c.link)+'・文字 '+c.text+(c.blob?'・線画 '+c.blob:'')+'。1 つのまとまりなので、もう一度押すと中の 1 つを選べます（'+CTRL+'+Shift+G でまとまりを解く、'+CTRL+'+Z で戻す）')}
 function copy(){clip={internal:true,els:JSON.parse(JSON.stringify(sels())),from:S().id,n:0};say(sels().length+' 個をコピーしました');
  try{navigator.clipboard&&navigator.clipboard.writeText(sels().map(e=>e.text||'').filter(Boolean).join('\n')).catch(()=>{})}catch(e){}}
 function paste(){if(!clip||!clip.els)return;clip.n=(clip.from===S().id)?clip.n+1:0;const off=clip.n*24;const copies=cloneEls(clip.els,off);change('貼り付け',()=>S().els.push(...copies));clip.from=S().id;sel=copies.map(e=>e.id);draw();announceSel()}
 function order(k){const ids=sels().map(e=>e.id);if(!ids.length)return;change('重ね順',()=>{let a=S().els;const inn=a.filter(e=>ids.includes(e.id)),out=a.filter(e=>!ids.includes(e.id));
  if(k==='front')a=out.concat(inn);else if(k==='back')a=inn.concat(out);
  else{a=a.slice();if(k==='fwd'){for(let i=a.length-2;i>=0;i--)if(ids.includes(a[i].id)&&!ids.includes(a[i+1].id)){[a[i],a[i+1]]=[a[i+1],a[i]]}}else{for(let i=1;i<a.length;i++)if(ids.includes(a[i].id)&&!ids.includes(a[i-1].id)){[a[i],a[i-1]]=[a[i-1],a[i]]}}}
  S().els=a},true);say({front:'最前面へ',back:'最背面へ',fwd:'前面へ',bwd:'背面へ'}[k])}
 function align(k){const list=sels();if(!list.length)return;const one=list.length===1;const b=one?{x:SAFE.x,y:SAFE.y,w:W-2*SAFE.x,h:H-2*SAFE.y}:union(list);
  change('整列',()=>list.forEach(e=>{const a=aabb(e);const ox=e.x-a.x,oy=e.y-a.y;
   if(k==='l')e.x=R(b.x+ox);if(k==='c')e.x=R(b.x+b.w/2-a.w/2+ox);if(k==='r')e.x=R(b.x+b.w-a.w+ox);
   if(k==='t')e.y=R(b.y+oy);if(k==='m')e.y=R(b.y+b.h/2-a.h/2+oy);if(k==='b')e.y=R(b.y+b.h-a.h+oy)}),true);
  say(one?'安全域に合わせてそろえました':'そろえました')}
 function distribute(axis){const list=sels();if(list.length<3){say('等間隔には 3 つ以上を選びます');return}
  const P=axis==='h'?'x':'y',L=axis==='h'?'w':'h';const s=list.map(e=>({e,a:aabb(e)})).sort((p,q)=>p.a[P]-q.a[P]);
  const tot=s.reduce((t,o)=>t+o.a[L],0);const span=s[s.length-1].a[P]+s[s.length-1].a[L]-s[0].a[P];const gap=(span-tot)/(s.length-1);
  change('等間隔',()=>{let p=s[0].a[P];s.forEach(o=>{const off=o.e[P]-o.a[P];o.e[P]=R(p+off);p+=o.a[L]+gap})},true)}
 function toggleLive(id){const d=$('.el[data-id="'+id+'"]',slideEl);if(!d)return;const on=!d.classList.contains('live');d.classList.toggle('live',on);say(on?'3D を操作できます（枠の外をクリックで戻る）':'3D の操作を終えました');renderPanel()}
 sw.addEventListener('pointerdown',ev=>{if(!ev.target.closest('.el.live'))$$('.el.live',slideEl||sw).forEach(d=>d.classList.remove('live'))},true);

 /* ── スライドの操作 ── */
 function goSlide(i){if(sheet){sheet.el.remove();sheet=null}if(editing)exitText();if(tx)commit();cur=clamp(i,0,D().slides.length-1);sel=[];inner=null;draw();markStrip()}
 function addSlide(lay){const s=VK.newSlide(lay);change('スライドの追加',()=>D().slides.splice(cur+1,0,s));cur++;sel=[];drawAll();say('「'+VK.layouts[lay].name+'」を追加しました')}
 function dupSlide(){const c=JSON.parse(JSON.stringify(S()));c.id=uid();c.els.forEach(e=>e.id=uid());change('スライドの複製',()=>D().slides.splice(cur+1,0,c));cur++;drawAll()}
 function delSlide(){if(D().slides.length<2){say('最後の 1 枚は削除できません');return}change('スライドの削除',()=>D().slides.splice(cur,1));cur=clamp(cur,0,D().slides.length-1);sel=[];drawAll();say('スライドを削除しました（'+CTRL+'+Z で戻せます）')}
 function moveSlide(d){const j=cur+d;if(j<0||j>=D().slides.length)return;change('スライドの移動',()=>{const [m]=D().slides.splice(cur,1);D().slides.splice(j,0,m)});cur=j;drawAll()}
 function pasteSlides(){const c=clip.slides.map(s=>{const n=JSON.parse(JSON.stringify(s));n.id=uid();n.els.forEach(e=>e.id=uid());return n});change('スライドの貼り付け',()=>D().slides.splice(cur+1,0,...c));cur++;drawAll()}
 function setLayout(lay){change('レイアウトの変更',()=>{const s=S(),L=VK.layouts[lay];const old=s.els;const used=new Set();
   const nw=L.ph.map(p=>{const m=old.find(e=>e.ph===p.ph&&!used.has(e.id));if(m){used.add(m.id);if(m.type==='box'&&p.type!=='ph')return Object.assign(m,{x:p.x,y:p.y,w:p.w,h:p.h,rot:0});if(m.type!=='box'&&p.type==='ph'){/* 図はそのまま枠に収める */return Object.assign(m,{x:p.x,y:p.y,w:p.w,h:p.h})}}return VK.phEl(p)});
   const rest=old.filter(e=>!used.has(e.id)&&!(e.type==='ph')&&!(e.type==='box'&&e.ph&&!e.text)).map(e=>{if(e.ph){e.ph=undefined}return e});
   s.layout=lay;s.els=nw.concat(rest)});sel=[];drawAll()}
 function resetLayout(){change('レイアウトに戻す',()=>{const L=VK.layouts[S().layout];S().els.forEach(e=>{const p=e.ph&&L.ph.find(q=>q.ph===e.ph);if(p){e.x=p.x;e.y=p.y;e.w=p.w;e.h=p.h;e.rot=0}})});say('枠をレイアウトの位置に戻しました')}

 /* ── 左の帯 ── */
 function renderStrip(){
  strip.replaceChildren();
  D().slides.forEach((s,i)=>{const c=el('div','vk-cell');c.dataset.i=i;const b=VK.thumb(s,D(),i);b.classList.toggle('cur',i===cur);b.setAttribute('aria-current',i===cur?'true':'false');b.tabIndex=i===cur?0:-1;
   b.onclick=()=>{goSlide(i)};b.oncontextmenu=ev=>{ev.preventDefault();goSlide(i);slideMenu(ev.clientX,ev.clientY)};
   c.draggable=true;c.addEventListener('dragstart',ev=>{ev.dataTransfer.setData('text/x-vk-slide',String(i));ev.dataTransfer.effectAllowed='move'});
   c.addEventListener('dragover',ev=>{if(!ev.dataTransfer.types.includes('text/x-vk-slide'))return;ev.preventDefault();const r=c.getBoundingClientRect();const after=ev.clientY>r.top+r.height/2;c.classList.toggle('drop-b',after);c.classList.toggle('drop-t',!after)});
   c.addEventListener('dragleave',()=>c.classList.remove('drop-b','drop-t'));
   c.addEventListener('drop',ev=>{ev.preventDefault();const after=c.classList.contains('drop-b');c.classList.remove('drop-b','drop-t');const f=+ev.dataTransfer.getData('text/x-vk-slide');let to=i+(after?1:0);if(f<to)to--;if(f===to)return;
    change('スライドの移動',()=>{const [m]=D().slides.splice(f,1);D().slides.splice(to,0,m)});cur=to;drawAll()});
   c.append(el('div','no',String(i+1)),b);strip.append(c)});
  const add=el('button','vk-btn add','＋ スライド');add.type='button';add.title='新しいスライド（'+CTRL+'+M）';add.onclick=ev=>{const r=add.getBoundingClientRect();layoutMenu(r.left,r.bottom+4,addSlide)};strip.append(add);
  requestAnimationFrame(()=>VK.thumbScale(strip));
 }
 function markStrip(){$$('.vk-cell',strip).forEach(c=>{const b=$('.vk-thumb',c);const on=+c.dataset.i===cur;b.classList.toggle('cur',on);b.setAttribute('aria-current',on);b.tabIndex=on?0:-1});const b=$('.vk-cell[data-i="'+cur+'"]',strip);b&&b.scrollIntoView({block:'nearest'})}
 function focusThumb(){const b=$('.vk-cell[data-i="'+cur+'"] .vk-thumb',strip);b&&b.focus()}

 /* ── 上の道具 ── */
 const T=(t,l,f,o)=>{const b=el('button','vk-btn',t);b.type='button';b.title=l;b.setAttribute('aria-label',l.replace(/（.*）/,''));b.onclick=f;tb.append(b);return b};
 const sep=()=>tb.append(el('span','sep'));
 const ttl=el('span','ttl');tb.append(ttl);
 T('▶ 発表','発表（F5、今の 1 枚から Shift+F5）',()=>app.present(cur));sep();
 const bUndo=T('↶','元に戻す（'+CTRL+'+Z）',()=>undo()),bRedo=T('↷','やり直し（'+CTRL+'+Y）',()=>redoF());sep();
 T('文字','文字の箱を追加',()=>addBox({text:'',w:480,h:100}));
 T('図形 ▾','図形を追加',ev=>shapeMenu(ev.currentTarget));
 T('画像','画像を追加（貼り付けでも入ります）',()=>fileIn.click());
 T('図 ▾','用意した図を追加',ev=>figMenu(ev.currentTarget));
 T('3D ▾','3D・動く図を追加',ev=>embedMenu(ev.currentTarget));
 T('表','表を追加',()=>addTable());sep();
 const bAlign=T('整列 ▾','そろえる・等間隔に並べる',ev=>alignMenu(ev.currentTarget));
 const bOrder=T('重ね順 ▾','前面・背面',ev=>orderMenu(ev.currentTarget));sep();
 T('レイアウト ▾','この 1 枚のレイアウト',ev=>{const r=ev.currentTarget.getBoundingClientRect();layoutMenu(r.left,r.bottom+4,setLayout,true)});
 const bSnap=T('吸着','吸着とガイド（ドラッグ中は Alt で一時解除）',()=>{snapOn=!snapOn;bSnap.setAttribute('aria-pressed',snapOn)});bSnap.setAttribute('aria-pressed','true');
 const bSafe=T('安全域','安全域の枠を表示',()=>{showSafe=!showSafe;bSafe.setAttribute('aria-pressed',showSafe);overlay()});bSafe.setAttribute('aria-pressed','true');sep();
 const bShare=T('公開に保存','公開ページに保存：このページを開く他の人にも見える（'+CTRL+'+Shift+S）',()=>shareSave());bShare.hidden=true;
 T('保存 ▾','保存（'+CTRL+'+S で上書き保存）',ev=>saveMenu(ev.currentTarget));
 T('?','ショートカットの一覧（?）',()=>help());

 /* 公開ページへの保存（kit/dbsave）。db が使えて編集の権限があるときだけ出る。HTML／JSON の保存は今までどおり */
 const SH=()=>app.share&&app.share.ok()&&!(window.VKOW&&VKOW.where()==='art')?app.share:null;/* 上書き保存ができるページでは、公開の保存（db）は出さない */
 function shareSave(){const sh=SH();if(sh)sh.save(say).then(syncShare)}
 function syncShare(){const sh=SH();bShare.hidden=!sh;if(!sh)return;const d=sh.dirty();bShare.textContent=d?'公開に保存 ●':'公開に保存';bShare.disabled=!d}
 if(app.share)app.share.onChange(()=>{if(root.isConnected)syncShare()});
 function syncTools(){const n=sels().length;bAlign.disabled=!n;bOrder.disabled=!n;ttl.textContent=D().title||'';}

 /* ── メニュー ── */
 let menuEl=null;
 function closeMenu(){if(menuEl){menuEl.remove();menuEl=null;document.removeEventListener('pointerdown',outside,true)}}
 function outside(ev){if(menuEl&&!menuEl.contains(ev.target))closeMenu()}
 function menu(x,y,items){closeMenu();const m=el('div','vk-menu');m.setAttribute('role','menu');
  items.forEach(it=>{if(it==='-'){m.append(el('hr'));return}if(it.label){m.append(el('div','lbl',esc(it.label)));return}
   const b=el('button','','<span>'+esc(it.t)+'</span>'+(it.k?'<kbd>'+esc(it.k)+'</kbd>':''));b.type='button';b.setAttribute('role','menuitem');b.disabled=!!it.off;b.onclick=()=>{closeMenu();it.f()};m.append(b)});
  document.body.append(m);const r=m.getBoundingClientRect();m.style.left=clamp(x,4,innerWidth-r.width-4)+'px';m.style.top=clamp(y,4,innerHeight-r.height-4)+'px';menuEl=m;
  setTimeout(()=>document.addEventListener('pointerdown',outside,true),0);const f=$('button:not(:disabled)',m);f&&f.focus();
  m.addEventListener('keydown',ev=>{const bs=$$('button:not(:disabled)',m);const i=bs.indexOf(document.activeElement);if(ev.key==='ArrowDown'){ev.preventDefault();bs[(i+1)%bs.length].focus()}if(ev.key==='ArrowUp'){ev.preventDefault();bs[(i-1+bs.length)%bs.length].focus()}if(ev.key==='Escape'){closeMenu();canvas.focus()}})}
 const at=b=>{const r=b.getBoundingClientRect();return [r.left,r.bottom+4]};
 function shapeMenu(b){menu(...at(b),[{t:'四角',f:()=>addShape('rect')},{t:'角丸の四角',f:()=>addShape('round')},{t:'楕円',f:()=>addShape('ellipse')},'-',{t:'線',f:()=>addShape('line')},{t:'矢印',f:()=>addShape('arrow')}])}
 function figMenu(b){const ks=Object.keys(VK.figs).filter(k=>!/^_/.test(k)&&!VK.figs[k].hidden);const ch=VK.chart?[{label:'編集できるグラフ'}].concat(Object.keys(VK.chart.TYPES).map(k=>({t:'グラフ：'+VK.chart.TYPES[k],f:()=>addChart(k)})),['-',{label:'図'}]):[];menu(...at(b),ch.concat(ks.length?ks.map(k=>({t:VK.figs[k].label||k,f:()=>addFig(k)})):[{t:'用意した図はありません',off:true,f:()=>{}}]))}
 function embedMenu(b){const lib=D().library||[];menu(...at(b),lib.map(it=>({t:it.title||it.src,f:()=>addEmbed(it)})).concat(lib.length?['-']:[],[{t:'場所を指定して追加…',f:()=>addEmbed(null)}]))}
 function alignMenu(b){const one=sels().length===1;menu(...at(b),[{label:one?'安全域に対して':'選んだものどうしで'},{t:'左にそろえる',f:()=>align('l')},{t:'左右の中央にそろえる',f:()=>align('c')},{t:'右にそろえる',f:()=>align('r')},'-',{t:'上にそろえる',f:()=>align('t')},{t:'上下の中央にそろえる',f:()=>align('m')},{t:'下にそろえる',f:()=>align('b')},'-',{t:'左右に等間隔',off:sels().length<3,f:()=>distribute('h')},{t:'上下に等間隔',off:sels().length<3,f:()=>distribute('v')}])}
 function orderMenu(b){menu(...at(b),orderItems())}
 const orderItems=()=>[{t:'最前面へ',k:CTRL+'+Shift+]',f:()=>order('front')},{t:'前面へ',k:CTRL+'+]',f:()=>order('fwd')},{t:'背面へ',k:CTRL+'+[',f:()=>order('bwd')},{t:'最背面へ',k:CTRL+'+Shift+[',f:()=>order('back')}];
 function layoutMenu(x,y,fn,mark){menu(x,y,Object.keys(VK.layouts).map(k=>({t:(mark&&S().layout===k?'● ':'')+VK.layouts[k].name,f:()=>fn(k)})).concat(mark?['-',{t:'枠をレイアウトの位置に戻す',f:resetLayout}]:[]))}
 function insertMenu(x,y){menu(x,y,[{label:'この枠に入れる'},{t:'画像…',f:()=>fileIn.click()}].concat(Object.keys(VK.figs).filter(k=>!/^_/.test(k)&&!VK.figs[k].hidden).map(k=>({t:'図：'+(VK.figs[k].label||k),f:()=>addFig(k)})),(D().library||[]).map(it=>({t:'3D：'+(it.title||it.src),f:()=>addEmbed(it)})),[{t:'3D：場所を指定…',f:()=>addEmbed(null)}]))}
 function saveMenu(b){const mb=(VK.size(D())/1048576).toFixed(1);menu(...at(b),[{label:'全体の大きさ '+mb+' MB'+(SH()&&SH().info()?'　'+SH().info():'')}].concat(SH()?[{t:'公開ページに保存（他の人にも見える）',k:CTRL+'+Shift+S',f:shareSave},{t:'公開ページの保存を消して元に戻す',f:()=>{if(confirm('公開ページに保存した内容をすべて消して、元の原稿に戻します。よろしいですか？'))SH().reset(say)}},'-']:[]).concat([{t:'上書き保存（'+app.where()+'）',k:CTRL+'+S',f:()=>app.save('html',say)},{t:'HTML をダウンロード（別のファイルとして。開くと発表・編集できる）',f:()=>app.save('dl',say)}].concat(window.VKOW&&VKOW.where()==='file'?[{t:'上書きするファイルを選び直す',f:async()=>{await VKOW.resetFile();app.save('html',say)}}]:[],app.lost()?[{t:'保存できなかった内容を JSON でダウンロード',f:()=>app.save('lost',say)}]:[],[{t:'PPTX で保存（PowerPoint で直せる）',off:!VK.pptx,f:()=>app.save('pptx',say)},{t:'JSON で保存（データだけ）',f:()=>app.save('json',say)},'-',{t:'PDF にする方法',f:()=>dialog('PDF にする方法','<p>HTML で保存したファイルをブラウザで開き、印刷（'+CTRL+'+P）で「PDF に保存」を選びます。用紙は自動で 16:9、1 枚 1 ページになり、段階表示の要素もすべて出ます。</p><p class="vk-hint">この画面（Claude のページ）の中からは印刷の画面を開けません。</p>')}])))}
 function ctxMenu(x,y){const n=sels().length;const e=sels()[0];
  if(!n){menu(x,y,[{t:'貼り付け',k:CTRL+'+V',off:!(clip&&clip.els),f:paste},'-',{t:'文字の箱を追加',f:()=>addBox({})},{t:'レイアウト…',f:()=>layoutMenu(x,y,setLayout,true)},{t:'すべて選ぶ',k:CTRL+'+A',f:()=>{sel=S().els.map(e=>e.id);overlay();renderPanel()}}]);return}
  menu(x,y,[].concat(e&&(e.type==='box'||e.type==='table')&&n===1?[{t:'文字を編集',k:'Enter',f:()=>enterText(e.id)},'-']:[],e&&e.type==='embed'&&n===1?[{t:'3D を操作する',f:()=>toggleLive(e.id)},'-']:[],canExplode(e)&&n===1?[{t:'部品に分ける',k:CTRL+'+Shift+G',f:explodeSel},'-']:[],
   n>1||sels().some(x=>x.grp)?[].concat(n>1?[{t:'まとめる（グループ化）',k:CTRL+'+G',f:groupSel}]:[],sels().some(x=>x.grp)?[{t:'まとまりを解く',k:CTRL+'+Shift+G',f:ungroupSel}]:[],['-']):[],sels().filter(x=>x.type!=='link').length===2?[{t:'線で結ぶ（矢印）',k:CTRL+'+Shift+K',f:connectSel},'-']:[],
   [{t:'切り取り',k:CTRL+'+X',f:()=>{copy();delSel('切り取り')}},{t:'コピー',k:CTRL+'+C',f:copy},{t:'貼り付け',k:CTRL+'+V',off:!(clip&&clip.els),f:paste},{t:'複製',k:CTRL+'+D',f:dup},{t:'削除',k:'Delete',f:()=>delSel()},'-'],
   orderItems(),['-',{t:'そろえる…',f:()=>alignMenu({getBoundingClientRect:()=>({left:x,bottom:y})})}]))}
 function slideMenu(x,y){menu(x,y,[{t:'新しいスライド…',k:CTRL+'+M',f:()=>layoutMenu(x,y,addSlide)},{t:'複製',k:CTRL+'+D',f:dupSlide},{t:'コピー',k:CTRL+'+C',f:()=>{clip={internal:true,slides:[JSON.parse(JSON.stringify(S()))]};say('スライドをコピーしました')}},{t:'貼り付け',k:CTRL+'+V',off:!(clip&&clip.slides),f:pasteSlides},{t:'削除',k:'Delete',f:delSlide},'-',{t:'上へ',k:CTRL+'+↑',off:cur===0,f:()=>moveSlide(-1)},{t:'下へ',k:CTRL+'+↓',off:cur===D().slides.length-1,f:()=>moveSlide(1)},'-',{t:'ここから発表',k:'Shift+F5',f:()=>app.present(cur)}])}
 let dlg=null;function closeDlg(){if(dlg){dlg.remove();dlg=null;canvas.focus()}}
 function dialog(title,html){closeDlg();dlg=el('div','vk-dlg');dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-label',title);
  const box=el('div','','<h2>'+esc(title)+'</h2>'+html);const c=el('button','vk-btn','閉じる');c.type='button';c.onclick=closeDlg;c.style.marginTop='12px';box.append(c);dlg.append(box);dlg.onclick=ev=>{if(ev.target===dlg)closeDlg()};document.body.append(dlg);c.focus()}
 function help(){const rows=[['クリック／Shift+クリック','選ぶ／選ぶものを足す'],['空いた所をドラッグ','囲んだものを選ぶ'],['ドラッグ','動かす（Shift で縦横だけ、Alt で吸着を一時解除）'],[CTRL+'+ドラッグ','複製して動かす'],['角・辺の □ をドラッグ','大きさ（Shift で縦横比を固定、'+CTRL+' で中心から。画像・図・3D は角で比率を固定）'],['上の ○ をドラッグ','回す（Shift で 15° ずつ、0°・90° の近くで止まる）'],['矢印／'+CTRL+'+矢印','8px／1px 動かす'],['Alt+← →','15° 回す（Shift を足すと 1°）'],['ダブルクリック／Enter／F2','文字を編集（Esc で終わる）。図の枠では入れる物を選ぶ'],['Tab／Shift+Tab','次・前の要素を選ぶ'],[CTRL+'+C／X／V／D','コピー／切り取り／貼り付け／複製'],['Delete','削除'],[CTRL+'+Z／'+CTRL+'+Y','元に戻す／やり直し'],[CTRL+'+] ／ [','前面へ／背面へ（Shift で最前面・最背面）'],[CTRL+'+A','すべて選ぶ'],[CTRL+'+M','新しいスライド'],['左の帯で ↑↓／'+CTRL+'+↑↓','スライドを選ぶ／並べ替える'],['F5／Shift+F5','最初から発表／今の 1 枚から発表'],[CTRL+'+S','上書き保存（Claude のページは新しい版に、手元のファイルは同じファイルに。使えない所はダウンロード）'],[CTRL+'+G','選んだものを 1 つのまとまりにする（グループ化）'],['まとまりをもう一度クリック／Esc','中の 1 つを選ぶ／まとまりに戻る'],[CTRL+'+Shift+G','まとまりを解く。図を 1 つ選んでいるときは部品（箱・線・文字）に分ける'],[CTRL+'+Shift+K','選んだ 2 つを矢印で結ぶ（動かすと線もついてくる）'],['?','この一覧']];
  dialog('操作の一覧（PowerPoint に合わせています）','<table>'+rows.map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>').join('')+'</table><p class="vk-hint">Figma と違い、Alt は「吸着の一時解除」、'+CTRL+' は「中心から大きさを変える」です。値は右のパネルに数字でも入れられます。</p>')}

 /* ── 右のパネル ── */
 function fld(lbl,input){const f=el('label','vk-fld');f.append(el('span','',esc(lbl)),input);return f}
 function num(v,on,o){const i=el('input','vk-in');i.type='number';i.value=Math.round(v*10)/10;i.step=o&&o.step||1;if(o&&o.min!=null)i.min=o.min;if(o&&o.max!=null)i.max=o.max;bindIn(i,()=>{const x=parseFloat(i.value);if(!isNaN(x))on(x)});return i}
 function txt(v,on,id,ta){const i=el(ta?'textarea':'input','vk-in');if(!ta)i.type='text';i.value=v==null?'':v;if(id)i.id=id;bindIn(i,()=>on(i.value));return i}
 function bindIn(i,apply){i.addEventListener('focus',()=>begin('値の変更'));i.addEventListener('input',()=>{begin('値の変更');apply();redrawLight()});i.addEventListener('change',()=>{apply();commit();draw()});i.addEventListener('blur',()=>{if(tx){commit();draw()}})}
 function redrawLight(){const keep=document.activeElement;slideEl=VK.renderSlide(S(),D(),{mode:'edit',page:cur+1});canvas.replaceChildren(slideEl,ov);VK.fit(slideEl);overlay();keep&&keep.focus&&keep.focus()}
 function seg(opts,v,on){const s=el('div','vk-seg');opts.forEach(([k,t,l])=>{const b=el('button','',esc(t));b.type='button';b.title=l||t;b.setAttribute('aria-pressed',k===v);b.onclick=()=>{change('値の変更',()=>on(k),true)};s.append(b)});return s}
 function chips(v,on,withNone){const w=el('div','vk-sw8');(withNone?['none']:[]).concat(COLORS).forEach(c=>{const b=el('button','vk-chip'+(c==='none'?' none':''));b.type='button';b.title=COLOR_NAMES[c];b.setAttribute('aria-label',COLOR_NAMES[c]);b.style.background=VK.col(c);b.setAttribute('aria-pressed',c===v);b.onclick=()=>change('色',()=>on(c),true);w.append(b)});return w}
 function sizeSel(v,on){const s=el('select','vk-in');Object.keys(SIZES).forEach(k=>{const o=el('option','',esc(SIZE_NAMES[k]+'（'+SIZES[k]+'）'));o.value=k;o.selected=k===v;s.append(o)});s.onchange=()=>change('文字の大きさ',()=>on(s.value),true);return s}
 function H3(t){panel.append(el('h3','',esc(t)))}
 /* グラフ（chart）の値のパネル：種類・見た目・軸・系列の値（表）・重ねる物。直すとその場で描き直す。細かい所は「定義（JSON）」で */
 const numOrNull=v=>{const t=String(v).trim();if(t==='')return null;const x=parseFloat(t.replace('−','-'));return isNaN(x)?undefined:x};
 const rowsOf=t=>String(t).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>l.split(/\s*[,，\t]\s*/));
 /* グラフの文字をその場で直す（ダブルクリック）。軸の名前・注・系列の名前・帯や基準の線や区域の名前・強調の点の説明と大きな数字・行の名前 */
 function chartTextField(e,p,i,node){const s=e.spec||{};const L=k=>(s[k]||[])[i];
  if(p==='xlabel'||p==='ylabel'){const a=p[0];return {get:()=>(s[a]||{}).label||'',set:v=>{s[a]=s[a]||{};if(v)s[a].label=v;else delete s[a].label},nm:p==='xlabel'?'横軸の名前':'縦軸の名前'}}
  if(p==='note')return {get:()=>s.note||'',set:v=>{if(v)s.note=v;else delete s.note},nm:'注'};
  if(p==='series'&&L('series'))return {get:()=>L('series').name||'',set:v=>L('series').name=v,nm:'系列の名前'};
  if(p==='row'&&L('rows'))return {get:()=>L('rows').name||'',set:v=>L('rows').name=v,nm:'行の名前'};
  const k={band:'bands',rule:'rules',zone:'zones'}[p];if(k&&L(k))return {get:()=>L(k).label||'',set:v=>{if(v)L(k).label=v;else delete L(k).label},nm:'名前'};
  if(p==='mark'&&L('marks')){const m=L('marks');const big=node&&m.big!=null&&node.textContent===String(m.big);
   return big?{get:()=>String(m.big),set:v=>{if(v)m.big=v;else delete m.big},nm:'大きな数字'}:{get:()=>(m.label||'').replace(/\n/g,'\\n'),set:v=>{const t=v.replace(/\\n/g,'\n');if(t)m.label=t;else delete m.label},nm:'説明（\\n で改行）'}}
  return null}
 function chartTextEdit(e,p,i,node){const f=chartTextField(e,p,i,node);if(!f){say('この部品の文字は、右のパネルで直します');return}
  const g=$('.el[data-id="'+e.id+'"] [data-part="'+p+'"]'+(i!=null?'[data-i="'+i+'"]':''),slideEl);const r=(g&&g.getBoundingClientRect)?g.getBoundingClientRect():{left:100,top:100,width:160,height:24};
  const inp=el('input','vk-in vk-ctext');inp.value=f.get();inp.setAttribute('aria-label',f.nm);inp.style.cssText='position:fixed;left:'+Math.max(4,r.left)+'px;top:'+Math.max(4,r.top+r.height/2-16)+'px;width:'+Math.max(140,Math.min(420,r.width+40))+'px;z-index:50';
  root.append(inp);inp.focus();inp.select&&inp.select();let done=false;
  const fin=ok=>{if(done)return;done=true;const v=inp.value;inp.remove();if(ok&&v!==f.get())change(f.nm,()=>f.set(v),true);canvas.focus({preventScroll:true})};
  inp.addEventListener('keydown',ev=>{if(ev.isComposing)return;if(ev.key==='Enter'){ev.preventDefault();fin(true)}if(ev.key==='Escape'){ev.preventDefault();fin(false)}});inp.addEventListener('blur',()=>fin(true));return inp}
 /* グラフに部品を足す（右のパネルの「＋」と、グラフの横に浮く「＋ 要素」の両方が使う）。足したらその部品を選ぶ */
 function chartAddKinds(e){const t=(e.spec||{}).type||'line';return (t!=='range'?[['series','系列']]:[['row','行']]).concat([['band','帯'],['rule','基準の線']],t!=='range'?[['mark','強調の点']]:[])}
 function chartAdd(e,k){const C=VK.chart;e.spec=e.spec||{};const n=VK.norm(e);const g=C.geom(e.spec,n.w,n.h);
  const mid=A=>A&&!A.cat&&isFinite(A.lo)&&isFinite(A.hi)?Math.round((A.lo+A.hi)/2*100)/100:50,span=A=>A&&!A.cat&&isFinite(A.lo)&&isFinite(A.hi)?A.hi-A.lo:100;
  const arr={series:'series',row:'rows',band:'bands',rule:'rules',mark:'marks'}[k],lbl={series:'系列',row:'行',band:'帯',rule:'基準の線',mark:'強調の点'}[k];
  change(lbl+'を足す',()=>{const S0=e.spec;const L=S0[arr]=S0[arr]||[];
   if(k==='series'){const b=L[L.length-1];L.push({name:'系列 '+(L.length+1),role:C.ROLES[L.length%4],data:b?JSON.parse(JSON.stringify(b.data)):[]})}
   if(k==='row'){const m=mid(g.X);L.push({name:'新しい行',segs:[[g.X.lo,m,'','main'],[m,g.X.hi,'','ok']]})}
   if(k==='band'){const m=mid(g.Y);L.push({axis:'y',from:m,to:Math.round((m+span(g.Y)*.15)*100)/100,label:'',tone:'ok'})}
   if(k==='rule')L.push({axis:'x',at:mid(g.X),label:'',tone:'ref'});
   if(k==='mark'){const P=C.points((S0.series||[])[0]||{data:[]});const q=P[Math.floor(P.length/2)]||[mid(g.X),mid(g.Y)];L.push({x:q[0],y:q[1],label:'ここ',tone:'main'})}},true);
  cpart={id:e.id,p:k,i:e.spec[arr].length-1};overlay();renderPanel();announcePart()}
 /* グラフの横に浮くボタン（PowerPoint のグラフの横の ＋・刷毛・データ） */
 const FAB_ICONS={add:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>',
  look:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5l5 5-7.5 7.5-5-5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 12l-2.5 2.5c-1 1-1 3.5-1 5.5 2 0 4.5 0 5.5-1L11.5 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  data:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M3.5 14.5h17M9.5 5v14" stroke="currentColor" stroke-width="1.5"/></svg>'};
 function chartFab(e){const f=el('div','vk-cfab');const room=e.x+e.w+48<=W;f.style.left=(room?e.x+e.w:e.x+e.w-48)+'px';f.style.top=Math.max(0,e.y)+'px';
  [['add','グラフの要素（凡例・注・軸の名前・足す）'],['look','見た目と種類'],['data','データの編集']].forEach(([k,t])=>{const b=el('button','',FAB_ICONS[k]);b.type='button';b.dataset.k=k;b.title=t;b.setAttribute('aria-label',t);
   b.addEventListener('pointerdown',ev=>{ev.stopPropagation();ev.preventDefault()});b.onclick=ev=>{ev.stopPropagation();chartFabMenu(e.id,k,b)};f.append(b)});return f}
 function chartFabMenu(id,k,b){const e=find(id);if(!e)return;const C=VK.chart;const s=e.spec=e.spec||{};const t=s.type||'line';const ck=on=>on?'✓ ':'　';
  if(k==='add'){const legOn=C.legendItems(s).length&&s.legend!=='none';
   const axT=(a,nm)=>{const A=s[a]||{};return {t:ck(!!A.label)+nm,f:()=>change(nm,()=>{const B=s[a]=s[a]||{};if(B.label){B._label=B.label;delete B.label}else{B.label=B._label||'名前';delete B._label}},true)}};
   menu(...at(b),[{label:'表示する物'},{t:ck(legOn)+'凡例',off:!C.legendItems(s).length,f:()=>change('凡例',()=>{if(legOn)s.legend='none';else delete s.legend},true)},
    {t:ck(!!s.note)+'注',f:()=>{const had=!!s.note;change('注',()=>{if(had)delete s.note;else s.note='注'},true);if(!had){cpart={id,p:'note',i:null};overlay();renderPanel();announcePart()}}},
    axT('x','横軸の名前')].concat(t!=='range'?[axT('y','縦軸の名前')]:[],['-',{label:'足す'}],chartAddKinds(e).map(([kk,l])=>({t:'＋ '+l,f:()=>chartAdd(e,kk)}))));return}
  if(k==='look'){const cur=s.look||C.DEFAULT_LOOK;menu(...at(b),[{label:'見た目'}].concat([['calm','白・落ち着いた色'],['rich','スライドの色'],['broadcast','紺の面（放送風）']].map(([v,l])=>({t:(cur===v?'● ':'　')+l,f:()=>change('見た目',()=>{s.look=v},true)})),
   ['-',{label:'種類'}],Object.keys(C.TYPES).map(v=>({t:(t===v?'● ':'　')+C.TYPES[v],f:()=>change('グラフの種類',()=>{s.type=v;C.fill(s)},true)}))));return}
  if(k==='data')chartData(e)}
 /* データの編集（PowerPoint の「データの編集」）：下に表を開く。1 マス 1 欄で日本語も入る。Tab・Enter で移り、表計算から貼り付けると広がる。
    表は見せ方で、定義（spec）が正。直すたびに VK.chart.fromTable で定義に戻して描き直す */
 let sheet=null;
 function closeSheet(){if(!sheet)return;if(tx)commit();sheet.el.remove();sheet=null;draw(true)}
 function chartData(e){openSheet(e.id)}
 function openSheet(id){const e=find(id);if(!e)return;if(sheet)sheet.el.remove();const C=VK.chart;
  const box=el('div','vk-sheet');box.setAttribute('role','dialog');box.setAttribute('aria-label','データの編集');
  sheet={el:box,id,tb:C.toTable(e.spec||{}),r:0,c:0};
  const hd=el('div','vk-sheet-h');hd.append(el('strong','','データの編集'),el('span','vk-hint','Tab・Enter で移ります。表計算から写して貼り付けると、表が広がります。'));
  const x=el('button','vk-btn','閉じる');x.type='button';x.onclick=()=>{closeSheet();canvas.focus()};hd.append(x);
  const tl=el('div','vk-sheet-t');const grid=el('div','vk-sheet-g');box.append(hd,tl,grid);root.append(box);
  const tb=()=>sheet.tb,kind=()=>sheet.tb.kind;const per={xy:1,cat:1,pairs:2,hist:3,range:0};
  const apply=label=>{const e2=find(id);if(!e2)return;begin(label||'データの編集');e2.spec=e2.spec||{};C.fromTable(e2.spec,tb());redrawLight()};
  const struct=(label,fn)=>{const e2=find(id);if(!e2)return;change(label,()=>{fn(tb());e2.spec=e2.spec||{};C.fromTable(e2.spec,tb())},true);if(sheet)build()};/* 空の行は表に残す（定義には入らない） */
  const btn=(t,f,off)=>{const b=el('button','vk-btn',t);b.type='button';b.disabled=!!off;b.onclick=f;tl.append(b)};
  function tools(){tl.replaceChildren();const k=per[kind()];
   btn('行を足す',()=>struct('行を足す',T=>{T.rows.splice(sheet.r+1,0,Array(T.head.length).fill(''));sheet.r++}));
   btn('行を消す',()=>struct('行を消す',T=>{T.rows.splice(sheet.r,1);sheet.r=Math.max(0,Math.min(sheet.r,T.rows.length-1))}),tb().rows.length<2);
   if(k){const nS=kind()==='xy'||kind()==='cat'?tb().head.length-1:tb().head.length/k;
    btn('系列を足す',()=>struct('系列を足す',T=>{const n=(kind()==='xy'||kind()==='cat'?T.head.length-1:T.head.length/k)+1;const nm='系列 '+n;const add=k===1?[nm]:k===2?[nm+'：x',nm+'：y']:[nm+'：左',nm+'：右',nm+'：数'];T.head.push(...add);T.rows.forEach(r=>r.push(...Array(k).fill('')))}));
    btn('この列の系列を消す',()=>struct('系列を消す',T=>{const off=kind()==='xy'||kind()==='cat'?1:0;const si=Math.floor((sheet.c-off)/k);if(si<0)return;const c0=off+si*k;T.head.splice(c0,k);T.rows.forEach(r=>r.splice(c0,k));sheet.c=Math.max(0,Math.min(sheet.c,T.head.length-1))}),nS<2||(kind()==='xy'||kind()==='cat')&&sheet.c<1)}}
  function build(){if(!sheet)return;tools();const T=tb();const t=el('table','vk-grid');const tr0=el('tr');tr0.append(el('th','vk-rn',''));
   const nameEditable=kind()==='xy'||kind()==='cat';
   T.head.forEach((h,c)=>{const th=el('th');if(nameEditable&&c>0){const i=el('input','vk-cell vk-hcell');i.value=h;i.setAttribute('aria-label','系列 '+c+' の名前');
     i.addEventListener('focus',()=>{sheet.r=-1;sheet.c=c});i.addEventListener('input',()=>{T.head[c]=i.value;apply('系列の名前')});i.addEventListener('change',()=>{commit();renderPanel()});th.append(i)}else th.textContent=h;tr0.append(th)});
   t.append(tr0);
   T.rows.forEach((row,r)=>{const tr=el('tr');tr.append(el('th','vk-rn',String(r+1)));row.forEach((v,c)=>{const td=el('td');const i=el('input','vk-cell');i.value=v==null?'':String(v);i.dataset.r=r;i.dataset.c=c;
     i.setAttribute('aria-label',(T.head[c]||'')+'、'+(r+1)+' 行目');if(kind()!=='range'||(c===1||c===2))i.inputMode='decimal';
     i.addEventListener('focus',()=>{sheet.r=r;sheet.c=c;i.select&&i.select()});
     i.addEventListener('input',()=>{T.rows[r][c]=i.value;apply()});i.addEventListener('change',()=>{commit();renderPanel()});
     i.addEventListener('paste',ev=>{const txt=(ev.clipboardData||window.clipboardData||{getData:()=>''}).getData('text');if(!/[\t\n]/.test(txt))return;ev.preventDefault();struct('貼り付け',T2=>C.pasteTable(T2,r,c,txt));focusCell(r,c)});
     i.addEventListener('keydown',ev=>{if(ev.isComposing)return;const k=ev.key;
      if(k==='Enter'){ev.preventDefault();commit();if(!ev.shiftKey&&r===T.rows.length-1){struct('行を足す',T2=>T2.rows.push(Array(T2.head.length).fill('')));focusCell(r+1,c)}else focusCell(r+(ev.shiftKey?-1:1),c)}
      else if(k==='ArrowDown'){ev.preventDefault();focusCell(r+1,c)}else if(k==='ArrowUp'){ev.preventDefault();focusCell(r-1,c)}
      else if(k==='Escape'){ev.preventDefault();closeSheet();canvas.focus()}});
     td.append(i);tr.append(td)});t.append(tr)});
   grid.replaceChildren(t)}
  function focusCell(r,c){if(!sheet)return;const i=$('.vk-cell[data-r="'+r+'"][data-c="'+c+'"]',box);if(i)i.focus()}
  sheet.build=build;sheet.focusCell=focusCell;build();focusCell(0,kind()==='xy'||kind()==='cat'?1:0);say('データの表を開きました。Tab・Enter で移ります')}
 function syncSheet(){if(!sheet)return;const e=find(sheet.id);if(!e){sheet.el.remove();sheet=null;return}sheet.tb=VK.chart.toTable(e.spec||{});sheet.build()}
 function chartPanel(e,n){const C=VK.chart;if(!C){panel.append(el('p','vk-warn','グラフの描き方（chart.js）がありません'));return}
  if(cpart&&cpart.id===e.id){chartPartPanel(e);return}
  const sp=()=>{if(!e.spec)e.spec={};return e.spec};const s=sp();const t=s.type||'line';
  panel.append(el('p','vk-hint','グラフの中をもう一度押すと、その部品（系列・軸・凡例・帯など）の書式に切り替わります。'));
  H3('グラフ');const ts=el('select','vk-in');Object.keys(C.TYPES).forEach(k=>{const o=el('option','',esc(C.TYPES[k]));o.value=k;o.selected=k===t;ts.append(o)});
  ts.onchange=()=>change('グラフの種類',()=>{sp().type=ts.value;C.fill(sp())},true);panel.append(fld('種類',ts));
  panel.append(seg([['calm','白・落ち着いた色'],['rich','スライドの色'],['broadcast','紺の面（放送風）']],s.look||C.DEFAULT_LOOK,v=>sp().look=v));
  panel.append(fld('題（読み上げ用）',txt(s.title||'',v=>sp().title=v)));
  /* 部品の一覧：押すとその部品を選ぶ（グラフの中を押すのと同じ） */
  H3('部品');const list=el('div','vk-parts');const item=(p,i)=>{const b=el('button','vk-btn',esc(C.partName(s,p,i)));b.type='button';b.onclick=()=>{cpart={id:e.id,p,i:i==null?null:i};overlay();renderPanel();announcePart()};list.append(b)};
  (s.series||[]).forEach((_,i)=>item('series',i));(s.rows||[]).forEach((_,i)=>item('row',i));
  item('axisx');if(t!=='range')item('axisy');if(s.note)item('note');if(C.legendItems(s).length)item('legend');
  (s.bands||[]).forEach((_,i)=>item('band',i));(s.rules||[]).forEach((_,i)=>item('rule',i));(s.marks||[]).forEach((_,i)=>item('mark',i));(s.zones||[]).forEach((_,i)=>item('zone',i));
  panel.append(list);
  H3('足す');const add=el('div','vk-parts');chartAddKinds(e).forEach(([k,lbl])=>{const b=el('button','vk-btn','＋ '+lbl);b.type='button';b.onclick=()=>chartAdd(e,k);add.append(b)});panel.append(add);
  const issues=C.check(s);if(issues.length)panel.append(el('p','vk-warn',esc(issues.join(' ／ '))));
  const det=el('details');det.append(el('summary','','定義（JSON）を直接直す'));const js=el('textarea','vk-in');js.rows=10;js.value=JSON.stringify(s,null,1);js.style.fontFamily='ui-monospace,monospace';js.style.fontSize='12px';
  const ap=el('button','vk-btn','JSON を当てる');ap.type='button';const msg=el('p','vk-hint','区域の形（points）や吹き出しの位置（dx・dy）など、上に無い項目もここで直せます。');
  ap.onclick=()=>{let v;try{v=JSON.parse(js.value)}catch(err){msg.className='vk-warn';msg.textContent='JSON を読めません：'+err.message;return}change('グラフの定義',()=>{e.spec=v},true)};det.append(js,ap,msg);panel.append(det)}
 /* 選んだ部品の書式（PowerPoint の「書式」ウィンドウに当たる）。部品ごとに要る欄だけを出す */
 function chartPartPanel(e){const C=VK.chart;const sp=()=>{if(!e.spec)e.spec={};return e.spec};const s=sp();const t=s.type||'line';const {p,i}=cpart;
  const head=el('div','vk-part');const nm=el('strong','',esc(C.partName(s,p,i)));const back=el('button','vk-btn','グラフ全体へ');back.type='button';back.onclick=()=>{cpart=null;overlay();renderPanel();announceSel()};
  head.append(nm,back);panel.append(head);
  const tones=(cur,on,list)=>{const w=el('div','vk-sw8');(list||['main','est','aux','fit','ok','warn','bad','ref']).forEach(r=>{const b=el('button','vk-chip');b.type='button';const nmr=C.ROLE_NAMES[r]||r;b.title=nmr;b.setAttribute('aria-label',nmr);b.style.background=C.color(s,r);b.setAttribute('aria-pressed',(cur||'')===r);b.onclick=()=>change('色',()=>on(r),true);w.append(b)});return w};
  const numF=(lbl,get,k)=>fld(lbl,txt(get()[k]==null?'':get()[k],v=>{const x=numOrNull(v);if(x===null)delete get()[k];else if(x!==undefined)get()[k]=x}));
  const txtF=(lbl,get,k,ta)=>{const f=txt(get()[k]==null?'':String(get()[k]),v=>{if(v==='')delete get()[k];else get()[k]=v},null,ta);if(ta)f.rows=2;return fld(lbl,f)};
  const del=(lbl,arr)=>{const b=el('button','vk-btn danger','この'+lbl+'を消す');b.type='button';b.onclick=()=>{change(lbl+'を消す',()=>{const L=sp()[arr];L.splice(i,1);if(!L.length)delete sp()[arr]},true);cpart=null;overlay();renderPanel();announceSel()};return b};
  const axis=(k)=>{const a=()=>{sp()[k]=sp()[k]||{};return sp()[k]};const A=s[k]||{};
   H3(k==='x'?'横軸':'縦軸');panel.append(fld('名前',txt(A.label||'',v=>a().label=v)),fld('単位',txt(A.unit||'',v=>a().unit=v)));
   if(t==='range'&&k==='y'){panel.append(el('p','vk-hint','縦の並びは行です。行を押すと名前と区切りを直せます。'));return}
   if(A.cats){const ta=txt((A.cats||[]).map(c=>String(c).replace(/\n/g,'\\n')).join('\n'),v=>a().cats=String(v).split('\n').map(x=>x.replace(/\\n/g,'\n')).filter(x=>x.trim()!==''),null,true);ta.rows=Math.min(6,(A.cats||[]).length+1);panel.append(fld('項目（1 行に 1 つ。\\n で改行）',ta));return}
   const g=el('div','vk-grid2');const mm=(f)=>txt(A[f]==null?'':A[f],v=>{const x=numOrNull(v);if(x===null){delete a()[f];if(f==='min'||f==='max')delete a().ticks}else if(x!==undefined)a()[f]=x});
   g.append(fld('最小（空＝自動）',mm('min')),fld('最大（空＝自動）',mm('max')));panel.append(g);
   const r=el('div','vk-row');const lb=el('button','vk-btn','対数の目盛り');lb.type='button';lb.setAttribute('aria-pressed',!!A.log);lb.onclick=()=>change('対数の目盛り',()=>{a().log=!a().log},true);r.append(lb);panel.append(r);
   panel.append(numF('小数の桁（空＝自動）',a,'dec'))};
  if(p==='series'){const se=(s.series||[])[i];if(!se){cpart=null;return}const S2=()=>sp().series[i];
   panel.append(fld('名前',txt(se.name||'',v=>S2().name=v)));
   H3('色');panel.append(tones(se.color?null:(se.role||'main'),r=>{S2().role=r;delete S2().color}));
   if(t==='line'||t==='scatter'){H3('線と点');const r=el('div','vk-row');(t==='line'?[['area','線の下を塗る'],['dash','破線'],['points','点を打つ']]:[['line','線で結ぶ'],['dash','破線']]).forEach(([k,l])=>{const b=el('button','vk-btn',l);b.type='button';b.setAttribute('aria-pressed',!!se[k]);b.onclick=()=>change(l,()=>{S2()[k]=!S2()[k]},true);r.append(b)});panel.append(r)}
   H3('値');{const ob=el('button','vk-btn','表で編集する（全系列）');ob.type='button';ob.onclick=()=>openSheet(e.id);panel.append(ob)}const cat=t==='bar'||t==='barh';const dt=cat?(se.data||[]).map(v=>Array.isArray(v)?v[v.length-1]:v).join('\n'):t==='hist'?(se.data||[]).map(d=>d.join(', ')).join('\n'):(se.data||[]).map(q=>q.join(', ')).join('\n');
   const ta=txt(dt,v=>{const rows=rowsOf(v);S2().data=cat?rows.map(r=>parseFloat(r[0])):rows.map(r=>r.map(Number)).filter(r=>r.length>=2&&r.every(isFinite))},null,true);ta.rows=Math.min(10,Math.max(3,(se.data||[]).length));ta.setAttribute('aria-label','系列 '+(i+1)+' の値');
   panel.append(fld(cat?'項目の順に 1 行に 1 つ':t==='hist'?'区間（左, 右, 数）を 1 行に 1 つ':'x, y を 1 行に 1 組',ta));
   if((s.series||[]).length>1)panel.append(del('系列','series'))}
  else if(p==='axisx'||p==='xlabel')axis('x');
  else if(p==='axisy'||p==='ylabel')axis('y');
  else if(p==='legend'){H3('凡例');const lg=el('select','vk-in');[['auto','自動'],['top','上'],['inline','線の端に名前'],['right','右'],['none','出さない']].forEach(([k,l])=>{const o=el('option','',l);o.value=k;o.selected=(s.legend||'auto')===k;lg.append(o)});lg.onchange=()=>change('凡例',()=>{if(lg.value==='auto')delete sp().legend;else sp().legend=lg.value},true);panel.append(fld('置き場所',lg))}
  else if(p==='note'){H3('注');panel.append(txtF('文',sp,'note',true))}
  else if(p==='band'){const B=()=>sp().bands[i];if(!(s.bands||[])[i]){cpart=null;return}
   panel.append(seg([['y','横の帯（縦軸の範囲）'],['x','縦の帯（横軸の範囲）']],B().axis||'y',v=>B().axis=v));const g=el('div','vk-grid2');g.append(numF('から',B,'from'),numF('まで',B,'to'));panel.append(g);
   panel.append(txtF('名前',B,'label'));H3('色');panel.append(tones(B().tone||'ok',r=>B().tone=r));panel.append(numF('濃さ（0〜1）',B,'op'));panel.append(del('帯','bands'))}
  else if(p==='rule'){const Rl=()=>sp().rules[i];if(!(s.rules||[])[i]){cpart=null;return}
   panel.append(seg([['x','縦の線（横軸の値）'],['y','横の線（縦軸の値）']],Rl().axis||'x',v=>Rl().axis=v));panel.append(numF('値',Rl,'at'),txtF('名前',Rl,'label'));H3('色');panel.append(tones(Rl().tone||'ref',r=>Rl().tone=r));panel.append(del('基準の線','rules'))}
  else if(p==='mark'){const M=()=>sp().marks[i];if(!(s.marks||[])[i]){cpart=null;return}
   const g=el('div','vk-grid2');g.append(numF('x',M,'x'),numF('y',M,'y'));panel.append(g);panel.append(txtF('大きな数字',M,'big'),txtF('説明（\\n で改行）',M,'label',true));
   H3('色');panel.append(tones(M().tone||'main',r=>M().tone=r));panel.append(del('強調の点','marks'))}
  else if(p==='zone'){const Z=()=>sp().zones[i];if(!(s.zones||[])[i]){cpart=null;return}
   panel.append(txtF('名前',Z,'label'));H3('色');panel.append(tones(Z().tone||'ok',r=>Z().tone=r));panel.append(numF('濃さ（0〜1）',Z,'op'));
   panel.append(el('p','vk-hint','区域の形（頂点）は、グラフ全体の「定義（JSON）」の points で直します。'));panel.append(del('区域','zones'))}
  else if(p==='row'){const Rw=()=>sp().rows[i];if(!(s.rows||[])[i]){cpart=null;return}
   panel.append(txtF('名前',Rw,'name'));const ta=txt((Rw().segs||[]).map(g=>g.join(' ')).join('\n'),v=>{Rw().segs=rowsOf(v.replace(/[ 　]+/g,',')).filter(q=>q.length>=2).map(q=>[+q[0],+q[1],q[2]||'',q[3]||'main'])},null,true);ta.rows=Math.max(3,(Rw().segs||[]).length);
   panel.append(fld('区切り（1 行に 1 つ：から まで 名前 色）',ta));panel.append(el('p','vk-hint','色は main・est・aux・ok・warn・bad・ref。'));if((s.rows||[]).length>1)panel.append(del('行','rows'))}
  const issues=C.check(s);if(issues.length)panel.append(el('p','vk-warn',esc(issues.join(' ／ '))));
  panel.append(el('p','vk-hint','直すと、その場で描き直します。'+CTRL+'+Z で戻せます。'))}
 function renderPanel(){
  if(document.activeElement&&panel.contains(document.activeElement)&&tx)return;
  panel.replaceChildren();const list=sels();
  if(!list.length){
   H3('このスライド');const ls=el('select','vk-in');Object.keys(VK.layouts).forEach(k=>{const o=el('option','',esc(VK.layouts[k].name));o.value=k;o.selected=k===S().layout;ls.append(o)});ls.onchange=()=>setLayout(ls.value);panel.append(fld('レイアウト',ls));
   const rb=el('button','vk-btn','枠をレイアウトの位置に戻す');rb.type='button';rb.onclick=resetLayout;rb.style.marginTop='6px';panel.append(rb);
   H3('資料全体');panel.append(fld('表題（保存するファイルの名前にも使う）',txt(D().title,v=>{D().title=v;syncTools()})),fld('下の帯の文字',txt(D().footer,v=>{D().footer=v})));
   {const fs=el('select','vk-in');const cur=D().pptxFont||'Yu Gothic UI';(VK.PPTX_FONTS||['Yu Gothic UI']).concat((VK.PPTX_FONTS||[]).includes(cur)?[]:[cur]).forEach(f=>{const o=el('option','',esc(f));o.value=f;o.selected=f===cur;fs.append(o)});fs.onchange=()=>change('PPTX の書体',()=>{if(fs.value==='Yu Gothic UI')delete D().pptxFont;else D().pptxFont=fs.value},true);panel.append(fld('PPTX の書体（PowerPoint で開くパソコンにある書体）',fs))}
   const n=S().els.filter(e=>e.step>0).length;
   panel.append(el('p','vk-hint','要素を選ぶと、位置・大きさ・色・出る順を変えられます。'+(n?'このスライドには段階表示の要素が '+n+' 個あります。':'')+'<br>？ で操作の一覧を出せます。'));
   const bad=slideEl?$$('.el.over',slideEl).length:0;if(bad)panel.append(el('p','vk-warn','文字が入りきらない箱が '+bad+' 個あります（最小 '+MIN_FONT+'px まで縮めても入りません）。'));
   return}
  if(list.length>1){const fg=fullGroups();H3(fg.length===1&&list.every(e=>e.grp===fg[0])?'まとまり（'+list.length+' 個）':list.length+' 個を選んでいます');
   {const gr=el('div','vk-grid2');const b1=el('button','vk-btn','まとめる');b1.type='button';b1.title=CTRL+'+G';b1.disabled=fg.length===1&&list.every(e=>e.grp===fg[0]);b1.onclick=groupSel;
    const b2=el('button','vk-btn','まとまりを解く');b2.type='button';b2.title=CTRL+'+Shift+G';b2.disabled=!list.some(e=>e.grp);b2.onclick=ungroupSel;gr.append(b1,b2);gr.style.marginBottom='8px';panel.append(gr)}
   const g=el('div','vk-grid3');[['l','左'],['c','左右中央'],['r','右'],['t','上'],['m','上下中央'],['b','下']].forEach(([k,t])=>{const b=el('button','vk-btn',t);b.type='button';b.onclick=()=>align(k);g.append(b)});panel.append(g);
   const g2=el('div','vk-grid2');g2.style.marginTop='6px';[['h','左右に等間隔'],['v','上下に等間隔']].forEach(([k,t])=>{const b=el('button','vk-btn',t);b.type='button';b.disabled=list.length<3;b.onclick=()=>distribute(k);g2.append(b)});panel.append(g2);
   H3('重ね順');panel.append(orderRow());
   H3('出る順（発表のとき）');panel.append(num(list[0].step||0,v=>list.forEach(e=>e.step=clamp(Math.round(v),0,20)),{min:0,max:20}));
   return}
  const e=list[0];const n=VK.norm(e);
  if(e.type==='chart'&&cpart&&cpart.id===e.id){chartPartPanel(e);return}
  H3(TYPE_NAMES[e.type]+(e.ph?'（レイアウトの枠）':''));
  if(e.type!=='link'){const g=el('div','vk-grid2');g.append(fld('X',num(n.x,v=>e.x=v)),fld('Y',num(n.y,v=>e.y=v)),fld('幅',num(n.w,v=>{const r=n.w/n.h;e.w=Math.max(8,v);if(keepR.checked)e.h=R(e.w/r)},{min:8})),fld('高さ',num(n.h,v=>{const r=n.w/n.h;e.h=Math.max(8,v);if(keepR.checked)e.w=R(e.h*r)},{min:8})));panel.append(g);
  const keepR=el('input');keepR.type='checkbox';keepR.checked=['image','embed','fig'].includes(e.type);const kl=el('label','vk-row');kl.append(keepR,document.createTextNode('縦横比を保つ'));panel.append(kl);
  panel.append(fld('回転（°）',num(n.rot||0,v=>{e.rot=clamp(v,-180,180)},{min:-180,max:180})));}
  if(e.type==='box'){
   H3('形');panel.append(seg([['none','なし'],['rect','四角'],['round','角丸'],['ellipse','楕円']],n.shape,v=>{e.shape=v;if(v!=='none'&&(!e.fill||e.fill==='none'))e.fill='acc-weak'}));
   if(n.shape!=='none'){H3('塗り');panel.append(chips(n.fill,v=>e.fill=v,true));H3('線');panel.append(chips(n.stroke,v=>e.stroke=v,true));panel.append(fld('線の太さ',num(n.sw,v=>e.sw=clamp(v,0,24),{min:0,max:24})))}
   H3('文字');const tA=txt(n.text,v=>{e.text=v},null,true);tA.rows=4;tA.setAttribute('aria-label','文字');panel.append(tA);
   panel.append(fld('大きさ',sizeSel(n.size,v=>e.size=v)));
   panel.append(el('div','vk-hint','色'));panel.append(chips(n.color,v=>e.color=v));
   const r=el('div','vk-row');r.append(seg([['left','左'],['center','中'],['right','右']],n.align,v=>e.align=v),seg([['top','上'],['middle','中'],['bottom','下']],n.valign,v=>e.valign=v));panel.append(r);
   const r2=el('div','vk-row');const bb=el('button','vk-btn','太字');bb.type='button';bb.setAttribute('aria-pressed',!!n.bold);bb.onclick=()=>change('太字',()=>e.bold=!e.bold,true);
   const bl=el('button','vk-btn','箇条書き');bl.type='button';bl.setAttribute('aria-pressed',!!n.list);bl.onclick=()=>change('箇条書き',()=>e.list=!e.list,true);r2.append(bb,bl);panel.append(r2);
   if(slideEl&&$('.el.over[data-id="'+e.id+'"]',slideEl))panel.append(el('p','vk-warn','最小 '+MIN_FONT+'px まで縮めても入りません。文字を減らすか、箱を広げてください。'));
   else panel.append(el('p','vk-hint','入りきらないときは、文字の大きさを保ったまま自動で縮めます（最小 '+MIN_FONT+'px）。'));
  }
  if(e.type==='line'){H3('線');panel.append(chips(n.stroke,v=>e.stroke=v));panel.append(fld('太さ',num(n.sw,v=>e.sw=clamp(v,1,24),{min:1,max:24})));
   panel.append(seg([['none','矢印なし'],['end','片側'],['both','両側']],n.arrow,v=>e.arrow=v));const r=el('div','vk-row');const b=el('button','vk-btn','破線');b.type='button';b.setAttribute('aria-pressed',!!n.dash);b.onclick=()=>change('破線',()=>e.dash=!e.dash,true);r.append(b);panel.append(r)}
  if(e.type==='link'){H3('結ぶ線');panel.append(fld('始まり（要素の名前.点）',txt(n.from,v=>e.from=v)),fld('終わり',txt(n.to,v=>e.to=v)));panel.append(chips(n.stroke,v=>e.stroke=v));
   panel.append(fld('太さ',num(n.sw,v=>e.sw=clamp(v,1,12),{min:1,max:12})));panel.append(seg([['straight','まっすぐ'],['elbow','かぎ形']],n.route,v=>e.route=v));panel.append(seg([['end','矢印'],['both','両矢印'],['none','線だけ'],['dot','点'],['odot','先に点']],n.arrow,v=>e.arrow=v));
   const r=el('div','vk-row');const b=el('button','vk-btn','破線');b.type='button';b.setAttribute('aria-pressed',!!n.dash);b.onclick=()=>change('破線',()=>e.dash=!e.dash,true);r.append(b);panel.append(r);
   panel.append(el('p','vk-hint','結んだ要素を動かすと、線もついてきます。点を書かないと、相手の方を向いた縁に付きます。点の名前は、辺の t・b・l・r（上・下・左・右）・c（中心）、比の数（例 e12.1,0.4）、画像の anchors か図の anchors にあるもの。'))}
  if(e.type==='image'){H3('画像');panel.append(seg([['contain','全体を見せる'],['cover','枠を埋める']],n.fit,v=>e.fit=v));panel.append(fld('代わりの文（読み上げ用）',txt(n.alt,v=>e.alt=v)))}
  if(e.type==='fig'&&/^_/.test(e.name)){H3(e.label||'図の線画');panel.append(el('p','vk-hint','図を部品に分けたときの残り（曲線や波形など）です。動かす・大きさを変える・消すはできます。'))}
  if(e.type==='fig'&&!/^_/.test(e.name)){const f=VK.figs[e.name];H3('図の値と文言'+(f?'：'+(f.label||e.name):''));const p=Object.assign({},f&&f.params||{},e.params||{});const labels=f&&f.labels||{};
   if(canExplode(e)){const xb=el('button','vk-btn','部品に分ける（箱・線・文字）');xb.type='button';xb.title=CTRL+'+Shift+G';xb.onclick=explodeSel;panel.append(xb)}
   Object.keys(p).forEach(k=>{const v=p[k];const set=x=>{e.params=Object.assign({},e.params||{},{[k]:x})};panel.append(fld(labels[k]||k,typeof v==='number'?num(v,set,{step:'any'}):txt(v,set)))});
   if(f&&f.note)panel.append(el('p','vk-hint',esc(f.note)))}
  if(e.type==='chart')chartPanel(e,n);
  if(e.type==='embed'){H3('3D・動く図');panel.append(fld('ページの場所（URL か、資料からの相対パス）',txt(n.src,v=>e.src=v,'vk-p-src')),fld('名前（読み上げ用）',txt(n.title,v=>e.title=v)));
   const lv=el('button','vk-btn','3D を操作する');lv.type='button';lv.onclick=()=>toggleLive(e.id);panel.append(lv);
   panel.append(el('p','vk-hint','編集中は枠ごと動かせます。中の 3D を回すときは「3D を操作する」かダブルクリック。'))}
  if(e.type==='table'){H3('表');panel.append(fld('文字の大きさ',sizeSel(n.size,v=>e.size=v)));const g=el('div','vk-grid2');
   [['行を足す',()=>e.rows.push(e.rows[0].map(()=>''))],['列を足す',()=>e.rows.forEach(r=>r.push(''))],['最後の行を消す',()=>{if(e.rows.length>1)e.rows.pop()}],['最後の列を消す',()=>{if(e.rows[0].length>1)e.rows.forEach(r=>r.pop())}]].forEach(([t,f])=>{const b=el('button','vk-btn',t);b.type='button';b.onclick=()=>change('表',f,true);g.append(b)});panel.append(g);
   panel.append(el('p','vk-hint','ダブルクリックでマスの文字を直せます。1 行目は見出しになります。'))}
  if(e.type==='ph'){panel.append(el('p','vk-hint','レイアウトの図の枠です。ダブルクリックするか、選んだまま上の「画像・図・3D」を押すと、この枠の位置と大きさで入ります。'))}
  H3('重ね順');panel.append(orderRow());
  H3('出る順（発表のとき）');panel.append(num(n.step||0,v=>e.step=clamp(Math.round(v),0,20),{min:0,max:20}));panel.append(el('p','vk-hint','0 は最初から表示。1, 2, 3… の順に → で出ます。'));
  const del=el('button','vk-btn','削除');del.type='button';del.onclick=()=>delSel();del.style.marginTop='12px';panel.append(del);
 }
 function orderRow(){const g=el('div','vk-grid4');[['front','最前面'],['fwd','前面'],['bwd','背面'],['back','最背面']].forEach(([k,t])=>{const b=el('button','vk-btn',t);b.type='button';b.style.padding='0 4px';b.onclick=()=>order(k);g.append(b)});return g}
 /* グラフの部品の枠（描いた SVG の <g data-part> の外接の箱。回したグラフでは出さない） */
 function partBox(e,c){if(e.rot||!slideEl)return null;const q='[data-part="'+c.p+'"]'+(c.i!=null?'[data-i="'+c.i+'"]':':not([data-i])');const ns=$$('.el[data-id="'+e.id+'"] '+q,slideEl);let b=null;
  ns.forEach(n=>{let r;try{r=n.getBBox()}catch(_){return}if(!r||!(r.width||r.height))return;b=b?{x:Math.min(b.x,r.x),y:Math.min(b.y,r.y),x2:Math.max(b.x2,r.x+r.width),y2:Math.max(b.y2,r.y+r.height)}:{x:r.x,y:r.y,x2:r.x+r.width,y2:r.y+r.height}});
  return b?{x:b.x,y:b.y,w:b.x2-b.x,h:b.y2-b.y}:null}
 function announcePart(){const e=find(cpart.id);if(!e)return;speak(VK.chart.partName(e.spec||{},cpart.p,cpart.i)+'を選択。Esc でグラフ全体に戻る')}
 function announceSel(){const l=sels();if(!l.length){speak('選択なし');return}if(l.length>1){const fg=fullGroups();speak(fg.length===1&&l.every(e=>e.grp===fg[0])?'まとまり（'+l.length+'個）を選択。もう一度押すと中の1つ':l.length+'個を選択');return}const e=VK.norm(l[0]);speak(TYPE_NAMES[e.type]+(e.text?'「'+e.text.slice(0,20)+'」':'')+'、X '+Math.round(e.x)+'、Y '+Math.round(e.y)+'、幅 '+Math.round(e.w)+'、高さ '+Math.round(e.h))}

 /* ── ノート ── */
 nta.addEventListener('focus',()=>begin('ノート'));nta.addEventListener('input',()=>{S().notes=nta.value});nta.addEventListener('blur',()=>{S().notes=nta.value;commit()});

 /* ── 出し入れ ── */
 const ro=new ResizeObserver(()=>{fitCanvas();VK.thumbScale(strip)});
 E.part=()=>cpart;E.textEdit=(p,i)=>{const e=find(sel[0]);if(e)return chartTextEdit(e,p,i==null?null:i,null)};E.sheet=()=>sheet;E.pickPart=(p,i)=>{if(sel.length===1){cpart={id:sel[0],p,i:i==null?null:i};overlay();renderPanel()}};E.go=i=>goSlide(i);E.select=id=>{sel=id?[id]:[];cpart=null;overlay();renderPanel();syncTools()};E.panel=panel;E.slide=()=>S();
 E.mount=function(at){cur=clamp(at||0,0,D().slides.length-1);sel=[];document.body.append(root);addEventListener('keydown',key);ro.observe(sw);drawAll();fitCanvas();syncUndo();canvas.focus({preventScroll:true});say('編集モード：? で操作の一覧')};
 E.unmount=function(){if(editing)exitText();if(tx)commit();closeMenu();removeEventListener('keydown',key);ro.disconnect();root.remove()};
 E.index=()=>cur;E.root=root;
 return E;
};
})();
