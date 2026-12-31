// A6의 저장 상황표 가운데 실제 브라우저 저장소로 보는 것과 A8의 복원. 규칙은 tests/store.test.js가 모의 저장으로 보고, 여기서는 화면을 새로 읽고, 닫았다 열고, 두 화면을 함께 열어 본다.
// 다음에 낼 시범 판의 개정 번호가 바뀌는 줄은 판 자료를 바꿔야 해서 tests/store.test.js만 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { newState } from '../../app/js/core/progress.js'
import { SETTINGS_KEY, STATE_KEY } from '../../app/js/core/store.js'
import { launch, serve, sleep, until } from './driver.js'
import { boardState, busy, button, cell, closePage, closePages, FAST, game, gameWhen, heldIs, onto, openAgain, openBoard, quit, rest, saved, slot, solveByTap, solveUnsaved, tasterState, villageState } from './scenes.js'

let server, browser
test.before(async () => { server = await serve(); browser = await launch() })
test.afterEach(closePages)
test.after(async () => { await browser?.close(); await server?.close() })
const open = (state,options) => openBoard(browser,server.url,state,{ before:FAST, ...options })
const sum = ({ tally },name) => tally.reduce((total,item) => total + item[name],0)
const finished = state => ['cleanR0','cleanR1','cleanR3','retried1','retried3','helpCue','helpDemo'].reduce((total,name) => total + sum(state,name),0)
// 화면을 닫고 같은 저장소로 새로 연다.
const reopen = async page => {
  await closePage(page,{ keep:true })
  return openAgain(browser,server.url,page,{ before:FAST })
}
const write = (page,state) => page.run((key,text) => localStorage.setItem(key,text),STATE_KEY,JSON.stringify(state))
const own = page => assert.ok(page.requests.every(url => url.startsWith(server.url)),page.requests.join('\n'))

test('A6 시범 직후, 첫 조각과 마지막 조각을 놓은 직후, 완료 장면, 고르는 화면, 마무리에서 닫고 다시 열어도 시작과 완료와 차감이 한 번이다', async () => {
  let page = await open(boardState('a5','demo'))
  await busy(page,'demo')
  await rest(page)
  const start = await saved(page)
  assert.deepEqual([sum(start,'started'),finished(start),start.today],[1,0,{ chosen:3, left:3 }])
  // 시범 직후. 놓인 조각이 없으므로 시범이 다시 나온다.
  page = await reopen(page)
  await busy(page,'demo')
  await rest(page)
  assert.deepEqual(await saved(page),start)

  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tap(cell(0,0))
  await gameWhen(page,({ pieces }) => pieces[0].at,'첫 조각')
  const one = await saved(page)
  await page.reload()
  await onto(page,'board')
  // 놓인 조각이 있으므로 시범을 다시 보여 주지 않는다.
  assert.ok(!await page.run(() => document.querySelector('.screen').dataset.busy))
  assert.deepEqual([await saved(page),await page.box(slot(0)),finished(one)],[one,null,0])

  await page.tap(slot(1))
  await heldIs(page,1)
  await page.tap(cell(2,0))
  const done = await until(async () => { const now = await saved(page); return now.play.applied && now },'마지막 조각')
  assert.deepEqual([sum(done,'started'),finished(done),done.today,Object.keys(done.progress.works),done.progress.steps.a5.finished],[1,1,{ chosen:3, left:2 },['a5-d1'],1])
  // 마지막 조각을 놓은 직후, 완료 장면, 고르는 화면. 완료 장면이 다시 나올 뿐 더 세지 않는다.
  page = await reopen(page)
  await until(() => page.box('.complete-screen'),'완료 화면')
  await busy(page,'finish')
  await page.reload()
  await button(page,'.choose')
  page = await reopen(page)
  await button(page,'.choose')
  assert.deepEqual(await saved(page),done)
  assert.ok(await page.box('.mini[data-work="a5-d1"]'))

  // 그만을 고른 뒤 마무리 장면에서 닫고 다시 열면 지도다.
  await page.tap('.choose [data-hit="stop"]')
  await until(() => page.box('.wrap-screen'),'마무리')
  const end = await saved(page)
  assert.deepEqual([end.play,end.today,sum(end,'started'),finished(end),sum(end,'stopped')],[null,null,1,1,0])
  page = await reopen(page)
  await onto(page,'map')
  assert.ok(await page.box('.mini[data-work="a5-d1"]'))
  assert.deepEqual(await saved(page),end)
  assert.deepEqual(page.errors,[])
  own(page)
})

