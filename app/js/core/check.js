// 판 자료 검사(명세 2·3·5·6장, 기술 구조의 자동 검사, 인수 기준 A2). 놀이를 흉내 내지 않고 자료와 목록의 조건을 본다.
//
// 판 자료 모음
//   puzzles   원판의 목록. 형식은 rules.js 머리 주석에 있고 변형 번호 0의 판이다.
//             윤곽은 0에서 시작하고 traits에는 solve.js의 걸음 속성을 적어 둔다. 적어 둔 값과 계산한 값이 다르면 걸린다
//   steps     걸음의 목록 [{ step, demo, guided, solo }]. 사다리 순서다.
//             demo와 guided는 항목 하나, solo는 혼자 하는 판을 내는 순서대로 적은 항목의 목록이다
//   tasters   맛보기 판의 항목 셋. 나1, 나2, 나3 순서다
//   retired   뺀 원판 [{ id, rev }]. 없어도 된다. tally.js의 등록 목록이 쓰며 여기서는 보지 않는다
// 항목 { id, variant, tray }
//   id        원판 ID. 그 걸음, 그 종류의 원판이어야 한다
//   variant   변형 번호 0~7. variants.js를 따른다
//   tray      조각함 순서. 조각함의 왼쪽 자리부터 그 자리에 둘 조각의 차례를 적는다.
//             처음 놓인 조각도 돌아갈 자리가 있어야 하므로 모든 조각을 적는다
//
// 걸린 것은 { where, code, detail }의 목록으로 돌려준다. 비어 있으면 통과다.
//   where     원판은 ID, 변형은 ID#변형 번호, 목록의 항목은 걸음과 자리(예: a3 solo[2]), 목록 전체는 걸음
// 원판이 걸리면 그 변형은 따로 알리지 않고, 판이 하나라도 걸린 걸음은 목록 조건을 보지 않는다. 판부터 고친다.
import { SHAPES } from '../content/pieces.js'
import {
  A3_SHORTEST_MAX, A4_READY_MAX, A4_TURNED_FIRST, A4_WINDOW, BOARD_MAX,
  LAYOUT_TARGET, LAYOUT_TARGET_DEFAULT, SEAT_ALTERNATE, SEAT_RUN
} from './config.js'
import { cellKey, cellsAt, sameCell, sameCells } from './grid.js'
import { createState, isComplete, snap } from './rules.js'
import { facingOf, moves, openState, solutions, traitsOf, TRAITS } from './solve.js'
import { layoutKey, makeVariant } from './variants.js'

const KINDS = { d:'demo', g:'guided', s:'solo' }
const LINES = ['solid','faint','dots','none']
const LINES_AT = { a:'solid', b:'solid', c1:'faint', c2:'dots', c3:'none', d:'none' }
// 돌리기 표시가 없는 걸음. 라 구간의 돌리기 방식은 3단계에서 정하므로 보지 않는다.
const NO_TURN = ['a1','a2','a3']
const RANKS = { longest:'가장 긴', middle:'가운데인', shortest:'가장 짧은' }

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const isCell = value => Array.isArray(value) && value.length === 2 && value.every(Number.isInteger)
const isPiece = value => isObject(value) && typeof value.shape === 'string' && Number.isInteger(value.turn)
const text = value => JSON.stringify(value)

// 막대의 길이. 한 줄이 아닌 조각은 0이다. 한 칸 조각은 한 칸 막대로 본다.
const lengthOf = shape => [0,1].some(axis => SHAPES[shape].every(cell => cell[axis] === 0)) ? SHAPES[shape].length : 0
// 감싸는 네모를 다 채우지 못하면 꺾인 조각이다.
const isBent = shape =>
  [0,1].reduce((size,axis) => size * (Math.max(...SHAPES[shape].map(cell => cell[axis])) + 1),1) > SHAPES[shape].length

