/* 퐁퐁 눈싸움 — comic: 스토리 만화 페이지를 그린다.
   한 장면 = 한 페이지(4컷 또는 6컷). 모든 컷이 한꺼번에 보이고, 컷은 사선·큰 컷·가로로 긴 컷처럼 모양이 제각각이다.
   컷 안에는 배경(풍경·속도선·하프톤) + 인물(표정·포즈) + 말풍선(보통·외침·생각·속삭임) + 의성어 + 감정 표시가 들어간다. */
(function () {
  'use strict';
  const SB = window.SB, INK = '#1c2b3a', NS = 'http://www.w3.org/2000/svg';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const svg = (inner, vb, cls, pa) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb || '0 0 100 100'); if (cls) s.setAttribute('class', cls); if (pa) s.setAttribute('preserveAspectRatio', pa); s.innerHTML = inner; return s; };
  const have3d = () => SB.r3d && SB.r3d.ok;

  /* ---------- 컷 배치: 페이지 전체를 100×100 으로 보고 컷의 꼭짓점을 적는다 ---------- */
  const LAY = {
    '4a': [[1, 1, 60, 1, 57, 49, 1, 49], [61.2, 1, 99, 1, 99, 49, 58.2, 49], [1, 51, 41, 51, 41, 99, 1, 99], [42.2, 51, 99, 51, 99, 99, 42.2, 99]],
    '4b': [[1, 1, 99, 1, 99, 40, 1, 40], [1, 42, 36, 42, 33, 99, 1, 99], [37.2, 42, 68, 42, 65, 99, 34.2, 99], [69.2, 42, 99, 42, 99, 99, 66.2, 99]],
    '4c': [[1, 1, 48, 1, 44, 99, 1, 99], [49.2, 1, 99, 1, 99, 32, 47.9, 32], [47.85, 34, 99, 34, 99, 65, 46.6, 65], [46.5, 67, 99, 67, 99, 99, 45.2, 99]],
    '4d': [[1, 1, 27, 1, 22, 99, 1, 99], [28.2, 1, 52, 1, 47, 99, 23.2, 99], [53.2, 1, 76, 1, 71, 99, 48.2, 99], [77.2, 1, 99, 1, 99, 99, 72.2, 99]],
    '6a': [[1, 1, 41, 1, 38, 48, 1, 48], [42.2, 1, 71, 1, 68, 48, 39.2, 48], [72.2, 1, 99, 1, 99, 48, 69.2, 48], [1, 50, 28, 50, 25, 99, 1, 99], [29.2, 50, 70, 50, 67, 99, 26.2, 99], [71.2, 50, 99, 50, 99, 99, 68.2, 99]],
    '6b': [[1, 1, 33, 1, 33, 99, 1, 99], [34.2, 1, 67, 1, 67, 48, 34.2, 48], [68.2, 1, 99, 1, 99, 48, 68.2, 48], [34.2, 50, 56, 50, 56, 99, 34.2, 99], [57.2, 50, 78, 50, 78, 99, 57.2, 99], [79.2, 50, 99, 50, 99, 99, 79.2, 99]],
    '6c': [[1, 1, 58, 1, 55, 31, 1, 31], [59.2, 1, 99, 1, 99, 31, 56.2, 31], [1, 33, 99, 33, 99, 68, 1, 68], [1, 70, 34, 70, 34, 99, 1, 99], [35.2, 70, 67, 70, 67, 99, 35.2, 99], [68.2, 70, 99, 70, 99, 99, 68.2, 99]],
    '6d': [[1, 1, 33, 1, 33, 40, 1, 40], [34.2, 1, 66, 1, 66, 40, 34.2, 40], [67.2, 1, 99, 1, 99, 40, 67.2, 40], [1, 41.2, 62, 41.2, 62, 99, 1, 99], [63.2, 41.2, 99, 41.2, 99, 69, 63.2, 69], [63.2, 70.2, 99, 70.2, 99, 99, 63.2, 99]],
    '6e': [[1, 1, 50, 1, 46, 33, 1, 33], [51.2, 1, 99, 1, 99, 33, 47.2, 33], [1, 34.2, 36, 34.2, 32, 66, 1, 66], [37.2, 34.2, 99, 34.2, 99, 66, 33.2, 66], [1, 67.2, 60, 67.2, 57, 99, 1, 99], [61.2, 67.2, 99, 67.2, 99, 99, 58.2, 99]],
  };

  /* ---------- 인물 초상화: 3D 모델을 배경 없이 그려서 만화 같은 먹선을 두른다 ---------- */
  const mk = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  function cutout(n, spec) {
    const a = mk(n), b = mk(n);
    if (!SB.r3d.thumb(a.getContext('2d'), Object.assign({}, spec, { bg: '#000000' })) || !SB.r3d.thumb(b.getContext('2d'), Object.assign({}, spec, { bg: '#ffffff' }))) return null;
    const da = a.getContext('2d').getImageData(0, 0, n, n), db = b.getContext('2d').getImageData(0, 0, n, n), cv = mk(n), ctx = cv.getContext('2d'), out = ctx.createImageData(n, n);
    for (let i = 0; i < da.data.length; i += 4) {
      const al = Math.min(1, Math.max(0, 1 - (db.data[i] - da.data[i] + db.data[i + 1] - da.data[i + 1] + db.data[i + 2] - da.data[i + 2]) / 765));
      if (al < 0.02) continue;
      out.data[i] = Math.min(255, da.data[i] / al); out.data[i + 1] = Math.min(255, da.data[i + 1] / al); out.data[i + 2] = Math.min(255, da.data[i + 2] / al); out.data[i + 3] = al * 255;
    }
    ctx.putImageData(out, 0, 0);
    /* 먹선: 그림자 실루엣을 사방으로 밀어서 깔고 그 위에 본 그림을 올린다 */
    const t = Math.max(3, Math.round(n / 70)), ink = mk(n), ic = ink.getContext('2d'), res = mk(n), rc = res.getContext('2d');
    ic.drawImage(cv, 0, 0); ic.globalCompositeOperation = 'source-in'; ic.fillStyle = INK; ic.fillRect(0, 0, n, n);
    for (let i = 0; i < 16; i++) { const an = (i / 16) * Math.PI * 2; rc.drawImage(ink, Math.cos(an) * t, Math.sin(an) * t); }
    rc.drawImage(cv, 0, 0);
    return res;
  }
  const urlCache = new Map();
  function portUrl(spec) {
    const k = JSON.stringify(spec); if (urlCache.has(k)) return urlCache.get(k);
    let url = null;
    try { if (have3d()) { const c = cutout(spec.size || 320, spec); if (c) url = c.toDataURL('image/png'); } } catch (e) { url = null; }
    if (urlCache.size > 160) urlCache.delete(urlCache.keys().next().value);
    urlCache.set(k, url); return url;
  }
  const emoOf = (id) => { const it = SB.SHOP.items.find((i) => i.cat === 'char' && i.val === id); return it ? it.icon : '🙂'; };

  /* 인물 이름표 → 3D 모델 설정
       me 주인공 · b/b3 얼음 군단 대장(이번 월드/3월드) · u/u3 정신 차린 대장 · g/g3 졸개 · f/f3 갇혔던 친구 · k 얼음성 왕 · sn 보통 눈사람 */
  function specOf(a, w) {
    const m = /^([a-z]+)(\d*)$/.exec(a.c) || [], code = m[1], n = +m[2] || w || 1, p = SB.profile;
    const yaw = a.yaw !== undefined ? a.yaw : (a.x < 50 ? 0.45 : -0.45);
    const s = { kind: 'fighter', view: a.v || 'full', t: 0, yaw, emo: a.e, pose: a.p, tz: a.tz, tx: a.tx, cy: a.cy, size: a.sz || 320 };
    if (code === 'me') return Object.assign(s, { char: p.char, hat: p.hat, scarf: p.scarf, outfit: p.outfit || 'none', face: p.face || 'none' });
    if (code === 'b') { const bd = SB.BOSSES[n - 1]; return Object.assign(s, { char: bd.char, leg: n, lh: bd.lh, boss: true, scarf: SB.LEG[n - 1].dark }); }
    if (code === 'k') { const bd = SB.BOSSES[9]; return Object.assign(s, { char: bd.char, leg: 10, lh: bd.lh, boss: true, scarf: SB.LEG[9].dark }); }
    if (code === 'u') { const bd = SB.BOSSES[Math.min(n, 10) - 1]; return Object.assign(s, { char: bd.char, hat: 'none', scarf: SB.LEG[n - 1].mid }); }
    if (code === 'g') return Object.assign(s, { char: 'frost', leg: n, lh: a.lh || 'spikes', scarf: SB.LEG[n - 1].mid });
    if (code === 'f') { const fr = SB.FRIENDS[n - 1]; return Object.assign(s, { char: fr.id, hat: 'none', scarf: fr.col || '#f0627a' }); }
    if (code === 'sn') return Object.assign(s, { char: 'snowman', hat: a.hat || 'none', scarf: a.col || '#e8604c' });
    return null;
  }
  function fallbackEmo(a, w) {
    const m = /^([a-z]+)(\d*)$/.exec(a.c) || [], code = m[1], n = +m[2] || w || 1;
    if (code === 'me') return emoOf(SB.profile.char);
    if (code === 'f') return emoOf(SB.FRIENDS[n - 1].id);
    return '🥶';
  }

  /* ---------- 배경 ---------- */
  function skyOf(bg, w) {
    const th = SB.THEMES[(w || 1) - 1] || SB.THEMES[0];
    switch (bg) {
      case 'dusk': return ['#ff9a76', '#ffc79a', '#ffe8c8'];
      case 'night': return ['#0f1a45', '#2b3f86', '#6a82c4'];
      case 'dark': return ['#2c2748', '#4d4a7a', '#8d8bb8'];
      case 'ice': return ['#4fbbe8', '#9fdcf6', '#e2f7ff'];
      case 'warm': return ['#ffd49a', '#ffe9c4', '#fff6e4'];
      case 'candy': return ['#ffb3d6', '#ffd9ec', '#fff0f7'];
      case 'red': return ['#ff7f78', '#ffb3a8', '#ffe0da'];
      case 'blue': return ['#5f7fc8', '#9db4e4', '#d6e2fa'];
      case 'gold': return ['#ffd35a', '#ffe9a0', '#fff6d2'];
      case 'flash': return ['#ffffff', '#ffffff', '#fff6e0'];
      case 'spring': return ['#ffc2d4', '#ffe9c8', '#fffbe8'];
      default: return th.sky;
    }
  }
  /* 풍경 조각 (viewBox 0 0 100 60, 땅은 y≈46) */
  const T = (x, y, s, inner) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + inner + '</g>';
  const pine = (x, y, s, c) => T(x, y, s, '<rect x="-1.2" y="-4" width="2.4" height="5" fill="#8a6038"/><path d="M-8 -3L0 -17L8 -3Z" fill="' + c + '"/><path d="M-7 -10L0 -25L7 -10Z" fill="' + c + '"/><path d="M-5 -18L0 -32L5 -18Z" fill="' + c + '"/><path d="M-2.3 -26.5L0 -32L2.3 -26.5Z" fill="#fff"/><path d="M-3.6 -13.4L0 -17.4L3.6 -13.4L1.6 -14.4L0 -13.2L-1.6 -14.4Z" fill="#fff"/>');
  const house = (x, y, s) => T(x, y, s, '<rect x="-9" y="-10" width="18" height="10" fill="#c98a5a"/><path d="M-11.5 -9L0 -20L11.5 -9Z" fill="#fff" stroke="#bcd4e6" stroke-width=".6"/><rect x="-6.5" y="-7.5" width="5" height="5" fill="#ffe08a"/><rect x="2" y="-8.5" width="4.5" height="8.5" fill="#7a5238"/>');
  const snowman = (x, y, s) => T(x, y, s, '<circle cx="0" cy="-5" r="5.5" fill="#fff" stroke="#c4daea" stroke-width=".6"/><circle cx="0" cy="-13.5" r="4" fill="#fff" stroke="#c4daea" stroke-width=".6"/><path d="M0 -13.5L4 -12.8L0 -12Z" fill="#ff9a3d"/><circle cx="-1.4" cy="-14.6" r=".5" fill="#27384a"/><circle cx="1.4" cy="-14.6" r=".5" fill="#27384a"/>');
  const igloo = (x, y, s) => T(x, y, s, '<path d="M-12 0A12 11 0 0 1 12 0Z" fill="#f4fbff" stroke="#bcd4e6" stroke-width=".7"/><path d="M-3.5 0V-4A3.5 3.5 0 0 1 3.5 -4V0Z" fill="#3a5a78"/><path d="M-9 -4L-5 -4M5 -4L9 -4M-6 -8L6 -8" stroke="#bcd4e6" stroke-width=".5"/>');
  const pond = (x, y, s) => T(x, y, s, '<ellipse cx="0" cy="0" rx="24" ry="6" fill="#a9e1fb" stroke="#e8f8ff" stroke-width="1.2"/><path d="M-14 -1Q-8 -3 -2 -1M4 1Q10 -1 15 1" stroke="#fff" stroke-width=".8" fill="none"/>');
  const tent = (x, y, s, c1, c2) => T(x, y, s, '<rect x="-11" y="-6" width="22" height="6" fill="#d9a56e"/><path d="M-13 -6L-10 -15H10L13 -6Z" fill="' + c1 + '"/><path d="M-6.5 -15L-8.5 -6H-4.5ZM0 -15L-1.5 -6H1.5ZM6.5 -15L4.5 -6H8.5Z" fill="' + c2 + '"/><path d="M-10 -15L0 -22L10 -15Z" fill="' + c1 + '"/>');
  const fort = (x, y, s) => T(x, y, s, '<path d="M-22 0V-12H-18V-14H-14V-12H-10V-14H-6V-12H-2V-14H2V-12H6V-14H10V-12H14V-14H18V-12H22V0Z" fill="#b3c1d2" stroke="#8798ac" stroke-width=".6"/><rect x="-4" y="-8" width="8" height="8" fill="#4a5f78"/>');
  const tower = (x, y, s, c) => T(x, y, s, '<rect x="-5" y="-24" width="10" height="24" fill="' + (c || '#c3cfdc') + '" stroke="#8798ac" stroke-width=".6"/><path d="M-6.5 -24L0 -32L6.5 -24Z" fill="#7aa0d8"/><rect x="-1.4" y="-18" width="2.8" height="4.5" fill="#ffe08a"/>');
  const lolli = (x, y, s, c) => T(x, y, s, '<rect x="-.8" y="-14" width="1.6" height="14" fill="#fff" stroke="#d9c4d0" stroke-width=".3"/><circle cx="0" cy="-17" r="6.5" fill="' + c + '" stroke="#fff" stroke-width=".8"/><path d="M0 -17m-4 0a4 4 0 0 1 8 0a2.5 2.5 0 0 1 -5 0" stroke="#fff" stroke-width="1.2" fill="none"/>');
  const cane = (x, y, s) => T(x, y, s, '<path d="M0 0V-16Q0 -22 5 -22Q10 -22 10 -17" stroke="#ff5d7a" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M0 0V-16Q0 -22 5 -22Q10 -22 10 -17" stroke="#fff" stroke-width="3.2" fill="none" stroke-dasharray="2 3.2"/>');
  const gum = (x, y, s, c) => T(x, y, s, '<path d="M-5 0Q-5 -9 0 -9Q5 -9 5 0Z" fill="' + c + '" stroke="#fff" stroke-width=".6"/>');
  const xtree = (x, y, s) => T(x, y, s, '<rect x="-1.6" y="-4" width="3.2" height="5" fill="#8a5a38"/><path d="M-10 -3L0 -17L10 -3Z" fill="#2f8a5b"/><path d="M-8.5 -11L0 -25L8.5 -11Z" fill="#2f8a5b"/><path d="M-6 -20L0 -33L6 -20Z" fill="#2f8a5b"/><circle cx="-4" cy="-6" r="1.1" fill="#ffd24a"/><circle cx="4" cy="-8" r="1.1" fill="#ff5d5d"/><circle cx="-1" cy="-15" r="1.1" fill="#ff5d5d"/><circle cx="3" cy="-18" r="1.1" fill="#ffd24a"/><circle cx="-1.5" cy="-24" r="1" fill="#ffd24a"/><path d="M0 -36L1.2 -33.4L4 -33.2L1.9 -31.5L2.6 -28.8L0 -30.4L-2.6 -28.8L-1.9 -31.5L-4 -33.2L-1.2 -33.4Z" fill="#ffe66a"/>');
  const mount = (x, y, s, c) => T(x, y, s, '<path d="M-22 0L0 -34L22 0Z" fill="' + c + '"/><path d="M-6.5 -23.5L0 -34L6.5 -23.5L3.5 -25.5L0 -22L-3.5 -25.5Z" fill="#fff"/>');
  const castle = (x, y, s) => T(x, y, s, '<rect x="-13" y="-22" width="26" height="22" fill="#d4e6ff" stroke="#8fb0e0" stroke-width=".7"/><path d="M-15 -22L-13 -26H-9L-8 -24H-4L-3 -26H3L4 -24H8L9 -26H13L15 -22Z" fill="#c2d8fa" stroke="#8fb0e0" stroke-width=".5"/><rect x="-21" y="-30" width="9" height="30" fill="#c2d8fa" stroke="#8fb0e0" stroke-width=".7"/><path d="M-22.5 -30L-16.5 -42L-10.5 -30Z" fill="#6f9ae8"/><rect x="12" y="-30" width="9" height="30" fill="#c2d8fa" stroke="#8fb0e0" stroke-width=".7"/><path d="M10.5 -30L16.5 -42L22.5 -30Z" fill="#6f9ae8"/><rect x="-4" y="-34" width="8" height="12" fill="#c2d8fa" stroke="#8fb0e0" stroke-width=".7"/><path d="M-5.5 -34L0 -46L5.5 -34Z" fill="#6f9ae8"/><path d="M-4.5 0V-9A4.5 4.5 0 0 1 4.5 -9V0Z" fill="#3a5a9a"/><rect x="-1.4" y="-18" width="2.8" height="4" fill="#ffe08a"/><rect x="-18" y="-22" width="2.6" height="4" fill="#ffe08a"/><rect x="15.4" y="-22" width="2.6" height="4" fill="#ffe08a"/>');
  const crystal = (x, y, s, c) => T(x, y, s, '<path d="M0 0L-5 -12L0 -26L5 -12Z" fill="' + c + '" stroke="#fff" stroke-width=".8"/><path d="M0 -26L0 0" stroke="#fff" stroke-width=".5" opacity=".6"/>');
  const STARS = [[8, 6], [22, 14], [35, 5], [47, 17], [58, 7], [70, 15], [83, 5], [93, 13], [15, 22], [64, 24], [90, 24], [40, 26]];
  const stars = (n) => STARS.slice(0, n || 12).map((p, i) => '<path d="M' + p[0] + ' ' + (p[1] - 1.6 - (i % 3) * 0.3) + 'L' + (p[0] + 0.5) + ' ' + (p[1] - 0.5) + 'L' + (p[0] + 1.6) + ' ' + p[1] + 'L' + (p[0] + 0.5) + ' ' + (p[1] + 0.5) + 'L' + p[0] + ' ' + (p[1] + 1.6) + 'L' + (p[0] - 0.5) + ' ' + (p[1] + 0.5) + 'L' + (p[0] - 1.6) + ' ' + p[1] + 'L' + (p[0] - 0.5) + ' ' + (p[1] - 0.5) + 'Z" fill="#fff8c8"/>').join('');
  const aurora = '<path d="M0 6C22 -4 42 16 66 6S100 10 100 12V24C78 26 56 12 32 24S0 22 0 22Z" fill="rgba(110,255,185,.4)"/><path d="M0 14C25 8 45 24 70 14S100 20 100 22V30C80 32 58 22 36 30S0 30 0 30Z" fill="rgba(255,140,220,.28)"/>';

  function sceneSvg(w, bg) {
    const th = SB.THEMES[w - 1] || SB.THEMES[0], tc = th.tree;
    let far = '', near = '', sky = '';
    switch (w) {
      case 1: far = house(20, 44, 0.9) + house(72, 43, 0.8) + pine(90, 44, 0.45, tc) + pine(8, 44, 0.4, tc); near = snowman(46, 50, 0.9) + pine(96, 52, 0.7, tc); break;
      case 2: far = [4, 14, 24, 33, 45, 57, 68, 79, 90].map((x, i) => pine(x, 44 + (i % 2), 0.5 + (i % 3) * 0.1, tc)).join(''); near = pine(7, 53, 1.1, tc) + pine(94, 54, 1.25, tc) + pine(60, 52, 0.7, tc); break;
      case 3: far = igloo(84, 44, 0.9) + pine(12, 44, 0.5, tc); near = pond(46, 51, 1.15); break;
      case 4: far = '<path d="M0 18Q25 26 50 18T100 18" stroke="#8a5a38" stroke-width=".5" fill="none"/>' + [8, 20, 33, 46, 60, 73, 86].map((x, i) => '<path d="M' + x + ' ' + (21 + (i % 2) * 2) + 'l-2 4h4Z" fill="' + ['#ff5d5d', '#ffd24a', '#5db8ff'][i % 3] + '"/>').join('') + tent(18, 46, 1, '#ff6b6b', '#fff') + tent(50, 45, 1.1, '#ffc94d', '#fff') + tent(84, 46, 1, '#5db8f0', '#fff'); break;
      case 5: far = fort(46, 46, 1.35) + tower(12, 46, 1) + tower(82, 46, 1.15) + '<path d="M82 14V6L90 9L82 12" fill="#ff5d5d"/>'; near = '<rect x="0" y="50" width="100" height="1" fill="rgba(0,0,0,.05)"/>'; break;
      case 6: sky = aurora + stars(8); far = pine(10, 44, 0.6, '#2d6a5a') + pine(24, 45, 0.5, '#2d6a5a') + pine(80, 44, 0.65, '#2d6a5a') + pine(92, 45, 0.5, '#2d6a5a') + '<circle cx="84" cy="12" r="5" fill="#fffbe0"/><circle cx="86.2" cy="11" r="4.4" fill="#25477f"/>'; break;
      case 7: far = lolli(16, 46, 1, '#ff7fb0') + lolli(40, 45, 0.9, '#ffd24a') + lolli(66, 46, 1.1, '#8fd8ff') + lolli(90, 45, 0.95, '#b58cff') + cane(28, 46, 0.9) + cane(78, 46, 1); near = gum(8, 52, 1.1, '#ff9fc4') + gum(52, 54, 1.4, '#9fe0a8') + gum(92, 53, 1.2, '#ffd27a'); break;
      case 8: sky = stars(10); far = house(10, 44, 0.8) + house(92, 44, 0.85) + xtree(26, 46, 0.95) + xtree(70, 45, 1.05); near = xtree(50, 52, 0.7); break;
      case 9: sky = stars(12) + '<circle cx="80" cy="12" r="5.5" fill="#fffbe0"/><circle cx="82.4" cy="11" r="4.8" fill="#14245a"/>'; far = mount(24, 46, 1.3, '#2c3e75') + mount(76, 46, 1.55, '#3a4f8a') + mount(52, 46, 0.9, '#34477f'); break;
      default: far = castle(50, 46, 1.55) + crystal(10, 46, 0.9, '#9fd0ff') + crystal(18, 47, 0.6, '#c2e4ff') + crystal(90, 46, 1, '#9fd0ff') + crystal(82, 47, 0.6, '#c2e4ff'); break;
    }
    const night = bg === 'night' || bg === 'dark';
    const hills = '<path d="M0 40Q15 28 32 38T62 35T100 33V60H0Z" fill="' + th.hill + '"/>';
    const ground = '<path d="M0 46Q30 41 60 45T100 44V60H0Z" fill="' + th.ground + '"/><path d="M0 51Q30 48 60 51T100 50" stroke="rgba(120,160,200,.28)" stroke-width="1" fill="none"/><path d="M0 56Q30 54 60 56T100 55" stroke="rgba(120,160,200,.2)" stroke-width="1" fill="none"/>';
    const s = svg(sky + hills + far + ground + near, '0 0 100 60', 'scn', 'xMidYMax slice');
    if (night) s.style.filter = 'brightness(.62) saturate(.9)'; else if (bg === 'dusk') s.style.filter = 'sepia(.25) saturate(1.3) brightness(.98)'; else if (bg === 'warm' || bg === 'spring') s.style.filter = 'sepia(.12) saturate(1.1)';
    return s;
  }
  /* 얼음 속(동굴/감옥) 배경 장식 */
  function iceBg() {
    const cs = ['#bfeaff', '#8fd3f5', '#d9f5ff'];
    let s = '<path d="M0 100V78L8 66L14 80L24 60L32 82L44 70L52 84L66 64L76 80L88 66L100 78V100Z" fill="#a8defa" stroke="#fff" stroke-width=".6"/>';
    for (let i = 0; i < 7; i++) s += '<path d="M' + (i * 16 + 4) + ' 0L' + (i * 16 + 10) + ' 0L' + (i * 16 + 7) + ' ' + (14 + (i % 3) * 7) + 'Z" fill="' + cs[i % 3] + '" stroke="#fff" stroke-width=".5"/>';
    return svg(s, '0 0 100 100', 'scn', 'none');
  }

  /* ---------- 효과 선 ---------- */
  function linesEl(kind, p) {
    const e = el('div', 'ln ' + kind), c = p.lc || [50, 50];
    e.style.setProperty('--cx', c[0] + '%'); e.style.setProperty('--cy', c[1] + '%');
    if (p.lcol) e.style.setProperty('--lc', p.lcol);
    return e;
  }

  /* ---------- 감정 표시 · 얼음 ---------- */
  const TXTMK = { bang: '!', bang2: '!!', ques: '?', dots: '…', note: '♪', note2: '♬', zzz: 'Zzz', hm: '…?', ex: '!?' };
  const MK = {
    sweat: '<path d="M50 6C50 6 20 46 20 68a30 30 0 0 0 60 0C80 46 50 6 50 6Z" fill="#8fd8ff" stroke="#1c2b3a" stroke-width="7" stroke-linejoin="round"/><path d="M36 66a15 15 0 0 0 10 15" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>',
    anger: '<g fill="none" stroke="#e53935" stroke-width="13" stroke-linecap="round"><path d="M16 40Q38 40 38 16"/><path d="M84 40Q62 40 62 16"/><path d="M16 60Q38 60 38 84"/><path d="M84 60Q62 60 62 84"/></g>',
    spark: '<path d="M50 3L60 40L97 50L60 60L50 97L40 60L3 50L40 40Z" fill="#fff6a0" stroke="#1c2b3a" stroke-width="6" stroke-linejoin="round"/>',
    heart: '<path d="M50 88C20 62 6 44 6 28A22 22 0 0 1 50 22A22 22 0 0 1 94 28C94 44 80 62 50 88Z" fill="#ff6f9c" stroke="#1c2b3a" stroke-width="7" stroke-linejoin="round"/><path d="M22 30Q24 22 32 21" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>',
    shard: '<path d="M50 2L84 34L62 98H38L16 34Z" fill="currentColor" stroke="#1c2b3a" stroke-width="6" stroke-linejoin="round"/><path d="M50 2L38 98M50 2L62 98M16 34H84" stroke="#fff" stroke-width="3" opacity=".65" fill="none"/><path d="M34 34L48 14" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/>',
    target: '<circle cx="50" cy="50" r="44" fill="rgba(255,60,60,.22)" stroke="#e53935" stroke-width="7" stroke-dasharray="14 9"/><circle cx="50" cy="50" r="20" fill="none" stroke="#e53935" stroke-width="7"/>',
    shk: '<g stroke="#1c2b3a" stroke-width="9" stroke-linecap="round"><path d="M20 70L6 82"/><path d="M14 44L0 44"/><path d="M26 18L14 8"/></g>',
    snowf: '<g stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"><path d="M50 8V92M14 29L86 71M14 71L86 29"/></g><g stroke="#1c2b3a" stroke-width="2" fill="none" opacity=".5"><path d="M50 8V92M14 29L86 71M14 71L86 29"/></g>',
    flower: '<g fill="#ffb3cf" stroke="#1c2b3a" stroke-width="5"><circle cx="50" cy="22" r="17"/><circle cx="78" cy="42" r="17"/><circle cx="68" cy="74" r="17"/><circle cx="32" cy="74" r="17"/><circle cx="22" cy="42" r="17"/></g><circle cx="50" cy="52" r="14" fill="#ffe066" stroke="#1c2b3a" stroke-width="5"/>',
  };
  function markEl(m, w, mx) {
    const e = el('div', 'mk');
    e.style.cssText = 'left:' + mx(m.x) + '%;top:' + m.y + '%;width:calc(var(--u)*' + (m.s || 4) + ');transform:translate(-50%,-50%) rotate(' + (m.r || 0) + 'deg)';
    if (TXTMK[m.k]) { e.className = 'mk mkt'; e.textContent = TXTMK[m.k]; e.style.fontSize = 'calc(var(--u)*' + (m.s || 4) + ')'; e.style.width = 'auto'; if (m.c) e.style.color = m.c; return e; }
    if (m.k === 'shard') { e.style.color = m.c || SB.LEG[(m.w || w || 1) - 1].glow; e.classList.add('glow'); }
    e.appendChild(svg(MK[m.k] || MK.spark, '0 0 100 100'));
    if (m.fl) e.style.transform += ' scaleX(-1)';
    return e;
  }
  function iceEl(kind) {
    const e = el('div', 'ice ' + kind);
    if (kind === 'block' || kind === 'crack') {
      let s = '<path d="M10 14L22 4H78L92 14V92L82 98H18L8 92Z" fill="rgba(160,225,255,.62)" stroke="#e9fbff" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 18L24 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M18 30V60M26 24V32" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/><path d="M82 70V88" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/><path d="M20 4L16 -4L26 4Z M50 4L48 -6L56 4Z M72 4L76 -5L80 4Z" fill="#dff6ff" stroke="#9fd8f5" stroke-width="1"/>';
      if (kind === 'crack') s += '<path d="M52 4L44 24L56 38L42 56L54 72L46 98" stroke="#1c2b3a" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M44 24L28 30M56 38L74 34M42 56L26 66M54 72L72 80" stroke="#1c2b3a" stroke-width="1.8" fill="none"/><path d="M52 4L44 24L56 38L42 56L54 72L46 98" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>';
      e.appendChild(svg(s, '0 0 100 100', null, 'none'));
    } else if (kind === 'cage') {
      let s = '<rect x="6" y="6" width="88" height="9" rx="4" fill="#cfeeff" stroke="#6fbfe8" stroke-width="2"/><rect x="6" y="88" width="88" height="8" rx="4" fill="#cfeeff" stroke="#6fbfe8" stroke-width="2"/>';
      for (let i = 0; i < 6; i++) s += '<rect x="' + (10 + i * 16) + '" y="8" width="6" height="86" rx="3" fill="#dff6ff" stroke="#6fbfe8" stroke-width="1.8"/><path d="M' + (12 + i * 16) + ' 18V40" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
      s += '<path d="M10 6L8 -6L18 6M50 6L52 -8L58 6M84 6L88 -6L92 6" fill="#dff6ff" stroke="#6fbfe8" stroke-width="1.4"/>';
      e.appendChild(svg(s, '0 0 100 100', null, 'none'));
    } else if (kind === 'broke') {
      let s = '';
      [[8, 18, 10], [80, 12, 12], [88, 56, 9], [4, 62, 11], [30, 4, 8], [64, 90, 10], [18, 88, 9], [50, 0, 7]].forEach((q, i) => { s += '<path d="M' + q[0] + ' ' + q[1] + 'l' + q[2] + ' ' + (-q[2] * 0.4) + 'l' + (-q[2] * 0.2) + ' ' + q[2] + 'Z" fill="' + (i % 2 ? 'rgba(160,225,255,.9)' : '#e9fbff') + '" stroke="#6fbfe8" stroke-width="1.2" stroke-linejoin="round"/>'; });
      e.appendChild(svg(s, '0 0 100 100', null, 'none'));
    }
    return e;
  }

  /* ---------- 인물 ---------- */
  function actEl(a, w, mx, dim) {
    const sp = specOf(a, w); if (!sp) return null;
    let hh = (a.h || 80) * 0.8; const su = Math.min(hh / 100 * dim.ph, dim.pw * (a.v === 'face' ? 1.2 : 0.95)); hh = +(su / dim.ph * 100).toFixed(1);
    const box = el('div', 'act' + (a.v === 'face' ? ' closeup' : '') + (a.dim ? ' dim' : '') + (a.ice === 'block' || a.ice === 'crack' ? ' frozen' : ''));
    box.style.cssText = 'height:' + hh + '%;left:' + mx(a.x) + '%;bottom:' + (a.y === undefined ? (a.v === 'face' ? -4 : +(7 - (a.v === 'body' ? 0.08 : 0.13) * hh).toFixed(1)) : a.y) + '%;z-index:' + (a.z || 2);
    const inner = el('div', 'ai'); inner.style.transform = 'rotate(' + (a.r || 0) + 'deg) scaleX(' + (a.fl ? -1 : 1) + ')';
    if (a.v !== 'face') inner.appendChild(el('i', 'sh'));
    const u = portUrl(sp);
    if (u) { const im = el('img'); im.src = u; im.alt = ''; im.draggable = false; inner.appendChild(im); } else inner.appendChild(el('div', 'emo', fallbackEmo(a, w)));
    if (a.ice) inner.appendChild(iceEl(a.ice));
    box.appendChild(inner); return box;
  }

  /* ---------- 말풍선 ---------- */
  function burstPts() {
    const n = 18, pts = [];
    for (let i = 0; i < n * 2; i++) { const an = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 40 : 49 + (i % 4 === 0 ? 1 : 0); pts.push((50 + Math.cos(an) * r).toFixed(1) + ',' + (50 + Math.sin(an) * r * 0.98).toFixed(1)); }
    return pts.join(' ');
  }
  const BURST = burstPts();
  function bubEl(b, mx, mw) {
    const t = b.t || 'say', e = el('div', 'bub ' + t);
    e.style.left = mx(b.x) + '%'; e.style.top = b.y + '%'; if (b.w) e.style.width = mw(b.w) + '%';
    if (b.fs) e.style.fontSize = 'max(' + (10 * b.fs) + 'px, calc(var(--u)*' + (2.15 * b.fs) + '))';
    if (t === 'shout') e.appendChild(svg('<polygon points="' + BURST + '" fill="#fff" stroke="' + INK + '" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>', '0 0 100 100', 'bk', 'none'));
    const tx = el('span', 'tx'); tx.textContent = b.txt; e.appendChild(tx);
    if (b.tail && (t === 'say' || t === 'whisper' || t === 'think')) {
      const k = b.tail, tl = el('i', 'tail ' + k + (t === 'think' ? ' dots' : ''));
      if (b.ta !== undefined) tl.style.setProperty('--ta', b.ta + 'deg');
      if (b.tx !== undefined) { if (k[1] === 'l' || k[1] === 'r') tl.style[k[1] === 'l' ? 'left' : 'right'] = b.tx + '%'; }
      e.appendChild(tl);
    }
    return e;
  }
  function sfxEl(s, mx) {
    const e = el('div', 'sfx', s.txt);
    e.style.cssText = 'left:' + mx(s.x) + '%;top:' + s.y + '%;font-size:calc(var(--u)*' + (s.s || 6) + ');transform:translate(-50%,-50%) rotate(' + (s.r || 0) + 'deg) skewX(-6deg);color:' + (s.c || '#ffe14d') + ';--ol:' + (s.o || INK);
    return e;
  }

  /* ---------- 컷 하나 ---------- */
  function panelEl(p, w, poly, idx) {
    const xs = poly.filter((_, i) => i % 2 === 0), ys = poly.filter((_, i) => i % 2 === 1), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    const mid = (x0 + x1) / 2, wd = x1 - x0; let il = 0, ir = 0;
    for (let i = 0; i < poly.length; i += 2) { if (poly[i] < mid) il = Math.max(il, (poly[i] - x0) / wd * 100); else ir = Math.max(ir, (x1 - poly[i]) / wd * 100); }
    const mx = (x) => +(il + x * (100 - il - ir) / 100).toFixed(2), mw = (v) => +(v * (100 - il - ir) / 100).toFixed(2);
    const e = el('div', 'pn'), pw = w || 1, bw = p.w || pw;
    e.style.cssText = 'left:' + x0 + '%;top:' + y0 + '%;width:' + (x1 - x0) + '%;height:' + (y1 - y0) + '%;animation-delay:' + (idx * 90) + 'ms;clip-path:polygon(' + poly.map((v, i) => (i % 2 === 0 ? ((v - x0) / (x1 - x0) * 100) : ((v - y0) / (y1 - y0) * 100)).toFixed(2) + '%' + (i % 2 === 0 ? ' ' : (i === poly.length - 1 ? '' : ','))).join('') + ')';
    const bg = p.bg || 'day', sk = skyOf(bg, bw);
    e.style.background = bg === 'flash' ? '#fff' : 'linear-gradient(' + sk[0] + ',' + sk[1] + ' 55%,' + sk[2] + ')';
    if (bg === 'ice') e.appendChild(iceBg());
    else if (p.sc !== false && ['day', 'dusk', 'night', 'warm', 'candy', 'spring', 'gold'].indexOf(bg) >= 0) { const sv = sceneSvg(bw, bg === 'candy' || bg === 'gold' ? 'day' : bg); if (p.zoom) { sv.style.transform = 'scale(' + p.zoom + ')'; sv.style.transformOrigin = (p.zx || 50) + '% 100%'; } e.appendChild(sv); }
    else if (p.sc === true) e.appendChild(sceneSvg(bw, 'day'));
    if (bg === 'dark' || bg === 'night') e.appendChild(el('div', 'vig'));
    if (p.lines) String(p.lines).split(' ').forEach((k) => e.appendChild(linesEl(k, p)));
    (p.a || []).forEach((a) => { const c = actEl(a, bw, mx, { pw: wd * (100 - il - ir) / 100 + 0, ph: (y1 - y0) * 0.645 }); if (c) e.appendChild(c); });
    (p.m || []).forEach((m) => e.appendChild(markEl(m, bw, mx)));
    (p.s || []).forEach((s) => e.appendChild(sfxEl(s, mx)));
    (p.b || []).forEach((b) => e.appendChild(bubEl(b, mx, mw)));
    return e;
  }

  /* ---------- 페이지 ---------- */
  let ro = null;
  function fit(page) { page.style.setProperty('--u', (page.clientWidth / 100).toFixed(3) + 'px'); }
  function build(sc, page, tab, bgEl) {
    const n = sc.panels.length, polys = LAY[sc.L] || LAY[n === 6 ? '6a' : '4a'], w = sc.w || 1;
    page.innerHTML = ''; page.className = 'cpage n' + n; tab.textContent = sc.title;
    const nt = document.getElementById('sNote'); if (nt) nt.textContent = sc.note || '';
    bgEl.style.background = sc.id === 'prol' ? 'linear-gradient(#27386a,#5d7fb8)' : sc.ending ? 'linear-gradient(#ffb36b,#ffe2c0)' : 'linear-gradient(' + SB.THEMES[w - 1].sky.join(',') + ')';
    sc.panels.forEach((p, i) => page.appendChild(panelEl(p, w, polys[i], i)));
    page.appendChild(svg(polys.map((q) => '<polygon points="' + q.map((v, i) => (i % 2 ? ',' : ' ') + v).join('').trim().replace(/ ,/g, ',') + '" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>').join(''), '0 0 100 100', 'frame', 'none'));
    fit(page);
    if (window.ResizeObserver) { if (ro) ro.disconnect(); ro = new ResizeObserver(() => fit(page)); ro.observe(page); }
  }
  SB.comic = { build, fit, portUrl, specOf };
})();
