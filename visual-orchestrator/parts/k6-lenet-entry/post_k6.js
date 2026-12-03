window.__illustPost = ({ THREE, G, A, BOX, PANELS, hemi, key }) => {
  const I = window.__ip, OR = I.ORANGE; hemi.intensity = .8; key.intensity = 2.3;
  const base = Math.min(...A.layers.map(l => l.pos.y - l.box.y / 2)) - .3;
  for (const l of A.layers) { I.shadow(THREE, G, l.pos.x, 0, l.box.x * 1.8 + 1.2, l.box.z * 1.3, base);
    const m = BOX[l.id].m; if (m.material && m.material.roughness !== undefined) { m.material.roughness = .5; m.material.metalness = .05 } }
  // 入力・出力の数字を 1.3 倍に（層に近い辺は動かさない）
  for (const P of PANELS) { const pm = G.children.find(o => o.material === P.mat); if (!pm) continue; const pw = pm.geometry.parameters.width, s = 1.3; pm.scale.set(s, s, 1);
    const side = P.q.side; pm.position.x += side * pw * (s - 1) / 2 * Math.abs(Math.cos(0.65)); pm.userData.big = true;
    if (side < 0) {   // 入力の上に、フィルタの窓（橙）
      const ph = pm.geometry.parameters.height, w = .9 * pw * 7 / 32, h = .9 * ph * 7 / 32, cx = (14.5 / 32 - .5) * .9 * pw, cy = (.5 - 19.5 / 32) * .9 * ph, bar = pw * .02;
      const mat = new THREE.MeshBasicMaterial({ color: OR, toneMapped: false });
      const add = (x, y, bw, bh) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .05), mat); b.position.set(cx + x, cy + y, .04); pm.add(b) };
      add(0, h / 2, w + bar, bar); add(0, -h / 2, w + bar, bar); add(-w / 2, 0, bar, h + bar); add(w / 2, 0, bar, h + bar);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: OR, transparent: true, opacity: 0, toneMapped: false })); f.position.set(cx, cy, .03); pm.add(f) } }
};