function formatFaults(puzzle) {
  if (!isObject(puzzle)) return ['판이 객체가 아니다']
  const faults = []
  const need = (ok,fault) => ok || faults.push(fault)
  const id = typeof puzzle.id === 'string' && puzzle.id.match(/^([a-d][1-9])-([dgs])[1-9]\d*$/)
  need(id,'id는 구간, 걸음 번호, 종류, 일련번호로 짓는다(예: b1-s3)')
  need(Number.isInteger(puzzle.rev) && puzzle.rev > 0,'rev는 1 이상의 정수다')
  // id가 걸음과 종류를 담으므로 step과 kind는 id와 같은지만 본다.
  if (id) need(id[1] === puzzle.step && KINDS[id[2]] === puzzle.kind,'step은 id의 걸음(예: b1), kind는 id의 종류(demo, guided, solo)와 같아야 한다')
  need(Array.isArray(puzzle.cells) && puzzle.cells.length > 0 && puzzle.cells.every(isCell) &&
    new Set(puzzle.cells.map(cellKey)).size === puzzle.cells.length,'cells는 겹치지 않는 [x, y] 칸의 목록이다')
  need(Array.isArray(puzzle.fixed) && puzzle.fixed.every(item => isPiece(item) && isCell(item.at)),
    'fixed는 { shape, turn, at }의 목록이다')
  need(Array.isArray(puzzle.pieces) && puzzle.pieces.length > 0 &&
    puzzle.pieces.every(item => isPiece(item) && (item.at == null || isCell(item.at))),'pieces는 { shape, turn, at? }의 목록이다')
  need(LINES.includes(puzzle.lines),'lines는 solid, faint, dots, none 가운데 하나다')
  need(['none','tap'].includes(puzzle.rotate),'rotate는 none, tap 가운데 하나다')
  need(isObject(puzzle.traits),'traits에 걸음 속성을 적는다')
  return faults
}

// 풀이의 놓임마다 모양이 같은 조각을 하나씩 맡긴다. 방향은 놓임의 방향으로 바꿔 누르므로 따지지 않는다.
function ownersOf(puzzle,solution) {
  const left = puzzle.pieces.map((_,i) => i)
  return solution.map(seat => left.splice(left.findIndex(i => puzzle.pieces[i].shape === seat.shape),1)[0])
}

// 칸의 중심을 눌러서는 만들 수 없는 놓임(명세 1장 자리 맞춤 5). 같은 풀이의 다른 조각이 어떤 순서로 놓여 있든 만들어져야 한다.
function untappable(puzzle,all,snapTo) {
  const missed = []
  for (const solution of all) {
    const owners = ownersOf(puzzle,solution)
    solution.forEach((seat,i) => {
      const others = solution.map((_,j) => j).filter(j => j !== i)
      for (let chosen = 0; chosen < 1 << others.length; chosen++) {
        const state = { ...openState(puzzle), held:owners[i] }
        state.pieces[owners[i]].turn = seat.turn
        others.forEach((j,bit) => {
          if (chosen >> bit & 1) state.pieces[owners[j]] = { turn:solution[j].turn, at:solution[j].at }
        })
        const reached = seat.cells.some(([x,y]) => {
          const got = snapTo(puzzle,state,owners[i],[x + 0.5,y + 0.5])
          return !got.bad.length && sameCell(got.at,seat.at)
        })
        if (!reached) return missed.push(`${seat.shape} ${text(seat.at)}`)
      }
    })
  }
  return [...new Set(missed)]
}

// 가 구간의 걸음마다 판 하나가 갖출 것(명세 2장). 걸리면 [code, detail]을 돌려준다.
const pieceCount = (...counts) => ({ puzzle }) =>
  !counts.includes(puzzle.pieces.length) && ['step-pieces',`조각 수가 ${counts.join(' 또는 ')}개여야 한다`]
const oneAnswer = ({ answer }) =>
  answer === null && ['step-answer','맞는 조각이 하나뿐이고 그 조각 하나로 채워져야 한다']
const otherShapes = ({ puzzle, lengths }) =>
  (lengths.every(Boolean) || new Set(puzzle.pieces.map(({ shape }) => shape)).size < puzzle.pieces.length) &&
    ['step-shapes','모양이 다른 조각을 써야 한다. 길이만 다른 막대는 가2다']
