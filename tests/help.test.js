// 도움 계산 검사(명세 8장, 인수 기준 A3의 도움 상황표). 판은 모두 합성이다.
// 상황표의 줄마다 검사 하나를 두고 이름을 그 줄의 상황으로 붙였다. 닿을 수 있는 모든 상태를 훑는 검사는 help-sweep.test.js에 있다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { HELP_AT_CHOICES, HELP_AT_START, IDLE_NUDGE_SECONDS } from '../app/js/core/config.js'
import { sameCells } from '../app/js/core/grid.js'
import { beforeDemo, fitsBoard, guideMove, liftPlan, openingDemo, outlineOf, play, restartsIdle, startPlay } from '../app/js/core/help.js'
import { createState, drag, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'
import { area, board, freeze, piece } from './support.js'

const hint = { type:'hint' }
const turn = { type:'turn' }
const tray = item => ({ type:'tray', piece:item })
const tap = (x,y) => ({ type:'board', point:[x + 0.5,y + 0.5] })
const pull = (item,corner) => ({ type:'drag', piece:item, corner })
const isHelp = event => event.type === 'cue' || event.type === 'demo'

// 한 판을 이어 가는 도구. 입력마다 상태를 저장했다 되살린 것으로 바꿔 넘기고 얼려 둔다.
// 새로고침 뒤에도 그대로 이어지는지와 받은 상태를 바꾸지 않는지를 모든 검사가 함께 보게 된다.
function game(puzzle,mode = 'plain',after) {
  let state = freeze(startPlay(puzzle,mode,after))
  const send = input => {
    const restored = freeze(JSON.parse(JSON.stringify(state)))
    assert.deepEqual(restored,state)
    const result = freeze(play(puzzle,restored,input))
    if (!result.events.length) assert.equal(result.state,restored)
    state = result.state
    return result.events
  }
  return {
    puzzle, send,
    // 그 입력에서 나온 도움을 단서의 종류나 'demo'로 적는다.
    helps:input => send(input).filter(isHelp).map(event => event.type === 'cue' ? event.step : 'demo'),
    demo:input => send(input).find(event => event.type === 'demo'),
    all:(...inputs) => inputs.map(input => send(input).filter(isHelp).map(event => event.type === 'cue' ? event.step : 'demo')),
    get state() { return state },
    get help() { return state.help },
    get cue() { return state.help.cue }
  }
}
const places = state => state.pieces.map(item => item.at)

const fixedOne = at => ({ shape:'one', turn:0, at })
// 가1: 네모 자리에 네모와 막대. 가2: 두 칸 틈에 세 칸과 두 칸 막대. 맞는 조각은 각각 0번과 1번이다.
const A1 = board(area(2,2),[piece('square'),piece('bar3')],{ rotate:'none' })
const A2 = board(area(2,1),[piece('bar3'),piece('bar2')],{ rotate:'none' })
// 가3: 세 칸 틈에 짧은 막대(0번)와 맞는 막대(1번). A3G는 짧은 막대가 놓인 채 시작한다.
const A3 = board(area(3,1),[piece('bar2'),piece('bar3')],{ rotate:'none', step:'a3' })
const A3G = board(area(3,1),[piece('bar2',0,[0,0]),piece('bar3')],{ rotate:'none', step:'a3' })
// 가4: 세워야 맞는 막대 하나. 가5: 한 칸과 두 칸 막대로 세 칸 줄 잇기.
const A4 = board(area(1,3),[piece('bar3')])
const A5 = board(area(3,1),[piece('one'),piece('bar2')])
// 나3 맛보기 모양: 꺾인 조각 둘이 돌리지 않고 들어간다.
const B3 = board(area(3,2),[piece('corner'),piece('corner',2)])

test('자리와 조각이 하나뿐이고 돌려야 하는 판에서 같은 조각이 두 번 거절됨', () => {
  const g = game(A4)
  assert.deepEqual(g.all(tray(0),tap(0,1)),[[],[]])
  assert.deepEqual(g.helps(tap(0,1)),['turn'])
  assert.partialDeepStrictEqual(g.cue,{ piece:0, outline:false, frame:false, point:'turn' })
  assert.equal(g.help.extra,'cue')
  const before = g.state
  const shown = g.demo(tap(0,1))
  assert.deepEqual(shown.steps.map(step => step.do),['turn','place'])
  assert.partialDeepStrictEqual(shown.steps,[{ piece:0, times:1 },{ piece:0, turn:1, at:[0,0] }])
  assert.equal(g.help.extra,'demo')
  // 시범은 배치, 방향, 든 조각, 돌린 횟수, 완료를 바꾸지 않는다.
  assert.deepEqual([g.state.pieces,g.state.held,g.state.turns,g.state.done],[before.pieces,0,0,false])
})

test('두 조각을 번갈아 잘못 놓음', () => {
  const wide = board(area(2,2),[piece('bar3'),piece('bar4'),piece('square')],{ rotate:'none' })
  const g = game(wide)
  assert.deepEqual(g.all(tray(0),tap(0,0),tray(1),tap(0,0)),[[],[],[],[]])
  assert.deepEqual(g.help.misses,{ bar3:1, bar4:1 })
  // 맞는 조각의 첫 단서가 나온다. 자리가 하나고 고를 조각이 여럿이라 빈 틀이다.
  assert.deepEqual(g.all(tray(0),tap(0,0)),[[],['frame']])
  assert.equal(g.cue.piece,2)
  assert.deepEqual(g.all(tray(1),tap(0,0)),[[],['piece']])
  assert.equal(g.state.rejects,4)
})

test('한 번 거절된 뒤 다른 조각을 놓아, 완성할 수 있는 채로 더 많은 칸이 채워짐', () => {
  const g = game(A5)
  g.all(tray(1),turn,tap(0,0))
  assert.deepEqual([g.help.misses,g.help.last,g.state.rejects],[{ bar2:1 },1,1])
  g.all(tray(0),tap(0,0))
  assert.deepEqual([g.help.misses,g.help.stage,g.help.lift,g.help.last,g.help.best],[{},{},{},null,1])
  // 다시 집기만으로는 0이 되지 않고, 전보다 더 채우지 못한 놓기도 0으로 돌리지 않는다.
  g.all(tray(1),tap(1,0),tap(0,0),tap(0,0))
  assert.deepEqual([g.help.misses,g.help.best,g.state.rejects],[{ bar2:1 },1,2])
})

test('가3에서 짧은 막대를 처음 놓음', () => {
  const g = game(A3)
  assert.deepEqual(g.all(tray(0),tap(0,0)),[[],[]])
  assert.deepEqual([g.cue,g.help.extra,g.help.misses],[null,'none',{ bar2:1 }])
})

test('가3에서 짧은 막대를 집고 다시 놓음', () => {
  const g = game(A3)
  assert.deepEqual(g.all(tray(0),tap(0,0),tap(0,0)),[[],[],[]])
  assert.deepEqual(g.helps(tap(0,0)),['repick'])
  assert.deepEqual(g.cue,{ type:'repick', piece:0, point:'repick', free:false })
  // 집으면 맞는 막대의 첫 단서가 하나 나온다.
  assert.deepEqual(g.helps(tap(0,0)),['frame'])
  assert.partialDeepStrictEqual(g.cue,{ type:'move', piece:1, frame:true, outline:false, point:null })
  assert.deepEqual([g.help.extra,g.state.repicks],['cue',2])
})

test('가3에서 짧은 막대를 놓고 집기를 계속 되풀이함', () => {
  const g = game(A3)
  g.send(tray(0))
  const rounds = Array.from({ length:5 },() => [g.helps(tap(0,0)),g.helps(tap(0,0))].flat())
  assert.deepEqual(rounds,[[],['repick','frame'],['demo','piece'],['demo','demo'],['demo','demo']])
  // 마지막 시범은 맞는 막대를 놓는 모습이고 짧은 막대는 들린 채 그대로다.
  const shown = g.demo(hint)
  assert.deepEqual(shown.steps,[{ do:'lift', piece:1 },{ do:'place', piece:1, turn:0, at:[0,0], cells:[[0,0],[1,0],[2,0]] }])
  assert.deepEqual([g.state.held,places(g.state)],[0,[null,null]])
})

test('가3에서 놓인 짧은 막대를 끌어 다른 자리에 놓기를 되풀이함', () => {
  const g = game(A3)
  assert.deepEqual(g.helps(pull(0,[0,0])),[])
  assert.deepEqual(g.helps(pull(0,[1,0])),['repick'])
  const shown = g.demo(pull(0,[0,0]))
  assert.deepEqual(shown.steps,[{ do:'repick', piece:0, at:[0,0] }])
  assert.deepEqual([g.state.repicks,g.state.rejects,places(g.state)],[2,0,[[0,0],null]])
})

test('자리를 가리키는 테두리가 보일 때 안내한 조각이나 모양이 같은 조각을 테두리에 맞는 방향으로 들고 테두리 안의 어느 칸이든 누름', () => {
  // 테두리가 없으면 셋째 칸을 누른 세 칸 막대는 오른쪽 자리에 놓인다(A2 자리 맞춤 예).
  const row = board(area(4,1),[piece('bar3'),piece('bar3'),piece('one')])
  const loose = tapBoard(row,tapTray(createState(row),0).state,[2.5,0.5])
  assert.deepEqual(loose.state.pieces[0].at,[1,0])
  for (const lifted of [0,1]) {
    const g = game(row)
    assert.deepEqual(g.helps(hint),['seat'])
    assert.ok(sameCells(outlineOf(g.state),[[0,0],[1,0],[2,0]]))
    g.all(tray(lifted),tap(2,0))
    assert.deepEqual(g.state.pieces[lifted].at,[0,0])
    assert.deepEqual([g.help.misses,g.state.rejects],[{},0])
  }
  // 꺾인 조각: 테두리가 없으면 아래 가운데 칸을 누른 조각은 오른쪽 자리로 가서 막힌다.
  const bent = tapBoard(B3,tapTray(createState(B3),0).state,[1.5,1.5])
  assert.deepEqual(bent.state.pieces[0].at,[1,0])
  for (const cell of [[0,0],[0,1],[1,1]]) {
    const g = game(B3)
    assert.deepEqual(g.helps(hint),['seat'])
    g.all(tray(0),tap(...cell))
    assert.deepEqual([g.state.pieces[0].at,g.help.misses],[[0,0],{}])
  }
})

test('같은 때 방향이 어긋난 채 테두리 안을 누름', () => {
  const g = game(B3)
  g.all(hint,tray(0),turn,turn,turn)
  assert.ok(g.cue.outline)
  // 들어가지 않으면 거절이고 어긋남으로 센다. 테두리는 배치가 그대로라 남는다.
  assert.deepEqual(g.send(tap(0,0)).map(event => event.type),['rejected'])
  assert.deepEqual([g.help.misses,g.state.rejects,g.cue.outline],[{ corner:1 },1,true])
  // 지금 방향으로 들어가는 자리가 있으면 테두리가 아니라 자리 맞춤 규칙이 고른 자리에 놓인다.
  const h = game(B3)
  h.all(hint,tray(0),turn,tap(1,1))
  assert.deepEqual([h.state.pieces[0].at,h.state.pieces[0].turn,h.help.misses],[[1,0],1,{ corner:1 }])
})

test('맛보기 나3에서 자리 단서와 조각 단서를 차례로 본 뒤 그 조각을 들고 테두리 안을 누름', () => {
  const g = game(B3)
  assert.deepEqual(g.all(hint,hint),[['seat'],['piece']])
  assert.partialDeepStrictEqual(g.cue,{ piece:0, outline:true, point:'piece' })
  g.send(tray(0))
  assert.partialDeepStrictEqual(g.cue,{ piece:0, outline:true, point:null })
  g.send(tap(1,1))
  assert.deepEqual([g.state.pieces[0].at,g.help.extra],[[0,0],'cue'])
})

test('가3의 함께 하는 판에서 처음 놓여 있던 막대를 집고 다시 놓기를 되풀이함', () => {
  const g = game(A3G,'cued')
  assert.deepEqual(g.helps(tap(0,0)),['frame'])
  assert.deepEqual([g.help.misses,g.state.repicks],[{},0])
  // 다시 놓은 것부터 어긋남이다. 첫 어긋남에는 도움이 없고 막힌 배치는 저절로 알려 주지 않는다.
  assert.deepEqual(g.helps(tap(0,0)),[])
  assert.deepEqual([g.help.misses,g.cue,g.help.extra],[{ bar2:1 },null,'none'])
  assert.deepEqual(g.helps(tap(0,0)),['frame'])
  assert.equal(g.help.extra,'none')
  // 두 번째 어긋남부터 도움이 나아간다. 다시 집기 단서는 처음부터 보였으므로 그다음인 집는 시범이다.
  const rounds = Array.from({ length:3 },() => [g.helps(tap(0,0)),g.helps(tap(0,0))].flat())
  assert.deepEqual(rounds,[['demo','piece'],['demo','demo'],['demo','demo']])
  assert.deepEqual([g.help.extra,g.state.repicks],['demo',4])
})

test('놓인 막대를 끌어 한 칸이 윤곽 밖으로 나가는 자리에 놓음', () => {
  for (const [after,helps] of [[2,['frame']],[3,[]]]) {
    const g = game(A3,'plain',after)
    g.all(tray(0),tap(0,0))
    const events = g.send(pull(0,[2,0]))
    assert.deepEqual(events.filter(event => !isHelp(event)).map(event => event.type),['repicked','rejected'])
    assert.deepEqual(events.filter(isHelp).map(event => event.step),helps)
    assert.deepEqual([g.state.repicks,g.state.rejects,g.state.held,g.help.misses],[1,1,0,{ bar2:2 }])
  }
})

test('조각 A, B, A 순으로 거절됨', () => {
  const g = game(A1)
  const tall = board(area(2,2),[piece('bar3'),piece('bar4'),piece('square')],{ rotate:'none' })
  const h = game(tall)
  const events = [tray(0),tap(0,0),tray(1),tap(0,0),tray(0),tap(0,0)].flatMap(input => h.send(input))
  assert.deepEqual(events.filter(isHelp),[{ type:'cue', step:'frame', piece:2, free:false }])
  assert.equal(h.help.extra,'cue')
  // 조각이 둘뿐인 가1에서도 같다. 맞지 않는 막대가 두 번 거절되면 맞는 조각의 빈 틀이 나온다.
  assert.deepEqual(g.all(tray(1),tap(0,0),tap(1,1)),[[],[],['frame']])
})

test('모양이 같은 두 칸 막대 둘을 번갈아 막히게 놓음', () => {
  const pair = board(area(4,1),[piece('bar2'),piece('bar2')])
  const g = game(pair)
  assert.deepEqual(g.all(pull(0,[1,0]),tap(1,0)),[[],[]])
  assert.deepEqual(g.helps(pull(1,[1,0])),['repick'])
  assert.deepEqual([g.cue.piece,g.help.misses],[1,{ bar2:2 }])
})

test('함께 하는 판에서 한 번 거절됨', () => {
  const g = game(A2,'cued')
  assert.deepEqual(g.all(tray(0),tap(0,0)),[[],[]])
  assert.deepEqual([g.help.extra,g.cue.frame,g.cue.point],['none',true,null])
  assert.deepEqual(g.helps(tap(0,0)),['piece'])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, frame:true, point:'piece' })
  assert.equal(g.help.extra,'cue')
})

