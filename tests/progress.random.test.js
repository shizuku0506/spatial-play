// 무작위 순서의 검사(인수 기준 A6, A12, 기술 구조의 집계 불변식). 끝냄, 도움, 그만둠, 다시 열기, 걸음 이동, 다시 하기, 맛보기를
// 씨앗이 정한 순서로 섞어 돌리며 집계 불변식, 결과가 빠지거나 두 번 세어지지 않음, 저장했다 되살린 상태가 같음을 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PASS_CLEAN, PROP_BOARDS, PROP_HELPED, PROP_QUITS, REVIEW_GAP, STAY_QUIET } from '../app/js/core/config.js'
import {
  afterComplete, canReplay, isState, newState, nextBoard, record, screenOf, stayOf, stop
} from '../app/js/core/progress.js'
import { drag, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'
import { createStore, STATE_KEY } from '../app/js/core/store.js'
import { EXTRAS, registryOf, tallyProblems, totals } from '../app/js/core/tally.js'
import { makeCollection, runner } from './progress-support.js'
import { dice } from './support.js'

const C = makeCollection()
const REGISTRY = registryOf(C)
const MADE = C.steps.map(item => item.step)
const results = sum => sum.cleanR0 + sum.cleanR1 + sum.cleanR3 + sum.retried1 + sum.retried3 + sum.helpCue + sum.helpDemo
const quits = sum => sum.stopped + sum.stoppedHelped
const stepOfId = id => C.puzzles.find(item => item.id === id).step

function mockStorage() {
  const data = new Map()
  const box = {
    refuse:false,
    getItem:key => data.has(key) ? data.get(key) : null,
    setItem(key,value) {
      if (box.refuse) throw new Error('쓸 수 없다')
      data.set(key,value)
    }
  }
  return box
}

// 어느 때의 상태든 지켜야 하는 것.
function inspect(state,note) {
  const { progress, play, today, tally } = state
  assert.ok(isState(JSON.parse(JSON.stringify(state))),note)
  assert.deepEqual(tallyProblems(tally,REGISTRY),[],note)
  // 시작한 판은 끝냈거나 그만둔 결과가 하나씩 있다. 끝내지 않은 판 하나만 결과가 없다.
  const sum = totals(tally)
  const unfinished = play && play.cause !== 'taster' && !play.applied ? 1 : 0
  assert.equal(sum.started - results(sum) - quits(sum),unfinished,note)
  for (const row of tally) {
    const open = row.started - results(row) - quits(row)
    const mine = unfinished && row.level === play.id && row.rev === play.rev && row.mode === play.mode && row.meet === play.meet
    assert.equal(open,mine ? 1 : 0,note)
  }
  // 지도의 모양은 끝낸 판이 있는 원판마다 하나다.
  const ended = [...new Set(tally.filter(row => results(row) > 0).map(row => row.level))].sort()
  assert.deepEqual(Object.keys(progress.works).sort(),ended,note)
  // 만남 구분 new는 배치마다 처음 한 번뿐이다.
  const firsts = totals(tally,row => row.meet === 'new').started
  assert.equal(firsts,progress.met.length,note)
  for (const row of tally) assert.ok(progress.met.some(mark => mark.startsWith(`${row.level}/${row.rev}/`)),note)
  // 맛보기 판은 어디에도 남지 않는다.
  assert.ok(tally.every(row => row.level.startsWith('a')) && progress.met.every(mark => mark.startsWith('a')),note)
  // 걸음마다 세는 값은 기준에 닿는 순간 정해지고 비워진다.
  for (const [step,mine] of Object.entries(progress.steps)) {
    assert.ok(MADE.includes(step),note)
    assert.ok(mine.clean < PASS_CLEAN && mine.helped < PROP_HELPED && mine.quits < PROP_QUITS && mine.propDone < PROP_BOARDS,note)
    assert.ok(mine.prop || mine.propDone === 0,note)
  }
  assert.ok(progress.sinceReview <= REVIEW_GAP,note)
  // 낼 판이 늘 있다. 보호자 표시는 만든 지금 걸음에서 센 수로만 정한다.
  assert.ok(nextBoard(C,progress,true) && nextBoard(C,progress),note)
  const here = progress.steps[progress.step]
  assert.equal(stayOf(C,progress).flag,Boolean(here) && here.finished + here.quit > STAY_QUIET,note)
  if (!MADE.includes(progress.step)) assert.equal(stayOf(C,progress).flag,false,note)
  // 진행 중인 판, 남은 판 수, 다시 열 화면.
  assert.equal(screenOf(state),!play ? 'map' : play.applied ? 'complete' : 'board',note)
  assert.equal(Boolean(today),Boolean(play) && ['main','review'].includes(play.cause),note)
  if (play?.cause === 'main' && !play.applied) assert.equal(stepOfId(play.id),progress.step,note)
  if (play && play.cause !== 'taster') assert.ok(progress.met.includes(`${play.id}/${play.rev}/${play.variant}`),note)
}

// 화면 하나. 상태가 바뀔 때마다 저장한다.
function tab(storage) {
  const store = createStore(storage,C)
  const run = runner(C,store.load().state,next => store.save(next))
  return Object.assign(run,{ store })
}

const moves = [
  (board,game,roll) => tapTray(game,roll.pick(game.pieces.length)),
  (board,game) => tapTurn(board,game),
  (board,game,roll) => tapBoard(board,game,[roll.next() * 5 - 0.5,roll.next() * 5 - 0.5]),
  (board,game,roll) => drag(board,game,roll.pick(game.pieces.length),[roll.pick(6) - 1 + roll.next() * 0.4,roll.pick(6) - 1 + roll.next() * 0.4])
]

// 무작위 순서 하나. failing이면 쓰기가 드문드문 거부된다. 그때는 다시 열면 마지막으로 저장된 상태로 돌아간다.
function wander(seed,length,failing) {
  const roll = dice(seed)
  const storage = mockStorage()
  let now = tab(storage)
  // 저장과 상관없이 따로 센 시작과 결과.
  let started = 0, ended = 0
  let guard = null
  for (let turn = 0; turn < length; turn++) {
    const note = `씨앗 ${seed}, ${turn}번째`
    const before = now.state
    const { play } = before
    const live = play && !play.applied
    const counted = play && play.cause !== 'taster'
    if (failing) storage.refuse = roll.pick(6) === 0
    const choice = roll.pick(20)
    if (!play) {
      if (choice < 9) {
        now.session(1 + roll.pick(3))
        started++
      } else if (choice < 12) now.move(MADE[roll.pick(MADE.length)])
      else if (choice < 15) {
        const ids = Object.keys(before.progress.works)
        const id = ids.length ? ids[roll.pick(ids.length)] : 'a1-d1'
        assert.equal(canReplay(C,before.progress,id),ids.length > 0,note)
        now.replay(id)
        if (ids.length) started++
        guard = { ...before.progress, works:0 }
      } else if (choice < 18) {
        now.taster(roll.pick(3))
        guard = { progress:before.progress, tally:before.tally }
      } else if (choice === 18) now.stop().more()
      else if (!failing && roll.pick(8) === 0) {
        const cleared = now.store.clear(now.state)
        assert.equal(cleared.cleared,true,note)
        now.state = cleared.state
        started = ended = 0
      }
      if (choice >= 9) assert.equal(now.state.today,null,note)
    } else if (live) {
      if (choice < 8) {
        now.input((board,game) => moves[roll.pick(moves.length)](board,game,roll))
        if (counted && now.play.applied) ended++
      } else if (choice < 11) {
        // 가장 큰 추가 도움은 줄지 않는다.
        const extra = EXTRAS[Math.max(EXTRAS.indexOf(play.game.help.extra),roll.pick(3))]
        now.help(extra)
      } else if (choice < 16) {
        now.finish()
        if (counted) ended++
      } else if (choice < 19) {
        now.stop()
        if (counted) ended++
      } else now.session(2).more().move('a3').replay('a1-d1').taster(0)
      if (choice === 19) assert.equal(now.state,before,note)
    } else {
      // 완료 장면과 고르는 화면. 완성을 거듭 알려도 바뀌지 않는다.
      assert.equal(record(C,before,{ ...before.play.game }),before,note)
      const then = afterComplete(C,before)
      if (choice < 9) {
        now.more()
        if (then === 'choose' && counted) started++
        if (then !== 'choose') assert.equal(now.state,before,note)
      } else if (choice < 16) {
        now.stop()
        // 완료 뒤의 그만은 그만둔 횟수에 들지 않는다.
        assert.deepEqual([now.state.tally,now.state.progress],[before.tally,before.progress],note)
        assert.equal(stop(C,now.state),now.state,note)
      } else now.session(1).move('a2').finish()
      if (choice >= 16) assert.equal(now.state,before,note)
    }

    inspect(now.state,note)
    if (now.play?.cause === 'taster') assert.deepEqual({ progress:now.progress, tally:now.state.tally },guard,note)
    if (now.play?.cause === 'replay' && !now.play.applied) assert.deepEqual({ ...now.progress, works:0 },guard,note)
    if (failing) {
      // 화면이 다시 보여도 실행 중인 상태를 그대로 쓴다. 다른 화면이 쓴 것이 없기 때문이다.
      const kept = now.state
      assert.equal(now.store.refresh({ settings:null, state:kept }).state,kept,note)
      if (roll.pick(7) === 0) {
        storage.refuse = false
        now = tab(storage)
        inspect(now.state,`${note} 다시 연 뒤`)
        if (now.play?.cause === 'taster') guard = { progress:now.progress, tally:now.state.tally }
        if (now.play?.cause === 'replay') guard = { ...now.progress, works:0 }
      }
      continue
    }
    // 저장했다 되살린 상태가 같다. 가끔은 되살린 화면으로 이어 간다.
    assert.equal(now.store.unsaved,false,note)
    const again = tab(storage)
    assert.deepEqual(again.state,now.state,note)
    // 아직 아무것도 쓰지 않았으면 저장된 것이 없다.
    assert.equal(storage.getItem(STATE_KEY) ?? JSON.stringify(newState()),JSON.stringify(now.state),note)
    if (roll.pick(5) === 0) now = again
    const sum = totals(now.state.tally)
    assert.deepEqual([sum.started,results(sum) + quits(sum)],[started,ended],note)
  }
  return now.state
}

test('무작위 순서로 놀아도 집계와 진행이 어긋나지 않고 저장했다 되살린 상태가 같다', () => {
  const seen = { passed:0, cycled:0, propped:0, flagged:0, replayed:0, helped:0 }
  for (let seed = 1; seed <= 250; seed++) {
    const { progress, tally } = wander(seed,160,false)
    if (Object.values(progress.steps).some(step => step.passed)) seen.passed++
    if (progress.cycle) seen.cycled++
    if (Object.values(progress.steps).some(step => step.prop)) seen.propped++
    if (stayOf(C,progress).flag) seen.flagged++
    if (tally.some(row => row.mode === 'plain' && row.meet === 'again')) seen.replayed++
    if (tally.some(row => row.helpCue + row.helpDemo + row.stoppedHelped > 0)) seen.helped++
  }
  // 순서들이 규칙의 여러 갈래에 실제로 닿았는지 본다.
  for (const [name,count] of Object.entries(seen)) assert.ok(count > 0,`${name}에 닿은 순서가 없다`)
})

test('쓰기가 드문드문 거부돼도 다시 열면 결과가 빠지거나 두 번 세어지지 않은 상태에서 잇는다', () => {
  for (let seed = 1001; seed <= 1150; seed++) wander(seed,160,true)
})

test('처음 상태도 같은 불변식을 지킨다', () => {
  inspect(newState(),'처음 상태')
})
