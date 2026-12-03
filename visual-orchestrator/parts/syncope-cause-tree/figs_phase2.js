// 元：/mnt/project-files/syncope-driver/src/figs.js の add("phase-2")（2026-12-03 に写した切り出し。元が正。）
add("phase-2",[{t:"失神は意識障害の原因の 1 つで、運転中の失神には反射と不整脈が多い",cap:"意識が途切れる原因の分け方です。えんじの「失神」の下に、運転中に失神した人の原因の割合を書きました（Sorajja 2009）。残りは、起立性・心臓のほかの病気・原因が分からないものなどです。",
 svg:(()=>{if(NARROW){const W=400;let s=B(110,12,180,50,"意識障害","周りに反応できない","n",0);const ks=["失神","てんかん","脳卒中","低血糖","強い眠気"];let y=96;
   s+=L(`M200 62 V80 M40 80 H200 M40 80 V${96+4*56+20}`,"muted");
   ks.forEach((t,i)=>{s+=L(`M40 ${y+20} H60`,"muted")+B(60,y,130,40,t,"",i?"":"w",i+1);
    if(!i){s+=L(`M190 ${y+20} H206`,"wine")+T(212,y+12,"運転中の失神の原因","vs","start")+T(212,y+32,"反射 37%・不整脈 12%","vs vw vb","start");}y+=56;});
   return S(W,y+10,"意識障害の原因の分け方",s);}
  const W=760,H=270;let s="";const top={x:300,y:16,w:160,h:46};
  s+=B(top.x,top.y,top.w,top.h,"意識障害","周りに反応できない","n",0);
  const kids=[["失神","w"],["てんかん",""],["脳卒中",""],["低血糖",""],["強い眠気",""]];const bw=124,gap=22,x0=(W-(kids.length*bw+(kids.length-1)*gap))/2,yk=110;
  s+=L(`M${W/2} ${top.y+top.h} V${yk-20} M${x0+bw/2} ${yk-20} H${x0+4*(bw+gap)+bw/2}`,"muted");
  kids.forEach(([t,c],i)=>{const x=x0+i*(bw+gap);s+=L(`M${x+bw/2} ${yk-20} V${yk}`,"muted")+B(x,yk,bw,44,t,"",c,i+1);});
  const sx=x0+bw/2;s+=L(`M${sx} ${yk+44} V${yk+128} M${sx} ${yk+82} H${sx+30} M${sx} ${yk+128} H${sx+30}`,"wine");
  s+=T(sx+38,yk+87,"神経調節性（反射）　37%","vt vb vw","start")+T(sx+38,yk+133,"不整脈　12%","vt vb vw","start");
  s+=T(sx+38,yk+108,"運転中に失神した人の原因の内訳","vs","start");
  return S(W,H,"意識障害の原因の分け方",s);})()}]);

/* ---- 第3章 ---- */