test('A6 첫 거절 직후에 다시 열면 든 조각과 어긋난 횟수가 남아 한 번 더 거절될 때 단서가 나오고, 도움이 나온 판으로 끝난다', async () => {
  const page = await open(boardState('a4',0))
  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tap(cell(0,0))
  let state = await gameWhen(page,({ rejects }) => rejects === 1,'첫 거절')
  assert.deepEqual([state.held,state.help.misses,state.help.cue],[0,{ bar2:1 },null])
  await page.reload()
  await onto(page,'board')
  assert.deepEqual(await game(page),state)
  assert.ok(await page.box('.piece.raised'))
  await page.tap(cell(0,0))
  state = await gameWhen(page,({ rejects }) => rejects === 2,'둘째 거절')
  assert.deepEqual([state.held,state.help.extra,state.help.cue.point],[0,'cue','turn'])
  await rest(page)
  // 보이던 단서까지 돌아온다.
  await page.reload()
  await onto(page,'board')
  assert.deepEqual(await game(page),state)
  assert.ok(await page.box('.hand'))
  await solveByTap(page)
  await page.reload()
  await until(() => page.box('.complete-screen'),'완료 화면')
  const end = await saved(page)
  assert.deepEqual([sum(end,'started'),finished(end),sum(end,'helpCue'),end.today.left,end.progress.steps.a4.helped,end.progress.steps.a4.clean],[1,1,1,2,1,0])
  assert.deepEqual(page.errors,[])
})

test('A6 복습과 다시 하기와 맛보기를 도중에 다시 열면 그 판이 그대로이고, 낸 까닭대로 돌아갈 화면이 정해진다', async () => {
  const page = await open(villageState('b1',() => true))
  const before = await saved(page)
  // 완주 뒤의 판은 복습으로 낸다. 시작할 때 옮긴 자리를 다시 열 때 한 번 더 옮기지 않는다.
  await page.tap('.start')
  await onto(page,'count')
  await page.tap('.count[data-count="2"]')
  await onto(page,'board')
  await page.tap('.slot')
  const review = await until(async () => { const now = await saved(page); return now.play.game.held !== null && now },'들기')
  assert.deepEqual([review.play.cause,review.today],['review',{ chosen:2, left:2 }])
  await page.reload()
  await onto(page,'board')
  assert.deepEqual(await saved(page),review)
  assert.ok(await page.box('.lots'))
  await quit(page)
  await until(() => page.box('.wrap-screen'),'마무리')
  await page.back()
  await onto(page,'map')
  const left = await saved(page)
  assert.deepEqual([left.play,left.today,left.progress,sum(left,'started'),sum(left,'stopped')],[null,null,review.progress,1,1])
  assert.notDeepEqual(review.progress.steps,before.progress.steps)

  // 다시 하기. 남은 판 수 그림이 없고 그만두면 그 장소로 돌아간다.
  await page.tap('.place[data-step="a5"]')
  await onto(page,'place')
  await page.tap('.work[data-id="a5-s3"]')
  await button(page,'.choose')
  await page.tap('[data-hit="redo"]')
  await onto(page,'board')
  await page.tap(slot(0))
  await heldIs(page,0)
  const replay = await saved(page)
  await page.reload()
  await onto(page,'board')
  assert.deepEqual([await saved(page),replay.play.cause,replay.today,await page.box('.lots')],[replay,'replay',null,null])
  await quit(page)
  await until(() => page.box('.wrap-screen'),'마무리')
  await page.back()
  await onto(page,'place')
  const now = await saved(page)
  assert.deepEqual([now.play,now.today,now.progress.steps,now.progress.cycle,sum(now,'started'),sum(now,'stopped')],[null,null,left.progress.steps,left.progress.cycle,2,2])

  // 저장된 것이 바뀐 채 뒤로/앞으로 캐시에서 돌아온 것처럼 알리면 저장된 것을 따른다. 실제 캐시는 이 흉내에서 쓰이지 않는다.
  const other = boardState('a5',1)
  await write(page,other)
  await page.run(() => dispatchEvent(new PageTransitionEvent('pageshow',{ persisted:true })))
  await onto(page,'board')
  assert.deepEqual(await saved(page),JSON.parse(JSON.stringify(other)))
  assert.deepEqual(page.errors,[])

  // 맛보기. 첫 조각을 놓고 다시 열어 끝내면 집계와 진행 상태가 시작 전과 같다.
  const taster = await open(tasterState(2))
  const { progress, tally } = await saved(taster)
  await solveByTap(taster,1)
  const placed = await saved(taster)
  assert.equal(placed.play.game.pieces.filter(({ at }) => at).length,1)
  await taster.reload()
  await onto(taster,'board')
  assert.deepEqual(await saved(taster),placed)
  await solveByTap(taster)
  await until(() => taster.box('.wrap-screen'),'마지막 맛보기 뒤 마무리')
  assert.deepEqual(await saved(taster),{ progress, tally, play:null, today:null })
  assert.deepEqual(taster.errors,[])
})

