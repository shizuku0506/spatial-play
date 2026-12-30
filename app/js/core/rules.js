// 놀이 규칙(명세 1장). 화면, 저장소, 시계에 기대지 않는 순수 함수다.
//
// 판 자료(명세 5장)
//   id, rev       원판 ID(예: b1-s3)와 개정 번호
//   step, kind    걸음(예: b1. 첫 글자가 구간)과 판 종류 'demo' | 'guided' | 'solo'
//   cells         윤곽 칸 [[x, y], ...]. 고정 조각이 차지한 칸도 넣는다
//   fixed         고정 조각 [{ shape, turn, at }]. 없으면 []
//   pieces        조각 목록 [{ shape, turn, at? }]. turn은 처음 방향이다.
//                 at이 있으면 그 자리에 놓인 채 시작하며 다시 집을 수 있다
//   lines         칸선 'solid' | 'faint' | 'dots' | 'none'
//   rotate        돌리기 'none'(표시 없음) | 'tap'(돌리기 표시를 누름)
//   traits        걸음 속성. 형식은 solve.js의 traitsOf에 있고 check.js가 계산한 값과 견준다
// 조각은 pieces의 차례(0부터)로 가리킨다. 조각함에서의 순서는 판이 아니라 걸음 목록의 항목에 둔다.
// 이 파일은 cells, fixed, pieces, rotate만 읽는다.
//
// 놀이 상태
//   pieces        조각마다 { turn, at, preset }. at이 null이면 조각함에 있다.
//                 preset은 처음부터 놓인 뒤 아직 집지 않았다는 표시다
//   held          든 조각의 차례 또는 null. 든 조각의 at은 늘 null이다
//   turns, rejects, repicks   돌린 횟수, 거절, 다시 집기
//   done          완성했는지
// 모르는 필드는 그대로 넘기므로 뒤 작업이 상태와 조각에 필드를 더할 수 있다.
//
// 처리 함수는 { state, events }를 돌려준다. events가 비면 아무 일도 없던 것이고 state는 받은 것 그대로다.
//   { type: 'lifted', piece }                  조각함에서 들기
//   { type: 'lowered', piece }                 내려놓기
//   { type: 'repicked', piece, at, counted }   다시 집기. at은 있던 자리. 처음부터 놓인 조각의 첫 집기는 counted가 false
//   { type: 'turned', piece, turn }            돌리기
//   { type: 'placed', piece, turn, at }        놓임
//   { type: 'rejected', piece, turn, at, bad } 거절. bad는 맞지 않는 칸이며 격자 밖일 수 있다
//   { type: 'completed' }                      완성. 한 판에 한 번만 나온다
import { SNAP_TIE } from './config.js'
import { cellKey, cellsAt, centerOf, distance, hasCell, sameCell, sameCells, shapeCells } from './grid.js'

const nothing = state => ({ state, events:[] })

const withPiece = (state,piece,change) =>
  ({ ...state, pieces:state.pieces.map((item,i) => i === piece ? { ...item, ...change } : item) })

export function createState(puzzle) {
  return {
    pieces:puzzle.pieces.map(({ turn, at }) => ({ turn, at:at ? [...at] : null, preset:Boolean(at) })),
    held:null, turns:0, rejects:0, repicks:0, done:false
  }
}

// 채워진 칸의 Map. 열쇠는 cellKey, 값은 조각의 차례 또는 'fixed'다.
export function occupancy(puzzle,state) {
  const filled = new Map()
  for (const { shape, turn, at } of puzzle.fixed)
    for (const cell of cellsAt(shape,turn,at)) filled.set(cellKey(cell),'fixed')
  state.pieces.forEach(({ turn, at },i) => {
    if (at) for (const cell of cellsAt(puzzle.pieces[i].shape,turn,at)) filled.set(cellKey(cell),i)
  })
  return filled
}

export function isComplete(puzzle,state) {
  const filled = occupancy(puzzle,state)
  return puzzle.cells.every(cell => filled.has(cellKey(cell)))
}

// 지금 방향의 조각을 at에 둘 때 맞지 않는 칸. 비면 놓을 수 있다. 자기가 지금 차지한 칸은 빈칸으로 본다.
export function badCells(puzzle,state,piece,at) {
  const filled = occupancy(puzzle,state)
  return cellsAt(puzzle.pieces[piece].shape,state.pieces[piece].turn,at).filter(cell => {
    const owner = filled.get(cellKey(cell))
    return !hasCell(puzzle.cells,cell) || (owner !== undefined && owner !== piece)
  })
}

function nearest(seats,range) {
  const ranged = seats.map(seat => ({ seat, range:range(seat) }))
  const least = Math.min(...ranged.map(item => item.range))
  return ranged.filter(item => item.range - least < SNAP_TIE).map(item => item.seat)
    .sort((a,b) => a.at[1] - b.at[1] || a.at[0] - b.at[0])[0]
}

