// 풀이 탐색과 걸음 속성 검사(명세 1·3장). 판은 모두 합성이다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { SHAPES } from '../app/js/content/pieces.js'
import { cellKey, cellsAt, shapeCells } from '../app/js/core/grid.js'
import { createState, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'
import {
  canComplete, deadEnds, facingOf, moves, nextMoves, openState, sameTraits, solutions, spinsTo, traitsOf
} from '../app/js/core/solve.js'
import { area, board, dice, freeze, piece } from './support.js'

const names = Object.keys(SHAPES)
// 풀이가 여럿인 판이 넉넉히 나오도록 작은 조각을 더 자주 뽑는다.
const pool = [...names,'one','one','bar2']
const SMALL = ['one','one','bar2','bar2','corner']
const keys = cells => cells.map(cellKey).sort().join(' ')
// 풀이를 조각의 차례와 방향 값에 기대지 않는 글자로 바꾼다.
const covers = all => all.map(solution => solution.map(seat => keys(seat.cells)).sort().join(' ; ')).sort()
const seats = list => list.map(({ piece, at, spins }) => [piece,spins,at])
const play = (puzzle,...steps) => steps.reduce((state,step) => step(puzzle,state).state,createState(puzzle))
const tray = i => (_,state) => tapTray(state,i)
const tap = (x,y) => (puzzle,state) => tapBoard(puzzle,state,[x + 0.5,y + 0.5])

test('겹치는 방향은 가장 작은 방향 하나로 본다', () => {
  assert.deepEqual([0,1,2,3].map(turn => facingOf('bar3',turn)),[0,1,0,1])
  assert.deepEqual([0,1,2,3].map(turn => facingOf('square',turn)),[0,0,0,0])
  assert.deepEqual([0,1,2,3].map(turn => facingOf('one',turn)),[0,0,0,0])
  assert.deepEqual([0,1,2,3].map(turn => facingOf('corner',turn)),[0,1,2,3])
  // 돌리는 횟수는 겹치는 방향에 닿는 가장 적은 횟수다.
  assert.deepEqual([0,1,2,3].map(from => spinsTo('bar2',from,1)),[1,0,1,0])
  assert.deepEqual([0,1,2,3].map(from => spinsTo('corner',from,1)),[1,0,3,2])
  assert.equal(spinsTo('square',3,0),0)
})

test('풀이가 여럿이면 모두 찾고 모양이 같은 조각을 맞바꾼 것은 한 번만 센다', () => {
  const row = board(area(4,1),[piece('bar2'),piece('bar2'),piece('bar4'),piece('one')])
  assert.deepEqual(covers(solutions(row)),['0,0 1,0 2,0 3,0','0,0 1,0 ; 2,0 3,0'])
  // 네모 두 칸 막대 둘: 눕힌 풀이와 세운 풀이 둘뿐이다. 방향 0과 2, 조각 0과 1을 따로 세지 않는다.
  const block = board(area(2,2),[piece('bar2'),piece('bar2',2)])
  assert.deepEqual(solutions(block).map(solution => solution.map(seat => [seat.shape,seat.turn,seat.at])),[
    [['bar2',0,[0,0]],['bar2',0,[0,1]]],
    [['bar2',1,[0,0]],['bar2',1,[1,0]]]
  ])
  assert.deepEqual(solutions(block)[0][1].cells,[[0,1],[1,1]])
})

test('남는 조각이 있어도 풀이이고 모자라면 풀이가 없다', () => {
  assert.equal(solutions(board(area(2,1),[piece('bar2'),piece('one'),piece('bar3')])).length,1)
  const short = board(area(3,1),[piece('bar2')])
  assert.deepEqual(solutions(short),[])
  assert.equal(canComplete(short),false)
  assert.deepEqual(nextMoves(short),[])
  assert.equal(deadEnds(short).length,2)
})

test('돌리기가 없는 판에서는 지금 방향만 쓴다', () => {
  const column = [[0,0],[0,1],[0,2]]
  const lying = [piece('bar3')]
  assert.equal(canComplete(board(column,lying,{ rotate:'none' })),false)
  assert.deepEqual(moves(board(column,lying,{ rotate:'none' })),[])
  assert.deepEqual(seats(nextMoves(board(column,lying))),[[0,1,[0,0]]])
  assert.equal(nextMoves(board(column,lying))[0].turn,1)
  // 방향이 다른 같은 모양은 돌릴 수 없으면 다른 종류다.
  const block = board(area(2,2),[piece('bar2'),piece('bar2',1)],{ rotate:'none' })
  assert.deepEqual(solutions(block),[])
  assert.equal(solutions({ ...block, rotate:'tap' }).length,2)
  const both = board(area(2,2),[piece('bar2'),piece('bar2',1),piece('bar2',2)],{ rotate:'none' })
  assert.deepEqual(covers(solutions(both)),['0,0 1,0 ; 0,1 1,1'])
  assert.deepEqual(seats(nextMoves(both)),[[0,0,[0,0]],[0,0,[0,1]],[2,0,[0,0]],[2,0,[0,1]]])
  assert.deepEqual(seats(deadEnds(both)),[[1,0,[0,0]],[1,0,[1,0]]])
})

test('놓인 조각은 그대로 두고 조각함과 든 조각으로만 잇는다', () => {
  const puzzle = board(area(3,1),[piece('bar3'),piece('bar2'),piece('one')],{ rotate:'none' })
  const start = createState(puzzle)
  assert.equal(solutions(puzzle,start).length,3)
  assert.deepEqual(seats(nextMoves(puzzle,start)),[[0,0,[0,0]],[1,0,[0,0]],[1,0,[1,0]],[2,0,[0,0]],[2,0,[2,0]]])
  assert.deepEqual(seats(deadEnds(puzzle,start)),[[2,0,[1,0]]])
  // 한 칸을 가운데에 놓으면 막힌다. 다시 집으면 풀린다.
  const stuck = play(puzzle,tray(2),tap(1,0))
  assert.equal(canComplete(puzzle,stuck),false)
  assert.deepEqual(solutions(puzzle,stuck),[])
  assert.deepEqual(nextMoves(puzzle,stuck),[])
  assert.equal(canComplete(puzzle,play(puzzle,tray(2),tap(1,0),tap(1,0))),true)
  // 두 칸을 놓고 한 칸을 든 상태: 든 조각으로 잇는다.
  const holding = play(puzzle,tray(1),tap(0,0),tray(2))
  assert.equal(holding.held,2)
  assert.deepEqual(seats(nextMoves(puzzle,holding)),[[2,0,[2,0]]])
  assert.deepEqual(covers(solutions(puzzle,holding)),['2,0'])
  // 완성한 뒤에는 빈 풀이 하나이고 다음 수가 없다.
  const done = play(puzzle,tray(0),tap(0,0))
  assert.ok(done.done)
  assert.deepEqual(solutions(puzzle,done),[[]])
  assert.equal(canComplete(puzzle,done),true)
  assert.deepEqual(nextMoves(puzzle,done),[])
})

test('고정 조각과 처음 놓인 조각의 칸은 채워진 것으로 본다', () => {
  const puzzle = board(area(3,2),[piece('corner',2),piece('one',0,[1,0])],{ fixed:[piece('corner',0,[0,0])] })
  const start = createState(puzzle)
  assert.equal(canComplete(puzzle,start),false)
  assert.deepEqual(covers(solutions(puzzle)),['1,0 2,0 2,1'])
  assert.deepEqual(seats(nextMoves(puzzle)),[[0,0,[1,0]]])
  // 상태를 주지 않으면 처음 놓인 조각도 조각함에 있다고 본다.
  assert.deepEqual(openState(puzzle).pieces,[{ turn:2, at:null },{ turn:0, at:null }])
})

test('다음 수는 조각, 덜 돌리는 방향, 위쪽, 왼쪽 순이고 돌릴 횟수와 돌린 뒤의 방향을 알려 준다', () => {
  const block = board(area(2,2),[piece('bar2',3),piece('bar2')])
  assert.deepEqual(seats(nextMoves(block)),[
    [0,0,[0,0]],[0,0,[1,0]],[0,1,[0,0]],[0,1,[0,1]],
    [1,0,[0,0]],[1,0,[0,1]],[1,1,[0,0]],[1,1,[1,0]]
  ])
  assert.deepEqual(nextMoves(block).map(move => move.turn),[3,3,0,0,0,0,1,1])
  for (const move of nextMoves(block)) assert.equal(keys(move.cells),keys(cellsAt('bar2',move.turn,move.at)))
  // 돌린 뒤의 상태에서 다시 물으면 지금 방향에서 센다.
  const turned = play(block,tray(1),tapTurn)
  assert.deepEqual(seats(nextMoves(block,turned)).slice(4),[[1,0,[0,0]],[1,0,[1,0]],[1,1,[0,0]],[1,1,[0,1]]])
  // 윤곽의 칸을 적은 순서와 상관없이 위쪽, 그다음 왼쪽이다.
  const mixed = board([[1,1],[0,1],[1,0],[0,0]],[piece('one')])
  assert.deepEqual(seats(moves(mixed)),[[0,0,[0,0]],[0,0,[1,0]],[0,0,[0,1]],[0,0,[1,1]]])
  // 꺾인 조각은 세 번까지 돌린다.
  const bent = board(shapeCells('corner',3),[piece('corner')])
  assert.deepEqual(seats(nextMoves(bent)),[[0,3,[0,0]]])
})

// 따로 짠 전수 탐색. 조각을 차례대로 쓰지 않거나 모든 방향, 모든 자리에 놓아 보고 끝에서 다 덮였는지만 본다.
function brute(puzzle,state) {
  const inside = new Set(puzzle.cells.map(cellKey))
  const filled = new Set()
  puzzle.fixed.forEach(({ shape, turn, at }) => cellsAt(shape,turn,at).forEach(cell => filled.add(cellKey(cell))))
  state.pieces.forEach(({ turn, at },i) => at && cellsAt(puzzle.pieces[i].shape,turn,at).forEach(cell => filled.add(cellKey(cell))))
  const loose = state.pieces.flatMap(({ at },i) => at ? [] : [i])
  const found = new Set()
  const go = (n,taken,placed) => {
    if (n === loose.length) {
      if (taken.size === inside.size) found.add([...placed].sort().join(' ; '))
      return
    }
    go(n + 1,taken,placed)
    const { shape } = puzzle.pieces[loose[n]]
    const turns = puzzle.rotate === 'none' ? [state.pieces[loose[n]].turn] : [0,1,2,3]
    for (const turn of turns) for (let x = -1; x <= 4; x++) for (let y = -1; y <= 4; y++) {
      const cells = cellsAt(shape,turn,[x,y]).map(cellKey)
      if (cells.every(cell => inside.has(cell) && !taken.has(cell)))
        go(n + 1,new Set([...taken,...cells]),[...placed,[...cells].sort().join(' ')])
    }
  }
  go(0,filled,[])
  return [...found].sort()
}

// 지금 놓을 수 있는 수를 따로 세고, 놓은 뒤 전수 탐색으로 완성할 수 있는지 가른다.
function bruteMoves(puzzle,state) {
  const free = new Set(puzzle.cells.map(cellKey))
  puzzle.fixed.forEach(({ shape, turn, at }) => cellsAt(shape,turn,at).forEach(cell => free.delete(cellKey(cell))))
  state.pieces.forEach(({ turn, at },i) => at && cellsAt(puzzle.pieces[i].shape,turn,at).forEach(cell => free.delete(cellKey(cell))))
  const leads = new Set(), blocks = new Set()
  state.pieces.forEach(({ turn, at },i) => {
    if (at) return
    const { shape } = puzzle.pieces[i]
    for (const spins of puzzle.rotate === 'none' ? [0] : [0,1,2,3]) for (let x = -1; x <= 4; x++) for (let y = -1; y <= 4; y++) {
      const cells = cellsAt(shape,(turn + spins) % 4,[x,y])
      if (!cells.every(cell => free.has(cellKey(cell)))) continue
      const after = { pieces:state.pieces.map((item,j) => j === i ? { turn:(turn + spins) % 4, at:[x,y] } : item) }
      ;(brute(puzzle,after).length ? leads : blocks).add(`${i}: ${keys(cells)}`)
    }
  })
  return { leads:[...leads].sort(), blocks:[...blocks].sort() }
}
const moveKeys = list => [...new Set(list.map(move => `${move.piece}: ${keys(move.cells)}`))].sort()

// 조각을 겹치지 않게 놓아 윤곽을 만들면 풀이가 있는 판이 되고, 칸을 아무렇게나 고르면 대개 풀이가 없는 판이 된다.
function randomCase(roll) {
  const rotate = roll.pick(3) ? 'tap' : 'none'
  const taken = new Set()
  const pieces = [], cells = []
  const put = (shape,turn) => {
    const at = [roll.pick(4),roll.pick(4)]
    const own = cellsAt(shape,turn,at)
    if (!own.every(([x,y]) => x < 4 && y < 4 && !taken.has(cellKey([x,y])))) return null
    own.forEach(cell => taken.add(cellKey(cell)))
    cells.push(...own)
    return at
  }
  const fixed = []
  if (roll.pick(2)) for (let i = 0; i < 6 && pieces.length < 3; i++) {
    const shape = pool[roll.pick(pool.length)], turn = roll.pick(4)
    const at = put(shape,turn)
    if (!at) continue
    if (!fixed.length && !roll.pick(4)) fixed.push({ shape, turn, at })
    // 돌릴 수 있는 판은 처음 방향을 흩어 놓고, 돌릴 수 없는 판도 가끔 어긋난 방향으로 둔다.
    else pieces.push({ shape, turn:rotate === 'tap' || !roll.pick(4) ? roll.pick(4) : turn })
  }
  else for (const cell of area(1 + roll.pick(4),1 + roll.pick(4))) if (roll.pick(6)) cells.push(cell)
  if (!cells.length) cells.push([0,0])
  for (let extra = roll.pick(3) + (pieces.length ? 0 : 1); extra > 0 && pieces.length < 4; extra--)
    pieces.push({ shape:pool[roll.pick(pool.length)], turn:roll.pick(4) })
  // 셋에 한 번은 작은 네모에 작은 조각을 여럿 주어 풀이가 여럿인 판을 만든다.
  if (!roll.pick(3)) {
    cells.splice(0,cells.length,...area(2 + roll.pick(2),1 + roll.pick(2)))
    fixed.length = 0
    pieces.splice(0,pieces.length,...Array.from({ length:3 + roll.pick(3) },() => ({ shape:SMALL[roll.pick(SMALL.length)], turn:roll.pick(4) })))
  }
  const puzzle = board(cells,pieces,{ fixed, rotate })
  // 조각 몇 개를 아무 자리에나 놓은 상태도 본다.
  const state = openState(puzzle)
  for (let i = roll.pick(3); i > 0; i--) {
    const open = moves(puzzle,state)
    if (!open.length) break
    const { piece:chosen, turn, at } = open[roll.pick(open.length)]
    state.pieces[chosen] = { turn, at }
  }
  return { puzzle, state:freeze(state) }
}

test('풀이, 다음 수, 막다른 수가 전수 탐색과 같다', () => {
  const roll = dice(20261230)
  let solvable = 0, stuck = 0, many = 0, partial = 0
  for (let round = 0; round < 400; round++) {
    const { puzzle, state } = randomCase(roll)
    const note = JSON.stringify({ puzzle, state })
    const expected = brute(puzzle,state)
    const all = solutions(puzzle,state)
    assert.deepEqual(covers(all),expected,note)
    assert.equal(new Set(covers(all)).size,all.length,note)
    assert.equal(canComplete(puzzle,state),expected.length > 0,note)
    const { leads, blocks } = bruteMoves(puzzle,state)
    assert.deepEqual(moveKeys(nextMoves(puzzle,state)),leads,note)
    assert.deepEqual(moveKeys(deadEnds(puzzle,state)),blocks,note)
    for (const move of moves(puzzle,state)) {
      const { shape } = puzzle.pieces[move.piece]
      assert.equal(move.turn,(state.pieces[move.piece].turn + move.spins) % 4,note)
      assert.equal(keys(move.cells),keys(cellsAt(shape,move.turn,move.at)),note)
      assert.equal(move.spins,spinsTo(shape,state.pieces[move.piece].turn,facingOf(shape,move.turn)),note)
    }
    solvable += expected.length > 0
    stuck += expected.length === 0
    many += expected.length > 1
    partial += state.pieces.some(item => item.at)
  }
  // 견준 판이 한쪽으로 쏠리지 않았는지 본다.
  for (const seen of [solvable,stuck,many,partial]) assert.ok(seen >= 40,`${[solvable,stuck,many,partial]}`)
})

test('가장 큰 판에서도 바로 답한다', () => {
  const full = board(area(4,4),Array.from({ length:8 },() => piece('bar2')))
  const started = performance.now()
  // 4x4를 두 칸 막대로 덮는 방법은 36가지다.
  assert.equal(solutions(full).length,36)
  assert.equal(nextMoves(full).length,8 * 24)
  assert.equal(canComplete(full),true)
  const mixed = board(area(4,4),[...Array.from({ length:8 },() => piece('bar2')),...Array.from({ length:4 },() => piece('one'))])
  assert.equal(solutions(mixed).length,2738)
  assert.ok(performance.now() - started < 1000)
})

test('걸음 속성: 놓을 조각 수, 고정 조각, 칸선, 크기', () => {
  const row = board(area(4,1),[piece('bar4'),piece('bar2'),piece('bar2')])
  assert.deepEqual(traitsOf(row),{ place:1, fixed:false, spins:['0','0','0'], unturned:true, deadEnd:true, lines:'solid', size:[4,1] })
  assert.equal(traitsOf(board(area(4,1),[piece('bar2'),piece('bar2')])).place,2)
  assert.equal(traitsOf(board(area(3,1),[piece('bar2')])).place,null)
  // 가로 판과 세로 판은 크기가 같다.
  assert.deepEqual(traitsOf(board(area(2,4),[piece('square'),piece('square')])).size,[4,2])
  assert.deepEqual(traitsOf(board(area(4,2),[piece('square'),piece('square')])).size,[4,2])
  assert.deepEqual(traitsOf(board([[2,1],[3,1],[2,2],[3,2],[2,3],[3,3]],[piece('square'),piece('bar2')])).size,[3,2])
  const held = board(area(3,2),[piece('corner',2)],{ fixed:[piece('corner',0,[0,0])], lines:'faint' })
  assert.deepEqual(traitsOf(held),{ place:1, fixed:true, spins:['0'], unturned:true, deadEnd:false, lines:'faint', size:[3,2] })
})

test('걸음 속성: 조각마다 필요한 돌리기의 구간과 돌리지 않는 풀이', () => {
  const bands = [0,1,2,3].map(turn => traitsOf(board(shapeCells('corner',turn),[piece('corner')])))
  assert.deepEqual(bands.map(traits => traits.spins[0]),['0','1','2-3','2-3'])
  assert.deepEqual(bands.map(traits => traits.unturned),[true,false,false,false])
  // 어느 풀이에도 들지 않는 조각은 null이다.
  assert.deepEqual(traitsOf(board(area(3,1),[piece('bar3',1),piece('bar4'),piece('square')])).spins,['1',null,null])
  // 모양이 같은 두 조각은 덜 돌리는 쪽으로 맡긴다. 한 조각은 꼭 돌려야 하므로 돌리지 않는 풀이는 없다.
  const pair = traitsOf(board(area(4,1),[piece('bar2'),piece('bar2',1)]))
  assert.deepEqual([pair.spins,pair.unturned],[['0','1'],false])
  // 돌려야 들어가는 조각이 있어도 다른 조각으로 돌리지 않고 풀리면 unturned다. 검사기가 이런 판을 거른다.
  const skip = traitsOf(board(area(4,1),[piece('bar4',1),piece('bar2'),piece('bar2')]))
  assert.deepEqual([skip.spins,skip.unturned],[['1','0','0'],true])
  // 돌리기가 없는 판에서는 방향이 어긋난 조각이 풀이에 들지 않는다.
  const fixedTurn = traitsOf(board(area(3,1),[piece('bar3',1),piece('bar3')],{ rotate:'none' }))
  assert.deepEqual([fixedTurn.spins,fixedTurn.unturned],[[null,'0'],true])
})

test('걸음 속성: 막다른 첫 수는 처음 놓인 조각도 조각함에 있다고 보고 잰다', () => {
  const dead = puzzle => traitsOf(puzzle).deadEnd
  assert.equal(dead(board(area(2,1),[piece('one'),piece('one')])),false)
  assert.equal(dead(board(area(3,1),[piece('one'),piece('bar2')])),true)
  assert.equal(dead(board(area(4,1),[piece('bar2'),piece('bar2')])),true)
  // 들어가지 않는 보기는 막다른 수가 아니다.
  assert.equal(dead(board(area(2,1),[piece('bar2'),piece('bar3')],{ rotate:'none' })),false)
  assert.equal(dead(board(area(3,1),[piece('bar3'),piece('bar2')],{ rotate:'none' })),true)
  const preset = board(area(3,1),[piece('bar3'),piece('bar2',0,[0,0])],{ rotate:'none' })
  assert.deepEqual(traitsOf(preset),traitsOf({ ...preset, pieces:[piece('bar3'),piece('bar2')] }))
  assert.deepEqual(deadEnds(preset,createState(preset)),[])
})

test('걸음 속성 견주기는 적은 순서와 상관없고 값 하나만 달라도 다르다', () => {
  const traits = traitsOf(board(area(3,1),[piece('bar3',1),piece('one')]))
  const { size, spins, ...rest } = traits
  assert.ok(sameTraits({ spins, size, ...rest },traits))
  for (const change of [{ place:2 },{ fixed:true },{ spins:['1','0'] },{ unturned:true },{ deadEnd:false },{ lines:'none' },{ size:[3,2] }])
    assert.ok(!sameTraits({ ...traits, ...change },traits),JSON.stringify(change))
  assert.ok(!sameTraits(undefined,traits))
})