test('가5에서 첫 조각을 바르게 놓은 뒤 힌트를 누름', () => {
  const g = game(A5)
  g.all(tray(0),tap(0,0))
  assert.deepEqual(g.helps(hint),['press'])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, outline:false, frame:false, point:'piece' })
  assert.deepEqual(g.helps(tray(1)),[])
  assert.equal(g.cue.point,'seat')
  assert.ok(sameCells(g.cue.cells,[[1,0],[2,0]]))
  const shown = g.demo(hint)
  assert.deepEqual(shown.steps,[{ do:'place', piece:1, turn:0, at:[1,0], cells:[[1,0],[2,0]] }])
  assert.deepEqual([places(g.state),g.state.held,g.state.done],[[[0,0],null],1,false])
})

test('가4의 돌려야 맞는 판에서 조각을 들지 않고 힌트를 누름', () => {
  const g = game(A4)
  assert.deepEqual(g.helps(hint),['turn'])
  assert.equal(g.cue.point,'piece')
  // 들면 이어서 돌리기 표시를 가리킨다. 새 단서로 세지 않는다.
  assert.deepEqual(g.send(tray(0)),[{ type:'lifted', piece:0 }])
  assert.equal(g.cue.point,'turn')
  assert.deepEqual([g.help.stage,g.help.extra],[{ bar3:4 },'cue'])
  // 내려놓으면 다시 조각을 가리키고, 돌리기 표시를 한 번 누르면 가리키던 것이 사라진다.
  g.send(tray(0))
  assert.equal(g.cue.point,'piece')
  g.all(tray(0),turn)
  assert.equal(g.cue,null)
  assert.deepEqual(g.helps(hint),['demo'])
})

