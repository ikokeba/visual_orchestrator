// 使い方: node render.mjs out.png az el [zoom W H DPR tx ty]
import { createRequire } from "node:module"; import { readFile, writeFileSync } from "node:fs"; import { join } from "node:path"; import http from "node:http";
const require = createRequire("/opt/node-tools/x.js"), { chromium } = require("playwright");
const [out, az, el, zoom = "1", W = "2000", H = "1200", DPR = "2", tx = "0", ty = "0"] = process.argv.slice(2);
const root = "/tmp/b14/site2";
const srv = http.createServer((q, r) => readFile(join(root, decodeURIComponent(q.url.split("?")[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": q.url.endsWith(".html") ? "text/html; charset=utf-8" : /\.m?js$/.test(q.url.split("?")[0]) ? "text/javascript" : "application/octet-stream" }); r.end(d); }));
await new Promise(r => srv.listen(0, r));
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +DPR });
p.on("pageerror", e => console.log("ERR", e.message));
await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
await p.goto(`http://localhost:${srv.address().port}/index.html`);
await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
await p.addStyleTag({content:'.bb{max-width:none!important;padding:0!important}.main{display:block!important}.stagewrap{aspect-ratio:auto!important;width:100vw!important;height:100vh!important;min-height:0!important;border-radius:0!important}'});await p.waitForTimeout(500);
const FOCUS = ["cuneus","lingual_gyrus_medial_occipitotemporal_gyrus","occipital_pole","dorsal_lateral_geniculate_nucleus","optic_radiation","optic_tract","VH_M_optic_chiasm"];
const V1 = ["cuneus","lingual_gyrus_medial_occipitotemporal_gyrus","occipital_pole"];
const res = await p.evaluate(async ({ az, el, zoom, FOCUS, V1, tx, ty }) => {
  const T = window.__THREE, B = window.__brain, sc = B.scene, cam = B.cam, R = B.R;
  const regs = {}; JSON.parse(document.getElementById("cfg").textContent).meta.regions.forEach(r => regs[r.id] = r);
  await window.__illust({ style: "glass", focus: FOCUS, view: { az, el, zoom, target: [0, 0, ty] } });
  const OUTER = ["frontal","parietal","temporal","occipital","insula","cerebellum","pons","medulla"];
  B.meshes.forEach(m => {
    const id = m.userData.id, g = regs[id].group, foc = FOCUS.includes(id), v1 = V1.includes(id);
    if (foc) {
      const col = v1 ? 0xf2a50a : 0xe0500c;
      m.material = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: v1 ? 0.45 : 0.55, roughness: 0.5, side: T.DoubleSide, transparent: true, opacity: v1 ? 0.78 : 1, depthWrite: false, depthTest: false });
      m.visible = true; m.renderOrder = v1 ? 4 : 6;
      if (m.userData.out) m.userData.out.visible = false;
    } else if (OUTER.includes(g)) {
      m.material = new T.MeshPhysicalMaterial({ color: 0xcfd9e8, roughness: 0.6, transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide });
      m.visible = true; m.renderOrder = 1;
    } else m.visible = false;
  });
  // 目・視神経（自作の簡単な部品）
  const grp = new T.Group(); sc.add(grp);
  const P = (x, y, z) => new T.Vector3(x, y, z);
  const eyes = {};
  for (const s of [1, -1]) {
    const c = P(s * 30, -26, 93), r = 12;
    const ball = new T.Mesh(new T.SphereGeometry(r, 48, 32), new T.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.12 })); ball.position.copy(c);
    const iris = new T.Mesh(new T.SphereGeometry(6.2, 32, 24), new T.MeshStandardMaterial({ color: 0x2f6aa8, roughness: 0.4 })); iris.position.set(c.x, c.y, c.z + r - 2.6);
    const pup = new T.Mesh(new T.SphereGeometry(3.0, 24, 16), new T.MeshBasicMaterial({ color: 0x0b1018 })); pup.position.set(c.x, c.y, c.z + r + 0.2);
    grp.add(ball, iris, pup); eyes[s] = c;
    const curve = new T.CatmullRomCurve3([P(s * 28, -25, 93 - r + 1), P(s * 22, -22, 74), P(s * 11, -18, 50), P(s * 2, -15, 33)]);
    const tube = new T.Mesh(new T.TubeGeometry(curve, 40, 2.1, 14, false), new T.MeshStandardMaterial({ color: 0xe0500c, emissive: 0xe0500c, emissiveIntensity: 0.55, roughness: 0.5, transparent: true, depthTest: false, depthWrite: false })); tube.renderOrder = 6; grp.add(tube);
  }
  for (const sg of ["L", "R"]) {
    const bbOf = (id) => { const bb = new T.Box3(); B.meshes.filter(m => m.userData.id === id && m.userData.side === sg).forEach(m => bb.expandByObject(m)); return bb; };
    const a = bbOf("dorsal_lateral_geniculate_nucleus").getCenter(new T.Vector3()), z = bbOf("occipital_pole").getCenter(new T.Vector3()), q = bbOf("cuneus").getCenter(new T.Vector3());
    const sx = sg === "L" ? 1 : -1, e = new T.Vector3(q.x * 0.6 + z.x * 0.4, (q.y + z.y) / 2, -52);
    const cur = new T.CatmullRomCurve3([a, new T.Vector3(a.x + sx * 6, a.y + 1, a.z - 14), new T.Vector3(a.x + sx * 9, a.y + 1, -30), e]);
    const fib = new T.Mesh(new T.TubeGeometry(cur, 40, 1.15, 10, false), new T.MeshStandardMaterial({ color: 0xe8610f, emissive: 0xe8610f, emissiveIntensity: 0.55, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false })); fib.renderOrder = 5; grp.add(fib);
  }
  R.setClearColor(0x000000, 0);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  // 点の位置
  const rect = R.domElement.getBoundingClientRect();
  const proj = v => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * rect.width, (1 - q.y) / 2 * rect.height]; };
  const cen = id => { const bb = new T.Box3(); B.meshes.filter(m => m.userData.id === id).forEach(m => bb.expandByObject(m)); return bb.getCenter(new T.Vector3()); };
  const side = (id, sgn) => { const bb = new T.Box3(); B.meshes.filter(m => m.userData.id === id && m.userData.side === (sgn > 0 ? "L" : "R")).forEach(m => bb.expandByObject(m)); return bb.getCenter(new T.Vector3()); };
  const allBox = new T.Box3(); B.meshes.filter(m => V1.includes(m.userData.id)).forEach(m => allBox.expandByObject(m)); const v1Mid = proj(allBox.getCenter(new T.Vector3()));
  const camPos = cam.position.clone(); const near = camPos.x >= 0 ? 1 : -1;
  const pts = { eye: proj(eyes[near]), eyeFar: proj(eyes[-near]), chiasm: proj(cen("VH_M_optic_chiasm")), tract: proj(side("optic_tract", near)), lgn: proj(side("dorsal_lateral_geniculate_nucleus", near)), radiation: proj(side("optic_radiation", near)), v1: proj(side("cuneus", near)), v1Mid, pole: proj(side("occipital_pole", near)), lingual: proj(side("lingual_gyrus_medial_occipitotemporal_gyrus", near)) };
  // 取り込み（canvas に 2D の描き込みを重ねる）
  const k = R.domElement.width / rect.width;
  const cv = document.createElement("canvas"); cv.width = R.domElement.width; cv.height = R.domElement.height; const g = cv.getContext("2d");
  g.drawImage(R.domElement, 0, 0);
  const ang = 32 * Math.PI / 180; // 縦から時計回りに傾けた棒
  const bar = (cx, cy, len, th, col) => { g.save(); g.translate(cx * k, cy * k); g.rotate(ang); g.lineCap = "round"; g.strokeStyle = col; g.lineWidth = th * k; g.beginPath(); g.moveTo(0, -len / 2 * k); g.lineTo(0, len / 2 * k); g.stroke(); g.restore(); };
  const em = [(pts.eye[0] + pts.eyeFar[0]) / 2, (pts.eye[1] + pts.eyeFar[1]) / 2];
  const u = +zoom, S = 200 * u, pc = [em[0] - 290 * u, em[1]];
  // 刺激の枠
  g.save(); g.fillStyle = "#ffffff"; g.strokeStyle = "#5b6370"; g.lineWidth = 3.5 * u * k; g.beginPath(); g.roundRect((pc[0] - S / 2) * k, (pc[1] - S / 2) * k, S * k, S * k, 18 * u * k); g.fill(); g.stroke(); g.restore();
  bar(pc[0], pc[1], 150 * u, 17 * u, "#18212d");
  // 刺激から両目へ（矢印）
  const arrow = (x0, y0, x1, y1) => { g.save(); g.strokeStyle = "#5b6370"; g.fillStyle = "#5b6370"; g.lineWidth = 3 * u * k; g.setLineDash([12 * u * k, 8 * u * k]); g.beginPath(); g.moveTo(x0 * k, y0 * k); g.lineTo(x1 * k, y1 * k); g.stroke(); g.setLineDash([]); const a = Math.atan2(y1 - y0, x1 - x0), h = 18 * u; g.beginPath(); g.moveTo(x1 * k, y1 * k); g.lineTo((x1 - h * Math.cos(a - 0.4)) * k, (y1 - h * Math.sin(a - 0.4)) * k); g.lineTo((x1 - h * Math.cos(a + 0.4)) * k, (y1 - h * Math.sin(a + 0.4)) * k); g.closePath(); g.fill(); g.restore(); };
  for (const e of [pts.eye, pts.eyeFar]) arrow(pc[0] + S / 2 + 10 * u, pc[1] + (e[1] - em[1]) * 0.5, e[0] - 52 * u, e[1]);
  // 視覚野に重ねた同じ傾きの線
  const vc = pts.v1Mid;
  g.save(); g.fillStyle = "rgba(255,255,255,0.9)"; g.strokeStyle = "#c8571b"; g.lineWidth = 3.5 * u * k; g.beginPath(); g.arc(vc[0] * k, vc[1] * k, 50 * u * k, 0, 7); g.fill(); g.stroke(); g.restore();
  bar(vc[0], vc[1], 66 * u, 8.5 * u, "#18212d");
  pts.stim = pc; pts.badge = vc;
  return { pts, k, w: rect.width, h: rect.height, url: cv.toDataURL("image/png") };
}, { az: +az, el: +el, zoom: +zoom, FOCUS, V1, tx: +tx, ty: +ty });
writeFileSync(out, Buffer.from(res.url.split(",")[1], "base64"));
writeFileSync(out.replace(/\.png$/, ".pts.json"), JSON.stringify({ pts: res.pts, k: res.k, w: res.w, h: res.h }, null, 1));
console.log(JSON.stringify(res.pts));
await b.close(); srv.close();
