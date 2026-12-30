// 변형 생성과 배치 동일성 검사(명세 3·5장). 판은 모두 합성이다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { SHAPES } from '../app/js/content/pieces.js'
import { cellKey, cellsAt, shapeCells } from '../app/js/core/grid.js'
import { solutions, traitsOf } from '../app/js/core/solve.js'
import { boardOf, duplicates, layoutKey, makeVariant, variantReport, VARIANTS } from '../app/js/core/variants.js'
import { area, board, piece } from './support.js'

const keys = cells => cells.map(cellKey).sort().join(' ')
const placed = ({ shape, turn, at }) => keys(cellsAt(shape,turn,at))
// ㄴ 모양 윤곽(가로 3, 세로 2에서 오른쪽 위 두 칸이 빠짐)에 고정 조각, 처음 놓인 조각, 조각함 조각이 하나씩 있다.
const base = board([[0,0],[0,1],[1,1],[2,1]],[piece('bar2',1),piece('one',0,[2,1])],{
  id:'b2-s1', rev:1, step:'b2', kind:'solo', fixed:[piece('one',0,[0,0])]
})

test('변형 번호는 돌린 횟수에 뒤집었으면 4를 더한 값이다', () => {
  assert.deepEqual(VARIANTS,[0,1,2,3,4,5,6,7])
  const outline = variant => keys(makeVariant(base,variant).cells)
  assert.equal(outline(0),'0,0 0,1 1,1 2,1')
  // 시계 방향으로 한 번: 위에 있던 칸이 오른쪽으로 간다.
  assert.equal(outline(1),'0,0 0,1 0,2 1,0')
  assert.equal(outline(2),'0,0 1,0 2,0 2,1')
  assert.equal(outline(3),'0,2 1,0 1,1 1,2')
  // 좌우로 뒤집기만 한 것.
  assert.equal(outline(4),'0,1 1,1 2,0 2,1')
  // 뒤집은 다음 돌린다.
  assert.equal(outline(5),'0,0 0,1 0,2 1,2')
  assert.equal(outline(6),'0,0 0,1 1,0 2,0')
  assert.equal(outline(7),'0,0 1,0 1,1 1,2')
  for (const variant of [-1,8,1.5,'1',undefined]) assert.equal(makeVariant(base,variant),null)
})

test('고정 조각, 처음 놓인 조각, 조각함 조각의 처음 방향이 함께 움직인다', () => {
  const turned = makeVariant(base,1)
  assert.deepEqual(turned.fixed,[{ shape:'one', turn:0, at:[1,0] }])
  assert.deepEqual(turned.pieces,[{ shape:'bar2', turn:0 },{ shape:'one', turn:0, at:[0,2] }])
  const flipped = makeVariant(base,4)
  assert.deepEqual(flipped.fixed,[{ shape:'one', turn:0, at:[2,0] }])
  assert.deepEqual(flipped.pieces,[{ shape:'bar2', turn:1 },{ shape:'one', turn:0, at:[0,1] }])
  // 판의 다른 필드와 조각의 차례는 그대로다.
  assert.deepEqual([turned.id,turned.rev,turned.step,turned.kind,turned.rotate,turned.lines,turned.variant],['b2-s1',1,'b2','solo','tap','solid',1])
  // 두 칸짜리 고정 조각과 꺾인 조각함 조각
  const bent = board(area(3,2),[piece('corner',2)],{ fixed:[piece('corner',0,[0,0])] })
  for (const variant of VARIANTS) {
    const made = makeVariant(bent,variant)
    assert.equal(solutions(made).length,1,String(variant))
    assert.equal(traitsOf(made).unturned,true,String(variant))
  }
  assert.deepEqual(makeVariant(bent,1).fixed,[{ shape:'corner', turn:1, at:[0,0] }])
  assert.deepEqual(makeVariant(bent,1).pieces,[{ shape:'corner', turn:3 }])
  // 꺾인 세 칸 조각은 뒤집은 모양이 돌린 모양과 같다.
  assert.deepEqual(makeVariant(bent,4).fixed,[{ shape:'corner', turn:3, at:[1,0] }])
  assert.deepEqual(makeVariant(bent,4).pieces,[{ shape:'corner', turn:1 }])
})

