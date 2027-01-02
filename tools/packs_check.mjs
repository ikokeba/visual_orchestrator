#!/usr/bin/env node
/**
 * packs_check.mjs — 部品パック（kit/props3d/packs/）の部品を、画面なしで全部組み立てて確かめる（10 秒ほど）。
 *   npm install --no-save three@0.160.0
 *   node tools/packs_check.mjs
 * 1. 台帳（registry.json）の全部の部品が、例外を出さずに組める。頂点に NaN が無い
 * 2. 外形が台帳の size（配管・足・支えがはみ出す部品と、見本の大きさが違う部品は outer）と合う（許す差は 15 % か 40 mm の大きい方）。台帳の外形は平面図と配置の計画に使うので、ずれると絵と図が食い違う
 * 3. 置き方の約束：床・机に置く部品は底が 0、天井に付ける部品は下の面が 0、壁に付ける部品は背中が 0（はみ出しは 30 mm まで）
 * 4. ロボットの順運動学：3D の部品（JavaScript）と dataplots/calc_robot.py（Python）の手先の位置が 0.01 mm で一致する
 * 5. 部品の点（机の上・席・天井・カメラのレンズと向きなど）：3D の点と、平面図とカメラの計算（dataplots/calc_layout.py・calc_camera.py）の点が一致する（1.5 mm）
 * 見た目（色・質感）は確かめない。終了コード：0 合格／1 外れ／4 three が無い
 */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL, fileURLToPath } from "node:url"; import { spawnSync } from "node:child_process";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), P3D = path.join(ROOT, "visual-orchestrator/kit/props3d"), PK = path.join(P3D, "packs"), req = createRequire(path.join(process.cwd(), "x.js"));
