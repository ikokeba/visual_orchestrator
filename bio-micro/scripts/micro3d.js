// ---------- 組織の 3D（顔の rPPG と指先の SpO2）：暗い背景・半透明の組織・光源とセンサー・光子の吸収と戻り ----------
// 形：顔は scene.json（Blender と同じ）、指はここで組む。光子の道：viz_traces.json（吸収 0 で走らせた道）。
// 吸収は道に沿って部位ごとの μa（regionParts）から決め、吸い込んだ相手（HbO₂・Hb・メラニン・組織）も同じ比で選ぶ。
const SC=%%SCENE%%, VIZ=%%VIZ%%;
const G3={on:false,kind:null,sc:{}};
const v3=p=>new THREE.Vector3(p[0],p[2],-p[1]);   // 場面 (x, y 奥, z 上) → three
const CAUSE={hbo2:{col:0xff3b30,name:"HbO₂（酸素と結合した血色素）"},hb:{col:0x9b3cff,name:"Hb（酸素を離した血色素）"},mel:{col:0xb07a3c,name:"メラニン"},tis:{col:0x8a96a6,name:"組織・水"}};
const RIMS=[];function rimMat(col,alpha,rim){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{c:{value:new THREE.Color(col)},a:{value:alpha},rim:{value:rim},dark:{value:0},ec:{value:new THREE.Color(.55,.75,1)},lift:{value:0}},
  vertexShader:`varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform vec3 c,ec;uniform float a,rim,dark,lift;varying vec3 vN;varying vec3 vV;void main(){float f=1.-abs(dot(normalize(vN),vV));f=pow(f,2.2);
    float l=.55+.45*max(0.,dot(normalize(vN),normalize(vec3(-.4,.8,.5))));vec3 col=mix(c*mix(1.,.45,dark)*l,vec3(1.),lift)+ec*f*rim;gl_FragColor=vec4(col,clamp(a+f*rim*.9,0.,1.));}`});m.userData.base={a:alpha,rim,c:new THREE.Color(col)};RIMS.push(m);return m}
function photonMat(col,gain){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:LOOK3D.plate?THREE.NormalBlending:THREE.AdditiveBlending,
  uniforms:{c:{value:new THREE.Color(col)},head:{value:0},tail:{value:0},gain:{value:gain}},
  vertexShader:`varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 c;uniform float head,tail,gain;varying float u;void main(){if(u>head||u<tail)discard;float k=(u-tail)/max(.001,head-tail);${LOOK3D.plate?"gl_FragColor=vec4(c*.8,(.35+.65*k)*min(1.,gain*4.));":"gl_FragColor=vec4(c*gain*(.3+3.2*pow(k,3.)),1.);"}}`})}
let GLOWTEX=null;function glowTex(){if(GLOWTEX)return GLOWTEX;const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");const g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.18,"rgba(255,255,255,.9)");g.addColorStop(.42,"rgba(255,255,255,.28)");g.addColorStop(.62,"rgba(255,255,255,.55)");g.addColorStop(.7,"rgba(255,255,255,.08)");g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g;x.fillRect(0,0,128,128);GLOWTEX=new THREE.CanvasTexture(c);return GLOWTEX}
const physical=(c,e,ei,o)=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,roughness:.3,clearcoat:.8,clearcoatRoughness:.25,emissive:e,emissiveIntensity:ei,sheen:.4,sheenColor:new THREE.Color(0xffb0b0)},o||{}));
function rbcGeo(r0){const prof=[];for(let k=0;k<=12;k++){const t=k/12;prof.push(new THREE.Vector2(r0*t,.5*r0*(.22+1.3*t*t-1.1*t**4)*Math.sqrt(Math.max(1e-4,1-t*t))+1e-5))}
  const g=new THREE.LatheGeometry(prof.concat(prof.slice().reverse().map(p=>new THREE.Vector2(p.x,-p.y))),20);g.rotateX(Math.PI/2);return g}
function lights(s){s.add(new THREE.HemisphereLight(0x9fc4ff,0x1a0d10,.55));const key=new THREE.DirectionalLight(0xfff1e0,2.2);key.position.set(-2.5,3.5,3);s.add(key);const rim=new THREE.DirectionalLight(0x6fa0ff,1.8);rim.position.set(2.8,1.5,-3.2);s.add(rim)}
function dust(s,spread,size){const N=500,pp=new Float32Array(N*3);for(let i=0;i<N;i++){pp[i*3]=(Math.random()-.5)*spread[0];pp[i*3+1]=(Math.random()-.4)*spread[1];pp[i*3+2]=(Math.random()-.5)*spread[2]}
  const dg=new THREE.BufferGeometry();dg.setAttribute("position",new THREE.BufferAttribute(pp,3));const d=new THREE.Points(dg,new THREE.PointsMaterial({color:0x6f9fe0,size,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false}));s.add(d);return d}
