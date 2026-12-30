// 판 자료 검사기의 검사(명세 2·3·5·6장, A2의 목록 조건 예). 검사기가 통과시킬 것과 걸러 낼 것을 합성 판으로 확인한다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BOARD_MAX, LAYOUT_TARGET, LAYOUT_TARGET_DEFAULT } from '../app/js/core/config.js'
import { shapeCells } from '../app/js/core/grid.js'
import {
  checkCollection, checkPuzzle, deadEndProblems, rankProblems, seatProblems, turnProblems
} from '../app/js/core/check.js'
import { snap } from '../app/js/core/rules.js'
import { traitsOf } from '../app/js/core/solve.js'
import { layoutKey, makeVariant, variantReport } from '../app/js/core/variants.js'
import { area, BAR, piece } from './support.js'

const NO_TURN = ['a1','a2','a3']
const LETTER = { demo:'d', guided:'g', solo:'s' }
const codes = problems => [...new Set(problems.map(problem => problem.code))].sort()

// 판 하나. 걸음 속성은 계산한 값을 적어 두고, 속성 검사는 손으로 적은 값으로 따로 본다.
function make(id,cells,pieces,more = {}) {
  const [step,tail] = id.split('-')
  const kind = Object.keys(LETTER).find(name => LETTER[name] === tail[0])
  const puzzle = { id, rev:1, step, kind, cells, fixed:[], pieces, lines:'solid', rotate:NO_TURN.includes(step) ? 'none' : 'tap', ...more }
  return { ...puzzle, traits:more.traits ?? traitsOf(puzzle) }
}

// 눕힌 판 [칸, 조각]. 맞는 조각을 늘 첫 조각으로 적는다. 세운 판은 변형 1로 만든다.
const bars = (gap,...lengths) => [area(gap,1),lengths.map(length => piece(BAR[length]))]
const withSquare = length => [area(length,1),[piece(BAR[length]),piece('square')]]
const inSquare = wrong => [area(2,2),[piece('square'),piece(BAR[wrong])]]
const lying = (length,turn) => [area(length,1),[piece(BAR[length],turn)]]
const preset = ([cells,[first,second]]) => [cells,[first,{ ...second, at:[0,0] }]]
const h = spec => ({ spec, variant:0 })
const v = spec => ({ spec, variant:1 })

// 목록 조건 예의 순서를 그대로 옮긴 합성 목록. seats는 맞는 조각의 조각함 자리다.
const LRRLLRRL = [0,1,1,0,0,1,1,0]
const lists = () => ({
  a1:{
    demo:h(withSquare(2)), guided:h(withSquare(3)), seats:LRRLLRRL,
    solo:[h(inSquare(3)),v(inSquare(3)),h(inSquare(4)),v(inSquare(4)),h(withSquare(4)),v(withSquare(4)),v(withSquare(2)),v(withSquare(3))]
  },
  a2:{
    demo:h(bars(3,3,4)), guided:v(bars(2,2,4)), seats:LRRLLRRL,
    solo:[h(bars(1,1,2)),h(bars(2,2,3)),v(bars(1,1,2)),v(bars(2,2,3)),h(bars(1,1,3)),v(bars(3,3,4)),v(bars(1,1,3)),h(bars(2,2,4))]
  },
  // 긴, 짧은, 가운데, 긴, 짧은, 가운데, 긴, 가운데
  a3:{
    demo:h(bars(3,3,2)), guided:h(preset(bars(3,3,1))), seats:[0,1,2,0,1,2,1,0],
    solo:[h(bars(4,4,3)),h(bars(1,1,4)),h(bars(2,2,1,3)),h(bars(4,4,2,3)),h(bars(1,1,2,3)),v(bars(2,2,1,3)),v(bars(4,4,2,3)),h(bars(3,3,1,4))]
  },
  // 돌림, 돌림, 맞음, 돌림, 돌림, 맞음
  a4:{
    demo:h(lying(2,1)), guided:v(lying(3,1)),
    solo:[h(lying(3,1)),v(lying(4,1)),h(lying(4,0)),h(lying(4,1)),v(lying(2,1)),v(lying(3,0))]
  },
  // 막다른 첫 수가 없음, 있음, 있음, 있음, 있음, 있음
  a5:{
    demo:h(bars(3,1,2)), guided:v(bars(2,1,1)),
    solo:[h(bars(2,1,1)),v(bars(3,1,2)),h(bars(4,1,3)),v(bars(4,1,3)),h(bars(4,2,2)),v(bars(4,2,2))]
  }
})

const tasters = () => [
  make('b1-s1',shapeCells('corner',1),[piece('corner')]),
  make('b2-s1',area(3,2),[piece('corner',2)],{ fixed:[piece('corner',0,[0,0])] }),
  make('b3-s1',area(3,2),[piece('corner',0),piece('corner',2)])
]

// 목록을 판 자료 모음으로 만든다. 걸음과 종류와 내용이 같은 판은 원판 하나를 함께 쓴다.
function build(plan = lists(),extra = tasters()) {
  const puzzles = []
  const entry = (step,kind,{ spec:[cells,pieces,more], variant },seat = 0) => {
    const content = JSON.stringify([step,kind,cells,pieces,more])
    let puzzle = puzzles.find(item => item.content === content)
    if (!puzzle) {
      const serial = puzzles.filter(item => item.step === step && item.kind === kind).length + 1
      puzzle = { ...make(`${step}-${LETTER[kind]}${serial}`,cells,pieces,more), content }
      puzzles.push(puzzle)
    }
    const tray = pieces.map((_,i) => i).slice(1)
    tray.splice(seat,0,0)
    return { id:puzzle.id, variant, tray }
  }
  const steps = Object.entries(plan).map(([step,{ demo, guided, solo, seats = [] }]) => ({
    step,
    demo:entry(step,'demo',demo),
    guided:entry(step,'guided',guided),
    solo:solo.map((item,i) => entry(step,'solo',item,seats[i]))
  }))
  return {
    puzzles:[...puzzles.map(({ content, ...puzzle }) => puzzle),...extra],
    steps,
    tasters:extra.map(({ id }) => ({ id, variant:0, tray:extra.find(item => item.id === id).pieces.map((_,i) => i) }))
  }
}
// 목록을 고쳐서 만든 모음과, 만든 모음을 고친 것.
const planned = change => {
  const plan = lists()
  change(plan)
  return build(plan)
}
const altered = change => {
  const collection = structuredClone(build())
  change(collection)
  return collection
}
const found = collection => codes(checkCollection(collection))
const original = (collection,id) => collection.puzzles.find(item => item.id === id)