const barsOnly = ({ lengths }) => !lengths.every(Boolean) && ['step-shapes','막대만 써야 한다']
const otherLengths = ({ lengths }) => new Set(lengths).size < lengths.length && ['step-shapes','길이가 같은 막대가 있다']
const oneFacing = ({ puzzle, lengths }) =>
  new Set(puzzle.pieces.filter((_,i) => lengths[i] > 1).map(({ shape, turn }) => facingOf(shape,turn))).size > 1 &&
    ['step-shapes','막대의 방향이 섞여 있다. 길이만 달라야 한다']
const longerWrong = ({ answer, lengths }) =>
  answer !== null && lengths.some(length => length < lengths[answer]) &&
    ['step-shapes','맞지 않는 보기는 더 긴 막대여야 한다']
const longBar = ({ lengths }) => !lengths.every(length => length > 1) && ['step-shapes','두 칸 이상의 막대여야 한다']
// 허용되는 첫 수가 모두 완성으로 이어져야 한다. 맞지 않는 조각을 미리 놓아 둔 판도 그 조각이 들어간다는 뜻이므로 여기서 걸린다.
const firstMoves = ({ traits }) => traits.deadEnd && ['first-move','완성으로 이어지지 않는 첫 수가 있다']
// 맞지 않는 보기 둘이 윤곽에 함께 들어가면 안 된다. 맞는 막대는 혼자 윤곽을 채우므로 함께 들어가는 것은 맞지 않는 막대뿐이다.
const shortsApart = ({ puzzle }) => {
  const together = moves(puzzle).some(move => {
    const state = openState(puzzle)
    state.pieces[move.piece] = { turn:move.turn, at:move.at }
    return moves(puzzle,state).length > 0
  })
  return together && ['shorts-fit','맞지 않는 막대 둘이 함께 들어간다']
}
const placeTwo = ({ traits }) => traits.place !== 2 && ['step-answer','두 조각을 모두 놓아야 채워져야 한다']
const solvedAsGiven = ({ traits }) => !traits.unturned && ['step-unturned','처음 방향 그대로 풀려야 한다']
const oneLine = ({ puzzle }) =>
  ![0,1].some(axis => puzzle.cells.every(cell => cell[axis] === 0)) && ['step-line','윤곽이 한 줄이어야 한다']

const BOARD_RULES = {
  a1:[pieceCount(2),oneAnswer,otherShapes,firstMoves],
  a2:[pieceCount(2),oneAnswer,barsOnly,otherLengths,oneFacing,longerWrong,firstMoves],
  a3:[pieceCount(2,3),oneAnswer,barsOnly,otherLengths,oneFacing,shortsApart],
  a4:[pieceCount(1),longBar],
  a5:[pieceCount(2),barsOnly,placeTwo,solvedAsGiven,oneLine]
}