function slabGeo(top,bot){const [nx,ny]=SC.layers.grid,[HX,HY]=SC.box;const T=Array.isArray(top)?top:null,B=Array.isArray(bot)?bot:null;
  const zt=(j,i)=>T?T[j][i]:top,zb=(j,i)=>B?B[j][i]:bot;const P=[],I=[];const X=i=>-HX+2*HX*i/(nx-1),Y=j=>-HY+2*HY*j/(ny-1);
  for(const f of [zt,zb])for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=v3([X(i),Y(j),f(j,i)]);P.push(v.x,v.y,v.z)}
  const o=nx*ny,id=(j,i,b=0)=>b*o+j*nx+i;
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){I.push(id(j,i),id(j,i+1),id(j+1,i+1),id(j,i),id(j+1,i+1),id(j+1,i));I.push(id(j,i,1),id(j+1,i+1,1),id(j,i+1,1),id(j,i,1),id(j+1,i,1),id(j+1,i+1,1))}
  const ring=[];for(let i=0;i<nx;i++)ring.push([0,i]);for(let j=1;j<ny;j++)ring.push([j,nx-1]);for(let i=nx-2;i>=0;i--)ring.push([ny-1,i]);for(let j=ny-2;j>0;j--)ring.push([j,0]);
  for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length];I.push(id(...a),id(...b),id(...b,1),id(...a),id(...b,1),id(...a,1))}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
function aimAt(obj,from,to){obj.position.copy(from);obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),to.clone().sub(from).normalize())}