test('A6 저장이 거절되거나 저장소가 막혀도 끝까지 놀 수 있고, 다른 키는 그대로다', async () => {
  const first = boardState('a1','demo')
  // 저장소를 다른 키로 가득 채워 쓰기가 용량 초과로 거절되게 한다.
  const full = `for (let size = 1 << 20; size >= 16; size >>= 2) try { for (let i = 0; i < 64; i++) localStorage.setItem('filler-' + size + '-' + i,'x'.repeat(size)) } catch {}
    window.fillers = localStorage.length`
  const refuse = 'Storage.prototype.setItem = Storage.prototype.getItem = () => { throw new DOMException("막힘","SecurityError") }'
  const none = 'Object.defineProperty(window,"localStorage",{ get() { throw new DOMException("막힘","SecurityError") } })'
  for (const before of [full,refuse,none]) {
    const page = await browser.page({ fresh:true, before:`${FAST}\n${before}` })
    try {
      await page.front()
      await page.goto(server.url)
      await page.tap('.start')
      await onto(page,'count')
      await page.tap('.count[data-count="1"]')
      await busy(page,'demo')
      await rest(page)
      // 다른 앱에 다녀와도 놀이가 그대로다.
      await page.tap(slot(0))
      await until(() => page.box('.slot[aria-pressed="true"]'),'들기')
      await page.visible(false)
      await page.visible(true)
      await sleep(100)
      assert.ok(await page.box('.board-screen .slot[aria-pressed="true"]'),before)
      await page.tap(slot(0))
      await until(async () => !await page.box('.slot[aria-pressed="true"]'),'내려놓기')
      if (before === full) {
        await solveUnsaved(page,first)
        await until(() => page.box('.wrap-screen'),'마무리')
        await button(page,'.wrap-screen .big-button')
        await page.tap('.big-button')
        await onto(page,'map')
        assert.ok(await page.box('.mini[data-work="a1-d1"]'))
        assert.deepEqual(await page.run((...keys) => [...keys.map(key => localStorage.getItem(key)),localStorage.length === window.fillers,localStorage.getItem('filler-1048576-0').length],
          STATE_KEY,SETTINGS_KEY),[null,null,true,1 << 20])
      }
      assert.deepEqual(page.errors,[],before)
      own(page)
    } finally {
      await page.close()
    }
  }
})

