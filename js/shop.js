/* 퐁퐁 눈싸움 — shop: 배경 테마, 상점 목록, 강화, 코인, 기록·통계, 업적, 데일리 미션, 출석 */
(function () {
  'use strict';
  const SB = window.SB;
  const P = () => SB.profile;

  /* ---------- 배경 테마 (3D 장면 색과 장식) ---------- */
  SB.THEMES = [
    { name: '눈사람 마을', icon: '⛄', sky: ['#8fd0f2', '#cdeafa', '#eef8fd'], ground: '#f6fbff', patch: '196,225,242', line: '120,175,210', bank: '#ffffff', hill: '#dcecf6', cap: '#ffffff', tree: '#78c9aa', trunk: '#a8754b', fence: '#c99a6b', trees: 'pine', n: 26, hemi: ['#ffffff', '#b4cfe3', 0.62], sun: 0.5, flake: ['#ffffff', 7, 'snow'], extra: [] },
    { name: '소나무 숲', icon: '🌲', sky: ['#7fc7c0', '#bfe6d8', '#e8f6ec'], ground: '#f2fbf3', patch: '180,222,196', line: '110,170,140', bank: '#f6fff8', hill: '#b9dcc6', cap: '#ffffff', tree: '#3f9f78', trunk: '#8a6038', fence: '#a37a52', trees: 'pine', n: 46, hemi: ['#ffffff', '#a9cfb8', 0.62], sun: 0.5, flake: ['#ffffff', 7, 'snow'], extra: [] },
    { name: '얼음 연못', icon: '🧊', sky: ['#6fc8ee', '#b5e8f8', '#e4f9ff'], ground: '#e2f6ff', patch: '140,210,235', line: '90,170,210', bank: '#eefaff', hill: '#bfe6f5', cap: '#f4fcff', tree: '#8fd8f0', trunk: '#8fb7d1', fence: '#9fd0e6', trees: 'ice', n: 18, hemi: ['#f2fcff', '#a4d4e8', 0.64], sun: 0.5, flake: ['#ffffff', 7, 'snow'], extra: [] },
    { name: '눈사람 장터', icon: '🎪', sky: ['#ffcf9f', '#ffe6c7', '#fff6e8'], ground: '#fff8f0', patch: '240,214,190', line: '220,160,120', bank: '#fffaf3', hill: '#f6d9bd', cap: '#ffffff', tree: '#9bc97a', trunk: '#9a6a3f', fence: '#c27f4f', trees: 'pine', n: 22, hemi: ['#fff6ea', '#d9bfa6', 0.64], sun: 0.52, flake: ['#ffffff', 7, 'snow'], extra: ['bunting'] },
    { name: '눈 요새', icon: '🏯', sky: ['#9fb6d0', '#cdd9e6', '#eef2f7'], ground: '#eef3f8', patch: '170,190,210', line: '110,140,170', bank: '#f3f7fb', hill: '#a9b8c8', cap: '#ffffff', tree: '#7fa99a', trunk: '#7d6a58', fence: '#8d99a8', trees: 'pine', n: 18, hemi: ['#f2f6fb', '#9fb1c4', 0.62], sun: 0.5, flake: ['#ffffff', 7, 'snow'], extra: ['castle:#b8c4d0:#8e9cab'] },
    { name: '오로라 언덕', icon: '🌌', sky: ['#0b1d4d', '#25477f', '#5a79b0'], ground: '#d9e4f5', patch: '150,170,215', line: '120,140,200', bank: '#e6eefb', hill: '#4b5e92', cap: '#dfe8ff', tree: '#4aa58c', trunk: '#5e5272', fence: '#7d6a8f', trees: 'pine', n: 26, hemi: ['#bcd0ff', '#5a6a9a', 0.52], sun: 0.36, flake: ['#e8f0ff', 7, 'snow'], extra: ['aurora', 'stars'] },
    { name: '사탕 눈나라', icon: '🍭', sky: ['#ffb3d6', '#ffd9ec', '#fff0f7'], ground: '#fff6fb', patch: '255,196,222', line: '240,150,190', bank: '#ffffff', hill: '#ffc9e3', cap: '#ffffff', tree: '#ff8fbf', trunk: '#ffffff', fence: '#ff8fbf', trees: 'candy', n: 24, hemi: ['#fff4fa', '#e8b4cc', 0.66], sun: 0.5, flake: ['#ffffff', 7, 'snow'], extra: [] },
    { name: '크리스마스 마을', icon: '🎄', sky: ['#243a6b', '#6a5a92', '#e8b0a4'], ground: '#fbf3f3', patch: '230,190,190', line: '200,120,120', bank: '#ffffff', hill: '#8f7f9f', cap: '#ffffff', tree: '#2f8a5b', trunk: '#6e4a2c', fence: '#b04a4a', trees: 'lights', n: 24, hemi: ['#ffe9dc', '#9c8aa8', 0.6], sun: 0.44, flake: ['#ffffff', 7, 'snow'], extra: ['lights'] },
    { name: '별빛 설산', icon: '🌙', sky: ['#060b24', '#14245a', '#2b4a8a'], ground: '#dfe8f7', patch: '150,170,215', line: '120,140,200', bank: '#e8eefb', hill: '#2c3e75', cap: '#cfdcff', tree: '#2f7f7a', trunk: '#4b4560', fence: '#5b6a8f', trees: 'pine', n: 26, hemi: ['#aab8ff', '#4a5a8a', 0.5], sun: 0.34, flake: ['#e8f0ff', 7, 'snow'], extra: ['stars', 'moon'] },
    { name: '왕의 얼음성', icon: '🏰', sky: ['#7fb6ff', '#c3dcff', '#f0f6ff'], ground: '#f1f7ff', patch: '175,205,245', line: '110,150,220', bank: '#ffffff', hill: '#b8d0f5', cap: '#ffffff', tree: '#8fc0ef', trunk: '#8fb0d6', fence: '#e3c25a', trees: 'ice', n: 14, hemi: ['#f4f8ff', '#a8c0e8', 0.64], sun: 0.52, flake: ['#ffffff', 7, 'snow'], extra: ['castle:#eef6ff:#ffd24a'] },
    { name: '벚꽃 언덕', icon: '🌸', sky: ['#ffc2d4', '#ffe0ea', '#fff4f8'], ground: '#fff7fa', patch: '250,205,220', line: '235,160,185', bank: '#ffffff', hill: '#ffd3e1', cap: '#ffffff', tree: '#ff9fbf', trunk: '#8a5a48', fence: '#c98e7a', trees: 'sakura', n: 22, hemi: ['#fff5f8', '#e8b9c8', 0.66], sun: 0.5, flake: ['#ffb3c9', 9, 'petal'], extra: [] },
    { name: '황금 노을', icon: '🌇', sky: ['#ff8a5c', '#ffc27a', '#fff0cf'], ground: '#fff6e8', patch: '245,205,160', line: '225,150,100', bank: '#fffaf0', hill: '#e9a56f', cap: '#ffe9c9', tree: '#8aa05a', trunk: '#8a5a38', fence: '#b9774a', trees: 'pine', n: 24, hemi: ['#fff0d8', '#d0a98c', 0.62], sun: 0.62, flake: ['#fff3d8', 7, 'snow'], extra: ['sun'] },
    { name: '얼음 동굴', icon: '💠', sky: ['#12304f', '#1f5f86', '#6bb8d8'], ground: '#d6f1fb', patch: '140,205,230', line: '90,160,205', bank: '#e9f9ff', hill: '#2f6f96', cap: '#c9efff', tree: '#8fe0f5', trunk: '#5aa0c0', fence: '#7cc4e0', trees: 'ice', n: 20, hemi: ['#cfeeff', '#5a8fb0', 0.55], sun: 0.38, flake: ['#d8f4ff', 7, 'snow'], extra: ['stars'] },
    { name: '달콤 케이크', icon: '🍰', sky: ['#ffd1a8', '#ffe9d6', '#fff7ef'], ground: '#fff9f2', patch: '255,225,200', line: '235,170,140', bank: '#fffdf9', hill: '#ffd8c2', cap: '#ffffff', tree: '#ff9db8', trunk: '#ffffff', fence: '#c98a5a', trees: 'candy', n: 22, hemi: ['#fff6ee', '#e8c4a8', 0.66], sun: 0.5, flake: ['#ffffff', 8, 'snow'], extra: ['bunting'] },
    { name: '겨울 축제', icon: '🎡', sky: ['#2a2457', '#7a4a8f', '#f0a36a'], ground: '#fcf4f0', patch: '235,200,200', line: '205,130,130', bank: '#fffaf8', hill: '#6f4f8a', cap: '#ffffff', tree: '#2f8a5b', trunk: '#6e4a2c', fence: '#d65a5a', trees: 'lights', n: 24, hemi: ['#ffe6d0', '#9a82a8', 0.58], sun: 0.4, flake: ['#fff3d8', 7, 'snow'], extra: ['lights', 'stars'] },
    { name: '우주 설원', icon: '🪐', sky: ['#050316', '#1b1048', '#3a2a8a'], ground: '#e4dcff', patch: '170,160,230', line: '130,120,210', bank: '#efeaff', hill: '#32267a', cap: '#d7ceff', tree: '#7a6adf', trunk: '#4a4068', fence: '#8a7ad0', trees: 'ice', n: 18, hemi: ['#c8bcff', '#5a4a9a', 0.5], sun: 0.3, flake: ['#e0d8ff', 8, 'snow'], extra: ['aurora', 'stars', 'moon'] },
    { name: '은빛 호수', icon: '🌕', sky: ['#5f7a96', '#a9bccd', '#e3ebf2'], ground: '#f1f5f9', patch: '190,205,220', line: '130,150,175', bank: '#f7fafc', hill: '#8da2b8', cap: '#ffffff', tree: '#6f9a92', trunk: '#6a6a72', fence: '#8e9db0', trees: 'pine', n: 26, hemi: ['#eef3f8', '#9fb0c4', 0.6], sun: 0.42, flake: ['#ffffff', 7, 'snow'], extra: ['moon'] },
    { name: '단풍 눈마을', icon: '🍁', sky: ['#ffb066', '#ffd9a8', '#fff2de'], ground: '#fff7ec', patch: '245,215,170', line: '215,150,95', bank: '#fffaf2', hill: '#e8a060', cap: '#ffffff', tree: '#e8743c', trunk: '#7a4a2c', fence: '#b0703c', trees: 'sakura', n: 24, hemi: ['#fff0dc', '#d6a984', 0.62], sun: 0.55, flake: ['#ffb066', 9, 'petal'], extra: [] },
    { name: '민트 초코 눈밭', icon: '🍫', sky: ['#8fe6d0', '#c9f4e8', '#f0fcf7'], ground: '#f3fffb', patch: '185,235,215', line: '110,185,160', bank: '#fbfffd', hill: '#a6e3d0', cap: '#ffffff', tree: '#6b4a38', trunk: '#ffffff', fence: '#6b4a38', trees: 'candy', n: 22, hemi: ['#f4fffb', '#a8d4c4', 0.66], sun: 0.5, flake: ['#ffffff', 8, 'snow'], extra: [] },
    { name: '일출 설산', icon: '🌄', sky: ['#ff7a8a', '#ffb27a', '#ffe9c4'], ground: '#fff3ea', patch: '245,205,190', line: '220,140,120', bank: '#fff9f4', hill: '#d98a8a', cap: '#fff2ea', tree: '#7a9a6a', trunk: '#7a4a38', fence: '#c8745a', trees: 'pine', n: 24, hemi: ['#ffeadb', '#cfa09a', 0.62], sun: 0.6, flake: ['#fff3e0', 7, 'snow'], extra: ['sun'] },
  ];
  SB.WORLD_THEME_COUNT = 10;

  /* ---------- 상점 목록 ---------- */
  const CATS = [
    { id: 'char', name: '친구', icon: '🐧', field: 'char' },
    { id: 'hat', name: '모자', icon: '🎩', field: 'hat' },
    { id: 'scarf', name: '목도리', icon: '🧣', field: 'scarf' },
    { id: 'outfit', name: '옷', icon: '👕', field: 'outfit' },
    { id: 'face', name: '안경', icon: '🕶️', field: 'face' },
    { id: 'shot', name: '눈덩이', icon: '❄️', field: 'shot' },
    { id: 'fx', name: '효과', icon: '✨', field: 'fx' },
    { id: 'bg', name: '배경', icon: '🏞️', field: 'bg' },
    { id: 'title', name: '칭호', icon: '🏷️', field: 'title' },
    { id: 'maker', name: '장인', icon: '⛏️', field: null },
    { id: 'up', name: '강화', icon: '💪', field: null },
  ];
  const items = [];
  const add = (cat, id, name, lv, price, o) => { const c = CATS.find((x) => x.id === cat); items.push(Object.assign({ cat, id, name, lv, price, key: cat + ':' + id, field: c.field, val: id }, o || {})); };
  /* 가격: 레벨이 높을수록 한 판에서 버는 코인이 늘어나므로, "몇 판 벌면 살 수 있나"로 정한다. c 6판 · r 14판 · e 30판 · l 65판 · m 120판 */
  const RAR = { c: 5, r: 12, e: 26, l: 55, m: 100 };
  const pr = (lv, r) => Math.max(10, Math.round((RAR[r] * (45 + 0.7 * lv)) / 10) * 10);
  /* 행: [id, 이름, 해금 레벨, 등급(0=기본 · c r e l m · x=레벨 보상 전용), 아이콘, 추가 속성] */
  const rows = (cat, list) => list.forEach((a) => {
    const ex = a[3] === 'x', price = a[3] === 0 || ex ? 0 : pr(a[2], a[3]);
    add(cat, a[0], a[1], a[2], price, Object.assign({ icon: a[4], rar: a[3], ex: ex }, a[5] || {}));
  });
  rows('char', [['penguin', '펭귄', 1, 0, '🐧'], ['bear', '아기곰', 3, 'c', '🐻'], ['fox', '여우', 6, 'c', '🦊'], ['bunny', '토끼', 10, 'r', '🐰'], ['panda', '판다', 15, 'r', '🐼'], ['cat', '고양이', 20, 'r', '🐱'], ['chick', '병아리', 25, 'r', '🐥'],
    ['frog', '개구리', 30, 'e', '🐸'], ['pig', '아기돼지', 36, 'e', '🐷'], ['owl', '부엉이', 42, 'e', '🦉'], ['sheep', '양', 48, 'e', '🐑'], ['lion', '사자', 56, 'l', '🦁'], ['dino', '아기공룡', 64, 'l', '🦖'], ['robot', '로봇', 74, 'l', '🤖'], ['unicorn', '유니콘', 80, 'x', '🦄'], ['alien', '외계인', 84, 'm', '👽']]);
  rows('hat', [['none', '없음', 1, 0, '🚫'], ['beanie', '방울모자', 2, 'c', '🧢'], ['ribbon', '리본', 3, 'c', '🎀'], ['earmuffs', '귀마개', 5, 'c', '🎧'], ['flower', '꽃', 7, 'c', '🌼'], ['santa', '산타모자', 9, 'c', '🎅'], ['sprout', '새싹', 11, 'c', '🌱'],
    ['strawhat', '밀짚모자', 13, 'r', '👒'], ['antlers', '루돌프 뿔', 15, 'r', '🦌'], ['party', '고깔모자', 17, 'r', '🥳'], ['catears', '고양이 귀', 19, 'r', '🐱'], ['bunnyears', '토끼 귀', 21, 'r', '🐰'], ['chef', '요리사 모자', 24, 'r', '👨‍🍳'], ['helmet', '눈 헬멧', 27, 'r', '⛑️'],
    ['pirate', '해적 모자', 30, 'e', '🏴‍☠️'], ['cowboy', '카우보이 모자', 33, 'e', '🤠'], ['mushroom', '버섯 모자', 36, 'e', '🍄'], ['pumpkin', '호박 모자', 39, 'e', '🎃'], ['tiara', '눈꽃 티아라', 40, 'x', '💎'], ['propeller', '프로펠러 모자', 42, 'e', '🚁'], ['ninja', '닌자 머리띠', 45, 'e', '🥷'], ['grad', '졸업 모자', 48, 'e', '🎓'],
    ['viking', '바이킹 투구', 52, 'l', '🪓'], ['wizard', '마법사 모자', 56, 'l', '🧙'], ['tophat', '신사 모자', 60, 'l', '🎩'], ['laurel', '월계관', 64, 'l', '🏛️'], ['crown', '왕관', 70, 'l', '👑'], ['halo', '천사 고리', 78, 'm', '😇']]);
  [['sky', '하늘색', 1, 0, '#4aa3f0'], ['pink', '분홍색', 1, 'c', '#ff7aa8'], ['mint', '민트색', 2, 'c', '#52c7b8'], ['orange', '주황색', 3, 'c', '#ff9a3d'], ['yellow', '노란색', 4, 'c', '#ffd24a'], ['purple', '보라색', 5, 'c', '#a678ff'], ['red', '빨간색', 6, 'c', '#ef5350'], ['lime', '연두색', 8, 'c', '#8ed35f'], ['black', '검은색', 10, 'c', '#3b4252'], ['white', '하얀색', 12, 'c', '#ffffff'],
    ['teal', '청록색', 14, 'r', '#1fa6a6'], ['navy', '남색', 17, 'r', '#2c3e8f'], ['peach', '복숭아색', 20, 'r', '#ffb199'], ['lavender', '라벤더색', 24, 'r', '#c7b5ff'], ['brown', '밤색', 28, 'r', '#8a5a3c'], ['wine', '와인색', 33, 'e', '#8e2b4a'], ['coral', '산호색', 38, 'e', '#ff6f61'], ['ice', '얼음색', 44, 'e', '#bfe9ff'], ['gold', '황금색', 50, 'l', '#f2c14e'], ['rosegold', '로즈골드', 60, 'l', '#e8a598']].forEach((a) => add('scarf', a[0], a[1], a[2], a[3] === 0 ? 0 : pr(a[2], a[3]), { val: a[4], color: a[4], icon: '🧣', rar: a[3] }));
  rows('outfit', [['none', '없음', 1, 0, '🚫'], ['stripes', '줄무늬 옷', 4, 'c', '👕'], ['tie', '넥타이', 6, 'c', '👔'], ['bowtie', '나비넥타이', 8, 'c', '🎀'], ['apron', '앞치마', 11, 'c', '👩‍🍳'], ['backpack', '책가방', 14, 'r', '🎒'], ['overalls', '멜빵바지', 18, 'r', '👖'], ['lei', '꽃목걸이', 22, 'r', '🌺'], ['tutu', '발레 치마', 26, 'r', '🩰'], ['lifebuoy', '튜브', 30, 'r', '🛟'],
    ['cape', '망토', 36, 'e', '🦸'], ['medal', '황금 메달', 50, 'x', '🏅'], ['armor', '은빛 갑옷', 50, 'e', '🛡️'], ['jetpack', '제트팩', 58, 'l', '🚀'], ['wings', '천사 날개', 68, 'l', '🪽']]);
  rows('face', [['none', '없음', 1, 0, '🚫'], ['glasses', '동그란 안경', 5, 'c', '👓'], ['mustache', '콧수염', 9, 'c', '🥸'], ['rednose', '빨간 코', 13, 'c', '🔴'], ['sunglasses', '선글라스', 16, 'r', '🕶️'], ['eyepatch', '해적 안대', 20, 'r', '🏴‍☠️'], ['monocle', '외눈 안경', 25, 'r', '🧐'], ['heartglasses', '하트 안경', 30, 'r', '💖'],
    ['goggles', '스키 고글', 36, 'e', '🥽'], ['glasses3d', '3D 안경', 42, 'e', '🎬'], ['starglasses', '별 안경', 50, 'e', '⭐'], ['heromask', '영웅 가면', 60, 'l', '🎭']]);
  rows('shot', [['plain', '눈덩이', 1, 0, '⚪'], ['strawberry', '딸기 눈덩이', 3, 'c', '🍓'], ['mint', '민트 눈덩이', 6, 'c', '🍃'], ['blueberry', '블루베리 눈덩이', 9, 'c', '🫐'], ['lemon', '레몬 눈덩이', 12, 'c', '🍋'], ['choco', '초코 눈덩이', 15, 'r', '🍫'], ['grape', '포도 눈덩이', 19, 'r', '🍇'], ['cookie', '쿠키 눈덩이', 24, 'r', '🍪'], ['pumpkin', '호박 눈덩이', 29, 'r', '🎃'],
    ['ice', '얼음 결정', 30, 'x', '🧊'], ['cotton', '솜사탕 눈덩이', 34, 'r', '🍥'], ['heart', '하트 눈덩이', 40, 'e', '💗'], ['fire', '불꽃 눈덩이', 46, 'e', '🔥'], ['gold', '황금 눈덩이', 54, 'l', '🌟'], ['rainbow', '무지개 눈덩이', 66, 'l', '🌈'], ['galaxy', '은하 눈덩이', 100, 'x', '🌌']]);
  rows('fx', [['none', '없음', 1, 0, '🚫'], ['sparkle', '반짝이', 12, 'c', '✨'], ['bubbles', '비눗방울', 18, 'c', '🫧'], ['snowdust', '눈꽃 가루', 20, 'x', '❄️'], ['petals', '꽃잎', 26, 'r', '🌸'], ['hearts', '하트', 34, 'r', '💕'], ['stars', '별똥별', 44, 'e', '⭐'], ['flame', '불꽃 꼬리', 52, 'e', '🔥'], ['rainbowfx', '무지개 꼬리', 62, 'l', '🌈'], ['galaxyfx', '은하수', 70, 'x', '🌌']]);
  rows('title', [['none', '없음', 1, 0, '🚫'], ['rookie', '새내기 눈꾼', 2, 'c', '🌱'], ['dream', '눈싸움 꿈나무', 5, 'c', '🌿'], ['sprout', '눈싸움 새싹', 10, 'x', '🌱'], ['fairy', '눈덩이 요정', 12, 'c', '🧚'], ['friend', '눈의 친구', 16, 'r', '🤝'], ['sniper', '명사수', 22, 'r', '🎯'], ['hero', '눈 속의 영웅', 32, 'r', '🦸'], ['general', '얼음 장군', 42, 'e', '🎖️'], ['ruler', '설원의 지배자', 52, 'e', '🏔️'],
    ['hunter', '눈보라 사냥꾼', 62, 'l', '🌨️'], ['king', '겨울 왕', 72, 'l', '👑'], ['legend', '눈의 전설', 90, 'x', '🌟'], ['master', '눈싸움 마스터', 100, 'x', '🏆'], ['myth', '전설의 눈사람', 86, 'm', '⛄']]);
  [[0, 1, 0], [1, 3, 'c'], [2, 6, 'c'], [3, 9, 'r'], [4, 12, 'r'], [10, 15, 'r'], [11, 18, 'r'], [6, 21, 'r'], [5, 24, 'e'], [7, 27, 'e'], [8, 30, 'e'], [9, 35, 'e'], [12, 40, 'e'], [13, 45, 'e'], [14, 50, 'e'], [16, 55, 'l'], [17, 60, 'l'], [15, 60, 'x'], [18, 66, 'l'], [19, 72, 'l']]
    .forEach((a) => add('bg', 't' + a[0], SB.THEMES[a[0]].name, a[1], a[2] === 0 ? 0 : a[2] === 'x' ? 0 : pr(a[1], a[2]), { val: a[0], icon: SB.THEMES[a[0]].icon, theme: a[0], rar: a[2], ex: a[2] === 'x' }));
  const CORD = {}; CATS.forEach((c, i) => (CORD[c.id] = i));
  items.sort((x, y) => (x.cat === y.cat ? x.lv - y.lv || x.price - y.price : CORD[x.cat] - CORD[y.cat]));
  const byKey = {}; items.forEach((it) => (byKey[it.key] = it));
  SB.SHOP = { cats: CATS, items, byKey };

  /* 강화: 코인으로 영구 능력치를 올린다. 단계마다 필요한 레벨이 있다 */
  SB.UPS = [
    { id: 'hp', name: '튼튼 몸', icon: '❤️', costs: [600, 1200, 2000, 3200, 5000, 7500], lvs: [8, 20, 32, 48, 64, 84], desc: (n) => '체력 +' + n },
    { id: 'speed', name: '빠른 발', icon: '👟', costs: [400, 900, 1600, 2600, 4000, 6000], lvs: [6, 16, 28, 40, 56, 76], desc: (n) => '이동 속도 +' + n * 2 + '%' },
    { id: 'cd', name: '빠른 손', icon: '🖐️', costs: [500, 1000, 1800, 2800, 4200, 6200], lvs: [10, 22, 34, 46, 60, 80], desc: (n) => '던지기 대기 -' + n * 4 + '%' },
    { id: 'charge', name: '힘 모으기', icon: '💥', costs: [400, 900, 1600, 2600, 4000, 6000], lvs: [12, 24, 36, 50, 66, 86], desc: (n) => '힘 모으는 시간 -' + n * 4 + '%' },
    { id: 'carry', name: '큰 주머니', icon: '🎒', costs: [1000, 2400, 4800, 8000], lvs: [20, 40, 60, 90], desc: (n) => '눈덩이 +' + n + '개 더 들기' },
    { id: 'mrate', name: '장인 손놀림', icon: '⚡', costs: [300, 600, 1000, 1600, 2400, 3400, 4600, 6200, 8000], lvs: [4, 10, 16, 22, 30, 38, 48, 60, 76], desc: (n) => '눈덩이 만드는 시간 -' + n * 6 + '%' },
    { id: 'mcap', name: '장인 창고', icon: '📦', costs: [400, 800, 1300, 2000, 3000, 4300, 6000], lvs: [6, 14, 22, 30, 42, 54, 70], desc: (n) => '더미 최대 +' + n + '개' },
    { id: 'mguard', name: '장인 단단히', icon: '🛡️', costs: [500, 1000, 1800, 3000, 4800], lvs: [12, 24, 38, 54, 72], desc: (n) => '맞았을 때 멈춤 -' + n * 12 + '%' },
  ];
  SB.UPS.forEach((u) => (u.max = u.costs.length));

  /* ---------- 프로필 보정 (이전 저장 데이터 이어받기) ---------- */
  const DEFAULTS = { char: 'penguin', hat: 'none', scarf: '#4aa3f0', outfit: 'none', face: 'none', shot: 'plain', bg: 0, title: 'none', fx: 'none' };
  SB.migrate = function () {
    const p = P();
    if (typeof p.coins !== 'number') p.coins = 100;
    if (!p.owned) {
      p.owned = {};
      for (const it of items) if (!it.ex && (it.price === 0 || ((it.cat === 'char' || it.cat === 'hat') && it.lv <= p.level && it.lv <= 12))) p.owned[it.key] = true;   /* 예전 레벨 선물은 그대로 갖는다 */
    }
    for (const it of items) if (it.price === 0 && !it.ex) p.owned[it.key] = true;
    if (!p.lvc) p.lvc = {};
    if (!p.colc) p.colc = {};
    for (const k in DEFAULTS) if (p[k] === undefined) p[k] = DEFAULTS[k];
    if (!p.up) p.up = {};
    if (!p.badges) p.badges = {};
    if (!p.st) p.st = {};
    const st = p.st, z = { games: 0, wins: 0, losses: 0, draws: 0, throws: 0, hits: 0, hurt: 0, picked: 0, makerHits: 0, kos: 0, strong: 0, time: 0, coinsEarned: 0, streak: 0, bestStreak: 0, advPlays: 0, advWins: 0, pvp: 0, coop: 0, flawless: 0, fastest: 0, bestHits: 0, bestAcc: 0 };
    for (const k in z) if (typeof st[k] !== 'number') st[k] = z[k];
    if (!st.vs) st.vs = {};
    [1, 2, 3].forEach((n) => { if (!st.vs[n]) st.vs[n] = { g: 0, w: 0 }; });
    if (!p.att) p.att = { last: '', streak: 0 };
    if (!p.free) p.free = { size: 1, opp: 'ai', diff: 'mid', free: 0 };
    if (!p.advDiff) p.advDiff = 'mid';
  };
  SB.isOwned = (it) => !!P().owned[it.key];
  SB.isEquipped = (it) => it.field && (P()[it.field] === undefined ? DEFAULTS[it.field] : P()[it.field]) === it.val;
  SB.equip = (it) => { if (!it.field || !SB.isOwned(it)) return false; P()[it.field] = it.val; SB.saveProfile(); return true; };
  SB.canBuy = (it) => {
    const p = P();
    if (SB.isOwned(it)) return { ok: false, why: 'owned' };
    if (it.ex) return { ok: false, why: 'ex', lv: it.lv };
    if (p.level < it.lv) return { ok: false, why: 'lv', lv: it.lv };
    if (p.coins < it.price) return { ok: false, why: 'coin', need: it.price - p.coins };
    return { ok: true };
  };
  SB.buy = (it) => { const c = SB.canBuy(it); if (!c.ok) return c; P().coins -= it.price; P().owned[it.key] = true; SB.equip(it); SB.saveProfile(); return c; };
  SB.addCoins = (n) => { const p = P(); p.coins += n; p.st.coinsEarned += Math.max(0, n); SB.saveProfile(); };
  SB.upLevel = (id) => P().up[id] || 0;
  SB.upNext = (u) => { const n = SB.upLevel(u.id); return n >= u.max ? null : { cost: u.costs[n], lv: u.lvs[n] }; };
  SB.buyUp = (u) => {
    const p = P(), nx = SB.upNext(u);
    if (!nx) return { ok: false, why: 'max' };
    if (p.level < nx.lv) return { ok: false, why: 'lv', lv: nx.lv };
    if (p.coins < nx.cost) return { ok: false, why: 'coin', need: nx.cost - p.coins };
    p.coins -= nx.cost; p.up[u.id] = SB.upLevel(u.id) + 1; SB.saveProfile(); return { ok: true };
  };
  /* 새로 살 수 있게 된 것(레벨 도달) 개수 */
  SB.shopNew = (fromLv, toLv) => items.filter((it) => !it.ex && !SB.isOwned(it) && it.lv > fromLv && it.lv <= toLv).length + SB.UPS.reduce((a, u) => { const nx = SB.upNext(u); return a + (nx && nx.lv > fromLv && nx.lv <= toLv ? 1 : 0); }, 0);

  /* ---------- 날짜 / 데일리 미션 ---------- */
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const dkey = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  SB.today = dkey;
  const POOL = [
    { k: 'throws', icon: '❄️', n: [20, 40, 70], txt: (n) => '눈덩이 ' + n + '번 던지기' },
    { k: 'hits', icon: '🎯', n: [6, 12, 20], txt: (n) => '눈덩이 ' + n + '번 맞추기' },
    { k: 'wins', icon: '🏆', n: [1, 2, 3], txt: (n) => n + '판 이기기' },
    { k: 'games', icon: '🎮', n: [2, 3, 5], txt: (n) => n + '판 플레이하기' },
    { k: 'picked', icon: '🧺', n: [8, 16, 28], txt: (n) => '눈덩이 ' + n + '개 줍기' },
    { k: 'makerHits', icon: '⛏️', n: [1, 3, 5], txt: (n) => '눈덩이 장인 ' + n + '번 맞추기' },
    { k: 'strong', icon: '💥', n: [3, 6, 10], txt: (n) => '꾹 눌러 세게 ' + n + '번 던지기' },
    { k: 'advWins', icon: '⛄', n: [1, 2, 3], txt: (n) => '스토리 스테이지 ' + n + '번 클리어' },
    { k: 'freeWins', icon: '🤼', n: [1, 1, 2], txt: (n) => '자유게임 ' + n + '판 이기기' },
    { k: 'kos', icon: '⭐', n: [2, 4, 7], txt: (n) => '친구 ' + n + '명 쓰러뜨리기' },
    { k: 'flawless', icon: '🛡️', n: [1, 1, 2], txt: (n) => '한 번도 안 맞고 ' + n + '번 이기기' },
  ];
  const REW = [{ c: 60, x: 40 }, { c: 100, x: 70 }, { c: 160, x: 110 }];
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  SB.dailyEnsure = function () {
    const p = P(), k = dkey();
    if (p.daily && p.daily.d === k) return p.daily;
    const rnd = SB.mulberry(hash(k)), pool = POOL.slice(), m = [];
    for (let i = 0; i < 3; i++) {
      const e = pool.splice((rnd() * pool.length) | 0, 1)[0], need = e.n[i];
      m.push({ k: e.k, icon: e.icon, txt: e.txt(need), need, got: 0, cl: false, c: REW[i].c, x: REW[i].x });
    }
    p.daily = { d: k, m, bonus: false };
    SB.saveProfile();
    return p.daily;
  };
  SB.claimMission = function (i) {
    const d = SB.dailyEnsure(), m = d.m[i];
    if (!m || m.cl || m.got < m.need) return null;
    m.cl = true; SB.addCoins(m.c); const info = SB.addXp(m.x);
    SB.saveProfile(); return { coins: m.c, xp: m.x, ups: info.ups.length };
  };
  SB.BONUS = 150;
  SB.bonusReady = () => { const d = SB.dailyEnsure(); return !d.bonus && d.m.every((m) => m.cl); };
  SB.claimBonus = function () { if (!SB.bonusReady()) return null; SB.dailyEnsure().bonus = true; SB.addCoins(SB.BONUS); SB.saveProfile(); return { coins: SB.BONUS }; };
  SB.ATT = [30, 40, 60, 80, 100, 130, 250];
  SB.attState = function () {
    const a = P().att, t = dkey(), y = dkey(new Date(Date.now() - 864e5));
    const can = a.last !== t, cont = a.last === y || a.last === t;
    const next = can ? (cont ? (a.streak % 7) + 1 : 1) : ((a.streak - 1) % 7) + 1;   /* 오늘(또는 방금) 받은 칸 번호 */
    return { can, day: next, streak: a.streak, got: can ? next - 1 : next };
  };
  SB.claimAtt = function () {
    const s = SB.attState(), a = P().att; if (!s.can) return null;
    a.streak = a.last === dkey(new Date(Date.now() - 864e5)) ? a.streak + 1 : 1; a.last = dkey();
    const c = SB.ATT[(a.streak - 1) % 7]; SB.addCoins(c); SB.saveProfile(); return { coins: c, day: ((a.streak - 1) % 7) + 1 };
  };
  SB.hasAlert = function () {
    const d = SB.dailyEnsure();
    return SB.attState().can || SB.bonusReady() || d.m.some((m) => !m.cl && m.got >= m.need);
  };
  SB.msToMidnight = () => { const n = new Date(), e = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return e - n; };

  /* ---------- 업적 ---------- */
  const stagesCleared = () => Object.keys(P().stages || {}).filter((k) => P().stages[k] > 0).length;
  const stagesStars = () => Object.keys(P().stages || {}).reduce((a, k) => a + (P().stages[k] || 0), 0);
  const ownedN = () => Object.keys(P().owned || {}).length;
  const B = [];
  const bd = (id, icon, name, desc, cur, max, coins) => B.push({ id, icon, name, desc, cur, max, coins });
  bd('w1', '🥇', '첫 승리', '처음으로 이겨요', (s) => s.wins, 1, 30);
  bd('w10', '🏅', '승리 10번', '10번 이겨요', (s) => s.wins, 10, 50);
  bd('w50', '🏆', '승리 50번', '50번 이겨요', (s) => s.wins, 50, 120);
  bd('w200', '👑', '승리 200번', '200번 이겨요', (s) => s.wins, 200, 300);
  bd('t100', '❄️', '눈덩이 100개', '눈덩이를 100번 던져요', (s) => s.throws, 100, 40);
  bd('t1000', '☃️', '눈덩이 1000개', '눈덩이를 1000번 던져요', (s) => s.throws, 1000, 150);
  bd('h50', '🎯', '명중 50번', '눈덩이를 50번 맞춰요', (s) => s.hits, 50, 50);
  bd('h500', '🏹', '명중 500번', '눈덩이를 500번 맞춰요', (s) => s.hits, 500, 200);
  bd('m10', '⛏️', '장인 사냥꾼', '상대 장인을 10번 맞춰요', (s) => s.makerHits, 10, 60);
  bd('m50', '🔨', '장인 방해왕', '상대 장인을 50번 맞춰요', (s) => s.makerHits, 50, 160);
  bd('p100', '🧺', '눈덩이 수집가', '눈덩이를 100개 주워요', (s) => s.picked, 100, 60);
  bd('p500', '🧊', '눈덩이 부자', '눈덩이를 500개 주워요', (s) => s.picked, 500, 180);
  bd('s30', '💥', '힘센 팔', '세게 30번 던져요', (s) => s.strong, 30, 70);
  bd('s200', '🔥', '대포 팔', '세게 200번 던져요', (s) => s.strong, 200, 200);
  bd('st3', '🔗', '3연승', '연달아 3번 이겨요', (s) => s.bestStreak, 3, 50);
  bd('st7', '⚡', '7연승', '연달아 7번 이겨요', (s) => s.bestStreak, 7, 160);
  bd('fl3', '🛡️', '무적 눈사람', '한 번도 안 맞고 3번 이겨요', (s) => s.flawless, 3, 100);
  bd('rs5', '🤝', '구출대', '스토리에서 친구 5명 구출', () => (SB.storyRescued ? SB.storyRescued() : 0), 5, 150);
  bd('rs10', '🦸', '눈나라의 영웅', '스토리 모드 엔딩 보기', () => ((P().story || {}).end ? 1 : 0), 1, 500);
  bd('c10', '🗺️', '모험가', '스토리 스테이지 10개 클리어', () => stagesCleared(), 10, 80);
  bd('c50', '🧭', '탐험가', '스토리 스테이지 50개 클리어', () => stagesCleared(), 50, 250);
  bd('c100', '🌟', '눈의 전설', '스토리 스테이지 100개 클리어', () => stagesCleared(), 100, 600);
  bd('sr100', '⭐', '별 모으기', '별을 100개 모아요', () => stagesStars(), 100, 200);
  bd('l10', '📈', '레벨 10', '레벨 10에 도달해요', () => P().level, 10, 80);
  bd('l25', '📊', '레벨 25', '레벨 25에 도달해요', () => P().level, 25, 200);
  bd('l50', '🚀', '레벨 50', '레벨 50에 도달해요', () => P().level, 50, 500);
  bd('o15', '🛍️', '멋쟁이', '꾸미기 아이템 15개 모아요', () => ownedN(), 15, 100);
  bd('o40', '💎', '패션왕', '꾸미기 아이템 40개 모아요', () => ownedN(), 40, 300);
  bd('v3', '🤼', '3대3 승리', '3:3 게임에서 이겨요', (s) => s.vs[3].w, 1, 70);
  bd('pv5', '🤝', '친구와 한판', '친구와 5판 해요', (s) => s.pvp + s.coop, 5, 80);
  bd('tm1', '⏰', '1시간 놀이', '1시간 동안 놀아요', (s) => Math.floor(s.time / 60), 60, 100);
  bd('w500', '🌠', '승리 500번', '500번 이겨요', (s) => s.wins, 500, 600);
  bd('st10', '🔥', '10연승', '연달아 10번 이겨요', (s) => s.bestStreak, 10, 300);
  bd('fl10', '✨', '철벽 눈사람', '한 번도 안 맞고 10번 이겨요', (s) => s.flawless, 10, 300);
  bd('t5000', '🌨️', '눈덩이 5000개', '눈덩이를 5000번 던져요', (s) => s.throws, 5000, 600);
  bd('h2000', '🎖️', '명중 2000번', '눈덩이를 2000번 맞춰요', (s) => s.hits, 2000, 500);
  bd('p2000', '🧺', '눈덩이 창고지기', '눈덩이를 2000개 주워요', (s) => s.picked, 2000, 400);
  bd('c25', '🗺️', '길 나선 용사', '스토리 스테이지 25개 클리어', () => stagesCleared(), 25, 150);
  bd('c75', '🏔️', '눈산 정복자', '스토리 스테이지 75개 클리어', () => stagesCleared(), 75, 400);
  bd('sr200', '🌟', '별 부자', '별을 200개 모아요', () => stagesStars(), 200, 400);
  bd('sr300', '💫', '별빛 완성', '별을 300개 모두 모아요', () => stagesStars(), 300, 1000);
  bd('l75', '🌠', '레벨 75', '레벨 75에 도달해요', () => P().level, 75, 800);
  bd('l100', '🏆', '레벨 100', '레벨 100에 도달해요', () => P().level, 100, 2000);
  bd('o80', '🧿', '수집왕', '꾸미기 아이템 80개 모아요', () => ownedN(), 80, 600);
  bd('o120', '🏺', '컬렉터', '꾸미기 아이템 120개 모아요', () => ownedN(), 120, 1000);
  bd('tm5', '⌛', '5시간 놀이', '5시간 동안 놀아요', (s) => Math.floor(s.time / 60), 300, 300);
  bd('rich', '💰', '코인 부자', '코인을 총 10000개 벌어요', (s) => s.coinsEarned, 10000, 300);
  bd('rich2', '🤑', '코인 대부호', '코인을 총 50000개 벌어요', (s) => s.coinsEarned, 50000, 800);
  SB.BADGES = B;
  SB.badgeCur = (b) => Math.min(b.max, b.cur(P().st));

  /* ---------- 한 판이 끝났을 때: 기록, 미션 진행, 코인, 업적 ---------- */
  SB.recordGame = function (res) {
    const p = P(), st = p.st, s = res.stat || {}, c = res.cfg || {}, adv = res.mode === 'adventure', friend = !adv && c.opp === 'friend';
    const win = adv ? !!res.win : !friend && res.winner === 0, draw = !adv && res.winner < 0, loss = !win && !draw && !friend;
    st.games++; if (win) st.wins++; else if (loss) st.losses++; else if (draw) st.draws++;
    ['throws', 'hits', 'hurt', 'picked', 'makerHits', 'kos', 'strong'].forEach((k) => { st[k] += s[k] || 0; });
    st.time += Math.round(s.time || 0);
    if (adv) { st.advPlays++; if (win) st.advWins++; }
    else if (friend) st.pvp++;
    else { const g = st.vs[c.size || 1]; g.g++; if (win) g.w++; if (c.opp === 'coop') st.coop++; }
    if (win) { st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); if (!(s.hurt > 0)) st.flawless++; if (s.time > 5 && (!st.fastest || s.time < st.fastest)) st.fastest = Math.round(s.time); }
    else if (loss) st.streak = 0;
    st.bestHits = Math.max(st.bestHits, s.hits || 0);
    if ((s.throws || 0) >= 8) st.bestAcc = Math.max(st.bestAcc, Math.round((100 * (s.hits || 0)) / s.throws));
    /* 코인 */
    let coins;
    if (adv) coins = win ? 20 + Math.floor(res.stage * 0.8) + (res.stars || 1) * 6 : 6 + Math.min(10, s.hits || 0);
    else if (friend) coins = 12;
    else coins = (win ? 30 + (c.size || 1) * 6 : draw ? 14 : 10 + (c.size || 1) * 2) + Math.min(15, s.hits || 0);
    /* 연승 보너스 · 첫 클리어 보너스 · 오늘의 첫 승리 */
    const streakPct = win ? SB.streakPct(st.streak) : 0, streakBonus = Math.round((coins * streakPct) / 100);
    const firstBonus = adv && win && res.first ? 10 + res.stage + (res.stage % 10 === 0 ? 200 + res.stage * 8 : 0) : 0;
    let dayBonus = 0; if (win && p.dayWin !== dkey()) { p.dayWin = dkey(); dayBonus = 40; }
    coins += streakBonus + firstBonus + dayBonus;
    p.coins += coins; st.coinsEarned += coins;
    /* 데일리 미션 진행 */
    const d = SB.dailyEnsure(), add = { throws: s.throws || 0, hits: s.hits || 0, wins: win ? 1 : 0, games: 1, picked: s.picked || 0, makerHits: s.makerHits || 0, strong: s.strong || 0, advWins: adv && win ? 1 : 0, freeWins: !adv && win ? 1 : 0, kos: s.kos || 0, flawless: win && !(s.hurt > 0) ? 1 : 0 };
    const done = [];
    for (const m of d.m) { const was = m.got >= m.need; m.got = Math.min(m.need, m.got + (add[m.k] || 0)); if (!was && m.got >= m.need) done.push(m.txt); }
    /* 업적 */
    const nb = [];
    for (const b of B) if (!p.badges[b.id] && b.cur(st) >= b.max) { p.badges[b.id] = true; p.coins += b.coins; st.coinsEarned += b.coins; nb.push(b); }
    SB.saveProfile();
    return { coins, done, badges: nb, win, loss, streak: st.streak, streakPct, streakBonus, firstBonus, dayBonus, xpPct: streakPct };
  };
  /* 레벨이 올라서 새 업적이 열렸는지 확인 (레벨/별 업적용) */
  SB.checkBadges = function () {
    const p = P(), nb = [];
    for (const b of B) if (!p.badges[b.id] && b.cur(p.st) >= b.max) { p.badges[b.id] = true; p.coins += b.coins; p.st.coinsEarned += b.coins; nb.push(b); }
    if (nb.length) SB.saveProfile();
    return nb;
  };

  /* ---------- 계급 · 레벨 보상 길 · 도감 · 연승 ---------- */
  SB.RANKS = [[1, '눈꼬마', '🌱', '#8fd6a8', '#4fb584'], [5, '눈송이', '❄️', '#a9deff', '#5aa8e8'], [10, '눈사람 견습', '⛄', '#b5e3ff', '#6fb6e8'], [15, '눈덩이 병정', '🛡️', '#a8c8ff', '#6a8fe0'], [20, '얼음 기사', '⚔️', '#9ad7f5', '#3f9fd8'], [30, '설원 용사', '🏹', '#c0b0ff', '#7a68e0'],
    [40, '눈보라 대장', '🌨️', '#ffc08a', '#f0904a'], [50, '겨울 영웅', '🏅', '#ffd76a', '#f0a82a'], [60, '빙하 수호자', '🧊', '#8fe8ee', '#38b8d0'], [70, '서리 군주', '👑', '#ff9fc8', '#e0508a'], [80, '눈의 현자', '🔮', '#d6b0ff', '#9a58e8'], [90, '눈의 전설', '🌟', '#ffe27a', '#ff9f1c'], [100, '눈싸움 마스터', '🏆', '#ffe27a', '#ff7a3d']];
  SB.rank = (lv) => {
    let i = 0; SB.RANKS.forEach((r, k) => { if (lv >= r[0]) i = k; });
    const r = SB.RANKS[i], n = SB.RANKS[i + 1];
    return { name: r[1], icon: r[2], c1: r[3], c2: r[4], from: r[0], idx: i, next: n ? { lv: n[0], name: n[1], icon: n[2] } : null };
  };
  SB.lvReward = (lv) => { const big = lv % 5 === 0; return { lv, big, coins: big ? 100 + lv * 5 : 10 + lv, items: items.filter((it) => it.ex && it.lv === lv) }; };
  SB.lvPending = () => { const p = P(); let n = 0; for (let l = 2; l <= p.level; l++) if (!p.lvc[l]) n++; return n; };
  SB.claimLv = (lv) => {
    const p = P(); if (lv < 2 || lv > p.level || p.lvc[lv]) return null;
    p.lvc[lv] = true; const r = SB.lvReward(lv); SB.addCoins(r.coins); r.items.forEach((it) => { p.owned[it.key] = true; }); SB.saveProfile(); return r;
  };
  SB.claimAllLv = () => { const p = P(); let coins = 0; const got = []; for (let l = 2; l <= p.level; l++) { const r = SB.claimLv(l); if (r) { coins += r.coins; r.items.forEach((i) => got.push(i)); } } return { coins, items: got }; };
  SB.streakPct = (n) => (n >= 2 ? Math.min(50, (n - 1) * 10) : 0);
  SB.collection = () => CATS.filter((c) => c.field).map((c) => {
    const list = items.filter((i) => i.cat === c.id), have = list.filter((i) => P().owned[i.key]).length;
    return { id: c.id, name: c.name, icon: c.icon, have, total: list.length, bonus: 300 + 40 * list.length, claimed: !!P().colc[c.id], done: have >= list.length };
  });
  SB.claimCol = (id) => { const c = SB.collection().find((x) => x.id === id); if (!c || !c.done || c.claimed) return null; P().colc[id] = true; SB.addCoins(c.bonus); SB.saveProfile(); return c; };
  SB.colPending = () => SB.collection().filter((c) => c.done && !c.claimed).length;

  SB.migrate();
  SB.dailyEnsure();
})();
