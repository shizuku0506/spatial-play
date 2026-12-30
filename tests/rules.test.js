// 규칙 엔진 검사(명세 1·2장, A2 자리 맞춤 예, A9 끌기). 판은 모두 합성이다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { SHAPES } from '../app/js/content/pieces.js'
import { SNAP_TIE } from '../app/js/core/config.js'
import { cellsAt, rotateCells, sameCells, shapeCells } from '../app/js/core/grid.js'
import { badCells, createState, drag, isComplete, occupancy, snap, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'

const freeze = value => {
  if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(freeze)
  return value
}
const area = (w,h) => Array.from({ length:w * h },(_,i) => [i % w,Math.floor(i / w)])
const piece = (shape,turn = 0,at) => at ? { shape, turn, at } : { shape, turn }
const board = (cells,pieces,more) => freeze({ cells, pieces, fixed:[], rotate:'tap', ...more })
const mid = (x,y) => [x + 0.5,y + 0.5]
const types = result => result.events.map(event => event.type)

// 입력을 얼려 두어 처리 함수가 받은 상태를 바꾸면 바로 실패하게 한다. 저장했다 되살려도 같은지도 늘 본다.
function play(puzzle,...steps) {
  let result = { state:freeze(createState(puzzle)), events:[] }
  for (const step of steps) {
    result = freeze(step(puzzle,result.state))
    assert.deepEqual(JSON.parse(JSON.stringify(result.state)),result.state)
  }
  return result
}
const tray = i => (_,state) => tapTray(state,i)
const turn = (puzzle,state) => tapTurn(puzzle,state)
const tap = (x,y,outline) => (puzzle,state) => tapBoard(puzzle,state,mid(x,y),outline)
const pull = (i,corner) => (puzzle,state) => drag(puzzle,state,i,corner)
const unchanged = (puzzle,state,result) => {
  assert.equal(result.state,state)
  assert.deepEqual(result.events,[])
}
const counts = ({ state }) => [state.turns,state.rejects,state.repicks]

test('조각은 시계 방향으로 90도씩 돌고 네 번 돌면 제자리다', () => {
  assert.ok(sameCells(shapeCells('bar3',1),[[0,0],[0,1],[0,2]]))
  assert.ok(sameCells(shapeCells('corner',0),[[0,0],[0,1],[1,1]]))
  assert.ok(sameCells(shapeCells('corner',1),[[0,0],[1,0],[0,1]]))
  assert.ok(sameCells(shapeCells('corner',2),[[0,0],[1,0],[1,1]]))
  assert.ok(sameCells(shapeCells('corner',3),[[1,0],[0,1],[1,1]]))
  for (const shape of Object.keys(SHAPES)) assert.ok(sameCells(shapeCells(shape,4),SHAPES[shape]),shape)
})

test('등록한 조각은 0에서 시작하고 돌려서 겹치는 모양이 둘 이상 없다', () => {
  const names = Object.keys(SHAPES)
  for (const name of names) {
    for (const axis of [0,1]) assert.equal(Math.min(...SHAPES[name].map(cell => cell[axis])),0,name)
    for (const other of names.filter(item => item !== name))
      for (let i = 0; i < 4; i++) assert.ok(!sameCells(SHAPES[name],shapeCells(other,i)),`${name} ${other}`)
  }
  assert.deepEqual(rotateCells([[0,0]]),[[0,0]])
})

test('자리 맞춤 예 네 줄', () => {
  const cases = [
    [area(3,2),'corner',[1,1],[1,0]],
    [area(3,1),'bar2',[1,0],[0,0]],
    [area(3,1),'bar2',[2,0],[1,0]],
    [area(4,1),'bar3',[2,0],[1,0]]
  ]
  for (const [cells,shape,pressed,at] of cases) {
    const { state, events } = play(board(cells,[piece(shape)]),tray(0),tap(...pressed))
    assert.deepEqual(state.pieces[0].at,at,shape)
    assert.deepEqual(events[0],{ type:'placed', piece:0, turn:0, at })
  }
})

test('자리 맞춤의 동률은 0.01칸보다 작은 차이까지이며 위쪽, 그다음 왼쪽이다', () => {
  assert.equal(SNAP_TIE,0.01)
  const row = board(area(3,1),[piece('bar2')])
  const at = (puzzle,point) => snap(puzzle,createState(puzzle),0,point).at
  // 두 자리의 거리 차이는 가운데에서 벗어난 만큼의 두 배다.
  assert.deepEqual(at(row,[1.504,0.5]),[0,0])
  assert.deepEqual(at(row,[1.506,0.5]),[1,0])
  assert.deepEqual(at(row,[1.494,0.5]),[0,0])
  const column = board(area(1,3),[piece('bar2',1)])
  assert.deepEqual(at(column,[0.5,1.504]),[0,0])
  assert.deepEqual(at(column,[0.5,1.506]),[0,1])
  // 네모가 들어갈 네 자리가 모두 같은 거리일 때는 왼쪽 위다.
  const wide = board(area(3,3),[piece('square')])
  assert.deepEqual(at(wide,mid(1,1)),[0,0])
  // 오른쪽 위와 왼쪽 아래가 같은 거리면 위쪽이 먼저다.
  const steps = board([[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2]],[piece('square')])
  assert.deepEqual(at(steps,mid(1,1)),[1,0])
})

test('들어갈 자리가 없으면 맞지 않는 칸이 가장 적은 자리에서 거절한다', () => {
  // 오른쪽에 한 칸이 남은 줄. 두 칸 막대는 왼쪽으로도 오른쪽으로도 한 칸이 어긋나며 거리가 같아 왼쪽 자리다.
  const puzzle = board(area(3,1),[piece('bar2'),piece('bar2')])
  const { state, events } = play(puzzle,tray(0),tap(0,0),tray(1),tap(2,0))
  assert.deepEqual(events,[{ type:'rejected', piece:1, turn:0, at:[1,0], bad:[[1,0]] }])
  assert.equal(state.held,1)
  // 왼쪽 끝을 누르면 두 칸 어긋나는 자리가 더 가깝지만 한 칸 어긋나는 자리를 고른다.
  const short = board(area(3,1),[piece('bar4')])
  const pick = point => snap(short,createState(short),0,point)
  assert.deepEqual([pick([0.1,0.5]).at,pick([0.1,0.5]).bad],[[-1,0],[[-1,0]]])
  // 어긋난 칸 수가 같으면 누른 점에 가까운 자리다.
  assert.deepEqual([pick([2.5,0.5]).at,pick([2.5,0.5]).bad],[[0,0],[[3,0]]])
})

test('자리 테두리가 보이면 테두리 안의 어느 칸을 눌러도 그 자리에 놓인다', () => {
  const row = board(area(4,1),[piece('bar3'),piece('bar3'),piece('one')])
  for (const at of [[0,0],[1,0]]) {
    const outline = freeze(cellsAt('bar3',0,at))
    for (const held of [0,1]) for (const cell of outline)
      assert.deepEqual(play(row,tray(held),tap(...cell,outline)).state.pieces[held].at,at)
  }
  // 꺾인 조각: 테두리가 없으면 오른쪽에 놓이는 칸이다.
  const wide = board(area(3,2),[piece('corner')])
  const left = cellsAt('corner',0,[0,0])
  assert.deepEqual(play(wide,tray(0),tap(1,1,left)).state.pieces[0].at,[0,0])
})

test('테두리 예외는 같은 모양, 테두리 안의 칸, 맞는 방향일 때만 쓴다', () => {
  const right = cellsAt('bar3',0,[1,0])
  const row = board(area(4,1),[piece('bar2'),piece('bar3',1),piece('bar3')])
  // 모양이 다른 조각
  assert.deepEqual(play(row,tray(0),tap(1,0,right)).state.pieces[0].at,[0,0])
  // 방향이 어긋난 조각은 거절된다
  const rejected = play(row,tray(1),tap(1,0,right))
  assert.deepEqual(types(rejected),['rejected'])
  assert.equal(rejected.state.rejects,1)
  // 테두리 밖의 칸
  assert.deepEqual(play(row,tray(2),tap(0,0,right)).state.pieces[2].at,[0,0])
  // 어긋난 방향이라도 들어가는 자리가 있으면 지금 방향으로 놓인다
  const square = board(area(3,3),[piece('bar3',1)])
  const top = cellsAt('bar3',0,[0,0])
  const placed = play(square,tray(0),tap(1,0,top))
  assert.deepEqual(placed.events[0],{ type:'placed', piece:0, turn:1, at:[1,0] })
  // 들어갈 수 없는 자리의 테두리는 따르지 않는다
  const taken = play(row,tray(0),tap(0,0),tray(2),tap(2,0,cellsAt('bar3',0,[0,0])))
  assert.deepEqual(taken.events[0].at,[1,0])
})

// 누름 처리 표의 판: 왼쪽 두 칸은 고정 조각, 나머지 네 칸은 비어 있다.
const table = board(area(3,2),[piece('one'),piece('one'),piece('bar2')],{ fixed:[piece('bar2',1,[0,0])] })

test('누름 처리 표: 든 조각이 없을 때', () => {
  const start = createState(table)
  assert.deepEqual(types(play(table,tray(0))),['lifted'])
  assert.equal(play(table,tray(0)).state.held,0)
  unchanged(table,start,tapTurn(table,start))
  unchanged(table,start,tapBoard(table,start,mid(1,0)))
  unchanged(table,start,tapBoard(table,start,mid(0,0)))
  for (const outside of [mid(3,0),mid(-1,0),mid(0,2),mid(0,-1)]) unchanged(table,start,tapBoard(table,start,outside))
  const again = play(table,tray(0),tap(1,0),tap(1,0))
  assert.deepEqual(again.events,[{ type:'repicked', piece:0, at:[1,0], counted:true }])
  assert.equal(again.state.held,0)
  assert.equal(again.state.pieces[0].at,null)
  assert.deepEqual(counts(again),[0,0,1])
})

test('누름 처리 표: 조각을 들고 있을 때', () => {
  const swapped = play(table,tray(0),tray(1))
  assert.deepEqual(swapped.events,[{ type:'lowered', piece:0 },{ type:'lifted', piece:1 }])
  assert.equal(swapped.state.held,1)
  const lowered = play(table,tray(0),tray(0))
  assert.deepEqual(lowered.events,[{ type:'lowered', piece:0 }])
  assert.equal(lowered.state.held,null)
  const turned = play(table,tray(2),turn)
  assert.deepEqual(turned.events,[{ type:'turned', piece:2, turn:1 }])
  assert.equal(turned.state.held,2)
  const placed = play(table,tray(2),tap(1,0))
  assert.deepEqual(placed.events,[{ type:'placed', piece:2, turn:0, at:[1,0] }])
  assert.equal(placed.state.held,null)
  const { state:holding } = play(table,tray(0))
  for (const point of [mid(0,0),mid(0,1),mid(3,0),mid(-1,1),mid(1,2)]) unchanged(table,holding,tapBoard(table,holding,point))
})

test('든 채로 놓인 조각을 누르면 바로 다시 집고 거절로 세지 않는다', () => {
  const result = play(table,tray(0),tap(1,0),tray(2),tap(1,0))
  assert.deepEqual(result.events,[{ type:'lowered', piece:2 },{ type:'repicked', piece:0, at:[1,0], counted:true }])
  assert.equal(result.state.held,0)
  assert.equal(result.state.pieces[2].at,null)
  assert.deepEqual(counts(result),[0,0,1])
})

test('놓여 있는 조각의 조각함 자리를 누르면 아무 일도 없다', () => {
  const { state } = play(table,tray(0),tap(1,0),tray(1))
  unchanged(table,state,tapTray(state,0))
})

test('돌리기는 걸음이 허용할 때만 되고 누른 만큼 돈다', () => {
  const none = board(area(1,2),[piece('bar2')],{ rotate:'none' })
  const { state } = play(none,tray(0))
  unchanged(none,state,tapTurn(none,state))
  const free = board(area(1,2),[piece('bar2')])
  assert.equal(play(free,tray(0),turn,turn).state.pieces[0].turn,2)
  const round = play(free,tray(0),turn,turn,turn,turn)
  assert.equal(round.state.pieces[0].turn,0)
  assert.deepEqual(counts(round),[4,0,0])
  assert.deepEqual(types(play(free,tray(0),turn,tap(0,1))),['placed','completed'])
})

test('거절된 뒤 조각함으로 돌아가고 든 상태와 돌린 방향이 남는다', () => {
  const puzzle = board(area(3,1),[piece('bar2'),piece('one')])
  const rejected = play(puzzle,tray(0),turn,tap(1,0))
  assert.deepEqual(types(rejected),['rejected'])
  assert.equal(rejected.state.held,0)
  assert.deepEqual(rejected.state.pieces[0],{ turn:1, at:null, preset:false })
  assert.deepEqual(counts(rejected),[1,1,0])
  // 다시 들지 않고 이어서 돌려 놓을 수 있다
  assert.deepEqual(types(play(puzzle,tray(0),turn,tap(1,0),turn,tap(1,0))),['placed'])
  // 내려놓거나 다시 집어도 방향은 그대로다
  assert.equal(play(puzzle,tray(0),turn,tray(0)).state.pieces[0].turn,1)
  assert.equal(play(puzzle,tray(0),turn,turn,tap(0,0),tap(0,0)).state.pieces[0].turn,2)
})

test('놓을 수 있으면 풀이로 이어지지 않아도 놓이고 풀이가 여럿이면 모두 완성이다', () => {
  const puzzle = board(area(4,1),[piece('bar2'),piece('bar2'),piece('bar4'),piece('one')])
  const { state } = play(puzzle,tray(0),(p,s) => tapBoard(p,s,[1.9,0.5]))
  assert.deepEqual(state.pieces[0].at,[1,0])
  assert.ok(!isComplete(puzzle,state))
  assert.equal(occupancy(puzzle,state).size,2)
  // 남는 조각이 있어도 완성이다
  assert.ok(play(puzzle,tray(2),tap(0,0)).state.done)
  assert.ok(play(puzzle,tray(0),tap(0,0),tray(1),tap(3,0)).state.done)
})

test('고정 조각의 칸도 채워진 것으로 세고 그 위에는 놓이지 않는다', () => {
  const puzzle = board(area(3,1),[piece('bar2'),piece('bar3')],{ fixed:[piece('one',0,[1,0])] })
  assert.deepEqual(badCells(puzzle,createState(puzzle),0,[0,0]),[[1,0]])
  // 놓여 있는 조각을 옆으로 옮길 수 있는지 볼 때 자기 칸은 걸리지 않는다
  const row = board(area(3,1),[piece('bar2',0,[0,0])])
  assert.deepEqual(badCells(row,createState(row),0,[1,0]),[])
  const done = play(table,tray(0),tap(1,0),tray(1),tap(2,0),tray(2),tap(1,1))
  assert.deepEqual(types(done),['placed','completed'])
})

test('완성은 한 번만 일어나고 그 뒤의 입력은 받지 않는다', () => {
  const puzzle = board(area(2,1),[piece('bar2'),piece('one')])
  const { state, events } = play(puzzle,tray(0),tap(0,0))
  assert.deepEqual(events.map(event => event.type),['placed','completed'])
  assert.ok(state.done)
  for (const step of [tray(0),tray(1),turn,tap(0,0),tap(1,0),pull(0,[5,5]),pull(1,[0,0])])
    unchanged(puzzle,state,step(puzzle,state))
  // 되살린 상태에서도 다시 완성되지 않는다
  assert.deepEqual(tapBoard(puzzle,JSON.parse(JSON.stringify(state)),mid(0,0)).events,[])
})

test('처음부터 놓인 조각은 첫 집기만 세지 않는다', () => {
  const puzzle = board(area(3,1),[piece('bar3'),piece('bar2',0,[0,0])],{ rotate:'none' })
  assert.deepEqual(createState(puzzle).pieces[1],{ turn:0, at:[0,0], preset:true })
  const first = play(puzzle,tap(0,0))
  assert.deepEqual(first.events,[{ type:'repicked', piece:1, at:[0,0], counted:false }])
  assert.deepEqual(counts(first),[0,0,0])
  assert.deepEqual(counts(play(puzzle,tap(0,0),tap(0,0),tap(0,0))),[0,0,1])
  assert.deepEqual(types(play(puzzle,tap(0,0),tray(0),tap(1,0))),['placed','completed'])
  // 끌어도 같다. 거절은 센다
  assert.deepEqual(counts(play(puzzle,pull(1,[5,0]))),[0,0,0])
  assert.deepEqual(counts(play(puzzle,pull(1,[1,0]))),[0,0,0])
  assert.deepEqual(counts(play(puzzle,pull(1,[2,0]))),[0,1,0])
  assert.deepEqual(counts(play(puzzle,pull(1,[1,0]),pull(1,[0,0]))),[0,0,1])
  // 제자리에 도로 놓으면 아직 집지 않은 것이다
  assert.deepEqual(counts(play(puzzle,pull(1,[0.2,0.1]),tap(0,0))),[0,0,0])
})

test('끌기는 조각 그림에서 가장 가까운 자리 하나로 판정한다', () => {
  const puzzle = board(area(4,1),[piece('bar2'),piece('bar2')])
  const placed = play(puzzle,pull(0,[1.6,-0.4]))
  assert.deepEqual(placed.events,[{ type:'lifted', piece:0 },{ type:'placed', piece:0, turn:0, at:[2,0] }])
  assert.equal(placed.state.held,null)
  assert.deepEqual(play(puzzle,pull(0,[1.4,0.4])).state.pieces[0].at,[1,0])
  // 한가운데면 누름과 같이 위쪽, 그다음 왼쪽이다
  const wide = board(area(3,3),[piece('square')])
  assert.deepEqual(play(wide,pull(0,[0.5,0.5])).state.pieces[0].at,[0,0])
  assert.deepEqual(play(wide,pull(0,[0.504,0.8])).state.pieces[0].at,[0,1])
  // 옆에 맞는 자리가 있어도 찾아가지 않고 그 자리에서 거절한다
  const rejected = play(puzzle,pull(0,[-0.8,0]))
  assert.deepEqual(rejected.events[1],{ type:'rejected', piece:0, turn:0, at:[-1,0], bad:[[-1,0]] })
  assert.equal(rejected.state.held,0)
  assert.deepEqual(counts(rejected),[0,1,0])
  // 이미 든 조각을 끌면 다시 들지 않고, 완성도 한 번 알린다
  assert.deepEqual(types(play(puzzle,tray(0),pull(0,[0,0]))),['placed'])
  assert.deepEqual(types(play(puzzle,pull(0,[0,0]),pull(1,[2,0]))),['lifted','placed','completed'])
  // 다른 조각을 들고 있었으면 내려놓는다
  const other = play(puzzle,tray(0),pull(1,[0,0]))
  assert.deepEqual(types(other),['lowered','lifted','placed'])
  assert.equal(other.state.held,null)
})

test('윤곽 밖에서 놓으면 조각함에 든 상태로 남고 거절로 세지 않는다', () => {
  const puzzle = board(area(3,1),[piece('bar2'),piece('one')])
  const fromTray = play(puzzle,pull(0,[0,1]))
  assert.deepEqual(types(fromTray),['lifted'])
  assert.equal(fromTray.state.held,0)
  assert.deepEqual(counts(fromTray),[0,0,0])
  const fromBoard = play(puzzle,tray(0),tap(0,0),pull(0,[7,7]))
  assert.deepEqual(types(fromBoard),['repicked'])
  assert.equal(fromBoard.state.held,0)
  assert.equal(fromBoard.state.pieces[0].at,null)
  assert.deepEqual(counts(fromBoard),[0,0,1])
  // 들고 있던 조각을 밖에 놓으면 달라지는 것이 없다
  const { state } = play(puzzle,tray(0))
  unchanged(puzzle,state,drag(puzzle,state,0,[7,7]))
})

test('놓인 조각을 끌어 옮기면 다시 집기 1, 맞지 않으면 거절도 1이다', () => {
  const puzzle = board(area(4,1),[piece('bar2'),piece('one')])
  const moved = play(puzzle,tray(0),tap(0,0),pull(0,[1,0]))
  assert.deepEqual(types(moved),['repicked','placed'])
  assert.deepEqual(moved.state.pieces[0].at,[1,0])
  assert.deepEqual(counts(moved),[0,0,1])
  const rejected = play(puzzle,tray(0),tap(0,0),pull(0,[3,0]))
  assert.deepEqual(rejected.events,[
    { type:'repicked', piece:0, at:[0,0], counted:true },
    { type:'rejected', piece:0, turn:0, at:[3,0], bad:[[4,0]] }
  ])
  assert.equal(rejected.state.held,0)
  assert.equal(rejected.state.pieces[0].at,null)
  assert.deepEqual(counts(rejected),[0,1,1])
  // 다른 조각이나 고정 조각 위도 윤곽 안이므로 거절이다
  assert.deepEqual(types(play(table,pull(0,[0,0]))),['lifted','rejected'])
})

test('같은 자리에 도로 놓거나 접촉이 끊기면 끌기 전 그대로다', () => {
  const puzzle = board(area(4,1),[piece('bar2'),piece('one')])
  const { state } = play(puzzle,tray(0),tap(0,0),tray(1))
  unchanged(puzzle,state,drag(puzzle,state,0,[0.3,-0.3]))
  for (const i of [0,1]) unchanged(puzzle,state,drag(puzzle,state,i,null))
  assert.equal(state.held,1)
})

test('뒤 작업이 더한 필드를 지우지 않는다', () => {
  const puzzle = board(area(3,1),[piece('bar2'),piece('one')])
  const start = createState(puzzle)
  let state = freeze({ ...start, misses:{ bar2:1 }, pieces:start.pieces.map(item => ({ ...item, tag:'x' })) })
  for (const step of [tray(0),turn,tap(1,0),turn,tap(0,0),pull(0,[1,0]),pull(0,[9,9]),tray(0)]) state = freeze(step(puzzle,state).state)
  assert.deepEqual(state.misses,{ bar2:1 })
  assert.ok(state.pieces.every(item => item.tag === 'x'))
  assert.deepEqual([state.turns,state.rejects,state.repicks],[2,1,2])
})
