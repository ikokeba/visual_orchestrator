// 元：/mnt/project-files/syncope-driver/src/figs.js の add("phase-7")（図 2 枚）（2026-12-03 に写した切り出し。元が正。）
add("phase-7",[{t:"同じ顔の映像から、頭の位置・目の開き・推定した血圧の 3 つを取る",cap:"1 つの映像が 3 本に分かれる流れです。上の 2 本は顔の形から読み、いちばん下の 1 本は肌の色の変化（rPPG）から脈波を取り、血圧を推定します。",
 svg:(()=>{if(NARROW){let s=B(110,10,180,50,"DMS の映像","顔を正面から","n",0);s+=L("M200 60 V78 M40 78 V318","muted");
   [["頭の位置","顔の向きと高さ",""],["目の開き","まぶたの間の幅",""],["顔の肌の色","頬と額",""]].forEach(([t,u,c],i)=>{const y=96+i*70;s+=A(`M40 ${y+22} H76`,i==2?"wine":"")+B(80,y,200,46,t,u,c,i+1);});
   let d="";for(let i=0;i<=90;i++){const p=(i/30)%1;const v=Math.exp(-((p-.25)**2)/.006)+.4*Math.exp(-((p-.55)**2)/.01);d+=(i?"L":"M")+(150+i).toFixed(1)+" "+(348-v*16).toFixed(1);}
   s+=L("M40 318 H140","wine")+`<path class="ln wine" style="fill:none;stroke-width:1.8" d="${d}"/>`+T(195,372,"rPPG の脈波","vs vw")+A("M195 380 V396","wine")+B(80,400,230,46,"血圧を推定","変化の向きを見る","w",4);
   return S(400,460,"1 つの映像から 3 つの信号",s);}
  const W=900,H=300;let s="";const cy=[54,150,246];
  s+=B(20,124,150,52,"DMS の映像","顔を正面から","n",0);
  s+=L(`M170 150 H200 M200 ${cy[0]} V${cy[2]}`,"muted");
  const face=(x,y)=>`<circle cx="${x}" cy="${y}" r="17" class="ln muted" style="fill:none;stroke-width:1.6"/><path class="ln muted" style="stroke-width:1.6" d="M${x-7} ${y-3} h3 M${x+4} ${y-3} h3 M${x-5} ${y+7} q5 4 10 0"/>`;
  const eye=(x,y)=>`<path class="ln muted" style="fill:none;stroke-width:1.6" d="M${x-18} ${y} q18 -14 36 0 q-18 14 -36 0"/><circle cx="${x}" cy="${y}" r="5" style="fill:var(--muted)"/>`;
  const wave=(x,y)=>{let d="";for(let i=0;i<=60;i++){const p=(i/20)%1;const v=Math.exp(-((p-.25)**2)/.006)+.4*Math.exp(-((p-.55)**2)/.01);d+=(i?"L":"M")+(x-30+i).toFixed(1)+" "+(y+8-v*16).toFixed(1);}return `<path class="ln wine" style="fill:none;stroke-width:1.8" d="${d}"/>`;};
  [["頭の位置","顔の向きと高さ",face],["目の開き","まぶたの間の幅",eye]].forEach(([t,u,ic],i)=>{const y=cy[i];s+=A(`M200 ${y} H226`,"")+ic(258,y)+A(`M290 ${y} H316`,"")+B(320,y-24,210,48,t,u,"",i+1);});
  const y=cy[2];s+=A(`M200 ${y} H226`,"")+face(258,y)+A(`M290 ${y} H316`,"wine")+B(320,y-24,150,48,"顔の肌の色","頬と額","",3)+A(`M470 ${y} H500`,"wine")+wave(540,y)+T(540,y+30,"rPPG の脈波","vs vw")+A(`M580 ${y} H606`,"wine")+B(610,y-24,170,48,"血圧を推定","変化の向きを見る","w",4);
  return S(W,H,"1 つの映像から 3 つの信号",s);})()},
 {t:"推定した血圧が先に下がり、目の開きと頭の位置はあとで変わる",cap:"同じ時間軸で、4 つの信号の動きを並べた模式です。縦のえんじの破線が、意識が途切れる時点です。時間の流れは図 3 の模型と同じにしてあります。",
 svg:(()=>{const lin=(tr,t)=>{for(let i=1;i<tr.length;i++)if(t<=tr[i][0]){const[a,b]=tr[i-1],[c,d]=tr[i];return b+(d-b)*(t-a)/(c-a);}return tr[tr.length-1][1];};
  const sbp=[[0,120],[4,120],[12,106],[20,74],[23.5,56],[30,52]],hr=[[0,72],[4,73],[12,92],[19,106],[24,98],[30,92]];
  const eyeTr=[[0,1],[18,1],[21,.8],[23,.15],[24,0],[30,0]],head=[[0,0],[23.6,0],[27.2,1],[30,1]];
  const W=NW(900),lab=NARROW?118:150,x0=lab,x1=W-(NARROW?12:30),lh=NARROW?70:62,top=14,N=NARROW?300:600,X=t=>x0+(x1-x0)*t/30;let s="",ph=0,pts=[];
  for(let i=0;i<=N;i++){const t=30*i/N;ph+=lin(hr,t)/60*30/N;const p=ph%1;const amp=Math.max(.15,(lin(sbp,t)-40)/80)*(t>25.5?.25:1);const v=(Math.exp(-((p-.2)**2)/.004)+.4*Math.exp(-((p-.5)**2)/.008))*amp;pts.push([t,v]);}
  const lane=(k,name,unit,arr,lo,hi,cls)=>{const y=top+k*lh,h=lh-18;s+=T(lab-14,y+h/2+2,name,"vt vb","end")+T(lab-14,y+h/2+18,unit,"vs","end")+L(`M${x0} ${y+h} H${x1}`,"gridl");
   s+=`<polyline class="ln ${cls}" style="fill:none;stroke-width:${cls==="wine"?1.4:2.2}" points="${arr.map(([t,v])=>X(t).toFixed(1)+","+(y+h-(v-lo)/(hi-lo)*h).toFixed(1)).join(" ")}"/>`;};
  const samp=f=>[...Array(121).keys()].map(i=>[i/4,f(i/4)]);
  lane(0,"rPPG の脈波","顔の肌",pts,0,1.15,"wine");
  lane(1,"推定した血圧","最高血圧",samp(t=>lin(sbp,t)),40,130,"navy");
  lane(2,"目の開き",NARROW?"上が開く":"開く ↔ 閉じる",samp(t=>lin(eyeTr,t)),0,1.1,"navy");
  lane(3,"頭の位置",NARROW?"下が前傾":"前に落ちる ↓",samp(t=>1-lin(head,t)),-.1,1.1,"navy");
  const yb=top+4*lh-18;s+=`<path class="ln wine dash" d="M${X(23.5)} ${top-4} V${yb+4}"/>`+T(X(23.5)+(NARROW?-6:6),top+8,NARROW?"途切れる":"意識が途切れる","vs vw vb",NARROW?"end":"start");
  [0,10,20,30].forEach(t=>s+=T(X(t),yb+20,t+" 秒","vs vm",t===30?"end":"middle"));
  return S(W,yb+34,"信号ごとの変化の出方",s);})(),verifyOk:"凡例"}]);

/* ---- 第6章 ---- */
