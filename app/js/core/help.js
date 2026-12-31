// 도움 계산(명세 8장, 인수 기준 A3). 화면, 저장소, 시계에 기대지 않는 순수 함수다.
// 화면은 startPlay로 판을 시작하고 모든 놀이 입력을 play에 넘긴다. 규칙 엔진은 play가 부른다.
//
// 놀이 상태는 규칙 엔진의 상태(rules.js)에 help를 더한 것이다. 그대로 JSON으로 저장했다 되살려 이어 쓴다.
//   mode     낸 방식 'demo'(시범 판) | 'cued'(첫 단서를 처음부터 보임) | 'plain'(단서 없음). 시범 판의 도움은 plain과 같다
//   after    같은 모양의 조각이 몇 번째로 어긋날 때부터 도움이 나오는지(1~3)
//   cue      지금 보이는 단서. 없으면 null
//   misses   조각 모양별 어긋난 횟수 { 모양 이름: 횟수 }. 없는 이름은 0이다
//   stage    안내한 조각 모양별로 나온 차례. 1 자리, 2 견주기, 3 조각이나 누를 곳, 4 돌리기, 5 시범
//   lift     집을 조각별 집기 안내의 차례 { 조각의 차례: 값 }. 1 다시 집기 단서, 2 집는 시범. 모양이 같아도 따로 기억한다
//   last     가장 최근에 어긋난 조각의 차례 또는 null
//   best     완성할 수 있는 채로 가장 많이 채운 칸 수. 고정 조각의 칸은 세지 않는다
//   extra    이 판에서 나온 가장 큰 추가 도움 'none' | 'cue' | 'demo'. 처음부터 보이는 단서는 들지 않는다
//
// 단서
//   { type:'move', piece, turn, at, cells, outline, frame, hand, goal, point }
//     piece    안내하는 조각. turn, at, cells는 그 조각이 놓일 방향(겹치는 방향 가운데 가장 작은 값), 자리, 칸
//     outline  자리 테두리가 보이는지. 테두리의 칸은 cells다
//     frame    빈 틀이 보이는지. 조각의 모양을 turn 방향으로 그린다. 어느 조각이 맞는지는 표시하지 않는다
//     point    지금 가리키는 것 'piece'(조각함의 조각) | 'turn'(돌리기 표시) | 'seat'(놓을 자리) | null
//     hand     그 조각을 들지 않은 동안 조각을 가리키는지
//     goal     그 조각을 든 동안 가리킬 것 'turn' | 'seat' | null. 들면 이어서 가리키는 합친 단서의 다음 단계다
//   { type:'repick', piece, point:'repick', free }   다시 집을 조각. free는 처음부터 보인 단서에서 이어진 것인지
//
// play는 { state, events }를 돌려준다. events에는 규칙 엔진의 일(rules.js)에 이어 도움이 들어간다. 한 입력에 많아야 하나다.
//   { type:'cue', step, piece, free }   새 단서. step은 'seat' | 'frame' | 'piece' | 'turn' | 'press' | 'repick'.
//                                       free가 true면 처음부터 보이는 단서라 추가 도움이 아니다
//   { type:'demo', piece, steps }       풀이 중 시범. 화면이 steps를 차례로 보여 준 뒤 지금 상태를 다시 그린다. 배치는 바뀌지 않는다.
//                                       돌려준 state는 시범을 본 것으로 센 상태다. 시범이 시작되기 전에는 beforeDemo로 저장한다
// 시범의 걸음
//   { do:'lift', piece }                  조각함에서 들기. 이미 들고 있으면 없다
//   { do:'turn', piece, times }           돌리기 표시를 times번 누르기
//   { do:'place', piece, turn, at, cells } 놓기
//   { do:'repick', piece, at }            놓인 조각 집기. 막힌 배치의 시범은 이것 하나뿐이다
//   { do:'look', cells }                  남은 틈 보기. 걸음을 여는 시범에만 나온다
//
// 단서가 나타나는 움직임 동안 힌트 버튼을 받지 않는 것과 30초 알림은 화면이 맡는다.
import { HELP_AT_CHOICES, HELP_AT_START } from './config.js'
import { cellKey, cellsAt, hasCell, sameCells, shapeCells } from './grid.js'
import { createState, drag, isComplete, occupancy, tapBoard, tapTray, tapTurn } from './rules.js'
import { canComplete as search, deadEnds, facingOf, nextMoves as searchMoves } from './solve.js'