test('돌리기 표시를 한 번 누르면 돌리기 표시를 가리키던 것만 사라지고 테두리는 남는다', () => {
  // 가5에서 아이가 돌려 방향이 어긋났으면 돌리기 단서도 나온다.
  const g = game(A5)
  g.all(tray(1),turn)
  assert.deepEqual(g.all(hint,hint),[['seat'],['turn']])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, outline:true, point:'turn' })
  g.send(turn)
  assert.partialDeepStrictEqual(g.cue,{ piece:1, outline:true, point:null, goal:null })
  assert.deepEqual(g.helps(hint),['demo'])
  assert.ok(g.cue.outline)
})

test('놓을 자리를 가리키는 손은 돌려서 놓을 수 없게 되면 사라지고, 다음 도움은 시범이 아니라 돌리기 단서다', () => {
  const run = game(board(area(4,1),[piece('one'),piece('bar3')]))
  run.all(tray(0),tap(0,0),tray(1))
  assert.deepEqual(run.helps(hint),['press'])
  assert.equal(run.cue.point,'seat')
  run.send(turn)
  assert.equal(run.cue,null)
  assert.deepEqual(run.helps(hint),['turn'])
  assert.equal(run.cue.point,'turn')
  // 한 번 더 돌리면 손이 걷히고, 그대로 누르면 놓인다.
  run.send(turn)
  assert.equal(run.cue,null)
  run.send(tap(2,0))
  assert.ok(run.state.done)
  assert.equal(run.state.rejects,0)

  // 처음부터 맞는 방향인 막대 하나. 돌리지 않으면 자리 안내 다음은 시범이다.
  const straight = game(board(area(4,1),[piece('bar4')]))
  straight.send(tray(0))
  assert.deepEqual([straight.helps(hint),straight.helps(hint)],[['press'],['demo']])
  const spun = game(board(area(4,1),[piece('bar4')]))
  spun.all(hint,tray(0),turn)
  assert.deepEqual([spun.cue,spun.helps(hint)],[null,['turn']])
})

