/* 퐁퐁 눈싸움 — game: 팀 눈싸움 엔진 (눈덩이 장인 동료 · 눈덩이 더미 · 진영 · AI · 모험/자유게임) */
(function () {
  'use strict';
  const SB = window.SB, W = SB.W, H = SB.H, TAU = SB.TAU;
  const { clamp, rand, pick, angDiff } = SB, art = SB.art;
  const sfx = (n) => { if (SB.audio && SB.G.mode !== 'demo') SB.audio.play(n); };
  const B = { x0: 30, x1: W - 30, y0: 96, y1: H - 30 };
  const MID = W / 2, FY = H / 2 + 24;                      /* 중앙선 / 진영 세로 중심 */
  const H_TREE = 85, H_MAN = 62, H_ROCK = 26, H_WALL = 36;   /* 장애물 높이: 낮게 던지면 막히고, 포물선 위로 넘어가기도 한다 */
  const HIT_Z = 70;                                          /* 이 높이보다 낮게 날아오면 몸에 맞는다 → 세게 던져도 방향만 맞으면 맞는다 */
  const PILE_R = 54, TAKE_T = 0.17;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- AI 난이도: l = 0(아주 쉬움) ~ 1(어려움) ---------- */
  function aiParams(l) {
    l = clamp(l, 0, 1);
    return { react: lerp(0.8, 0.3, l), err: lerp(0.4, 0.08, l), sp: lerp(0.72, 1.0, l), aggr: lerp(0.32, 0.8, l), cd: lerp(1.8, 0.75, l), dodge: lerp(0.06, 0.55, l),
      lead: lerp(0.1, 1, l), wall: lerp(0.02, 0.35, l), harass: lerp(0.08, 0.36, l), pow: lerp(0.35, 0.78, l), ideal: lerp(290, 220, l), start: lerp(1.8, 0.5, l), rate: lerp(1.35, 0.95, l) };
  }
  SB.aiParams = aiParams;
  const DIFFS = { easy: 0.22, mid: 0.42, hard: 0.68 };
  SB.DIFFS = DIFFS;

  /* ---------- 스테이지 (1~100) ---------- */
  const WORLD_NAMES = ['눈사람 마을', '소나무 숲', '얼음 연못', '눈사람 장터', '눈 요새', '오로라 언덕', '사탕 눈나라', '크리스마스 마을', '별빛 설산', '왕의 얼음성'];
  SB.WORLD_NAMES = WORLD_NAMES; SB.NSTAGES = 100;
  /* 적 종류: 스테이지가 올라갈수록 하나씩 새로 나온다 */
  const FTYPES = {
    norm: { icon: '', name: '' },
    runner: { icon: '⚡', name: '날쌘 졸개', unlock: 4 },
    tank: { icon: '🛡️', name: '튼튼한 졸개', unlock: 11 },
    sniper: { icon: '🎯', name: '명사수 졸개', unlock: 18 },
    builder: { icon: '🧱', name: '벽 쌓는 졸개', unlock: 25 },
    spread: { icon: '💥', name: '산탄 졸개', unlock: 33 },
    dodger: { icon: '🌀', name: '날렵한 졸개', unlock: 42 },
  };
  SB.FTYPES = FTYPES;
  const FORDER = ['runner', 'tank', 'sniper', 'builder', 'spread', 'dodger'];
  function foeTypes(n, e, mini) {
    const open = FORDER.filter((k) => FTYPES[k].unlock <= n), pool = ['norm'].concat(open, open.length > 2 ? ['norm'] : []), out = [], fresh = FORDER.find((k) => FTYPES[k].unlock === n);
    for (let i = 0; i < e; i++) out.push(i === 0 && fresh ? fresh : i === 0 && mini && open.length ? open[n % open.length] : pool[(n * 5 + i * 7 + ((n / 3) | 0)) % pool.length]);
    return out;
  }
  /* 대왕 10명: 모두 생김새와 기술이 다르다. skills = 기술: 뽑힐 가중치 */
  const BOSSES = [
    { name: '눈사람 이장', lh: 'top', char: 'snowman', scale: 1.4, hp: 6, speed: 100, cd: 1.5, skills: { fan: 3 }, rage: [], tip: '세 갈래로 던져요. 천천히 피해 보세요!' },
    { name: '곰 대장', lh: 'vhelm', char: 'bear', scale: 1.5, hp: 8, speed: 92, cd: 1.6, skills: { fan: 2, dash: 3 }, rage: [0.5], tip: '번쩍 하면 돌진! 옆으로 피하세요' },
    { name: '얼음 펭귄왕', lh: 'crown', char: 'penguin', scale: 1.45, hp: 9, speed: 105, cd: 1.3, skills: { burst: 3, wall: 2, fan: 1 }, rage: [0.5], tip: '눈덩이를 연달아 5발! 벽도 세워요' },
    { name: '장터 상인', lh: 'cap', char: 'pig', scale: 1.5, hp: 10, speed: 90, cd: 1.5, skills: { bomb: 3, summon: 2, fan: 1 }, rage: [0.5], tip: '폭탄 눈덩이는 떨어지면서 터져요' },
    { name: '요새 로봇', lh: 'helm', char: 'robot', scale: 1.55, hp: 12, speed: 80, cd: 1.4, skills: { ring: 3, shield: 2, heavy: 2 }, rage: [0.5], tip: '사방으로 퍼지는 눈덩이와 방어막!' },
    { name: '오로라 여왕', lh: 'tiara', char: 'unicorn', scale: 1.45, hp: 13, speed: 110, cd: 1.2, skills: { blink: 3, spiral: 3, fan: 1 }, rage: [0.5], tip: '순간이동 뒤 바로 던져요!' },
    { name: '사탕 대왕', lh: 'horns', char: 'sheep', scale: 1.5, hp: 14, speed: 95, cd: 1.3, skills: { burst: 2, summon: 3, bomb: 2 }, rage: [0.5], tip: '졸개를 불러요! 대왕부터 노려요' },
    { name: '산타 왕', lh: 'peak', char: 'fox', scale: 1.55, hp: 15, speed: 100, cd: 1.2, skills: { fan: 2, dash: 2, heavy: 3 }, rage: [0.5], tip: '묵직한 한 방과 돌진을 조심!' },
    { name: '별빛 마법사', lh: 'mage', char: 'alien', scale: 1.5, hp: 16, speed: 105, cd: 1.1, skills: { spiral: 3, blink: 2, ring: 2, shield: 1 }, rage: [0.5], tip: '빙글빙글 별 눈덩이와 순간이동' },
    { name: '얼음성 왕', lh: 'king', char: 'lion', scale: 1.7, hp: 20, speed: 105, cd: 1.0, skills: { fan: 2, dash: 2, ring: 2, summon: 2, blink: 2, spiral: 2, heavy: 1, shield: 1 }, rage: [0.66, 0.33], tip: '모든 기술을 써요! 단계마다 더 거세져요' },
  ];
  SB.BOSSES = BOSSES;
  SB.stageLabel = (n) => Math.ceil(n / 10) + '-' + (((n - 1) % 10) + 1);   /* 1-1, 1-2 … 월드-번호 */
  SB.stageDef = (n) => {
    const w = Math.floor((n - 1) / 10) + 1, k = (n - 1) % 10, boss = k === 9, mini = k === 4 && !boss;
    /* 난이도 곡선: 2판은 느긋, 19판은 꽤 빡빡, 40판 이후는 거의 최대. 한 월드 안에서는 뒤로 갈수록 조금씩 오른다 */
    const l = clamp(0.12 + 0.78 * (1 - Math.exp(-(n - 1) / 26)) + (k - 4.5) * 0.011 + (mini ? 0.05 : 0) + (boss ? 0.08 : 0), 0.1, 1);
    let e = Math.min(3, 1 + (k >= 6 ? 1 : 0) + (w >= 3 && k >= 3 ? 1 : 0));
    if (w >= 7) e = Math.max(e, 2);
    if (mini) e = Math.min(e, w >= 3 ? 2 : 1);
    if (boss) e = w >= 7 ? 1 : 0;
    const bd = boss ? BOSSES[w - 1] : null, types = foeTypes(n, e, mini);
    const used = types.filter((t, i) => t !== 'norm' && types.indexOf(t) === i).map((t) => FTYPES[t].icon + ' ' + FTYPES[t].name);
    const sub = boss ? '👑 ' + bd.name + ' · ' + bd.tip : (used.length ? used.join('  ') : '');
    return { n, w, k, boss, mini, l, e, hp: Math.min(6, 2 + Math.floor((n - 1) / 14)), bossHp: bd ? bd.hp : 0, bd, types, sub, theme: w - 1, obs: 4 + Math.floor(w / 2), name: boss ? '👑 ' + bd.name : mini ? '⭐ ' + WORLD_NAMES[w - 1] + ' 수문장' : WORLD_NAMES[w - 1] };
  };

  const mkInp = () => ({ mx: 0, my: 0, throw: false, hold: false, cancel: false, wall: false, aim: null, aimAngle: 0 });
  const G = (SB.G = {
    state: 'idle', mode: 'demo', paused: false, t: 0, fs: [], makers: [], shots: [], walls: [], obs: [], pickups: [], parts: [], texts: [],
    flakes: [], hats: [], bg: null, shake: 0, freeze: 0, inputs: [mkInp(), mkInp()], onEnd: null, banner: null, rounds: [0, 0], roundNo: 1,
    stage: 1, timeLeft: 0, cd: 0, goT: 0, endT: 0, spawnT: 5, cfg: {}, rule: { free: false }, twoHumans: false, stat: {}, theme: 0,
  });
  for (let i = 0; i < 70; i++) G.flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1.2 + Math.random() * 2.2, v: 14 + Math.random() * 26, ph: Math.random() * 6 });

  /* 적 종류별 성격 */
  function typeAI(k, l) {
    const ap = aiParams(l), o = { l, ai: {} };
    if (k === 'runner') { o.sp = 1.4; o.scale = 0.92; o.ai = { dodge: Math.min(0.9, ap.dodge + 0.25), react: ap.react * 0.8 }; }
    else if (k === 'tank') { o.sp = 0.82; o.scale = 1.18; o.ai = { aggr: ap.aggr * 0.85 }; }
    else if (k === 'sniper') o.ai = { err: ap.err * 0.35, lead: 1, pow: 0.95, ideal: 430, aggr: ap.aggr * 0.8, cd: ap.cd * 1.2 };
    else if (k === 'builder') o.ai = { wall: 0.9 };
    else if (k === 'spread') o.ai = { cd: ap.cd * 1.35, err: ap.err * 1.3 };
    else if (k === 'dodger') { o.sp = 1.1; o.ai = { dodge: 0.95, react: ap.react * 0.7 }; }
    return o;
  }
  let uid = 1;
  function makeF(o) {
    const f = Object.assign({
      id: uid++, x: 0, y: 0, r: 21, scale: 1, vx: 0, vy: 0, kx: 0, ky: 0, face: 0, hp: 3, maxHp: 3, ammo: 2, maxAmmo: 3, takeT: 0,
      cd: 0, wallCd: 0, inv: 0, shield: 0, speedT: 0, walkT: 0, moving: false, squash: 0, arm: 0, alive: true, deadT: 0, team: 0, stagger: 0,
      char: 'penguin', hat: 'none', scarf: '#4aa3f0', speed: 150, slot: -1, ai: null, boss: false, hits: 0, cdMax: 0.32, chargeT: 0.85, inp: null,
      charge: 0, charging: false, aimA: 0, hitT: 0, splatT: 0, splats: null, hatLost: false, maxed: false, shotSkin: 'plain', shotFx: 'none',
    }, o);
    f.cr = f.r * f.scale;
    return f;
  }
  function makeAI(l, extra) {
    return Object.assign({}, aiParams(l), { t: Math.random() * 0.4, strafe: Math.random() < 0.5 ? 1 : -1, mx: 0, my: 0, wantThrow: false, wantWall: false, los: true, errOff: 0, jit: 0, jx: 0, jy: 0, lx: 0, ly: 0, wasMoving: false, mode: 'fight', tgt: null, c: 0.4, startT: 0 }, extra || {});
  }
  SB.makeAI = (k, extra) => makeAI(typeof k === 'number' ? k : (DIFFS[k] !== undefined ? DIFFS[k] : 0.42), extra);

  /* ---------- 눈덩이 장인 동료 (팀마다 한 명): 눈덩이를 계속 만들어 더미에 쌓는다 ---------- */
  function makeMaker(team, o) {
    const dir = team === 0 ? 1 : -1, x = team === 0 ? 70 : W - 70;
    return makeF(Object.assign({ team, x, y: FY, r: 19, face: team === 0 ? 0 : Math.PI, char: team === 0 ? 'bear' : 'fox', hat: 'beanie', scarf: team === 0 ? '#4aa3f0' : '#f0627a',
      isMaker: true, dir, px: x + dir * 50, py: FY, rate: 3, cap: 6, pile: 2, prog: 0, stun: 0, imm: 0, hp: 1, maxHp: 1 }, o || {}));
  }
  const makerOf = (team) => G.makers.find((m) => m.team === team);

  /* ---------- 맵 생성: 좌우 대칭이라 공정함 ---------- */
  function layout(seed, count) {
    const rnd = SB.mulberry(seed); G.obs = [];
    const keep = [[70, FY, 120], [120, FY, 130], [210, FY, 70], [W - 70, FY, 120], [W - 120, FY, 130], [W - 210, FY, 70]];
    const types = ['tree', 'tree', 'snowman', 'rock', 'tree', 'rock'], cols = ['#ff8aa0', '#7ec8ff', '#ffd24a', '#a58cff'];
    const ok = (x, y, cr) => {
      for (const o of G.obs) if (Math.hypot(o.x - x, o.y - y) < cr + o.cr + 36) return false;
      for (const s of keep) if (Math.hypot(s[0] - x, s[1] - y) < cr + s[2]) return false;
      return true;
    };
    const n = count || 5 + ((rnd() * 3) | 0);
    for (let i = 0, tries = 0; i < n && tries < 300; tries++) {
      const type = types[(rnd() * types.length) | 0], cr = type === 'tree' ? 16 : type === 'snowman' ? 18 : 17;
      const x = 200 + rnd() * (W / 2 - 200 - 30), y = B.y0 + 24 + rnd() * (B.y1 - B.y0 - 48);
      if (!ok(x, y, cr)) continue;
      const col = cols[(rnd() * cols.length) | 0], h = type === 'tree' ? H_TREE : type === 'snowman' ? H_MAN : H_ROCK;
      G.obs.push({ x, y, cr, type, col, h }); G.obs.push({ x: W - x, y, cr, type, col, h }); i++;
    }
    if (rnd() < 0.7) { const t = rnd() < 0.5 ? 'snowman' : 'rock'; G.obs.push({ x: W / 2, y: (B.y0 + B.y1) / 2, cr: 18, type: t, col: '#7ec8ff', h: t === 'snowman' ? H_MAN : H_ROCK }); }
  }

  /* ---------- 시작 ---------- */
  G.setScale = (k) => { G.bg = art.makeBG(k); };
  const newStat = () => ({ throws: 0, hits: 0, hurt: 0, picked: 0, makerHits: 0, kos: 0, strong: 0, time: 0 });
  G.start = (cfg) => {
    G.cfg = cfg; G.mode = cfg.mode; G.stage = cfg.stage || 1; G.paused = false; G.rounds = [0, 0]; G.roundNo = 1; G.vsHits = [0, 0];
    G.twoHumans = cfg.mode === 'versus' && cfg.opp !== 'ai'; G.stat = newStat();
    setupRound();
  };
  G.startDemo = () => {
    G.mode = 'demo'; G.paused = false; G.twoHumans = false; uid = 1; G.cfg = {}; G.rule = { free: false }; layout((Math.random() * 1e9) | 0, 6);
    G.shots = []; G.hats = []; G.walls = []; G.pickups = []; G.parts = []; G.texts = []; G.banner = null; G.endT = 0; G.theme = SB.profile.bg || 0;
    const p = SB.profile, a0 = makeAI(0.3), a1 = makeAI(0.3);
    G.makers = [makeMaker(0, { pile: 4, rate: 2.4 }), makeMaker(1, { pile: 4, rate: 2.4 })];
    G.fs = [
      makeF({ x: 190, y: FY, team: 0, char: p.char, hat: p.hat, hp: 3, maxHp: 3, ai: a0, inp: mkInp(), ammo: 3 }),
      makeF({ x: W - 190, y: FY, team: 1, char: p.char === 'fox' ? 'bunny' : 'fox', hat: 'ribbon', scarf: '#f0627a', hp: 3, maxHp: 3, ai: a1, inp: mkInp(), face: Math.PI, ammo: 3 }),
    ];
    G.state = 'demo';
  };
  G.stop = () => { G.paused = false; G.startDemo(); };

  /* 내 캐릭터 만들기 (슬롯: 0=1P, 1=2P) */
  function humanF(slot, team, x, y, perks, extra) {
    const p = SB.profile, pk = perks || { hp: 0, speed: 1, carry: 0, cd: 1, charge: 1 };
    const slotLook = slot === 0 ? { char: p.char, hat: p.hat, scarf: p.scarf || '#4aa3f0', outfit: p.outfit || 'none', faceAcc: p.face || 'none', shotSkin: p.shot || 'plain', shotFx: p.fx || 'none' } : { char: 'bear', hat: 'none', scarf: '#f0627a', shotSkin: 'plain' };
    return makeF(Object.assign({ slot, team, x, y, inp: G.inputs[slot], speed: 150 * pk.speed, maxAmmo: 3 + pk.carry, cdMax: 0.32 * pk.cd, chargeT: 0.85 * pk.charge, face: team === 0 ? 0 : Math.PI }, slotLook, extra || {}));
  }
  const spreadY = (n) => (n === 1 ? [0] : n === 2 ? [-85, 85] : [-125, 0, 125]);
  const LHEAD = { norm: 'spikes', runner: 'spikes', tank: 'helm', sniper: 'tiara', builder: 'top', spread: 'crown', dodger: 'horns' };
  const KIDS = ['bear', 'fox', 'bunny', 'penguin'], KHATS = ['none', 'beanie', 'ribbon', 'flower', 'none'], KSC = ['#f0627a', '#ff8f4a', '#d561d6'];

  function setupRound() {
    const cfg = G.cfg, adv = G.mode === 'adventure', p = SB.profile;
    G.shots = []; G.hats = []; G.walls = []; G.pickups = []; G.parts = []; G.texts = []; G.fs = []; G.makers = []; G.banner = null; uid = 1;
    G.rule = { free: !!cfg.free };
    const sx0 = 190, sx1 = W - 190;
    if (adv) {
      const st = SB.stageDef(G.stage), pk = SB.perks(p.level), diffMul = { easy: 0.8, mid: 1, hard: 1.18 }[cfg.diff || 'mid'] || 1;
      const l = clamp(st.l * diffMul, 0, 1);
      G.theme = st.theme; layout(1000 + G.stage * 37, st.obs);
      const hp = 5 + pk.hp;
      G.fs.push(humanF(0, 0, sx0, FY, pk, { hp, maxHp: hp }));
      const ys = spreadY(Math.max(1, st.e));
      const foes = st.e;
      const ap = aiParams(l);
      if (st.boss) {
        const bd = st.bd, lgd = SB.LEG[st.w - 1], bf = makeF({ team: 1, x: W - 130, y: FY, char: bd.char, hat: 'none', leg: st.w, lh: bd.lh, scarf: lgd.dark, shotSkin: 'frost' + st.w, shotFx: 'frostfx', scale: bd.scale, boss: true, inf: true, hp: bd.hp, maxHp: bd.hp, speed: bd.speed, face: Math.PI, cdMax: 1.6, ammo: 99, maxAmmo: 99, ai: makeAI(l, { cd: 9, err: lerp(0.3, 0.12, l), react: 0.5 }), inp: mkInp() });
        bf.bk = { def: bd, q: [], busy: 0, gcd: 2.4, cd: {}, rage: 0, dash: null, wk: st.w };
        G.fs.push(bf);
      }
      for (let i = 0; i < foes; i++) {
        const mini = st.mini && i === 0, tk = st.types[i] || 'norm', tx = typeAI(tk, clamp(l * (foes >= 3 ? 0.82 : foes === 2 ? 0.9 : 1), 0, 1)), fl = tx.l, fa = aiParams(fl);
        const fhp = st.hp + (mini ? 2 : 0) + (tk === 'tank' ? 2 : 0);
        G.fs.push(makeF({ team: 1, x: sx1 - (st.boss ? 70 : 0), y: FY + ys[i], char: 'frost', hat: 'none', leg: st.w, lh: mini ? 'king' : LHEAD[tk] || 'spikes', scarf: SB.LEG[st.w - 1].mid, shotSkin: 'frost' + st.w, scale: (mini ? 1.2 : 1) * (tx.scale || 1), hp: fhp, maxHp: fhp, speed: 150 * fa.sp * (1 + 0.25 * l * l) * (tx.sp || 1), face: Math.PI, ai: makeAI(fl, tx.ai), inp: mkInp(), maxAmmo: tk === 'builder' ? 4 : 3, ftype: tk, big: tk === 'tank', fan: tk === 'spread' ? 3 : 0 }));
      }
      const em = foes >= 3 ? 0.68 : foes === 2 ? 0.84 : 1;
      G.makers.push(makeMaker(0, { rate: 3 * pk.maker * em, cap: 6 + pk.mcap, pile: 3, guard: pk.mguard, char: p.makerChar || 'bear', hat: p.makerHat || 'beanie', scarf: p.scarf || '#4aa3f0' }));
      if (foes > 0) G.makers.push(makeMaker(1, { rate: 3 * ap.rate, cap: 6, pile: 2, char: 'frost', hat: 'none', leg: st.w, lh: 'cap', scarf: SB.LEG[st.w - 1].dark, shotSkin: 'frost' + st.w }));
      G.timeLeft = 150 + (st.boss ? 8 * st.w : 0);
    } else {
      const n = cfg.size || 1, opp = cfg.opp || 'ai', l = DIFFS[cfg.diff || 'mid'], ap = aiParams(l), friend = opp === 'friend', coop = opp === 'coop';
      G.theme = cfg.theme !== undefined ? cfg.theme : (p.bg || 0); layout((Math.random() * 1e9) | 0);
      const ys = spreadY(n), pk = friend ? null : SB.perks(p.level), hp = 4 + (pk ? pk.hp : 0) + (n > 1 ? 1 : 0);
      const aiF = (team, i) => makeF({ team, x: team === 0 ? sx0 : sx1, y: FY + ys[i], char: pick(KIDS), hat: pick(KHATS), scarf: team === 0 ? pick(['#4aa3f0', '#52c7b8']) : pick(KSC), hp: hp - (pk ? 0 : 0), maxHp: hp, speed: 150 * ap.sp, face: team === 0 ? 0 : Math.PI, ai: makeAI(l), inp: mkInp(), maxAmmo: 3 });
      /* 팀 0: 1P (+ 협동이면 2P) + AI, 팀 1: (대결이면 2P) + AI */
      let slots0 = [0].concat(coop ? [1] : []), slots1 = friend ? [1] : [];
      for (let i = 0; i < n; i++) {
        if (i < slots0.length) G.fs.push(humanF(slots0[i], 0, sx0, FY + ys[i], pk, { hp, maxHp: hp })); else G.fs.push(aiF(0, i));
      }
      for (let i = 0; i < n; i++) {
        if (i < slots1.length) G.fs.push(humanF(slots1[i], 1, sx1, FY + ys[i], pk, { hp, maxHp: hp })); else G.fs.push(aiF(1, i));
      }
      const f = [1, 0.62, 0.46][n - 1], cap = [6, 9, 12][n - 1];
      G.makers.push(makeMaker(0, { rate: 3 * f * (pk ? pk.maker : 1), cap: cap + (pk ? pk.mcap : 0), pile: Math.ceil(cap / 3), guard: pk ? pk.mguard : 1, char: p.makerChar || 'bear', hat: p.makerHat || 'beanie', scarf: p.scarf || '#4aa3f0' }));
      G.makers.push(makeMaker(1, { rate: 3 * f * (friend ? 1 : ap.rate), cap, pile: Math.ceil(cap / 3) }));
      G.timeLeft = 90 + n * 15;
    }
    for (const f of G.fs) if (f.ai) f.ai.startT = f.ai.start;
    G.state = 'countdown'; G.cd = 3; G.lastNum = 4; G.goT = 0; G.endT = 0; G.spawnT = 8; G.winTeam = null;
  }

  /* ---------- 도우미 ---------- */
  function segDist(x1, y1, x2, y2, cx, cy) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = clamp(((cx - x1) * dx + (cy - y1) * dy) / l2, 0, 1);
    return Math.hypot(x1 + dx * t - cx, y1 + dy * t - cy);
  }
  /* 시선이 열려 있나: 나무·눈사람은 항상 막고, 바위·눈벽은 가까울 때만 막는다 (멀리서는 포물선으로 넘긴다) */
  function clearLine(x1, y1, x2, y2) {
    const far = Math.hypot(x2 - x1, y2 - y1) > 300;
    for (const o of G.obs) if ((o.h >= 60 || !far) && segDist(x1, y1, x2, y2, o.x, o.y) < o.cr + 5) return false;
    if (!far) for (const w of G.walls) if (segDist(x1, y1, x2, y2, w.x, w.y) < w.cr + 5) return false;
    return true;
  }
  function nearestFoe(f) {
    let best = null, bd = 1e9;
    for (const e of G.fs) { if (!e.alive || e.team === f.team) continue; const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  function assistAngle(f) {
    let best = null, bs = 1e9;
    for (const e of G.fs.concat(G.makers)) {
      if (!e.alive || e.team === f.team) continue;
      const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy); if (d > 640) continue;
      const a = Math.atan2(dy, dx), df = Math.abs(angDiff(a, f.face)); if (df > 1.05) continue;
      const s = df * 220 + d * 0.5 + (e.isMaker ? 160 : 0); if (s < bs) { bs = s; best = a; }
    }
    return best === null ? f.face : best;
  }
  /* 오른쪽 스틱/마우스 조준: 상대(또는 상대 장인)가 거의 그 방향이면 살짝 맞춰 준다 */
  function snapAim(f, a, tol) {
    let best = a, bd = tol;
    for (const e of G.fs.concat(G.makers)) {
      if (!e.alive || e.team === f.team) continue;
      const dx = e.x - f.x, dy = e.y - f.y; if (Math.hypot(dx, dy) > 700) continue;
      const d = Math.abs(angDiff(Math.atan2(dy, dx), a)); if (d < bd) { bd = d; best = Math.atan2(dy, dx); }
    }
    return best;
  }
  /* z: 바닥에서의 높이. 파편은 사방으로 튀고(vx,vy) 위로 솟았다가(vz) 떨어진다 */
  const TRAILS = {
    sparkle: { shape: 'star', cols: ['#ffe066', '#fff3a8', '#ffffff'], rate: 0.035, life: 0.45, r: 3.2 },
    bubbles: { shape: 'bubble', cols: ['#bfe9ff', '#e6f7ff'], rate: 0.05, life: 0.6, r: 3.6 },
    snowdust: { shape: 'dot', cols: ['#ffffff', '#e6f6ff'], rate: 0.025, life: 0.5, r: 2.6 },
    petals: { shape: 'dot', cols: ['#ffb7d1', '#ff8fb8', '#ffd6e6'], rate: 0.04, life: 0.6, r: 3.2 },
    hearts: { shape: 'heart', cols: ['#ff6f9f', '#ff9ec4'], rate: 0.05, life: 0.55, r: 3.6 },
    stars: { shape: 'star', cols: ['#ff7aa8', '#ffd24a', '#6fd3ff', '#9be29b', '#c79bff'], rate: 0.035, life: 0.5, r: 3.4 },
    flame: { shape: 'dot', cols: ['#ff5a00', '#ff9a3d', '#ffd24a'], rate: 0.02, life: 0.38, r: 4 },
    rainbowfx: { shape: 'dot', cols: null, rate: 0.02, life: 0.5, r: 3.4 },
    frostfx: { shape: 'star', cols: ['#e6f7ff', '#bfe9ff', '#8fd6ff'], rate: 0.04, life: 0.45, r: 3 },
    galaxyfx: { shape: 'star', cols: ['#9a7bff', '#6fd3ff', '#ffe9a8', '#ffffff'], rate: 0.03, life: 0.55, r: 3.2 },
  };
  function trail(s, dt) {
    const d = TRAILS[s.fx]; if (!d || G.parts.length > 380) return;
    s.tt += dt; while (s.tt >= d.rate) {
      s.tt -= d.rate;
      const col = d.cols ? pick(d.cols) : 'hsl(' + ((G.t * 400 + s.spin * 30) % 360 | 0) + ',90%,62%)';
      G.parts.push({ x: s.x + rand(-2, 2), y: s.y + rand(-2, 2), z: s.z + rand(-2, 2), vz: 0, vx: -s.vx * 0.05 + rand(-12, 12), vy: -s.vy * 0.05 + rand(-12, 12), life: d.life, max: d.life, r: d.r * rand(0.8, 1.2), col, kind: 'tr', shape: d.shape, rot: Math.random() * 6 });
    }
  }
  function burst(x, y, n, colors, kind, spd, z) {
    for (let i = 0; i < n && G.parts.length < 420; i++) {
      const a = Math.random() * TAU, v = (spd || 120) * (0.3 + Math.random() * 0.9);
      G.parts.push({ x, y, z: z === undefined ? 14 : z, vz: 40 + Math.random() * 120, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.4, max: 0.8, r: 2 + Math.random() * 3.5, col: Array.isArray(colors) ? pick(colors) : colors, kind: kind || 'puff', rot: Math.random() * 6 });
    }
  }
  const text = (x, y, s, col, z) => G.texts.push({ x, y, z: z || 30, s, col: col || '#ff5d7a', life: 0.9 });
  const human = (f) => f && f.slot >= 0;

  /* ---------- 눈벽 ---------- */
  function buildWall(f) {
    const d = f.cr + 24, x = f.x + Math.cos(f.face) * d, y = f.y + Math.sin(f.face) * d;
    if (x < B.x0 || x > B.x1 || y < B.y0 || y > B.y1) return false;
    for (const o of G.obs) if (Math.hypot(o.x - x, o.y - y) < o.cr + 20) return false;
    for (const w of G.walls) if (Math.hypot(w.x - x, w.y - y) < 36) return false;
    for (const m of G.makers) if (Math.hypot(m.x - x, m.y - y) < m.r + 20) return false;
    for (const e of G.fs) if (e.alive && e !== f && Math.hypot(e.x - x, e.y - y) < e.cr + 19) return false;
    const mine = G.walls.filter((w) => w.owner === f);
    if (mine.length >= 3) G.walls.splice(G.walls.indexOf(mine[0]), 1);
    G.walls.push({ x, y, cr: 18, hp: 3, life: 14, owner: f, pop: 1, h: H_WALL, ang: f.face });
    f.ammo -= 2; f.wallCd = 0.7; f.arm = 0.15;
    burst(x, y, 8, '#fff', 'puff', 90, 16); sfx('wall');
    return true;
  }

  /* ---------- 던지기 ---------- */
  function humanAim(f) {
    const i = f.inp;
    if (i.sa) return snapAim(f, Math.atan2(i.sa.y, i.sa.x), 0.12);
    if (i.aim) return snapAim(f, Math.atan2(i.aim.y - f.y, i.aim.x - f.x), 0.07);
    return assistAngle(f);
  }
  /* 눈덩이 발사: c(0~1)는 '얼마나 세게'. 세게 던질수록 빠르고, 크고, 맞으면 더 멀리 밀려난다.
     방향만 맞으면 가까이 있어도 맞는다. 날아가는 높이는 눈에 보이는 포물선일 뿐, 맞는 높이(HIT_Z) 안에서 움직인다. */
  function launch(f, a, c) {
    const boss = f.boss; c = clamp(c, 0, 1);
    const vh = boss ? 420 : 340 + 330 * c, L = boss ? 640 : 540 + 180 * c, T = L / vh, z0 = f.cr * 1.15, A = boss ? 56 : 42 + 24 * c;
    const u = (Math.sqrt(2 * (A - z0)) + Math.sqrt(2 * A)) / T, g = u * u, vz0 = Math.sqrt(2 * g * (A - z0));
    const rad = (boss ? 11 : 7 + 3.2 * c) * (f.big ? 1.4 : f.fan ? 0.85 : 1), angs = boss ? [a - 0.3, a, a + 0.3] : f.fan ? [a - 0.24, a, a + 0.24] : [a];
    f.face = a;
    for (const q of angs) G.shots.push({ x: f.x + Math.cos(q) * (f.cr + 4), y: f.y + Math.sin(q) * (f.cr + 4), z: z0, vx: Math.cos(q) * vh, vy: Math.sin(q) * vh, vz: vz0, g, r: rad, owner: f, team: f.team, spin: 0, power: boss ? 0.5 : f.big ? Math.max(c, 0.85) : c, skin: f.shotSkin, fx: f.shotFx, tt: 0 });
    if (!boss && !f.inf) f.ammo -= 1;
    f.cd = f.ai ? f.ai.cd * (0.85 + Math.random() * 0.3) : f.cdMax;
    f.arm = 0.2; f.squash = 0.12 + c * 0.12;
    burst(f.x + Math.cos(a) * f.cr, f.y + Math.sin(a) * f.cr, 3 + ((c * 6) | 0), '#fff', 'puff', 60 + c * 90, f.cr * 1.2);
    if (human(f)) { G.stat.throws++; if (c >= 0.85) G.stat.strong++; }
    sfx(c > 0.8 ? 'wall' : 'throw');
    if (f.ai) f.ai.wantThrow = false;
  }
  function aiThrow(f) { launch(f, f.inp.aimAngle, f.ai.c); }

  /* ---------- 피격 ---------- */
  function hurt(f, s) {
    if (f.shield > 0) { f.shield = 0; burst(f.x, f.y, 12, ['#9fd8ff', '#fff'], 'star', 150, f.cr * 1.2); text(f.x, f.y, '막았다!', '#3b95e0', f.cr * 2.6); sfx('shield'); return; }
    const pw = s.power || 0;
    f.hp -= 1; f.inv = f.slot === 0 && G.mode === 'adventure' ? 1.0 : 0.7; f.squash = -0.24;
    const m = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / m, uy = s.vy / m, kb = 240 + 340 * pw;
    f.kx = ux * kb; f.ky = uy * kb;                 /* 세게 맞을수록 더 밀려난다 */
    if (pw >= 0.85) f.stagger = 0.35;               /* 아주 세게 맞으면 잠깐 휘청 */
    f.hitT = 0.55 + pw * 0.25; f.splatT = 1.7; f.charging = false; f.charge = 0; f.hitDir = { x: ux, y: uy };
    f.splats = [0, 1, 2].map((i) => ({ ox: -ux * 0.55 + rand(-0.35, 0.35), oy: -uy * 0.3 - 0.15 + rand(-0.3, 0.25), r: 0.2 + i * 0.05 + Math.random() * 0.08 }));
    if (s.owner) { s.owner.hits++; if (human(s.owner)) G.stat.hits++; }
    if (human(f)) G.stat.hurt++;
    if (f.hat !== 'none' && !f.hatLost) {
      f.hatLost = true;
      G.hats.push({ f, id: f.hat, x: f.x, y: f.y, z: f.cr * 1.9, vx: ux * (150 + pw * 100) + rand(-50, 50), vy: uy * (150 + pw * 100) + rand(-50, 50), vz: 300 + rand(0, 90), rot: 0, vr: rand(-10, 10) || 6, R: f.cr, sx: f._sx || 1, life: 2.8 });
    }
    burst(f.x, f.y, 12, ['#fff', '#cfeeff'], 'puff', 170, f.cr * 1.1);
    burst(f.x, f.y, 4, ['#ffd24a', '#ff9ec4'], 'star', 110, f.cr * 2.0);
    text(f.x, f.y, f.boss ? '콰앙!' : pick(['앗!', '으악', '차가워!', '푸앗!']), '#ff5d7a', f.cr * 3.0);
    sfx('hit');
    if (human(f) || human(s.owner)) { G.shake = Math.max(G.shake, 5 + pw * 4); G.freeze = 0.05 + pw * 0.03; if (human(f) && navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* 무시 */ } } }
    if (f.hp <= 0) {
      f.alive = false; f.deadT = 0.9; G.shake = Math.max(G.shake, 8);
      burst(f.x, f.y, 18, ['#ffd24a', '#ff9ec4', '#9fd8ff', '#fff'], 'star', 220, f.cr * 1.2);
      sfx('ko'); text(f.x, f.y, 'KO!', '#ff9a3d', f.cr * 3.2);
      if (f.boss) for (const m of G.fs) if (m !== f && m.team === f.team && m.alive) { m.alive = false; m.deadT = 0.7; burst(m.x, m.y, 10, ['#fff', '#cfeeff'], 'puff', 140, m.cr); }
      if (human(s.owner)) G.stat.kos++;
    }
  }
  /* 장인이 눈을 맞으면 잠깐 눈덩이 만들기가 멈춘다. 끝나면 한동안 무적이라 계속 멈춰 둘 수는 없다 */
  function hitMaker(m, s) {
    const own = s.team === m.team;
    m.hitT = 0.6; m.squash = -0.2; sfx('hit');
    burst(m.x, m.y, 8, ['#fff', '#cfeeff'], 'puff', 120, 30);
    if (m.stun > 0 || m.imm > 0) { text(m.x, m.y, m.imm > 0 ? '톡!' : '앗!', '#8fb3c9', 60); return; }
    m.stun = (own ? 1.6 : 2.2) * (m.guard || 1);
    text(m.x, m.y, own ? '아야! 우리 편이잖아~' : '앗! 잠깐 쉬어요', own ? '#e0a000' : '#ff5d7a', 62);
    if (human(s.owner) && !own) G.stat.makerHits++;
  }

  /* ---------- 이동 / 충돌 ---------- */
  function moveBody(f, dx, dy) {
    f.x = f.x + dx; f.y = clamp(f.y + dy, B.y0, B.y1); f.x = clamp(f.x, B.x0, B.x1);
    const push = (cx, cy, rr) => {
      const ddx = f.x - cx, ddy = f.y - cy, d = Math.hypot(ddx, ddy), min = f.cr * 0.8 + rr;
      if (d < min && d > 0.001) { f.x = cx + (ddx / d) * min; f.y = cy + (ddy / d) * min; }
    };
    for (const o of G.obs) push(o.x, o.y, o.cr);
    for (const w of G.walls) push(w.x, w.y, w.cr);
    for (const m of G.makers) push(m.x, m.y, m.r);
    for (const e of G.fs) {
      if (e === f || !e.alive) continue;
      const ddx = f.x - e.x, ddy = f.y - e.y, d = Math.hypot(ddx, ddy), min = (f.cr + e.cr) * 0.85;
      if (d < min && d > 0.001) { const k = (min - d) * 0.5; f.x += (ddx / d) * k; f.y += (ddy / d) * k; e.x -= (ddx / d) * k * 0.5; e.y -= (ddy / d) * k * 0.5; }
    }
    f.x = clamp(f.x, B.x0, B.x1); f.y = clamp(f.y, B.y0, B.y1);
    if (!G.rule.free && !f.isMaker && f.ai) f.x = f.team === 0 ? Math.min(f.x, MID + 22) : Math.max(f.x, MID - 22);   /* AI는 자기 진영을 지킨다 (사람은 상대 진영까지 넘어갈 수 있다) */
  }

  function stepFighter(f, dt, calm) {
    const inp = f.inp;
    f.cd = Math.max(0, f.cd - dt); f.wallCd = Math.max(0, f.wallCd - dt); f.inv = Math.max(0, f.inv - dt); f.shield = Math.max(0, f.shield - dt);
    f.speedT = Math.max(0, f.speedT - dt); f.arm = Math.max(0, f.arm - dt); f.squash *= Math.max(0, 1 - dt * 11); f.stagger = Math.max(0, f.stagger - dt);
    f.hitT = Math.max(0, f.hitT - dt); f.splatT = Math.max(0, f.splatT - dt);
    let mx = calm || f.stagger > 0 ? 0 : inp.mx, my = calm || f.stagger > 0 ? 0 : inp.my; const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    const sp = f.speed * (f.speedT > 0 ? 1.4 : 1) * (f.charging ? 0.55 : 1), k = Math.min(1, dt * 14);
    f.vx += (mx * sp - f.vx) * k; f.vy += (my * sp - f.vy) * k;
    f.moving = m > 0.12;
    if (f.moving) f.walkT += dt;
    f.kx *= Math.max(0, 1 - dt * 9); f.ky *= Math.max(0, 1 - dt * 9);
    moveBody(f, (f.vx + f.kx) * dt, (f.vy + f.ky) * dt);
    let target = null;
    if (f.ai) target = inp.aimAngle;
    else if (f.charging) target = f.aimA;
    else if (inp.sa && !calm) target = Math.atan2(inp.sa.y, inp.sa.x);
    else if (inp.aim && !calm) target = Math.atan2(inp.aim.y - f.y, inp.aim.x - f.x);
    else if (f.moving) target = Math.atan2(my, mx);
    if (target !== null) f.face += angDiff(target, f.face) * Math.min(1, dt * 16);
    if (calm) { f.charging = false; f.charge = 0; }
    if (!calm && f.alive) {
      /* 우리 팀 눈덩이 더미에 가까이 가면 눈덩이를 하나씩 집는다 */
      const mk = !f.inf && makerOf(f.team);
      if (mk && mk.pile > 0 && f.ammo < f.maxAmmo && Math.hypot(f.x - mk.px, f.y - mk.py) < PILE_R + f.cr) {
        f.takeT -= dt;
        if (f.takeT <= 0) {
          f.takeT = TAKE_T; f.ammo++; mk.pile--; sfx('pickup'); burst(mk.px, mk.py, 3, '#fff', 'puff', 50, 14);
          if (human(f)) G.stat.picked++;
          if (human(f) && f.ammo === f.maxAmmo) text(f.x, f.y, '가득!', '#3b95e0', f.cr * 2.6);
        }
      } else f.takeT = 0;
      if (f.ai) { if (inp.throw && f.cd <= 0 && (f.ammo > 0 || f.inf)) aiThrow(f); }
      else {
        /* 사람: 누르고 있으면 힘이 차고, 떼면 던진다 (취소 신호가 있으면 던지지 않는다) */
        const can = f.ammo > 0 && f.cd <= 0;
        if (inp.hold && can) {
          f.charging = true; f.charge = Math.min(1, f.charge + dt / f.chargeT); f.aimA = humanAim(f);
          if (f.charge >= 1 && !f.maxed) { f.maxed = true; sfx('count'); }
        } else if (f.charging) {
          if (!inp.hold && !inp.cancel && can) launch(f, f.aimA, f.charge);
          f.charging = false; f.charge = 0; f.maxed = false;
        }
      }
      if (inp.wall && f.wallCd <= 0 && f.ammo >= 2 && !f.boss) { buildWall(f); if (f.ai) f.ai.wantWall = false; }
    }
  }
  function stepMaker(m, dt) {
    m.hitT = Math.max(0, m.hitT - dt); m.squash *= Math.max(0, 1 - dt * 9); m.arm = Math.max(0, m.arm - dt);
    if (m.stun > 0) { m.stun -= dt; if (m.stun <= 0) { m.stun = 0; m.imm = 2.5; } return; }
    m.imm = Math.max(0, m.imm - dt);
    if (m.pile < m.cap) {
      m.prog += dt / m.rate;
      if (m.prog >= 1) { m.prog = 0; m.pile++; m.squash = 0.14; m.arm = 0.25; burst(m.px, m.py, 4, ['#fff', '#dff3fb'], 'puff', 60, 22); }
    } else m.prog = 0;
  }


  /* ---------- 대왕 기술 ---------- */
  const SKCD = { shot: 0, fan: 2.6, burst: 5, ring: 6.5, spiral: 8, dash: 6.5, bomb: 5.5, heavy: 5, summon: 17, blink: 7.5, shield: 12, wall: 9 };
  function aimAt(f, tg, lead) {
    const d = Math.hypot(tg.x - f.x, tg.y - f.y) || 1, t = (d / 420) * lead;
    return Math.atan2(tg.y + (tg.vy || 0) * t - f.y, tg.x + (tg.vx || 0) * t - f.x);
  }
  function bossShot(f, a, o) {
    o = o || {}; const vh = (o.vh || 420) * (f.bk ? 0.8 + 0.022 * f.bk.wk : 1), L = o.L || 640, T = L / vh, z0 = f.cr * 1.15, A = o.A || 56;
    const u = (Math.sqrt(2 * (A - z0)) + Math.sqrt(2 * A)) / T, g = u * u, vz0 = Math.sqrt(2 * g * (A - z0));
    G.shots.push({ x: f.x + Math.cos(a) * (f.cr + 4), y: f.y + Math.sin(a) * (f.cr + 4), z: z0, vx: Math.cos(a) * vh, vy: Math.sin(a) * vh, vz: vz0, g, r: o.r || 10, owner: f, team: f.team, spin: 0, power: o.pow === undefined ? 0.5 : o.pow, skin: f.shotSkin, fx: f.shotFx, tt: 0, bomb: !!o.bomb });
    f.arm = 0.2; f.squash = 0.14;
  }
  function bombSplash(s) {
    const o = s.owner; if (!o) return;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.4;
      G.shots.push({ x: s.x, y: s.y, z: 10, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, vz: 110, g: 700, r: 7, owner: o, team: o.team, spin: 0, power: 0.4, skin: o.shotSkin, fx: 'none', tt: 0 });
    }
    burst(s.x, s.y, 14, ['#fff', '#ffd24a'], 'star', 200, 14); sfx('wall'); G.shake = Math.max(G.shake, 5);
    G.parts.push({ x: s.x, y: s.y, z: 0, vz: 0, vx: 0, vy: 0, life: 0.5, max: 0.5, r: 60, col: 'rgba(255,200,80,.8)', kind: 'ring', rot: 0 });
  }
  function bossPick(f) {
    const b = f.bk, ok = []; let tot = 0;
    const minions = G.fs.filter((m) => m.alive && m.minion && m.team === f.team).length;
    for (const k of Object.keys(b.def.skills)) {
      if ((b.cd[k] || 0) > 0) continue;
      if (k === 'summon' && minions >= 2 + b.rage) continue;
      if (k === 'shield' && f.shield > 0) continue;
      if (k === 'wall' && G.walls.filter((w) => w.owner === f).length >= 2) continue;
      ok.push([k, b.def.skills[k]]); tot += b.def.skills[k];
    }
    if (!ok.length) return 'shot';
    let r = Math.random() * tot; for (const o of ok) { r -= o[1]; if (r <= 0) return o[0]; }
    return ok[0][0];
  }
  function bossBlink(f, tg) {
    for (let i = 0; i < 14; i++) {
      const x = rand(W * 0.52, W - 110), y = rand(B.y0 + 50, B.y1 - 50);
      if (Math.hypot(x - tg.x, y - tg.y) < 200) continue;
      if (G.obs.some((o) => Math.hypot(o.x - x, o.y - y) < o.cr + f.cr + 6)) continue;
      burst(f.x, f.y, 14, ['#c79bff', '#fff', '#9fd8ff'], 'star', 180, f.cr * 1.4); f.x = x; f.y = y; f.inv = Math.max(f.inv, 0.2);
      burst(f.x, f.y, 14, ['#c79bff', '#fff', '#9fd8ff'], 'star', 180, f.cr * 1.4); sfx('shield'); return;
    }
  }
  function bossSummon(f) {
    const b = f.bk, alive = G.fs.filter((m) => m.alive && m.minion && m.team === f.team).length, n = Math.min(2 + b.rage - alive, 2);
    for (let i = 0; i < n; i++) {
      const x = clamp(f.x - 70, B.x0 + 30, B.x1 - 30), y = clamp(f.y + (i ? 80 : -80), B.y0 + 30, B.y1 - 30);
      const m = makeF({ team: 1, x, y, char: 'frost', hat: 'none', leg: b.wk, lh: 'spikes', scarf: SB.LEG[b.wk - 1].mid, shotSkin: 'frost' + b.wk, scale: 0.88, hp: 1 + (b.wk >= 6 ? 1 : 0), maxHp: 1 + (b.wk >= 6 ? 1 : 0), speed: 135, face: Math.PI, ai: makeAI(0.2 + b.wk * 0.04, { cd: 2.3 }), inp: mkInp(), inf: true, minion: true });
      G.fs.push(m); burst(x, y, 12, ['#fff', '#ffd24a', '#ff9ec4'], 'star', 150, 20); G.shake = Math.max(G.shake, 3);
    }
    sfx('pickup');
  }
  function bossWalls(f, tg) {
    const a = Math.atan2(tg.y - f.y, tg.x - f.x);
    for (const off of [-1, 1]) {
      const x = f.x + Math.cos(a) * (f.cr + 46) + -Math.sin(a) * off * 40, y = f.y + Math.sin(a) * (f.cr + 46) + Math.cos(a) * off * 40;
      if (x < B.x0 || x > B.x1 || y < B.y0 || y > B.y1 || G.obs.some((o) => Math.hypot(o.x - x, o.y - y) < o.cr + 20)) continue;
      G.walls.push({ x, y, cr: 18, hp: 3, life: 12, owner: f, pop: 1, h: H_WALL, ang: a }); burst(x, y, 8, '#fff', 'puff', 90, 16);
    }
    sfx('wall');
  }
  function bossCast(f, name, tg) {
    const b = f.bk, R = b.rage, at = (t, fn) => b.q.push({ t, fn }), ang = (l) => aimAt(f, tg, l === undefined ? 0.7 : l) + rand(-1, 1) * (0.2 - 0.014 * b.wk);
    const warn = (txt, col) => { text(f.x, f.y, txt, col || '#ff7a00', f.cr * 3.4); sfx('count'); G.parts.push({ x: f.x, y: f.y, z: 0, vz: 0, vx: 0, vy: 0, life: 0.55, max: 0.55, r: f.cr * 2.6, col: 'rgba(255,140,40,.85)', kind: 'ring', rot: 0 }); };
    switch (name) {
      case 'fan': { const n = 3 + 2 * R; warn('❄️'); at(0.4, () => { const a = ang(); for (let i = 0; i < n; i++) bossShot(f, a + (i - (n - 1) / 2) * 0.27, {}); sfx('throw'); }); b.busy = 0.8; break; }
      case 'burst': { const n = 5 + 2 * R; warn('연발!'); for (let i = 0; i < n; i++) at(0.45 + i * 0.13, () => { bossShot(f, ang(0.6) + rand(-0.06, 0.06), { vh: 470, r: 8 }); sfx('throw'); }); b.busy = 0.5 + n * 0.13 + 0.2; break; }
      case 'ring': { const n = 10 + 4 * R, a0 = rand(0, TAU); warn('사방!'); at(0.65, () => { for (let i = 0; i < n; i++) bossShot(f, a0 + (i / n) * TAU, { vh: 280, L: 520, r: 9 }); sfx('wall'); G.shake = Math.max(G.shake, 4); }); b.busy = 1.1; break; }
      case 'spiral': { const n = 16 + 4 * R, a0 = rand(0, TAU); warn('빙글!'); for (let i = 0; i < n; i++) at(0.45 + i * 0.09, () => { const a = a0 + i * 0.55; bossShot(f, a, { vh: 300, L: 560, r: 8 }); if (R > 0) bossShot(f, a + Math.PI, { vh: 300, L: 560, r: 8 }); }); b.busy = 0.45 + n * 0.09 + 0.3; break; }
      case 'dash': warn('돌진!', '#ff3b3b'); at(0.75, () => { const a = aimAt(f, tg, 0); b.dash = { t: 0.6, dx: Math.cos(a), dy: Math.sin(a), hit: false }; sfx('wall'); }); b.busy = 1.6; break;
      case 'bomb': { warn('폭탄!'); const n = 1 + (R > 0 ? 1 : 0); for (let i = 0; i < n; i++) at(0.55 + i * 0.4, () => { const d = clamp(Math.hypot(tg.x - f.x, tg.y - f.y), 200, 560); bossShot(f, aimAt(f, tg, 0), { vh: 250, L: d, A: 120, r: 15, pow: 0.8, bomb: true }); sfx('throw'); }); b.busy = 1.0 + n * 0.2; break; }
      case 'heavy': warn('꽉 잡아!', '#ff3b3b'); at(0.65, () => { bossShot(f, ang(), { vh: 540, L: 720, r: 17, pow: 1 }); sfx('wall'); G.shake = Math.max(G.shake, 5); }); b.busy = 1.1; break;
      case 'summon': warn('졸개 소환!', '#d561d6'); at(0.7, () => bossSummon(f)); b.busy = 1.3; break;
      case 'blink': warn('✨', '#c79bff'); at(0.4, () => { bossBlink(f, tg); at(0.25, () => { const a = ang(), n = 3 + 2 * R; for (let i = 0; i < n; i++) bossShot(f, a + (i - (n - 1) / 2) * 0.24, {}); sfx('throw'); }); }); b.busy = 1.2; break;
      case 'shield': f.shield = 6; text(f.x, f.y, '방어막!', '#3b95e0', f.cr * 3.2); burst(f.x, f.y, 14, ['#9fd8ff', '#fff'], 'star', 170, f.cr * 1.3); sfx('shield'); b.busy = 0.6; break;
      case 'wall': warn('벽 쌓기!', '#8fbfe6'); at(0.4, () => bossWalls(f, tg)); b.busy = 0.9; break;
      default: at(0.25, () => { bossShot(f, ang(), {}); sfx('throw'); }); b.busy = 0.6;
    }
  }
  function bossStep(f, dt) {
    const b = f.bk, inp = f.inp; inp.throw = false; inp.wall = false;
    for (const k of Object.keys(b.cd)) b.cd[k] = Math.max(0, b.cd[k] - dt);
    const th = b.def.rage || [];
    while (b.rage < th.length && f.hp / f.maxHp <= th[b.rage]) {
      b.rage++; f.speed *= 1.12; b.q.length = 0; b.busy = 0.8; b.dash = null;
      text(f.x, f.y, '분노!!', '#ff3b3b', f.cr * 3.6); burst(f.x, f.y, 22, ['#ff7a3d', '#ffd24a', '#fff'], 'star', 240, f.cr * 1.6); G.shake = Math.max(G.shake, 9); sfx('ko');
    }
    const tg = nearestFoe(f); if (!tg) return;
    for (let i = b.q.length - 1; i >= 0; i--) { const e = b.q[i]; e.t -= dt; if (e.t <= 0) { b.q.splice(i, 1); e.fn(); } }
    if (b.dash) {
      const d = b.dash; d.t -= dt; inp.mx = inp.my = 0; f.face = Math.atan2(d.dy, d.dx); f.moving = true;
      moveBody(f, d.dx * 560 * dt, d.dy * 560 * dt);
      if (Math.random() < 0.6) burst(f.x, f.y, 1, '#fff', 'puff', 40, 8);
      if (!d.hit) for (const h of G.fs) if (h.alive && h.team !== f.team && h.inv <= 0 && Math.hypot(h.x - f.x, h.y - f.y) < f.cr + h.cr) { d.hit = true; hurt(h, { vx: d.dx * 500, vy: d.dy * 500, power: 0.9, owner: f }); }
      if (d.t <= 0) { b.dash = null; f.stagger = 0.5; }
      return;
    }
    if (b.busy > 0) { b.busy -= dt; inp.mx = inp.my = 0; return; }
    b.gcd -= dt;
    if (b.gcd <= 0 && f.stagger <= 0) {
      const name = bossPick(f); bossCast(f, name, tg);
      b.cd[name] = SKCD[name] * Math.pow(0.8, b.rage); b.gcd = b.def.cd * Math.pow(0.75, b.rage);
    }
  }

  /* ---------- AI ---------- */
  /* 날아오는 눈덩이가 내 몸 높이로 가까이 지나가는지 본다 (높이 넘어가는 공은 무시) */
  function incoming(f) {
    for (const s of G.shots) {
      if (s.team === f.team) continue;
      const tl = (s.vz + Math.sqrt(s.vz * s.vz + 2 * s.g * s.z)) / s.g;
      const px = s.x - f.x, py = s.y - f.y, vv = s.vx * s.vx + s.vy * s.vy;
      const t = clamp(-(px * s.vx + py * s.vy) / vv, 0, Math.min(tl, 0.7));
      const z = s.z + s.vz * t - 0.5 * s.g * t * t;
      if (z > HIT_Z) continue;
      const cx = px + s.vx * t, cy = py + s.vy * t, d = Math.hypot(cx, cy);
      if (d < f.cr + 16) { const m = Math.hypot(s.vx, s.vy); return d < 2 ? { x: -s.vy / m, y: s.vx / m } : { x: -cx / d, y: -cy / d }; }
    }
    return null;
  }
  function aiUpdate(f, dt) {
    const a = f.ai, inp = f.inp, mk = makerOf(f.team), emk = makerOf(1 - f.team);
    a.jit = Math.max(0, a.jit - dt); a.t -= dt; a.startT = Math.max(0, a.startT - dt);
    const foe = nearestFoe(f);
    if (!foe && !emk) { inp.mx = inp.my = 0; inp.throw = false; return; }
    /* 지금 노리는 대상 (상대 또는 상대 장인) */
    let tg = a.tgt && (a.tgt.isMaker || a.tgt.alive) ? a.tgt : (foe || emk);
    const dx0 = tg.x - f.x, dy0 = tg.y - f.y, d0 = Math.hypot(dx0, dy0) || 1;
    const vh = f.boss ? 420 : 340 + 330 * a.c, tt = d0 / vh;
    const px = tg.x + (tg.vx || 0) * tt * a.lead, py = tg.y + (tg.vy || 0) * tt * a.lead;
    inp.aimAngle = Math.atan2(py - f.y, px - f.x) + a.errOff;
    if (a.t <= 0) {
      a.t = a.react * (0.8 + Math.random() * 0.5);
      a.errOff = rand(-a.err, a.err); a.c = clamp(a.pow + rand(-0.25, 0.25), 0, 1);
      /* 대상 고르기: 보통은 가장 가까운 상대, 가끔(또는 상대가 안 보이면) 상대 장인을 노린다 */
      tg = foe; let los = foe ? clearLine(f.x, f.y, foe.x, foe.y) : false;
      if (emk && Math.hypot(emk.x - f.x, emk.y - f.y) < 560 && clearLine(f.x, f.y, emk.x, emk.y) && (!los || Math.random() < a.harass)) { tg = emk; los = true; }
      a.tgt = tg; a.los = los;
      const th = incoming(f);
      if (Math.random() < 0.3) a.strafe *= -1;
      const moved = Math.hypot(f.x - a.lx, f.y - a.ly); a.lx = f.x; a.ly = f.y;
      if (a.wasMoving && moved < 6) { a.strafe *= -1; a.jit = 0.9; a.jx = rand(-1, 1); a.jy = rand(-1, 1); }
      const dx = (tg ? tg.x : f.x) - f.x, dy = (tg ? tg.y : f.y) - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, qx = -uy, qy = ux;
      let mx = 0, my = 0;
      /* 눈덩이가 없으면 우리 더미로 가서 집어 온다 */
      const needFetch = mk && !f.inf && (f.ammo === 0 || (f.ammo < f.maxAmmo && mk.pile >= 2 && (!los || f.ammo <= 1)));
      if (needFetch && mk.pile > 0) {
        a.mode = 'fetch';
        const h = Math.hypot(mk.px - f.x, mk.py - f.y); if (h > 8) { mx = (mk.px - f.x) / h; my = (mk.py - f.y) / h; }
      } else if (mk && !f.inf && f.ammo === 0) {
        a.mode = 'wait'; const h = Math.hypot(mk.px + mk.dir * 40 - f.x, mk.py - f.y); if (h > 30) { mx = (mk.px + mk.dir * 40 - f.x) / h; my = (mk.py - f.y) / h; } else { mx = qx * a.strafe * 0.5; my = qy * a.strafe * 0.5; }
      } else {
        a.mode = 'fight';
        if (a.jit > 0) { mx = a.jx; my = a.jy; }
        else {
          if (!los) { mx = ux * 0.6 + qx * a.strafe * 0.9; my = uy * 0.6 + qy * a.strafe * 0.9; }
          else if (d > a.ideal + 60) { mx = ux; my = uy; }
          else if (d < a.ideal - 80) { mx = -ux; my = -uy; }
          mx += qx * a.strafe * 0.65; my += qy * a.strafe * 0.65;
        }
      }
      if (th && Math.random() < a.dodge) { mx = th.x * 1.5; my = th.y * 1.5; }
      const m = Math.hypot(mx, my); if (m > 0.01) { mx /= m; my /= m; }
      a.mx = mx * a.sp; a.my = my * a.sp; a.wasMoving = m > 0.05;
      a.wantThrow = a.startT <= 0 && a.mode !== 'fetch' && los && (f.ammo > 0 || f.inf) && d < 600 && Math.random() < a.aggr;
      if (a.wall > 0 && f.ammo >= 3 && f.wallCd <= 0 && (th || Math.random() < 0.04) && Math.random() < a.wall) a.wantWall = true;
    }
    inp.mx = a.mx; inp.my = a.my; inp.throw = a.wantThrow; inp.wall = a.wantWall;
  }

  /* ---------- 업데이트 ---------- */
  function step(dt, calm) {
    for (const f of G.fs) {
      if (!f.alive) { f.deadT = Math.max(0, f.deadT - dt); continue; }
      if (f.ai && !calm) { aiUpdate(f, dt); if (f.bk) bossStep(f, dt); }
      stepFighter(f, dt, calm);
    }
    if (!calm) for (const m of G.makers) stepMaker(m, dt);
    for (let i = G.shots.length - 1; i >= 0; i--) {
      const s = G.shots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vz -= s.g * dt; s.z += s.vz * dt; s.spin += dt * 12; if (s.fx && s.fx !== 'none') trail(s, dt);
      let dead = s.x < 14 || s.x > W - 14 || s.y < 84 || s.y > H - 12;
      if (!dead) for (const o of G.obs) if (s.z < o.h && Math.hypot(s.x - o.x, s.y - o.y) < o.cr + s.r * 0.6) { burst(s.x, s.y, 5, '#fff', 'puff', 80, s.z); sfx('splat'); dead = true; break; }
      if (!dead) for (const w of G.walls) if (s.z < w.h && Math.hypot(s.x - w.x, s.y - w.y) < w.cr + s.r * 0.6) { w.hp--; w.pop = 1; burst(s.x, s.y, 7, ['#fff', '#cfeeff'], 'puff', 100, s.z); sfx('wallhit'); dead = true; if (w.hp <= 0) { burst(w.x, w.y, 14, ['#fff', '#cfeeff'], 'puff', 160, 16); G.walls.splice(G.walls.indexOf(w), 1); } break; }
      if (!dead) for (const m of G.makers) if (s.z < 56 && Math.hypot(s.x - m.x, s.y - m.y) < m.r + s.r * 0.7) { hitMaker(m, s); dead = true; break; }
      if (!dead) for (const f of G.fs) {
        if (!f.alive || f.team === s.team || f.inv > 0) continue;
        if (s.z < HIT_Z && Math.hypot(s.x - f.x, s.y - f.y) < f.cr * 0.92 + s.r) { hurt(f, s); dead = true; break; }
      }
      if (!dead && s.z <= 0) { burst(s.x, s.y, 8, ['#fff', '#dff3fb'], 'puff', 90, 3); G.parts.push({ x: s.x, y: s.y, z: 0, vz: 0, vx: 0, vy: 0, life: 0.35, max: 0.35, r: 9, col: 'rgba(200,232,246,.7)', kind: 'ring', rot: 0 }); sfx('splat'); dead = true; }
      if (dead && s.bomb) bombSplash(s);
      if (dead) G.shots.splice(i, 1);
    }
    for (let i = G.hats.length - 1; i >= 0; i--) {   /* 벗겨진 모자: 튕기며 떨어진다 */
      const h = G.hats[i]; h.life -= dt; h.vz -= 900 * dt; h.z += h.vz * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt;
      if (h.z <= 0) { h.z = 0; if (h.vz < -90) { h.vz = -h.vz * 0.4; h.vx *= 0.6; h.vy *= 0.6; h.vr *= 0.5; } else { h.vz = 0; h.vx = h.vy = 0; h.vr = 0; } }
      h.x = clamp(h.x, B.x0, B.x1); h.y = clamp(h.y, B.y0, B.y1);
      if (h.life <= 0) {
        h.f.hatLost = false; G.hats.splice(i, 1);
        burst(h.x, h.y, 8, ['#fff4a8', '#fff'], 'star', 120, h.z + 12);
        if (h.f.alive) { burst(h.f.x, h.f.y, 8, ['#fff4a8', '#fff'], 'star', 110, h.f.cr * 2.2); text(h.f.x, h.f.y, '쓱!', '#e0a000', h.f.cr * 2.8); }
      }
    }
    for (let i = G.walls.length - 1; i >= 0; i--) { const w = G.walls[i]; w.life -= dt; w.pop = Math.max(0, w.pop - dt * 6); if (w.life <= 0) { burst(w.x, w.y, 8, '#fff', 'puff', 80, 16); G.walls.splice(i, 1); } }
    for (let i = G.pickups.length - 1; i >= 0; i--) {
      const p = G.pickups[i]; p.life -= dt; let taken = false;
      for (const f of G.fs) {
        if (!f.alive || Math.hypot(f.x - p.x, f.y - p.y) > f.cr + 14) continue;
        taken = true; sfx('pickup');
        if (p.type === 'heart') { if (f.hp < f.maxHp) { f.hp++; text(f.x, f.y, '+1', '#ff5d7a', f.cr * 2.6); } else text(f.x, f.y, '튼튼!', '#ff5d7a', f.cr * 2.6); }
        else if (p.type === 'shield') { f.shield = 5; text(f.x, f.y, '보호막!', '#3b95e0', f.cr * 2.6); }
        else { f.speedT = 6; text(f.x, f.y, '빨라졌다!', '#e0a000', f.cr * 2.6); }
        burst(p.x, p.y, 10, ['#fff4a8', '#fff'], 'star', 120, 22); break;
      }
      if (taken || p.life <= 0) G.pickups.splice(i, 1);
    }
    if (G.mode !== 'demo') {
      G.spawnT -= dt;
      if (G.spawnT <= 0) {
        G.spawnT = rand(9, 13);
        if (G.pickups.length < 2) {
          const types = ['heart', 'heart', 'shield', 'speed'];
          for (let k = 0; k < 20; k++) {
            const x = rand(B.x0 + 160, B.x1 - 160), y = rand(B.y0 + 30, B.y1 - 30);
            if (G.obs.some((o) => Math.hypot(o.x - x, o.y - y) < o.cr + 30)) continue;
            G.pickups.push({ x, y, type: pick(types), life: 12 }); break;
          }
        }
      }
    }
  }

  /* ---------- 라운드 끝 ---------- */
  const teamAlive = (t) => G.fs.some((f) => f.team === t && f.alive);
  const teamHp = (t) => G.fs.filter((f) => f.team === t && f.alive).reduce((a, f) => a + f.hp, 0);
  function finish(winTeam) {
    G.state = 'roundEnd'; G.endT = 1.8; G.winTeam = winTeam;
    const adv = G.mode === 'adventure', opp = G.cfg.opp;
    if (adv) { G.banner = { text: winTeam === 0 ? '승리!' : '아쉬워요…', col: winTeam === 0 ? '#ff7aa8' : '#6a8fb0', t: 0 }; sfx(winTeam === 0 ? 'win' : 'lose'); }
    else {
      if (winTeam >= 0) G.rounds[winTeam]++;
      const txt = winTeam < 0 ? '무승부' : opp === 'friend' ? (winTeam === 0 ? '1P 승리!' : '2P 승리!') : winTeam === 0 ? '우리 팀 승리!' : '상대 팀 승리';
      G.banner = { text: txt, col: winTeam === 1 ? '#f0627a' : '#3b95e0', t: 0 };
      sfx(winTeam < 0 ? 'lose' : (opp === 'friend' || winTeam === 0) ? 'win' : 'lose');
    }
    if (winTeam === 0 || (!adv && winTeam === 1 && opp === 'friend')) {
      const who = G.fs.find((f) => f.team === winTeam && f.alive);
      for (let i = 0; i < 70; i++) G.parts.push({ x: rand(100, W - 100), y: rand(70, 160), vx: rand(-40, 40), vy: rand(20, 120), life: 1.8, max: 1.8, r: rand(3, 5), col: pick(['#ff7aa8', '#ffd24a', '#6fd3ff', '#9be29b', '#c79bff']), kind: 'conf', rot: rand(0, 6) });
      if (who) burst(who.x, who.y, 14, ['#ffd24a', '#fff'], 'star', 200, who.cr * 1.4);
    }
  }
  function nextAfterEnd() {
    if (G.mode === 'adventure') {
      const p = G.fs[0]; G.state = 'over';
      if (G.onEnd) G.onEnd({ mode: 'adventure', stage: G.stage, win: G.winTeam === 0, hpLeft: p.hp, maxHp: p.maxHp, hits: p.hits, stat: G.stat, cfg: G.cfg });
      return;
    }
    /* 자유게임: 한 판이 끝날 때마다 기록하고, 계속할지 메뉴로 나갈지 묻는다 */
    G.state = 'over';
    if (G.onEnd) G.onEnd({ mode: 'versus', winner: G.winTeam, rounds: G.rounds.slice(), roundNo: G.roundNo, hits: G.stat.hits, stat: G.stat, cfg: G.cfg });
  }
  G.nextRound = () => { G.roundNo++; G.paused = false; G.stat = newStat(); setupRound(); };
  function checkEnd() {
    if (G.mode === 'adventure') {
      const p = G.fs[0];
      if (!p.alive) finish(1); else if (!teamAlive(1)) finish(0); else if (G.timeLeft <= 0) finish(1);
    } else if (G.mode === 'versus') {
      const a0 = teamAlive(0), a1 = teamAlive(1);
      if (!a0 || !a1) finish(a0 ? 0 : a1 ? 1 : -1);
      else if (G.timeLeft <= 0) { const h0 = teamHp(0), h1 = teamHp(1); finish(h0 > h1 ? 0 : h1 > h0 ? 1 : -1); }
    }
  }

  G.update = (dt) => {
    G.t += dt;
    for (const f of G.flakes) { f.y += f.v * dt; f.x += Math.sin(G.t * 0.8 + f.ph) * 8 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } }
    if (G.paused) return;
    if (G.freeze > 0) { G.freeze -= dt; return; }
    G.shake = Math.max(0, G.shake - dt * 28);
    if (G.banner) G.banner.t += dt;
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const p = G.parts[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'conf') { p.vy += 60 * dt; p.vx *= 0.99; } else if (p.kind === 'tr') { p.vx *= 0.9; p.vy *= 0.9; if (p.shape === 'bubble') p.z += 22 * dt; } else { p.vx *= 0.94; p.vy *= 0.94; if (p.kind !== 'ring') { p.z += p.vz * dt; p.vz -= 420 * dt; if (p.z < 0) { p.z = 0; p.vz = 0; } } }
      if (p.life <= 0) G.parts.splice(i, 1);
    }
    for (let i = G.texts.length - 1; i >= 0; i--) { const q = G.texts[i]; q.life -= dt; q.z += 38 * dt; if (q.life <= 0) G.texts.splice(i, 1); }
    switch (G.state) {
      case 'demo': {
        step(dt, false);
        if (G.fs.some((f) => !f.alive)) { G.endT += dt; if (G.endT > 1.6) G.startDemo(); }
        break;
      }
      case 'countdown': {
        G.cd -= dt;
        const num = Math.ceil(G.cd);
        if (num !== G.lastNum && num >= 1) { G.lastNum = num; sfx('count'); }
        for (const f of G.fs) f.moving = false;
        if (G.cd <= 0) { G.state = 'play'; G.goT = 0.8; sfx('go'); }
        break;
      }
      case 'play': {
        G.goT = Math.max(0, G.goT - dt); G.timeLeft = Math.max(0, G.timeLeft - dt); G.stat.time += dt;
        step(dt, false); checkEnd();
        break;
      }
      case 'roundEnd': {
        step(dt * 0.6, true); G.endT -= dt;
        if (G.endT <= 0) nextAfterEnd();
        break;
      }
      default: break;
    }
  };

  /* ---------- 그리기 ---------- */
  function label(c, s, x, y, size, fill, align, stroke) {
    c.font = '900 ' + size + 'px "Jua","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';
    c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = size * 0.28; c.strokeStyle = stroke || '#fff'; c.strokeText(s, x, y);
    c.fillStyle = fill; c.fillText(s, x, y);
  }
  function hudSide(c, f, x, align, tag, tagCol) {
    const dir = align === 'left' ? 1 : -1;
    label(c, tag, x + (dir > 0 ? 0 : 0), 22, 17, tagCol, align);
    const n = f.maxHp, gap = 21;
    for (let i = 0; i < n; i++) {
      const hx = dir > 0 ? x + 10 + i * gap : x - 10 - i * gap;
      art.heart(c, hx, 45, 10);
      if (i < f.hp) { c.fillStyle = '#ff5d7a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); } else { c.fillStyle = 'rgba(120,150,175,.35)'; c.fill(); }
    }
    for (let i = 0; i < f.maxAmmo; i++) {
      const ax = dir > 0 ? x + 8 + i * 17 : x - 8 - i * 17;
      art.circ(c, ax, 66, 6.2, i < f.ammo ? '#8fd0ff' : 'rgba(255,255,255,.2)', i < f.ammo ? '#3b86c0' : 'rgba(111,168,207,.35)', 1.8);
    }
  }
  /* 시뮬 좌표(x,y,높이z)를 화면 좌표로: 3D면 카메라 투영, 2D(예비)면 높이만큼 위로 */
  const P = (x, y, z) => (SB.r3d && SB.r3d.ok ? SB.r3d.proj(x, y, z || 0) : { x, y: y - (z || 0) * 0.85, s: 1 });

  G.draw = (c, t) => {
    const d3 = SB.r3d && SB.r3d.ok;
    if (d3) { SB.r3d.render(G, t); c.clearRect(0, 0, W, H); }
    else {
      if (G.bg) c.drawImage(G.bg, 0, 0, W, H);
      c.save();
      if (G.shake > 0.3) c.translate(rand(-1, 1) * G.shake, rand(-1, 1) * G.shake);
      const list = [];
      for (const s of G.shots) art.shotShadow(c, s);
      for (const h of G.hats) list.push({ y: h.y, k: 4, o: h });
      for (const o of G.obs) list.push({ y: o.y + 8, k: 0, o });
      for (const w of G.walls) list.push({ y: w.y, k: 1, o: w });
      for (const f of G.fs) if (f.alive || f.deadT > 0) list.push({ y: f.y, k: 2, o: f });
      for (const p of G.pickups) list.push({ y: p.y - 40, k: 3, o: p });
      list.sort((a, b) => a.y - b.y);
      for (const it of list) {
        if (it.k === 0) art.obstacle(c, it.o); else if (it.k === 1) art.wall(c, it.o, t); else if (it.k === 2) art.fighter(c, it.o, t); else if (it.k === 4) art.hatFly(c, it.o, t); else art.pickup(c, it.o, t);
      }
      for (const s of G.shots) art.shot(c, s);
      for (const f of G.fs) art.pips(c, f);
      for (const m of G.makers) { art.fighter(c, m, t); for (let i = 0; i < m.pile; i++) art.circ(c, m.px + ((i % 4) - 1.5) * 12, m.py + ((i / 4) | 0) * 10 - 6, 6, '#fff', '#8fc3de', 1.4); }
    }
    if (d3) for (const f of G.fs) if (f.alive) pipsAt(c, f);
    makersOverlay(c, t);
    for (const f of G.fs) if (f.alive && f.slot >= 0 && f.inp) drawAim(c, f, t);
    for (const p of G.parts) {
      const a = clamp(p.life / (p.kind === 'conf' ? 0.6 : 0.4), 0, 1);
      c.globalAlpha = a;
      if (p.kind === 'conf') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + t * 6); c.fillStyle = p.col; c.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); c.restore(); continue; }
      const q = P(p.x, p.y, p.z || 0), s = q.s;
      if (p.kind === 'ring') { const k = 1 - p.life / p.max, rr = (p.r + k * 22) * s; art.ell(c, q.x, q.y, rr, rr * (d3 ? 0.55 : 0.45), null, 'rgba(180,222,242,.9)', 2.4); }
      else if (p.kind === 'tr') {
        const k = p.life / p.max, rr = p.r * 1.3 * (0.55 + k * 0.7) * s * (d3 ? 1.15 : 1);
        if (p.shape === 'star') art.sparkle(c, q.x, q.y, rr * 1.7, p.col);
        else if (p.shape === 'heart') { c.fillStyle = p.col; c.beginPath(); c.moveTo(q.x, q.y + rr * 0.9); c.bezierCurveTo(q.x - rr * 1.6, q.y - rr * 0.1, q.x - rr * 0.7, q.y - rr * 1.3, q.x, q.y - rr * 0.4); c.bezierCurveTo(q.x + rr * 0.7, q.y - rr * 1.3, q.x + rr * 1.6, q.y - rr * 0.1, q.x, q.y + rr * 0.9); c.fill(); }
        else if (p.shape === 'bubble') { art.ell(c, q.x, q.y, rr * 1.2, rr * 1.2, 'rgba(230,247,255,.35)', p.col, 1.4); }
        else art.circ(c, q.x, q.y, rr, p.col);
      }
      else if (p.kind === 'star') art.sparkle(c, q.x, q.y, p.r * 1.6 * s, p.col);
      else art.circ(c, q.x, q.y, p.r * (0.5 + a * 0.6) * s * (d3 ? 1.15 : 1), p.col);
    }
    c.globalAlpha = 1;
    for (const q of G.texts) { const r = P(q.x, q.y, q.z); c.globalAlpha = clamp(q.life * 2, 0, 1); label(c, q.s, r.x, r.y, 20 * (d3 ? clamp(r.s, 0.85, 1.25) : 1), q.col); }
    c.globalAlpha = 1;
    if (!d3) {
      c.restore();
      for (const f of G.flakes) { c.globalAlpha = 0.85; art.circ(c, f.x, f.y, f.r, '#fff'); }
      c.globalAlpha = 1;
    }
    if (G.mode !== 'demo' && G.fs.length) drawHud(c, t);
  };

  /* 머리 위 하트(체력): 3D에서는 머리 꼭대기를 화면에 투영해서 그린다 */
  function pipsAt(c, f) {
    const R = f.r * (f.scale || 1), top = R * (f.leg ? (f.boss ? 3.5 : 3.0) : f.char === 'bunny' ? 3.35 : f.hat === 'tophat' ? 3.3 : f.char === 'fox' ? 2.85 : 2.55) + 8;
    const q = P(f.x, f.y, top), k = clamp(q.s, 0.8, 1.3), gap = (f.boss ? 14 : 12) * k, n = f.maxHp, x0 = q.x - ((n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) {
      art.heart(c, x0 + i * gap, q.y, (f.boss ? 7.5 : 6.5) * k);
      if (i < f.hp) { c.fillStyle = f.leg ? '#5cc8ff' : '#ff5d7a'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = f.leg ? '#1b3f7a' : '#fff'; c.stroke(); }
      else { c.fillStyle = 'rgba(120,150,175,.45)'; c.fill(); }
    }
    if (f.ftype && f.ftype !== 'norm') label(c, SB.FTYPES[f.ftype].icon, q.x, q.y - 12 * k, 16, '#fff');
    if (f.bk) label(c, f.bk.def.name, q.x, q.y - 14 * k, 15, f.bk.rage ? '#ff4d4d' : '#fff');
  }

  /* 바닥 위의 원을 화면에 투영해 그린다 (frac: 0~1로 일부만) */
  function gring(c, x, y, r, frac, col, lw) {
    const n = 44, m = Math.max(2, Math.round(n * frac)); c.beginPath();
    for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + (TAU * i) / n, q = P(x + Math.cos(a) * r, y + Math.sin(a) * r, 1); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
    c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
  }
  function gdisc(c, x, y, r, col) {
    c.beginPath();
    for (let i = 0; i < 28; i++) { const a = (TAU * i) / 28, q = P(x + Math.cos(a) * r, y + Math.sin(a) * r, 1); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
    c.closePath(); c.fillStyle = col; c.fill();
  }

  /* 조준 표시: 누르는 동안 바닥에 방향 화살표가 보이고, 오래 누를수록 굵고 빨개진다 (= 더 세게 던진다) */
  function drawAim(c, f, t) {
    const i = f.inp;
    if (f.charging) {
      const a = f.aimA, ch = f.charge, ux = Math.cos(a), uy = Math.sin(a);
      const col = 'rgb(' + Math.round(74 + 181 * ch) + ',' + Math.round(163 - 25 * ch) + ',' + Math.round(240 - 148 * ch) + ')';
      c.save();
      const n = 7, len = 130 + ch * 90;
      for (let k = 1; k <= n; k++) {      /* 바닥 방향 점선: 세게 던질수록 점이 크고 길다 */
        const u = k / n, q = P(f.x + ux * (f.cr + 8 + len * u), f.y + uy * (f.cr + 8 + len * u), 1);
        c.globalAlpha = 1 - u * 0.45; art.circ(c, q.x, q.y, (2.6 + ch * 3 + u * 1.2) * q.s, '#fff'); art.circ(c, q.x, q.y, (1.6 + ch * 2 + u * 0.8) * q.s, col);
      }
      c.globalAlpha = 1;
      const tip = P(f.x + ux * (f.cr + 16 + len), f.y + uy * (f.cr + 16 + len), 1), l1 = P(f.x + ux * (f.cr + len - 6) - uy * 11, f.y + uy * (f.cr + len - 6) + ux * 11, 1), l2 = P(f.x + ux * (f.cr + len - 6) + uy * 11, f.y + uy * (f.cr + len - 6) - ux * 11, 1);
      c.beginPath(); c.moveTo(tip.x, tip.y); c.lineTo(l1.x, l1.y); c.lineTo(l2.x, l2.y); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 2.4; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.stroke();
      /* 힘 게이지: 발밑 링이 차오른다 */
      const gr = f.cr * 1.55; gring(c, f.x, f.y, gr, 1, 'rgba(255,255,255,.85)', 8); gring(c, f.x, f.y, gr, Math.max(0.03, ch), col, 5);
      if (ch >= 1) { const q = P(f.x, f.y, f.cr * 3.3); label(c, '꾹!', q.x, q.y, 16, '#ff7a3d'); }
      c.restore();
    } else if (i.aim && G.mode === 'adventure' && !G.twoHumans && f.slot === 0) {
      c.save(); gring(c, i.aim.x, i.aim.y, 12, 1, 'rgba(255,255,255,.95)', 5); gring(c, i.aim.x, i.aim.y, 12, 1, '#ff8a5c', 2.6); c.restore();
    }
  }
  /* 눈덩이 장인: 머리 위에 만드는 진행률, 더미의 개수, 멈춤(잠깐 쉬어요) 표시 */
  function makersOverlay(c, t) {
    for (const m of G.makers) {
      const col = m.team === 0 ? '#3b95e0' : '#e0527a', q = P(m.x, m.y, 74), k = clamp(q.s, 0.8, 1.3), r = 13 * k;
      c.save();
      if (m.stun > 0) {
        label(c, '💤 쉬는 중', q.x, q.y - 4 * k, 15 * k, '#8a9bb0');
      } else {
        c.lineCap = 'round'; c.lineWidth = 7 * k; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke();
        c.lineWidth = 4.4 * k; c.strokeStyle = m.pile >= m.cap ? '#9be29b' : col; c.beginPath(); c.arc(q.x, q.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * (m.pile >= m.cap ? 1 : Math.max(0.02, m.prog))); c.stroke();
        if (m.pile >= m.cap) label(c, 'MAX', q.x, q.y, 10 * k, '#2f9b5a');
      }
      const pq = P(m.px, m.py, 34);
      label(c, m.pile + '/' + m.cap, pq.x, pq.y, 15 * k, m.pile > 0 ? col : '#9aa9b8');
      c.restore();
    }
  }
  const circ = (c, x, y, r, col) => art.circ(c, x, y, r, col);

  function drawHud(c, t) {
    const adv = G.mode === 'adventure' || G.cfg.opp !== 'friend' && G.cfg.opp !== 'coop', p = G.fs.find((f) => f.slot === 0) || G.fs[0], p2 = G.fs.find((f) => f.slot === 1);
    const stg = G.mode === 'adventure' ? SB.stageDef(G.stage) : null;
    c.save(); c.fillStyle = 'rgba(255,255,255,.72)';
    art.rr(c, 8, 6, p.maxHp * 21 + 30, 74, 16); c.fill();
    if (adv || !p2) art.rr(c, W - 268, 6, 260, 56, 16); else art.rr(c, W - 8 - (p2.maxHp * 21 + 30), 6, p2.maxHp * 21 + 30, 74, 16);
    c.fill(); art.rr(c, W / 2 - 70, 6, 140, adv ? 36 : 66, 16); c.fill(); c.restore();
    hudSide(c, p, 22, 'left', adv ? '나' : '1P', '#3b95e0');
    if (adv || !p2) {
      const left = G.fs.filter((f) => f.team === 1 && f.alive).length;
      label(c, (adv ? '남은 얼음 군단 ' : '남은 친구 ') + left, W - 22, 24, 18, '#e0527a', 'right');
      label(c, stg ? 'STAGE ' + SB.stageLabel(G.stage) + ' · ' + stg.name : (G.cfg.size || 1) + ' : ' + (G.cfg.size || 1) + ' 자유게임', W - 22, 50, 15, '#4d7b9d', 'right');
    } else hudSide(c, p2, W - 22, 'right', '2P', '#e0527a');
    const tl = Math.ceil(G.timeLeft), mm = (tl / 60) | 0, ss = tl % 60;
    label(c, mm + ':' + (ss < 10 ? '0' : '') + ss, W / 2, 22, 26, tl <= 10 ? '#e0527a' : '#3d6a8c');
    if (G.mode === 'versus') {
      label(c, String(G.rounds[0]), W / 2 - 38, 52, 22, '#2f9be8'); label(c, String(G.rounds[1]), W / 2 + 38, 52, 22, '#e0527a');
      label(c, 'VS', W / 2, 52, 16, '#4d7b9d');
    }
    /* 카운트다운 / 배너 */
    if (G.state === 'countdown') {
      const num = Math.max(1, Math.ceil(G.cd)), frac = G.cd - Math.floor(G.cd), sc = 1 + (1 - frac) * 0.0 + Math.pow(frac, 3) * 0.6;
      c.save(); c.translate(W / 2, H / 2 - 10); c.scale(sc, sc); label(c, String(num), 0, 0, 120, '#ff7aa8'); c.restore();
      const title = stg ? 'STAGE ' + SB.stageLabel(G.stage) + '  ' + stg.name : G.roundNo + '번째 판';
      label(c, title, W / 2, 128, 30, '#3d6a8c');
      if (stg && stg.sub) label(c, stg.sub, W / 2, 162, 19, stg.boss ? '#e0527a' : '#3b7fb0');
      if (G.cfg.hint) label(c, G.cfg.hint, W / 2, H - 46, 18, '#3d6a8c');
    } else if (G.goT > 0) {
      c.save(); c.translate(W / 2, H / 2 - 10); const s = 1 + (0.8 - G.goT) * 0.5; c.scale(s, s); c.globalAlpha = clamp(G.goT * 3, 0, 1); label(c, '시작!', 0, 0, 96, '#ff9a3d'); c.restore(); c.globalAlpha = 1;
    }
    if (G.banner && G.state === 'roundEnd') {
      const k = Math.min(1, G.banner.t * 4), s = 0.4 + k * 0.6 + Math.sin(k * Math.PI) * 0.15;
      c.save(); c.translate(W / 2, H / 2 - 20); c.scale(s, s); label(c, G.banner.text, 0, 0, 92, G.banner.col); c.restore();
    }
  }
})();
