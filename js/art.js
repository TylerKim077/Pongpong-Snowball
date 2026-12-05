/* 퐁퐁 눈싸움 — art: 코드로 그리는 귀여운 캐릭터/배경/소품 (이미지 파일 없음) */
(function () {
  'use strict';
  const SB = window.SB, W = SB.W, H = SB.H, TAU = SB.TAU;
  const OUT = '#47709a';

  /* ---------- 그리기 도우미 ---------- */
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function fs(c, fill, stroke, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 2; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
  }
  function ell(c, x, y, rx, ry, fill, stroke, lw, rot) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); fs(c, fill, stroke, lw);
  }
  const circ = (c, x, y, r, fill, stroke, lw) => ell(c, x, y, r, r, fill, stroke, lw);
  function heart(c, x, y, s) {
    c.beginPath(); c.moveTo(x, y + s * 0.5);
    c.bezierCurveTo(x - s * 1.0, y - s * 0.05, x - s * 0.5, y - s * 0.75, x, y - s * 0.3);
    c.bezierCurveTo(x + s * 0.5, y - s * 0.75, x + s * 1.0, y - s * 0.05, x, y + s * 0.5); c.closePath();
  }
  function sparkle(c, x, y, r, col) {
    c.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath(); c.fillStyle = col; c.fill();
  }

  /* ---------- 캐릭터 ---------- */
  const CH = {
    penguin: { body: '#5f88b6', belly: '#ffffff', feet: '#ffb24d', mitt: '#4d7099' },
    bear: { body: '#c9956b', belly: '#f7e0ca', feet: '#a8764f', mitt: '#b9825a' },
    fox: { body: '#f5a14e', belly: '#fff4e2', feet: '#7a4a2a', mitt: '#e48b3b' },
    bunny: { body: '#f6ecf2', belly: '#ffffff', feet: '#f7b9cc', mitt: '#f1dde9' },
    snowman: { body: '#ffffff', belly: '#eef7fc', feet: '#8fb7d1', mitt: '#8b5a3a' },
    frost: { body: '#cfeaff', belly: '#eaf7ff', feet: '#6f9fcb', mitt: '#3a5f8f' },
  };

  /* ---------- 얼음 군단 (적 전용) ----------
     ice: 밝은 얼음 / mid: 중간 / dark: 짙은 얼음 / glow: 눈·결정의 빛. 월드마다 색이 다르다 */
  const LEG = [
    { ice: '#d4edff', mid: '#8cc4ee', dark: '#2f5683', glow: '#6fd3ff' },
    { ice: '#cdf4ea', mid: '#7fd1bd', dark: '#25675a', glow: '#5ff0c8' },
    { ice: '#dff4ff', mid: '#6fb7e8', dark: '#264c86', glow: '#9fe8ff' },
    { ice: '#e6effc', mid: '#a9c3e8', dark: '#474c84', glow: '#ffd27a' },
    { ice: '#dbe2ec', mid: '#8fa3bd', dark: '#364560', glow: '#9fe8ff' },
    { ice: '#dcebff', mid: '#9fb5ff', dark: '#473b96', glow: '#7affc8' },
    { ice: '#ffe3f2', mid: '#f0a8d0', dark: '#86366f', glow: '#ff8ad0' },
    { ice: '#ffe6e6', mid: '#e89c9c', dark: '#762c3c', glow: '#ff7a7a' },
    { ice: '#dedbff', mid: '#9a8fe8', dark: '#2c2776', glow: '#ffe27a' },
    { ice: '#f2fbff', mid: '#7fc6f0', dark: '#12254a', glow: '#c08cff' },
  ];
  const legOf = (f) => (f && f.leg ? LEG[(f.leg - 1) % LEG.length] : null);
  function hexMix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), r = [16, 8, 0].map((sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t));
    return '#' + ((1 << 24) | (r[0] << 16) | (r[1] << 8) | r[2]).toString(16).slice(1);
  }
  /* 원래 색을 얼음 색 쪽으로 끌어당긴다: 모양은 그대로, 색은 얼음 */
  function legPal(ch, lg) {
    return { body: hexMix(ch.body, lg.mid, 0.66), belly: hexMix(ch.belly, lg.ice, 0.7), feet: lg.mid, mitt: lg.dark };
  }
  SB.LEG = LEG; SB.legOf = legOf; SB.hexMix = hexMix; SB.legPal = legPal;

  function drawHat(c, id, R, sx) {
    if (id === 'beanie') {
      c.beginPath(); c.arc(0, -R * 0.45, R * 0.86, Math.PI, TAU); c.closePath(); fs(c, '#ef6f6c', OUT, 2.2);
      rr(c, -R * 0.9, -R * 0.62, R * 1.8, R * 0.24, R * 0.12); fs(c, '#fff', OUT, 2);
      circ(c, 0, -R * 1.36, R * 0.2, '#fff', OUT, 2);
    } else if (id === 'ribbon') {
      c.save(); c.translate(R * 0.55 * sx, -R * 0.88);
      ell(c, -R * 0.26, 0, R * 0.28, R * 0.17, '#ff7aa8', OUT, 2, -0.5);
      ell(c, R * 0.26, 0, R * 0.28, R * 0.17, '#ff7aa8', OUT, 2, 0.5);
      circ(c, 0, 0, R * 0.12, '#ffc2d8', OUT, 2); c.restore();
    } else if (id === 'crown') {
      c.beginPath();
      [[-0.5, -0.85], [-0.5, -1.35], [-0.25, -1.08], [0, -1.45], [0.25, -1.08], [0.5, -1.35], [0.5, -0.85]].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * R, p[1] * R));
      c.closePath(); fs(c, '#ffd24a', '#b9821a', 2.2);
      circ(c, 0, -R * 1.05, R * 0.07, '#ff6f91'); circ(c, -R * 0.3, -R * 0.95, R * 0.05, '#6fd3ff'); circ(c, R * 0.3, -R * 0.95, R * 0.05, '#6fd3ff');
    } else if (id === 'flower') {
      c.save(); c.translate(R * 0.5 * sx, -R * 0.9);
      for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; circ(c, Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2, R * 0.16, '#ff9ec4', OUT, 1.6); }
      circ(c, 0, 0, R * 0.12, '#ffe066', OUT, 1.6); c.restore();
    } else if (id === 'tophat') {
      ell(c, 0, -R * 0.88, R * 0.82, R * 0.16, '#2f3e50', OUT, 2);
      rr(c, -R * 0.5, -R * 1.6, R * 1.0, R * 0.74, R * 0.08); fs(c, '#2f3e50', OUT, 2);
      rr(c, -R * 0.5, -R * 1.05, R * 1.0, R * 0.16, 2); fs(c, '#e0525e');
    }
  }

  /* 캐릭터: 바라보는 방향(f.face)에 따라 얼굴/몸/꼬리/모자가 같이 돌아간다.
     위로 보면 뒷모습, 아래로 보면 앞모습, 옆으로 보면 옆모습(얼굴이 쏠리고 좁아짐). 움직이는 방향으로는 몸이 기운다. */
  function fighter(c, f, t) {
    const sc = f.scale || 1, R = f.r * sc, lg = legOf(f), ch = lg ? legPal(CH[f.char] || CH.frost, lg) : (CH[f.char] || CH.penguin), wt = f.walkT || 0;
    const face = f.face || 0, dx = Math.cos(face), dy = Math.sin(face);
    const front = SB.clamp((dy + 0.35) / 0.7, 0, 1), back = 1 - front, side = Math.abs(dx);
    if (side > 0.3) f._sx = dx > 0 ? 1 : -1;
    const sx = f._sx || 1;
    const vx = f.vx || 0, vy = f.vy || 0, spd = Math.hypot(vx, vy);
    const mdx = spd > 5 ? vx / spd : 0, mdy = spd > 5 ? vy / spd : 1;
    const sq = f.squash || 0;
    const bob = f.moving ? -Math.abs(Math.sin(wt * 12)) * 3 * sc : -Math.sin(t * 3 + f.id) * 1.2 * sc;
    const fa = (v, fn) => { c.save(); c.globalAlpha *= v; fn(); c.restore(); };
    c.save(); c.translate(f.x, f.y);
    let dying = false;
    if (!f.alive) {
      dying = true; const p = SB.clamp(f.deadT / 0.9, 0, 1);
      c.globalAlpha = p; c.translate(0, -(1 - p) * 26); c.scale(0.4 + p * 0.6, 0.4 + p * 0.6); c.rotate((1 - p) * 4);
    }
    ell(c, 0, R * 0.95, R * 1.0, R * 0.36, 'rgba(60,110,150,.22)');
    if (f.alive && f.inv > 0 && ((f.inv * 16) | 0) % 2 === 0) c.globalAlpha = 0.5;
    c.translate(0, bob);
    const hw = f.hitT > 0 ? Math.sin(f.hitT * 45) * 0.22 * Math.min(1, f.hitT / 0.5) : 0;
    if (hw) { c.translate(0, R * 0.9); c.rotate(hw); c.translate(0, -R * 0.9); }
    /* 움직이는 방향으로 기울기 (발끝 기준) */
    c.translate(0, R * 0.9); c.rotate(SB.clamp(vx / 220, -1, 1) * 0.16); c.translate(0, -R * 0.9);

    if (f.speedT > 0) {
      c.strokeStyle = 'rgba(255,214,90,.8)'; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-mdx * R * 1.1 - mdy * i * R * 0.5, -mdy * R * 1.1 + mdx * i * R * 0.5); c.lineTo(-mdx * R * 1.8 - mdy * i * R * 0.5, -mdy * R * 1.8 + mdx * i * R * 0.5); c.stroke(); }
    }

    /* 발: 걷는 방향으로 번갈아 */
    const sw = f.moving ? Math.sin(wt * 12) * R * 0.24 : 0, spread = R * 0.42 * (1 - 0.4 * side);
    ell(c, -spread + mdx * sw, R * 0.92 + mdy * sw * 0.5, R * 0.3, R * 0.2, ch.feet, OUT, 2);
    ell(c, spread - mdx * sw, R * 0.92 - mdy * sw * 0.5, R * 0.3, R * 0.2, ch.feet, OUT, 2);

    /* 꼬리: 보는 방향의 반대쪽. 뒷모습일 땐 몸 앞으로 나온다 */
    const tx = -(dx * 0.8 + sx * 0.25) * R * 0.95, ty = R * 0.35 - dy * R * 0.2;
    const tail = (inFront) => {
      const px = inFront ? tx * 0.5 : tx, py = inFront ? R * 0.5 : ty;
      if (f.char === 'fox') { ell(c, px, py, R * 0.4, R * 0.26, ch.body, OUT, 2.2, tx < 0 ? -0.6 : 0.6); circ(c, px + (tx < 0 ? -1 : 1) * R * 0.27, py - R * 0.2, R * 0.15, '#fff'); }
      else if (f.char === 'bunny') circ(c, px, py, R * 0.22, '#fff', OUT, 2);
      else if (f.char === 'bear') circ(c, px, py, R * 0.19, ch.body, OUT, 2);
    };
    if (front >= 0.5) tail(false);

    /* 귀: 머리가 돌아가면 같이 쏠린다. 속귀(분홍)는 앞에서만 보임 */
    const ex = dx * R * 0.13;
    if (f.char === 'bear') {
      [-1, 1].forEach((s) => { circ(c, s * R * 0.62 + ex, -R * 0.8 + dy * R * 0.04, R * 0.3, ch.body, OUT, 2.2); fa(front, () => circ(c, s * R * 0.62 + ex, -R * 0.8 + dy * R * 0.04, R * 0.15, '#f4a9b6')); });
    } else if (f.char === 'fox') {
      [-1, 1].forEach((s) => {
        c.beginPath(); c.moveTo(s * R * 0.78 + ex, -R * 0.45); c.lineTo(s * R * 0.7 + ex, -R * 1.3); c.lineTo(s * R * 0.2 + ex, -R * 0.88); c.closePath(); fs(c, ch.body, OUT, 2.2);
        fa(front, () => { c.beginPath(); c.moveTo(s * R * 0.66 + ex, -R * 0.62); c.lineTo(s * R * 0.64 + ex, -R * 1.05); c.lineTo(s * R * 0.35 + ex, -R * 0.82); c.closePath(); c.fillStyle = '#7a4a2a'; c.fill(); });
      });
    } else if (f.char === 'bunny') {
      [-1, 1].forEach((s) => { const rot = s * 0.18 + dx * 0.16; ell(c, s * R * 0.4 + ex, -R * 1.25, R * 0.2, R * 0.62, ch.body, OUT, 2.2, rot); fa(front, () => ell(c, s * R * 0.4 + ex, -R * 1.2, R * 0.1, R * 0.42, '#f9b5c9', null, 0, rot)); });
    }

    /* 몸 */
    ell(c, 0, 0, R * (1 + sq), R * (1 - sq * 0.8), ch.body, OUT, 2.6);
    fa(back * 0.55, () => ell(c, 0, R * 0.1, R * 0.64, R * 0.72, 'rgba(40,70,110,.18)'));
    fa(front, () => {
      ell(c, dx * R * 0.34, R * 0.3, R * 0.62 * (1 - 0.3 * side), R * 0.55, ch.belly);
      if (f.char === 'snowman') { circ(c, dx * R * 0.34, R * 0.78, R * 0.06, '#27384a'); circ(c, dx * R * 0.34, R * 0.62, R * 0.06, '#27384a'); }
    });

    /* 스카프: 꼬리는 바람에 날리듯 뒤쪽으로 */
    const scarf = f.scarf || '#4aa3f0';
    rr(c, -R * 0.8, R * 0.3, R * 1.6, R * 0.3, R * 0.15); fs(c, scarf, OUT, 2);
    const stx = R * (0.45 * (1 - side) * sx - 0.62 * dx * side);
    c.save(); c.translate(stx, R * 0.52); c.rotate((stx >= 0 ? 0.22 : -0.22) - (vx / 220) * 0.5); rr(c, stx >= 0 ? 0 : -R * 0.3, 0, R * 0.3, R * 0.52, R * 0.1); fs(c, scarf, OUT, 2); c.restore();

    if (front < 0.5) tail(true);

    /* 얼굴: 보는 쪽으로 쏠리고 옆을 보면 좁아진다. 뒷모습이면 사라진다 */
    c.save(); c.globalAlpha *= front; c.translate(dx * R * 0.5, dy * R * 0.06); c.scale(1 - 0.38 * side, 1);
    const near = sx * side;
    if (f.char === 'bear') { ell(c, near * R * 0.25, R * 0.1, R * 0.3, R * 0.22, '#f7e0ca'); ell(c, near * R * 0.3, R * 0.0, R * 0.09, R * 0.06, '#3b2a2a'); }
    if (f.char === 'fox') { ell(c, near * R * 0.25, R * 0.12, R * 0.34, R * 0.2, '#fff6ea'); circ(c, near * R * 0.32, R * 0.0, R * 0.07, '#3b2a2a'); }
    if (f.char === 'bunny') ell(c, near * R * 0.3, R * 0.04, R * 0.08, R * 0.05, '#f58fae');
    [-1, 1].forEach((s) => {
      const far = side > 0.45 && s === -sx, er = R * 0.13 * (far ? 1 - 0.3 * side : 1), exx = s * R * 0.34 + near * R * 0.1, eyy = -R * 0.22 + dy * R * 0.04;
      circ(c, exx, eyy, er, '#27384a'); circ(c, exx + R * 0.04, eyy - R * 0.05, er * 0.36, '#fff');
      if (!lg) ell(c, s * R * 0.6 + near * R * 0.1, R * 0.02, R * 0.15, R * 0.095, 'rgba(255,120,140,.5)');
      if (lg) { c.beginPath(); c.moveTo(exx - s * R * 0.2, eyy - R * 0.2); c.lineTo(exx + s * R * 0.22, eyy - R * 0.42); c.lineWidth = 3; c.strokeStyle = lg.dark; c.lineCap = 'round'; c.stroke(); }
    });
    if (f.char === 'penguin') ell(c, near * R * 0.3, R * 0.04, R * 0.2 + R * 0.1 * side, R * 0.12, '#ffb24d', OUT, 1.8);
    else if (f.char === 'snowman') { c.beginPath(); c.moveTo(-R * 0.1, -R * 0.02); c.lineTo(-R * 0.1, R * 0.14); c.lineTo(dx * R * 0.75, R * 0.08 + dy * R * 0.08); c.closePath(); fs(c, '#ff9a3d', OUT, 1.8); }
    else { c.beginPath(); c.arc(near * R * 0.15, R * 0.2, R * 0.11, 0.15, Math.PI - 0.15); c.lineWidth = 2; c.strokeStyle = '#3b2a2a'; c.lineCap = 'round'; c.stroke(); }
    c.restore();

    /* 모자: 머리와 함께 돌아간다 */
    if (lg) { c.save(); c.translate(dx * R * 0.14, dy * R * 0.05); [[-0.5, 0.7, 0.35], [0, 1.0, 0.45], [0.5, 0.7, 0.35]].forEach((q) => { c.beginPath(); c.moveTo((q[0] - 0.16) * R, -R * 0.82); c.lineTo(q[0] * R, -R * (0.82 + q[2] + (f.boss ? 0.35 : 0))); c.lineTo((q[0] + 0.16) * R, -R * 0.82); c.closePath(); fs(c, lg.glow, lg.dark, 1.8); }); c.restore(); }
    else if (!f.hatLost) { c.save(); c.translate(dx * R * 0.14, dy * R * 0.05); c.rotate(dx * 0.1); drawHat(c, f.hat, R, sx); c.restore(); }

    /* 팔(장갑): 던질 때는 보는 방향으로 쭉 뻗는다 */
    const swing = f.moving ? Math.sin(wt * 12) * R * 0.14 : Math.sin(t * 3 + f.id) * R * 0.03, hx = R * 0.98 * (1 - 0.3 * side);
    ell(c, -hx, R * 0.22 - swing, R * 0.26, R * 0.26, ch.mitt, OUT, 2);
    if (f.arm > 0) circ(c, dx * R * (1.0 + f.arm * 2.2), dy * R * (1.0 + f.arm * 2.2) - R * 0.1, R * 0.28, ch.mitt, OUT, 2);
    else ell(c, hx, R * 0.22 + swing, R * 0.26, R * 0.26, ch.mitt, OUT, 2);
    if (f.splatT > 0 && f.splats) {   /* 맞은 자국: 몸에 눈이 묻어 있다가 서서히 사라진다 */
      c.save(); c.globalAlpha *= Math.min(1, f.splatT / 0.6);
      for (const q of f.splats) { circ(c, q.ox * R, q.oy * R, q.r * R, '#fff', '#bfe0f0', 1.4); circ(c, q.ox * R + q.r * R * 0.9, q.oy * R + q.r * R * 0.7, q.r * R * 0.4, '#fff'); }
      c.restore();
    }
    if (f.hitT > 0 && f.alive) {      /* 어질어질: 머리 위에서 별이 빙글빙글 */
      const al = Math.min(1, f.hitT / 0.25);
      for (let k = 0; k < 3; k++) { const a = t * 9 + k * 2.094; c.save(); c.globalAlpha *= al; sparkle(c, Math.cos(a) * R * 0.7, -R * 1.25 + Math.sin(a) * R * 0.22, R * 0.2, '#ffd24a'); c.restore(); }
    }

    if (f.shield > 0 && !dying) {
      const a = f.shield < 1.2 && ((f.shield * 10) | 0) % 2 ? 0.35 : 0.9;
      circ(c, 0, 0, R * 1.5, 'rgba(170,225,255,.28)', 'rgba(110,190,255,' + a + ')', 3);
      sparkle(c, -R * 0.9, -R * 0.9, R * 0.22, 'rgba(255,255,255,.9)');
    }
    c.restore();
  }

  function pips(c, f) {
    if (!f.alive) return;
    const sc = f.scale || 1, y = f.y - f.r * sc * (f.hat === 'tophat' ? 2.0 : f.char === 'bunny' ? 2.0 : 1.75) - 6;
    const gap = f.boss ? 14 : 12, n = f.maxHp, x0 = f.x - ((n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) {
      heart(c, x0 + i * gap, y, f.boss ? 7.5 : 6.5);
      if (i < f.hp) { c.fillStyle = f.leg ? '#5cc8ff' : '#ff5d7a'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = f.leg ? '#1b3f7a' : '#fff'; c.stroke(); }
      else { c.fillStyle = 'rgba(120,150,175,.4)'; c.fill(); }
    }
  }

  /* ---------- 장애물 ---------- */
  function obstacle(c, o) {
    const r = o.cr; c.save(); c.translate(o.x, o.y);
    if (o.type === 'tree') {
      ell(c, 0, r * 0.45, r * 1.5, r * 0.5, 'rgba(60,110,150,.2)');
      rr(c, -r * 0.3, -r * 0.5, r * 0.6, r * 1.1, 3); fs(c, '#a8754b', OUT, 2);
      [[-0.1, 1.55, 2.5], [-0.95, 1.45, 2.05], [-1.75, 1.3, 1.55]].forEach(([y, h, w]) => {
        const ww = r * w, yy = r * y, hh = r * h;
        c.beginPath(); c.moveTo(0, yy - hh); c.lineTo(ww / 2, yy); c.quadraticCurveTo(0, yy + hh * 0.2, -ww / 2, yy); c.closePath(); fs(c, '#6cc4a2', OUT, 2.2);
        c.beginPath(); c.moveTo(0, yy - hh); c.lineTo(ww * 0.3, yy - hh * 0.58); c.quadraticCurveTo(ww * 0.15, yy - hh * 0.45, 0, yy - hh * 0.55);
        c.quadraticCurveTo(-ww * 0.15, yy - hh * 0.45, -ww * 0.3, yy - hh * 0.58); c.closePath(); c.fillStyle = '#fff'; c.fill();
      });
    } else if (o.type === 'snowman') {
      ell(c, 0, r * 0.7, r * 1.25, r * 0.45, 'rgba(60,110,150,.2)');
      circ(c, 0, -r * 0.05, r * 1.0, '#fff', OUT, 2.2); circ(c, 0, -r * 1.4, r * 0.7, '#fff', OUT, 2.2);
      rr(c, -r * 0.72, -r * 0.82, r * 1.44, r * 0.26, r * 0.12); fs(c, o.col || '#ff8aa0', OUT, 2);
      circ(c, -r * 0.22, -r * 1.5, r * 0.07, '#27384a'); circ(c, r * 0.22, -r * 1.5, r * 0.07, '#27384a');
      c.beginPath(); c.moveTo(0, -r * 1.38); c.lineTo(r * 0.5, -r * 1.3); c.lineTo(0, -r * 1.26); c.closePath(); fs(c, '#ff9a3d', OUT, 1.5);
      circ(c, 0, r * 0.1, r * 0.07, '#27384a'); circ(c, 0, r * 0.38, r * 0.07, '#27384a');
      c.strokeStyle = '#8b5a3a'; c.lineWidth = 2.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-r * 0.95, -r * 0.2); c.lineTo(-r * 1.6, -r * 0.7); c.moveTo(r * 0.95, -r * 0.2); c.lineTo(r * 1.6, -r * 0.7); c.stroke();
    } else {
      ell(c, 0, r * 0.4, r * 1.3, r * 0.45, 'rgba(60,110,150,.2)');
      c.beginPath(); c.moveTo(-r * 1.1, r * 0.4); c.quadraticCurveTo(-r * 1.2, -r * 0.9, -r * 0.1, -r * 1.0); c.quadraticCurveTo(r * 1.2, -r * 0.9, r * 1.1, r * 0.4); c.closePath(); fs(c, '#9fb7c9', OUT, 2.2);
      c.beginPath(); c.moveTo(-r * 0.95, -r * 0.15); c.quadraticCurveTo(-r * 0.7, -r * 1.05, -r * 0.1, -r * 1.0); c.quadraticCurveTo(r * 0.8, -r * 1.0, r * 0.95, -r * 0.2); c.quadraticCurveTo(r * 0.4, -r * 0.45, 0, -r * 0.25); c.quadraticCurveTo(-r * 0.5, -r * 0.5, -r * 0.95, -r * 0.15); c.fillStyle = '#fff'; c.fill();
    }
    c.restore();
  }

  function wall(c, w, t) {
    const r = w.cr; c.save(); c.translate(w.x, w.y);
    if (w.life < 2 && ((t * 8) | 0) % 2) c.globalAlpha = 0.5;
    ell(c, 0, r * 0.7, r * 1.15, r * 0.4, 'rgba(60,110,150,.22)');
    const s = 1 + w.pop * 0.25; c.scale(s, s);
    rr(c, -r * 1.0, -r * 0.85, r * 2.0, r * 1.6, r * 0.55); fs(c, '#f4fcff', '#5f9fc6', 2.4);
    rr(c, -r * 0.75, -r * 0.65, r * 0.9, r * 0.3, r * 0.15); c.fillStyle = 'rgba(170,220,245,.7)'; c.fill();
    c.strokeStyle = 'rgba(80,140,185,.8)'; c.lineWidth = 1.8; c.lineCap = 'round';
    if (w.hp <= 2) { c.beginPath(); c.moveTo(r * 0.2, -r * 0.8); c.lineTo(r * 0.05, -r * 0.3); c.lineTo(r * 0.3, 0); c.stroke(); }
    if (w.hp <= 1) { c.beginPath(); c.moveTo(-r * 0.6, r * 0.7); c.lineTo(-r * 0.4, r * 0.2); c.lineTo(-r * 0.7, -r * 0.1); c.stroke(); }
    c.restore();
  }

  /* 눈덩이 그림자: 땅에 붙어 있고, 높이 뜰수록 작고 옅어진다 */
  function shotShadow(c, s) {
    const k = SB.clamp(1 - s.z / 260, 0.35, 1);
    ell(c, s.x, s.y + 2, s.r * 1.15 * k, s.r * 0.5 * k, 'rgba(50,100,140,' + (0.28 * k).toFixed(2) + ')');
  }
  /* 눈덩이: 높이(z)만큼 위로 떠서 그려진다. 높을수록 조금 커 보여 3D 느낌을 준다 */
  function shot(c, s) {
    const r = s.r * 1.12 * (1 + Math.max(0, s.z) / 400), py = s.y - Math.max(0, s.z) * 0.85;
    const mag = Math.hypot(s.vx, s.vy) || 1, nx = s.vx / mag, ny = s.vy / mag;
    circ(c, s.x - nx * r * 1.2, py - ny * r * 1.2, r * 0.62, 'rgba(255,255,255,.45)');
    const fl = typeof s.skin === 'string' && s.skin.indexOf('frost') === 0 ? LEG[(parseInt(s.skin.slice(5), 10) || 1) - 1] : null;
    circ(c, s.x, py, r, fl ? fl.ice : '#fff', fl ? fl.dark : '#8fc3de', 1.8);
    const a = s.spin || 0;
    circ(c, s.x + Math.cos(a) * r * 0.35, py + Math.sin(a) * r * 0.35, r * 0.28, '#d9eef8');
  }
  /* 벗겨진 모자: 빙글 돌며 날아가다 바닥에 떨어진다 */
  function hatFly(c, h, t) {
    ell(c, h.x, h.y + 3, h.R * 0.8 * SB.clamp(1 - h.z / 200, 0.4, 1), h.R * 0.28, 'rgba(50,100,140,.22)');
    c.save(); c.translate(h.x, h.y - h.z * 0.85); c.rotate(h.rot); c.translate(0, h.R * 0.95);
    if (h.life < 0.7 && ((t * 14) | 0) % 2) c.globalAlpha = 0.4;
    drawHat(c, h.id, h.R, h.sx); c.restore();
  }

  function pickup(c, p, t) {
    const bob = Math.sin(t * 4 + p.x) * 3; const life = p.life < 3 && ((t * 8) | 0) % 2;
    if (life) return;
    c.save(); c.translate(p.x, p.y + bob);
    ell(c, 0, 16 - bob, 11, 4, 'rgba(60,110,150,.2)');
    circ(c, 0, 0, 15, 'rgba(255,255,255,.92)', OUT, 2);
    if (p.type === 'heart') { heart(c, 0, 1, 10); c.fillStyle = '#ff5d7a'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    else if (p.type === 'shield') { c.beginPath(); c.moveTo(0, -9); c.lineTo(8, -5); c.quadraticCurveTo(8, 6, 0, 10); c.quadraticCurveTo(-8, 6, -8, -5); c.closePath(); fs(c, '#6fc1ff', OUT, 1.8); }
    else if (p.type === 'speed') { c.beginPath(); [[2, -10], [-6, 2], [0, 2], [-3, 10], [7, -3], [1, -3]].forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); fs(c, '#ffd24a', '#b9821a', 1.6); }
    else { circ(c, -4, 3, 5, '#fff', OUT, 1.6); circ(c, 4, 3, 5, '#fff', OUT, 1.6); circ(c, 0, -4, 5, '#fff', OUT, 1.6); }
    sparkle(c, 11, -11, 4 + Math.sin(t * 6) * 1.2, '#fff4a8');
    c.restore();
  }

  /* ---------- 배경 (한 번만 그려서 캐시) ---------- */
  function makeBG(k) {
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const c = cv.getContext('2d'); c.scale(k, k);
    const rnd = SB.mulberry(77);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#bfe6f8'); g.addColorStop(0.22, '#d9f1fb'); g.addColorStop(1, '#e4f5fc');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { ell(c, i * 125 - 20 + rnd() * 40, 62, 120 + rnd() * 60, 30 + rnd() * 18, '#f4fbff'); }
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = 34 + rnd() * 18, s = 7 + rnd() * 8;
      c.beginPath(); c.moveTo(x, y - s * 1.6); c.lineTo(x + s, y); c.lineTo(x - s, y); c.closePath(); c.fillStyle = 'rgba(150,205,205,.55)'; c.fill(); }
    for (let x = 12; x < W; x += 34) {
      rr(c, x, 52, 10, 30, 3); fs(c, '#ebc79b', '#c79b6b', 1.5); ell(c, x + 5, 52, 8, 4, '#fff');
    }
    c.fillStyle = '#e0b88a'; c.fillRect(0, 60, W, 5); c.fillRect(0, 71, W, 5);
    c.save(); c.shadowColor = 'rgba(70,130,170,.25)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
    rr(c, 8, 76, W - 16, H - 84, 30); c.fillStyle = '#f8fdff'; c.fill(); c.restore();
    rr(c, 8, 76, W - 16, H - 84, 30); c.lineWidth = 4; c.strokeStyle = '#c4e3f1'; c.stroke();
    c.save(); rr(c, 8, 76, W - 16, H - 84, 30); c.clip();
    for (let i = 0; i < 46; i++) ell(c, rnd() * W, 90 + rnd() * (H - 100), 18 + rnd() * 50, 6 + rnd() * 14, 'rgba(206,234,246,.45)');
    for (let i = 0; i < 70; i++) { const x = rnd() * W, y = 90 + rnd() * (H - 100); sparkle(c, x, y, 2 + rnd() * 2.5, 'rgba(255,255,255,.95)'); }
    c.setLineDash([12, 12]); c.lineWidth = 4; c.strokeStyle = 'rgba(176,214,232,.7)'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(W / 2, 84); c.lineTo(W / 2, H - 14); c.stroke();
    c.beginPath(); c.arc(W / 2, (76 + H) / 2 + 4, 72, 0, TAU); c.stroke();
    c.restore();
    return cv;
  }

  SB.art = { fighter, pips, obstacle, wall, shot, shotShadow, hatFly, pickup, makeBG, heart, sparkle, circ, ell, rr };
})();