test('시범을 보여 주기 전의 상태에는 앞서 나온 도움까지만 적힌다', () => {
  const run = game(board(area(1,3),[piece('bar3',0)]))
  run.all(tray(0),tap(0,0),tap(0,0))
  assert.deepEqual([run.cue.point,run.help.extra],['turn','cue'])
  const before = run.state
  const { state, events } = play(run.puzzle,before,tap(0,0))
  assert.ok(events.some(({ type }) => type === 'demo'))
  const waiting = beforeDemo(before,state)
  assert.deepEqual([state.help.extra,waiting.help.extra,waiting.help.stage,waiting.rejects],['demo','cue',before.help.stage,3])
  // 그 상태로 다시 열어도 다음 도움에서 시범을 받는다.
  assert.ok(play(run.puzzle,waiting,hint).events.some(({ type }) => type === 'demo'))
})

test('다시 열 때 판과 맞지 않는 배치나 도움을 가려낸다', () => {
  const run = game(board(area(3,1),[piece('one'),piece('bar2')]))
  run.all(tray(0),tap(1,0),hint)
  const stuck = run.state
  assert.deepEqual([stuck.help.cue.type,fitsBoard(run.puzzle,stuck)],['repick',true])
  const cued = game(run.puzzle)
  cued.send(hint)
  assert.ok(fitsBoard(run.puzzle,cued.state))
  const broken = (state,change) => {
    const copy = structuredClone(state)
    change(copy)
    return fitsBoard(run.puzzle,copy)
  }
  for (const [state,change] of [
    [stuck,copy => { copy.help.cue.piece = 88 }],
    [stuck,copy => { copy.help.cue.piece = 1 }],
    [stuck,copy => { delete copy.help.stage }],
    [stuck,copy => { copy.help.note = '문장' }],
    [stuck,copy => { copy.help.lift = { 9:1 } }],
    [stuck,copy => { copy.help.last = 5 }],
    [stuck,copy => { copy.done = true }],
    [stuck,copy => { copy.pieces[0].at = [7,7] }],
    [stuck,copy => { copy.pieces[1].at = [1,0] }],
    [cued.state,copy => { copy.help.cue.cells = [[9,9]] }],
    [cued.state,copy => { copy.help.cue.type = 'other' }],
    [cued.state,copy => { copy.help.cue.goal = 'moon' }]
  ]) assert.equal(broken(state,change),false,String(change))
})

