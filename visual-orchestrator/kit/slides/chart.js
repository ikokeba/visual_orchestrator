/* kit/slides chart.js — 編集できるグラフ（要素 type:'chart'）。
   正は数値の定義（spec）。描くたびに SVG を作るので、編集画面で値・色・軸を直すとそのまま描き直す。PPTX では本物のグラフになる（pptx_export.js）。
   書き方は README.md「編集できるグラフ」。VK.chart.render(spec,w,h,{id}) が SVG の文字列を、VK.chart.geom が軸の目盛りと描画域を返す。 */
(function(){
'use strict';
const VK=window.VK=window.VK||{};
const C=VK.chart={};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=v=>Math.round(v*10)/10;
const TYPES={line:'折れ線',scatter:'散布図',bar:'縦棒',barh:'横棒',hist:'ヒストグラム',range:'区切りの帯'};
C.TYPES=TYPES;
/* 見た目：calm＝白い面に落ち着いた色（既定）、rich＝スライドの色（トーン・ダークに従う）、broadcast＝紺の面に白い文字（放送の解説図風。光は弱く）。
   dark：面が暗いか（濃さ・文字の色の決まりに使う） */
const LOOKS={
 calm:{bg:['#ffffff','#f7f9fb'],border:'#e2e7ee',dark:false,fg:'#2b3440',sub:'#68737f',grid:'#d5dbe3',gridOp:.75,axis:'#9aa4b1',glow:0,
  roles:{main:'#3e6896',est:'#c07c56',aux:'#4f8c84',fit:'#6d9a7c',ref:'#8e97a3',ok:'#6d9a7c',warn:'#c49a4e',bad:'#b25f5b',acc:'#3e6896',mute:'#8e97a3',fg:'#2b3440'}},
 rich:{bg:null,fg:'var(--c-fg)',sub:'var(--c-mute)',grid:'var(--c-line)',gridOp:.7,axis:'var(--c-mute)',glow:0,
  roles:{main:'var(--c-acc)',est:'var(--c-warn)',aux:'var(--c-acc2)',fit:'var(--c-ok)',ref:'var(--c-mute)',ok:'var(--c-ok)',warn:'var(--c-warn)',bad:'#c0392b',acc:'var(--c-acc)',mute:'var(--c-mute)',fg:'var(--c-fg)'}},
 broadcast:{bg:['#0b1d36','#02070f'],dark:true,fg:'#eef3fa',sub:'#a9bad0',grid:'#ffffff',gridOp:.09,axis:'#6f829c',glow:.22,
  roles:{main:'#4fd1ff',est:'#ff8a4c',aux:'#a99bff',fit:'#4fe3a0',ref:'#a9bad0',ok:'#4fe3a0',warn:'#ffb547',bad:'#ff5a6a',acc:'#4fd1ff',mute:'#6f829c',fg:'#eef3fa'}}
};
C.LOOKS=LOOKS;
/* 部品（編集画面で押して選ぶ単位）。描いた SVG の <g data-part data-i> と同じ名前 */
C.PARTS={chart:'グラフ全体',series:'系列',axisx:'横軸',axisy:'縦軸',xlabel:'横軸の名前',ylabel:'縦軸の名前',note:'注',legend:'凡例',band:'帯',rule:'基準の線',zone:'区域',mark:'強調の点',row:'行'};
C.partName=function(s,p,i){const nm=C.PARTS[p]||p;if(i==null||isNaN(i))return nm;const L={series:s.series,band:s.bands,rule:s.rules,zone:s.zones,mark:s.marks,row:s.rows}[p]||[];const q=L[+i]||{};const t=q.name||q.label||(p==='mark'&&q.big)||'';return nm+' '+(+i+1)+(t?'「'+String(t).split('\n')[0]+'」':'')};C.ROLES=['main','est','aux','fit','ref','ok','warn','bad'];
C.ROLE_NAMES={main:'主（青）',est:'推定（橙）',aux:'補助（青緑）',fit:'当てはめ',ref:'基準（灰の点線）',ok:'良い',warn:'注意',bad:'危ない'};
const look=s=>LOOKS[s.look]||LOOKS.calm;C.DEFAULT_LOOK='calm';
/* 色：役目（main など）か #hex。役目の色は look の表から */
C.color=function(s,c,fallback){const L=look(s);if(!c)c=fallback||'main';if(/^#|^rgb|^var\(/.test(c))return c;return L.roles[c]||L.roles.main};
/* 字の幅の見積もり（DOM なしで並べるため。全角 1、半角 0.58） */
const tw=(t,fs)=>[...String(t)].reduce((a,c)=>a+(c.charCodeAt(0)>0x2e80?1:.58),0)*fs;
C.textWidth=tw;
/* 目盛り：きりの良い間隔 */
function nice(lo,hi,n){if(!(hi>lo)){hi=lo+1}const span=hi-lo,raw=span/Math.max(2,n||5),p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;
 const st=(f<1.5?1:f<3?2:f<7?5:10)*p;return {lo:Math.floor(lo/st+1e-9)*st,hi:Math.ceil(hi/st-1e-9)*st,step:st}}
const dec=st=>Math.max(0,-Math.floor(Math.log10(st)+1e-9));
const fmt=(v,d)=>{const t=(Math.abs(v)<1e-12?0:v).toFixed(d);return t.replace('-','−')};
/* 定義の中の数を集めて、軸の範囲を決める */
function extent(s,axis){const v=[];const P=(p)=>{if(p&&isFinite(p[axis==='x'?0:1]))v.push(+p[axis==='x'?0:1])};
 (s.series||[]).forEach(se=>(se.data||[]).forEach(p=>Array.isArray(p)?P(p):null));
 (s.zones||[]).forEach(z=>(z.points||[]).forEach(P));(s.marks||[]).forEach(m=>P([m.x,m.y]));
 (s.bands||[]).filter(b=>(b.axis||'y')===axis).forEach(b=>{v.push(+b.from,+b.to)});(s.rules||[]).filter(r=>(r.axis||'y')===axis).forEach(r=>v.push(+r.at));
 return v.filter(isFinite)}
/* 軸 1 本：範囲・目盛り・値→画面の位置 */
function axisOf(s,name,a0,a1,isCat){const ax=s[name]||{};
 if(isCat){const cats=ax.cats||[];const n=Math.max(1,cats.length),band=(a1-a0)/n;return {cat:true,cats,band,pos:i=>a0+band*(i+.5),ticks:cats.map((c,i)=>({v:i,p:a0+band*(i+.5),t:c})),a0,a1}}
 const lg=!!ax.log;const tf=v=>lg?Math.log10(Math.max(v,1e-12)):v;
 let vals=ax.min!=null&&ax.max!=null?[]:extent(s,name);
 if(s.type==='bar'&&name==='y'||s.type==='barh'&&name==='x'||s.type==='hist'&&name==='y'){(s.series||[]).forEach(se=>(se.data||[]).forEach(d=>vals.push(+(Array.isArray(d)?d[d.length-1]:d))));vals.push(0)}
 if(s.type==='hist'&&name==='x')(s.series||[]).forEach(se=>(se.data||[]).forEach(d=>vals.push(+d[0],+d[1])));
 if(s.type==='range'&&name==='x')(s.rows||[]).forEach(r=>(r.segs||[]).forEach(g=>vals.push(+g[0],+g[1])));
 vals=vals.map(tf).filter(isFinite);
 let lo=ax.min!=null?tf(+ax.min):Math.min(...vals),hi=ax.max!=null?tf(+ax.max):Math.max(...vals);if(!isFinite(lo)){lo=0;hi=1}
 const nn=nice(lo,hi,ax.n||(Math.abs(a1-a0)>500?6:5));const exact=s.type==='hist'&&name==='x';if(ax.min==null&&!lg&&!exact)lo=nn.lo;if(ax.max==null&&!lg&&!exact)hi=nn.hi;if(hi===lo)hi=lo+1;
 const pos=v=>a0+(tf(v)-lo)/(hi-lo)*(a1-a0);
 let ticks;if(ax.ticks)ticks=ax.ticks.map(t=>Array.isArray(t)?{v:+t[0],t:String(t[1])}:{v:+t,t:null});
 else if(lg){ticks=[];for(let k=Math.ceil(lo-1e-9);k<=Math.floor(hi+1e-9);k++)ticks.push({v:Math.pow(10,k),t:null})}
 else{ticks=[];const st=nice(lo,hi,ax.n||(Math.abs(a1-a0)>500?6:5)).step;for(let v=Math.ceil(lo/st-1e-9)*st;v<=hi+st*1e-6;v+=st)ticks.push({v:+v.toPrecision(12),t:null})}
 const dd=ax.dec!=null?ax.dec:(lg?0:Math.max(...ticks.map(t=>{const s2=String(t.v);return s2.includes('.')?s2.split('.')[1].length:0}),0));
 const A={cat:false,lo,hi,log:lg,pos,ticks,a0,a1,tf,dd:Math.min(dd,4)};ticks.forEach(t=>{t.p=pos(t.v);if(t.t==null)t.t=C.fmtTick(A,t.v)});
 return A}
/* 目盛りの名札の既定の書き方と、PowerPoint の数の書式（chart_pptx.js が使う） */
C.fmtTick=(A,v)=>fmt(v,A.log?0:A.dd||0);
C.formatCode=A=>A.cat?'General':(A.log||!A.dd)?'0':'0.'+'0'.repeat(A.dd);
/* 描画域と軸。PPTX の書き出しも同じ値で本物のグラフと重ねる図形の位置を決める */
C.geom=function(s,w,h){s=s||{};const fs=C.fontSize(s,w,h),t=s.type||'line',L=look(s);
 const pad=L.bg?Math.round(fs*1.1):0;
 const legendTop=legendItems(s).length&&(s.legend||'top')==='top';
 const top=pad+fs*.8+(s.y&&s.y.label&&s.type!=='barh'&&s.type!=='range'?fs*1.6:0)+(s.note?fs*1.5:0)+(legendTop?fs*1.7:0);
 const right=pad+((s.legend==='right'&&legendItems(s).length)?Math.min(w*.32,Math.max(...legendItems(s).map(i=>tw(i.label,fs)))+fs*2.6):fs*.8)+(inlineLabels(s)?Math.min(w*.22,Math.max(0,...(s.series||[]).map(se=>tw(se.name||'',fs*.95)))+fs*.6):0);
 let left;if(t==='barh'||t==='range'){const cats=t==='range'?(s.rows||[]).map(r=>r.name):(s.y&&s.y.cats)||[];left=pad+Math.min(w*.34,Math.max(fs*2,...cats.flatMap(c=>String(c).split('\n')).map(c=>tw(c,fs)))+fs*.9)}
 else{const ya=axisOf(s,'y',h-pad-fs*3.2,top,false);left=pad+Math.max(fs,...ya.ticks.map(k=>tw(k.t,fs)))+fs*.8}
 const bottom=pad+fs*1.7+(s.x&&s.x.label?fs*1.6:0)+((t==='bar'||t==='hist')&&(s.x&&s.x.cats||[]).some(c=>String(c).includes('\n'))?fs*1.2:0);
 let right2=right;if(t!=='bar'){const xa=axisOf(s,'x',left,w-right,false);const lt=xa.ticks[xa.ticks.length-1];if(lt)right2=Math.max(right,pad+tw(lt.t,fs)/2+fs*.3)}
 const P={x:left,y:top,w:Math.max(40,w-left-right2),h:Math.max(40,h-top-bottom)};
 let X,Y;
 if(t==='bar'){X=axisOf(s,'x',P.x,P.x+P.w,true);Y=axisOf(s,'y',P.y+P.h,P.y,false)}
 else if(t==='barh'){Y=axisOf(s,'y',P.y,P.y+P.h,true);X=axisOf(s,'x',P.x,P.x+P.w,false)}
 else if(t==='range'){Y=axisOf(Object.assign({},s,{y:{cats:(s.rows||[]).map(r=>r.name)}}),'y',P.y,P.y+P.h,true);X=axisOf(s,'x',P.x,P.x+P.w,false)}
 else{X=axisOf(s,'x',P.x,P.x+P.w,false);Y=axisOf(s,'y',P.y+P.h,P.y,false)}
 return {fs,pad,P,X,Y,type:t,look:L}};
C.fontSize=(s,w,h)=>s.font?+s.font:Math.max(14,Math.min(22,Math.round(Math.min(w/34,h/15))));
function legendItems(s){if(s.legend==='none'||s.legend==='inline')return [];if(s.legendItems)return s.legendItems;
 const its=(s.series||[]).filter(se=>se.name&&se.legend!==false).map(se=>({label:se.name,color:se.color||se.role,mark:s.type==='bar'||s.type==='barh'||s.type==='hist'?'box':s.type==='scatter'?'dot':'line',dash:se.dash||se.role==='ref'}));
 return its.length>1||(s.legend&&s.legend!=='auto')?its:[]}
function inlineLabels(s){return s.legend==='inline'&&(s.type==='line'||!s.type)}
C.legendItems=legendItems;
/* 値の表（PPTX のグラフと、編集画面の表で使う）：系列ごとの [x,y] */
C.points=se=>(se.data||[]).map(p=>Array.isArray(p)?p.map(Number):[NaN,+p]);
/* ── SVG ── */
C.render=function(s,w,h,o){s=s||{};o=o||{};const id=(o.id||'c')+'_';const g=C.geom(s,w,h);const {fs,P,X,Y}=g,L=g.look,t=g.type;
 const out=[],defs=[];const col=c=>C.color(s,c);
 const gp=(p,i)=>out.push('<g data-part="'+p+'"'+(i!=null?' data-i="'+i+'"':'')+'>'),ge=()=>out.push('</g>');
 const T=(x,y,str,o2)=>{o2=o2||{};return '<text x="'+R(x)+'" y="'+R(y)+'" font-size="'+R(Math.max(13,o2.fs||fs))+'"'+(o2.anchor?' text-anchor="'+o2.anchor+'"':'')+(o2.base?' dominant-baseline="'+o2.base+'"':'')+(o2.bold?' font-weight="700"':'')+' fill="'+(o2.fill||L.fg)+'"'+(o2.op?' opacity="'+o2.op+'"':'')+'>'+esc(str)+'</text>'};
 const lines=(x,y,str,o2)=>String(str).split('\n').map((ln,i,a)=>T(x,y+(i-(a.length-1)/2)*(o2&&o2.fs||fs)*1.2,ln,o2)).join('');
 if(L.bg){defs.push('<linearGradient id="'+id+'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+L.bg[0]+'"/><stop offset="1" stop-color="'+L.bg[1]+'"/></linearGradient>');
  out.push('<rect class="vkc-bg" data-part="chart" x="0" y="0" width="'+w+'" height="'+h+'" rx="'+Math.round(fs*.7)+'" fill="url(#'+id+'bg)"'+(L.border?' stroke="'+L.border+'" stroke-width="1"':'')+'/>')}
 if(L.glow)defs.push('<filter id="'+id+'gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="'+R(fs*.22)+'"/></filter>');
 defs.push('<filter id="'+id+'sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="'+R(fs*.12)+'" stdDeviation="'+R(fs*.2)+'" flood-color="#000" flood-opacity="'+(L.dark?.35:L.bg?.08:.16)+'"/></filter>');
 defs.push('<clipPath id="'+id+'pa"><rect x="'+R(P.x)+'" y="'+R(P.y-2)+'" width="'+R(P.w)+'" height="'+R(P.h+4)+'"/></clipPath>');
 const sx=v=>X.pos(v),sy=v=>Y.pos(v);
 /* 区域（多角形）・帯 */
 (s.zones||[]).forEach((z,zi)=>{const pts=(z.points||[]).map(p=>R(sx(p[0]))+','+R(sy(p[1]))).join(' ');out.push('<polygon data-part="zone" data-i="'+zi+'" class="vkc-zone" points="'+pts+'" fill="'+col(z.tone||'ok')+'" fill-opacity="'+(z.op!=null?z.op:.2)+'" stroke="'+(z.line?col(z.tone):'none')+'" clip-path="url(#'+id+'pa)"/>')});
 (s.bands||[]).forEach((b,bi)=>{gp('band',bi);const ax=b.axis||'y';let x0,x1,y0,y1;if(ax==='y'){x0=P.x;x1=P.x+P.w;y0=sy(Math.max(+b.from,+b.to));y1=sy(Math.min(+b.from,+b.to))}else{y0=P.y;y1=P.y+P.h;x0=sx(Math.min(+b.from,+b.to));x1=sx(Math.max(+b.from,+b.to))}
  const c=col(b.tone||'ok');out.push('<rect class="vkc-band" x="'+R(Math.max(P.x,x0))+'" y="'+R(Math.max(P.y,y0))+'" width="'+R(Math.max(0,Math.min(P.x+P.w,x1)-Math.max(P.x,x0)))+'" height="'+R(Math.max(0,Math.min(P.y+P.h,y1)-Math.max(P.y,y0)))+'" fill="'+c+'" fill-opacity="'+(b.op!=null?b.op:.14)+'"/>');
  if(b.label)out.push(T(ax==='y'?P.x+fs*.5:Math.max(P.x,x0)+fs*.4,ax==='y'?Math.max(P.y,y0)+fs*1.2:P.y+fs*1.2,b.label,{fs:fs*.9,fill:c,bold:true}));ge()});
 /* 格子と目盛り */
 const gl=(x1,y1,x2,y2)=>'<line x1="'+R(x1)+'" y1="'+R(y1)+'" x2="'+R(x2)+'" y2="'+R(y2)+'" stroke="'+L.grid+'" stroke-opacity="'+L.gridOp+'" stroke-width="1"/>';
 gp('axisy');if(!Y.cat){Y.ticks.forEach(k=>{if(k.p<P.y-1||k.p>P.y+P.h+1)return;out.push(gl(P.x,k.p,P.x+P.w,k.p));out.push(T(P.x-fs*.5,k.p,k.t,{anchor:'end',base:'central',fill:L.sub}))})}
 else{Y.ticks.forEach(k=>out.push(lines(P.x-fs*.6,k.p,k.t,{anchor:'end',base:'central'})))}ge();
 gp('axisx');if(!X.cat){X.ticks.forEach(k=>{if(k.p<P.x-1||k.p>P.x+P.w+1)return;if(Y.cat)out.push(gl(k.p,P.y,k.p,P.y+P.h));out.push(T(k.p,P.y+P.h+fs*1.25,k.t,{anchor:'middle',fill:L.sub}))})}
 else{X.ticks.forEach(k=>out.push(lines(k.p,P.y+P.h+fs*1.3+(String(k.t).includes('\n')?fs*.6:0),k.t,{anchor:'middle'})))}
 if(!Y.cat)out.push('<line x1="'+R(P.x)+'" y1="'+R(P.y+P.h)+'" x2="'+R(P.x+P.w)+'" y2="'+R(P.y+P.h)+'" stroke="'+L.axis+'" stroke-width="1.5"/>');ge();
 if(s.x&&s.x.label){gp('xlabel');out.push(T(P.x+P.w/2,P.y+P.h+fs*2.9+((X.cat&&X.cats.some(c=>String(c).includes('\n')))?fs*1.2:0),s.x.label+(s.x.unit?' ['+s.x.unit+']':''),{anchor:'middle',fill:L.sub}));ge()}
 const legendTop=legendItems(s).length&&(s.legend||'top')==='top';
 let hy=g.pad+fs*1.3;const yl=s.y&&s.y.label&&!Y.cat;
 if(yl){gp('ylabel');out.push(T(Math.max(g.pad,P.x-fs*2),hy,s.y.label+(s.y.unit?' ['+s.y.unit+']':''),{fill:L.sub}));ge();hy+=fs*1.6}
 if(s.note){gp('note');out.push(T(P.x+fs*.2,hy,s.note,{fs:fs*.85,fill:L.sub}));ge();hy+=fs*1.5}
 const legY=hy+fs*.2;
 /* 系列 */
 const series=s.series||[];const nS=Math.max(1,series.length);const inl=[];
 series.forEach((se,i)=>{gp('series',i);const c=col(se.color||se.role||(i?['est','aux','fit'][(i-1)%3]:'main'));const pts=C.points(se);const sid=id+'s'+i;const dash=se.dash||se.role==='ref';
  if(t==='line'||t==='scatter'){const P2=pts.filter(p=>isFinite(p[0])&&isFinite(p[1])).map(p=>[sx(p[0]),sy(p[1])]);if(!P2.length)return;
   const showLine=(t==='line'&&se.line!==false)||se.line===true,showPts=se.points===true||(t==='scatter'&&se.points!==false&&se.line!==true);
   if(showLine){const d='M'+P2.map(p=>R(p[0])+' '+R(p[1])).join(' L');
    if(se.area){defs.push('<linearGradient id="'+sid+'ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c+'" stop-opacity="'+(L.dark?.38:L.bg?.22:.3)+'"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></linearGradient>');
     out.push('<path class="vkc-area" d="'+d+' L'+R(P2[P2.length-1][0])+' '+R(P.y+P.h)+' L'+R(P2[0][0])+' '+R(P.y+P.h)+' Z" fill="url(#'+sid+'ar)" clip-path="url(#'+id+'pa)"/>')}
    const lw=se.width||(se.role==='ref'?fs*.11:fs*.2);
    if(L.glow&&!dash)out.push('<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+R(lw*3.2)+'" stroke-opacity="'+L.glow+'" filter="url(#'+id+'gl)" clip-path="url(#'+id+'pa)"/>');
    out.push('<path class="vkc-line" data-s="'+i+'" d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+R(lw)+'" stroke-linejoin="round" stroke-linecap="round"'+(dash?' stroke-dasharray="'+R(lw*2.4)+' '+R(lw*2)+'"':'')+' clip-path="url(#'+id+'pa)"/>');
    if(inlineLabels(s)&&se.name){let q=P2[P2.length-1];if(se.labelAt!=null){const k=pts.findIndex(p=>p[0]>=+se.labelAt);if(k>=0)q=[sx(pts[k][0]),sy(pts[k][1])]}inl.push({i,x:q[0]+fs*.45,y:q[1],t:se.name,c,anchor:se.labelAt!=null?'start':'start'})}}
   if(showPts){const r=se.size||fs*(t==='scatter'?.28:.24);P2.forEach(p=>out.push('<circle class="vkc-pt" cx="'+R(p[0])+'" cy="'+R(p[1])+'" r="'+R(r)+'" fill="'+c+'" fill-opacity="'+(se.op!=null?se.op:.85)+'" stroke="'+(L.bg?L.bg[1]:'var(--c-bg)')+'" stroke-width="'+R(r*.35)+'"/>'))}}
  if(t==='bar'){const bw=X.band*.78/nS,gap=X.band*.11;pts.forEach((p,k)=>{const v=p[1];if(!isFinite(v))return;const x=X.a0+X.band*k+gap+bw*i,y0=sy(0),y1=sy(v),hh=Math.abs(y0-y1),rr=Math.min(bw*.18,hh,fs*.5);
    const cc=se.colors&&se.colors[k]?col(se.colors[k]):c;defs.push('<linearGradient id="'+sid+'b'+k+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+cc+'"/><stop offset="1" stop-color="'+cc+'" stop-opacity="'+(L.dark?.55:.72)+'"/></linearGradient>');
    out.push('<path class="vkc-bar" d="M'+R(x)+' '+R(y0)+' L'+R(x)+' '+R(Math.min(y0,y1)+rr)+' Q'+R(x)+' '+R(Math.min(y0,y1))+' '+R(x+rr)+' '+R(Math.min(y0,y1))+' L'+R(x+bw-rr)+' '+R(Math.min(y0,y1))+' Q'+R(x+bw)+' '+R(Math.min(y0,y1))+' '+R(x+bw)+' '+R(Math.min(y0,y1)+rr)+' L'+R(x+bw)+' '+R(y0)+' Z" fill="url(#'+sid+'b'+k+')" filter="url(#'+id+'sh)"/>');
    if(se.values!==false&&s.values!==false)out.push(T(x+bw/2,Math.min(y0,y1)-fs*.45,se.labels&&se.labels[k]!=null?se.labels[k]:fmt(v,se.dec!=null?+se.dec:dec(Math.abs(v)<1?.01:Math.abs(v)<10?.1:1)),{anchor:'middle',fs:fs*.95,bold:true}))})}
  if(t==='barh'){const bh=Y.band*.5/nS,gap=Y.band*.25;pts.forEach((p,k)=>{const v=p[1];if(!isFinite(v))return;const y=Y.a0+Y.band*k+gap+bh*i,x0=sx(X.log?Math.pow(10,X.lo):0),x1=sx(v),ww=Math.max(fs*.3,x1-x0),rr=Math.min(bh*.3,fs*.45);const cc=se.colors&&se.colors[k]?col(se.colors[k]):c;
    defs.push('<linearGradient id="'+sid+'b'+k+'" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+cc+'" stop-opacity="'+(L.dark?.55:.72)+'"/><stop offset="1" stop-color="'+cc+'"/></linearGradient>');
    out.push('<path class="vkc-bar" d="M'+R(x0)+' '+R(y)+' L'+R(x0+ww-rr)+' '+R(y)+' Q'+R(x0+ww)+' '+R(y)+' '+R(x0+ww)+' '+R(y+rr)+' L'+R(x0+ww)+' '+R(y+bh-rr)+' Q'+R(x0+ww)+' '+R(y+bh)+' '+R(x0+ww-rr)+' '+R(y+bh)+' L'+R(x0)+' '+R(y+bh)+' Z" fill="url(#'+sid+'b'+k+')" filter="url(#'+id+'sh)"/>');
    if(se.values!==false&&s.values!==false)out.push(T(x0+ww+fs*.4,y+bh/2,se.labels&&se.labels[k]!=null?se.labels[k]:fmt(v,se.dec!=null?+se.dec:0),{base:'central',bold:true}));
    if(se.notes&&se.notes[k])out.push(T(x0,y+bh+fs*1.05,se.notes[k],{fs:fs*.82,fill:L.sub}))})}
  if(t==='hist'){(se.data||[]).forEach((d,k)=>{const x0=sx(+d[0]),x1=sx(+d[1]),y1=sy(+d[2]),y0=sy(0);out.push('<rect class="vkc-bar" x="'+R(x0+.6)+'" y="'+R(y1)+'" width="'+R(Math.max(0,x1-x0-1.2))+'" height="'+R(Math.max(0,y0-y1))+'" fill="'+c+'" fill-opacity="'+(se.op!=null?se.op:.75)+'"/>')})}
  ge()});
 if(t==='range'){(s.rows||[]).forEach((r,k)=>{gp('row',k);const bh=Y.band*.58,y=Y.a0+Y.band*k+(Y.band-bh)/2;(r.segs||[]).forEach((g2,j)=>{const x0=sx(+g2[0]),x1=sx(+g2[1]),c=col(g2[3]||'main');const first=j===0,last=j===r.segs.length-1,rr=Math.min(bh*.3,fs*.5);
   out.push('<rect class="vkc-seg" x="'+R(x0+1)+'" y="'+R(y)+'" width="'+R(Math.max(0,x1-x0-2))+'" height="'+R(bh)+'" rx="'+R(first||last?rr:2)+'" fill="'+c+'" fill-opacity="'+(L.dark?.8:.85)+'" filter="url(#'+id+'sh)"/>');
   if(g2[2]&&tw(g2[2],fs*.9)<x1-x0-fs*.4)out.push(T((x0+x1)/2,y+bh/2,g2[2],{anchor:'middle',base:'central',fs:fs*.9,bold:true,fill:L.dark?'#06101d':'#ffffff'}));
   });ge()})}
 /* 線の名前（重ならないよう上下にずらす） */
 inl.sort((a,b)=>a.y-b.y).forEach((q,k,a)=>{if(k&&q.y-a[k-1].y<fs*1.15)q.y=a[k-1].y+fs*1.15});inl.forEach(q=>{gp('series',q.i);out.push(T(q.x,q.y,q.t,{base:'central',fs:fs*.95,fill:q.c,bold:true}));ge()});
 /* 基準の線 */
 (s.rules||[]).forEach((r,ri)=>{gp('rule',ri);const ax=r.axis||'x',c=col(r.tone||'ref');let d;if(ax==='x'){const x=sx(+r.at);d=[x,r.to!=null?sy(+r.to):P.y,x,P.y+P.h]}else{const y=sy(+r.at);d=[P.x,y,P.x+P.w,y]}
  out.push('<line class="vkc-rule" x1="'+R(d[0])+'" y1="'+R(d[1])+'" x2="'+R(d[2])+'" y2="'+R(d[3])+'" stroke="'+c+'" stroke-width="'+R(fs*.11)+'" stroke-dasharray="'+R(fs*.3)+' '+R(fs*.22)+'"/>');
  if(r.label){if(ax==='x'){const right=r.side!=='left';out.push(T(d[0]+(right?fs*.4:-fs*.4),P.y+P.h-fs*.7,r.label,{anchor:right?'start':'end',fs:fs*.92,fill:L.fg}))}else out.push(T(P.x+P.w-fs*.2,d[1]-fs*.45,r.label,{anchor:'end',fs:fs*.92,fill:c}))}ge()});
 /* 区域の名前 */
 (s.zones||[]).forEach((z,zi)=>{if(!z.label)return;gp('zone',zi);let at=z.at;if(!at){const ps=z.points||[];at=[ps.reduce((a,p)=>a+p[0],0)/ps.length,ps.reduce((a,p)=>a+p[1],0)/ps.length]}out.push(T(sx(at[0]),sy(at[1]),z.label,{anchor:'middle',base:'central',fs:fs*1.15,bold:true}));ge()});
 /* 強調の点と吹き出し */
 (s.marks||[]).forEach((m,mi)=>{gp('mark',mi);const x=sx(+m.x),y=sy(+m.y),c=col(m.tone||'main'),r=fs*(m.big?.42:.32);
  out.push('<circle cx="'+R(x)+'" cy="'+R(y)+'" r="'+R(r*2.1)+'" fill="'+c+'" fill-opacity="'+(L.dark?.22:.16)+'"/><circle class="vkc-mark" cx="'+R(x)+'" cy="'+R(y)+'" r="'+R(r)+'" fill="'+(L.bg?'#ffffff':'var(--c-bg)')+'" stroke="'+c+'" stroke-width="'+R(r*.55)+'"/>');
  if(m.label!=null||m.big!=null){const lx=m.at?sx(+m.at[0]):x+(m.dx!=null?+m.dx:fs*2.4)*(m.dx!=null?1:1),ly=m.at?sy(+m.at[1]):y+(m.dy!=null?+m.dy:fs*1.6);const anc=lx<x?'end':'start';
   out.push('<line x1="'+R(x+(lx>x?r:-r))+'" y1="'+R(y)+'" x2="'+R(lx+(lx>x?-fs*.3:fs*.3))+'" y2="'+R(ly-(m.big?fs*.9:fs*.35))+'" stroke="'+L.sub+'" stroke-width="1.2"/>');
   if(m.big!=null){out.push(T(lx,ly,m.big,{anchor:anc,fs:fs*2.6,bold:true}));if(m.label)out.push(T(lx,ly+fs*1.5,m.label,{anchor:anc,fs:fs*.95,fill:L.sub}))}
   else out.push(lines(lx,ly,m.label,{anchor:anc,fs:fs*.95,bold:!!m.bold}))}ge()});
 /* 凡例 */
 const LI=legendItems(s);
 if(LI.length){gp('legend');const pos=s.legend||'top';const sw=fs*1.3;let x=P.x,y=pos==='top'?legY:P.y+fs*.6;
  LI.forEach((it,k)=>{const c=col(it.color||'main');if(pos==='right'){x=P.x+P.w+fs*1.1+(inlineLabels(s)?0:0);y=P.y+fs*.6+k*fs*1.8}
   let mk;if(it.mark==='box'||it.mark==='zone')mk='<rect x="'+R(x)+'" y="'+R(y-fs*.45)+'" width="'+R(sw*.8)+'" height="'+R(fs*.9)+'" rx="'+R(fs*.18)+'" fill="'+c+'"'+(it.mark==='zone'?' fill-opacity=".55"':'')+'/>'+(it.letter?T(x+sw*.4,y,it.letter,{anchor:'middle',base:'central',fs:fs*.8,bold:true,fill:L.dark?'#06101d':'#ffffff'}):'');
   else if(it.mark==='dot')mk='<circle cx="'+R(x+sw*.4)+'" cy="'+R(y)+'" r="'+R(fs*.3)+'" fill="'+c+'"/>';
   else mk='<line x1="'+R(x)+'" y1="'+R(y)+'" x2="'+R(x+sw)+'" y2="'+R(y)+'" stroke="'+c+'" stroke-width="'+R(fs*.2)+'"'+(it.dash?' stroke-dasharray="'+R(fs*.3)+' '+R(fs*.22)+'"':'')+' stroke-linecap="round"/>';
   out.push(mk+T(x+sw+fs*.4,y,it.label,{base:'central',fs:fs*.92}));if(pos==='top')x+=sw+fs*.4+tw(it.label,fs*.92)+fs*1.2});ge()}
 const fam=' font-family="var(--vk-font, \'Noto Sans JP\', sans-serif)"';
 return '<svg class="vkc vkc-'+t+'" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="'+esc(s.title||TYPES[t]||'グラフ')+'"'+fam+' style="overflow:visible">'+'<defs>'+defs.join('')+'</defs>'+out.join('')+'</svg>'};
/* 点の名前（結ぶ線の端）：marks の id か、「x,y」の値（データの座標）。0〜1 の比で返す */
C.anchor=function(s,w,h,name){if(!s)return null;const g=C.geom(s,w,h);const m=(s.marks||[]).find(q=>q.id===name);let x,y;
 if(m){x=g.X.pos(+m.x);y=g.Y.pos(+m.y)}else if(/^v-?[\d.]+_-?[\d.]+$/.test(name)){const [a,b]=name.slice(1).split('_').map(Number);x=g.X.pos(a);y=g.Y.pos(b)}else if(name==='plot'){return [(g.P.x+g.P.w/2)/w,(g.P.y+g.P.h/2)/h]}else return null;
 return [x/w,y/h]};
/* 画面の位置（グラフの左上からの px）→ データの値。点を引いて動かすときに使う。項目の軸は番号を返す */
C.invert=function(s,w,h,px,py){const g=C.geom(s,w,h);const one=(A,p)=>{if(A.cat)return Math.max(0,Math.min(A.cats.length-1,Math.round((p-A.a0)/A.band-.5)));const v=A.lo+(p-A.a0)/(A.a1-A.a0)*(A.hi-A.lo);return A.log?Math.pow(10,v):v};
 return [one(g.X,px),one(g.Y,py)]};
/* 引いて決めた値を、軸の目盛りに見合う桁で丸める（目盛りの間隔の 1/20 まで） */
C.snapValue=function(s,w,h,axis,v){const g=C.geom(s,w,h);const A=axis==='x'?g.X:g.Y;if(A.cat||A.log)return Math.round(v*1000)/1000;const t=A.ticks;const st=t.length>1?Math.abs(t[1].v-t[0].v):(A.hi-A.lo)/5;const q=st/20;const d=Math.max(0,-Math.floor(Math.log10(q)+1e-9));return +(Math.round(v/q)*q).toFixed(Math.min(6,d))};
/* データの表（編集画面の「データの編集」）：定義 ⇄ 表。表は {kind, head:[列の名前], rows:[[セル]]}。定義が正で、表は見せ方 */
C.toTable=function(s){const t=s.type||'line',ser=s.series||[];const nl=v=>v==null?'':String(v).replace(/\n/g,'\\n');
 if(t==='range'){const rows=[];(s.rows||[]).forEach(r=>(r.segs||[]).forEach(g=>rows.push([nl(r.name),g[0],g[1],nl(g[2]),g[3]||''])));return {kind:'range',head:['行','から','まで','名前','色'],rows}}
 if(t==='bar'||t==='barh'){const ax=t==='bar'?'x':'y';const cats=(s[ax]||{}).cats||[];const n=Math.max(cats.length,0,...ser.map(se=>(se.data||[]).length));const rows=[];
  for(let k=0;k<n;k++)rows.push([nl(cats[k])].concat(ser.map(se=>{const v=(se.data||[])[k];return v==null?'':Array.isArray(v)?v[v.length-1]:v})));return {kind:'cat',head:['項目'].concat(ser.map(se=>se.name||'')),rows}}
 if(t==='hist'){const n=Math.max(0,...ser.map(se=>(se.data||[]).length));const rows=[];for(let k=0;k<n;k++)rows.push([].concat(...ser.map(se=>{const d=(se.data||[])[k];return d?[d[0],d[1],d[2]]:['','','']})));
  return {kind:'hist',head:[].concat(...ser.map(se=>[(se.name||'')+'：左',(se.name||'')+'：右',(se.name||'')+'：数'])),rows}}
 const P=ser.map(se=>C.points(se));const xs=P[0]?P[0].map(p=>p[0]):[];
 const shared=P.length>0&&P.every(Q=>Q.length===xs.length&&Q.every((p,k)=>p[0]===xs[k]));
 if(shared)return {kind:'xy',head:[(s.x&&s.x.label)||'x'].concat(ser.map(se=>se.name||'')),rows:xs.map((x,k)=>[x].concat(P.map(Q=>Q[k][1])))};
 const n=Math.max(0,...P.map(Q=>Q.length));const rows=[];for(let k=0;k<n;k++)rows.push([].concat(...P.map(Q=>Q[k]?[Q[k][0],Q[k][1]]:['',''])));
 return {kind:'pairs',head:[].concat(...ser.map(se=>[(se.name||'')+'：x',(se.name||'')+'：y'])),rows}};
/* 表を定義に戻す。空のセルの点は落とす。系列の名前・色・線の決まりなど、表に無い項目は残す */
C.fromTable=function(s,tb){const t=s.type||'line';const num=v=>{const x=parseFloat(String(v).replace('−','-').replace(/,/g,''));return isFinite(x)?x:null};const un=v=>String(v==null?'':v).replace(/\\n/g,'\n');
 const keep=(i)=>Object.assign({},(s.series||[])[i]||{name:'系列 '+(i+1),role:C.ROLES[i%C.ROLES.length]});
 if(tb.kind==='range'){const out=[];tb.rows.forEach(r=>{const a=num(r[1]),b=num(r[2]);if(a==null||b==null)return;const nm=un(r[0]);let row=out[out.length-1];if(!row||row.name!==nm){row={name:nm,segs:[]};out.push(row)}row.segs.push([a,b,un(r[3]),String(r[4]||'main')])});
  const old=s.rows||[];s.rows=out.map((r,k)=>Object.assign({},old[k]||{},r));return s}
 if(tb.kind==='cat'){const ax=t==='barh'?'y':'x';s[ax]=Object.assign({},s[ax]||{},{cats:tb.rows.map(r=>un(r[0]))});
  s.series=tb.head.slice(1).map((h,i)=>{const se=keep(i);se.name=String(h);se.data=tb.rows.map(r=>{const v=num(r[i+1]);return v==null?0:v});return se});return s}
 if(tb.kind==='hist'){const m=Math.floor(tb.head.length/3);s.series=[...Array(m)].map((_,i)=>{const se=keep(i);const nm=String(tb.head[i*3]).replace(/：左$/,'');if(nm)se.name=nm;
   se.data=tb.rows.map(r=>[num(r[i*3]),num(r[i*3+1]),num(r[i*3+2])]).filter(d=>d.every(v=>v!=null));return se});return s}
 if(tb.kind==='xy'){s.series=tb.head.slice(1).map((h,i)=>{const se=keep(i);const old=C.points(se);se.name=String(h);
   se.data=tb.rows.map((r,k)=>{const x=num(r[0]),y=num(r[i+1]);if(x==null||y==null)return null;const o=(se.data||[])[k];return Array.isArray(o)&&o.length>2&&old[k]&&old[k][0]===x?[x,y].concat(o.slice(2)):[x,y]}).filter(Boolean);return se});return s}
 const m=Math.floor(tb.head.length/2);s.series=[...Array(m)].map((_,i)=>{const se=keep(i);const nm=String(tb.head[i*2]).replace(/：x$/,'');if(nm)se.name=nm;
  se.data=tb.rows.map((r,k)=>{const x=num(r[i*2]),y=num(r[i*2+1]);if(x==null||y==null)return null;const o=(se.data||[])[k];return Array.isArray(o)&&o.length>2?[x,y].concat(o.slice(2)):[x,y]}).filter(Boolean);return se});return s};
/* 表の中の 1 マスに、表計算から写した文字（タブと改行で区切る）を貼る。表は広がる */
C.pasteTable=function(tb,r0,c0,text){const lines=String(text).replace(/\r/g,'').replace(/\n$/,'').split('\n').map(l=>l.split('\t'));const W=tb.head.length;
 lines.forEach((cells,dr)=>{const r=r0+dr;while(tb.rows.length<=r)tb.rows.push(Array(W).fill(''));cells.forEach((v,dc)=>{const c=c0+dc;if(c<W)tb.rows[r][c]=v.trim()})});return tb};
/* 新しいグラフの見本（編集画面の「グラフを追加」）と、種類を変えたときに足りない項目を足す */
C.sample=function(t){t=TYPES[t]?t:'line';const s={type:t,title:''};
 if(t==='line')Object.assign(s,{x:{label:'時間',unit:'分'},y:{label:'値',unit:''},series:[{name:'系列 1',role:'main',area:true,data:[[0,2],[10,5],[20,4],[30,8],[40,7]]}]});
 if(t==='scatter')Object.assign(s,{x:{label:'本物の値',unit:''},y:{label:'測った値',unit:''},series:[{name:'測定',role:'aux',data:[[1,1.2],[2,1.8],[3,3.3],[4,3.9],[5,5.4]]}]});
 if(t==='bar')Object.assign(s,{x:{cats:['A','B','C']},y:{label:'値',unit:''},series:[{name:'系列 1',role:'main',data:[3,5,4]}]});
 if(t==='barh')Object.assign(s,{y:{cats:['A','B','C']},x:{label:'値',unit:''},series:[{name:'系列 1',role:'aux',data:[3,5,4]}]});
 if(t==='hist')Object.assign(s,{x:{label:'誤差',unit:''},y:{label:'件数',unit:'件'},series:[{name:'誤差',role:'aux',data:[[-2,-1,3],[-1,0,8],[0,1,9],[1,2,4]]}]});
 if(t==='range')Object.assign(s,{x:{label:'値',unit:''},rows:[{name:'区切り',segs:[[0,30,'低','bad'],[30,70,'ふつう','ok'],[70,100,'高','warn']]}]});
 return s};
C.fill=function(s){const t=s.type||'line',d=C.sample(t);
 if(t==='bar'&&!((s.x||{}).cats||[]).length){const n=Math.max(1,...(s.series||[]).map(se=>(se.data||[]).length));s.x=Object.assign({},s.x,{cats:Array.from({length:n},(_,i)=>'項目 '+(i+1))});s.series=(s.series||[]).map(se=>Object.assign({},se,{data:(se.data||[]).map(p=>Array.isArray(p)?p[p.length-1]:p)}))}
 if(t==='barh'&&!((s.y||{}).cats||[]).length){const n=Math.max(1,...(s.series||[]).map(se=>(se.data||[]).length));s.y=Object.assign({},s.y,{cats:Array.from({length:n},(_,i)=>'項目 '+(i+1))});s.series=(s.series||[]).map(se=>Object.assign({},se,{data:(se.data||[]).map(p=>Array.isArray(p)?p[p.length-1]:p)}))}
 if((t==='line'||t==='scatter')&&(s.series||[]).some(se=>(se.data||[]).some(p=>!Array.isArray(p))))s.series=s.series.map(se=>Object.assign({},se,{data:(se.data||[]).map((p,i)=>Array.isArray(p)?p:[i,+p])}));
 if(t==='range'&&!(s.rows||[]).length)s.rows=d.rows;if(t!=='range'&&!(s.series||[]).length)s.series=d.series;
 if(t==='hist'&&(s.series||[]).some(se=>(se.data||[]).some(p=>!Array.isArray(p)||p.length<3)))s.series=d.series;
 return s};
/* 定義の確かめ：描けない・読めない所を文で返す（layoutcheck と編集画面が使う） */
C.check=function(s){const out=[];if(!s||typeof s!=='object')return ['グラフの定義がありません'];const t=s.type||'line';if(!TYPES[t])out.push('知らない種類 type='+t+'（'+Object.keys(TYPES).join('・')+'）');
 if(t!=='range'&&!(s.series||[]).length)out.push('系列（series）がありません');
 if(t==='range'&&!(s.rows||[]).length)out.push('行（rows）がありません');
 (s.series||[]).forEach((se,i)=>{if(!(se.data||[]).length)out.push('系列 '+(i+1)+'「'+(se.name||'')+'」に値がありません')});
 if((t==='bar')&&!((s.x||{}).cats||[]).length)out.push('縦棒には x.cats（項目の名前）が要ります');if(t==='barh'&&!((s.y||{}).cats||[]).length)out.push('横棒には y.cats（項目の名前）が要ります');
 if(t!=='bar'&&t!=='barh'&&t!=='range'&&!((s.y||{}).label))out.push('縦軸の名前（y.label）がありません');
 return out};
})();
