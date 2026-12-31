// 집계의 검사(기록 계약 3장, 인수 기준 A6의 결과 분류 예). 합성 판과 합성 줄만 쓴다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { drag, tapBoard, tapTray } from '../app/js/core/rules.js'
import {
  addOutcome, addStart, COUNTS, EXTRAS, isRegistered, MEETS, MODES, OUTCOMES, outcomeOf, registryOf, rowOf, tallyProblems, totals
} from '../app/js/core/tally.js'
import { center, makeCollection, runner } from './progress-support.js'
import { freeze } from './support.js'

const C = makeCollection()
const codes = problems => problems.map(({ row, code }) => `${row} ${code}`)
const game = (done,extra,turns = 0,rejects = 0,repicks = 0) => ({ done, turns, rejects, repicks, help:{ extra } })
// 기록 계약 3장의 합성 예시에서 내보낼 때 붙는 v와 appVersion을 뺀 줄.
const SAMPLE = freeze({
  level:'b1-s3', rev:1, mode:'plain', meet:'new', started:2, stopped:0, stoppedHelped:0,
  cleanR0:0, cleanR1:1, cleanR3:0, retried1:1, retried3:0, helpCue:0, helpDemo:0
})

test('묶음과 필드가 기록 계약과 같다', () => {
  assert.deepEqual(MODES,['demo','cued','plain'])
  assert.deepEqual(MEETS,['new','again'])
  assert.deepEqual(EXTRAS,['none','cue','demo'])
  assert.deepEqual(COUNTS,['started','stopped','stoppedHelped','cleanR0','cleanR1','cleanR3','retried1','retried3','helpCue','helpDemo'])
  assert.deepEqual(Object.keys(SAMPLE),['level','rev','mode','meet',...COUNTS])
  assert.deepEqual(tallyProblems([SAMPLE]),[])
})

test('결과는 추가 도움, 거절과 다시 집기, 돌린 횟수의 순서로 하나로만 분류한다', () => {
  // 끝낸 판: 추가 도움이 없고 거절과 다시 집기도 없으면 돌린 횟수의 합으로 나눈다.
  assert.deepEqual([0,1,2,3,9].map(turns => outcomeOf(game(true,'none',turns))),['cleanR0','cleanR1','cleanR1','cleanR3','cleanR3'])
  // 거절이나 다시 집기를 거쳤으면 둘을 합친 횟수로 나눈다. 돌린 횟수는 보지 않는다.
  assert.equal(outcomeOf(game(true,'none',5,1,0)),'retried1')
  assert.equal(outcomeOf(game(true,'none',0,1,1)),'retried1')
  assert.equal(outcomeOf(game(true,'none',0,2,1)),'retried3')
  assert.equal(outcomeOf(game(true,'none',0,0,4)),'retried3')
  // 추가 도움이 나왔으면 가장 큰 도움으로 나눈다. 거절이 있었어도 같다.
  assert.equal(outcomeOf(game(true,'cue',3,4,4)),'helpCue')
  assert.equal(outcomeOf(game(true,'demo')),'helpDemo')
  // 그만둔 판은 추가 도움이 나왔는지만 본다.
  assert.equal(outcomeOf(game(false,'none',3,4,4)),'stopped')
  assert.equal(outcomeOf(game(false,'cue')),'stoppedHelped')
  assert.equal(outcomeOf(game(false,'demo')),'stoppedHelped')
  for (const done of [true,false]) for (const extra of EXTRAS) assert.ok(OUTCOMES.includes(outcomeOf(game(done,extra))))
})