test('조건을 모두 지킨 합성 모음은 걸리는 것이 없다', () => {
  const collection = build()
  assert.deepEqual(checkCollection(collection,{ steps:['a1','a2','a3','a4','a5'] }),[])
  // 걸음마다 세 종류의 판이 있고 혼자 하는 판이 목표 수만큼이며 변형을 섞어 쓴다.
  assert.deepEqual(collection.steps.map(item => item.solo.length),[8,8,8,6,6])
  assert.deepEqual(LAYOUT_TARGET,{ a1:8, a2:8, a3:8, a4:6, a5:6 })
  assert.equal(LAYOUT_TARGET_DEFAULT,8)
  assert.ok(collection.steps.every(item => item.solo.some(entry => entry.variant) && item.solo.some(entry => !entry.variant)))
  assert.ok(collection.steps.some(item => new Set(item.solo.map(entry => entry.id)).size < item.solo.length))
})

test('걸린 것은 어느 판이 왜 걸렸는지 알 수 있게 돌려준다', () => {
  const collection = altered(({ puzzles }) => { puzzles.find(item => item.id === 'a5-s1').pieces[0].shape = 'bar2' })
  const problems = checkCollection(collection)
  assert.ok(problems.length > 0)
  for (const problem of problems) {
    assert.deepEqual(Object.keys(problem),['where','code','detail'])
    assert.ok(Object.values(problem).every(value => typeof value === 'string' && value.length > 0))
  }
  assert.ok(problems.every(problem => problem.where === 'a5-s1'))
  // 변형, 목록의 자리, 걸음을 가리키는 이름표
  const turned = planned(plan => { plan.a4.solo[2] = v(lying(3,0)) })
  assert.deepEqual(checkCollection(turned).map(problem => [problem.where,problem.code]),[['a4','duplicate-layout'],['a4','below-target']])
  assert.match(checkCollection(turned)[0].detail,/a4 solo\[2\], a4 solo\[5\]/)
  const mirrored = planned(plan => { plan.a4.solo[0].variant = 9 })
  assert.deepEqual(checkCollection(mirrored)[0].where,'a4 solo[0]')
})

// 원판 하나를 고쳐 그 까닭만 걸리는지 본다. 고친 판의 걸음 속성은 다시 계산해 적는다.
const one = (id,change,retrait = true) => {
  const collection = altered(({ puzzles }) => {
    const puzzle = puzzles.find(item => item.id === id)
    change(puzzle)
    if (retrait) try { puzzle.traits = traitsOf(puzzle) } catch { /* 형식이 틀린 판은 그대로 둔다 */ }
  })
  return checkCollection(collection).filter(problem => problem.where.startsWith(id))
}

test('판의 형식이 틀리면 걸린다', () => {
  const broken = [
    puzzle => { puzzle.id = 'a1-x1' },
    puzzle => { puzzle.rev = 0 },
    puzzle => { puzzle.rev = '1' },
    puzzle => { puzzle.kind = 'review' },
    puzzle => { puzzle.cells = [] },
    puzzle => { puzzle.cells.push([0,0]) },
    puzzle => { puzzle.cells[0] = [0,0.5] },
    puzzle => { puzzle.cells[0] = [0] },
    puzzle => { delete puzzle.fixed },
    puzzle => { puzzle.fixed = [{ shape:'one', turn:0 }] },
    puzzle => { puzzle.pieces = [] },
    puzzle => { puzzle.pieces[0].turn = '0' },
    puzzle => { puzzle.pieces[0].at = [0] },
    puzzle => { delete puzzle.pieces[0].shape },
    puzzle => { puzzle.lines = 'bold' },
    puzzle => { puzzle.rotate = 'drag' },
    puzzle => { delete puzzle.traits }
  ]
  for (const change of broken) {
    const puzzle = structuredClone(original(build(),'a1-s1'))
    change(puzzle)
    assert.deepEqual(codes(checkPuzzle(puzzle)),['format'],change.toString())
  }
  for (const value of [null,undefined,[],'a1-s1']) assert.deepEqual(codes(checkPuzzle(value)),['format'])
  // id는 걸음, 종류와 맞아야 한다.
  for (const change of [{ step:'a2' },{ kind:'demo' },{ id:'a1-s01' },{ step:'e1', id:'e1-s1' }])
    assert.deepEqual(codes(checkPuzzle({ ...original(build(),'a1-s1'), ...change })),['format'],JSON.stringify(change))
  assert.deepEqual(checkPuzzle(original(build(),'a1-s1')),[])
})

test('등록하지 않은 조각과 0~3이 아닌 방향은 걸린다', () => {
  assert.deepEqual(codes(one('a1-s1',puzzle => { puzzle.pieces[1].shape = 'hook' },false)),['unknown-shape'])
  assert.deepEqual(codes(one('b2-s1',puzzle => { puzzle.fixed[0].shape = 'toString' },false)),['unknown-shape'])
  assert.deepEqual(codes(one('a4-s1',puzzle => { puzzle.pieces[0].turn = 4 },false)),['bad-turn'])
  assert.deepEqual(codes(one('a4-s1',puzzle => { puzzle.pieces[0].turn = -1 },false)),['bad-turn'])
})

test('폭이나 높이가 4칸을 넘거나 0에서 시작하지 않는 윤곽은 걸린다', () => {
  assert.equal(BOARD_MAX,4)
  const wide = make('b4-s1',area(5,1),[piece('bar4'),piece('one')])
  assert.deepEqual(codes(checkPuzzle(wide)),['size'])
  assert.match(checkPuzzle(wide)[0].detail,/폭/)
  const tall = make('b4-s1',area(1,5),[piece('bar4',1),piece('one')])
  assert.deepEqual(codes(checkPuzzle(tall)),['size'])
  assert.match(checkPuzzle(tall)[0].detail,/높이/)
  assert.deepEqual(checkPuzzle(make('b4-s1',area(4,4),Array.from({ length:4 },() => piece('square')))),[])
  const moved = cells => make('b4-s1',cells,[piece('bar2'),piece('bar2')])
  assert.deepEqual(codes(checkPuzzle(moved([[1,0],[2,0],[3,0],[4,0]]))),['origin'])
  assert.deepEqual(codes(checkPuzzle(moved([[0,1],[1,1],[2,1],[3,1]]))),['origin'])
  assert.deepEqual(codes(checkPuzzle(moved([[-1,0],[0,0],[1,0],[2,0]]))),['origin'])
  assert.deepEqual(checkPuzzle(moved(area(4,1))),[])
})