const RANK = ['none','cue','demo']
const STEPS = [null,'seat','frame','piece','turn']
// 누를 곳만 가리킨 단서의 차례. 그 뒤에 아이가 돌려서 방향이 어긋나면 돌리기 단서가 아직 남아 있다.
const PRESS = 3
const DEMO = 5
// 다시 집기를 처음 배우는 걸음. 걸음을 여는 시범이 막히는 수를 먼저 놓아 보인다(명세 2장).
const REPICK_OPENINGS = ['a3']
// 30초 알림의 시계를 다시 재게 하는 일(명세 8장).
const ACTIVITY = ['placed','repicked','turned','rejected']

// 풀이 탐색의 답을 판과 배치마다 적어 둔다. 같은 배치를 입력마다 다시 풀지 않기 위해서이며 답은 달라지지 않는다.
const known = new WeakMap()
function solved(puzzle,state) {
  if (!known.has(puzzle)) known.set(puzzle,new Map())
  const key = state.pieces.map(({ turn, at }) => at ? `${turn}@${at}` : turn).join(' ')
  const answers = known.get(puzzle)
  if (!answers.has(key)) answers.set(key,{ open:search(puzzle,state), leads:null })
  return answers.get(key)
}
const canComplete = (puzzle,state) => solved(puzzle,state).open
// 적어 둔 수는 여러 상태와 단서가 함께 쓰므로 얼려 둔다.
const frozen = value => {
  if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(frozen)
  return value
}
function nextMoves(puzzle,state) {
  const answer = solved(puzzle,state)
  return answer.leads ??= frozen(searchMoves(puzzle,state))
}

const nothing = state => ({ state, events:[] })
const shapeOf = (puzzle,piece) => puzzle.pieces[piece].shape
const look = (puzzle,state,piece) => `${shapeOf(puzzle,piece)}/${facingOf(shapeOf(puzzle,piece),state.pieces[piece].turn)}`
const raise = (extra,to) => RANK[Math.max(RANK.indexOf(extra),RANK.indexOf(to))]
const filled = (puzzle,state) =>
  state.pieces.reduce((sum,{ at },piece) => sum + (at ? shapeCells(shapeOf(puzzle,piece),0).length : 0),0)

// 가리키는 것은 든 조각에 따라 정해지므로 상태가 바뀔 때마다 다시 맞춘다. 보일 것이 남지 않은 단서는 지운다.
function aimed(state) {
  const { cue } = state.help
  if (cue?.type !== 'move') return state
  const point = state.held === cue.piece ? cue.goal : cue.hand ? 'piece' : null
  if (!cue.outline && !cue.frame && !cue.hand && !cue.goal) return { ...state, help:{ ...state.help, cue:null } }
  return point === cue.point ? state : { ...state, help:{ ...state.help, cue:{ ...cue, point } } }
}

// 자리 맞춤에 넘기는 테두리의 칸. 테두리가 보일 때와 놓을 자리를 가리킬 때 그 자리로 맞춘다. play가 쓰므로 화면이 따로 부를 일은 없다.
export function outlineOf(state) {
  const cue = state.help?.cue
  return cue?.type === 'move' && (cue.outline || cue.point === 'seat') ? cue.cells : null
}

export const restartsIdle = events => events.some(event => ACTIVITY.includes(event.type))

function subsets(items,size) {
  if (!size) return [[]]
  return items.flatMap((item,i) => subsets(items.slice(i + 1),size - 1).map(rest => [item,...rest]))
}

