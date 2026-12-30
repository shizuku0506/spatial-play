// A4. 한 번 놀이의 흐름, 완료와 마무리, 다시 보기와 다시 하기. 걸음과 집계의 규칙은 tests/progress.test.js가 보고, 여기서는 화면의 차례를 본다. 지도와 장소의 배치는 fit.test.js가 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { COLLECTION } from '../../app/js/content/puzzles.js'
import { boardOfPlay } from '../../app/js/core/progress.js'
import { nextMoves } from '../../app/js/core/solve.js'
import { launch, SCREENS, serve, sleep, until } from './driver.js'
import { boardState, busy, button, cell, closePages, FAST, game, heldIs, middleOf, onto, openBoard, quit, rest, saved, slot, solveByTap, tasterState, villageState } from './scenes.js'

let server, browser
test.before(async () => { server = await serve(); browser = await launch() })
test.afterEach(closePages)
test.after(async () => { await browser?.close(); await server?.close() })
const open = (state,options) => openBoard(browser,server.url,state,{ before:FAST, ...options })
const sum = ({ tally },name) => tally.reduce((total,item) => total + item[name],0)
const wrapUp = async (page,to) => {
  await onto(page,'wrap')
  await button(page,'.wrap-screen .big-button')
  await page.tap('.big-button')
  await onto(page,to)
}

test('A4 판 수를 골라 끝까지 하면 고르는 화면 없이 마무리 뒤 지도로 돌아가고, 완료 화면을 다시 열어도 다시 세지 않는다', async () => {
  const page = await open(villageState())
  const before = await saved(page)
  // 연달아 눌러도 판 수 고르기에서 멈춘다.
  const start = await middleOf(page,'.start')
  for (let i = 0; i < 5; i++) await page.tapAt(...start)
  await onto(page,'count')
  assert.deepEqual(await page.run(() => [...document.querySelectorAll('.count')].map(item => [item.dataset.count,item.querySelectorAll('.lot').length,item.matches('.usual')])),
    [['1',1,false],['2',2,false],['3',3,true]])
  await page.tap('.stop')
  await onto(page,'map')
  assert.deepEqual(await saved(page),before)
  await page.tap('.start')
  await onto(page,'count')
  await page.tap('.count[data-count="2"]')
  await onto(page,'board')
  await rest(page)
  await solveByTap(page)
  // 모양이 지도로 옮겨 가 그 자리에 남는다.
  await until(() => page.box('.village'),'지도로 옮겨 감')
  await button(page,'.choose')
  assert.ok(await page.box('.place[data-step="a1"] .mini[data-work="a1-d1"]'))
  assert.equal(await page.box('.flying'),null)
  const done = await saved(page)
  assert.deepEqual([done.today,sum(done,'started')],[{ chosen:2, left:1 },1])
  for (let i = 0; i < 2; i++) {
    await page.reload()
    await onto(page,'complete')
    assert.deepEqual(await saved(page),done)
  }
  await button(page,'.choose')
  // 저절로 넘어가지 않는다.
  await sleep(700)
  assert.deepEqual(await saved(page),done)
  await page.tap('.more')
  await onto(page,'board')
  await solveByTap(page)
  await onto(page,'complete')
  await until(async () => { assert.equal(await page.box('.choose'),null); return page.box('.wrap-screen') },'고르는 화면 없이 마무리')
  const end = await saved(page)
  assert.deepEqual([end.play,end.today,sum(end,'started'),sum(end,'stopped'),sum(end,'stoppedHelped')],[null,null,2,0,0])
  await wrapUp(page,'map')
  assert.deepEqual(await page.run(() => [...document.querySelectorAll('.mini')].map(item => item.dataset.work)),['a1-d1','a1-g1'])
  assert.deepEqual(await saved(page),end)
  assert.deepEqual(page.errors,[])
})

