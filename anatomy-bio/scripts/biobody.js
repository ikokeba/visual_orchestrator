/* biobody.js — anatomy-bio の人体（BodyParts3D の肌・動脈・静脈・心臓）を、ほかのページに置くための部品。
 * scene3d（visual-orchestrator/kit/scene3d）が人（kind:"person"）を描くときに読み込む。人の模型はこれ以外を使わない。
 *
 *   const BIO = createBioBody(THREE, { gltf, meta, SkeletonUtils });   // gltf：body.glb を読んだもの、meta：scene_meta.json
 *   const g = BIO.person({ pose: "seat", vessels: false, anchor: "hip" });  // 姿勢を付けた体（Group、メートル）
 *   g.userData.eye … 両目の中央（g の中の位置）。g.userData.segs() … 3 面図に描く体の外形（骨格の点の集まり）
 *
 * 姿勢：rest（立位）・T（腕を横に）・seat（運転席）・passenger（助手席）・desk（机の前に座る）・sofa（ソファ）・stand（作業台の前に立つ）
 * vessels：false（既定。肌だけ。不透明な肌で、体の形を見せる）／true（肌を透かして、動脈・静脈・心臓を見せる。生体センシングを一緒に説明するとき）
 * anchor：体のどこを置き場所（pos）に合わせるか。"feet"（立った姿勢の足もとの中央。立位の既定）／"hip"（左右の股関節の中点。座った姿勢の既定）
 * 部位とセンサーの点：g.userData.heart・aorta・carotid・brachial・radial・elRA・elLA・elLL（胸の電極）・ear・finger（指先のクリップ）・tipR・tipL。
 *   scene3d では "人の id.finger" のように指せる（小道具の at、対象、挿絵の anchors）。
 * 向き：体の正面は +z、左は +x（本人から見て）、上は +y。 */