// 완성할 수 없는 배치에서 가장 적게 집는 방법. 집을 조각의 차례 목록이며 맨 앞이 먼저 알려 줄 조각이다.
// 이미 완성할 수 있으면 [], 다 집어도 풀리지 않는 판이면 null이다. 고정 조각은 넣지 않는다.
// 수가 같은 방법이 여럿이면 가장 최근에 어긋난 조각이 든 방법, 그다음 판 자료의 순서가 앞선 방법이다.
export function liftPlan(puzzle,state) {
  if (canComplete(puzzle,state)) return []
  const placed = state.pieces.flatMap(({ at },piece) => at ? [piece] : [])
  const last = state.help?.last ?? null
  for (let size = 1; size <= placed.length; size++) {
    const ways = subsets(placed,size).filter(way => canComplete(puzzle,{
      pieces:state.pieces.map((item,piece) => way.includes(piece) ? { ...item, at:null } : item)
    }))
    const way = ways.find(item => item.includes(last)) ?? ways[0]
    if (way) return way.includes(last) ? [last,...way.filter(piece => piece !== last)] : way
  }
  return null
}

// 안내할 수. 든 조각, 가장 최근에 어긋난 조각, 판 자료의 순서로 고르고 남은 풀이에 들지 않는 조각은 건너뛴다.
// 같은 조각의 자리는 nextMoves의 순서(덜 돌리는 자리, 위쪽, 왼쪽)를 따른다. 완성할 수 없으면 null이다.
export function guideMove(puzzle,state,leads = nextMoves(puzzle,state)) {
  const order = [state.held,state.help?.last ?? null,...puzzle.pieces.keys()]
  const piece = order.find(item => item !== null && leads.some(move => move.piece === item))
  return leads.find(move => move.piece === piece) ?? null
}

function demoSteps(state,move) {
  const { piece, turn, at, cells, spins } = move
  return [
    ...state.held === piece ? [] : [{ do:'lift', piece }],
    ...spins ? [{ do:'turn', piece, times:spins }] : [],
    { do:'place', piece, turn, at, cells }
  ]
}

// 완성할 수 있는 배치의 도움. 안내할 수의 다음 단서를 내고 더 낼 단서가 없으면 시범을 낸다.
function guide(puzzle,state,free) {
  const { help } = state
  const leads = nextMoves(puzzle,state)
  const move = guideMove(puzzle,state,leads)
  if (!move) return nothing(state)
  const { piece } = move
  const shape = shapeOf(puzzle,piece)
  const shown = help.cue
  // 같은 조각의 같은 자리를 안내하면 앞 단서에 더하고, 달라지면 새 단서만 남긴다.
  const kept = shown?.type === 'move' && sameCells(shown.cells,move.cells) &&
    (shown.piece === piece || look(puzzle,state,shown.piece) === look(puzzle,state,piece)) ? shown : null
  const held = state.held === piece
  const single = leads.every(lead => sameCells(lead.cells,leads[0].cells))
  const choice = new Set(state.pieces.flatMap(({ at },item) => at ? [] : [look(puzzle,state,item)])).size > 1
  const usable = [
    false,
    !single,
    single && choice,
    // 이미 든 조각의 방향이 어긋났으면 자리를 가리켜도 거절되므로 돌리기 단서로 넘어간다.
    choice && !(held && (kept?.outline || move.spins > 0)),
    puzzle.rotate !== 'none' && move.spins > 0
  ]
  const came = free ? 0 : help.stage[shape] ?? 0
  let rung = STEPS.findIndex((_,n) => n > came && usable[n])
  let step = STEPS[rung]
  // 쓸 단서가 처음부터 하나도 없으면 다음에 누를 곳을 가리킨다.
  if (rung < 0 && !came) [rung,step] = [PRESS,'press']
  if (rung < 0) return {
    state:aimed({ ...state, help:{ ...help, cue:kept, stage:{ ...help.stage, [shape]:DEMO }, extra:'demo' } }),
    events:[{ type:'demo', piece, steps:demoSteps(state,move) }]
  }
  const base = kept ? { ...kept, piece } : {
    type:'move', piece, turn:facingOf(shape,move.turn), at:move.at, cells:move.cells,
    outline:false, frame:false, hand:false, goal:null, point:null
  }
  const cue = step === 'seat' ? { ...base, outline:true }
    : step === 'frame' ? { ...base, frame:true }
    : step === 'piece' ? { ...base, hand:true, goal:held ? 'seat' : base.goal }
    : { ...base, hand:true, goal:step === 'turn' ? 'turn' : 'seat' }
  return {
    state:aimed({ ...state, help:{
      ...help, cue,
      stage:{ ...help.stage, [shape]:Math.max(help.stage[shape] ?? 0,rung) },
      extra:free ? help.extra : raise(help.extra,'cue')
    } }),
    events:[{ type:'cue', step, piece, free }]
  }
}