test('A6 마지막 쓰기만 실패한 뒤 다시 열면 저장에 성공한 데서 잇고, 잘못된 자료와 개정이 바뀐 판은 버린다', async () => {
  const gate = `const put = Storage.prototype.setItem
    Storage.prototype.setItem = function (...given) { if (window.refuses) throw new DOMException('가득 참','QuotaExceededError'); return put.apply(this,given) }`
  const page = await open(boardState('a5',2),{ before:`${FAST}\n${gate}` })
  await page.tap(slot(1))
  await heldIs(page,1)
  await page.tap(cell(3,0))
  await gameWhen(page,({ pieces }) => pieces[1].at,'첫 조각')
  const kept = await saved(page)
  await page.run(() => { window.refuses = true })
  await page.tap(slot(0))
  await page.tap(cell(0,0))
  await until(() => page.box('.complete-screen'),'저장하지 못한 채 완료 화면')
  assert.deepEqual(await saved(page),kept)
  await page.reload()
  await onto(page,'board')
  assert.deepEqual([await saved(page),await page.box(slot(1))],[kept,null])
  await solveByTap(page)
  await until(() => page.box('.complete-screen'),'완료 화면')
  const end = await saved(page)
  assert.deepEqual([sum(end,'started'),finished(end),end.today.left,Object.keys(end.progress.works)],[1,1,2,['a5-s3']])
  assert.deepEqual(page.errors,[])

  // 잘못된 자료. 처음 상태로 시작하고, 읽기만 해서는 고쳐 쓰지 않으며, 다른 키를 건드리지 않는다.
  const broken = `localStorage.setItem('${STATE_KEY}','{"progress":'); localStorage.setItem('${SETTINGS_KEY}','{"boards":99,"sound":"yes","mostBoards":2}'); localStorage.setItem('other','1')`
  const bad = await browser.page({ fresh:true, before:`${FAST}\nif (!localStorage.getItem('other')) { ${broken} }` })
  await bad.front()
  await bad.goto(server.url)
  await onto(bad,'map')
  assert.deepEqual(await bad.run(key => localStorage.getItem(key),STATE_KEY),'{"progress":')
  await bad.tap('.start')
  await onto(bad,'count')
  assert.equal(await bad.run(() => document.querySelectorAll('.count').length),2)
  await bad.tap('.count.usual')
  await onto(bad,'board')
  const fresh = await saved(bad)
  assert.deepEqual([fresh.play.id,fresh.today.chosen,sum(fresh,'started'),await bad.run(() => localStorage.getItem('other'))],['a1-d1',2,1,'1'])
  assert.deepEqual(bad.errors,[])
  await bad.close()

  // 단서가 없는 조각을 가리키거나 도움의 필드가 빠진 자료. 그 판만 비우고 작품은 남기며, 새 판에서 힌트와 그만하기가 된다.
  const cued = boardState('a1',0,{ inputs:[{ type:'hint' }] })
  for (const help of [{ ...cued.play.game.help, cue:{ type:'repick', piece:88, point:'repick', free:false } },(({ stage, ...rest }) => rest)(cued.play.game.help)]) {
    const { works } = villageState('a2',['a1-s3']).progress
    const hurt = await open({ ...cued, play:{ ...cued.play, game:{ ...cued.play.game, help } }, progress:{ ...cued.progress, works } })
    await onto(hurt,'map')
    assert.ok(await hurt.box('.mini[data-work="a1-s3"]'))
    await hurt.tap('.start')
    await onto(hurt,'count')
    await hurt.tap('.count.usual')
    await onto(hurt,'board')
    await rest(hurt)
    await hurt.tap('.hint')
    await gameWhen(hurt,({ help:{ cue } }) => cue,'힌트')
    await hurt.tap('.stop')
    await until(() => hurt.box('.ask'),'그만하기')
    assert.deepEqual(hurt.errors,[])
    await closePage(hurt)
  }

  // 개정 번호가 바뀐 판의 끝내지 못한 배치. 시작만 남고 지도가 열리며 작품과 지난 집계는 남는다.
  const old = boardState('a5',2,{ inputs:[{ type:'tray', piece:0 }] })
  const stale = await open({ ...old, play:{ ...old.play, rev:old.play.rev + 1 }, progress:{ ...old.progress, works:villageState('a2',['a1-s1']).progress.works } })
  await onto(stale,'map')
  assert.ok(await stale.box('.mini[data-work="a1-s1"]'))
  await stale.tap('.start')
  await onto(stale,'count')
  await stale.tap('.count[data-count="1"]')
  await onto(stale,'board')
  const next = await saved(stale)
  assert.deepEqual([next.play.id,next.play.rev,next.play.game.held,next.today,sum(next,'started'),finished(next),sum(next,'stopped'),Object.keys(next.progress.works)],
    ['a5-s3',old.play.rev,null,{ chosen:1, left:1 },2,0,0,['a1-s1']])
  assert.deepEqual(stale.errors,[])
})

