// A9와 접촉 처리(A8 가운데 판 화면의 누름). 뒤로 가기, 새로고침 막기 같은 브라우저 동작은 back.test.js가 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { COLLECTION } from '../../app/js/content/puzzles.js'
import { launch, SCREENS, serve, until } from './driver.js'
import { boardState, busy, cell, closePage, closePages, game, gameWhen, heldIs, middleOf, openBoard, rest, saved, slot, solveByTap, tasterState } from './scenes.js'

let server, browser
test.before(async () => { server = await serve(); browser = await launch() })
test.afterEach(closePages)
test.after(async () => { await browser?.close(); await server?.close() })
const open = (state,options) => openBoard(browser,server.url,state,options)
const BAR3 = 2 // 가5 목록에서 세 칸 막대(0)와 한 칸(1)으로 네 칸 줄을 채우는 판의 차례

test('A9 끌지 않고 누르기만으로 모든 판을 끝낸다', async t => {
  const boards = [
    ...COLLECTION.steps.flatMap(({ step, solo }) => ['demo','guided',...solo.keys()].map(which => boardState(step,which))),
    ...COLLECTION.tasters.map((_,index) => tasterState(index))
  ]
  assert.equal(boards.length,49)
  // 앞에 나온 화면만 접촉에 바로 답하므로 두 줄로 나눠 할 때는 브라우저도 따로 띄운다.
  const other = await launch()
  // 판마다 기다리는 시간을 줄인다. 차례와 입력 막기는 그대로다.
  const before = 'const wait = setTimeout; window.setTimeout = (run,ms,...rest) => wait(run,ms / 6,...rest)'
  t.after(other.close)
  await Promise.all([[browser,SCREENS.phone],[other,SCREENS.tabletLandscape]].map(async ([where,screen],lane) => {
    for (const state of boards.filter((_,i) => i % 2 === lane)) {
      const page = await openBoard(where,server.url,state,{ reducedMotion:true, screen, before })
      const done = await solveByTap(page)
      assert.equal(done.applied,true,done.id)
      await until(() => page.box('.complete-screen'),`${done.id} 완료 화면`)
      assert.deepEqual(page.errors,[],done.id)
      await closePage(page)
    }
  }))
})

test('A9 끌어 놓으면 조각 그림이 있던 자리에 놓이고, 뗀 직후 한 번 더 눌린 것으로 처리되지 않는다', async () => {
  const page = await open(boardState('a5',BAR3))
  const from = await middleOf(page,slot(0))
  // 막대의 가운데를 잡아 둘째 자리로 끈다. 조각 그림의 왼쪽 위가 [1.2, 0.3]에 오게 한다.
  const first = await page.box(cell(0,0))
  const to = [first.x + first.width * (1.2 + 1.5),first.y + first.height * (0.3 + 0.5)]
  await page.dragTo(from,to)
  let state = await gameWhen(page,({ pieces }) => pieces[0].at,'끌어 놓기')
  assert.deepEqual([state.pieces[0].at,state.held,state.rejects,state.repicks],[[1,0],null,0,0])
  await rest(page)
  assert.deepEqual(await game(page),state)

  // 놓인 조각을 밖으로 끌어내면 조각함에 든 채로 남는다. 다시 집기 1, 거절 0
  await page.dragTo(to,from)
  state = await heldIs(page,0)
  assert.deepEqual([state.pieces[0].at,state.repicks,state.rejects],[null,1,0])
  // 맞지 않는 곳에 끌어 놓으면 그 자리에서 거절되고 든 채로 돌아온다.
  await page.dragTo(from,[first.x + first.width * 0.2,first.y + first.height / 2])
  await busy(page,'return')
  state = await game(page)
  assert.deepEqual([state.held,state.rejects,state.repicks],[0,1,1])
  await rest(page)
  // 조각함 안에서 끌면 아무 일도 없다.
  await page.dragTo(from,[from[0] + 40,from[1] + 30])
  assert.deepEqual(await game(page),state)
  assert.deepEqual(page.errors,[])
})

