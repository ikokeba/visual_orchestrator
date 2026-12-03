// 元：/mnt/project-files/famous-papers/report/physics/section.html の <script>（k13 は「// k13」から）（2026-12-03 に写した切り出し。元が正。）

(function(){
"use strict";
// ==CORE-BEGIN==
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function mkGauss(rng){var spare=null;return function(){if(spare!==null){var s=spare;spare=null;return s;}var u=0;while(u===0)u=rng();var v=rng();var r=Math.sqrt(-2*Math.log(u));spare=r*Math.sin(2*Math.PI*v);return r*Math.cos(2*Math.PI*v);};}
var KB=1.380649e-23,NAV=6.02214076e23,RGAS=KB*NAV;
// k12: 2 次元のランダムウォーク。1 軸あたり分散 2D·Δt。MSD は 2 s ごと 30 点（make_figs.py と同じ点）
function einstein(p){
  var D=KB*p.T/(6*Math.PI*p.eta*1e-3*p.a*1e-6)*1e12; // µm²/s
  var g=mkGauss(mulberry32(p.seed)),n=p.n,nl=30,lag=2,sd=Math.sqrt(2*D*lag);
  var x=new Float64Array(n),y=new Float64Array(n),msd=new Float64Array(nl),tau=new Float64Array(nl);
  for(var k=0;k<nl;k++){var s=0;for(var i=0;i<n;i++){x[i]+=sd*g();y[i]+=sd*g();s+=x[i]*x[i]+y[i]*y[i];}msd[k]=s/n;tau[k]=lag*(k+1);}
  var st=0,ss=0;for(k=0;k<nl;k++){st+=tau[k]*msd[k];ss+=tau[k]*tau[k];}
  var slope=st/ss,Dest=slope/4;
  var mean=0;for(k=0;k<nl;k++)mean+=msd[k];mean/=nl;
  var res=0,tot=0;for(k=0;k<nl;k++){res+=Math.pow(msd[k]-slope*tau[k],2);tot+=Math.pow(msd[k]-mean,2);}
  var NA=RGAS*p.T/(6*Math.PI*p.eta*1e-3*p.a*1e-6*Dest*1e-12);
  var g2=mkGauss(mulberry32(p.seed*7919+13)),sdf=Math.sqrt(2*D*0.1),tracks=[];
  for(var j=0;j<3;j++){var tx=new Float64Array(601),ty=new Float64Array(601);for(i=1;i<=600;i++){tx[i]=tx[i-1]+sdf*g2();ty[i]=ty[i-1]+sdf*g2();}tracks.push([tx,ty]);}
  return {D:D,Dest:Dest,slope:slope,r2:1-res/tot,NA:NA,NAerr:100*(NA-NAV)/NAV,Derr:100*(Dest-D)/D,msd:msd,tau:tau,tracks:tracks,rms60:Math.sqrt(2*D*60)};
}
// k13: Lorenz 方程式（σ = 10、β = 8/3）、4 次のルンゲ–クッタ法（2 解は刻み 0.001 で進め 0.005 ごとに記録。0.005 では分かれる時刻が 19.2 になり 20.98 とずれる）
var SIG=10,BET=8/3,R3=[0,0,0];
function rk(x,y,z,r,h){
  var k1x=SIG*(y-x),k1y=x*(r-z)-y,k1z=x*y-BET*z;
  var x2=x+h/2*k1x,y2=y+h/2*k1y,z2=z+h/2*k1z;
  var k2x=SIG*(y2-x2),k2y=x2*(r-z2)-y2,k2z=x2*y2-BET*z2;
  var x3=x+h/2*k2x,y3=y+h/2*k2y,z3=z+h/2*k2z;
  var k3x=SIG*(y3-x3),k3y=x3*(r-z3)-y3,k3z=x3*y3-BET*z3;
  var x4=x+h*k3x,y4=y+h*k3y,z4=z+h*k3z;
  var k4x=SIG*(y4-x4),k4y=x4*(r-z4)-y4,k4z=x4*y4-BET*z4;
  R3[0]=x+h/6*(k1x+2*k2x+2*k3x+k4x);R3[1]=y+h/6*(k1y+2*k2y+2*k3y+k4y);R3[2]=z+h/6*(k1z+2*k2z+2*k3z+k4z);
}
var P0_28=[-11.907756750341495,-17.037301180514977,24.683738290291284]; // make_figs.py の p0（ρ = 28）
function startPoint(rho){
  if(rho===28)return P0_28.slice();
  var s=[0,1,0],i;for(i=0;i<10000;i++){rk(s[0],s[1],s[2],rho,0.005);s=[R3[0],R3[1],R3[2]];}
  return s;
}
function benettin(rho,p,T,tauL,h,d0){
  var px=p[0],py=p[1],pz=p[2],qx=px+d0,qy=py,qz=pz,acc=0,n=Math.round(T/tauL),m=Math.round(tauL/h);
  for(var a=0;a<n;a++){
    for(var i=0;i<m;i++){rk(px,py,pz,rho,h);px=R3[0];py=R3[1];pz=R3[2];rk(qx,qy,qz,rho,h);qx=R3[0];qy=R3[1];qz=R3[2];}
    var dx=qx-px,dy=qy-py,dz=qz-pz,dd=Math.sqrt(dx*dx+dy*dy+dz*dz);acc+=Math.log(dd/d0);
    var f=d0/dd;qx=px+dx*f;qy=py+dy*f;qz=pz+dz*f;
  }
  return acc/(n*tauL);
}
function lorenzPair(rho,eps){
  var h=0.005,N=8001,p0=startPoint(rho);
  var t=new Float64Array(N),ax=new Float64Array(N),az=new Float64Array(N),bx=new Float64Array(N),bz=new Float64Array(N),lnd=new Float64Array(N),dx1=new Float64Array(N);
  var a=[p0[0],p0[1],p0[2]],b=[p0[0]+eps,p0[1],p0[2]],i;
  for(i=0;i<N;i++){
    t[i]=i*h;ax[i]=a[0];az[i]=a[2];bx[i]=b[0];bz[i]=b[2];
    var ex=a[0]-b[0],ey=a[1]-b[1],ez=a[2]-b[2];lnd[i]=Math.log(Math.sqrt(ex*ex+ey*ey+ez*ez));dx1[i]=Math.abs(ex);
    if(i<N-1){for(var q=0;q<5;q++){rk(a[0],a[1],a[2],rho,h/5);a=[R3[0],R3[1],R3[2]];rk(b[0],b[1],b[2],rho,h/5);b=[R3[0],R3[1],R3[2]];}}
  }
  var iSep=-1;for(i=0;i<N;i++){if(dx1[i]>1){iSep=i;break;}}
  var iBig=N;for(i=0;i<N;i++){if(Math.exp(lnd[i])>0.1){iBig=i;break;}}
  var i0=200,sx=0,sy=0,sxx=0,sxy=0,m=0;
  for(i=i0;i<iBig;i++){sx+=t[i];sy+=lnd[i];sxx+=t[i]*t[i];sxy+=t[i]*lnd[i];m++;}
  var lam=null,icpt=null;if(m>=3){lam=(m*sxy-sx*sy)/(m*sxx-sx*sx);icpt=(sy-lam*sx)/m;}
  return {p0:p0,t:t,ax:ax,az:az,bx:bx,bz:bz,lnd:lnd,tSep:iSep>=0?t[iSep]:null,lam:lam,icpt:icpt,fitT0:t[i0],fitT1:m>=3?t[iBig-1]:null,fitN:m};
}
// ==CORE-END==

if(typeof document==="undefined")return;
var $=function(id){return document.getElementById(id);};
var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function css(name,fb){var v=getComputedStyle(document.documentElement).getPropertyValue(name).trim();return v||fb;}
function colors(){return{bg:css("--bg","#fff"),fg:css("--fg","#111"),mute:css("--mute","#667"),line:css("--line","#ccd"),acc:css("--acc","#1f5fa8"),acc2:css("--acc2","#0d8a6a"),warn:css("--warn","#c45a1a"),ok:css("--ok","#1a8a4a")};}
function prep(c){
  var dpr=Math.min(window.devicePixelRatio||1,3),w=c.clientWidth||300,h=Math.round(w*parseFloat(c.getAttribute("data-ar")));
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.aspectRatio=w+" / "+h;}
  var ctx=c.getContext("2d");ctx.setTransform(c.width/w,0,0,c.height/h,0,0);return{ctx:ctx,w:w,h:h};
}
function niceTicks(lo,hi,n){
  var span=hi-lo,raw=span/n,pw=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/pw,st=(f<1.5?1:f<3.5?2:f<7.5?5:10)*pw,out=[];
  for(var v=Math.ceil(lo/st-1e-9)*st;v<=hi+1e-9;v+=st)out.push(Math.abs(v)<st*1e-9?0:v);
  return out;
}
function fmtTick(v){var a=Math.abs(v);if(a>=1e4||(a>0&&a<0.01))return v.toExponential(0);return String(+v.toPrecision(4));}
function axes(S,C,box,xr,yr,xl,yl,nx,ny){
  var ctx=S.ctx;ctx.font="12px system-ui,sans-serif";ctx.lineWidth=1;
  var X=function(v){return box.l+(v-xr[0])/(xr[1]-xr[0])*(box.r-box.l);},Y=function(v){return box.b-(v-yr[0])/(yr[1]-yr[0])*(box.b-box.t);};
  ctx.strokeStyle=C.line;ctx.fillStyle=C.mute;ctx.textAlign="center";ctx.textBaseline="top";
  niceTicks(xr[0],xr[1],nx).forEach(function(v){ctx.beginPath();ctx.moveTo(X(v),box.t);ctx.lineTo(X(v),box.b);ctx.stroke();ctx.fillText(fmtTick(v),X(v),box.b+4);});
  ctx.textAlign="right";ctx.textBaseline="middle";
  niceTicks(yr[0],yr[1],ny).forEach(function(v){ctx.beginPath();ctx.moveTo(box.l,Y(v));ctx.lineTo(box.r,Y(v));ctx.stroke();ctx.fillText(fmtTick(v),box.l-5,Y(v));});
  ctx.strokeStyle=C.mute;ctx.strokeRect(box.l,box.t,box.r-box.l,box.b-box.t);
  ctx.fillStyle=C.fg;ctx.textAlign="center";ctx.textBaseline="bottom";ctx.fillText(xl,(box.l+box.r)/2,S.h-2);
  ctx.textAlign="left";ctx.textBaseline="top";ctx.fillText(yl,box.l,2);
  return{X:X,Y:Y};
}
function clearBg(S,C){S.ctx.fillStyle=C.bg;S.ctx.fillRect(0,0,S.w,S.h);}
function fx(v,d){return v.toFixed(d);}
function sci(v){var e=Math.floor(Math.log10(Math.abs(v)));var m=v/Math.pow(10,e);var sup="⁰¹²³⁴⁵⁶⁷⁸⁹";var es=String(Math.abs(e)).split("").map(function(c){return sup[+c];}).join("");return m.toFixed(3)+"×10"+(e<0?"⁻":"")+es;}
function sgn(v,d){return(v>=0?"+":"−")+Math.abs(v).toFixed(d);}
function schedule(fn){var q=false;return function(){if(q)return;q=true;requestAnimationFrame(function(){q=false;fn();});};}
var redrawers=[];
function onTheme(){redrawers.forEach(function(f){f();});}
if(window.matchMedia){var mq=matchMedia("(prefers-color-scheme: dark)");if(mq.addEventListener)mq.addEventListener("change",onTheme);}
new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme","class"]});
function watchSize(c,fn){if(window.ResizeObserver)new ResizeObserver(fn).observe(c);else window.addEventListener("resize",fn);}

// ---------------- k12 ----------------
(function(){
  var DEF={n:2000,a:0.5,T:293.15,eta:1.002};
  var ids=["n","a","T","eta"],el={};ids.forEach(function(k){el[k]=$("k12-"+k);});
  var seed=12,res=null;
  function read(){return{n:+el.n.value,a:+el.a.value,T:+el.T.value,eta:+el.eta.value,seed:seed};}
  function labels(p){$("k12-n-o").textContent=p.n.toLocaleString("en-US");$("k12-a-o").textContent=fx(p.a,2);$("k12-T-o").textContent=fx(p.T,2)+"（"+fx(p.T-273.15,1)+" °C）";$("k12-eta-o").textContent=fx(p.eta,3);}
  function draw(){
    if(!res)return;var C=colors(),r=res;
    var S=prep($("k12-c1"));clearBg(S,C);
    var box={l:44,r:S.w-10,t:20,b:S.h-40},xs=0,ys=0,mx=0;
    r.tracks.forEach(function(t){for(var i=0;i<601;i++){mx=Math.max(mx,Math.abs(t[0][i]),Math.abs(t[1][i]));}});
    mx=Math.max(mx*1.08,0.5);
    var wpx=box.r-box.l,hpx=box.b-box.t,cx=(box.l+box.r)/2,cy=(box.t+box.b)/2,sc=Math.min(wpx,hpx)/(2*mx);
    var A=axes(S,C,{l:cx-mx*sc,r:cx+mx*sc,t:cy-mx*sc,b:cy+mx*sc},[-mx,mx],[-mx,mx],"x [µm]","y [µm]",4,4);
    var cols=[C.fg,C.acc,C.warn],ctx=S.ctx;
    r.tracks.forEach(function(t,j){ctx.strokeStyle=cols[j];ctx.lineWidth=1.3;ctx.beginPath();for(var i=0;i<601;i++){var px=A.X(t[0][i]),py=A.Y(t[1][i]);if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);}ctx.stroke();});
    ctx.fillStyle=C.fg;ctx.beginPath();ctx.arc(A.X(0),A.Y(0),4,0,7);ctx.fill();
    var S2=prep($("k12-c2"));clearBg(S2,C);
    var ymax=Math.max(r.msd[29],4*r.D*60,r.slope*60)*1.15;
    var b2={l:52,r:S2.w-10,t:20,b:S2.h-40};
    var B=axes(S2,C,b2,[0,60],[0,ymax],"経過時間 t [s]","MSD [µm²]",5,5),c2=S2.ctx;
    c2.setLineDash([6,4]);c2.strokeStyle=C.mute;c2.lineWidth=1.6;c2.beginPath();c2.moveTo(B.X(0),B.Y(0));c2.lineTo(B.X(60),B.Y(4*r.D*60));c2.stroke();c2.setLineDash([]);
    c2.strokeStyle=C.acc2;c2.lineWidth=2.2;c2.beginPath();c2.moveTo(B.X(0),B.Y(0));c2.lineTo(B.X(60),B.Y(r.slope*60));c2.stroke();
    c2.fillStyle=C.fg;for(var k=0;k<30;k++){c2.beginPath();c2.arc(B.X(r.tau[k]),B.Y(r.msd[k]),3,0,7);c2.fill();}
  }
  var drawS=schedule(draw);
  function update(){
    var p=read();labels(p);res=einstein(p);var r=res;
    $("k12-o-D").textContent=fx(r.D,4)+" µm²/s";
    $("k12-o-De").textContent=fx(r.Dest,4)+" µm²/s（"+sgn(r.Derr,1)+" %）";
    $("k12-o-sl").textContent=fx(r.slope,3)+" µm²/s";
    $("k12-o-r2").textContent=fx(r.r2,4);
    $("k12-o-NA").textContent=sci(r.NA)+" /mol（"+sgn(r.NAerr,1)+" %）";
    $("k12-o-rms").textContent=fx(r.rms60,2)+" µm";
    $("k12-note").textContent="N_A の定義値は 6.022×10²³ /mol。推定の差の目安 1/√N = "+fx(100/Math.sqrt(p.n),1)+" %。乱数の種 "+seed+"。2 次元・Δt = 2 s ごとの 30 点（Python 版は 0.1 秒刻みの歩みから同じ 30 点を取る）。";
    drawS();
  }
  var upd=schedule(update);
  ids.forEach(function(k){el[k].addEventListener("input",upd);});
  $("k12-again").addEventListener("click",function(){seed+=1;update();});
  $("k12-reset").addEventListener("click",function(){el.n.value=DEF.n;el.a.value=DEF.a;el.T.value=DEF.T;el.eta.value=DEF.eta;seed=12;update();});
  ["k12-c1","k12-c2"].forEach(function(id){watchSize($(id),drawS);});
  redrawers.push(draw);update();
})();

