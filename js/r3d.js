/* 퐁퐁 눈싸움 — r3d: Three.js 3D 렌더러. 게임 규칙(시뮬레이션)은 그대로 두고 화면만 진짜 3D로 그린다.
   좌표: 시뮬레이션 (x, y, 높이 z) → 3D 월드 (X=x, Y=높이, Z=y). WebGL을 못 쓰면 ok=false로 2D 화면을 그대로 쓴다. */
(function () {
  'use strict';
  const SB = window.SB, W = SB.W, H = SB.H, TAU = SB.TAU, T = window.THREE;
  const R3 = { ok: false };
  SB.r3d = R3;
  if (!T) return;

  const CAM = { fov: 42, pitch: 56, dist: 825, tz: 250 };      /* 카메라: 위에서 비스듬히 내려다본다 */
  const CX = W / 2;
  let renderer, scene, camera, sun, flakes, flakeV, lastT = 0, grad;
  const reg = { m: new Map(), f: new Map(), o: new Map(), w: new Map(), p: new Map(), s: new Map(), h: new Map() };
  const root = new T.Group();

  /* ---------- 재료 / 도형 (재사용) ---------- */
  const matCache = {};
  function M(col, o) {
    const k = col + (o ? JSON.stringify(o) : '');
    return matCache[k] || (matCache[k] = new T.MeshToonMaterial(Object.assign({ color: col, gradientMap: grad }, o || {})));
  }
  const GEO = {};
  function geo() {
    GEO.sph = new T.SphereGeometry(1, 28, 18);
    GEO.sphS = new T.SphereGeometry(1, 14, 10);
    GEO.cone = new T.ConeGeometry(1, 1, 14); GEO.cone.translate(0, 0.5, 0);
    GEO.cyl = new T.CylinderGeometry(1, 1, 1, 16); GEO.cyl.translate(0, 0.5, 0);
    GEO.hemi = new T.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2);
    GEO.tor = new T.TorusGeometry(1, 0.2, 10, 28);
    GEO.torH = new T.TorusGeometry(1, 0.2, 10, 24, Math.PI);
    GEO.cap = new T.CapsuleGeometry(1, 1, 6, 14);
    GEO.box = new T.BoxGeometry(1, 1, 1);
    GEO.ring = new T.RingGeometry(0.88, 1, 40);
    GEO.disc = new T.CircleGeometry(1, 32);
    const ex = (shape, d) => { const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; };
    const hs = new T.Shape(); hs.moveTo(0, -0.55); hs.bezierCurveTo(-1.1, 0.05, -0.55, 0.85, 0, 0.3); hs.bezierCurveTo(0.55, 0.85, 1.1, 0.05, 0, -0.55);
    GEO.heart = ex(hs, 0.35);
    const ss = new T.Shape(); ss.moveTo(0, 1); ss.lineTo(0.85, 0.6); ss.quadraticCurveTo(0.85, -0.6, 0, -1); ss.quadraticCurveTo(-0.85, -0.6, -0.85, 0.6); ss.closePath();
    GEO.shield = ex(ss, 0.3);
    const bs = new T.Shape(); [[0.25, 1], [-0.6, -0.1], [0, -0.1], [-0.3, -1], [0.7, 0.3], [0.1, 0.3]].forEach((p, i) => (i ? bs.lineTo(p[0], p[1]) : bs.moveTo(p[0], p[1]))); bs.closePath();
    GEO.bolt = ex(bs, 0.3);
    const sts = new T.Shape(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.45 : 1; if (i) sts.lineTo(Math.cos(an) * r, Math.sin(an) * r); else sts.moveTo(Math.cos(an) * r, Math.sin(an) * r); } sts.closePath(); GEO.star = ex(sts, 0.3);
  }
  function mesh(g, m, sx, sy, sz, x, y, z, parent, shadow) {
    const o = new T.Mesh(g, m); o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); o.position.set(x || 0, y || 0, z || 0);
    if (shadow !== false) o.castShadow = true;
    if (parent) parent.add(o);
    return o;
  }
  const sph = (col, rx, ry, rz, x, y, z, p, sh) => mesh(GEO.sph, M(col), rx, ry, rz, x, y, z, p, sh);
  /* 구 표면의 한 점에 납작한 부품을 붙인다 (법선 방향으로 돌려서) */
  function onSphere(col, R, dir, rx, ry, rz, parent, k) {
    const l = Math.hypot(dir[0], dir[1], dir[2]), n = [dir[0] / l, dir[1] / l, dir[2] / l], o = sph(col, rx, ry, rz, n[0] * R * (k || 0.97), n[1] * R * (k || 0.97), n[2] * R * (k || 0.97), parent, false);
    o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(n[0], n[2]); o.rotation.x = -Math.asin(n[1]);
    return o;
  }

  /* ---------- 캐릭터 ---------- */
  const CH = {
    penguin: { body: '#5f88b6', belly: '#ffffff', feet: '#ffb24d', mitt: '#4d7099' },
    bear: { body: '#c9956b', belly: '#f7e0ca', feet: '#a8764f', mitt: '#b9825a' },
    fox: { body: '#f5a14e', belly: '#fff4e2', feet: '#7a4a2a', mitt: '#e48b3b' },
    bunny: { body: '#f6ecf2', belly: '#ffffff', feet: '#f7b9cc', mitt: '#f1dde9' },
    snowman: { body: '#ffffff', belly: '#eef7fc', feet: '#8fb7d1', mitt: '#8b5a3a' },
    panda: { body: '#ffffff', belly: '#f2f2f4', feet: '#2b2b33', mitt: '#2b2b33' },
    cat: { body: '#ffd9a0', belly: '#ffffff', feet: '#e8b87a', mitt: '#ffd9a0' },
    chick: { body: '#ffe066', belly: '#fff3b0', feet: '#ff9a3d', mitt: '#ffd24a' },
    frog: { body: '#7ed56f', belly: '#e8ffd9', feet: '#5fb34f', mitt: '#7ed56f' },
    pig: { body: '#ffb3c7', belly: '#ffd9e3', feet: '#f08ca8', mitt: '#ffb3c7' },
    owl: { body: '#b58863', belly: '#f3e3c9', feet: '#ff9a3d', mitt: '#b58863' },
    sheep: { body: '#fffdf5', belly: '#fffdf5', feet: '#3b3b4a', mitt: '#3b3b4a' },
    lion: { body: '#f2b04a', belly: '#ffe9bf', feet: '#b97a2a', mitt: '#f2b04a' },
    dino: { body: '#5fc77e', belly: '#e5f7c5', feet: '#3e9b5f', mitt: '#5fc77e' },
    robot: { body: '#cfd9e6', belly: '#ffffff', feet: '#8796a8', mitt: '#8796a8' },
    alien: { body: '#c3a6ff', belly: '#ece2ff', feet: '#8d6fe0', mitt: '#c3a6ff' },
    unicorn: { body: '#fdf3ff', belly: '#ffffff', feet: '#e6b8f0', mitt: '#fdf3ff' },
    frost: { body: '#cfeaff', belly: '#eaf7ff', feet: '#6f9fcb', mitt: '#3a5f8f' },
  };
  function mkHat(id, R) {
    if (id === 'none' || !id) return null;
    const g = new T.Group();
    if (HATX[id]) { HATX[id](g, R); return g; }
    if (id === 'beanie') {
      mesh(GEO.hemi, M('#ef6f6c'), R * 0.97, R * 0.8, R * 0.97, 0, R * 0.42, 0, g);
      const br = mesh(GEO.tor, M('#ffffff'), R * 0.93, R * 0.93, R * 0.65, 0, R * 0.44, 0, g); br.rotation.x = Math.PI / 2;
      sph('#ffffff', R * 0.2, R * 0.2, R * 0.2, 0, R * 1.36, 0, g);
    } else if (id === 'ribbon') {
      const b = new T.Group(); b.position.set(R * 0.55, R * 0.86, R * 0.12); b.rotation.z = -0.5; g.add(b);
      const l = sph('#ff7aa8', R * 0.32, R * 0.17, R * 0.13, -R * 0.27, 0, 0, b); l.rotation.z = -0.45;
      const r = sph('#ff7aa8', R * 0.32, R * 0.17, R * 0.13, R * 0.27, 0, 0, b); r.rotation.z = 0.45;
      sph('#ffc2d8', R * 0.14, R * 0.14, R * 0.14, 0, 0, R * 0.04, b);
    } else if (id === 'crown') {
      mesh(GEO.cyl, M('#ffd24a'), R * 0.47, R * 0.2, R * 0.47, 0, R * 0.8, 0, g);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; mesh(GEO.cone, M('#ffd24a'), R * 0.14, R * 0.4, R * 0.14, Math.cos(a) * R * 0.38, R * 0.96, Math.sin(a) * R * 0.38, g); }
      sph('#ff6f91', R * 0.08, R * 0.08, R * 0.08, 0, R * 0.9, R * 0.47, g, false); sph('#6fd3ff', R * 0.06, R * 0.06, R * 0.06, R * 0.33, R * 0.9, R * 0.33, g, false); sph('#6fd3ff', R * 0.06, R * 0.06, R * 0.06, -R * 0.33, R * 0.9, R * 0.33, g, false);
    } else if (id === 'flower') {
      const f = new T.Group(); f.position.set(R * 0.5, R * 0.9, R * 0.2); f.rotation.z = -0.5; g.add(f);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; sph('#ff9ec4', R * 0.17, R * 0.1, R * 0.17, Math.cos(a) * R * 0.21, 0, Math.sin(a) * R * 0.21, f); }
      sph('#ffe066', R * 0.13, R * 0.12, R * 0.13, 0, R * 0.04, 0, f);
    } else if (id === 'earmuffs') {
      const b = mesh(GEO.torH, M('#6b7a8f'), R * 1.0, R * 1.0, R * 0.5, 0, R * 0.04, 0, g);
      [-1, 1].forEach((sd) => { sph('#ff7aa8', R * 0.2, R * 0.3, R * 0.3, sd * R * 1.0, R * 0.04, 0, g); sph('#ffc2d8', R * 0.22, R * 0.2, R * 0.2, sd * R * 1.06, R * 0.04, 0, g, false); });
    } else if (id === 'santa') {
      mesh(GEO.hemi, M('#e0383e'), R * 0.97, R * 0.8, R * 0.97, 0, R * 0.42, 0, g);
      const br = mesh(GEO.tor, M('#ffffff'), R * 0.93, R * 0.93, R * 0.65, 0, R * 0.44, 0, g); br.rotation.x = Math.PI / 2;
      const tip = mesh(GEO.cone, M('#e0383e'), R * 0.5, R * 0.95, R * 0.5, 0, R * 1.0, 0, g); tip.rotation.x = -0.65;
      sph('#ffffff', R * 0.2, R * 0.2, R * 0.2, 0, R * 1.62, -R * 0.55, g);
    } else if (id === 'antlers') {
      [-1, 1].forEach((sd) => {
        const a = mesh(GEO.cyl, M('#9a6a3f'), R * 0.07, R * 0.62, R * 0.07, sd * R * 0.4, R * 0.86, 0, g); a.rotation.z = -sd * 0.38;
        const b = mesh(GEO.cyl, M('#9a6a3f'), R * 0.06, R * 0.34, R * 0.06, sd * R * 0.62, R * 1.22, 0, g); b.rotation.z = sd * 0.5;
        const c2 = mesh(GEO.cyl, M('#9a6a3f'), R * 0.06, R * 0.3, R * 0.06, sd * R * 0.56, R * 1.04, 0, g); c2.rotation.z = -sd * 0.95;
      });
    } else if (id === 'halo') {
      const h = mesh(GEO.tor, M('#ffe066', { emissive: '#ffb800', emissiveIntensity: 0.55 }), R * 0.52, R * 0.52, R * 0.42, 0, R * 1.5, 0, g, false); h.rotation.x = Math.PI / 2;
    } else if (id === 'helmet') {
      mesh(GEO.hemi, M('#6fa8dc'), R * 1.02, R * 0.88, R * 1.02, 0, R * 0.34, 0, g);
      mesh(GEO.box, M('#ffffff'), R * 0.2, R * 0.04, R * 1.7, 0, R * 1.2, 0, g, false);
      mesh(GEO.cyl, M('#4d7fb0'), R * 1.04, R * 0.07, R * 1.04, 0, R * 0.36, 0, g, false);
      sph('#ffe066', R * 0.14, R * 0.1, R * 0.08, 0, R * 0.9, R * 0.92, g, false);
    } else if (id === 'party') {
      mesh(GEO.cone, M('#ff7aa8'), R * 0.45, R * 1.0, R * 0.45, 0, R * 0.8, 0, g);
      [[0.25, 0.3, '#ffe066'], [-0.3, 0.55, '#6fd3ff'], [0.1, 0.78, '#9be29b']].forEach((a, i) => { const y = R * (1.0 + a[1] * 0.5), r = R * 0.4 * (1 - a[1] * 0.9); sph(a[2], R * 0.07, R * 0.07, R * 0.07, Math.cos(i * 2.3) * r * 0.9, y, Math.sin(i * 2.3) * r * 0.9, g, false); });
      sph('#ffe066', R * 0.14, R * 0.14, R * 0.14, 0, R * 1.82, 0, g);
    } else if (id === 'tophat') {
      mesh(GEO.cyl, M('#2f3e50'), R * 0.84, R * 0.1, R * 0.84, 0, R * 0.9, 0, g);
      mesh(GEO.cyl, M('#2f3e50'), R * 0.5, R * 0.74, R * 0.5, 0, R * 0.95, 0, g);
      mesh(GEO.cyl, M('#e0525e'), R * 0.515, R * 0.16, R * 0.515, 0, R * 1.0, 0, g);
    }
    return g;
  }
  /* 옷: 몸에 붙는 장식 */
  function mkOutfit(id, R, c, o) {
    if (!id || id === 'none') return;
    if (OUTX[id]) { OUTX[id](R, c, o); return; }
    if (id === 'stripes') {
      [[-0.1, '#ff7aa8'], [-0.3, '#ff7aa8']].forEach((a) => { const r = R * Math.sqrt(1 - a[0] * a[0]) * 0.97, b = mesh(GEO.tor, M(a[1]), r, r, r * 0.55, 0, a[0] * R, 0, c, false); b.rotation.x = Math.PI / 2; });
    } else if (id === 'bowtie') {
      [-1, 1].forEach((sd) => { const w = mesh(GEO.cone, M('#e0525e'), R * 0.17, R * 0.36, R * 0.12, 0, -R * 0.62, R * 0.93, c, false); w.rotation.z = -sd * Math.PI / 2; });
      sph('#b8303c', R * 0.09, R * 0.09, R * 0.08, 0, -R * 0.62, R * 0.97, c, false);
    } else if (id === 'backpack') {
      sph('#ff9a3d', R * 0.5, R * 0.58, R * 0.34, 0, -R * 0.08, -R * 1.02, c); sph('#ffb877', R * 0.3, R * 0.2, R * 0.2, 0, -R * 0.26, -R * 1.3, c, false);
      [-1, 1].forEach((sd) => { const b = mesh(GEO.box, M('#e07a2a'), R * 0.1, R * 0.95, R * 0.05, sd * R * 0.42, -R * 0.12, R * 0.9, c, false); b.rotation.z = sd * 0.12; b.rotation.x = -0.08; });
    } else if (id === 'cape') {
      const cp = sph('#e0525e', R * 0.98, R * 1.18, R * 0.22, 0, -R * 0.28, -R * 0.99, c); cp.rotation.x = -0.1;
      sph('#b8303c', R * 0.74, R * 0.96, R * 0.12, 0, -R * 0.3, -R * 1.08, c, false);
      sph('#ffd24a', R * 0.1, R * 0.1, R * 0.08, -R * 0.44, -R * 0.66, R * 0.78, c, false); sph('#ffd24a', R * 0.1, R * 0.1, R * 0.08, R * 0.44, -R * 0.66, R * 0.78, c, false);
    } else if (id === 'wings') {
      o.wings = [-1, 1].map((sd) => { const g = new T.Group(); g.position.set(sd * R * 0.5, R * 0.08, -R * 0.96); c.add(g); const w = sph('#ffffff', R * 0.78, R * 0.34, R * 0.1, sd * R * 0.5, R * 0.18, 0, g), w2 = sph('#e4f2ff', R * 0.55, R * 0.25, R * 0.09, sd * R * 0.4, -R * 0.18, 0, g, false); w.rotation.z = sd * 0.5; w2.rotation.z = sd * 0.25; g.userData.sd = sd; return g; });
    }
  }
  /* 안경 / 고글: 눈 앞에 붙인다 */
  function mkFace(id, R, c) {
    if (!id || id === 'none') return;
    if (FACEX[id]) { FACEX[id](R, c); return; }
    const ex = R * 0.33, ey = R * 0.15, ez = R * 1.0;
    if (id === 'glasses') {
      [-1, 1].forEach((sd) => mesh(GEO.tor, M('#2f3e50'), R * 0.22, R * 0.22, R * 0.5, sd * ex, ey, ez, c, false));
      mesh(GEO.box, M('#2f3e50'), R * 0.16, R * 0.035, R * 0.035, 0, ey + R * 0.03, ez, c, false);
    } else if (id === 'sunglasses') {
      [-1, 1].forEach((sd) => { sph('#1f2a38', R * 0.23, R * 0.18, R * 0.05, sd * ex, ey, ez, c, false); sph('#ffffff', R * 0.05, R * 0.03, R * 0.02, sd * ex - R * 0.07, ey + R * 0.07, ez + R * 0.05, c, false); });
      mesh(GEO.box, M('#1f2a38'), R * 0.2, R * 0.045, R * 0.04, 0, ey + R * 0.04, ez, c, false);
    } else if (id === 'heartglasses') {
      [-1, 1].forEach((sd) => mesh(GEO.heart, M('#ff4f86'), R * 0.24, R * 0.24, R * 0.12, sd * ex, ey, ez, c, false));
      mesh(GEO.box, M('#ff4f86'), R * 0.16, R * 0.035, R * 0.035, 0, ey + R * 0.06, ez, c, false);
    } else if (id === 'goggles') {
      mesh(GEO.cyl, M('#2f3e50'), R * 1.0, R * 0.2, R * 1.0, 0, ey - R * 0.1, 0, c, false);
      [-1, 1].forEach((sd) => { sph('#2f3e50', R * 0.3, R * 0.25, R * 0.09, sd * ex, ey, ez - R * 0.04, c, false); sph('#ffb259', R * 0.24, R * 0.19, R * 0.08, sd * ex, ey, ez + R * 0.01, c, false); sph('#ffffff', R * 0.05, R * 0.03, R * 0.02, sd * ex - R * 0.07, ey + R * 0.07, ez + R * 0.08, c, false); });
    }
  }
  /* ---------- 새 모자 / 옷 / 안경 / 친구 ---------- */
  const HATX = {
    sprout(g, R) { mesh(GEO.cyl, M('#6dbb5a'), R * 0.05, R * 0.3, R * 0.05, 0, R * 0.95, 0, g, false); [-1, 1].forEach((sd) => { const l = sph('#8fe07a', R * 0.24, R * 0.07, R * 0.13, sd * R * 0.2, R * 1.3, 0, g, false); l.rotation.z = sd * 0.5; }); },
    strawhat(g, R) { mesh(GEO.cyl, M('#f2d28a'), R * 1.4, R * 0.06, R * 1.4, 0, R * 0.8, 0, g, false); mesh(GEO.hemi, M('#f2d28a'), R * 0.66, R * 0.5, R * 0.66, 0, R * 0.84, 0, g); mesh(GEO.cyl, M('#e0525e'), R * 0.67, R * 0.1, R * 0.67, 0, R * 0.86, 0, g, false); },
    catears(g, R) { [-1, 1].forEach((sd) => { const e = mesh(GEO.cone, M('#4a4458'), R * 0.3, R * 0.5, R * 0.16, sd * R * 0.55, R * 0.74, 0, g); e.rotation.z = -sd * 0.3; const i2 = mesh(GEO.cone, M('#ffb6c1'), R * 0.17, R * 0.34, R * 0.1, sd * R * 0.55, R * 0.76, R * 0.08, g, false); i2.rotation.z = -sd * 0.3; }); },
    bunnyears(g, R) { [-1, 1].forEach((sd) => { const e = mesh(GEO.cap, M('#ffffff'), R * 0.17, R * 0.5, R * 0.12, sd * R * 0.36, R * 1.45, 0, g); e.rotation.z = -sd * 0.2; const i2 = mesh(GEO.cap, M('#f9b5c9'), R * 0.08, R * 0.36, R * 0.05, sd * R * 0.36 + sd * R * 0.02, R * 1.45, R * 0.07, g, false); i2.rotation.z = -sd * 0.2; }); },
    chef(g, R) { mesh(GEO.cyl, M('#ffffff'), R * 0.6, R * 0.3, R * 0.6, 0, R * 0.82, 0, g); sph('#ffffff', R * 0.5, R * 0.45, R * 0.5, 0, R * 1.4, 0, g); [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].forEach((a) => sph('#ffffff', R * 0.28, R * 0.3, R * 0.28, a[0] * R, R * 1.2, a[1] * R, g, false)); },
    pirate(g, R) {
      mesh(GEO.hemi, M('#2b2b33'), R * 1.05, R * 0.65, R * 1.05, 0, R * 0.55, 0, g); sph('#2b2b33', R * 1.3, R * 0.12, R * 0.75, 0, R * 0.62, 0, g, false);
      sph('#ffffff', R * 0.15, R * 0.15, R * 0.04, 0, R * 0.98, R * 0.84, g, false);
      [-1, 1].forEach((sd) => { const b = mesh(GEO.box, M('#ffffff'), R * 0.42, R * 0.05, R * 0.04, 0, R * 0.8, R * 0.87, g, false); b.rotation.z = sd * 0.5; });
    },
    cowboy(g, R) { mesh(GEO.cyl, M('#a9703c'), R * 1.4, R * 0.05, R * 1.4, 0, R * 0.8, 0, g, false); mesh(GEO.cyl, M('#a9703c'), R * 0.5, R * 0.45, R * 0.5, 0, R * 0.82, 0, g); mesh(GEO.cyl, M('#6a3f24'), R * 0.52, R * 0.1, R * 0.52, 0, R * 0.86, 0, g, false); sph('#ffd24a', R * 0.08, R * 0.06, R * 0.04, 0, R * 0.9, R * 0.52, g, false); },
    mushroom(g, R) { mesh(GEO.hemi, M('#ef5350'), R * 1.15, R * 0.85, R * 1.15, 0, R * 0.55, 0, g); [[0.3, 0.5], [2.0, 0.6], [3.6, 0.65], [5.0, 0.5], [0, 0]].forEach((a) => { const x = Math.cos(a[0]) * a[1], z = Math.sin(a[0]) * a[1], y = 0.55 + 0.85 * Math.sqrt(Math.max(0, 1 - Math.pow(a[1] / 1.15, 2))); sph('#ffffff', R * 0.16, R * 0.1, R * 0.16, x * R, y * R, z * R, g, false); }); },
    pumpkin(g, R) { sph('#ff9a3d', R * 0.55, R * 0.45, R * 0.55, 0, R * 1.12, 0, g); mesh(GEO.cyl, M('#5fa84a'), R * 0.07, R * 0.2, R * 0.07, 0, R * 1.5, 0, g, false); [-1, 1].forEach((sd) => sph('#3b2a2a', R * 0.07, R * 0.1, R * 0.03, sd * R * 0.2, R * 1.2, R * 0.5, g, false)); sph('#3b2a2a', R * 0.2, R * 0.05, R * 0.03, 0, R * 1.02, R * 0.5, g, false); },
    propeller(g, R) {
      mesh(GEO.hemi, M('#6fd3ff'), R * 0.97, R * 0.7, R * 0.97, 0, R * 0.45, 0, g); mesh(GEO.cyl, M('#ffd24a'), R * 0.98, R * 0.1, R * 0.98, 0, R * 0.5, 0, g, false);
      mesh(GEO.cyl, M('#cfd8e0'), R * 0.04, R * 0.25, R * 0.04, 0, R * 1.1, 0, g, false);
      const pg = new T.Group(); pg.position.set(0, R * 1.38, 0); g.add(pg);
      mesh(GEO.box, M('#ff5d5d'), R * 0.85, R * 0.03, R * 0.17, 0, 0, 0, pg, false); mesh(GEO.box, M('#ffd24a'), R * 0.17, R * 0.03, R * 0.85, 0, 0, 0, pg, false); sph('#ffffff', R * 0.08, R * 0.08, R * 0.08, 0, 0, 0, pg, false);
      g.userData.prop = pg;
    },
    ninja(g, R) { const b = mesh(GEO.tor, M('#e0383e'), R * 0.82, R * 0.82, R * 0.4, 0, R * 0.58, 0, g, false); b.rotation.x = Math.PI / 2; sph('#cfd8e0', R * 0.22, R * 0.15, R * 0.04, 0, R * 0.58, R * 0.82, g, false); [-1, 1].forEach((sd) => { const t = mesh(GEO.box, M('#e0383e'), R * 0.13, R * 0.55, R * 0.05, sd * R * 0.12, R * 0.4, -R * 0.84, g, false); t.rotation.z = sd * 0.35; }); },
    grad(g, R) { mesh(GEO.cyl, M('#2f3e50'), R * 0.5, R * 0.22, R * 0.5, 0, R * 0.85, 0, g); const bd = mesh(GEO.box, M('#2f3e50'), R * 1.3, R * 0.07, R * 1.3, 0, R * 1.07, 0, g); bd.rotation.y = 0.4; sph('#ffd24a', R * 0.07, R * 0.07, R * 0.07, 0, R * 1.13, 0, g, false); mesh(GEO.box, M('#ffd24a'), R * 0.03, R * 0.4, R * 0.03, R * 0.6, R * 0.85, R * 0.2, g, false); sph('#ffd24a', R * 0.07, R * 0.1, R * 0.07, R * 0.6, R * 0.82, R * 0.2, g, false); },
    viking(g, R) {
      mesh(GEO.hemi, M('#9aa8b8'), R * 1.03, R * 0.85, R * 1.03, 0, R * 0.33, 0, g); mesh(GEO.cyl, M('#6a7888'), R * 1.04, R * 0.1, R * 1.04, 0, R * 0.36, 0, g, false);
      [-1, 1].forEach((sd) => { const h = mesh(GEO.cone, M('#f4ead0'), R * 0.16, R * 0.62, R * 0.16, sd * R * 0.93, R * 0.74, 0, g); h.rotation.z = -sd * 0.95; });
    },
    wizard(g, R) {
      mesh(GEO.cyl, M('#5b3fb0'), R * 1.25, R * 0.06, R * 1.25, 0, R * 0.8, 0, g, false);
      const tg = new T.Group(); tg.position.set(0, R * 0.82, 0); tg.rotation.x = -0.22; g.add(tg);
      mesh(GEO.cone, M('#6a4cc8'), R * 0.7, R * 1.5, R * 0.7, 0, 0, 0, tg); mesh(GEO.cyl, M('#ffd24a'), R * 0.68, R * 0.12, R * 0.68, 0, R * 0.05, 0, tg, false);
      [[0.4, 0.9, 0.8], [0.7, 4.2, 0.55], [0.95, 2.4, 0.35]].forEach((a) => { const r = R * 0.7 * (1 - a[0] / 1.5) * 1.02; sph('#ffe066', R * 0.07, R * 0.07, R * 0.03, Math.cos(a[1]) * r, a[0] * R, Math.sin(a[1]) * r, tg, false); });
    },
    laurel(g, R) { const b = mesh(GEO.tor, M('#4fa04a'), R * 0.82, R * 0.82, R * 0.3, 0, R * 0.62, 0, g, false); b.rotation.x = Math.PI / 2; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, l = sph('#6dbb5a', R * 0.17, R * 0.06, R * 0.07, Math.cos(a) * R * 0.84, R * 0.64, Math.sin(a) * R * 0.84, g, false); l.rotation.y = -(a + Math.PI / 2); } },
    tiara(g, R) {
      const m = M('#dff2ff', { emissive: '#9fd8ff', emissiveIntensity: 0.35 });
      for (let i = -2; i <= 2; i++) { const a = Math.PI / 2 + i * 0.42, h = R * (0.42 - Math.abs(i) * 0.08); mesh(GEO.cone, m, R * 0.1, h, R * 0.1, Math.cos(a) * R * 0.64, R * 0.72 + Math.abs(i) * 0.02 * R, Math.sin(a) * R * 0.64, g, false); }
      const b = mesh(GEO.tor, m, R * 0.66, R * 0.66, R * 0.3, 0, R * 0.74, 0, g, false); b.rotation.x = Math.PI / 2; sph('#6fd3ff', R * 0.09, R * 0.09, R * 0.07, 0, R * 0.92, R * 0.66, g, false);
    },
  };

  /* ---------- 얼음 군단 (적 전용 모델) ----------
     내가 고르는 친구들과 한눈에 구분되도록: 얼음 색 몸 + 화난 눈썹 + 빛나는 눈 + 머리·어깨의 얼음 결정.
     머리 장식(f.lh)은 졸개 종류/보스마다 다르다. 월드(f.leg)마다 색이 다르다. */
  const GL = (lg, k) => M(lg.glow, { emissive: lg.glow, emissiveIntensity: k || 0.45 });
  const crys = (g, lg, R, x, y, z, w, h, rz, rx) => { const q = mesh(GEO.cone, GL(lg), R * w, R * h, R * w, x * R, y * R, z * R, g, false); q.rotation.z = rz || 0; q.rotation.x = rx || 0; return q; };
  const HEADX_L = {
    spikes(g, R, lg) { crys(g, lg, R, 0, 0.86, 0, 0.13, 0.6); [-1, 1].forEach((sd) => { crys(g, lg, R, sd * 0.3, 0.8, 0, 0.1, 0.42, -sd * 0.4); crys(g, lg, R, sd * 0.55, 0.62, 0, 0.08, 0.3, -sd * 0.8); }); },
    top(g, R, lg) { mesh(GEO.cyl, M(lg.dark), R * 0.82, R * 0.06, R * 0.82, 0, R * 0.8, 0, g, false); mesh(GEO.cyl, M(lg.dark), R * 0.5, R * 0.62, R * 0.5, 0, R * 0.84, 0, g); mesh(GEO.cyl, GL(lg, 0.3), R * 0.52, R * 0.1, R * 0.52, 0, R * 0.92, 0, g, false); crys(g, lg, R, 0.28, 1.45, 0, 0.09, 0.4, -0.3); crys(g, lg, R, -0.1, 1.45, 0.1, 0.07, 0.3, 0.25); },
    vhelm(g, R, lg) { mesh(GEO.hemi, M(lg.mid), R * 1.03, R * 0.85, R * 1.03, 0, R * 0.33, 0, g); mesh(GEO.cyl, M(lg.dark), R * 1.04, R * 0.1, R * 1.04, 0, R * 0.36, 0, g, false); [-1, 1].forEach((sd) => { const h = mesh(GEO.cone, GL(lg), R * 0.17, R * 0.7, R * 0.17, sd * R * 0.9, R * 0.62, 0, g); h.rotation.z = -sd * 1.0; }); },
    crown(g, R, lg) { const b = mesh(GEO.tor, M(lg.dark), R * 0.68, R * 0.68, R * 0.4, 0, R * 0.78, 0, g, false); b.rotation.x = Math.PI / 2; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; crys(g, lg, R, Math.cos(a) * 0.68, 0.78, Math.sin(a) * 0.68, 0.1, i % 2 ? 0.4 : 0.6, 0, 0); } },
    cap(g, R, lg) { mesh(GEO.hemi, M(lg.mid), R * 0.97, R * 0.8, R * 0.97, 0, R * 0.42, 0, g); const b = mesh(GEO.tor, M(lg.ice), R * 0.93, R * 0.93, R * 0.65, 0, R * 0.44, 0, g, false); b.rotation.x = Math.PI / 2; crys(g, lg, R, 0, 1.0, 0, 0.16, 0.5); },
    helm(g, R, lg) { mesh(GEO.hemi, M(lg.dark), R * 1.03, R * 0.9, R * 1.03, 0, R * 0.3, 0, g); mesh(GEO.cyl, M(lg.mid), R * 1.04, R * 0.08, R * 1.04, 0, R * 0.34, 0, g, false); crys(g, lg, R, 0, 1.0, 0, 0.12, 0.7); [-1, 1].forEach((sd) => crys(g, lg, R, sd * 0.32, 0.95, 0, 0.09, 0.45, -sd * 0.3)); },
    tiara(g, R, lg) { const b = mesh(GEO.tor, M(lg.mid), R * 0.66, R * 0.66, R * 0.3, 0, R * 0.74, 0, g, false); b.rotation.x = Math.PI / 2; crys(g, lg, R, 0, 0.76, 0.5, 0.13, 0.95, 0, 0.18); [-1, 1].forEach((sd) => { crys(g, lg, R, sd * 0.36, 0.76, 0.4, 0.09, 0.6, -sd * 0.35, 0.1); crys(g, lg, R, sd * 0.62, 0.7, 0.15, 0.07, 0.42, -sd * 0.7, 0); }); },
    horns(g, R, lg) { [-1, 1].forEach((sd) => { const h = mesh(GEO.cone, GL(lg, 0.3), R * 0.2, R * 0.85, R * 0.2, sd * R * 0.55, R * 0.7, 0, g); h.rotation.z = -sd * 0.62; const t = mesh(GEO.cone, GL(lg), R * 0.1, R * 0.4, R * 0.1, sd * R * 1.05, R * 1.35, 0, g, false); t.rotation.z = sd * 0.1; }); crys(g, lg, R, 0, 0.9, 0.2, 0.09, 0.4); },
    peak(g, R, lg) { mesh(GEO.hemi, M(lg.mid), R * 0.97, R * 0.75, R * 0.97, 0, R * 0.42, 0, g); const tg = new T.Group(); tg.position.set(0, R * 0.9, 0); tg.rotation.z = -0.55; g.add(tg); mesh(GEO.cone, M(lg.mid), R * 0.62, R * 1.3, R * 0.62, 0, 0, 0, tg); crys(tg, lg, R, 0, 1.28, 0, 0.14, 0.34); const b = mesh(GEO.tor, M(lg.ice), R * 0.93, R * 0.93, R * 0.65, 0, R * 0.44, 0, g, false); b.rotation.x = Math.PI / 2; },
    mage(g, R, lg) { mesh(GEO.cyl, M(lg.dark), R * 1.2, R * 0.06, R * 1.2, 0, R * 0.8, 0, g, false); const tg = new T.Group(); tg.position.set(0, R * 0.82, 0); tg.rotation.x = -0.22; g.add(tg); mesh(GEO.cone, M(lg.dark), R * 0.7, R * 1.5, R * 0.7, 0, 0, 0, tg); mesh(GEO.cyl, GL(lg, 0.3), R * 0.68, R * 0.12, R * 0.68, 0, R * 0.05, 0, tg, false); sph(lg.glow, R * 0.15, R * 0.15, R * 0.15, 0, R * 1.58, 0, tg, false).material = GL(lg, 0.7); },
    king(g, R, lg) { const b = mesh(GEO.tor, M(lg.dark), R * 0.7, R * 0.7, R * 0.45, 0, R * 0.8, 0, g, false); b.rotation.x = Math.PI / 2; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; crys(g, lg, R, Math.cos(a) * 0.7, 0.8, Math.sin(a) * 0.7, 0.1, i % 3 === 0 ? 0.85 : 0.5, 0, 0); } [-1, 1].forEach((sd) => { const h = mesh(GEO.cone, GL(lg, 0.3), R * 0.2, R * 0.95, R * 0.2, sd * R * 0.8, R * 0.62, 0, g); h.rotation.z = -sd * 0.85; }); sph(lg.glow, R * 0.12, R * 0.16, R * 0.08, 0, R * 0.98, R * 0.68, g, false).material = GL(lg, 0.8); },
  };
  /* 얼굴·어깨·가슴: 화난 눈썹, 빛나는 눈동자, 얼음 결정 갑옷 */
  function legionDress(f, R, c, lg, o) {
    const boss = !!f.boss;
    o.lgBrow = []; o.lgGlow = [];
    [-1, 1].forEach((s) => {
      const br = onSphere(lg.dark, R, [s * 0.34, 0.5, 0.86], R * 0.24, R * 0.055, R * 0.06, c, 1.0); br.rotation.z = s * 0.52; o.lgBrow.push(br);
      const gl = onSphere(lg.glow, R, [s * 0.35, 0.13, 0.93], R * 0.07, R * 0.09, R * 0.05, c, 1.0); gl.material = GL(lg, 0.9); o.lgGlow.push(gl);
    });
    if (f.char === 'frost' || f.char === 'snowman') {                                   /* 고드름 코 */
      const n = mesh(GEO.cone, M('#bfe9ff', { emissive: lg.glow, emissiveIntensity: 0.25 }), R * 0.11, R * 0.5, R * 0.11, 0, -R * 0.04, R * 0.98, c); n.rotation.x = Math.PI / 2;
    }
    const hs = HEADX_L[f.lh] || HEADX_L.spikes, hg = new T.Group(); hs(hg, R, lg); o.hat = hg; c.add(hg);
    const sz = boss ? 1.5 : f.ftype === 'tank' ? 1.2 : 0.9;
    if (boss || f.ftype === 'tank') [-1, 1].forEach((sd) => {                          /* 어깨 결정 */
      crys(c, lg, R, sd * 0.88, 0.06, 0.05, 0.2 * sz, 0.7 * sz, -sd * 0.95);
      crys(c, lg, R, sd * 0.78, 0.25, -0.1, 0.12 * sz, 0.42 * sz, -sd * 0.6);
    });
    if (boss) {
      const gm = mesh(GEO.box, GL(lg, 0.7), R * 0.18, R * 0.18, R * 0.08, 0, -R * 0.25, R * 1.03, c, false); gm.rotation.z = Math.PI / 4;   /* 가슴 보석 */
      for (let i = 0; i < 5; i++) crys(c, lg, R, (i - 2) * 0.3, 0.2 - Math.abs(i - 2) * 0.06, -0.95, 0.12, 0.55 - Math.abs(i - 2) * 0.08, 0, -2.4);   /* 등 결정 */
    }
  }
  const OUTX = {
    tie(R, c) { const e = (col, rx, ry, rz, x, y, z) => sph(col, R * rx, R * ry, R * rz, R * x, R * y, R * z, c, false); e('#e0383e', 0.14, 0.11, 0.09, 0, -0.86, 0.74); e('#e0383e', 0.17, 0.3, 0.06, 0, -1.02, 0.66); e('#b82a30', 0.17, 0.3, 0.02, 0, -1.02, 0.7); },
    apron(R, c) { const e = (col, rx, ry, rz, x, y, z) => sph(col, R * rx, R * ry, R * rz, R * x, R * y, R * z, c, false); e('#ffcf8a', 0.62, 0.3, 0.46, 0, -0.9, 0.38); e('#ffb3c6', 0.22, 0.14, 0.06, 0, -0.9, 0.84); [-1, 1].forEach((sd) => e('#ffcf8a', 0.05, 0.22, 0.06, sd * 0.3, -0.42, 0.95)); },
    overalls(R, c) { const e = (col, rx, ry, rz, x, y, z) => sph(col, R * rx, R * ry, R * rz, R * x, R * y, R * z, c, false); e('#4a7fd8', 0.72, 0.3, 0.5, 0, -0.9, 0.36); e('#3563b8', 0.2, 0.12, 0.05, 0, -0.9, 0.86); [-1, 1].forEach((sd) => { e('#4a7fd8', 0.06, 0.24, 0.06, sd * 0.32, -0.38, 0.95); e('#ffd24a', 0.07, 0.07, 0.04, sd * 0.32, -0.58, 0.97); }); },
    lei(R, c) { const b = mesh(GEO.tor, M('#6dbb5a'), R * 1.0, R * 1.0, R * 0.7, 0, -R * 0.72, 0, c, false); b.rotation.x = Math.PI / 2; const cols = ['#ff7aa8', '#ffd24a', '#ffffff', '#ff9a3d']; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; sph(cols[i % 4], R * 0.17, R * 0.13, R * 0.17, Math.cos(a) * R * 1.03, -R * 0.72, Math.sin(a) * R * 1.03, c, false); } },
    tutu(R, c) { const b = mesh(GEO.tor, M('#ff5d9a'), R * 0.95, R * 0.95, R * 0.3, 0, -R * 0.78, 0, c, false); b.rotation.x = Math.PI / 2; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, l = sph(['#ff7ab0', '#ff9ec4', '#ffc2d8'][i % 3], R * 0.4, R * 0.07, R * 0.3, Math.cos(a) * R * 1.05, -R * 0.82, Math.sin(a) * R * 1.05, c, false); l.rotation.y = -a; } },
    lifebuoy(R, c) { const b = mesh(GEO.tor, M('#ff5d5d'), R * 1.0, R * 1.0, R * 0.85, 0, -R * 0.3, 0, c, false); b.rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; sph('#ffffff', R * 0.2, R * 0.17, R * 0.2, Math.cos(a) * R * 1.0, -R * 0.3, Math.sin(a) * R * 1.0, c, false); } },
    medal(R, c) { const e = (col, rx, ry, rz, x, y, z) => sph(col, R * rx, R * ry, R * rz, R * x, R * y, R * z, c, false); [-1, 1].forEach((sd) => { const r = e(sd > 0 ? '#4aa3f0' : '#ff7aa8', 0.06, 0.22, 0.03, sd * 0.1, -0.55, 1.0); r.rotation.z = sd * 0.35; }); e('#ffd24a', 0.2, 0.2, 0.05, 0, -0.76, 1.08); e('#fff3a8', 0.11, 0.11, 0.05, 0, -0.76, 1.12); },
    armor(R, c) { const e = (col, rx, ry, rz, x, y, z) => sph(col, R * rx, R * ry, R * rz, R * x, R * y, R * z, c, false); e('#8fa3b8', 0.44, 0.22, 0.24, 0, -0.74, 0.96); e('#ffd24a', 0.14, 0.14, 0.05, 0, -0.74, 1.16); e('#b9cadb', 0.5, 0.05, 0.1, 0, -0.55, 0.94); [-1, 1].forEach((sd) => { e('#8fa3b8', 0.3, 0.2, 0.3, sd * 0.82, 0.05, 0.1); e('#ffd24a', 0.1, 0.05, 0.1, sd * 0.86, 0.18, 0.1); }); },
    jetpack(R, c) { [-1, 1].forEach((sd) => { mesh(GEO.cyl, M('#aab6c4'), R * 0.2, R * 0.7, R * 0.2, sd * R * 0.35, -R * 0.7, -R * 0.98, c); sph('#e0525e', R * 0.2, R * 0.12, R * 0.2, sd * R * 0.35, 0, -R * 0.98, c, false); const f = mesh(GEO.cone, M('#ff9a3d', { emissive: '#ff7a00', emissiveIntensity: 0.6 }), R * 0.15, R * 0.4, R * 0.15, sd * R * 0.35, -R * 0.7, -R * 0.98, c, false); f.rotation.z = Math.PI; }); },
  };
  const FACEX = {
    mustache(R, c) { [-1, 1].forEach((sd) => { const m = sph('#5a3b2a', R * 0.2, R * 0.07, R * 0.07, sd * R * 0.17, -R * 0.12, R * 0.99, c, false); m.rotation.z = sd * 0.35; }); },
    rednose(R, c) { sph('#ff4d4d', R * 0.13, R * 0.13, R * 0.12, 0, -R * 0.03, R * 1.03, c, false); sph('#ffffff', R * 0.04, R * 0.03, R * 0.02, -R * 0.04, R * 0.02, R * 1.14, c, false); },
    eyepatch(R, c) { sph('#1f2a38', R * 0.2, R * 0.19, R * 0.05, R * 0.33, R * 0.15, R * 1.0, c, false); const b = mesh(GEO.cyl, M('#1f2a38'), R * 1.0, R * 0.04, R * 1.0, 0, R * 0.22, 0, c, false); b.rotation.z = -0.28; },
    monocle(R, c) { mesh(GEO.tor, M('#ffd24a'), R * 0.23, R * 0.23, R * 0.5, R * 0.33, R * 0.15, R * 1.0, c, false); mesh(GEO.box, M('#ffd24a'), R * 0.02, R * 0.5, R * 0.02, R * 0.5, -R * 0.12, R * 0.9, c, false); },
    glasses3d(R, c) { [-1, 1].forEach((sd) => { mesh(GEO.tor, M('#ffffff'), R * 0.23, R * 0.23, R * 0.5, sd * R * 0.33, R * 0.15, R * 1.0, c, false); sph(sd < 0 ? '#ff5d5d' : '#4dc3ff', R * 0.2, R * 0.2, R * 0.03, sd * R * 0.33, R * 0.15, R * 1.0, c, false).material = M(sd < 0 ? '#ff5d5d' : '#4dc3ff', { transparent: true, opacity: 0.5, depthWrite: false }); }); mesh(GEO.box, M('#ffffff'), R * 0.16, R * 0.035, R * 0.035, 0, R * 0.18, R * 1.0, c, false); },
    starglasses(R, c) { [-1, 1].forEach((sd) => mesh(GEO.star, M('#ffd24a'), R * 0.27, R * 0.27, R * 0.12, sd * R * 0.33, R * 0.15, R * 1.02, c, false)); mesh(GEO.box, M('#ffd24a'), R * 0.14, R * 0.035, R * 0.035, 0, R * 0.17, R * 1.02, c, false); },
    heromask(R, c) { onSphere('#2b2b4a', R, [0, 0.16, 0.98], R * 0.8, R * 0.21, R * 0.1, c, 1.0); [-1, 1].forEach((sd) => { sph('#ffffff', R * 0.15, R * 0.19, R * 0.04, sd * R * 0.33, R * 0.16, R * 1.06, c, false); sph('#27384a', R * 0.09, R * 0.12, R * 0.03, sd * R * 0.33, R * 0.16, R * 1.1, c, false); }); },
  };
  /* 새 친구들의 얼굴·귀·꼬리 */
  const CHX = {
    frost(R, c) { [0, 1].forEach((i) => sph('#27384a', R * 0.07, R * 0.07, R * 0.05, 0, -R * (0.28 + i * 0.26), R * (1.0 - i * 0.04), c, false)); },
    frog(R, c, ch) { [-1, 1].forEach((sd) => sph(ch.body, R * 0.24, R * 0.2, R * 0.24, sd * R * 0.46, R * 0.78, R * 0.12, c)); sph('#3d7f3a', R * 0.46, R * 0.035, R * 0.05, 0, -R * 0.2, R * 0.97, c, false); },
    pig(R, c, ch) {
      sph('#ff8fb0', R * 0.3, R * 0.22, R * 0.18, 0, -R * 0.1, R * 0.9, c, false); [-1, 1].forEach((sd) => { sph('#c2486f', R * 0.05, R * 0.07, R * 0.03, sd * R * 0.1, -R * 0.1, R * 1.06, c, false); const e = mesh(GEO.cone, M('#ffb3c7'), R * 0.26, R * 0.42, R * 0.1, sd * R * 0.55, R * 0.72, R * 0.1, c); e.rotation.z = -sd * 0.55; e.rotation.x = 0.3; });
      const t = mesh(GEO.tor, M('#ff8fb0'), R * 0.14, R * 0.14, R * 0.7, 0, -R * 0.3, -R * 1.0, c, false);
    },
    owl(R, c) {
      [-1, 1].forEach((sd) => { const e = mesh(GEO.cone, M('#8a5f3d'), R * 0.2, R * 0.4, R * 0.12, sd * R * 0.5, R * 0.78, 0, c); e.rotation.z = -sd * 0.35; onSphere('#fff3dc', R, [sd * 0.34, 0.16, 0.9], R * 0.3, R * 0.3, R * 0.05, c, 0.92); });
      const b = mesh(GEO.cone, M('#ff9a3d'), R * 0.12, R * 0.22, R * 0.1, 0, -R * 0.08, R * 0.97, c); b.rotation.x = Math.PI / 2;
    },
    sheep(R, c) {
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; sph('#fffdf5', R * 0.34, R * 0.34, R * 0.34, Math.cos(a) * R * 0.75, R * 0.62, Math.sin(a) * R * 0.75, c); }
      sph('#fffdf5', R * 0.4, R * 0.36, R * 0.4, 0, R * 0.98, 0, c); sph('#fffdf5', R * 0.5, R * 0.5, R * 0.5, 0, R * 0.2, -R * 0.95, c);
      onSphere('#f2d9c9', R, [0, 0.02, 0.8], R * 0.52, R * 0.5, R * 0.08, c, 0.88);
      [-1, 1].forEach((sd) => { const e = sph('#f2d9c9', R * 0.28, R * 0.12, R * 0.12, sd * R * 0.92, R * 0.3, R * 0.1, c); e.rotation.z = sd * 0.5; });
    },
    lion(R, c, ch) {
      sph('#c4752a', R * 1.15, R * 1.15, R * 0.8, 0, R * 0.02, -R * 0.35, c); [-1, 1].forEach((sd) => sph(ch.body, R * 0.22, R * 0.22, R * 0.12, sd * R * 0.62, R * 0.8, R * 0.15, c));
      sph('#ffe9bf', R * 0.3, R * 0.2, R * 0.2, 0, -R * 0.14, R * 0.86, c, false); sph('#7a4a2a', R * 0.1, R * 0.07, R * 0.06, 0, -R * 0.04, R * 1.03, c, false);
      const t = sph(ch.body, R * 0.12, R * 0.12, R * 0.55, 0, -R * 0.3, -R * 1.18, c); t.rotation.x = -0.5; sph('#c4752a', R * 0.17, R * 0.17, R * 0.2, 0, R * 0.05, -R * 1.56, c, false);
    },
    dino(R, c, ch) {
      for (let i = 0; i < 4; i++) { const z = 0.45 - i * 0.4; mesh(GEO.cone, M('#f58f6a'), R * 0.15, R * 0.3, R * 0.15, 0, Math.sqrt(1 - z * z) * R * 0.97, z * R, c, false); }
      sph(ch.body, R * 0.3, R * 0.22, R * 0.26, 0, -R * 0.14, R * 0.85, c, false); [-1, 1].forEach((sd) => sph('#2f7f4f', R * 0.04, R * 0.05, R * 0.03, sd * R * 0.09, -R * 0.06, R * 1.08, c, false));
      const t = sph(ch.body, R * 0.3, R * 0.26, R * 0.8, 0, -R * 0.45, -R * 1.15, c); t.rotation.x = 0.3;
    },
    robot(R, c) {
      mesh(GEO.cyl, M('#8796a8'), R * 0.04, R * 0.35, R * 0.04, 0, R * 0.98, 0, c, false); sph('#ff5d5d', R * 0.12, R * 0.12, R * 0.12, 0, R * 1.38, 0, c, false).material = M('#ff5d5d', { emissive: '#ff2a2a', emissiveIntensity: 0.5 });
      [-1, 1].forEach((sd) => sph('#8796a8', R * 0.2, R * 0.2, R * 0.14, sd * R * 0.98, R * 0.05, 0, c));
      onSphere('#4aa3f0', R, [0, -0.45, 0.88], R * 0.28, R * 0.2, R * 0.05, c, 1.0); [['#ff5d5d', -0.12], ['#ffd24a', 0], ['#52c7b8', 0.12]].forEach((a) => onSphere(a[0], R, [a[1], -0.45, 0.9], R * 0.05, R * 0.05, R * 0.03, c, 1.03));
      sph('#3b4a5c', R * 0.3, R * 0.04, R * 0.04, 0, -R * 0.15, R * 0.99, c, false);
    },
    alien(R, c) {
      [-1, 1].forEach((sd) => { const s = mesh(GEO.cyl, M('#8d6fe0'), R * 0.035, R * 0.4, R * 0.035, sd * R * 0.3, R * 0.9, 0, c, false); s.rotation.z = -sd * 0.3; sph('#9bff9b', R * 0.11, R * 0.11, R * 0.11, sd * R * 0.43, R * 1.34, 0, c, false).material = M('#9bff9b', { emissive: '#4dff4d', emissiveIntensity: 0.5 }); });
      sph('#6a4cb8', R * 0.12, R * 0.04, R * 0.04, 0, -R * 0.15, R * 0.99, c, false);
    },
    unicorn(R, c) {
      const h = mesh(GEO.cone, M('#ffd24a'), R * 0.13, R * 0.6, R * 0.13, 0, R * 0.95, R * 0.3, c); h.rotation.x = 0.3;
      [-1, 1].forEach((sd) => { const e = mesh(GEO.cone, M('#ffffff'), R * 0.16, R * 0.32, R * 0.1, sd * R * 0.42, R * 0.9, 0, c); e.rotation.z = -sd * 0.2; });
      [['#ffb3e6', 0.2, 0.88, -0.45], ['#c79bff', -0.25, 0.85, -0.6], ['#9fe3ff', 0.1, 0.6, -0.85], ['#ffb3e6', -0.15, 0.35, -1.0]].forEach((a) => sph(a[0], R * 0.26, R * 0.26, R * 0.26, a[1] * R, a[2] * R, a[3] * R, c));
      const t = sph('#c79bff', R * 0.18, R * 0.18, R * 0.5, 0, -R * 0.35, -R * 1.15, c); t.rotation.x = -0.4; sph('#ffb3e6', R * 0.2, R * 0.2, R * 0.22, 0, -R * 0.1, -R * 1.5, c, false);
    },
  };

  /* 얼음 군단: 모델에 하드코딩된 색(갈기·속귀 등)도 얼음 쪽으로 끌어당긴다. 눈·코처럼 어두운 점은 그대로 */
  function legTint(c, lg) {
    c.traverse((m) => {
      if (!m.isMesh || !m.material || !m.material.isMeshToonMaterial || !m.material.color) return;
      const col = '#' + m.material.color.getHexString(), p = parseInt(col.slice(1), 16), lum = (((p >> 16) & 255) * 0.3 + ((p >> 8) & 255) * 0.59 + (p & 255) * 0.11) / 255;
      if (lum < 0.3) return;
      m.material = M(SB.hexMix(col, lg.mid, 0.5));
    });
  }
  /* ---------- 표정 (만화 컷용): 눈·눈썹·입·눈물을 바꾼다 ---------- */
  function onG(g, col, R, dir, sx, sy, sz, parent, k, rz) {
    const l = Math.hypot(dir[0], dir[1], dir[2]), n = [dir[0] / l, dir[1] / l, dir[2] / l], o = mesh(g, M(col), sx, sy, sz, n[0] * R * (k || 1), n[1] * R * (k || 1), n[2] * R * (k || 1), parent, false);
    o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(n[0], n[2]); o.rotation.x = -Math.asin(n[1]); o.rotation.z = rz || 0;
    return o;
  }
  function applyEmo(o, f, R, c, lg) {
    const emo = f.emo, S = [-1, 1], ink = '#27384a', mc = '#4a2030', hide = (a) => (a || []).forEach((m) => { m.visible = false; });
    const eyesOff = () => { hide(o.eyes); hide(o.eyeHi); hide(o.lgGlow); };
    const arc = (s, up) => onG(GEO.torH, ink, R, [s * 0.34, up ? 0.12 : 0.2, 0.93], R * 0.13, R * 0.13, R * 0.1, c, 1.03, up ? 0 : Math.PI);
    const bcol = lg ? lg.dark : '#2a3340';
    const brows = (a, len) => { hide(o.lgBrow); S.forEach((s) => onG(GEO.sph, bcol, R, [s * 0.34, 0.5, 0.86], R * (len || 0.22), R * 0.05, R * 0.05, c, 1.0, a * s)); };
    const mouth = (kind) => {
      const d = [0, -0.3, 0.95];
      if (kind === 'smile') onG(GEO.torH, mc, R, d, R * 0.1, R * 0.1, R * 0.1, c, 1.1, Math.PI);
      else if (kind === 'frown') onG(GEO.torH, mc, R, [0, -0.38, 0.93], R * 0.09, R * 0.09, R * 0.1, c, 1.1, 0);
      else if (kind === 'o') onG(GEO.sph, mc, R, d, R * 0.06, R * 0.08, R * 0.04, c, 1.1);
      else { const w = kind === 'big' ? 1 : 0.62; onG(GEO.sph, mc, R, [0, -0.3, 0.95], R * 0.2 * w, R * 0.17 * w, R * 0.04, c, 1.1); onG(GEO.sph, '#ff8fa6', R, [0, -0.38 - 0.03 * w, 0.93], R * 0.11 * w, R * 0.06 * w, R * 0.03, c, 1.125); }
    };
    const tears = (both) => S.forEach((s) => { if (both || s > 0) { onG(GEO.sph, '#46b3f0', R, [s * 0.5, -0.02, 0.85], R * 0.055, R * 0.2, R * 0.04, c, 1.05); onG(GEO.sph, '#d8f3ff', R, [s * 0.5 - 0.02, 0.05, 0.86], R * 0.015, R * 0.07, R * 0.02, c, 1.08); } });
    const sclera = () => S.forEach((s) => { onG(GEO.sph, ink, R, [s * 0.34, 0.16, 0.93], R * 0.2, R * 0.235, R * 0.05, c, 0.995); onG(GEO.sph, '#ffffff', R, [s * 0.34, 0.16, 0.93], R * 0.165, R * 0.2, R * 0.05, c, 1.01); onG(GEO.sph, ink, R, [s * 0.34, 0.15, 0.93], R * 0.06, R * 0.075, R * 0.05, c, 1.03); });
    const crossX = () => S.forEach((s) => [0.78, -0.78].forEach((a) => onG(GEO.box, ink, R, [s * 0.34, 0.16, 0.93], R * 0.2, R * 0.04, R * 0.03, c, 1.03, a)));
    switch (emo) {
      case 'happy': eyesOff(); S.forEach((s) => arc(s, true)); mouth('open'); break;
      case 'laugh': eyesOff(); S.forEach((s) => arc(s, true)); mouth('big'); break;
      case 'smile': mouth('smile'); break;
      case 'brave': brows(0.3); mouth('smile'); break;
      case 'angry': brows(0.5); mouth('frown'); break;
      case 'shout': brows(0.55); mouth('big'); break;
      case 'sad': brows(-0.45); mouth('frown'); tears(false); break;
      case 'worried': brows(-0.4); mouth('frown'); break;
      case 'cry': eyesOff(); S.forEach((s) => arc(s, false)); brows(-0.45); tears(true); mouth('open'); break;
      case 'shock': eyesOff(); sclera(); mouth('o'); break;
      case 'scared': eyesOff(); sclera(); brows(-0.35); mouth('frown'); break;
      case 'ko': eyesOff(); hide(o.lgBrow); crossX(); mouth('o'); break;
      case 'sleep': eyesOff(); S.forEach((s) => arc(s, false)); mouth('o'); break;
      case 'wink': hide([o.eyes[1], o.eyeHi[1]]); arc(1, true); mouth('smile'); break;
      case 'shy': eyesOff(); S.forEach((s) => arc(s, true)); mouth('smile'); o.blush.forEach((b) => b.scale.multiplyScalar(1.5)); break;
      case 'star': eyesOff(); S.forEach((s) => onG(GEO.star, '#ffd24a', R, [s * 0.34, 0.16, 0.93], R * 0.17, R * 0.17, R * 0.07, c, 1.03)); mouth('open'); break;
      default: break;
    }
  }
  const TEAMCOL = ['#4aa3f0', '#f0627a'];
  function mkFighter(f) {
    const R = f.r * (f.scale || 1) * 1.2, lg = SB.legOf(f), ch = lg ? SB.legPal(CH[f.char] || CH.frost, lg) : (CH[f.char] || CH.penguin), o = { R, f };
    o.root = new T.Group(); o.tilt = new T.Group(); o.yaw = new T.Group(); o.root.add(o.tilt); o.tilt.add(o.yaw);
    o.ring = mesh(GEO.ring, new T.MeshBasicMaterial({ color: TEAMCOL[f.team] || '#fff', transparent: true, opacity: 0.75, depthWrite: false }), R * 1.35, R * 1.35, 1, 0, 0.6, 0, o.root, false);
    o.ring.rotation.x = -Math.PI / 2;
    o.core = new T.Group(); o.core.position.y = R * 1.1; o.yaw.add(o.core);
    const c = o.core;
    sph(ch.body, R, R, R, 0, 0, 0, c);                                                            /* 몸 */
    if (f.char !== 'snowman') sph(ch.belly, R * 0.7, R * 0.74, R * 0.42, 0, -R * 0.16, R * 0.62, c, false);
    else { sph('#27384a', R * 0.07, R * 0.07, R * 0.05, 0, -R * 0.35, R * 0.97, c, false); sph('#27384a', R * 0.07, R * 0.07, R * 0.05, 0, -R * 0.62, R * 0.9, c, false); }
    /* 눈 / 볼 */
    o.eyes = []; o.eyeHi = []; o.blush = [];
    [-1, 1].forEach((s) => {
      const e = onSphere('#27384a', R, [s * 0.34, 0.16, 0.93], R * 0.115, R * 0.15, R * 0.06, c); o.eyes.push(e);
      o.eyeHi.push(onSphere('#ffffff', R, [s * 0.31, 0.22, 0.93], R * 0.045, R * 0.05, R * 0.03, c, 1.0));
      if (!lg) o.blush.push(onSphere('#ff9eb0', R, [s * 0.66, -0.06, 0.74], R * 0.15, R * 0.09, R * 0.05, c, 0.97));
    });
    if (f.char === 'penguin') { const b = mesh(GEO.cone, M('#ffb24d'), R * 0.17, R * 0.38, R * 0.12, 0, -R * 0.02, R * 0.96, c); b.rotation.x = Math.PI / 2; }
    else if (f.char === 'snowman' && !lg) { const b = mesh(GEO.cone, M('#ff9a3d'), R * 0.11, R * 0.6, R * 0.11, 0, -R * 0.04, R * 0.98, c); b.rotation.x = Math.PI / 2; }
    else if (f.char === 'bear') { sph('#f7e0ca', R * 0.3, R * 0.22, R * 0.2, 0, -R * 0.14, R * 0.86, c, false); sph('#3b2a2a', R * 0.1, R * 0.07, R * 0.06, 0, -R * 0.06, R * 1.02, c, false); }
    else if (f.char === 'fox') { sph('#fff6ea', R * 0.34, R * 0.2, R * 0.22, 0, -R * 0.16, R * 0.84, c, false); sph('#3b2a2a', R * 0.08, R * 0.07, R * 0.06, 0, -R * 0.06, R * 1.02, c, false); }
    else if (f.char === 'bunny') sph('#f58fae', R * 0.09, R * 0.06, R * 0.05, 0, -R * 0.06, R * 0.98, c, false);
    if (f.char === 'panda') {
      [-1, 1].forEach((sd) => { onSphere('#2b2b33', R, [sd * 0.36, 0.12, 0.92], R * 0.2, R * 0.27, R * 0.05, c, 0.945); sph('#2b2b33', R * 0.3, R * 0.3, R * 0.2, sd * R * 0.66, R * 0.78, 0, c); });
      sph('#2b2b33', R * 0.1, R * 0.07, R * 0.06, 0, -R * 0.05, R * 1.0, c, false); sph('#2b2b33', R * 0.2, R * 0.2, R * 0.2, 0, -R * 0.5, -R * 0.96, c);
    }
    if (f.char === 'cat') {
      sph('#ff9eb0', R * 0.07, R * 0.05, R * 0.05, 0, -R * 0.04, R * 1.0, c, false);
      [-1, 1].forEach((sd) => {
        const e = mesh(GEO.cone, M(ch.body), R * 0.3, R * 0.5, R * 0.18, sd * R * 0.58, R * 0.76, 0, c); e.rotation.z = -sd * 0.28;
        const i2 = mesh(GEO.cone, M('#ffb6c1'), R * 0.17, R * 0.34, R * 0.1, sd * R * 0.58, R * 0.78, R * 0.08, c, false); i2.rotation.z = -sd * 0.28;
        for (let j = -1; j <= 1; j++) { const w = mesh(GEO.box, M('#7a5a46'), R * 0.34, R * 0.018, R * 0.018, sd * R * 0.7, -R * 0.1 + j * R * 0.075, R * 0.88, c, false); w.rotation.z = sd * j * 0.22; w.rotation.y = -sd * 0.5; }
        sph('#e49a4f', R * 0.05, R * 0.15, R * 0.04, sd * R * 0.12, R * 0.82, R * 0.55, c, false);
      });
      sph('#e49a4f', R * 0.05, R * 0.17, R * 0.04, 0, R * 0.9, R * 0.45, c, false);
      const t = sph(ch.body, R * 0.15, R * 0.15, R * 0.62, 0, -R * 0.3, -R * 1.18, c); t.rotation.x = -0.5; sph('#e49a4f', R * 0.16, R * 0.16, R * 0.2, 0, R * 0.05, -R * 1.56, c);
    }
    if (f.char === 'chick') {
      const b = mesh(GEO.cone, M('#ff9a3d'), R * 0.14, R * 0.28, R * 0.1, 0, -R * 0.04, R * 0.97, c); b.rotation.x = Math.PI / 2;
      [[0, 0.98, 0.18, 0.1], [-0.12, 0.94, 0.14, 0.2], [0.12, 0.94, 0.14, -0.2]].forEach((a) => sph('#ffd24a', R * 0.07, R * 0.16, R * 0.06, a[0] * R, a[1] * R, a[2] * R, c, false));
      const t = mesh(GEO.cone, M('#ffd24a'), R * 0.2, R * 0.4, R * 0.1, 0, -R * 0.45, -R * 0.96, c); t.rotation.x = -2.2;
    }
    /* 귀 / 꼬리 */
    if (f.char === 'bear') [-1, 1].forEach((s) => { sph(ch.body, R * 0.32, R * 0.32, R * 0.22, s * R * 0.66, R * 0.78, 0, c); sph('#f4a9b6', R * 0.16, R * 0.16, R * 0.1, s * R * 0.66, R * 0.78, R * 0.14, c, false); sph(ch.body, R * 0.2, R * 0.2, R * 0.2, 0, -R * 0.55, -R * 0.96, c); });
    if (f.char === 'fox') {
      [-1, 1].forEach((s) => { const e = mesh(GEO.cone, M(ch.body), R * 0.3, R * 0.7, R * 0.2, s * R * 0.55, R * 0.74, -R * 0.02, c); e.rotation.z = -s * 0.32; const i = mesh(GEO.cone, M('#7a4a2a'), R * 0.17, R * 0.46, R * 0.1, s * R * 0.55, R * 0.76, R * 0.1, c, false); i.rotation.z = -s * 0.32; });
      const t = sph(ch.body, R * 0.36, R * 0.3, R * 0.62, 0, -R * 0.5, -R * 1.2, c); t.rotation.x = 0.4; sph('#ffffff', R * 0.26, R * 0.22, R * 0.2, 0, -R * 0.3, -R * 1.66, c);
    }
    if (f.char === 'bunny') {
      [-1, 1].forEach((s) => { const e = mesh(GEO.cap, M(ch.body), R * 0.19, R * 0.5, R * 0.14, s * R * 0.4, R * 1.5, -R * 0.05, c); e.rotation.z = -s * 0.16; const i = mesh(GEO.cap, M('#f9b5c9'), R * 0.09, R * 0.38, R * 0.05, s * R * 0.4 + s * R * 0.02, R * 1.5, R * 0.05, c, false); i.rotation.z = -s * 0.16; });
      sph('#ffffff', R * 0.24, R * 0.24, R * 0.24, 0, -R * 0.55, -R * 0.98, c);
    }
    if (CHX[f.char]) CHX[f.char](R, c, ch, f);
    if (lg) legTint(c, lg);
    /* 스카프 */
    const sc = f.scarf || '#4aa3f0', tr = mesh(GEO.tor, M(sc), R * 0.86, R * 0.86, R * 0.86, 0, -R * 0.5, 0, c); tr.rotation.x = Math.PI / 2;
    o.scarfTail = mesh(GEO.box, M(sc), R * 0.3, R * 0.62, R * 0.12, R * 0.5, -R * 0.82, R * 0.55, c); o.scarfTail.rotation.z = 0.15;
    /* 장갑 */
    o.mL = sph(ch.mitt, R * 0.27, R * 0.27, R * 0.27, -R * 1.0, -R * 0.12, R * 0.08, c);
    o.mR = sph(ch.mitt, R * 0.27, R * 0.27, R * 0.27, R * 1.0, -R * 0.12, R * 0.08, c);
    /* 모자 */
    if (lg) legionDress(f, R, c, lg, o); else { o.hat = mkHat(f.hat, R); if (o.hat) c.add(o.hat); mkOutfit(f.outfit, R, c, o); mkFace(f.faceAcc, R, c); }
    /* 발 */
    o.fL = sph(ch.feet, R * 0.3, R * 0.17, R * 0.42, -R * 0.4, R * 0.17, R * 0.15, o.yaw);
    o.fR = sph(ch.feet, R * 0.3, R * 0.17, R * 0.42, R * 0.4, R * 0.17, R * 0.15, o.yaw);
    /* 보호막 / 맞은 눈덩이 자국 */
    o.shield = mesh(GEO.sph, new T.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.32, depthWrite: false }), R * 1.6, R * 1.6, R * 1.6, 0, R * 1.1, 0, o.root, false);
    o.shield.visible = false;
    o.splat = [0, 1, 2].map(() => { const s = sph('#ffffff', 1, 0.55, 1, 0, 0, 0, o.tilt, false); s.visible = false; return s; });
    if (f.emo) applyEmo(o, f, R, c, lg);
    return o;
  }
  function updFighter(o, f, t) {
    const R = o.R, vx = f.vx || 0, vy = f.vy || 0, wt = f.walkT || 0, cf = Math.cos(f.face), sf = Math.sin(f.face);
    o.root.visible = !(f.alive && f.inv > 0 && ((f.inv * 16) | 0) % 2 === 0);
    o.root.position.set(f.x, 0, f.y);
    o.yaw.rotation.y = Math.PI / 2 - f.face;
    const bob = f.moving ? Math.abs(Math.sin(wt * 12)) * 3 : Math.sin(t * 3 + f.id) * 1.2;
    const sq = f.squash || 0, ch = f.charging ? f.charge : 0;
    o.core.position.y = R * 1.1 + bob - ch * R * 0.1;
    o.core.scale.set(1 + sq + ch * 0.06, 1 - sq * 0.8 - ch * 0.1, 1 + sq + ch * 0.06);
    /* 움직이는 방향으로 기울기 / 맞았을 때 휘청 / 충전 중 뒤로 젖힘 */
    const fwd = vx * cf + vy * sf, right = vx * sf - vy * cf, hw = f.hitT > 0 ? Math.sin(f.hitT * 45) * 0.26 * Math.min(1, f.hitT / 0.5) : 0;
    o.tilt.rotation.x = SB.clamp(fwd / 220, -1, 1) * 0.16 - ch * 0.16;
    o.tilt.rotation.z = -SB.clamp(right / 220, -1, 1) * 0.16 + hw + (ch >= 1 ? Math.sin(t * 50) * 0.03 : 0);
    if (f.hitT > 0 && f.hitDir) { o.tilt.rotation.x -= Math.min(1, f.hitT / 0.4) * 0.22 * (f.hitDir.x * cf + f.hitDir.y * sf); }
    /* 발: 걷는 방향으로 번갈아 */
    const sw = f.moving ? Math.sin(wt * 12) : 0;
    o.fL.position.z = R * 0.15 + sw * R * 0.3; o.fR.position.z = R * 0.15 - sw * R * 0.3;
    o.fL.position.y = R * 0.17 + Math.max(0, sw) * R * 0.14; o.fR.position.y = R * 0.17 + Math.max(0, -sw) * R * 0.14;
    /* 장갑: 던질 때 쭉 뻗고, 충전 중에는 뒤로 들어 올린다 */
    const swing = f.moving ? Math.sin(wt * 12) * R * 0.16 : Math.sin(t * 3 + f.id) * R * 0.03;
    o.mL.position.set(-R * 1.0, -R * 0.12, R * 0.08 - swing);
    if (f.arm > 0) o.mR.position.set(R * 0.4, R * 0.1, R * (1.0 + f.arm * 3.0));
    else if (f.charging) o.mR.position.set(R * 0.95, R * (0.1 + 0.7 * ch), -R * (0.1 + 0.3 * ch));
    else o.mR.position.set(R * 1.0, -R * 0.12, R * 0.08 + swing);
    /* 얼굴: 맞으면 눈을 찡긋 */
    const sqz = f.hitT > 0 ? 0.25 : 1; o.eyes.forEach((e) => { e.scale.y = R * 0.15 * sqz; });
    if (o.hat) o.hat.visible = !f.hatLost;
    if (o.hat && o.hat.userData.prop) o.hat.userData.prop.rotation.y = t * 14 + f.id;
    if (o.wings) o.wings.forEach((g) => { g.rotation.z = g.userData.sd * (0.1 + 0.22 * Math.sin(t * (f.moving ? 11 : 3.5) + f.id)); });
    /* 보호막 */
    o.shield.visible = f.shield > 0 && f.alive; if (o.shield.visible) { const bl = f.shield < 1.2 && ((f.shield * 10) | 0) % 2; o.shield.material.opacity = bl ? 0.12 : 0.3 + Math.sin(t * 6) * 0.05; }
    /* 맞은 자국 */
    const sp = f.splatT > 0 && f.splats && f.hitDir;
    o.splat.forEach((m, i) => {
      m.visible = !!sp; if (!sp) return;
      const q = f.splats[i], d = [-f.hitDir.x * 0.9 + (q.ox + f.hitDir.x * 0.55) * 1.2, 0.25 + q.oy * 0.9 + 0.15, -f.hitDir.y * 0.9 + (q.oy + f.hitDir.y * 0.3 + 0.15) * 0.6];
      const l = Math.hypot(d[0], d[1], d[2]), k = Math.min(1, f.splatT / 0.6), rr = q.r * R * 1.1 * (0.6 + 0.4 * k);
      m.position.set((d[0] / l) * R * 0.98, R * 1.1 + (d[1] / l) * R * 0.98, (d[2] / l) * R * 0.98); m.scale.set(rr, rr * 0.55, rr);
      m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(d[0], d[2]); m.rotation.x = -Math.asin(d[1] / l);
    });
    o.ring.visible = f.alive; o.ring.material.opacity = f.slot >= 0 ? 0.85 : 0.5;
    if (!f.alive) { const p = SB.clamp(f.deadT / 0.9, 0, 1); o.root.scale.setScalar(0.4 + p * 0.6); o.root.position.y = (1 - p) * 26; o.yaw.rotation.y += (1 - p) * 4; }
    else o.root.scale.setScalar(1);
  }

  /* ---------- 눈덩이 장인 동료 + 눈덩이 더미 ---------- */
  const PILE = (() => { const a = [[0, 0, 0]]; for (let i = 0; i < 7; i++) { const t = (i / 7) * TAU; a.push([Math.cos(t) * 18, Math.sin(t) * 18, 0]); } [[0, -7], [6, 5], [-6, 5]].forEach((p) => a.push([p[0], p[1], 1])); a.push([0, 0, 2]); return a; })();
  function mkMaker(m) {
    const o = mkFighter(m); o.balls = [];
    const g = new T.Group(); g.position.set(m.px, 0, m.py); o.pile = g;
    for (let i = 0; i < PILE.length; i++) { const b = sph('#ffffff', 8.6, 8.6, 8.6, PILE[i][0], 8.6 + PILE[i][2] * 12.5, PILE[i][1], g); b.visible = false; o.balls.push(b); }
    o.roll = sph('#ffffff', 1, 1, 1, 0, 0, 0, o.root); o.roll.visible = false;
    o.root.add(g); g.position.set(0, 0, 0);          /* 더미는 장인과 따로 월드 좌표에 둔다 */
    o.pile = g; return o;
  }
  function updMaker(o, m, t) {
    const R = o.R;
    m.moving = false; updFighter(o, m, t);
    /* 더미: 월드 좌표 */
    o.pile.position.set(m.px - m.x, 0, m.py - m.y);
    o.balls.forEach((b, i) => { b.visible = i < m.pile; });
    /* 만들고 있는 눈덩이: 장인 앞에서 점점 커진다 */
    const rp = m.stun > 0 || m.pile >= m.cap ? 0 : m.prog;
    o.roll.visible = rp > 0.02; if (o.roll.visible) { const r = 2 + rp * 7.5; o.roll.scale.set(r, r, r); o.roll.position.set(m.dir * (R * 1.35), r, 0); o.roll.rotation.z = t * 3; }
    if (m.stun > 0) o.yaw.rotation.y += Math.sin(t * 26) * 0.12;
  }

  /* ---------- 장애물 / 눈벽 / 아이템 / 눈덩이 ---------- */
  const LIGHTC = ['#ff5d5d', '#ffd24a', '#5db8ff', '#6fe08a'], CANDYC = ['#ff8fbf', '#8fe3c7', '#ffd36a', '#b79bff'];
  /* 나무: 테마에 따라 소나무 / 얼음 / 사탕 / 벚꽃 / 전구 소나무 */
  function buildTree(g, s, style, leaf, trunk, seed, shadow) {
    const sh = shadow !== false;
    if (style === 'ice') {
      [[0, 0, 1.0, 0], [-14, 6, 0.7, 0.25], [13, -4, 0.8, -0.2]].forEach((a) => { const m = mesh(GEO.cone, M(leaf, { transparent: true, opacity: 0.88 }), 11 * s * a[2], 62 * s * a[2], 11 * s * a[2], a[0] * s, 0, a[1] * s, g, sh); m.rotation.z = a[3]; mesh(GEO.cone, M('#ffffff', { transparent: true, opacity: 0.7 }), 5 * s * a[2], 26 * s * a[2], 5 * s * a[2], a[0] * s - a[3] * 24 * s * a[2] * 0.4, 36 * s * a[2], a[1] * s, g, false).rotation.z = a[3]; });
    } else if (style === 'candy') {
      mesh(GEO.cyl, M('#ffffff'), 3.2 * s, 40 * s, 3.2 * s, 0, 0, 0, g, sh);
      const col = CANDYC[seed % 4], b = sph(col, 20 * s, 20 * s, 8 * s, 0, 52 * s, 0, g, sh); b.rotation.x = 0.2;
      const r = mesh(GEO.tor, M('#ffffff'), 13 * s, 13 * s, 13 * s, 0, 52 * s, 5 * s, g, false); r.rotation.x = 0.2; r.scale.z = 4 * s;
    } else if (style === 'sakura') {
      mesh(GEO.cyl, M(trunk), 5 * s, 36 * s, 5 * s, 0, 0, 0, g, sh);
      [[0, 52, 0, 22], [-15, 44, 6, 15], [15, 46, -4, 16], [3, 66, 3, 13]].forEach((a) => sph(a[3] > 15 ? leaf : '#ffc2d6', a[3] * s, a[3] * 0.85 * s, a[3] * s, a[0] * s, a[1] * s, a[2] * s, g, sh));
    } else {
      mesh(GEO.cyl, M(trunk), 5 * s, 16 * s, 5 * s, 0, 0, 0, g, sh);
      [[12, 21, 32], [34, 17, 28], [54, 12.5, 28]].forEach(([y, r, h], i) => {
        mesh(GEO.cone, M(leaf), r * s, h * s, r * s, 0, y * s, 0, g, sh);
        mesh(GEO.cone, M('#ffffff'), r * s * 0.58 * 1.07, h * s * 0.58, r * s * 0.58 * 1.07, 0, (y + h * 0.42) * s, 0, g, false);
        if (style === 'lights') for (let j = 0; j < 5; j++) { const a = j * 1.26 + i, rr = r * s * 0.62 * (1 - i * 0.12); mesh(GEO.sphS, new T.MeshBasicMaterial({ color: LIGHTC[(j + i + seed) % 4] }), 2.4 * s, 2.4 * s, 2.4 * s, Math.cos(a) * rr, (y + h * 0.28) * s, Math.sin(a) * rr, g, false); }
      });
    }
  }
  function mkObstacle(o) {
    const g = new T.Group(), s = o.cr / 16;
    if (o.type === 'tree') {
      buildTree(g, s, TH.trees, TH.tree, TH.trunk, ((o.x + o.y) | 0) & 3);
    } else if (o.type === 'snowman') {
      const r = o.cr;
      sph('#ffffff', r, r, r, 0, r * 0.95, 0, g); sph('#ffffff', r * 0.7, r * 0.7, r * 0.7, 0, r * 2.2, 0, g);
      const sc = mesh(GEO.tor, M(o.col || '#ff8aa0'), r * 0.66, r * 0.66, r * 0.66, 0, r * 1.62, 0, g); sc.rotation.x = Math.PI / 2;
      sph('#27384a', r * 0.07, r * 0.07, r * 0.05, -r * 0.22, r * 2.3, r * 0.66, g, false); sph('#27384a', r * 0.07, r * 0.07, r * 0.05, r * 0.22, r * 2.3, r * 0.66, g, false);
      const n = mesh(GEO.cone, M('#ff9a3d'), r * 0.09, r * 0.5, r * 0.09, 0, r * 2.2, r * 0.68, g, false); n.rotation.x = Math.PI / 2;
      sph('#27384a', r * 0.07, r * 0.07, r * 0.05, 0, r * 1.1, r * 0.98, g, false); sph('#27384a', r * 0.07, r * 0.07, r * 0.05, 0, r * 0.75, r * 0.99, g, false);
      [-1, 1].forEach((sd) => { const a = mesh(GEO.cyl, M('#8b5a3a'), r * 0.05, r * 0.8, r * 0.05, sd * r * 0.95, r * 1.25, 0, g, false); a.rotation.z = -sd * 1.0; });
    } else {
      const r = o.cr, b = mesh(GEO.sph, M('#9fb7c9'), r * 1.25, r * 0.78, r * 1.1, 0, r * 0.58, 0, g);
      mesh(GEO.sph, M('#ffffff'), r * 1.0, r * 0.45, r * 0.9, 0, r * 0.95, 0, g, false); b.rotation.y = 0.5;
    }
    return { root: g };
  }
  function mkWall(w) {
    const g = new T.Group(), m = mesh(GEO.cap, M('#eaf8ff', { transparent: true, opacity: 0.96 }), 16.5, 12, 12, 0, 18, 0, g);
    const rim = mesh(GEO.sph, M('#ffffff'), 12, 6, 9, 0, 33, 0, g, false);
    return { root: g, body: m, rim, ang: w.ang || 0 };
  }
  function updWall(o, w, t) {
    o.root.position.set(w.x, 0, w.y); o.root.rotation.y = Math.PI / 2 - o.ang;
    const s = 1 + w.pop * 0.25; o.root.scale.set(s, s, s);
    o.root.visible = !(w.life < 2 && ((t * 8) | 0) % 2);
    const col = w.hp >= 3 ? '#eaf8ff' : w.hp === 2 ? '#c9e8f8' : '#a5d2ea'; o.body.material = M(col, { transparent: true, opacity: 0.96 });
  }
  function mkPickup(p) {
    const g = new T.Group(), ic = new T.Group(); ic.position.y = 24; g.add(ic);
    const bub = mesh(GEO.sph, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), 16, 16, 16, 0, 24, 0, g, false);
    if (p.type === 'heart') mesh(GEO.heart, M('#ff5d7a'), 9, 9, 9, 0, 0, 0, ic, false);
    else if (p.type === 'shield') mesh(GEO.shield, M('#6fc1ff'), 8, 9, 8, 0, 0, 0, ic, false);
    else if (p.type === 'speed') mesh(GEO.bolt, M('#ffd24a'), 8, 9, 8, 0, 0, 0, ic, false);
    else { sph('#ffffff', 5, 5, 5, -4, -3, 0, ic, false); sph('#ffffff', 5, 5, 5, 4, -3, 0, ic, false); sph('#ffffff', 5, 5, 5, 0, 4, 0, ic, false); }
    return { root: g, ic, bub };
  }
  const SHOTC = {
    plain: { c: '#ffffff', o: '#7fb4d4', b: '#cfe6f4' }, strawberry: { c: '#ff9ec0', o: '#d9578a', b: '#ffd1e1' }, mint: { c: '#9be8cf', o: '#3fae8f', b: '#d4f7ec' },
    blueberry: { c: '#9fb0ff', o: '#5568d6', b: '#d3dbff' }, choco: { c: '#b57a52', o: '#6a3f24', b: '#d9a883' }, gold: { c: '#ffd24a', o: '#c8901a', b: '#fff0a8', em: '#ffb800' },
    heart: { c: '#ff6f9f', o: '#b8305f', b: '#ffc2d8' }, rainbow: { c: '#ffffff', o: '#7a6fd6', b: '#ffffff' },
    lemon: { c: '#fff176', o: '#d4a800', b: '#fffbc2' }, grape: { c: '#b794f6', o: '#6b3fc4', b: '#e5d4ff' }, cookie: { c: '#e0ac70', o: '#8a5a2b', b: '#6b4220' }, pumpkin: { c: '#ff9a3d', o: '#c25a00', b: '#ffd0a0' },
    cotton: { c: '#ffc4ea', o: '#e06fb8', b: '#c9f0ff' }, ice: { c: '#bff0ff', o: '#3f9ed0', b: '#ffffff', em: '#7fd8ff' }, galaxy: { c: '#4a36b0', o: '#1a0f4d', b: '#ffe9a8', em: '#6a4ce0' }, fire: { c: '#ff7a3d', o: '#c22a00', b: '#ffd24a', em: '#ff5a00' },
  };
  SB.LEG.forEach((lg, i) => { SHOTC['frost' + (i + 1)] = { c: lg.ice, o: lg.dark, b: '#ffffff', em: lg.glow }; });
  function mkShot(s) {
    const g = new T.Group(), r = s.r * 1.35, k = SHOTC[s.skin] || SHOTC.plain, o = { root: g };
    if (s.skin === 'heart') {
      mesh(GEO.heart, M(k.c), r * 1.7, r * 1.7, r * 1.2, 0, 0, 0, g);
      mesh(GEO.heart, new T.MeshBasicMaterial({ color: k.o, side: T.BackSide }), r * 1.95, r * 1.95, r * 1.4, 0, 0, 0, g, false);
      return o;
    }
    let body;
    if (s.skin === 'rainbow') { o.rb = new T.MeshToonMaterial({ color: '#ff8aa0', gradientMap: grad }); body = mesh(GEO.sph, o.rb, r, r, r, 0, 0, 0, g); }
    else body = sph(k.c, r, r, r, 0, 0, 0, g);
    if (k.em) body.material = M(k.c, { emissive: k.em, emissiveIntensity: 0.35 });
    mesh(GEO.sph, new T.MeshBasicMaterial({ color: k.o, side: T.BackSide }), r * 1.14, r * 1.14, r * 1.14, 0, 0, 0, g, false);
    o.a = sph(k.b, r * 0.34, r * 0.34, r * 0.34, r * 0.78, 0, 0, g, false); o.b = sph(k.b, r * 0.28, r * 0.28, r * 0.28, 0, r * 0.8, r * 0.3, g, false);
    return o;
  }

  /* ---------- 땅 / 울타리 / 배경 (테마별로 다시 만든다) ---------- */
  let TH = SB.THEMES[0], world = null, curTheme = -1, hemiL = null, extras = [], flakeKind = 'snow', dotT = null;
  function groundTex() {
    const k = 1.2, cw = Math.round((W + 600) * k), ch = Math.round((H + 600) * k), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const c = cv.getContext('2d'); c.scale(k, k); c.translate(300, 300);
    c.fillStyle = TH.ground; c.fillRect(-300, -300, W + 600, H + 600);
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * (W + 500) - 250, y = rnd() * (H + 500) - 250, r = 30 + rnd() * 90, g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + TH.patch + ',.55)'); g.addColorStop(1, 'rgba(' + TH.patch + ',0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(74,163,240,.12)'; c.fillRect(24, 90, W / 2 - 24, H - 114); c.fillStyle = 'rgba(240,98,122,.12)'; c.fillRect(W / 2, 90, W / 2 - 24, H - 114);
    [[70, '74,163,240'], [W - 70, '240,98,122']].forEach(([x, col]) => { const dir = x < W / 2 ? 1 : -1, cx = x + dir * 26, cy = H / 2 + 24, gd = c.createRadialGradient(cx, cy, 10, cx, cy, 92); gd.addColorStop(0, 'rgba(' + col + ',.42)'); gd.addColorStop(0.75, 'rgba(' + col + ',.22)'); gd.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = gd; c.beginPath(); c.arc(cx, cy, 92, 0, TAU); c.fill(); });
    c.strokeStyle = 'rgba(' + TH.line + ',.6)'; c.lineWidth = 3; c.setLineDash([12, 10]);
    c.beginPath(); c.moveTo(W / 2, 86); c.lineTo(W / 2, H - 22); c.stroke();
    c.beginPath(); c.arc(W / 2, (96 + H - 30) / 2, 78, 0, TAU); c.stroke();
    c.setLineDash([]); c.strokeStyle = 'rgba(' + TH.line + ',.5)'; c.lineWidth = 4;
    c.beginPath(); c.roundRect ? c.roundRect(24, 90, W - 48, H - 114, 26) : c.rect(24, 90, W - 48, H - 114); c.stroke();
    const t = new T.CanvasTexture(cv); t.anisotropy = 4; return t;
  }
  function sky() {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, TH.sky[0]); g.addColorStop(0.55, TH.sky[1]); g.addColorStop(1, TH.sky[2]); c.fillStyle = g; c.fillRect(0, 0, 4, 256);
    return new T.CanvasTexture(cv);
  }
  function dotTex() {
    if (dotT) return dotT;
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    return (dotT = new T.CanvasTexture(cv));
  }
  function auroraTex(a, b) {
    const cv = document.createElement('canvas'); cv.width = 8; cv.height = 128; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, a); g.addColorStop(0.7, b); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 8, 128);
    return new T.CanvasTexture(cv);
  }
  function addExtras(wg, rnd) {
    for (const ex of TH.extra) {
      const [kind, c1, c2] = ex.split(':');
      if (kind === 'aurora') {
        [['rgba(60,255,170,.85)', 'rgba(120,120,255,.55)', -300], ['rgba(120,255,220,.7)', 'rgba(200,100,255,.5)', -360], ['rgba(90,255,140,.6)', 'rgba(80,160,255,.45)', -420]].forEach((a, i) => {
          const m = new T.Mesh(new T.PlaneGeometry(W + 900, 300, 1, 1), new T.MeshBasicMaterial({ map: auroraTex(a[0], a[1]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: 0.7 }));
          m.userData.own = true; m.position.set(W / 2, 300 + i * 40, a[2]); m.rotation.x = -0.12; wg.add(m);
          extras.push((t) => { m.material.opacity = 0.5 + 0.25 * Math.sin(t * 0.7 + i * 1.7); m.position.x = W / 2 + Math.sin(t * 0.22 + i * 2) * 90; m.scale.y = 1 + 0.12 * Math.sin(t * 0.5 + i); });
        });
      } else if (kind === 'stars') {
        const N = 260, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = -700 + rnd() * (W + 1400); pos[i * 3 + 1] = 160 + rnd() * 620; pos[i * 3 + 2] = -560 - rnd() * 120; }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
        const pt = new T.Points(g, new T.PointsMaterial({ size: 7, map: dotTex(), color: '#fffbe0', transparent: true, depthWrite: false, opacity: 0.9 })); pt.frustumCulled = false; pt.userData.own = true; wg.add(pt);
        extras.push((t) => { pt.material.opacity = 0.65 + 0.3 * Math.sin(t * 1.6); });
      } else if (kind === 'moon') {
        mesh(GEO.sph, new T.MeshBasicMaterial({ color: '#fff7cf' }), 58, 58, 58, 840, 330, -540, wg, false);
        const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex(), color: '#fff0a8', transparent: true, depthWrite: false, opacity: 0.5 })); h.scale.set(320, 320, 1); h.position.set(840, 330, -545); wg.add(h);
      } else if (kind === 'sun') {
        mesh(GEO.sph, new T.MeshBasicMaterial({ color: '#fff1b8' }), 90, 90, 90, 480, 150, -560, wg, false);
        const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex(), color: '#ffb060', transparent: true, depthWrite: false, opacity: 0.55 })); h.scale.set(720, 720, 1); h.position.set(480, 150, -565); wg.add(h);
      } else if (kind === 'castle') {
        const body = M(c1 || '#eef6ff'), roof = M(c2 || '#ffd24a');
        mesh(GEO.box, body, 980, 120, 50, W / 2, 0, -340, wg, false).position.y = 60;
        [[120, 250, 62], [320, 190, 50], [480, 320, 74], [640, 190, 50], [840, 250, 62]].forEach(([x, hh, r]) => {
          mesh(GEO.cyl, body, r, hh, r, x, 0, -340, wg, false); mesh(GEO.cone, roof, r * 1.3, r * 1.9, r * 1.3, x, hh, -340, wg, false);
          for (let j = 0; j < 2; j++) mesh(GEO.box, M('#3b5a8a'), r * 0.22, r * 0.4, 4, x, hh * (0.45 + j * 0.25), -340 + r + 1, wg, false);
          mesh(GEO.cyl, M('#d9e6ef'), 1.6, 40, 1.6, x, hh + r * 1.9, -340, wg, false); const fg = mesh(GEO.cone, M('#e0525e'), 9, 22, 2, x + 10, hh + r * 1.9 + 28, -340, wg, false); fg.rotation.z = -Math.PI / 2;
        });
      } else if (kind === 'bunting') {
        const cols = ['#ff7aa8', '#ffd24a', '#6fd3ff', '#9be29b', '#c79bff'];
        mesh(GEO.box, M('#7a5a46'), W + 80, 1.6, 1.6, W / 2, 66, 52, wg, false);
        for (let x = -20, i = 0; x <= W + 20; x += 46, i++) { const f = mesh(GEO.cone, M(cols[i % 5]), 12, 20, 2, x, 66, 52, wg, false); f.rotation.z = Math.PI; }
      } else if (kind === 'lights') {
        const bulbs = [];
        for (let x = -30, i = 0; x <= W + 30; x += 23, i++) { const b = mesh(GEO.sphS, new T.MeshBasicMaterial({ color: LIGHTC[i % 4] }), 3.4, 3.4, 3.4, x, 46 + Math.sin(i) * 2, 52, wg, false); bulbs.push(b); }
        extras.push((t) => bulbs.forEach((b, i) => { const s = 1 + 0.35 * Math.sin(t * 3.2 + i * 1.1); b.scale.set(3.4 * s, 3.4 * s, 3.4 * s); }));
      }
    }
  }
  function buildWorld() {
    const wg = new T.Group(); world = wg; extras = [];
    const gm = new T.Mesh(new T.PlaneGeometry(W + 600, H + 600), new T.MeshLambertMaterial({ map: groundTex() }));
    gm.userData.own = true; gm.rotation.x = -Math.PI / 2; gm.position.set(W / 2, 0, H / 2); gm.receiveShadow = true; wg.add(gm);
    /* 눈 둔덕 (경기장 가장자리) */
    const bank = (x, z, sx, sz) => { const b = sph(TH.bank, sx, 11, sz, x, 2, z, wg, false); b.receiveShadow = true; };
    for (let x = -10; x <= W + 10; x += 70) { bank(x, H - 14, 46, 14); bank(x, 74, 46, 14); }
    for (let z = 90; z <= H - 30; z += 70) { bank(10, z, 14, 46); bank(W - 10, z, 14, 46); }
    /* 뒤쪽 울타리 */
    const wood = M(TH.fence), cap = M(TH.cap);
    for (let x = -30; x <= W + 30; x += 46) { mesh(GEO.box, wood, 9, 40, 9, x, 20, 52, wg); mesh(GEO.sph, cap, 7.5, 3.4, 7.5, x, 41, 52, wg, false); }
    [18, 32].forEach((y) => mesh(GEO.box, wood, W + 80, 6, 4, W / 2, y, 52, wg, false));
    /* 먼 산과 나무 */
    const hill = (x, z, r, hh) => { mesh(GEO.cone, M(TH.hill), r, hh, r, x, 0, z, wg, false); mesh(GEO.cone, M(TH.cap), r * 0.4, hh * 0.4, r * 0.4, x, hh * 0.6, z, wg, false); };
    [[-200, -170, 200, 230], [150, -230, 260, 280], [480, -260, 300, 250], [820, -220, 240, 270], [1150, -180, 210, 220], [-420, 40, 160, 160], [1350, 20, 170, 180]].forEach((a) => hill(a[0], a[1], a[2], a[3]));
    let sd = 3; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    addExtras(wg, rnd);
    for (let i = 0; i < TH.n; i++) {
      const x = -300 + rnd() * (W + 600), z = -40 - rnd() * 120, sc = 0.8 + rnd() * 0.8, g = new T.Group(); g.position.set(x, 0, z);
      buildTree(g, sc * 1.05, TH.trees, TH.tree, TH.trunk, i, false); wg.add(g);
    }
    /* 팀 깃발: 장인 기지와 중앙선 양끝 */
    const flag = (x, z, col) => { mesh(GEO.cyl, M('#d9e6ef'), 2, 44, 2, x, 0, z, wg, false); const f = mesh(GEO.cone, M(col), 9, 22, 2, x + 9, 38, z, wg, false); f.rotation.z = -Math.PI / 2; };
    flag(46, H / 2 - 44, '#4aa3f0'); flag(W - 46, H / 2 - 44, '#f0627a'); flag(W / 2, 92, '#9fd0ee'); flag(W / 2, H - 28, '#9fd0ee');
    /* 눈송이 / 꽃잎 */
    const N = 200, pos = new Float32Array(N * 3); flakeV = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { pos[i * 3] = -150 + Math.random() * (W + 300); pos[i * 3 + 1] = Math.random() * 520; pos[i * 3 + 2] = -80 + Math.random() * (H + 160); flakeV[i * 2] = 24 + Math.random() * 40; flakeV[i * 2 + 1] = Math.random() * 6; }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(pos, 3)); flakeKind = TH.flake[2];
    flakes = new T.Points(fg, new T.PointsMaterial({ size: TH.flake[1], map: dotTex(), color: TH.flake[0], transparent: true, depthWrite: false, opacity: 0.9 })); flakes.frustumCulled = false; flakes.userData.own = true; wg.add(flakes);
    scene.add(wg);
  }
  function applyTheme(i) {
    i = SB.THEMES[i] ? i : 0; if (i === curTheme && world) return;
    curTheme = i; TH = SB.THEMES[i];
    if (world) { scene.remove(world); world.traverse((o) => { if (o.userData && o.userData.own) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map !== dotT) o.material.map.dispose(); } }); }
    if (scene.background && scene.background.dispose) scene.background.dispose();
    scene.background = sky(); buildWorld();
    if (hemiL) { hemiL.color.set(TH.hemi[0]); hemiL.groundColor.set(TH.hemi[1]); hemiL.intensity = TH.hemi[2]; }
    if (sun) sun.intensity = TH.sun;
  }
  R3.setTheme = (i) => { if (R3.ok) applyTheme(i); };

  /* ---------- 초기화 / 크기 / 투영 ---------- */
  R3.init = function (canvas) {
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      if (!renderer.getContext()) throw new Error('no gl');
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      grad = new T.DataTexture(new Uint8Array([175, 215, 255]), 3, 1, T.RedFormat); grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
      scene = new T.Scene(); scene.add(root);
      camera = new T.PerspectiveCamera(CAM.fov, W / H, 10, 6000);
      hemiL = new T.HemisphereLight('#ffffff', '#b4cfe3', 0.62); scene.add(hemiL);
      sun = new T.DirectionalLight('#ffffff', 0.5); sun.position.set(CX - 260, 820, 600);
      sun.target.position.set(CX, 0, 290); scene.add(sun, sun.target);
      sun.castShadow = true; let coarse = false; try { coarse = window.matchMedia('(pointer:coarse)').matches; } catch (e) { /* 무시 */ }
      sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.8; sun.shadow.radius = 3;
      Object.assign(sun.shadow.camera, { left: -620, right: 620, top: 420, bottom: -420, near: 100, far: 2200 }); sun.shadow.camera.updateProjectionMatrix();
      geo(); applyTheme(0); setCam(0, 0);
      R3.ok = true;
    } catch (e) { R3.ok = false; try { console.warn('3D 렌더러를 쓸 수 없어 2D로 실행합니다', e); } catch (er) { /* 무시 */ } }
    return R3.ok;
  };
  R3.resize = function (w, h) { if (!R3.ok) return; const k = Math.min(1, 1920 / w); renderer.setPixelRatio(1); renderer.setSize(Math.round(w * k), Math.round(h * k), false); camera.aspect = W / H; camera.updateProjectionMatrix(); };
  function setCam(sx, sy) {
    const p = (CAM.pitch * Math.PI) / 180;
    camera.position.set(CX + sx, Math.sin(p) * CAM.dist, CAM.tz + Math.cos(p) * CAM.dist + sy);
    camera.lookAt(CX + sx, 0, CAM.tz + sy); camera.updateMatrixWorld(true);
  }
  /* 시뮬 좌표(x, y, 높이 z)를 화면(960x540) 좌표로. s는 원근에 따른 크기 배율 */
  const _v = new T.Vector3();
  R3.proj = function (x, y, z) {
    _v.set(x, z || 0, y); const d = _v.distanceTo(camera.position); _v.project(camera);
    return { x: (_v.x * 0.5 + 0.5) * W, y: (-_v.y * 0.5 + 0.5) * H, s: CAM.dist / d };
  };
  /* 화면 좌표 → 바닥 위의 시뮬 좌표 (마우스 조준용) */
  R3.toGround = function (px, py) {
    _v.set((px / W) * 2 - 1, -((py / H) * 2 - 1), 0.5).unproject(camera); const o = camera.position, dy = _v.y - o.y;
    if (Math.abs(dy) < 1e-6) return { x: CX, y: 300 };
    const k = -o.y / dy; return { x: o.x + (_v.x - o.x) * k, y: o.z + (_v.z - o.z) * k };
  };

  /* ---------- 상점 미리보기 / 썸네일: 작은 별도 장면을 그려 2D 캔버스로 복사한다 ---------- */
  let pv = null;
  function pvInit() {
    const sc = new T.Scene(); sc.background = new T.Color('#e6f5fd');
    sc.add(new T.HemisphereLight('#ffffff', '#bcd2e4', 0.85)); const d = new T.DirectionalLight('#ffffff', 0.6); d.position.set(140, 300, 280); sc.add(d);
    pv = { scene: sc, cam: new T.PerspectiveCamera(28, 1, 5, 3000), cache: new Map(), cur: null, v: new T.Vector2() };
  }
  function pvObj(spec) {
    const k = spec.kind === 'shot' ? 's:' + spec.skin : ['f', spec.char, spec.hat, spec.scarf, spec.outfit, spec.face, spec.team, spec.leg, spec.lh, spec.boss ? 1 : 0, spec.ftype, spec.emo].join('|');
    let e = pv.cache.get(k);
    if (!e) {
      if (pv.cache.size > 90) { const first = pv.cache.keys().next().value; pv.cache.delete(first); }
      if (spec.kind === 'shot') { const o = mkShot({ r: 7, skin: spec.skin }); e = { o, shot: true }; }
      else { const f = { id: 1, x: 0, y: 0, r: 21, scale: 1, char: spec.char || 'penguin', hat: spec.hat || 'none', scarf: spec.scarf || '#4aa3f0', outfit: spec.outfit || 'none', faceAcc: spec.face || 'none', leg: spec.leg || 0, lh: spec.lh, boss: !!spec.boss, ftype: spec.ftype, emo: spec.emo, team: spec.team === undefined ? 0 : spec.team, face0: 0, vx: 0, vy: 0, walkT: 0, moving: false, hitT: 0, charging: false, charge: 0, arm: 0, squash: 0, shield: 0, alive: true, inv: 0, deadT: 0, slot: 0, hatLost: false, splatT: 0 }; e = { o: mkFighter(f), f }; }
      pv.cache.set(k, e);
    }
    return e;
  }
  /* 만화 컷용 포즈: 두 손의 위치를 바꾼다 */
  function applyPose(o, R, p) {
    const L = (x, y, z) => o.mL.position.set(x * R, y * R, z * R), Rr = (x, y, z) => o.mR.position.set(x * R, y * R, z * R);
    if (p === 'cheer') { L(-0.95, 0.85, 0.1); Rr(0.95, 0.85, 0.1); }
    else if (p === 'cry') { L(-0.45, 0.2, 1.0); Rr(0.45, 0.2, 1.0); }
    else if (p === 'hold') { L(-0.5, -0.3, 1.0); Rr(0.5, -0.3, 1.0); }
    else if (p === 'fist') { L(-1.0, -0.2, 0.1); Rr(0.9, 0.6, 0.35); }
    else if (p === 'point') { L(-1.0, -0.2, 0.1); Rr(0.5, 0.25, 2.7); }
    else if (p === 'shrug') { L(-1.2, 0.1, 0.1); Rr(1.2, 0.1, 0.1); }
    else if (p === 'cover') { L(-0.8, 0.95, 0.25); Rr(0.8, 0.95, 0.25); }
    else if (p === 'wave') { L(-1.0, -0.2, 0.1); Rr(1.05, 0.8, 0.2); }
  }
  /* ctx: 2D 캔버스 컨텍스트, spec: {kind:'fighter'|'shot', char, hat, scarf, outfit, face, view, yaw, t} */
  R3.thumb = function (ctx, spec) {
    if (!R3.ok) return false;
    try {
      if (!pv) pvInit();
      pv.scene.background.set(spec.bg || '#e6f5fd');
      renderer.getSize(pv.v); const e = pvObj(spec), t = spec.t || 0, size = Math.max(64, Math.min(spec.size || 256, Math.floor(pv.v.y), Math.floor(pv.v.x))), cam = pv.cam;
      if (pv.cur !== e) { if (pv.cur) pv.scene.remove(pv.cur.o.root); pv.scene.add(e.o.root); pv.cur = e; }
      if (e.shot) {
        e.o.root.position.set(0, 0, 0); e.o.root.rotation.set(t * 0.6, t * 0.9, 0); if (e.o.rb) e.o.rb.color.setHSL((t * 0.5) % 1, 0.85, 0.72);
        cam.position.set(0, 4, 62); cam.lookAt(0, 0, 0);
      } else {
        const f = e.f, R = e.o.R, v = spec.view || 'full', yaw = spec.yaw || 0;
        f.face = Math.PI / 2 - yaw; f.arm = spec.arm || 0; f.moving = false;
        updFighter(e.o, f, t); e.o.ring.visible = false; e.o.root.position.set(0, 0, 0);
        if (spec.pose) applyPose(e.o, R, spec.pose);
        if (spec.tz !== undefined) e.o.tilt.rotation.z = spec.tz; if (spec.tx !== undefined) e.o.tilt.rotation.x = spec.tx;
        const L = v === 'face' ? [R * 1.15, R * 4.3, R * 1.5] : v === 'head' ? [R * 1.85, R * 4.9, R * 2.1] : v === 'body' ? [R * 0.9, R * 4.3, R * 1.4] : [R * 1.1, R * 6.0, R * 1.9];
        cam.position.set(0, L[2] + R * 0.3 + (spec.cy || 0) * R, L[1]); cam.lookAt(0, L[0], 0);
      }
      cam.updateProjectionMatrix();
      const bw = pv.v.x, bh = pv.v.y, dh = renderer.domElement.height;
      renderer.setViewport(0, 0, size, size); renderer.setScissor(0, 0, size, size); renderer.setScissorTest(true);
      renderer.render(pv.scene, cam);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, bw, bh);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.drawImage(renderer.domElement, 0, dh - size, size, size, 0, 0, ctx.canvas.width, ctx.canvas.height);
      return true;
    } catch (err) { return false; }
  };

  /* ---------- 매 프레임 ---------- */
  function sync(map, list, make, upd, t, key) {
    const seen = new Set();
    for (const it of list) {
      let o = map.get(it);
      if (!o) { o = make(it); o.root.userData.k = key; root.add(o.root); map.set(it, o); }
      seen.add(it); upd(o, it, t);
    }
    for (const [it, o] of map) if (!seen.has(it)) { root.remove(o.root); map.delete(it); }
  }
  R3.render = function (G, t) {
    if (!R3.ok) return;
    const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    if ((G.theme || 0) !== curTheme) applyTheme(G.theme || 0);
    sync(reg.m, G.makers, mkMaker, updMaker, t);
    sync(reg.f, G.fs.filter((f) => f.alive || f.deadT > 0), mkFighter, updFighter, t);
    sync(reg.o, G.obs, mkObstacle, (o, s) => o.root.position.set(s.x, 0, s.y), t);
    sync(reg.w, G.walls, mkWall, updWall, t);
    sync(reg.p, G.pickups, mkPickup, (o, p) => {
      o.root.position.set(p.x, 0, p.y); o.ic.position.y = 24 + Math.sin(t * 4 + p.x) * 3; o.ic.rotation.y = t * 2; o.bub.position.y = o.ic.position.y;
      o.root.visible = !(p.life < 3 && ((t * 8) | 0) % 2);
    }, t);
    sync(reg.s, G.shots, mkShot, (o, s) => {
      o.root.position.set(s.x, Math.max(s.z, 0) + s.r * 1.35, s.y); o.root.rotation.set(s.spin * 0.7, s.spin, 0);
      if (o.rb) o.rb.color.setHSL((t * 0.9 + s.x * 0.004) % 1, 0.85, 0.72);
    }, t);
    sync(reg.h, G.hats, (h) => { const g = new T.Group(), hh = mkHat(h.id, h.R); if (hh) { hh.position.y = -h.R * 0.8; g.add(hh); } return { root: g }; }, (o, h) => {
      o.root.position.set(h.x, h.z + h.R * 0.15, h.y); o.root.rotation.set(h.rot * 0.6, h.rot * 0.3, h.rot);
      o.root.visible = !(h.life < 0.7 && ((t * 14) | 0) % 2);
    }, t);
    /* 눈송이 */
    const pa = flakes.geometry.attributes.position, a = pa.array;
    for (let i = 0; i < a.length / 3; i++) {
      a[i * 3 + 1] -= flakeV[i * 2] * dt * (flakeKind === 'petal' ? 0.6 : 1); a[i * 3] += Math.sin(t * (flakeKind === 'petal' ? 1.6 : 0.8) + i) * (flakeKind === 'petal' ? 22 : 8) * dt + flakeV[i * 2 + 1] * dt;
      if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = 520; a[i * 3] = -150 + Math.random() * (W + 300); }
    }
    pa.needsUpdate = true; for (const fn of extras) fn(t);
    const sh = G.shake > 0.3 ? G.shake : 0; setCam(sh ? (Math.random() - 0.5) * sh * 1.6 : 0, sh ? (Math.random() - 0.5) * sh * 1.2 : 0);
    renderer.render(scene, camera);
  };
})();