// 완성할 수 없는 배치의 도움. 다시 집을 조각을 알려 주고 그다음은 그 조각을 집는 시범이다.
function regrab(puzzle,state,free) {
  const { help } = state
  const piece = liftPlan(puzzle,state)?.[0]
  if (piece === undefined) return nothing(state)
  const came = help.lift[piece] ?? 0
  const shown = help.cue?.type === 'repick' && help.cue.piece === piece ? help.cue : null
  if (free || !came) return {
    state:{ ...state, help:{
      ...help, cue:{ type:'repick', piece, point:'repick', free },
      lift:{ ...help.lift, [piece]:Math.max(came,1) },
      extra:free ? help.extra : raise(help.extra,'cue')
    } },
    events:[{ type:'cue', step:'repick', piece, free }]
  }
  return {
    state:{ ...state, help:{
      ...help, cue:shown ?? { type:'repick', piece, point:'repick', free:false },
      lift:{ ...help.lift, [piece]:2 }, extra:'demo'
    } },
    events:[{ type:'demo', piece, steps:[{ do:'repick', piece, at:state.pieces[piece].at }] }]
  }
}

// 지금 배치에 맞는 도움을 하나 낸다. free면 처음부터 보이는 단서라 시범까지 가지 않고 추가 도움으로 세지 않는다.
const give = (puzzle,state,free) => (canComplete(puzzle,state) ? guide : regrab)(puzzle,state,free)

// 판을 시작한다. 새 판에는 이전 판의 도움이 없다.
export function startPlay(puzzle,mode = 'plain',after = HELP_AT_START) {
  const base = createState(puzzle)
  const state = { ...base, help:{
    mode, after:HELP_AT_CHOICES.includes(after) ? after : HELP_AT_START,
    cue:null, misses:{}, stage:{}, lift:{}, last:null,
    best:canComplete(puzzle,base) ? filled(puzzle,base) : 0, extra:'none'
  } }
  return mode === 'cued' ? give(puzzle,state,true).state : state
}

// 규칙 엔진이 처리한 뒤의 도움. 어긋남을 세고, 한 손짓에서 여러 일이 생겨도 손을 뗀 뒤의 배치로 도움을 한 번만 정한다.
function follow(puzzle,before,{ state:moved, events }) {
  const [placed,rejected,repicked,turned,lifted] =
    ['placed','rejected','repicked','turned','lifted'].map(type => events.find(event => event.type === type))
  let { help } = before
  const changed = Boolean(placed || repicked)
  const open = changed || rejected ? canComplete(puzzle,moved) : null
  // 거절된 것과, 놓았지만 완성할 수 없는 것이 어긋남이다.
  const missed = rejected ? rejected.piece : placed && !open ? placed.piece : null
  const count = shape => help.misses[shape] ?? 0
  if (missed !== null) {
    const shape = shapeOf(puzzle,missed)
    help = { ...help, misses:{ ...help.misses, [shape]:count(shape) + 1 }, last:missed }
  }
  // 완성할 수 있는 채로 전보다 더 채웠을 때만 횟수와 차례를 비운다. 다시 집어서 그렇게 된 것은 칸 수만 적는다.
  const most = open ? filled(puzzle,moved) : 0
  if (most > help.best) help = placed ? { ...help, misses:{}, stage:{}, lift:{}, last:null, best:most } : { ...help, best:most }
  const shown = help.cue
  let cue = changed ? null : shown
  if (cue?.type === 'move') {
    // 돌리기 표시를 한 번 누르면 그것을 가리키던 것만 사라진다.
    // 놓을 자리를 가리키던 손도, 돌려서 그 자리에 놓을 수 없게 됐으면 거둔다. 그대로 누르면 거절되기 때문이다.
    if (turned?.piece === cue.piece && (cue.goal === 'turn' || cue.goal === 'seat' && facingOf(shapeOf(puzzle,cue.piece),turned.turn) !== cue.turn))
      cue = { ...cue, hand:false, goal:null }
    // 모양과 방향이 같은 다른 조각을 들었으면 그 조각으로 단서를 잇는다.
    else if (lifted && lifted.piece !== cue.piece && look(puzzle,moved,lifted.piece) === look(puzzle,moved,cue.piece))
      cue = { ...cue, piece:lifted.piece }
  }
  const state = aimed({ ...moved, help:{ ...help, cue } })
  const due = piece => count(shapeOf(puzzle,piece)) >= help.after
  const back = repicked && !placed
  const result = state.done ? nothing(state)
    : missed !== null && due(missed) ? give(puzzle,state,false)
    // 기준만큼 어긋난 조각을 다시 집어 완성할 수 있는 배치로 돌아오면 그 수의 다음 단서를 하나 낸다.
    : back && open && due(repicked.piece) && !canComplete(puzzle,before) ? give(puzzle,state,false)
    // 알려 준 조각을 집은 뒤에도 완성할 수 없으면 다음에 집을 조각을 이어서 알려 준다.
    : back && !open && shown?.type === 'repick' && shown.piece === repicked.piece ? give(puzzle,state,shown.free)
    // 함께 하는 판과 받침 판은 완성할 수 있는 새 배치마다 첫 단서를 보인다. 막힌 배치는 저절로 알려 주지 않는다.
    : changed && open && help.mode === 'cued' ? give(puzzle,state,true)
    : nothing(state)
  return { state:result.state, events:[...events,...result.events] }
}

