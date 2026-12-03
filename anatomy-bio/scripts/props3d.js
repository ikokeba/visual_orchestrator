/* props3d.js — 3D の図に置く小道具・カメラ・寸法の部品集（visual-orchestrator の kit）
 *
 * three.js のページの <script type="module"> に貼り付けて使う（import しない。THREE を渡す）。
 *   const P3 = createProps3D(THREE, { unit: "mm", palette: {...}, look: "screen" });
 *   const g = P3.build({ kind: "camera", id: "cam1", pos: [0, 1125, 465], look_at: "eye", fov: { h: 50, v: 38 }, range: 1000, label_ja: "DMS カメラ" }, ctx);
 *   scene.add(g);
 *
 * 単位：定義（JSON）は unit（既定 mm）。three の中はメートル。座標は x 右・y 上・z 手前（前）。
 * どの部品も原点が底面の中心（床に置ける）。pos は底面の中心、rot は度（y → x → z の順）、look_at を書くと +z がそちらを向く。
 * 具体の部品はすべて抽象の部品の組み合わせで作る（外部のモデルを使わない）。
 *
 * 抽象：box rbox cyl sphere ellipsoid cone torus plate tube arrow label frustum
 * 具体：camera lens led photodiode pc laptop monitor phone watch cuff electrode server gpu chip cloud database router cable desk chair
 * 読み込むもの：asset（取り込んだ 3D モデル。SimReady など）。呼ぶ側が先に読み込んで ctx.asset(名前) で渡す。色は抜き、ctx.assetMaterial(段) の材質で描く
 * 人：person（anatomy-bio の人体。姿勢・肌だけ／血管つき）。呼ぶ側が anatomy-bio の biobody.js で作って ctx.person(定義) で渡す。箱や円柱の人形は作らない
 * 寸法：dim.distance dim.angle dim.height axes grid
 * カメラ：cameraInfo（位置・向き・距離・見上げ角・方位角・視野に入るか・顔の幅の画素数）
 */
