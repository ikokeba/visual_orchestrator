/* kit/slides explode.js — 図（fig）を、編集できる部品（箱・線・文字）に分ける。
   VK.explode(el, svg文字列) → {els:[…], counts:{box,line,text,blob}, why}
   - 四角・角丸・円・楕円 → 箱（box。中に 1 つだけ入る文字は箱の文字にまとめる）
   - 直線（line、2 点だけの path）→ 線（line。矢印・破線も引き継ぐ）。両端が箱に付いている直線は結ぶ線（link）にして、箱を動かすとついてくる
   - 文字（text・tspan）→ 文字の箱
   - 曲線・多角形・画像など分けられないもの → 小さな線画（fig「_svg」）。重なるものは 1 つにまとめる
   - class="step" の中身は、出る順（step）を引き継ぐ
   画面（editor.js の「部品に分ける」Ctrl+Shift+G）と、組み立て（explode.mjs、make.py の 2s）の両方で使う。DOM は使わない（文字列だけで読む）。 */
(function(root){
'use strict';
const VK=root.VK=root.VK||{};VK.figs=VK.figs||{};
const SIZES={title:56,h:36,lead:30,body:26,small:20,note:16,mini:14,tiny:12};
const COLORS=['fg','mute','acc','acc2','warn','ok','surface','acc-weak','line','bg'];
const uid=()=>'e'+Math.random().toString(36).slice(2,9);
const R=v=>Math.round(v*10)/10;
/* 分けられないものを入れる線画。名前が _ で始まる図は、追加の一覧に出さない */
VK.figs._svg=VK.figs._svg||{label:'図の線画（分けた残り）',w:100,h:100,params:{svg:''},hidden:true,render:p=>p.svg||''};

/* ── XML を木にする ── */
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0'};
const dec=s=>s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi,(m,c)=>c[0]==='#'?String.fromCodePoint(c[1]==='x'||c[1]==='X'?parseInt(c.slice(2),16):+c.slice(1)):(ENT[c]!=null?ENT[c]:m));
function parse(src){
 const top={tag:'#root',a:{},kids:[]};const st=[top];let i=0;
 const re=/<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/gi;
 let m;while((m=re.exec(src))){
  const cur=st[st.length-1];
  if(m[1]!=null){cur.kids.push({tag:'#text',t:m[1]});continue}
  if(m[2]){for(let k=st.length-1;k>0;k--)if(st[k].tag===m[2]){st.length=k;break}continue}
  if(m[3]){const a={};(m[4]||'').replace(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g,(_,k,__,v1,v2)=>{a[k]=dec(v1!=null?v1:v2)});
   const n={tag:m[3],a,kids:[]};cur.kids.push(n);if(!m[5])st.push(n);continue}
  if(m[6]!=null&&/\S/.test(m[6]))cur.kids.push({tag:'#text',t:dec(m[6])});
 }
 return top.kids.find(n=>n.tag==='svg')||null;
}
const escA=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ser(n){if(n.tag==='#text')return escA(n.t);return '<'+n.tag+Object.keys(n.a).filter(k=>n.a[k]!=null).map(k=>' '+k+'="'+escA(n.a[k])+'"').join('')+(n.kids.length?'>'+n.kids.map(ser).join('')+'</'+n.tag+'>':'/>')}

/* ── 行列 [a,b,c,d,e,f] ── */
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const ap=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const sc=m=>Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]))||1;
const upright=m=>Math.abs(m[1])<1e-6&&Math.abs(m[2])<1e-6&&m[0]>0&&m[3]>0;
const nums=s=>(String(s||'').match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)||[]).map(Number);
function tf(s){let m=[1,0,0,1,0,0];if(!s)return m;String(s).replace(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g,(_,k,v)=>{const a=nums(v);let t=[1,0,0,1,0,0];
 if(k==='matrix'&&a.length===6)t=a;else if(k==='translate')t=[1,0,0,1,a[0]||0,a[1]||0];else if(k==='scale')t=[a[0],0,0,a.length>1?a[1]:a[0],0,0];
 else if(k==='rotate'){const r=(a[0]||0)*Math.PI/180,c=Math.cos(r),s2=Math.sin(r);t=[c,s2,-s2,c,0,0];if(a.length===3)t=mul(mul([1,0,0,1,a[1],a[2]],t),[1,0,0,1,-a[1],-a[2]])}
 else if(k==='skewX')t=[1,0,Math.tan((a[0]||0)*Math.PI/180),1,0,0];else if(k==='skewY')t=[1,Math.tan((a[0]||0)*Math.PI/180),0,1,0,0];m=mul(m,t)});return m}