// 시범을 아직 보여 주지 않은 상태. 거절된 조각이 돌아오는 동안 닫히면 시범은 나오지 않은 것이므로, 앞서 나온 도움까지만 적는다.
// before는 입력을 넣기 전, after는 play가 돌려준 상태다.
export function beforeDemo(before,after) {
  const { stage, lift, extra } = before.help
  const { cue } = after.help
  return { ...after, help:{ ...after.help, stage, lift, extra:cue?.type === 'repick' && !cue.free ? raise(extra,'cue') : extra } }
}

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const hasOnly = (value,names) => isObject(value) && Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value,name))
const HELP = ['mode','after','cue','misses','stage','lift','last','best','extra']
const MOVE = ['type','piece','turn','at','cells','outline','frame','hand','goal','point']
const REPICK = ['type','piece','point','free']

// 불러온 놀이 상태가 이 판에서 나올 수 있는 모습인지. 형식(progress.js의 isGame)을 거친 것을 받는다.
// 어긋난 채로 열면 판을 그리다 멈춰 그만하기도 눌리지 않는다.
export function fitsBoard(puzzle,game) {
  const taken = new Set(puzzle.fixed.flatMap(({ shape, turn, at }) => cellsAt(shape,turn,at).map(cellKey)))
  const free = cells => cells.every(cell => hasCell(puzzle.cells,cell) && !taken.has(cellKey(cell)))
  for (const [piece,{ turn, at }] of game.pieces.entries()) {
    if (puzzle.rotate === 'none' && turn !== puzzle.pieces[piece].turn) return false
    if (!at) continue
    const cells = cellsAt(shapeOf(puzzle,piece),turn,at)
    if (!free(cells)) return false
    cells.forEach(cell => taken.add(cellKey(cell)))
  }
  if (game.done !== isComplete(puzzle,game)) return false
  const { help } = game
  if (!hasOnly(help,HELP)) return false
  const { mode, after, cue, misses, stage, lift, last, best, extra } = help
  const counts = (value,names,most) => isObject(value) && Object.entries(value).every(([name,count]) =>
    names.includes(name) && Number.isSafeInteger(count) && count >= 0 && count <= most)
  const pieces = [...puzzle.pieces.keys()]
  const shapes = puzzle.pieces.map(({ shape }) => shape)
  if (!RANK.includes(extra) || !['demo','cued','plain'].includes(mode) || !HELP_AT_CHOICES.includes(after) ||
    !counts(misses,shapes,Infinity) || !counts(stage,shapes,DEMO) || !counts(lift,pieces.map(String),2) ||
    last !== null && !pieces.includes(last) || !Number.isSafeInteger(best) || best < 0 || best > puzzle.cells.length) return false
  if (cue === null) return true
  if (game.done || !isObject(cue) || !pieces.includes(cue.piece)) return false
  const { turn, at } = game.pieces[cue.piece]
  if (cue.type === 'repick') return hasOnly(cue,REPICK) && Boolean(at) && cue.point === 'repick' && typeof cue.free === 'boolean'
  const isCell = value => Array.isArray(value) && value.length === 2 && value.every(Number.isSafeInteger)
  return cue.type === 'move' && hasOnly(cue,MOVE) && !at && [0,1,2,3].includes(cue.turn) &&
    (puzzle.rotate !== 'none' || cue.turn === facingOf(shapeOf(puzzle,cue.piece),turn)) &&
    isCell(cue.at) && Array.isArray(cue.cells) && cue.cells.length > 0 && cue.cells.every(isCell) &&
    sameCells(cue.cells,cellsAt(shapeOf(puzzle,cue.piece),cue.turn,cue.at)) && free(cue.cells) &&
    [cue.outline,cue.frame,cue.hand].every(value => typeof value === 'boolean') && [null,'turn','seat'].includes(cue.goal) &&
    cue.point === (game.held === cue.piece ? cue.goal : cue.hand ? 'piece' : null)
}