test('고정 조각과 처음 놓인 조각이 윤곽을 벗어나거나 겹치면 걸린다', () => {
  const fixed = list => make('b2-s1',area(3,2),[piece('corner',2)],{ fixed:list, traits:{} })
  assert.deepEqual(codes(checkPuzzle(fixed([piece('corner',0,[-1,0])]))),['fixed-overlap'])
  assert.deepEqual(codes(checkPuzzle(fixed([piece('one',0,[0,0]),piece('bar2',0,[0,0])]))),['fixed-overlap'])
  const start = (...ats) => make('b3-s1',area(3,2),ats.map(at => piece('corner',0,at)),{ traits:{} })
  assert.deepEqual(codes(checkPuzzle(start([2,0]))),['preset-overlap'])
  assert.deepEqual(codes(checkPuzzle(start([0,0],[0,0]))),['preset-overlap'])
  const both = make('b3-s1',area(3,2),[piece('corner',2,[1,0]),piece('one',0,[1,0])],{ fixed:[piece('corner',0,[0,0])], traits:{} })
  assert.deepEqual(codes(checkPuzzle(both)),['preset-overlap'])
  assert.match(checkPuzzle(both)[0].detail,/조각 1/)
  // 겹치지 않으면 처음 놓인 자리가 풀이와 달라도 된다. 다시 집어 고치는 판이다.
  assert.deepEqual(checkPuzzle(make('b3-s1',area(3,2),[piece('corner',2),piece('corner',0),piece('one',0,[1,0])])),[])
  // 처음 놓인 조각만으로 다 채워진 판은 끝낼 수 없으므로 걸린다. 하나라도 비어 있으면 된다.
  const filled = (...ats) => make('b3-s1',area(3,2),[piece('corner',0,ats[0]),piece('corner',2,ats[1]),piece('one')])
  assert.deepEqual(codes(checkPuzzle(filled([0,0],[1,0]))),['preset-complete'])
  assert.deepEqual(checkPuzzle(filled([0,0])),[])
  assert.deepEqual(codes(checkPuzzle(make('a2-s1',area(2,1),[piece('bar2',0,[0,0]),piece('bar3')]))),['preset-complete'])
})

test('풀이가 없는 판은 걸린다', () => {
  assert.deepEqual(codes(one('a4-s1',puzzle => { puzzle.cells.push([3,0]) },false)),['no-solution'])
  // 돌리기가 없는 판은 지금 방향으로 풀려야 한다.
  assert.deepEqual(codes(one('a2-s1',puzzle => { puzzle.pieces[0].shape = 'bar2' },false)),['no-solution'])
  assert.deepEqual(codes(checkPuzzle(make('a3-s1',area(1,3),[piece('bar3'),piece('bar2')],{ traits:{} }))),['no-solution'])
})

test('칸의 중심을 눌러 만들 수 없는 놓임이 있으면 걸린다', () => {
  // 지금 등록한 조각과 자리 맞춤 규칙으로는 걸리는 판을 만들 수 없어, 자리 맞춤을 바꿔 넣어 검사가 살아 있는지 본다.
  const puzzle = make('b3-s1',area(3,2),[piece('corner',0),piece('corner',2)])
  const calls = []
  const spy = (...args) => (calls.push(args),snap(...args))
  assert.deepEqual(checkPuzzle(puzzle,{ snap:spy }),[])
  // 풀이 둘, 놓임 둘, 다른 조각이 놓였을 때와 아닐 때를 모두 눌러 본다.
  assert.equal(new Set(calls.map(([,state,held]) => JSON.stringify([state.pieces,held]))).size,8)
  assert.ok(calls.every(([,state,held,point]) => state.held === held && point.every(value => value % 1 === 0.5)))
  // 누른 칸과 상관없이 늘 왼쪽 위 자리를 고르는 자리 맞춤
  const corner = (board,state,held,point) => snap(board,state,held,[0.5,0.5])
  assert.deepEqual(checkPuzzle(puzzle,{ snap:corner }).map(problem => problem.code),['untappable'])
  assert.match(checkPuzzle(puzzle,{ snap:corner })[0].detail,/corner \[1,0\]/)
  // 들어가기는 하지만 한 칸 옆에 놓는 자리 맞춤
  const beside = (...args) => ({ ...snap(...args), at:[9,9] })
  assert.deepEqual(codes(checkPuzzle(puzzle,{ snap:beside })),['untappable'])
  // 거절될 자리를 돌려주는 자리 맞춤
  const refused = (...args) => ({ ...snap(...args), bad:[[0,0]] })
  assert.deepEqual(codes(checkPuzzle(puzzle,{ snap:refused })),['untappable'])
  // 다른 조각이 놓인 뒤에만 어긋나는 자리 맞춤
  const late = (board,state,held,point) => state.pieces.some(item => item.at) ? corner(board,state,held,point) : snap(board,state,held,point)
  assert.deepEqual(codes(checkPuzzle(puzzle,{ snap:late })),['untappable'])
  assert.deepEqual(found(build()),[])
  assert.ok(codes(checkCollection(build(),{ snap:corner })).includes('untappable'))
})

test('적어 둔 걸음 속성이 계산한 값과 다르면 걸린다', () => {
  const written = { place:1, fixed:false, spins:['1'], unturned:false, deadEnd:false, lines:'solid', size:[3,1] }
  const puzzle = traits => make('a4-s1',area(3,1),[piece('bar3',1)],{ traits })
  assert.deepEqual(checkPuzzle(puzzle(written)),[])
  assert.deepEqual(checkPuzzle(puzzle({ size:[3,1], lines:'solid', deadEnd:false, unturned:false, spins:['1'], fixed:false, place:1, note:'적은 순서와 다른 필드는 보지 않는다' })),[])
  for (const [name,value] of Object.entries({ place:2, fixed:true, spins:['0'], unturned:true, deadEnd:true, lines:'faint', size:[1,3] })) {
    const problems = checkPuzzle(puzzle({ ...written, [name]:value }))
    assert.deepEqual(codes(problems),['traits'],name)
    assert.ok(problems[0].detail.includes(`${name} ${JSON.stringify(value)} → ${JSON.stringify(written[name])}`),problems[0].detail)
  }
  assert.deepEqual(codes(checkPuzzle(puzzle({ ...written, spins:['2-3'] }))),['traits'])
  const { deadEnd, ...missing } = written
  assert.deepEqual(codes(checkPuzzle(puzzle(missing))),['traits'])
})