// 판 하나를 본다. facts는 풀이까지 구했을 때만 있다.
function inspect(puzzle,where,snapTo) {
  const problems = []
  const say = (code,detail) => problems.push({ where, code, detail })
  const done = (facts = null) => ({ problems, facts })
  formatFaults(puzzle).forEach(fault => say('format',fault))
  if (problems.length) return done()

  const { cells, fixed, pieces, step } = puzzle
  for (const { shape, turn } of [...fixed,...pieces]) {
    if (!Object.hasOwn(SHAPES,shape)) say('unknown-shape',`등록하지 않은 조각이다: ${shape}`)
    if (turn < 0 || turn > 3) say('bad-turn',`방향은 0~3이다: ${turn}`)
  }
  for (const axis of [0,1]) {
    const values = cells.map(cell => cell[axis])
    if (Math.min(...values) !== 0) say('origin',`윤곽의 ${axis ? '위쪽' : '왼쪽'} 끝이 0이 아니다`)
    if (Math.max(...values) - Math.min(...values) >= BOARD_MAX) say('size',`판의 ${axis ? '높이' : '폭'}가 ${BOARD_MAX}칸을 넘는다`)
  }
  if (problems.length) return done()

  const inside = new Set(cells.map(cellKey))
  const taken = new Set()
  const sits = ({ shape, turn, at }) => cellsAt(shape,turn,at).map(cell => {
    const ok = inside.has(cellKey(cell)) && !taken.has(cellKey(cell))
    taken.add(cellKey(cell))
    return ok
  }).every(Boolean)
  fixed.forEach((item,i) => sits(item) || say('fixed-overlap',`고정 조각 ${i}이 윤곽을 벗어나거나 다른 조각과 겹친다`))
  pieces.forEach((item,i) => item.at && !sits(item) && say('preset-overlap',`처음 놓인 조각 ${i}이 윤곽을 벗어나거나 다른 조각과 겹친다`))
  if (problems.length) return done()

  const all = solutions(puzzle)
  if (!all.length) {
    say('no-solution','풀이가 없다')
    return done()
  }
  // 완성은 조각을 놓을 때 알리므로 처음부터 다 채워진 판은 끝낼 수 없다.
  if (isComplete(puzzle,createState(puzzle))) say('preset-complete','처음 놓인 조각만으로 이미 완성이다')
  const missed = untappable(puzzle,all,snapTo)
  if (missed.length) say('untappable',`칸의 중심을 눌러서는 만들 수 없는 놓임이 있다: ${missed.join(', ')}`)

  const traits = traitsOf(puzzle)
  const off = TRAITS.filter(name => text(traits[name]) !== text(puzzle.traits[name]))
  if (off.length) say('traits',`걸음 속성이 다르다(적어 둔 값 → 계산한 값): ${off.map(name =>
    `${name} ${text(puzzle.traits[name])} → ${text(traits[name])}`).join(', ')}`)
  if (traits.unturned && traits.spins.some(band => band && band !== '0'))
    say('turn-skipped','돌려야 하는 조각이 있는데 돌리지 않고 푸는 풀이가 있다')

  const lines = LINES_AT[step] ?? LINES_AT[step[0]]
  if (puzzle.lines !== lines) say('lines',`${step}의 칸선은 ${lines}다`)
  const rotate = NO_TURN.includes(step) ? 'none' : 'tap'
  if (step[0] !== 'd' && puzzle.rotate !== rotate) say('turn-mode',`${step}의 돌리기는 ${rotate}다`)

  // 어느 풀이에든 들어가는 조각. 가1~가3에서는 이것이 하나이고 그 조각이 맞는 조각이다.
  const answers = pieces.map((_,i) => i).filter(i => traits.spins[i] !== null)
  const answer = answers.length === 1 ? answers[0] : null
  const lengths = pieces.map(({ shape }) => lengthOf(shape))
  if (step[0] === 'a') {
    if (fixed.length) say('step-fixed','가 구간에는 고정 조각이 없다')
    if (pieces.some(({ shape }) => isBent(shape))) say('step-bent','가 구간에는 꺾인 조각이 없다')
    for (const rule of BOARD_RULES[step] ?? []) {
      const found = rule({ puzzle, traits, answer, lengths })
      if (found) say(...found)
    }
  }
  return done({ traits, answer, lengths })
}

// 판 하나의 검사. 원판에도 makeVariant로 만든 판에도 쓴다.
// snap은 자리 맞춤 검사가 걸리는지 확인할 때만 바꿔 넣는다.
export function checkPuzzle(puzzle,{ where = puzzle?.id ?? '?', snap:snapTo = snap } = {}) {
  return inspect(puzzle,String(where),snapTo).problems
}

// 목록의 끝과 처음을 이어 size판씩 잘라 본다.
const windows = (list,size) => list.map((_,i) => Array.from({ length:size },(_,j) => list[(i + j) % list.length]))
const count = (list,value) => list.filter(item => item === value).length
const hasRun = seats => windows(seats,SEAT_RUN).some(run => run.every(seat => seat === run[0]))

// 목록 조건(명세 3장, 인수 기준의 목록 조건 예). 혼자 하는 판을 내는 순서대로 받고 걸린 조건의 code를 돌려준다.
// 가1, 가2: 맞는 조각의 조각함 자리. 0이 왼쪽이다.
export function seatProblems(seats) {
  const found = []
  if (Math.abs(count(seats,0) - count(seats,1)) > 1) found.push('seat-balance')
  if (seats.length > 1 && seats[0] === seats[1]) found.push('seat-first-two')
  if (hasRun(seats)) found.push('seat-run')
  if (windows(seats,SEAT_ALTERNATE).some(run => run.every((seat,i) => !i || seat !== run[i - 1]))) found.push('seat-alternate')
  return found
}