test('A6 다른 화면이 진행하거나 기록을 지웠으면 옛 화면은 저장된 것을 따르고 덮어쓰지 않는다', async () => {
  const old = await open(villageState('a2',['a1-s1']))
  // 지도만 열고 아무것도 쓰지 않은 채 가려진 화면.
  await old.visible(false)
  const other = await openAgain(browser,server.url,old,{ before:FAST })
  // 뒤에 있는 화면도 보이는 것으로 알게 해 두 화면이 함께 보이는 때를 흉내 낸다.
  await other.visible(true)
  await other.tap('.start')
  await onto(other,'count')
  await other.tap('.count[data-count="1"]')
  await busy(other,'demo')
  await rest(other)
  await other.tap(slot(0))
  const held = await until(async () => { const now = await saved(other); return now.play.game.held === 0 && now },'들기')
  assert.ok(await old.box('.map-screen'))
  await old.front()
  await old.visible(true)
  await until(() => old.box('.board-screen .piece.raised'),'옛 화면이 저장된 판을 따름')
  assert.deepEqual(await saved(old),held)

  // 두 화면이 함께 보일 때. 한쪽에서 끝내면 다른 쪽도 따라가고, 이어서 다른 쪽에서 눌러도 앞의 진행이 남는다.
  await rest(old)
  await solveByTap(old)
  await until(() => old.box('.wrap-screen'),'마무리')
  const done = await saved(old)
  assert.deepEqual([done.play,finished(done),Object.keys(done.progress.works)],[null,1,['a1-s1','a2-d1']])
  await until(() => other.box('.map-screen .mini[data-work="a2-d1"]'),'다른 화면이 따라감')
  await other.front()
  await sleep(400)
  await other.tap('.start')
  await onto(other,'count')
  await other.tap('.count[data-count="2"]')
  await onto(other,'board')
  const going = await saved(other)
  assert.deepEqual([going.play.id,sum(going,'started'),finished(going),Object.keys(going.progress.works)],['a2-g1',2,1,['a1-s1','a2-d1']])

  // 가려진 줄 알아 다른 화면이 썼다는 알림을 넘긴 옛 화면. 다시 보인다는 알림 없이, 기록을 지운 것을 모르는 채 눌러도 그 누름은 버려지고 지운 기록이 되살아나지 않는다.
  await until(() => old.box('.board-screen'),'옛 화면이 따라감')
  await old.visible(false)
  await write(other,newState())
  await old.front()
  await sleep(400)
  await old.tap('.slot')
  await onto(old,'map')
  assert.equal(await old.box('.mini'),null)
  assert.deepEqual(await saved(old),JSON.parse(JSON.stringify(newState())))

  // 완료 장면이 끝나 저절로 떠날 때도 쓰기 전에 본다.
  await old.tap('.start')
  await onto(old,'count')
  await old.tap('.count[data-count="1"]')
  await busy(old,'demo')
  await rest(old)
  await solveByTap(old)
  const newer = JSON.parse(JSON.stringify(villageState('a3',['a1-s1'])))
  await write(other,newer)
  await until(() => old.box('.map-screen .mini[data-work="a1-s1"]'),'옛 화면이 새 진행을 따름')
  assert.deepEqual(await saved(old),newer)
  assert.deepEqual([...old.errors,...other.errors],[])
  await closePage(other,{ keep:true })
})

test('마지막 조각을 놓은 직후 다른 화면이 설정을 바꿔도 완료 화면으로 넘어간다', async () => {
  const page = await open(boardState('a1',0))
  await page.run(key => {
    // 완료로 넘어가기 전의 짧은 사이에 다른 화면이 설정만 바꾼 것처럼 쓴다.
    const timer = setInterval(() => {
      if (document.querySelector('.screen').dataset.busy !== 'finish') return
      clearInterval(timer)
      localStorage.setItem(key,JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), sound:false }))
      window.changed = Boolean(document.querySelector('.board-screen'))
      dispatchEvent(new Event('storage'))
    },5)
  },SETTINGS_KEY)
  await solveByTap(page)
  await until(() => page.run(() => window.changed),'판 화면에서 설정이 바뀜')
  await until(() => page.box('.complete-screen'),'완료 화면')
  await button(page,'.choose')
  const state = await saved(page)
  assert.deepEqual([state.play.applied,finished(state)],[true,1])
  assert.deepEqual(page.errors,[])
})

test('A6 시범은 시작될 때 본 것으로 센다. 거절된 조각이 돌아오는 동안 닫히면 시범이 나오지 않은 것이다', async () => {
  const inputs = [{ type:'tray', piece:0 },...Array(2).fill({ type:'board', point:[0.5,0.5] })]
  const state = boardState('a4',0,{ inputs })
  assert.equal(state.play.game.help.extra,'cue')
  // 돌아오는 중에 새로 읽는다. 앞서 나온 단서까지만 남고, 다음 도움에서 시범을 받는다.
  const page = await open(state)
  await rest(page)
  await page.tap(cell(0,0))
  await busy(page,'return')
  const waiting = await game(page)
  assert.deepEqual([waiting.rejects,waiting.help.extra],[3,'cue'])
  await page.reload()
  await onto(page,'board')
  assert.deepEqual(await game(page),waiting)
  await rest(page)
  await page.tap('.hint')
  await busy(page,'demo')
  await gameWhen(page,({ help }) => help.extra === 'demo','시범을 본 것으로 셈')
  await page.reload()
  await onto(page,'board')
  assert.equal((await game(page)).help.extra,'demo')
  await solveByTap(page)
  const end = await saved(page)
  assert.deepEqual([sum(end,'started'),sum(end,'helpDemo'),sum(end,'helpCue')],[1,1,0])

  // 시범 없이 스스로 끝내면 단서까지 본 것으로 센다.
  const other = await open(state)
  await rest(other)
  await other.tap(cell(0,0))
  await busy(other,'return')
  await other.reload()
  await onto(other,'board')
  await solveByTap(other)
  const cued = await saved(other)
  assert.deepEqual([sum(cued,'helpDemo'),sum(cued,'helpCue')],[0,1])
  assert.deepEqual([page.errors,other.errors],[[],[]])
})