// ---------- 顔の場面 ----------
const WRIST={led:[-1.0,0],pd:[1.0,0]};
const FACE={light:[-1.0,-1.35,1.0],cam:[1.15,-1.45,1.05],entry:{B:[-.75,-.3],G:[0,-.1],R:[.75,.15]}};
function buildFace(contact){const s=new THREE.Scene();s.background=new THREE.Color(0x020812);s.fog=new THREE.FogExp2(0x020812,.05);lights(s);
  const L=SC.layers,[HX,HY,ZB]=SC.box;const lay={epi:rimMat(0x8a5a3c,.30,.30),pap:rimMat(0xc0504a,.16,.28),ret:rimMat(0x7a4a48,.05,.18),sub:rimMat(0x7a6430,.06,.15)};
  const add=(g,m,o=0)=>{const x=new THREE.Mesh(g,m);x.renderOrder=o;s.add(x);return x};
  add(slabGeo(L.surface,L.dej),lay.epi,6);add(slabGeo(L.dej,L.pap_bot),lay.pap,5);add(slabGeo(L.pap_bot,L.ret_bot),lay.ret,4);add(slabGeo(L.ret_bot,L.bottom),lay.sub,3);
  const eg=new THREE.BufferGeometry(),E=[];for(const z of [0,-.3,-1.8,ZB]){for(const [a,b] of [[[-HX,-HY],[HX,-HY]],[[HX,-HY],[HX,HY]],[[-HX,-HY],[-HX,HY]]]){E.push(...v3([...a,z]).toArray(),...v3([...b,z]).toArray())}}
  for(const [x,y] of [[-HX,-HY],[HX,-HY],[HX,HY],[-HX,HY]])E.push(...v3([x,y,0]).toArray(),...v3([x,y,ZB]).toArray());
  eg.setAttribute("position",new THREE.Float32BufferAttribute(E,3));s.add(new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:0x8fb4e8,transparent:true,opacity:.5})));
  const mArt=physical(0xa3141c,0xff2a22,.35),mVein=physical(0x1b3c9a,0x2c5cff,.25),mCap=physical(0xc42a26,0xff3a30,.9);
  for(const v of SC.vessels){const cu=new THREE.CatmullRomCurve3(v.pts.map(v3));s.add(new THREE.Mesh(new THREE.TubeGeometry(cu,Math.max(40,v.pts.length*3),v.r,12,false),v.kind==="art"?mArt:mVein))}
  const caps=SC.caps.map(c=>{const cu=new THREE.CatmullRomCurve3(c.pts.map(v3));s.add(new THREE.Mesh(new THREE.TubeGeometry(cu,60,c.r,8,false),mCap));return cu});
  const mFib=new THREE.MeshStandardMaterial({color:0xf4efe6,transparent:true,opacity:.14,depthWrite:false,emissive:0x555048});
  for(const f of SC.fibers)s.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(f.map(v3)),60,.006,6,false),mFib));
  const mFat=new THREE.MeshPhysicalMaterial({color:0xf7d98a,roughness:.25,clearcoat:.6,transparent:true,opacity:.38,emissive:0x8a6418,emissiveIntensity:.6,depthWrite:false});
  for(const [x,y,z,rr] of SC.fat){const m=new THREE.Mesh(new THREE.SphereGeometry(rr,28,18),mFat);m.position.copy(v3([x,y,z+rr*.6]));m.scale.set(1,.7,1);s.add(m)}
  const mel=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.006*SC.exag.melanin,1),new THREE.MeshStandardMaterial({color:0x3a200f,roughness:.6}),SC.melanin.length);
  const M4=new THREE.Matrix4();SC.melanin.forEach((p,i)=>{M4.makeTranslation(...v3(p).toArray());mel.setMatrixAt(i,M4)});s.add(mel);
  const lanes=[];caps.forEach(cu=>{for(let k=0;k<4;k++)lanes.push({cu,len:cu.getLength(),ph:k/4+Math.random()*.05,v:.35})});
  SC.vessels.filter(v=>v.kind==="art"&&v.r<.04).forEach(v=>{const cu=new THREE.CatmullRomCurve3(v.pts.map(v3));for(let k=0;k<10;k++)lanes.push({cu,len:cu.getLength(),ph:Math.random(),v:.9})});
  const rbc=new THREE.InstancedMesh(rbcGeo(.0038*SC.exag.rbc),physical(0xb3101a,0xff2018,.55),lanes.length);s.add(rbc);
  let cg;
  if(contact){// 手首：肌に当てた本体の下面に、緑と赤の LED と受光部（間隔 2 mm で描く）
    const hm=new THREE.MeshPhysicalMaterial({color:0x2a3340,roughness:.25,metalness:.3,clearcoat:1,transparent:true,opacity:.5,depthWrite:false});const hb=new THREE.Mesh(new THREE.BoxGeometry(2.5,.12,.75),hm);hb.position.copy(v3([0,0,.1]));hb.renderOrder=8;s.add(hb);
    const led=(x,y,col)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.16,.04,.16),new THREE.MeshBasicMaterial({color:col}));m.position.copy(v3([x,y,.025]));s.add(m);
      const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));g.scale.set(.45,.45,1);g.position.copy(v3([x,y,.03]));s.add(g)};
    led(WRIST.led[0],WRIST.led[1]-.11,0x3dff6a);led(WRIST.led[0],WRIST.led[1]+.11,0xff4a2a);
    const pd=new THREE.Mesh(new THREE.BoxGeometry(.32,.04,.32),new THREE.MeshPhysicalMaterial({color:0x1b2a55,roughness:.05,clearcoat:1,emissive:0x0d1a40,emissiveIntensity:.8}));pd.position.copy(v3([...WRIST.pd,.025]));s.add(pd);
    cg=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0x9fc0ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));cg.scale.set(.6,.6,1);cg.position.copy(v3([...WRIST.pd,.03]));s.add(cg)}
  else{
  // 照明（白色の LED パネル）とカメラ（RGB センサー）
  const Lp=v3(FACE.light),Cp=v3(FACE.cam),ctr=v3([0,0,-.2]);
  const lamp=new THREE.Group();const hous=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.08,40),new THREE.MeshStandardMaterial({color:0x3a414a,roughness:.5,metalness:.4}));hous.rotation.x=Math.PI/2;lamp.add(hous);
  const face_=new THREE.Mesh(new THREE.CircleGeometry(.17,40),new THREE.MeshBasicMaterial({color:0xfff6e8}));face_.position.z=.045;lamp.add(face_);
  const lg=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xfff1d6,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));lg.scale.set(.9,.9,1);lg.position.z=.06;lamp.add(lg);
  aimAt(lamp,Lp,ctr);s.add(lamp);
  const camO=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(.34,.24,.26),new THREE.MeshStandardMaterial({color:0x2a3038,roughness:.45,metalness:.5}));camO.add(body);
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(.085,.095,.14,32),new THREE.MeshStandardMaterial({color:0x14181d,roughness:.25,metalness:.7}));lens.rotation.x=Math.PI/2;lens.position.z=.19;camO.add(lens);
  const glass=new THREE.Mesh(new THREE.CircleGeometry(.07,32),new THREE.MeshPhysicalMaterial({color:0x1b2a55,roughness:.05,metalness:.2,clearcoat:1,emissive:0x0d1a40,emissiveIntensity:.6}));glass.position.z=.262;camO.add(glass);
  cg=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0x6f9fff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));cg.scale.set(.35,.35,1);cg.position.z=.27;camO.add(cg);
  aimAt(camO,Cp,ctr);s.add(camO);
  }
  const beams=new THREE.Group();s.add(beams);
  return {s,lay,mel,rbc,lanes,mArt,mCap,beams,dust:dust(s,[7,4,6],.018),camGlow:cg,camPos:v3([3.9,-5.4,3.1]),target:v3([.05,-.15,-.55]),dist:[3,9],ret:SC.vessels.find(v=>v.kind==="art"&&v.r>.04).pts[30],cap:SC.caps[3].pts[12]}}