// 가3: 맞는 막대의 길이 순위 'longest' | 'middle' | 'shortest'.
export function rankProblems(ranks) {
  const found = []
  if (ranks[0] !== 'longest' || ranks.length > 1 && ranks[1] !== 'shortest') found.push('rank-first-two')
  if (windows(ranks,2).some(([a,b]) => a === b)) found.push('rank-repeat')
  if (!Object.keys(RANKS).every(rank => ranks.slice(2).includes(rank))) found.push('rank-missing')
  if (count(ranks,'shortest') > A3_SHORTEST_MAX) found.push('rank-shortest')
  return found
}

// 가4: 돌려야 맞는 판인지.
export function turnProblems(turned) {
  const found = []
  if (!turned.slice(0,A4_TURNED_FIRST).every(Boolean)) found.push('turn-first')
  if (windows(turned,A4_WINDOW).some(run => count(run,false) > A4_READY_MAX)) found.push('turn-window')
  if (turned.every(Boolean)) found.push('turn-ready-none')
  return found
}

// 가5: 막다른 첫 수가 있는지. 첫 판만 본다.
export const deadEndProblems = blocked => blocked[0] ? ['dead-end-first'] : []

const SAYS = {
  'seat-balance':'맞는 조각이 왼쪽에 놓인 판과 오른쪽에 놓인 판의 수가 둘 이상 차이 난다',
  'seat-first-two':'첫 두 판에서 맞는 조각의 자리가 같다',
  'seat-run':`맞는 조각의 자리가 ${SEAT_RUN}판 이어 같다`,
  'seat-alternate':`맞는 조각의 자리가 ${SEAT_ALTERNATE}판 이어 번갈아 나온다`,
  'rank-first-two':'첫 판은 맞는 막대가 가장 긴 판, 둘째 판은 가장 짧은 판이어야 한다',
  'rank-repeat':'맞는 막대의 길이 순위가 같은 판이 이어진다',
  'rank-missing':'셋째 판부터 맞는 막대가 가장 긴 판, 가운데인 판, 가장 짧은 판이 모두 나와야 한다',
  'rank-shortest':`맞는 막대가 가장 짧은 판이 ${A3_SHORTEST_MAX}판을 넘는다`,
  'turn-first':`첫 ${A4_TURNED_FIRST}판은 돌려야 맞는 판이어야 한다`,
  'turn-window':`이어진 ${A4_WINDOW}판에 처음부터 방향이 맞는 판이 ${A4_READY_MAX}판을 넘는다`,
  'turn-ready-none':'처음부터 방향이 맞는 판이 하나도 없다',
  'dead-end-first':'첫 판에 막다른 첫 수가 있다'
}

const seatOf = item => item.entry.tray.indexOf(item.answer)
const rankOf = ({ answer, lengths }) => {
  const others = lengths.filter((_,i) => i !== answer)
  return others.every(length => length < lengths[answer]) ? 'longest'
    : others.every(length => length > lengths[answer]) ? 'shortest' : 'middle'
}
const barsOf = item => text([...item.lengths].sort())