// 놀이 입력을 처리한다. 입력은 다음 가운데 하나다. 모르는 입력과 완성한 뒤의 입력은 아무 일도 없다.
//   { type:'tray', piece }           조각함의 조각을 누름
//   { type:'turn' }                  돌리기 표시를 누름
//   { type:'board', point }          판을 누름. point는 격자 단위 실수 좌표
//   { type:'drag', piece, corner }   끌기를 끝냄. rules.js의 drag와 같다
//   { type:'hint' }                  힌트 버튼을 누름
export function play(puzzle,state,input) {
  if (input.type === 'hint') return state.done ? nothing(state) : give(puzzle,state,false)
  const moved = input.type === 'tray' ? tapTray(state,input.piece)
    : input.type === 'turn' ? tapTurn(puzzle,state)
    : input.type === 'board' ? tapBoard(puzzle,state,input.point,outlineOf(state))
    : input.type === 'drag' ? drag(puzzle,state,input.piece,input.corner)
    : nothing(state)
  return moved.events.length ? follow(puzzle,state,moved) : moved
}

// 걸음을 여는 시범에서 손이 보여 줄 전체 풀이의 순서. 시범의 걸음 목록이며 상태를 만들지 않는다.
// detour면 막히는 수를 먼저 놓고, 남은 틈을 보고, 다시 집은 뒤 푼다. 가3의 시범이 이 모습이다.
export function openingDemo(puzzle,detour = REPICK_OPENINGS.includes(puzzle.step)) {
  let state = createState(puzzle)
  const steps = []
  const put = move => {
    steps.push(...demoSteps(state,move))
    if (state.held !== move.piece) state = tapTray(state,move.piece).state
    for (let i = 0; i < move.spins; i++) state = tapTurn(puzzle,state).state
    state = drag(puzzle,state,move.piece,move.at).state
  }
  const blocks = detour ? deadEnds(puzzle,state) : []
  const wrong = blocks.find(move => !move.spins) ?? blocks[0]
  if (wrong) {
    put(wrong)
    const taken = occupancy(puzzle,state)
    steps.push({ do:'look', cells:puzzle.cells.filter(cell => !taken.has(cellKey(cell))) })
  }
  for (let guard = puzzle.pieces.length * 3; !state.done && guard > 0; guard--) {
    if (canComplete(puzzle,state)) { put(guideMove(puzzle,state)); continue }
    const piece = liftPlan(puzzle,state)?.[0]
    if (piece === undefined) break
    const { turn, at } = state.pieces[piece]
    steps.push({ do:'repick', piece, at })
    state = tapBoard(puzzle,state,cellsAt(shapeOf(puzzle,piece),turn,at)[0].map(value => value + 0.5)).state
  }
  return steps
}