test('처음 연 앱에서 시범, 함께, 혼자 하는 판을 지나고, 혼자 하는 두 판에서 도움이 나오면 받침 판이 나온다', async () => {
  const page = await open(null)
  const seen = []
  const next = async () => {
    await onto(page,'board')
    await rest(page)
    const { play } = await saved(page)
    seen.push([play.id,play.mode,Boolean(play.game.help.cue?.frame)])
    return play
  }
  // 맞지 않는 조각을 네 번 놓는다. 둘째부터 빈 틀, 맞는 조각, 시범이 하나씩 나오고 조각은 든 채로 남는다.
  const stumble = async play => {
    const { board } = boardOfPlay(COLLECTION,play)
    const wrong = board.pieces.findIndex((_,i) => !nextMoves(board,play.game).some(({ piece }) => piece === i))
    await page.tap(slot(wrong))
    await heldIs(page,wrong)
    for (const [i,kind] of [null,'cue','cue','demo'].entries()) {
      await rest(page)
      await page.tap(cell(...board.cells[0]))
      if (kind) await busy(page,kind)
      const { rejects, help, held, pieces } = await game(page)
      assert.deepEqual([rejects,help.extra,held,pieces.some(({ at }) => at)],[i + 1,kind ?? 'none',wrong,false])
    }
  }
  const finish = async () => { await solveByTap(page); await onto(page,'complete') }
  const start = async () => {
    await onto(page,'map')
    await page.tap('.start')
    await onto(page,'count')
    await page.tap('.count.usual')
  }
  const more = async () => { await button(page,'.choose'); await page.tap('.more') }

  await start()
  await next()
  await finish()
  await more()
  await next()
  await finish()
  await more()
  await stumble(await next())
  await finish()
  await wrapUp(page,'map')
  await start()
  await stumble(await next())
  await finish()
  await more()
  await next()
  assert.deepEqual(seen,[['a1-d1','demo',false],['a1-g1','cued',true],['a1-s1','plain',false],['a1-s2','plain',false],['a1-s1','cued',true]])
  assert.deepEqual(page.errors,[])
  assert.ok(page.requests.every(url => url.startsWith(server.url)),page.requests.join('\n'))
})

test('A4 그만하기를 취소하면 배치가 남고, 확정하면 그만둔 판 하나로 마무리 뒤 지도로 간다', async () => {
  const page = await open(boardState('a5',1))
  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tap(cell(0,0))
  await until(async () => (await game(page)).pieces[0].at,'놓기')
  const before = await saved(page)
  await page.tap('.stop')
  await page.tap('[data-hit="stay"]')
  await until(async () => !await page.box('.ask'),'취소')
  assert.deepEqual(await saved(page),before)
  await quit(page)
  await onto(page,'wrap')
  const after = await saved(page)
  assert.deepEqual([after.play,after.today,sum(after,'stopped'),after.progress.works],[null,null,1,{}])
  await wrapUp(page,'map')
  await page.reload()
  await onto(page,'map')
  assert.deepEqual(await saved(page),after)

  // 시범 도중. 마무리에서 닫았다 열면 지도다.
  const demo = await open(boardState('a4','demo'))
  await busy(demo,'demo')
  await quit(demo)
  await onto(demo,'wrap')
  assert.equal(sum(await saved(demo),'stopped'),1)
  await demo.reload()
  await onto(demo,'map')
  assert.deepEqual([...page.errors,...demo.errors],[])
})

test('A4 완료 장면과 고르는 화면의 그만은 그만둔 횟수에 들지 않는다', async () => {
  for (const early of [true,false]) {
    const page = await open(boardState('a1',0))
    await solveByTap(page)
    await onto(page,'complete')
    if (!early) await button(page,'.choose')
    await page.tap(early ? '.stop' : '.choose [data-hit="stop"]')
    await onto(page,'wrap')
    const state = await saved(page)
    assert.deepEqual([state.play,sum(state,'stopped'),sum(state,'cleanR0'),Object.keys(state.progress.works)],[null,0,1,['a1-s1']])
  }
})

test('A4 맛보기는 지도로 옮겨 가지 않고 남은 판을 고르며, 끝나면 시작 전과 같다', async () => {
  const page = await open(tasterState(1))
  const { progress, tally } = await saved(page)
  const same = async () => {
    const now = await saved(page)
    assert.deepEqual([now.progress,now.tally,now.today],[progress,tally,null])
    return now
  }
  assert.equal(await page.box('.lots'),null)
  await solveByTap(page)
  await button(page,'.choose')
  assert.equal(await page.run(() => document.querySelectorAll('.village, .flying').length),0)
  await page.tap('.more')
  await onto(page,'board')
  assert.equal((await same()).play.id,'b3-s1')
  await solveByTap(page)
  await until(async () => { assert.equal(await page.box('.choose'),null); return page.box('.wrap-screen') },'마지막 맛보기 뒤 마무리')
  await wrapUp(page,'map')
  assert.equal((await same()).play,null)

  const early = await open(tasterState(0))
  await quit(early)
  await wrapUp(early,'map')
  assert.deepEqual(await saved(early),{ progress, tally, play:null, today:null })
})

