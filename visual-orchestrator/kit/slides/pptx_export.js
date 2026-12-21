/* kit/slides pptx_export.js — 開いているスライドを、PowerPoint で直せる PPTX にする。
   画面の「PPTX で保存」と、コマンドの to_pptx.mjs が同じこのコードを使う。PPTX の組み立ては同梱の PptxGenJS（vendor/）。
   - 文字・表・線・四角は PowerPoint の部品になる。グラフ（chart）は本物のグラフ（chart_pptx.js）。図（SVG）・挿絵・3D の静止画は画像になる。
   - 発表者ノートはノートへ移す。段階表示は全部を出した 1 枚にする。アニメーションとページの切り替えは付けない。
   - スライドを画面の外に描いて、位置・字の大きさ・色を読み取るので、編集した内容とトーンがそのまま反映される。 */
(function(){
'use strict';
const VK=window.VK=window.VK||{};
/* PowerPoint の書体：資料の pptxFont（front matter の pptx_font、編集画面の「資料全体」）。既定は Windows 標準の Yu Gothic UI（太字が効き、画面の字の幅に近い） */
const PPTX_FONTS=['Yu Gothic UI','Meiryo UI','BIZ UDPGothic','Hiragino Sans','Noto Sans JP'];let FONT='Yu Gothic UI';VK.PPTX_FONTS=PPTX_FONTS;
const inch=px=>px/96,pt=px=>Math.round(px*.75*2)/2;

/* ── 色：CSS の色を RRGGBB と不透明度にする ── */
const cv=document.createElement('canvas');cv.width=cv.height=1;
function rgb(c){
 if(!c||c==='transparent'||c==='none')return null;const x=cv.getContext('2d',{willReadFrequently:true});
 x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;
 return d[3]<8?null:{hex:[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase(),a:d[3]/255};
}
const fillOf=c=>c?{color:c.hex,transparency:Math.round((1-c.a)*100)}:{type:'none'};

/* ── 絵にする ── */
const loadImg=src=>new Promise((ok,ng)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ng(new Error('画像を読めません'));i.src=src});
function canvas(w,h,k){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d');x.scale(k,k);return [c,x]}
const svgURL=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
/* SVG は画面の CSS（色の変数・字の指定）を要素に書き写してから、画像にする */
const PROPS=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-dasharray','stroke-dashoffset','stroke-linecap','stroke-linejoin','opacity','color','font-family','font-size','font-weight','font-style','letter-spacing','text-anchor','dominant-baseline','paint-order','visibility','display','marker-start','marker-mid','marker-end','stop-color','stop-opacity','transform','transform-origin','filter'];
function inlineStyle(from,to){
 const cs=getComputedStyle(from);let s='';
 for(const p of PROPS){let v=cs.getPropertyValue(p);if(!v)continue;if((p==='transform'||p==='filter')&&v==='none')continue;if(p==='transform-origin'&&cs.transform==='none')continue;
  v=v.replace(/url\(["']?[^#)"']*#([^)"']+)["']?\)/g,'url(#$1)');s+=p+':'+v+';'}
 to.setAttribute('style',s);
 for(let i=0;i<from.children.length;i++)if(to.children[i])inlineStyle(from.children[i],to.children[i]);
}
async function inlineImages(svg){
 for(const im of svg.querySelectorAll('image')){const h=im.getAttribute('href')||im.getAttribute('xlink:href');if(!h||h.startsWith('data:'))continue;
  try{const b=await (await fetch(h)).blob();const u=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)});im.setAttribute('href',u)}catch(e){}}
}
async function shotSVG(node,o){
 const svgs=[...node.querySelectorAll('svg')].filter(s=>!s.parentElement.closest('svg'));if(!svgs.length)return null;
 let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
 const grow=r=>{if(!r.width&&!r.height)return;x1=Math.min(x1,r.left-o.left);y1=Math.min(y1,r.top-o.top);x2=Math.max(x2,r.right-o.left);y2=Math.max(y2,r.bottom-o.top)};
 svgs.forEach(s=>{grow(s.getBoundingClientRect());s.querySelectorAll('*').forEach(c=>{if(!c.closest('defs'))grow(c.getBoundingClientRect())})});
 x1=Math.max(0,Math.floor(x1-3));y1=Math.max(0,Math.floor(y1-3));x2=Math.min(1280,Math.ceil(x2+3));y2=Math.min(720,Math.ceil(y2+3));
 const w=x2-x1,h=y2-y1;if(w<=0||h<=0)return null;
 let inner='';
 for(const s of svgs){const r=s.getBoundingClientRect(),c=s.cloneNode(true);inlineStyle(s,c);await inlineImages(c);
  c.setAttribute('x',r.left-o.left-x1);c.setAttribute('y',r.top-o.top-y1);c.setAttribute('width',r.width);c.setAttribute('height',r.height);c.style.overflow='visible';c.style.position='static';
  inner+=new XMLSerializer().serializeToString(c)}
 const img=await loadImg(svgURL('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+inner+'</svg>'));
 const [cn,cx]=canvas(w,h,3);cx.drawImage(img,0,0,w,h);
 return {data:cn.toDataURL('image/png'),x:x1,y:y1,w,h};
}
/* 画像を枠の形に合わせる（cover は切り取り、contain は余白を残さず枠を縮める） */
async function fitImage(src,box,fit){
 const img=await loadImg(src);const ar=img.naturalWidth/img.naturalHeight||box.w/box.h;let {x,y,w,h}=box;
 if(fit==='cover'){const [cn,cx]=canvas(w,h,2);const k=Math.max(w/(img.naturalWidth||w),h/(img.naturalHeight||h)),dw=(img.naturalWidth||w)*k,dh=(img.naturalHeight||h)*k;cx.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);return {data:cn.toDataURL('image/png'),x,y,w,h}}
 if(w/h>ar){const nw=h*ar;x+=(w-nw)/2;w=nw}else{const nh=w/ar;y+=(h-nh)/2;h=nh}
 if(/^data:image\/(png|jpe?g);base64,/.test(src))return {data:src,x,y,w,h};
 const [cn,cx]=canvas(w,h,3);cx.drawImage(img,0,0,w,h);return {data:cn.toDataURL('image/png'),x,y,w,h};
}
/* 背景に模様があるトーン（設計図など）は、背景だけを 1 枚の絵にする */
async function shotBackground(cs){
 const css=['background-color','background-image','background-size','background-position','background-repeat'].map(p=>p+':'+cs.getPropertyValue(p)).join(';').replace(/"/g,'\'');
 const img=await loadImg(svgURL('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><foreignObject width="1280" height="720"><div xmlns="http://www.w3.org/1999/xhtml" style="width:1280px;height:720px;'+css.replace(/&/g,'&amp;')+'"></div></foreignObject></svg>'));
 const [cn,cx]=canvas(1280,720,1.5);cx.drawImage(img,0,0,1280,720);return cn.toDataURL('image/png');
}

/* ── 部品を置く ── */
function addText(slide,it){
 /* PowerPoint の字は画面より少し幅が出ることがあるので、枠を揃えの向きに少し広げる */
 const extra=it.nowrap?Math.max(24,it.w*.15):Math.max(6,it.w*.03);let x=it.x;
 if(it.align==='right')x-=extra;else if(it.align==='center')x-=extra/2;
 const runs=it.lines.map((l,i)=>{const o={fontSize:pt(l.size),color:l.color?l.color.hex:'000000',bold:l.bold,breakLine:i<it.lines.length-1,lineSpacing:pt(l.lh)};
  if(l.gap&&i<it.lines.length-1)o.paraSpaceAfter=pt(l.gap);
  if(l.bullet){o.bullet={characterCode:l.sub?'25E6':'2022',indent:pt(l.size*1.05)};if(l.sub)o.indentLevel=1}
  return {text:l.text||' ',options:o}});
 slide.addText(runs,{x:inch(x),y:inch(it.y),w:inch(it.w+extra),h:inch(it.h),align:it.align,valign:it.valign,margin:pt(it.pad||0),fontFace:FONT,wrap:!it.nowrap,rotate:it.rot||0,isTextBox:true});
}
function addShape(pptx,slide,it){
 const kind=it.shape==='ellipse'?'ellipse':it.shape==='round'?'roundRect':'rect';
 const o={x:inch(it.x),y:inch(it.y),w:inch(it.w),h:inch(it.h),fill:fillOf(it.fill),line:it.stroke?{color:it.stroke.hex,width:pt(it.sw),dashType:it.dash?'dash':'solid'}:{type:'none'},rotate:it.rot||0};
 if(kind==='roundRect')o.rectRadius=inch(Math.min(it.radius||12,Math.min(it.w,it.h)/2));
 slide.addShape(pptx.ShapeType[kind],o);
}
function addLine(pptx,slide,it){
 const line={color:it.stroke?it.stroke.hex:'000000',width:pt(it.sw),dashType:it.dash?'dash':'solid'};
 if(it.arrow==='end'||it.arrow==='both')line.endArrowType='triangle';
 if(it.arrow==='both')line.beginArrowType='triangle';
 slide.addShape(pptx.ShapeType.line,{x:inch(it.x),y:inch(it.y+it.h/2),w:inch(it.w),h:0,line,rotate:it.rot||0});
}
/* 結ぶ線：折れ目ごとの直線にする（PowerPoint で線として直せる）。矢印は最後の線の先、両端なら最初の線の元にも */
function addLink(pptx,slide,it){const P=it.pts,n=P.length-1;
 for(let k=0;k<n;k++){const [x0,y0]=P[k],[x1,y1]=P[k+1];if(Math.hypot(x1-x0,y1-y0)<.5)continue;
  const line={color:it.stroke?it.stroke.hex:'000000',width:pt(it.sw),dashType:it.dash?'dash':'solid'};
  const last=k===n-1,first=k===0;if(it.arrow==='dot'){if(first)line.beginArrowType='oval';if(last)line.endArrowType='oval'}if(it.arrow==='odot'&&last)line.endArrowType='oval';
  if((it.arrow==='end'||it.arrow==='both')&&last)line.endArrowType='triangle';if(it.arrow==='both'&&first)line.beginArrowType='triangle';
  slide.addShape(pptx.ShapeType.line,{x:inch(Math.min(x0,x1)),y:inch(Math.min(y0,y1)),w:inch(Math.abs(x1-x0)),h:inch(Math.abs(y1-y0)),flipH:x1<x0,flipV:y1<y0,line})}}
function addTable(slide,it){
 const none={type:'none'},edge=c=>c&&c.border&&c.bw?{type:'solid',pt:pt(c.bw),color:c.border.hex}:none;
 const rows=it.rows.map((r,i)=>r.cells.map((c,k)=>({text:c.text,options:{fontSize:pt(c.size),color:c.color?c.color.hex:'000000',bold:c.bold,valign:'top',
  margin:[inch(Math.max(0,c.padY-2)),inch(c.padX),inch(Math.max(0,c.padY-2)),inch(c.padX)],border:[i?edge(it.rows[i-1].cells[k]):none,none,edge(c),none]}})));
 slide.addTable(rows,{x:inch(it.x),y:inch(it.y),w:inch(it.w),colW:it.cols.map(inch),rowH:it.rows.map(r=>inch(r.h)),fontFace:FONT,autoPage:false});
}

/* ── 1 枚を読み取る ── */
async function readSlide(deck,i,holder,warn){
 const s=deck.slides[i];const root=VK.renderSlide(s,deck,{mode:'print',page:i+1});holder.replaceChildren(root);VK.fit(root);
 await Promise.all([...root.querySelectorAll('img')].map(m=>m.decode().catch(()=>{})));
 const o=root.getBoundingClientRect();
 const rect=n=>{const r=n.getBoundingClientRect();return {x:r.left-o.left,y:r.top-o.top,w:r.width,h:r.height}};
 const style=n=>{const c=getComputedStyle(n),size=parseFloat(c.fontSize);return {size,color:rgb(c.color),bold:+c.fontWeight>=600,lh:parseFloat(c.lineHeight)||size*1.55}};
 const items=[];let el=-1;
 for(const n of root.children){
  if(n.classList.contains('deco')){
   const fill=rgb(getComputedStyle(n).backgroundColor);if(fill)items.push({kind:'shape',shape:'rect',...rect(n),fill});
   /* 下の帯：会の名前と、中に入れ子の出典表記（小さい字）を別々の文字にする */
   for(const sp of n.querySelectorAll('span')){const node=[...sp.childNodes].find(c=>c.nodeType===3&&c.textContent.trim());if(!node)continue;
    const range=document.createRange();range.selectNodeContents(node);const st=style(sp);
    items.push({kind:'text',...rect(range),valign:'middle',align:sp===n.lastElementChild?'right':'left',pad:0,nowrap:true,lines:[{text:node.textContent.trim(),...st,lh:st.size*1.2}]})}
   continue;
  }
  const e=VK.norm(s.els.find(x=>x.id===n.dataset.id)||{});const base={x:e.x,y:e.y,w:e.w,h:e.h,rot:e.rot||0};el++;
  try{
   if(e.type==='box'){
    const shape=n.querySelector('.shape'),tx=n.querySelector('.tx');
    if(shape){const c=getComputedStyle(shape);items.push({kind:'shape',...base,shape:e.shape,radius:e.radius||12,fill:rgb(c.backgroundColor),stroke:parseFloat(c.borderTopWidth)>0?rgb(c.borderTopColor):null,sw:parseFloat(c.borderTopWidth),dash:c.borderTopStyle==='dashed'})}
    if(tx&&e.text){const lines=[...tx.querySelectorAll('.ln')].map(l=>({text:l.textContent.replace(/​/g,''),sub:l.classList.contains('sub'),bullet:tx.classList.contains('list')&&!l.classList.contains('blank'),gap:parseFloat(getComputedStyle(l).marginBottom)||0,...style(l)}));
     items.push({kind:'text',...base,align:e.align,valign:e.valign,pad:parseFloat(getComputedStyle(tx).paddingLeft)||0,lines})}
   }else if(e.type==='line'){items.push({kind:'line',...base,stroke:rgb(getComputedStyle(n.querySelector('line')).stroke),sw:e.sw,arrow:e.arrow,dash:!!e.dash})}
   else if(e.type==='table'){const trs=[...n.querySelectorAll('tr')];
    items.push({kind:'table',...base,cols:[...(trs[0]?trs[0].children:[])].map(td=>td.getBoundingClientRect().width),
     rows:trs.map(tr=>({h:tr.getBoundingClientRect().height,cells:[...tr.children].map(td=>{const c=getComputedStyle(td);return {text:td.textContent,...style(td),padX:parseFloat(c.paddingLeft),padY:parseFloat(c.paddingTop),border:rgb(c.borderBottomColor),bw:parseFloat(c.borderBottomWidth)}})}))})}
   else if(e.type==='image'){const src=(n.querySelector('img')||{}).getAttribute?n.querySelector('img').getAttribute('src'):'';if(src)items.push({kind:'picture',...await fitImage(src,base,e.fit),alt:e.alt||'画像',rot:e.rot||0})}
   else if(e.type==='link'){if(e._pts){const pth=n.querySelector('path');items.push({kind:'link',pts:e._pts.map(q=>[q[0]+e.x,q[1]+e.y]),stroke:pth?rgb(getComputedStyle(pth).stroke):null,sw:e.sw||2.5,arrow:e.arrow||'dot',dash:!!e.dash})}}
   else if(e.type==='chart'&&VK.chartPptx&&VK.chart){items.push({kind:'chart',...base,spec:e.spec||{}})}
   else if(e.type==='fig'||e.type==='chart'){const shot=await shotSVG(n,o);if(shot)items.push({kind:'picture',...shot,alt:e.alt||(e.type==='chart'?'グラフ：'+((e.spec||{}).title||''):'図：'+e.name)})}
   else if(e.type==='embed'){
    let pic=null;if(e.poster){try{pic=await fitImage(e.poster,base,'cover')}catch(err){}}
    if(pic)items.push({kind:'picture',...pic,alt:e.title||'3D・動く図',embed:true});
    else{warn.push((i+1)+' 枚目の 3D・動く図は、静止画を読めないので文字の枠にした');
     items.push({kind:'shape',shape:'rect',...base,fill:rgb(getComputedStyle(root).getPropertyValue('--c-surface').trim())});
     items.push({kind:'text',...base,align:'center',valign:'middle',pad:8,lines:[{text:'3D・動く図：'+(e.title||''),size:20,lh:30,bold:false,color:rgb(getComputedStyle(root).getPropertyValue('--c-mute').trim())}]})}
   }
  }catch(err){warn.push((i+1)+' 枚目の部品（'+e.type+'）を書き出せなかった：'+(err.message||err))}
 }
 const cs=getComputedStyle(root);let bgImage=null;
 if(cs.backgroundImage!=='none'){try{bgImage=await shotBackground(cs)}catch(err){warn.push((i+1)+' 枚目の背景の模様は書き出せなかった')}}
 return {items,bg:rgb(cs.backgroundColor)||{hex:'FFFFFF',a:1},bgImage,notes:s.notes||''};
}

/* ── 本体：deck を PPTX の Blob にする。戻り値 {blob, warnings, counts} ── */
VK.pptx=async function(deck,say){
 FONT=String(deck.pptxFont||'Yu Gothic UI').trim()||'Yu Gothic UI';
 if(!window.PptxGenJS)throw new Error('PptxGenJS が入っていません');
 const pptx=new window.PptxGenJS();pptx.defineLayout({name:'VK',width:inch(1280),height:inch(720)});pptx.layout='VK';pptx.title=deck.title||'スライド';
 const holder=document.createElement('div');holder.style.cssText='position:fixed;left:-20000px;top:0;width:1280px;height:720px';document.body.append(holder);
 const warnings=[],counts={text:0,table:0,line:0,link:0,shape:0,picture:0,chart:0},fixes=[];
 /* グラフの色：役目の色は CSS の変数（トーン・ダークで替わる）なので、ここで RRGGBB にする */
 const rootCS=getComputedStyle(document.documentElement);const colorOf=c=>{if(!c)return null;const m=/^var\((--[\w-]+)\)$/.exec(c);if(m)c=rootCS.getPropertyValue(m[1]).trim();const r=rgb(c);return r?r.hex:null};
 try{
  if(document.fonts)await document.fonts.ready;
  for(let i=0;i<deck.slides.length;i++){
   say&&say('PPTX を作っています（'+(i+1)+'/'+deck.slides.length+'）');
   const r=await readSlide(deck,i,holder,warnings),slide=pptx.addSlide();
   slide.background=r.bgImage?{data:r.bgImage}:{color:r.bg.hex};
   for(const it of r.items){counts[it.kind]++;
    if(it.kind==='chart'){try{VK.chartPptx(pptx,slide,it,{color:colorOf,font:FONT,fixes})}catch(err){counts.chart--;warnings.push((i+1)+' 枚目のグラフを本物のグラフにできなかった：'+(err.message||err))}}
    else if(it.kind==='text')addText(slide,it);else if(it.kind==='shape')addShape(pptx,slide,it);else if(it.kind==='line')addLine(pptx,slide,it);else if(it.kind==='link')addLink(pptx,slide,it);else if(it.kind==='table')addTable(slide,it);
    else{const o={data:it.data,x:inch(it.x),y:inch(it.y),w:inch(it.w),h:inch(it.h),altText:it.alt,rotate:it.rot||0};if(it.embed)o.hyperlink={url:(deck.file||'slides')+'.html',tooltip:'HTML 版で動かす'};slide.addImage(o)}
   }
   if(r.notes)slide.addNotes(r.notes);
  }
 }finally{holder.remove()}
 let blob;
 /* 本物のグラフの中の日本語の書体・横軸の目盛りを直す（chart_pptx.js の VK.chartPptxFix）。JSZip は同梱の PptxGenJS の中にある */
 if(fixes.length&&window.JSZip&&VK.chartPptxFix){try{const zip=await window.JSZip.loadAsync(await pptx.write({outputType:'arraybuffer'}));await VK.chartPptxFix(zip,fixes);blob=await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})}catch(err){warnings.push('グラフの書体の直しができなかった：'+(err.message||err))}}
 if(!blob)blob=await pptx.write({outputType:'blob'});
 return {blob,warnings,counts};
};
})();