test('돌려야 하는 조각이 있는 판에 돌리지 않고 푸는 풀이가 있으면 걸린다', () => {
  const skipped = make('b4-s1',area(4,1),[piece('bar4',1),piece('bar2'),piece('bar2')])
  assert.deepEqual(codes(checkPuzzle(skipped)),['turn-skipped'])
  assert.deepEqual(codes(checkPuzzle(make('b3-s1',area(2,1),[piece('bar2',1),piece('bar2')]))),['turn-skipped'])
  // 돌려야만 풀리거나 돌리지 않아도 모두 맞으면 걸리지 않는다.
  assert.deepEqual(checkPuzzle(make('b4-s1',area(4,1),[piece('bar4',1),piece('bar2'),piece('one')])),[])
  assert.deepEqual(checkPuzzle(make('b4-s1',area(4,1),[piece('bar4'),piece('bar2'),piece('bar2')])),[])
})

test('걸음에 맞지 않는 칸선과 돌리기 방식은 걸린다', () => {
  const at = (step,more) => codes(checkPuzzle(make(`${step}-s1`,area(2,1),[piece('bar2')],more)))
  assert.deepEqual(at('b1',{ lines:'faint' }),['lines'])
  assert.deepEqual(at('c1',{ lines:'solid' }),['lines'])
  assert.deepEqual([at('c1',{ lines:'faint' }),at('c2',{ lines:'dots' }),at('c3',{ lines:'none' }),at('d2',{ lines:'none' })],[[],[],[],[]])
  assert.deepEqual(at('b1',{ rotate:'none' }),['turn-mode'])
  assert.deepEqual(at('a4',{ rotate:'none' }),['turn-mode'])
  for (const step of NO_TURN) assert.ok(at(step,{ rotate:'tap' }).includes('turn-mode'),step)
  // 라 구간의 돌리기 방식은 아직 정하지 않았다.
  assert.deepEqual([at('d4',{ lines:'none', rotate:'none' }),at('d4',{ lines:'none', rotate:'tap' })],[[],[]])
})

test('가 구간의 판이 걸음의 구성과 다르면 걸린다', () => {
  const at = (step,cells,pieces,more) => codes(checkPuzzle(make(`${step}-s1`,cells,pieces,more)))
  const row = (step,gap,...lengths) => at(step,...bars(gap,...lengths))
  // 가 구간 공통: 고정 조각과 꺾인 조각이 없다.
  assert.deepEqual(at('a4',area(3,1),[piece('bar2',1)],{ fixed:[piece('one',0,[0,0])] }),['step-fixed'])
  assert.deepEqual(at('a1',shapeCells('corner',0),[piece('corner'),piece('square')]),['step-bent'])
  // 가1: 조각 둘, 맞는 조각 하나, 모양이 다름, 첫 수가 모두 완성으로 이어짐
  assert.deepEqual(at('a1',...withSquare(3)),[])
  assert.deepEqual(at('a1',area(3,1),[piece('bar3')]),['step-pieces','step-shapes'])
  assert.deepEqual(at('a1',area(3,1),[piece('bar3'),piece('square'),piece('square')]),['step-pieces','step-shapes'])
  assert.deepEqual(row('a1',3,3,4),['step-shapes'])
  assert.deepEqual(at('a1',area(2,2),[piece('square'),piece('square')]),['step-answer','step-shapes'])
  assert.deepEqual(at('a1',area(2,2),[piece('square'),piece('bar2')]),['first-move'])
  assert.deepEqual(at('a1',area(2,2),[piece('square'),piece('one')]),['first-move'])
  // 처음 놓인 조각이 맞는 자리를 막고 있으면 다시 집어야 하므로 가1과 가2의 판이 아니다.
  assert.deepEqual(at('a1',area(2,2),[piece('square'),piece('bar3',0,[0,0])],{ traits:{ ...traitsOf(make('a1-s1',...inSquare(3))) } }),['preset-overlap'])
  assert.deepEqual(at('a1',area(2,2),[piece('square'),piece('one',0,[1,1])]),['first-move'])
  // 가2: 길이만 다른 막대 둘, 맞지 않는 보기는 더 긴 막대
  assert.deepEqual(row('a2',2,2,3),[])
  assert.deepEqual(at('a2',...withSquare(2)),['step-shapes'])
  assert.deepEqual(row('a2',3,3,2),['first-move','step-shapes'])
  assert.deepEqual(row('a2',3,3,3),['step-answer','step-shapes'])
  assert.deepEqual(at('a2',area(2,1),[piece('bar2'),piece('bar3',1)]),['step-shapes'])
  assert.deepEqual(row('a2',2,2,3,4),['step-pieces'])
  assert.deepEqual(row('a2',3,1,2),['first-move','step-answer'])
  // 가3: 길이만 다른 막대 둘이나 셋, 맞는 막대 하나, 맞지 않는 막대 둘이 함께 들어가지 않음
  assert.deepEqual([row('a3',3,3,2),row('a3',3,3,4),row('a3',4,4,2,3),row('a3',2,2,1,3),row('a3',1,1,2,3)],[[],[],[],[],[]])
  assert.deepEqual(row('a3',4,4,1,2),['shorts-fit'])
  assert.deepEqual(row('a3',4,4,1,3),['shorts-fit','step-answer'])
  assert.deepEqual(row('a3',4,4,2,2),['shorts-fit','step-answer','step-shapes'])
  assert.deepEqual(row('a3',3,3),['step-pieces'])
  assert.deepEqual(row('a3',4,4,3,2,1),['shorts-fit','step-answer','step-pieces'])
  assert.deepEqual(at('a3',area(3,1),[piece('bar3'),piece('bar2',1)]),['step-shapes'])
  assert.deepEqual(at('a3',area(2,2),[piece('square'),piece('bar3')]),['step-shapes'])
  // 가4: 두 칸 이상의 막대 하나
  assert.deepEqual([at('a4',...lying(3,1)),at('a4',...lying(3,0))],[[],[]])
  assert.deepEqual(at('a4',area(1,1),[piece('one')]),['step-shapes'])
  assert.deepEqual(at('a4',area(2,2),[piece('square')]),['step-shapes'])
  assert.deepEqual(at('a4',area(3,1),[piece('bar3',1),piece('bar2')]),['step-pieces'])
  // 가5: 막대 둘을 모두 놓아 한 줄을 채움, 처음 방향 그대로 풀림
  assert.deepEqual([row('a5',2,1,1),row('a5',4,2,2),row('a5',4,1,3)],[[],[],[]])
  assert.deepEqual(row('a5',2,2,1),['step-answer'])
  assert.deepEqual(row('a5',4,2,2,1),['step-pieces'])
  assert.deepEqual(row('a5',3,1,1,1),['step-answer','step-pieces'])
  assert.deepEqual(at('a5',area(4,1),[piece('bar2'),piece('bar2',1)]),['step-unturned'])
  assert.deepEqual(at('a5',area(2,2),[piece('bar2'),piece('bar2')]),['step-line'])
  assert.deepEqual(at('a5',area(2,2),[piece('square'),piece('one')]),['step-answer','step-line','step-shapes'])
})

