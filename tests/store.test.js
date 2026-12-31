// 저장과 복원의 검사(기록 계약 2·4장, 인수 기준 A6의 저장 상황표와 한 흐름 예, A11의 기록 지우기와 설정).
// 모의 저장소로 화면 없이 본다. 실제 브라우저의 쓰기는 tests/browser/restore.test.js가 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BOARDS_START, HELP_AT_CHOICES, HELP_AT_START, MOST_BOARDS, MOST_BOARDS_START } from '../app/js/core/config.js'
import { afterComplete, newState, record, replaysDemo, stayOf } from '../app/js/core/progress.js'
import { drag, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'
import {
  boardChoices, changeSettings, createStore, fixSettings, newSettings, SETTINGS_KEY, STATE_KEY
} from '../app/js/core/store.js'
import { registryOf, rowOf, tallyProblems, totals } from '../app/js/core/tally.js'
import { center, makeCollection, runner } from './progress-support.js'

const C = makeCollection()
const OTHER = 'another-app:notes'
const results = sum => sum.cleanR0 + sum.cleanR1 + sum.cleanR3 + sum.retried1 + sum.retried3 + sum.helpCue + sum.helpDemo
const quits = sum => sum.stopped + sum.stoppedHelped
// 시작, 완료, 그만둔 횟수.
const counts = state => {
  const sum = totals(state.tally)
  return [sum.started,results(sum),quits(sum)]
}

// localStorage 꼴의 모의 저장소. refuse를 켜면 쓰기를, blind를 켜면 읽기를 거부한다.
function mockStorage(initial = {}) {
  const data = new Map(Object.entries({ [OTHER]:'남의 것', ...initial }))
  const box = {
    data, refuse:false, blind:false, writes:[],
    getItem(key) {
      if (box.blind) throw new Error('읽을 수 없다')
      return data.has(key) ? data.get(key) : null
    },
    setItem(key,value) {
      if (box.refuse) throw new Error('쓸 수 없다')
      assert.equal(typeof value,'string')
      box.writes.push(key)
      data.set(key,value)
    },
    removeItem() {
      throw new Error('키를 지우지 않는다')
    },
    clear() {
      throw new Error('저장소 전체를 지우지 않는다')
    },
    get state() { return JSON.parse(data.get(STATE_KEY)) }
  }
  return box
}

// 화면 하나. 열 때 읽고 상태가 바뀔 때마다 저장한다. 같은 저장소로 다시 만들면 닫았다 다시 연 것이다.
function tab(storage,collection = C,fits) {
  const store = createStore(storage,collection,fits)
  const { settings, state, screen } = store.load()
  const run = runner(collection,state,next => store.save(next))
  return Object.assign(run,{
    store, settings, screen,
    // 화면이 다시 보일 때.
    back() {
      const seen = store.refresh({ settings:run.settings, state:run.state })
      run.state = seen.state
      run.settings = seen.settings
      return seen
    }
  })
}

// 도움 계산을 흉내 낸다. 같은 조각이 두 번째로 어긋나면 단서가 하나 나온다. help의 형식은 이 작업이 모르는 것이다.
const miss = piece => (board,game) => {
  const misses = { ...game.help.misses, [piece]:(game.help.misses[piece] ?? 0) + 1 }
  const cue = misses[piece] >= 2
  return { state:{ ...game, help:{ ...game.help, misses, extra:cue ? 'cue' : game.help.extra, shown:cue ? [...game.help.shown,'turn'] : game.help.shown } } }
}
const lift = piece => (board,game) => tapTray(game,piece)
const dropAt = (piece,at) => (board,game) => drag(board,game,piece,at)

test('두 키만 쓰고 다른 키를 건드리지 않는다. 읽기만 해서는 쓰지 않는다', () => {
  const storage = mockStorage()
  const first = tab(storage)
  assert.deepEqual([first.screen,first.state,first.settings],['map',newState(),newSettings()])
  assert.deepEqual(storage.writes,[])
  first.round('none','cue')
  first.store.saveSettings(changeSettings(first.settings,{ sound:false }))
  assert.deepEqual([...new Set(storage.writes)].sort(),[SETTINGS_KEY,STATE_KEY])
  assert.deepEqual([SETTINGS_KEY,STATE_KEY],['spatial-play:settings:v1','spatial-play:state:v1'])
  assert.deepEqual([...storage.data.keys()].sort(),[OTHER,SETTINGS_KEY,STATE_KEY].sort())
  assert.equal(storage.data.get(OTHER),'남의 것')
  // 전체를 한 번에 쓴다. 저장된 것이 실행 중인 상태와 같다.
  assert.deepEqual(storage.state,first.state)
  assert.equal(first.store.unsaved,false)
  // 시각, 날짜, 식별자를 담지 않는다.
  assert.doesNotMatch([...storage.data.values()].join(' '),/\d{4}-\d{2}-\d{2}|time|date|uuid|"id":"(?![a-d]\d-)/i)
})

test('저장 상황표: 어느 때 닫고 다시 열어도 시작은 1회, 결과는 끝낸 뒤 1회다', () => {
  const storage = mockStorage()
  let now = tab(storage).move('a5').session(2)
  const reopen = () => {
    const before = now.state
    now = tab(storage)
    assert.deepEqual(now.state,before)
    return now
  }
  // 시범 직후
  assert.equal(reopen().screen,'board')
  assert.deepEqual(counts(now.state),[1,0,0])
  // 첫 거절 직후. 든 조각과 어긋난 횟수가 남는다.
  now.input(lift(1)).input(dropAt(1,[2,0])).input(miss(1))
  assert.equal(reopen().screen,'board')
  assert.deepEqual([now.play.game.held,now.play.game.rejects,now.play.game.help.misses],[1,1,{ 1:1 }])
  assert.equal(now.play.game.help.extra,'none')
  // 같은 조각이 한 번 더 거절되면 단서가 한 번 나온다.
  now.input(dropAt(1,[2,0])).input(miss(1))
  assert.deepEqual([reopen().play.game.rejects,now.play.game.help.extra,now.play.game.help.shown],[2,'cue',['turn']])
  // 첫 조각을 놓은 직후
  now.input(dropAt(1,[0,0]))
  assert.deepEqual(reopen().play.game.pieces[1],{ turn:0, at:[0,0], preset:false })
  assert.deepEqual([now.screen,...counts(now.state)],['board',1,0,0])
  // 마지막 조각을 놓은 직후와 완료 장면. 거듭 다시 열어도 완료, 지도 반영, 남은 판 수 차감은 각 1회다.
  now.finish()
  for (let i = 0; i < 3; i++) {
    assert.equal(reopen().screen,'complete')
    assert.deepEqual(counts(now.state),[1,1,0])
    assert.deepEqual(now.state.today,{ chosen:2, left:1 })
    assert.deepEqual(Object.keys(now.progress.works),['a5-d1'])
    assert.equal(now.here('a5').finished,1)
    assert.equal(afterComplete(C,now.state),'choose')
    // 다시 열린 완료 장면에서 완성을 한 번 더 알려도 바뀌지 않는다.
    assert.equal(record(C,now.state,{ ...now.play.game }),now.state)
  }
  // 도움이 나왔던 판은 다시 연 뒤에 끝내도 도움 없이 끝낸 판으로 세지 않는다.
  assert.equal(rowOf(now.state.tally,{ level:'a5-d1', rev:1, mode:'demo', meet:'new' }).helpCue,1)
  // 하나 더를 고른 뒤
  now.more()
  assert.equal(reopen().screen,'board')
  assert.equal(now.name,'a5 guided cued main')
  assert.deepEqual([...counts(now.state),now.state.today.left],[2,1,0,1])
  // 마지막 판의 마무리 장면이나 그 뒤 지도에서 다시 열면 지도가 열리고 결과는 그대로다.
  now.finish()
  assert.equal(afterComplete(C,now.state),'wrap')
  now.stop()
  assert.equal(reopen().screen,'map')
  assert.deepEqual([...counts(now.state),now.state.play,now.state.today],[2,2,0,null,null])
})

test('저장 상황표: 그만두기를 확정한 직후에 다시 열면 지도가 열리고 그만둔 판이 다시 나오지 않는다', () => {
  const storage = mockStorage()
  tab(storage).session(3).input(lift(0)).stop()
  const again = tab(storage)
  assert.equal(again.screen,'map')
  assert.deepEqual(counts(again.state),[1,0,1])
  assert.deepEqual(counts(tab(storage).state),[1,0,1])
  // 그 차례에 같은 판을 처음 상태에서 다시 낸다.
  again.session(1)
  assert.deepEqual([again.name,again.play.game.held,again.play.meet],['a1 demo demo main',null,'again'])
})

test('저장 상황표: 같은 배치를 본 순서, 복습, 다시 하기로 열어 도중에 닫으면 낸 까닭대로 이어진다', () => {
  // 가1의 혼자 하는 셋째 판을 세 가지 까닭으로 연다.
  const setups = {
    main:run => run.round('none','none','cue','none').session(2).help('cue'),
    review:run => run.round('none','none','none','none','none','none').session(2),
    replay:run => run.round('none','none','cue','none','none').replay('a1-s2')
  }
  const seen = {}
  for (const [cause,setup] of Object.entries(setups)) {
    const storage = mockStorage()
    const opened = setup(tab(storage)).input(lift(0))
    const started = opened.state
    const now = tab(storage)
    assert.deepEqual(now.state,started)
    assert.equal(now.name,`a1 solo3 plain ${cause}`)
    assert.deepEqual([now.screen,now.play.game.held],['board',0])
    now.finish()
    seen[cause] = { started, done:tab(storage).state }
    assert.deepEqual(seen[cause].done,now.state)
  }
  const spot = state => state.progress.steps.a1.spot
  // 본 순서: 끝내면 자리가 나아가고 남은 판 수가 준다. 끝난 뒤에는 고르는 화면이다.
  assert.deepEqual([spot(seen.main.started),spot(seen.main.done)],[{ id:'a1-s2', variant:0 },{ id:'a1-s2', variant:1 }])
  assert.deepEqual([seen.main.started.today.left,seen.main.done.today.left],[2,1])
  assert.equal(seen.main.done.progress.steps.a1.finished,seen.main.started.progress.steps.a1.finished + 1)
  assert.equal(afterComplete(C,seen.main.done),'choose')
  // 복습: 시작할 때 자리가 나아갔고 세는 값은 그대로다. 남은 판 수는 준다.
  assert.deepEqual([spot(seen.review.started),spot(seen.review.done)],[{ id:'a1-s2', variant:1 },{ id:'a1-s2', variant:1 }])
  assert.deepEqual(seen.review.done.progress.steps,seen.review.started.progress.steps)
  assert.deepEqual([seen.review.started.today.left,seen.review.done.today.left],[2,1])
  assert.equal(afterComplete(C,seen.review.done),'choose')
  // 다시 하기: 진도와 남은 판 수는 그대로고 끝난 뒤 그 장소로 돌아간다.
  assert.deepEqual({ ...seen.replay.done.progress, works:0 },{ ...seen.replay.started.progress, works:0 })
  assert.deepEqual([seen.replay.started.today,seen.replay.done.today],[null,null])
  assert.equal(afterComplete(C,seen.replay.done),'place')
  // 어느 까닭이든 집계에는 한 번씩 든다.
  for (const { done } of Object.values(seen)) {
    const sum = totals(done.tally,row => row.level === 'a1-s2')
    assert.equal(sum.started,results(sum) + quits(sum))
  }
})

test('저장 상황표: 맛보기 판은 배치가 그대로 복원되고 끝낸 뒤 집계와 진행 상태가 시작 전과 같다', () => {
  const storage = mockStorage()
  const before = tab(storage).round('none','cue').state
  const opened = tab(storage).taster(2).input(lift(0)).input((board,game) => tapBoard(board,game,center([0,0])))
  assert.equal(opened.play.game.pieces.filter(item => item.at).length,1)
  const now = tab(storage)
  assert.deepEqual(now.state,opened.state)
  assert.deepEqual([now.screen,now.name],['board','taster3 plain taster'])
  assert.deepEqual({ ...now.state, play:null },before)
  now.finish()
  assert.equal(tab(storage).screen,'complete')
  now.stop()
  assert.deepEqual(tab(storage).state,before)
  assert.equal(tab(storage).screen,'map')
})

test('저장 상황표: 시범 판에서 막대를 들고 한 번 돌린 뒤 다시 열면 돌린 방향과 든 상태가 남고 시범을 다시 보여 준다', () => {
  const storage = mockStorage()
  tab(storage).move('a4').session(1).input(lift(0)).input(tapTurn)
  const now = tab(storage)
  assert.equal(now.name,'a4 demo demo main')
  assert.deepEqual([now.play.game.held,now.play.game.pieces[0].turn,now.play.game.turns],[0,2,1])
  assert.equal(replaysDemo(now.play),true)
  // 조각을 놓은 뒤에는 시범을 다시 보여 주지 않는다.
  const solo = tab(mockStorage()).move('a5').session(1).input(lift(0)).input(dropAt(0,[0,0]))
  assert.equal(replaysDemo(solo.play),false)
})

test('저장 상황표: 다음에 낼 시범 판의 개정 번호가 바뀌면 새 개정의 시범 판이 나온다', () => {
  const revised = makeCollection(undefined,collection => { collection.puzzles.find(item => item.id === 'a2-d1').rev = 2 })
  // 가2의 시범 판을 열어 둔 채 닫았다.
  const storage = mockStorage()
  tab(storage).round('none','none','none','none').session(2).input(lift(0))
  const now = tab(storage,revised)
  assert.deepEqual([now.screen,now.state.play,now.state.today],['map',null,null])
  now.session(1)
  assert.deepEqual([now.name,now.play.rev,now.play.meet],['a2 demo demo main',2,'new'])
  // 지난 개정은 시작만 남는다.
  assert.deepEqual(rowOf(now.state.tally,{ level:'a2-d1', rev:1, mode:'demo', meet:'new' }),
    { level:'a2-d1', rev:1, mode:'demo', meet:'new', ...totals([]), started:1 })
  assert.deepEqual(tallyProblems(now.state.tally,registryOf(revised)),[])
})

test('저장 상황표: 받침 판에서 추가 단서를 본 뒤 첫 조각을 놓고 다시 열어 끝내도 도움이 나온 판이다', () => {
  const storage = mockStorage()
  tab(storage).move('a5').round('none','none','cue','demo').session(1).help('cue').input(lift(0)).input(dropAt(0,[0,0]))
  const now = tab(storage)
  assert.equal(now.name,'a5 solo3 cued main')
  now.finish()
  assert.deepEqual(rowOf(tab(storage).state.tally,{ level:'a5-s3', rev:1, mode:'cued', meet:'new' }),
    { level:'a5-s3', rev:1, mode:'cued', meet:'new', ...totals([]), started:1, helpCue:1 })
  // 단서 없는 판도 같다. 도움이 나온 판으로 센다.
  const plain = mockStorage()
  tab(plain).round('none','none').session(1).help('demo')
  assert.deepEqual([tab(plain).finish().here('a1').clean,tab(plain).here('a1').helped],[0,1])
})

test('저장 상황표: 저장이 아예 안 되는 환경에서도 실행 중인 놀이는 끝까지 할 수 있다', () => {
  for (const storage of [Object.assign(mockStorage(),{ refuse:true }),Object.assign(mockStorage(),{ refuse:true, blind:true }),null,{}]) {
    const now = tab(storage)
    assert.deepEqual([now.screen,now.state],['map',newState()])
    now.session(2).input(lift(0))
    // 다른 앱에 다녀와도 놀이가 그대로다.
    const held = now.state
    assert.deepEqual(now.back(),{ settings:now.settings, state:held, screen:'board', reloaded:false })
    assert.equal(now.state,held)
    now.finish().more().finish().stop().round('none','none')
    assert.equal(now.progress.step,'a2')
    assert.deepEqual(counts(now.state),[4,4,0])
    // 저장되지 않고 있다는 것은 보호자 화면에만 보인다.
    assert.equal(now.store.unsaved,true)
    assert.equal(now.store.save(now.state),false)
    assert.equal(now.back().reloaded,false)
    if (storage?.data) assert.deepEqual([...storage.data.keys()],[OTHER])
  }
})

test('저장 상황표: 마지막 쓰기만 실패한 뒤 다시 실행하면 마지막으로 저장에 성공한 상태에서 잇는다', () => {
  const storage = mockStorage()
  const first = tab(storage).move('a5').session(1).input(lift(0)).input(dropAt(0,[0,0]))
  const saved = first.state
  assert.equal(first.store.unsaved,false)
  storage.refuse = true
  first.finish()
  assert.equal(first.play.applied,true)
  assert.equal(first.store.unsaved,true)
  storage.refuse = false
  const now = tab(storage)
  assert.deepEqual(now.state,saved)
  assert.deepEqual([now.screen,...counts(now.state)],['board',1,0,0])
  // 다시 끝내면 완료 1회다.
  now.finish().stop()
  assert.deepEqual(counts(tab(storage).state),[1,1,0])
  assert.equal(tab(storage).here('a5').finished,1)
})

test('쓰기에 실패하면 다음 변화 때 전체를 다시 쓴다', () => {
  const storage = mockStorage()
  const now = tab(storage).session(3)
  storage.refuse = true
  now.finish()
  assert.equal(now.store.saveSettings(changeSettings(now.settings,{ helpAt:3 })),false)
  assert.equal(now.store.unsaved,true)
  assert.equal(storage.state.play.applied,false)
  storage.refuse = false
  // 다음 변화 하나로 상태와 설정이 모두 저장된다.
  now.more()
  assert.equal(now.store.unsaved,false)
  assert.deepEqual(storage.state,now.state)
  assert.equal(tab(storage).settings.helpAt,3)
  assert.deepEqual(counts(tab(storage).state),[2,1,0])
})

test('저장 상황표: 다른 탭에서 진행한 뒤 옛 탭으로 돌아오면 새 진행을 덮어쓰지 않는다', () => {
  const storage = mockStorage()
  // 옛 탭이 지도만 열고 아무것도 쓰지 않았다.
  const idle = tab(storage)
  // 옛 탭이 판을 하던 중이었다.
  const busy = tab(storage).session(3).input(lift(0))
  const fresh = tab(storage)
  assert.deepEqual(fresh.state,busy.state)
  fresh.finish().more().finish('cue')
  for (const old of [idle,busy]) {
    const before = old.state
    const seen = old.back()
    assert.deepEqual([seen.reloaded,seen.screen],[true,'complete'])
    assert.deepEqual(old.state,fresh.state)
    assert.notDeepEqual(old.state,before)
    // 따른 뒤에는 같은 것이므로 다시 읽지 않는다.
    assert.equal(old.back().reloaded,false)
  }
  // 옛 탭에서 이어 가도 새 진행 위에서 이어진다.
  busy.more().finish()
  assert.deepEqual(counts(storage.state),[3,3,0])
  assert.equal(storage.state.progress.steps.a1.finished,3)
  // 이 화면만 쓰고 있으면 다시 보여도 실행 중인 상태를 그대로 쓴다.
  const alone = busy.state
  assert.deepEqual(busy.back(),{ settings:busy.settings, state:alone, screen:'complete', reloaded:false })
})

test('저장 상황표: 다른 탭에서 기록을 지운 뒤 옛 탭으로 돌아오면 지운 기록이 되살아나지 않는다', () => {
  // 지도만 연 옛 탭과, 쓰지 못한 진행을 들고 있는 옛 탭.
  for (const unsent of [false,true]) {
    const storage = mockStorage()
    tab(storage).round('none','none')
    const old = tab(storage)
    if (unsent) {
      storage.refuse = true
      old.round('cue')
      storage.refuse = false
    }
    assert.equal(old.store.unsaved,unsent)
    const guardian = tab(storage)
    assert.deepEqual(guardian.store.clear(guardian.state),{ cleared:true, state:newState() })
    assert.equal(Object.keys(old.progress.works).length,unsent ? 3 : 2)
    assert.deepEqual(old.back(),{ settings:old.settings, state:newState(), screen:'map', reloaded:true })
    assert.equal(old.store.unsaved,false)
    old.session(1)
    assert.equal(old.name,'a1 demo demo main')
    assert.deepEqual([Object.keys(storage.state.progress.works),counts(storage.state)],[[],[1,0,0]])
  }
  // 마지막 쓰기가 실패한 채여도 저장된 내용이 마지막으로 성공한 쓰기와 같으면 실행 중인 상태를 그대로 쓴다.
  const storageOf = mockStorage()
  const ahead = tab(storageOf).session(2)
  storageOf.refuse = true
  ahead.finish()
  storageOf.refuse = false
  const running = ahead.state
  assert.deepEqual(ahead.back(),{ settings:ahead.settings, state:running, screen:'complete', reloaded:false })
  assert.equal(ahead.store.unsaved,true)
  // 저장소를 읽을 수 없으면 실행 중인 상태를 그대로 쓴다.
  storageOf.blind = true
  assert.equal(ahead.back().state,running)
})

test('다른 탭에서 바꾼 설정도 화면이 다시 보일 때 따른다', () => {
  const storage = mockStorage()
  const old = tab(storage).session(1)
  const playing = old.state
  const guardian = tab(storage)
  guardian.store.saveSettings(changeSettings(guardian.settings,{ mostBoards:2, sound:false }))
  const seen = old.back()
  assert.deepEqual(seen.settings,{ ...newSettings(), mostBoards:2, boards:2, sound:false })
  // 놀이 상태는 같으므로 그대로 쓴다.
  assert.deepEqual([seen.reloaded,seen.state],[false,playing])
})

test('잘못된 자료는 버리고 처음 상태로 시작하며 다른 키는 건드리지 않는다', () => {
  const good = tab(mockStorage()).round('none','cue').session(2).input(lift(0)).state
  const bad = change => {
    const copy = structuredClone(good)
    change(copy)
    return JSON.stringify(copy)
  }
  const cases = [
    '{"progress":', 'null', '[]', '"글자"', '{}', '7',
    bad(state => { state.progress.step = 'somewhere' }),
    bad(state => { state.play.game.pieces = 'none' }),
    bad(state => { state.play.game.help = null }),
    bad(state => { state.tally[0].cleanR0 = 99 }),
    bad(state => { state.tally[0].started = -1 }),
    bad(state => { delete state.today })
  ]
  for (const raw of cases) {
    const storage = mockStorage({ [STATE_KEY]:raw, [SETTINGS_KEY]:JSON.stringify({ ...newSettings(), sound:false }) })
    const now = tab(storage)
    assert.deepEqual([now.screen,now.state],['map',newState()],raw)
    // 설정은 따로 읽는다. 읽기만 해서는 버린 자료도 그대로 둔다.
    assert.equal(now.settings.sound,false)
    assert.deepEqual([storage.writes,storage.data.get(STATE_KEY),storage.data.get(OTHER)],[[],raw,'남의 것'])
    // 놀이는 할 수 있고 다음 변화 때 전체를 새로 쓴다.
    now.round('none')
    assert.deepEqual(storage.state,now.state)
    assert.deepEqual(counts(tab(storage).state),[1,1,0])
    assert.equal(storage.data.get(OTHER),'남의 것')
  }
  // 형식이 맞는 자료는 그대로 되살린다. help의 모르는 필드도 같다.
  const kept = tab(mockStorage({ [STATE_KEY]:JSON.stringify(good) }))
  assert.deepEqual([kept.screen,kept.state],['board',good])
  assert.deepEqual(kept.play.game.help,{ extra:'none', first:false, misses:{}, shown:[] })
})

test('진행 중인 판만 그 판과 맞지 않으면 그 판만 비우고 작품과 진도와 설정과 다른 키를 남긴다', () => {
  const storage = mockStorage()
  const before = tab(storage).round('none','none').session(2).state
  const now = tab(storage,C,() => false)
  assert.deepEqual([now.screen,now.play,now.state.today],['map',null,null])
  assert.deepEqual([now.progress,now.state.tally],[before.progress,before.tally])
  assert.equal(storage.data.get(OTHER),'남의 것')
  assert.ok(now.session(2).play)
})

test('저장소를 처음부터 읽지 못하면 쓰기 전에도 저장되지 않는다고 알리고, 쓸 수 있게 되면 거둔다', () => {
  assert.equal(tab(null).store.unsaved,true)
  assert.equal(tab(mockStorage()).store.unsaved,false)
  const storage = mockStorage()
  storage.blind = true
  const now = tab(storage)
  assert.equal(now.store.unsaved,true)
  storage.blind = false
  now.session(1)
  assert.equal(now.store.unsaved,false)
})

test('저장 상황표: 개정 번호가 바뀐 판의 끝내지 못한 배치는 버리고 지도를 연다', () => {
  const storage = mockStorage()
  const before = tab(storage).round('none','cue').session(3).input(lift(0)).state
  const revised = makeCollection(undefined,collection => { collection.puzzles.find(item => item.id === 'a1-s1').rev = 2 })
  const now = tab(storage,revised)
  assert.equal(now.screen,'map')
  // 시작만 남고 결과는 0회다. 다른 진행과 지난 집계와 작품은 남는다.
  assert.deepEqual(now.state,{ ...before, play:null, today:null })
  assert.deepEqual(counts(now.state),[3,2,0])
  assert.deepEqual(Object.keys(now.progress.works),['a1-d1','a1-g1'])
  now.session(1)
  assert.deepEqual([now.name,now.play.rev,now.state.today],['a1 solo1 plain main',2,{ chosen:1, left:1 }])
  // 완료 장면에서 닫힌 판의 개정이 바뀌었어도 반영한 결과는 남는다.
  const done = mockStorage()
  tab(done).session(2).finish()
  const changed = makeCollection(undefined,collection => { collection.puzzles.find(item => item.id === 'a1-d1').rev = 2 })
  const after = tab(done,changed)
  assert.deepEqual([after.screen,...counts(after.state),after.here('a1').finished],['map',1,1,0,1])
  assert.equal(after.session(1).name,'a1 guided cued main')
})

test('기록 지우기는 저장에 성공한 뒤에만 실행 중인 상태를 비우고 설정은 남긴다', () => {
  const storage = mockStorage()
  const now = tab(storage).move('a4').round('none','none','cue')
  now.store.saveSettings(changeSettings(now.settings,{ helpAt:1, mostBoards:2 }))
  const before = now.state
  const settings = storage.data.get(SETTINGS_KEY)
  // 저장에 실패하면 지웠다고 하지 않고 지우기 전 그대로 둔다.
  storage.refuse = true
  assert.deepEqual(now.store.clear(now.state),{ cleared:false, state:before })
  assert.equal(now.store.clear(now.state).state,before)
  assert.equal(now.store.unsaved,true)
  storage.refuse = false
  // 그 뒤 놀이를 해도 작품과 진도가 남고, 저절로 다시 지우지 않는다.
  now.once()
  assert.equal(now.store.unsaved,false)
  assert.deepEqual(Object.keys(now.progress.works),['a4-d1','a4-g1','a4-s1','a4-s2'])
  const kept = tab(storage)
  assert.deepEqual([kept.progress.step,kept.here('a4').finished,counts(kept.state)],['a4',4,[4,4,0]])
  // 취소하면 아무것도 부르지 않으므로 가4 그대로다. 확정하면 다시 실행해도 돌아오지 않는다.
  const cleared = kept.store.clear(kept.state)
  assert.deepEqual(cleared,{ cleared:true, state:newState() })
  assert.equal(kept.store.unsaved,false)
  assert.deepEqual(storage.state,newState())
  assert.equal(storage.data.get(SETTINGS_KEY),settings)
  assert.equal(storage.data.get(OTHER),'남의 것')
  // 고르지 않고 나가면 다시 실행해도 가1 시범부터 나온다.
  const again = tab(storage)
  assert.deepEqual([again.state,again.settings.helpAt,again.settings.mostBoards],[newState(),1,2])
  assert.equal(again.session(1).name,'a1 demo demo main')
  assert.equal(again.play.meet,'new')
  // 지운 자리에서 가3을 고르면 가3 시범부터 나온다.
  const chosen = tab(storage)
  chosen.state = chosen.store.clear(chosen.state).state
  chosen.move('a3')
  assert.equal(tab(storage).session(1).name,'a3 demo demo main')
  assert.equal(stayOf(C,tab(storage).progress).flag,false)
})

test('설정의 처음 값과 검증', () => {
  assert.deepEqual(newSettings(),{ sound:true, voice:false, mostBoards:3, boards:3, skipChoice:false, helpAt:2, calm:null })
  assert.deepEqual([MOST_BOARDS,MOST_BOARDS_START,BOARDS_START,HELP_AT_CHOICES,HELP_AT_START],[[2,3],3,3,[1,2,3],2])
  assert.deepEqual(boardChoices(newSettings()),[1,2,3])
  // 가장 많은 판 수를 기본값보다 작게 줄이면 기본값도 그 수로 낮춘다. 다시 늘려도 기본값은 그대로다.
  const fewer = changeSettings(newSettings(),{ mostBoards:2 })
  assert.deepEqual([fewer.mostBoards,fewer.boards,boardChoices(fewer)],[2,2,[1,2]])
  assert.deepEqual(changeSettings(fewer,{ mostBoards:3 }).boards,2)
  assert.equal(changeSettings(newSettings(),{ boards:1 }).boards,1)
  assert.equal(changeSettings(changeSettings(newSettings(),{ boards:1 }),{ mostBoards:2 }).boards,1)
  assert.equal(changeSettings(fewer,{ boards:3 }).boards,2)
  // 고를 수 없는 값은 받지 않고 지금 값을 둔다.
  const now = changeSettings(newSettings(),{ helpAt:3, calm:true, sound:false, skipChoice:true })
  assert.deepEqual(now,{ sound:false, voice:false, mostBoards:3, boards:3, skipChoice:true, helpAt:3, calm:true })
  for (const change of [{ helpAt:0 },{ helpAt:4 },{ mostBoards:1 },{ mostBoards:4 },{ boards:0 },{ boards:2.5 },{ sound:'on' },{ calm:'yes' },{ skipChoice:1 },{ step:'a3' }])
    assert.deepEqual(changeSettings(now,change),now,JSON.stringify(change))
  assert.equal(changeSettings(now,{ calm:null }).calm,null)
  // 저장된 설정은 맞는 값만 쓰고 나머지는 처음 값으로 한다. 모르는 필드는 버린다.
  assert.deepEqual(fixSettings({ sound:false, helpAt:9, mostBoards:2, boards:3, extra:1 }),{ ...newSettings(), sound:false, mostBoards:2, boards:2 })
  for (const value of [null,undefined,[],'x',3]) assert.deepEqual(fixSettings(value),newSettings())
  const storage = mockStorage({ [SETTINGS_KEY]:'{"sound":false,"helpAt":"빨리"' })
  assert.deepEqual(tab(storage).settings,newSettings())
  const saved = tab(mockStorage({ [SETTINGS_KEY]:JSON.stringify({ ...newSettings(), helpAt:1, boards:7 }) })).settings
  assert.deepEqual(saved,{ ...newSettings(), helpAt:1 })
})

test('한 흐름 예: 가4에서 시작해 매번 세 판을 고른다', () => {
  const storage = mockStorage()
  let now = tab(storage).move('a4')
  const reopen = () => (now = tab(storage))
  const names = []
  const next = () => {
    if (now.state.play) now.more()
    else now.session(3)
    names.push(now.name)
    return now
  }
  // 놀이 1: 가4 시범, 함께, 혼자 첫째
  next().finish()
  next().finish()
  next().input(lift(0)).input((board,game) => tapBoard(board,game,center([0,0]))).input(miss(0))
  assert.equal(now.play.game.rejects,1)
  // 한 번 거절된 뒤 새로고침한다. 조각이 들린 채 복원되고, 한 번 더 거절되면 돌리기 단서가 나온다.
  reopen()
  assert.deepEqual([now.screen,now.play.game.held,now.play.game.rejects],['board',0,1])
  now.input((board,game) => tapBoard(board,game,center([0,0]))).input(miss(0))
  assert.deepEqual([now.play.game.rejects,now.play.game.help.extra,now.play.game.help.shown],[2,'cue',['turn']])
  now.finish()
  // 끝낸 뒤 완료 장면에서 다시 열어도 시작 3회, 완료 3회, 남은 판 0이다. 가4는 도움이 나온 판 1.
  reopen()
  assert.deepEqual([now.screen,...counts(now.state),now.state.today.left],['complete',3,3,0,0])
  assert.deepEqual([now.here('a4').clean,now.here('a4').helped],[0,1])
  assert.equal(afterComplete(C,now.state),'wrap')
  now.stop()
  // 놀이 2: 기준을 채운 앞선 걸음이 없어 복습이 없다. 두 판을 도움 없이 끝내 가5가 열린다.
  next().finish()
  next().finish()
  assert.equal(now.progress.step,'a5')
  next().finish().stop()
  // 놀이 3: 가5에서 끝낸 판이 아직 시범 하나라 복습이 없다. 첫째에서 도움이 나오고 둘째는 도움 없이 끝낸다.
  reopen()
  next().finish()
  next().finish('cue')
  next().finish().stop()
  assert.deepEqual([now.here('a5').clean,now.here('a5').helped,now.progress.step],[1,1,'a5'])
  // 놀이 4: 복습으로 가4의 다음 판, 가5 혼자 셋째를 도움 없이 끝내 완주, 그 뒤는 가4와 가5를 돌아가며 낸다.
  reopen()
  next().finish()
  next().finish()
  assert.equal(now.progress.step,'b1')
  next().finish().stop()
  assert.deepEqual(names,[
    'a4 demo demo main','a4 guided cued main','a4 solo1 plain main',
    'a4 solo2 plain main','a4 solo3 plain main','a5 demo demo main',
    'a5 guided cued main','a5 solo1 plain main','a5 solo2 plain main',
    'a4 solo4 plain review','a5 solo3 plain main','a4 solo5 plain review'
  ])
  reopen()
  assert.equal(now.session(3).name,'a5 solo4 plain review')
  // 지도의 모양과 진도가 집계와 어긋나지 않는다. 끝낸 원판마다 모양이 하나씩 있다.
  assert.deepEqual(counts(now.state),[13,12,0])
  const ended = [...new Set(now.state.tally.filter(row => results(row) > 0).map(row => row.level))].sort()
  assert.deepEqual(Object.keys(now.progress.works).sort(),ended)
  assert.deepEqual(tallyProblems(now.state.tally,registryOf(C)),[])
  // 나 구간은 보호자 화면의 맛보기로만 열린다.
  assert.equal(now.state.tally.some(row => row.level.startsWith('b')),false)
})
