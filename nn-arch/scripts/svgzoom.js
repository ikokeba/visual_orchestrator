// ---------- 図の拡大縮小：ホイール・ピンチで拡大、ドラッグで移動、ダブルクリックか「戻す」で元へ ----------
function svgZoom(svg,opt={}){const vb0=svg.getAttribute("viewBox").split(/[\s,]+/).map(Number);let vb=vb0.slice();const minS=opt.min||1,maxS=opt.max||6;
  const set=()=>svg.setAttribute("viewBox",vb.map(v=>v.toFixed(2)).join(" "));
  const clamp=()=>{const s=vb0[2]/vb[2];if(s<minS){vb=vb0.slice()}vb[0]=Math.min(Math.max(vb[0],vb0[0]),vb0[0]+vb0[2]-vb[2]);vb[1]=Math.min(Math.max(vb[1],vb0[1]),vb0[1]+vb0[3]-vb[3])};
  const pt=(cx,cy)=>{const r=svg.getBoundingClientRect();return [vb[0]+(cx-r.left)/r.width*vb[2],vb[1]+(cy-r.top)/r.height*vb[3]]};
  const zoomAt=(f,cx,cy)=>{const [px,py]=cx===undefined?[vb[0]+vb[2]/2,vb[1]+vb[3]/2]:pt(cx,cy);let w=vb[2]/f,h=vb[3]/f;const s=vb0[2]/w;if(s>maxS){w=vb0[2]/maxS;h=vb0[3]/maxS}if(s<minS){w=vb0[2];h=vb0[3]}
    vb=[px-(px-vb[0])*w/vb[2],py-(py-vb[1])*h/vb[3],w,h];clamp();set()};
  svg.addEventListener("wheel",e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
  const P=new Map();let last=null;svg.style.touchAction="none";
  svg.addEventListener("pointerdown",e=>{P.set(e.pointerId,[e.clientX,e.clientY]);svg.setPointerCapture(e.pointerId);last=null});
  svg.addEventListener("pointermove",e=>{if(!P.has(e.pointerId))return;const prev=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===2){const [a,b]=[...P.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(last)zoomAt(d/last,(a[0]+b[0])/2,(a[1]+b[1])/2);last=d;return}
    if(vb[2]<vb0[2]-1e-6){const r=svg.getBoundingClientRect();vb[0]-=(e.clientX-prev[0])/r.width*vb[2];vb[1]-=(e.clientY-prev[1])/r.height*vb[3];clamp();set()}});
  const up=e=>{P.delete(e.pointerId);last=null};svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);
  svg.addEventListener("dblclick",()=>{vb=vb0.slice();set()});
  // ＋ − 戻す（キーボードでも使える）
  if(opt.host){const bar=document.createElement("div");bar.className="zbar";bar.innerHTML='<button type="button" aria-label="拡大">＋</button><button type="button" aria-label="縮小">−</button><button type="button" aria-label="元の大きさに戻す">戻す</button>';
    const [bi,bo,br]=bar.querySelectorAll("button");bi.onclick=()=>zoomAt(1.4);bo.onclick=()=>zoomAt(1/1.4);br.onclick=()=>{vb=vb0.slice();set()};opt.host.appendChild(bar)}
  return {reset(){vb=vb0.slice();set()},zoom(f){zoomAt(f)},state(){return vb.slice()},restore(v){if(v&&v.length===4){vb=v.slice();clamp();set()}}}}
