/* kit/slides chart_pptx.js — 編集できるグラフ（chart）を、PowerPoint の本物のグラフにする。
   データ（線・点・棒）は本物のグラフ（PptxGenJS の addChart。PowerPoint の「データの編集」で直せる）。
   本物のグラフで描けない物（帯・区域・線の下の濃淡・基準の線・強調の点・吹き出し・凡例・軸の名前）は、同じ位置に図形と文字で重ねる。
   位置は chart.js の VK.chart.geom と同じ計算（描画域を manualLayout で固定し、軸の最小・最大も固定する）。
   区切りの帯（range）は本物のグラフにせず、四角と文字で組む。
   DOM を使わないので、node でも回せる（chart_pptx_check.mjs）。
   VK.chartPptx(pptx, slide, {spec,x,y,w,h}, {color(c)→'RRGGBB', font, fixes}) */
(function(){
'use strict';
const VK=(typeof window!=='undefined'?window:globalThis).VK=(typeof window!=='undefined'?window:globalThis).VK||{};
const I=px=>px/96,PT=px=>Math.round(px*.75*2)/2;
VK.chartPptx=function(pptx,slide,it,o){
 const C=VK.chart;if(!C)throw new Error('chart.js がありません');
 const s=it.spec||{},W=it.w,H=it.h,g=C.geom(s,W,H),L=g.look,P=g.P,fs=g.fs,t=g.type,X=g.X,Y=g.Y;
 const font=o.font||'Yu Gothic UI';const hex=c=>o.color(c)||'888888';const col=c=>hex(C.color(s,c));
 const fg=hex(L.fg),sub=hex(L.sub),grid=hex(L.grid);const tw=C.textWidth;
 const X0=it.x,Y0=it.y;
 /* 文字：x,y は SVG と同じ（anchor と base）。箱は字の幅から決める */
 const text=(x,y,str,q)=>{q=q||{};const f=Math.max(13,q.fs||fs);const ls=String(str).split('\n');const w=Math.max(...ls.map(l=>tw(l,f)))*1.08+f*.6,h=ls.length*f*1.32+f*.2;
  const bx=q.anchor==='middle'?x-w/2:q.anchor==='end'?x-w:x-f*.3;const by=q.base==='central'?y-h/2:y-f*1.05;
  slide.addText(String(str),{x:I(X0+bx),y:I(Y0+by),w:I(w),h:I(h),fontFace:font,fontSize:PT(f),color:q.color||fg,bold:!!q.bold,align:q.anchor==='middle'?'center':q.anchor==='end'?'right':'left',valign:'middle',margin:0,isTextBox:true,lang:'ja-JP'})};
 const rect=(x,y,w,h,fill,tr,q)=>{q=q||{};slide.addShape(q.round?pptx.ShapeType.roundRect:pptx.ShapeType.rect,Object.assign({x:I(X0+x),y:I(Y0+y),w:I(Math.max(.5,w)),h:I(Math.max(.5,h)),fill:{color:fill,transparency:tr||0},line:q.line?{color:q.line.replace('#','').toUpperCase(),width:.75}:{type:'none'}},q.round?{rectRadius:I(q.round)}:{}))};
 const line=(x1,y1,x2,y2,c,wpx,dash)=>{slide.addShape(pptx.ShapeType.line,{x:I(X0+Math.min(x1,x2)),y:I(Y0+Math.min(y1,y2)),w:I(Math.abs(x2-x1)),h:I(Math.abs(y2-y1)),flipH:x2<x1,flipV:y2<y1,line:{color:c,width:PT(wpx),dashType:dash?'dash':'solid'}})};
 const poly=(pts,c,tr)=>{if(pts.length<3)return;const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0||1,h=Math.max(...ys)-y0||1;
  slide.addShape(pptx.ShapeType.custGeom,{x:I(X0+x0),y:I(Y0+y0),w:I(w),h:I(h),points:pts.map((p,i)=>i?{x:I(p[0]-x0),y:I(p[1]-y0)}:{x:I(p[0]-x0),y:I(p[1]-y0),moveTo:true}).concat([{close:true}]),fill:{color:c,transparency:tr},line:{type:'none'}})};
 const dot=(x,y,r,fill,stroke,swpx,tr)=>slide.addShape(pptx.ShapeType.ellipse,{x:I(X0+x-r),y:I(Y0+y-r),w:I(2*r),h:I(2*r),fill:fill?{color:fill,transparency:tr||0}:{type:'none'},line:stroke?{color:stroke,width:PT(swpx)}:{type:'none'}});
 const sx=v=>X.pos(v),sy=v=>Y.pos(v);const TR=op=>Math.round((1-op)*100);
 /* 1 下地 */
 if(L.bg){rect(0,0,W,H,L.bg[0].replace('#','').toUpperCase(),0,{round:fs*.7,line:L.border});}
 (s.zones||[]).forEach(z=>poly((z.points||[]).map(p=>[sx(p[0]),sy(p[1])]),col(z.tone||'ok'),TR(z.op!=null?z.op:.2)));
 (s.bands||[]).forEach(b=>{const ax=b.axis||'y',c=col(b.tone||'ok');if(ax==='y'){const y0=sy(Math.max(+b.from,+b.to)),y1=sy(Math.min(+b.from,+b.to));rect(P.x,Math.max(P.y,y0),P.w,Math.min(P.y+P.h,y1)-Math.max(P.y,y0),c,TR(b.op!=null?b.op:.14))}
  else{const x0=sx(Math.min(+b.from,+b.to)),x1=sx(Math.max(+b.from,+b.to));rect(Math.max(P.x,x0),P.y,Math.min(P.x+P.w,x1)-Math.max(P.x,x0),P.h,c,TR(b.op!=null?b.op:.14))}});
 /* 目盛りが等間隔で最小から始まるなら本物の軸の目盛りと格子。そうでなければ名札と格子を自分で置く */
 const uniform=A=>{if(A.cat)return {ok:true,step:null};if(A.log)return {ok:true,step:null,log:true};const v=A.ticks.map(k=>k.v);if(v.length<2)return {ok:false};const st=v[1]-v[0];
  const ok=v.every((x,i)=>!i||Math.abs(x-v[i-1]-st)<Math.abs(st)*1e-6)&&Math.abs(((A.lo-v[0])/st)-Math.round((A.lo-v[0])/st))<1e-6&&A.ticks.every(k=>k.t===C.fmtTick(A,k.v));return {ok,step:st}};
 const ux=uniform(X),uy=uniform(Y);const ownY=t!=='range'&&!Y.cat&&!uy.ok,ownX=(t==='barh'||t==='range')&&!X.cat&&!ux.ok;
 if(ownY)Y.ticks.forEach(k=>{if(k.p>=P.y-1&&k.p<=P.y+P.h+1)line(P.x,k.p,P.x+P.w,k.p,grid,.75)});
 if(ownX&&t==='barh')X.ticks.forEach(k=>{if(k.p>=P.x-1&&k.p<=P.x+P.w+1)line(k.p,P.y,k.p,P.y+P.h,grid,.75)});
 const series=s.series||[];const roleOf=(se,i)=>se.color||se.role||(i?['est','aux','fit'][(i-1)%3]:'main');
 if(t==='line')series.forEach((se,i)=>{if(!se.area)return;const pts=C.points(se).filter(p=>isFinite(p[0])&&isFinite(p[1])).map(p=>[sx(p[0]),sy(p[1])]);if(pts.length<2)return;
  poly(pts.concat([[pts[pts.length-1][0],P.y+P.h],[pts[0][0],P.y+P.h]]),col(roleOf(se,i)),L.dark?78:L.bg?86:82)});
 const common={x:I(X0),y:I(Y0),w:I(W),h:I(H),layout:{x:P.x/W,y:P.y/H,w:P.w/W,h:P.h/H},showLegend:false,showTitle:false,
  plotArea:{fill:{color:'FFFFFF',transparency:100}},chartArea:{fill:{color:'FFFFFF',transparency:100}},
  valAxisLabelFontFace:font,valAxisLabelFontSize:PT(fs),valAxisLabelColor:sub,catAxisLabelFontFace:font,catAxisLabelFontSize:PT(fs),catAxisLabelColor:sub,
  valGridLine:{color:grid,size:.75,style:'solid'},catGridLine:{style:'none'},valAxisLineShow:false,catAxisLineShow:true,catAxisLineColor:hex(L.axis),
  dataLabelFontFace:font,dataLabelFontSize:PT(fs*.95),dataLabelColor:fg,dataLabelFontBold:true,lang:'ja-JP'};
 const fix={kind:t,font};
 if(t==='line'||t==='scatter'){
  const xs=[...new Set(series.flatMap(se=>C.points(se).map(p=>p[0]).filter(isFinite)))].sort((a,b)=>a-b);
  const data=[{name:'X',values:xs}].concat(series.map(se=>{const m=new Map(C.points(se).map(p=>[p[0],p[1]]));return {name:se.name||'系列',values:xs.map(x=>m.has(x)&&isFinite(m.get(x))?m.get(x):null)}}));
  const anyLine=series.some(se=>(t==='line'&&se.line!==false)||se.line===true),anyPts=series.some(se=>se.points===true||(t==='scatter'&&se.points!==false&&se.line!==true));
  const opt=Object.assign({},common,{chartColors:series.map((se,i)=>col(roleOf(se,i))),lineSize:anyLine?PT(fs*.2):0,lineDataSymbol:anyPts?'circle':'none',lineDataSymbolSize:Math.round(fs*.5),displayBlanksAs:'gap',
   valAxisMinVal:Y.log?Math.pow(10,Y.lo):Y.lo,valAxisMaxVal:Y.log?Math.pow(10,Y.hi):Y.hi,catAxisMinVal:X.log?Math.pow(10,X.lo):X.lo,catAxisMaxVal:X.log?Math.pow(10,X.hi):X.hi,
   valAxisLabelFormatCode:C.formatCode(Y),catAxisLabelFormatCode:C.formatCode(X)});
  if(series.some(se=>se.dash||se.role==='ref')&&series.length===1)opt.lineDash='dash';
  if(uy.ok&&uy.step)opt.valAxisMajorUnit=uy.step;else if(ownY){opt.valGridLine={style:'none'};fix.yNoLabels=true}
  if(ux.ok&&ux.step){opt.catAxisMajorUnit=ux.step;fix.xMajor=ux.step}else if(!ux.ok){opt.catAxisLabelPos='none';fix.xNoLabels=true}
  if(Y.log)opt.valAxisLogScaleBase=10;
  slide.addChart(pptx.ChartType.scatter,data,opt);
 }else if(t==='bar'||t==='barh'){
  const cats=((t==='bar'?s.x:s.y)||{}).cats||[];const rev=t==='barh';const ord=a=>rev?a.slice().reverse():a;
  const data=series.map(se=>({name:se.name||'系列',labels:ord(cats.map(c=>String(c).replace(/\n/g,' '))),values:ord(C.points(se).map(p=>isFinite(p[1])?p[1]:null))}));
  const one=series.length===1&&series[0].colors;const VA=t==='bar'?Y:X;const uv=t==='bar'?uy:ux;
  const opt=Object.assign({},common,{barDir:t==='bar'?'col':'bar',barGrouping:'clustered',barGapWidthPct:t==='bar'?45:100,
   chartColors:one?ord(series[0].colors.map(c=>col(c))):series.map((se,i)=>col(roleOf(se,i))),
   valAxisMinVal:VA.log?Math.pow(10,VA.lo):Math.min(0,VA.lo),valAxisMaxVal:VA.log?Math.pow(10,VA.hi):VA.hi,valAxisLabelFormatCode:C.formatCode(VA),
   showValue:!series.some(se=>se.labels)&&s.values!==false&&series.every(se=>se.values!==false),dataLabelPosition:'outEnd',
   dataLabelFormatCode:series[0]&&series[0].dec!=null?(+series[0].dec?'0.'+'0'.repeat(+series[0].dec):'0'):'General',
   catAxisLabelFontSize:PT(fs),catAxisLineShow:t==='bar'});
  if(t==='barh'){opt.catAxisLineShow=false;opt.valGridLine={color:grid,size:.75,style:'solid'}}
  if(VA.log)opt.valAxisLogScaleBase=10;if(uv.ok&&uv.step)opt.valAxisMajorUnit=uv.step;else if(!uv.ok){opt.valAxisLabelPos='none';opt.valGridLine={style:'none'}}
  opt.catAxisLabelColor=fg;
  if(one)opt.chartColors=ord(series[0].colors.map(c=>col(c)));
  if(one)fix.varyColors=true;
  slide.addChart(pptx.ChartType.bar,data,opt);
  /* 自分で書いた値の札と、横棒の下の一言 */
  series.forEach((se,i)=>{const nS=Math.max(1,series.length);C.points(se).forEach((p,k)=>{const v=p[1];if(!isFinite(v))return;
   if(t==='bar'&&se.labels&&se.labels[k]!=null){const bw=X.band*.78/nS,x=X.a0+X.band*k+X.band*.11+bw*i;text(x+bw/2,sy(Math.max(v,0))-fs*.45,se.labels[k],{anchor:'middle',bold:true,fs:fs*.95})}
   if(t==='barh'){const bh=Y.band*.5/nS,y=Y.a0+Y.band*k+Y.band*.25+bh*i,x1=sx(v);if(se.labels&&se.labels[k]!=null)text(x1+fs*.4,y+bh/2,se.labels[k],{base:'central',bold:true});if(se.notes&&se.notes[k])text(sx(X.log?Math.pow(10,X.lo):0),y+bh+fs*1.05,se.notes[k],{fs:fs*.82,color:sub})}})});
 }else if(t==='hist'){
  const se=series[0]||{data:[]};const d=se.data||[];
  const opt=Object.assign({},common,{barDir:'col',barGrouping:'clustered',barGapWidthPct:4,chartColors:[col(roleOf(se,0))],chartColorsOpacity:75,
   valAxisMinVal:0,valAxisMaxVal:Y.hi,catAxisLabelPos:'none',showValue:false});if(uy.ok&&uy.step)opt.valAxisMajorUnit=uy.step;else{opt.valAxisLabelPos='none';opt.valGridLine={style:'none'}}
  slide.addChart(pptx.ChartType.bar,[{name:se.name||'件数',labels:d.map(b=>String(b[0])+'〜'+String(b[1])),values:d.map(b=>+b[2])}],opt);fix.xNoLabels=true;
 }else if(t==='range'){
  /* 区切りの帯は図形で組む（本物のグラフにすると区切りの位置を直しにくい） */
  X.ticks.forEach(k=>{if(k.p>=P.x-1&&k.p<=P.x+P.w+1)line(k.p,P.y,k.p,P.y+P.h,grid,1)});
  (s.rows||[]).forEach((r,k)=>{const bh=Y.band*.58,y=Y.a0+Y.band*k+(Y.band-bh)/2;text(P.x-fs*.6,Y.a0+Y.band*(k+.5),r.name,{anchor:'end',base:'central'});
   (r.segs||[]).forEach(g2=>{const x0=sx(+g2[0]),x1=sx(+g2[1]);rect(x0+1,y,x1-x0-2,bh,col(g2[3]||'main'),L.dark?20:15,{round:Math.min(bh*.3,fs*.5)});
    if(g2[2]&&tw(g2[2],fs*.9)<x1-x0-fs*.4)text((x0+x1)/2,y+bh/2,g2[2],{anchor:'middle',base:'central',fs:fs*.9,bold:true,color:L.dark?'06101D':'FFFFFF'})})});
 }
 /* 3 自分で置く目盛りの名札（本物の軸で出せない時） */
 if(fix.xNoLabels||t==='range'||ownX)X.ticks.forEach(k=>{if(k.p<P.x-1||k.p>P.x+P.w+1)return;text(k.p,P.y+P.h+fs*1.25,k.t,{anchor:'middle',color:sub})});
 if(ownY)Y.ticks.forEach(k=>{if(k.p<P.y-1||k.p>P.y+P.h+1)return;text(P.x-fs*.5,k.p,k.t,{anchor:'end',base:'central',color:sub})});
 if(t==='range')line(P.x,P.y+P.h,P.x+P.w,P.y+P.h,hex(L.axis),1.5);
 /* 4 重ねる物：基準の線・区域の名前・強調の点・線の名前 */
 (s.bands||[]).forEach(b=>{if(!b.label)return;const ax=b.axis||'y',c=col(b.tone||'ok');text(ax==='y'?P.x+fs*.5:Math.max(P.x,sx(Math.min(+b.from,+b.to)))+fs*.4,ax==='y'?Math.max(P.y,sy(Math.max(+b.from,+b.to)))+fs*1.2:P.y+fs*1.2,b.label,{fs:fs*.9,color:c,bold:true})});
 (s.rules||[]).forEach(r=>{const ax=r.axis||'x',c=col(r.tone||'ref');if(ax==='x'){const x=sx(+r.at);line(x,r.to!=null?sy(+r.to):P.y,x,P.y+P.h,c,fs*.11,true);if(r.label){const right=r.side!=='left';text(x+(right?fs*.4:-fs*.4),P.y+P.h-fs*.7,r.label,{anchor:right?'start':'end',fs:fs*.92})}}
  else{const y=sy(+r.at);line(P.x,y,P.x+P.w,y,c,fs*.11,true);if(r.label)text(P.x+P.w-fs*.2,y-fs*.45,r.label,{anchor:'end',fs:fs*.92,color:c})}});
 (s.zones||[]).forEach(z=>{if(!z.label)return;let at=z.at;if(!at){const ps=z.points||[];at=[ps.reduce((a,p)=>a+p[0],0)/ps.length,ps.reduce((a,p)=>a+p[1],0)/ps.length]}text(sx(at[0]),sy(at[1]),z.label,{anchor:'middle',base:'central',fs:fs*1.15,bold:true})});
 (s.marks||[]).forEach(m=>{const x=sx(+m.x),y=sy(+m.y),c=col(m.tone||'main'),r=fs*(m.big?.42:.32);dot(x,y,r*2.1,c,null,0,L.dark?78:84);dot(x,y,r,L.bg?'FFFFFF':hex('var(--c-bg)')||'FFFFFF',c,r*.55);
  if(m.label!=null||m.big!=null){const lx=m.at?sx(+m.at[0]):x+(m.dx!=null?+m.dx:fs*2.4),ly=m.at?sy(+m.at[1]):y+(m.dy!=null?+m.dy:fs*1.6),anc=lx<x?'end':'start';line(x+(lx>x?r:-r),y,lx+(lx>x?-fs*.3:fs*.3),ly-(m.big?fs*.9:fs*.35),sub,1.2);
   if(m.big!=null){text(lx,ly,m.big,{anchor:anc,fs:fs*2.6,bold:true});if(m.label)text(lx,ly+fs*1.5,m.label,{anchor:anc,fs:fs*.95,color:sub})}else text(lx,ly,m.label,{anchor:anc,fs:fs*.95,bold:!!m.bold})}});
 if(s.legend==='inline'&&t==='line'){const inl=[];series.forEach((se,i)=>{if(!se.name)return;const pts=C.points(se).filter(p=>isFinite(p[0])&&isFinite(p[1]));if(!pts.length)return;let q=pts[pts.length-1];if(se.labelAt!=null){const k=pts.findIndex(p=>p[0]>=+se.labelAt);if(k>=0)q=pts[k]}inl.push({x:sx(q[0])+fs*.45,y:sy(q[1]),t:se.name,c:col(roleOf(se,i))})});
  inl.sort((a,b)=>a.y-b.y).forEach((q,k,a)=>{if(k&&q.y-a[k-1].y<fs*1.15)q.y=a[k-1].y+fs*1.15});inl.forEach(q=>text(q.x,q.y,q.t,{base:'central',fs:fs*.95,color:q.c,bold:true}))}
 /* 5 軸の名前・注・凡例（chart.js と同じ位置） */
 let hy=g.pad+fs*1.3;const yl=s.y&&s.y.label&&!Y.cat;
 if(yl){text(Math.max(g.pad,P.x-fs*2),hy,s.y.label+(s.y.unit?' ['+s.y.unit+']':''),{color:sub});hy+=fs*1.6}
 if(s.note){text(P.x+fs*.2,hy,s.note,{fs:fs*.85,color:sub});hy+=fs*1.5}
 if(s.x&&s.x.label)text(P.x+P.w/2,P.y+P.h+fs*2.9+((X.cat&&X.cats.some(c=>String(c).includes('\n')))?fs*1.2:0),s.x.label+(s.x.unit?' ['+s.x.unit+']':''),{anchor:'middle',color:sub});
 const LI=C.legendItems(s);if(LI.length){const pos=s.legend||'top';const sw=fs*1.3;let x=P.x,y=pos==='top'?hy+fs*.2:P.y+fs*.6;
  LI.forEach((li,k)=>{const c=col(li.color||'main');if(pos==='right'){x=P.x+P.w+fs*1.1;y=P.y+fs*.6+k*fs*1.8}
   if(li.mark==='box'||li.mark==='zone'){rect(x,y-fs*.45,sw*.8,fs*.9,c,li.mark==='zone'?45:0,{round:fs*.18});if(li.letter)text(x+sw*.4,y,li.letter,{anchor:'middle',base:'central',fs:fs*.8,bold:true,color:L.dark?'06101D':'FFFFFF'})}
   else if(li.mark==='dot')dot(x+sw*.4,y,fs*.3,c);else line(x,y,x+sw,y,c,fs*.2,!!li.dash);
   text(x+sw+fs*.4,y,li.label,{base:'central',fs:fs*.92});if(pos==='top')x+=sw+fs*.4+tw(li.label,fs*.92)+fs*1.2})}
 if(o.fixes&&t!=='range')o.fixes.push(fix);   /* 本物のグラフを作った分だけ（chart1.xml … の順） */
 return fix};
/* 書き出した PPTX の中のグラフを直す（PptxGenJS で書けない所）：日本語の書体（a:ea）、散布図の横軸の目盛りの間隔・名札の消し方、点ごとの色。
   zip は JSZip。fixes は VK.chartPptx が返した順（chart1.xml, chart2.xml … と同じ順） */
VK.chartPptxFix=async function(zip,fixes){
 const names=Object.keys(zip.files).filter(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n)).sort((a,b)=>+a.match(/(\d+)\.xml/)[1]-+b.match(/(\d+)\.xml/)[1]);
 for(let i=0;i<names.length;i++){const f=fixes[i]||{};let x=await zip.file(names[i]).async('string');const font=f.font||'Yu Gothic UI';
  x=x.replace(/<a:latin typeface="([^"]*)"\s*\/>(?!<a:ea)/g,(m,tf)=>'<a:latin typeface="'+tf+'"/><a:ea typeface="'+(tf==='+mn-lt'?font:tf)+'"/>');
  if(f.varyColors)x=x.replace(/<c:varyColors val="0"\/>/g,'<c:varyColors val="1"/>');
  if(f.kind==='line'||f.kind==='scatter'){/* 散布図の横軸（1 本目の c:valAx）*/
   const k=x.indexOf('<c:valAx>');if(k>=0){const e=x.indexOf('</c:valAx>',k);let ax=x.slice(k,e);
    if(f.xMajor&&!/<c:majorUnit/.test(ax))ax=ax.replace(/(<c:crossBetween[^>]*\/>)/,'$1<c:majorUnit val="'+f.xMajor+'"/>');
    if(f.xNoLabels)ax=ax.replace(/<c:tickLblPos val="[^"]*"\/>/,'<c:tickLblPos val="none"/>');
    x=x.slice(0,k)+ax+x.slice(e)}
   if(f.yNoLabels){const k2=x.lastIndexOf('<c:valAx>');if(k2>k){const e2=x.indexOf('</c:valAx>',k2);x=x.slice(0,k2)+x.slice(k2,e2).replace(/<c:tickLblPos val="[^"]*"\/>/,'<c:tickLblPos val="none"/>')+x.slice(e2)}}}
  zip.file(names[i],x)}
 return zip};
})();