test('결과 분류 예 네 줄', () => {
  const rows = []
  const keep = (run,level) => rows.push(...run.state.tally.filter(row => row.level === level))
  // 함께 하는 판을 첫 단서만 보고 끝냄. 처음부터 놓인 막대를 처음 집는 것은 다시 집기로 세지 않는다.
  const first = runner(C).move('a3').round('none','none')
  assert.deepEqual(rowOf(first.state.tally,{ level:'a3-g1', rev:1, mode:'cued', meet:'new' }),
    { level:'a3-g1', rev:1, mode:'cued', meet:'new', ...totals([]), started:1, cleanR0:1 })
  keep(first,'a3-g1')
  // 함께 하는 판에서 단서가 더 나온 뒤 끝냄.
  const second = runner(C).move('a2').round('none','cue')
  assert.equal(rowOf(second.state.tally,{ level:'a2-g1', rev:1, mode:'cued', meet:'new' }).helpCue,1)
  keep(second,'a2-g1')
  // 단서 없는 판에서 한 번 다시 집고 끝냄. 짧은 막대를 놓았다가 집고 긴 막대로 바꾼다.
  const third = runner(C).move('a3').round('none','none').session(1)
    .input((board,now) => tapTray(now,1)).input((board,now) => tapBoard(board,now,center([0,0])))
  assert.deepEqual([third.play.game.rejects,third.play.game.repicks,third.play.game.done],[0,0,false])
  third.finish()
  assert.deepEqual([third.play.game.rejects,third.play.game.repicks,third.play.game.turns],[0,1,0])
  assert.equal(rowOf(third.state.tally,{ level:'a3-s1', rev:1, mode:'plain', meet:'new' }).retried1,1)
  keep(third,'a3-s1')
  // 걸음을 여는 시범만 보고 그만둠.
  const fourth = runner(C).quit()
  assert.equal(rowOf(fourth.state.tally,{ level:'a1-d1', rev:1, mode:'demo', meet:'new' }).stopped,1)
  keep(fourth,'a1-d1')

  // 네 판을 합치면 시작 4, 완료 3이고 스스로 해결로 읽는 것은 plain 1판뿐이다.
  assert.deepEqual(tallyProblems(rows,registryOf(C)),[])
  const all = totals(rows)
  assert.equal(all.started,4)
  assert.equal(all.cleanR0 + all.cleanR1 + all.cleanR3 + all.retried1 + all.retried3 + all.helpCue + all.helpDemo,3)
  const plain = totals(rows,row => row.mode === 'plain')
  assert.deepEqual([plain.started,plain.cleanR0 + plain.cleanR1 + plain.cleanR3 + plain.retried1 + plain.retried3],[1,1])
  assert.deepEqual(rows.map(row => `${row.mode} ${OUTCOMES.find(name => row[name])}`),
    ['cued cleanR0','cued helpCue','plain retried1','demo stopped'])
})

test('거절이 있었더라도 스스로 고쳐 끝낸 판은 추가 도움 없이 끝낸 판이다', () => {
  const run = runner(C).move('a5').session(1)
    .input((board,now) => tapTray(now,1)).input((board,now) => drag(board,now,1,[2,0]))
  assert.deepEqual([run.play.game.rejects,run.play.game.held],[1,1])
  run.finish()
  assert.equal(rowOf(run.state.tally,{ level:'a5-d1', rev:1, mode:'demo', meet:'new' }).retried1,1)
  assert.equal(run.play.game.help.extra,'none')
})

test('묶음은 원판 ID, 개정 번호, 낸 방식, 만남 구분이고 변형은 원판과 같은 줄에 든다', () => {
  const run = runner(C).round('none','none','cue').once().replay('a1-s1').finish().stop()
  const rows = run.state.tally.filter(row => row.level === 'a1-s1')
  // 혼자 하는 첫 판과 둘째 판은 같은 원판의 변형이다. 둘 다 처음 만난 배치다.
  assert.deepEqual(rows.map(row => [row.mode,row.meet,row.started,row.helpCue,row.cleanR0]),
    [['plain','again',1,0,1],['plain','new',2,1,1]])
  assert.deepEqual(run.progress.met.filter(mark => mark.startsWith('a1-s1/')),['a1-s1/1/0','a1-s1/1/1'])
  // 줄을 고치지 않고 새 집계를 돌려준다.
  const before = freeze([SAMPLE])
  const bundle = { level:'b1-s3', rev:1, mode:'plain', meet:'new' }
  const after = addOutcome(addStart(before,bundle),bundle,'helpDemo')
  assert.deepEqual([after.length,after[0].started,after[0].helpDemo,before[0].started],[1,3,1,2])
  assert.equal(addStart(before,{ ...bundle, rev:2 }).length,2)
  assert.equal(addStart(before,{ ...bundle, mode:'cued' }).length,2)
  assert.equal(rowOf(addStart(before,{ ...bundle, meet:'again' }),{ ...bundle, meet:'again' }).started,1)
  assert.equal(rowOf(before,{ ...bundle, level:'b1-s4' }),null)
})