// 자리 맞춤. 누른 점에 대해 조각이 갈 자리 { at, cells, bad }를 고른다. bad가 비지 않으면 거절될 자리다.
// outline은 지금 보이는 자리 테두리의 칸 목록이며 없으면 null이다. 같은 칸을 차지하면 모양도 같으므로 모양은 따로 받지 않는다.
export function snap(puzzle,state,piece,point,outline = null) {
  const { shape } = puzzle.pieces[piece]
  const { turn } = state.pieces[piece]
  const tapped = point.map(Math.floor)
  const seats = shapeCells(shape,turn).map(([x,y]) => {
    const at = [tapped[0] - x,tapped[1] - y]
    return { at, cells:cellsAt(shape,turn,at), bad:badCells(puzzle,state,piece,at) }
  })
  if (outline) {
    // 후보는 모두 누른 칸을 덮으므로 테두리 밖을 눌렀으면 같은 자리가 나오지 않는다.
    const guided = seats.find(seat => !seat.bad.length && sameCells(seat.cells,outline))
    if (guided) return guided
  }
  // 들어가는 자리가 있으면 fewest가 0이므로 후보와 거절될 자리를 같은 식으로 고른다.
  const fewest = Math.min(...seats.map(seat => seat.bad.length))
  return nearest(seats.filter(seat => seat.bad.length === fewest),seat => distance(centerOf(seat.cells),point))
}

function take(state,piece) {
  if (state.held === piece) return nothing(state)
  const events = state.held === null ? [] : [{ type:'lowered', piece:state.held }]
  const { at, preset } = state.pieces[piece]
  if (!at) return { state:{ ...state, held:piece }, events:[...events,{ type:'lifted', piece }] }
  return {
    state:{ ...withPiece(state,piece,{ at:null, preset:false }), held:piece, repicks:state.repicks + (preset ? 0 : 1) },
    events:[...events,{ type:'repicked', piece, at, counted:!preset }]
  }
}

// 든 조각을 at에 놓거나 거절한다. 거절되면 든 상태와 방향이 그대로 남는다.
function settle(puzzle,{ state, events },at) {
  const piece = state.held
  const { turn } = state.pieces[piece]
  const bad = badCells(puzzle,state,piece,at)
  if (bad.length)
    return { state:{ ...state, rejects:state.rejects + 1 }, events:[...events,{ type:'rejected', piece, turn, at, bad }] }
  const next = { ...withPiece(state,piece,{ at }), held:null }
  const placed = [...events,{ type:'placed', piece, turn, at }]
  return isComplete(puzzle,next)
    ? { state:{ ...next, done:true }, events:[...placed,{ type:'completed' }] }
    : { state:next, events:placed }
}

// 조각함의 조각을 누름. 놓여 있는 조각의 빈 자리를 누르면 아무 일도 없다.
export function tapTray(state,piece) {
  if (state.done || state.pieces[piece].at) return nothing(state)
  if (state.held === piece) return { state:{ ...state, held:null }, events:[{ type:'lowered', piece }] }
  return take(state,piece)
}

// 돌리기 표시를 누름.
export function tapTurn(puzzle,state) {
  const piece = state.held
  if (state.done || piece === null || puzzle.rotate === 'none') return nothing(state)
  const turn = (state.pieces[piece].turn + 1) % 4
  return { state:{ ...withPiece(state,piece,{ turn }), turns:state.turns + 1 }, events:[{ type:'turned', piece, turn }] }
}

// 판을 누름. point는 격자 단위 실수 좌표, outline은 snap과 같다.
export function tapBoard(puzzle,state,point,outline = null) {
  if (state.done) return nothing(state)
  const tapped = point.map(Math.floor)
  const owner = occupancy(puzzle,state).get(cellKey(tapped))
  if (typeof owner === 'number') return take(state,owner)
  if (state.held === null || owner === 'fixed' || !hasCell(puzzle.cells,tapped)) return nothing(state)
  return settle(puzzle,nothing(state),snap(puzzle,state,state.held,point,outline).at)
}

// 끌기를 끝냄. 손을 뗀 때 한 번만 부르며 끄는 동안에는 상태를 바꾸지 않는다.
// corner는 끌고 온 조각 그림을 감싸는 네모의 왼쪽 위(격자 단위 실수)다. 접촉이 끊겼으면 null을 넘긴다.
export function drag(puzzle,state,piece,corner) {
  if (state.done || !corner) return nothing(state)
  // 0을 더해 음의 0을 없앤다. 저장했다 되살린 값과 달라지기 때문이다.
  const [xs,ys] = corner.map(value => [Math.floor(value) + 0,Math.ceil(value) + 0])
  const seats = ys.flatMap(y => xs.map(x => ({ at:[x,y] })))
  const { at } = nearest(seats,seat => distance(seat.at,corner))
  const { turn, at:home } = state.pieces[piece]
  if (home && sameCell(home,at)) return nothing(state)
  const taken = take(state,piece)
  const inside = cellsAt(puzzle.pieces[piece].shape,turn,at).some(cell => hasCell(puzzle.cells,cell))
  return inside ? settle(puzzle,taken,at) : taken
}