test('힌트를 빠르게 여러 번 누름', () => {
  // 단서가 나타나는 동안 힌트를 받지 않는 것은 화면이 맡는다. 여기서는 받은 누름마다 도움이 꼭 하나인지 본다.
  const g = game(A2)
  for (const expected of ['frame','piece','demo','demo']) assert.deepEqual(g.helps(hint),[expected])
})

test('가2의 함께 하는 판이나 받침 판을 엶', () => {
  const g = game(A2,'cued')
  // 빈 틀만 보이고 어느 조각이 맞는지는 가리키지 않는다.
  assert.deepEqual(g.cue,{
    type:'move', piece:1, turn:0, at:[0,0], cells:[[0,0],[1,0]],
    outline:false, frame:true, hand:false, goal:null, point:null
  })
  assert.deepEqual([g.help.extra,g.help.stage],['none',{ bar2:2 }])
})

test('가3의 함께 하는 판에서 처음부터 놓인 짧은 막대를 집음', () => {
  const g = game(A3G,'cued')
  assert.deepEqual(g.cue,{ type:'repick', piece:0, point:'repick', free:true })
  const events = g.send(tap(0,0))
  assert.deepEqual(events,[
    { type:'repicked', piece:0, at:[0,0], counted:false },
    { type:'cue', step:'frame', piece:1, free:true }
  ])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, frame:true })
  assert.deepEqual([g.state.repicks,g.help.extra,g.help.misses],[0,'none',{}])
})

test('가2의 혼자 하는 판에서 힌트를 세 번 누름. 앞 단서가 나타난 뒤에 다시 누름', () => {
  const g = game(A2)
  assert.deepEqual(g.all(hint,hint),[['frame'],['piece']])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, frame:true, point:'piece' })
  assert.equal(g.help.extra,'cue')
  const shown = g.demo(hint)
  assert.deepEqual(shown.steps.map(step => [step.do,step.piece]),[['lift',1],['place',1]])
  // 빈 틀은 시범이 끝난 뒤에도 보인다.
  assert.deepEqual([g.cue.frame,g.help.extra,g.state.held],[true,'demo',null])
})

test('가2에서 맞는 막대를 든 채 힌트를 두 번 누름', () => {
  const g = game(A2)
  g.send(tray(1))
  assert.deepEqual(g.helps(hint),['frame'])
  assert.equal(outlineOf(g.state),null)
  assert.deepEqual(g.helps(hint),['piece'])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, frame:true, point:'seat' })
  // 놓을 자리를 가리키는 동안에는 테두리가 보일 때처럼 그 자리로 맞춘다. 내려놓으면 가리키지 않는다.
  assert.deepEqual(outlineOf(g.state),[[0,0],[1,0]])
  g.send(tray(1))
  assert.deepEqual([g.cue.point,outlineOf(g.state)],['piece',null])
})

test('가5에서 맞는 막대를 든 채 힌트를 두 번 누름. 첫 조각을 놓기 전', () => {
  const g = game(A5)
  g.send(tray(1))
  assert.deepEqual(g.helps(hint),['seat'])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, outline:true, point:null })
  assert.deepEqual(g.helps(hint),['demo'])
  // 이미 든 조각을 다시 가리키지 않는다.
  assert.partialDeepStrictEqual(g.cue,{ piece:1, outline:true, hand:false, point:null })
})

test('빈 틀을 누름', () => {
  // 빈 틀은 누르는 대상이 아니어서 화면이 입력을 보내지 않는다. 보내더라도 아무 일이 없다.
  const g = game(A2,'cued')
  const before = g.state
  assert.deepEqual(g.send({ type:'frame' }),[])
  assert.equal(g.state.rejects,0)
  assert.deepEqual(g.state,before)
})

test('가운데에 조각을 놓아 완성할 수 없게 된 뒤 도움이 나옴', () => {
  const g = game(A5)
  g.all(tray(0),tap(1,0))
  assert.deepEqual(g.helps(hint),['repick'])
  assert.deepEqual(g.cue,{ type:'repick', piece:0, point:'repick', free:false })
  const before = g.state
  assert.deepEqual(g.demo(hint).steps,[{ do:'repick', piece:0, at:[1,0] }])
  assert.deepEqual([g.state.pieces,g.state.held,g.state.repicks],[before.pieces,null,0])
  // 남은 조각의 자리나 방향은 알려 주지 않는다.
  assert.equal(g.cue.type,'repick')
  assert.deepEqual(g.helps(hint),['demo'])
  assert.deepEqual(g.help.stage,{})
})