test('형식과 불변식에 맞지 않는 줄을 가려낸다', () => {
  const row = change => ({ ...SAMPLE, ...change })
  assert.deepEqual(codes(tallyProblems([row({ started:-1 })])),['0 number'])
  assert.deepEqual(codes(tallyProblems([row({ cleanR0:0.5 })])),['0 number'])
  assert.deepEqual(codes(tallyProblems([row({ helpCue:'1' })])),['0 number'])
  assert.deepEqual(codes(tallyProblems([row({ started:Number.MAX_SAFE_INTEGER + 1 })])),['0 number'])
  // started를 뺀 나머지의 합은 started 이하다. 끝내지 않은 판이 있으면 작다.
  assert.deepEqual(codes(tallyProblems([row({ started:1 })])),['0 sum'])
  assert.deepEqual(tallyProblems([row({ started:3 })]),[])
  assert.deepEqual(codes(tallyProblems([row({ mode:'hint' })])),['0 mode'])
  assert.deepEqual(codes(tallyProblems([row({ meet:'first' })])),['0 meet'])
  assert.deepEqual(codes(tallyProblems([row({ note:'x' })])),['0 format'])
  assert.deepEqual(codes(tallyProblems([row({ rev:'1' })])),['0 format'])
  const { helpDemo, ...missing } = SAMPLE
  assert.deepEqual(codes(tallyProblems([missing])),['0 format','0 number'])
  assert.deepEqual(codes(tallyProblems([SAMPLE,null,row({ mode:'cued' }),SAMPLE])),['1 format','3 duplicate'])
  assert.deepEqual(codes(tallyProblems({})),['-1 format'])
})

test('원판 ID와 개정 번호는 등록 목록으로 검증하고 지난 개정과 뺀 원판도 남는다', () => {
  const revised = makeCollection(undefined,collection => {
    collection.puzzles.find(item => item.id === 'a1-s1').rev = 3
    collection.retired = [{ id:'a2-s9', rev:2 }]
  })
  const registry = registryOf(revised)
  // 판을 고친 뒤에도 지난 개정의 줄이 걸러지지 않는다. 아직 없는 개정은 걸린다.
  assert.deepEqual([1,2,3,4,0,1.5,'1'].map(rev => isRegistered(registry,'a1-s1',rev)),[true,true,true,false,false,false,false])
  assert.deepEqual([1,2,3].map(rev => isRegistered(registry,'a2-s9',rev)),[true,true,false])
  assert.equal(isRegistered(registry,'a9-s1',1),false)
  assert.equal(isRegistered(registryOf(C),'a2-s9',1),false)
  const row = (level,rev) => ({ ...SAMPLE, level, rev })
  assert.deepEqual(codes(tallyProblems([row('a1-s1',2),row('a2-s9',2),row('a1-s1',4),row('zz',1),row('a2-s9',3)],registry)),
    ['2 level','3 level','4 level'])
  // 등록 목록을 주지 않으면 형식과 불변식만 본다.
  assert.deepEqual(tallyProblems([row('zz',1)]),[])
  // 맛보기 판의 원판도 등록 목록에 있다. 다만 맛보기는 집계하지 않는다.
  assert.equal(isRegistered(registry,'b1-s1',1),true)
})
