/* kit/slides deck.js — スライドの型・描画・発表・保存。編集は editor.js。
   正のデータは JSON（#vk-deck）。DOM は描画した結果で、保存のときは JSON を書き出す。 */
(function(){
'use strict';
const VK=window.VK=window.VK||{};VK.figs=VK.figs||{};
const W=1280,H=720,SAFE={x:48,y:40};
const SIZES={title:56,h:36,lead:30,body:26,small:20,note:16,mini:14,tiny:12};
const SIZE_NAMES={title:'表題',h:'見出し',lead:'大きめ',body:'本文',small:'小さめ',note:'注記',mini:'図の字',tiny:'図の細字'};
const MIN_FONT=16;
const COLORS=['fg','mute','acc','acc2','warn','ok','surface','acc-weak','line','bg'];
const COLOR_NAMES={fg:'文字',mute:'薄い文字',acc:'強調（紺）',acc2:'第2の強調（緑）',warn:'注意（橙）',ok:'良い（緑）',surface:'面（薄灰）','acc-weak':'面（薄紺）',line:'線（灰）',bg:'背景',none:'なし'};
Object.assign(VK,{W,H,SAFE,SIZES,SIZE_NAMES,MIN_FONT,COLORS,COLOR_NAMES});
const uid=VK.uid=()=>'e'+Math.random().toString(36).slice(2,9);
const col=VK.col=t=>(!t||t==='none')?'transparent':(t[0]==='#'?t:'var(--c-'+t+')');
const esc=VK.esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
VK.$=$;VK.$$=$$;
const el=VK.h=(t,c,html)=>{const e=document.createElement(t);if(c)e.className=c;if(html!=null)e.innerHTML=html;return e};

/* ── レイアウト（プレースホルダーの枠と飾り） ── */
const T={x:64,y:40,w:1152,h:92};  /* 上の行は結論の 1 文（キーメッセージ）。2 行まで入る高さ */
VK.layouts={
 title:{name:'表紙',ph:[
  {ph:'kicker',x:96,y:196,w:1000,h:44,size:'small',color:'acc',bold:true,hint:'会の名前・分類'},
  {ph:'title',x:96,y:244,w:1088,h:180,size:'title',bold:true,valign:'bottom',hint:'表題を入力'},
  {ph:'sub',x:96,y:448,w:1088,h:96,size:'body',color:'mute',hint:'副題・日付・名前'}],
  deco:[{k:'rect',x:96,y:180,w:72,h:6,fill:'acc'}],foot:false},
 section:{name:'章の扉',ph:[
  {ph:'num',x:96,y:240,w:300,h:56,size:'h',color:'acc',bold:true,hint:'01'},
  {ph:'title',x:96,y:300,w:1088,h:120,size:'title',bold:true,hint:'章の名前'}],
  deco:[{k:'rect',x:0,y:0,w:24,h:720,fill:'acc'}],foot:true},
 content:{name:'表題＋本文',ph:[
  {ph:'title',...T,size:'lead',bold:true,valign:'middle',hint:'このページの結論を 1 文で'},
  {ph:'body',x:64,y:164,w:1152,h:484,size:'body',list:true,hint:'本文を入力（1 行＝1 項目、行頭に空白 2 つで下の階層）'}],
  deco:[{k:'rect',x:64,y:140,w:56,h:5,fill:'acc'}],foot:true},
 two:{name:'左右 2 段',ph:[
  {ph:'title',...T,size:'lead',bold:true,valign:'middle',hint:'このページの結論を 1 文で'},
  {ph:'left',x:64,y:164,w:552,h:484,size:'body',list:true,hint:'左の段'},
  {ph:'right',x:664,y:164,w:552,h:484,size:'body',list:true,hint:'右の段'}],
  deco:[{k:'rect',x:64,y:140,w:56,h:5,fill:'acc'}],foot:true},
 figtext:{name:'説明＋図',ph:[
  {ph:'title',...T,size:'lead',bold:true,valign:'middle',hint:'このページの結論を 1 文で'},
  {ph:'body',x:64,y:164,w:440,h:484,size:'body',list:true,hint:'説明'},
  {ph:'figure',type:'ph',x:536,y:164,w:680,h:484,hint:'図・画像・3D を入れる\n（ダブルクリック）'}],
  deco:[{k:'rect',x:64,y:140,w:56,h:5,fill:'acc'}],foot:true},
 full:{name:'大きな図',ph:[
  {ph:'title',...T,size:'lead',bold:true,valign:'middle',hint:'このページの結論を 1 文で'},
  {ph:'figure',type:'ph',x:64,y:164,w:1152,h:484,hint:'図・画像・3D を入れる\n（ダブルクリック）'}],
  deco:[{k:'rect',x:64,y:140,w:56,h:5,fill:'acc'}],foot:true},
 titleonly:{name:'表題だけ',ph:[{ph:'title',...T,size:'lead',bold:true,valign:'middle',hint:'このページの結論を 1 文で'}],deco:[{k:'rect',x:64,y:140,w:56,h:5,fill:'acc'}],foot:true},
 blank:{name:'白紙',ph:[],deco:[],foot:true}
};
VK.phEl=function(p){
 const e={id:uid(),ph:p.ph,x:p.x,y:p.y,w:p.w,h:p.h,rot:0};
 if(p.type==='ph')return Object.assign(e,{type:'ph',hint:p.hint});
 return Object.assign(e,{type:'box',shape:'none',fill:'none',stroke:'none',sw:2,text:'',size:p.size||'body',color:p.color||'fg',bold:!!p.bold,align:p.align||'left',valign:p.valign||'top',list:!!p.list,hint:p.hint});
};
VK.newSlide=function(lay){lay=VK.layouts[lay]?lay:'content';return {id:uid(),layout:lay,notes:'',els:VK.layouts[lay].ph.map(VK.phEl)}};
/* 要素の既定値 */
VK.defaults={
 box:{shape:'none',fill:'none',stroke:'none',sw:2,text:'',size:'body',color:'fg',bold:false,align:'left',valign:'top',list:false,radius:12},
 line:{stroke:'fg',sw:3,arrow:'end',dash:false},
 image:{fit:'contain',alt:''},fig:{params:{}},chart:{spec:{}},link:{stroke:'acc',sw:2.5,dash:false,route:'straight',arrow:'dot'},embed:{src:'',title:'',poster:''},table:{rows:[['見出し','見出し'],['',''],['','']],size:'small'},ph:{}
};
VK.norm=function(e){return Object.assign({rot:0,step:0},VK.defaults[e.type]||{},e)};

/* ── 描画 ── */
function lines(text,list){
 const out=[];String(text||'').split('\n').forEach(l=>{
  if(list){const sub=/^(\s{2,}|\t)/.test(l);const t=l.replace(/^\s+/,'');out.push('<span class="ln'+(sub?' sub':'')+(t?'':' blank')+'">'+(esc(t)||'&#8203;')+'</span>')}
  else out.push('<span class="ln">'+(esc(l)||'&#8203;')+'</span>')});
 return out.join('');
}
VK.textHTML=lines;
function figSVG(e){const f=VK.figs[e.name];if(!f)return '<div class="phbox">図「'+esc(e.name)+'」がありません</div>';
 try{return f.render(Object.assign({},f.params||{},e.params||{}))}catch(err){return '<div class="phbox">図を描けません：'+esc(err.message)+'</div>'}}
function lineSVG(e){
 const h=e.h,w=e.w,y=h/2,c=col(e.stroke),sw=e.sw,a=Math.max(10,sw*3.4);
 let d='',x1=0,x2=w;
 if(e.arrow==='end'||e.arrow==='both'){x2=w-a*.9;d+='<path d="M'+(w-a)+' '+(y-a*.55)+' L'+w+' '+y+' L'+(w-a)+' '+(y+a*.55)+' Z" fill="'+c+'"/>'}
 if(e.arrow==='both'){x1=a*.9;d+='<path d="M'+a+' '+(y-a*.55)+' L0 '+y+' L'+a+' '+(y+a*.55)+' Z" fill="'+c+'"/>'}
 return '<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><line x1="'+x1+'" y1="'+y+'" x2="'+x2+'" y2="'+y+'" stroke="'+c+'" stroke-width="'+sw+'"'+(e.dash?' stroke-dasharray="'+sw*3+' '+sw*2.2+'"':'')+'/>'+d+'</svg>';
}
VK.renderEl=function(e,deck,o){
 e=VK.norm(e);o=o||{};
 const d=el('div','el t-'+e.type);d.dataset.id=e.id;
 d.style.cssText='left:'+e.x+'px;top:'+e.y+'px;width:'+e.w+'px;height:'+e.h+'px;'+(e.rot?'transform:rotate('+e.rot+'deg);':'');
 if(e.type==='box'){
  if(e.shape&&e.shape!=='none'){const s=el('div','shape');s.style.background=col(e.fill);s.style.border=e.stroke!=='none'?e.sw+'px '+(e.dash?'dashed':'solid')+' '+col(e.stroke):'0';
   s.style.borderRadius=e.shape==='ellipse'?'50%':e.shape==='round'?(e.radius||12)+'px':'0';d.append(s)}
  const empty=!e.text;const t=el('div','tx v-'+e.valign+(e.list?' list':''));
  const pad=(e.shape&&e.shape!=='none')?Math.max(12,Math.round(SIZES[e.size]*.6)):0;
  t.style.cssText='padding:'+pad+'px;color:'+col(e.color)+';font-size:'+(SIZES[e.size]||26)+'px;font-weight:'+(e.bold?700:400)+';text-align:'+e.align+';line-height:'+(e.size==='title'?1.25:e.size==='h'?1.35:(e.size==='mini'||e.size==='tiny')?1.3:1.55)+';'+(e.align==='center'?'align-items:stretch;':'');
  if(empty&&e.ph&&o.mode==='edit'){t.innerHTML='<span class="ln hint">'+esc(e.hint||'')+'</span>';d.classList.add('ph-empty')}
  else t.innerHTML=lines(e.text,e.list);
  d.append(t);
 }else if(e.type==='line'){d.innerHTML=lineSVG(e)}
 else if(e.type==='image'){const a=deck&&deck.assets&&deck.assets[e.asset];const i=el('img');i.alt=e.alt||'';i.src=a||'';i.style.objectFit=e.fit;i.draggable=false;d.append(i)}
 else if(e.type==='chart'){if(!VK.chart){d.innerHTML='<div class="phbox">グラフの描き方（chart.js）がありません</div>'}else{try{d.innerHTML=VK.chart.render(e.spec||{},e.w,e.h,{id:e.id})}catch(err){d.innerHTML='<div class="phbox">グラフを描けません：'+esc(err.message)+'</div>'}}}
 else if(e.type==='fig'){d.innerHTML=figSVG(e);$$('.step',d).forEach(s=>{s.classList.add('fs');s.classList.remove('step')})}
 else if(e.type==='embed'){
  if(o.mode==='thumb'||o.mode==='print'||!e.src){const p=el('div','poster');if(e.poster){const i=el('img');i.src=e.poster;i.alt='';p.append(i)}else p.textContent=e.src?('3D・動く図：'+(e.title||'')):'3D・動く図（右のパネルで場所を指定）';d.append(p)}
  else{const f=el('iframe');f.title=e.title||'3D・動く図';f.loading='lazy';f.src=e.src;f.setAttribute('allow','fullscreen');d.append(f)}
 }else if(e.type==='table'){
  const tb=el('table','tb');tb.style.fontSize=(SIZES[e.size]||20)+'px';tb.style.color=col('fg');
  (e.rows||[]).forEach(r=>{const tr=el('tr');r.forEach(c=>{const td=el('td');td.textContent=c;tr.append(td)});tb.append(tr)});d.append(tb);
 }else if(e.type==='link'){if(e._ok){const c=col(e.stroke||'acc'),w=e.sw||2.5,P=e._pts,ar=e.arrow||'dot',L=Math.max(10,w*3.4);
   /* 矢印の先では線を少し手前で止める（太い線の端が矢じりの先から出ないように。直線の矢印 line と同じ形） */
   const cut=(p,q)=>{const d=Math.hypot(p[0]-q[0],p[1]-q[1]);return d>L?[p[0]+(q[0]-p[0])*L*.9/d,p[1]+(q[1]-p[1])*L*.9/d]:p};
   const Q=P.slice();if(ar==='end'||ar==='both')Q[Q.length-1]=cut(P[P.length-1],P[P.length-2]);if(ar==='both')Q[0]=cut(P[0],P[1]);
   const path='M'+Q.map(p=>p[0]+' '+p[1]).join(' L');
   const head=(p,q)=>{const a=Math.atan2(p[1]-q[1],p[0]-q[0]),h=L*.55;return '<path d="M'+p[0]+' '+p[1]+' L'+(p[0]-L*Math.cos(a)+h*Math.sin(a))+' '+(p[1]-L*Math.sin(a)-h*Math.cos(a))+' L'+(p[0]-L*Math.cos(a)-h*Math.sin(a))+' '+(p[1]-L*Math.sin(a)+h*Math.cos(a))+'Z" fill="'+c+'"/>'};
   const A=P[0],B=P[P.length-1];let ends='';
   if(ar==='dot'||ar==='odot')ends=(ar==='dot'?'<circle cx="'+A[0]+'" cy="'+A[1]+'" r="'+(w*2.2)+'" fill="'+c+'"/>':'')+'<circle cx="'+B[0]+'" cy="'+B[1]+'" r="'+(w*(ar==='dot'?1.6:2.2))+'" fill="'+c+'"/>';
   else{if(ar==='end'||ar==='both')ends+=head(B,P[P.length-2]);if(ar==='both')ends+=head(A,P[1])}
   d.innerHTML='<svg viewBox="0 0 '+e.w+' '+e.h+'" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"'+(e.dash?' stroke-dasharray="'+w*3+' '+w*2.2+'"':'')+' stroke-linejoin="round"/>'+ends+'</svg>'}
  else if(o.mode==='edit')d.innerHTML='<div class="phbox" style="font-size:16px">結ぶ点が見つかりません</div>'
 }else if(e.type==='ph'){if(o.mode==='edit')d.innerHTML='<div class="phbox">'+esc(e.hint||'図を入れる').replace(/\n/g,'<br>')+'</div>'}
 if(e.step)d.dataset.step=e.step;
 return d;
};
/* 点の位置：要素の名前（name か id）と点の名前から、舞台の座標を出す。画像は anchors（0〜1）、図は VK.figs[名前].anchors(値)。
   画像が「全体を見せる」のときは、縦横比（ar）で実際に描かれる範囲に直す。点の名前が無いときは要素の中心。 */
VK.PORTS={c:[.5,.5],t:[.5,0],b:[.5,1],l:[0,.5],r:[1,.5],tl:[0,0],tr:[1,0],bl:[0,1],br:[1,1]};
/* 点の名前：挿絵の anchors・図の anchors にあればそれ。無ければ箱の辺の点（c・t・b・l・r・tl・tr・bl・br）か、比の数（0〜1 の「横,縦」。例 e12.1,0.4）。
   点を書かないときは、相手の方を向いた縁（四角は辺、楕円は円周）に付く。戻り値は [x,y]（舞台の座標）。o.toward があると縁に寄せる */
VK.point=function(s,ref,toward){
 const [nm,pt]=String(ref||'').split(/\.(.+)/);const e=s.els.find(x=>x.label===nm||(x.type!=='fig'&&x.name===nm)||x.id===nm)||s.els.find(x=>x.name===nm);if(!e)return null;const n=VK.norm(e);
 let uv=null;if(pt){if(n.type==='chart'&&VK.chart)uv=VK.chart.anchor(n.spec,n.w,n.h,pt);if(uv);else if(n.type==='image'&&n.anchors)uv=n.anchors[pt];else if(n.type==='fig'&&VK.figs[n.name]&&VK.figs[n.name].anchors){const f=VK.figs[n.name];uv=(f.anchors(Object.assign({},f.params||{},n.params||{}))||{})[pt]}
  if(!uv&&VK.PORTS[pt])uv=VK.PORTS[pt];if(!uv&&/^-?[\d.]+,-?[\d.]+$/.test(pt))uv=pt.split(',').map(Number)}
 let bx=n.x,by=n.y,bw=n.w,bh=n.h;
 const F=n.type==='fig'&&VK.figs[n.name];const ar=n.type==='image'?(n.fit!=='cover'&&n.ar):(F&&F.fit==='meet'&&F.w&&F.h&&F.w/F.h);
 if(ar){const r=ar;if(bw/bh>r){const w=bh*r;bx+=(bw-w)/2;bw=w}else{const h=bw/r;by+=(bh-h)/2;bh=h}}
 const free=!uv;if(!uv)uv=[.5,.5];let x=bx+uv[0]*bw,y=by+uv[1]*bh;
 /* 点の名前が無く、相手が分かるときは縁に寄せる（回していない要素だけ） */
 if(free&&toward&&!n.rot&&n.type!=='line'&&n.type!=='link'){const dx=toward[0]-x,dy=toward[1]-y;if(dx||dy){
  let t;if(n.type==='box'&&n.shape==='ellipse'){t=1/Math.sqrt((dx*dx)/(bw*bw/4)+(dy*dy)/(bh*bh/4))}else{t=Math.min(dx?Math.abs(bw/2/dx):1e9,dy?Math.abs(bh/2/dy):1e9)}
  if(t<1){x+=dx*t;y+=dy*t}}}
 if(n.rot){const cx=n.x+n.w/2,cy=n.y+n.h/2,a=n.rot*Math.PI/180,dx=x-cx,dy=y-cy;x=cx+dx*Math.cos(a)-dy*Math.sin(a);y=cy+dx*Math.sin(a)+dy*Math.cos(a)}
 return [x,y,uv,free];
};
/* 点に留めた要素（pin：'要素.点'）：描くたびに、その点を中心に置き直す。番号の丸をグラフの値（@v50_200・強調の点の id）に留めるのに使う。点が見つからなければ今の位置のまま */
VK.placePins=function(s){(s.els||[]).forEach(e=>{if(!e.pin)return;const c=VK.point(s,e.pin);if(!c||c[3])return;const n=VK.norm(e);e.x=Math.round(c[0]-n.w/2);e.y=Math.round(c[1]-n.h/2)})};
/* 結ぶ線（link）：2 つの点を結ぶ。結んだ要素を動かすと、線もついてくる。位置と大きさは描くたびに決まる */
VK.placeLink=function(e,s){const c0=VK.point(s,e.from),c1=VK.point(s,e.to);e._ok=!!(c0&&c1);if(!e._ok)return;
 let P;if(e.route!=='elbow'){const a=VK.point(s,e.from,c1);P=[a,VK.point(s,e.to,a)]}
 else{/* かぎ形：始まりの点が上か下の辺なら縦から、ほかは横から折る（点を書かないときは、縦横の向きの近い方） */
  const a=c0,b=c1;const v=a[3]?Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]):(a[2][1]===0||a[2][1]===1)&&a[2][0]>0&&a[2][0]<1;
  /* bend：折れる所を始まりの点から何 px 先にするか（書かないときは真ん中） */const bo=e.bend===undefined||e.bend===null||e.bend===''?null:+e.bend;
  if(v){const my=bo===null?(a[1]+b[1])/2:a[1]+bo;P=[a,[a[0],my],[b[0],my],b]}else{const mx=bo===null?(a[0]+b[0])/2:a[0]+bo;P=[a,[mx,a[1]],[mx,b[1]],b]}
  if(a[3])P[0]=VK.point(s,e.from,P[1]);if(b[3])P[3]=VK.point(s,e.to,P[2])}
 /* gap：両端を箱から何 px 離すか（矢印の先が箱に触れないように） */
 const g=+e.gap||0;if(g>0){const tr=(q,r)=>{const d=Math.hypot(r[0]-q[0],r[1]-q[1]);return d>g+1?[q[0]+(r[0]-q[0])*g/d,q[1]+(r[1]-q[1])*g/d]:q};const k=P.length-1;P[0]=tr(P[0],P[1]);P[k]=tr(P[k],P[k-1])}
 const p=24;const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);e.x=Math.min(...xs)-p;e.y=Math.min(...ys)-p;e.w=Math.max(...xs)-Math.min(...xs)+2*p;e.h=Math.max(...ys)-Math.min(...ys)+2*p;e.rot=0;
 e._pts=P.map(q=>[q[0]-e.x,q[1]-e.y]);e._a=e._pts[0];e._b=e._pts[e._pts.length-1]};