test('A9 끌던 중 접촉이 끊기거나 화면이 돌아가거나 가려지면 끌기 전 그대로다', async () => {
  const page = await open(boardState('a5',BAR3,{ inputs:[{ type:'tray', piece:0 },{ type:'board', point:[0.5,0.5] }] }))
  const before = await game(page)
  const rested = await page.box('.piece[data-piece="0"] .edge')
  const from = await middleOf(page,cell(1,0)), to = [from[0] + 20,from[1] + 200]
  const back = () => until(async () => {
    const { x, y } = await page.box('.piece[data-piece="0"] .edge')
    return Math.hypot(x - rested.x,y - rested.y) < 1 && !await page.box('.dragging')
  },'제자리로 돌아오기')
  await page.dragTo(from,to,{ cancel:true })
  await back()
  assert.deepEqual(await game(page),before)

  const hold = async () => {
    await page.touch('touchStart',[from])
    for (const share of [0.3,0.7,1]) await page.touch('touchMove',[[from[0] + 20 * share,from[1] + 200 * share]])
    await until(() => page.box('.dragging'),'끌기 시작')
  }
  await hold()
  await page.visible(false)
  await page.visible(true)
  await page.touch('touchEnd')
  await back()
  assert.deepEqual(await game(page),before)

  await hold()
  await page.screen(SCREENS.phoneLandscape)
  await until(async () => !await page.box('.dragging'),'돌아가면 끊김')
  await page.touch('touchEnd')
  await page.screen(SCREENS.phone)
  await back()
  assert.deepEqual(await game(page),before)
  assert.ok((await solveByTap(page)).applied)
})

test('한 접촉은 한 번, 이어 누름은 각각 처리하고 윤곽 밖에 닿은 손은 막지 않는다', async () => {
  const page = await open(boardState('a4',1))
  const at = await middleOf(page,slot(0))
  await page.tapAt(...at)
  await heldIs(page,0)
  const turn = await middleOf(page,'.turn')
  await page.tapAt(...turn)
  await page.tapAt(...turn)
  assert.deepEqual(await gameWhen(page,({ turns }) => turns === 2,'두 번 돌리기').then(({ turns, pieces }) => [turns,pieces[0].turn]),[2,2])
  // 강물 위에 손을 올려 둔 채 돌리기 표시를 누른다.
  const first = await page.box(cell(0,0))
  const palm = [first.x - 60,first.y + 260]
  await page.touch('touchStart',[[...palm,0]])
  await page.touch('touchStart',[[...turn,1]])
  await page.touch('touchEnd',[[...turn,1]])
  await gameWhen(page,({ turns }) => turns === 3,'손을 올려 둔 채 돌리기')
  await page.touch('touchEnd')
  assert.equal((await game(page)).turns,3)
  // 누른 채 멀리 미끄러진 것은 누름이 아니다.
  await page.dragTo(turn,[turn[0] - 90,turn[1]])
  assert.equal((await game(page)).turns,3)
  // 고정되지 않은 빈 곳과 윤곽 밖은 아무 일도 없다.
  await page.tapAt(...palm)
  assert.equal((await game(page)).held,0)
})

test('마지막 조각을 놓고 이어 눌러도 완료는 한 번이고 다음 판으로 저절로 넘어가지 않는다', async () => {
  const page = await open(boardState('a1',0))
  await page.tap(slot(0))
  await heldIs(page,0)
  const at = await middleOf(page,cell(1,0))
  for (let i = 0; i < 8; i++) await page.tapAt(...at)
  await until(() => page.box('.complete-screen'),'완료 화면')
  for (let i = 0; i < 5; i++) await page.tapAt(196,650)
  await until(() => page.box('.choose'),'고르는 화면')
  await rest(page)
  const { play, today, tally } = await saved(page)
  assert.deepEqual([play.applied,today.left,tally.map(({ started, cleanR0 }) => [started,cleanR0])],[true,2,[[1,1]]])
  assert.deepEqual(page.errors,[])
})