// ---------- 指の場面（mm、指の軸は three の z。前の切り口は z=+4） ----------
const FG=DATA.params.finger, ZF=4, ZBK=-12;
const fv=(x,z,y)=>new THREE.Vector3(x,z,-y);   // MC の (x 横, y 軸, z 上) → three
function ringMesh(r0,r1,mat,z,sx=1,sy=1,cx=0,cy=0){const m=new THREE.Mesh(r0>0?new THREE.RingGeometry(r0,r1,96):new THREE.CircleGeometry(r1,96),mat);m.position.set(cx,cy,z);m.scale.set(sx,sy,1);return m}
function buildFinger(){const s=new THREE.Scene();s.background=new THREE.Color(0x020812);s.fog=new THREE.FogExp2(0x020812,.008);lights(s);
  const R=FG.R,Ri=R-FG.epi,Rd=R-FG.epi-FG.derm,len=ZF-ZBK,zc=(ZF+ZBK)/2;
  const cyl=(r,mat,sx=1,sy=1,x=0,y=0)=>{const g=new THREE.CylinderGeometry(r,r,len,72,1,true);g.rotateX(Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.set(x,y,zc);m.scale.set(sx,sy,1);s.add(m);return m};
  const skin=rimMat(0x9a6a48,.13,.35),derm=rimMat(0xc0504a,.05,.2),boneM=rimMat(0xe9dfc6,.12,.25);
  cyl(R,skin).renderOrder=6;cyl(Ri,rimMat(0x9a6a48,.05,.1)).renderOrder=5;cyl(Rd,derm).renderOrder=4;
  const [bx,bz,br]=FG.bone;cyl(br,boneM,1.12,.82,bx,bz).renderOrder=3;
  // 切り口（層の色）
  const cm=(c,o)=>new THREE.MeshStandardMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide,emissive:c,emissiveIntensity:.25});
  s.add(ringMesh(Ri,R,cm(0xc9925f,.7),ZF+.003));s.add(ringMesh(Rd,Ri,cm(0xe89a8c,.35),ZF+.002));s.add(ringMesh(0,Rd,cm(0xe9c96a,.10),ZF+.001));
  s.add(ringMesh(0,br,cm(0xf1e8d2,.32),ZF+.004,1.12,.82,bx,bz));s.add(ringMesh(br*.55,br*.62,cm(0xc8b98f,.6),ZF+.005,1.12,.82,bx,bz));
  // 真皮の毛細血管（点）
  const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshStandardMaterial({color:0xd03030,emissive:0xff2a20,emissiveIntensity:.6}),420);const M4=new THREE.Matrix4();
  for(let i=0;i<420;i++){const a=Math.random()*Math.PI*2,r=Rd+.15+Math.random()*(FG.derm-.3),z=ZBK+Math.random()*len;M4.makeTranslation(Math.cos(a)*r,Math.sin(a)*r,z);dots.setMatrixAt(i,M4)}s.add(dots);
  // 指の動脈と静脈（脈で太る）
  const arts=[],lanes=[];const mArt=physical(0xa3141c,0xff2a22,.45),mVein=physical(0x1b3c9a,0x2c5cff,.3);
  for(const [ax,az] of FG.arteries){const g=new THREE.CylinderGeometry(FG.art_r,FG.art_r,len,40,1,false);g.rotateX(Math.PI/2);const a=new THREE.Mesh(g,mArt);a.position.set(ax,az,zc);s.add(a);arts.push(a);
    const gv=new THREE.CylinderGeometry(FG.art_r*.8,FG.art_r*.8,len,32,1,false);gv.rotateX(Math.PI/2);const v=new THREE.Mesh(gv,mVein);v.position.set(ax+(ax<0?-.6:.6),az-.3,zc);s.add(v);
    for(let k=0;k<14;k++)lanes.push({x:ax+(Math.random()-.5)*.5,y:az+(Math.random()-.5)*.5,ph:Math.random()})}
  const rbc=new THREE.InstancedMesh(rbcGeo(.17),physical(0xb3101a,0xff2018,.6),lanes.length);s.add(rbc);
  // 爪
  const ng=new THREE.CylinderGeometry(R+.35,R+.35,len*.8,64,1,true,-Math.PI*.28,Math.PI*.56);ng.rotateX(Math.PI/2);ng.rotateZ(Math.PI/2);
  const nail=new THREE.Mesh(ng,new THREE.MeshPhysicalMaterial({color:0xf3e3dc,roughness:.15,clearcoat:1,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide}));nail.position.z=zc+len*.1;s.add(nail);
  // クリップ：上に LED（赤と赤外）、下に受光部
  const hm=new THREE.MeshStandardMaterial({color:0x353c45,roughness:.45,metalness:.4});
  const top=new THREE.Mesh(new THREE.BoxGeometry(7,2.2,7),hm);top.position.set(0,R+.35+1.5,-.5);s.add(top);
  const bot=new THREE.Mesh(new THREE.BoxGeometry(7,2.2,7),hm);bot.position.set(0,-R-.2-1.1,-.5);s.add(bot);
  const frame=new THREE.Mesh(new THREE.TorusGeometry(R+3.2,.3,12,64,Math.PI*1.1),hm);frame.rotation.z=-Math.PI*.55;frame.position.z=-3.8;s.add(frame);
  const led=(x,col)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(1.1,.4,1.1),new THREE.MeshBasicMaterial({color:col}));m.position.set(x,R+.55,0);s.add(m);
    const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));gl.scale.set(2.4,2.4,1);gl.position.set(x,R+.5,0);s.add(gl)};
  led(-1.0,0xff3a2a);led(1.0,0xa45cff);
  const pd=new THREE.Mesh(new THREE.BoxGeometry(3,.3,3),new THREE.MeshPhysicalMaterial({color:0x1b2a55,roughness:.05,clearcoat:1,emissive:0x0d1a40,emissiveIntensity:.8}));pd.position.set(0,-R-.1,0);s.add(pd);
  const pg=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0x9fc0ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));pg.scale.set(4.5,4.5,1);pg.position.set(0,-R-.05,0);s.add(pg);
  const beams=new THREE.Group();s.add(beams);
  return {s,arts,lanes,rbc,mArt,beams,dust:dust(s,[60,40,50],.12),camGlow:pg,camPos:new THREE.Vector3(34,9,62),target:new THREE.Vector3(0,-1,-3.5),dist:[30,100],len}}

