// 판 자료(명세 2·3·5·6장). 가 구간 다섯 걸음의 원판과 걸음별 목록, 나 구간 맛보기 판 셋, 등록 목록.
// 형식은 core/rules.js와 core/check.js의 머리 주석에 있다. 고치면 `npm test`의 tests/puzzles.test.js가 걸러 준다.
//
// 읽는 법
//   cells는 윤곽 그림이다. #이 칸이고 왼쪽 위가 0이다. 조각의 turn은 시계 방향으로 돈 횟수다(막대는 0이 눕힘, 1이 세움).
//   조각은 맞는 조각을 먼저 적는다(가1~가3). traits는 검사기가 계산한 값과 견주는 자료라 손으로 적는다.
//   걸음 목록의 variant는 원판을 시계 방향으로 돌린 횟수(0~3)에 좌우로 뒤집었으면 4를 더한 것이다. 여기서는 0과 1만 쓴다.
//   tray는 조각함의 왼쪽 자리부터 그 자리에 둘 조각의 차례다. 맞는 조각이 어느 자리에 놓이는지가 목록 조건의 대상이다.
//   원판을 고치면 그 원판의 rev와 REGISTRY를 함께 올린다.
const grid = (...rows) => rows.flatMap((row,y) => [...row].flatMap((mark,x) => mark === '#' ? [[x,y]] : []))
const PLAIN = { lines:'solid', rotate:'none' }
const TAP = { lines:'solid', rotate:'tap' }