VK.renderSlide=function(s,deck,o){
 o=o||{};const L=VK.layouts[s.layout]||VK.layouts.blank;
 const root=el('div','vk-s');root.dataset.sid=s.id;
 (L.deco||[]).forEach(k=>{const d=el('div','deco');d.style.cssText='left:'+k.x+'px;top:'+k.y+'px;width:'+k.w+'px;height:'+k.h+'px;background:'+col(k.fill);root.append(d)});
 if(L.foot&&deck){const f=el('div','deco');f.style.cssText='left:64px;right:64px;bottom:22px;height:24px;display:flex;justify-content:space-between;font-size:15px;color:var(--c-mute)';
  const cr=[...new Set(s.els.filter(e=>e.credit).map(e=>e.credit))].join('　');
  f.innerHTML='<span>'+esc(deck.footer||'')+(cr?'<span style="margin-left:1.5em;font-size:12px">'+esc(cr)+'</span>':'')+'</span><span style="font-variant-numeric:tabular-nums">'+(o.page||'')+'</span>';root.append(f)}
 VK.placePins(s);s.els.forEach(e=>{if(e.type==='link')VK.placeLink(e,s);root.append(VK.renderEl(e,deck,o))});
 return root;
};
/* 文字のはみ出し：文字サイズはそのまま、倍率で縮める（下限 16px）。描画のあと DOM に入ってから呼ぶ。 */
VK.fit=function(root){
 const bad=[];
 $$('.el.t-box,.el.t-table',root).forEach(d=>{
  const t=$('.tx',d)||$('table',d);if(!t||!t.textContent.replace(/\u200b/g,'').trim())return;
  const base=parseFloat(t.dataset.base||t.style.fontSize)||26;t.dataset.base=base;
  let s=1;t.style.fontSize=base+'px';
  const over=()=>{if(d.classList.contains('t-table'))return t.offsetHeight>d.clientHeight+1;
   const k=t.children;if(!k.length)return false;const a=k[0],z=k[k.length-1];const cs=getComputedStyle(t);
   const need=z.offsetTop+z.offsetHeight-a.offsetTop+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);
   const wide=[...k].some(n=>n.scrollWidth>n.clientWidth+1);return need>t.clientHeight+1||wide};
  if(!over()){d.classList.remove('over');return}
  let lo=Math.min(1,MIN_FONT/base),hi=1;
  for(let i=0;i<7;i++){const m=(lo+hi)/2;t.style.fontSize=(base*m)+'px';if(over())hi=m;else lo=m}
  s=lo;t.style.fontSize=(base*s)+'px';
  const still=over();d.classList.toggle('over',still);if(still)bad.push(d.dataset.id);
 });
 return bad;
};