// ---------- 吸収の決め方 ----------
function regionParts(kind,wl,name,Sa,fmel){const m=DATA.mc[kind][wl],c=COMP[kind][name];const Sv=Math.max(.2,Sa-.25);
  const C=LN10*CHB/10,ox=(S)=>C*S*m.eps[0],de=(S)=>C*(1-S)*m.eps[1];
  const hbo2=c.b*(c.a*ox(Sa)+(1-c.a)*ox(Sv)),hb=c.b*(c.a*de(Sa)+(1-c.a)*de(Sv));
  return {hbo2,hb,mel:c.mel?fmel*m.mel:0,tis:c.w*m.wat+(1-c.b)*c.base*m.base}}
function hash(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function fate(kind,wl,tr,seed,Sa,fmel){const names=DATA.names[kind];const parts=names.map(n=>regionParts(kind,wl,n,Sa,fmel));const tot=parts.map(p=>p.hbo2+p.hb+p.mel+p.tis);
  const P=tr.pts;let tau=[0];for(let i=1;i<P.length;i++){const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]);tau.push(tau[i-1]+d*tot[tr.reg[i]])}
  const T=tau[tau.length-1];let ts=-Math.log(Math.max(1e-9,hash(seed)));
  if(ts>=T&&!tr.esc)ts=hash(seed+7)*T;          // 中をさまよい続ける光子は、いずれ吸われる
  if(ts>=T)return {abs:false,k:P.length-1,f:1};
  let k=1;while(k<tau.length-1&&tau[k]<ts)k++;const f=(ts-tau[k-1])/Math.max(1e-9,tau[k]-tau[k-1]);
  const p=parts[tr.reg[k]],t=tot[tr.reg[k]];let v=hash(seed+3)*t,cause="tis";for(const key of ["hbo2","hb","mel","tis"]){if(v<p[key]){cause=key;break}v-=p[key]}
  return {abs:true,k,f,cause}}

