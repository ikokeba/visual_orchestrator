/* biobody.js — anatomy-bio の人体（BodyParts3D の肌・動脈・静脈・心臓）を、ほかのページに置くための部品。
 * scene3d（visual-orchestrator/kit/scene3d）が人（kind:"person"）を描くときに読み込む。人の模型はこれ以外を使わない。
 *
 *   const BIO = createBioBody(THREE, { gltf, meta, SkeletonUtils });   // gltf：body.glb を読んだもの、meta：scene_meta.json
 *   const g = BIO.person({ pose: "seat", vessels: false, anchor: "hip" });  // 姿勢を付けた体（Group、メートル）
 *   g.userData.eye … 両目の中央（g の中の位置）。g.userData.segs() … 3 面図に描く体の外形（骨格の点の集まり）
 *
 * 姿勢：rest（立位）・T（腕を横に）・seat（運転席）・passenger（助手席）・desk（机の前に座る）・sofa（ソファ）・stand（作業台の前に立つ）
 * vessels：false（既定。肌だけ。不透明な肌で、体の形を見せる）／true（肌を透かして、動脈・静脈・心臓を見せる。生体センシングを一緒に説明するとき）
 *   true のときは体の奥を淡い肌色でふさぎ、体の後ろの物が人越しに見えない。backdrop:false で、後ろまで透ける前の見え方
 * anchor：体のどこを置き場所（pos）に合わせるか。"feet"（立った姿勢の足もとの中央。立位の既定）／"hip"（左右の股関節の中点。座った姿勢の既定）
 * 部位とセンサーの点：g.userData.heart・aorta・carotid・brachial・radial・elRA・elLA・elLL（胸の電極）・ear・finger（指先のクリップ）・tipR・tipL。
 *   scene3d では "人の id.finger" のように指せる（小道具の at、対象、挿絵の anchors）。
 * 向き：体の正面は +z、左は +x（本人から見て）、上は +y。
 * 手を届かせる：g.userData.reach("R"|"L", 世界の点, { by:"palm"|"tip"|"wrist", elbow:[x,y,z], hand:[x,y,z], palm:[x,y,z], grip:0〜1, gap:m }) → 届かなかった長さ（m、届けば 0）。
 *   palm（手のひらを向ける世界の向き）を渡すと、手首を回して手のひらをその向きにし、物の手前 gap（既定 0.05 m）に手のひらを置き、指を曲げて握る（grip、既定 1）。scene3d の person の "reach" が呼ぶ。 */
