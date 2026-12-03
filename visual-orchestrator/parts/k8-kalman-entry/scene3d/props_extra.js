/* props_extra.js — 入口の挿絵（S1）用に足した小道具（famous-papers の k=8・9・12）
 *
 * kit/props3d/props3d.js の書き方に合わせる：大きさは実寸のメートル、原点は底面の中心、具体の部品は抽象の部品（P3.A）か three の形で作る。
 * 使い方：build_hq.py がページに貼り付け、`extendProps3D(P3, THREE)` で P3.C に足す。定義（JSON）の kind にそのまま書ける。
 * 寸法は定義の pos（mm）で置き、大きさは k（倍率。1 = 実寸）で変える。色は、強調する物だけ color／paint で付ける（周りは灰色）。
 *
 * 追加の部品
 *   道路・部屋：road room
 *   車・衛星：car satellite beam（衛星から車への細い円錐）
 *   GPS：gps_dots（毎回ずれる位置の点列）pin（動きと合わせて出した位置のピン）
 *   家具：sofa bookshelf round_table desk_office chair_office
 *   ロボット：robot_vac（円盤状の掃除ロボット）marker（家具の上の目印）sight（ロボットから目印への視線）
 *   顕微鏡：microscope glass_slide brownian_track loupe
 */
function extendProps3D(P3, THREE) {
  const C = P3.C, A = P3.A, col = P3.col, U = P3.U;
  const M = (c, o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: col(c), roughness: 0.55, metalness: 0.0 }, o || {}));
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); return m; };
  const grp = (...ch) => { const g = new THREE.Group(); ch.forEach(c => c && g.add(c)); return g; };
  const place = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const rnd = seed => { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const gauss = r => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const tex = (w, h, draw, rep) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d"), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
  const bevBox = (w, h, d, c, r, o) => place(mesh(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; })(), { depth: d, bevelEnabled: false, curveSegments: 6 }), M(c, o)), 0, 0, 0);
  /* 角を丸めた箱（底面の中心が原点）。bevBox は XY の板を z に押し出すので、中心合わせ込みで使う */
  const rb = (w, h, d, c, r, o) => { const m = A.rbox(w, h, d, c, r, o); return m; };
  const cylX = (r, len, c, o, r2) => { const m = mesh(new THREE.CylinderGeometry(r2 ?? r, r, len, 32), M(c, o)); m.rotation.z = Math.PI / 2; return m; };
  const cylZ = (r, len, c, o, r2) => { const m = mesh(new THREE.CylinderGeometry(r2 ?? r, r, len, 32), M(c, o)); m.rotation.x = Math.PI / 2; return m; };
  const cylY = (r, h, c, o, r2) => at0(mesh(new THREE.CylinderGeometry(r2 ?? r, r, h, 32), M(c, o)), 0, h / 2, 0);
  const at0 = (o, x, y, z) => { o.position.x += x; o.position.y += y; o.position.z += z; return o; };
  const noShadow = g => { g.userData.noShadow = true; return g; };

  /* ===== 道路：アスファルトの粒・中央の破線・路肩の線・縁石。長さは x。size:[長さ,幅]（mm） ===== */
  C.road = p => {
    const [L, W] = (p.size || [5000, 1900]).map(v => v * U), g = new THREE.Group();
    const asp = tex(1024, 512, (x, w, h) => { x.fillStyle = "#8d939c"; x.fillRect(0, 0, w, h); const r = rnd(7); for (let i = 0; i < 26000; i++) { const v = 120 + r() * 60 | 0; x.fillStyle = `rgba(${v},${v + 3},${v + 8},.35)`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }, [L / 2.2, W / 1.1]);
    asp.repeat.set(Math.max(1, L / 1.6), Math.max(1, W / 0.8));
    const road = mesh(new THREE.BoxGeometry(L, 0.04, W), M("#ffffff", { map: asp, roughness: 0.92 })); road.position.y = 0.02; g.add(road);
    const paint = (len, wid, x, z) => { const b = mesh(new THREE.BoxGeometry(len, 0.003, wid), M("#eef0f3", { roughness: 0.7 })); b.position.set(x, 0.0415, z); return b; };
    const dash = 0.9, gap = 0.7; for (let x = -L / 2 + 0.6; x < L / 2 - dash; x += dash + gap) g.add(paint(dash, 0.1, x + dash / 2, 0));
    g.add(paint(L, 0.1, 0, W / 2 - 0.22), paint(L, 0.1, 0, -W / 2 + 0.22));
    [-1, 1].forEach(s => { const side = mesh(new THREE.BoxGeometry(L, 0.14, 0.7), M("#c9ced6", { roughness: 0.8 })); side.position.set(0, 0.07, s * (W / 2 + 0.35)); g.add(side);
      const cur = mesh(new THREE.BoxGeometry(L, 0.16, 0.12), M("#dfe3e8", { roughness: 0.6 })); cur.position.set(0, 0.08, s * (W / 2 + 0.06)); g.add(cur); });
    g.userData.floorTop = 0.04; return g;
  };

  /* ===== 車：セダン形（側面の輪郭を押し出し）。前は +z。paint で車体の色（既定は灰色）。k で倍率 ===== */
  C.car = p => {
    const k = p.k || 1, paint = p.paint || "#9aa3b0", g = new THREE.Group(), car = new THREE.Group();
    const prof = pts => { const cu = new THREE.CatmullRomCurve3(pts.map(([z, y]) => new THREE.Vector3(z, y, 0)), true, "catmullrom", 0.12); return new THREE.Shape(cu.getPoints(90).map(v => new THREE.Vector2(v.x, v.y))); };
    const ext = (shape, width, bev) => { const geo = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 4 }); geo.translate(0, 0, -(width - 2 * bev) / 2); geo.rotateY(-Math.PI / 2); return geo; };
    const body = mesh(ext(prof([[-2.2, 0.36], [-2.26, 0.72], [-1.95, 0.95], [-1.4, 1.0], [-0.95, 1.0], [1.1, 1.0], [1.65, 0.93], [2.1, 0.82], [2.27, 0.62], [2.2, 0.36], [1.7, 0.3], [-1.7, 0.3]]), 1.8, 0.07), M(paint, { roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12 }));
    body.position.y = 0.0; car.add(body);
    const glassM = M("#3a4a5c", { roughness: 0.06, metalness: 0.35, clearcoat: 1 });
    const cab = mesh(ext(prof([[-1.35, 0.98], [-0.95, 1.38], [-0.6, 1.5], [0.45, 1.5], [0.85, 1.38], [1.2, 0.98], [0.2, 0.96], [-0.6, 0.96]]), 1.7, 0.05), glassM); car.add(cab);
    const roof = mesh(ext(prof([[-0.95, 1.49], [-0.6, 1.545], [0.45, 1.545], [0.78, 1.49], [0.45, 1.46], [-0.6, 1.46]]), 1.72, 0.04), M(paint, { roughness: 0.32, metalness: 0.35, clearcoat: 1 })); car.add(roof);
    /* 車輪：タイヤ・ホイール・ハブ */
    [[-1.33, 1], [-1.33, -1], [1.35, 1], [1.35, -1]].forEach(([z, s]) => { const w = new THREE.Group(); w.add(cylX(0.34, 0.24, "#1d2127", { roughness: 0.9 }), cylX(0.22, 0.25, "#c7ccd4", { metalness: 0.9, roughness: 0.3 }), cylX(0.07, 0.27, "#5b6370", { metalness: 0.8, roughness: 0.4 }));
      for (let i = 0; i < 5; i++) { const sp = mesh(new THREE.BoxGeometry(0.255, 0.035, 0.18), M("#9aa3b0", { metalness: 0.9, roughness: 0.35 })); sp.rotation.x = i * Math.PI * 2 / 5; w.add(sp); }
      w.position.set(s * 0.82, 0.34, z); car.add(w); });
    /* ライトと GPS の受信器（屋根。青） */
    [-0.62, 0.62].forEach(x => { car.add(place(mesh(new THREE.BoxGeometry(0.34, 0.1, 0.05), M("#fff6dc", { emissive: 0xfff2c8, emissiveIntensity: 0.7 })), x, 0.66, 2.24)); car.add(place(mesh(new THREE.BoxGeometry(0.3, 0.08, 0.04), M("#9c2b2b", { emissive: 0x7a1a1a, emissiveIntensity: 0.4 })), x, 0.7, -2.27)); });
    const ant = mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M("#1f4e8c", { roughness: 0.3 })); ant.position.set(0, 1.545, -0.15); car.add(ant);
    car.scale.setScalar(k); g.add(car); g.userData.antenna = new THREE.Vector3(0, 1.62 * k, -0.15 * k); return g;
  };

  /* ===== 衛星：金属の箱・太陽電池パネル 2 枚（格子）・パラボラ。k で倍率（図では実物より大きく描く）。前（地球向き）は -y ===== */
  C.satellite = p => {
    const k = p.k || 1, g = new THREE.Group(), s = new THREE.Group();
    const foil = M("#d3d8df", { metalness: 0.85, roughness: 0.32 });
    s.add(place(mesh(new THREE.BoxGeometry(1.0, 1.0, 1.2), foil), 0, 0, 0));
    s.add(place(mesh(new THREE.BoxGeometry(1.04, 0.1, 1.24), M("#3c4450", { metalness: 0.4, roughness: 0.5 })), 0, 0.45, 0));
    const cells = tex(512, 256, (x, w, h) => { x.fillStyle = "#1c3e78"; x.fillRect(0, 0, w, h); x.strokeStyle = "#8fb0e0"; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * w / 8, 0); x.lineTo(i * w / 8, h); x.stroke(); } for (let j = 0; j <= 4; j++) { x.beginPath(); x.moveTo(0, j * h / 4); x.lineTo(w, j * h / 4); x.stroke(); } });
    [-1, 1].forEach(sd => { const arm = cylX(0.035, 0.7, "#9aa3b0", { metalness: 0.8 }); arm.position.set(sd * 0.85, 0, 0); s.add(arm);
      const panel = mesh(new THREE.BoxGeometry(2.6, 0.04, 1.1), [M("#2a3340"), M("#2a3340"), M("#ffffff", { map: cells, metalness: 0.5, roughness: 0.25 }), M("#2a3340"), M("#2a3340"), M("#2a3340")]); panel.position.set(sd * 2.45, 0, 0); s.add(panel);
      const frame = mesh(new THREE.BoxGeometry(2.66, 0.02, 1.16), M("#c3c9d2", { metalness: 0.8 })); frame.position.set(sd * 2.45, -0.03, 0); s.add(frame); });
    const dish = mesh(new THREE.SphereGeometry(0.42, 32, 12, 0, Math.PI * 2, 0, 0.95), M("#eef0f3", { metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide })); dish.rotation.x = Math.PI; dish.position.set(0, -0.78, 0); s.add(dish);
    s.add(at0(cylY(0.03, 0.34, "#9aa3b0", { metalness: 0.8 }), 0, -0.68, 0)); const feed = cylY(0.02, 0.2, "#9aa3b0", { metalness: 0.8 }); feed.position.set(0, -0.98, 0); s.add(feed);
    s.add(at0(cylY(0.02, 0.5, "#9aa3b0", { metalness: 0.8 }), 0.3, 0.5, 0.3));
    s.scale.setScalar(k); g.add(s); g.userData.center = new THREE.Vector3(0, 0, 0); return g;
  };

  /* ===== 視線の円錐：from から to へ、from で細く to で広がる半透明の円錐＋芯の線。from・to は mm（絶対位置）。color・r（広がり半径 mm）・op ===== */
  C.beam = p => {
    const a = new THREE.Vector3(...p.from).multiplyScalar(U), b = new THREE.Vector3(...p.to).multiplyScalar(U), d = b.clone().sub(a), L = d.length(), r = (p.r ?? 160) * U, g = new THREE.Group();
    const cone = mesh(new THREE.CylinderGeometry(r, 0.006, L, 40, 1, true), new THREE.MeshBasicMaterial({ color: col(p.color || "#1f4e8c"), transparent: true, opacity: p.op ?? 0.15, side: THREE.DoubleSide, depthWrite: false }));
    cone.position.y = L / 2; cone.userData.noShadow = true; g.add(cone);
    const core = mesh(new THREE.CylinderGeometry(p.core ?? 0.012, p.core ?? 0.012, L, 10), new THREE.MeshBasicMaterial({ color: col(p.color || "#1f4e8c"), transparent: true, opacity: 0.85 })); core.position.y = L / 2; g.add(core);
    g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.userData.noShadow = true; g.userData.keepPos = true; return g;
  };

  /* ===== GPS の点列：毎回ずれる位置。中心のまわりに正規分布で n 個（sigma は m 単位でなく mm）。seed で固定。青。 ===== */
  C.gps_dots = p => {
    const g = new THREE.Group(), r = rnd(p.seed || 8), n = p.n || 14, sg = (p.sigma ?? 500) * U, rad = (p.dot ?? 70) * U, c = p.color || "#1f4e8c";
    const sx = p.sx ?? 1, sz = p.sz ?? 1;
    for (let i = 0; i < n; i++) { const x = gauss(r) * sg * sx, z = gauss(r) * sg * sz; const dot = mesh(new THREE.SphereGeometry(rad, 24, 16), M(c, { roughness: 0.25, clearcoat: 1 })); dot.position.set(x, rad * 0.9, z); g.add(dot);
      const ring = mesh(new THREE.RingGeometry(rad * 1.35, rad * 1.8, 32), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.002, z); ring.userData.noShadow = true; g.add(ring); }
    return g;
  };

  /* ===== ピン：動きと合わせて出した位置（橙）。先端が原点。k で倍率 ===== */
  C.pin = p => {
    const k = p.k || 1, c = p.color || "#c8571b", g = new THREE.Group(), h = 0.9 * k, r = 0.28 * k;
    g.add(at0(mesh(new THREE.ConeGeometry(r * 0.85, h, 40), M(c, { roughness: 0.28, clearcoat: 1 })), 0, h / 2, 0)); g.children[0].rotation.x = Math.PI; g.children[0].position.y = h / 2;
    const head = mesh(new THREE.SphereGeometry(r, 40, 24), M(c, { roughness: 0.28, clearcoat: 1 })); head.position.y = h + r * 0.55; g.add(head);
    const hole = mesh(new THREE.SphereGeometry(r * 0.38, 20, 12), M("#fff4ea", { roughness: 0.4 })); hole.position.set(0, h + r * 0.55, r * 0.78); hole.scale.z = 0.5; g.add(hole);
    const ring = mesh(new THREE.RingGeometry(r * 1.1, r * 1.5, 40), new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004; ring.userData.noShadow = true; g.add(ring);
    return g;
  };

  /* ===== 部屋：木目調の床（灰色）・幅木つきの壁。walls:["back","right"] で立てる壁。size:[幅,奥行]（mm） ===== */
  C.room = p => {
    const [W, D] = (p.size || [4600, 3600]).map(v => v * U), H = (p.wall_h ?? 1500) * U, g = new THREE.Group(), walls = p.walls || ["back", "right"];
    const pl = tex(1024, 1024, (x, w, h) => { const r = rnd(3); for (let i = 0; i < 12; i++) { const v = 150 + (r() * 22 | 0); x.fillStyle = `rgb(${v},${v + 2},${v + 6})`; x.fillRect(0, i * h / 12, w, h / 12); x.fillStyle = "rgba(60,66,76,.18)"; x.fillRect(0, i * h / 12, w, 2); for (let j = 0; j < 3; j++) { const px = r() * w; x.fillRect(px, i * h / 12, 2, h / 12); } for (let j = 0; j < 90; j++) { x.fillStyle = `rgba(90,96,106,${0.03 + r() * 0.05})`; x.fillRect(r() * w, i * h / 12 + r() * h / 12, 30 + r() * 120, 1); } } }, [W / 2.4, D / 2.4]);
    g.add(place(mesh(new THREE.BoxGeometry(W, 0.03, D), M("#ffffff", { map: pl, roughness: 0.7 })), 0, 0.015, 0));
    const wallM = M("#eceef2", { roughness: 0.95 }), baseM = M("#c3c9d1", { roughness: 0.6 });
    if (walls.includes("back")) { g.add(place(mesh(new THREE.BoxGeometry(W + 0.12, H, 0.06), wallM), 0, H / 2 + 0.03, -D / 2 - 0.03), place(mesh(new THREE.BoxGeometry(W, 0.1, 0.02), baseM), 0, 0.08, -D / 2 + 0.01)); }
    if (walls.includes("right")) { g.add(place(mesh(new THREE.BoxGeometry(0.06, H, D + 0.12), wallM), W / 2 + 0.03, H / 2 + 0.03, 0), place(mesh(new THREE.BoxGeometry(0.02, 0.1, D), baseM), W / 2 - 0.01, 0.08, 0)); }
    if (walls.includes("left")) { g.add(place(mesh(new THREE.BoxGeometry(0.06, H, D + 0.12), wallM), -W / 2 - 0.03, H / 2 + 0.03, 0), place(mesh(new THREE.BoxGeometry(0.02, 0.1, D), baseM), -W / 2 + 0.01, 0.08, 0)); }
    g.userData.floorTop = 0.03; return g;
  };

  /* ===== 家具（灰色。c で色を変えられる） ===== */
  C.sofa = p => { const c = p.color || "#7d8795", g = new THREE.Group(), W = 1.9, D = 0.85, m = { roughness: 0.9 };
    g.add(at0(A.rbox(W, 0.3, D, c, 0.06, m), 0, 0.08, 0)); [0.05, 0.1].forEach(() => 0);
    [-1, 1].forEach(s => g.add(at0(A.rbox(0.2, 0.34, D, c, 0.07, m), s * (W / 2 - 0.1), 0.2, 0)));
    g.add(at0(A.rbox(W, 0.5, 0.22, c, 0.08, m), 0, 0.2, -D / 2 + 0.11));
    [-1, 1].forEach(s => { g.add(at0(A.rbox(0.77, 0.16, 0.6, "#9aa4b1", 0.07, m), s * 0.39, 0.38, 0.08)); g.add(at0(A.rbox(0.72, 0.4, 0.2, "#9aa4b1", 0.08, m), s * 0.39, 0.4, -D / 2 + 0.3)); });
    [[-0.85, -0.34], [0.85, -0.34], [-0.85, 0.34], [0.85, 0.34]].forEach(([x, z]) => g.add(at0(A.cyl(0.03, 0.08, "#5b6370"), x, 0, z))); return g; };
  C.bookshelf = p => { const c = p.color || "#d9dde3", g = new THREE.Group(), W = 1.0, H = 1.9, D = 0.34, r = rnd(5);
    g.add(at0(A.box(0.04, H, D, c), -W / 2 + 0.02, 0, 0), at0(A.box(0.04, H, D, c), W / 2 - 0.02, 0, 0), at0(A.box(W, H, 0.02, "#6b7480"), 0, 0, -D / 2 + 0.01));
    const ys = [0.02, 0.4, 0.78, 1.16, 1.54, H - 0.04]; ys.forEach(y => g.add(at0(A.box(W, 0.04, D, c), 0, y, 0)));
    const bc = ["#5b6370", "#8a93a0", "#4a5260", "#aab2be", "#6b7480"]; for (let s = 0; s < 4; s++) { let x = -W / 2 + 0.07; while (x < W / 2 - 0.1) { const w = 0.03 + r() * 0.035, h = 0.22 + r() * 0.12; g.add(at0(A.box(w, h, 0.22, bc[(r() * 5) | 0]), x + w / 2, ys[s] + 0.04, -0.02)); x += w + 0.004; if (r() < 0.12) x += 0.1; } }
    return g; };
  C.round_table = p => { const c = p.color || "#d3d8df", g = new THREE.Group(); g.add(at0(A.cyl(0.4, 0.04, c), 0, 0.46, 0), at0(A.cyl(0.05, 0.46, "#8f98a5"), 0, 0, 0), at0(A.cyl(0.26, 0.03, "#8f98a5"), 0, 0, 0)); return g; };
  C.desk_office = p => { const c = p.color || "#a9b1bd", g = new THREE.Group(), W = 1.5, D = 0.7;
    g.add(at0(A.rbox(W, 0.04, D, c, 0.01), 0, 0.72, 0)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(at0(A.box(0.05, 0.72, 0.05, "#7f8896"), a * (W / 2 - 0.05), 0, b * (D / 2 - 0.05))));
    g.add(at0(A.box(0.45, 0.5, D - 0.12, "#a4acb8"), W / 2 - 0.3, 0.22, 0), at0(A.box(0.4, 0.14, 0.01, "#6b7480"), W / 2 - 0.3, 0.52, D / 2 - 0.06), at0(A.box(W - 0.5, 0.4, 0.02, "#8f98a5"), -0.2, 0.3, -D / 2 + 0.08)); return g; };
  C.chair_office = p => { const c = p.color || "#8f98a5", g = new THREE.Group(); g.add(at0(A.cyl(0.03, 0.4, "#5b6370"), 0, 0.06, 0), at0(A.rbox(0.46, 0.07, 0.46, c, 0.05), 0, 0.45, 0), at0(A.rbox(0.44, 0.5, 0.07, c, 0.05), 0, 0.5, -0.22));
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, leg = A.box(0.28, 0.03, 0.04, "#5b6370"); leg.position.set(Math.cos(a) * 0.14, 0.03, Math.sin(a) * 0.14); leg.rotation.y = -a; g.add(leg, at0(A.sphere(0.025, "#2b323c"), Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27)); } return g; };

  /* ===== 掃除ロボット：円盤（直径 0.34 m）・バンパー・上の円筒（距離を測る装置）・ボタン。color で本体の色（強調） ===== */
  C.robot_vac = p => { const k = p.k || 1, c = p.color || "#c8571b", g = new THREE.Group(), r = new THREE.Group();
    r.add(at0(cylY(0.17, 0.085, c, { roughness: 0.3, clearcoat: 1 }), 0, 0.012, 0));
    const bump = mesh(new THREE.TorusGeometry(0.172, 0.014, 12, 60, Math.PI * 1.1), M("#2b323c", { roughness: 0.6 })); bump.rotation.x = Math.PI / 2; bump.rotation.z = -Math.PI * 0.05 - Math.PI * 0.55; bump.position.y = 0.05; r.add(bump);
    r.add(at0(cylY(0.05, 0.03, "#2b323c", { roughness: 0.4 }), 0, 0.097, 0.03), at0(cylY(0.038, 0.012, "#5b6370", { metalness: 0.8 }), 0, 0.127, 0.03));
    r.add(at0(cylY(0.022, 0.006, "#fff4ea", { emissive: 0xffe0c8, emissiveIntensity: 0.5 }), 0, 0.097, -0.08));
    r.add(at0(cylY(0.17, 0.012, "#2b323c"), 0, 0.0, 0)); r.scale.setScalar(k); g.add(r); g.userData.top = new THREE.Vector3(0, 0.13 * k, 0.03 * k); return g; };
  /* 目印：家具の上の小さな物（橙の円錐の旗）。 */
  C.marker = p => { const k = p.k || 1, c = p.color || "#c8571b", g = new THREE.Group(); g.add(at0(cylY(0.05 * k, 0.012 * k, "#5b6370"), 0, 0, 0), at0(cylY(0.007 * k, 0.2 * k, "#5b6370"), 0, 0, 0));
    const flag = mesh(new THREE.ConeGeometry(0.07 * k, 0.15 * k, 4), M(c, { roughness: 0.3, clearcoat: 1 })); flag.rotation.z = -Math.PI / 2; flag.position.set(0.075 * k, 0.17 * k, 0); g.add(flag); return g; };
  /* 視線：ロボットから目印への細い円錐（from・to は mm） */
  C.sight = p => C.beam(Object.assign({ r: 55, op: 0.2 }, p));

  /* ===== 顕微鏡：台・アーム・載物台・回転台と対物レンズ・双眼の鏡筒と接眼レンズ・ピント合わせの輪。前（使う人の側）は +z。 ===== */
  C.microscope = p => { const k = p.k || 1, g = new THREE.Group(), m = new THREE.Group(), paint = p.paint || "#b4bbc6", dark = "#2b323c", met = { metalness: 0.9, roughness: 0.3 };
    const P = { roughness: 0.35, metalness: 0.2, clearcoat: 0.6 };
    m.add(at0(A.rbox(0.2, 0.045, 0.26, paint, 0.03, P), 0, 0, 0));
    m.add(at0(A.rbox(0.06, 0.4, 0.06, paint, 0.025, P), 0, 0.03, -0.085));
    m.add(at0(A.rbox(0.07, 0.07, 0.16, paint, 0.025, P), 0, 0.37, -0.04));
    m.add(at0(A.rbox(0.045, 0.045, 0.07, paint, 0.015, P), 0, 0.2, -0.045));
    /* 載物台（スライドを載せる板）・留め金 */
    m.add(at0(A.rbox(0.13, 0.012, 0.115, dark, 0.006, { roughness: 0.5 }), 0, 0.19, 0.03));
    m.add(at0(A.box(0.004, 0.006, 0.07, "#c7ccd4", { metalness: 0.9 }), -0.034, 0.202, 0.03), at0(A.box(0.004, 0.006, 0.07, "#c7ccd4", { metalness: 0.9 }), 0.034, 0.202, 0.03));
    m.add(at0(cylY(0.016, 0.01, "#fff6dc", { emissive: 0xfff2c8, emissiveIntensity: 0.6 }), 0, 0.045, 0.06));
    /* 回転台と対物レンズ 3 本 */
    m.add(at0(cylY(0.032, 0.025, "#4a5260", met), 0, 0.3, 0.0));
    [[0, 0.03], [-0.032, -0.01], [0.032, -0.01]].forEach(([x, z], i) => { const o = new THREE.Group(); o.add(at0(cylY(0.013, 0.045, i ? "#2b323c" : "#cfd4db", met, 0.008), 0, 0, 0)); o.add(at0(cylY(0.014, 0.008, i ? "#c8571b" : "#1f4e8c", { roughness: 0.4 }), 0, 0.034, 0)); o.position.set(x, 0.244, z + 0.0); if (i) o.rotation.z = x < 0 ? 0.5 : -0.5; if (i === 0) o.position.z = 0.04; m.add(o); });
    /* 双眼の鏡筒（使う人の側へ傾ける） */
    [-0.026, 0.026].forEach(x => { const t = new THREE.Group(); t.add(at0(cylY(0.022, 0.11, paint, P), 0, 0, 0), at0(cylY(0.016, 0.05, dark, { roughness: 0.5 }), 0, 0.11, 0), at0(cylY(0.021, 0.014, "#1d2127", { roughness: 0.9 }), 0, 0.158, 0)); t.position.set(x, 0.4, -0.03); t.rotation.x = 0.55; m.add(t); });
    /* ピント合わせの輪（両側） */
    [-1, 1].forEach(s => { m.add(place(cylX(0.026, 0.022, "#4a5260", { roughness: 0.6 }), s * 0.05, 0.1, -0.085)); m.add(place(cylX(0.016, 0.03, "#7f8896", met), s * 0.065, 0.1, -0.085)); });
    m.scale.setScalar(k); g.add(m); g.userData.stage = new THREE.Vector3(0, 0.196 * k, 0.03 * k); return g; };
  /* スライドグラス＋水の滴（半透明のガラスと水）。底面が載物台の上面。 */
  C.glass_slide = p => { const k = p.k || 1, g = new THREE.Group(), s = new THREE.Group();
    s.add(place(mesh(new THREE.BoxGeometry(0.075, 0.0012, 0.026), M("#dff0ff", { transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false })), 0, 0.0006, 0));
    const d = mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), M("#6aa6e8", { transparent: true, opacity: 0.55, roughness: 0.02, clearcoat: 1, depthWrite: false })); d.scale.set(0.0085, 0.0028, 0.0085); d.position.y = 0.0012; s.add(d);
    s.scale.setScalar(k); g.add(s); return g; };
  /* 粒の軌跡：ランダムウォークの細い管（橙）と、途中の点・今の粒。size は軌跡の広がり、n 歩、seed で固定（mm）。高さは y 方向に固定（平面の動き）。 */
  C.brownian_track = p => { const g = new THREE.Group(), r = rnd(p.seed || 12), n = p.n || 18, step = (p.step ?? 30) * U, w = (p.span ?? 90) * U, rad = (p.r ?? 3) * U, c = p.color || "#c8571b", pts = []; let x = 0, z = 0;
    for (let i = 0; i <= n; i++) { pts.push(new THREE.Vector3(x, 0, z)); let a = r() * Math.PI * 2, l = step * (0.4 + r() * 0.9); x = Math.max(-w, Math.min(w, x + Math.cos(a) * l)); z = Math.max(-w * 0.7, Math.min(w * 0.7, z + Math.sin(a) * l)); }
    const tube = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1), n * 14, rad, 10, false), M(c, { roughness: 0.3, emissive: new THREE.Color(col(c)), emissiveIntensity: 0.25 })); g.add(tube);
    pts.forEach((q, i) => { if (i > 0 && i < pts.length - 1) { const b = mesh(new THREE.SphereGeometry(rad * 1.5, 14, 10), M(c, { roughness: 0.3 })); b.position.copy(q); g.add(b); } });
    const last = pts[pts.length - 1], grain = mesh(new THREE.SphereGeometry(rad * 3.6, 32, 20), M(c, { roughness: 0.2, clearcoat: 1, emissive: new THREE.Color(col(c)), emissiveIntensity: 0.3 })); grain.position.copy(last); g.add(grain); g.userData.grain = last.clone(); return g; };
  /* 拡大の円（ルーペ）：枠つきのガラスの円盤。中に brownian_track を別に置く。r は半径（mm）。円盤の法線は +z（rot で向きを合わせる） */
  C.loupe = p => { const R = (p.r ?? 110) * U, g = new THREE.Group();
    const disc = mesh(new THREE.CircleGeometry(R, 64), M("#ffffff", { transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); disc.position.set(0, R, 0); g.add(disc);
    const ring = mesh(new THREE.TorusGeometry(R, R * 0.045, 16, 72), M("#5b6370", { metalness: 0.7, roughness: 0.35 })); ring.position.set(0, R, 0); g.add(ring);
    const hd = mesh(new THREE.CylinderGeometry(R * 0.07, R * 0.09, R * 1.0, 16), M("#2b323c", { roughness: 0.6 })); hd.position.set(0, -R * 0.0 + 0.0, 0); hd.position.y = -R * 0.0; hd.rotation.x = 0; hd.scale.set(1, 1, 1); hd.position.set(0, -R * 0.45, 0); g.add(hd);
    g.add(at0(cylY(R * 0.4, R * 0.06, "#7f8896"), 0, -R * 0.95, 0)); return g; };

  /* 実験台：木目調の天板（灰色）と脚。size:[幅,奥行]（mm）、h は高さ（mm） */
  C.lab_bench = p => { const [W, D] = (p.size || [1400, 700]).map(v => v * U), h = (p.h ?? 740) * U, g = new THREE.Group(), top = tex(1024, 512, (x, w, hh) => { const r = rnd(9); x.fillStyle = "#c4c9d1"; x.fillRect(0, 0, w, hh); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(90,98,110,${0.04 + r() * 0.07})`; x.fillRect(0, r() * hh, w, 1 + r() * 2); } }, [1, 1]);
    g.add(place(mesh(new THREE.BoxGeometry(W, 0.04, D), M("#ffffff", { map: top, roughness: 0.55, clearcoat: 0.3 })), 0, h - 0.04, 0)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(at0(A.box(0.06, h - 0.04, 0.06, "#7f8896"), a * (W / 2 - 0.06), 0, b * (D / 2 - 0.06)))); g.add(at0(A.box(W - 0.1, 0.12, 0.03, "#9aa3b0"), 0, h - 0.18, -D / 2 + 0.07)); g.userData.top = h; return g; };
  return P3;
}
