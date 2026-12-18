#!/usr/bin/env node
/* reach_grip_check.mjs — 人の手を物に届かせる reach（anatomy-bio/scripts/biobody.js）の握る形の検査。リポジトリの外の道具（スキルの zip には入らない）。
 *   node tools/reach_grip_check.mjs [定義の JSON …] --three=<three@0.160 の node_modules があるフォルダ>
 * 既定は kit/scene3d/examples/cabin_dms.json と parts/dms-cabin-3d/cabin.json。ブラウザなしで組み、手ごとに次を確かめる：
 *   1. 目標に届く（miss 0 mm）  2. 手のひらが palm の向き（指を伸ばして測り、ずれ 15 度以内）  3. 指が付け根で手のひらの側へ 60 度以上曲がる
 *   4. 握る物の芯から手のひらまでの長さが gap に近い。5. ハンドルのように center の点がある物は、指が縁（太さ 1.7 cm）に入り込まない。あわせて、reach の無い k1 と person_watch で、体の形が骨の付け直しの前と変わらない（0.5 mm 以内）。 */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const TD = process.argv.find(a => a.startsWith("--three="))?.slice(8); if (!TD) { console.error("--three=<three@0.160 を npm で入れたフォルダ> を渡す"); process.exit(2); }
const imp = p => import(pathToFileURL(path.join(TD, "node_modules", "three", p)).href);
const THREE = await imp("build/three.module.js"), { GLTFLoader } = await imp("examples/jsm/loaders/GLTFLoader.js"), SkeletonUtils = await imp("examples/jsm/utils/SkeletonUtils.js");
const ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: () => ctx2d, width: 0, height: 0, style: {} }), createElementNS: () => ({ style: {} }) }; globalThis.self = globalThis;
const m = { exports: {} }; new Function("module", fs.readFileSync(path.join(ROOT, "visual-orchestrator/kit/props3d/props3d.js"), "utf8"))(m);
const P3 = m.exports.createProps3D(THREE, { unit: "mm" }), META = JSON.parse(fs.readFileSync(path.join(ROOT, "anatomy-bio/assets/scene_meta.json"), "utf8"));
const createBioBody = new Function(fs.readFileSync(path.join(ROOT, "anatomy-bio/scripts/biobody.js"), "utf8") + ";return createBioBody;")();
const load = async () => { const b = fs.readFileSync(path.join(ROOT, "anatomy-bio/assets/body.glb")); return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ""); };
const skinPts = g => { g.updateWorldMatrix(true, true); let sk; g.traverse(o => { if (o.isSkinnedMesh && o.name === "skin") sk = o; }); const p = sk.geometry.attributes.position, v = new THREE.Vector3(), out = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); sk.applyBoneTransform(i, v); v.applyMatrix4(sk.matrixWorld); out.push(v.clone()); } return out; };
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? "  OK  " : "  NG  ") + s); };
const build = async (def, raw) => { const gl = await load(); if (raw) gl.scene.getObjectByName = gl.scene.getObjectByName; const BIO = createBioBody(THREE, { gltf: gl, meta: META, SkeletonUtils }), by = {};
  const resolve = n => { if (Array.isArray(n)) return P3.V(n); const [id, part] = String(n).split("."), g = by[id]; if (part && g.userData[part]) return g.localToWorld(g.userData[part].clone()); return g.getWorldPosition(new THREE.Vector3()); };
  const ctx = { person: p => BIO.person(p), resolve };
  for (const d0 of def.props) { if (d0.kind === "camera" || d0.kind === "arrow") continue; const d = { ...d0 }; delete d.label_ja;
    if (d.at) { const v = resolve(d.at), o = d.offset || [0, 0, 0]; d.pos = [v.x * 1000 + o[0], v.y * 1000 + o[1], v.z * 1000 + o[2]]; } const g = P3.build(d, ctx); g.updateWorldMatrix(true, true); by[d.id] = g; }
  return { by, resolve }; };
