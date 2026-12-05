/* 퐁퐁 눈싸움 — core: 공통 상수, 유틸, 프로필(레벨/해금) */
(function () {
  'use strict';
  const SB = (window.SB = {});
  SB.W = 960;
  SB.H = 540;
  SB.TAU = Math.PI * 2;
  SB.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  SB.lerp = (a, b, t) => a + (b - a) * t;
  SB.rand = (a, b) => a + Math.random() * (b - a);
  SB.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  SB.angDiff = (a, b) => {
    let d = (a - b) % SB.TAU;
    if (d > Math.PI) d -= SB.TAU;
    if (d < -Math.PI) d += SB.TAU;
    return d;
  };
  SB.mulberry = (a) => () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- 데이터 ---------- */
  SB.CHARS = [
    { id: 'penguin', name: '펭귄', lv: 1 },
    { id: 'bear', name: '아기곰', lv: 3 },
    { id: 'fox', name: '여우', lv: 6 },
    { id: 'bunny', name: '토끼', lv: 9 },
  ];
  SB.HATS = [
    { id: 'none', name: '없음', lv: 1 },
    { id: 'beanie', name: '방울모자', lv: 2 },
    { id: 'ribbon', name: '리본', lv: 4 },
    { id: 'crown', name: '왕관', lv: 7 },
    { id: 'flower', name: '꽃', lv: 10 },
  ];
  SB.MAXLV = 100;
  SB.xpNeed = (lv) => Math.round(50 + 18 * lv + 0.1 * lv * lv);   /* Lv.10 → 약 17판, Lv.50 → 약 200판, Lv.100 → 약 700판 */

  /* 레벨(+ 상점 강화)에 따른 능력치: 오를수록 튼튼하고 빨라지고, 눈덩이를 더 많이 들고, 더 빨리 던지고, 장인 동료도 빨리 만든다 */
  SB.perks = (lv) => {
    const u = (SB.profile && SB.profile.up) || {};
    return {
      hp: Math.floor(lv / 8) + (u.hp || 0),                                          /* 체력 */
      speed: 1 + Math.min(0.15, lv * 0.003) + 0.02 * (u.speed || 0),                 /* 이동 속도 */
      carry: Math.floor(lv / 12) + (u.carry || 0),                                   /* 들고 다닐 수 있는 눈덩이 */
      cd: (1 - Math.min(0.35, lv * 0.006)) * (1 - 0.04 * (u.cd || 0)),               /* 던지기 대기시간 (작을수록 빠름) */
      charge: (1 - Math.min(0.3, lv * 0.005)) * (1 - 0.04 * (u.charge || 0)),         /* 힘 모으는 시간 (작을수록 빠름) */
      maker: (1 - Math.min(0.3, lv * 0.004)) * (1 - 0.06 * (u.mrate || 0)),          /* 눈덩이 만드는 시간 (작을수록 빠름) */
      mcap: u.mcap || 0,                                                             /* 더미 최대 개수 추가 */
      mguard: 1 - 0.12 * (u.mguard || 0),                                            /* 맞았을 때 멈추는 시간 배율 */
    };
  };

  /* ---------- 저장 ---------- */
  const KEY = 'ppongpong-snow-v1';
  let mem = null;
  const def = () => ({ xp: 0, level: 1, char: 'penguin', hat: 'none', stages: {}, sound: true });
  SB.loadProfile = () => {
    try {
      const s = localStorage.getItem(KEY);
      if (s) return Object.assign(def(), JSON.parse(s));
    } catch (e) { /* 저장소 사용 불가 */ }
    return mem || def();
  };
  SB.profile = SB.loadProfile();
  SB.saveProfile = () => {
    mem = SB.profile;
    try { localStorage.setItem(KEY, JSON.stringify(SB.profile)); } catch (e) { /* 무시 */ }
  };
  SB.isUnlocked = (item) => SB.profile.level >= item.lv;

  /* 경험치 지급: 변화 내역 반환 */
  SB.addXp = (n) => {
    const p = SB.profile;
    const from = { level: p.level, xp: p.xp };
    const ups = [];
    p.xp += n;
    while (p.level < SB.MAXLV && p.xp >= SB.xpNeed(p.level)) {
      p.xp -= SB.xpNeed(p.level);
      p.level++;
      ups.push(p.level);
    }
    if (p.level >= SB.MAXLV) p.xp = Math.min(p.xp, SB.xpNeed(p.level) - 1);
    const unlocks = [];
    if (SB.SHOP) for (const it of SB.SHOP.items) {
      if (!it.ex && it.lv > from.level && it.lv <= p.level && !(p.owned && p.owned[it.key])) unlocks.push(it.name);
    }
    SB.saveProfile();
    return { gain: n, from, to: { level: p.level, xp: p.xp }, ups, unlocks };
  };
})();