/* viewBox を枠に合わせる（preserveAspectRatio） */
function fit(vb,x,y,w,h,par){if(!vb||vb.length<4||!vb[2]||!vb[3])return [1,0,0,1,x,y];
 const p=String(par||'xMidYMid meet').trim().split(/\s+/);let sx=w/vb[2],sy=h/vb[3];
 if(p[0]!=='none'){const s=p[1]==='slice'?Math.max(sx,sy):Math.min(sx,sy);sx=sy=s}
 const al=p[0]==='none'?'xMinYMin':p[0];const fx=/xMid/.test(al)?.5:/xMax/.test(al)?1:0,fy=/YMid/.test(al)?.5:/YMax/.test(al)?1:0;
 return [sx,0,0,sy,x+(w-vb[2]*sx)*fx-vb[0]*sx,y+(h-vb[3]*sy)*fy-vb[1]*sy]}

/* ── 見た目（受け継ぐもの） ── */
const INH=['fill','stroke','stroke-width','stroke-dasharray','font-size','font-weight','text-anchor','dominant-baseline','opacity','fill-opacity','font-family','marker-end','marker-start'];
function style(n,base){const s=Object.assign({},base);
 const css={};String(n.a.style||'').split(';').forEach(d=>{const i=d.indexOf(':');if(i>0)css[d.slice(0,i).trim()]=d.slice(i+1).trim()});
 if(css.font){const f=css.font;const w=f.match(/\b([1-9]00|bold)\b/);const z=f.match(/([\d.]+)px/);if(w)s['font-weight']=w[1];if(z)s['font-size']=z[1]}
 INH.forEach(k=>{if(n.a[k]!=null)s[k]=n.a[k];if(css[k]!=null)s[k]=css[k]});
 ['marker-end','marker-start'].forEach(k=>{if(n.a[k]==null&&css[k]==null&&n.tag!=='g'&&n.tag!=='svg')delete s[k]});return s}