/* ── 段階表示：要素の「出る順」と、図の中の段（.fs）を順に出す ── */
VK.units=function(root,s){
 const units=[];const byStep={};
 s.els.forEach(e=>{if(e.step>0)(byStep[e.step]=byStep[e.step]||[]).push(e.id)});
 const figSteps=id=>{const d=$('.el[data-id="'+id+'"]',root);return d?$$('.fs',d).map(n=>[n]):[]};
 s.els.filter(e=>!(e.step>0)&&e.type==='fig').forEach(e=>units.push(...figSteps(e.id)));
 Object.keys(byStep).map(Number).sort((a,b)=>a-b).forEach(k=>{
  units.push(byStep[k].map(id=>$('.el[data-id="'+id+'"]',root)).filter(Boolean));
  byStep[k].forEach(id=>{const e=s.els.find(x=>x.id===id);if(e&&e.type==='fig')units.push(...figSteps(id))})});
 return units;
};
VK.showUnits=function(units,n){units.forEach((u,i)=>u.forEach(x=>{x.classList.toggle('step-pre',i>=n);x.classList.toggle('step-on',i<n)}))};

/* ── 保存：JSON を埋め込んだ 1 枚の HTML ／ JSON 単体 ── */
VK.serialize=function(deck){return JSON.stringify(deck)};
VK.htmlFile=function(deck){
 const css=($('#vk-css')||{}).textContent||'';
 const src=$$('script.vk-src').map(s=>'<script class="vk-src">'+s.textContent+'<\/script>').join('\n');
 const json=VK.serialize(deck).replace(/</g,'\\u003c');
 return '<!doctype html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'+esc(deck.title||'スライド')+'</title>'
  +'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap">'
  +'<style id="vk-css">'+css+'</style></head><body>\n<script type="application/json" id="vk-deck">'+json+'<\/script>\n'+src+'\n</body></html>\n';
};
VK.download=async function(name,data,say){
 let d=null;try{d=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){}
 if(d){try{await d.save({filename:name,data});say&&say('保存しました：'+name);return true}
  catch(e){const c=e&&e.code;say&&say(c==='declined'?'保存をやめました':'保存できませんでした（'+(c||'不明')+'）');return false}}
 if(window.claude&&window.claude.use){say&&say('この画面では保存できません');return false}
 try{const a=el('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:name.endsWith('.json')?'application/json':'text/html'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);say&&say('保存しました：'+name);return true}
 catch(e){say&&say('保存できませんでした');return false}
};
VK.size=function(deck){return new Blob([VK.serialize(deck)]).size};

/* ── 印刷：全スライドを並べる（ブラウザの印刷で PDF にする） ── */
function printAll(app){let p=$('.vk-print');if(!p){p=el('div','vk-print');document.body.append(p)}p.replaceChildren();
 app.deck.slides.forEach((s,i)=>{const r=VK.renderSlide(s,app.deck,{mode:'print',page:i+1});p.append(r)});
 $$('.vk-s',p).forEach(r=>VK.fit(r))}

/* ── 発表 ── */
VK.Player=function(app){
 const P={};let cur=0,n=0,units=[],over=false,notes=false;
 const root=el('div','vk-play');const view=el('div','vk-view');const box=el('div','vk-box');view.append(box);
 const ov=el('div','vk-over');ov.hidden=true;view.append(ov);
 const nv=el('div','vk-notes-view');nv.hidden=true;
 const bar=el('div','vk-bar');root.append(view,nv,bar);
 const B=(t,l,f)=>{const b=el('button','vk-btn',t);b.type='button';b.title=l;b.setAttribute('aria-label',l);b.onclick=f;bar.append(b);return b};
 const bP=B('◀','前へ（←）',()=>prev()),bN=B('▶','次へ（→・スペース）',()=>next());
 const bO=B('一覧','一覧（O）',()=>toggleOver()),bNo=B('ノート','発表者ノート（N）',()=>{notes=!notes;nv.hidden=!notes;bNo.setAttribute('aria-pressed',notes);draw()});
 const bE=app.canEdit?B('編集','編集（E）',()=>app.edit()):null;
 B('全画面','全画面（F）',()=>fs());
 if(VK.pptx)B('PPTX','PowerPoint で保存（文字・表は直せる）',()=>app.savePptx(P.say));
 const msg=el('span','vk-msg');bar.append(msg);const pos=el('span','pos');bar.append(pos);
 const live=el('div','vk-live');live.setAttribute('aria-live','polite');root.append(live);
 P.say=t=>{msg.textContent=t;clearTimeout(P.t);P.t=setTimeout(()=>msg.textContent='',4000)};
 function scale(){const w=view.clientWidth,h=view.clientHeight;const k=Math.max(.05,Math.min((w-24)/W,(h-24)/H));box.style.transform='translate(-50%,-50%) scale('+k+')'}
 function draw(){
  const D=app.deck;cur=Math.max(0,Math.min(cur,D.slides.length-1));const s=D.slides[cur];
  const r=VK.renderSlide(s,D,{mode:'show',page:cur+1});box.replaceChildren(r);VK.fit(r);
  /* ページの切り替えの動き（rich-defaults.md）。front matter の transition: none で外す。動きを減らす設定では出さない */
  if(D.transition!=='none'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){r.classList.add('vk-in',P.dir<0?'vk-back':'vk-fwd')}
  units=VK.units(r,s);n=Math.min(n,units.length);VK.showUnits(units,n);
  pos.textContent=(cur+1)+' / '+D.slides.length;nv.textContent=s.notes||'（ノートはありません）';
  bP.disabled=cur===0&&n===0;bN.disabled=cur===D.slides.length-1&&n>=units.length;
  live.textContent=(cur+1)+'枚目';
 }
 function next(){if(n<units.length){n++;VK.showUnits(units,n);bN.disabled=cur===app.deck.slides.length-1&&n>=units.length;bP.disabled=false;return}if(cur<app.deck.slides.length-1){cur++;n=0;P.dir=1;draw()}}
 function prev(){if(n>0){n--;VK.showUnits(units,n);bP.disabled=cur===0&&n===0;bN.disabled=false;return}if(cur>0){cur--;P.dir=-1;draw();n=units.length;VK.showUnits(units,n)}}
 function go(i,all){P.dir=i<cur?-1:1;cur=i;n=0;draw();if(all){n=units.length;VK.showUnits(units,n)}}
 function fs(){try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p&&p.catch&&p.catch(()=>P.say('この画面では全画面にできません'))}catch(e){P.say('この画面では全画面にできません')}}
 function toggleOver(f){over=f===undefined?!over:f;ov.hidden=!over;bO.setAttribute('aria-pressed',over);if(over){ov.replaceChildren(...app.deck.slides.map((s,i)=>{const c=el('div','vk-cell');const b=VK.thumb(s,app.deck,i);b.classList.toggle('cur',i===cur);b.onclick=()=>{go(i);toggleOver(false)};c.append(b,el('div','vk-cap','<span>'+(i+1)+'</span>'));return c}));requestAnimationFrame(()=>VK.thumbScale(ov));const c=$('.cur',ov);c&&c.focus()}}
 function key(e){
  if(!root.isConnected)return;const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;
  if(k==='ArrowRight'||k==='ArrowDown'||k==='PageDown'||k===' '||k==='Enter'){if(over)return;e.preventDefault();next()}
  else if(k==='ArrowLeft'||k==='ArrowUp'||k==='PageUp'||k==='Backspace'){if(over)return;e.preventDefault();prev()}
  else if(k==='Home')go(0);else if(k==='End')go(app.deck.slides.length-1);
  else if(k==='o'||k==='O')toggleOver();else if(k==='n'||k==='N')bNo.click();else if((k==='e'||k==='E')&&bE)app.edit();else if(k==='f'||k==='F')fs();
  else if(k==='Escape'&&over)toggleOver(false);
 }
 view.addEventListener('click',e=>{if(over||e.target.closest('iframe,button,a,input'))return;const r=view.getBoundingClientRect();(e.clientX-r.left<r.width*.25)?prev():next()});
 P.mount=function(at){cur=at==null?cur:at;n=0;document.body.append(root);addEventListener('keydown',key);new ResizeObserver(scale).observe(view);scale();draw()};
 P.unmount=function(){removeEventListener('keydown',key);root.remove()};
 P.index=()=>cur;P.redraw=()=>{if(root.isConnected)draw()};
 return P;
};
VK.thumb=function(s,deck,i){const b=el('button','vk-thumb');b.type='button';b.setAttribute('aria-label',(i+1)+'枚目');const r=VK.renderSlide(s,deck,{mode:'thumb',page:i+1});b.append(r);return b};
VK.thumbScale=function(root){$$('.vk-thumb',root).forEach(b=>{const r=$('.vk-s',b);if(r&&b.clientWidth){r.style.transform='scale('+b.clientWidth/W+')';if(!r.dataset.fit){VK.fit(r);r.dataset.fit=1}}})};

/* ── 起動 ── */
VK.boot=function(opt){
 opt=opt||{};const src=$('#vk-deck');let deck;
 try{deck=JSON.parse(src.textContent)}catch(e){deck={title:'スライド',slides:[VK.newSlide('title')]}}
 deck.assets=deck.assets||{};deck.slides.forEach(s=>{s.id=s.id||uid();s.els=(s.els||[]).map(e=>Object.assign({id:uid()},e))});
 document.body.classList.add('vk-on');
 const app={deck,canEdit:!!VK.Editor};VK.app=app;
 const player=VK.Player(app);let editor=null;
 app.present=function(at){if(editor){editor.unmount()}app.share&&app.share.settle();player.mount(at)};
 app.editing=()=>!!(editor&&editor.root&&editor.root.isConnected);app.editor=()=>editor;
 app.redraw=()=>{if(app.editing())return;player.redraw()};
 app.edit=function(){if(!VK.Editor)return;const at=player.index();player.unmount();editor=editor||VK.Editor(app);editor.mount(at)};
 /* PPTX：画面の内容をそのまま PowerPoint で直せる形にする（pptx_export.js） */
 let making=false;
 app.savePptx=async function(say){
  if(making)return false;making=true;
  try{const r=await VK.pptx(deck,say);const ok=await VK.download((deck.file||'slides')+'.pptx',r.blob,say);
   if(ok&&r.warnings.length){say&&say('保存しました（注意 '+r.warnings.length+' 件：'+r.warnings[0]+'）');console.warn(r.warnings.join('\n'))}return ok}
  catch(e){console.error(e);say&&say('PPTX を作れませんでした（'+(e.message||e)+'）');return false}
  finally{making=false}
 };
 app.save=(kind,say)=>{if(kind==='pptx')return app.savePptx(say);const base=(deck.file||'slides');
  if(kind==='json')return VK.download(base+'.json',JSON.stringify(deck,null,1),say);
  if(kind==='lost'){const p=app.lost();return p?VK.download(base+'.unsaved.json',JSON.stringify(JSON.parse(p.data),null,1),say):Promise.resolve(false)}
  /* html＝上書き保存（kit/dbsave/overwrite.js。Claude のページは新しい版、手元のファイルは同じファイル、使えない所はダウンロード）。dl＝いつもダウンロード */
  const html=VK.htmlFile(deck);
  if(kind==='html'&&window.VKOW)return VKOW.save(html,{name:base+'.html',say,key:'vk',keep:VK.serialize(deck),download:(n,d)=>VK.download(n,d,say),extra:{'_saved/deck.json':JSON.stringify(deck)}});
  return VK.download(base+'.html',html,say)};
 /* 上書き保存できなかった内容（ほかの所で先に保存されたとき）。今の内容と同じなら保存できているので消す */
 app.lost=()=>{if(!window.VKOW)return null;const p=VKOW.pending('vk');if(!p)return null;if(p.data===VK.serialize(deck)){VKOW.dropPending('vk');return null}return p};
 app.where=()=>{const w=window.VKOW?VKOW.where():'download';return w==='art'?'このページ（新しい版）':w==='file'?'開いているファイル':w==='wait'?'準備中':'ダウンロード'};
 addEventListener('beforeprint',()=>printAll(app));
 if(window.VKS&&VKS.attachDeck)VKS.attachDeck(app);   /* 公開ページの db に保存する層（kit/dbsave）。無ければ何もしない */
 const start=(location.hash==='#edit'&&VK.Editor)?'edit':'present';
 if(start==='edit'){editor=VK.Editor(app);editor.mount(0)}else player.mount(0);
 return app;
};
})();