const PUZZLES = [
  // 가1. 같은 모양 찾아 넣기. 보기는 네모 하나가 늘 들어 있고 윤곽에 맞는 조각 하나만 들어간다.
  { id:'a1-d1', rev:1, step:'a1', kind:'demo', ...PLAIN, fixed:[],
    cells:grid('####'),
    pieces:[{ shape:'bar4', turn:0 },{ shape:'square', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[4,1] } },
  { id:'a1-g1', rev:1, step:'a1', kind:'guided', ...PLAIN, fixed:[],
    cells:grid('#','#','#','#'),
    pieces:[{ shape:'bar4', turn:1 },{ shape:'square', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[4,1] } },
  // 세 칸 막대. 변형 1은 세운 판이다.
  { id:'a1-s1', rev:1, step:'a1', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('###'),
    pieces:[{ shape:'bar3', turn:0 },{ shape:'square', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[3,1] } },
  // 네모 윤곽에 막대 하나가 맞지 않는 보기로 온다. 변형 1은 그 막대를 세운 판이다.
  { id:'a1-s2', rev:1, step:'a1', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('##','##'),
    pieces:[{ shape:'square', turn:0 },{ shape:'bar4', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[2,2] } },
  { id:'a1-s3', rev:1, step:'a1', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('##','##'),
    pieces:[{ shape:'square', turn:0 },{ shape:'bar3', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[2,2] } },
  { id:'a1-s4', rev:1, step:'a1', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'square', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[2,1] } },
  // 한 칸 대 네모. 목록의 마지막에 둔다.
  { id:'a1-s5', rev:1, step:'a1', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('#'),
    pieces:[{ shape:'one', turn:0 },{ shape:'square', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[1,1] } },

  // 가2. 길이가 맞는 막대 고르기. 맞지 않는 보기는 더 긴 막대다.
  // 시범은 두 막대의 길이가 견주어지는 판으로 한다. 한 칸은 가1의 네모처럼 모양이 다른 조각으로 보일 수 있다.
  { id:'a2-d1', rev:1, step:'a2', kind:'demo', ...PLAIN, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'bar4', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[2,1] } },
  { id:'a2-g1', rev:1, step:'a2', kind:'guided', ...PLAIN, fixed:[],
    cells:grid('#'),
    pieces:[{ shape:'one', turn:0 },{ shape:'bar3', turn:1 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[1,1] } },
  { id:'a2-s1', rev:1, step:'a2', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('#'),
    pieces:[{ shape:'one', turn:0 },{ shape:'bar4', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[1,1] } },
  { id:'a2-s2', rev:1, step:'a2', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'bar4', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[2,1] } },
  { id:'a2-s3', rev:1, step:'a2', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('#'),
    pieces:[{ shape:'one', turn:0 },{ shape:'bar2', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[1,1] } },
  { id:'a2-s4', rev:1, step:'a2', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'bar3', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[2,1] } },
  // 길이가 가장 비슷한 긴 막대 둘이라 목록의 마지막에 둔다. 세운 판은 가3의 둘째 판이 쓴다.
  { id:'a2-s5', rev:1, step:'a2', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('###'),
    pieces:[{ shape:'bar3', turn:0 },{ shape:'bar4', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[3,1] } },

  // 가3. 짧은 막대를 놓으면 틈이 남는다. 함께 하는 판은 짧은 막대(두 번째 조각)가 놓인 채 시작한다.
  { id:'a3-d1', rev:1, step:'a3', kind:'demo', ...PLAIN, fixed:[],
    cells:grid('####'),
    pieces:[{ shape:'bar4', turn:0 },{ shape:'bar2', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:true, lines:'solid', size:[4,1] } },
  { id:'a3-g1', rev:1, step:'a3', kind:'guided', ...PLAIN, fixed:[],
    cells:grid('#','#','#'),
    pieces:[{ shape:'bar3', turn:1 },{ shape:'bar2', turn:1, at:[0,0] }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:true, lines:'solid', size:[3,1] } },
  // 맞는 막대가 가장 긴 보기 둘. 변형 0은 눕힌 판이다.
  { id:'a3-s1', rev:1, step:'a3', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('###'),
    pieces:[{ shape:'bar3', turn:0 },{ shape:'one', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:true, lines:'solid', size:[3,1] } },
  // 맞는 막대가 가장 짧은 보기 둘. 가2에서 쓰지 않은 배치다.
  { id:'a3-s2', rev:1, step:'a3', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('###'),
    pieces:[{ shape:'bar3', turn:0 },{ shape:'bar4', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null], unturned:true, deadEnd:false, lines:'solid', size:[3,1] } },
  // 보기 셋. 맞는 막대가 가운데 길이다(한 칸, 두 칸, 세 칸).
  { id:'a3-s3', rev:1, step:'a3', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'one', turn:0 },{ shape:'bar3', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null,null], unturned:true, deadEnd:true, lines:'solid', size:[2,1] } },
  // 보기 셋. 맞는 막대가 가장 길다(네 칸, 두 칸, 세 칸). 이런 판은 눕힌 것과 세운 것 둘뿐이다.
  { id:'a3-s4', rev:1, step:'a3', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('####'),
    pieces:[{ shape:'bar4', turn:0 },{ shape:'bar2', turn:0 },{ shape:'bar3', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null,null], unturned:true, deadEnd:true, lines:'solid', size:[4,1] } },
  // 보기 셋. 맞는 막대가 가장 짧다(한 칸, 두 칸, 세 칸).
  { id:'a3-s5', rev:1, step:'a3', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('#'),
    pieces:[{ shape:'one', turn:0 },{ shape:'bar2', turn:0 },{ shape:'bar3', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null,null], unturned:true, deadEnd:false, lines:'solid', size:[1,1] } },
  // 보기 셋. 맞는 막대가 가운데 길이다(한 칸, 두 칸, 네 칸).
  { id:'a3-s6', rev:1, step:'a3', kind:'solo', ...PLAIN, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'one', turn:0 },{ shape:'bar4', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0',null,null], unturned:true, deadEnd:true, lines:'solid', size:[2,1] } },

  // 가4. 세워야 맞는 막대(조각 하나). 가로 윤곽에 세운 막대, 세로 윤곽에 눕힌 막대가 돌려야 맞는 판이다.
  { id:'a4-d1', rev:1, step:'a4', kind:'demo', ...TAP, fixed:[],
    cells:grid('###'),
    pieces:[{ shape:'bar3', turn:1 }],
    traits:{ place:1, fixed:false, spins:['1'], unturned:false, deadEnd:false, lines:'solid', size:[3,1] } },
  { id:'a4-g1', rev:1, step:'a4', kind:'guided', ...TAP, fixed:[],
    cells:grid('#','#','#'),
    pieces:[{ shape:'bar3', turn:0 }],
    traits:{ place:1, fixed:false, spins:['1'], unturned:false, deadEnd:false, lines:'solid', size:[3,1] } },
  { id:'a4-s1', rev:1, step:'a4', kind:'solo', ...TAP, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'bar2', turn:1 }],
    traits:{ place:1, fixed:false, spins:['1'], unturned:false, deadEnd:false, lines:'solid', size:[2,1] } },
  { id:'a4-s2', rev:1, step:'a4', kind:'solo', ...TAP, fixed:[],
    cells:grid('####'),
    pieces:[{ shape:'bar4', turn:1 }],
    traits:{ place:1, fixed:false, spins:['1'], unturned:false, deadEnd:false, lines:'solid', size:[4,1] } },
  // 처음부터 방향이 맞는 판.
  { id:'a4-s3', rev:1, step:'a4', kind:'solo', ...TAP, fixed:[],
    cells:grid('###'),
    pieces:[{ shape:'bar3', turn:0 }],
    traits:{ place:1, fixed:false, spins:['0'], unturned:true, deadEnd:false, lines:'solid', size:[3,1] } },

  // 가5. 막대 둘로 한 줄 잇기. 조각은 모두 처음 방향 그대로 풀린다.
  { id:'a5-d1', rev:1, step:'a5', kind:'demo', ...TAP, fixed:[],
    cells:grid('###'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'one', turn:0 }],
    traits:{ place:2, fixed:false, spins:['0','0'], unturned:true, deadEnd:true, lines:'solid', size:[3,1] } },
  { id:'a5-g1', rev:1, step:'a5', kind:'guided', ...TAP, fixed:[],
    cells:grid('#','#'),
    pieces:[{ shape:'one', turn:0 },{ shape:'one', turn:0 }],
    traits:{ place:2, fixed:false, spins:['0','0'], unturned:true, deadEnd:false, lines:'solid', size:[2,1] } },
  // 막다른 첫 수가 없는 판(한 칸 막대 둘).
  { id:'a5-s1', rev:1, step:'a5', kind:'solo', ...TAP, fixed:[],
    cells:grid('##'),
    pieces:[{ shape:'one', turn:0 },{ shape:'one', turn:0 }],
    traits:{ place:2, fixed:false, spins:['0','0'], unturned:true, deadEnd:false, lines:'solid', size:[2,1] } },
  // 시범 판과 같은 보기이고 윤곽을 세웠다.
  { id:'a5-s2', rev:1, step:'a5', kind:'solo', ...TAP, fixed:[],
    cells:grid('#','#','#'),
    pieces:[{ shape:'bar2', turn:1 },{ shape:'one', turn:0 }],
    traits:{ place:2, fixed:false, spins:['0','0'], unturned:true, deadEnd:true, lines:'solid', size:[3,1] } },
  { id:'a5-s3', rev:1, step:'a5', kind:'solo', ...TAP, fixed:[],
    cells:grid('####'),
    pieces:[{ shape:'bar3', turn:0 },{ shape:'one', turn:0 }],
    traits:{ place:2, fixed:false, spins:['0','0'], unturned:true, deadEnd:true, lines:'solid', size:[4,1] } },
  { id:'a5-s4', rev:1, step:'a5', kind:'solo', ...TAP, fixed:[],
    cells:grid('####'),
    pieces:[{ shape:'bar2', turn:0 },{ shape:'bar2', turn:0 }],
    traits:{ place:2, fixed:false, spins:['0','0'], unturned:true, deadEnd:true, lines:'solid', size:[4,1] } },

  // 나 구간 맛보기. 보호자 화면에서만 열고 진도와 수량 검사에 넣지 않는다.
  // 나1. 한 번 돌려야 맞는 꺾인 조각 하나.
  { id:'b1-s1', rev:1, step:'b1', kind:'solo', ...TAP, fixed:[],
    cells:grid('##','#.'),
    pieces:[{ shape:'corner', turn:0 }],
    traits:{ place:1, fixed:false, spins:['1'], unturned:false, deadEnd:false, lines:'solid', size:[2,2] } },
  // 나2. 같은 윤곽의 한쪽 조각이 놓여 있고 남은 조각을 돌리지 않고 놓는다.
  { id:'b2-s1', rev:1, step:'b2', kind:'solo', ...TAP,
    cells:grid('###','###'),
    fixed:[{ shape:'corner', turn:1, at:[0,0] }],
    pieces:[{ shape:'corner', turn:3 }],
    traits:{ place:1, fixed:true, spins:['0'], unturned:true, deadEnd:false, lines:'solid', size:[3,2] } },
  // 나3. 나2와 같은 윤곽과 두 조각. 놓여 있던 조각이 조각함에 같은 방향으로 내려온다.
  { id:'b3-s1', rev:1, step:'b3', kind:'solo', ...TAP, fixed:[],
    cells:grid('###','###'),
    pieces:[{ shape:'corner', turn:1 },{ shape:'corner', turn:3 }],
    traits:{ place:2, fixed:false, spins:['0','0'], unturned:true, deadEnd:true, lines:'solid', size:[3,2] } }
]

// 걸음의 목록. 혼자 하는 판은 내는 순서대로다.
// 주석은 맞는 조각의 조각함 자리(왼, 오)와 윤곽의 방향이다. 방향이 없는 윤곽은 맞는 조각이 한 칸이거나 네모다.
const STEPS = [
  { step:'a1',
    demo:{ id:'a1-d1', variant:0, tray:[0,1] },
    guided:{ id:'a1-g1', variant:0, tray:[1,0] },
    solo:[
      { id:'a1-s1', variant:0, tray:[0,1] }, // 왼, 눕힌 세 칸
      { id:'a1-s2', variant:1, tray:[1,0] }, // 오, 네모 윤곽에 세운 네 칸 막대
      { id:'a1-s1', variant:1, tray:[1,0] }, // 오, 세운 세 칸
      { id:'a1-s2', variant:0, tray:[0,1] }, // 왼, 네모 윤곽에 눕힌 네 칸 막대
      { id:'a1-s4', variant:0, tray:[0,1] }, // 왼, 눕힌 두 칸
      { id:'a1-s3', variant:1, tray:[1,0] }, // 오, 네모 윤곽에 세운 세 칸 막대
      { id:'a1-s4', variant:1, tray:[1,0] }, // 오, 세운 두 칸
      { id:'a1-s5', variant:0, tray:[0,1] }  // 왼, 한 칸 대 네모
    ] },
  { step:'a2',
    demo:{ id:'a2-d1', variant:0, tray:[0,1] },
    guided:{ id:'a2-g1', variant:0, tray:[1,0] },
    solo:[
      { id:'a2-s1', variant:0, tray:[0,1] }, // 왼, 한 칸 대 눕힌 네 칸
      { id:'a2-s2', variant:1, tray:[1,0] }, // 오, 세운 두 칸 대 네 칸
      { id:'a2-s1', variant:1, tray:[1,0] }, // 오, 한 칸 대 세운 네 칸
      { id:'a2-s4', variant:0, tray:[0,1] }, // 왼, 눕힌 두 칸 대 세 칸
      { id:'a2-s3', variant:0, tray:[0,1] }, // 왼, 한 칸 대 눕힌 두 칸
      { id:'a2-s4', variant:1, tray:[1,0] }, // 오, 세운 두 칸 대 세 칸
      { id:'a2-s3', variant:1, tray:[1,0] }, // 오, 한 칸 대 세운 두 칸
      { id:'a2-s5', variant:0, tray:[0,1] }  // 왼, 눕힌 세 칸 대 네 칸
    ] },
  { step:'a3',
    demo:{ id:'a3-d1', variant:0, tray:[0,1] },
    guided:{ id:'a3-g1', variant:0, tray:[1,0] },
    solo:[
      { id:'a3-s1', variant:0, tray:[1,0] },   // 긴, 오, 눕힌 세 칸에 한 칸
      { id:'a3-s2', variant:1, tray:[0,1] },   // 짧은, 왼, 세운 세 칸에 네 칸
      { id:'a3-s3', variant:0, tray:[1,2,0] }, // 가운데, 오른쪽 끝, 눕힌 두 칸에 한 칸과 세 칸
      { id:'a3-s4', variant:1, tray:[0,2,1] }, // 긴, 왼, 세운 네 칸에 두 칸과 세 칸
      { id:'a3-s5', variant:0, tray:[1,0,2] }, // 짧은, 가운데, 한 칸에 두 칸과 세 칸
      { id:'a3-s3', variant:1, tray:[2,1,0] }, // 가운데, 오른쪽 끝, 세운 두 칸에 한 칸과 세 칸
      { id:'a3-s4', variant:0, tray:[2,0,1] }, // 긴, 가운데, 눕힌 네 칸에 두 칸과 세 칸
      { id:'a3-s6', variant:1, tray:[0,2,1] }  // 가운데, 왼, 세운 두 칸에 한 칸과 네 칸
    ] },
  { step:'a4',
    demo:{ id:'a4-d1', variant:0, tray:[0] },
    guided:{ id:'a4-g1', variant:0, tray:[0] },
    solo:[
      { id:'a4-s1', variant:0, tray:[0] }, // 돌림, 가로 윤곽 두 칸
      { id:'a4-s2', variant:1, tray:[0] }, // 돌림, 세로 윤곽 네 칸
      { id:'a4-s3', variant:0, tray:[0] }, // 맞음, 가로 윤곽 세 칸
      { id:'a4-s1', variant:1, tray:[0] }, // 돌림, 세로 윤곽 두 칸
      { id:'a4-s2', variant:0, tray:[0] }, // 돌림, 가로 윤곽 네 칸
      { id:'a4-s3', variant:1, tray:[0] }  // 맞음, 세로 윤곽 세 칸
    ] },
  { step:'a5',
    demo:{ id:'a5-d1', variant:0, tray:[0,1] },
    guided:{ id:'a5-g1', variant:0, tray:[1,0] },
    solo:[
      { id:'a5-s1', variant:0, tray:[0,1] }, // 막다른 첫 수 없음, 가로 두 칸
      { id:'a5-s2', variant:0, tray:[1,0] }, // 있음, 세로 세 칸
      { id:'a5-s3', variant:0, tray:[0,1] }, // 있음, 가로 네 칸
      { id:'a5-s4', variant:1, tray:[1,0] }, // 있음, 세로 네 칸(두 칸 둘)
      { id:'a5-s4', variant:0, tray:[0,1] }, // 있음, 가로 네 칸(두 칸 둘)
      { id:'a5-s3', variant:1, tray:[1,0] }  // 있음, 세로 네 칸(한 칸과 세 칸)
    ] }
]

const TASTERS = [
  { id:'b1-s1', variant:0, tray:[0] },
  { id:'b2-s1', variant:0, tray:[0] },
  { id:'b3-s1', variant:0, tray:[0,1] }
]

export const COLLECTION = { puzzles:PUZZLES, steps:STEPS, tasters:TASTERS }

// 등록 목록. 원판 ID마다 지금까지 쓴 개정 번호를 오름차순으로 적는다. 원판을 고치거나 빼도 지난 번호는 남긴다.
export const REGISTRY = {
  'a1-d1':[1], 'a1-g1':[1], 'a1-s1':[1], 'a1-s2':[1], 'a1-s3':[1], 'a1-s4':[1], 'a1-s5':[1],
  'a2-d1':[1], 'a2-g1':[1], 'a2-s1':[1], 'a2-s2':[1], 'a2-s3':[1], 'a2-s4':[1], 'a2-s5':[1],
  'a3-d1':[1], 'a3-g1':[1], 'a3-s1':[1], 'a3-s2':[1], 'a3-s3':[1], 'a3-s4':[1], 'a3-s5':[1], 'a3-s6':[1],
  'a4-d1':[1], 'a4-g1':[1], 'a4-s1':[1], 'a4-s2':[1], 'a4-s3':[1],
  'a5-d1':[1], 'a5-g1':[1], 'a5-s1':[1], 'a5-s2':[1], 'a5-s3':[1], 'a5-s4':[1],
  'b1-s1':[1], 'b2-s1':[1], 'b3-s1':[1]
}