// 걸음의 목록 조건. line은 { demo, guided, solo }이며 판마다 { entry, board, where, key, traits, answer, lengths }다.
// say는 (code, detail)을 받는다. keys는 걸음마다 쓴 배치의 이름표다.
const LIST_RULES = {
  a1({ solo },say) {
    seatProblems(solo.map(seatOf)).forEach(code => say(code,SAYS[code]))
  },
  a2({ solo },say) {
    seatProblems(solo.map(seatOf)).forEach(code => say(code,SAYS[code]))
    // 틈의 길이를 판마다 바꾼다.
    if (windows(solo.map(item => item.board.cells.length),2).some(([a,b]) => a === b)) say('gap-repeat','틈의 길이가 같은 판이 이어진다')
  },
  a3({ demo, guided, solo },say,keys) {
    const options = (item,size,rank) => {
      if (item.board.pieces.length !== size || rank && rankOf(item) !== rank)
        say('a3-options',`${item.where}: 보기가 ${size}개${rank ? `이고 맞는 막대가 ${RANKS[rank]} 판` : ''}이어야 한다`)
    }
    options(demo,2,'longest')
    options(guided,2,'longest')
    solo.forEach((item,i) => options(item,i < 2 ? 2 : 3))
    const preset = guided.board.pieces.flatMap((piece,i) => piece.at ? [i] : [])
    if (preset.length !== 1) say('a3-guided-preset','함께 하는 판은 짧은 막대 하나가 놓인 채 시작해야 한다')
    if (solo[1] && keys.a2?.has(solo[1].key)) say('a3-used-in-a2',`${solo[1].where}: 긴 보기 판은 가2에서 쓰지 않은 배치여야 한다`)
    rankProblems(solo.map(rankOf)).forEach(code => say(code,SAYS[code]))
    if (hasRun(solo.map(seatOf))) say('seat-run',SAYS['seat-run'])
  },
  a4({ demo, guided, solo },say) {
    for (const item of [demo,guided]) if (item.traits.unturned) say('turn-first',`${item.where}: 돌려야 맞는 판이어야 한다`)
    turnProblems(solo.map(item => !item.traits.unturned)).forEach(code => say(code,SAYS[code]))
  },
  a5({ demo, guided, solo },say) {
    if (barsOf(demo) !== '[1,2]') say('a5-demo','시범 판은 한 칸 막대와 두 칸 막대를 쓴다')
    if (barsOf(guided) !== '[1,1]') say('a5-guided','함께 하는 판은 한 칸 막대 둘을 쓴다')
    deadEndProblems(solo.map(item => item.traits.deadEnd)).forEach(code => say(code,SAYS[code]))
  }
}

// 맛보기 판(명세 6장, 인수 기준의 제작 단계별 적용). 판 하나의 검사는 다른 판과 똑같이 받고 여기서는 세 판의 구성만 본다.
function tasterRules([b1,b2,b3],say) {
  const looks = pieces => text(pieces.map(({ shape, turn }) => `${shape}/${facingOf(shape,turn)}`).sort())
  if (b1.board.pieces.length !== 1 || b1.board.fixed.length || !isBent(b1.board.pieces[0].shape) || b1.traits.spins[0] !== '1')
    say('taster-b1','나1은 한 번 돌려야 맞는 꺾인 조각 하나다')
  if (b2.board.fixed.length !== 1 || b2.board.pieces.length !== 1 || !b2.traits.unturned)
    say('taster-b2','나2는 고정 조각 하나에 남은 한 조각을 돌리지 않고 놓는 판이다')
  // 윤곽과 조각이 같으면 나2의 풀이가 그대로 나3의 풀이이므로 돌리지 않고 풀리는지는 나2에서만 본다.
  if (!sameCells(b2.board.cells,b3.board.cells) || looks(b3.board.pieces) !== looks([...b2.board.fixed,...b2.board.pieces]))
    say('taster-b3','나3은 나2와 같은 윤곽, 같은 두 조각, 같은 처음 방향이어야 한다')
}