function createBioBody(THREE, o) {
  const { gltf, meta, SkeletonUtils } = o, POSES = meta.poses || {};
  const SEATED = { seat: 1, passenger: 1, desk: 1, sofa: 1 };
  gltf.scene.traverse(m => { if (m.isSkinnedMesh) m.geometry.computeVertexNormals(); });
  const CHILD = { hips: "spine", neck: "head", "upper_arm.R": "forearm.R", "forearm.R": "hand.R", "hand.R": "finger.R", "upper_arm.L": "forearm.L", "forearm.L": "hand.L", "hand.L": "finger.L", "thigh.R": "shin.R", "shin.R": "foot.R", "thigh.L": "shin.L", "shin.L": "foot.L" };
  const CHAIN = Object.keys(CHILD);
  const JB = { head: "head", crown: "head", neck: "neck", thorax: "chest", lumbar: "spine", pelvis: "hips", "shoulder.R": "upper_arm.R", "shoulder.L": "upper_arm.L", "elbow.R": "forearm.R", "elbow.L": "forearm.L", "wrist.R": "hand.R", "wrist.L": "hand.L", "hip.R": "thigh.R", "hip.L": "thigh.L", "knee.R": "shin.R", "knee.L": "shin.L", "ankle.R": "shin.R", "ankle.L": "shin.L" };
  const SEG = [["pelvis", "thorax", .14], ["thorax", "neck", .12], ["shoulder.R", "elbow.R", .05], ["elbow.R", "wrist.R", .04], ["shoulder.L", "elbow.L", .05], ["elbow.L", "wrist.L", .04], ["hip.R", "knee.R", .075], ["knee.R", "ankle.R", .055], ["hip.L", "knee.L", .075], ["knee.L", "ankle.L", .055], ["pelvis", "hip.R", .11], ["pelvis", "hip.L", .11], ["thorax", "shoulder.R", .08], ["thorax", "shoulder.L", .08]];
  const restEyes = ((meta.places || {}).rest || {}).eyes || [[-0.032, 1.5263, 0.1752], [0.032, 1.5263, 0.1752]];
  const eyeRest = new THREE.Vector3(...restEyes.reduce((a, e) => a.map((v, i) => v + e[i] / restEyes.length), [0, 0, 0]));
  /* 材質。肌だけのときは不透明（縁を少し暗く）。血管を見せるときは anatomy-bio の画面用と同じ透ける肌 */
  const rim = (m, edge, a0, a1, clear) => { if (clear) { m.transparent = true; m.depthWrite = false; }
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
      float rim=1.0-abs(dot(normalize(normal),normalize(vViewPosition)));float e=pow(rim,2.6);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(${edge.map(x => x.toFixed(3)).join(",")}),e*${clear ? "0.85" : "0.45"});${clear ? `gl_FragColor.a=${a0.toFixed(2)}+${a1.toFixed(2)}*e;` : ""}`); };
    m.customProgramCacheKey = () => "bio-rim" + (clear ? "c" : "o"); return m; };
  const MAT = {
    skinSolid: rim(new THREE.MeshStandardMaterial({ color: 0xeadbcd, roughness: .7 }), [0.62, 0.50, 0.43], 0, 0, false),
    skinClear: rim(new THREE.MeshStandardMaterial({ color: 0xeadbcd, roughness: .7 }), [0.62, 0.50, 0.43], 0.10, 0.55, true),
    art: new THREE.MeshStandardMaterial({ color: 0xc23a3a, roughness: .42 }),
    vein: new THREE.MeshStandardMaterial({ color: 0x3d68bd, roughness: .45 }),
    heart: new THREE.MeshStandardMaterial({ color: 0xb34a42, roughness: .5 }) };
  function person(p) { p = p || {};
    const pose = p.pose || "rest"; if (!POSES[pose]) throw new Error("biobody：知らない姿勢「" + pose + "」（使えるのは " + Object.keys(POSES).join("・") + "）");
    const body = SkeletonUtils.clone(gltf.scene), bones = {}, meshes = {};
    body.traverse(m => { if (m.isBone) bones[m.name] = m; if (m.isSkinnedMesh) { m.frustumCulled = false; meshes[m.name] = m; } });
    const B = n => bones[n] || bones[n.replace(".", "")] || bones[n.replace(".", "_")];
    body.updateMatrixWorld(true);
    /* 骨に印を付けておく（姿勢を付けたあとの、関節と目の位置を読むため） */
    const mark = (bn, pos) => { const b = B(bn); if (!b) return null; const q = new THREE.Object3D(), v = pos.clone(); b.worldToLocal(v); q.position.copy(v); b.add(q); return q; };
    const J = {}; for (const k in JB) if (meta.joints && meta.joints[k]) { const q = mark(JB[k], new THREE.Vector3(...meta.joints[k])); if (q) J[k] = q; }
    const eyeM = mark("head", eyeRest);
    /* センサーと部位の印（scene_meta.json の anchors：心臓・大動脈・頸動脈・上腕・橈骨・胸の電極 3 つ・耳・指先）と指の先 */
    const AN = {}; for (const k in (meta.anchors || {})) { const a = meta.anchors[k]; const q = mark(a.bone, new THREE.Vector3(...a.pos)); if (q) AN[k] = q; }
    for (const [k, b] of [["tipR", "finger.R"], ["tipL", "finger.L"]]) { const j = meta.joints && meta.joints[k.replace(/(R|L)$/, ".$1")]; if (j) { const q = mark(b, new THREE.Vector3(...j)); if (q) AN[k] = q; } }
    /* 姿勢：骨の向きを、親から順に、決めた方向へ回す（anatomy-bio と同じ計算） */
    for (const n of CHAIN) { const b = B(n), c = B(CHILD[n]), tgt = POSES[pose][n]; if (!b || !c || !tgt) continue;
      const p0 = b.getWorldPosition(new THREE.Vector3()), d = c.getWorldPosition(new THREE.Vector3()).sub(p0).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(...tgt).normalize()), wq = b.getWorldQuaternion(new THREE.Quaternion()), pq = b.parent.getWorldQuaternion(new THREE.Quaternion());
      b.quaternion.copy(pq.invert().multiply(q.multiply(wq))); b.updateMatrixWorld(true); }
    body.updateMatrixWorld(true);
    const vessels = p.vessels === true;
    meshes.skin.material = vessels ? MAT.skinClear : MAT.skinSolid; if (meshes.joints) meshes.joints.material = meshes.skin.material;
    meshes.skin.renderOrder = vessels ? 5 : 0;
    for (const [k, m] of [["arteries", MAT.art], ["veins", MAT.vein], ["heart", MAT.heart]]) if (meshes[k]) { meshes[k].material = m; meshes[k].visible = vessels; }
    /* 置き場所に合わせる点 */
    const anchor = p.anchor || (SEATED[pose] ? "hip" : "feet"), wp = q => q.getWorldPosition(new THREE.Vector3());
    const off = anchor === "hip" && J["hip.R"] && J["hip.L"] ? wp(J["hip.R"]).add(wp(J["hip.L"])).multiplyScalar(.5) : anchor === "eye" ? wp(eyeM) : new THREE.Vector3();
    const g = new THREE.Group(); body.position.copy(off).negate(); g.add(body); g.updateMatrixWorld(true);
    const local = q => { const v = wp(q); return g.worldToLocal(v); };
    g.userData.eye = local(eyeM); for (const k in AN) g.userData[k] = local(AN[k]); if (J.head) g.userData.head = local(J.head); if (J.thorax) g.userData.chest = local(J.thorax);
    g.userData.hip = J["hip.R"] && J["hip.L"] ? local(J["hip.R"]).add(local(J["hip.L"])).multiplyScalar(.5) : new THREE.Vector3();
    g.userData.pose = pose; g.userData.vessels = vessels; g.userData.bio = true;
    /* 3 面図：骨格の点の集まりを外形として描く（世界座標） */
    const ball = (c, r) => { const o = []; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; o.push([Math.cos(t), Math.sin(t), 0], [Math.cos(t), 0, Math.sin(t)], [0, Math.cos(t), Math.sin(t)]); } return o.map(d => c.clone().add(new THREE.Vector3(...d).multiplyScalar(r))); };
    g.userData.segs = () => { g.updateWorldMatrix(true, true); const W = {}; for (const k in J) W[k] = wp(J[k]); const out = [];
      SEG.forEach(([a, b, r]) => { if (W[a] && W[b]) out.push({ pts: [...ball(W[a], r), ...ball(W[b], r)] }); });
      if (W.head) out.push({ pts: ball(W.head, .02), head: { c: W.head.clone().lerp(W.crown || W.head, .45), r: .1 } }); return out; };
    return g; }
  return { person, poses: Object.keys(POSES), credit: "人体：BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International" };
}