let THREE; try { THREE = await import(pathToFileURL(path.join(path.dirname(req.resolve("three")), "three.module.js")).href); } catch (e) { console.warn("部品の検査を回せなかった（three が無い）"); process.exit(4); }
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === "createImageData" || k === "getImageData" ? (a, b, c, d) => ({ data: new Uint8ClampedArray((c || a) * (d || b) * 4) }) : k === "measureText" ? s => ({ width: String(s).length * 10 }) : /^create.*Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx, appendChild() {} }), createElementNS: () => ({ style: {} }) }; globalThis.window ??= globalThis;
const rd = (...p) => fs.readFileSync(path.join(...p), "utf8"), js = (...p) => JSON.parse(rd(...p)), reg = js(PK, "registry.json"), robots = {};
for (const f of fs.readdirSync(path.join(PK, "robots"))) robots[f.replace(".json", "")] = js(PK, "robots", f);
const packs = [...new Set(reg.parts.map(p => p.pack))], createProps3D = new Function(rd(P3D, "props3d.js").replace(/if \(typeof module.*$/m, "") + `\ncreateProps3D.lib=${JSON.stringify({ scales: js(PK, "scales.json"), robots, optics: Object.fromEntries(reg.parts.filter(r => r.optic).map(r => [r.kind, r.optic])) })};\n` + packs.map(n => rd(PK, n + ".js")).join("\n") + "\nreturn createProps3D;")();
const P3 = createProps3D(THREE, { unit: "mm" }), bad = []; let n = 0; const ok = (c, m) => { n++; if (!c) bad.push(m); }, MM = 1000;
for (const r of reg.parts) {
  let o; try { o = P3.build({ kind: r.kind, ...(r.def || {}) }); o = o.object || o.g || o; o.updateMatrixWorld(true); } catch (e) { ok(false, `${r.kind}：組めない（${e.message}）`); continue; }
  let nan = false; o.traverse(m => { const a = m.geometry?.getAttribute?.("position"); if (a) for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) { nan = true; break; } }); ok(!nan, `${r.kind}：頂点に数でない値がある`);
  const b = new THREE.Box3().setFromObject(o, true), s = b.getSize(new THREE.Vector3()).multiplyScalar(MM).toArray(), lo = b.min.clone().multiplyScalar(MM), hi = b.max.clone().multiplyScalar(MM);
  const want = r.outer || r.size; if (want.some(v => v > 0)) ok(want.every((v, i) => Math.abs(v - s[i]) <= Math.max(v * .15, 40)), `${r.kind}：外形 ${s.map(Math.round).join("×")} mm が台帳の ${want.join("×")} と違う`);
  if (!r.size.some(v => v > 0)) continue;
  if (r.mount === "floor" && r.plan !== "room" || r.mount === "desk") ok(Math.abs(lo.y) <= 30, `${r.kind}：底が床・机の面に無い（${lo.y.toFixed(0)} mm）`);
  if (r.mount === "ceiling") ok(lo.y >= -60 && lo.y <= 30, `${r.kind}：下の面が天井に無い（${lo.y.toFixed(0)} mm）`);
  if (r.mount === "ceiling_surface") ok(hi.y <= 30 && hi.y >= -30 && lo.y < 0, `${r.kind}：上の面が天井に無い（${hi.y.toFixed(0)} mm）`);
  if (r.mount === "wall") ok(Math.abs(lo.z) <= 30, `${r.kind}：背中が壁の面に無い（${lo.z.toFixed(0)} mm）`);
}
const J = [], rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
for (const [k, d] of Object.entries(robots)) for (let i = 0; i < 20; i++) J.push([k, d.joints.map(j => j.limit[0] + (j.limit[1] - j.limit[0]) * rnd())]);
const at = (kind, o, names) => ({ p: { kind, ...o }, names }), seats = (t, R, C) => t.flatMap(k => Array.from({ length: R * C }, (_, i) => `${k}_r${Math.floor(i / C) + 1}c${i % C + 1}`)), side = n => ["seat", "top"].flatMap(a => ["a", "b"].flatMap(k => Array.from({ length: n }, (_, i) => `${a}_${k}${i + 1}`)));
const PT = [...[...reg.parts, ...reg.base].filter(r => r.points).map(r => at(r.kind, r.def || {}, Object.keys(r.points))), at("desk_bench", { n: 3 }, side(3)), at("desk_bench", { n: 2, size: [1400, 720, 1600] }, side(2)), at("desk_sit_stand", { h: 1000 }, ["top"]), at("office_room", { h: 3000 }, ["ceiling"]),
  at("school_rows", { rows: 3, cols: 4, pitch: [1100, 950], chair_h: 460 }, seats(["hip", "top"], 3, 4)), at("lecture_bench", { rows: 3, n: 3, rise: 150 }, seats(["hip", "top"], 3, 3)), at("desk_facing", { size: [1400, 720, 900] }, ["seat_a", "seat_b", "top_a"]), at("chair_meeting", {}, ["hip"]), at("chair_task", {}, ["hip"]),
  ...reg.parts.filter(r => r.optic).flatMap(r => [[0, r.optic.tilt], [35, -25], [-120, 10]].map(([pan, tilt]) => at(r.kind, { pan, tilt, ...(r.kind === "cam_tripod" ? { h: 1700 } : {}) }, ["lens", "gaze"])))], py = spawnSync(process.platform === "win32" ? "python" : "python3", ["-c", `
import sys,json
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, "visual-orchestrator/kit/dataplots"))})
import calc_robot as c, calc_layout as l, calc_camera as m
q=json.load(sys.stdin); D={}
def pt(p,n):
    if n!="gaze": return l.point(p,n)
    a=m.local_lens(p); o=m.optic(p); f=m._axes(o["pan"],o["tilt"])[2]; return [a[i]+1000*f[i] for i in range(3)]
print(json.dumps({"fk":[c.fk(D.setdefault(k,c.load(k)),v)["pos"] for k,v in q["J"]],"pt":[[pt(x["p"],n) for n in x["names"]] for x in q["P"]]}))`], { input: JSON.stringify({ J, P: PT }), encoding: "utf8", env: { ...process.env, PYTHONUTF8: "1" } });
if (py.status !== 0) ok(false, "Python の計算を回せない：" + (py.stderr || py.error));
else {
  const R = JSON.parse(py.stdout);
  J.forEach(([k, q], i) => { const T = createProps3D.robotFK(robots[k], q).tcp, e = Math.hypot(...[0, 1, 2].map(a => T[a][3] - R.fk[i][a])); ok(e < .01, `${k} ${q.map(Math.round)}：JS と Python の手先が ${e.toFixed(3)} mm ずれる`); });
  PT.forEach(({ p, names }, i) => { let o = P3.build(p); o = o.object || o.g || o; names.forEach((nm, j) => { const v = o.userData[nm], w = R.pt[i][j]; ok(v && w && Math.hypot(v.x * MM - w[0], v.y * MM - w[1], v.z * MM - w[2]) < 1.5, `${p.kind} の点 ${nm}：3D ${v ? [v.x, v.y, v.z].map(a => Math.round(a * MM)) : "なし"} と計算 ${w ? w.map(Math.round) : "なし"}`); }); });
}
console.log(`確かめた項目 ${n}（部品 ${reg.parts.length}・関節の姿勢 ${J.length}）、外れ ${bad.length}`); bad.forEach(b => console.log("止める:", b)); process.exit(bad.length ? 1 : 0);