// 판 자료 모음 전체의 검사. steps에는 꼭 있어야 하는 걸음을 적는다(예: ['a1','a2','a3','a4','a5']).
export function checkCollection(collection,{ steps:needed = [], snap:snapTo = snap } = {}) {
  const problems = []
  const report = (where,code,detail) => problems.push({ where, code, detail })
  if (!isObject(collection) || !['puzzles','steps','tasters'].every(name => Array.isArray(collection[name]))) {
    report('모음','format','puzzles, steps, tasters가 목록이어야 한다')
    return problems
  }

  const originals = new Map()
  for (const puzzle of collection.puzzles) {
    const where = String(puzzle?.id ?? '?')
    if (originals.has(where)) {
      report(where,'duplicate-id','원판 ID가 겹친다')
      continue
    }
    const { problems:found, facts } = inspect(puzzle,where,snapTo)
    problems.push(...found)
    originals.set(where,{ puzzle, clean:!found.length, sound:Boolean(facts) })
  }

  // 항목을 실제 판으로 바꾼다. 판을 만들 수 없으면 null이다.
  const used = new Set()
  const seen = new Map()
  const resolve = (entry,step,kind,where) => {
    const origin = isObject(entry) ? originals.get(entry.id) : null
    if (!origin) return report(where,'unknown-id',`원판이 없다: ${text(entry?.id)}`), null
    used.add(entry.id)
    if (!origin.sound) return null
    if (origin.puzzle.step !== step) report(where,'wrong-step',`${entry.id}는 ${step}의 원판이 아니다`)
    if (origin.puzzle.kind !== kind) report(where,'wrong-kind',`${entry.id}는 ${kind} 원판이 아니다`)
    const board = makeVariant(origin.puzzle,entry.variant)
    if (!board) return report(where,'bad-variant',`${entry.id}의 변형 ${text(entry.variant)}를 만들 수 없다`), null
    const tray = Array.isArray(entry.tray) ? [...entry.tray].sort((a,b) => a - b) : []
    if (tray.length !== board.pieces.length || tray.some((piece,i) => piece !== i))
      return report(where,'bad-tray','tray에는 모든 조각의 차례를 한 번씩 적는다'), null
    const label = `${entry.id}#${entry.variant}`
    if (!seen.has(label)) {
      const checked = inspect(board,label,snapTo)
      if (origin.clean) problems.push(...checked.problems)
      seen.set(label,{ facts:checked.facts, clean:origin.clean && !checked.problems.length })
    }
    const { facts, clean } = seen.get(label)
    return facts && { entry, board, where, key:layoutKey(board), clean, ...facts }
  }
  const ready = items => items.every(item => item?.clean)

  const keys = {}
  const lines = []
  for (const item of collection.steps) {
    const step = String(item?.step ?? '?')
    if (!isObject(item) || keys[step]) {
      report(step,'format','걸음은 { step, demo, guided, solo }이고 한 번씩만 적는다')
      continue
    }
    const one = kind => item[kind] ? resolve(item[kind],step,kind,`${step} ${kind}`) : (report(step,'missing-kind',`${kind} 판이 없다`), null)
    const demo = one('demo'), guided = one('guided')
    const listed = Array.isArray(item.solo) ? item.solo : []
    if (!listed.length) report(step,'missing-kind','solo 판이 없다')
    const solo = listed.map((entry,i) => resolve(entry,step,'solo',`${step} solo[${i}]`))
    const made = [demo,guided,...solo].filter(Boolean)
    keys[step] = new Set(made.map(board => board.key))

    for (const key of keys[step]) {
      const same = made.filter(board => board.key === key)
      if (same.length > 1) report(step,'duplicate-layout',`같은 배치다: ${same.map(board => board.where).join(', ')}`)
    }
    const target = LAYOUT_TARGET[step] ?? LAYOUT_TARGET_DEFAULT
    const distinct = new Set(solo.filter(Boolean).map(board => board.key)).size
    if (distinct < target) report(step,'below-target',`혼자 하는 판의 서로 다른 배치가 ${distinct}개다. 목표는 ${target}개다`)
    lines.push({ step, demo, guided, solo })
  }
  for (const step of needed) if (!keys[step]) report(step,'missing-step','걸음이 없다')
  // 가3이 가2의 배치를 보므로 모든 걸음의 판을 만든 뒤에 목록 조건을 본다.
  for (const { step, demo, guided, solo } of lines)
    if (LIST_RULES[step] && solo.length && ready([demo,guided,...solo]))
      LIST_RULES[step]({ demo, guided, solo },(code,detail) => report(step,code,detail),keys)

  if (collection.tasters.length !== 3) report('맛보기','taster-count','맛보기 판은 나1, 나2, 나3 세 개다')
  else {
    const tasters = collection.tasters.map((entry,i) => resolve(entry,`b${i + 1}`,'solo',`맛보기 ${i + 1}`))
    if (ready(tasters)) tasterRules(tasters,(code,detail) => report('맛보기',code,detail))
  }

  for (const id of originals.keys()) if (!used.has(id)) report(id,'unused-puzzle','어느 목록에도 들지 않은 원판이다')
  return problems
}