test('목록 조건 예 아홉 줄: 순서만으로', () => {
  const seats = { 왼:0, 오:1 }
  const ranks = { 긴:'longest', 가운데:'middle', 짧은:'shortest' }
  assert.deepEqual(seatProblems([...'왼오오왼왼오오왼'].map(name => seats[name])),[])
  assert.deepEqual(seatProblems([...'왼오왼오왼오왼오'].map(name => seats[name])),['seat-alternate'])
  assert.deepEqual(seatProblems([...'왼왼오오왼왼오오'].map(name => seats[name])),['seat-first-two'])
  assert.deepEqual(rankProblems('긴, 짧은, 가운데, 긴, 짧은, 가운데, 긴, 가운데'.split(', ').map(name => ranks[name])),[])
  assert.deepEqual(rankProblems('긴, 짧은, 가운데, 가운데, 가운데, 가운데, 가운데, 가운데'.split(', ').map(name => ranks[name])),['rank-repeat','rank-missing'])
  const turned = text => text.split(', ').map(name => name === '돌림')
  assert.deepEqual(turnProblems(turned('돌림, 돌림, 맞음, 돌림, 돌림, 맞음')),[])
  assert.deepEqual(turnProblems(turned('돌림, 돌림, 맞음, 돌림, 맞음, 돌림')),['turn-window'])
  const blocked = text => text.split(', ').map(name => name === '있음')
  assert.deepEqual(deadEndProblems(blocked('없음, 있음, 있음, 있음, 있음, 있음')),[])
  assert.deepEqual(deadEndProblems(blocked('있음, 없음, 있음, 있음, 있음, 있음')),['dead-end-first'])
})

test('목록 조건 예 아홉 줄: 합성 판으로 만든 목록으로', () => {
  // 합격하는 네 줄은 기본 합성 모음에 그대로 들어 있다.
  assert.deepEqual(found(build()),[])
  for (const step of ['a1','a2']) {
    assert.deepEqual(found(planned(plan => { plan[step].seats = [0,1,0,1,0,1,0,1] })),['seat-alternate'],step)
    assert.deepEqual(found(planned(plan => { plan[step].seats = [0,0,1,1,0,0,1,1] })),['seat-first-two'],step)
  }
  // 긴, 짧은, 가운데, 가운데, 가운데, 가운데, 가운데, 가운데
  const middles = [h(bars(2,2,1,3)),v(bars(2,2,1,3)),h(bars(2,2,1,4)),v(bars(2,2,1,4)),h(bars(3,3,1,4)),v(bars(3,3,1,4))]
  assert.deepEqual(found(planned(plan => { plan.a3.solo.splice(2,6,...middles) })),['rank-missing','rank-repeat'])
  // 돌림, 돌림, 맞음, 돌림, 맞음, 돌림
  assert.deepEqual(found(planned(plan => { plan.a4.solo.push(plan.a4.solo.splice(4,1)[0]) })),['turn-window'])
  // 막다른 첫 수가 있음, 없음, 있음, 있음, 있음, 있음
  assert.deepEqual(found(planned(plan => { plan.a5.solo.unshift(plan.a5.solo.splice(1,1)[0]) })),['dead-end-first'])
})

test('가1과 가2: 맞는 조각의 자리가 치우치거나 이어지거나 번갈아 나오면 걸린다', () => {
  // 수가 같거나 하나 차이
  assert.deepEqual(seatProblems([0,1,1,0,0,1,0]),[])
  assert.deepEqual(seatProblems([0,1,0,0,1,0]),['seat-balance'])
  assert.deepEqual(seatProblems([1,0,1,1,0,1]),['seat-balance'])
  // 같은 자리 세 판. 목록의 끝과 처음도 이어서 본다.
  assert.deepEqual(seatProblems([0,1,1,1,0,0,1,0]),['seat-run'])
  assert.deepEqual(seatProblems([0,1,1,0,1,1,0,0]),['seat-run'])
  assert.deepEqual(seatProblems([0,1,1,0,1,1,0,0,1]),[])
  // 다섯 판 번갈아. 네 판까지는 된다.
  assert.deepEqual(seatProblems([0,1,0,1,1,0,1,0]),[])
  assert.deepEqual(seatProblems([0,1,0,1,0,0,1,1]),['seat-alternate'])
  assert.deepEqual(seatProblems([1,0,1,1,0,0,1,0]),['seat-alternate'])
  assert.deepEqual(seatProblems([0,0,1,0,1,0,1,1]),['seat-first-two','seat-alternate'])
  // 모음으로도 같은 까닭이 나온다.
  // 여덟 판에서 다섯과 셋으로 치우치면 다른 조건도 함께 어긴다.
  assert.deepEqual(found(planned(plan => { plan.a1.seats = [0,1,0,0,1,0,0,1] })),['seat-alternate','seat-balance'])
  assert.deepEqual(found(planned(plan => { plan.a2.seats = [0,1,1,1,0,0,1,0] })),['seat-run'])
})

test('가2: 틈의 길이가 같은 판이 이어지면 걸린다', () => {
  const swap = (list,a,b) => { [list[a],list[b]] = [list[b],list[a]] }
  assert.deepEqual(found(planned(plan => swap(plan.a2.solo,1,2))),['gap-repeat'])
  // 끝과 처음도 이어서 본다.
  assert.deepEqual(found(planned(plan => swap(plan.a2.solo,0,1))),['gap-repeat'])
})

