// 진행 규칙의 검사(명세 4·6·7장, 인수 기준 A4·A11·A12의 진행 상황표). 합성 판 자료 모음으로 화면 없이 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { checkCollection } from '../app/js/core/check.js'
import { PASS_CLEAN, PROP_BOARDS, PROP_HELPED, PROP_QUITS, REVIEW_GAP, STAY_QUIET } from '../app/js/core/config.js'
import {
  afterComplete, boardOfPlay, canReplay, END, entryOf, isState, LADDER, more, moveTo, newState, nextBoard, openSteps,
  reconcile, record, replaysDemo, screenOf, startReplay, startSession, startTaster, stayOf, stepOf, stop, worksOf
} from '../app/js/core/progress.js'
import { drag, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'
import { rowOf, totals } from '../app/js/core/tally.js'
import { center, makeCollection, open, runner } from './progress-support.js'
import { area, piece } from './support.js'

const C = makeCollection()
const finished = sum => sum.cleanR0 + sum.cleanR1 + sum.cleanR3 + sum.retried1 + sum.retried3 + sum.helpCue + sum.helpDemo
// 시범 판, 함께 하는 판, 혼자 하는 첫 두 판을 도움 없이 끝내 지금 걸음의 기준을 채운다.
const pass = run => run.round('none','none','none','none')
// 지금 걸음에서 받침 판으로 넘어간다. 혼자 하는 첫 두 판에서 도움이 나온다.
const intoProp = run => run.round('none','none','cue','cue')

test('합성 판 자료 모음이 검사기를 통과하고 출발값이 명세와 같다', () => {
  assert.deepEqual(checkCollection(C,{ steps:['a1','a2','a3','a4','a5'] }),[])
  assert.deepEqual([PASS_CLEAN,PROP_HELPED,PROP_BOARDS,PROP_QUITS,REVIEW_GAP,STAY_QUIET],[2,2,2,2,2,10])
  assert.equal(LADDER.length,16)
})

test('처음 실행하면 가1의 시범 판부터 낸다', () => {
  const run = runner(C)
  assert.equal(screenOf(run.state),'map')
  assert.deepEqual(nextBoard(C,run.progress,true).entry,C.steps[0].demo)
  run.session(3)
  assert.equal(run.name,'a1 demo demo main')
  assert.equal(run.play.meet,'new')
  assert.deepEqual(run.state.today,{ chosen:3, left:3 })
  assert.equal(screenOf(run.state),'board')
})

test('보호자가 시작할 걸음을 정하면 복습 없이 그 걸음의 시범 판부터 내고 다음 놀이에는 끝내지 않은 차례부터 낸다', () => {
  const run = runner(C).move('a3').session(1)
  assert.equal(run.name,'a3 demo demo main')
  run.finish().stop().session(1)
  assert.equal(run.name,'a3 guided cued main')
  run.stop().session(1)
  assert.equal(run.name,'a3 guided cued main')
  // 앞선 장소는 하지 않았어도 열려 있고 보호자가 걸음을 되돌려도 줄지 않는다.
  assert.deepEqual(openSteps(C,run.progress),['a1','a2','a3'])
  assert.deepEqual(openSteps(C,run.stop().move('a1').progress),['a1','a2','a3'])
})

test('한 판만 하는 놀이가 이어지면 본 순서 두 판을 끝낸 다음 놀이에만 복습 판이 나온다', () => {
  const run = pass(runner(C))
  assert.equal(run.progress.step,'a2')
  const names = []
  const once = extra => {
    run.session(1)
    names.push(run.name)
    return run.finish(extra).stop()
  }
  once()
  once()
  once()
  // 복습 판만 한 다음 놀이는 본 순서의 판부터 내고, 그 판은 첫 판이어도 진도에 든다.
  once('cue')
  assert.equal(run.here('a2').helped,1)
  once()
  assert.equal(run.here('a2').clean,1)
  once()
  assert.deepEqual(names,[
    'a2 demo demo main','a2 guided cued main','a1 solo3 plain review',
    'a2 solo1 plain main','a2 solo2 plain main','a1 solo4 plain review'
  ])
  // 복습 판은 오늘 판 수에 들고 진도에는 들지 않는다.
  assert.deepEqual([run.here('a2').clean,run.here('a2').helped,run.here('a2').finished],[1,1,4])
  assert.equal(run.here('a1').finished,0)
})

test('놀이의 마지막 판에서 다음 걸음이 열리면 다음 놀이의 첫 판은 새 걸음의 시범 판이다', () => {
  const run = pass(pass(runner(C)))
  assert.equal(run.progress.step,'a3')
  assert.equal(run.progress.sinceReview,0)
  assert.equal(run.session(3).name,'a3 demo demo main')
})

test('복습 판을 그만두면 되풀이하지 않고, 복습이 두 번 나오면 같은 걸음의 목록에서 차례로 나온다', () => {
  const run = pass(runner(C)).round('none','none')
  assert.equal(run.session(2).name,'a1 solo3 plain review')
  const before = run.here('a2')
  run.stop()
  // 그만둔 복습 판은 진도와 그만둔 수에 들지 않는다.
  assert.deepEqual(run.here('a2'),before)
  assert.deepEqual([run.here('a1').quit,run.here('a1').quits],[0,0])
  assert.equal(run.session(2).name,'a2 solo1 plain main')
  run.finish('cue').more()
  assert.equal(run.name,'a2 solo2 plain main')
  run.finish('none').stop()
  assert.equal(run.session(1).name,'a1 solo4 plain review')
  // 복습 판 다음에는 본 순서를 멈춘 데서 잇는다.
  run.finish().stop()
  assert.equal(run.session(1).name,'a2 solo3 plain main')
})

test('시범 판과 함께 하는 판은 세지 않는다. 혼자 하는 첫 판에서 도움이 나오면 그 한 판만 센다', () => {
  const run = runner(C).round('demo','demo','cue')
  assert.deepEqual([run.here('a1').clean,run.here('a1').helped,run.here('a1').prop],[0,1,false])
  assert.equal(run.session(1).name,'a1 solo2 plain main')
})

test('혼자 하는 첫 두 판을 도움 없이 끝내면 세 번째 판을 기다리지 않고 다음 걸음이 열린다', () => {
  const run = runner(C).session(4).finish().more().finish().more().finish()
  assert.equal(run.progress.step,'a1')
  run.more().finish()
  assert.equal(run.progress.step,'a2')
  // 세는 값은 비우고 멈춘 자리와 기준을 채웠다는 표시는 남긴다.
  assert.deepEqual(run.here('a1'),{ ...stepOf(newState().progress,'a1'), spot:{ id:'a1-s2', variant:0 }, passed:true })
  // 남은 판이 있어도 하나 더를 골라야 새 걸음으로 넘어간다.
  assert.equal(run.name,'a1 solo2 plain main')
  assert.equal(afterComplete(C,run.state),'wrap')
  assert.equal(runner(C).session(5).finish().more().finish().more().finish().more().finish().more().name,'a2 demo demo main')
})

test('혼자 하는 첫 두 판에서 모두 도움이 나오면 바로 받침 판으로 넘어간다', () => {
  const run = intoProp(runner(C))
  assert.deepEqual([run.here('a1').clean,run.here('a1').helped,run.here('a1').prop,run.here('a1').propDone],[0,0,true,0])
  assert.equal(run.progress.step,'a1')
  // 받침 판은 혼자 하는 판 목록의 다음 판을 첫 단서와 함께 낸 것이다.
  assert.equal(run.session(1).name,'a1 solo3 cued main')
})

test('도움 없음, 도움, 도움 없음 순이면 다음 걸음이 열리고 도움, 도움 없음, 도움 순이면 받침 판으로 넘어간다', () => {
  const opened = runner(C).round('none','none','none','demo','none')
  assert.equal(opened.progress.step,'a2')
  const propped = runner(C).round('none','none','cue','none','demo')
  assert.equal(propped.progress.step,'a1')
  assert.equal(propped.here('a1').prop,true)
  assert.equal(propped.session(1).name,'a1 solo4 cued main')
})

test('받침 판 두 판을 끝내면 추가 도움이 나왔어도 단서 없는 판으로 돌아가고 새로 센다', () => {
  const run = intoProp(runner(C)).round('demo','cue')
  assert.deepEqual(run.here('a1'),{ ...stepOf(newState().progress,'a1'), spot:{ id:'a1-s3', variant:0 }, finished:6 })
  // 이 두 판으로는 다음 걸음이 열리지 않는다.
  assert.equal(run.progress.step,'a1')
  assert.equal(run.session(1).name,'a1 solo5 plain main')
  // 추가 도움 없이 끝낸 받침 판 두 판으로도 열리지 않는다.
  const clean = intoProp(runner(C)).round('none','none')
  assert.equal(clean.progress.step,'a1')
  assert.deepEqual([clean.here('a1').clean,clean.here('a1').prop],[0,false])
})

test('받침 판 한 판을 끝내고 다음 받침 판을 그만두면 같은 판을 다시 받침 판으로 낸다', () => {
  const run = intoProp(runner(C)).session(2).finish().more()
  assert.equal(run.name,'a1 solo4 cued main')
  run.stop()
  assert.deepEqual([run.here('a1').prop,run.here('a1').propDone,run.here('a1').quits],[true,1,0])
  assert.equal(run.session(2).name,'a1 solo4 cued main')
  run.finish().more()
  assert.equal(run.name,'a1 solo5 plain main')
  assert.equal(run.here('a1').prop,false)
})

test('단서 없는 판을 두 번 이어 그만두면 같은 판부터 받침 판으로 내고, 걸음을 여는 두 수는 돌아온 뒤 이어서 센다', () => {
  const run = runner(C).round('none','none','none')
  assert.equal(run.session(1).name,'a1 solo2 plain main')
  run.stop()
  assert.deepEqual([run.here('a1').quits,run.here('a1').prop],[1,false])
  assert.equal(run.session(1).name,'a1 solo2 plain main')
  run.stop()
  assert.deepEqual([run.here('a1').quits,run.here('a1').prop,run.here('a1').clean],[0,true,1])
  run.session(3)
  assert.equal(run.name,'a1 solo2 cued main')
  assert.equal(run.finish().more().name,'a1 solo3 cued main')
  assert.equal(run.finish().more().name,'a1 solo4 plain main')
  assert.equal(run.progress.step,'a1')
  run.finish()
  assert.equal(run.progress.step,'a2')
})

test('단서 없는 판을 한 번 그만두고 다시 끝낸 뒤 다음 판을 한 번 그만두면 받침 판으로 넘어가지 않는다', () => {
  const run = runner(C).round('none','none').quit().once('cue').quit()
  assert.deepEqual([run.here('a1').quits,run.here('a1').prop],[1,false])
  assert.equal(run.session(1).name,'a1 solo2 plain main')
  // 시범 판과 함께 하는 판을 그만둔 것은 이어 그만둔 수에 세지 않는다.
  const early = runner(C).quit().quit().quit()
  assert.deepEqual([early.here('a1').quits,early.here('a1').prop,early.here('a1').quit],[0,false,3])
  assert.equal(early.session(1).name,'a1 demo demo main')
})

test('도움 없이 끝낸 두 판 사이에 놀이가 끝나거나 복습 판과 그만둔 판이 있어도 다음 걸음이 열린다', () => {
  const run = pass(runner(C)).round('none','none')
  assert.equal(run.session(2).name,'a1 solo3 plain review')
  run.finish('demo').more().finish().stop()
  assert.deepEqual([run.here('a2').clean,run.here('a2').helped],[1,0])
  run.quit()
  assert.equal(run.session(1).name,'a2 solo2 plain main')
  run.finish()
  assert.equal(run.progress.step,'a3')
})

test('시범이 나온 뒤 그만두고 같은 판을 다시 시작해 도움 없이 끝내면 도움 없이 끝낸 한 판으로 센다', () => {
  const run = runner(C).round('none','none').session(1).help('demo').stop()
  assert.deepEqual([run.here('a1').clean,run.here('a1').helped],[0,0])
  run.session(2)
  assert.equal(run.name,'a1 solo1 plain main')
  assert.equal(run.play.game.help.extra,'none')
  run.finish()
  assert.deepEqual([run.here('a1').clean,run.here('a1').helped],[1,0])
  // 집계는 앞 시도가 stoppedHelped, 다시 끝낸 판이 again 묶음이다.
  const bundle = { level:'a1-s1', rev:1, mode:'plain' }
  assert.equal(rowOf(run.state.tally,{ ...bundle, meet:'new' }).stoppedHelped,1)
  assert.equal(rowOf(run.state.tally,{ ...bundle, meet:'new' }).started,1)
  assert.equal(rowOf(run.state.tally,{ ...bundle, meet:'again' }).cleanR0,1)
  run.more().finish()
  assert.equal(run.progress.step,'a2')
})

test('시범이 나온 뒤 닫았다 다시 열어 이어서 끝내면 도움이 나온 판으로 센다', () => {
  const run = runner(C).round('none','none').session(1).help('demo')
  const reopened = runner(C,reconcile(C,JSON.parse(JSON.stringify(run.state)))).finish()
  assert.deepEqual([reopened.here('a1').clean,reopened.here('a1').helped],[0,1])
  assert.equal(rowOf(reopened.state.tally,{ level:'a1-s1', rev:1, mode:'plain', meet:'new' }).helpDemo,1)
})

test('본 순서의 판을 그만두면 그 차례에 같은 판을 같은 방식으로 처음 상태에서 다시 낸다', () => {
  const run = runner(C).move('a5').round('none','none').session(1)
  assert.equal(run.name,'a5 solo1 plain main')
  const before = run.here('a5')
  run.input((board,game) => tapTray(game,0)).input((board,game) => tapBoard(board,game,[0.5,0.5])).stop()
  // 걸음을 여는 두 수와 자리는 그대로고 보호자 표시를 위한 수는 하나 는다.
  assert.deepEqual(run.here('a5'),{ ...before, retry:before.spot, quit:1, quits:1 })
  run.session(1)
  assert.equal(run.name,'a5 solo1 plain main')
  assert.equal(run.play.meet,'again')
  assert.deepEqual(run.play.game,open(run.board,'plain'))
  // 함께 하는 판도 같은 방식으로 다시 낸다.
  const guided = runner(C).once().quit().session(1)
  assert.equal(guided.name,'a1 guided cued main')
})

test('그만둔 본 순서의 판은 그 사이 복습이 같은 목록에서 앞으로 가도 같은 판을 같은 도움으로 다시 낸다', () => {
  // 가1을 통과한 뒤 되돌아가 받침 판까지 그만두고, 가2에서 두 판을 끝내 가1의 복습이 나오게 한다.
  const run = pass(runner(C)).move('a1').quit().quit().session(1)
  const stuck = run.name
  assert.match(stuck,/^a1 solo\d cued main$/)
  const board = [run.play.id,run.play.variant]
  run.stop().move('a2').round('none','none').session(1)
  // 복습은 멈춘 자리의 판을 내고, 그만둬도 되풀이하지 않는다.
  assert.match(run.name,/^a1 solo\d plain review$/)
  assert.deepEqual([run.play.id,run.play.variant],board)
  run.stop().move('a1').session(1)
  assert.equal(run.name,stuck)
  // 그 판을 끝내면 복습이 옮겨 둔 자리에서 잇는다. 복습이 두 판 앞서 갔어도 되돌아가지 않는다.
  const ahead = run.here('a1').spot
  run.finish().stop()
  assert.deepEqual([run.here('a1').spot,run.here('a1').retry],[ahead,null])
  assert.notDeepEqual(ahead,{ id:board[0], variant:board[1] })
})

test('저장되는 글자에는 무엇을 먼저 했는지가 남지 않는다', () => {
  const text = (...steps) => {
    const run = runner(C)
    for (const step of steps) run.move(step).once()
    return JSON.stringify(run.move('a3').state)
  }
  assert.equal(text('a1','a2'),text('a2','a1'))
})

test('불러올 때 허용하지 않은 필드와 등록되지 않은 원판을 버리고, 지난 개정과 뺀 원판의 기록은 남긴다', () => {
  const run = runner(C).round('none','none').session(2)
  const dirty = structuredClone(run.state)
  dirty.note = '문장'
  dirty.progress.note = '문장'
  dirty.progress.met.push('자유 문장','a1-s99/1/0','a1-s1/9/0','a1-s1/1/9')
  dirty.play.note = dirty.play.game.note = dirty.play.game.pieces[0].note = '문장'
  dirty.progress.works['a1-d1'].note = '문장'
  dirty.tally.push({ ...dirty.tally[0], level:'a1-s99' })
  assert.ok(isState(dirty))
  assert.deepEqual(reconcile(C,dirty),run.state)
  // 원판을 빼면서 등록해 두었거나 개정 번호를 올렸으면 지난 줄과 만난 배치와 작품이 남는다.
  const later = makeCollection(undefined,collection => {
    collection.puzzles.find(({ id }) => id === 'a1-g1').rev = 3
    collection.retired = [{ id:'a1-d9', rev:1 }]
  })
  const old = structuredClone(runner(C).round('none','none').state)
  old.tally.push({ ...old.tally[0], level:'a1-d9' })
  old.progress.met.push('a1-d9/1/0')
  old.progress.works['a1-d9'] = structuredClone(old.progress.works['a1-d1'])
  const kept = reconcile(later,old)
  assert.deepEqual([kept.tally.length,kept.progress.met.length,Object.keys(kept.progress.works)],[3,3,['a1-d1','a1-d9','a1-g1']])
})

test('진행 중인 판의 시작이나 결과가 집계에 없으면 그 판만 비우고, 맛보기는 그대로 잇는다', () => {
  const run = runner(C).round('none','none').session(2)
  const { id } = run.play
  const without = state => reconcile(C,{ ...state, tally:state.tally.filter(({ level }) => level !== id) })
  const kept = without(run.state)
  assert.deepEqual([kept.play,kept.today,kept.progress],[null,null,run.progress])
  // 같은 묶음의 시작이 모두 끝난 줄뿐이어도 같다. 그대로 두면 그만둘 때 합이 시작을 넘는다.
  const ended = structuredClone(run.state)
  ended.tally.find(({ level }) => level === id).cleanR0 = 1
  assert.equal(reconcile(C,ended).play,null)
  assert.ok(reconcile(C,run.state).play)
  run.finish()
  assert.ok(reconcile(C,run.state).play)
  assert.equal(without(run.state).play,null)
  const taster = runner(C).taster(0)
  assert.ok(reconcile(C,taster.state).play)
})

test('받침 도중 보호자가 다른 걸음을 열었다가 되돌리면 받침 상태와 멈춘 자리가 그대로다', () => {
  const run = intoProp(runner(C).move('a2')).once()
  const kept = run.here('a2')
  assert.deepEqual([kept.prop,kept.propDone],[true,1])
  run.move('a4')
  assert.equal(run.session(1).name,'a4 demo demo main')
  run.finish().stop().move('a2')
  assert.deepEqual(run.here('a2'),kept)
  assert.equal(run.session(1).name,'a2 solo4 cued main')
  // 이미 지금 걸음인 걸음을 다시 고르거나 만들지 않은 걸음을 고르면 아무것도 바뀌지 않는다.
  const still = run.stop().state
  assert.equal(moveTo(C,still,'a2'),still)
  assert.equal(moveTo(C,still,'b1'),still)
})

test('통과한 걸음으로 되돌아가면 세는 값이 비어 있어 도움이 나온 한 판으로는 다시 밀려나지 않는다', () => {
  const run = pass(runner(C).move('a3'))
  assert.equal(run.progress.step,'a4')
  run.move('a3').once('cue')
  assert.equal(run.progress.step,'a3')
  assert.deepEqual([run.here('a3').clean,run.here('a3').helped,run.here('a3').passed],[0,1,true])
  // 해 본 걸음은 멈춘 데서 잇고, 다시 기준을 채우면 다음 걸음으로 간다.
  assert.equal(run.session(2).name,'a3 solo4 plain main')
  run.finish().more().finish()
  assert.equal(run.progress.step,'a4')
})

test('기준을 채운 앞선 걸음이 없으면 복습을 건너뛴다', () => {
  const run = runner(C).move('a4').round('none','none','cue')
  assert.equal(run.progress.sinceReview,REVIEW_GAP)
  assert.equal(run.session(1).name,'a4 solo2 plain main')
  // 지금 걸음보다 뒤의 걸음은 기준을 채웠어도 복습으로 내지 않는다.
  const back = pass(runner(C).move('a4')).move('a2').round('none','none')
  assert.equal(back.session(1).name,'a2 solo1 plain main')
})

test('가1의 기준을 채운 뒤 보호자가 가4를 열어 두 판을 끝내면 다음 놀이의 복습 판은 가1 목록에서 나온다', () => {
  const run = pass(runner(C)).move('a4').round('none','none')
  assert.equal(run.session(1).name,'a1 solo3 plain review')
  // 걸음을 옮긴 다음 놀이는 복습 없이 그 걸음에서 시작한다.
  const moved = pass(pass(runner(C))).round('none','none').move('a5')
  assert.equal(moved.session(1).name,'a5 demo demo main')
})

test('혼자 하는 판 목록을 다 돌면 처음부터 다시 낸다', () => {
  const run = intoProp(runner(C).move('a4')).round('none','none','cue','cue')
  assert.equal(run.session(1).name,'a4 solo1 cued main')
  assert.equal(run.play.meet,'again')
})

test('만든 마지막 걸음의 기준을 채우면 기준을 채운 걸음을 앞에서부터 돌아가며 각 목록의 다음 판을 낸다', () => {
  const run = pass(pass(runner(C).move('a4')))
  assert.equal(run.progress.step,'b1')
  assert.equal(run.progress.far,'b1')
  // 만들지 않은 장소는 보이지 않는다.
  assert.deepEqual(openSteps(C,run.progress),['a1','a2','a3','a4','a5'])
  const steps = run.progress.steps
  run.session(3)
  assert.equal(run.name,'a4 solo3 plain review')
  // 만나지 않은 판도 나온다.
  assert.equal(run.play.meet,'new')
  assert.equal(run.finish('demo').more().name,'a5 solo3 plain review')
  assert.equal(run.finish('demo').more().name,'a4 solo4 plain review')
  run.stop()
  // 그만둬도 되풀이하지 않고 다음 놀이는 저장해 둔 다음 차례부터 잇는다. 오늘 판 수와 마무리는 그대로다.
  assert.equal(run.session(2).name,'a5 solo4 plain review')
  assert.deepEqual(run.state.today,{ chosen:2, left:2 })
  assert.equal(run.stop().session(2).name,'a4 solo5 plain review')
  assert.equal(afterComplete(C,run.finish().state),'choose')
  assert.equal(afterComplete(C,run.more().finish().state),'wrap')
  run.stop()
  // 복습, 받침, 다음 걸음 세기, 보호자 표시가 없다. 바뀌는 것은 멈춘 자리뿐이다.
  for (const step of ['a4','a5']) assert.deepEqual({ ...run.here(step), spot:null },{ ...steps[step], spot:null })
  assert.equal(run.progress.sinceReview,0)
  assert.equal(stayOf(C,run.progress).flag,false)
  assert.equal(run.progress.step,'b1')
})

test('완주 뒤 보호자가 고른 걸음의 본 순서로 돌아가고, 다시 완주하면 저장해 둔 차례부터 잇는다', () => {
  const run = pass(pass(runner(C).move('a4'))).once()
  assert.equal(run.progress.cycle,'a5')
  assert.equal(run.move('a2').session(1).name,'a2 demo demo main')
  // 이미 기준을 채운 마지막 걸음을 골라도 그 걸음의 본 순서로 돌아간다.
  run.stop().move('a5')
  assert.equal(run.session(2).name,'a5 solo3 plain main')
  run.finish().more().finish().stop()
  assert.equal(run.progress.step,'b1')
  assert.equal(run.session(1).name,'a5 solo5 plain review')
  assert.equal(run.stop().session(1).name,'a4 solo4 plain review')
})

test('걸음이 더해진 자료로 바뀌면 완주한 채였으면 새 걸음의 시범 판부터 내고 보호자가 고른 걸음에는 머문다', () => {
  const small = makeCollection(['a1','a2','a3','a4'])
  const done = pass(runner(small).move('a4'))
  assert.equal(done.progress.step,'a5')
  assert.deepEqual(openSteps(small,done.progress),['a1','a2','a3','a4'])
  assert.equal(done.session(1).name,'a4 solo3 plain review')
  done.stop()
  const grown = runner(C,reconcile(C,done.state))
  assert.equal(grown.session(1).name,'a5 demo demo main')
  // 보호자가 만든 마지막 걸음을 고른 채였으면 그 걸음의 본 순서를 멈춘 데서 잇는다.
  const chosen = done.move('a4')
  assert.equal(chosen.session(1).name,'a4 solo4 plain main')
  const kept = runner(C,reconcile(C,chosen.stop().state))
  assert.equal(kept.progress.step,'a4')
  assert.equal(kept.session(1).name,'a4 solo4 plain main')
})

test('사다리의 마지막 걸음까지 채우면 지금 걸음이 끝이 되고 계속 돌아가며 낸다', () => {
  const state = newState()
  const last = makeCollection(['a5'],collection => {
    collection.steps[0].step = 'd4'
    for (const puzzle of collection.puzzles) if (puzzle.step === 'a5') puzzle.step = 'd4'
  })
  const run = pass(runner(last,reconcile(last,state)))
  assert.equal(run.progress.step,END)
  assert.equal(run.session(1).play.cause,'review')
  assert.ok(isState(JSON.parse(JSON.stringify(run.state))))
})

test('열 판까지는 보호자 표시가 없고 열한 판째에도 다음 걸음이 열리지 않았으면 표시가 생긴다', () => {
  const run = runner(C)
  const before = stayOf(C,run.progress)
  assert.deepEqual(before,{ flag:false, played:0, quit:0, next:'a2', prev:null })
  // 시범, 함께, 혼자 하는 판과 받침 판을 모두 도움을 받아 끝낸다.
  for (let i = 0; i < STAY_QUIET; i++) run.once('cue')
  assert.deepEqual(stayOf(C,run.progress),{ flag:false, played:10, quit:0, next:'a2', prev:null })
  // 받침을 두 번 거치며 목록을 한 바퀴 돌았다.
  assert.equal(run.session(1).name,'a1 solo1 plain main')
  run.finish('cue')
  assert.deepEqual(stayOf(C,run.progress),{ flag:true, played:11, quit:0, next:'a2', prev:null })
  // 아이 화면은 그대로다. 표시가 생겨도 다음에 낼 판은 규칙대로다.
  assert.equal(run.stop().session(1).name,'a1 solo2 plain main')
  // 표시는 보호자가 다른 걸음으로 옮기면 사라지고 되돌아오면 그 걸음에서 센 수로 다시 정한다.
  run.stop().move('a2')
  assert.deepEqual(stayOf(C,run.progress),{ flag:false, played:0, quit:0, next:'a3', prev:'a1' })
  assert.equal(stayOf(C,run.move('a1').progress).flag,true)
  // 다음 걸음이 열리면 사라진다.
  run.round('none','none')
  assert.equal(run.progress.step,'a2')
  assert.equal(stayOf(C,run.progress).flag,false)
  assert.equal(stayOf(C,run.move('a1').progress).flag,false)
  assert.equal(stayOf(C,run.move('a5').progress).next,null)
})

test('시범 판이나 같은 판을 계속 그만둬도 그만둔 판을 세므로 열한 판째에 표시가 생긴다', () => {
  const demo = runner(C)
  for (let i = 0; i < STAY_QUIET; i++) demo.quit()
  assert.equal(stayOf(C,demo.progress).flag,false)
  assert.deepEqual(stayOf(C,demo.quit().progress),{ flag:true, played:11, quit:11, next:'a2', prev:null })
  assert.equal(demo.session(1).name,'a1 demo demo main')
  const solo = runner(C).round('none','none')
  for (let i = 0; i < 8; i++) solo.quit()
  assert.equal(stayOf(C,solo.progress).flag,false)
  assert.deepEqual(stayOf(C,solo.quit().progress),{ flag:true, played:11, quit:9, next:'a2', prev:null })
  // 받침 판을 그만둔 것은 받침의 수에도 이어 그만둔 수에도 세지 않는다.
  assert.deepEqual([solo.here('a1').prop,solo.here('a1').propDone,solo.here('a1').quits],[true,0,0])
  assert.equal(solo.session(1).name,'a1 solo1 cued main')
})

test('열한 판째에서 다음 걸음이 열리면 표시하지 않는다', () => {
  const run = runner(C).round('none','none','none').quit().quit().quit().quit().quit().round('none','none')
  assert.equal(stayOf(C,run.progress).played,10)
  assert.equal(stayOf(C,run.progress).flag,false)
  assert.equal(run.session(1).name,'a1 solo4 plain main')
  run.finish()
  assert.equal(run.progress.step,'a2')
  assert.equal(stayOf(C,run.progress).flag,false)
  assert.deepEqual([run.here('a1').finished,run.here('a1').quit],[0,0])
})

test('복습 판, 다시 하기, 맛보기 판은 여러 번 해도 표시와 받침과 복습 사이의 수에 영향이 없다', () => {
  const run = pass(runner(C)).round('none','cue')
  const here = run.here('a2')
  const stay = stayOf(C,run.progress)
  assert.equal(run.session(1).name,'a1 solo3 plain review')
  run.help('demo').stop()
  assert.equal(run.progress.sinceReview,0)
  for (let i = 0; i < 4; i++) {
    run.replay('a1-d1').stop().replay('a1-s1').finish('demo').stop()
    run.taster(i % 3).stop().taster(i % 3).finish('cue').stop()
  }
  assert.deepEqual(run.here('a2'),here)
  assert.deepEqual(stayOf(C,run.progress),stay)
  assert.deepEqual({ ...run.here('a1'), spot:null },{ ...stepOf(newState().progress,'a1'), passed:true })
  assert.equal(run.progress.sinceReview,0)
  assert.equal(run.session(1).name,'a2 solo1 plain main')
})

test('남은 판이 있으면 하나 더와 그만을 고르고 없으면 마무리로 간다. 완료는 한 번만 반영한다', () => {
  const run = runner(C).session(2)
  assert.equal(afterComplete(C,run.state),null)
  // 아무 일도 없던 입력은 상태를 바꾸지 않는다.
  assert.equal(record(C,run.state,tapTurn(run.board,run.play.game).state),run.state)
  // 끝내지 않은 판에서는 하나 더가 되지 않는다.
  assert.equal(more(C,run.state,open),run.state)
  run.finish()
  assert.equal(screenOf(run.state),'complete')
  assert.equal(run.play.applied,true)
  assert.deepEqual(run.state.today,{ chosen:2, left:1 })
  assert.equal(afterComplete(C,run.state),'choose')
  // 완료를 거듭 알리거나 끝난 판에 입력이 더 와도 바뀌지 않는다.
  const done = run.state
  assert.equal(record(C,done,done.play.game),done)
  assert.equal(record(C,done,{ ...done.play.game, turns:9 }),done)
  // 판이 있는 동안에는 새 놀이, 다시 하기, 맛보기, 걸음 이동을 시작할 수 없다.
  assert.equal(startSession(C,done,3,open),done)
  assert.equal(startReplay(C,done,'a1-d1',open),done)
  assert.equal(startTaster(C,done,0,open),done)
  assert.equal(moveTo(C,done,'a3'),done)
  run.more()
  assert.equal(run.name,'a1 guided cued main')
  assert.deepEqual(run.state.today,{ chosen:2, left:1 })
  run.finish()
  assert.deepEqual(run.state.today,{ chosen:2, left:0 })
  assert.equal(afterComplete(C,run.state),'wrap')
  assert.equal(more(C,run.state,open),run.state)
  run.stop()
  assert.deepEqual([run.state.play,run.state.today,screenOf(run.state)],[null,null,'map'])
  const sum = totals(run.state.tally)
  assert.deepEqual([sum.started,finished(sum),sum.stopped + sum.stoppedHelped],[2,2,0])
  assert.equal(stop(C,run.state),run.state)
})

test('완료 장면에서 그만을 고르면 그만둔 횟수에 들지 않고 판 도중에 그만두면 그만둔 판 1회다', () => {
  const chosen = runner(C).session(3).finish('cue').stop()
  assert.deepEqual([chosen.state.play,chosen.state.today],[null,null])
  assert.deepEqual([chosen.here('a1').finished,chosen.here('a1').quit],[1,0])
  assert.equal(totals(chosen.state.tally).stopped + totals(chosen.state.tally).stoppedHelped,0)
  // 도움 여부와 상관없이 같은 결말이다.
  assert.equal(afterComplete(C,runner(C).session(3).finish('demo').state),afterComplete(C,runner(C).session(3).finish().state))
  const quit = runner(C).session(3).finish().more().help('cue').stop()
  assert.deepEqual([quit.state.play,quit.state.today],[null,null])
  assert.deepEqual([quit.here('a1').finished,quit.here('a1').quit],[1,1])
  assert.equal(rowOf(quit.state.tally,{ level:'a1-g1', rev:1, mode:'cued', meet:'new' }).stoppedHelped,1)
  // 판 수가 맞지 않으면 놀이를 시작하지 않는다.
  for (const count of [0,-1,1.5,'2',undefined]) assert.equal(startSession(C,quit.state,count,open),quit.state)
})

test('판을 끝내면 원판마다 가장 최근에 완성한 모양이 남고 변형을 끝내면 그 자리의 모양이 바뀐다', () => {
  const run = runner(C).round('none','none','cue')
  assert.deepEqual(run.progress.works['a1-s1'],{ rev:1, variant:0, placed:[{ shape:'square', turn:0, at:[0,0] }], fixed:[] })
  run.once()
  // 같은 원판의 변형이므로 자리 하나의 모양만 바뀐다. 도움을 받았든 아니든 남는다.
  assert.equal(run.progress.works['a1-s1'].variant,1)
  assert.deepEqual(worksOf(run.progress,'a1').map(work => work.id),['a1-d1','a1-g1','a1-s1'])
  assert.deepEqual(worksOf(run.progress,'a2'),[])
  // 그만둔 판은 모양을 남기지 않는다.
  assert.equal(run.quit().progress.works['a1-s2'],undefined)
  // 고정 조각과 남는 조각이 있는 판. 놓은 조각만 placed에 든다.
  const withFixed = makeCollection(['a1'],collection => {
    const demo = collection.puzzles.find(item => item.id === 'a1-d1')
    Object.assign(demo,{ cells:area(3,2), fixed:[piece('corner',0,[0,0])], pieces:[piece('one'),piece('corner',2)] })
    collection.steps[0].demo.tray = [0,1]
  })
  assert.deepEqual(runner(withFixed).once().progress.works['a1-d1'],{
    rev:1, variant:0, placed:[{ shape:'corner', turn:2, at:[1,0] }], fixed:[{ shape:'corner', turn:0, at:[0,0] }]
  })
})

test('다시 하기는 가장 최근 배치를 단서 없이 내고 최근 모양과 집계만 바꾼다', () => {
  const run = runner(C).round('none','none','none').once('cue')
  const before = run.state
  assert.equal(canReplay(C,run.progress,'a1-s1'),true)
  assert.equal(canReplay(C,run.progress,'a1-s2'),false)
  assert.equal(startReplay(C,before,'a1-s2',open),before)
  run.replay('a1-s1')
  assert.equal(run.name,'a1 solo2 plain replay')
  assert.deepEqual([run.play.meet,run.state.today],['again',null])
  // 시범 판과 함께 하는 판의 배치도 단서 없이 낸다.
  assert.equal(runner(C,before).replay('a1-g1').name,'a1 guided plain replay')
  run.input((board,game) => tapTray(game,0)).input((board,game) => drag(board,game,0,[0,0]))
  assert.equal(afterComplete(C,run.state),'place')
  assert.equal(more(C,run.state,open),run.state)
  run.stop()
  // 오늘 판 수, 진도, 다음 놀이의 첫 판은 그대로다.
  assert.deepEqual({ ...run.progress, works:null },{ ...before.progress, works:null })
  assert.deepEqual(nextBoard(C,run.progress,true),nextBoard(C,before.progress,true))
  const row = rowOf(run.state.tally,{ level:'a1-s1', rev:1, mode:'plain', meet:'again' })
  assert.deepEqual([row.started,row.cleanR0],[1,1])
  // 도중에 그만두면 집계에만 남는다.
  const quit = runner(C,before).replay('a1-d1').help('cue').stop()
  assert.deepEqual(quit.progress,before.progress)
  assert.equal(rowOf(quit.state.tally,{ level:'a1-d1', rev:1, mode:'plain', meet:'again' }).stoppedHelped,1)
})

test('개정이 다르거나 없어진 배치의 작품은 남지만 다시 하기는 되지 않는다', () => {
  const state = runner(C).round('none','none','none').state
  const revised = makeCollection(undefined,collection => { collection.puzzles.find(item => item.id === 'a1-d1').rev = 2 })
  const dropped = makeCollection(undefined,collection => { collection.steps[0].solo.shift() })
  const kept = reconcile(revised,state)
  assert.deepEqual(kept.progress.works,state.progress.works)
  assert.equal(canReplay(revised,kept.progress,'a1-d1'),false)
  assert.equal(canReplay(revised,kept.progress,'a1-g1'),true)
  assert.equal(canReplay(dropped,reconcile(dropped,state).progress,'a1-s1'),false)
  assert.equal(entryOf(dropped,'a1-s1',0),null)
  assert.deepEqual(entryOf(C,'a1-s1',0),C.steps[0].solo[0])
})

test('맛보기는 세 판 가운데 고른 판부터 남은 판을 차례로 내고 결과를 남기지 않는다', () => {
  const run = pass(runner(C)).round('none','cue')
  const before = run.state
  run.taster(0)
  assert.equal(run.name,'taster1 plain taster')
  assert.deepEqual([run.play.meet,run.state.today,screenOf(run.state)],[null,null,'board'])
  assert.equal(afterComplete(C,run.finish('demo').state),'choose')
  assert.equal(screenOf(run.state),'complete')
  assert.equal(run.more().name,'taster2 plain taster')
  assert.equal(afterComplete(C,run.finish().state),'choose')
  assert.equal(run.more().name,'taster3 plain taster')
  // 진행 중인 판만 두고 집계, 만난 배치, 작품, 본 순서, 복습, 오늘 판 수는 시작 전과 같다.
  assert.deepEqual({ ...run.state, play:null },before)
  assert.equal(afterComplete(C,run.finish().state),'wrap')
  assert.equal(more(C,run.state,open),run.state)
  assert.deepEqual(run.stop().state,before)
  // 도중에 그만둬도 남지 않는다. 마지막 판을 골라 열면 끝난 뒤 고르는 화면이 없다.
  assert.deepEqual(runner(C,before).taster(1).input((board,game) => tapTray(game,0)).stop().state,before)
  assert.equal(afterComplete(C,runner(C,before).taster(2).finish().state),'wrap')
  assert.equal(startTaster(C,before,3,open),before)
})

test('다시 열 화면은 끝내지 않은 판, 완료 장면, 지도 가운데 하나이고 시범 판은 놓은 조각이 없으면 시범을 다시 보여 준다', () => {
  const run = runner(C).move('a5')
  assert.equal(screenOf(run.state),'map')
  run.session(1).input((board,game) => tapTray(game,1)).input(tapTurn)
  assert.equal(screenOf(run.state),'board')
  assert.equal(replaysDemo(run.play),true)
  run.input(tapTurn).input(tapTurn).input(tapTurn).input((board,game) => tapBoard(board,game,center([0,0])))
  assert.equal(replaysDemo(run.play),false)
  run.finish()
  assert.equal(screenOf(run.state),'complete')
  assert.equal(replaysDemo(run.play),false)
  assert.equal(screenOf(run.stop().state),'map')
  // 처음부터 놓인 조각은 아이가 놓은 것이 아니다. 시범 판이 아니면 다시 보여 줄 시범이 없다.
  const guided = runner(C).move('a3').once().session(1)
  assert.equal(guided.name,'a3 guided cued main')
  assert.equal(replaysDemo(guided.play),false)
  assert.equal(replaysDemo({ ...guided.play, mode:'demo' }),true)
})

test('놀이 상태에 help.extra가 없으면 받지 않는다', () => {
  const bare = board => ({ ...open(board,'plain'), help:undefined })
  assert.throws(() => startSession(C,newState(),1,bare),TypeError)
  const run = runner(C).session(1)
  assert.throws(() => record(C,run.state,{ ...run.play.game, help:{ extra:'hint' } }),TypeError)
  assert.throws(() => record(C,run.state,{ ...run.play.game, held:5 }),TypeError)
  // help의 다른 필드는 그대로 둔다.
  const game = { ...run.play.game, help:{ extra:'cue', anything:[1,{ deep:true }] } }
  assert.equal(record(C,run.state,game).play.game,game)
})

test('불러온 상태를 판 자료 모음에 맞춘다. 멈춘 자리는 원판 ID와 변형 번호로 찾는다', () => {
  const run = runner(C).round('none','none','cue').session(1)
  assert.equal(run.name,'a1 solo2 plain main')
  const state = run.stop().state
  // 목록의 순서가 바뀌어도 같은 판을 낸다.
  const shuffled = makeCollection(undefined,collection => { collection.steps[0].solo.reverse() })
  assert.deepEqual(nextBoard(shuffled,reconcile(shuffled,state).progress).entry,C.steps[0].solo[1])
  // 개정 번호만 바뀌었으면 같은 자리에서 새 개정을 낸다.
  const revised = makeCollection(undefined,collection => { collection.puzzles.find(item => item.id === 'a1-s1').rev = 3 })
  const again = runner(revised,reconcile(revised,state)).session(1)
  assert.equal(again.name,'a1 solo2 plain main')
  assert.deepEqual([again.play.rev,again.play.meet],[3,'new'])
  // 혼자 하는 판이 없어졌으면 목록의 처음부터 낸다.
  const gone = makeCollection(undefined,collection => { collection.steps[0].solo.splice(1,1) })
  assert.equal(runner(gone,reconcile(gone,state)).session(1).name,'a1 solo1 plain main')
  // 함께 하는 판이 없어졌으면 지금의 함께 하는 판을 낸다.
  const guided = runner(C).once().state
  const swapped = makeCollection(undefined,collection => { collection.steps[0].guided = { ...collection.steps[0].guided, variant:1 } })
  assert.deepEqual(nextBoard(swapped,reconcile(swapped,guided).progress).entry,swapped.steps[0].guided)
  assert.equal(nextBoard(swapped,reconcile(swapped,guided).progress).mode,'cued')
})

test('개정이 바뀐 판의 끝내지 못한 배치는 버리고 다른 진행과 집계와 작품은 남긴다', () => {
  const run = runner(C).session(3).finish().more().input((board,game) => tapTray(game,0))
  const revised = makeCollection(undefined,collection => { collection.puzzles.find(item => item.id === 'a1-g1').rev = 2 })
  assert.equal(boardOfPlay(revised,run.play),null)
  const kept = reconcile(revised,run.state)
  assert.deepEqual(kept,{ ...run.state, play:null, today:null })
  assert.equal(screenOf(kept),'map')
  // 시작만 남고 완료로도 그만둠으로도 세지 않는다.
  const sum = totals(kept.tally,row => row.level === 'a1-g1')
  assert.deepEqual([sum.started,finished(sum),sum.stopped + sum.stoppedHelped],[1,0,0])
  // 바뀌지 않은 판은 그대로 잇는다.
  assert.deepEqual(reconcile(C,run.state),run.state)
  // 조각 수가 달라졌거나 목록에서 빠진 판도 버린다.
  const fewer = makeCollection(undefined,collection => { collection.puzzles.find(item => item.id === 'a1-g1').pieces.pop() })
  assert.equal(reconcile(fewer,run.state).play,null)
  const unlisted = makeCollection(undefined,collection => { collection.steps[0].guided = { ...collection.steps[0].demo } })
  assert.equal(reconcile(unlisted,run.state).play,null)
  // 낼 판이 없는 채로 남지 않는다.
  const other = makeCollection(['a4','a5'])
  assert.equal(nextBoard(other,newState().progress),null)
  assert.equal(reconcile(other,newState()).progress.step,'a4')
  assert.equal(reconcile(other,newState()).progress.far,'a4')
})

test('상태의 형식이 맞지 않으면 가려낸다', () => {
  const good = JSON.parse(JSON.stringify(pass(runner(C)).session(2).finish().more().help('cue').state))
  assert.ok(isState(good))
  assert.ok(isState(newState()))
  const broken = change => {
    const copy = structuredClone(good)
    change(copy)
    return isState(copy)
  }
  for (const change of [
    state => { state.progress.step = 'z9' },
    state => { state.progress.far = 'a1' },
    state => { state.progress.steps.a1.clean = -1 },
    state => { state.progress.steps.a1.spot = { id:'a1', variant:0 } },
    state => { state.progress.steps.a1.spot.variant = 8 },
    state => { state.progress.steps.zz = state.progress.steps.a1 },
    state => { state.progress.cycle = 'end' },
    state => { state.progress.met.push(state.progress.met[0]) },
    state => { state.progress.works['a1-d1'].placed[0].shape = 'star' },
    state => { state.progress.works['a1-d1'].placed[0].at = [0] },
    state => { delete state.progress.sinceReview },
    state => { state.play.mode = 'hint' },
    state => { state.play.cause = 'review'; state.play.mode = 'cued' },
    state => { state.play.meet = null },
    state => { state.play.applied = true },
    state => { state.play.game.help.extra = 'lots' },
    state => { delete state.play.game.help },
    state => { state.play.game.pieces[0].turn = 4 },
    state => { state.play.game.held = 9 },
    state => { state.play.game.rejects = 1.5 },
    state => { state.today = null },
    state => { state.today.left = 0 },
    state => { state.today.left = 3 },
    state => { state.play = null },
    state => { state.tally[0].started = 0 },
    state => { state.tally.push({ ...state.tally[0] }) },
    state => { state.tally[0].note = 'x' },
    state => { state.tally = {} }
  ]) assert.equal(broken(change),false,String(change))
  for (const value of [null,[],'{}',7,{}]) assert.equal(isState(value),false)
})
