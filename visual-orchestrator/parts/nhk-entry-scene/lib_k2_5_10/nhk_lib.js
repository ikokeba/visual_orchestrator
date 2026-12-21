// NHK 風の入口の絵の共通部品（k2・k5・k10 用）。three@0.160.0。ブルームは v4 の 0.85 → 0.42（約半分）、しきい値を上げて白飛びを防ぐ。
import * as THREE from "three";
import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js";
import {RenderPass} from "three/addons/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/addons/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "three/addons/postprocessing/OutputPass.js";
export {THREE};
export const ADD = THREE.AdditiveBlending;
export const Q = new URLSearchParams(location.search);
export const NARROW = Q.get("n") === "1";
export const SIZE = NARROW ? {W: 600, H: 1060} : {W: 1400, H: 800};

export function stage({bloom = 0.25, bg = 0x01040a, fov = 31, thr = 0.24} = {}) {
  const {W, H} = SIZE, st = document.querySelector("#stage");
  st.style.width = W + "px"; st.style.height = H + "px";
  const R = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
  R.setPixelRatio(+(Q.get("dpr") || 2)); R.setSize(W, H, false); R.outputColorSpace = THREE.SRGBColorSpace;
  st.prepend(R.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.05, 80);
  const comp = new EffectComposer(R); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, cam));
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), Math.min(.3, +(Q.get("bloom") || bloom)), 0.45, thr));
  comp.addPass(new OutputPass());
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x101a2a, 0.9));
  return {R, scene, cam, comp, W, H};
}
export const b64 = t => { const s = atob(t.trim()), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };

/* 縁だけ光る X 線風の材質（縁ほど明るい）。 */
export function fresMat(c, {base = 0.02, gain = 0.45, pw = 2.6, alpha = null} = {}) {
  return new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: alpha == null ? ADD : THREE.NormalBlending, side: THREE.DoubleSide,
    uniforms: {c: {value: new THREE.Color(c)}, b: {value: base}, g: {value: gain}, p: {value: pw}, a: {value: alpha ?? 1}},
    vertexShader: "varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "uniform vec3 c;uniform float b;uniform float g;uniform float p;uniform float a;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),p);gl_FragColor=vec4(c*(b+f*g),a<1.?(b+f*g):1.);}"});
}
export const lineMat = (c, op) => new THREE.LineBasicMaterial({color: c, transparent: true, opacity: op, blending: ADD, depthWrite: false});
/* props3d などの本物の部品を X 線風にする：面を縁だけ光る材質に、輪郭線を足す。発光する画面（map あり）は触らない。 */
export function xray(root, {color = 0x4fb4ff, gain = 0.42, edge = 0.4, edgeColor = 0x55b7ff, ang = 28, skip = () => false} = {}) {
  const ms = []; root.traverse(m => { if (m.isMesh) ms.push(m); });
  for (const m of ms) {
    if (skip(m)) continue; if (m.material && m.material.map) continue;
    const mm = m.material, dark = mm && mm.color && (mm.color.r + mm.color.g + mm.color.b) < 0.5;
    m.material = fresMat(color, {base: 0.012, gain: dark ? gain * 0.45 : gain});
    if (m.geometry.attributes.position.count > 8) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, ang), lineMat(edgeColor, dark ? edge * 0.3 : edge)));
    else m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, ang), lineMat(edgeColor, edge)));
  }
}
export function glow(c, size, op = 1) {
  const k = document.createElement("canvas"); k.width = k.height = 128; const x = k.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  const cc = new THREE.Color(c), s = `${cc.r * 255 | 0},${cc.g * 255 | 0},${cc.b * 255 | 0}`;
  g.addColorStop(0, `rgba(${s},${op})`); g.addColorStop(0.35, `rgba(${s},${op * 0.35})`); g.addColorStop(1, `rgba(${s},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(k), blending: ADD, depthWrite: false, transparent: true})); sp.scale.set(size, size, 1); return sp;
}
/* 光の粒（Points）。items: [{p:Vector3, c:hex, s:size(px at dpr1), a:alpha}] */
export function dots(items, px = 2) {
  const pos = [], col = [], siz = [], al = [];
  for (const it of items) { pos.push(it.p.x, it.p.y, it.p.z); const c = new THREE.Color(it.c); col.push(c.r, c.g, c.b); siz.push(it.s); al.push(it.a ?? 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("size", new THREE.Float32BufferAttribute(siz, 1)); g.setAttribute("alpha", new THREE.Float32BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: ADD, uniforms: {px: {value: px}},
    vertexShader: "attribute float size;attribute float alpha;attribute vec3 color;varying vec3 vc;varying float va;uniform float px;void main(){vc=color;va=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*px;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "varying vec3 vc;varying float va;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);a*=a;gl_FragColor=vec4(vc*a*va*1.5,1.);}"});
  return new THREE.Points(g, m);
}
/* 曲線に沿って、尾を引く光の粒の列。n 個の粒、各粒に尾 tail 個。 */
export function streamDots(curve, {n = 10, tail = 6, c = 0x8fe0ff, s = 6, t0 = 0, span = 1, phase = 0.5, gap = 0.012} = {}) {
  const it = [];
  for (let j = 0; j < n; j++) { const t = t0 + span * (j + phase) / n; for (let q = 0; q < tail; q++) { const tt = t - q * gap; if (tt < t0 || tt > 1) continue; const f = 1 - q / tail; it.push({p: curve.getPoint(tt), c, s: s * (0.45 + 0.55 * f), a: 0.2 + 0.8 * f}); } }
  return dots(it, +(Q.get("dpr") || 2));
}
/* 光の管（粒が流れて見える帯） */
export function flowTube(curve, c, off = 0, r = 0.0085, rep = 7) {
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: ADD, uniforms: {col: {value: new THREE.Color(c)}, off: {value: off}, rep: {value: rep}},
    vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "varying vec2 vUv;uniform vec3 col;uniform float off;uniform float rep;void main(){float ph=fract(vUv.x*rep-off);float d=smoothstep(0.0,0.1,ph)*smoothstep(0.34,0.1,ph);gl_FragColor=vec4(col*(0.2+1.5*d),0.3+0.6*d);}"});
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 160, r, 8, false), m);
}
/* キャンバスに描いた板（心電図・波形など） */
export function canvasPlane(w, h, pxW, draw, {frame = 0x5aaaff} = {}) {
  const cv = document.createElement("canvas"); cv.width = pxW; cv.height = Math.round(pxW * h / w); const c = cv.getContext("2d");
  c.fillStyle = "rgba(4,16,36,.72)"; c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = "rgba(90,170,255,.9)"; c.lineWidth = 5; c.strokeRect(3, 3, cv.width - 6, cv.height - 6);
  c.strokeStyle = "rgba(80,140,220,.14)"; c.lineWidth = 1.5; const gx = 20, gy = Math.round(20 * h / w);
  for (let i = 1; i < gx; i++) { c.beginPath(); c.moveTo(i * cv.width / gx, 0); c.lineTo(i * cv.width / gx, cv.height); c.stroke(); }
  for (let j = 1; j < gy; j++) { c.beginPath(); c.moveTo(0, j * cv.height / gy); c.lineTo(cv.width, j * cv.height / gy); c.stroke(); }
  draw(c, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, depthWrite: false}));
}
/* 名札：細い引き出し線＋小さな文字（14px 以上）。*/
export function labeler(cam) {
  const {W, H} = SIZE, ov = document.querySelector("#ov"); ov.innerHTML = "<svg></svg>"; const svg = ov.firstChild; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const proj = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const ns = svg.namespaceURI;
  const label = (txt, sub, pt, lx, ly, col, anchor = "r", o = {}) => {
    const d = document.createElement("div"); d.className = "lb"; d.style.setProperty("--c", col); d.innerHTML = `<b>${txt}</b>${sub ? `<small>${sub}</small>` : ""}`;
    ov.append(d); d.style.left = lx + "px"; d.style.top = ly + "px"; if (o.w) d.style.whiteSpace = "normal", d.style.width = o.w + "px";
    const w = d.offsetWidth, h = d.offsetHeight, x0 = Array.isArray(pt) ? pt[0] : proj(pt)[0], y0 = Array.isArray(pt) ? pt[1] : proj(pt)[1];
    const ex = anchor === "r" ? lx + w : anchor === "l" ? lx : lx + w / 2, ey = o.top ? ly : ly + h;
    const l = document.createElementNS(ns, "path"); l.setAttribute("d", `M${ex} ${ey} L${x0} ${y0}`); l.setAttribute("stroke", "rgba(170,210,255,.8)"); l.setAttribute("stroke-width", "1.2"); l.setAttribute("fill", "none"); svg.append(l);
    const k = document.createElementNS(ns, "circle"); k.setAttribute("cx", x0); k.setAttribute("cy", y0); k.setAttribute("r", 4); k.setAttribute("fill", col); svg.append(k);
  };
  return {proj, label, svg, ov};
}
export const done = comp => { comp.render(); window.__ready = true; };