// ---------- 光子の線を作り直す ----------
const COLW={470:0x4d8cff,530:0x3dff6a,620:0xff4a2a,650:0xff4a2a,660:0xff3a2a,940:0xb070ff};
function rebuildBeams(){const S=G3.sc[G3.kind];if(!S)return;S.beams.clear();S.list=[];const stats={};
  const kind=G3.kind,wls=kind==="face"?["470","530","620"]:kind==="wrist"?["530","650"]:["660","940"],SaN=kind==="finger"?Sa:.97,fm=kind==="face"?MEL[melI]:kind==="wrist"?MEL[melW]:MEL[0];
  const CH={470:"B",530:"G",620:"R"};
  wls.forEach((wl,wi)=>{const st=stats[wl]={hbo2:0,hb:0,mel:0,tis:0,back:0,side:0};
    VIZ[kind][wl].forEach((tr,i)=>{const seed=wi*1000+i*7+1;const F=fate(kind,wl,tr,seed,SaN,fm);
      let pts;if(kind==="wrist"){const jy=(hash(seed+13)-.5)*.2,lx=WRIST.led[0],ly=WRIST.led[1]+(wl==="530"?-.11:.11);pts=tr.pts.map(p=>[Math.min(1.34,Math.max(-1.34,p[0]+lx)),Math.min(.89,Math.max(-.89,p[1]+ly+jy)),Math.max(-1.99,-Math.max(0,p[2]))])}
      else if(kind==="face"){const [ex,ey]=FACE.entry[CH[wl]],jx=(hash(seed+11)-.5)*.35,jy=(hash(seed+13)-.5)*.35;pts=tr.pts.map(p=>[Math.min(1.34,Math.max(-1.34,p[0]+ex+jx)),Math.min(.89,Math.max(-.89,p[1]+ey+jy)),Math.max(-1.99,-Math.max(0,p[2]))])}
      else{const jx=(hash(seed+11)-.5)*.8;pts=tr.pts.map(p=>[p[0]+jx,p[1],p[2]])}
      const cut=pts.slice(0,F.k);if(F.abs){const a=pts[F.k-1],b=pts[F.k];cut.push(a.map((x,j)=>x+(b[j]-x)*F.f))}else cut.push(pts[pts.length-1]);
      const toV=kind==="finger"?p=>fv(p[0],p[2],p[1]):p=>v3(p);
      const src=kind==="face"?v3(FACE.light):kind==="wrist"?v3([WRIST.led[0],WRIST.led[1]+(wl==="530"?-.11:.11),.03]):fv(wl==="660"?-1:1,FG.R+.5,0);
      const V=[src,...cut.map(toV)];let outcome;
      if(F.abs){outcome=F.cause;st[F.cause]++}
      else if(kind==="wrist"){if(tr.det){outcome="back";st.back++;V.push(v3([...WRIST.pd,.03]))}else{outcome="side";st.side++;const e=V[V.length-1];V.push(e.clone().add(new THREE.Vector3(0,.35,0)))}}
      else if(kind==="face"){outcome="back";st.back++;const e=V[V.length-1];V.push(e.clone().lerp(v3(FACE.cam),.97))}
      else if(tr.det){outcome="back";st.back++;V.push(new THREE.Vector3(V[V.length-1].x*.3,-FG.R-.1,0))}
      else{outcome="side";st.side++;const e=V[V.length-1];V.push(e.clone().add(e.clone().setZ(0).normalize().multiplyScalar(4)))}
      const cp=new THREE.CurvePath();for(let j=1;j<V.length;j++)if(V[j].distanceTo(V[j-1])>1e-6)cp.add(new THREE.LineCurve3(V[j-1],V[j]));
      const segs=Math.min(900,V.length*5),thin=kind==="finger"?.09:.0035,wide=kind==="finger"?.32:.011;
      const m1=photonMat(COLW[wl],1),m2=photonMat(COLW[wl],.25);
      S.beams.add(new THREE.Mesh(new THREE.TubeGeometry(cp,segs,LOOK3D.plate?thin*1.8:thin,5,false),m1));if(!LOOK3D.plate)S.beams.add(new THREE.Mesh(new THREE.TubeGeometry(cp,segs,wide,6,false),m2));
      let burst=null;if(F.abs){burst=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:CAUSE[outcome].col,blending:LOOK3D.plate?THREE.NormalBlending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true,opacity:0}));
        burst.position.copy(V[V.length-1]);const sz=kind==="finger"?1.4:.09;burst.scale.set(sz,sz,1);burst.userData.sz=sz;S.beams.add(burst)}
      S.list.push({ms:[m1,m2],burst,outcome,ph:hash(seed+5),wl})})});
  G3.stats=stats;drawLegend()}
// ---------- 凡例（場面の左下） ----------
function drawLegend(){const box=$("leg3d");if(!box)return;if(!G3.on){box.innerHTML="";return}const st=G3.stats||{};const kind=G3.kind;
  const nm={470:"青 470",530:"緑 530",620:"赤 620",650:"赤 650",660:"赤 660",940:"赤外 940"},cc={470:"#4d8cff",530:"#3dff6a",620:"#ff5a3a",650:"#ff5a3a",660:"#ff5a3a",940:"#b070ff"};
  const dot=(c)=>`<i style="background:${c}"></i>`;
  let h=`<div class="lt">光子の行き先（いま描いている光子）</div><table><tr><th></th><th>${dot("#ff3b30")}HbO₂</th><th>${dot("#9b3cff")}Hb</th><th>${dot("#b07a3c")}メラニン</th><th>${dot("#8a96a6")}組織</th><th>${kind==="face"?"カメラへ":"受光部へ"}</th>${kind!=="face"?"<th>脇へ</th>":""}</tr>`;
  for(const wl in st){const s=st[wl];h+=`<tr><td style="color:${cc[wl]}">${nm[wl]}</td><td>${s.hbo2}</td><td>${s.hb}</td><td>${s.mel}</td><td>${s.tis}</td><td><b>${s.back}</b></td>${kind!=="face"?`<td>${s.side}</td>`:""}</tr>`}
  box.innerHTML=h+`</table><div class="lt2">光る輪 ＝ そこで吸われた光子（色が吸った相手）</div>`}