// ---------------- k13 ----------------
(function(){
  var DEF={rho:28,de:-8,t:40};
  var elr=$("k13-rho"),eld=$("k13-de"),elt=$("k13-t"),res=null,benCache={},timer=null,key=null;
  function sup(n){var s="⁰¹²³⁴⁵⁶⁷⁸⁹",o=String(Math.abs(n)).split("").map(function(c){return s[+c];}).join("");return(n<0?"⁻":"")+o;}
  function compute(){
    var rho=+elr.value,de=+eld.value;$("k13-rho-o").textContent=fx(rho,1);$("k13-de-o").textContent="1e"+(de<0?"−":"")+Math.abs(de);
    res=lorenzPair(rho,Math.pow(10,de));res.rho=rho;res.de=de;
    if(benCache[rho]===undefined)benCache[rho]=benettin(rho,res.p0,1000,1,0.005,1e-8);
    res.ben=benCache[rho];
    $("k13-o-p0").textContent=res.p0.map(function(v){return fx(v,3);}).join(", ");
    $("k13-o-sep").textContent=res.tSep===null?"t = 40 までに分かれない":"t = "+fx(res.tSep,2);
    $("k13-o-lam").textContent=res.lam===null?"（直線の区間が短すぎる）":fx(res.lam,3)+"（t = "+fx(res.fitT0,0)+"〜"+fx(res.fitT1,2)+"）";
    $("k13-o-ben").textContent=fx(res.ben,3);
    $("k13-o-pred").textContent=res.ben>0.05?"t ≈ "+fx(-res.de*Math.LN10/res.ben,1):"（λ ≤ 0：分かれない）";
    $("k13-status").textContent=rho<24.74?"ρ = "+fx(rho,1)+" は 24.74 より小さいので、2 つの定常点が安定で、解はそこへ近づきます（カオスにならない）。":"";
    draw();
  }
  function curIndex(){var tt=+elt.value;$("k13-t-o").textContent=fx(tt,1);return Math.round(tt/0.005);}
  function draw(){
    if(!res)return;var C=colors(),r=res,ic=Math.min(curIndex(),8000),i;
    var S=prep($("k13-c1"));clearBg(S,C);
    var zmax=0,xm=0;for(i=0;i<8001;i+=10){zmax=Math.max(zmax,r.az[i],r.bz[i]);xm=Math.max(xm,Math.abs(r.ax[i]),Math.abs(r.bx[i]));}
    xm=Math.ceil(xm/5)*5+5;zmax=Math.ceil(zmax/10)*10+5;
    var A=axes(S,C,{l:40,r:S.w-10,t:20,b:S.h-40},[-xm,xm],[0,zmax],"X","Z",6,5),ctx=S.ctx;
    ctx.lineJoin="round";
    function path(xa,za,col,lw){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();for(var k=0;k<=ic;k++){var px=A.X(xa[k]),py=A.Y(za[k]);if(k)ctx.lineTo(px,py);else ctx.moveTo(px,py);}ctx.stroke();}
    path(r.ax,r.az,C.fg,2.4);path(r.bx,r.bz,C.warn,1);
    ctx.fillStyle=C.fg;ctx.beginPath();ctx.arc(A.X(r.ax[ic]),A.Y(r.az[ic]),4.5,0,7);ctx.fill();
    ctx.strokeStyle=C.warn;ctx.lineWidth=2;ctx.beginPath();ctx.arc(A.X(r.bx[ic]),A.Y(r.bz[ic]),7,0,7);ctx.stroke();
    var S2=prep($("k13-c2"));clearBg(S2,C);
    var lo=1e9,hi=-1e9;for(i=0;i<8001;i++){lo=Math.min(lo,r.lnd[i]);hi=Math.max(hi,r.lnd[i]);}
    lo=Math.floor(lo-1);hi=Math.ceil(hi+1);
    var B=axes(S2,C,{l:46,r:S2.w-10,t:20,b:S2.h-40},[0,40],[lo,hi],"時間 t","ln|δ|",5,5),c2=S2.ctx;
    c2.strokeStyle=C.mute;c2.setLineDash([2,3]);c2.lineWidth=1;c2.beginPath();c2.moveTo(B.X(0),B.Y(0));c2.lineTo(B.X(40),B.Y(0));c2.stroke();c2.setLineDash([]);
    if(r.tSep!==null){c2.strokeStyle=C.warn;c2.lineWidth=1.2;c2.beginPath();c2.moveTo(B.X(r.tSep),B.Y(lo));c2.lineTo(B.X(r.tSep),B.Y(hi));c2.stroke();}
    c2.strokeStyle=C.fg;c2.lineWidth=1.8;c2.beginPath();for(i=0;i<=ic;i+=2){var px=B.X(r.t[i]),py=B.Y(r.lnd[i]);if(i)c2.lineTo(px,py);else c2.moveTo(px,py);}c2.stroke();
    if(r.lam!==null){var t1=Math.min(40,r.fitT1+4);c2.setLineDash([7,4]);c2.strokeStyle=C.acc2;c2.lineWidth=2;c2.beginPath();c2.moveTo(B.X(0),B.Y(r.icpt));c2.lineTo(B.X(t1),B.Y(r.icpt+r.lam*t1));c2.stroke();c2.setLineDash([]);}
    c2.fillStyle=C.fg;c2.beginPath();c2.arc(B.X(r.t[ic]),B.Y(r.lnd[ic]),4,0,7);c2.fill();
    $("k13-o-d").textContent=sciD(Math.exp(r.lnd[ic]));
  }
  function sciD(v){if(v>=0.01)return fx(v,3);var e=Math.floor(Math.log10(v));return fx(v/Math.pow(10,e),2)+"×10"+sup(e);}
  var drawS=schedule(draw),updS=schedule(compute);
  elr.addEventListener("input",function(){stop();updS();});eld.addEventListener("input",function(){stop();updS();});
  elt.addEventListener("input",function(){stop();drawS();});
  function stop(){if(timer){cancelAnimationFrame(timer);timer=null;$("k13-play").textContent="再生";}}
  $("k13-play").addEventListener("click",function(){
    if(timer){stop();return;}
    if(reduce){elt.value=40;drawS();return;}
    if(+elt.value>=40)elt.value=0;$("k13-play").textContent="止める";
    var tp=+elt.value;(function tick(){tp+=0.25;if(tp>=40){elt.value=40;stop();draw();return;}elt.value=tp;draw();timer=requestAnimationFrame(tick);})();
  });
  $("k13-reset").addEventListener("click",function(){stop();elr.value=DEF.rho;eld.value=DEF.de;elt.value=DEF.t;compute();});
  ["k13-c1","k13-c2"].forEach(function(id){watchSize($(id),drawS);});
  redrawers.push(draw);compute();
})();
})();