test('가3: 보기의 구성과 길이 순위의 순서가 다르면 걸린다', () => {
  const [L,M,S] = ['longest','middle','shortest']
  assert.deepEqual(rankProblems([M,S,L,M,S,L,M,L]),['rank-first-two'])
  assert.deepEqual(rankProblems([L,M,S,L,S,M,L,M]),['rank-first-two'])
  assert.deepEqual(rankProblems([L,S,M,L,M,L,M,S]),[])
  assert.deepEqual(rankProblems([L,S,M,L,M,S,M,L]),['rank-repeat'])
  assert.deepEqual(rankProblems([L,S,M,L,M,L,M,L,M]),['rank-missing'])
  assert.deepEqual(rankProblems([L,S,L,S,L,S,L,S]),['rank-missing','rank-shortest'])
  assert.deepEqual(rankProblems([L,S,M,S,L,M,S,M]),['rank-shortest'])
  // 첫 판과 둘째 판의 보기는 둘, 셋째 판부터는 셋이다.
  assert.deepEqual(found(planned(plan => { plan.a3.solo[0] = h(bars(4,4,2,3)); plan.a3.solo[3] = h(bars(4,4,3)) })),['a3-options'])
  assert.deepEqual(found(planned(plan => { plan.a3.solo[1] = h(bars(1,1,2,3)); plan.a3.solo[4] = h(bars(1,1,4)) })),['a3-options'])
  // 시범 판과 함께 하는 판은 맞는 막대와 더 짧은 막대다.
  assert.deepEqual(found(planned(plan => { plan.a3.demo = h(bars(3,3,4)) })),['a3-options'])
  assert.deepEqual(found(planned(plan => { plan.a3.guided = h(bars(2,2,3)) })),['a3-guided-preset','a3-options'])
  // 함께 하는 판은 짧은 막대가 놓인 채 시작한다. 맞는 막대를 놓아 두면 처음부터 완성이라 판에서 걸린다.
  assert.deepEqual(found(planned(plan => { plan.a3.guided = h(bars(3,3,1)) })),['a3-guided-preset'])
  assert.deepEqual(found(planned(plan => { plan.a3.guided = h([area(3,1),[piece('bar3',0,[0,0]),piece('one')]]) })),['preset-complete'])
  // 긴 보기 판은 가2에서 쓰지 않은 배치다.
  assert.deepEqual(found(planned(plan => { plan.a3.solo[1] = h(bars(1,1,2)) })),['a3-used-in-a2'])
  assert.deepEqual(found(planned(plan => { plan.a3.solo[1] = v(bars(2,2,4)) })),['a3-used-in-a2'])
  assert.deepEqual(found(planned(plan => { plan.a3.solo[1] = v(bars(1,1,4)) })),[])
  // 맞는 막대의 조각함 자리가 세 판 이어 같으면 안 된다. 끝과 처음도 이어서 본다.
  assert.deepEqual(found(planned(plan => { plan.a3.seats = [0,1,2,2,2,0,1,0] })),['seat-run'])
  assert.deepEqual(found(planned(plan => { plan.a3.seats = [0,0,2,1,2,0,1,0] })),['seat-run'])
  assert.deepEqual(found(planned(plan => { plan.a3.seats = [0,1,0,1,0,1,0,1] })),[])
})

test('가4: 돌려야 맞는 판과 처음부터 맞는 판의 순서가 다르면 걸린다', () => {
  assert.deepEqual(turnProblems([true,false,true,true,false,true]),['turn-first'])
  assert.deepEqual(turnProblems([false,true,true,false,true,true]),['turn-first'])
  assert.deepEqual(turnProblems([true,true,false,false,true,true]),['turn-window'])
  // 끝과 처음을 이으면 세 판에 맞음이 둘이다.
  assert.deepEqual(turnProblems([true,true,false,true,true,true,false,false]),['turn-window'])
  assert.deepEqual(turnProblems([true,true,true,true,true,true]),['turn-ready-none'])
  assert.deepEqual(turnProblems([true,true,true,false,true,true,false]),[])
  // 시범 판과 함께 하는 판도 돌려야 맞는 판이다.
  assert.deepEqual(found(planned(plan => { plan.a4.demo = h(lying(2,0)) })),['turn-first'])
  assert.deepEqual(found(planned(plan => { plan.a4.guided = h(lying(2,0)) })),['turn-first'])
  assert.deepEqual(found(planned(plan => { plan.a4.solo.unshift(plan.a4.solo.pop()) })),['turn-first'])
})

test('가5: 시범 판과 함께 하는 판의 막대, 첫 판의 막다른 첫 수가 다르면 걸린다', () => {
  assert.deepEqual(deadEndProblems([false,false,true]),[])
  assert.deepEqual(deadEndProblems([true,true,true]),['dead-end-first'])
  assert.deepEqual(found(planned(plan => { [plan.a5.demo,plan.a5.solo[2]] = [plan.a5.solo[2],plan.a5.demo] })),['a5-demo'])
  assert.deepEqual(found(planned(plan => { [plan.a5.guided,plan.a5.solo[4]] = [plan.a5.solo[4],plan.a5.guided] })),['a5-guided'])
})

test('걸음에 세 종류의 판이 모두 있어야 하고 꼭 있어야 할 걸음이 빠지면 걸린다', () => {
  assert.deepEqual(found(altered(({ steps }) => { delete steps[0].demo })),['missing-kind','unused-puzzle'])
  assert.deepEqual(found(altered(({ steps }) => { steps[1].guided = null })),['missing-kind','unused-puzzle'])
  assert.ok(found(altered(({ steps }) => { steps[4].solo = [] })).includes('missing-kind'))
  assert.ok(found(altered(({ steps }) => { delete steps[4].solo })).includes('missing-kind'))
  const short = altered(collection => { collection.steps.pop() })
  assert.deepEqual(codes(checkCollection(short,{ steps:['a1','a5'] })),['missing-step','unused-puzzle'])
  assert.deepEqual(checkCollection(short,{ steps:['a1','a5'] }).find(problem => problem.code === 'missing-step').where,'a5')
  assert.deepEqual(found(altered(({ steps }) => { steps.push(steps[0]) })),['format'])
  for (const broken of [null,[],{},{ puzzles:[], steps:[] },{ puzzles:[], steps:{}, tasters:[] }]) assert.deepEqual(found(broken),['format'])
})

