// A1(지도와 장소 제외), A9의 여백. 화면에 그려진 실제 좌표를 잰다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, SCREENS, serve } from './driver.js'
import { boardState, cell, closePage, game, gameWhen, heldIs, openBoard, rest, slot, solveByTap, tasterState } from './scenes.js'

// 보이는 누름 대상과 그림의 네모. 조각은 테두리까지의 그림(edge)이다.
const measure = page => page.run(() => {
  const boxes = selector => [...document.querySelectorAll(selector)].filter(item => item.checkVisibility({ visibilityProperty:true }))
    .map(item => { const { x, y, width, height } = item.getBoundingClientRect(); return { x, y, width, height } })
  const root = document.scrollingElement
  return {
    cells:boxes('.cell'), slots:boxes('.slot'), turn:boxes('.turn'), hint:boxes('.hint'), stop:boxes('.stop'), frame:boxes('.frame .frame-line'),
    tray:boxes('.piece:not(.placed) .edge'), raised:boxes('.raised .edge'),
    scroll:[root.scrollWidth - innerWidth,root.scrollHeight - innerHeight,scrollX,scrollY]
  }
})
const apart = (a,b) => a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 || a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5

function check(seen,name,note) {
  const { width, height, safe:{ left = 0, right = 0, bottom = 0 } = {} } = SCREENS[name]
  assert.deepEqual(seen.scroll,[0,0,0,0],`${note} 스크롤`)
  const play = [...seen.slots,...seen.turn,...seen.hint,...name === 'phoneLandscape' ? [] : seen.cells]
  for (const box of play) assert.ok(box.width >= 72 && box.height >= 72,`${note} 누름 대상 ${JSON.stringify(box)}`)
  for (const box of seen.stop) assert.ok(box.width >= 44 && box.height >= 44,note)
  for (const box of [...play,...seen.cells,...seen.stop]) {
    assert.ok(box.x >= Math.max(24,left) - 0.5 && box.x + box.width <= width - Math.max(24,right) + 0.5,`${note} 좌우 여백`)
    assert.ok(box.y >= 0 && box.y + box.height <= height - bottom - 24 + 0.5,`${note} 아래 여백`)
  }
  for (const box of [...seen.tray,...seen.frame]) assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height,`${note} 잘림`)
  const solid = [...seen.tray,...seen.frame,...seen.hint,...seen.stop]
  solid.forEach((a,i) => [...solid.slice(i + 1),...seen.cells].forEach(b => assert.ok(apart(a,b),`${note} 겹침 ${JSON.stringify([a,b])}`)))
  for (const box of seen.turn) for (const other of [...seen.tray,...seen.cells]) assert.ok(apart(box,other),`${note} 돌리기 표시가 가림`)
}

test('A1 막대 셋과 빈 틀, 든 긴 막대와 돌리기 표시가 모든 화면에 겹치지 않고 들어간다', async t => {
  const server = await serve()
  t.after(server.close)
  const browser = await launch()
  t.after(browser.close)
  const calm = { reducedMotion:true }
  for (const name of Object.keys(SCREENS)) {
    const screen = SCREENS[name]
    // 가3에서 네 칸 막대까지 셋이 나오는 판을 빈 틀이 보이는 받침 판으로 연다. 세운 판과 눕힌 판이다.
    for (const index of [3,6]) {
      const page = await openBoard(browser,server.url,boardState('a3',index,{ mode:'cued' }),{ screen, ...calm })
      await rest(page)
      const seen = await measure(page)
      assert.deepEqual([seen.slots.length,seen.tray.length,seen.frame.length],[3,3,1],name)
      check(seen,name,`${name} 가3 ${index}`)
      await page.tap(slot(0))
      await heldIs(page,0)
      check(await measure(page),name,`${name} 가3 ${index} 든 채`)
      await closePage(page)
    }
    // 가4의 네 칸 막대. 두 방향을 모두 본다.
    const long = await openBoard(browser,server.url,boardState('a4',1),{ screen, ...calm })
    await long.tap(slot(0))
    for (const turns of [0,1]) {
      if (turns) await long.tap('.turn')
      await gameWhen(long,state => state.held === 0 && state.turns === turns,'들고 돌리기')
      const seen = await measure(long)
      assert.deepEqual([seen.turn.length,seen.raised.length,seen.cells.length],[1,1,4])
      check(seen,name,`${name} 가4 ${turns}`)
    }
    await closePage(long)
    // 조각이 둘인 가5와 꺾인 조각이 둘인 맛보기
    for (const [state,note] of [[boardState('a5',2),'가5'],[tasterState(2),'맛보기 나3']]) {
      const page = await openBoard(browser,server.url,state,{ screen, ...calm })
      await page.tap(slot(1))
      await heldIs(page,1)
      check(await measure(page),name,`${name} ${note}`)
      assert.deepEqual(page.errors,[])
      await closePage(page)
    }
  }
})

test('A1 폰을 가로로 돌려도 판과 든 조각과 단서가 그대로이고 끝까지 할 수 있다', async t => {
  const server = await serve()
  t.after(server.close)
  const browser = await launch()
  t.after(browser.close)
  const page = await openBoard(browser,server.url,boardState('a4',1),{ screen:SCREENS.phone })
  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tap('.hint')
  await rest(page)
  const before = await game(page)
  assert.equal(before.help.cue.point,'turn')
  const cue = () => page.run(() => {
    const { x, y } = document.querySelector('.hand').getBoundingClientRect(), box = document.querySelector('.turn').getBoundingClientRect()
    return x > box.x - 30 && x < box.right && y > box.y - 30 && y < box.bottom
  })
  assert.ok(await cue())
  await page.screen(SCREENS.phoneLandscape)
  await gameWhen(page,async () => (await page.box('.stop')).x >= 59,'안전 영역에 맞추기')
  assert.deepEqual(await game(page),before)
  assert.equal(await page.run(() => document.querySelector('.slot').getAttribute('aria-pressed')),'true')
  await gameWhen(page,() => cue(),'단서가 돌리기 표시를 따라옴')
  check(await measure(page),'phoneLandscape','가로로 돌린 뒤')
  assert.ok((await solveByTap(page)).applied)
  assert.equal(await page.box(cell(0,0)).then(Boolean),true)
  assert.deepEqual(page.errors,[])
})
