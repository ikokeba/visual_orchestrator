/* A（NHK 風）：scene3d のページの中に差し込む。ページの scene・byId・DEF・THREE を使う。
   暗い背景／家具は X 線（縁だけ光る）／目印とロボットは発光／視線を光の粒が流れる／床に不確かさの楕円／ブルーム */
window.__nhk=async(o={})=>{
  const {EffectComposer}=await import("three/addons/postprocessing/EffectComposer.js"),{RenderPass}=await import("three/addons/postprocessing/RenderPass.js"),{UnrealBloomPass}=await import("three/addons/postprocessing/UnrealBloomPass.js"),{OutputPass}=await import("three/addons/postprocessing/OutputPass.js");
  const W=o.w||1400,H=o.h||860,SS=o.ss||2,m=0.001;
  document.body.innerHTML="";document.body.style.cssText="margin:0;background:#02060f;overflow:hidden";
  const ov=document.createElement("div");ov.id="ov";ov.style.cssText=`position:fixed;left:0;top:0;width:${W}px;height:${H}px;background:#02060f;overflow:hidden;font-family:'Noto Sans CJK JP','Noto Sans JP',sans-serif`;document.body.appendChild(ov);
  const cv=document.createElement("canvas");cv.style.cssText=`position:absolute;left:0;top:0;width:${W}px;height:${H}px`;ov.appendChild(cv);
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true});r.setPixelRatio(SS);r.setSize(W,H,false);cv.style.width=W+"px";cv.style.height=H+"px";
  const sc=scene;sc.background=new THREE.Color(0x03081a);sc.environment=null;
  sc.traverse(x=>{if(x.isLight)x.visible=false});
  const kindOf=x=>{while(x){if(x.userData&&x.userData.kind)return x.userData.kind;x=x.parent}return null};
  const ADD=THREE.AdditiveBlending;
  const fres=(c,base,gain,pw)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:ADD,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)},b:{value:base},g:{value:gain},p:{value:pw}},
    vertexShader:"varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}",
    fragmentShader:"uniform vec3 c;uniform float b;uniform float g;uniform float p;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),p);gl_FragColor=vec4(c*(b+f*g),1.);}"});
  const lineMat=(c,op)=>new THREE.LineBasicMaterial({color:c,transparent:true,opacity:op,blending:ADD,depthWrite:false});
  const glow=(c,size,op=1)=>{const k=document.createElement("canvas");k.width=k.height=128;const x=k.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);const cc=new THREE.Color(c),s=`${cc.r*255|0},${cc.g*255|0},${cc.b*255|0}`;g.addColorStop(0,`rgba(${s},${op})`);g.addColorStop(.25,`rgba(${s},${op*.45})`);g.addColorStop(1,`rgba(${s},0)`);x.fillStyle=g;x.fillRect(0,0,128,128);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(k),blending:ADD,depthWrite:false,transparent:true}));sp.scale.set(size,size,1);return sp};
  const hide=[],add=[];sc.traverse(x=>{if(x.isSprite)x.visible=false});
  sc.traverse(x=>{if(!x.isMesh)return;const k=kindOf(x);if(["sofa","desk_office","chair_office","bookshelf","round_table","monitor"].includes(k)){
      const mm=x.material,dark=mm&&mm.color&&(mm.color.r+mm.color.g+mm.color.b)<0.5;
      x.material=fres(k==="bookshelf"?0x3a9bff:0x4fb4ff,0.012,dark?0.18:0.42,2.6);
      const eg=new THREE.LineSegments(new THREE.EdgesGeometry(x.geometry,28),lineMat(k==="monitor"?0x9fe0ff:0x55b7ff,dark?0.12:0.4));x.add(eg);
      if(k==="monitor"&&mm&&mm.emissive&&mm.emissive.b>0.1){x.material=new THREE.MeshBasicMaterial({color:0x2a7fff,blending:ADD,transparent:true,opacity:.7})}}
    else if(k==="robot_vac"){const mm=x.material;if(mm&&mm.color){const o=mm.color.r>mm.color.b*1.5;x.material=new THREE.MeshBasicMaterial({color:o?0xff6a18:0x2a3447});x.add(new THREE.LineSegments(new THREE.EdgesGeometry(x.geometry,30),lineMat(0xffd2a0,.7)));}}
    else if(k==="marker"){x.material=new THREE.MeshBasicMaterial({color:0x4fb0ff});}
    else if(["sight","room","cable"].includes(k)){hide.push(x)}});
  hide.forEach(x=>x.visible=false);
  /* 部屋：床（暗い・格子）と壁（縁取りだけ） */
  const Wd=DEF.props.find(p=>p.kind==="room").size,RW=Wd[0]*m,RD=Wd[1]*m,RH=1.7;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(RW,RD),new THREE.MeshBasicMaterial({color:0x061226}));fl.rotation.x=-Math.PI/2;fl.position.y=0.001;sc.add(fl);
  {const pts=[];for(let x=-RW/2;x<=RW/2+1e-6;x+=0.5)pts.push(x,.004,-RD/2,x,.004,RD/2);for(let z=-RD/2;z<=RD/2+1e-6;z+=0.5)pts.push(-RW/2,.004,z,RW/2,.004,z);const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));sc.add(new THREE.LineSegments(g,lineMat(0x2b78c8,.42)));}
  {const E=(a,b)=>[...a,...b];const A=[-RW/2,0,-RD/2],B=[RW/2,0,-RD/2],C=[RW/2,0,RD/2],D=[-RW/2,0,RD/2],At=[-RW/2,RH,-RD/2],Bt=[RW/2,RH,-RD/2],Ct=[RW/2,RH,RD/2];
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([...E(A,B),...E(B,C),...E(C,D),...E(D,A),...E(A,At),...E(B,Bt),...E(C,Ct),...E(At,Bt),...E(Bt,Ct)],3));sc.add(new THREE.LineSegments(g,lineMat(0x7fd0ff,.9)));
    const wm=fres(0x2a8cff,.03,.0,1);const wallMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:ADD,side:THREE.DoubleSide,vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 u;void main(){gl_FragColor=vec4(vec3(.1,.35,.8)*(.02+.16*pow(1.-u.y,2.2)),1.);}"});
    const bw=new THREE.Mesh(new THREE.PlaneGeometry(RW,RH),wallMat);bw.position.set(0,RH/2,-RD/2);sc.add(bw);const rw=new THREE.Mesh(new THREE.PlaneGeometry(RD,RH),wallMat);rw.rotation.y=-Math.PI/2;rw.position.set(RW/2,RH/2,0);sc.add(rw);}
  /* 位置 */
  const P=n=>{const g=byId[n];g.updateWorldMatrix(true,true);return g.getWorldPosition(new THREE.Vector3())};
  const rob=P("robot"),top=rob.clone().add(new THREE.Vector3(0,0.19*1.0,0));
  const lms=["m_shelf","m_sofa","m_desk","m_table"].map(n=>{const p=P(n);return {n,p:p.clone().add(new THREE.Vector3(0,.21,0)),base:p}});
  /* 発光：ロボットと目印 */
  {const s=glow(0xff6a1a,.9,.55);s.position.copy(rob).add(new THREE.Vector3(0,.08,0));sc.add(s);const pl=new THREE.PointLight(0xff6a2a,.5,2.5);pl.position.copy(rob).add(new THREE.Vector3(0,.3,0));sc.add(pl);
    lms.forEach(l=>{const g=glow(0x3aa8ff,.38,.8);g.position.copy(l.p).add(new THREE.Vector3(0,.04,0));sc.add(g)});}
  /* 視線：細い光の線＋流れる光の粒（目印 → ロボット） */
  const pos=[],col=[],siz=[],al=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  lms.forEach((l,i)=>{const a=l.p.clone(),b=top.clone();sc.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),lineMat(0x2f8cff,.55)));
    const n=9+i%3;for(let j=0;j<n;j++){const t=(j+rnd()*.6)/n;const dir=b.clone().sub(a).normalize();for(let q=0;q<7;q++){const tt=t-q*0.012;if(tt<0)continue;const p=a.clone().lerp(b,tt);pos.push(p.x,p.y,p.z);const f=1-q/7;col.push(.45*f+.2,.8*f+.15,1);siz.push((q===0?10:7)*f+2);al.push(f*(q===0?1:.7));}}});
  {const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.setAttribute("size",new THREE.Float32BufferAttribute(siz,1));g.setAttribute("alpha",new THREE.Float32BufferAttribute(al,1));
    const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:ADD,uniforms:{px:{value:SS}},vertexShader:"attribute float size;attribute float alpha;attribute vec3 color;varying vec3 vc;varying float va;uniform float px;void main(){vc=color;va=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*px;gl_Position=projectionMatrix*mv;}",
      fragmentShader:"varying vec3 vc;varying float va;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);a*=a;gl_FragColor=vec4(vc*a*va*1.6,1.);}"});sc.add(new THREE.Points(g,pm));}
  /* ロボットが通った道：光る橙の帯（尾ほど細く暗い） */
  {const tr=DEF.props.find(p=>p.id==="trail").path.map(q=>new THREE.Vector3(q[0]*m,q[1]*m,q[2]*m));const cur=new THREE.CatmullRomCurve3(tr),N=160,pts=cur.getPoints(N);
    const g=new THREE.BufferGeometry().setFromPoints(pts),cs=[];pts.forEach((p,i)=>{const f=Math.pow(i/N,1.4);cs.push(1*f,.42*f,.08*f)});g.setAttribute("color",new THREE.Float32BufferAttribute(cs,3));
    sc.add(new THREE.Line(g,new THREE.LineBasicMaterial({vertexColors:true,blending:ADD,depthWrite:false,transparent:true})));
    for(let i=0;i<N;i+=4){const f=Math.pow(i/N,1.5),s=glow(0xff7a2a,.05+.09*f,.2+.5*f);s.position.copy(pts[i]).add(new THREE.Vector3(0,.02,0));sc.add(s)}}
  /* 床の楕円（不確かさ）：橙＝ロボット（大きい）、青＝目印の真下（小さい） */
  const ell=(cx,cz,a,b,ang,c,fill,line)=>{const g=new THREE.Group();const cc=new THREE.Color(c);const sh=new THREE.CircleGeometry(1,96);const f=new THREE.Mesh(sh,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:ADD,vertexShader:"varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(vec3(${cc.r.toFixed(3)},${cc.g.toFixed(3)},${cc.b.toFixed(3)})*(${(+fill).toFixed(3)}*(.25+.75*d*d)),1.);}`}));g.add(f);
    const pts=[];for(let i=0;i<=96;i++){const t=i/96*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(t),Math.sin(t),0))}const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),lineMat(c,line));g.add(ln);
    g.rotation.x=-Math.PI/2;const w=new THREE.Group();w.add(g);g.scale.set(a,b,1);w.position.set(cx,.012,cz);w.rotation.y=ang;sc.add(w);return w};
  ell(rob.x-.1,rob.z+.03,.78,.36,0.42,0xff7a2a,.35,.8);
  lms.forEach(l=>{ell(l.base.x,l.base.z+(l.n==="m_table"?0:.0),.1,.07,.3,0x3aa8ff,.45,.9)});
  /* カメラ */
  const cam2=new THREE.PerspectiveCamera(o.fov||26,W/H,.05,60);const az=(o.az??-32)*Math.PI/180,el=(o.el??30)*Math.PI/180,tg=new THREE.Vector3(...(o.target||[0.2,.55,.3])),dist=o.dist||10.4;
  cam2.position.set(tg.x+dist*Math.cos(el)*Math.sin(az),tg.y+dist*Math.sin(el),tg.z+dist*Math.cos(el)*Math.cos(az));cam2.lookAt(tg);cam2.updateMatrixWorld();
  const comp=new EffectComposer(r);comp.setPixelRatio(SS);comp.setSize(W,H);comp.addPass(new RenderPass(sc,cam2));comp.addPass(new UnrealBloomPass(new THREE.Vector2(W,H),Math.min(.3,o.bloom??.25),.5,.4));comp.addPass(new OutputPass());
  comp.render();
  /* 名札：細い引き出し線と小さな文字 */
  const sv=document.createElementNS("http://www.w3.org/2000/svg","svg");sv.setAttribute("width",W);sv.setAttribute("height",H);sv.style.cssText="position:absolute;left:0;top:0";ov.appendChild(sv);
  const vg=document.createElement("div");vg.style.cssText="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%);pointer-events:none";ov.insertBefore(vg,sv);
  const scr=v=>{const q=v.clone().project(cam2);return [(q.x+1)/2*W,(1-q.y)/2*H]};
  const lab=(v,dx,dy,t1,t2,c)=>{const [x,y]=scr(v),X=x+dx,Y=y+dy;const l=document.createElementNS("http://www.w3.org/2000/svg","polyline");l.setAttribute("points",`${x},${y} ${X},${Y} ${X+(o.mb?(dx>0?60:-60):(dx>0?150:-150))},${Y}`);l.setAttribute("fill","none");l.setAttribute("stroke",c);l.setAttribute("stroke-width","1");l.setAttribute("opacity",".9");sv.appendChild(l);
    const d=document.createElementNS("http://www.w3.org/2000/svg","circle");d.setAttribute("cx",x);d.setAttribute("cy",y);d.setAttribute("r",3.2);d.setAttribute("fill","none");d.setAttribute("stroke",c);sv.appendChild(d);
    const t=document.createElement("div");t.style.cssText=`position:absolute;top:${Y-(t2?36:20)}px;${dx>0?`left:${X+4}px`:`right:${W-X+4}px;text-align:right`};color:#e8f3ff;font-size:17px;line-height:1.35;white-space:nowrap;text-shadow:0 0 6px #000`;t.innerHTML=`<b style="color:${c};font-weight:700">${t1}</b>${t2?`<br><span style="font-size:14.5px;color:#a9c4de">${t2}</span>`:""}`;ov.appendChild(t)};
  const L=o.labels||{};
  if(o.mb){
  const labA=(v,X,Y,t1,t2,c,right)=>{const [x,y]=scr(v);const t=document.createElement("div");t.style.cssText=`position:absolute;top:${Y}px;${right?`right:${W-X}px;text-align:right`:`left:${X}px`};color:#e8f3ff;font-size:17px;line-height:1.35;white-space:nowrap;text-shadow:0 0 6px #000;padding-bottom:3px;border-bottom:1px solid ${c}`;t.innerHTML=`<b style="color:${c};font-weight:700">${t1}</b><br><span style="font-size:14.5px;color:#a9c4de">${t2}</span>`;ov.appendChild(t);
    const w=t.offsetWidth,h=t.offsetHeight,ex=right?X-w*.5:X+w*.5,ey=Y+(Y>y?0:h);
    const l=document.createElementNS("http://www.w3.org/2000/svg","polyline");l.setAttribute("points",`${ex},${ey} ${x},${y}`);l.setAttribute("fill","none");l.setAttribute("stroke",c);l.setAttribute("stroke-width","1");l.setAttribute("opacity",".9");sv.appendChild(l);
    const d=document.createElementNS("http://www.w3.org/2000/svg","circle");d.setAttribute("cx",x);d.setAttribute("cy",y);d.setAttribute("r",3.2);d.setAttribute("fill","none");d.setAttribute("stroke",c);sv.appendChild(d)};
  labA(top.clone(),590,760,"掃除ロボット","自分の位置も推定する<br>（橙の楕円＝不確かさ）","#ff9a50",true);
  labA(lms[0].p,590,24,"目印＝家具","位置は最初は分からない","#7cc4ff",true);
  labA(lms[3].p,20,760,"光の粒","目印までの距離と<br>方位を測る","#9fd8ff",false);
  }else{
  lab(top.clone(),80,60,"掃除ロボット","自分の位置も推定する（橙の楕円＝不確かさ）","#ff9a50");
  lab(lms[0].p,-110,45,"目印＝家具","位置は最初は分からない","#7cc4ff");
  lab(lms[3].p,-110,95,"光の粒","目印までの距離と方位を測る","#9fd8ff");
  }
  window.__done=true;return {};
};
