// ---------- 拡大：赤血球の中の血色素と光子 ----------
const HBTXT=%%HBTXT%%;
const KABS=1.2e-4;   // 分子1個に当たったとき吸われる割合 = 1 − exp(−k ε)（吸光係数の比から作った模式）
const hbz=$("hbz");let HB=null;
function hbEl(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);(p||hbz).appendChild(e);return e}
function buildHb(){while(hbz.firstChild)hbz.firstChild.remove();const kind=mode,S_=kind==="finger"?Sa:.97;
  const wls=kind==="face"?["470","530","620"]:kind==="wrist"?["530","650"]:["660","940"],col={470:"#5a95ff",530:"#45ff78",620:"#ff5636",650:"#ff5636",660:"#ff4a34",940:"#b57bff"},nm={470:"青 470",530:"緑 530",620:"赤 620",650:"赤 650",660:"赤 660",940:"赤外 940"};
  hbEl("defs",{}).innerHTML=`<radialGradient id="rbcG" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#4a0710"/><stop offset=".45" stop-color="#7c0f18"/><stop offset=".8" stop-color="#b3212a"/><stop offset="1" stop-color="#e0473f"/></radialGradient>
   <radialGradient id="oxG" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffb3a4"/><stop offset=".5" stop-color="#ff3d2e"/><stop offset="1" stop-color="#a3100f"/></radialGradient>
   <radialGradient id="deG" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#d9a3ff"/><stop offset=".5" stop-color="#8a2fd6"/><stop offset="1" stop-color="#3b0c66"/></radialGradient>
   <radialGradient id="o2G" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#7fd0ff"/></radialGradient>
   <filter id="glw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   <filter id="glw2" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>`;
  hbEl("rect",{x:0,y:0,width:960,height:300,rx:10,fill:"#040a14"});
  // 赤血球（くぼんだ円盤を斜めから見た形）
  hbEl("ellipse",{cx:320,cy:156,rx:262,ry:118,fill:"url(#rbcG)",opacity:.92});hbEl("ellipse",{cx:320,cy:156,rx:262,ry:118,fill:"none",stroke:"#ff7a6a","stroke-opacity":.45,"stroke-width":1.5,filter:"url(#glw)"});
  hbEl("ellipse",{cx:320,cy:162,rx:150,ry:58,fill:"#2a0408",opacity:.35});
  const t1=hbEl("text",{x:66,y:40,fill:"#ff9a8a","font-size":12});t1.textContent="赤血球（約 8 µm）の中の血色素（模式、分子は大きく描いている）";
  // 分子：2×2 の4つの粒。HbO₂ は O₂ を4つ持つ
  const mols=[];const N=28,nOx=Math.round(S_*N);const order=[...Array(N).keys()].sort((a,b)=>hash(a+3)-hash(b+3));
  for(let i=0;i<N;i++){const c=i%7,r=Math.floor(i/7);const x=120+c*66+(r%2?22:0)+(hash(i)-.5)*14,y=86+r*46+(hash(i+9)-.5)*10;const ox=order.indexOf(i)<nOx;
    const g=hbEl("g",{transform:`translate(${x.toFixed(1)} ${y.toFixed(1)})`});const glow=hbEl("circle",{r:24,fill:"#fff",opacity:0,filter:"url(#glw2)"},g);
    for(const [dx,dy] of [[-7,-6],[7,-6],[-7,6],[7,6]])hbEl("circle",{cx:dx,cy:dy,r:8.2,fill:ox?"url(#oxG)":"url(#deG)"},g);
    if(ox)for(const [dx,dy] of [[-15,-13],[15,-13],[-15,13],[15,13]]){hbEl("circle",{cx:dx-2,cy:dy,r:2.6,fill:"url(#o2G)"},g);hbEl("circle",{cx:dx+2,cy:dy,r:2.6,fill:"url(#o2G)"},g)}
    mols.push({x,y,ox,glow})}
  // 凡例
  const lg=hbEl("g",{transform:"translate(66 268)"});
  const li=(x,fill,txt)=>{hbEl("circle",{cx:x,cy:-4,r:6,fill},lg);const t=hbEl("text",{x:x+10,y:0,fill:"#c9d3df","font-size":12},lg);t.textContent=txt};
  li(0,"url(#oxG)",`HbO₂（酸素と結合）${nOx} 個`);li(190,"url(#deG)",`Hb（酸素を離した）${N-nOx} 個`);hbEl("circle",{cx:398,cy:-4,r:2.6,fill:"url(#o2G)"},lg);hbEl("circle",{cx:403,cy:-4,r:2.6,fill:"url(#o2G)"},lg);
  const t3=hbEl("text",{x:412,y:0,fill:"#c9d3df","font-size":12},lg);t3.textContent="O₂";
  // 右：当たったときに吸われる割合
  const R0=hbEl("g",{transform:"translate(632 34)"});const th=hbEl("text",{x:0,y:0,fill:"#c9d3df","font-size":12.5,"font-weight":600},R0);th.textContent="1個に当たったとき吸われる割合";
  const pabs={};wls.forEach((w,i)=>{const e=DATA.mc[kind][w].eps;const po=1-Math.exp(-KABS*e[0]),pd=1-Math.exp(-KABS*e[1]);pabs[w]=[po,pd];const y=30+i*(kind==="face"?50:66);
    const t=hbEl("text",{x:0,y:y+10,fill:col[w],"font-size":12,"font-weight":600},R0);t.textContent=nm[w]+" nm";
    [[po,"#ff3d2e","HbO₂"],[pd,"#8a2fd6","Hb"]].forEach(([p,c,lab],j)=>{const yy=y+16+j*15;const tl=hbEl("text",{x:74,y:yy+9,fill:"#9fb0c3","font-size":10.5},R0);tl.textContent=lab;
      hbEl("rect",{x:108,y:yy,width:170,height:10,rx:3,fill:"#162232"},R0);hbEl("rect",{x:108,y:yy,width:Math.max(2,170*p),height:10,rx:3,fill:c},R0);
      const tv=hbEl("text",{x:282,y:yy+9,fill:"#c9d3df","font-size":10.5,"text-anchor":"end","font-family":"JetBrains Mono, monospace"},R0);tv.textContent=Math.round(p*100)+" %"})});
  const fo=hbEl("foreignObject",{x:632,y:kind==="face"?196:188,width:316,height:92});fo.innerHTML=`<div xmlns="http://www.w3.org/1999/xhtml" style="color:#c9d3df;font:12px/1.55 'Noto Sans JP',sans-serif">${HBTXT[kind]}</div>`;
  // 光子（色ごとに 5 本、2.6 秒ごとに結果を引き直す）
  const ph=[];wls.forEach((w,wi)=>{for(let k=0;k<5;k++){const g=hbEl("g",{});const tail=hbEl("line",{stroke:col[w],"stroke-width":3,"stroke-linecap":"round",opacity:.55,filter:"url(#glw)"},g);
    const head=hbEl("circle",{r:4.2,fill:col[w],filter:"url(#glw)"},g);const ring=hbEl("circle",{r:6,fill:"none",stroke:col[w],"stroke-width":2.5,opacity:0},g);const lab=hbEl("text",{"font-size":11,fill:col[w],opacity:0,"text-anchor":"middle"},g);lab.textContent="吸収→熱";
    ph.push({w,k,wi,g,tail,head,ring,lab})}});
  HB={kind,mols,ph,pabs,nw:wls.length,Sa:S_}}
