// 後処理の共通部品（three.js）。nn-arch のページの build() の最後で呼ばれる window.__illustPost の中で使う
window.__ip = {
  ORANGE: 0xe8710a,
  shadow(THREE, G, cx, cz, w, d, y) {   // 層の下に落ちる柔らかい影
    const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d");
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(40,50,70,.22)"); g.addColorStop(1, "rgba(30,40,60,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(cx, y, cz); m.renderOrder = -1; G.add(m); return m },
  tube(THREE, G, curve, r, color, arrow) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: .45, metalness: 0, emissive: color, emissiveIntensity: .18 });
    G.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 12, false), mat));
    if (arrow) { const e = curve.getPoint(1), d = e.clone().sub(curve.getPoint(.97)).normalize(); const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 3, r * 7, 16), mat);
      cone.position.copy(e).addScaledVector(d, -r * 2.2); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); G.add(cone) }
    return mat },
  arc(THREE, G, p0, p1, h, r, color, arrow) {
    const mid = p0.clone().add(p1).multiplyScalar(.5); mid.y += h * 2;   // 2 次ベジェの頂点は制御点の半分の高さ
    return window.__ip.tube(THREE, G, new THREE.QuadraticBezierCurve3(p0, mid, p1), r, color, arrow) },
  slab(THREE, G, x, y, z, w, h, d, color, edge) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: .04 })); m.position.set(x, y, z); G.add(m);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(edge ?? .55), transparent: true, opacity: .85 }))); return m }
};