test('A4 다시 보기는 아무것도 바꾸지 않고, 다시 하기는 끝내거나 그만두면 장소로 돌아온다', async () => {
  const page = await open(villageState('b1',() => true))
  const before = await saved(page)
  const look = async id => {
    await page.tap(`.work[data-id="${id}"]`)
    await onto(page,'look')
    await button(page,'.choose')
  }
  await page.tap('.place[data-step="a5"]')
  await onto(page,'place')
  assert.equal(await page.run(() => document.querySelectorAll('.work').length),6)
  await look('a5-s3')
  assert.equal(await page.run(() => document.querySelectorAll('.piece').length),2)
  await page.tap('.choose [data-hit="stop"]')
  await onto(page,'place')
  assert.deepEqual(await saved(page),before)

  await look('a5-s3')
  await page.tap('[data-hit="redo"]')
  await onto(page,'board')
  assert.equal(await page.box('.lots'),null)
  assert.deepEqual([(await saved(page)).play.cause,(await saved(page)).today],['replay',null])
  await solveByTap(page)
  await until(async () => { assert.equal(await page.box('.choose, .village'),null); return page.box('.place-screen') },'장소로 돌아옴')
  await onto(page,'place')
  const done = await saved(page)
  assert.deepEqual([done.play,done.progress.steps,done.progress.step,sum(done,'cleanR0')],[null,before.progress.steps,'b1',1])
  assert.ok(await page.box('.work.landed[data-id="a5-s3"]'))

  await look('a5-g1')
  await page.tap('[data-hit="redo"]')
  await onto(page,'board')
  await quit(page)
  await wrapUp(page,'place')
  assert.ok(await page.box('.work[data-id="a5-g1"]'))
  const left = await saved(page)
  assert.deepEqual([left.play,left.progress.steps,sum(left,'stopped')],[null,before.progress.steps,1])
  await page.tap('.stop')
  await onto(page,'map')
  assert.deepEqual(page.errors,[])

  // 개정이 다른 작품은 다시 보기만 된다.
  const old = await open(villageState('a2',['a1-s1'],{ rev:2 }))
  // 아직인 장소를 눌러도 아무 일이 없다.
  await old.tap('.not-yet')
  await sleep(200)
  assert.ok(await old.box('.map-screen'))
  await old.tap('.place[data-step="a1"]')
  await onto(old,'place')
  await old.tap('.work')
  await onto(old,'look')
  await button(old,'.choose')
  assert.equal(await old.box('[data-hit="redo"]'),null)
})

test('판 수 고르기를 건너뛰면 기본값으로 시작하고, 가장 많은 수가 둘이면 그림도 둘이다', async () => {
  const skip = await open(villageState(),{ settings:{ skipChoice:true, boards:2 } })
  await skip.tap('.start')
  await onto(skip,'board')
  assert.deepEqual((await saved(skip)).today,{ chosen:2, left:2 })
  const two = await open(villageState(),{ settings:{ mostBoards:2, boards:1 } })
  await two.tap('.start')
  await onto(two,'count')
  assert.deepEqual(await two.run(() => [...document.querySelectorAll('.count')].map(item => item.matches('.usual'))),[true,false])
})

test('옮겨 가는 도중에 화면을 돌려도 제자리에 내려앉고 한 번만 센다', async () => {
  const page = await open(boardState('a2',3),{ before:'' })
  await solveByTap(page)
  await until(() => page.box('.flying'),'옮겨 가기')
  await page.screen(SCREENS.phoneLandscape)
  await button(page,'.choose')
  const mini = await page.box('.mini[data-work="a2-s4"]'), pond = await page.box('.place[data-step="a2"]')
  assert.ok(mini.x > pond.x && mini.x + mini.width < pond.x + pond.width && mini.y > pond.y && mini.y + mini.height <= pond.y + pond.height)
  const state = await saved(page)
  assert.deepEqual([state.today.left,sum(state,'cleanR0')],[2,1])
  assert.deepEqual(page.errors,[])
})

test('키보드로 장소에 들어가 다시 보고, 지도에서 놀이를 시작한다', async () => {
  const page = await open(villageState('a2',['a1-s1']),{ reducedMotion:true })
  const press = async selector => {
    for (let i = 0; i < 12 && !await page.run(target => document.activeElement.matches(target),selector); i++) await page.key('Tab')
    assert.ok(await page.run(target => document.activeElement.matches(target),selector),selector)
    await page.key('Enter')
  }
  await press('.place[data-step="a1"]')
  await onto(page,'place')
  await press('.work')
  await button(page,'.choose')
  await press('.choose [data-hit="stop"]')
  await onto(page,'place')
  await press('.stop')
  await onto(page,'map')
  await press('.start')
  await onto(page,'count')
  await press('.count.usual')
  await onto(page,'board')
  assert.equal((await saved(page)).today.chosen,3)
})