test('목록의 항목이 없는 원판, 다른 걸음이나 종류의 원판, 틀린 변형과 조각함 순서를 가리키면 걸린다', () => {
  const entry = change => found(altered(({ steps }) => change(steps[3].solo[0],steps)))
  assert.deepEqual(entry(item => { item.id = 'a4-s9' }),['below-target','unknown-id','unused-puzzle'])
  assert.ok(found(altered(({ steps }) => { steps[3].solo[0] = 'a4-s1' })).includes('unknown-id'))
  assert.ok(entry((item,steps) => { item.id = steps[4].solo[0].id; item.tray = [0,1] }).includes('wrong-step'))
  assert.ok(entry((item,steps) => { item.id = steps[3].demo.id }).includes('wrong-kind'))
  for (const variant of [8,-1,'1',undefined,1.5]) assert.deepEqual(entry(item => { item.variant = variant }),['bad-variant','below-target'],String(variant))
  for (const tray of [[],[1],[0,0],[0,1],undefined,'0']) assert.deepEqual(entry(item => { item.tray = tray }),['bad-tray','below-target'],String(tray))
  assert.deepEqual(found(altered(({ steps }) => { steps[2].solo[2].tray = [0,1,1] })),['bad-tray','below-target'])
  // 원판 ID가 겹치거나 어디에도 쓰지 않은 원판이 있으면 걸린다.
  assert.deepEqual(found(altered(({ puzzles }) => { puzzles.push(puzzles[0]) })),['duplicate-id'])
  assert.deepEqual(found(altered(({ puzzles }) => { puzzles.push(make('a4-s9',...lying(2,1))) })),['unused-puzzle'])
})

test('한 걸음에 같은 배치가 두 번 있거나 혼자 하는 판의 배치가 목표보다 적으면 걸린다', () => {
  // 시범 판과 혼자 하는 판, 함께 하는 판과 혼자 하는 판, 혼자 하는 판끼리
  assert.deepEqual(found(planned(plan => { plan.a4.demo = h(lying(3,1)) })),['duplicate-layout'])
  assert.deepEqual(found(planned(plan => { plan.a5.guided = h(bars(2,1,1)) })),['duplicate-layout'])
  assert.deepEqual(found(planned(plan => { plan.a4.solo[4] = h(lying(3,1)) })),['below-target','duplicate-layout'])
  // 조각함 순서만 다른 판, 조각을 미리 놓기만 한 판은 새 배치가 아니다.
  assert.deepEqual(found(planned(plan => { plan.a1.demo = h(inSquare(3)) })),['duplicate-layout'])
  assert.deepEqual(found(planned(plan => { plan.a3.guided = h(preset(bars(3,3,2))) })),['duplicate-layout'])
  // 대칭인 판은 뒤집어도 같은 배치다.
  assert.deepEqual(found(planned(plan => { plan.a5.solo[3].variant = 4 })),['below-target','duplicate-layout'])
  // 다른 걸음의 같은 배치는 걸리지 않는다. 가4의 판을 가5의 걸음 밖에서 다시 쓴 것과 같다.
  assert.equal(layoutKey(makeVariant(original(build(),'a1-d1'),0)),layoutKey(makeVariant(original(build(),'a1-s4'),0)))
  // 목표를 따로 적지 않은 걸음은 8개가 목표다.
  const later = altered(({ puzzles, steps }) => {
    const ids = ['b1-d1','b1-g1','b1-s2','b1-s3']
    ids.forEach((id,turn) => puzzles.push(make(id,shapeCells('corner',turn),[piece('corner',turn ? 0 : 1)])))
    const [demo,guided,...solo] = ids.map(id => ({ id, variant:0, tray:[0] }))
    steps.push({ step:'b1', demo, guided, solo })
  })
  assert.deepEqual(checkCollection(later).map(problem => [problem.where,problem.code]),[['b1','below-target']])
  assert.match(checkCollection(later)[0].detail,/2개다. 목표는 8개/)
  // 목표보다 하나 적은 목록
  for (const step of ['a1','a2','a3','a4','a5']) {
    const problems = checkCollection(planned(plan => { plan[step].solo.pop() }))
    assert.ok(codes(problems).includes('below-target'),step)
    assert.equal(problems.find(problem => problem.code === 'below-target').where,step)
    assert.match(problems.find(problem => problem.code === 'below-target').detail,new RegExp(`${LAYOUT_TARGET[step] - 1}개다. 목표는 ${LAYOUT_TARGET[step]}개`))
  }
})

test('변형의 걸음 속성이 원판과 다르거나 변형이 조건을 어기면 걸린다', () => {
  // 맛보기 나1을 뒤집으면 한 번 돌릴 판이 세 번 돌릴 판이 된다.
  const flipped = checkCollection(altered(({ tasters }) => { tasters[0].variant = 4 }))
  assert.deepEqual(flipped.map(problem => [problem.where,problem.code]),[['b1-s1#4','traits']])
  assert.match(flipped[0].detail,/spins \["1"\] → \["2-3"\]/)
  assert.deepEqual(variantReport(original(build(),'b1-s1')).map(item => item.same),[true,true,true,true,false,false,false,false])
  // 원판이 걸리면 변형은 따로 알리지 않는다.
  const broken = checkCollection(altered(({ puzzles }) => { puzzles.find(item => item.id === 'a4-s2').traits.place = 3 }))
  assert.deepEqual(broken.map(problem => [problem.where,problem.code]),[['a4-s2','traits']])
})

test('가1과 가2의 판은 변형에서도 모든 첫 수가 완성으로 이어진다', () => {
  // 네모 윤곽에 세 칸 막대는 어느 방향으로도 들어가지 않고, 두 칸 막대는 들어가 막힌다.
  const collection = build()
  for (const { id, variant } of collection.steps[0].solo) assert.deepEqual(checkPuzzle(makeVariant(original(collection,id),variant)),[])
  assert.deepEqual(codes(one('a1-s1',puzzle => { puzzle.pieces[1].shape = 'bar2' })),['first-move'])
  assert.deepEqual(codes(one('a2-s2',puzzle => { puzzle.pieces[1].shape = 'one' })),['first-move','step-shapes'])
})