const files = process.argv.slice(2).filter(a => !a.startsWith("--")); if (!files.length) files.push("visual-orchestrator/kit/scene3d/examples/cabin_dms.json", "visual-orchestrator/parts/dms-cabin-3d/cabin.json");
for (const f of files) { const def = JSON.parse(fs.readFileSync(path.resolve(ROOT, f), "utf8")); console.log(f); const { by, resolve } = await build(def);
  for (const d of def.props) { if (d.kind !== "person" || !d.reach) continue; const g = by[d.id];
    let rim = null; for (const [s, v] of Object.entries(d.reach)) { const o = typeof v === "object" && !Array.isArray(v) ? v : { at: v }, tw = resolve(o.at), [oid, opt] = typeof o.at === "string" ? o.at.split(".") : [];
      const dir = k => { const w = o[k] != null ? o[k] : (oid && by[oid] && by[oid].userData[opt + "_" + k] ? o.at + "_" + k : null); return w == null ? null : Array.isArray(w) ? new THREE.Vector3(...w) : resolve(w).sub(tw); };
      const op = { ...o }, palm = dir("palm"), hand = dir("hand"); if (palm) op.palm = palm; if (hand) op.hand = hand;
      const far0 = palm ? g.userData.reach(s, tw, { ...op, grip: 0 }) : 0; g.updateWorldMatrix(true, true); const flat = palm ? skinPts(g) : null;   /* 手のひらの向きは指を伸ばして測る */
      const far = g.userData.reach(s, tw, op); g.updateWorldMatrix(true, true); const B = n => { let b; g.traverse(x => { if (x.isBone && x.name === n) b = x; }); return b; };
      const P = b => b.getWorldPosition(new THREE.Vector3()), h = P(B("hand" + s)), f = P(B("finger" + s)), tip = g.localToWorld(g.userData["tip" + s].clone());
      say(far < 0.002, `${d.id} ${s}：目標に届く（${Math.round(far * 1000)} mm）`);
      if (!palm) continue; const pd = palm.clone().normalize(), ax = f.clone().sub(h).normalize();
      const pts = flat.filter(p => { const q = p.clone().sub(h), al = q.dot(ax); return al > 0.01 && al < 0.085 && q.clone().addScaledVector(ax, -al).length() < 0.06; });
      const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (const p of pts) { const q = p.clone().sub(c).toArray(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += q[i] * q[j]; }
      let n = new THREE.Vector3(1, 1, 1); const inv = new THREE.Matrix3().set(...C.flat()).invert(); for (let i = 0; i < 60; i++) n.applyMatrix3(inv).normalize();   /* 手のひらの面の法線（いちばん薄い向き） */
      const ang = Math.acos(Math.min(1, Math.abs(n.dot(pd)))) * 180 / Math.PI, f2 = P(B("finger2" + s)), fd = f2.clone().sub(f), curl = Math.atan2(fd.dot(pd), fd.dot(ax)) * 180 / Math.PI;
      say(ang < 15 && far0 < 0.002, `${d.id} ${s}：手のひらの面が palm の向き（ずれ ${ang.toFixed(0)} 度）`);
      say(curl > 60, `${d.id} ${s}：指が付け根で手のひらの側へ曲がる（${curl.toFixed(0)} 度）`);
      const gap = op.gap ?? 0.05, pc = c.clone().sub(tw).dot(pd); say(Math.abs(-pc - gap) < 0.025, `${d.id} ${s}：芯から手のひらの中ほどまで ${(-pc * 100).toFixed(1)} cm（gap ${gap * 100} cm）`);
      if (oid && by[oid] && by[oid].userData["center"]) rim = { c: resolve(oid + ".center"), n: pd, R: tw.distanceTo(resolve(oid + ".center")), id: oid }; }
    if (rim) { g.updateWorldMatrix(true, true); let inn = 0, mn = 9; for (const p of skinPts(g)) { const v = p.clone().sub(rim.c), hh = v.dot(rim.n), rr = v.addScaledVector(rim.n, -hh).length(), dd = Math.hypot(rr - rim.R, hh); mn = Math.min(mn, dd); if (dd < 0.017) inn++; }
      say(inn <= 20, `${d.id}：指が ${rim.id} の縁に入り込まない（縁の太さの内側の点 ${inn} 個、芯からいちばん近い所 ${(mn * 1000).toFixed(0)} mm）`); } } }
/* reach の無い場面は、骨の付け直しで形が変わらない（付け直しを外した biobody と比べる） */
const plain = fs.readFileSync(path.join(ROOT, "anatomy-bio/scripts/biobody.js"), "utf8").replace(/const FING = \{\}; \{[\s\S]*?\n  const JB/, "const FING = {};\n  const JB");
for (const f of ["visual-orchestrator/kit/scene3d/examples/person_watch.json", "visual-orchestrator/kit/corefig/examples/k1/scene.json"]) { const def = JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
  const pers = async src => { const gl = await load(), BIO = new Function(src + ";return createBioBody;")()(THREE, { gltf: gl, meta: META, SkeletonUtils }), p = def.props.find(x => x.kind === "person"); return skinPts(BIO.person({ ...p })); };
  const a = await pers(fs.readFileSync(path.join(ROOT, "anatomy-bio/scripts/biobody.js"), "utf8")), b = await pers(plain); let mx = 0; a.forEach((p, i) => { mx = Math.max(mx, p.distanceTo(b[i])); });
  say(plain.includes("const FING = {};\n  const JB") && mx < 0.0005, `${path.basename(f)}：reach の無い体の形は元のまま（いちばん大きいずれ ${(mx * 1000).toFixed(2)} mm）`); }
console.log(bad ? `問題：${bad} 件` : "問題：0 件"); process.exit(bad ? 1 : 0);
