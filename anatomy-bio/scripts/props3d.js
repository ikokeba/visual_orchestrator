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
 * 場面の部品（入口の絵で足した 42 種。原点は底面の中心。place・at・mid の使い分けは「追加の具体の部品」の冒頭）：
 *   道路・車・衛星：road car satellite beam gps_dots pin／部屋・家具：room sofa bookshelf round_table desk_office chair_office lab_bench／ロボット：robot_vac marker sight
 *   顕微鏡：microscope glass_slide brownian_track loupe／腕時計：wristwatch／実験器具：test_tube_rack flask dropper sugar_pile stopwatch polarimeter aquarium electrode_stand amplifier oscilloscope
 *   室内・空調・卓上ロボット：packs/indoor.js・packs/deskrobot.js（部品パック。一覧は packs/registry.json）
 *   計測：mic_stand recorder drum_recorder seismograph spectrum_monitor sound_waves／天気・地形：terrain sky_cloud storm weather_map butterfly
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
  const mat = opt.material || ((c, o) => new (o && o.clearcoat != null ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(Object.assign({ color: col(c), roughness: 0.62, metalness: 0.05 }, o || {})));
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
  const PACK_KINDS = [];
  const dk = "dark", C = {
    camera: (p) => { const c = p.color || "dark", g = grp(at(A.rbox(0.07, 0.045, 0.05, c, 0.008), 0, -0.0225, 0), (() => { const l = A.cyl(0.017, 0.022, "ink"); l.rotation.x = Math.PI / 2; l.position.set(0, 0, 0.036); return l; })(),
        (() => { const l = A.cyl(0.011, 0.004, "glass", { roughness: 0.1, metalness: 0.4 }); l.rotation.x = Math.PI / 2; l.position.set(0, 0, 0.048); return l; })()); g.userData.center = true; return g; },
    lens: () => grp(A.cyl(0.03, 0.05, dk), at(A.cyl(0.026, 0.004, "glass", { roughness: 0.1 }), 0, 0.05, 0)),
    led: (p) => grp(A.cyl(0.006, 0.004, "muted"), at(A.sphere(0.006, p.color || "wine", { emissive: col(p.color || "wine"), emissiveIntensity: 0.9 }), 0, 0.002, 0)),
    photodiode: () => grp(A.box(0.012, 0.004, 0.012, dk), at(A.box(0.008, 0.001, 0.008, "glass", { roughness: 0.15 }), 0, 0.004, 0)),
    pc: () => grp(A.rbox(0.18, 0.42, 0.42, dk, 0.012), at(A.box(0.14, 0.004, 0.002, "muted"), 0, 0.33, 0.211), at(A.cyl(0.008, 0.003, "ok", { emissive: PAL.ok, emissiveIntensity: 0.8 }), 0.05, 0.37, 0.211)),
    laptop: () => { const g = grp(A.rbox(0.32, 0.016, 0.22, "muted", 0.01), (() => { const s = grp(A.box(0.32, 0.2, 0.008, dk), at(A.box(0.29, 0.17, 0.002, "navy", { emissive: PAL.navy, emissiveIntensity: 0.35 }), 0, 0.015, 0.005)); s.position.set(0, 0.016, -0.105); s.rotation.x = -0.28; return s; })()); g.userData.lens = new THREE.Vector3(0, 0.203, -0.153); g.userData.top = new THREE.Vector3(0, 0.208, -0.16); return g; },   /* 点 lens は画面の上の内蔵カメラ */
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
  /* ---------- 追加の具体の部品（道路・車・衛星・家具・顕微鏡・実験器具・計測器・天気など）----------
     規約：どの部品も原点は底面の中心。位置を決めるには次の 3 つを使い分ける。
       at(o,x,y,z)    いまの位置からずらす（A.* のような底面原点の部品の中の組み合わせ）
       mid(o,x,y,z)   中心が原点の形（three の Mesh）の中心を絶対位置に置く
       place(o,x,y,z) 底面の中心を (x,y,z) に置く（どちらの原点の物にも使える。底面原点の部品に mid を使うと沈むので、迷ったらこれ）
     例外（底面ではない原点）：wristwatch＝手首の中心（axis・up で向きを決める）、satellite＝本体の中心（宙に浮く物）、beam・sight＝始点（from・to は絶対位置）、brownian_track＝軌跡の面の高さ（粒を載せる面に置く）。
     定義（JSON）の k（倍率）・scale・color・paint・emph・gray に対応。光る・透ける・模様つきの面は gray:true でも灰色に潰さない（userData.keep か、map・透明・頂点色の材質）。 */
  const place = (o, x, y, z) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
    o.position.x += (x ?? 0) - c.x; o.position.y += (y ?? 0) - b.min.y; o.position.z += (z ?? 0) - c.z; return o; };
  {
  const PM = (c, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: col(c), roughness: 0.55, metalness: 0.0 }, o || {}));
  const M = PM, msh = (geo, m) => new THREE.Mesh(geo, m);
  const mid = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const rnd = seed => { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const gauss = r => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const tex = (w, h, draw, rep) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d"), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const cylX = (r, len, c, o, r2) => { const m = msh(new THREE.CylinderGeometry(r2 ?? r, r, len, 32), M(c, o)); m.rotation.z = Math.PI / 2; return m; };
  const cylY = (r, h, c, o, r2) => at(msh(new THREE.CylinderGeometry(r2 ?? r, r, h, 32), M(c, o)), 0, h / 2, 0);
  const keep = m => { m.userData.keep = true; return m; };

  /* ---- cm の場面用の道具（実験器具・計測器・天気の部品。cm で組み、最後に 0.01 倍してメートルにする） ---- */
  const CC = { grey1: "#d6d6d3", grey2: "#bdbdbb", grey3: "#9c9fa4", grey4: "#6d7178", ink: "#2a2e36", white: "#f4f3ef", wood: "#cdb08a", orange: "#e8711f", blue: "#2f6fd0", blueL: "#8db3ea", steel: "#b5bac2" };
  const smat = (c, o) => { o = o || {}; const tr = o.opacity !== undefined && o.opacity < 1, m = new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0, transparent: tr, opacity: o.opacity ?? 1, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide }); if (tr) m.depthWrite = o.depthWrite ?? false; return m; };
  const spl = (m, p, r) => { if (p) m.position.set(...p); if (r) m.rotation.set(...r.map(d => d * Math.PI / 180)); return m; };
  const rbxGeo = (w, h, d, b) => { b = Math.min(b, w / 2.01, h / 2.01, d / 2.01); const s = new THREE.Shape(), x = (w - 2 * b) / 2, y = (h - 2 * b) / 2; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * b) / 2); return g; };
  const S = {
    mat: smat, grp, CC,
    box: (w, h, d, c, p, o, r) => { o = o || {}; return spl(msh(o.round ? rbxGeo(w, h, d, o.round) : new THREE.BoxGeometry(w, h, d), typeof c === "string" ? smat(c, o) : c), p, r); },
    cyl: (r, h, c, p, o, rot, r2) => { o = o || {}; return spl(msh(new THREE.CylinderGeometry(r2 ?? r, r, h, o.seg ?? 40), typeof c === "string" ? smat(c, o) : c), p, rot); },
    sph: (r, c, p, o, s) => { const m = spl(msh(new THREE.SphereGeometry(r, 40, 28), typeof c === "string" ? smat(c, o || {}) : c), p); if (s) m.scale.set(...s); return m; },
    lathe: (pts, c, p, o, rot) => { o = o || {}; return spl(msh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), o.seg ?? 48), typeof c === "string" ? smat(c, Object.assign({ side: THREE.DoubleSide }, o)) : c), p, rot); },
    tube: (pts, r, c, o) => { o = o || {}; const cu = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, "catmullrom", o.tension ?? 0.5); return msh(new THREE.TubeGeometry(cu, o.segs ?? 64, r, 14, false), typeof c === "string" ? smat(c, o) : c); },
    rod: (a, b, r, c, o) => { o = o || {}; const A0 = new THREE.Vector3(...a), B0 = new THREE.Vector3(...b), d = B0.clone().sub(A0), L = d.length(), m = msh(new THREE.CylinderGeometry(o.r2 ?? r, r, L, 20), typeof c === "string" ? smat(c, o) : c);
      m.position.copy(A0.clone().add(B0).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; },
    put: (o, x, y, z) => { o.position.set(x, y, z); return o; },
    screen: (pw, ph, tw, th, draw) => keep(msh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex(tw, th, draw) }))),   /* 文字なしの画面（幅 pw・高さ ph、画の大きさ tw×th。draw(ctx,w,h)） */
  };
  /* cm で組んだ部品を、メートルにして底面の中心を原点にそろえる */
  const fin = (g, p) => { const w = new THREE.Group(); g.scale.setScalar(0.01 * (p.k || 1)); w.add(g); place(w, 0, 0, 0); return w; };
  /* ===== 道路：アスファルトの粒・中央の破線・路肩の線・縁石。長さは x。size:[長さ,幅]（mm） ===== */
  C.road = p => {
    const [L, W] = (p.size || [5000, 1900]).map(v => v * U), g = new THREE.Group();
    const asp = tex(1024, 512, (x, w, h) => { x.fillStyle = "#8d939c"; x.fillRect(0, 0, w, h); const r = rnd(7); for (let i = 0; i < 26000; i++) { const v = 120 + r() * 60 | 0; x.fillStyle = `rgba(${v},${v + 3},${v + 8},.35)`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }, [L / 2.2, W / 1.1]);
    asp.repeat.set(Math.max(1, L / 1.6), Math.max(1, W / 0.8));
    const road = msh(new THREE.BoxGeometry(L, 0.04, W), M("#ffffff", { map: asp, roughness: 0.92 })); road.position.y = 0.02; g.add(road);
    const paint = (len, wid, x, z) => { const b = msh(new THREE.BoxGeometry(len, 0.003, wid), M("#eef0f3", { roughness: 0.7 })); b.position.set(x, 0.0415, z); return b; };
    const dash = 0.9, gap = 0.7; for (let x = -L / 2 + 0.6; x < L / 2 - dash; x += dash + gap) g.add(paint(dash, 0.1, x + dash / 2, 0));
    g.add(paint(L, 0.1, 0, W / 2 - 0.22), paint(L, 0.1, 0, -W / 2 + 0.22));
    [-1, 1].forEach(s => { const side = msh(new THREE.BoxGeometry(L, 0.14, 0.7), M("#c9ced6", { roughness: 0.8 })); side.position.set(0, 0.07, s * (W / 2 + 0.35)); g.add(side);
      const cur = msh(new THREE.BoxGeometry(L, 0.16, 0.12), M("#dfe3e8", { roughness: 0.6 })); cur.position.set(0, 0.08, s * (W / 2 + 0.06)); g.add(cur); });
    g.userData.floorTop = 0.04; return g;
  };

  /* ===== 車：セダン形（側面の輪郭を押し出し）。前は +z。paint で車体の色（既定は灰色）。k で倍率 ===== */
  C.car = p => {
    const k = p.k || 1, paint = p.paint || "#9aa3b0", g = new THREE.Group(), car = new THREE.Group();
    const prof = pts => { const cu = new THREE.CatmullRomCurve3(pts.map(([z, y]) => new THREE.Vector3(z, y, 0)), true, "catmullrom", 0.12); return new THREE.Shape(cu.getPoints(90).map(v => new THREE.Vector2(v.x, v.y))); };
    const ext = (shape, width, bev) => { const geo = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 4 }); geo.translate(0, 0, -(width - 2 * bev) / 2); geo.rotateY(-Math.PI / 2); return geo; };
    const body = msh(ext(prof([[-2.2, 0.36], [-2.26, 0.72], [-1.95, 0.95], [-1.4, 1.0], [-0.95, 1.0], [1.1, 1.0], [1.65, 0.93], [2.1, 0.82], [2.27, 0.62], [2.2, 0.36], [1.7, 0.3], [-1.7, 0.3]]), 1.8, 0.07), M(paint, { roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12 }));
    body.position.y = 0.0; car.add(body);
    const glassM = M("#3a4a5c", { roughness: 0.06, metalness: 0.35, clearcoat: 1 });
    const cab = msh(ext(prof([[-1.35, 0.98], [-0.95, 1.38], [-0.6, 1.5], [0.45, 1.5], [0.85, 1.38], [1.2, 0.98], [0.2, 0.96], [-0.6, 0.96]]), 1.7, 0.05), glassM); car.add(cab);
    const roof = msh(ext(prof([[-0.95, 1.49], [-0.6, 1.545], [0.45, 1.545], [0.78, 1.49], [0.45, 1.46], [-0.6, 1.46]]), 1.72, 0.04), M(paint, { roughness: 0.32, metalness: 0.35, clearcoat: 1 })); car.add(roof);
    /* 車輪：タイヤ・ホイール・ハブ */
    [[-1.33, 1], [-1.33, -1], [1.35, 1], [1.35, -1]].forEach(([z, s]) => { const w = new THREE.Group(); w.add(cylX(0.34, 0.24, "#1d2127", { roughness: 0.9 }), cylX(0.22, 0.25, "#c7ccd4", { metalness: 0.9, roughness: 0.3 }), cylX(0.07, 0.27, "#5b6370", { metalness: 0.8, roughness: 0.4 }));
      for (let i = 0; i < 5; i++) { const sp = msh(new THREE.BoxGeometry(0.255, 0.035, 0.18), M("#9aa3b0", { metalness: 0.9, roughness: 0.35 })); sp.rotation.x = i * Math.PI * 2 / 5; w.add(sp); }
      w.position.set(s * 0.82, 0.34, z); car.add(w); });
    /* ライトと GPS の受信器（屋根。青） */
    [-0.62, 0.62].forEach(x => { car.add(mid(msh(new THREE.BoxGeometry(0.34, 0.1, 0.05), M("#fff6dc", { emissive: 0xfff2c8, emissiveIntensity: 0.7 })), x, 0.66, 2.24)); car.add(mid(msh(new THREE.BoxGeometry(0.3, 0.08, 0.04), M("#9c2b2b", { emissive: 0x7a1a1a, emissiveIntensity: 0.4 })), x, 0.7, -2.27)); });
    const ant = msh(new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M("#1f4e8c", { roughness: 0.3 })); ant.position.set(0, 1.545, -0.15); car.add(ant);
    car.scale.setScalar(k); g.add(car); g.userData.antenna = new THREE.Vector3(0, 1.62 * k, -0.15 * k); return g;
  };

  /* ===== 衛星：金属の箱・太陽電池パネル 2 枚（格子）・パラボラ。k で倍率（図では実物より大きく描く）。前（地球向き）は -y ===== */
  C.satellite = p => {
    const k = p.k || 1, g = new THREE.Group(), s = new THREE.Group();
    const foil = M("#d3d8df", { metalness: 0.85, roughness: 0.32 });
    s.add(mid(msh(new THREE.BoxGeometry(1.0, 1.0, 1.2), foil), 0, 0, 0));
    s.add(mid(msh(new THREE.BoxGeometry(1.04, 0.1, 1.24), M("#3c4450", { metalness: 0.4, roughness: 0.5 })), 0, 0.45, 0));
    const cells = tex(512, 256, (x, w, h) => { x.fillStyle = "#1c3e78"; x.fillRect(0, 0, w, h); x.strokeStyle = "#8fb0e0"; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * w / 8, 0); x.lineTo(i * w / 8, h); x.stroke(); } for (let j = 0; j <= 4; j++) { x.beginPath(); x.moveTo(0, j * h / 4); x.lineTo(w, j * h / 4); x.stroke(); } });
    [-1, 1].forEach(sd => { const arm = cylX(0.035, 0.7, "#9aa3b0", { metalness: 0.8 }); arm.position.set(sd * 0.85, 0, 0); s.add(arm);
      const panel = msh(new THREE.BoxGeometry(2.6, 0.04, 1.1), [M("#2a3340"), M("#2a3340"), M("#ffffff", { map: cells, metalness: 0.5, roughness: 0.25 }), M("#2a3340"), M("#2a3340"), M("#2a3340")]); panel.position.set(sd * 2.45, 0, 0); s.add(panel);
      const frame = msh(new THREE.BoxGeometry(2.66, 0.02, 1.16), M("#c3c9d2", { metalness: 0.8 })); frame.position.set(sd * 2.45, -0.03, 0); s.add(frame); });
    const dish = msh(new THREE.SphereGeometry(0.42, 32, 12, 0, Math.PI * 2, 0, 0.95), M("#eef0f3", { metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide })); dish.rotation.x = Math.PI; dish.position.set(0, -0.78, 0); s.add(dish);
    s.add(at(cylY(0.03, 0.34, "#9aa3b0", { metalness: 0.8 }), 0, -0.68, 0)); const feed = cylY(0.02, 0.2, "#9aa3b0", { metalness: 0.8 }); feed.position.set(0, -0.98, 0); s.add(feed);
    s.add(at(cylY(0.02, 0.5, "#9aa3b0", { metalness: 0.8 }), 0.3, 0.5, 0.3));
    s.scale.setScalar(k); g.add(s); g.userData.center = new THREE.Vector3(0, 0, 0); return g;
  };

  /* ===== 視線の円錐：from から to へ、from で細く to で広がる半透明の円錐＋芯の線。from・to は mm（絶対位置）。color・r（広がり半径 mm）・op ===== */
  C.beam = p => {
    const a = new THREE.Vector3(...p.from).multiplyScalar(U), b = new THREE.Vector3(...p.to).multiplyScalar(U), d = b.clone().sub(a), L = d.length(), r = (p.r ?? 160) * U, g = new THREE.Group();
    const cone = msh(new THREE.CylinderGeometry(r, 0.006, L, 40, 1, true), new THREE.MeshBasicMaterial({ color: col(p.color || "#1f4e8c"), transparent: true, opacity: p.op ?? 0.15, side: THREE.DoubleSide, depthWrite: false }));
    cone.position.y = L / 2; cone.userData.noShadow = true; g.add(cone);
    const core = msh(new THREE.CylinderGeometry(p.core ?? 0.012, p.core ?? 0.012, L, 10), new THREE.MeshBasicMaterial({ color: col(p.color || "#1f4e8c"), transparent: true, opacity: 0.85 })); core.position.y = L / 2; g.add(core);
    g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.userData.noShadow = true; g.userData.keepPos = true; return g;
  };

  /* ===== GPS の点列：毎回ずれる位置。中心のまわりに正規分布で n 個（sigma は m 単位でなく mm）。seed で固定。青。 ===== */
  C.gps_dots = p => {
    const g = new THREE.Group(), r = rnd(p.seed || 8), n = p.n || 14, sg = (p.sigma ?? 500) * U, rad = (p.dot ?? 70) * U, c = p.color || "#1f4e8c";
    const sx = p.sx ?? 1, sz = p.sz ?? 1;
    for (let i = 0; i < n; i++) { const x = gauss(r) * sg * sx, z = gauss(r) * sg * sz; const dot = msh(new THREE.SphereGeometry(rad, 24, 16), M(c, { roughness: 0.25, clearcoat: 1 })); dot.position.set(x, rad * 0.9, z); g.add(dot);
      const ring = msh(new THREE.RingGeometry(rad * 1.35, rad * 1.8, 32), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.002, z); ring.userData.noShadow = true; g.add(ring); }
    return g;
  };

  /* ===== ピン：動きと合わせて出した位置（橙）。先端が原点。k で倍率 ===== */
  C.pin = p => {
    const k = p.k || 1, c = p.color || "#c8571b", g = new THREE.Group(), h = 0.9 * k, r = 0.28 * k;
    g.add(at(msh(new THREE.ConeGeometry(r * 0.85, h, 40), M(c, { roughness: 0.28, clearcoat: 1 })), 0, h / 2, 0)); g.children[0].rotation.x = Math.PI; g.children[0].position.y = h / 2;
    const head = msh(new THREE.SphereGeometry(r, 40, 24), M(c, { roughness: 0.28, clearcoat: 1 })); head.position.y = h + r * 0.55; g.add(head);
    const hole = msh(new THREE.SphereGeometry(r * 0.38, 20, 12), M("#fff4ea", { roughness: 0.4 })); hole.position.set(0, h + r * 0.55, r * 0.78); hole.scale.z = 0.5; g.add(hole);
    const ring = msh(new THREE.RingGeometry(r * 1.1, r * 1.5, 40), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004; ring.userData.noShadow = true; g.add(ring);
    return g;
  };

  /* ===== 部屋：木目調の床（灰色）・幅木つきの壁。walls:["back","right"] で立てる壁。size:[幅,奥行]（mm） ===== */
  C.room = p => {
    const [W, D] = (p.size || [4600, 3600]).map(v => v * U), H = (p.wall_h ?? 1500) * U, g = new THREE.Group(), walls = p.walls || ["back", "right"];
    const pl = tex(1024, 1024, (x, w, h) => { const r = rnd(3); for (let i = 0; i < 12; i++) { const v = 150 + (r() * 22 | 0); x.fillStyle = `rgb(${v},${v + 2},${v + 6})`; x.fillRect(0, i * h / 12, w, h / 12); x.fillStyle = "rgba(60,66,76,.18)"; x.fillRect(0, i * h / 12, w, 2); for (let j = 0; j < 3; j++) { const px = r() * w; x.fillRect(px, i * h / 12, 2, h / 12); } for (let j = 0; j < 90; j++) { x.fillStyle = `rgba(90,96,106,${0.03 + r() * 0.05})`; x.fillRect(r() * w, i * h / 12 + r() * h / 12, 30 + r() * 120, 1); } } }, [W / 2.4, D / 2.4]);
    g.add(mid(msh(new THREE.BoxGeometry(W, 0.03, D), M("#ffffff", { map: pl, roughness: 0.7 })), 0, 0.015, 0));
    const wallM = M("#eceef2", { roughness: 0.95 }), baseM = M("#c3c9d1", { roughness: 0.6 });
    if (walls.includes("back")) { g.add(mid(msh(new THREE.BoxGeometry(W + 0.12, H, 0.06), wallM), 0, H / 2 + 0.03, -D / 2 - 0.03), mid(msh(new THREE.BoxGeometry(W, 0.1, 0.02), baseM), 0, 0.08, -D / 2 + 0.01)); }
    if (walls.includes("right")) { g.add(mid(msh(new THREE.BoxGeometry(0.06, H, D + 0.12), wallM), W / 2 + 0.03, H / 2 + 0.03, 0), mid(msh(new THREE.BoxGeometry(0.02, 0.1, D), baseM), W / 2 - 0.01, 0.08, 0)); }
    if (walls.includes("left")) { g.add(mid(msh(new THREE.BoxGeometry(0.06, H, D + 0.12), wallM), -W / 2 - 0.03, H / 2 + 0.03, 0), mid(msh(new THREE.BoxGeometry(0.02, 0.1, D), baseM), -W / 2 + 0.01, 0.08, 0)); }
    g.userData.floorTop = 0.03; return g;
  };

  /* ===== 家具（灰色。c で色を変えられる） ===== */
  C.sofa = p => { const c = p.color || "#7d8795", g = new THREE.Group(), W = 1.9, D = 0.85, m = { roughness: 0.9 };
    g.add(at(A.rbox(W, 0.3, D, c, 0.06, m), 0, 0.08, 0)); [0.05, 0.1].forEach(() => 0);
    [-1, 1].forEach(s => g.add(at(A.rbox(0.2, 0.34, D, c, 0.07, m), s * (W / 2 - 0.1), 0.2, 0)));
    g.add(at(A.rbox(W, 0.5, 0.22, c, 0.08, m), 0, 0.2, -D / 2 + 0.11));
    [-1, 1].forEach(s => { g.add(at(A.rbox(0.77, 0.16, 0.6, "#9aa4b1", 0.07, m), s * 0.39, 0.38, 0.08)); g.add(at(A.rbox(0.72, 0.4, 0.2, "#9aa4b1", 0.08, m), s * 0.39, 0.4, -D / 2 + 0.3)); });
    [[-0.85, -0.34], [0.85, -0.34], [-0.85, 0.34], [0.85, 0.34]].forEach(([x, z]) => g.add(at(A.cyl(0.03, 0.08, "#5b6370"), x, 0, z))); return g; };
  C.bookshelf = p => { const c = p.color || "#d9dde3", g = new THREE.Group(), W = 1.0, H = 1.9, D = 0.34, r = rnd(5);
    g.add(at(A.box(0.04, H, D, c), -W / 2 + 0.02, 0, 0), at(A.box(0.04, H, D, c), W / 2 - 0.02, 0, 0), at(A.box(W, H, 0.02, "#6b7480"), 0, 0, -D / 2 + 0.01));
    const ys = [0.02, 0.4, 0.78, 1.16, 1.54, H - 0.04]; ys.forEach(y => g.add(at(A.box(W, 0.04, D, c), 0, y, 0)));
    const bc = ["#5b6370", "#8a93a0", "#4a5260", "#aab2be", "#6b7480"]; for (let s = 0; s < 4; s++) { let x = -W / 2 + 0.07; while (x < W / 2 - 0.1) { const w = 0.03 + r() * 0.035, h = 0.22 + r() * 0.12; g.add(at(A.box(w, h, 0.22, bc[(r() * 5) | 0]), x + w / 2, ys[s] + 0.04, -0.02)); x += w + 0.004; if (r() < 0.12) x += 0.1; } }
    return g; };
  C.round_table = p => { const c = p.color || "#d3d8df", g = new THREE.Group(); g.add(at(A.cyl(0.4, 0.04, c), 0, 0.46, 0), at(A.cyl(0.05, 0.46, "#8f98a5"), 0, 0, 0), at(A.cyl(0.26, 0.03, "#8f98a5"), 0, 0, 0)); return g; };
  C.desk_office = p => { const c = p.color || "#a9b1bd", g = new THREE.Group(), W = 1.5, D = 0.7;
    g.add(at(A.rbox(W, 0.04, D, c, 0.01), 0, 0.72, 0)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(at(A.box(0.05, 0.72, 0.05, "#7f8896"), a * (W / 2 - 0.05), 0, b * (D / 2 - 0.05))));
    g.add(at(A.box(0.45, 0.5, D - 0.12, "#a4acb8"), W / 2 - 0.3, 0.22, 0), at(A.box(0.4, 0.14, 0.01, "#6b7480"), W / 2 - 0.3, 0.52, D / 2 - 0.06), at(A.box(W - 0.5, 0.4, 0.02, "#8f98a5"), -0.2, 0.3, -D / 2 + 0.08)); return g; };
  C.chair_office = p => { const c = p.color || "#8f98a5", g = new THREE.Group(); g.add(at(A.cyl(0.03, 0.4, "#5b6370"), 0, 0.06, 0), at(A.rbox(0.46, 0.07, 0.46, c, 0.05), 0, 0.45, 0), at(A.rbox(0.44, 0.5, 0.07, c, 0.05), 0, 0.5, -0.22));
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, leg = A.box(0.28, 0.03, 0.04, "#5b6370"); leg.position.set(Math.cos(a) * 0.14, 0.03, Math.sin(a) * 0.14); leg.rotation.y = -a; g.add(leg, at(A.sphere(0.025, "#2b323c"), Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27)); } return g; };

  /* ===== 掃除ロボット：円盤（直径 0.34 m）・バンパー・上の円筒（距離を測る装置）・ボタン。color で本体の色（強調） ===== */
  C.robot_vac = p => { const k = p.k || 1, c = p.color || "#c8571b", g = new THREE.Group(), r = new THREE.Group();
    r.add(at(cylY(0.17, 0.085, c, { roughness: 0.3, clearcoat: 1 }), 0, 0.012, 0));
    const bump = msh(new THREE.TorusGeometry(0.172, 0.014, 12, 60, Math.PI * 1.1), M("#2b323c", { roughness: 0.6 })); bump.rotation.x = Math.PI / 2; bump.rotation.z = -Math.PI * 0.05 - Math.PI * 0.55; bump.position.y = 0.05; r.add(bump);
    r.add(at(cylY(0.05, 0.03, "#2b323c", { roughness: 0.4 }), 0, 0.097, 0.03), at(cylY(0.038, 0.012, "#5b6370", { metalness: 0.8 }), 0, 0.127, 0.03));
    r.add(at(cylY(0.022, 0.006, "#fff4ea", { emissive: 0xffe0c8, emissiveIntensity: 0.5 }), 0, 0.097, -0.08));
    r.add(at(cylY(0.17, 0.012, "#2b323c"), 0, 0.0, 0)); r.scale.setScalar(k); g.add(r); g.userData.top = new THREE.Vector3(0, 0.13 * k, 0.03 * k); return g; };
  /* 目印：家具の上の小さな物（橙の円錐の旗）。 */
  C.marker = p => { const k = p.k || 1, c = p.color || "#c8571b", g = new THREE.Group(); g.add(at(cylY(0.05 * k, 0.012 * k, "#5b6370"), 0, 0, 0), at(cylY(0.007 * k, 0.2 * k, "#5b6370"), 0, 0, 0));
    const flag = msh(new THREE.ConeGeometry(0.07 * k, 0.15 * k, 4), M(c, { roughness: 0.3, clearcoat: 1 })); flag.rotation.z = -Math.PI / 2; flag.position.set(0.075 * k, 0.17 * k, 0); g.add(flag); return g; };
  /* 視線：ロボットから目印への細い円錐（from・to は mm） */
  C.sight = p => C.beam(Object.assign({ r: 55, op: 0.2 }, p));

  /* ===== 顕微鏡：台・アーム・載物台・回転台と対物レンズ・双眼の鏡筒と接眼レンズ・ピント合わせの輪。前（使う人の側）は +z。 ===== */
  C.microscope = p => { const k = p.k || 1, g = new THREE.Group(), m = new THREE.Group(), paint = p.paint || "#b4bbc6", dark = "#2b323c", met = { metalness: 0.9, roughness: 0.3 };
    const P = { roughness: 0.35, metalness: 0.2, clearcoat: 0.6 };
    m.add(at(A.rbox(0.2, 0.045, 0.26, paint, 0.03, P), 0, 0, 0));
    m.add(at(A.rbox(0.06, 0.4, 0.06, paint, 0.025, P), 0, 0.03, -0.085));
    m.add(at(A.rbox(0.07, 0.07, 0.16, paint, 0.025, P), 0, 0.37, -0.04));
    m.add(at(A.rbox(0.045, 0.045, 0.07, paint, 0.015, P), 0, 0.2, -0.045));
    /* 載物台（スライドを載せる板）・留め金 */
    m.add(at(A.rbox(0.13, 0.012, 0.115, dark, 0.006, { roughness: 0.5 }), 0, 0.19, 0.03));
    m.add(at(A.box(0.004, 0.006, 0.07, "#c7ccd4", { metalness: 0.9 }), -0.034, 0.202, 0.03), at(A.box(0.004, 0.006, 0.07, "#c7ccd4", { metalness: 0.9 }), 0.034, 0.202, 0.03));
    m.add(at(cylY(0.016, 0.01, "#fff6dc", { emissive: 0xfff2c8, emissiveIntensity: 0.6 }), 0, 0.045, 0.06));
    /* 回転台と対物レンズ 3 本 */
    m.add(at(cylY(0.032, 0.025, "#4a5260", met), 0, 0.3, 0.0));
    [[0, 0.03], [-0.032, -0.01], [0.032, -0.01]].forEach(([x, z], i) => { const o = new THREE.Group(); o.add(at(cylY(0.013, 0.045, i ? "#2b323c" : "#cfd4db", met, 0.008), 0, 0, 0)); o.add(at(cylY(0.014, 0.008, i ? "#c8571b" : "#1f4e8c", { roughness: 0.4 }), 0, 0.034, 0)); o.position.set(x, 0.244, z + 0.0); if (i) o.rotation.z = x < 0 ? 0.5 : -0.5; if (i === 0) o.position.z = 0.04; m.add(o); });
    /* 双眼の鏡筒（使う人の側へ傾ける） */
    [-0.026, 0.026].forEach(x => { const t = new THREE.Group(); t.add(at(cylY(0.022, 0.11, paint, P), 0, 0, 0), at(cylY(0.016, 0.05, dark, { roughness: 0.5 }), 0, 0.11, 0), at(cylY(0.021, 0.014, "#1d2127", { roughness: 0.9 }), 0, 0.158, 0)); t.position.set(x, 0.4, -0.03); t.rotation.x = 0.55; m.add(t); });
    /* ピント合わせの輪（両側） */
    [-1, 1].forEach(s => { m.add(mid(cylX(0.026, 0.022, "#4a5260", { roughness: 0.6 }), s * 0.05, 0.1, -0.085)); m.add(mid(cylX(0.016, 0.03, "#7f8896", met), s * 0.065, 0.1, -0.085)); });
    m.scale.setScalar(k); g.add(m); g.userData.stage = new THREE.Vector3(0, 0.196 * k, 0.03 * k); return g; };
  /* スライドグラス＋水の滴（半透明のガラスと水）。底面が載物台の上面。 */
  C.glass_slide = p => { const k = p.k || 1, g = new THREE.Group(), s = new THREE.Group();
    s.add(mid(msh(new THREE.BoxGeometry(0.075, 0.0012, 0.026), M("#dff0ff", { transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false })), 0, 0.0006, 0));
    const d = msh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M("#6aa6e8", { transparent: true, opacity: 0.55, roughness: 0.02, clearcoat: 1, depthWrite: false })); d.scale.set(0.0085, 0.0028, 0.0085); d.position.y = 0.0012; s.add(d);
    s.scale.setScalar(k); g.add(s); return g; };
  /* 粒の軌跡：ランダムウォークの細い管（橙）と、途中の点・今の粒。size は軌跡の広がり、n 歩、seed で固定（mm）。高さは y 方向に固定（平面の動き）。 */
  C.brownian_track = p => { const g = new THREE.Group(), r = rnd(p.seed || 12), n = p.n || 18, step = (p.step ?? 30) * U, w = (p.span ?? 90) * U, rad = (p.r ?? 3) * U, c = p.color || "#c8571b", pts = []; let x = 0, z = 0;
    for (let i = 0; i <= n; i++) { pts.push(new THREE.Vector3(x, 0, z)); let a = r() * Math.PI * 2, l = step * (0.4 + r() * 0.9); x = Math.max(-w, Math.min(w, x + Math.cos(a) * l)); z = Math.max(-w * 0.7, Math.min(w * 0.7, z + Math.sin(a) * l)); }
    const tube = msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1), n * 14, rad, 10, false), M(c, { roughness: 0.3, emissive: new THREE.Color(col(c)), emissiveIntensity: 0.25 })); g.add(tube);
    pts.forEach((q, i) => { if (i > 0 && i < pts.length - 1) { const b = msh(new THREE.SphereGeometry(rad * 1.5, 14, 10), M(c, { roughness: 0.3 })); b.position.copy(q); g.add(b); } });
    const last = pts[pts.length - 1], grain = msh(new THREE.SphereGeometry(rad * 3.6, 32, 20), M(c, { roughness: 0.2, clearcoat: 1, emissive: new THREE.Color(col(c)), emissiveIntensity: 0.3 })); grain.position.copy(last); g.add(grain); g.userData.grain = last.clone(); return g; };
  /* 拡大の円（ルーペ）：枠つきのガラスの円盤。中に brownian_track を別に置く。r は半径（mm）。円盤の法線は +z（rot で向きを合わせる） */
  C.loupe = p => { const R = (p.r ?? 110) * U, g = new THREE.Group();
    const disc = msh(new THREE.CircleGeometry(R, 64), M("#ffffff", { transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); disc.position.set(0, R, 0); g.add(disc);
    const ring = msh(new THREE.TorusGeometry(R, R * 0.045, 16, 72), M("#5b6370", { metalness: 0.7, roughness: 0.35 })); ring.position.set(0, R, 0); g.add(ring);
    const hd = msh(new THREE.CylinderGeometry(R * 0.07, R * 0.09, R * 1.0, 16), M("#2b323c", { roughness: 0.6 })); hd.position.set(0, -R * 0.0 + 0.0, 0); hd.position.y = -R * 0.0; hd.rotation.x = 0; hd.scale.set(1, 1, 1); hd.position.set(0, -R * 0.45, 0); g.add(hd);
    g.add(at(cylY(R * 0.4, R * 0.06, "#7f8896"), 0, -R * 0.95, 0)); return place(g, 0, 0, 0); };

  /* 実験台：木目調の天板（灰色）と脚。size:[幅,奥行]（mm）、h は高さ（mm） */
  C.lab_bench = p => { const [W, D] = (p.size || [1400, 700]).map(v => v * U), h = (p.h ?? 740) * U, g = new THREE.Group(), top = tex(1024, 512, (x, w, hh) => { const r = rnd(9); x.fillStyle = "#c4c9d1"; x.fillRect(0, 0, w, hh); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(90,98,110,${0.04 + r() * 0.07})`; x.fillRect(0, r() * hh, w, 1 + r() * 2); } }, [1, 1]);
    g.add(mid(msh(new THREE.BoxGeometry(W, 0.04, D), M("#ffffff", { map: top, roughness: 0.55, clearcoat: 0.3 })), 0, h - 0.04, 0)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(at(A.box(0.06, h - 0.04, 0.06, "#7f8896"), a * (W / 2 - 0.06), 0, b * (D / 2 - 0.06)))); g.add(at(A.box(W - 0.1, 0.12, 0.03, "#9aa3b0"), 0, h - 0.18, -D / 2 + 0.07)); g.userData.top = h; return g; };

  /* ===== 腕時計型の機器：ケース（色は emph／color）・画面・手首のバンド・ケースの側面の電極（金）。手首の中心が原点。
     局所の向き：+Y が前腕の軸、+Z が手の甲の側、+X は腕の横。axis（前腕の向き）と up（手の甲の側）は世界の向き。up は axis に直交するよう自動で直す。 ===== */
  C.wristwatch = p => {
    const g = new THREE.Group(), bandM = M("#7d8691", { roughness: 0.8, side: THREE.DoubleSide }), caseC = p.color || (p.emph && p.emph !== true ? p.emph : "navy");
    const rx = 0.0295, rz = 0.0215, zTop = rz + 0.004, T = 0.012;
    const band = msh(new THREE.CylinderGeometry(1, 1, 0.022, 48, 1, true), bandM); band.scale.set(rx + 0.004, 1, rz + 0.004); g.add(band);
    g.add(mid(msh(new THREE.BoxGeometry(0.040, 0.046, T), M(caseC)), 0, 0, zTop + T / 2), mid(msh(new THREE.BoxGeometry(0.030, 0.056, 0.004), bandM), 0, 0, zTop - 0.001));
    g.add(keep(mid(msh(new THREE.BoxGeometry(0.033, 0.039, 0.0012), M("#0f1c33", { roughness: 0.2, emissive: 0x20406e, emissiveIntensity: 0.5 })), 0, 0, zTop + T + 0.0006)));
    [-1, 1].forEach(s => { const e = keep(msh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 20), M("gold", { metalness: 0.5, roughness: 0.3 }))); e.rotation.z = Math.PI / 2; e.position.set(s * 0.022, 0, zTop + T / 2); g.add(e); });
    if (p.axis) { const Y = new THREE.Vector3(...p.axis).normalize(), U0 = new THREE.Vector3(...(p.up || [0, 1, 0])), Z = U0.sub(Y.clone().multiplyScalar(U0.dot(Y))).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); }
    const w = new THREE.Group(); w.add(g); return w; };

  /* ===== 実験器具（cm で組む。k で倍率） ===== */
  /* 試験管立て：6 本。溶液が薄い→濃い（colors で 6 色を変えられる） */
  C.test_tube_rack = p => { const { cyl, box, lathe, mat } = S, glass = { opacity: 0.22, rough: 0.1 }, rack = grp();
    rack.add(box(34, 1.2, 8, CC.grey2, [0, 5.0, 0], { round: 0.3 }), box(34, 1.2, 8, CC.grey2, [0, 0.6, 0], { round: 0.3 }));
    [-16.2, 16.2].forEach(x => rack.add(box(1.4, 11, 8, CC.grey3, [x, 5.6, 0], { round: 0.3 })));
    const cols = p.colors || ["#d6e6f8", "#b4d0f3", "#8fb8ee", "#6a9fe6", "#4a86db", "#2f6fd0"], prof = [[0, 0], [0.7, 0.15], [1.15, 0.6], [1.3, 1.4], [1.3, 18], [1.45, 18.2]];
    cols.forEach((c, i) => { const t = grp(); t.add(lathe(prof, "#dfeaf3", [0, 1.2, 0], Object.assign({ depthWrite: false }, glass)));
      t.add(lathe([[0, 0], [0.7, 0.15], [1.1, 0.6], [1.22, 1.4], [1.22, 9], [0, 9]], c, [0, 1.2, 0], { rough: 0.25, opacity: 0.92, depthWrite: true })); t.position.set(-12.5 + i * 5 * 6 / cols.length, 0, 0); rack.add(t); });
    return fin(rack, p); };
  /* 三角フラスコ：ガラスと液（liquid で色） */
  C.flask = p => { const { lathe } = S, fl = grp();
    fl.add(lathe([[0, 0], [5.2, 0.2], [6.4, 1.2], [5.0, 8], [2.2, 12.5], [1.8, 15], [2.2, 15.6]], "#dfeaf3", [0, 0, 0], { opacity: 0.22, rough: 0.1, depthWrite: false }));
    fl.add(lathe([[0, 0.3], [5.0, 0.4], [6.2, 1.3], [5.2, 5.6], [0, 5.6]], p.liquid || "#8fb8f0", [0, 0, 0], { rough: 0.2, opacity: 0.95, depthWrite: true })); return fin(fl, p); };
  /* スポイト：ガラスの管とゴムの球（color が球の色） */
  C.dropper = p => { const { cyl, sph } = S, dr = grp(); dr.add(cyl(0.4, 9, "#f0efe9", [0, 4.5, 0], { opacity: 0.5, rough: 0.2 }), sph(1.1, p.color || CC.orange, [0, 10, 0], {}, [1, 1.4, 1])); return fin(dr, p); };
  /* 砂糖の山：粒と角砂糖の積み（皿つき） */
  C.sugar_pile = p => { const { cyl, box } = S, r = rnd(p.seed || 7), sg = grp();
    sg.add(cyl(8, 0.9, CC.white, [0, 0.45, 0], { rough: 0.4 }), cyl(7, 0.9, CC.grey1, [0, 1.0, 0], { rough: 0.4 }, undefined, 5.2));
    for (let i = 0; i < 520; i++) { const a = r() * Math.PI * 2, rr = Math.pow(r(), 0.7) * 5.6, h = Math.max(0, 7.5 * (1 - rr / 5.8)) * (0.75 + r() * 0.3), s = 0.55 + r() * 0.4;
      sg.add(box(s, s, s, r() < 0.5 ? "#ffffff" : "#f3f1ea", [Math.cos(a) * rr, 1.5 + h, Math.sin(a) * rr], { round: 0.1, rough: 0.9 }, [r() * 90, r() * 90, r() * 90])); }
    [[0, 0, 0], [1.9, 0, 0.2], [0.9, 1.9, 0.1]].forEach(([x, y, z]) => sg.add(box(1.8, 1.8, 1.8, "#fbfaf5", [12 + x, 1.0 + y, -5 + z], { round: 0.15, rough: 0.9 }))); return fin(sg, p); };
  /* ストップウォッチ（文字盤は目盛りだけ） */
  C.stopwatch = p => { const { cyl, put, screen } = S, sw = grp();
    const dial = screen(9, 9, 512, 512, (c, w, h) => { c.fillStyle = "#f7f6f2"; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2);
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 214 : 190; c.strokeStyle = "#2a2e36"; c.lineWidth = i % 5 ? 5 : 10; c.beginPath(); c.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1); c.lineTo(Math.sin(a) * 232, -Math.cos(a) * 232); c.stroke(); }
      c.strokeStyle = "#e8711f"; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 30); c.lineTo(Math.sin(2.2) * 160, -Math.cos(2.2) * 160); c.stroke(); c.fillStyle = "#2a2e36"; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill(); });
    sw.add(cyl(5, 1.8, CC.steel, [0, 0.9, 0], { metal: 0.5, rough: 0.3 }), cyl(1.1, 1.6, CC.steel, [0, 2.6, -5.0], { metal: 0.5, rough: 0.3 }), cyl(0.9, 1.2, CC.steel, [0, 2.2, 0]));
    dial.rotation.x = -Math.PI / 2; dial.position.y = 1.82; sw.add(dial); sw.add(cyl(1.0, 1.0, CC.steel, [0, 2.1, -5.2], { metal: 0.5 }), cyl(0.7, 1.8, CC.steel, [0, 2.0, -5.9], { metal: 0.5 }, [90, 0, 0]), cyl(1.0, 1.0, p.color || CC.orange, [3.5, 2.1, -3.6], { rough: 0.4 }));
    return fin(sw, p); };
  /* 偏光計：光源 → 偏光板 → 試料の管 → 検光子（目盛りの輪）→ 接眼。長い向きは x（光源が -x） */
  C.polarimeter = p => { const { cyl, box, sph, grp: G } = S, pm = grp();
    pm.add(box(40, 1.2, 8, CC.grey2, [0, 0.6, 0], { round: 0.4 })); [-11, 9].forEach(x => pm.add(box(2.4, 4.6, 5.4, CC.grey3, [x, 3.5, 0], { round: 0.3 })));
    pm.add(cyl(3.6, 6, CC.grey4, [-19, 4.2, 0], { rough: 0.4 }, [0, 0, 90]), cyl(4.2, 1.2, CC.grey2, [-22.4, 4.2, 0], {}, [0, 0, 90]), keep(sph(1.6, "#fff3c4", [-22.2, 4.2, 0], { emissive: "#ffd877", ei: 0.9 })), cyl(3.0, 1.0, CC.grey3, [-15.2, 4.2, 0], {}, [0, 0, 90]));
    pm.add(cyl(2.2, 22, "#eef3f7", [-1, 4.8, 0], { opacity: 0.25, rough: 0.1 }, [0, 0, 90]), cyl(1.9, 21.2, p.liquid || "#5b94e6", [-1, 4.8, 0], { rough: 0.2, opacity: 0.9, depthWrite: true }, [0, 0, 90]));
    pm.add(cyl(2.6, 0.7, CC.grey4, [-12.5, 4.8, 0], {}, [0, 0, 90]), cyl(2.6, 0.7, CC.grey4, [10.5, 4.8, 0], {}, [0, 0, 90]));
    const ring = grp(cyl(4.4, 2.2, CC.grey1, [0, 0, 0], { rough: 0.4 }, [0, 0, 90]));
    for (let i = 0; i < 36; i++) { const t = grp(box(i % 3 ? 0.5 : 1.0, 0.25, 0.2, CC.ink, [i % 3 ? 0.85 : 0.6, 4.4, 0])); t.rotation.x = i / 36 * Math.PI * 2; ring.add(t); }
    ring.position.set(13.5, 4.8, 0); pm.add(ring);
    pm.add(cyl(1.7, 6, CC.grey4, [19.2, 4.8, 0], { rough: 0.4 }, [0, 0, 90], 1.3), cyl(1.9, 0.8, CC.ink, [22.4, 4.8, 0], {}, [0, 0, 90]), box(2.0, 1.0, 1.0, CC.orange, [13.5, 9.5, 0], { round: 0.2 })); return fin(pm, p); };
  /* 水槽：ガラスの壁と水（water で色）。34×15 cm、高さ 8 cm */
  C.aquarium = p => { const { box } = S, t = grp(), w = p.water || "#9fc3e3";
    t.add(box(34, 0.6, 15, CC.grey3, [0, 0.3, 0], { round: 0.2 }));
    t.add(box(34, 8, 0.4, CC.blueL, [0, 4.6, 7.3], { opacity: 0.28 }), box(34, 8, 0.4, CC.blueL, [0, 4.6, -7.3], { opacity: 0.28 }), box(0.4, 8, 15, CC.blueL, [-17, 4.6, 0], { opacity: 0.28 }), box(0.4, 8, 15, CC.blueL, [17, 4.6, 0], { opacity: 0.28 }));
    t.add(box(33.4, 5.4, 14.4, w, [0, 3.3, 0], { opacity: 0.16 })); return fin(t, p); };
  /* 電極の保持台：土台・支柱・横の腕・先の細い針（先は下。電極の位置合わせに） */
  C.electrode_stand = p => { const { box, cyl, rod } = S, s = grp();
    s.add(box(7, 1.2, 6, CC.grey2, [0, 0.6, 0], { round: 0.3 }), cyl(0.7, 22, CC.grey3, [0, 12, -1.5]), box(9, 1.6, 2, CC.grey4, [-3.5, 21, -1.5], { round: 0.3 }), rod([-7, 20, -1.5], [-7, 6, -1.5], 0.28, CC.ink, { r2: 0.05, metal: 0.3 })); return fin(s, p); };
  /* 増幅器：箱・つまみ 3 つ（前は +z） */
  C.amplifier = p => { const { box, cyl } = S, amp = grp(box(15, 6, 14, CC.grey1, [0, 3, 0], { round: 0.5 }), box(15.4, 0.8, 14.4, CC.grey2, [0, 0.4, 0], { round: 0.2 }));
    amp.add(box(11, 0.5, 0.4, CC.grey4, [0, 4.4, 7.1])); [-4, 0, 4].forEach(x => amp.add(cyl(0.9, 0.7, CC.grey4, [x, 2.3, 7.3], {}, [90, 0, 0]))); return fin(amp, p); };
  /* オシロスコープ：箱・画面（波形。文字なし）・つまみ（前は +z） */
  C.oscilloscope = p => { const { box, cyl, put, screen } = S, sc = grp(box(20, 15.5, 14, CC.grey1, [0, 7.75, 0], { round: 0.8 }), box(20.4, 1, 14.4, CC.grey2, [0, 0.5, 0], { round: 0.2 }));
    const scr = screen(14.4, 10.8, 1024, 768, (c, w, h) => { c.fillStyle = "#16202e"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(160,190,230,.14)"; c.lineWidth = 2;
      for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8, h); c.stroke(); } for (let j = 1; j < 6; j++) { c.beginPath(); c.moveTo(0, j * h / 6); c.lineTo(w, j * h / 6); c.stroke(); }
      c.strokeStyle = "#7fb4ff"; c.lineWidth = 12; c.lineJoin = "round"; c.shadowColor = "#4a90ff"; c.shadowBlur = 24; c.beginPath();
      for (let i = 0; i <= 400; i++) { const t = i / 400, x = 40 + t * (w - 80); let y = 0; if (t > 0.25) { const u = (t - 0.34) / 0.06; y = Math.exp(-u * u * 0.5) - 0.28 * Math.exp(-Math.pow((t - 0.52) / 0.09, 2)); } const Y = h * 0.68 - y * h * 0.46; i ? c.lineTo(x, Y) : c.moveTo(x, Y); } c.stroke(); });
    put(scr, -1.8, 9.6, 8.3); sc.add(scr, box(15.6, 11.8, 0.3, CC.grey4, [-1.8, 9.6, 8.0])); [13.5, 9.5].forEach(y => sc.add(cyl(1.0, 0.8, CC.grey4, [8.4, y, 8.2], {}, [90, 0, 0]))); sc.add(box(14, 1.6, 0.4, CC.grey2, [-1.8, 2.6, 8.1])); return fin(sc, p); };

  /* ===== 計測器（cm で組む） ===== */
  /* 卓上マイク：台・支柱・アーム・網の頭（頭は +x へ向く） */
  C.mic_stand = p => { const { cyl, sph, rod, lathe } = S, mic = grp();
    mic.add(cyl(5.5, 1.2, CC.grey4, [0, 0.6, 0], { rough: 0.4 }), cyl(5.0, 0.6, CC.grey2, [0, 1.5, 0]), cyl(0.7, 11, CC.grey3, [0, 7, 0], { metal: 0.5, rough: 0.3 }), rod([0, 12.5, 0], [4.6, 15.4, 0], 0.55, CC.grey3, { metal: 0.5, rough: 0.3 }), sph(0.9, CC.grey4, [0, 12.5, 0]));
    const head = grp(lathe([[0, 0], [2.1, 0.2], [2.9, 1.6], [3.1, 4.5], [2.7, 7.4], [1.8, 8.9], [0, 9.4]], "#8d9199", [0, 0, 0], { metal: 0.4, rough: 0.45 }));
    for (let r = 0; r < 6; r++) head.add(cyl(3.12, 0.28, CC.grey4, [0, 1.6 + r * 1.2, 0], { rough: 0.4 }, [0, 0, 0], 3.12 - (r > 3 ? (r - 3) * 0.35 : 0)));
    head.add(cyl(2.3, 1.2, CC.ink, [0, -0.6, 0], {}, undefined, 1.6)); head.position.set(4.6 + 0.0, 15.4, 0); head.rotation.z = -Math.PI / 2; mic.add(head); return fin(mic, p); };
  /* 録音機：小さな箱・つまみ・ボタン */
  C.recorder = p => { const { box, cyl, sph } = S; return fin(grp(box(10, 3.6, 8, CC.grey1, [0, 1.8, 0], { round: 0.6 }), cyl(1.1, 0.6, CC.grey4, [-2.6, 3.9, 1]), cyl(1.1, 0.6, CC.grey4, [0.6, 3.9, 1]), box(3, 0.3, 1.2, CC.grey4, [3.0, 3.7, -1.5]), sph(0.4, p.color || CC.orange, [3.6, 3.8, 1.5])), p); };
  /* 記録ドラム（紙を巻いた円筒・軸・受け・モーター）。軸は z、紙に波形の記録（文字なし） */
  const drumUnit = () => { const { cyl, box, put } = S, d = grp();
    const paper = tex(2048, 512, (c, w, h) => { c.fillStyle = "#f6f4ec"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(120,130,150,.25)"; c.lineWidth = 2;
      for (let j = 1; j < 8; j++) { c.beginPath(); c.moveTo(0, j * h / 8); c.lineTo(w, j * h / 8); c.stroke(); } for (let i = 0; i < 32; i++) { c.beginPath(); c.moveTo(i * w / 32, 0); c.lineTo(i * w / 32, h); c.stroke(); }
      c.strokeStyle = "#2a2e36"; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath();
      for (let i = 0; i <= w; i += 2) { const t = i / w; let a = 4 * Math.sin(t * 90); if (t > 0.3) a += 100 * Math.exp(-(t - 0.3) * 6.5) * Math.sin((t - 0.3) * 330) * (1 - Math.exp(-(t - 0.3) * 80)); const y = h / 2 + a; i ? c.lineTo(i, y) : c.moveTo(i, y); } c.stroke(); });
    const dr = msh(new THREE.CylinderGeometry(5.2, 5.2, 14, 64, 1, false), [new THREE.MeshStandardMaterial({ map: paper, roughness: 0.85 }), smat("#e8e4d8"), smat("#e8e4d8")]); dr.rotation.x = Math.PI / 2; dr.position.set(0, 10.6, 0); d.add(dr);
    d.add(cyl(0.6, 18, CC.grey4, [0, 10.6, 0], { metal: 0.5 }, [90, 0, 0])); [-8.2, 8.2].forEach(z => d.add(box(1.4, 7, 1.6, CC.grey3, [0, 7.4, z], { round: 0.2 })));
    d.add(cyl(2.6, 1.6, CC.grey4, [0, 10.6, 9.6], {}, [90, 0, 0]), box(3.5, 3.5, 3.5, CC.grey4, [0, 6, 12], { round: 0.5 })); return d; };
  C.drum_recorder = p => { const { box } = S, g = grp(box(26, 0.8, 16, CC.grey2, [0, 0.4, 0], { round: 0.3 })), d = drumUnit(); d.position.y = -3.0; g.add(d); return fin(g, p); };
  /* 地震計：台・ドラム・おもりの振り子とてこの針 */
  C.seismograph = p => { const { box, cyl, rod } = S, sm = grp(); sm.add(box(30, 3, 20, "#b4b0a6", [0, 1.5, 0], { round: 0.4, rough: 0.9 }), box(26, 0.8, 16, CC.grey2, [0, 3.4, 0], { round: 0.3 })); sm.add(drumUnit());
    sm.add(box(1.6, 22, 1.6, CC.grey3, [-11, 14.4, -4.5], { round: 0.2 }), rod([-11, 25, -4.5], [-1, 25, -4.5], 0.5, CC.grey3, { metal: 0.4 }), rod([-1, 25, -4.5], [-1, 21, -4.5], 0.22, CC.grey4), cyl(2.8, 5, p.color || CC.orange, [-1, 20.0, -4.5], { rough: 0.4 }));
    sm.add(rod([-11, 15.2, -4.5], [-5.2, 10.6, -1.2], 0.35, CC.ink), rod([-5.2, 10.6, -1.2], [-4.98, 10.6, 0.0], 0.05, CC.ink, { r2: 0.05 }), rod([-5.3, 10.6, -3.6], [-5.18, 10.6, 3.2], 0.12, CC.ink)); return fin(sm, p); };
  /* 周波数の画面：上に波形、下にスペクトルの棒（文字なし。前は +z） */
  C.spectrum_monitor = p => { const { box, put, screen } = S, mon = grp(); const scr = screen(23, 14.4, 1280, 800, (c, w, h) => { c.fillStyle = "#16202e"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(160,190,230,.18)"; c.lineWidth = 2; for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(0, j * 100); c.lineTo(w, j * 100); c.stroke(); } c.strokeStyle = "#9ec4ff"; c.lineWidth = 5; c.beginPath();
      for (let i = 0; i <= 600; i++) { const t = i / 600, x = 40 + t * (w - 80), y = 190 + 60 * Math.sin(t * 40) * Math.exp(-Math.abs(t - 0.5) * 2) + 40 * Math.sin(t * 97 + 1) + 20 * Math.sin(t * 190); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      const n = 56, bw = (w - 80) / n, peaks = [[6, 1.0], [13, .62], [21, .8], [34, .38]];
      for (let i = 0; i < n; i++) { let v = 0.07 + 0.05 * Math.abs(Math.sin(i * 1.7)); peaks.forEach(([q, a]) => v += a * Math.exp(-Math.pow((i - q) / 1.4, 2))); const bh = Math.min(1, v) * 380; c.fillStyle = v > 0.5 ? "#ff8a2a" : "#5b94e6"; c.fillRect(40 + i * bw + 3, h - 50 - bh, bw - 6, bh); }
      c.strokeStyle = "#7e8ba0"; c.lineWidth = 3; c.beginPath(); c.moveTo(30, h - 48); c.lineTo(w - 30, h - 48); c.stroke(); });
    mon.add(box(26, 16.5, 2.4, CC.grey1, [0, 13.5, 0], { round: 0.8 }), box(24, 15, 0.3, CC.ink, [0, 13.6, 1.25])); put(scr, 0, 13.6, 1.45); mon.add(scr, box(3, 5.5, 2, CC.grey3, [0, 3.2, -0.4], { round: 0.3 }), box(12, 1.0, 8, CC.grey2, [0, 0.5, -0.4], { round: 0.4 })); return fin(mon, p); };
  /* ===== 座る・置く・つなぐ部品（段階 7。箱のまま「座面」「台」と呼ばないための本物の形） ===== */
  /* 点の印：部品の中の位置を、置いた後に resolve("id.名前") で取れるようにする（fin の後の、部品の底面の中心が原点の座標） */
  const mark = (g, name, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.name = "@" + name; g.add(o); return o; };
  const marks = w => { w.updateMatrixWorld(true); const u = {}; w.traverse(o => { if (o.name && o.name[0] === "@") u[o.name.slice(1)] = o.getWorldPosition(new THREE.Vector3()); }); Object.assign(w.userData, u); return w; };
  /* 診察・待合の長椅子：台座の上にクッションの座面、後ろに傾いたクッションの背もたれ。size:[幅,座面の高さ,奥行]（mm、既定 620×450×560）。back_tilt（度、既定 12） */
  C.bench_seat = p => { const { box, put } = S, [W, H, D] = (p.size || [620, 450, 560]).map(v => v / 10), c = p.color || "#c9d2dd", c2 = "#aeb8c5", g = grp(), ct = 11, tilt = (p.back_tilt ?? 12) * Math.PI / 180;
    g.add(box(W * 0.86, H - ct, D * 0.8, c2, [0, (H - ct) / 2, -D * 0.04], { round: 2.5 }));                          /* 台座（座面より内側に引っ込める） */
    g.add(box(W, ct, D, c, [0, H - ct / 2, 0], { round: 3.2 }));                                                       /* 座面のクッション */
    g.add(box(W * 0.96, 0.4, D * 0.94, c2, [0, H - ct - 0.2, 0]));                                                      /* クッションの下の継ぎ目 */
    const bk = grp(box(W, 62, 11, c, [0, 31, 0], { round: 3.2 }), box(W * 0.9, 50, 2, c2, [0, 28, -5.6], { round: 1 })); bk.rotation.x = -tilt; put(bk, 0, H - 1, -D / 2 + 6); g.add(bk);
    mark(g, "top", 0, H, 0); return marks(fin(g, p)); };
  /* 車の運転席：レールの上の台に、両脇が盛り上がった座面と背もたれ、頭もたれ。size は使わず k で倍率。back_tilt（度、既定 22） */
  C.car_seat = p => { const { box, rod, put } = S, c = p.color || "#4a515b", c2 = "#383e46", st = CC.steel, g = grp(), tilt = (p.back_tilt ?? 22) * Math.PI / 180, bh = (p.base_h ?? 180) / 10;
    [-17, 17].forEach(x => g.add(box(3, 2.5, 56, c2, [x, 1.25, 0]), box(4.5, 1.2, 50, st, [x, 3, 0], { metal: 0.5, rough: 0.35 })));    /* レール */
    g.add(box(38, bh, 40, c2, [0, 3.5 + bh / 2, 0], { round: Math.min(2, bh / 3) }));                                                               /* 座面の下の台 */
    const cu = grp(box(46, 10, 50, c, [0, 5, 0], { round: 3.5 }), box(7, 6, 46, c, [-21, 11, 0], { round: 3 }), box(7, 6, 46, c, [21, 11, 0], { round: 3 }));
    cu.rotation.x = -0.12; put(cu, 0, 3 + bh, 0); g.add(cu);                                                                  /* 座面（前を少し上げる・両脇の盛り上がり） */
    const bk = grp(box(48, 62, 11, c, [0, 31, 0], { round: 3.5 }), box(8, 52, 13, c, [-21, 30, 3], { round: 3.5 }), box(8, 52, 13, c, [21, 30, 3], { round: 3.5 }),
      rod([-7, 62, 0], [-7, 70, 0], 0.6, st, { metal: 0.6 }), rod([7, 62, 0], [7, 70, 0], 0.6, st, { metal: 0.6 }), box(27, 17, 10, c, [0, 77, 0.5], { round: 3.5 }));
    bk.rotation.x = -tilt; put(bk, 0, 8 + bh, -24); g.add(bk);
    mark(g, "top", 0, 14 + bh, 0); return marks(fin(g, p)); };
  /* 照明のパネル：枠・光る面・後ろの取り付け金具。光る面は +z を向く（look_at で相手に向ける）。size:[幅,高さ]（mm、既定 220×160）。原点は底面の中心 */
  C.light_panel = p => { const { box, cyl } = S, [W, H] = (p.size || [220, 160]).map(v => v / 10), g = grp(), glow = p.glow || "#fff4d6";
    g.add(box(W, H, 2.4, "#3b4048", [0, H / 2, 0], { round: 0.6 }), keep(box(W - 1.6, H - 1.6, 0.4, glow, [0, H / 2, 1.3], { emissive: glow, ei: 0.85, rough: 0.3 })),
      box(W * 0.35, 1.2, 1.2, "#2c3036", [0, H / 2, -1.7]), cyl(1.1, 3, "#2c3036", [0, H / 2, -3.2], {}, [90, 0, 0]));
    return fin(g, p); };
  /* 機器の台：角の丸い柱に天板と足元の台。size:[幅,高さ,奥行]（mm、既定 300×760×300）。上面の中心は resolve("id.top") */
  C.stand = p => { const { box } = S, [W, H, D] = (p.size || [300, 760, 300]).map(v => v / 10), c = p.color || "#cfd6df", c2 = "#b3bcc8", g = grp();
    g.add(box(W, 2, D, c2, [0, 1, 0], { round: 0.8 }), box(W * 0.9, H - 5, D * 0.9, c, [0, 2 + (H - 5) / 2, 0], { round: Math.min(W, D) * 0.12 }), box(W, 3, D, c, [0, H - 1.5, 0], { round: 1 }));
    mark(g, "top", 0, H, 0); return marks(fin(g, p)); };
  /* 車のハンドル：輪（リム）・3 本のスポーク・中心・軸。運転する人の方（-z）を向き、tilt（度、既定 24）だけ上が奥へ傾く（軸と直角）。原点は軸の根元の下 */
  C.steering_wheel = p => { const { cyl, rod, put } = S, c = p.color || "#2f343b", g = grp(), wh = grp(), R = 19, tilt = (p.tilt ?? 24) * Math.PI / 180;
    wh.add(msh(new THREE.TorusGeometry(R, 1.7, 16, 64), smat(c, { rough: 0.5 })), cyl(5.5, 5, c, [0, 0, 1.5], {}, [90, 0, 0]));
    [[-1, 0], [1, 0], [0, -1]].forEach(([x, y]) => wh.add(rod([x * 4.5, y * 4.5, 0.8], [x * (R - 1), y * (R - 1), 0], 1.4, c, { r2: 1.9 })));
    wh.rotation.x = tilt; const col = rod([0, 0, 2], [0, -10, 30], 2.4, "#3a4048");                                      /* 軸（前の下へ） */
    mark(g, "column_top", 0, -2.1, 14.6);   /* 軸の上の面（ハブから約 13 cm 奥）。DMS カメラの "mount" の先に使う */
    mark(wh, "grip_l", R * 0.866, R * 0.5, 0); mark(wh, "grip_r", -R * 0.866, R * 0.5, 0); mark(wh, "center", 0, 0, 0);   /* 握る所（運転者から見て 10 時・2 時。左は +x）。person の reach の目標 */
    [["grip_l", 1], ["grip_r", -1]].forEach(([n, sx]) => { const gx = sx * R * 0.866, gy = R * 0.5;                  /* 握る形：手のひらは奥（輪の面の向き）、指は輪の外へ伸びて、外側から奥へ巻く */
      mark(wh, n + "_palm", gx, gy, R); mark(wh, n + "_hand", gx * 1.5, gy * 1.5, 0); });                                 /* reach が「点名_palm」「点名_hand」を自動で使う */
    g.add(wh, col); put(g, 0, R + 12, 0); return marks(fin(g, p)); };
  /* モニター：台・柱・枠・画面。wave:"ecg" で画面に心電図（青地に緑の線）。trace:[数の並び] で、その波形を画面いっぱいに描く（高さは 12〜88 % にそろえる）。trace_color で線の色。
     screen で画面の地の色。台の後ろの口は resolve("id.port") */
  C.monitor = p => { const tr = Array.isArray(p.trace) && p.trace.length > 1 ? p.trace.map(Number) : null, scrCol = p.screen || (p.wave || tr ? "#1b3f9e" : null), g = grp(A.cyl(0.11, 0.012, dk), at(A.box(0.03, 0.16, 0.03, dk), 0, 0.012, 0), at(A.rbox(0.54, 0.32, 0.03, dk, 0.008), 0, 0.15, 0));
    if (p.wave === "ecg") { const sc = S.screen(0.5, 0.28, 1000, 560, (c, w, h) => { c.fillStyle = scrCol; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(255,255,255,.10)"; c.lineWidth = 2;
        for (let x = 50; x < w; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 40; y < h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        c.strokeStyle = "#4be07f"; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath(); const r = rnd(7), base = h * 0.58, beat = 190;
        for (let x = 0; x <= w; x += 2) { const u = (x + 40) % beat, bump = (a, m, s) => a * Math.exp(-Math.pow((u - m) / s, 2));
          const y = base - bump(22, 40, 9) + bump(28, 74, 3) - bump(190, 82, 4) + bump(55, 90, 4) - bump(45, 140, 14) + (r() - 0.5) * 5; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
      sc.position.set(0, 0.31, 0.0165); g.add(sc); }
    else if (tr) { const lo = Math.min(...tr), hi = Math.max(...tr), sp = hi - lo || 1, sc = S.screen(0.5, 0.28, 1000, 560, (c, w, h) => { c.fillStyle = scrCol; c.fillRect(0, 0, w, h);
        c.strokeStyle = "rgba(255,255,255,.10)"; c.lineWidth = 2; for (let x = 50; x < w; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 40; y < h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        c.strokeStyle = p.trace_color || "#4be07f"; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath();
        tr.forEach((v, i) => { const x = w * (0.04 + 0.92 * i / (tr.length - 1)), y = h * (0.88 - 0.76 * (v - lo) / sp); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); });
      sc.position.set(0, 0.31, 0.0165); g.add(sc); }
    else g.add(at(A.box(0.5, 0.28, 0.002, scrCol || "navy", { emissive: col(scrCol || "navy"), emissiveIntensity: 0.35 }), 0, 0.17, 0.016));
    g.userData.port = new THREE.Vector3(0, 0.012, -0.06); g.userData.top = new THREE.Vector3(0, 0.47, 0); return g; };   /* top は画面の上の縁（Web カメラを載せる） */
  /* 音のふるえ：先頭の円弧 4 本（+x へ広がる。原点は弧の中心の真下）。color */
  C.sound_waves = p => { const g = grp(); [0, 1, 2, 3].forEach(i => { const R = 5 + i * 3.6, arc = Math.PI * 0.62, t = msh(new THREE.TorusGeometry(R, 0.26, 10, 48, arc), smat(p.color || "#4d86dc", { opacity: 0.95 - i * 0.2, rough: 0.5 })); t.rotation.z = -arc / 2; g.add(t); }); return fin(g, p); };

  /* ===== 天気・地形（cm で組む） ===== */
  /* 地形：起伏のある地面のブロック（80×54 cm、断面つき。高さで色分け。頂点色） */
  C.terrain = p => { const { box } = S, g = grp(), W = 80, D = 54, N = 90, hf = (x, z) => 2.2 + 2.0 * Math.sin(x * 0.11 + 0.6) * Math.cos(z * 0.13) + 2.4 * Math.exp(-(((x + 22) / 12) ** 2 + ((z + 4) / 9) ** 2)) + 3.2 * Math.exp(-(((x - 4) / 9) ** 2 + ((z + 14) / 7) ** 2)) + 1.2 * Math.sin(x * 0.31 + z * 0.23);
    const pos = [], cl = [], idx = [], colorAt = h => new THREE.Color(h < 1.6 ? "#a9b88a" : h < 4.3 ? "#8fae78" : h < 6 ? "#a8a283" : "#a3a39b"), vi = (i, j) => i * (N + 1) + j;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = -W / 2 + W * i / N, z = -D / 2 + D * j / N, y = Math.max(0.3, hf(x, z)); pos.push(x, y, z); const c = colorAt(y); cl.push(c.r, c.g, c.b); }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = vi(i, j), b = vi(i + 1, j), c2 = vi(i + 1, j + 1), d = vi(i, j + 1); idx.push(a, d, b, b, d, c2); }
    const sc1 = new THREE.Color("#b9a989"), sc2 = new THREE.Color("#8f836b"), wall = pts => { const b0 = pos.length / 3; pts.forEach(q => { pos.push(q[0], q[1], q[2]); cl.push(sc1.r, sc1.g, sc1.b); pos.push(q[0], -4, q[2]); cl.push(sc2.r, sc2.g, sc2.b); }); for (let k = 0; k < pts.length - 1; k++) { const a = b0 + 2 * k; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } };
    const edge = f => { const r = []; for (let k = 0; k <= N; k++) r.push(f(k)); return r; }, P = (i, j) => { const k = vi(i, j) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
    wall(edge(k => P(k, N))); wall(edge(k => P(k, 0)).reverse()); wall(edge(k => P(0, k)).reverse()); wall(edge(k => P(N, k)));
    const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3)); tg.setIndex(idx); tg.computeVertexNormals();
    g.add(msh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })), box(W + 0.4, 0.5, D + 0.4, CC.grey3, [0, -4.25, 0], { round: 0.2 })); return fin(g, p); };
  /* 雲（天気）：楕円の玉をまとめた雲。color で色（既定は白）。surface 色の cloud（ネットワークの雲）とは別 */
  C.sky_cloud = p => { const { sph } = S, k = grp(); [[0, 0, 0, 3.2], [-3.2, -0.5, 0.5, 2.4], [3.0, -0.4, -0.3, 2.6], [-1.2, 1.4, 0, 2.5], [1.6, 1.2, 0.8, 2.2], [5.3, -0.9, 0.4, 1.8], [-5.2, -1.0, -0.3, 1.7]].forEach(([a, b, d, r]) => k.add(sph(r, p.color || "#f7f8f9", [a, b, d], { rough: 0.95 }, [1, 0.78, 1]))); return fin(k, p); };
  /* 嵐：厚い雲・渦（青いろうと）・雨・いなずま（橙）。原点は渦の先の真下 */
  C.storm = p => { const { sph, lathe, rod, grp: G } = S, st = grp(), dark = "#757a83", dark2 = "#5f646d";
    [[0, 0, 0, 9], [-8, -1, 2, 6.5], [8, -1, -2, 6.8], [-3, 2.2, -4, 6.2], [4, 2.5, 4, 6], [-11, -2, -3, 4.5], [11, -2.2, 3, 4.6], [0, 4.2, 0, 5.2]].forEach(([a, b, c, r], i) => st.add(sph(r, i % 2 ? dark : dark2, [a, b, c], { rough: 1 }, [1, 0.62, 1])));
    const prof = []; for (let t = 0; t <= 1; t += 0.05) prof.push([0.35 + 5.6 * Math.pow(t, 2.2), -t * 19]);
    st.add(lathe(prof, p.color || "#2f6fd0", [0, -2, 0], { opacity: 0.55, rough: 0.5, depthWrite: false }));
    for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, y = -2 - t * 19, r = 0.35 + 5.6 * Math.pow(t, 2.2), ring = msh(new THREE.TorusGeometry(Math.max(r, 0.5), 0.2, 8, 40), smat("#2f6fd0", { rough: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.set(Math.sin(k) * 0.4, y, Math.cos(k) * 0.4); st.add(ring); }
    for (let i = 0; i < 46; i++) { const a = (i * 2.399) % (Math.PI * 2), rr = 6 + (i % 7) * 1.2, x = Math.cos(a) * rr * 1.2, z = Math.sin(a) * rr * 0.8; st.add(rod([x, -3, z], [x - 0.8, -15 + (i % 3) * 0.4, z], 0.07, "#5b94e6", { opacity: 0.8 })); }
    [[[-5, -3, 6], [-6.5, -7, 6.5]], [[-6.5, -7, 6.5], [-5.2, -8, 6.6]], [[-5.2, -8, 6.6], [-7.2, -13, 7]]].forEach(([a, b]) => st.add(keep(rod(a, b, 0.28, "#ff8a1f", { emissive: "#ff8a1f", ei: 0.8 }))));
    return fin(st, p); };
  /* 天気図の板：等圧線と前線を描いた面（文字なし）を、2 本の脚で立てる（前は +z） */
  C.weather_map = p => { const { box, rod, put, screen } = S, map = grp(); const scr = screen(26, 18.2, 1400, 980, (c, w, h) => { c.fillStyle = "#f2f0e6"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(120,130,150,.22)"; c.lineWidth = 2;
      for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * w / 10, 0); c.lineTo(i * w / 10, h); c.stroke(); } for (let j = 1; j < 7; j++) { c.beginPath(); c.moveTo(0, j * h / 7); c.lineTo(w, j * h / 7); c.stroke(); }
      c.fillStyle = "#dcdccd"; c.beginPath(); c.moveTo(0, h * 0.55); c.bezierCurveTo(w * 0.2, h * 0.4, w * 0.3, h * 0.75, w * 0.5, h * 0.62); c.bezierCurveTo(w * 0.7, h * 0.5, w * 0.8, h * 0.85, w, h * 0.7); c.lineTo(w, h); c.lineTo(0, h); c.fill();
      const ring = (cx, cy, rx, ry, rot, cc, wd, n) => { c.strokeStyle = cc; c.lineWidth = wd; for (let k = 1; k <= n; k++) { c.beginPath(); for (let a = 0; a <= 6.4; a += 0.05) { const wob = 1 + 0.08 * Math.sin(a * 3 + k) + 0.05 * Math.sin(a * 5 + 2 * k), x = Math.cos(a) * rx * k / n * wob, y = Math.sin(a) * ry * k / n * wob, X = cx + x * Math.cos(rot) - y * Math.sin(rot), Y = cy + x * Math.sin(rot) + y * Math.cos(rot); a ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.closePath(); c.stroke(); } };
      ring(w * 0.68, h * 0.42, w * 0.3, h * 0.3, 0.3, "#2f6fd0", 6, 6); ring(w * 0.2, h * 0.7, w * 0.2, h * 0.22, -0.4, "#6d7178", 5, 3);
      c.strokeStyle = "#6d7178"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, h * 0.2); c.bezierCurveTo(w * 0.3, h * 0.05, w * 0.6, h * 0.2, w, h * 0.08); c.stroke(); c.fillStyle = "#2f6fd0"; c.beginPath(); c.arc(w * 0.68, h * 0.42, 14, 0, 7); c.fill(); });
    map.add(box(28, 20, 1.2, CC.grey2, [0, 0, 0], { round: 0.5 })); put(scr, 0, 0, 0.64); map.add(scr, rod([-10, -9.5, -0.4], [-11, -16.5, -2.5], 0.5, CC.grey3), rod([10, -9.5, -0.4], [11, -16.5, -2.5], 0.5, CC.grey3)); return fin(map, p); };
  /* 蝶：橙の翅（添え物。前は +x）。k で大きさ（既定は翅を広げて約 7 cm） */
  C.butterfly = p => { const { cyl, sph, rod, mat } = S, bf = grp(), mk = (f, m) => { const sh = new THREE.Shape(); f(sh); return msh(new THREE.ShapeGeometry(sh), smat(m, { side: THREE.DoubleSide, rough: 0.6 })); };
    const wing = m => mk(sh => { sh.moveTo(0.3, 0); sh.bezierCurveTo(1.5, 0.5, 2.6, 3.0, 0.9, 3.8); sh.bezierCurveTo(-0.6, 4.0, -0.6, 1.4, 0.3, 0); }, m), lower = m => mk(sh => { sh.moveTo(0.1, 0); sh.bezierCurveTo(-0.6, 0.3, -2.6, 1.4, -2.2, 2.6); sh.bezierCurveTo(-1.6, 3.2, -0.2, 2.4, 0.1, 0); }, m);
    [1, -1].forEach(sd => { const pv = grp(); pv.rotation.x = -sd * 0.85; [wing(p.color || "#f08a2a"), lower("#e0731b")].forEach(m => { m.rotation.x = sd * Math.PI / 2; pv.add(m); }); bf.add(pv); });
    bf.add(cyl(0.22, 3.2, CC.ink, [-0.4, 0, 0], {}, [0, 0, 90]), sph(0.38, CC.ink, [1.3, 0, 0]), rod([1.6, 0.1, 0], [2.6, 0.9, 0.5], 0.05, CC.ink), rod([1.6, 0.1, 0], [2.6, 0.9, -0.5], 0.05, CC.ink)); return fin(bf, p); };
  /* ===== 部品パック：分野の部品（室内・空調・卓上ロボット）は packs/*.js に分け、使うページだけが読み込む（scene3d の build_page.py が、定義の kind から選んで足す）。
     パックは createProps3D.packs に関数を足す。関数は下の道具を受け取り、C に部品を足して、足した kind の一覧を返す。名前・寸法・取り付けは packs/registry.json ===== */
  (createProps3D.packs || []).forEach(f => PACK_KINDS.push(...f({ THREE, U, V, A, C, S, CC, M, msh, mid, at, grp, place, fin, tex, keep, mark, marks, rnd, cylX, cylY, smat, spl, rbxGeo, line, col, PAL, lib: createProps3D.lib || {} })));
  }
  /* 取り込んだモデルの材質（scene3d の既定）。小道具と同じ灰色の段で、色は付けない */
  const GM = {}; const grayMat = t => GM[t] || (GM[t] = new THREE.MeshStandardMaterial({ color: { light: 0xd3d8de, mid: 0xaab2bb, dark: 0x7d8691 }[t], roughness: 0.7, metalness: 0.02 }));
  const AM = {}; /* 取り込んだモデルの既定の材質：透ける灰色（anatomy-bio の座席と同じ調子）。明るさの段で濃さだけ変える。強調したい物は emph か color で色を付ける */
  const assetMaterial = t => AM[t] || (AM[t] = new THREE.MeshStandardMaterial({ color: { light: 0xa7b0ba, mid: 0x8c96a3, dark: 0x5f6873 }[t], roughness: 0.8, metalness: 0.02, transparent: true, opacity: { light: 0.5, mid: 0.55, dark: 0.62 }[t], depthWrite: false }));
  const CATALOG = {
    scene: [["road", "道路（破線・路肩・縁石）"], ["car", "車（セダン形。paint で色）"], ["satellite", "衛星（パネルとパラボラ）"], ["beam", "視線・電波の円錐（from から to へ）"], ["gps_dots", "GPS の位置の点列（毎回ずれる）"], ["pin", "位置のピン"],
      ["room", "部屋（床と壁）"], ["sofa", "ソファ"], ["bookshelf", "本棚"], ["round_table", "丸いテーブル"], ["desk_office", "事務机（引き出し）"], ["chair_office", "事務椅子（5 本脚）"], ["lab_bench", "実験台"],
      ["robot_vac", "掃除ロボット（円盤）"], ["marker", "目印の旗"], ["sight", "ロボットから目印への視線"], ["microscope", "顕微鏡"], ["glass_slide", "スライドグラスと水の滴"], ["brownian_track", "粒の軌跡（ランダムウォーク）"], ["loupe", "拡大の円"],
      ["wristwatch", "腕時計型の機器（手首に巻く。axis・up で向き）"], ["test_tube_rack", "試験管立て（6 本）"], ["flask", "三角フラスコ"], ["dropper", "スポイト"], ["sugar_pile", "砂糖の山と角砂糖"], ["stopwatch", "ストップウォッチ"],
      ["polarimeter", "偏光計"], ["aquarium", "水槽"], ["electrode_stand", "電極の保持台"], ["amplifier", "増幅器"], ["oscilloscope", "オシロスコープ"], ["mic_stand", "卓上マイク"], ["recorder", "録音機"],
      ["drum_recorder", "記録ドラム"], ["seismograph", "地震計"], ["spectrum_monitor", "周波数の画面"], ["sound_waves", "音のふるえ（円弧）"], ["terrain", "地形のブロック"], ["sky_cloud", "雲（天気）"], ["storm", "嵐（雲・渦・雨・いなずま）"], ["weather_map", "天気図の板"], ["butterfly", "蝶"]],
    abstract: [["box", "直方体"], ["rbox", "角丸の箱"], ["cyl", "円柱"], ["sphere", "球"], ["ellipsoid", "楕円体"], ["cone", "円錐"], ["torus", "輪"], ["plate", "板"], ["tube", "経路に沿う管"], ["arrow", "矢印"], ["label", "名札"], ["frustum", "視野の錐体"]],
    concrete: [["camera", "カメラ"], ["lens", "レンズ"], ["led", "LED"], ["photodiode", "受光素子"], ["pc", "PC"], ["laptop", "ノート PC"], ["monitor", "モニター"], ["phone", "スマホ"], ["watch", "腕時計型の端末"], ["cuff", "カフ"], ["electrode", "電極"],
      ["server", "サーバー"], ["gpu", "GPU"], ["chip", "チップ"], ["cloud", "クラウド"], ["database", "データベース"], ["router", "ルーター"], ["cable", "ケーブル"], ["desk", "机"], ["chair", "椅子"],
      ["bench_seat", "長椅子（クッションの座面と背もたれ）"], ["car_seat", "車の運転席"], ["stand", "機器の台（角の丸い柱）"], ["steering_wheel", "車のハンドル"], ["light_panel", "照明のパネル"], ["lead_wire", "電極の線（2 点をたるませてつなぐ）"]],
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
    else if (k === "lead_wire") { /* 電極からモニターへの線：from と to（id・"id.名前"・[x,y,z] mm）を、たるませてつなぐ。sag（mm、既定は長さの 0.18）、r（太さ mm、既定 2.5）、via（通る点 mm） */
      const a = res(p.from), b = res(p.to); if (!a || !b) throw new Error("props3d：lead_wire の from・to が見つからない（" + p.from + " → " + p.to + "）");
      const L = a.distanceTo(b), sag = p.sag != null ? p.sag * U : L * 0.18, dn = new THREE.Vector3(0, -1, 0);
      const pts = p.via ? [a, ...p.via.map(V), b] : [a, a.clone().lerp(b, 0.12).add(new THREE.Vector3(0, 0, 0.04)), a.clone().lerp(b, 0.45).addScaledVector(dn, sag), a.clone().lerp(b, 0.8).addScaledVector(dn, sag * 0.7), b];
      const cu = new THREE.CatmullRomCurve3(pts); core = grp(mesh(new THREE.TubeGeometry(cu, 64, (p.r ?? 2.5) * U, 8, false), p.color || dk), at(mesh(new THREE.SphereGeometry((p.r ?? 2.5) * U * 2.2, 12, 8), "muted"), a.x, a.y, a.z)); core.userData.ends = [a, b]; }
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
    else if (C[k]) core = C[k](p, ctx); else throw new Error("props3d：知らない部品 " + k + "（使えるのは " + [...CATALOG.abstract, ...CATALOG.concrete, ...CATALOG.scene, ...CATALOG.loaded, ...PACK_KINDS.map(x => [x])].map(x => x[0]).join("・") + "）");
    /* 具体の部品（机・PC など）は、既定で灰色の濃淡にする（周りの物は目立たせない）。カメラと、color・emph を書いた物だけ色を付ける。gray:false で元の色 */
    if (C[k] && !["camera", "lens", "led", "photodiode"].includes(k) && p.color == null && p.gray !== false) core.traverse(m => { if (!m.isMesh || !m.material || m.material.isMeshBasicMaterial || !m.material.color || m.userData.keep || m.material.map || m.material.vertexColors || m.material.transparent) return; const c = m.material.color, t = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; m.material = grayMat(t > 0.55 ? "light" : t > 0.25 ? "mid" : "dark"); });
    /* 具体の部品に emph を書いたら、いちばん大きい面（本体）にその色を付ける（周りの小物は元の色） */
    if (C[k] && p.emph && !["camera", "lens", "led", "photodiode"].includes(k)) { let big = null, bv = -1; core.traverse(m => { if (!m.isMesh || !m.geometry || m.material.isMeshBasicMaterial) return; m.geometry.computeBoundingBox(); const s = m.geometry.boundingBox.getSize(new THREE.Vector3()); const v = s.x * s.y + s.y * s.z + s.x * s.z; if (v > bv) { bv = v; big = m; } }); if (big) big.material = mat(p.color); }
    if (p.opacity != null && k !== "person") core.traverse(m => { if (!m.isMesh) return; m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = p.opacity; m.material.depthWrite = false; });
    const g = new THREE.Group(); g.add(core); g.name = p.id || k; g.userData = Object.assign({ spec: p, kind: k }, core.userData || {});
    /* カメラは実物が小さいので、既定で 1.8 倍に描く（模式的な大きさ。scale で変えられる） */
    if (C[k] && (p.scale != null || k === "camera")) core.scale.setScalar(p.scale ?? 1.8);
    if (p.pos) g.position.copy(V(p.pos)); else if (p.at) { const q = res(p.at); if (q) g.position.copy(q).add(p.offset ? V(p.offset) : new THREE.Vector3()); }
    if (p.rot) g.rotation.set(p.rot[0] * Math.PI / 180, p.rot[1] * Math.PI / 180, p.rot[2] * Math.PI / 180, "YXZ");
    const tgt = p.look_at != null ? res(p.look_at) : p.aim ? V(p.aim) : null; if (tgt) { g.lookAt(tgt); g.userData.target = tgt; }
    /* カメラ：光軸・視野・寸法を足す（世界座標の部品は g.userData.extras に入れる。scene に足すのは呼ぶ側） */
    if (k === "camera" && p.mount != null) { const m = Array.isArray(p.mount) ? V(p.mount) : res(p.mount);   /* 取り付け：カメラから mount の点（例 "wheel.column_top"）へ細い支柱と台座 */
      if (m) { g.updateMatrixWorld(true); const a = g.worldToLocal(g.position.clone()), b = g.worldToLocal(m.clone()), d = b.clone().sub(a).normalize();
        const mm = new THREE.MeshStandardMaterial({ color: "#3a4048", roughness: 0.6 }), rd = (u, v, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, u.distanceTo(v), 20), mm); m.position.copy(u).add(v).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().sub(u).normalize()); return m; };
        const st = grp(rd(a, b, 0.006), rd(b.clone().addScaledVector(d, -0.004), b.clone().addScaledVector(d, 0.002), 0.014)); st.userData.part = "mount"; g.add(st); } }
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
    if (p.label_ja && k !== "label") { const lb = A.label(p.short_ja && k === "camera" ? p.short_ja : p.label_ja, { px: p.label_px || 13, bold: k === "camera", tint: k === "camera" ? hexs(p.color || "ok") : null }); g.updateWorldMatrix(true, true); const bb = new THREE.Box3(); core.traverse(m => { if (m.isMesh && m.userData.part !== "fov") bb.expandByObject(m.children.length ? new THREE.Mesh(m.geometry).applyMatrix4(m.matrixWorld) : m); }); if (bb.isEmpty()) bb.setFromObject(core); bb.applyMatrix4(g.matrixWorld.clone().invert()); const hd = k === "person" && core.userData.head; lb.position.set(hd ? hd.x : 0, (g.userData.center ? 0.075 : hd ? hd.y + 0.2 : bb.max.y + 0.04) / (g.scale.y || 1) + (p.label_dy || 0) * U, hd ? hd.z : 0); lb.userData.part = "name"; g.add(lb); }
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
  /* 輪郭線（見た目の決まり、段階 7 の 7-5）：面の折れ目（angle 度より急な所）に細い線を足す。画面・名札・人・透明な光の面には付けない */
  const EDGE_SKIP = new Set(["person", "camera", "cable", "tube", "lead_wire", "beam", "sight", "gps_dots", "brownian_track", "sound_waves", "label", "arrow", "frustum", "asset", "terrain", "sky_cloud", "storm", "road", "room", "loupe"]);
  const edges = (root, o) => { o = o || {}; const k = root.userData && root.userData.kind; if ((k && EDGE_SKIP.has(k)) || root.userData.noEdges) return root;
    const mat = new THREE.LineBasicMaterial({ color: o.color || "#3a4350", transparent: true, opacity: o.opacity ?? 0.45, depthWrite: false }), list = [];
    root.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || !m.geometry || m.userData.part === "name" || m.userData.noEdges) return; const mm = Array.isArray(m.material) ? m.material[0] : m.material;
      if (!mm || mm.isMeshBasicMaterial || mm.map || (mm.transparent && mm.opacity < 0.3)) return; list.push(m); });
    list.forEach(m => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, o.angle ?? 35), mat); e.userData.part = "edge"; e.userData.noShadow = true; e.raycast = () => {}; e.renderOrder = 1; m.add(e); });
    return root; };
  return { build, edges, A, C, CATALOG, PACK_KINDS, place, assetMaterial, dim, axes, grid, cameraInfo, fitLabels, declutter, bounds, threeView, V, U, unitName, fmtLen, col, PAL };
}
if (typeof module !== "undefined") module.exports = { createProps3D };