test('변형한 판은 원판을 바꾸지 않고 0에서 시작하며 폭과 높이가 맞바뀐다', () => {
  const before = JSON.stringify(base)
  for (const variant of VARIANTS) {
    const made = makeVariant(base,variant)
    const size = [0,1].map(axis => Math.max(...made.cells.map(cell => cell[axis])) + 1)
    assert.deepEqual([0,1].map(axis => Math.min(...made.cells.map(cell => cell[axis]))),[0,0])
    assert.deepEqual(size,variant % 2 ? [2,3] : [3,2])
    assert.equal(made.cells.length,4)
    // 놓여 있는 조각은 윤곽 안에 있고 서로 겹치지 않는다.
    const filled = [...made.fixed,...made.pieces.filter(item => item.at)].flatMap(item => cellsAt(item.shape,item.turn,item.at))
    assert.equal(new Set(filled.map(cellKey)).size,2)
    assert.ok(filled.every(cell => made.cells.some(other => cellKey(other) === cellKey(cell))))
  }
  assert.equal(JSON.stringify(base),before)
})

test('네 번 돌리거나 두 번 뒤집으면 같은 배치로 돌아온다', () => {
  const again = (puzzle,...variants) => variants.reduce((made,variant) => makeVariant(made,variant),puzzle)
  const same = (a,b) => assert.deepEqual([keys(a.cells),a.fixed,a.pieces],[keys(b.cells),b.fixed,b.pieces])
  same(again(base,1,1,1,1),makeVariant(base,0))
  same(again(base,4,4),makeVariant(base,0))
  same(again(base,1,1),makeVariant(base,2))
  same(again(base,4,1),makeVariant(base,5))
  // 뒤집고 돌린 것은 거꾸로 돌리고 뒤집은 것과 같다.
  same(again(base,3,4),makeVariant(base,5))
  // 변형 0은 방향만 가장 작은 값으로 고친다.
  assert.deepEqual(makeVariant(board(area(2,1),[piece('bar2',2),piece('square',3)]),0).pieces,[piece('bar2'),piece('square')])
})

test('뒤집으면 거울상인 조각은 이름이 바뀌고 거울상을 등록하지 않았으면 만들 수 없다', () => {
  // 등록 목록에 거울상 조각이 아직 없어 검사용 목록을 넘긴다.
  const shapes = { ...SHAPES, hookL:[[0,0],[0,1],[0,2],[1,2]], hookJ:[[1,0],[1,1],[1,2],[0,2]] }
  const puzzle = board([[0,0],[0,1],[0,2],[1,2],[2,2]],[piece('hookL',1),piece('one')],{ fixed:[piece('hookL',0,[0,0])] })
  const made = makeVariant(puzzle,4,shapes)
  assert.equal(keys(made.cells),'0,2 1,2 2,0 2,1 2,2')
  assert.deepEqual(made.fixed,[{ shape:'hookJ', turn:0, at:[1,0] }])
  // 시계 방향으로 한 번 돈 조각의 거울상은 거울상 조각이 반시계 방향으로 한 번 돈 것이다.
  assert.deepEqual(made.pieces,[{ shape:'hookJ', turn:3 },{ shape:'one', turn:0 }])
  // 돌리기만 하면 이름이 그대로다.
  assert.deepEqual(makeVariant(puzzle,1,shapes).pieces[0],{ shape:'hookL', turn:2 })
  assert.equal(makeVariant(puzzle,3,shapes).fixed[0].shape,'hookL')
  const { hookJ, ...alone } = shapes
  for (const variant of VARIANTS) assert.equal(makeVariant(puzzle,variant,alone) === null,variant >= 4,String(variant))
})