test('받침 판에서 배치가 막힘', () => {
  const g = game(A5,'cued')
  assert.partialDeepStrictEqual(g.cue,{ piece:0, outline:true })
  assert.deepEqual(g.all(tray(0),tap(1,0)),[[],[]])
  assert.deepEqual([g.cue,g.help.extra],[null,'none'])
  // 청하면 다시 집을 조각을 알려 주고 추가 도움으로 센다.
  assert.deepEqual(g.helps(hint),['repick'])
  assert.equal(g.help.extra,'cue')
  // 기준에 닿아도 같다.
  const h = game(A5,'cued')
  assert.deepEqual(h.all(tray(0),tap(1,0),tap(1,0),tap(1,0)),[[],[],['seat'],['repick']])
  assert.deepEqual([h.cue.free,h.help.extra],[false,'cue'])
})

test('여러 조각을 집어야 풀리는 배치', () => {
  // 윗줄 네 칸은 네 칸 막대로만 채워진다. 한 칸 조각 둘을 놓았으면 둘 다 집어야 한다. 아랫줄은 고정 조각이다.
  const two = board(area(4,2),[piece('bar4'),piece('one'),piece('one')],{ fixed:[{ shape:'bar4', turn:0, at:[0,1] }] })
  const g = game(two,'plain',3)
  g.all(tray(1),tap(0,0),tray(2),tap(3,0))
  // 수가 같으면 가장 최근에 어긋난 조각부터다.
  assert.deepEqual(liftPlan(two,g.state),[2,1])
  assert.deepEqual(g.helps(hint),['repick'])
  assert.equal(g.cue.piece,2)
  // 알려 준 조각을 집은 뒤에도 완성할 수 없으면 다음에 집을 조각을 이어서 알려 준다.
  assert.deepEqual(g.helps(tap(3,0)),['repick'])
  assert.equal(g.cue.piece,1)
  assert.deepEqual(g.helps(tap(0,0)),[])
  assert.equal(g.cue,null)
  // 하나만 집으면 되는 배치에서는 나중에 놓은 조각이 아니어도 그 조각을 알려 준다.
  const one = board(area(4,1),[piece('bar3'),piece('one'),piece('one')])
  const h = game(one,'plain',3)
  h.all(tray(1),tap(1,0),tray(2),tap(0,0))
  assert.deepEqual([h.help.last,liftPlan(one,h.state)],[2,[1]])
  assert.deepEqual(h.helps(hint),['repick'])
  assert.equal(h.cue.piece,1)
  // 다시 집어서 전보다 더 채운 배치가 되면 칸 수만 적고 어긋난 횟수는 그대로 둔다. 같은 자리에 다시 놓아도 비우지 않는다.
  h.send(tap(1,0))
  assert.deepEqual([h.help.best,h.help.misses,places(h.state)],[1,{ one:2 },[null,null,[0,0]]])
  h.all(tap(0,0),tap(0,0))
  assert.deepEqual([h.help.best,h.help.misses],[1,{ one:2 }])
  // 다 집어도 고정 조각 때문에 풀리지 않는 판이면 알려 줄 조각이 없다.
  const dead = board(area(2,1),[piece('bar2')],{ fixed:[fixedOne([0,0])] })
  assert.equal(liftPlan(dead,createState(dead)),null)
  assert.deepEqual(liftPlan(two,createState(two)),[])
})

test('단서 없이 낸 판에서 아이가 단서와 다른 풀이로 조각을 놓음', () => {
  const g = game(A5)
  assert.deepEqual(g.helps(hint),['seat'])
  assert.deepEqual([g.cue.piece,g.cue.at],[0,[0,0]])
  assert.deepEqual(g.all(tray(0),tap(2,0)),[[],[]])
  assert.deepEqual([g.cue,g.state.pieces[0].at],[null,[2,0]])
  // 단서대로 놓아도 배치가 바뀌므로 지운다.
  const h = game(A5)
  h.all(hint,tray(0),tap(0,0))
  assert.equal(h.cue,null)
})

test('함께 하는 판이나 받침 판에서 아이가 다른 풀이로 조각을 놓음', () => {
  const g = game(A5,'cued')
  assert.deepEqual([g.cue.piece,g.cue.at],[0,[0,0]])
  const events = g.all(tray(0),tap(2,0))
  // 남은 자리와 조각이 하나씩이라 쓸 단서가 없으므로 다음에 누를 곳을 가리킨다. 추가 도움이 아니다.
  assert.deepEqual(events,[[],['press']])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, at:[0,0], point:'piece', goal:'seat' })
  assert.equal(g.help.extra,'none')
  // 다시 집어 완성할 수 있는 배치가 돼도 그 배치의 첫 단서가 보인다.
  assert.deepEqual(g.helps(tap(2,0)),['seat'])
  assert.deepEqual([g.cue.piece,g.help.extra],[0,'none'])
})

test('놓기, 다시 집기, 돌리기, 거절 없이 30초가 지남', () => {
  assert.equal(IDLE_NUDGE_SECONDS,30)
  // 시계는 화면이 재고 힌트 버튼만 알린다. 시간이 지났다는 입력이 없으므로 기다려서 단서가 열릴 길이 없다.
  const g = game(A5)
  assert.deepEqual(g.send({ type:'idle' }),[])
  assert.deepEqual([g.cue,g.help.extra],[null,'none'])
  // 시계를 다시 재는 일은 놓기, 다시 집기, 돌리기, 거절뿐이다.
  const seen = [tray(1),turn,tap(0,0),tray(0),tap(0,0),tap(0,0),hint].map(input => restartsIdle(g.send(input)))
  assert.deepEqual(seen,[false,true,true,false,true,true,false])
})

