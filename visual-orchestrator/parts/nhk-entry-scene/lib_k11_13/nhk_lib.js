// NHK 風の絵の共通部品（K11・K12・K13 用）。three.js 0.160（MIT）。部品庫 k9 の nhk_inject.js と bodybrain-syncope の考え方
// （縁だけ光る X 線の材質＋輪郭線＋光の粒＋弱いブルーム）を一般化した自作。
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
export { THREE };
const ADD = THREE.AdditiveBlending;

export function makeStage(o) {
  const { W, H, dpr, bloom = 0.24, bg = 0x03070f, fov = 30 } = o;
  const stage = document.getElementById("stage");
  stage.style.cssText = `position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#02060f;font-family:'Noto Sans CJK JP','Noto Sans JP',sans-serif`;
  const cv = document.createElement("canvas"); stage.appendChild(cv);
  cv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(dpr); R.setSize(W, H, false);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.05, 200);
  const az = (o.az ?? -25) * Math.PI / 180, el = (o.el ?? 20) * Math.PI / 180, tg = new THREE.Vector3(...(o.target || [0, 0, 0])), d = o.dist || 10;
  cam.position.set(tg.x + d * Math.cos(el) * Math.sin(az), tg.y + d * Math.sin(el), tg.z + d * Math.cos(el) * Math.cos(az)); cam.lookAt(tg); cam.updateMatrixWorld();
  const comp = new EffectComposer(R); comp.setPixelRatio(dpr); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), Math.min(0.3, bloom), 0.45, 0.34)); comp.addPass(new OutputPass());
  // 周辺を落とす暗幕（ビネット）
  const vg = document.createElement("div"); vg.style.cssText = "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,0) 52%,rgba(0,0,0,.55) 100%)";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("width", W); svg.setAttribute("height", H); svg.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
  return { stage, R, scene, cam, comp, W, H, dpr, vg, svg, render() { comp.render(); } , finishOverlay() { stage.appendChild(vg); stage.appendChild(svg); } };
}

export const lineMat = (c, op = 1) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: op, blending: ADD, depthWrite: false });
export function rimMat(c, base = 0.02, gain = 0.9, pw = 2.2) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, b: { value: base }, g: { value: gain }, p: { value: pw } },
    vertexShader: "varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "uniform vec3 c;uniform float b;uniform float g;uniform float p;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),p);gl_FragColor=vec4(c*(b+f*g),1.);}" });
}
export function solid(c, k = 1) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), blending: ADD, transparent: true, depthWrite: false }); }

// 小道具（props3d の group）を X 線風に：縁だけ光る膜＋輪郭線。style = {c, e, k, eo}。暗い材質は弱く、発光材質は塗りつぶしの光にする。
export function xray(root, st = {}) {
  const c0 = st.c ?? 0x4fb4ff, e0 = st.e ?? 0x66c0ff, k = st.k ?? 1, eo = st.eo ?? 0.4, adds = [];
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || o.userData.__x) return; o.userData.__x = 1;
    const old = Array.isArray(o.material) ? o.material[0] : o.material; o.castShadow = false;
    const col = old && old.color ? old.color : new THREE.Color(1, 1, 1), lum = col.r * 0.3 + col.g * 0.6 + col.b * 0.1;
    const em = old && old.emissive && (old.emissive.r + old.emissive.g + old.emissive.b) > 0.3 && (old.emissiveIntensity ?? 1) > 0.2;
    const trans = old && old.transparent && old.opacity < 0.9;
    if (old && old.map && old.isMeshBasicMaterial) { o.material = new THREE.MeshBasicMaterial({ map: old.map, color: 0x7fb0e0, toneMapped: false, transparent: true, opacity: 0.85 }); return; }
    if (em && !st.noEmit) { o.material = solid(st.emit ?? old.emissive.getHex(), 0.8 * k); return; }
    const dark = lum < 0.2;
    o.material = rimMat(st.cOf ? st.cOf(o, lum) : c0, 0.012 * k, (trans ? 0.5 : dark ? 0.28 : 0.62) * k * 1.4, 2.4);
    o.renderOrder = 2;
    if (eo > 0 && o.geometry.attributes.position.count < 30000) {
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), lineMat(st.eOf ? st.eOf(o, lum) : e0, dark ? eo * 0.35 : trans ? eo * 0.7 : eo));
      l.renderOrder = 4; o.add(l);
    }
  });
  return root;
}