function createBioBody(THREE, o) {
  const { gltf, meta, SkeletonUtils } = o, POSES = meta.poses || {};
  const SEATED = { seat: 1, passenger: 1, desk: 1, sofa: 1 };
  gltf.scene.traverse(m => { if (m.isSkinnedMesh) m.geometry.computeVertexNormals(); });
  const CHILD = { hips: "spine", neck: "head", "upper_arm.R": "forearm.R", "forearm.R": "hand.R", "hand.R": "finger.R", "upper_arm.L": "forearm.L", "forearm.L": "hand.L", "hand.L": "finger.L", "thigh.R": "shin.R", "shin.R": "foot.R", "thigh.L": "shin.L", "shin.L": "foot.L" };
  const CHAIN = Object.keys(CHILD);
  /* 指を曲げられるようにする（段階 7 の撮影の直し）：body.glb の指の骨（finger.R・L）には肉が付いていない（手のひらも指も hand に付く）。
     読み込んだ時に一度だけ、指の付け根（finger の骨の位置）から先を finger に、第 2 関節から先を新しい骨 finger2 に付け直す。
     親指は付け直さない。骨を回さない限り形は元のまま。BodyParts3D は解剖学の立ち方（手のひらが前）なので、手のひらの向きは前（+z）として覚える */
  const FING = {}; { const V = THREE.Vector3, bb = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(b => { if (b.isBone) bb[b.name] = b; });
    const BN = n => bb[n] || bb[n.replace(".", "")] || bb[n.replace(".", "_")], sm = t => Math.min(1, Math.max(0, t)), ss = (e0, e1, x) => { const t = sm((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
    for (const X of ["R", "L"]) { const hb = BN("hand." + X), fb = BN("finger." + X); if (!hb || !fb) continue;
      const h = hb.getWorldPosition(new V()), a = fb.getWorldPosition(new V()).sub(h), kn = a.length(); a.normalize();
      let n = new V(0, 0, 1).addScaledVector(a, -a.z).normalize(); const md = new V(X === "R" ? -1 : 1, 0, 0); md.addScaledVector(a, -md.dot(a)).addScaledVector(n, -md.dot(n)).normalize();   /* md：親指の側 */
      { const sk = gltf.scene.getObjectByName("skin"), C = [0, 0, 0, 0, 0, 0, 0, 0, 0], pts = [];                      /* 手のひらの面の向きを、肌の点の並び（いちばん薄い向き）で測る */
        if (sk && sk.isSkinnedMesh) { const ps = sk.geometry.attributes.position, v = new V(); for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i).applyMatrix4(sk.bindMatrix).sub(h); const al = v.dot(a);
            if (al > 0.01 && al < kn && v.dot(md) < 0.026 && v.clone().addScaledVector(a, -al).length() < 0.06) pts.push(v.clone()); } }
        if (pts.length > 50) { const c = pts.reduce((s, p) => s.add(p), new V()).multiplyScalar(1 / pts.length); for (const p of pts) { const q = p.clone().sub(c).toArray(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] += q[i] * q[j]; }
          const M = new THREE.Matrix3().set(...C); if (Math.abs(M.determinant()) > 1e-18) { const w = n.clone(); M.invert(); for (let i = 0; i < 50; i++) w.applyMatrix3(M).normalize(); if (w.z < 0) w.negate(); w.addScaledVector(a, -w.dot(a)).normalize(); n = w; } } }
      const qi = hb.getWorldQuaternion(new THREE.Quaternion()).invert(); FING[X] = { a: a.clone().applyQuaternion(qi), n: n.clone().applyQuaternion(qi) };
      let f2 = BN("finger2." + X); if (!f2) { f2 = new THREE.Bone(); f2.name = fb.name.replace("finger", "finger2"); const p2 = h.clone().addScaledVector(a, kn + 0.045); fb.worldToLocal(p2); f2.position.copy(p2); fb.add(f2); f2.updateMatrixWorld(true);
        gltf.scene.traverse(m => { if (!m.isSkinnedMesh) return; const sk = m.skeleton, iH = sk.bones.indexOf(hb), iF = sk.bones.indexOf(fb); if (iH < 0 || iF < 0) return;
          const inv = new THREE.Matrix4().copy(f2.matrix).invert().multiply(sk.boneInverses[iF]), bones = [...sk.bones, f2], invs = [...sk.boneInverses, inv], i2 = bones.length - 1;
          m.bind(new THREE.Skeleton(bones, invs), m.bindMatrix);
          const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, ps = m.geometry.attributes.position, v = new V();
          for (let i = 0; i < ps.count; i++) { let jh = -1; for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === iH && sw.getComponent(i, j) > 0) jh = j; if (jh < 0) continue;
            v.fromBufferAttribute(ps, i).applyMatrix4(m.bindMatrix).sub(h); const al = v.dot(a), side = v.dot(md);
            if (side > 0.026 && al < 0.115) continue;                                                  /* 親指 */
            const t1 = ss(kn - 0.014, kn + 0.014, al), t2 = ss(kn + 0.030, kn + 0.060, al); if (t1 <= 0) continue;
            const wh = sw.getComponent(i, jh), want = [[iH, wh * (1 - t1)], [iF, wh * t1 * (1 - t2)], [i2, wh * t1 * t2]].filter(e => e[1] > 1e-4);
            const free = [jh, ...[0, 1, 2, 3].filter(j => j !== jh && sw.getComponent(i, j) === 0)];
            if (want.length > free.length) { want.sort((x, y) => y[1] - x[1]); const lost = want.splice(free.length).reduce((s, e) => s + e[1], 0); want[0][1] += lost; }
            want.forEach(([b, w], k) => { si.setComponent(i, free[k], b); sw.setComponent(i, free[k], w); }); }
          si.needsUpdate = sw.needsUpdate = true; }); } } }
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
    heart: new THREE.MeshStandardMaterial({ color: 0xb34a42, roughness: .5 }),
    /* 体の内側の面（裏面）。透ける肌の奥を淡い肌色でふさぎ、体の後ろの物（台・背もたれ・線）が人越しに見えないようにする。血管は体の中で手前にあるので隠れない */
    skinBack: new THREE.MeshBasicMaterial({ color: 0xf3ebe4, side: THREE.BackSide, transparent: true, opacity: 0.9, depthWrite: true }) };
  function person(p) { p = p || {};
    const pose = p.pose || "rest"; if (!POSES[pose]) throw new Error("biobody：知らない姿勢「" + pose + "」（使えるのは " + Object.keys(POSES).join("・") + "）");
    const body = SkeletonUtils.clone(gltf.scene), bones = {}, meshes = {};
    const REST = {}; body.traverse(m => { if (m.isBone) { bones[m.name] = m; REST[m.uuid] = m.quaternion.clone(); } if (m.isSkinnedMesh) { m.frustumCulled = false; meshes[m.name] = m; } });
    const B = n => bones[n] || bones[n.replace(".", "")] || bones[n.replace(".", "_")];
    body.updateMatrixWorld(true);
    /* 骨に印を付けておく（姿勢を付けたあとの、関節と目の位置を読むため） */
    const mark = (bn, pos) => { const b = (/^finger\.[RL]$/.test(bn) && B(bn.replace("finger", "finger2"))) || B(bn); if (!b) return null; const q = new THREE.Object3D(), v = pos.clone(); b.worldToLocal(v); q.position.copy(v); b.add(q); return q; };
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
    if (vessels && p.backdrop !== false) for (const k of ["skin", "joints"]) { const m = meshes[k]; if (!m) continue;     /* 体の奥をふさぐ（backdrop:false で前の、後ろが透ける見え方） */
      const b = m.clone(); b.name = k + "_back"; b.material = MAT.skinBack; b.renderOrder = 4; b.frustumCulled = false; b.userData.noEdges = true; m.parent.add(b); }
    /* 置き場所に合わせる点 */
    const anchor = p.anchor || (SEATED[pose] ? "hip" : "feet"), wp = q => q.getWorldPosition(new THREE.Vector3());
    const off = anchor === "hip" && J["hip.R"] && J["hip.L"] ? wp(J["hip.R"]).add(wp(J["hip.L"])).multiplyScalar(.5) : anchor === "eye" ? wp(eyeM) : new THREE.Vector3();
    const g = new THREE.Group(); body.position.copy(off).negate(); g.add(body); g.updateMatrixWorld(true);
    const local = q => { g.updateWorldMatrix(true, true); const v = wp(q); return g.worldToLocal(v); };
    /* 点は、すでにある Vector3 に写す（scene3d が userData を写し取っても、手を動かしたあとの位置が届くように） */
    const put = (k, v) => { const o = g.userData[k]; if (o && o.isVector3) o.copy(v); else g.userData[k] = v; };
    const refresh = () => { put("eye", local(eyeM)); for (const k in AN) put(k, local(AN[k])); if (J.head) put("head", local(J.head)); if (J.thorax) put("chest", local(J.thorax));
      put("hip", J["hip.R"] && J["hip.L"] ? local(J["hip.R"]).add(local(J["hip.L"])).multiplyScalar(.5) : new THREE.Vector3()); };
    refresh();
    /* 手を物に届かせる（段階 7 の 7-7）：腕の 2 つの骨（上腕・前腕）を、肩から目標までの三角形で決める（逆運動学を自前で解く）。
       side は "R"・"L"、tw は世界の点（m）。by は目標に合わせる手の場所（"palm" 手のひらの中ほど＝既定・"tip" 指先・"wrist" 手首）。
       肘は下と外へ逃がす（elbow で体の座標の向きを変えられる）。手の向きは、肩から目標への向き（hand で世界の向きを渡せる）。
       届かないときは伸ばし切って、届かなかった長さ（m）を返す。呼んだあと userData の点（tipR など）は付け直される。 */
    g.userData.reach = (side, tw, op) => { op = op || {}; const X = side === "L" ? "L" : "R", ua = B("upper_arm." + X), fa = B("forearm." + X), ha = B("hand." + X), fi = B("finger." + X);
      if (!ua || !fa || !ha) throw new Error("biobody：腕の骨が無い（" + X + "）");
      g.updateWorldMatrix(true, true); const P = b => b.getWorldPosition(new THREE.Vector3());
      const aim = (n, dir, endOf) => { const b = B(n), p0 = P(b), d = (endOf ? endOf() : P(B(CHILD[n]))).sub(p0).normalize(), q = new THREE.Quaternion().setFromUnitVectors(d, dir.clone().normalize()),
        wq = b.getWorldQuaternion(new THREE.Quaternion()), pq = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pq.invert().multiply(q.multiply(wq))); b.updateMatrixWorld(true); };
      const f2 = B("finger2." + X), FX = FING[X]; if (fi && REST[fi.uuid]) fi.quaternion.copy(REST[fi.uuid]); if (f2 && REST[f2.uuid]) f2.quaternion.copy(REST[f2.uuid]); body.updateMatrixWorld(true);   /* 指をまっすぐに戻してから */
      const S = P(ua), E0 = P(fa), W0 = P(ha), T0 = AN["tip" + X] ? wp(AN["tip" + X]) : fi ? P(fi) : W0.clone(), a = S.distanceTo(E0), b = E0.distanceTo(W0), c = W0.distanceTo(T0);
      const V3 = v => v && v.isVector3 ? v.clone() : new THREE.Vector3(...v), pd = op.palm ? V3(op.palm).normalize() : null;
      const k = op.by === "tip" ? 1 : op.by === "wrist" ? 0 : pd ? 0.3 : 0.5, h = op.hand ? V3(op.hand).normalize() : tw.clone().sub(S).normalize();
      if (pd) { const h2 = h.clone().addScaledVector(pd, -h.dot(pd)); if (h2.lengthSq() > 1e-6) h.copy(h2.normalize()); }    /* 手のひらの向きに直角な、手の伸びる向き */
      const tp = pd ? tw.clone().addScaledVector(pd, -(op.gap ?? 0.05)) : tw;   /* 握る物の手前に手のひら（物の太さと手の厚みの分）。握るときは k を 0.3（指の付け根より少し手首寄り）にして、物を指で包む */
      const W = tp.clone().sub(h.clone().multiplyScalar(c * k)), u = W.clone().sub(S); let L = u.length(); u.normalize();
      const far = Math.max(0, L - (a + b) * 0.999); L = Math.min(Math.max(L, Math.abs(a - b) * 1.001 + 1e-4), (a + b) * 0.999);
      const cA = (a * a + L * L - b * b) / (2 * a * L), sA = Math.sqrt(Math.max(0, 1 - cA * cA));
      const pole = new THREE.Vector3(...(op.elbow || [X === "R" ? -0.45 : 0.45, -1, -0.15])).transformDirection(g.matrixWorld); pole.sub(u.clone().multiplyScalar(pole.dot(u)));
      if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0).sub(u.clone().multiplyScalar(u.y)); pole.normalize();
      const E = S.clone().add(u.clone().multiplyScalar(a * cA)).add(pole.multiplyScalar(a * sA)), Wn = S.clone().add(u.clone().multiplyScalar(L));
      aim("upper_arm." + X, E.clone().sub(S)); aim("forearm." + X, Wn.clone().sub(P(fa))); aim("hand." + X, h, () => pd && fi ? P(fi) : AN["tip" + X] ? wp(AN["tip" + X]) : fi ? P(fi) : P(ha).add(h));   /* 握るときは手首から指の付け根を h に */ body.updateMatrixWorld(true);
      const turn = (bn, q) => { const wq = bn.getWorldQuaternion(new THREE.Quaternion()), pq = bn.parent.getWorldQuaternion(new THREE.Quaternion()); bn.quaternion.copy(pq.invert().multiply(q.multiply(wq))); bn.updateMatrixWorld(true); };
      if (pd && FX) { const qh = ha.getWorldQuaternion(new THREE.Quaternion()), ax = FX.a.clone().applyQuaternion(qh).normalize(), cur = FX.n.clone().applyQuaternion(qh);   /* 手首の軸のまわりに回して、手のひらを pd へ */
        const pr = v => v.clone().addScaledVector(ax, -v.dot(ax)), c0 = pr(cur), c1 = pr(pd);
        if (c0.lengthSq() > 1e-8 && c1.lengthSq() > 1e-8) { c0.normalize(); c1.normalize(); turn(ha, new THREE.Quaternion().setFromAxisAngle(ax, Math.atan2(c0.clone().cross(c1).dot(ax), c0.dot(c1)))); } }
      const gr = Math.max(0, Math.min(1, op.grip === true ? 1 : op.grip === false ? 0 : op.grip ?? (pd ? 1 : 0)));
      if (gr > 0 && FX && fi) { const qh = ha.getWorldQuaternion(new THREE.Quaternion()), kx = FX.a.clone().cross(FX.n).applyQuaternion(qh).normalize();   /* 指を手のひらの側へ曲げる（付け根 85 度・第 2 関節 95 度） */
        turn(fi, new THREE.Quaternion().setFromAxisAngle(kx, gr * 85 * Math.PI / 180)); if (f2) turn(f2, new THREE.Quaternion().setFromAxisAngle(kx, gr * 95 * Math.PI / 180)); }
      body.updateMatrixWorld(true); refresh(); return far; };
    g.userData.pose = pose; g.userData.vessels = vessels; g.userData.bio = true;
    /* 3 面図：骨格の点の集まりを外形として描く（世界座標） */
    const ball = (c, r) => { const o = []; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; o.push([Math.cos(t), Math.sin(t), 0], [Math.cos(t), 0, Math.sin(t)], [0, Math.cos(t), Math.sin(t)]); } return o.map(d => c.clone().add(new THREE.Vector3(...d).multiplyScalar(r))); };
    g.userData.segs = () => { g.updateWorldMatrix(true, true); const W = {}; for (const k in J) W[k] = wp(J[k]); const out = [];
      SEG.forEach(([a, b, r]) => { if (W[a] && W[b]) out.push({ pts: [...ball(W[a], r), ...ball(W[b], r)] }); });
      if (W.head) out.push({ pts: ball(W.head, .02), head: { c: W.head.clone().lerp(W.crown || W.head, .45), r: .1 } }); return out; };
    return g; }
  return { person, poses: Object.keys(POSES), credit: "人体：BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International" };
}