test('다 구간에서 거절돼 칸선이 잠깐 보임', () => {
  const faint = board(area(1,3),[piece('bar3')],{ lines:'faint' })
  const g = game(faint)
  assert.deepEqual(g.all(tray(0),tap(0,1)),[[],[]])
  assert.deepEqual([g.help.extra,g.cue,g.state.rejects],['none',null,1])
})

test('한 흐름 예와 저장 상황표: 한 번 거절된 뒤 다시 열면 든 조각과 어긋난 횟수가 남고 한 번 더 거절되면 단서가 한 번 나온다', () => {
  const first = play(A4,play(A4,startPlay(A4),tray(0)).state,tap(0,1)).state
  const saved = JSON.stringify(first)
  const restored = JSON.parse(saved)
  assert.deepEqual([restored.held,restored.help.misses,restored.help.last,restored.help.extra],[0,{ bar3:1 },0,'none'])
  const again = play(A4,restored,tap(0,1))
  assert.deepEqual(again.events.filter(isHelp),[{ type:'cue', step:'turn', piece:0, free:false }])
  // 도움이 나왔던 판은 다시 연 뒤에도 도움이 나온 판이다.
  const later = JSON.parse(JSON.stringify(again.state))
  assert.equal(later.help.extra,'cue')
  const done = [turn,tap(0,1)].reduce((state,input) => play(A4,state,input).state,later)
  assert.deepEqual([done.done,done.help.extra,done.help.cue],[true,'cue',null])
  assert.deepEqual(play(A4,done,hint),{ state:done, events:[] })
})

test('새 판에는 이전 도움이 없고 낸 방식과 기준을 담는다', () => {
  const used = game(A2)
  used.all(hint,hint,hint)
  for (const mode of ['plain','demo']) {
    assert.deepEqual(startPlay(A2,mode),{
      ...createState(A2),
      help:{ mode, after:HELP_AT_START, cue:null, misses:{}, stage:{}, lift:{}, last:null, best:0, extra:'none' }
    })
  }
  assert.equal(HELP_AT_START,2)
  for (const after of HELP_AT_CHOICES) assert.equal(startPlay(A2,'plain',after).help.after,after)
  // 고를 수 없는 값은 처음 값으로 둔다.
  for (const after of [0,4,'2',null]) assert.equal(startPlay(A2,'plain',after).help.after,HELP_AT_START)
  // 처음부터 놓인 조각으로 막힌 채 시작하는 판은 채운 칸을 0으로 본다. 그 조각을 집는 것이 나아간 것으로 세어지지 않는다.
  assert.equal(startPlay(A3G).help.best,0)
  const kept = board(area(3,1),[piece('one',0,[0,0]),piece('bar2')])
  assert.equal(startPlay(kept).help.best,1)
})

test('도움이 나오는 시점을 한 번과 세 번으로 바꾼다', () => {
  const early = game(A4,'plain',1)
  assert.deepEqual(early.all(tray(0),tap(0,1),tap(0,1)),[[],['turn'],['demo']])
  const late = game(A4,'plain',3)
  assert.deepEqual(late.all(tray(0),tap(0,1),tap(0,1),tap(0,1),tap(0,1)),[[],[],[],['turn'],['demo']])
  // 놓아서 막힌 것도 같다. 한 번이면 처음 막힐 때 바로 다시 집을 조각을 알려 준다.
  const stuck = game(A3,'plain',1)
  assert.deepEqual(stuck.all(tray(0),tap(0,0),tap(0,0)),[[],['repick'],['frame']])
})

test('시범까지 나온 뒤 또 어긋나거나 다시 청하면 같은 시범을 다시 보여 준다', () => {
  const g = game(A4)
  g.all(tray(0),tap(0,1),tap(0,1))
  const shown = [g.demo(tap(0,1)),g.demo(hint),g.demo(tap(0,1))]
  assert.deepEqual(shown[1],shown[0])
  assert.deepEqual(shown[2],shown[0])
  assert.deepEqual([g.help.stage,g.help.misses,g.state.turns],[{ bar3:5 },{ bar3:4 },0])
})

test('모양과 방향이 같은 다른 조각을 들면 그 조각으로 단서를 잇는다', () => {
  const ones = board(area(2,1),[piece('one'),piece('one')])
  const g = game(ones)
  // 자리가 둘이라 자리 단서가 먼저고, 고를 조각이 한 가지라 견주기와 조각 단서는 건너뛴다.
  assert.deepEqual(g.helps(hint),['seat'])
  assert.equal(g.cue.piece,0)
  g.send(tray(1))
  assert.equal(g.cue.piece,1)
  assert.deepEqual(g.helps(hint),['demo'])
  assert.partialDeepStrictEqual(g.cue,{ piece:1, outline:true })
  // 한 조각을 놓으면 남은 조각과 자리를 차례로 가리킨다.
  g.send(tap(0,0))
  assert.deepEqual(g.helps(hint),['press'])
  assert.deepEqual([g.cue.piece,g.cue.point],[0,'piece'])
})