// 発光の点（スプライト）
export function glow(c, size, op = 1) {
  const k = document.createElement("canvas"); k.width = k.height = 128; const x = k.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  const cc = new THREE.Color(c), s = `${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0}`;
  g.addColorStop(0, `rgba(${s},${op})`); g.addColorStop(0.25, `rgba(${s},${op * 0.4})`); g.addColorStop(1, `rgba(${s},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(k), blending: ADD, depthWrite: false, transparent: true })); sp.scale.set(size, size, 1); return sp;
}

// 光の粒：pts = [{p:Vector3, size, color:[r,g,b], a}]。先頭が明るく尾を引く並びは呼ぶ側で作る
export function pointCloud(pts, dpr, gain = 1.4) {
  const pos = [], col = [], siz = [], al = [];
  pts.forEach(q => { pos.push(q.p.x, q.p.y, q.p.z); col.push(...q.color); siz.push(q.size); al.push(q.a ?? 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("size", new THREE.Float32BufferAttribute(siz, 1)); g.setAttribute("alpha", new THREE.Float32BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: ADD, uniforms: { px: { value: dpr }, gain: { value: gain } },
    vertexShader: "attribute float size;attribute float alpha;attribute vec3 color;varying vec3 vc;varying float va;uniform float px;void main(){vc=color;va=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*px;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "varying vec3 vc;varying float va;uniform float gain;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);a*=a;gl_FragColor=vec4(vc*a*va*gain,1.);}" });
  return new THREE.Points(g, m);
}
// 曲線に沿って流れる光の粒（頭が明るく、尾を引く）
export function streamBeads(curve, heads, tail, color, size = 8, dpr = 1, spacing = 0.016) {
  const out = []; const c = new THREE.Color(color);
  heads.forEach(h => { for (let q = 0; q < tail; q++) { const t = h - q * spacing; if (t < 0 || t > 1) continue; const f = 1 - q / tail;
    out.push({ p: curve.getPoint(t), size: (q === 0 ? size * 1.3 : size) * (0.45 + 0.55 * f), color: q === 0 ? [0.9, 0.97, 1] : [c.r * f, c.g * f, c.b * f], a: q === 0 ? 1 : 0.75 * f }); } });
  return out;
}
// 光る管（頂点ごとの色。曲線 pts、半径 r、色 fn(i/n)->[r,g,b]）
export function glowTube(pts, r, colFn, radial = 6) {
  const cu = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.3), n = Math.max(pts.length * 2, 64);
  const g = new THREE.TubeGeometry(cu, n, r, radial, false), pos = g.attributes.position, cols = [], seg = radial + 1;
  for (let i = 0; i < pos.count; i++) { const f = Math.floor(i / seg) / n, c = colFn(f); cols.push(c[0], c[1], c[2]); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: ADD, transparent: true, depthWrite: false }));
}
export function ring(rad, c, op = 0.9, rot = [0, 0, 0], seg = 96) {
  const pts = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(t) * rad, Math.sin(t) * rad, 0)); }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(c, op)); l.rotation.set(...rot); return l;
}
// 床の格子
export function floorGrid(W, D, y, step, c, op) {
  const pts = []; for (let x = -W / 2; x <= W / 2 + 1e-6; x += step) pts.push(x, y, -D / 2, x, y, D / 2); for (let z = -D / 2; z <= D / 2 + 1e-6; z += step) pts.push(-W / 2, y, z, W / 2, y, z);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); return new THREE.LineSegments(g, lineMat(c, op));
}

// ---- 名札・字幕（HTML と SVG の重ね） ----
export function makeLabeler(S) {
  const { stage, cam, W, H, svg } = S; const items = [];
  const scr = v => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  const ns = "http://www.w3.org/2000/svg";
  const mk = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; };
  return {
    scr, mk,
    // 引き出し線つきの名札。anchor: three の位置 or [x,y] の画素。dx,dy: 折れ点までのずらし。side: "r"|"l"
    label(anchor, dx, dy, t1, t2, color, side = "r", o = {}) {
      const [x, y] = Array.isArray(anchor) ? anchor : scr(anchor), X = x + dx, Y = y + dy;
      const t = document.createElement("div");
      t.style.cssText = `position:absolute;white-space:nowrap;color:#e6f1ff;line-height:1.35;text-shadow:0 0 6px #000,0 0 3px #000;${side === "r" ? "text-align:left" : "text-align:right"}`;
      t.innerHTML = `<b style="color:${color};font-size:${o.f1 || 18}px;font-weight:700">${t1}</b>${t2 ? `<br><span style="font-size:${o.f2 || 14.5}px;color:#b4cbe2">${t2}</span>` : ""}`;
      stage.appendChild(t); const w = t.offsetWidth, h = t.offsetHeight;
      const run = o.run ?? Math.min(w, 300);
      const x2 = X + (side === "r" ? run : -run);
      mk("polyline", { points: `${x},${y} ${X},${Y} ${x2},${Y}`, fill: "none", stroke: color, "stroke-width": 1.1, opacity: 0.9 });
      mk("circle", { cx: x, cy: y, r: 3.4, fill: "none", stroke: color, "stroke-width": 1.2 });
      t.style.top = (Y - h - 3) + "px";
      if (side === "r") t.style.left = (X + 3) + "px"; else t.style.right = (W - X + 3) + "px";
      return t;
    },
    // 下の字幕帯
    telop(html, o = {}) {
      const t = document.createElement("div");
      t.style.cssText = `position:absolute;left:0;right:0;bottom:0;padding:${o.pad || "30px 34px 22px"};background:linear-gradient(to top,rgba(1,4,10,.92),rgba(1,4,10,.6) 60%,rgba(1,4,10,0));color:#eaf3ff;text-shadow:0 0 6px #000`;
      t.innerHTML = html; stage.appendChild(t); return t;
    },
    title(html, o = {}) {
      const t = document.createElement("div");
      t.style.cssText = `position:absolute;left:${o.x ?? 34}px;top:${o.y ?? 26}px;right:${o.x ?? 34}px;color:#f2f8ff;font-weight:700;font-size:${o.f || 28}px;line-height:1.3;text-shadow:0 0 8px #000`;
      t.innerHTML = html; stage.appendChild(t); return t;
    },
    text(x, y, html, o = {}) {
      const t = document.createElement("div");
      t.style.cssText = `position:absolute;left:${x}px;top:${y}px;color:${o.color || "#cfe2f6"};font-size:${o.f || 15}px;line-height:1.35;white-space:nowrap;text-shadow:0 0 5px #000;${o.align === "c" ? "transform:translateX(-50%);text-align:center;" : ""}${o.style || ""}`;
      t.innerHTML = html; stage.appendChild(t); return t;
    },
  };
}

// props3d を読み込んで作る。メートルの大きさ、底面の中心を原点に。
export function makeProps(unit = "mm") { return window.createProps3D(THREE, { unit }); }
export function fitHeight(obj, hgt) { obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj), s = hgt / (b.max.y - b.min.y); obj.scale.multiplyScalar(s); obj.updateMatrixWorld(true); return obj; }
export function bounds(obj) { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj); }
