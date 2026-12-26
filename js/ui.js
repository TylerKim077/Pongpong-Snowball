/* 퐁퐁 눈싸움 — ui: 화면 전환, 입력(키보드/마우스/터치), 메인 루프, PWA 등록 */
(function () {
  'use strict';
  const SB = window.SB, G = SB.G, W = SB.W;
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const stage = $('#stage'), cv = $('#cv'), ctx = cv.getContext('2d');
  const audio = SB.audio;
  const emoOf = (id) => { const it = SB.SHOP.items.find((i) => i.cat === 'char' && i.val === id); return it ? it.icon : '🙂'; };
  let k = 1, screen = 'title', lastCfg = null, touchMode = false;
  try { touchMode = window.matchMedia('(pointer:coarse)').matches; } catch (e) { /* 무시 */ }

  /* ---------- 화면 크기 맞추기 (16:9 레터박스, 세로로 들면 자동으로 가로 화면으로 돌린다) ---------- */
  const app = $('#app');
  let rot = false;
  /* 노치·홈바 같은 안전 영역을 재서 CSS 변수로 넣는다. 화면을 90도 돌려 쓸 때는 방향에 맞춰 바꿔 끼운다 */
  let saProbe = null;
  function safeInsets() {
    if (!saProbe) {
      saProbe = document.createElement('div');
      saProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(saProbe);
    }
    const cs = getComputedStyle(saProbe);
    let s = window.__SAFE || { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    /* 시계방향 90도: 게임 왼쪽=화면 위, 게임 오른쪽=화면 아래, 게임 위=화면 오른쪽, 게임 아래=화면 왼쪽 */
    const g = rot ? { t: s.r, r: s.b, b: s.l, l: s.t } : s;
    const st = document.documentElement.style;
    st.setProperty('--sat', g.t + 'px'); st.setProperty('--sar', g.r + 'px'); st.setProperty('--sab', g.b + 'px'); st.setProperty('--sal', g.l + 'px');
  }
  function fit() {
    const iw = window.innerWidth, ih = window.innerHeight;
    rot = touchMode && ih > iw * 1.02;                                 /* 터치 기기를 세로로 들었을 때 */
    const w = rot ? ih : iw, h = rot ? iw : ih;
    app.style.width = w + 'px'; app.style.height = h + 'px';
    app.style.transform = rot ? 'translate(' + iw + 'px,0) rotate(90deg)' : 'none';
    safeInsets();
    document.documentElement.style.setProperty('--vh', h / 100 + 'px'); document.documentElement.style.setProperty('--vw', w / 100 + 'px');
    let sw = w, sh = (w * 9) / 16;
    if (sh > h) { sh = h; sw = (h * 16) / 9; }
    stage.style.width = sw + 'px'; stage.style.height = sh + 'px';
    document.documentElement.style.setProperty('--u', sw / W);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    k = (sw * dpr) / W;
    cv.width = Math.round(sw * dpr); cv.height = Math.round(sh * dpr);
    if (SB.r3d && SB.r3d.ok) SB.r3d.resize(cv.width, cv.height);
    G.setScale(k);
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 150));
  /* 가능하면 기기 자체를 가로로 고정한다 (전체화면 + 방향 잠금). 안 되면 위의 회전 방식이 대신한다 */
  let lockTried = false;
  function tryLock() {
    if (lockTried) return; lockTried = true;
    try {
      if (window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches) return;   /* 설치한 앱은 매니페스트가 가로로 고정 */
      const o = screen.orientation; if (!o || !o.lock) return;
      const d = document.documentElement, p = !document.fullscreenElement && d.requestFullscreen ? d.requestFullscreen() : Promise.resolve();
      Promise.resolve(p).then(() => o.lock('landscape')).catch(() => { /* 지원하지 않으면 무시 */ });
    } catch (e) { /* 무시 */ }
  }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 1900);
  }

  /* ---------- 화면 전환 ---------- */
  const SCREENS = ['title', 'stages', 'shop', 'records', 'daily', 'versus', 'level', 'result', 'pause', 'story'];
  function go(name) {
    audio.play('click');
    screen = name;
    SCREENS.forEach((s) => $('#scr-' + s).classList.toggle('hidden', s !== name));
    if (name === 'title') { G.stop(); refreshTitle(); }
    if (name === 'stages') { const cur = firstOpen(), pp = SB.profile; stagePage = Math.min(9, Math.floor((cur - 1) / 10)); const from = pp.mapAt || 0; buildStages(from && from < cur ? from : 0); pp.mapAt = cur; SB.saveProfile(); repaint('#scr-stages'); }
    if (name === 'versus') { fixVsOpts(); repaint('#scr-versus'); }
    if (name === 'shop') { shopSel = null; buildShop(); }
    if (name === 'records') { recTab = 'stat'; buildRecords(); }
    if (name === 'daily') buildDaily();
    if (name === 'level') buildLevel(false);
  }
  function hideAll() { screen = null; SCREENS.forEach((s) => $('#scr-' + s).classList.add('hidden')); }
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));

  const need = () => SB.xpNeed(SB.profile.level);
  function refreshTitle() {
    const p = SB.profile; $('#tLv').textContent = p.level; $('#tCoin').textContent = p.coins;
    $('#tXp').style.width = (p.level >= SB.MAXLV ? 100 : (p.xp / need()) * 100) + '%';
    $('#dDaily').classList.toggle('hidden', !SB.hasAlert()); $('#dShop').classList.toggle('hidden', !shopAlert());
    const rk = SB.rank(p.level), tt = titleName();
    $('#tRank').innerHTML = rk.icon + ' ' + rk.name + (tt ? '<small>' + tt.icon + ' ' + tt.name + '</small>' : '');
    $('#dLv').classList.toggle('hidden', !(SB.lvPending() > 0)); $('#dRec').classList.toggle('hidden', !(SB.colPending() > 0));
  }
  const titleName = () => { const t = SB.SHOP.byKey['title:' + (SB.profile.title || 'none')]; return t && t.id !== 'none' ? t : null; };
  $('#lvbox').addEventListener('click', () => go('level'));
  /* 지금 살 수 있는 것이 있으면 점으로 알려준다 */
  const buyable = (it) => it.price > 0 && !SB.isOwned(it) && SB.profile.level >= it.lv && SB.profile.coins >= it.price;
  const upBuyable = (u) => { const n = SB.upNext(u); return !!n && SB.profile.level >= n.lv && SB.profile.coins >= n.cost; };
  const shopAlert = () => SB.SHOP.items.some(buyable) || SB.UPS.some(upBuyable);

  /* ---------- 옵션 버튼 묶음 ---------- */
  function bindOpts(root, get, set, after) {
    $$(root + ' [data-opt]').forEach((box) => {
      const key = box.dataset.opt, paint = () => Array.from(box.children).forEach((b) => b.classList.toggle('sel', String(get(key)) === b.dataset.v));
      Array.from(box.children).forEach((b) => b.addEventListener('click', () => { audio.play('click'); const v = b.dataset.v; set(key, /^\d+$/.test(v) ? +v : v); paint(); if (after) after(key); }));
      box._paint = paint; paint();
    });
  }
  const repaint = (root) => $$(root + ' [data-opt]').forEach((b) => b._paint && b._paint());

  /* ---------- 스테이지 선택: 길을 따라가는 월드맵 ---------- */
  let stagePage = 0, mapSel = 0, mapTok = 0, avPos = null, avUrl = null, avKey = '';
  const SVGNS = 'http://www.w3.org/2000/svg', MW = 960, MH = 370;
  const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const PROPS = [['⛄', '🏠', '🛷', '🎿'], ['🌲', '🦌', '🪵', '🍄'], ['🧊', '🐧', '🎣', '❄️'], ['🎪', '🛖', '🎈', '🧺'], ['🏰', '🛡️', '🚩', '🪨'], ['✨', '🦉', '🌠', '🔭'], ['🍭', '🍬', '🧁', '🍩'], ['🎄', '🎁', '🔔', '🦌'], ['⭐', '🌙', '🔭', '🦉'], ['👑', '🏰', '💎', '🛡️']];
  const WSHAPES = ['wave', 'zig', 's', 'climb', 'arch'];
  function worldPts(w) {
    const sh = WSHAPES[w % 5], flip = w >= 5, pts = [];
    for (let i = 0; i < 10; i++) {
      const t = i / 9; let y;
      if (sh === 'wave') y = 205 + 70 * Math.sin(i * 0.95 + 0.3);
      else if (sh === 'zig') y = i % 2 ? 125 : 265;
      else if (sh === 's') y = 205 + 95 * Math.sin(i * 0.7 - 0.6);
      else if (sh === 'climb') y = 285 - 200 * t + 28 * Math.sin(i * 1.9);
      else y = 140 + 150 * Math.sin(Math.PI * t) * (i % 2 ? 0.85 : 1);
      if (flip) y = 395 - y;
      pts.push({ x: 125 + 715 * t, y: Math.max(100, Math.min(305, y)) });
    }
    return pts;
  }
  function segPath(P, i) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const r = (n) => n.toFixed(1);
    return 'M' + r(p1.x) + ' ' + r(p1.y) + ' C' + r(p1.x + (p2.x - p0.x) / 6) + ' ' + r(p1.y + (p2.y - p0.y) / 6) + ' ' + r(p2.x - (p3.x - p1.x) / 6) + ' ' + r(p2.y - (p3.y - p1.y) / 6) + ' ' + r(p2.x) + ' ' + r(p2.y);
  }
  function avatarUrl() {
    const kk = ['char', 'hat', 'scarf', 'outfit', 'face'].map((k) => SB.profile[k]).join('|');
    if (avUrl && kk === avKey) return avUrl;
    avUrl = null; avKey = kk;
    try {
      if (SB.r3d && SB.r3d.ok) {
        const p = SB.profile, cv = document.createElement('canvas'); cv.width = cv.height = 128;
        if (SB.r3d.thumb(cv.getContext('2d'), { kind: 'fighter', char: p.char, hat: p.hat, scarf: p.scarf, outfit: p.outfit || 'none', face: p.face || 'none', view: (p.hat && p.hat !== 'none') ? 'head' : 'face', t: 0, yaw: 0.15 })) avUrl = cv.toDataURL('image/png');
      }
    } catch (e) { /* 이모지로 대체 */ }
    return avUrl;
  }
  function stageStars(n) { return SB.profile.stages[n] || 0; }
  function firstOpen() { let c = 1; while (c < SB.NSTAGES && stageStars(c) > 0) c++; return c; }
  const isOpen = (n) => n === 1 || stageStars(n - 1) > 0;
  function buildStages(walkFrom) {
    const p = SB.profile, w = stagePage, th = SB.THEMES[w], P = worldPts(w), svg = $('#wsvg'); svg.innerHTML = ''; mapTok++;
    const cur = firstOpen(), base = w * 10, night = th.extra.some((x) => x === 'stars' || x === 'aurora');
    $('#stgTitle').textContent = '월드 ' + (w + 1) + ' · ' + SB.WORLD_NAMES[w];
    let cl = 0, sc = 0; for (let k = 1; k <= 10; k++) { const s = stageStars(base + k); if (s > 0) cl++; sc += s; }
    $('#stgSub').textContent = '깬 곳 ' + cl + '/10 · ⭐ ' + sc + '/30';
    // 배경
    const defs = svgEl('defs', {}, svg);
    const sk = svgEl('linearGradient', { id: 'wsk', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    [[0, th.sky[0]], [0.55, th.sky[1]], [1, th.sky[2]]].forEach((s) => svgEl('stop', { offset: s[0], 'stop-color': s[1] }, sk));
    const ok = svgEl('radialGradient', { id: 'gDone', cx: 0.4, cy: 0.3, r: 0.8 }, defs); svgEl('stop', { offset: 0, 'stop-color': '#9af0c8' }, ok); svgEl('stop', { offset: 1, 'stop-color': '#35b585' }, ok);
    const cu = svgEl('radialGradient', { id: 'gCur', cx: 0.4, cy: 0.3, r: 0.8 }, defs); svgEl('stop', { offset: 0, 'stop-color': '#ffe27a' }, cu); svgEl('stop', { offset: 1, 'stop-color': '#ff9f1c' }, cu);
    const bo = svgEl('radialGradient', { id: 'gBoss', cx: 0.4, cy: 0.3, r: 0.8 }, defs); svgEl('stop', { offset: 0, 'stop-color': '#ff9fbd' }, bo); svgEl('stop', { offset: 1, 'stop-color': '#e0457a' }, bo);
    svgEl('rect', { x: 0, y: 0, width: MW, height: MH, fill: 'url(#wsk)' }, svg);
    if (night) { const r = rng(w * 7 + 3); for (let i = 0; i < 28; i++) svgEl('circle', { cx: r() * MW, cy: r() * 70, r: 0.8 + r() * 1.4, fill: '#fff', opacity: 0.5 + r() * 0.5 }, svg); }
    if (th.extra.indexOf('moon') >= 0) svgEl('circle', { cx: 820, cy: 34, r: 16, fill: '#fff6c8' }, svg);
    if (th.extra.indexOf('sun') >= 0) svgEl('circle', { cx: 150, cy: 56, r: 24, fill: '#fff1b8', opacity: 0.9 }, svg);
    const rh = rng(w * 13 + 5);
    for (let i = 0; i < 7; i++) { const cx = i * 160 - 20 + rh() * 60, ry = 26 + rh() * 26, rx = 90 + rh() * 60; svgEl('ellipse', { cx, cy: 92, rx, ry, fill: th.hill }, svg); svgEl('path', { d: 'M' + (cx - rx * 0.55) + ' ' + (92 - ry * 0.83) + ' Q' + cx + ' ' + (92 - ry * 1.15) + ' ' + (cx + rx * 0.55) + ' ' + (92 - ry * 0.83) + ' Q' + cx + ' ' + (92 - ry * 0.6) + ' ' + (cx - rx * 0.55) + ' ' + (92 - ry * 0.83) + 'Z', fill: th.cap, opacity: 0.9 }, svg); }
    svgEl('rect', { x: 0, y: 92, width: MW, height: MH - 92, fill: th.ground }, svg);
    for (let i = 0; i < 9; i++) svgEl('ellipse', { cx: rh() * MW, cy: 120 + rh() * 240, rx: 40 + rh() * 60, ry: 9 + rh() * 10, fill: 'rgb(' + th.patch + ')', opacity: 0.45 }, svg);
    // 길 위의 점 (장식이 길을 피하도록)
    const samples = []; for (let i = 0; i < 9; i++) for (let k = 0; k <= 8; k++) { const t = k / 8, a = P[i], b = P[i + 1]; samples.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }
    samples.push({ x: 0, y: P[0].y }, { x: 40, y: P[0].y }, { x: MW, y: P[9].y }, { x: MW - 40, y: P[9].y });
    // 장식: 나무 + 이모지 소품
    const rd = rng(w * 31 + 9), decor = [];
    for (let tries = 0; tries < 90 && decor.length < 20; tries++) {
      const x = 20 + rd() * (MW - 40), y = 112 + rd() * 235;
      if (samples.some((s) => Math.hypot(s.x - x, (s.y - y) * 1.15) < 62) || decor.some((d) => Math.hypot(d.x - x, d.y - y) < 46)) continue;
      decor.push({ x, y, kind: decor.length % 3 === 2 ? 'prop' : 'tree', s: 0.8 + rd() * 0.5, pi: Math.floor(rd() * 4) });
    }
    decor.sort((a, b) => a.y - b.y).forEach((d) => {
      const g = svgEl('g', { transform: 'translate(' + d.x.toFixed(0) + ' ' + d.y.toFixed(0) + ') scale(' + d.s.toFixed(2) + ')' }, svg);
      if (d.kind === 'prop') { svgEl('ellipse', { cx: 0, cy: 4, rx: 14, ry: 4, fill: 'rgba(80,120,150,.18)' }, g); svgEl('text', { x: 0, y: 2, 'text-anchor': 'middle', 'font-size': 28 }, g).textContent = PROPS[w][d.pi]; return; }
      svgEl('ellipse', { cx: 0, cy: 4, rx: 15, ry: 4, fill: 'rgba(80,120,150,.18)' }, g);
      const ts = th.trees;
      if (ts === 'candy') { svgEl('rect', { x: -2, y: -16, width: 4, height: 20, fill: '#fff' }, g); svgEl('circle', { cx: 0, cy: -26, r: 14, fill: th.tree }, g); svgEl('path', { d: 'M-10 -30 Q0 -22 10 -30', stroke: '#fff', 'stroke-width': 3, fill: 'none' }, g); }
      else if (ts === 'sakura') { svgEl('rect', { x: -3, y: -16, width: 6, height: 20, fill: th.trunk }, g); [[-9, -26, 11], [9, -26, 11], [0, -34, 12]].forEach((c) => svgEl('circle', { cx: c[0], cy: c[1], r: c[2], fill: th.tree }, g)); }
      else if (ts === 'ice') { svgEl('path', { d: 'M0 -44 L11 -14 L0 4 L-11 -14Z', fill: th.tree, stroke: '#fff', 'stroke-width': 1.5 }, g); svgEl('path', { d: 'M0 -44 L0 4', stroke: '#fff', opacity: 0.7 }, g); }
      else { svgEl('rect', { x: -2.5, y: -6, width: 5, height: 10, fill: th.trunk }, g); [[-17, -6, 0], [-13, -20, 0], [-9, -33, 0]].forEach((c, i) => svgEl('path', { d: 'M' + c[0] + ' ' + c[1] + ' L0 ' + (c[1] - 22) + ' L' + -c[0] + ' ' + c[1] + 'Z', fill: th.tree }, g)); svgEl('path', { d: 'M-8 -52 L0 -64 L8 -52 Q0 -48 -8 -52Z', fill: th.cap }, g); if (ts === 'lights') [[-8, -14, '#ff6a6a'], [6, -24, '#ffd34d'], [-3, -36, '#6ad6ff']].forEach((c) => svgEl('circle', { cx: c[0], cy: c[1], r: 2.4, fill: c[2] }, g)); }
    });
    // 눈송이
    const rf = rng(w + 99); for (let i = 0; i < 16; i++) { const c = svgEl('circle', { cx: rf() * MW, cy: -10, r: 1.6 + rf() * 2.2, fill: '#fff', opacity: 0.85 }, svg); svgEl('animate', { attributeName: 'cy', from: -10, to: MH + 10, dur: (6 + rf() * 7).toFixed(1) + 's', begin: '-' + (rf() * 10).toFixed(1) + 's', repeatCount: 'indefinite' }, c); }
    // 길
    if (w > 0) svgEl('path', { d: 'M-20 ' + P[0].y + ' L' + P[0].x + ' ' + P[0].y, stroke: '#fff', 'stroke-width': 30, fill: 'none', opacity: 0.9 }, svg);
    if (w < 9) svgEl('path', { d: 'M' + P[9].x + ' ' + P[9].y + ' L' + (MW + 20) + ' ' + P[9].y, stroke: '#fff', 'stroke-width': 30, fill: 'none', opacity: 0.9 }, svg);
    const road = (d, open) => {
      svgEl('path', { d, stroke: '#fff', 'stroke-width': 31, fill: 'none', 'stroke-linecap': 'round', opacity: 0.95 }, svg);
      svgEl('path', { d, stroke: open ? '#ffe39a' : '#cfdbe5', 'stroke-width': 22, fill: 'none', 'stroke-linecap': 'round' }, svg);
      svgEl('path', { d, stroke: open ? '#fff7dc' : '#eef4f8', 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round', 'stroke-dasharray': '1 10' }, svg);
    };
    if (w > 0) { road('M-20 ' + P[0].y + ' L' + P[0].x + ' ' + P[0].y, stageStars(base) > 0); }
    if (w < 9) road('M' + P[9].x + ' ' + P[9].y + ' L' + (MW + 20) + ' ' + P[9].y, stageStars(base + 10) > 0);
    for (let i = 0; i < 9; i++) road(segPath(P, i), stageStars(base + i + 1) > 0);
    if (w === 0) { const g = svgEl('g', { transform: 'translate(' + (P[0].x - 52) + ' ' + (P[0].y + 6) + ')' }, svg); svgEl('rect', { x: -2, y: -30, width: 4, height: 34, fill: '#a8754b' }, g); svgEl('path', { d: 'M2 -30 L30 -22 L2 -14Z', fill: '#ff5d7a' }, g); }
    // 노드
    const nodes = svgEl('g', {}, svg);
    for (let k = 1; k <= 10; k++) {
      const n = base + k, st = SB.stageDef(n), pt = P[k - 1], stars = stageStars(n), open = isOpen(n), isCur = n === cur, boss = st.boss, r = boss ? 33 : 25;
      const g = svgEl('g', { transform: 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')', style: 'cursor:' + (open ? 'pointer' : 'default'), 'data-n': n }, nodes);
      svgEl('ellipse', { cx: 0, cy: r - 2, rx: r * 0.95, ry: r * 0.35, fill: 'rgba(60,100,130,.22)' }, g);
      if (isCur) { const ring = svgEl('circle', { cx: 0, cy: 0, r: r + 4, fill: 'none', stroke: '#ffb02e', 'stroke-width': 3 }, g); svgEl('animate', { attributeName: 'r', values: (r + 3) + ';' + (r + 13) + ';' + (r + 3), dur: '1.4s', repeatCount: 'indefinite' }, ring); svgEl('animate', { attributeName: 'opacity', values: '1;0.15;1', dur: '1.4s', repeatCount: 'indefinite' }, ring); }
      svgEl('circle', { cx: 0, cy: 0, r: r + 3, fill: '#fff' }, g);
      svgEl('circle', { cx: 0, cy: 0, r, fill: !open ? '#d3dee7' : boss ? 'url(#gBoss)' : isCur ? 'url(#gCur)' : stars > 0 ? 'url(#gDone)' : 'url(#gDone)', class: 'mnode' }, g);
      const num = svgEl('text', { x: 0, y: boss ? 7 : 6, 'text-anchor': 'middle', 'font-size': boss ? 19 : 17, 'font-weight': 900, fill: open ? '#fff' : '#9db0be', stroke: open ? 'rgba(0,0,0,.18)' : 'none', 'stroke-width': 3, 'paint-order': 'stroke' }, g); num.textContent = SB.stageLabel(n);
      if (!open) svgEl('text', { x: r - 6, y: -r + 12, 'font-size': 15, 'text-anchor': 'middle' }, g).textContent = '🔒';
      if (boss) { svgEl('text', { x: 0, y: -r - 4, 'font-size': 26, 'text-anchor': 'middle' }, g).textContent = '👑'; const fd = SB.friendOf(Math.ceil(n / 10)), got = !!SB.storyState().resc[Math.ceil(n / 10)]; svgEl('text', { x: -r - 4, y: -r + 14, 'font-size': 22, 'text-anchor': 'middle' }, g).textContent = got ? emoOf(fd.id) : '🧊'; }
      else if (st.mini) svgEl('text', { x: r - 4, y: -r + 8, 'font-size': 20, 'text-anchor': 'middle' }, g).textContent = '⭐';
      const sg = svgEl('text', { x: 0, y: r + 20, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 900, stroke: '#fff', 'stroke-width': 3.5, 'paint-order': 'stroke' }, g);
      for (let s = 0; s < 3; s++) { const ts = svgEl('tspan', { fill: s < stars ? '#ffb02e' : '#b7c7d4' }, sg); ts.textContent = '★'; }
      svgEl('circle', { cx: 0, cy: 6, r: r + 12, fill: 'transparent' }, g);
      if (open) g.addEventListener('click', () => pickStage(n));
    }
    // 아바타
    const av = svgEl('g', { id: 'wav', style: 'pointer-events:none' }, svg), url = avatarUrl();
    svgEl('ellipse', { cx: 0, cy: 0, rx: 14, ry: 4.5, fill: 'rgba(40,80,110,.3)' }, av);
    const ib = svgEl('g', { id: 'wavb' }, av);
    svgEl('path', { d: 'M-8 -12 L0 0 L8 -12Z', fill: '#fff' }, ib);
    const cp = svgEl('clipPath', { id: 'avclip' }, defs); svgEl('circle', { cx: 0, cy: -34, r: 23 }, cp);
    svgEl('circle', { cx: 0, cy: -34, r: 26.5, fill: '#fff' }, ib);
    svgEl('circle', { cx: 0, cy: -34, r: 23, fill: '#cfeafb' }, ib);
    if (url) { const im = svgEl('image', { x: -28, y: -62, width: 56, height: 56, 'clip-path': 'url(#avclip)' }, ib); im.setAttributeNS('http://www.w3.org/1999/xlink', 'href', url); im.setAttribute('href', url); }
    else svgEl('text', { x: 0, y: -24, 'text-anchor': 'middle', 'font-size': 30 }, ib).textContent = '🐧';
    window.__mapP = P;
    // 선택 · 아바타 위치
    const here = (n) => { const q = P[(n - 1) % 10], r = SB.stageDef(n).boss ? 33 : 25; return { x: q.x, y: q.y - r + 4 }; };
    const target = Math.max(base + 1, Math.min(base + 10, cur));
    const wk = walkFrom && walkFrom > base && walkFrom < target ? walkFrom : 0;
    mapSel = (cur > base) ? target : 0;
    if (cur > base + 10) mapSel = base + 10;
    avPos = mapSel ? here(wk || mapSel) : null;
    setAv(avPos); mapBar();
    if (wk) { const tok = mapTok; let a = wk; const step = () => { if (tok !== mapTok) return; if (a >= target) { mapBar(); return; } hopTo(a + 1, tok, () => { a++; step(); }); }; setTimeout(step, 450); }
    // 월드 점
    const dots = $('#wDots'); dots.innerHTML = '';
    for (let i = 0; i < 10; i++) { let c = 0; for (let k = 1; k <= 10; k++) if (stageStars(i * 10 + k) > 0) c++; const d = document.createElement('button'); d.className = 'wd' + (i === w ? ' on' : '') + (c === 10 ? ' full' : '') + (i * 10 + 1 > cur ? ' lock' : ''); d.textContent = i + 1; d.addEventListener('click', () => { if (i === stagePage) return; audio.play('click'); stagePage = i; buildStages(); }); dots.appendChild(d); }
    $('#wPrev').style.visibility = w > 0 ? 'visible' : 'hidden'; $('#wNext').style.visibility = w < 9 ? 'visible' : 'hidden';
  }
  function setAv(pos) { const av = $('#wav'); if (!av) return; if (!pos) { av.setAttribute('visibility', 'hidden'); return; } av.setAttribute('visibility', 'visible'); av.setAttribute('transform', 'translate(' + pos.x.toFixed(1) + ' ' + pos.y.toFixed(1) + ')'); }
  function hopTo(n, tok, done) {
    const P = window.__mapP, q = P[(n - 1) % 10], r = SB.stageDef(n).boss ? 33 : 25, to = { x: q.x, y: q.y - r + 4 }, from = avPos || to, t0 = performance.now(), dur = Math.max(260, Math.min(520, Math.hypot(to.x - from.x, to.y - from.y) * 3.2));
    const b = $('#wavb');
    const f = (now) => {
      if (tok !== mapTok) return;
      const t = Math.min(1, (now - t0) / dur), e = t, hop = Math.sin(Math.PI * t) * 30;
      avPos = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }; setAv({ x: avPos.x, y: avPos.y - hop });
      if (b) b.setAttribute('transform', 'scale(' + (1 + 0.1 * Math.sin(Math.PI * t * 2) * (1 - t)).toFixed(3) + ' ' + (1 - 0.1 * Math.sin(Math.PI * t * 2) * (1 - t)).toFixed(3) + ')');
      if (t < 1) requestAnimationFrame(f); else { avPos = to; setAv(to); if (b) b.removeAttribute('transform'); audio.play('click'); if (done) done(); }
    };
    requestAnimationFrame(f);
  }
  function pickStage(n) {
    if (n === mapSel) { startAdventure(n); return; }
    mapSel = n; mapTok++; const tok = mapTok; mapBar(); hopTo(n, tok);
  }
  function mapBar() {
    const bar = $('#mbar'); bar.innerHTML = '';
    const txt = document.createElement('div'), btn = document.createElement('button'); txt.className = 'txt'; btn.className = 'btn b-mint small';
    if (!mapSel) { txt.innerHTML = '🔒 앞 월드를 먼저 깨 보세요<small>이전 월드의 대왕을 이기면 길이 열려요</small>'; bar.appendChild(txt); return; }
    const st = SB.stageDef(mapSel), s = stageStars(mapSel), k = ((mapSel - 1) % 10) + 1;
    txt.innerHTML = (st.boss ? '👑 ' : st.mini ? '⭐ ' : '') + '스테이지 ' + SB.stageLabel(mapSel) + ' <small>' + (st.boss ? st.bd.name + '과(와) 대결! · 갇힌 친구 ' + SB.friendOf(st.w).name + ' · 최고 ' : st.mini ? '수문장과 대결! 적 ' + st.e + '명 · 최고 ' : '적 ' + st.e + '명 · 최고 ') + (s ? '★'.repeat(s) + '☆'.repeat(3 - s) : '아직 도전 전') + '</small>' + (st.sub ? '<small class="tipl">' + st.sub + '</small>' : '');
    btn.textContent = s ? '▶ 다시 도전' : '▶ 출발!'; btn.addEventListener('click', () => startAdventure(mapSel));
    bar.appendChild(txt); bar.appendChild(btn);
  }
  $('#wPrev').addEventListener('click', () => { if (stagePage > 0) { stagePage--; audio.play('click'); buildStages(); } });
  $('#wNext').addEventListener('click', () => { if (stagePage < 9) { stagePage++; audio.play('click'); buildStages(); } });

  /* ---------- 상점 · 꾸미기 ---------- */
  let shopCat = 'char', shopSel = null;
  const prevCtx = $('#prev').getContext('2d');
  const have3d = () => SB.r3d && SB.r3d.ok;
  const eqOf = () => { const p = SB.profile; return { char: p.char, hat: p.hat, scarf: p.scarf || '#4aa3f0', outfit: p.outfit || 'none', face: p.face || 'none', shot: p.shot || 'plain', bg: p.bg || 0 }; };
  /* 항목 → 미리보기에 쓸 모습 (입어 보기) */
  function specFor(it, t) {
    const e = eqOf(), p = SB.profile, sp = { kind: 'fighter', char: e.char, hat: e.hat, scarf: e.scarf, outfit: e.outfit, face: e.face, view: 'full', t: t || 0, yaw: 0.35 };
    if (shopCat === 'maker') { sp.char = p.makerChar || 'bear'; sp.hat = p.makerHat || 'beanie'; sp.outfit = 'none'; sp.face = 'none'; sp.scarf = '#4aa3f0'; }
    if (it) {
      if (it.cat === 'char') sp.char = it.id; else if (it.cat === 'hat') sp.hat = it.id; else if (it.cat === 'scarf') sp.scarf = it.color;
      else if (it.cat === 'outfit') sp.outfit = it.id; else if (it.cat === 'face') sp.face = it.id; else if (it.cat === 'shot') { sp.kind = 'shot'; sp.skin = it.id; }
      else if (it.cat === 'mchar') sp.char = it.id; else if (it.cat === 'mhat') sp.hat = it.id;
    }
    return sp;
  }
  function drawBg(c, w, h, th, t) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const night = th.extra.indexOf('stars') >= 0;
    if (night) { c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const x = (i * 97 % 100) / 100 * w, y = (i * 53 % 60) / 100 * h; c.globalAlpha = 0.5 + 0.5 * Math.sin((t || 0) * 2 + i); c.fillRect(x, y, 1.6, 1.6); } c.globalAlpha = 1; }
    if (th.extra.indexOf('moon') >= 0) { c.fillStyle = '#fff7cf'; c.beginPath(); c.arc(w * 0.78, h * 0.2, w * 0.07, 0, 7); c.fill(); }
    if (th.extra.indexOf('sun') >= 0) { c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(w * 0.5, h * 0.42, w * 0.12, 0, 7); c.fill(); }
    if (th.extra.indexOf('aurora') >= 0) { const ag = c.createLinearGradient(0, h * 0.1, 0, h * 0.5); ag.addColorStop(0, 'rgba(80,255,170,0)'); ag.addColorStop(0.5, 'rgba(80,255,170,.55)'); ag.addColorStop(1, 'rgba(140,120,255,0)'); c.fillStyle = ag; c.fillRect(0, h * 0.1, w, h * 0.4); }
    c.fillStyle = th.hill; [[0.15, 0.62, 0.32, 0.3], [0.5, 0.6, 0.4, 0.34], [0.86, 0.62, 0.3, 0.28]].forEach((a) => { c.beginPath(); c.moveTo(w * (a[0] - a[2] / 2), h * 0.7); c.lineTo(w * a[0], h * (a[1] - a[3] / 1.5)); c.lineTo(w * (a[0] + a[2] / 2), h * 0.7); c.fill(); });
    c.fillStyle = th.ground; c.fillRect(0, h * 0.68, w, h * 0.32);
    c.fillStyle = th.bank; c.beginPath(); c.ellipse(w * 0.5, h * 0.7, w * 0.62, h * 0.08, 0, 0, 7); c.fill();
    const leaf = th.tree; for (let i = 0; i < 6; i++) { const x = w * (0.08 + i * 0.17), y = h * (0.66 + (i % 2) * 0.03), s = w * 0.05; c.fillStyle = th.trees === 'candy' ? ['#ff8fbf', '#8fe3c7', '#ffd36a'][i % 3] : leaf; c.beginPath(); if (th.trees === 'sakura' || th.trees === 'candy') c.arc(x, y - s, s * 0.9, 0, 7); else { c.moveTo(x - s, y); c.lineTo(x, y - s * 2.4); c.lineTo(x + s, y); } c.fill(); }
    c.fillStyle = th.fence; c.fillRect(0, h * 0.66, w, h * 0.02);
  }
  function drawThumb(cv, it) {
    const c = cv.getContext('2d');
    if (it.cat === 'bg') { drawBg(c, cv.width, cv.height, SB.THEMES[it.val], 0); return true; }
    if (it.cat === 'up' || it.cat === 'fx' || it.cat === 'title') return false;
    const sp = specFor(it, 0);
    if (it.cat === 'hat' || it.cat === 'face' || it.cat === 'mhat') sp.view = 'head'; else if (it.cat === 'scarf') sp.view = 'body';
    if (it.cat === 'outfit') sp.yaw = ['cape', 'backpack', 'wings', 'jetpack'].indexOf(it.id) >= 0 ? 2.5 : 0.4;
    if (it.cat === 'char' || it.cat === 'mchar') { sp.hat = 'none'; sp.outfit = 'none'; sp.face = 'none'; }
    if (it.cat === 'hat') { sp.outfit = 'none'; sp.face = 'none'; }
    if (it.cat === 'scarf' || it.cat === 'face') { sp.hat = 'none'; sp.outfit = 'none'; }
    if (it.cat === 'outfit') { sp.hat = 'none'; sp.face = 'none'; }
    if (it.cat === 'mhat') { sp.outfit = 'none'; sp.face = 'none'; }
    return have3d() && SB.r3d.thumb(c, sp);
  }
  const itemsFor = (cat) => SB.SHOP.items.filter((i) => i.cat === cat);
  const catTab = (id) => SB.SHOP.cats.find((c) => c.id === id);
  const MAKFIELD = { mchar: 'makerChar', mhat: 'makerHat' };
  /* 장인 탭: 가진 친구/모자 중에서 고른다 */
  function makerItems() {
    const mk = (it, cat, field) => Object.assign({}, it, { cat, key: cat + ':' + it.id, field, val: it.id, price: 0, lv: 1 });
    return { chars: itemsFor('char').filter(SB.isOwned).map((it) => mk(it, 'mchar', 'makerChar')), hats: itemsFor('hat').filter(SB.isOwned).map((it) => mk(it, 'mhat', 'makerHat')) };
  }
  const isEq = (it) => (it.cat === 'mchar' || it.cat === 'mhat') ? (SB.profile[MAKFIELD[it.cat]] || (it.cat === 'mchar' ? 'bear' : 'beanie')) === it.id : SB.isEquipped(it);

  function card(it) {
    const p = SB.profile, b = document.createElement('button'), maker = it.cat === 'mchar' || it.cat === 'mhat';
    const owned = maker || SB.isOwned(it), eq = isEq(it) && owned, can = !owned && !it.ex && SB.profile.level >= it.lv, afford = can && p.coins >= it.price;
    b.className = 'sc' + (eq ? ' eq' : '') + (!owned && !can && !it.ex ? ' lock' : '') + (!owned && it.ex ? ' gift' : '') + (afford ? ' buy' : '') + (shopSel && shopSel.key === it.key ? ' sel' : '');
    const cvs = document.createElement('canvas'); cvs.width = cvs.height = 112;
    b.appendChild(cvs);
    if (!drawThumb(cvs, it)) { const e = document.createElement('div'); e.className = 'emo'; e.textContent = it.icon || '❔'; b.replaceChild(e, cvs); }
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.name; b.appendChild(nm);
    const st = document.createElement('span'); st.className = 'stt'; st.textContent = eq ? '✔ 착용 중' : owned ? '내 것' : it.ex ? '🎁 Lv.' + it.lv + ' 선물' : can ? '🪙 ' + it.price : '🔒 Lv.' + it.lv; b.appendChild(st);
    if (!owned && can && p.level - it.lv < 3 && it.lv > 1) { const n = document.createElement('i'); n.className = 'newtag'; n.textContent = 'NEW'; b.appendChild(n); }
    b.addEventListener('click', () => { audio.play('click'); shopSel = it; buildShop(true); });
    return b;
  }
  function upCard(u) {
    const b = document.createElement('button'), n = SB.upLevel(u.id), nx = SB.upNext(u), p = SB.profile;
    b.className = 'sc' + (!nx ? ' eq' : p.level < nx.lv ? ' lock' : p.coins >= nx.cost ? ' buy' : '') + (shopSel && shopSel.key === 'up:' + u.id ? ' sel' : '');
    b.innerHTML = '<div class="emo">' + u.icon + '</div><span class="nm">' + u.name + '</span><span class="pips">' + '●'.repeat(n) + '○'.repeat(u.max - n) + '</span><span class="stt">' + (!nx ? '최고 단계!' : p.level < nx.lv ? '🔒 Lv.' + nx.lv : '🪙 ' + nx.cost) + '</span>';
    b.addEventListener('click', () => { audio.play('click'); shopSel = { key: 'up:' + u.id, up: u, name: u.name, cat: 'up' }; buildShop(true); });
    return b;
  }
  function sbar() {
    const bar = $('#sBar'), it = shopSel, p = SB.profile; bar.innerHTML = '';
    const txt = document.createElement('div'), btn = document.createElement('button'); txt.className = 'txt'; btn.className = 'btn b-yellow small';
    if (!it) { txt.innerHTML = '마음에 드는 것을 눌러 보세요!<small>눌러 보면 왼쪽에서 입어 볼 수 있어요</small>'; bar.appendChild(txt); return; }
    if (it.up) {
      const u = it.up, n = SB.upLevel(u.id), nx = SB.upNext(u);
      txt.innerHTML = u.icon + ' ' + u.name + ' <small>지금: ' + (n ? u.desc(n) : '없음') + (nx ? ' → 다음: ' + u.desc(n + 1) : ' (최고 단계)') + '</small>';
      if (!nx) { btn.textContent = '최고 단계!'; btn.disabled = true; }
      else if (p.level < nx.lv) { btn.textContent = '🔒 Lv.' + nx.lv + '에 열려요'; btn.disabled = true; }
      else if (p.coins < nx.cost) { btn.textContent = '🪙 ' + (nx.cost - p.coins) + ' 모자라요'; btn.disabled = true; }
      else { btn.className = 'btn b-mint small'; btn.textContent = '🪙 ' + nx.cost + ' 강화하기'; btn.onclick = () => { if (SB.buyUp(u).ok) { audio.play('levelup'); toast(u.name + ' 강화! ' + u.desc(SB.upLevel(u.id))); buildShop(true); } }; }
    } else {
      const maker = it.cat === 'mchar' || it.cat === 'mhat', owned = maker || SB.isOwned(it), eq = owned && isEq(it);
      txt.innerHTML = (it.icon && it.cat !== 'scarf' ? it.icon + ' ' : '') + it.name + '<small>' + (owned ? (eq ? '지금 착용 중이에요' : '가지고 있어요') : it.ex ? 'Lv.' + it.lv + '에 받는 특별 선물이에요 (살 수 없어요)' : 'Lv.' + it.lv + ' · 🪙 ' + it.price) + '</small>';
      if (owned) {
        if (eq) { btn.textContent = '✔ 착용 중'; btn.disabled = true; }
        else { btn.className = 'btn b-blue small'; btn.textContent = '입기'; btn.onclick = () => { if (maker) { p[MAKFIELD[it.cat]] = it.id; SB.saveProfile(); } else SB.equip(it); audio.play('pickup'); buildShop(true); }; }
      } else {
        const c = SB.canBuy(it);
        if (c.why === 'ex') { if (p.level >= it.lv) { btn.className = 'btn b-yellow small'; btn.textContent = '🎁 받으러 가기'; btn.onclick = () => go('level'); } else { btn.textContent = '🎁 Lv.' + it.lv + ' 선물'; btn.disabled = true; } }
        else if (c.why === 'lv') { btn.textContent = '🔒 Lv.' + it.lv + '에 열려요'; btn.disabled = true; }
        else if (c.why === 'coin') { btn.textContent = '🪙 ' + c.need + ' 모자라요'; btn.disabled = true; }
        else { btn.className = 'btn b-mint small'; btn.textContent = '🪙 ' + it.price + ' 사기'; btn.onclick = () => { if (SB.buy(it).ok) { audio.play('levelup'); toast('🎉 ' + it.name + ' 획득!'); buildShop(true); } }; }
      }
    }
    bar.appendChild(txt); bar.appendChild(btn);
  }
  function buildShop(keepScroll) {
    const p = SB.profile, grid = $('#sGrid'), top = keepScroll ? grid.scrollTop : 0;
    $('#sLv').textContent = p.level; $('#sCoin').textContent = p.coins;
    $('#sTabs').innerHTML = '';
    SB.SHOP.cats.forEach((c) => {
      const b = document.createElement('button'); b.className = 'tab' + (c.id === shopCat ? ' sel' : ''); b.innerHTML = c.icon + ' ' + c.name;
      const hot = c.id === 'up' ? SB.UPS.some(upBuyable) : c.id === 'maker' ? false : itemsFor(c.id).some(buyable);
      if (hot) b.insertAdjacentHTML('beforeend', '<i class="dot"></i>');
      b.addEventListener('click', () => { audio.play('click'); shopCat = c.id; shopSel = null; buildShop(); });
      $('#sTabs').appendChild(b);
    });
    grid.innerHTML = '';
    if (shopCat === 'up') {
      grid.insertAdjacentHTML('beforeend', '<div class="sec">나를 강하게 💪</div>'); SB.UPS.slice(0, 5).forEach((u) => grid.appendChild(upCard(u)));
      grid.insertAdjacentHTML('beforeend', '<div class="sec">눈덩이 장인 ⛏️</div>'); SB.UPS.slice(5).forEach((u) => grid.appendChild(upCard(u)));
    } else if (shopCat === 'maker') {
      const m = makerItems();
      grid.insertAdjacentHTML('beforeend', '<div class="sec">장인 친구 (가진 친구 중에서)</div>'); m.chars.forEach((it) => grid.appendChild(card(it)));
      grid.insertAdjacentHTML('beforeend', '<div class="sec">장인 모자</div>'); m.hats.forEach((it) => grid.appendChild(card(it)));
      grid.insertAdjacentHTML('beforeend', '<div class="sec">장인 강화는 "강화" 탭에서 해요 ⚡📦🛡️</div>');
    } else itemsFor(shopCat).forEach((it) => grid.appendChild(card(it)));
    grid.scrollTop = top;
    $('#sName').textContent = shopSel ? shopSel.name : (shopCat === 'maker' ? '눈덩이 장인' : '내 모습');
    const pk = SB.perks(p.level), nx = SB.SHOP.items.filter((i) => i.lv > p.level && !i.ex && !SB.isOwned(i)).sort((a, b) => a.lv - b.lv)[0];
    $('#sPerks').innerHTML = '체력 +' + pk.hp + ' · 이동 +' + Math.round((pk.speed - 1) * 100) + '%<br>던지기 +' + Math.round((1 - pk.cd) * 100) + '% · 장인 +' + Math.round((1 - pk.maker) * 100) + '%' + (nx ? '<br>다음 해금: Lv.' + nx.lv + ' ' + nx.name : '');
    sbar();
  }
  /* 큰 미리보기: 천천히 돌면서 가끔 던지는 모습. 장면은 매 프레임 그린 뒤 복사한다 */
  function drawPreview(t) {
    const c = prevCtx;
    if (shopSel && shopSel.cat === 'bg') { drawBg(c, 256, 256, SB.THEMES[shopSel.val], t); return; }
    if (!have3d()) { c.clearRect(0, 0, 256, 256); c.font = '110px serif'; c.textAlign = 'center'; c.fillText((shopSel && shopSel.icon) || '🐧', 128, 160); return; }
    const sp = specFor(shopSel && shopSel.cat !== 'up' ? shopSel : null, t);
    if (sp.kind === 'fighter') { const back = shopSel && shopSel.cat === 'outfit' && ['cape', 'backpack', 'wings', 'jetpack'].indexOf(shopSel.id) >= 0; sp.yaw = (back ? 2.7 : 0) + Math.sin(t * 0.9) * 0.55; sp.arm = (t % 2.6) < 0.25 ? 0.2 : 0; if (shopSel && (shopSel.cat === 'hat' || shopSel.cat === 'face' || shopSel.cat === 'mhat')) sp.view = 'full'; }
    SB.r3d.thumb(c, sp);
    if (shopSel && shopSel.cat === 'fx' && shopSel.id !== 'none') previewFx(c, t, shopSel.id);
    if (shopSel && shopSel.cat === 'title' && shopSel.id !== 'none') { c.font = '900 17px sans-serif'; c.textAlign = 'center'; const w = c.measureText(shopSel.icon + ' ' + shopSel.name).width + 22; c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect ? c.roundRect(128 - w / 2, 8, w, 28, 14) : c.rect(128 - w / 2, 8, w, 28); c.fill(); c.fillStyle = '#d28a00'; c.fillText(shopSel.icon + ' ' + shopSel.name, 128, 28); }
  }
  const FXV = { sparkle: ['star', ['#ffe066', '#fff3a8', '#fff']], bubbles: ['bubble', ['#bfe9ff', '#e6f7ff']], snowdust: ['dot', ['#fff', '#e6f6ff']], petals: ['dot', ['#ffb7d1', '#ff8fb8', '#ffd6e6']], hearts: ['heart', ['#ff6f9f', '#ff9ec4']], stars: ['star', ['#ff7aa8', '#ffd24a', '#6fd3ff', '#9be29b', '#c79bff']], flame: ['dot', ['#ff5a00', '#ff9a3d', '#ffd24a']], rainbowfx: ['dot', null], galaxyfx: ['star', ['#9a7bff', '#6fd3ff', '#ffe9a8', '#fff']] };
  /* 꼬리 효과 미리보기: 눈덩이가 포물선으로 날아가며 꼬리를 남긴다 */
  function previewFx(c, t, id) {
    const v = FXV[id]; if (!v) return; const k = (t * 0.55) % 1, at = (kk) => ({ x: 24 + kk * 208, y: 205 - Math.sin(Math.PI * kk) * 90 });
    for (let j = 22; j >= 1; j--) {
      const kk = k - j * 0.018; if (kk < 0) continue; const q = at(kk), a = 1 - j / 24, r = 6 * a + 2, col = v[1] ? v[1][j % v[1].length] : 'hsl(' + ((j * 16 + t * 200) % 360 | 0) + ',90%,62%)';
      c.globalAlpha = a; c.fillStyle = col; c.strokeStyle = col;
      if (v[0] === 'star') { c.save(); c.translate(q.x, q.y + Math.sin(j) * 4); c.rotate(j + t * 3); c.beginPath(); for (let i = 0; i < 8; i++) { const an = (i * Math.PI) / 4, rr = i % 2 ? r * 0.45 : r * 1.5; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); c.restore(); }
      else if (v[0] === 'heart') { const y0 = q.y + Math.sin(j) * 4; c.beginPath(); c.moveTo(q.x, y0 + r * 0.9); c.bezierCurveTo(q.x - r * 1.6, y0 - r * 0.1, q.x - r * 0.7, y0 - r * 1.3, q.x, y0 - r * 0.4); c.bezierCurveTo(q.x + r * 0.7, y0 - r * 1.3, q.x + r * 1.6, y0 - r * 0.1, q.x, y0 + r * 0.9); c.fill(); }
      else if (v[0] === 'bubble') { c.lineWidth = 1.5; c.beginPath(); c.arc(q.x, q.y - j * 1.5, r * 1.1, 0, 7); c.stroke(); }
      else { c.beginPath(); c.arc(q.x, q.y + Math.sin(j) * 3, r, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1; const b = at(k); c.fillStyle = '#fff'; c.strokeStyle = '#8fc4e4'; c.lineWidth = 2.5; c.beginPath(); c.arc(b.x, b.y, 9, 0, 7); c.fill(); c.stroke();
  }

  /* ---------- 기록 · 통계 ---------- */
  let recTab = 'stat';
  const fmtTime = (sec) => { const m = Math.floor(sec / 60), h = Math.floor(m / 60); return h ? h + '시간 ' + (m % 60) + '분' : m + '분 ' + (sec % 60) + '초'; };
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '-');
  function buildRecords() {
    const p = SB.profile, st = p.st, body = $('#recBody');
    $$('#rTabs .tab').forEach((b) => b.classList.toggle('sel', b.dataset.t === recTab));
    if (recTab === 'badge') {
      const got = SB.BADGES.filter((b) => p.badges[b.id]).length;
      body.innerHTML = '<h3>모은 업적 ' + got + ' / ' + SB.BADGES.length + '</h3><div class="bgrid">' + SB.BADGES.map((b) => {
        const cur = SB.badgeCur(b), on = !!p.badges[b.id];
        return '<div class="bdg' + (on ? '' : ' off') + '"><div class="ic">' + b.icon + '</div><div class="bt">' + b.name + '<small>' + b.desc + '</small><div class="bar"><i style="width:' + (100 * cur / b.max) + '%"></i></div></div><div class="rwd">' + (on ? '✔' : cur + '/' + b.max) + '<br>🪙' + b.coins + '</div></div>';
      }).join('') + '</div>'; return;
    }
    if (recTab === 'col') {
      const cl = SB.collection(), tot = cl.reduce((a, c) => a + c.have, 0), all = cl.reduce((a, c) => a + c.total, 0);
      body.innerHTML = '<h3>수집 도감 ' + tot + ' / ' + all + '</h3><div class="cols">' + cl.map((c) => '<div class="colr' + (c.done ? ' ok' : '') + '"><div class="ic">' + c.icon + '</div><div class="ct">' + c.name + ' <small>' + c.have + ' / ' + c.total + '</small><div class="bar"><i style="width:' + (100 * c.have / c.total) + '%"></i></div></div><div class="cb">' + (c.claimed ? '✔ 받았어요' : c.done ? '<button class="btn b-yellow small" data-col="' + c.id + '">🪙 ' + c.bonus + ' 받기</button>' : '완성 보너스<br><b>🪙 ' + c.bonus + '</b>') + '</div></div>').join('') + '</div><p class="hint">한 종류를 모두 모으면 보너스 코인을 받아요. 레벨 선물도 도감에 들어가요!</p>';
      body.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { const r = SB.claimCol(b.dataset.col); if (r) { audio.play('levelup'); toast('📚 ' + r.name + ' 도감 완성! 🪙+' + r.bonus); buildRecords(); } }));
      return;
    }
    const cleared = Object.keys(p.stages).filter((k) => p.stages[k] > 0).length, stars = Object.keys(p.stages).reduce((a, k) => a + p.stages[k], 0);
    let wb = ''; for (let w = 0; w < 10; w++) { let c = 0; for (let i = 1; i <= 10; i++) if ((p.stages[w * 10 + i] || 0) > 0) c++; wb += '<div class="wb">' + (w + 1) + '월드<i><u style="width:' + c * 10 + '%"></u></i>' + c + '/10</div>'; }
    const R = (a, b) => '<div class="rw"><span>' + a + '</span><b>' + b + '</b></div>';
    body.innerHTML = '<div class="kpis"><div class="kpi"><b>' + st.games + '</b><span>총 게임</span></div><div class="kpi"><b>' + st.wins + '</b><span>승리</span></div><div class="kpi"><b>' + st.losses + '</b><span>패배</span></div><div class="kpi"><b>' + pct(st.wins, st.wins + st.losses) + '</b><span>승률</span></div></div>' +
      '<h3>스토리 진행 · ' + cleared + ' / ' + SB.NSTAGES + ' 스테이지 · ★ ' + stars + ' / ' + SB.NSTAGES * 3 + '</h3><div class="wbars">' + wb + '</div>' +
      '<h3>구출한 친구 · ' + SB.storyRescued() + ' / 10</h3><div class="rows">' + R(SB.FRIENDS.map((f, i) => (SB.storyState().resc[i + 1] ? emoOf(f.id) : '🧊')).join(' '), SB.storyState().end ? '🦸 스토리 완결' : '') + '</div>' +
      '<h3>나의 기록</h3><div class="rows">' + R('🔥 최고 연승', st.bestStreak + '연승') + R('지금 연승', st.streak + '연승') + R('⏱ 가장 빠른 승리', st.fastest ? st.fastest + '초' : '-') + R('🎯 한 판 최다 명중', st.bestHits + '번') + R('📈 최고 명중률', st.bestAcc ? st.bestAcc + '%' : '-') + R('🛡️ 안 맞고 이긴 판', st.flawless + '판') + '</div>' +
      '<h3>통계</h3><div class="rows">' + R('❄️ 던진 눈덩이', st.throws + '개') + R('🎯 맞춘 눈덩이', st.hits + '개') + R('명중률', pct(st.hits, st.throws)) + R('💥 세게 던진 수', st.strong + '번') + R('😵 맞은 횟수', st.hurt + '번') + R('🧺 주운 눈덩이', st.picked + '개') + R('⛏️ 장인 맞춘 횟수', st.makerHits + '번') + R('⭐ 쓰러뜨린 친구', st.kos + '명') + R('⏰ 총 플레이 시간', fmtTime(st.time)) + R('🪙 모은 코인', st.coinsEarned) + '</div>' +
      '<h3>모드별</h3><div class="rows">' + R('📖 스토리', st.advWins + ' 승 / ' + st.advPlays + ' 판') + R('1 : 1', st.vs[1].w + ' 승 / ' + st.vs[1].g + ' 판') + R('2 : 2', st.vs[2].w + ' 승 / ' + st.vs[2].g + ' 판') + R('3 : 3', st.vs[3].w + ' 승 / ' + st.vs[3].g + ' 판') + R('🤝 친구와 대결', st.pvp + '판') + R('👫 친구와 같은 편', st.coop + '판') + '</div>';
  }
  $$('#rTabs .tab').forEach((b) => b.addEventListener('click', () => { audio.play('click'); recTab = b.dataset.t; buildRecords(); }));

  /* ---------- 레벨 카드 · 레벨 길 ---------- */
  function thumbEl(it, cls) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 96; cv.className = cls || '';
    if (drawThumb(cv, it)) return cv;
    const e = document.createElement('div'); e.className = 'emo ' + (cls || ''); e.textContent = it.icon || '🎁'; return e;
  }
  function buildLevel(keep) {
    const p = SB.profile, lv = p.level, rk = SB.rank(lv), maxed = lv >= SB.MAXLV, nd = SB.xpNeed(lv), frac = maxed ? 1 : Math.min(1, p.xp / nd), st = p.st;
    const C = 2 * Math.PI * 47, av = avatarUrl(), tt = titleName(), pk = SB.perks(lv), card = $('#lvCard');
    const gift = SB.SHOP.items.filter((i) => i.ex && i.lv > lv).sort((a, b) => a.lv - b.lv)[0], sb = SB.streakPct((st.streak || 0) + 1);
    card.innerHTML = '<div class="lvhd"><svg class="ring" viewBox="0 0 120 120"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + rk.c1 + '"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs><circle cx="60" cy="60" r="47" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="9"/><circle id="rgp" cx="60" cy="60" r="47" fill="none" stroke="url(#rg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 ' + C.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>' +
      '<div class="avc">' + (av ? '<img src="' + av + '" alt="">' : '<span>' + rk.icon + '</span>') + '</div><div class="rbadge" style="background:linear-gradient(135deg,' + rk.c1 + ',' + rk.c2 + ')">' + rk.icon + '</div></div>' +
      '<div class="lvbd"><div class="biglv">Lv.<b>' + lv + '</b></div><div class="rkn" style="color:' + rk.c2 + '">' + rk.name + '</div>' +
      (tt ? '<div class="ttl">' + tt.icon + ' ' + tt.name + '</div>' : '<div class="ttl off">칭호 없음 (상점 🏷️)</div>') +
      '<div class="xpl"><div class="xpbar"><i style="width:' + frac * 100 + '%"></i></div><span>' + (maxed ? 'MAX' : p.xp + ' / ' + nd + ' XP') + '</span></div>' +
      '<div class="chips"><span>🔥 ' + (st.streak || 0) + '연승</span><span>🏆 ' + st.wins + '승</span><span>🎮 ' + st.games + '판</span></div>' +
      '<div class="pk">체력 +' + pk.hp + ' · 이동 +' + Math.round((pk.speed - 1) * 100) + '% · 던지기 +' + Math.round((1 - pk.cd) * 100) + '%<br>눈덩이 +' + pk.carry + ' · 장인 +' + Math.round((1 - pk.maker) * 100) + '%' + (sb ? ' · <b>다음 승리 +' + sb + '%</b>' : '') + '</div>' +
      '<div class="nx">' + (rk.next ? '다음 계급 <b>' + rk.next.icon + ' ' + rk.next.name + '</b> · Lv.' + rk.next.lv + ' (' + (rk.next.lv - lv) + '레벨 남음)' : '🏆 최고 계급이에요!') + '</div>' +
      (gift ? '<div class="gf"><span id="gfSlot"></span><span>다음 특별 선물<br><b>' + gift.name + '</b> · Lv.' + gift.lv + '</span></div>' : '') + '</div>';
    if (gift) $('#gfSlot').appendChild(thumbEl(gift, 'gfc'));
    requestAnimationFrame(() => requestAnimationFrame(() => { const r = $('#rgp'); if (r) r.setAttribute('stroke-dasharray', (C * frac).toFixed(1) + ' ' + C.toFixed(1)); }));
    /* 레벨 길 */
    const list = $('#lvList'), top = keep ? list.scrollTop : 0; list.innerHTML = '';
    const starts = {}; SB.RANKS.forEach((r) => { starts[r[0]] = r; });
    const head = (r) => { const h = document.createElement('div'); h.className = 'rkh'; h.style.background = 'linear-gradient(90deg,' + r[3] + ',' + r[4] + ')'; h.innerHTML = r[2] + ' ' + r[1] + ' <small>Lv.' + r[0] + '~</small>'; list.appendChild(h); };
    head(SB.RANKS[0]);
    for (let l = 2; l <= SB.MAXLV; l++) {
      if (starts[l]) head(starts[l]);
      const rw = SB.lvReward(l), got = !!p.lvc[l], ready = !got && l <= lv, row = document.createElement('div');
      row.className = 'lr' + (rw.big ? ' big' : '') + (got ? ' done' : ready ? ' ready' : l > lv ? ' lock' : '') + (l === lv ? ' now' : '');
      row.innerHTML = '<div class="nd">' + l + '</div><div class="rwd"><span class="co">🪙 ' + rw.coins + '</span></div><div class="ac"></div>';
      const box = row.querySelector('.rwd');
      rw.items.forEach((it) => { const g = document.createElement('span'); g.className = 'gi'; g.appendChild(thumbEl(it, 'gt')); const n = document.createElement('i'); n.textContent = it.name; g.appendChild(n); box.appendChild(g); });
      const ac = row.querySelector('.ac');
      if (ready) { const b = document.createElement('button'); b.className = 'btn b-yellow small'; b.textContent = '받기'; b.onclick = () => { const r = SB.claimLv(l); if (r) { audio.play('levelup'); toast('🎁 Lv.' + l + ' 선물! 🪙+' + r.coins + (r.items.length ? ' · ' + r.items.map((i) => i.name).join(', ') : '')); refreshTitle(); buildLevel(true); } }; ac.appendChild(b); }
      else ac.textContent = got ? '✔' : '🔒';
      if (l === lv) row.insertAdjacentHTML('afterbegin', '<em class="here">지금 여기!</em>');
      list.appendChild(row);
    }
    const n = SB.lvPending(), all = $('#lvAll'); all.textContent = n ? '🎁 모두 받기 (' + n + ')' : '받을 선물 없음'; all.disabled = !n;
    all.onclick = () => { const r = SB.claimAllLv(); audio.play('levelup'); toast('🎁 선물 ' + n + '개! 🪙+' + r.coins + (r.items.length ? ' · ' + r.items.map((i) => i.name).join(', ') : '')); refreshTitle(); buildLevel(true); };
    if (keep) list.scrollTop = top; else { const el = list.querySelector('.lr.now') || list.firstChild; list.scrollTop = Math.max(0, el.offsetTop - list.clientHeight / 2 + el.offsetHeight / 2); }
  }

  /* ---------- 데일리 미션 ---------- */
  function buildDaily() {
    const d = SB.dailyEnsure(), a = SB.attState(), body = $('#dailyBody');
    const ms = d.m.map((m, i) => {
      const ready = m.got >= m.need && !m.cl;
      return '<div class="mis' + (m.cl ? ' done' : '') + '"><div class="ic">' + m.icon + '</div><div class="mt">' + m.txt + '<div class="bar"><i style="width:' + (100 * m.got / m.need) + '%"></i></div><small>' + m.got + ' / ' + m.need + ' · 🪙 ' + m.c + ' + ' + m.x + 'XP</small></div>' +
        (m.cl ? '<span class="rwd">✔ 받았어요</span>' : '<button class="btn ' + (ready ? 'b-mint' : 'b-gray') + ' small" data-m="' + i + '"' + (ready ? '' : ' disabled') + '>' + (ready ? '받기!' : '진행 중') + '</button>') + '</div>';
    }).join('');
    const bonus = '<div class="mis' + (d.bonus ? ' done' : '') + '"><div class="ic">🎁</div><div class="mt">3개 모두 완료하면 보너스!<small>🪙 ' + SB.BONUS + '</small></div>' + (d.bonus ? '<span class="rwd">✔ 받았어요</span>' : '<button class="btn ' + (SB.bonusReady() ? 'b-pink' : 'b-gray') + ' small" data-b="1"' + (SB.bonusReady() ? '' : ' disabled') + '>' + (SB.bonusReady() ? '받기!' : '아직이에요') + '</button>') + '</div>';
    let att = '<div class="att">'; for (let i = 1; i <= 7; i++) att += '<div class="at' + (i <= a.got ? ' got' : '') + (i === a.day && a.can ? ' today' : '') + '">' + i + '일<b>🪙' + SB.ATT[i - 1] + '</b>' + (i <= a.got ? '✔' : '&nbsp;') + '</div>'; att += '</div>';
    const h = Math.floor(SB.msToMidnight() / 36e5), mi = Math.floor((SB.msToMidnight() % 36e5) / 6e4);
    body.innerHTML = '<h3>오늘의 미션</h3>' + ms + bonus + '<h3>출석 도장 · ' + a.streak + '일 연속</h3>' + att +
      '<div style="text-align:center"><button class="btn ' + (a.can ? 'b-yellow' : 'b-gray') + ' small" data-a="1"' + (a.can ? '' : ' disabled') + '>' + (a.can ? '오늘 출석하기!' : '오늘 출석 완료 ✔') + '</button></div>' +
      '<div class="dnote">새 미션까지 ' + h + '시간 ' + mi + '분</div>';
    body.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { const r = SB.claimMission(+b.dataset.m); if (r) { audio.play('levelup'); toast('🪙 +' + r.coins + '  ·  ' + r.xp + ' XP'); buildDaily(); } }));
    body.querySelectorAll('[data-b]').forEach((b) => b.addEventListener('click', () => { const r = SB.claimBonus(); if (r) { audio.play('levelup'); toast('🎁 보너스 🪙 +' + r.coins); buildDaily(); } }));
    body.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { const r = SB.claimAtt(); if (r) { audio.play('levelup'); toast('📅 ' + r.day + '일째 출석! 🪙 +' + r.coins); buildDaily(); } }));
  }

  /* ---------- 게임 시작 ---------- */
  const hintKeys = '이동 WASD · 마우스를 꾹 눌렀다 떼면 던지기 (오래 누를수록 세게!) · 우리 장인 옆에서 눈덩이 줍기 · E 눈벽';
  const hintTouch = '왼쪽 스틱: 이동 · 오른쪽 스틱을 밀고 있다 떼면 던지기 (오래 밀수록 세게!) · 장인 옆에서 눈덩이 줍기';
  function startAdventure(n) {
    if (screen === 'story' || scn) return;                      /* 연타해도 장면이 겹치지 않게 */
    audio.unlock(); audio.play('click');
    const run = () => { hideAll(); lastCfg = { mode: 'adventure', stage: n, diff: SB.profile.advDiff || 'mid', hint: n <= 3 ? (touchMode ? hintTouch : hintKeys) : '' }; G.start(lastCfg); };
    const scenes = SB.storyBefore(n);
    if (scenes.length) playScenes(scenes, run); else run();
  }
  const vsOpts = () => { const p = SB.profile; return (p.free = Object.assign({ size: 1, opp: 'ai', diff: 'mid', free: 0 }, p.free || {})); };
  function fixVsOpts() {
    const o = vsOpts(); if (o.opp === 'coop' && o.size < 2) o.size = 2;
    const keys1 = '1P: WASD · F 꾹 눌렀다 떼서 던지기 · G 눈벽', keys2 = '2P: 방향키 · . (마침표) 던지기 · / 눈벽';
    $('#vsTip').innerHTML = (o.opp === 'ai' ? '마우스/터치로 조작해요. 같은 편 AI 친구와 눈덩이 장인이 함께 싸워요.' : keys1 + '<br>' + keys2 + (touchMode ? '<br>태블릿: 왼쪽 = 1P · 오른쪽 = 2P' : '')) + (o.size > 1 ? '<br>팀이 클수록 눈덩이 장인이 더 빨리 만들어요!' : '');
    $$('[data-opt=diff]').forEach((b) => { b.style.opacity = o.opp === 'friend' ? 0.4 : 1; });
  }
  function startVersus() {
    audio.unlock(); audio.play('click'); hideAll(); fixVsOpts();
    const o = vsOpts();
    lastCfg = { mode: 'versus', size: o.size, opp: o.opp, diff: o.diff, free: !!o.free, hint: o.opp === 'ai' ? (touchMode ? hintTouch : hintKeys) : (touchMode ? '왼쪽 = 1P   오른쪽 = 2P' : '1P: WASD · F    2P: 방향키 · .') };
    G.start(lastCfg);
  }
  $('#vsStart').addEventListener('click', startVersus);
  bindOpts('#scr-versus', (k) => vsOpts()[k], (k, v) => { vsOpts()[k] = v; SB.saveProfile(); }, () => { fixVsOpts(); repaint('#scr-versus'); });
  bindOpts('#scr-stages', () => SB.profile.advDiff || 'mid', (k, v) => { SB.profile.advDiff = v; SB.saveProfile(); });

  /* ---------- 결과 ---------- */
  function showResult(res) {
    const p = SB.profile; let xp, title, starsHtml = '', stars = 0;
    if (res.mode === 'adventure') {
      if (res.win) {
        const ratio = res.hpLeft / res.maxHp; stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
        xp = 40 + res.stage * 6 + res.hpLeft * 6 + res.hits * 2; title = SB.stageLabel(res.stage) + ' 클리어!';
        res.first = !(p.stages[res.stage] > 0);
        if (stars > (p.stages[res.stage] || 0)) p.stages[res.stage] = stars;
      } else { xp = 10 + res.hits * 2; title = '아쉬워요… 다시 도전!'; }
      starsHtml = res.win ? '★'.repeat(stars) + '<span class="off">' + '★'.repeat(3 - stars) + '</span>' : '';
    } else {
      const c = res.cfg || {}, big = (c.size || 1);
      xp = 18 + res.hits * 2 + (res.winner === 0 || (c.opp === 'friend' && res.winner >= 0) ? 14 : 0) + big * 4;
      title = res.winner < 0 ? '무승부!' : c.opp === 'friend' ? (res.winner === 0 ? '1P 승리! 🎉' : '2P 승리! 🎉') : res.winner === 0 ? '우리 팀 승리! 🎉' : '아쉬워요… 다시 도전!';
      starsHtml = '<span style="color:#2f9be8">' + res.rounds[0] + '</span> : <span style="color:#e0527a">' + res.rounds[1] + '</span>';
    }
    res.stars = stars;
    const rec = SB.recordGame(res); xp = Math.round(xp * (1 + rec.xpPct / 100)); const info = SB.addXp(xp);
    let coins = rec.coins;
    const nb = rec.badges.concat(SB.checkBadges()); nb.forEach((b) => { coins += b.coins; });
    $('#rTitle').textContent = title; $('#rStars').innerHTML = starsHtml;
    $('#rXp').textContent = '+' + xp + ' XP' + (rec.xpPct ? ' 🔥+' + rec.xpPct + '%' : ''); $('#rLv').textContent = 'Lv.' + info.from.level;
    const pctb = (lv, x) => (lv >= SB.MAXLV ? 100 : (x / SB.xpNeed(lv)) * 100);
    const bar = $('#rBar'); bar.style.transition = 'none'; bar.style.width = pctb(info.from.level, info.from.xp) + '%';
    void bar.offsetWidth; bar.style.transition = '';
    setTimeout(() => {
      if (info.ups.length) {
        bar.style.width = '100%';
        setTimeout(() => { $('#rLv').textContent = 'Lv.' + info.to.level; bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = pctb(info.to.level, info.to.xp) + '%'; }, 850);
      } else bar.style.width = pctb(info.to.level, info.to.xp) + '%';
    }, 250);
    const shown = info.unlocks.slice(0, 3).join(', ') + (info.unlocks.length > 3 ? ' 외 ' + (info.unlocks.length - 3) + '개' : '');
    $('#rUp').innerHTML = info.ups.length ? '<span class="lvup">🎉 레벨 업! Lv.' + info.to.level + '</span>' + (info.unlocks.length ? '<span class="un">상점에 새로 열렸어요: ' + shown + '</span>' : '') : '';
    $('#rCoin').textContent = '🪙 +' + coins;
    const lines = [];
    if (rec.streakBonus > 0) lines.push('🔥 ' + rec.streak + '연승! 코인 +' + rec.streakBonus + ' · XP +' + rec.xpPct + '%');
    if (rec.firstBonus > 0) lines.push((res.stage % 10 === 0 ? '👑 보스 첫 클리어! ' : '🆕 첫 클리어 ') + '보너스 🪙+' + rec.firstBonus);
    if (rec.dayBonus > 0) lines.push('☀️ 오늘의 첫 승리 🪙+' + rec.dayBonus);
    rec.done.forEach((t) => lines.push('✅ 미션 완료! ' + t));
    nb.forEach((b) => lines.push(b.icon + ' 새 업적: ' + b.name + ' (🪙+' + b.coins + ')'));
    if (res.rescue) lines.unshift('🤝 새 친구 ' + res.rescue.name + ' 구출! 상점 "친구"에서 고를 수 있어요');
    if (res.hero) lines.push('🦸 스토리 완결! 칭호 "눈 속의 영웅" 획득');
    const pend = SB.lvPending();
    if (pend > 0 && info.ups.length) lines.push('🎁 레벨 길에 받을 선물이 ' + pend + '개 있어요!');
    $('#rMore').innerHTML = lines.join('<br>');
    if (info.ups.length) setTimeout(() => audio.play('levelup'), 600);
    const hasNext = res.mode === 'adventure' && res.win && res.stage < SB.NSTAGES;
    $('#rNext').classList.toggle('hidden', !hasNext);
    $('#rNext').onclick = () => startAdventure(res.stage + 1);
    const vs = res.mode === 'versus';
    $('#rRetry').textContent = vs ? '▶ 계속하기' : '다시'; $('#rMenu').textContent = vs ? '메뉴로' : '메뉴';
    $('#rRetry').onclick = () => { audio.play('click'); hideAll(); if (vs) G.nextRound(); else G.start(lastCfg); };
    $('#rMenu').onclick = () => go(res.mode === 'adventure' ? 'stages' : 'versus');
    SCREENS.forEach((s) => $('#scr-' + s).classList.toggle('hidden', s !== 'result')); screen = 'result';
  }
  G.onEnd = (res) => {
    if (res.mode === 'adventure' && res.win) {
      const a = SB.storyAfter(res.stage);
      if (a.scenes.length) { res.rescue = a.friend; res.hero = a.scenes.some((x) => x.ending); playScenes(a.scenes, () => showResult(res)); return; }
    }
    showResult(res);
  };


  /* ---------- 스토리 장면: 만화 페이지 (한 페이지에 4컷·6컷이 한꺼번에) ---------- */
  let scn = null;
  function playScenes(list, done) {
    let i = 0;
    const skipAll = () => { while (i < list.length) { const s = list[i++]; if (s.mark) s.mark(); } };
    const next = () => { if (i >= list.length) { done(); return; } runScene(list[i++], next, skipAll, i >= list.length); };
    next();
  }
  function runScene(sc, after, skipAll, last) {
    const nb = $('#sNext');
    SB.comic.build(sc, $('#sPage'), $('#sTab'), $('#sBg'));
    $('#sScroll').scrollTop = 0;
    nb.textContent = last ? (sc.rescue || sc.ending ? '계속 ▶' : '게임 시작 ▶') : '다음 페이지 ▶';
    let over = false;
    const finish = () => { if (over) return; over = true; scn = null; if (sc.mark) sc.mark(); after(); };
    scn = { adv: () => { if (nb.disabled) return; audio.play('click'); finish(); }, finish };
    nb.disabled = true; setTimeout(() => { nb.disabled = false; }, 900);          /* 연타로 페이지를 놓치지 않게 */
    nb.onclick = (e) => { e.stopPropagation(); scn && scn.adv(); };
    $('#sSkip').onclick = (e) => { e.stopPropagation(); audio.play('click'); skipAll(); finish(); };
    SCREENS.forEach((n) => $('#scr-' + n).classList.toggle('hidden', n !== 'story')); screen = 'story';
    SB.comic.fit($('#sPage'));
  }

  /* ---------- 일시정지 ---------- */
  const playing = () => G.mode !== 'demo' && (G.state === 'countdown' || G.state === 'play' || G.state === 'roundEnd');
  function pause(on) {
    if (on && !playing()) return;
    G.paused = on; $('#scr-pause').classList.toggle('hidden', !on);
    if (on) audio.suspend(); else audio.resume();
  }
  $('#btnPause').addEventListener('click', () => { audio.play('click'); pause(true); });
  $('#pResume').addEventListener('click', () => { audio.play('click'); pause(false); });
  $('#pRetry').addEventListener('click', () => { pause(false); audio.play('click'); G.start(lastCfg); });
  $('#pMenu').addEventListener('click', () => { pause(false); go(G.mode === 'adventure' ? 'stages' : 'versus'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
  window.addEventListener('blur', () => { if (playing() && !G.paused) pause(true); });

  /* ---------- 소리 / 전체화면 ---------- */
  function applySound() { audio.setMuted(!SB.profile.sound); $('#btnSound').textContent = SB.profile.sound ? '🔊' : '🔇'; }
  $('#btnSound').addEventListener('click', () => { SB.profile.sound = !SB.profile.sound; SB.saveProfile(); audio.unlock(); applySound(); audio.play('click'); });
  const de = document.documentElement;
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
    $('#btnFull').classList.remove('hidden');
    $('#btnFull').addEventListener('click', () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      try { if (fsEl) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (de.requestFullscreen || de.webkitRequestFullscreen).call(de); } catch (e) { /* 무시 */ }
    });
  }

  /* ---------- 입력 ---------- */
  const keys = {}, mouse = { x: 0, y: 0, down: false, right: false, until: 0 }, touchAim = { mx: 0, my: 0, down: false };
  const touch = [{ mx: 0, my: 0, throw: false, wall: false }, { mx: 0, my: 0, throw: false, wall: false }];
  const GAMEKEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Period'];
  window.addEventListener('keydown', (e) => {
    audio.unlock();
    if (screen === 'story' && scn && (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight')) { e.preventDefault(); scn.adv(); return; }
    if (playing() && GAMEKEYS.includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (playing()) pause(!G.paused); }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const c in keys) keys[c] = false; });

  function toLogical(e) {
    const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * (r.height / r.width) * W;
    return SB.r3d && SB.r3d.ok ? SB.r3d.toGround(x, y) : { x, y };   /* 3D에서는 화면 위치를 바닥 위의 지점으로 바꾼다 */
  }
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; mouse.until = performance.now() + 2500; } });
  cv.addEventListener('pointerdown', (e) => {
    audio.unlock();
    if (e.pointerType === 'mouse') {
      const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; mouse.until = performance.now() + 2500;
      if (e.button === 2) mouse.right = true; else mouse.down = true;
    } else {
      touchMode = true;
    }
  });
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') { if (e.button === 2) mouse.right = false; else mouse.down = false; } });
  window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { if (!touchMode) { touchMode = true; fit(); } tryLock(); } }, true);

  function bindStick(el, tgt, onChange) {
    const knob = el.firstElementChild; let pid = null;
    const upd = (e) => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width * 0.27;   /* 손잡이가 바닥 원 밖으로 안 나가게 */
      let dx = e.clientX - cx, dy = e.clientY - cy; if (rot) { const t = dx; dx = dy; dy = -t; }   /* 화면을 돌려 놓았으면 좌표도 돌린다 */
      const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      tgt.mx = dx / max; tgt.my = dy / max; tgt.down = true;
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      if (onChange) onChange();
    };
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; tgt.mx = tgt.my = 0; tgt.down = false; knob.style.transform = ''; if (onChange) onChange(); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; try { el.setPointerCapture(pid); } catch (er) { /* 무시 */ } audio.unlock(); upd(e); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === pid) upd(e); });
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }
  function bindBtn(el, slot, key) {
    let pid = null;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; try { el.setPointerCapture(pid); } catch (er) { /* 무시 */ } touch[slot][key] = true; el.classList.add('on'); audio.unlock(); });
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; touch[slot][key] = false; el.classList.remove('on'); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }
  bindStick($('#st0'), touch[0]); bindStick($('#st1'), touch[1]);
  bindStick($('#sa0'), touchAim, () => $('#sa0').classList.toggle('fire', touchAim.down && Math.hypot(touchAim.mx, touchAim.my) > 0.28));
  bindBtn($('#th0'), 0, 'throw'); bindBtn($('#wl0'), 0, 'wall'); bindBtn($('#th1'), 1, 'throw'); bindBtn($('#wl1'), 1, 'wall');
  ['#st0', '#st1', '#sa0', '#tb0', '#tb1'].forEach((s) => $(s).addEventListener('contextmenu', (e) => e.preventDefault()));

  function readInputs() {
    const i0 = G.inputs[0], i1 = G.inputs[1], t0 = touch[0], t1 = touch[1], now = performance.now();
    if (G.twoHumans) {
      i0.mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); i0.my = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
      i0.throw = !!keys.KeyF; i0.wall = !!keys.KeyG;
      i1.mx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); i1.my = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
      i1.throw = !!keys.Period; i1.wall = !!keys.Slash;
      if (Math.hypot(t0.mx, t0.my) > 0.1) { i0.mx = t0.mx; i0.my = t0.my; }
      if (Math.hypot(t1.mx, t1.my) > 0.1) { i1.mx = t1.mx; i1.my = t1.my; }
      i0.throw = i0.throw || t0.throw; i0.wall = i0.wall || t0.wall; i1.throw = i1.throw || t1.throw; i1.wall = i1.wall || t1.wall;
      i0.hold = i0.throw; i1.hold = i1.throw; i0.cancel = i1.cancel = false;
      i0.aim = i1.aim = null; i0.sa = i1.sa = null;
    } else {
      i0.mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      i0.my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      i0.throw = !!(keys.Space || mouse.down);
      i0.wall = !!(keys.KeyE || keys.ShiftLeft || keys.ShiftRight || keys.KeyG || mouse.right);
      if (Math.hypot(t0.mx, t0.my) > 0.1) { i0.mx = t0.mx; i0.my = t0.my; }
      i0.throw = i0.throw || t0.throw; i0.wall = i0.wall || t0.wall;
      const am = Math.hypot(touchAim.mx, touchAim.my);
      i0.hold = i0.throw || (touchAim.down && am > 0.28); i0.cancel = touchAim.down && am <= 0.28;
      i0.sa = am > 0.28 ? { x: touchAim.mx / am, y: touchAim.my / am } : null;
      i0.aim = !i0.sa && now < mouse.until ? { x: mouse.x, y: mouse.y } : null;
      i1.mx = i1.my = 0; i1.throw = i1.wall = i1.hold = false; i1.aim = null;
    }
  }

  /* 게임 중에만 터치 컨트롤/일시정지 버튼 표시 */
  let chromeKey = '';
  function syncChrome() {
    const pl = playing() && !(screen === 'result'), key = (pl ? 1 : 0) + G.mode + G.twoHumans + touchMode;
    if (key === chromeKey) return; chromeKey = key;
    $('#btnPause').classList.toggle('hidden', !pl);
    const t = $('#touch'); t.classList.toggle('hidden', !(pl && touchMode));
    t.classList.toggle('vs', G.twoHumans); t.classList.toggle('adv', !G.twoHumans);
  }

  /* ---------- 메인 루프 ---------- */
  let last = 0, acc = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    let dt = (ts - last) / 1000; last = ts; if (dt > 0.25) dt = 0.25;
    syncChrome(); readInputs();
    acc += dt; let n = 0;
    while (acc >= 1 / 60 && n < 8) { G.update(1 / 60); acc -= 1 / 60; n++; }
    if (n >= 8) acc = 0;
    if (screen === 'shop') drawPreview(ts / 1000);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    G.draw(ctx, ts / 1000);
  }

  /* ---------- 부팅 ---------- */
  try { if (SB.r3d) SB.r3d.init($('#gl')); } catch (e) { /* 무시: 2D로 실행 */ }
  $('#gl').style.display = SB.r3d && SB.r3d.ok ? 'block' : 'none';
  fit(); applySound(); G.startDemo(); go('title');
  audio.setMuted(!SB.profile.sound);
  requestAnimationFrame(frame);
  window.__SB = SB;

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* 무시 */ }); });
  }
})();