test('맛보기 판은 판마다 검사하고 세 판의 구성을 본다', () => {
  const taster = (change,retrait = true) => found(altered(({ puzzles, tasters:entries }) => {
    const three = ['b1-s1','b2-s1','b3-s1'].map(id => puzzles.find(item => item.id === id))
    change(three,entries,puzzles)
    if (retrait) for (const puzzle of three) puzzle.traits = traitsOf(puzzle)
    // 조각 수를 바꾼 판은 조각함 순서를 다시 적는다.
    for (const item of entries) {
      const puzzle = puzzles.find(other => other.id === item.id)
      if (puzzle.pieces.length !== item.tray.length) item.tray = puzzle.pieces.map((_,i) => i)
    }
  }))
  assert.deepEqual(taster(() => {}),[])
  // 세 판, 나1 나2 나3 순서
  assert.deepEqual(taster((_,entries) => { entries.pop() }),['taster-count','unused-puzzle'])
  assert.ok(taster((_,entries) => { entries.reverse() }).includes('wrong-step'))
  assert.ok(taster((_,entries) => { entries[1].id = 'a5-s1'; entries[1].tray = [0,1] }).includes('wrong-step'))
  // 판 하나의 검사를 그대로 받는다.
  assert.deepEqual(taster(([b1]) => { b1.cells.push([1,1]) },false),['no-solution'])
  assert.deepEqual(taster(([,b2]) => { b2.traits.fixed = false },false),['traits'])
  assert.deepEqual(taster(([,,b3]) => { b3.rotate = 'none' }),['turn-mode'])
  // 목록 조건과 배치 수는 보지 않는다. 나2와 나3은 일부러 같은 윤곽이다.
  assert.deepEqual(taster((_,entries) => { entries[2].tray = [1,0] }),[])
  // 나1: 한 번 돌려야 맞는 꺾인 조각 하나
  assert.deepEqual(taster(([b1]) => { b1.cells = shapeCells('corner',0) }),['taster-b1'])
  assert.deepEqual(taster(([b1]) => { b1.cells = shapeCells('corner',2) }),['taster-b1'])
  assert.deepEqual(taster(([b1]) => { b1.cells = shapeCells('corner',3) }),['taster-b1'])
  assert.deepEqual(taster(([b1]) => { b1.cells = [[0,0],[0,1]]; b1.pieces = [piece('bar2')] }),['taster-b1'])
  assert.deepEqual(taster(([b1]) => { b1.pieces.push(piece('one')) }),['taster-b1'])
  assert.deepEqual(taster(([b1]) => { b1.cells = area(2,2); b1.fixed = [piece('one',0,[1,1])] }),['taster-b1'])
  // 나2: 고정 조각 하나, 남은 한 조각을 돌리지 않고 놓음
  assert.deepEqual(taster(([,b2]) => { b2.pieces[0].turn = 1 }),['taster-b2','taster-b3'])
  assert.deepEqual(taster(([,b2]) => { b2.pieces.push(piece('one')) }),['taster-b2','taster-b3'])
  assert.deepEqual(taster(([,b2]) => { b2.fixed = [piece('one',0,[0,0]),piece('bar2',0,[0,1])] }),['taster-b2','taster-b3'])
  // 나3: 나2와 같은 윤곽, 같은 두 조각, 같은 처음 방향. 돌리지 않고 풀림
  assert.deepEqual(taster(([,,b3]) => { b3.pieces[1].turn = 3 }),['taster-b3'])
  assert.deepEqual(taster(([,,b3]) => { b3.pieces[0].turn = 1; b3.pieces[1].turn = 3 }),['taster-b3'])
  assert.deepEqual(taster(([,,b3]) => { b3.cells = area(2,3) }),['taster-b3'])
  assert.deepEqual(taster(([,,b3]) => { b3.pieces = [piece('bar3'),piece('bar3')] }),['taster-b3'])
  assert.deepEqual(taster(([,,b3]) => { b3.pieces.push(piece('one')) }),['taster-b3'])
  // 처음 방향이 같으면 조각을 적은 순서는 달라도 된다.
  assert.deepEqual(taster(([,,b3]) => { b3.pieces.reverse() }),[])
})

// 1f가 목록을 채울 수 있는지 보려고 센다. 가 구간의 판은 고정 조각이 없어 윤곽이 조각 하나(가1~가4)이거나 한 줄(가5)이므로
// 네모난 윤곽과 꺾이지 않은 조각의 모든 조합을 만들어 판 하나의 검사를 통과한 것만 배치로 센다.
test('가1~가5에서 만들 수 있는 배치 수가 목표를 채울 만큼 있다', () => {
  const looks = [piece('one'),...[2,3,4].flatMap(length => [piece(BAR[length]),piece(BAR[length],1)]),piece('square')]
  const outlines = [1,2,3,4].flatMap(w => [1,2,3,4].map(h => area(w,h)))
  const sets = (size,from = 0) => size ? looks.slice(from).flatMap((look,i) => sets(size - 1,from + i).map(rest => [look,...rest])) : [[]]
  const layouts = (step,sizes,keep = () => true) => {
    const keys = new Set()
    for (const cells of outlines) for (const size of sizes) for (const pieces of sets(size)) {
      const puzzle = make(`${step}-s1`,cells,pieces)
      if (!checkPuzzle(puzzle).length && keep(puzzle)) keys.add(layoutKey(puzzle))
    }
    return keys.size
  }
  const sizeOf = ({ shape }) => BAR.indexOf(shape)
  // 맞는 막대는 윤곽과 길이가 같다. 보기 수와 길이 순위로 가른다.
  const ranked = (options,rank) => ({ cells, pieces }) => {
    const others = pieces.map(sizeOf).filter(length => length !== cells.length)
    const place = others.every(length => length < cells.length) ? 'longest' : others.every(length => length > cells.length) ? 'shortest' : 'middle'
    return pieces.length === options && place === rank
  }
  // 가1: 네모 윤곽에 세 칸, 네 칸 막대 보기 4개, 막대 윤곽에 네모 보기 6개, 한 칸 윤곽에 네모 보기 1개
  assert.equal(layouts('a1',[2]),11)
  assert.equal(layouts('a1',[2],({ cells }) => cells.length > 1),10)
  assert.equal(layouts('a2',[2]),12)
  assert.equal(layouts('a3',[2,3]),42)
  assert.deepEqual([[2,'longest'],[2,'shortest'],[3,'longest'],[3,'middle'],[3,'shortest']].map(([options,rank]) => layouts('a3',[2,3],ranked(options,rank))),[12,12,2,8,8])
  assert.equal(layouts('a4',[1]),12)
  assert.equal(layouts('a4',[1],puzzle => !puzzle.traits.unturned),6)
  assert.equal(layouts('a5',[2]),8)
  assert.equal(layouts('a5',[2],puzzle => !puzzle.traits.deadEnd),2)
  // 걸음마다 시범 판과 함께 하는 판에 배치 둘을 더 쓴다.
  assert.ok(10 >= LAYOUT_TARGET.a1 + 2 && 12 >= LAYOUT_TARGET.a2 + 2 && 42 >= LAYOUT_TARGET.a3 + 2 && 12 >= LAYOUT_TARGET.a4 + 2 && 8 >= LAYOUT_TARGET.a5 + 2)
})