test('배치는 윤곽, 고정 조각, 조각 구성, 처음 방향으로 가린다', () => {
  const key = (cells,pieces,more) => layoutKey(board(cells,pieces,more))
  const row = area(3,1)
  const same = (a,b) => assert.equal(a,b)
  const differ = (a,b) => assert.notEqual(a,b)
  const basis = key(row,[piece('bar3'),piece('bar2')])
  // 같은 배치: 격자에서 옮긴 윤곽, 칸과 조각을 적은 순서, 겹치는 방향, 칸선, 돌리기 방식, 처음 놓인 자리
  same(key(row.map(([x,y]) => [x + 1,y + 2]),[piece('bar3'),piece('bar2')]),basis)
  same(key([...row].reverse(),[piece('bar2'),piece('bar3')]),basis)
  same(key(row,[piece('bar3',2),piece('bar2',2)]),basis)
  same(key(row,[piece('bar3'),piece('bar2')],{ lines:'none', rotate:'none', id:'a3-s9', rev:3 }),basis)
  same(key(row,[piece('bar3'),piece('bar2',0,[1,0])]),basis)
  same(key(area(2,2),[piece('square',1)]),key(area(2,2),[piece('square')]))
  // 다른 배치: 윤곽, 조각 구성, 처음 방향, 고정 조각
  differ(key(area(1,3),[piece('bar3'),piece('bar2')]),basis)
  differ(key(area(4,1),[piece('bar3'),piece('bar2')]),basis)
  differ(key(row,[piece('bar3'),piece('one')]),basis)
  differ(key(row,[piece('bar3'),piece('bar2'),piece('bar2')]),basis)
  differ(key(row,[piece('bar3',1),piece('bar2')]),basis)
  differ(key(row,[piece('bar3'),piece('bar2',1)]),basis)
  differ(key(row,[piece('bar3'),piece('bar2')],{ fixed:[piece('one',0,[0,0])] }),basis)
  // 고정 조각은 차지한 칸으로 가린다. 옮긴 윤곽에서는 함께 옮겨진다.
  const held = (dx,at,turn = 0) => key(row.map(([x,y]) => [x + dx,y]),[piece('one')],{ fixed:[piece('bar2',turn,at)] })
  same(held(0,[0,0]),held(2,[2,0]))
  same(held(0,[0,0]),held(0,[0,0],2))
  differ(held(0,[0,0]),held(0,[1,0]))
  const two = [piece('one',0,[0,0]),piece('one',0,[1,0])]
  differ(key(row,[piece('one')],{ fixed:two }),held(0,[0,0]))
  same(key(row,[piece('one')],{ fixed:[...two].reverse() }),key(row,[piece('one')],{ fixed:two }))
})

test('같은 배치인 판을 묶어 찾는다', () => {
  const list = [
    board(area(3,1),[piece('bar3'),piece('bar2')]),
    board(area(1,3),[piece('bar3',1),piece('bar2',1)]),
    board(area(3,1),[piece('bar2',2),piece('bar3')]),
    board(area(3,1),[piece('bar3')]),
    board(area(1,3),[piece('bar2',3),piece('bar3',3)])
  ]
  assert.deepEqual(duplicates(list),[[0,2],[1,4]])
  assert.deepEqual(duplicates(list.slice(2,4)),[])
})

test('대칭인 판은 변형끼리 같은 배치가 된다', () => {
  // 막대 판은 눕힌 것과 세운 것 두 배치뿐이다.
  const bars = variantReport(board(area(3,1),[piece('bar3'),piece('bar2')],{ rotate:'none' }))
  assert.deepEqual(bars.map(item => item.twin),[null,null,0,1,0,1,0,1])
  assert.ok(bars.every(item => item.same))
  assert.equal(new Set(bars.map(item => item.key)).size,2)
  assert.equal(bars[1].key,layoutKey(board(area(1,3),[piece('bar3',1),piece('bar2',1)])))
  // 치우친 판은 여덟 변형이 모두 다른 배치다.
  assert.deepEqual(variantReport(base).map(item => item.twin),Array(8).fill(null))
})

test('뒤집어서 돌릴 횟수의 구간이 달라지는 변형을 가려낸다', () => {
  // 한 번 돌려야 맞는 꺾인 조각: 뒤집으면 세 번 돌려야 맞는다.
  const once = board(shapeCells('corner',1),[piece('corner')])
  const report = variantReport(once)
  assert.deepEqual(report.map(item => item.same),[true,true,true,true,false,false,false,false])
  assert.deepEqual(report.map(item => traitsOf(item.board).spins[0]),['1','1','1','1','2-3','2-3','2-3','2-3'])
  // 두 번 돌려야 맞는 판은 뒤집어도 두 번이고, 세 번은 한 번이 되어 구간이 달라진다.
  assert.ok(variantReport(board(shapeCells('corner',2),[piece('corner')])).every(item => item.same))
  assert.deepEqual(variantReport(board(shapeCells('corner',3),[piece('corner')])).map(item => item.same),[true,true,true,true,false,false,false,false])
  // 막대는 뒤집어도 달라지지 않는다.
  assert.ok(variantReport(board(area(1,3),[piece('bar3')])).every(item => item.same))
  for (const item of report) assert.equal(item.key,layoutKey(item.board))
})

test('항목이 가리키는 판을 원판과 변형 번호로 만든다', () => {
  const collection = { puzzles:[board(area(2,1),[piece('bar2')],{ id:'a4-s1' }),base] }
  assert.deepEqual(boardOf(collection,{ id:'b2-s1', variant:5, tray:[1,0] }),makeVariant(base,5))
  assert.equal(boardOf(collection,{ id:'a4-s1', variant:1, tray:[0] }).variant,1)
  assert.equal(boardOf(collection,{ id:'b2-s9', variant:0, tray:[0] }),null)
  assert.equal(boardOf(collection,{ id:'b2-s1', variant:8, tray:[0] }),null)
})