// ---------- 初期化と描画 ----------
function initGL(){if(G3.r)return;const host=$("gl");
  const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(Math.min(2,devicePixelRatio));r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.95;r.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(r.domElement);
  const cam=new THREE.PerspectiveCamera(26,1.6,.01,500);const ctl=new OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.enablePan=true;ctl.screenSpacePanning=true;ctl.enableZoom=true;ctl.zoomSpeed=.9;ctl.minPolarAngle=.3;ctl.maxPolarAngle=2.0;
  const comp=new EffectComposer(r);const rp=new RenderPass(new THREE.Scene(),cam);comp.addPass(rp);const bloom=new UnrealBloomPass(new THREE.Vector2(512,320),.75,.45,.62);comp.addPass(bloom);const bokeh=new BokehPass(new THREE.Scene(),cam,{focus:6,aperture:.0016,maxblur:.006});comp.addPass(bokeh);comp.addPass(new OutputPass());
  Object.assign(G3,{r,cam,ctl,comp,rp,bloom,bokeh,host});let inUpd=false;G3.inUpd=()=>inUpd;G3.setUpd=v=>{inUpd=v};ctl.addEventListener("change",()=>{if(inUpd)return;if(!playing)renderGL(tNow);drawTags()});new ResizeObserver(sizeGL).observe($("stage"))}
function show3d(kind){initGL();G3.on=true;G3.kind=kind;$("stage").classList.add("d3");if(!G3.sc[kind])G3.sc[kind]=kind==="face"?buildFace(false):kind==="wrist"?buildFace(true):buildFinger();const S=G3.sc[kind];
  G3.rp.scene=S.s;G3.bokeh.scene=S.s;G3.bokeh.uniforms.aperture.value=kind==="finger"?.00012:.0016;G3.bokeh.uniforms.maxblur.value=kind==="finger"?.005:.006;G3.cam.near=kind==="finger"?.1:.01;G3.cam.position.copy(S.camPos);G3.ctl.target.copy(S.target);G3.ctl.minDistance=S.dist[0];G3.ctl.maxDistance=S.dist[1];G3.ctl.maxPolarAngle=kind==="finger"?2.2:1.45;G3.setUpd(true);G3.ctl.update();G3.setUpd(false);
  set3dLook(LOOK3D.plate);sizeGL()}
function sizeGL(){if(!G3.r)return;const st=$("stage"),w=st.clientWidth,h=Math.round(w*600/960);G3.r.setSize(w,h,false);G3.r.domElement.style.width="100%";G3.r.domElement.style.height="100%";G3.comp.setSize(w,h);G3.cam.aspect=w/h;G3.cam.updateProjectionMatrix();renderGL(tNow)}
const M4b=new THREE.Matrix4(),Qb=new THREE.Quaternion(),Zv=new THREE.Vector3(0,0,1),Sv=new THREE.Vector3(1,1,1);
function renderGL(t){if(!G3.r||!G3.on)return;const S=G3.sc[G3.kind];if(!S)return;const ts=t/1000,p=pulse(t);
  if(G3.kind!=="finger"){S.lanes.forEach((l,i)=>{const u=((l.ph+l.v*ts*(1+.35*p)/l.len)%1+1)%1;const pos=l.cu.getPointAt(u),tg=l.cu.getTangentAt(u);Qb.setFromUnitVectors(Zv,tg);M4b.compose(pos,Qb,Sv);S.rbc.setMatrixAt(i,M4b)});S.mArt.emissiveIntensity=.25+.5*p;S.mCap.emissiveIntensity=.7+.6*p}
  else{const k=1+.18*Math.min(2,pf)*p;S.arts.forEach(a=>a.scale.set(k,k,1));S.mArt.emissiveIntensity=.3+.6*p;
    S.lanes.forEach((l,i)=>{const z=ZF-((l.ph*S.len+ts*6*(1+.4*p))%S.len);Qb.setFromUnitVectors(Zv,new THREE.Vector3(0,0,-1));M4b.compose(new THREE.Vector3(l.x*k,l.y,z),Qb,Sv);M4b.setPosition(l.x+(l.x>0?1:-1)*0,l.y,z);S.rbc.setMatrixAt(i,M4b)})}
  S.rbc.instanceMatrix.needsUpdate=true;
  let arrive=0;const per=G3.kind==="finger"?3.2:2.4;
  for(const b of S.list||[]){const u=((ts/per)+b.ph)%1,head=Math.min(1,u*1.35),tail=Math.max(0,head-.32);for(const m of b.ms){m.uniforms.head.value=head;m.uniforms.tail.value=tail}
    if(b.burst){const a=u*1.35-1;b.burst.material.opacity=a>0?Math.max(0,1-a*2.2):0;const sc=b.burst.userData.sz*(1+Math.max(0,a)*1.6);b.burst.scale.set(sc,sc,1)}
    else if(b.outcome==="back"){const a=u*1.35-1;if(a>0&&a<.3)arrive=Math.max(arrive,1-a/.3)}}
  S.camGlow.material.opacity=arrive*.9;
  if(S.dust)S.dust.rotation.y=ts*.02;G3.setUpd(true);G3.ctl.update();G3.setUpd(false);G3.bokeh.uniforms.focus.value=G3.cam.position.distanceTo(G3.ctl.target);G3.comp.render()}
