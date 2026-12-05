/* 퐁퐁 눈싸움 — story: 스토리 모드 이야기
   얼음성 왕이 '눈꽃 수정'을 깨뜨려 10조각으로 흩어 놓았다. 조각을 가진 월드 대장 10명을 이기고, 갇힌 친구 10명을 구한다.
   마지막 반전: 왕은 '봄이 오면 친구들이 떠나는 게 싫어서' 겨울을 멈추려던 외로운 왕이었다.
   각 월드는 이야기의 맛이 다르다 — 1 시작 · 2 추적 · 3 음악회 · 4 사기꾼 · 5 비밀 · 6 츤데레 도둑 · 7 먹방 · 8 선물 · 9 위기와 응원 · 10 결전.
   장면 = 만화 한 페이지(4컷 또는 6컷, 컷 배치는 comic.js 의 LAY). 컷 문법은 comic.js 머리말 참고. */
(function () {
  'use strict';
  const SB = window.SB;

  const FRIENDS = [
    { id: 'bunny', name: '토순이', col: '#f0627a' }, { id: 'sheep', name: '구름이', col: '#7fc8f8' }, { id: 'frog', name: '개굴이', col: '#ff9f5a' }, { id: 'fox', name: '꾀돌이', col: '#6fd08a' }, { id: 'owl', name: '박사님', col: '#b58cff' },
    { id: 'cat', name: '나비', col: '#ff7fb0' }, { id: 'dino', name: '쿵이', col: '#ffd24a' }, { id: 'chick', name: '삐약이', col: '#ff8a8a' }, { id: 'bear', name: '밤이', col: '#8fd0ff' }, { id: 'panda', name: '몽이', col: '#f0627a' },
  ];

  /* ---------- 컷을 쓰는 짧은 함수들 ---------- */
  const c = (who, x, h, e, o) => Object.assign({ c: who, x, h, e }, o || {});          /* 인물: 이름표, 가로 위치%, 키%, 표정, {p 포즈, v 'face', y, r 기울기, fl, ice, yaw} */
  const me = (x, h, e, o) => c('me', x, h, e, o);
  const sy = (txt, x, y, w, tail, o) => Object.assign({ t: 'say', txt, x, y, w, tail: tail === undefined ? 'bl' : tail }, o || {});   /* 말풍선 */
  const sh = (txt, x, y, w, o) => Object.assign({ t: 'shout', txt, x, y, w }, o || {});                                                /* 외침 */
  const th = (txt, x, y, w, o) => Object.assign({ t: 'think', txt, x, y, w, tail: 'bl' }, o || {});                                   /* 생각 */
  const wh = (txt, x, y, w, tail, o) => Object.assign({ t: 'whisper', txt, x, y, w, tail: tail === undefined ? 'bl' : tail }, o || {}); /* 속삭임 */
  const nr = (txt, x, y, w) => ({ t: 'nar', txt, x, y, w });                                                                           /* 해설 상자 */
  const sys = (txt, x, y, w) => ({ t: 'sys', txt, x, y, w });                                                                          /* 기계 화면 */
  const tg = (txt, x, y) => ({ t: 'tag', txt, x, y });                                                                                 /* 이름표 리본 */
  const hb = (txt, x, y, w) => ({ t: 'hero', txt, x, y, w });                                                                          /* 눈에 띄는 알림 */
  const sx = (txt, x, y, s, r, col, ol) => ({ txt, x, y, s, r, c: col, o: ol });                                                       /* 의성어 */
  const mk = (k, x, y, s, r, o) => Object.assign({ k, x, y, s, r }, o || {});                                                          /* 감정·효과 표시 */
  const P = (bg, a, b, o) => Object.assign({ bg, a: a || [], b: b || [] }, o || {});
  const unlock = () => [];                       /* 새 친구 알림은 페이지 아래 띠(sc.note)로 보여 준다 */
  /* 눈꽃 조각 10개를 색깔별로 흩뿌린 효과 */
  const SHARDS = (cx, cy) => [[-30, -26], [-12, -34], [14, -32], [32, -22], [-36, -6], [36, -4], [-26, 12], [-8, 18], [14, 16], [30, 10]].map((d, i) => mk('shard', cx + d[0], cy + d[1], 3.2 + (i % 3) * 0.5, d[0] * 1.5, { w: i + 1 }));

  /* ============================== 프롤로그 ============================== */
  const PROLOGUE = () => ['6a', [
    P('day', [c('sn', 22, 46, 'happy', { col: '#e8604c' }), c('sn', 40, 38, 'smile', { col: '#4aa3f0' })], [nr('눈나라는 ‘눈꽃 수정’ 덕분에 늘 포근했어요.', 3, 4, 62)], { m: [mk('shard', 74, 50, 9, 0, { w: 1, c: '#9fe6ff' }), mk('spark', 60, 28, 3, 10), mk('spark', 88, 24, 2.4, -8)], lines: 'rays', lc: [74, 52] }),
    P('day', [me(26, 74, 'laugh', { p: 'point' }), c('f10', 74, 74, 'shock', { tz: -0.25 })], [sy('앗! 한 판 붙자는 거지?', 40, 3, 56, 'br')], { s: [sx('퍽!', 54, 52, 6.5, -10, '#ffe14d')] }),
    P('dark', [me(30, 62, 'shock', { v: 'body' }), c('f10', 70, 62, 'shock')], [nr('그때, 하늘이 어두워졌어요…', 3, 4, 90)], { lines: 'gloom', s: [sx('쿠구궁…', 50, 64, 5, -6, '#c9b8ff', '#1a1038')], m: [mk('bang', 18, 30, 4), mk('bang', 82, 34, 4)] }),
    P('dark', [c('k', 56, 92, 'shout', { yaw: -0.1 })], [sh('영원한 겨울을 내리겠다!', 4, 4, 70)], { lines: 'speed', lc: [56, 50] }),
    P('ice', [me(24, 62, 'cry', { p: 'cry', tx: 0.1 }), c('f10', 76, 78, 'cry', { ice: 'block' })], [sy('도와줘~!', 54, 4, 40, 'br')], { m: [mk('shard', 36, 20, 3.2, -20, { w: 3 }), mk('shard', 56, 34, 3, 25, { w: 6 }), mk('shard', 14, 36, 2.6, 10, { w: 9 })], s: [sx('쨍그랑!', 38, 56, 6, -8, '#fff', '#2a5a8a')] }),
    P('dusk', [me(50, 78, 'brave', { p: 'fist' })], [nr('조각 10개를 되찾아 친구들을 구하자!', 3, 3, 90)], { m: SHARDS(50, 30).map((m) => Object.assign(m, { s: m.s * 0.8 })), lines: 'focus', lc: [50, 55] }),
  ]];

  /* ============================== 월드 1 · 눈사람 마을 — 시작 ============================== */
  const W1 = {
    intro: ['4a', [
      P('day', [me(22, 74, 'worried'), c('sn', 58, 52, 'sad', { ice: 'block', col: '#4aa3f0' }), c('sn', 84, 46, 'sad', { ice: 'block', col: '#f0627a' })], [nr('얼음 군단이 지나간 마을은 꽁꽁 얼어붙었어요.', 3, 4, 52)], { m: [mk('sweat', 33, 34, 3)] }),
      P('dusk', [c('g1', 70, 82, 'shout'), me(24, 66, 'brave', { p: 'fist' })], [sh('여긴 군단 땅이다!', 36, 2, 60), sy('눈싸움이라면 자신 있어!', 2, 36, 56, 'bl')], { lines: 'speed', lc: [70, 60] }),
      P('warm', [c('f1', 50, 74, 'cry', { ice: 'cage' })], [sy('으앙~ 나 여기 있어!', 6, 3, 66, 'br')], { m: [mk('sweat', 82, 36, 3)], s: [sx('흑흑', 22, 66, 4.5, -8, '#cfe8ff')] }),
      P('day', [me(24, 72, 'brave', { p: 'point' })], [sy('조금만 기다려, 토순아!', 36, 6, 58, 'bl'), nr('첫 번째 눈꽃 조각을 찾아라!', 48, 66, 48)], { m: [mk('shard', 80, 34, 5.5, 10, { w: 1 })], lines: 'focus', lc: [80, 34] }),
    ]],
    pre: ['4b', [
      P('day', [me(14, 78, 'worried'), c('b1', 78, 96, 'laugh', { y: -2 })], [tg('얼음 군단 제1사령관 · 눈사람 이장', 3, 8), sh('모두 내 말을 들어라!', 32, 30, 34)], { m: [mk('shard', 80, 6, 3.6, 8, { w: 1 })] }),
      P('day', [me(50, 104, 'shock', { v: 'face', y: -8 })], [sy('저 모자 위의 반짝이… 눈꽃 조각이다!', 4, 3, 90, 'bl')], { m: [mk('bang', 84, 40, 4)], lines: 'focus', lc: [50, 55] }),
      P('dark', [c('b1', 50, 104, 'shout', { v: 'face', y: -8, yaw: -0.15 })], [sh('영원한 겨울!', 6, 4, 80)], { lines: 'speed', lc: [50, 55] }),
      P('day', [me(24, 74, 'brave', { p: 'fist' }), c('b1', 76, 84, 'angry')], [sy('이장님, 정신 차리세요!', 4, 3, 66, 'bl')], { lines: 'burst', lc: [50, 55], s: [sx('VS', 50, 50, 9, -6, '#fff', '#c62828')] }),
    ]],
    resc: ['6a', [
      P('day', [c('b1', 66, 70, 'ko', { r: 38, y: 6 }), me(22, 60, 'brave', { p: 'point' })], [], { lines: 'speed', lc: [66, 50], s: [sx('쾅!', 44, 28, 7, -10, '#ffe14d')], m: [mk('spark', 84, 22, 3)] }),
      P('flash', [me(50, 80, 'happy', { p: 'cheer' })], [], { lines: 'burst', lc: [50, 40], m: [mk('shard', 50, 22, 6, 0, { w: 1 }), mk('spark', 22, 30, 3), mk('spark', 80, 18, 3)], s: [sx('쨍!', 22, 56, 5, -12, '#fff', '#3a8ad0')] }),
      P('day', [c('u1', 56, 84, 'sad')], [sy('내… 내가 무슨 짓을…', 4, 3, 90, 'bl')], { m: [mk('sweat', 78, 30, 3)] }),
      P('warm', [c('f1', 50, 76, 'cry', { ice: 'crack' })], [nr('얼음이 쩍쩍 갈라지고…', 3, 3, 88)], { s: [sx('쩍쩍!', 50, 36, 5, -8, '#fff', '#3a8ad0')] }),
      P('warm', [me(26, 70, 'smile'), c('f1', 70, 78, 'cry', { p: 'cheer' })], [sy('으앙~ 무서웠어! 고마워!', 30, 3, 64, 'br')], { m: [mk('heart', 50, 38, 3.2)] }),
      P('day', [me(28, 66, 'happy', { p: 'cheer' }), c('f1', 70, 66, 'happy', { p: 'cheer' })], [sy('이제 함께야! 같이 가자!', 6, 5, 60, 'br')], { lines: 'rays', lc: [50, 60], m: [mk('spark', 50, 44, 3)] }),
    ]],
  };

  /* ============================== 월드 2 · 소나무 숲 — 추적 ============================== */
  const W2 = {
    intro: ['4d', [
      P('day', [me(40, 54, 'worried', { v: 'body', tx: 0.2 })], [nr('눈 위에 크고 작은 발자국이 이어져 있어요.', 3, 4, 90)], { m: [mk('ques', 72, 64, 5)], zoom: 1.3 }),
      P('night', [me(30, 54, 'worried', { v: 'body' })], [wh('매에… 쿨쿨…', 22, 8, 70, 'bl')], { s: [sx('쿨쿨…', 50, 60, 4.5, -8, '#cfe8ff', '#1a2860')], m: [mk('note', 76, 36, 3)] }),
      P('day', [c('f2', 50, 70, 'sleep', { ice: 'block' })], [nr('구름이가 양털째 꽁꽁 얼어 있었어요. 그것도 푹 자는 채로!', 3, 3, 90)], { m: [mk('zzz', 78, 22, 3.5)] }),
      P('dusk', [me(34, 52, 'scared', { v: 'body', r: -8 }), c('g2', 76, 56, 'shout', { v: 'body' })], [sh('저기다!', 8, 4, 76)], { lines: 'speed hline', lc: [76, 50], s: [sx('다다다!', 50, 84, 5, -12, '#ffe14d')], m: [mk('sweat', 20, 40, 3)] }),
    ]],
    pre: ['4c', [
      P('dark', [c('b2', 54, 100, 'shout', { v: 'face', y: -10, yaw: -0.2 })], [tg('얼음 군단 제2사령관 · 곰 대장', 5, 5), sh('크아앙!', 8, 22, 56)], { lines: 'speed', lc: [54, 50], s: [sx('돌격!', 50, 88, 8, -6, '#ffe14d')] }),
      P('day', [me(22, 80, 'scared'), c('b2', 82, 90, 'laugh')], [sy('으윽, 덩치가…', 34, 8, 40, 'bl')], { m: [mk('sweat', 30, 20, 3)] }),
      P('dusk', [c('b2', 74, 86, 'angry')], [sy('내 돌격은 번개 같다! 번쩍 하면 이미 늦어!', 4, 6, 60, 'br')], { lines: 'hline' }),
      P('day', [me(28, 86, 'brave', { p: 'point' })], [sy('번쩍하면 옆으로 피하면 돼!', 38, 8, 56, 'bl')], { lines: 'focus', lc: [28, 55] }),
    ]],
    resc: ['6c', [
      P('day', [c('b2', 70, 76, 'ko', { r: -20, y: 2 })], [], { lines: 'speed', lc: [70, 50], s: [sx('쿵!!', 34, 40, 8, -8, '#ffe14d')], m: [mk('spark', 22, 24, 3), mk('spark', 88, 18, 2.6)] }),
      P('flash', [me(50, 80, 'happy', { p: 'cheer' })], [], { lines: 'burst', lc: [50, 40], m: [mk('shard', 50, 22, 6, 0, { w: 2 })] }),
      P('day', [c('u2', 30, 76, 'sad'), me(70, 76, 'smile')], [sy('미안해… 숲을 지키려던 건데…', 4, 4, 38, 'bl'), sy('괜찮아요, 이제 다 끝났어요.', 56, 4, 38, 'br')]),
      P('warm', [c('f2', 50, 80, 'sleep', { ice: 'crack' })], [], { s: [sx('퐁!', 50, 28, 6, -8, '#fff', '#4a9ad0')], m: [mk('zzz', 76, 24, 3)] }),
      P('warm', [c('f2', 50, 80, 'happy', { p: 'shrug' })], [sy('매에~ 잘 잤다…', 4, 3, 90, 'bl')], { m: [mk('spark', 22, 36, 2.6), mk('note', 82, 30, 3)] }),
      P('day', [me(26, 66, 'shock'), c('f2', 72, 66, 'smile')], unlock(2, 6, 4).concat([sy('…며칠이나 잔 거지?', 50, 58, 46, 'br')]), { m: [mk('sweat', 36, 28, 3), mk('dots', 44, 22, 3)] }),
    ]],
  };

  /* ============================== 월드 3 · 얼음 연못 — 음악회 + 복선 ============================== */
  const W3 = {
    intro: ['4a', [
      P('night', [me(26, 78, 'smile', { p: 'wave' })], [nr('얼음 연못에서는 밤마다 작은 노랫소리가 들렸대요.', 3, 4, 58)], { m: [mk('note', 60, 38, 4), mk('note2', 80, 26, 3.6)] }),
      P('night', [c('f3', 50, 80, 'laugh', { ice: 'block' })], [sy('개굴개굴~ ♪', 8, 4, 60, 'br')], { m: [mk('note', 20, 30, 3.6), mk('note2', 78, 36, 3.6)] }),
      P('night', [c('g3', 66, 80, 'shout', { r: -8 })], [sh('음악은 금지다!', 4, 4, 70)], { lines: 'hline', s: [sx('슈우웅~', 30, 70, 5, -8, '#cfe8ff', '#1a2860')] }),
      P('night', [me(24, 74, 'worried')], [wh('…저 멀리 성에서 누가 흐느끼는 소리가 들려.', 38, 6, 58, 'bl'), nr('아주 작고 슬픈 울음소리였어요.', 48, 62, 48)], { m: [mk('dots', 62, 36, 4)], sc: true }),
    ]],
    pre: ['4b', [
      P('night', [me(12, 70, 'worried'), c('b3', 74, 96, 'laugh', { y: -2 })], [tg('얼음 군단 제3사령관 · 얼음 펭귄왕', 3, 8)], { lines: 'hline', s: [sx('쓰으윽~', 34, 60, 6, -6, '#cfe8ff', '#1a2860')] }),
      P('ice', [c('b3', 50, 100, 'laugh', { v: 'face', y: -6 })], [sh('짐이 왕이다!', 6, 4, 80)], { lines: 'speed' }),
      P('night', [me(46, 90, 'shock', { v: 'body', y: -6 })], [sy('5연발… 박자를 읽으면 돼!', 4, 3, 90, 'bl')], { m: [mk('note', 80, 40, 3.6)] }),
      P('night', [me(26, 70, 'brave', { p: 'fist' }), c('b3', 76, 80, 'angry')], [], { lines: 'burst', lc: [50, 55], s: [sx('VS', 50, 50, 9, -6, '#fff', '#c62828')] }),
    ]],
    resc: ['6b', [
      P('night', [c('b3', 50, 70, 'ko', { r: 80, y: 10 })], [nr('왕은 미끄러져 배로 연못을 쭈우욱~', 4, 4, 88)], { lines: 'hline', s: [sx('꽈당!', 50, 40, 8, -8, '#ffe14d'), sx('쭈우욱~', 50, 82, 6, 6, '#cfe8ff', '#1a2860')] }),
      P('flash', [me(50, 78, 'happy', { p: 'cheer' })], [], { lines: 'burst', lc: [50, 40], m: [mk('shard', 50, 22, 6, 0, { w: 3 })] }),
      P('night', [c('u3', 50, 82, 'cry')], [sy('사실… 성에서 우는 소리가 들려서 마음이 아팠어…', 3, 3, 94, 'bl')], { m: [mk('sweat', 80, 36, 3)] }),
      P('night', [c('f3', 50, 80, 'laugh', { ice: 'crack' })], [], { s: [sx('쩍!', 50, 28, 6, -8, '#fff', '#3a8ad0')], m: [mk('note', 22, 40, 3)] }),
      P('night', [c('f3', 50, 84, 'happy', { p: 'cheer' })], [sh('개굴~♪', 6, 4, 80)], { m: [mk('note', 18, 40, 4), mk('note2', 82, 36, 4)] }),
      P('night', [me(28, 74, 'happy', { p: 'cheer' }), c('f3', 70, 76, 'laugh')], [sy('개굴! 오늘 밤은 콘서트다!', 22, 4, 56, 'bl')], { m: [mk('note', 12, 40, 3.4), mk('note2', 90, 34, 3.4), mk('spark', 50, 40, 2.6)] }),
    ]],
  };

  /* ============================== 월드 4 · 눈사람 장터 — 사기꾼의 반전 ============================== */
  const W4 = {
    intro: ['4b', [
      P('warm', [me(14, 70, 'smile'), c('f4', 76, 88, 'wink', { p: 'wave', y: -2 })], [tg('비밀 지도 팝니다!', 4, 8), sy('어서 와요~ 싸게 드려요!', 36, 24, 34, 'br')], {}),
      P('warm', [c('f4', 52, 96, 'laugh', { v: 'face', y: -6 })], [sy('이 지도만 있으면 대장도 이겨요!', 4, 3, 90, 'bl')], { lines: 'rays', lc: [50, 60], m: [mk('spark', 82, 30, 3.4)] }),
      P('dusk', [me(28, 74, 'shock', { p: 'hold' }), c('f4', 72, 74, 'wink')], [sy('눈덩이 3개? 좋아요!', 4, 3, 66, 'bl')], { m: [mk('sweat', 44, 30, 3)] }),
      P('dusk', [c('f4', 50, 78, 'shock', { ice: 'block' }), me(22, 60, 'worried')], [sy('이번엔 진짜라고~!', 28, 3, 68, 'br')], { s: [sx('철컥!', 30, 62, 5, -8, '#ffe14d')], m: [mk('sweat', 80, 28, 3)] }),
    ]],
    pre: ['4a', [
      P('warm', [c('b4', 72, 92, 'laugh')], [tg('얼음 군단 제4사령관 · 장터 상인', 3, 6), sh('폭탄 세일!', 8, 36, 50)], { m: [mk('shard', 76, 6, 3.2, 8, { w: 4 })] }),
      P('warm', [me(34, 70, 'shock', { p: 'hold' })], [nr('지도에 적혀 있었어요. “폭탄은 떨어지는 곳에 그림자가 생긴다!”', 3, 3, 90)], { m: [mk('bang', 78, 56, 4)] }),
      P('dusk', [c('b4', 28, 74, 'laugh', { p: 'fist' })], [], { lines: 'speed', lc: [70, 70], m: [mk('target', 74, 74, 12)], s: [sx('슈웅~', 56, 24, 6, -10, '#ffe14d')] }),
      P('day', [me(26, 76, 'brave', { p: 'fist' })], [sy('그림자만 피하면 돼!', 38, 8, 56, 'bl')], { s: [sx('펑!', 76, 60, 8, 8, '#ffe14d')], lines: 'speed', lc: [80, 60] }),
    ]],
    resc: ['6d', [
      P('warm', [c('b4', 50, 72, 'ko', { r: -25, y: 4 })], [], { lines: 'burst', lc: [50, 50], s: [sx('펑!!', 50, 30, 8, -8, '#fff', '#c62828')] }),
      P('flash', [me(50, 76, 'happy', { p: 'cheer' })], [], { lines: 'rays', lc: [50, 40], m: [mk('shard', 50, 22, 6, 0, { w: 4 })] }),
      P('warm', [c('u4', 50, 82, 'sad')], [sy('손님이 없어서 조급했나 봐…', 3, 3, 92, 'bl')], { m: [mk('sweat', 80, 36, 3)] }),
      P('dusk', [c('f4', 40, 92, 'wink', { p: 'wave', ice: 'crack', y: -4 })], [sy('후훗, 열쇠는 아까 이미 따놨지~', 50, 8, 46, 'bl')], { s: [sx('철컥', 78, 60, 5, 6, '#ffe14d')], m: [mk('spark', 24, 24, 3)] }),
      P('warm', [me(50, 80, 'shock')], [sy('처음부터 알고 있었다고?!', 3, 3, 92, 'bl')], { lines: 'focus', lc: [50, 50], m: [mk('ex', 82, 36, 4), mk('sweat', 24, 36, 3)] }),
      P('day', [me(24, 60, 'smile'), c('f4', 72, 64, 'laugh', { p: 'shrug' })], [sy('지도는 진짜였죠? 공짜로 줄게요!', 4, 3, 90, 'bl')].concat(unlock(4, 4, 36)), {}),
    ]],
  };

  /* ============================== 월드 5 · 눈 요새 — 기계와 비밀 ============================== */
  const W5 = {
    intro: ['4c', [
      P('dusk', [me(34, 52, 'worried', { v: 'body' })], [nr('눈 요새. 두꺼운 눈벽 위에서 탐조등이 휙휙 돌아요.', 3, 4, 90)], { lines: 'hline', zoom: 1.2 }),
      P('night', [me(22, 80, 'worried', { p: 'cover' })], [sys('삐빅. 침입자 접근 중.', 40, 12, 56)], { lines: 'glow', lc: [82, 10] }),
      P('warm', [c('f5', 48, 80, 'worried', { ice: 'cage' })], [wh('부엉… 여기네! 이리 오게!', 4, 6, 60, 'br')], { m: [mk('note', 82, 22, 3)] }),
      P('dusk', [me(26, 80, 'brave', { p: 'fist' }), c('g5', 78, 80, 'shout')], [sy('정면 돌파!', 36, 6, 40, 'bl')], { lines: 'speed', lc: [78, 55] }),
    ]],
    pre: ['4d', [
      P('night', [c('b5', 50, 90, 'angry', { v: 'body', y: -4, yaw: -0.2 })], [sys('방어 모드 가동.', 6, 6, 88)], { lines: 'gloom' }),
      P('dusk', [me(50, 92, 'brave', { v: 'body', y: -4 })], [sy('두고 봐.', 8, 8, 70, 'bl')], { lines: 'focus', lc: [50, 55] }),
      P('night', [c('b5', 50, 84, 'shout', { p: 'cheer' })], [sys('방어막 전개. 사방 발사!', 6, 6, 88)], { m: [mk('target', 50, 58, 22)], lines: 'speed', lc: [50, 60] }),
      P('dusk', [me(50, 104, 'angry', { v: 'face', y: -8 })], [sy('방어막이 사라질 때가 기회야!', 4, 3, 92, 'bl')], { lines: 'burst', lc: [50, 55], s: [sx('번쩍!', 50, 84, 6, -8, '#fff', '#c62828')] }),
    ]],
    resc: ['6a', [
      P('night', [c('b5', 60, 80, 'ko', { r: 12 })], [], { s: [sx('치직!', 48, 20, 6, -10, '#8affd8', '#12242c')], m: [mk('spark', 24, 30, 3), mk('spark', 88, 40, 2.6)] }),
      P('night', [c('u5', 50, 70, 'sleep')], [sys('재부팅 중… 99%', 6, 6, 88)], { m: [mk('shard', 74, 36, 4.4, 0, { w: 5 })] }),
      P('day', [c('u5', 50, 80, 'smile')], [sy('…제가 뭘 하고 있었죠?', 4, 4, 92, 'bl')], { m: [mk('ques', 82, 30, 4)] }),
      P('warm', [c('f5', 50, 80, 'happy', { p: 'cheer' })], [sy('부엉! 고맙네!', 4, 4, 92, 'bl')], { m: [mk('spark', 24, 40, 2.6), mk('spark', 80, 34, 2.6)] }),
      P('warm', [me(18, 66, 'worried'), c('f5', 56, 74, 'worried', { p: 'hold' })], [nr('박사님이 낡은 일기장을 펼쳤어요. “군단은 조각에 홀린 눈사람들이야. 그리고 이건 얼음성 왕의 일기일세.”', 3, 3, 94), sys('“봄이 오면 또 친구들이 녹아 사라지겠지…”', 36, 64, 62)], {}),
      P('day', [me(26, 70, 'worried'), c('f5', 74, 70, 'smile')], [th('왕은 나쁜 사람만은 아닌 걸까…', 4, 3, 90)].concat(unlock(5, 4, 44)), {}),
    ]],
  };

  /* ============================== 월드 6 · 오로라 언덕 — 츤데레 도둑 ============================== */
  const W6 = {
    intro: ['4c', [
      P('night', [me(24, 40, 'smile', { v: 'body' })], [nr('오로라 언덕. 초록빛 하늘 아래, 반짝이는 보물을 노리는 그림자가 있었어요.', 3, 4, 92)], { zoom: 1.2 }),
      P('night', [c('f6', 70, 82, 'wink', { p: 'cheer' })], [sy('후훗, 이 조각은 내 거야!', 4, 6, 56, 'br')], { m: [mk('shard', 28, 56, 5, 8, { w: 6 })] }),
      P('dusk', [c('g6', 28, 72, 'shout'), c('f6', 72, 72, 'shock')], [sh('도둑이다!', 4, 3, 40), sy('앗, 들켰다!', 56, 3, 40, 'bl')], { lines: 'speed', lc: [60, 50] }),
      P('night', [c('f6', 70, 90, 'angry', { ice: 'block', p: 'fist' }), me(22, 62, 'worried')], [sy('흥! 이것도 계획의 일부거든?!', 4, 6, 62, 'bl')], { s: [sx('꽁!', 50, 70, 6, -8, '#cfe8ff', '#1a2860')], m: [mk('anger', 56, 26, 3), mk('sweat', 36, 24, 3)] }),
    ]],
    pre: ['4a', [
      P('night', [c('b6', 70, 90, 'laugh')], [tg('얼음 군단 제6사령관 · 오로라 여왕', 3, 6), sy('어머나~ 손님이네?', 4, 38, 48, 'br')], { lines: 'rays', lc: [70, 40] }),
      P('flash', [], [], { lines: 'burst', lc: [50, 50], s: [sx('번쩍!', 50, 50, 11, -6, '#fff', '#8a4ad0')], m: [mk('spark', 24, 24, 4), mk('spark', 78, 70, 4)] }),
      P('night', [c('f6', 50, 80, 'angry', { ice: 'block' })], [sy('흥, 도와주는 거 아니거든?! 여왕은 순간이동 뒤에 바로 던져!', 3, 3, 94, 'bl')], { m: [mk('anger', 82, 30, 3)] }),
      P('dusk', [me(28, 76, 'brave', { p: 'fist' })], [sy('고마워, 나비!', 38, 8, 56, 'bl')], { lines: 'focus', lc: [28, 55], m: [mk('spark', 76, 30, 3)] }),
    ]],
    resc: ['6e', [
      P('night', [c('b6', 70, 70, 'ko', { r: 25, y: 6 })], [], { lines: 'speed', lc: [70, 50], m: [mk('spark', 32, 30, 3.4), mk('spark', 20, 50, 2.6)], s: [sx('쨍그랑!', 36, 36, 6, -8, '#fff', '#8a4ad0')] }),
      P('night', [c('f6', 70, 74, 'wink', { p: 'cheer' })], [], { lines: 'rays', lc: [30, 40], m: [mk('shard', 30, 36, 5, 0, { w: 6 })] }),
      P('night', [c('u6', 40, 76, 'sad')], [sy('내 왕관…?', 52, 8, 40, 'bl')], {}),
      P('night', [c('f6', 56, 94, 'angry', { ice: 'crack', y: -6 })], [sy('흥, 이 정도쯤이야.', 4, 6, 40, 'bl')], { s: [sx('쩍!', 78, 40, 6, 6, '#fff', '#3a8ad0')] }),
      P('dusk', [c('f6', 36, 84, 'shy', { p: 'hold', y: -4 }), me(76, 74, 'smile')], [sy('…그래도, 고마워. 빚진 거야.', 44, 8, 52, 'bl')], { m: [mk('heart', 54, 56, 3)] }),
      P('dusk', [c('f6', 38, 84, 'wink', { p: 'point' }), me(76, 74, 'happy')], [nr('조각을 휙 던져 주는 나비. ‘빌려준 거야’ 라나?', 3, 4, 56)].concat(unlock(6, 56, 40)), { m: [mk('shard', 54, 26, 3, 0, { w: 6 })] }),
    ]],
  };

  /* ============================== 월드 7 · 사탕 눈나라 — 먹방 ============================== */
  const W7 = {
    intro: ['4b', [
      P('candy', [me(24, 90, 'star', { y: -6 })], [nr('와… 사탕이 산처럼 쌓인 눈나라!', 3, 6, 40)], { m: [mk('spark', 50, 30, 3.4), mk('heart', 66, 24, 3)] }),
      P('candy', [me(50, 100, 'cry', { v: 'face', y: -6, p: 'cry' })], [sy('딱딱해…이가 아파…', 4, 3, 90, 'bl')], { s: [sx('딱!', 76, 68, 6, 10, '#ffe14d')], m: [mk('sweat', 82, 44, 3)] }),
      P('dark', [me(30, 70, 'shock', { v: 'body' })], [], { lines: 'gloom', s: [sx('쿵!', 30, 28, 7, -8, '#ffe14d'), sx('쿵!', 60, 50, 8, 6, '#ffe14d'), sx('쿵!', 40, 78, 9, -6, '#ffe14d')], m: [mk('bang', 78, 30, 4)] }),
      P('candy', [c('f7', 56, 110, 'cry', { ice: 'block', y: -6 })], [sy('배고파… 간식을 다 얼렸어…', 3, 3, 94, 'bl')], { m: [mk('sweat', 24, 34, 3)] }),
    ]],
    pre: ['4a', [
      P('candy', [c('b7', 70, 90, 'laugh')], [tg('얼음 군단 제7사령관 · 사탕 대왕', 3, 6), sy('냠냠! 달콤하구나!', 4, 40, 44, 'br')], { m: [mk('heart', 30, 28, 2.6)] }),
      P('candy', [c('g7', 22, 60, 'shout'), c('g7', 50, 70, 'shout'), c('g7', 78, 60, 'shout')], [], { lines: 'rays', lc: [50, 60], s: [sx('뿅뿅뿅!', 50, 22, 7, -6, '#fff', '#d0408a')] }),
      P('candy', [me(50, 80, 'scared', { p: 'cover' })], [sy('졸개가 너무 많아!', 4, 3, 90, 'bl')], { m: [mk('sweat', 24, 30, 3), mk('sweat', 78, 34, 3)] }),
      P('candy', [me(26, 78, 'brave', { p: 'point' })], [sy('졸개보다 대왕부터!', 38, 6, 56, 'bl')], { lines: 'focus', lc: [26, 55] }),
    ]],
    resc: ['6b', [
      P('candy', [c('b7', 50, 66, 'ko', { y: 4, r: -10 })], [], { lines: 'dots', s: [sx('폭신!', 50, 28, 8, -8, '#fff', '#d0408a')], m: [mk('spark', 22, 70, 3)] }),
      P('flash', [me(50, 76, 'happy', { p: 'cheer' })], [], { lines: 'burst', lc: [50, 40], m: [mk('shard', 50, 22, 6, 0, { w: 7 })] }),
      P('candy', [c('u7', 50, 82, 'sad')], [sy('혼자 먹는 게 외로웠어…', 3, 3, 94, 'bl')], { m: [mk('sweat', 80, 36, 3)] }),
      P('candy', [c('f7', 50, 100, 'angry', { ice: 'crack', y: -8 })], [], { lines: 'speed', s: [sx('쿠웅!', 50, 20, 7, -8, '#ffe14d')] }),
      P('candy', [c('f7', 50, 82, 'happy', { p: 'hold' })], [sy('냠! 맛있다!!', 4, 3, 90, 'bl')], { m: [mk('heart', 80, 34, 3.4)] }),
      P('candy', [me(22, 62, 'happy'), c('f7', 56, 76, 'laugh'), c('u7', 86, 60, 'smile')], [sy('같이 먹으니까 더 맛있다!', 8, 3, 84, 'bl')].concat(unlock(7, 4, 30)), {}),
    ]],
  };

  /* ============================== 월드 8 · 크리스마스 마을 — 선물과 편지 ============================== */
  const W8 = {
    intro: ['4d', [
      P('night', [], [nr('크리스마스 마을. 선물 상자마다 얼음이 반짝여요.', 3, 4, 90)], { m: [mk('spark', 50, 54, 4), mk('spark', 30, 70, 3), mk('spark', 72, 76, 3)] }),
      P('night', [c('f8', 50, 66, 'cry', { ice: 'cage' })], [sy('삐약… 선물 포장하다 갇혔어…', 3, 3, 94, 'bl')], { m: [mk('sweat', 78, 34, 3)] }),
      P('warm', [me(38, 58, 'worried', { v: 'body', p: 'hold' })], [nr('얼음 선물 안에 편지가 들어 있었어요.', 3, 3, 90), sys('“올해도 아무도 오지 않았네…”', 8, 66, 84)], {}),
      P('night', [me(30, 62, 'worried', { v: 'body' }), c('g8', 76, 62, 'shout', { v: 'body' })], [wh('쉿… 순찰이다!', 12, 6, 64, 'bl')], { m: [mk('dots', 52, 40, 4)] }),
    ]],
    pre: ['4b', [
      P('night', [me(12, 70, 'worried'), c('b8', 76, 96, 'laugh', { y: -2 })], [tg('얼음 군단 제8사령관 · 산타 왕', 3, 8), sh('호호호! 나쁜 아이는 눈덩이다!', 30, 28, 36)], {}),
      P('night', [c('b8', 54, 100, 'angry', { v: 'face', y: -6, yaw: -0.2 })], [], { lines: 'speed', lc: [54, 50], s: [sx('쉬이잉!', 50, 14, 6, -8, '#ffe14d')] }),
      P('night', [me(50, 104, 'scared', { v: 'face', y: -8 })], [sy('묵직한 한 방이 온다…!', 4, 3, 92, 'bl')], { m: [mk('sweat', 82, 40, 3.4)] }),
      P('night', [me(30, 70, 'brave', { p: 'fist' }), c('f8', 78, 44, 'happy', { ice: 'cage', p: 'cheer' })], [sy('힘내요~!', 46, 8, 46, 'br')], { m: [mk('heart', 62, 50, 3)] }),
    ]],
    resc: ['6c', [
      P('night', [c('b8', 62, 74, 'ko', { r: 20 })], [], { lines: 'speed', lc: [60, 50], m: [mk('spark', 24, 30, 3.4), mk('spark', 88, 24, 2.6)], s: [sx('쿵!', 24, 56, 6, -8, '#ffe14d')] }),
      P('flash', [me(50, 78, 'happy', { p: 'cheer' })], [], { lines: 'burst', lc: [50, 40], m: [mk('shard', 50, 22, 6, 0, { w: 8 })] }),
      P('warm', [c('u8', 28, 82, 'sad', { p: 'hold' }), me(70, 78, 'smile')], [sy('이건… 원래 성에 사는 분께 드리려던 선물이야.', 26, 6, 70, 'bl'), sy('아주 오랫동안 아무도 못 갔지.', 4, 64, 46, 'bl')], {}),
      P('warm', [c('f8', 50, 76, 'cry', { ice: 'crack' })], [], { s: [sx('쩍쩍!', 50, 26, 6, -8, '#fff', '#3a8ad0')] }),
      P('warm', [c('f8', 50, 76, 'happy', { p: 'cheer' })], [sy('삐약! 눈물 날 뻔했어요!', 3, 3, 94, 'bl')], { m: [mk('heart', 80, 36, 3)] }),
      P('dusk', [me(26, 70, 'worried'), c('f5', 56, 70, 'smile'), c('f8', 84, 52, 'happy')], [sy('이제 알겠군. 왕은 외로웠던 거야.', 4, 3, 90, 'bl')].concat(unlock(8, 4, 34)), {}),
    ]],
  };

  /* ============================== 월드 9 · 별빛 설산 — 위기와 응원 ============================== */
  const W9 = {
    intro: ['4a', [
      P('night', [me(26, 74, 'worried', { p: 'cover' })], [nr('마지막 관문, 별빛 설산. 바람이 몹시 거세요.', 3, 4, 60)], { lines: 'hline', m: [mk('snowf', 60, 30, 3), mk('snowf', 80, 50, 2.4)] }),
      P('night', [c('f9', 50, 76, 'sleep', { ice: 'block' })], [sy('쿨쿨… (아직 겨울이야?)', 4, 3, 90, 'bl')], { m: [mk('zzz', 78, 24, 3.4)] }),
      P('dark', [], [], { lines: 'speed', lc: [50, 50], s: [sx('번쩍!', 50, 40, 9, -8, '#fff', '#5a4ad0')], m: [mk('bang', 24, 24, 4), mk('bang', 78, 30, 4)] }),
      P('dark', [c('b9', 72, 92, 'laugh'), me(24, 62, 'brave', { p: 'fist' })], [tg('얼음 군단 제9사령관 · 별빛 마법사', 3, 6), sh('별빛이 길을 막는다!', 4, 30, 50)], { lines: 'rays', lc: [72, 40] }),
    ]],
    pre: ['6a', [
      P('dark', [c('b9', 72, 90, 'laugh', { p: 'cheer' }), me(24, 60, 'scared', { p: 'cover' })], [], { lines: 'speed', lc: [72, 50], s: [sx('번쩍!!', 40, 30, 7, -8, '#fff', '#5a4ad0')] }),
      P('dark', [me(50, 70, 'sad', { tz: 0.5 })], [sy('혼자서는… 너무 힘들어…', 3, 3, 94, 'bl')], { lines: 'gloom' }),
      P('night', [me(50, 66, 'worried', { v: 'body', y: -2 })], [nr('그때, 스카프가 반짝! 모은 조각 8개가 빛났어요.', 3, 3, 94)], { m: [mk('shard', 12, 44, 3.4, 0, { w: 1 }), mk('shard', 24, 60, 3.4, 0, { w: 2 }), mk('shard', 12, 76, 3.4, 0, { w: 3 }), mk('shard', 88, 44, 3.4, 0, { w: 4 }), mk('shard', 76, 60, 3.4, 0, { w: 5 }), mk('shard', 88, 76, 3.4, 0, { w: 6 })], lines: 'glow', lc: [50, 55] }),
      P('night', [c('f1', 28, 66, 'happy', { p: 'cheer' }), c('f2', 72, 66, 'laugh')], [sy('힘내!', 4, 4, 44, 'br'), sy('폭신하게 받쳐 줄게~', 50, 4, 46, 'bl')], { m: [mk('heart', 50, 40, 2.6)] }),
      P('night', [c('f3', 12, 54, 'laugh', { p: 'cheer' }), c('f4', 36, 62, 'wink'), c('f5', 62, 62, 'smile', { p: 'point' }), c('f6', 88, 54, 'angry')], [sy('작전은 짰어!', 24, 3, 34, 'bl'), sy('별은 빙글빙글, 침착하게!', 52, 3, 44, 'bl')], { m: [mk('note', 8, 30, 3)] }),
      P('night', [c('f7', 20, 54, 'happy'), c('f8', 40, 46, 'happy', { p: 'cheer' }), me(76, 78, 'brave', { p: 'fist' })], [sy('삐약! 할 수 있어요!', 6, 3, 56, 'bl')], { lines: 'rays', lc: [76, 55], m: [mk('spark', 56, 40, 2.6), mk('spark', 92, 30, 2.4)] }),
    ]],
    resc: ['6d', [
      P('dark', [c('b9', 54, 70, 'ko', { r: -30, y: 6 })], [], { lines: 'speed', lc: [54, 50], s: [sx('번쩍!', 28, 34, 6, -8, '#fff', '#5a4ad0')] }),
      P('flash', [me(50, 76, 'happy', { p: 'cheer' })], [], { lines: 'burst', lc: [50, 40], m: [mk('shard', 50, 22, 6, 0, { w: 9 })] }),
      P('night', [c('u9', 50, 80, 'smile')], [sy('별빛이 따뜻해졌네… 고마워.', 3, 3, 94, 'bl')], { m: [mk('spark', 22, 36, 2.6)] }),
      P('night', [c('f9', 40, 92, 'sleep', { ice: 'crack', y: -6 })], [], { s: [sx('쩍쩍!', 78, 30, 6, -6, '#fff', '#3a8ad0')], m: [mk('zzz', 76, 56, 3.4)] }),
      P('night', [c('f9', 50, 76, 'shock', { p: 'shrug' })], [sy('…벌써 봄이야?', 3, 3, 94, 'bl'), sy('아직 겨울이야!', 3, 60, 70, 'bl', { t: 'say' })], {}),
      P('dusk', [c('f9', 30, 70, 'brave', { p: 'fist' }), me(72, 66, 'smile')], [sy('…이번 겨울은 내가 든든하게 지킬게.', 4, 3, 92, 'bl')].concat(unlock(9, 4, 36)), {}),
    ]],
  };

  /* ============================== 월드 10 · 왕의 얼음성 — 결전 ============================== */
  const W10 = {
    intro: ['4b', [
      P('day', [me(50, 84, 'brave', { p: 'fist' }), c('f1', 30, 56, 'happy'), c('f2', 70, 56, 'smile'), c('f3', 18, 50, 'laugh'), c('f4', 82, 50, 'wink')], [nr('마침내 얼음성! 친구들과 함께 도착했어요.', 3, 8, 34)], { zoom: 1.1 }),
      P('ice', [c('f10', 50, 80, 'cry', { ice: 'block' })], [sy('와 줬구나… 믿고 있었어!', 3, 3, 94, 'bl')], { m: [mk('sweat', 80, 36, 3)] }),
      P('dark', [c('g1', 24, 60, 'shout'), c('g5', 50, 70, 'shout'), c('g9', 76, 60, 'shout')], [sh('왕께는 못 간다!', 8, 4, 84)], { lines: 'gloom speed', lc: [50, 60] }),
      P('day', [me(30, 80, 'brave', { p: 'point' })], [sy('여긴 우리가 맡을게! 먼저 가!', 36, 6, 60, 'bl')], { m: [mk('spark', 72, 40, 3)], lines: 'focus', lc: [30, 55] }),
    ]],
    pre: ['4c', [
      P('dark', [c('k', 50, 100, 'angry', { y: -6, yaw: -0.1 })], [tg('얼음 군단 총사령관 · 얼음성 왕', 5, 5), sh('영원한 겨울이면 아무도 떠나지 않아!', 4, 24, 60)], { m: SHARDS(50, 30).map((m) => Object.assign(m, { s: m.s * 0.8 })), lines: 'speed', lc: [50, 55] }),
      P('dark', [me(22, 78, 'worried'), c('k', 80, 88, 'angry')], [sy('왕… 당신은 외로웠던 거죠?', 34, 8, 40, 'bl')], {}),
      P('dark', [c('k', 70, 84, 'shock')], [sh('…!!', 6, 6, 40)], { lines: 'focus', lc: [70, 55] }),
      P('dark', [me(24, 80, 'brave', { p: 'fist' }), c('k', 76, 84, 'shout')], [sy('그럼… 눈싸움으로 얘기해요!', 34, 8, 40, 'bl')], { lines: 'burst', lc: [50, 55], s: [sx('VS', 50, 50, 9, -6, '#fff', '#c62828')] }),
    ]],
    resc: ['6a', [
      P('dark', [c('k', 62, 76, 'ko', { r: 20, y: 4 })], [], { lines: 'speed', lc: [62, 50], s: [sx('쾅!', 30, 34, 7, -8, '#ffe14d')] }),
      P('flash', [me(50, 70, 'happy', { p: 'cheer' })], [], { lines: 'burst', lc: [50, 40], m: SHARDS(50, 30).map((m) => Object.assign(m, { s: m.s * 0.9 })), s: [sx('쨍그랑!', 50, 76, 6, -6, '#fff', '#3a8ad0')] }),
      P('warm', [c('sn', 24, 54, 'happy', { col: '#e8604c' }), c('sn', 50, 64, 'laugh', { col: '#4aa3f0' }), c('sn', 78, 54, 'happy', { col: '#6fd08a' })], [nr('눈꽃 수정이 다시 빛나자, 얼음 군단이 사르르 순한 눈사람이 되었어요.', 3, 3, 94)], { m: [mk('spark', 36, 50, 2.6), mk('spark', 62, 56, 2.6)] }),
      P('warm', [c('f10', 56, 80, 'cry', { ice: 'crack' })], [], { s: [sx('쩍쩍!', 50, 26, 6, -8, '#fff', '#3a8ad0')] }),
      P('warm', [c('u10', 30, 72, 'sad', { tz: 0.15 }), me(72, 74, 'smile', { p: 'hold' })], [sy('…미안했다.', 4, 3, 40, 'bl'), sy('겨울은 끝나도 또 와요. 그때 또 같이 놀아요!', 40, 3, 56, 'br')], {}),
      P('day', [me(22, 70, 'laugh'), c('f10', 70, 74, 'laugh', { p: 'fist' })], [sy('아까 승부 아직 안 끝났다!', 4, 3, 90, 'bl')].concat(unlock(10, 4, 38)), {}),
    ]],
  };

  const ENDING = () => ['6c', [
    P('spring', [], [nr('봄이 오자 눈사람들은 눈꽃 수정 속에서 쉬기로 했어요. 겨울이 오면 다시 깨어난대요.', 3, 8, 70)], { m: [mk('flower', 20, 70, 6), mk('flower', 40, 78, 5), mk('flower', 84, 70, 7), mk('spark', 60, 40, 3)], lines: 'rays', lc: [60, 100] }),
    P('spring', [c('u10', 50, 84, 'happy')], [sy('다음 겨울엔 나도 끼워 줄래?', 3, 3, 94, 'bl')], { m: [mk('heart', 80, 36, 3)] }),
    P('warm', [c('f1', 8, 50, 'happy'), c('f2', 18, 56, 'smile'), c('f3', 28, 50, 'laugh'), c('f4', 38, 56, 'wink'), c('f5', 48, 50, 'smile'), c('f6', 58, 56, 'shy'), c('f7', 68, 50, 'happy'), c('f8', 78, 56, 'happy'), c('f9', 88, 50, 'smile'), me(30, 78, 'laugh', { p: 'cheer', z: 5 }), c('f10', 70, 78, 'laugh', { p: 'cheer', z: 5 })], [nr('토순이, 구름이, 개굴이, 꾀돌이, 박사님, 나비, 쿵이, 삐약이, 밤이, 몽이… 모두가 한자리에 모였어요.', 3, 3, 62)], { lines: 'rays', lc: [50, 100], m: [mk('spark', 18, 30, 3), mk('spark', 86, 26, 3.4)] }),
    P('night', [me(30, 78, 'laugh', { p: 'fist' }), c('f10', 72, 78, 'laugh', { p: 'fist' })], [sy('이번엔 진짜 재미로 한 판!', 28, 4, 44, 'bl')], { m: [mk('snowf', 50, 40, 3), mk('snowf', 80, 24, 2.4)] }),
    P('blue', [], [sh('눈이다!', 8, 8, 84)], { lines: 'rays', lc: [50, 100], m: [mk('snowf', 20, 62, 6), mk('snowf', 50, 44, 8), mk('snowf', 80, 66, 6), mk('snowf', 34, 80, 3.4), mk('snowf', 68, 30, 3.4)] }),
    P('day', [me(30, 78, 'laugh', { p: 'point' }), c('f10', 70, 78, 'shout', { p: 'point' })], [sh('눈싸움 만세!', 8, 4, 84)], { lines: 'speed hline', lc: [50, 60], s: [sx('퍽!', 50, 52, 7, -8, '#ffe14d'), sx('퐁!', 82, 34, 5, 8, '#fff', '#3a8ad0')] }),
  ]];

  const WORLD = [W1, W2, W3, W4, W5, W6, W7, W8, W9, W10];
  const mkScene = (id, title, w, pg, extra) => Object.assign({ id, title, w, L: pg[0], panels: pg[1] }, extra || {});

  const state = () => { const p = SB.profile; p.story = Object.assign({ prol: 0, intro: {}, pre: {}, resc: {}, end: 0 }, p.story || {}); return p.story; };
  const rescuedN = () => Object.keys(state().resc).filter((k) => state().resc[k]).length;

  /* 한 스테이지를 시작하기 전에 볼 장면들 (처음 한 번씩만) */
  SB.storyBefore = (n) => {
    const s = state(), w = Math.ceil(n / 10), k = ((n - 1) % 10) + 1, out = [];
    if (n === 1 && !s.prol) out.push(mkScene('prol', '프롤로그 · 눈꽃 수정이 깨졌다!', 1, PROLOGUE(), { mark: () => { s.prol = 1; } }));
    if (k === 1 && !s.intro[w]) out.push(mkScene('intro' + w, w + '-1 · ' + SB.WORLD_NAMES[w - 1], w, WORLD[w - 1].intro, { mark: () => { s.intro[w] = 1; } }));
    if (k === 10 && !s.pre[w]) out.push(mkScene('pre' + w, w + '-10 · 대장 앞에서', w, WORLD[w - 1].pre, { mark: () => { s.pre[w] = 1; } }));
    return out;
  };
  /* 보스를 이긴 뒤: 친구를 구출하고(첫 번째만) 10번째 월드면 엔딩까지 */
  SB.storyAfter = (n) => {
    const s = state(), w = n / 10, out = [], fr0 = FRIENDS[w - 1];
    if (n % 10 !== 0 || s.resc[w]) return { scenes: out, friend: null };
    out.push(mkScene('resc' + w, w + '-10 · 구출 작전!', w, WORLD[w - 1].resc, { rescue: true, note: '🎉 새 친구 ' + fr0.name + '(이)가 함께해요! 상점의 “친구”에서 고를 수 있어요.', mark: () => { s.resc[w] = 1; SB.profile.owned['char:' + fr0.id] = true; SB.saveProfile(); } }));
    if (w === 10 && !s.end) out.push(mkScene('end', '엔딩 · 눈나라의 영웅', 10, ENDING(), { ending: true, note: '🏷️ 칭호 “눈 속의 영웅”을 얻었어요!', mark: () => { s.end = 1; const p = SB.profile; p.owned['title:hero'] = true; if (!p.title || p.title === 'none') p.title = 'hero'; SB.saveProfile(); } }));
    return { scenes: out, friend: fr0 };
  };
  SB.storyAll = () => [mkScene('prol', '프롤로그', 1, PROLOGUE())].concat(...WORLD.map((W, i) => [mkScene('intro' + (i + 1), 'intro', i + 1, W.intro), mkScene('pre' + (i + 1), 'pre', i + 1, W.pre), mkScene('resc' + (i + 1), 'resc', i + 1, W.resc)]), [mkScene('end', '엔딩', 10, ENDING(), { ending: true })]);
  SB.FRIENDS = FRIENDS;
  SB.storyState = state;
  SB.storyRescued = rescuedN;
  SB.friendOf = (w) => FRIENDS[w - 1];
})();