function drawHb(t){if(!HB||HB.kind!==mode||(mode==="finger"&&Math.abs(HB.Sa-Sa)>1e-6))buildHb();const per=2600;
  for(const m of HB.mols)m.glow.setAttribute("opacity",0);
  for(const p of HB.ph){const off=(p.k/5+p.wi*.07)%1,tt=t/per+off,cyc=Math.floor(tt),u=tt-cyc;const seed=cyc*131+p.k*17+p.wi*7;
    const m=HB.mols[Math.floor(hash(seed)*HB.mols.length)];const y0=60+hash(seed+1)*190;const pa=HB.pabs[p.w][m.ox?0:1];const abs=hash(seed+2)<pa;
    const xa=-10,hitU=.5;let x,y;
    if(u<hitU){const f=u/hitU;x=xa+(m.x-xa)*f;y=y0+(m.y-y0)*f}
    else if(abs){x=m.x;y=m.y}
    else{const f=(u-hitU)/(1-hitU),dy=(hash(seed+4)-.5)*90;x=m.x+(640-m.x)*f;y=m.y+dy*f}
    const vis=abs&&u>hitU?0:1;p.head.setAttribute("cx",x.toFixed(1));p.head.setAttribute("cy",y.toFixed(1));p.head.setAttribute("opacity",vis);
    const bx=u<hitU?Math.max(xa,x-40):(abs?m.x:Math.max(m.x-20,x-40)),by=u<hitU?y-(m.y-y0)/(m.x-xa)*40:y;p.tail.setAttribute("x1",bx.toFixed(1));p.tail.setAttribute("y1",by.toFixed(1));p.tail.setAttribute("x2",x.toFixed(1));p.tail.setAttribute("y2",y.toFixed(1));p.tail.setAttribute("opacity",vis*.55);
    if(abs&&u>hitU){const a=(u-hitU)/(1-hitU);p.ring.setAttribute("cx",m.x);p.ring.setAttribute("cy",m.y);p.ring.setAttribute("r",(8+a*22).toFixed(1));p.ring.setAttribute("opacity",(1-a).toFixed(2));
      p.lab.setAttribute("x",m.x);p.lab.setAttribute("y",m.y-26);p.lab.setAttribute("opacity",(a<.7?1:(1-a)/.3).toFixed(2));m.glow.setAttribute("fill",p.head.getAttribute("fill"));m.glow.setAttribute("opacity",(.55*(1-a)).toFixed(2))}
    else{p.ring.setAttribute("opacity",0);p.lab.setAttribute("opacity",0)}}}