function pr3(v){G3.cam.updateMatrixWorld();const p=v.clone().project(G3.cam);return [(p.x+1)/2*960,(1-p.y)/2*600]}
function pins3d(){if(!G3.r||!G3.on)return [];const S=G3.sc[G3.kind];
  if(G3.kind==="wrist"){const [HX,HY]=SC.box,fat=SC.fat[2];return [["led",...pr3(v3([WRIST.led[0],WRIST.led[1],.06])),"LED（緑 530・赤 650 nm）"],["pd",...pr3(v3([...WRIST.pd,.06])),"受光部（フォトダイオード）"],["epi",...pr3(v3([-HX+.2,-HY,-.04])),"表皮（メラニン）"],["pap",...pr3(v3(S.cap)),"乳頭層の毛細血管（赤血球）"],["ret",...pr3(v3(S.ret)),"網状層の細動脈・細静脈"],["fat",...pr3(v3([fat[0],-HY,fat[2]+.1])),"皮下脂肪"]]}
  if(G3.kind==="face"){const [HX,HY]=SC.box,fat=SC.fat[2];
    return [["light",...pr3(v3(FACE.light)),"照明（白色の LED）"],["cam",...pr3(v3(FACE.cam)),"カメラ（RGB センサー）"],["epi",...pr3(v3([-HX+.2,-HY,-.04])),"表皮（メラニン）"],["pap",...pr3(v3(S.cap)),"乳頭層の毛細血管（赤血球）"],
      ["ret",...pr3(v3(S.ret)),"網状層の細動脈・細静脈"],["fat",...pr3(v3([fat[0],-HY,fat[2]+.1])),"皮下脂肪"]]}
  const R=FG.R,[bx,bz,br]=FG.bone,a=FG.arteries[1];
  return [["led",...pr3(new THREE.Vector3(-1,R+.6,0)),"LED（赤 660・赤外 940 nm）"],["epi",...pr3(new THREE.Vector3(-R*.7,R*.7,ZF)),"表皮"],["derm",...pr3(new THREE.Vector3(-(R-.9)*.97,-(R-.9)*.26,ZF)),"真皮（毛細血管）"],
    ["bone",...pr3(new THREE.Vector3(bx+br*.5,bz+br*.2,ZF)),"骨（末節骨）"],["art",...pr3(new THREE.Vector3(a[0],a[1],ZF)),"指の動脈（脈で太る）"],["sub",...pr3(new THREE.Vector3(R*.35,-R*.2,ZF)),"皮下組織"],["pd",...pr3(new THREE.Vector3(0,-R-.35,1.5)),"受光部（フォトダイオード）"]]}
function setFaceGain(){if(!G3.r||G3.kind==="finger")return;const S=G3.sc[G3.kind];const mi=G3.kind==="wrist"?melW:melI;const d=[0,.5,1][mi];S.lay.epi.uniforms.dark.value=d;S.lay.epi.uniforms.a.value=.30+.25*d;S.mel.count=Math.round(SC.melanin.length*[.35,.7,1][mi]);rebuildBeams()}

// ---------- 図版用（白地）と映像用（暗い背景）の切り替え ----------
const LOOK3D={plate:false};
function set3dLook(plate){LOOK3D.plate=plate;if(!G3.r)return;
  for(const m of RIMS){const b=m.userData.base;m.uniforms.ec.value.set(plate?0x5a6472:0x8cbfff);m.uniforms.lift.value=plate?.12:0;m.uniforms.a.value=plate?Math.min(.6,b.a*1.6+.03):b.a;m.uniforms.rim.value=plate?b.rim*.8:b.rim}
  for(const k in G3.sc){const S=G3.sc[k];S.s.background.set(plate?0xffffff:0x020812);S.s.fog.color.set(plate?0xffffff:0x020812);if(S.dust)S.dust.visible=!plate}
  G3.bloom.enabled=!plate;G3.bokeh.enabled=!plate&&DOF.on;G3.r.toneMapping=plate?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;G3.r.toneMappingExposure=plate?1:.95;rebuildBeams();renderGL(tNow)}

// ---------- 3D の拡大縮小（ボタン）と被写界深度の切り替え ----------
const DOF={on:true};
function zoom3d(f){if(!G3.r)return;const t=G3.ctl.target,c=G3.cam.position;c.sub(t).multiplyScalar(f).add(t);G3.setUpd(true);G3.ctl.update();G3.setUpd(false);renderGL(tNow);drawTags()}
function reset3d(){if(!G3.r||!G3.kind)return;const S=G3.sc[G3.kind];G3.cam.position.copy(S.camPos);G3.ctl.target.copy(S.target);G3.setUpd(true);G3.ctl.update();G3.setUpd(false);renderGL(tNow);drawTags()}