test('안내할 수는 든 조각, 가장 최근에 어긋난 조각, 판 자료의 순서로 고른다', () => {
  const start = startPlay(A5)
  assert.partialDeepStrictEqual(guideMove(A5,start),{ piece:0, at:[0,0], spins:0 })
  const held = play(A5,start,tray(1)).state
  assert.partialDeepStrictEqual(guideMove(A5,held),{ piece:1, at:[0,0], spins:0 })
  // 든 조각이 남은 풀이에 들지 않으면 다음 조각을 본다.
  const wrong = play(A3,startPlay(A3),tray(0)).state
  assert.partialDeepStrictEqual(guideMove(A3,wrong),{ piece:1, at:[0,0] })
  // 두 칸 막대가 거절된 뒤 내려놓으면 가장 최근에 어긋난 그 조각을 안내한다.
  const missed = [tray(1),turn,tap(0,0),tray(1)].reduce((state,input) => play(A5,state,input).state,start)
  assert.deepEqual([missed.held,missed.help.last],[null,1])
  assert.partialDeepStrictEqual(guideMove(A5,missed),{ piece:1, spins:1 })
  // 같은 조각에 자리가 여럿이면 덜 돌려도 되는 자리가 먼저다.
  const either = board(area(2,2),[piece('bar2',1),piece('bar2',1)])
  assert.partialDeepStrictEqual(guideMove(either,startPlay(either)),{ piece:0, turn:1, at:[0,0], spins:0 })
  // 완성할 수 없으면 안내할 수가 없다.
  const blocked = [tray(0),tap(1,0)].reduce((state,input) => play(A5,state,input).state,start)
  assert.equal(guideMove(A5,blocked),null)
})

test('걸음을 여는 시범은 전체 풀이를 순서대로 보여 주고 따라 하면 완성된다', () => {
  const follow = (puzzle,steps) => steps.reduce((state,step) => {
    const result = step.do === 'lift' ? tapTray(state,step.piece)
      : step.do === 'turn' ? Array.from({ length:step.times }).reduce(at => tapTurn(puzzle,at.state),{ state })
      : step.do === 'place' ? drag(puzzle,state,step.piece,step.at)
      : step.do === 'repick' ? drag(puzzle,state,step.piece,[-9,-9])
      : { state, events:[{ type:'look' }] }
    assert.ok(result.events?.length ?? true,JSON.stringify(step))
    assert.ok(!result.events?.some(event => event.type === 'rejected'),JSON.stringify(step))
    return result.state
  },createState(puzzle))
  const kinds = steps => steps.map(step => step.do)
  assert.deepEqual(openingDemo(A1),[{ do:'lift', piece:0 },{ do:'place', piece:0, turn:0, at:[0,0], cells:[[0,0],[1,0],[0,1],[1,1]] }])
  assert.deepEqual(kinds(openingDemo(A2)),['lift','place'])
  assert.deepEqual(openingDemo(A4).slice(0,2),[{ do:'lift', piece:0 },{ do:'turn', piece:0, times:1 }])
  assert.deepEqual(openingDemo(A5).map(step => [step.do,step.piece]),[['lift',0],['place',0],['lift',1],['place',1]])
  // 가3: 짧은 막대를 놓고, 틈을 보고, 다시 집어 긴 막대로 바꾼다.
  assert.deepEqual(openingDemo(A3),[
    { do:'lift', piece:0 },
    { do:'place', piece:0, turn:0, at:[0,0], cells:[[0,0],[1,0]] },
    { do:'look', cells:[[2,0]] },
    { do:'repick', piece:0, at:[0,0] },
    { do:'lift', piece:1 },
    { do:'place', piece:1, turn:0, at:[0,0], cells:[[0,0],[1,0],[2,0]] }
  ])
  // 걸음을 적지 않은 판은 막히는 수를 보이지 않는다. 보이라고 넘기면 보인다.
  const plainRow = board(area(3,1),[piece('bar2'),piece('bar3')],{ rotate:'none' })
  assert.deepEqual(kinds(openingDemo(plainRow)),['lift','place'])
  assert.deepEqual(kinds(openingDemo(plainRow,true)),kinds(openingDemo(A3)))
  // 짧은 막대가 놓인 채 시작하는 판은 집는 것부터다.
  assert.deepEqual(kinds(openingDemo(A3G,false)),['repick','lift','place'])
  for (const puzzle of [A1,A2,A3,A3G,A4,A5,B3]) {
    const before = JSON.stringify(puzzle)
    assert.ok(follow(puzzle,openingDemo(puzzle)).done)
    assert.equal(JSON.stringify(puzzle),before)
  }
})

test('완성하면 단서가 사라지고 그 뒤의 입력은 아무 일도 없다', () => {
  const g = game(A2,'cued')
  g.all(hint,tray(1))
  const events = g.send(tap(0,0))
  assert.deepEqual(events.map(event => event.type),['placed','completed'])
  assert.deepEqual([g.cue,g.state.done,g.help.extra],[null,true,'cue'])
  for (const input of [hint,tray(0),turn,tap(0,0),pull(1,[5,5])]) assert.deepEqual(g.send(input),[])
})