function color(v){if(v==null)return 'fg';v=String(v).trim();if(!v||v==='none'||v==='transparent')return 'none';
 const m=v.match(/^var\(\s*--c-([\w-]+)\s*(?:,\s*([^)]*))?\)/);if(m){if(COLORS.includes(m[1]))return m[1];if(m[2]&&/^#/.test(m[2].trim()))return m[2].trim();return 'fg'}
 if(/^#[0-9a-f]{3,8}$/i.test(v))return v;if(v==='currentColor'||v==='black')return 'fg';if(v==='white')return '#ffffff';return 'fg'}
const weight=v=>v==='bold'||+v>=600;
function sizeName(px){let best='small',d=1e9;for(const k in SIZES){const q=Math.abs(SIZES[k]-px);if(q<d){d=q;best=k}}return best}
const em=s=>[...String(s)].reduce((a,c)=>a+(/[0-9]/.test(c)?.58:/[A-Z]/.test(c)?.68:/[a-z]/.test(c)?.56:/\s/.test(c)?.3:/[.,:;\-−+()（）]/.test(c)?.45:1),0);

/* ── path の点（外形の見積りと、直線かどうか） ── */
function pathInfo(d){const t=String(d||'').match(/[MmLlHhVvCcSsQqTtAaZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)||[];
 let i=0,x=0,y=0,sx=0,sy=0,cmd='';const pts=[];let segs=0,curve=false,moves=0;
 const n=()=>+t[i++];
 while(i<t.length){if(/[a-z]/i.test(t[i]))cmd=t[i++];const rel=cmd===cmd.toLowerCase();const C=cmd.toUpperCase();
  if(C==='Z'){x=sx;y=sy;segs++;continue}
  const ox=rel?x:0,oy=rel?y:0;
  if(C==='M'){x=ox+n();y=oy+n();sx=x;sy=y;pts.push([x,y]);moves++;cmd=rel?'l':'L';continue}
  if(C==='L'){x=ox+n();y=oy+n();pts.push([x,y]);segs++;continue}
  if(C==='H'){x=(rel?x:0)+n();pts.push([x,y]);segs++;continue}
  if(C==='V'){y=(rel?y:0)+n();pts.push([x,y]);segs++;continue}
  curve=true;segs++;
  if(C==='C'){pts.push([ox+n(),oy+n()],[ox+n(),oy+n()]);x=ox+n();y=oy+n();pts.push([x,y]);continue}
  if(C==='S'||C==='Q'){pts.push([ox+n(),oy+n()]);x=ox+n();y=oy+n();pts.push([x,y]);continue}
  if(C==='T'){x=ox+n();y=oy+n();pts.push([x,y]);continue}
  if(C==='A'){const rx=n(),ry=n();n();n();n();x=ox+n();y=oy+n();const r=Math.max(rx,ry);pts.push([x-r,y-r],[x+r,y+r]);continue}
  i++}
 return {pts,straight:!curve&&moves===1&&segs===1&&pts.length===2}}

/* ── 本体 ── */
VK.explode=function(e,svg){
 const rootN=parse(svg);if(!rootN)return {els:[],counts:{},why:'図を読めません'};
 const vb=nums(rootN.a.viewBox);const M0=fit(vb.length===4?vb:[0,0,+(rootN.a.width||e.w)||e.w,+(rootN.a.height||e.h)||e.h],e.x,e.y,e.w,e.h,rootN.a.preserveAspectRatio);
 const defs=[];const parts=[];let stepNo=0;const base=e.step||0;
 const leftover=(n,m,s,st,pts)=>{const P=pts.map(p=>ap(m,p[0],p[1]));if(!P.length)return;const sw=(+s['stroke-width']||0)*sc(m)/2+1;
  const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);parts.push({k:'blob',n,m,s,step:st,b:[Math.min(...xs)-sw,Math.min(...ys)-sw,Math.max(...xs)+sw,Math.max(...ys)+sw]})};
 function walk(n,m,s,st){
  if(n.tag==='#text')return;const T=n.tag;
  if(T==='defs'){defs.push(ser(n));return}
  if(/^(title|desc|style|metadata|marker|clipPath|mask|symbol|linearGradient|radialGradient|pattern|filter)$/.test(T)){if(/marker|Gradient|pattern|filter|clipPath|mask|symbol/.test(T))defs.push(ser(n));return}
  if(n.a.display==='none'||n.a.visibility==='hidden')return;
  const s2=style(n,s);let m2=mul(m,tf(n.a.transform));
  if(T==='svg'&&n!==rootN){const v=nums(n.a.viewBox);const x=+n.a.x||0,y=+n.a.y||0,w=+n.a.width||(v[2]||0),h=+n.a.height||(v[3]||0);m2=mul(m2,v.length===4?fit(v,x,y,w,h,n.a.preserveAspectRatio):[1,0,0,1,x,y])}
  if(T==='g'||T==='svg'||T==='a'){let st2=st;if(/\bstep\b/.test(n.a.class||''))st2=++stepNo;n.kids.forEach(k=>walk(k,m2,s2,st2));return}
  const A=k=>+n.a[k]||0;
  if(T==='rect'&&upright(m2)){const [x1,y1]=ap(m2,A('x'),A('y')),[x2,y2]=ap(m2,A('x')+A('width'),A('y')+A('height'));const rx=A('rx')||A('ry');
   parts.push({k:'box',step:st,el:{type:'box',shape:rx>0?'round':'rect',radius:R(rx*sc(m2)),fill:color(s2.fill==null?'#000':s2.fill),stroke:color(s2.stroke==null?'none':s2.stroke),sw:R((+s2['stroke-width']||1)*sc(m2)),dash:!!s2['stroke-dasharray']&&s2['stroke-dasharray']!=='none',x:x1,y:y1,w:x2-x1,h:y2-y1,text:''}});return}
  if((T==='circle'||T==='ellipse')&&upright(m2)){const rx=T==='circle'?A('r'):A('rx'),ry=T==='circle'?A('r'):A('ry');const [x1,y1]=ap(m2,A('cx')-rx,A('cy')-ry),[x2,y2]=ap(m2,A('cx')+rx,A('cy')+ry);
   parts.push({k:'box',step:st,el:{type:'box',shape:'ellipse',fill:color(s2.fill==null?'#000':s2.fill),stroke:color(s2.stroke==null?'none':s2.stroke),sw:R((+s2['stroke-width']||1)*sc(m2)),x:x1,y:y1,w:x2-x1,h:y2-y1,text:''}});return}
  let seg=null;
  if(T==='line')seg=[[A('x1'),A('y1')],[A('x2'),A('y2')]];
  if(T==='path'){const pi=pathInfo(n.a.d);if(pi.straight&&color(s2.fill==null?'#000':s2.fill)==='none')seg=pi.pts;else{leftover(n,m2,s2,st,pi.pts);return}}
  if(seg&&color(s2.stroke)!=='none'&&s2.stroke!=null){const [p,q]=seg.map(p=>ap(m2,p[0],p[1]));let a=p,b=q;const me=!!s2['marker-end'],ms=!!s2['marker-start'];
   if(ms&&!me){a=q;b=p}const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<2)return;const swv=(+s2['stroke-width']||1)*sc(m2);const h=Math.max(12,swv*4);
   parts.push({k:'line',step:st,a,b,el:{type:'line',stroke:color(s2.stroke),sw:R(Math.max(1,swv)),arrow:me&&ms?'both':(me||ms)?'end':'none',dash:!!s2['stroke-dasharray']&&s2['stroke-dasharray']!=='none',
    x:(a[0]+b[0])/2-L/2,y:(a[1]+b[1])/2-h/2,w:L,h,rot:R(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)}});return}
  if(T==='text'&&Math.abs(m2[1])<1e-6&&Math.abs(m2[2])<1e-6){
   const lines=[''];const grab=k=>{if(k.tag==='#text'){lines[lines.length-1]+=k.t.replace(/\s+/g,' ');return}if(k.tag==='tspan'&&(k.a.x!=null||k.a.dy!=null&&+nums(k.a.dy)[0]>0)&&lines[lines.length-1].trim())lines.push('');k.kids.forEach(grab)};
   n.kids.forEach(grab);const text=lines.map(l=>l.trim()).filter(Boolean).join('\n');if(!text)return;
   const fs=(+nums(s2['font-size'])[0]||16)*sc(m2);const size=sizeName(fs);const px=SIZES[size];
   const [x,y]=ap(m2,+nums(n.a.x)[0]||0,+nums(n.a.y)[0]||0);const an=s2['text-anchor']||'start';const bl=s2['dominant-baseline']||'';
   const wid=Math.max(...text.split('\n').map(em))*px*1.06+8;const lh=px*1.55;const H=lh*text.split('\n').length+4;
   const top=/middle|central/.test(bl)?y-lh/2:/hanging|text-before/.test(bl)?y-(lh-px)/2:y-px*.9-(lh-px)/2;
   const left=an==='middle'?x-wid/2:an==='end'?x-wid:x;
   parts.push({k:'text',step:st,cx:x,cy:/middle|central/.test(bl)?y:y-px*.35,el:{type:'box',shape:'none',fill:'none',stroke:'none',text,size,color:color(s2.fill==null?'fg':s2.fill),bold:weight(s2['font-weight']),
    align:an==='middle'?'center':an==='end'?'right':'left',valign:'middle',x:left,y:top,w:wid,h:H}});return}
  /* 分けられないもの（曲線・多角形・画像・回した図形・use など）は線画に残す */
  let pts=[];if(T==='polyline'||T==='polygon'){const v=nums(n.a.points);for(let i=0;i+1<v.length;i+=2)pts.push([v[i],v[i+1]])}
  else if(T==='rect'||T==='image'||T==='use'||T==='foreignObject')pts=[[A('x'),A('y')],[A('x')+A('width'),A('y')+A('height')]];
  else if(T==='circle'||T==='ellipse'){const rx=A('r')||A('rx'),ry=A('r')||A('ry');pts=[[A('cx')-rx,A('cy')-ry],[A('cx')+rx,A('cy')+ry]]}
  else if(T==='text'){const z=(+nums(s2['font-size'])[0]||16);pts=[[A('x')-z*4,A('y')-z],[A('x')+z*4,A('y')+z*.4]]}
  if(pts.length)leftover(n,m2,s2,st,pts)}
 const s0=style(rootN,{});walk(rootN,M0,s0,0);
 /* 文字を、それを囲む箱（1 つだけ入るもの）にまとめる */
 const boxes=parts.filter(p=>p.k==='box');const used=new Set();
 boxes.forEach(b=>{const E=b.el;const inside=parts.filter(p=>p.k==='text'&&!used.has(p)&&p.step===b.step&&p.cx>E.x&&p.cx<E.x+E.w&&p.cy>E.y&&p.cy<E.y+E.h);
  if(inside.length!==1||E.w<24||E.h<16)return;const t=inside[0];if(t.el.w>E.w*1.25)return;
  Object.assign(E,{text:t.el.text,size:t.el.size,color:t.el.color,bold:t.el.bold,align:'center',valign:'middle'});used.add(t)});
 /* 両端が箱に付いている直線は、結ぶ線（link）にする。箱を動かすと線もついてくる。点は箱の中の比（0〜1） */
 const solid=boxes.filter(b=>b.el.shape!=='none'&&b.el.w>=6&&b.el.h>=6);
 const hold=(pt,tol)=>{let best=null;solid.forEach(b=>{const E=b.el;if(pt[0]<E.x-tol||pt[0]>E.x+E.w+tol||pt[1]<E.y-tol||pt[1]>E.y+E.h+tol)return;
   const inside=pt[0]>=E.x&&pt[0]<=E.x+E.w&&pt[1]>=E.y&&pt[1]<=E.y+E.h;const edge=Math.min(Math.abs(pt[0]-E.x),Math.abs(pt[0]-E.x-E.w),Math.abs(pt[1]-E.y),Math.abs(pt[1]-E.y-E.h));
   if(!(edge<=tol||(inside&&Math.max(E.w,E.h)<=90)))return;if(!best||E.w*E.h<best.el.w*best.el.h)best=b});return best};
 parts.filter(p=>p.k==='line').forEach(p=>{const tol=Math.max(6,p.el.sw*2.5);const A=hold(p.a,tol),B=hold(p.b,tol);if(!A||!B||A===B)return;
  const uv=(b,pt)=>{const E=b.el;return [Math.min(1,Math.max(0,(pt[0]-E.x)/E.w)),Math.min(1,Math.max(0,(pt[1]-E.y)/E.h))].map(v=>Math.round(v*1000)/1000).join(',')};
  [A,B].forEach(b=>{b.id=b.id||uid()});
  p.k='link';p.el={type:'link',from:A.id+'.'+uv(A,p.a),to:B.id+'.'+uv(B,p.b),stroke:p.el.stroke,sw:p.el.sw,dash:p.el.dash,arrow:p.el.arrow,route:'straight',x:0,y:0,w:1,h:1}});
 /* 重なる線画を 1 つにまとめる（出る順が同じものだけ） */
 const blobs=parts.filter(p=>p.k==='blob');const groups=[];
 blobs.forEach(p=>{const g=groups.find(g=>g.step===p.step&&p.b[0]<=g.b[2]+2&&p.b[2]>=g.b[0]-2&&p.b[1]<=g.b[3]+2&&p.b[3]>=g.b[1]-2);
  if(g){g.items.push(p);g.b=[Math.min(g.b[0],p.b[0]),Math.min(g.b[1],p.b[1]),Math.max(g.b[2],p.b[2]),Math.max(g.b[3],p.b[3])]}else groups.push({step:p.step,b:p.b.slice(),items:[p],first:p})});
 /* まとめた結果どうしが重なれば、もう一度まとめる */
 for(let ch=true;ch;){ch=false;for(let i=0;i<groups.length&&!ch;i++)for(let j=i+1;j<groups.length;j++){const a=groups[i],b=groups[j];
  if(a.step===b.step&&a.b[0]<=b.b[2]+2&&a.b[2]>=b.b[0]-2&&a.b[1]<=b.b[3]+2&&a.b[3]>=b.b[1]-2){a.items=a.items.concat(b.items);a.b=[Math.min(a.b[0],b.b[0]),Math.min(a.b[1],b.b[1]),Math.max(a.b[2],b.b[2]),Math.max(a.b[3],b.b[3])];groups.splice(j,1);ch=true;break}}}
 const blobEl=g=>{const [x1,y1,x2,y2]=g.b;const body=g.items.sort((p,q)=>parts.indexOf(p)-parts.indexOf(q)).map(p=>{const at=INH.filter(k=>p.s[k]!=null).map(k=>' '+k+'="'+escA(p.s[k])+'"').join('');
   return '<g transform="matrix('+p.m.map(v=>R(v*1000)/1000).join(' ')+')"'+at+'>'+ser(Object.assign({},p.n,{a:Object.assign({},p.n.a,{transform:undefined})}))+'</g>'}).join('');
  const fam=s0['font-family']?' font-family="'+escA(s0['font-family'])+'"':'';
  return {type:'fig',name:'_svg',label:(e.label||e.name)+' の線画',params:{svg:'<svg viewBox="'+[x1,y1,x2-x1,y2-y1].map(R).join(' ')+'" preserveAspectRatio="none" style="width:100%;height:100%;overflow:visible"'+fam+'>'+(defs.length?'<defs>'+defs.join('')+'</defs>':'')+body+'</svg>'},x:x1,y:y1,w:x2-x1,h:y2-y1}};
 /* 元の重なり順で並べる */
 const order=[];const placed=new Set();
 parts.forEach(p=>{if(used.has(p))return;if(p.k==='blob'){const g=groups.find(g=>g.items.includes(p));if(placed.has(g))return;placed.add(g);order.push({el:blobEl(g),step:g.step,k:'blob'})}else order.push(p)});
 const counts={box:0,line:0,link:0,text:0,blob:0};
 const els=order.map(p=>{counts[p.k]++;const o=Object.assign({id:p.id||uid(),rot:0},p.el);['x','y','w','h'].forEach(k=>o[k]=R(o[k]));o.step=base+(p.step||0);o.grp=e.id;return o});
 return {els,counts,why:els.length?'':'分けられる部品がありません'};
};
/* 部品に分けてよい図か（組み立てで自動に分けるときの条件） */
VK.explodable=function(e,links){if(e.type!=='fig'||!VK.figs[e.name]||/^_/.test(e.name)||e.kind)return false;
 if(['mark','num','frame','leader'].includes(e.name))return false;
 const keys=[e.id,e.label].filter(Boolean);return !(links||[]).some(l=>[l.from,l.to].some(t=>keys.includes(String(t||'').split('.')[0])))};
VK.figSVG=function(e){const f=VK.figs[e.name];return f?f.render(Object.assign({},f.params||{},e.params||{})):''};
})(typeof window!=='undefined'?window:globalThis);