function createProps3D(THREE, opt) {
  opt = opt || {};
  const U = ({ mm: 0.001, cm: 0.01, m: 1 })[opt.unit || "mm"] || 0.001, unitName = opt.unit || "mm";
  const PAL = Object.assign({ navy: 0x2f5d9b, wine: 0xb23a48, ok: 0x2e8b57, gold: 0xc9962b, muted: 0x9aa3ad, ink: 0x1d2530, surface: 0xf4f5f7, dark: 0x39424e, glass: 0x9fd0ff, skin: 0xe6c3a8 }, opt.palette || {});
  const col = c => (c == null ? PAL.muted : typeof c === "number" ? c : c[0] === "#" ? parseInt(c.slice(1), 16) : PAL[c] ?? PAL.muted);
  const V = a => new THREE.Vector3(a[0] * U, a[1] * U, a[2] * U);
  const mat = opt.material || ((c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col(c), roughness: 0.62, metalness: 0.05 }, o || {})));
  const lineMat = (c, dash) => dash ? new THREE.LineDashedMaterial({ color: col(c), dashSize: 0.018, gapSize: 0.012, depthTest: false, transparent: true }) : new THREE.LineBasicMaterial({ color: col(c), depthTest: false, transparent: true });
  const mesh = (geo, c, o) => { const m = new THREE.Mesh(geo, mat(c, o)); m.castShadow = m.receiveShadow = false; return m; };
  const at = (o, x, y, z) => { o.position.x += x; o.position.y += y; o.position.z += z; return o; };   /* いまの位置（底面が y=0）からずらす */
  const grp = (...ch) => { const g = new THREE.Group(); ch.forEach(c => c && g.add(c)); return g; };
  const line = (pts, c, dash) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(c, dash)); if (dash) l.computeLineDistances(); l.renderOrder = 5; return l; };

  /* ---------- 抽象の部品（大きさはメートル。原点は底面の中心） ---------- */
  const A = {
    box: (w, h, d, c, o) => at(mesh(new THREE.BoxGeometry(w, h, d), c, o), 0, h / 2, 0),
    rbox: (w, h, d, c, r, o) => { r = Math.min(r ?? Math.min(w, h, d) * 0.18, w / 2, d / 2); const s = new THREE.Shape(), x = w / 2, z = d / 2;
      s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
      const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return mesh(g, c, o); },
    cyl: (r, h, c, o, r2) => at(mesh(new THREE.CylinderGeometry(r2 ?? r, r, h, 28), c, o), 0, h / 2, 0),
    sphere: (r, c, o) => at(mesh(new THREE.SphereGeometry(r, 28, 18), c, o), 0, r, 0),
    ellipsoid: (rx, ry, rz, c, o) => { const m = mesh(new THREE.SphereGeometry(1, 28, 18), c, o); m.scale.set(rx, ry, rz); return at(m, 0, ry, 0); },
    cone: (r, h, c, o) => at(mesh(new THREE.ConeGeometry(r, h, 28), c, o), 0, h / 2, 0),
    torus: (R, r, c, o) => { const m = mesh(new THREE.TorusGeometry(R, r, 14, 40), c, o); m.rotation.x = Math.PI / 2; return at(m, 0, r, 0); },
    plate: (w, d, c, t, o) => at(mesh(new THREE.BoxGeometry(w, t ?? 0.004, d), c, o), 0, (t ?? 0.004) / 2, 0),
    tube: (pts, r, c, o) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 10), r, 10, false), c, o),
    arrow: (from, to, c, r) => { r = r ?? 0.006; const d = to.clone().sub(from), L = d.length(), g = new THREE.Group(), hl = Math.min(L * 0.3, r * 7);
      const sh = mesh(new THREE.CylinderGeometry(r, r, L - hl, 12), c), hd = mesh(new THREE.ConeGeometry(r * 2.6, hl, 16), c); sh.position.y = (L - hl) / 2; hd.position.y = L - hl / 2; g.add(sh, hd);
      g.position.copy(from); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return g; },
    /* 名札：画面上の大きさが一定の札（遠くても縮まない）。px は文字の高さの目安 */
    label: (text, o) => { o = o || {}; const px = o.px || 13, pad = 6, k = 3, cv = document.createElement("canvas"), x = cv.getContext("2d"), font = `${o.bold ? 700 : 500} ${px * k}px "Noto Sans JP",system-ui,sans-serif`;
      x.font = font; const w = Math.ceil(x.measureText(text).width) + pad * 2 * k, h = Math.ceil(px * 1.5 * k) + pad * k; cv.width = w; cv.height = h; x.font = font;
      if (o.bg !== false) { x.fillStyle = o.bg || "rgba(255,255,255,.92)"; const r = 5 * k; x.beginPath(); x.moveTo(r, 0); x.arcTo(w, 0, w, h, r); x.arcTo(w, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, w, 0, r); x.fill();
        if (o.border !== false) { x.strokeStyle = o.tint || o.border || "rgba(29,37,48,.28)"; x.lineWidth = o.tint ? k * 2.2 : k; x.stroke(); } }
      x.fillStyle = o.color || "#1d2530"; x.textBaseline = "middle"; x.fillText(text, pad * k, h / 2 + k);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false })); s.renderOrder = 20;
      s.userData = { label: true, text, wpx: w / k, hpx: h / k, anchor: o.anchor || "c" }; s.center.set(o.anchor === "l" ? 0 : o.anchor === "r" ? 1 : 0.5, 0.5); return s; },
    /* 視野の錐体：原点から +z へ。range で止める */
    frustum: (hfov, vfov, range, c, o) => { o = o || {}; const hx = Math.tan(hfov * Math.PI / 360) * range, hy = Math.tan(vfov * Math.PI / 360) * range, z = range, g = new THREE.Group();
      const P = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(([a, b]) => new THREE.Vector3(a, b, z)), O = new THREE.Vector3();
      const pos = []; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; pos.push(0, 0, 0, a.x, a.y, a.z, b.x, b.y, b.z); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      const face = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: o.opacity ?? (hfov > 80 ? 0.05 : 0.1), side: THREE.DoubleSide, depthWrite: false })); face.renderOrder = 2; g.add(face);
      P.forEach(p => g.add(line([O, p], c))); g.add(line([...P, P[0]], c)); g.userData.far = P; return g; },
  };

  /* ---------- 具体の部品（実寸のメートル。s で全体を拡大縮小） ---------- */
  const dk = "dark", C = {
    camera: (p) => { const c = p.color || "dark", g = grp(at(A.rbox(0.07, 0.045, 0.05, c, 0.008), 0, -0.0225, 0), (() => { const l = A.cyl(0.017, 0.022, "ink"); l.rotation.x = Math.PI / 2; l.position.set(0, 0, 0.036); return l; })(),
        (() => { const l = A.cyl(0.011, 0.004, "glass", { roughness: 0.1, metalness: 0.4 }); l.rotation.x = Math.PI / 2; l.position.set(0, 0, 0.048); return l; })()); g.userData.center = true; return g; },
    lens: () => grp(A.cyl(0.03, 0.05, dk), at(A.cyl(0.026, 0.004, "glass", { roughness: 0.1 }), 0, 0.05, 0)),
    led: (p) => grp(A.cyl(0.006, 0.004, "muted"), at(A.sphere(0.006, p.color || "wine", { emissive: col(p.color || "wine"), emissiveIntensity: 0.9 }), 0, 0.002, 0)),
    photodiode: () => grp(A.box(0.012, 0.004, 0.012, dk), at(A.box(0.008, 0.001, 0.008, "glass", { roughness: 0.15 }), 0, 0.004, 0)),
    pc: () => grp(A.rbox(0.18, 0.42, 0.42, dk, 0.012), at(A.box(0.14, 0.004, 0.002, "muted"), 0, 0.33, 0.211), at(A.cyl(0.008, 0.003, "ok", { emissive: PAL.ok, emissiveIntensity: 0.8 }), 0.05, 0.37, 0.211)),
    laptop: () => grp(A.rbox(0.32, 0.016, 0.22, "muted", 0.01), (() => { const s = grp(A.box(0.32, 0.2, 0.008, dk), at(A.box(0.29, 0.17, 0.002, "navy", { emissive: PAL.navy, emissiveIntensity: 0.35 }), 0, 0.015, 0.005)); s.position.set(0, 0.016, -0.105); s.rotation.x = -0.28; return s; })()),
    monitor: () => grp(A.cyl(0.11, 0.012, dk), at(A.box(0.03, 0.16, 0.03, dk), 0, 0.012, 0), at(A.rbox(0.54, 0.32, 0.03, dk, 0.008), 0, 0.15, 0), at(A.box(0.5, 0.28, 0.002, "navy", { emissive: PAL.navy, emissiveIntensity: 0.35 }), 0, 0.17, 0.016)),
    phone: () => grp(A.rbox(0.072, 0.008, 0.15, dk, 0.01), at(A.box(0.064, 0.001, 0.138, "navy", { emissive: PAL.navy, emissiveIntensity: 0.3 }), 0, 0.008, 0)),
    watch: () => grp(A.torus(0.03, 0.008, "muted"), at(A.rbox(0.04, 0.012, 0.044, dk, 0.008), 0, 0.03, 0), at(A.box(0.03, 0.001, 0.034, "ok", { emissive: PAL.ok, emissiveIntensity: 0.4 }), 0, 0.042, 0)),
    cuff: () => grp(A.cyl(0.055, 0.13, "navy"), at(A.box(0.06, 0.05, 0.02, "muted"), 0, 0.04, 0.055)),
    electrode: () => grp(A.cyl(0.02, 0.003, "surface"), at(A.cyl(0.006, 0.006, "muted", { metalness: 0.6, roughness: 0.3 }), 0, 0.003, 0)),
    server: () => { const g = grp(A.box(0.6, 1.8, 0.9, dk)); for (let i = 0; i < 8; i++) g.add(at(A.box(0.52, 0.16, 0.004, i % 3 ? "muted" : "navy"), 0, 0.12 + i * 0.2, 0.452)); return g; },
    gpu: () => grp(A.box(0.27, 0.04, 0.11, dk), at(A.cyl(0.04, 0.006, "muted"), -0.06, 0.04, 0), at(A.cyl(0.04, 0.006, "muted"), 0.06, 0.04, 0), at(A.box(0.27, 0.004, 0.012, "gold"), 0, -0.002, -0.05)),
    chip: () => { const g = grp(A.box(0.03, 0.004, 0.03, dk), at(A.box(0.016, 0.001, 0.016, "muted"), 0, 0.004, 0)); for (let i = -2; i <= 2; i++) { g.add(at(A.box(0.002, 0.002, 0.036, "gold"), i * 0.005, 0, 0)); g.add(at(A.box(0.036, 0.002, 0.002, "gold"), 0, 0, i * 0.005)); } return g; },
    cloud: (p) => { const c = p.color || "surface"; return grp(at(A.ellipsoid(0.16, 0.09, 0.1, c), 0, 0, 0), at(A.sphere(0.09, c), -0.09, 0.04, 0), at(A.sphere(0.11, c), 0.02, 0.06, 0), at(A.sphere(0.075, c), 0.12, 0.03, 0)); },
    database: (p) => { const c = p.color || "navy", g = grp(); for (let i = 0; i < 3; i++) g.add(at(A.cyl(0.12, 0.085, c), 0, i * 0.1, 0)); return g; },
    router: () => grp(A.rbox(0.22, 0.035, 0.14, dk, 0.01), at(A.cyl(0.004, 0.11, dk), -0.08, 0.035, -0.05), at(A.cyl(0.004, 0.11, dk), 0.08, 0.035, -0.05), at(A.cyl(0.004, 0.002, "ok", { emissive: PAL.ok, emissiveIntensity: 0.9 }), -0.07, 0.035, 0.05)),
    cable: (p) => A.tube((p.path || [[0, 0, 0], [0, 0, 300]]).map(V), (p.r ?? 4) * U, p.color || dk),
    desk: () => grp(at(A.box(1.2, 0.03, 0.6, "muted"), 0, 0.7, 0), ...[[-0.56, -0.26], [0.56, -0.26], [-0.56, 0.26], [0.56, 0.26]].map(([x, z]) => at(A.box(0.04, 0.7, 0.04, dk), x, 0, z))),
    chair: () => grp(at(A.rbox(0.44, 0.06, 0.44, "muted", 0.04), 0, 0.42, 0), (() => { const b = A.rbox(0.42, 0.46, 0.05, "muted", 0.02); b.position.set(0, 0.5, -0.2); b.rotation.x = -0.12; return b; })(), at(A.cyl(0.025, 0.36, dk), 0, 0.06, 0), at(A.cyl(0.26, 0.03, dk), 0, 0, 0)),
  };
  /* 取り込んだモデルの材質（scene3d の既定）。小道具と同じ灰色の段で、色は付けない */
  const GM = {}; const grayMat = t => GM[t] || (GM[t] = new THREE.MeshStandardMaterial({ color: { light: 0xd3d8de, mid: 0xaab2bb, dark: 0x7d8691 }[t], roughness: 0.7, metalness: 0.02 }));
  const AM = {}; /* 取り込んだモデルの既定の材質：透ける灰色（anatomy-bio の座席と同じ調子）。明るさの段で濃さだけ変える。強調したい物は emph か color で色を付ける */
  const assetMaterial = t => AM[t] || (AM[t] = new THREE.MeshStandardMaterial({ color: { light: 0xa7b0ba, mid: 0x8c96a3, dark: 0x5f6873 }[t], roughness: 0.8, metalness: 0.02, transparent: true, opacity: { light: 0.5, mid: 0.55, dark: 0.62 }[t], depthWrite: false }));
  const CATALOG = {
    abstract: [["box", "直方体"], ["rbox", "角丸の箱"], ["cyl", "円柱"], ["sphere", "球"], ["ellipsoid", "楕円体"], ["cone", "円錐"], ["torus", "輪"], ["plate", "板"], ["tube", "経路に沿う管"], ["arrow", "矢印"], ["label", "名札"], ["frustum", "視野の錐体"]],
    concrete: [["camera", "カメラ"], ["lens", "レンズ"], ["led", "LED"], ["photodiode", "受光素子"], ["pc", "PC"], ["laptop", "ノート PC"], ["monitor", "モニター"], ["phone", "スマホ"], ["watch", "腕時計型の端末"], ["cuff", "カフ"], ["electrode", "電極"],
      ["server", "サーバー"], ["gpu", "GPU"], ["chip", "チップ"], ["cloud", "クラウド"], ["database", "データベース"], ["router", "ルーター"], ["cable", "ケーブル"], ["desk", "机"], ["chair", "椅子"]],
    /* 読み込んで置くもの：asset は外から取り込んだ形（kit/simready で GLB にしたもの）。人はここに無い（anatomy-bio で描く） */
    loaded: [["asset", "取り込んだ 3D モデル（SimReady など）"]],
  };

  /* ---------- 寸法 ---------- */
  const fmtLen = m => { const v = m / U; return (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10) + " " + unitName; };
  const dim = {
    /* 2 点のあいだの距離。両端に短い止め線、中央に値 */
    distance: (a, b, o) => { o = o || {}; const g = new THREE.Group(), c = o.color || "ink", d = b.clone().sub(a), L = d.length(), n = d.clone().normalize();
      let side = new THREE.Vector3(0, 1, 0).cross(n); if (side.lengthSq() < 1e-6) side = new THREE.Vector3(1, 0, 0); side.normalize().multiplyScalar(0.018);
      g.add(line([a, b], c, o.dash)); [a, b].forEach(p => g.add(line([p.clone().add(side), p.clone().sub(side)], c)));
      const lb = A.label((o.label ? o.label + " " : "") + fmtLen(L), { px: o.px || 13, bold: true, tint: o.tint }); lb.position.copy(a.clone().lerp(b, o.t ?? 0.5)); g.add(lb); g.userData = { dim: "distance", value: L / U, a, b }; return g; },
    /* 角度の弧：頂点 at から、方向 u と v のあいだ */
    angle: (at0, u, v, o) => { o = o || {}; const g = new THREE.Group(), c = o.color || "wine", r = o.r ?? 0.16; u = u.clone().normalize(); v = v.clone().normalize();
      const ang = Math.acos(Math.max(-1, Math.min(1, u.dot(v)))), ax = u.clone().cross(v); if (ax.lengthSq() < 1e-9) { g.userData = { dim: "angle", value: 0 }; return g; } ax.normalize();
      const pts = []; for (let i = 0; i <= 24; i++) pts.push(at0.clone().add(u.clone().applyAxisAngle(ax, ang * i / 24).multiplyScalar(r)));
      g.add(line(pts, c), line([at0, at0.clone().add(u.clone().multiplyScalar(r * 1.35))], c, true));
      const lb = A.label((o.label ? o.label + " " : "") + Math.round(ang * 180 / Math.PI * 10) / 10 + "°", { px: o.px || 13, bold: true, tint: o.tint }); lb.position.copy(at0.clone().add(u.clone().applyAxisAngle(ax, ang / 2).multiplyScalar(r * 1.5))); g.add(lb);
      g.userData = { dim: "angle", value: ang * 180 / Math.PI }; return g; },
    /* 床（y = floor）からの高さ */
    height: (p, o) => { o = o || {}; const f = new THREE.Vector3(p.x, o.floor ?? 0, p.z); return dim.distance(f, p, Object.assign({ label: o.label ?? "高さ", dash: true, color: "muted", t: 0.35 }, o)); },
  };
  const axes = (len, o) => { len = (len ?? 200) * U; const g = new THREE.Group(); [["x", [1, 0, 0], "wine"], ["y", [0, 1, 0], "ok"], ["z", [0, 0, 1], "navy"]].forEach(([n, d, c]) => { const v = new THREE.Vector3(...d).multiplyScalar(len);
      g.add(A.arrow(new THREE.Vector3(), v, c, len * 0.018)); const l = A.label(n + ((o || {}).names && o.names[n] ? "（" + o.names[n] + "）" : ""), { px: 12, bg: false, bold: true }); l.position.copy(v.clone().multiplyScalar(1.12)); g.add(l); }); return g; };
  /* 目盛りつきの床：size 四方、step ごとに線 */
  const grid = (size, step, o) => { o = o || {}; size = (size ?? 2000) * U; step = (step ?? 500) * U; const g = new THREE.Group(), n = Math.round(size / step), h = size / 2, pts = [];
    for (let i = 0; i <= n; i++) { const t = -h + i * step; pts.push(new THREE.Vector3(t, 0, -h), new THREE.Vector3(t, 0, h), new THREE.Vector3(-h, 0, t), new THREE.Vector3(h, 0, t)); }
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col(o.color || "muted"), transparent: true, opacity: 0.35 })); g.add(l);
    if (o.scale !== false) { const lb = A.label("1 目盛り " + fmtLen(step), { px: 11, bg: false }); lb.position.set(-h, 0, h + step * 0.25); lb.center.set(0, 0.5); g.add(lb); } if (o.center) g.position.set(o.center[0] * U, (o.y ?? 0) * U, o.center[2] * U); return g; };

  /* ---------- カメラの情報（表と判定に使う） ----------
     cam: {pos, look_at|aim, fov:{h,v}, range, res:[w,h]}、tgt: {pos, facing:[x,y,z]（正面の向き。既定 +z）, face_w（顔の幅。既定 150 mm）} */
  const cameraInfo = (cam, tgt) => { const P = V(cam.pos), T = V(tgt.pos), d = T.clone().sub(P), L = d.length(), aim = cam.aim ? V(cam.aim).sub(P).normalize() : d.clone().normalize();
    const elev = Math.asin(Math.max(-1, Math.min(1, aim.y))) * 180 / Math.PI;
    const f = new THREE.Vector3(...(tgt.facing || [0, 0, 1])).setY(0).normalize(), back = P.clone().sub(T).setY(0); const azim = back.lengthSq() < 1e-9 ? 0 : Math.atan2(f.clone().cross(back.clone().normalize()).y, f.dot(back.clone().normalize())) * 180 / Math.PI;
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(aim, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))), loc = d.clone().applyQuaternion(q.clone().invert());
    const hf = (cam.fov || {}).h || 60, vf = (cam.fov || {}).v || 40, ax = Math.atan2(loc.x, loc.z) * 180 / Math.PI, ay = Math.atan2(loc.y, loc.z) * 180 / Math.PI;
    const inView = loc.z > 0 && Math.abs(ax) <= hf / 2 && Math.abs(ay) <= vf / 2, inRange = cam.range == null || L <= cam.range * U * 1.0001;
    const fw = (tgt.face_w ?? 150) * U, px = cam.res ? cam.res[0] * fw / (2 * loc.z * Math.tan(hf * Math.PI / 360)) : null;
    return { pos: cam.pos, distance: L / U, elev, azim, height: cam.pos[1], hfov: hf, vfov: vf, offH: ax, offV: ay, inView, inRange, facePx: px && loc.z > 0 ? Math.round(px) : null, aim, P, T }; };

  /* ---------- 定義から組み立てる ----------
     ctx.resolve(名前) で、id や "anchor:名前" を位置（Vector3、メートル）にできる */
  const sizeOf = (p, n, d) => { const s = p.size; return (s == null ? d : Array.isArray(s) ? s : [s, s, s]).slice(0, n).map(v => v * U); };
  function build(p, ctx) { ctx = ctx || {};
    /* emph：特に大事な物だけに色を付ける（true は紺。色の名前や #rrggbb も書ける）。ほかは灰色のまま */
    if (p.emph && p.color == null) p = Object.assign({}, p, { color: p.emph === true ? "navy" : p.emph });
    const res = n => (Array.isArray(n) ? V(n) : ctx.resolve ? ctx.resolve(n) : null); let core;
    const k = p.kind, hexs = c => "#" + col(c).toString(16).padStart(6, "0");
    if (k === "box") { const [w, h, d] = sizeOf(p, 3, [100, 100, 100]); core = A.box(w, h, d, p.color, p.opacity != null ? { transparent: true, opacity: p.opacity } : null); }
    else if (k === "rbox") { const [w, h, d] = sizeOf(p, 3, [100, 100, 100]); core = A.rbox(w, h, d, p.color, p.r != null ? p.r * U : undefined); }
    else if (k === "cyl") core = A.cyl((p.r ?? 50) * U, (p.h ?? 100) * U, p.color);
    else if (k === "sphere") core = A.sphere((p.r ?? 50) * U, p.color);
    else if (k === "ellipsoid") { const [a, b, c] = sizeOf(p, 3, [80, 50, 50]); core = A.ellipsoid(a, b, c, p.color); }
    else if (k === "cone") core = A.cone((p.r ?? 50) * U, (p.h ?? 100) * U, p.color);
    else if (k === "torus") core = A.torus((p.r ?? 80) * U, (p.tube ?? 10) * U, p.color);
    else if (k === "plate") { const [w, d] = sizeOf(p, 2, [400, 300]); core = A.plate(w, d, p.color, p.t != null ? p.t * U : undefined); }
    else if (k === "tube" || k === "cable") core = C.cable(p);
    else if (k === "arrow") core = A.arrow(res(p.from), res(p.to), p.color || "navy", p.r != null ? p.r * U : undefined);
    else if (k === "label") core = A.label(p.text || p.label_ja || "", p);
    else if (k === "frustum") core = A.frustum(p.fov.h, p.fov.v, (p.range ?? 1000) * U, p.color || "ok");
    else if (k === "person") { /* 人は anatomy-bio の人体だけを使う（呼ぶ側が ctx.person を渡す。scene3d は anatomy-bio の biobody.js を読み込む） */
      if (!ctx.person) throw new Error("props3d：人（person）を描くには anatomy-bio の人体が要る。scene3d の build_page.py は anatomy-bio を自動で探す（見つからなければ --bio で場所を渡す）");
      core = ctx.person(p); }
    else if (k === "asset") { const a = ctx.asset && ctx.asset(p.src); if (!a) throw new Error("props3d：取り込んだモデル「" + p.src + "」が無い。kit/simready の simready.py fetch で取り込み、build_page.py --assets で場所を渡す");
      /* 色は使わない。形の明るさの段（GLB の灰色）に、置く先のスキルの材質を当てる（ctx.assetMaterial(段)。無ければ scene3d の灰色） */
      core = a.object.clone(true); const am = ctx.assetMaterial || assetMaterial;
      core.traverse(o => { if (!o.isMesh) return; const c = o.material && o.material.color ? o.material.color : new THREE.Color(0.5, 0.5, 0.5); const tone = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; o.material = p.color ? mat(p.color) : am(tone > 0.6 ? "light" : tone > 0.3 ? "mid" : "dark"); });
      core.userData.assetMeta = a.meta; if (p.scale != null) core.scale.setScalar(p.scale); }
    else if (C[k]) core = C[k](p); else throw new Error("props3d：知らない部品 " + k + "（使えるのは " + [...CATALOG.abstract, ...CATALOG.concrete, ...CATALOG.loaded].map(x => x[0]).join("・") + "）");
    /* 具体の部品（机・PC など）は、既定で灰色の濃淡にする（周りの物は目立たせない）。カメラと、color・emph を書いた物だけ色を付ける。gray:false で元の色 */
    if (C[k] && !["camera", "lens", "led", "photodiode"].includes(k) && p.color == null && p.gray !== false) core.traverse(m => { if (!m.isMesh || !m.material || m.material.isMeshBasicMaterial || !m.material.color) return; const c = m.material.color, t = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; m.material = grayMat(t > 0.55 ? "light" : t > 0.25 ? "mid" : "dark"); });
    /* 具体の部品に emph を書いたら、いちばん大きい面（本体）にその色を付ける（周りの小物は元の色） */
    if (C[k] && p.emph && !["camera", "lens", "led", "photodiode"].includes(k)) { let big = null, bv = -1; core.traverse(m => { if (!m.isMesh || !m.geometry) return; m.geometry.computeBoundingBox(); const s = m.geometry.boundingBox.getSize(new THREE.Vector3()); const v = s.x * s.y + s.y * s.z + s.x * s.z; if (v > bv) { bv = v; big = m; } }); if (big) big.material = mat(p.color); }
    if (p.opacity != null && k !== "person") core.traverse(m => { if (!m.isMesh) return; m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = p.opacity; m.material.depthWrite = false; });
    const g = new THREE.Group(); g.add(core); g.name = p.id || k; g.userData = Object.assign({ spec: p, kind: k }, core.userData || {});
    /* カメラは実物が小さいので、既定で 1.8 倍に描く（模式的な大きさ。scale で変えられる） */
    if (C[k] && (p.scale != null || k === "camera")) core.scale.setScalar(p.scale ?? 1.8);
    if (p.pos) g.position.copy(V(p.pos)); else if (p.at) { const q = res(p.at); if (q) g.position.copy(q).add(p.offset ? V(p.offset) : new THREE.Vector3()); }
    if (p.rot) g.rotation.set(p.rot[0] * Math.PI / 180, p.rot[1] * Math.PI / 180, p.rot[2] * Math.PI / 180, "YXZ");
    const tgt = p.look_at != null ? res(p.look_at) : p.aim ? V(p.aim) : null; if (tgt) { g.lookAt(tgt); g.userData.target = tgt; }
    /* カメラ：光軸・視野・寸法を足す（世界座標の部品は g.userData.extras に入れる。scene に足すのは呼ぶ側） */
    if (k === "camera") { const c = p.color || "ok", ex = new THREE.Group(), P = g.position.clone(), rng = (p.range ?? (tgt ? P.distanceTo(tgt) / U * 1.15 : 1000)) * U;
      /* 視野は、対象の少し先（距離の 1.12 倍）まで描く。届く距離（range）は判定に使い、fov_draw:"range" と書いたときだけそこまで描く */
      const drawR = p.fov_draw === "range" || !tgt ? rng : Math.min(rng, P.distanceTo(tgt) * 1.12);
      if (p.fov) { const f = A.frustum(p.fov.h, p.fov.v, drawR, c, { opacity: p.fov_opacity }); f.userData.part = "fov"; g.add(f); }
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion), end = tgt || P.clone().add(fwd.clone().multiplyScalar(rng));
      if (p.axis !== false) { const axl = line([P, end], c, true); axl.userData.part = "axis"; ex.add(axl); }
      const want = p.dims || []; const D = new THREE.Group(); D.userData.part = "dims";
      const dt = p.dist_to != null ? res(p.dist_to) : tgt;   /* 距離を測る相手（既定は look_at の点） */
      if (dt && want.includes("distance")) D.add(dim.distance(P, dt, { label: p.dist_label ?? "距離", color: "ink", tint: hexs(c) }));
      if (want.includes("elev") || want.includes("pitch")) { const hz = fwd.clone().setY(0); if (hz.lengthSq() > 1e-9 && Math.abs(fwd.y) > 0.01) D.add(dim.angle(P, hz, fwd, { label: fwd.y > 0 ? "見上げ" : "見下ろし", r: Math.min(0.2, rng * 0.28), tint: hexs(c), color: c })); }
      if (tgt && (want.includes("azim") || want.includes("yaw"))) { const f = new THREE.Vector3(...(p.facing || (ctx.facing || [0, 0, 1]))).setY(0).normalize(), back = P.clone().sub(tgt).setY(0);
        if (back.lengthSq() > 1e-6 && f.angleTo(back) > 0.02) D.add(dim.angle(new THREE.Vector3(tgt.x, tgt.y, tgt.z), f, back, { label: "正面から " + (new THREE.Vector3().crossVectors(f, back).y > 0 ? "左" : "右"), r: Math.min(0.24, back.length() * 0.4), color: c, tint: hexs(c) })); }
      if (want.includes("height")) D.add(dim.height(P, { floor: (ctx.floor ?? 0) * U, tint: hexs(c) }));
      ex.add(D); g.userData.extras = ex; }
    if (p.label_ja && k !== "label") { const lb = A.label(p.short_ja && k === "camera" ? p.short_ja : p.label_ja, { px: p.label_px || 13, bold: k === "camera", tint: k === "camera" ? hexs(p.color || "ok") : null }); g.updateWorldMatrix(true, true); const bb = new THREE.Box3().setFromObject(core).applyMatrix4(g.matrixWorld.clone().invert()); const hd = k === "person" && core.userData.head; lb.position.set(hd ? hd.x : 0, (g.userData.center ? 0.075 : hd ? hd.y + 0.2 : bb.max.y + 0.04) / (g.scale.y || 1) + (p.label_dy || 0) * U, hd ? hd.z : 0); lb.userData.part = "name"; g.add(lb); }
    return g; }
  /* 名札（sizeAttenuation:false の Sprite）の大きさを、画面の px に合わせる。描く前に毎回呼ぶ（canvas の高さが変わると比率が変わるため） */
  function fitLabels(root, cam, viewH) { root.traverse(o => { if (!o.isSprite || !o.userData.label) return; const u = o.userData;
      if (cam.isPerspectiveCamera) { const k = 2 * Math.tan(cam.fov * Math.PI / 360) / viewH; o.scale.set(u.wpx * k, u.hpx * k, 1); o.material.sizeAttenuation = false; }
      else { const k = (cam.top - cam.bottom) / cam.zoom / viewH; o.scale.set(u.wpx * k, u.hpx * k, 1); o.material.sizeAttenuation = true; } }); }

  /* ---------- 3 面図（上面・側面・正面）と一覧表を SVG で作る ----------
     threeView({ objects:[build の戻り値…], cams:[{spec, group, info}], targets:[{id, label_ja, pos(Vector3)}], title, origin_ja })
     正投影。3 つの図は同じ縮尺。上面は上から見る（右が x、下が z＝前）。側面は右から見る（右が z＝前、上が y）。正面は前から見る（右が −x、上が y）。 */
  const hex = c => "#" + col(c).toString(16).padStart(6, "0");
  const hull = pts => { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
  const corners = o => { const out = []; o.updateWorldMatrix(true, true); let segs = null; o.traverse(m => { if (m.userData && m.userData.segs) segs = m.userData.segs; });
    if (segs) { segs().forEach(s => out.push(...(s.head ? [s.head.c.clone().add(new THREE.Vector3(0, s.head.r, 0)), s.head.c.clone().add(new THREE.Vector3(0, 0, s.head.r)), s.head.c.clone().add(new THREE.Vector3(s.head.r, 0, 0)), s.head.c.clone().add(new THREE.Vector3(-s.head.r, 0, 0))] : s.pts))); return out; }
    o.traverse(m => { if (!m.isMesh) return; let a = m; while (a && a !== o) { if (a.userData && a.userData.part) return; a = a.parent; } if (m.userData.part) return;
      const pa = m.geometry.getAttribute("position"), n = pa.count, st = Math.max(1, Math.floor(n / 240)); for (let i = 0; i < n; i += st) out.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld)); }); return out; };
  const VIEWS = [{ id: "top", ja: "上面図（上から見る。上が前）", f: v => [-v.x, -v.z] }, { id: "side", ja: "側面図（横から見る。右が前）", f: v => [v.z, -v.y] }, { id: "front", ja: "正面図（前から見る）", f: v => [-v.x, -v.y] }];
  function threeView(o) { const objs = o.objects || [], cams = o.cams || [], tg = o.targets || [], esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const data = []; objs.forEach(g => { const sp = g.userData.spec || {}; if (sp.kind === "camera") return; let segs = null; g.traverse(m => { if (m.userData && m.userData.segs) segs = m.userData.segs; });
      if (segs) { g.updateWorldMatrix(true, true); segs().forEach((sg, i) => data.push({ g: { userData: {} }, pts: sg.pts, spec: { color: "muted", label_ja: "" }, headC: sg.head })); return; }
      const pts = corners(g); if (pts.length) data.push({ g, pts, spec: sp }); });
    const fr = cams.map(c => { const g = c.group; g.updateWorldMatrix(true, true); const f = g.children.find(ch => ch.userData.part === "fov"); return { c, P: g.getWorldPosition(new THREE.Vector3()), far: f ? f.userData.far.map(p => p.clone().applyMatrix4(f.matrixWorld)) : [], T: g.userData.target || null }; });
    /* hulls：部品の代わりに、点の集まりをそのまま外形として描く（人体の骨格など）。[{pts:[Vector3…], color, label_ja, head:{c, r}}] */
    (o.hulls || []).forEach(h => data.push({ g: { userData: {} }, pts: h.pts, spec: { color: h.color || "muted", label_ja: h.label_ja }, headC: h.head }));
    const all = [].concat(...data.map(d => d.pts), ...fr.map(f => [f.P, ...(f.T ? [f.T] : [])]), tg.map(t => t.pos)); if (o.floor != null) all.push(new THREE.Vector3(0, o.floor * U, 0));
    const pw = o.panelW || 400, ph = o.panelH || 340, pad = 34, gap = 22, ext = VIEWS.map(v => { const q = all.map(v.f); return [Math.min(...q.map(a => a[0])), Math.max(...q.map(a => a[0])), Math.min(...q.map(a => a[1])), Math.max(...q.map(a => a[1]))]; });
    const sc = Math.min(...ext.map(e => Math.min((pw - pad * 2) / Math.max(1e-6, e[1] - e[0]), (ph - pad * 2 - 20) / Math.max(1e-6, e[3] - e[2]))));
    const INK = "#1d2530", MUT = "#6b7480", F = 'font-family="Noto Sans JP,system-ui,sans-serif"'; let s = "";
    const txt = (x, y, t, a, sz, c, w) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${F} font-size="${sz || 12}" fill="${c || INK}" text-anchor="${a || "start"}"${w ? ' font-weight="700"' : ""} paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">${esc(t)}</text>`;
    const tw = (t, sz) => [...String(t)].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? 1 : 0.58), 0) * sz;
    VIEWS.forEach((v, vi) => { const e = ext[vi], ox = vi * (pw + gap), cx = ox + pw / 2 - ((e[0] + e[1]) / 2) * sc, cy = 28 + (ph - 20) / 2 - ((e[2] + e[3]) / 2) * sc, M = p => { const q = v.f(p); return [cx + q[0] * sc, cy + q[1] * sc]; };
      s += `<rect x="${ox}" y="0" width="${pw}" height="${ph}" rx="10" fill="#fff" stroke="#d5d9df"/><clipPath id="tv${vi}"><rect x="${ox + 1}" y="26" width="${pw - 2}" height="${ph - 27}"/></clipPath>` + txt(ox + 12, 20, v.ja, "start", 13, INK, true) + `<g clip-path="url(#tv${vi})">`;
      const placed = [], place = (x, y, lines, c) => { const w = Math.max(...lines.map(l => tw(l, 11.5))) + 6, h = lines.length * 15 + 2;
        const cand = [[10, -10], [10, 12], [-10 - w, -10], [-10 - w, 12], [10, -10 - h], [-10 - w, -10 - h], [10, 30], [-10 - w, 30], [-w / 2, 16], [-w / 2, -14 - h]];
        let best = null; for (const [dx, dy] of cand) { const b = { l: x + dx, t: y + dy, r: x + dx + w, b: y + dy + h }; if (b.l < ox + 4 || b.r > ox + pw - 4 || b.t < 30 || b.b > ph - 26) continue; if (!placed.some(q => Math.min(b.r, q.r) - Math.max(b.l, q.l) > 0 && Math.min(b.b, q.b) - Math.max(b.t, q.t) > 0)) { best = b; break; } best = best || b; }
        best = best || { l: x + 10, t: y - 10, r: x + 10 + w, b: y - 10 + h }; placed.push(best); let o2 = "";
        lines.forEach((l, k) => o2 += txt(best.l + 3, best.t + 12 + k * 15, l, "start", 11.5, k === 0 && c ? c : INK, k === 0)); return o2; };
      if (v.id !== "top" && o.floor != null) { const y = M(new THREE.Vector3(0, o.floor * U, 0))[1]; s += `<path d="M${ox + 10} ${y.toFixed(1)} H${ox + pw - 10}" stroke="${MUT}" stroke-width="1.2"/>` + txt(ox + pw - 12, y + 14, "床", "end", 11, MUT); }
      data.forEach(d => { const h = hull(d.pts.map(M)), c = hex(d.spec.color || "muted"); s += `<polygon points="${h.map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ")}" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="1.2"/>`;
        if (d.g.userData.head) { const hd = M(d.g.localToWorld(d.g.userData.head.clone())); s += `<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="${(0.1 * sc).toFixed(1)}" fill="#e6c3a8" stroke="${INK}" stroke-width="1"/>`; }
        if (d.headC) { const hd = M(d.headC.c); s += `<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="${(d.headC.r * sc).toFixed(1)}" fill="#e6c3a8" stroke="${INK}" stroke-width="1"/>`; } });
      fr.forEach(f => { const c = hex(f.c.spec.color || "ok"), P = M(f.P); placed.push({ l: P[0] - 9, r: P[0] + 9, t: P[1] - 7, b: P[1] + 7 });
        if (f.far.length) { const h = hull([f.P, ...f.far].map(M)); s += `<polygon points="${h.map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ")}" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="1" stroke-dasharray="5 3"/>`; }
        if (f.T) { const T = M(f.T); s += `<path d="M${P[0].toFixed(1)} ${P[1].toFixed(1)} L${T[0].toFixed(1)} ${T[1].toFixed(1)}" stroke="${c}" stroke-width="1.6"/>`; }
        if (v.id !== "top" && o.floor != null) { const fy = M(new THREE.Vector3(f.P.x, o.floor * U, f.P.z)); s += `<path d="M${P[0].toFixed(1)} ${P[1].toFixed(1)} V${fy[1].toFixed(1)}" stroke="${c}" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>`; }
        s += `<rect x="${(P[0] - 7).toFixed(1)}" y="${(P[1] - 5).toFixed(1)}" width="14" height="10" rx="2" fill="${c}" stroke="${INK}" stroke-width="1"/>`; });
      tg.forEach(t => { const q = M(t.pos); placed.push({ l: q[0] - 6, r: q[0] + 6, t: q[1] - 6, b: q[1] + 6 }); s += `<path d="M${q[0] - 5} ${q[1]} h10 M${q[0]} ${q[1] - 5} v10" stroke="${INK}" stroke-width="1.6"/>`; });
      /* 文字：カメラごとに、名前と、この図で読める寸法をまとめて書く（上面図は左右の角度、側面図は上下の角度と高さ、正面図は高さ） */
      fr.forEach(f => { const i = f.c.info, P = M(f.P), c = hex(f.c.spec.color || "ok"), lines = [f.c.spec.short_ja || f.c.spec.id || "カメラ"];
        if (i) { lines.push("距離 " + fmtLen(i.distance * U)); if (v.id === "side") lines.push(Math.abs(i.elev) < 0.5 ? "水平" : (i.elev > 0 ? "見上げ " : "見下ろし ") + Math.abs(i.elev).toFixed(1) + "°"); if (v.id === "top") lines.push(Math.abs(i.azim) < 0.5 ? "正面" : "正面から" + (i.azim > 0 ? "左 " : "右 ") + Math.abs(i.azim).toFixed(1) + "°"); }
        if (v.id !== "top" && o.floor != null) lines.push("高さ " + fmtLen(f.P.y - o.floor * U)); s += place(P[0], P[1], lines, c); });
      tg.forEach(t => { const q = M(t.pos); s += place(q[0], q[1], [t.label_ja || t.id]); });
      data.forEach(d => { if (!d.spec.label_ja) return; const h = hull(d.pts.map(M)), m = h.reduce((a, q) => [a[0] + q[0] / h.length, a[1] + q[1] / h.length], [0, 0]), w = tw(d.spec.label_ja, 11);
        const b = { l: m[0] - w / 2, r: m[0] + w / 2, t: m[1] - 8, b: m[1] + 6 }; if (placed.some(q => Math.min(b.r, q.r) - Math.max(b.l, q.l) > 0 && Math.min(b.b, q.b) - Math.max(b.t, q.t) > 0)) return; placed.push(b); s += txt(m[0], m[1] + 4, d.spec.label_ja, "middle", 11, MUT); });
      s += "</g>";
      /* 縮尺と、この図の中の軸の向き */
      const nice = [50, 100, 200, 250, 500, 1000, 2000].map(x => x * U).find(x => x * sc >= 50) || 1000 * U, bx = ox + 14, by = ph - 12;
      s += `<path d="M${bx} ${by} h${(nice * sc).toFixed(1)} M${bx} ${by - 4} v8 M${(bx + nice * sc).toFixed(1)} ${by - 4} v8" stroke="${INK}" stroke-width="1.2"/>` + txt(bx + nice * sc + 6, by + 4, fmtLen(nice), "start", 11, MUT);
      const an = Object.assign({ x: "x", y: "y（上）", z: "z（前）" }, o.axes_names ? { x: "x（" + o.axes_names.x + "）", y: "y（" + o.axes_names.y + "）", z: "z（" + o.axes_names.z + "）" } : {}), gx = ox + pw - 44, gy = ph - 30;
      [["x", [1, 0, 0]], ["y", [0, 1, 0]], ["z", [0, 0, 1]]].forEach(([n, d]) => { const q = v.f(new THREE.Vector3(...d)); if (Math.hypot(q[0], q[1]) < 0.5) return; const ex = gx + q[0] * 20, ey = gy + q[1] * 20;
        s += `<path d="M${gx} ${gy} L${ex} ${ey}" stroke="${MUT}" stroke-width="1.2"/><circle cx="${ex}" cy="${ey}" r="2" fill="${MUT}"/>` + txt(ex + (q[0] < -0.5 ? -5 : q[0] > 0.5 ? 5 : 0), ey + (q[1] > 0.5 ? 13 : q[1] < -0.5 ? -5 : 4), an[n], q[0] < -0.5 ? "end" : q[0] > 0.5 ? "start" : "middle", 10.5, MUT); }); });
    /* 一覧表 */
    const W = VIEWS.length * pw + (VIEWS.length - 1) * gap; let y = ph + 34;
    if (cams.length) { const cols = [["カメラ", 150], ["位置（x, y, z）[" + unitName + "]", 190], ["対象", 90], ["距離", 100], ["上下の角度", 120], ["正面からの角度", 130], ["画角（横×縦）", 120], ["視野に入るか", 110], ["顔の幅の画素数", 120]], tw = cols.reduce((a, c) => a + c[1], 0), k = W / tw; let x = 0;
      s += `<rect x="0" y="${y - 18}" width="${W}" height="26" fill="#eef1f5"/>`; cols.forEach(c => { s += txt(x * k + 8, y, c[0], "start", 11.5, INK, true); x += c[1]; }); y += 26;
      cams.forEach(c => { const i = c.info, sp = c.spec; x = 0; const cells = [sp.label_ja || sp.id, sp.pos.map(v => Math.round(v)).join(", "), i ? (c.target_ja || "") : "—", i ? fmtLen(i.distance * U) : "—", i ? (Math.abs(i.elev) < 0.5 ? "水平" : (i.elev > 0 ? "見上げ " : "見下ろし ") + Math.abs(i.elev).toFixed(1) + "°") : "—",
          i ? (Math.abs(i.azim) < 0.5 ? "正面" : (i.azim > 0 ? "左 " : "右 ") + Math.abs(i.azim).toFixed(1) + "°") : "—", sp.fov ? sp.fov.h + "° × " + sp.fov.v + "°" : "—", i ? (i.inView ? (i.inRange ? "入る" : "入る（届く距離の外）") : "入らない") : "—", i && i.facePx ? "約 " + i.facePx + " px" : "—"];
        s += `<path d="M0 ${y + 8} H${W}" stroke="#d5d9df"/><rect x="2" y="${y - 10}" width="5" height="12" fill="${hex(sp.color || "ok")}"/>`; cells.forEach((t, j) => { s += txt(x * k + (j ? 8 : 12), y, t, "start", 11.5, j === 7 && i && !i.inView ? "#b23a48" : INK, j === 0); x += cols[j][1]; }); y += 26; }); }
    if (o.origin_ja) { s += txt(0, y + 4, o.origin_ja, "start", 11, MUT); y += 22; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${W + 8} ${y + 4}" role="img" aria-label="${esc(o.title || "3 面図")}">${s}</svg>`; }
  /* 部品の外形（視野・寸法・名札を除く）。視点を決めるときに使う */
  const bounds = objs => { const b = new THREE.Box3(); objs.forEach(o => corners(o).forEach(p => b.expandByPoint(p))); return b; };
  /* 名札の重なりを減らす：寸法 → カメラの名前 → そのほかの順に置き、先に置いた札と重なる「名前」の札は隠す。fitLabels のあとに呼ぶ */
  function declutter(root, cam, w, h) { const ls = []; root.updateMatrixWorld(true); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); root.traverse(o => { if (!o.isSprite || !o.userData.label) return; let vis = true, part = null, a = o; while (a) { if (a.visible === false && a !== o) vis = false; if (!part && a.userData && a.userData.part) part = a.userData.part; a = a.parent; } if (!vis) return;
      const p = o.getWorldPosition(new THREE.Vector3()).project(cam), u = o.userData, x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h, ax = u.anchor === "l" ? 0 : u.anchor === "r" ? 1 : 0.5;
      ls.push({ o, pri: part === "dims" || (o.parent && o.parent.userData.dim) || (o.parent && o.parent.userData.kind === "camera") ? 0 : 2, l: x - u.wpx * ax, r: x + u.wpx * (1 - ax), t: y - u.hpx / 2, b: y + u.hpx / 2 }); });
    ls.sort((a, b) => a.pri - b.pri); const kept = [], over = (q, k) => Math.min(q.r, k.r) - Math.max(q.l, k.l) > 2 && Math.min(q.b, k.b) - Math.max(q.t, k.t) > 2;
    ls.forEach(q => { const u = q.o.userData; if (u.cy0 == null) u.cy0 = q.o.center.y; q.o.center.y = u.cy0;
      if (q.pri === 0) { /* 寸法とカメラの名前は隠さず、重なったら下へずらす（最大 4 段） */ const hh = q.b - q.t; let n = 0; while (n < 4 && kept.some(k => over(q, k))) { n++; q.t += hh + 2; q.b += hh + 2; } q.o.center.y = u.cy0 + n * (hh + 2) / u.hpx; q.o.material.opacity = 1; kept.push(q); return; }
      const hit = kept.some(k => over(q, k)); q.o.material.opacity = hit ? 0 : 1; if (!hit) kept.push(q); }); }
  return { build, A, C, CATALOG, assetMaterial, dim, axes, grid, cameraInfo, fitLabels, declutter, bounds, threeView, V, U, unitName, fmtLen, col, PAL };
}
if (typeof module !== "undefined") module.exports = { createProps3D };
