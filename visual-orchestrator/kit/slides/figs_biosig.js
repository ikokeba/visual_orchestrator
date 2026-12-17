/* スライドの図：生体信号の波形（kit/biosig.js を使う）。VK.figs[名前] = {label, w, h, params, labels, render(p)→SVG, anchors(p)→{点:[u,v]}}
 * anchors の点は、結ぶ線（link）の端に使える：例 "pat.ecg"（心電図の左端）・"pat.ppg"（脈波の左端）・"pat.r1"・"pat.foot1"。
 * class="step" の部分は、発表のときに → で 1 段ずつ出る。 */
(function(){
 const B=window.BIOSIG;if(!B)return;
 const one=kind=>({label:{ecg:'心電図の波形',ppg:'脈波の波形',rppg:'顔の脈波（rPPG）'}[kind],w:640,h:160,fit:'meet',params:{hr:72,beats:2.2,delay:0,color:'fg'},labels:{hr:'心拍（拍/分）',beats:'見せる拍の数',delay:'ずらす時間（ms）',color:'線の色'},
  render:p=>B.wave({kind,w:640,h:160,hr:p.hr,beats:p.beats,delay:p.delay,color:VK.col(p.color)}).svg.replace('<svg ','<svg style="width:100%;height:100%" '),
  anchors:p=>B.wave({kind,w:640,h:160,hr:p.hr,beats:p.beats,delay:p.delay}).pts});
 VK.figs.ecg=one('ecg');VK.figs.ppg=one('ppg');VK.figs.rppg=one('rppg');
 /* PAT：心電図と脈波を上下に並べ、R 波 → 脈波の立ち上がり → 時間差の順に出す */
 const W=700,H=440,ROW=[30,250],RH=150;
 function geo(p){const pat=Math.max(60,Math.min(300,+p.pat||220));const e=B.wave({kind:'ecg',w:W,h:RH,hr:p.hr,beats:1.6,pad:20});const q=B.wave({kind:'ppg',w:W,h:RH,hr:p.hr,beats:1.6,delay:pat,pad:20});
  return {pat,e,q,r:[e.pts.r1[0]*W,ROW[0]+e.pts.r1[1]*RH],f:[q.pts.foot1[0]*W,ROW[1]+q.pts.foot1[1]*RH]}}
 VK.figs.pat={label:'PAT（心電図と脈波の時間差）',w:W,h:H,fit:'meet',params:{pat:220,hr:72},labels:{pat:'PAT（ms）',hr:'心拍（拍/分）'},note:'PAT は 60〜300 ms の範囲で描きます。波形は模式です。',
  render:function(p){const g=geo(p),ac='var(--c-acc)',fg='var(--c-fg)';const row=(w,y)=>w.svg.replace('<svg ','<svg x="0" y="'+y+'" width="'+W+'" height="'+RH+'" ').replace(/stroke="[^"]*"/,'stroke="'+fg+'"');
   const [rx,ry]=g.r,[fx,fy]=g.f,by=(ROW[0]+RH+ROW[1])/2+6;
   return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="心電図の R 波から脈波の立ち上がりまでの時間差 PAT '+g.pat+' ms" style="font:600 22px var(--vk-font)">'+row(g.e,ROW[0])+row(g.q,ROW[1])
   +'<g class="step"><line x1="'+rx+'" y1="'+ry+'" x2="'+rx+'" y2="'+(ROW[1]+RH)+'" stroke="'+ac+'" stroke-width="2" stroke-dasharray="6 6"/><circle cx="'+rx+'" cy="'+ry+'" r="7" fill="'+ac+'"/></g>'
   +'<g class="step"><line x1="'+fx+'" y1="'+(ROW[0]+RH*.4)+'" x2="'+fx+'" y2="'+fy+'" stroke="'+ac+'" stroke-width="2" stroke-dasharray="6 6"/><circle cx="'+fx+'" cy="'+fy+'" r="7" fill="'+ac+'"/></g>'
   +'<g class="step"><line x1="'+rx+'" y1="'+by+'" x2="'+fx+'" y2="'+by+'" stroke="'+ac+'" stroke-width="3"/><path d="M'+(rx+10)+' '+(by-8)+' L'+rx+' '+by+' L'+(rx+10)+' '+(by+8)+' M'+(fx-10)+' '+(by-8)+' L'+fx+' '+by+' L'+(fx-10)+' '+(by+8)+'" fill="none" stroke="'+ac+'" stroke-width="3"/><text x="'+((rx+fx)/2)+'" y="'+(by-14)+'" text-anchor="middle" fill="'+ac+'">PAT '+g.pat+' ms</text></g></svg>'},
  anchors:function(p){const g=geo(p);return {ecg:[0.02,(ROW[0]+RH*.62)/H],ppg:[0.02,(ROW[1]+RH*.88)/H],r1:[g.r[0]/W,g.r[1]/H],foot1:[g.f[0]/W,g.f[1]/H]}}};
})();
