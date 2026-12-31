// A1, A9의 여백. 화면에 그려진 실제 좌표를 잰다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, SCREENS, serve, until } from './driver.js'
import { boardState, busy, button, cell, closePage, FAST, game, gameWhen, heldIs, onto, openBoard, quit, rest, slot, solveByTap, tasterState, villageState } from './scenes.js'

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

// 기다리는 토끼의 두 발이 닿는 곳 가운데 강물 위인 곳. 다리 없이 물 위에 서 있으면 건널 까닭이 사라진다.
const wetFeet = page => page.run(() => {
  const river = document.querySelector('.scene .river'), rabbit = document.querySelector('.rabbit-box')
  const { m41:x, m42:y } = new DOMMatrix(getComputedStyle(rabbit).transform)
  const size = parseFloat(rabbit.style.getPropertyValue('--size'))
  return [-0.2,0,0.2].map(share => [x + share * size,y]).filter(([px,py]) => river.isPointInFill(new DOMPoint(px,py)))
})

test('판을 열었을 때 토끼는 건너기 전 땅에 서 있다', async t => {
  const server = await serve()
  t.after(server.close)
  const browser = await launch()
  t.after(browser.close)
  for (const name of ['phone','phoneBrowser','tabletPortrait','tabletLandscape'])
    for (const [step,which] of [['a1','demo'],['a1',2],['a2',0],['a3',3],['a3',6],['a5',2]]) {
      const page = await openBoard(browser,server.url,boardState(step,which),{ screen:SCREENS[name], reducedMotion:true })
      assert.deepEqual(await wetFeet(page),[],`${name} ${step} ${which}`)
      await closePage(page)
    }
})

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

test('A1 거절된 칸의 빗금이 화면 안에 다 보이고, 끝나면 화면이 제자리로 돌아온다', async t => {
  const server = await serve()
  t.after(server.close)
  const browser = await launch()
  t.after(browser.close)
  // 네모 자리에 눕힌 네 칸 막대는 왼쪽으로, 세운 네 칸 막대는 위로 나간다.
  for (const [name,which,piece] of [['phone',3,1],['tabletLandscape',3,1],['tabletPortrait',1,1],['phoneLandscape',1,1]]) {
    const page = await openBoard(browser,server.url,boardState('a1',which),{ screen:SCREENS[name] })
    await page.tap(slot(piece))
    const held = await heldIs(page,piece)
    await rest(page)
    const home = await page.box(cell(0,0))
    await page.tap(cell(0,0))
    await busy(page,'return')
    await until(() => page.box('.hatch-edge'),'빗금')
    // 미는 움직임이 끝난 뒤 실제로 보이는 몫을 잰다. 화면 안의 좌표여도 감싼 요소에서 잘릴 수 있다.
    await until(() => page.run(() => !document.querySelector('.screen').getAnimations().length),'밀기')
    const seen = await page.run(() => Promise.all([...document.querySelectorAll('.hatch-edge')].map(item => new Promise(done =>
      new IntersectionObserver(([{ intersectionRatio }],watch) => { watch.disconnect(); done(intersectionRatio) }).observe(item)))))
    assert.ok(seen.length > 0 && seen.every(share => share > 0.99),`${name} ${seen}`)
    await rest(page)
    assert.deepEqual([await page.box(cell(0,0)),(await gameWhen(page,({ rejects }) => rejects === 1,'거절')).pieces],[home,held.pieces],name)
    assert.deepEqual(page.errors,[])
    await closePage(page)
  }
})

test('A1 안전 영역이 있는 낮은 화면에서 돌려도 칸이 작아지거나 멈추지 않고 끝까지 할 수 있다', async t => {
  const server = await serve()
  t.after(server.close)
  const browser = await launch()
  t.after(browser.close)
  const low = { width:393, height:660, safe:{ bottom:34 } }, flat = { width:852, height:290, safe:{ left:59, right:59, bottom:21 } }
  const page = await openBoard(browser,server.url,boardState('a4',0,{ inputs:[{ type:'hint' }] }),{ screen:low, reducedMotion:true })
  await page.tap(slot(0))
  const held = await heldIs(page,0)
  for (const box of (await measure(page)).cells) assert.ok(box.width >= 72 && box.height >= 72)
  await page.screen(flat)
  await until(() => page.run(() => innerWidth > innerHeight),'가로 화면')
  for (const again of [false,true]) {
    if (again) await page.reload()
    await rest(page)
    assert.deepEqual((await gameWhen(page,() => true,'상태')),held)
    const turn = await until(() => page.box('.turn'),'돌리기')
    assert.ok(turn.y >= 0 && turn.y + turn.height <= flat.height && turn.x + turn.width <= flat.width,JSON.stringify(turn))
  }
  assert.ok((await solveByTap(page)).applied)
  assert.deepEqual(page.errors,[])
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

test('A1 지도, 판 수 고르기, 장소, 다시 보기, 마무리가 모든 화면에 들어간다. 동작 줄이기에서는 움직이지 않는다', async t => {
  const server = await serve()
  t.after(server.close)
  const browser = await launch()
  t.after(browser.close)
  // 화면이 많아 두 줄로 나눠 본다. 앞에 나온 화면만 접촉에 바로 답하므로 브라우저도 따로 띄운다.
  const other = await launch()
  t.after(other.close)
  const look = page => page.run(() => {
    const boxes = selector => [...document.querySelectorAll(selector)].filter(item => item.checkVisibility({ visibilityProperty:true }))
      .map(item => { const { x, y, width, height } = item.getBoundingClientRect(); return { x, y, width, height } })
    const root = document.scrollingElement
    return {
      play:boxes('.start, .place, .count, .work, .big-button'), stop:boxes('.stop'), moving:document.getAnimations().length,
      unnamed:[...document.querySelectorAll('button')].filter(item => !item.getAttribute('aria-label')).length,
      scroll:[root.scrollWidth - innerWidth,root.scrollHeight - innerHeight,scrollX,scrollY]
    }
  })
  const visit = async (browser,[name,screen]) => {
    const { width, height, safe:{ left = 0, right = 0, top = 0, bottom = 0 } = {} } = screen
    const check = async (page,note,count) => {
      const seen = await look(page)
      assert.deepEqual([seen.scroll,seen.moving,seen.unnamed],[[0,0,0,0],0,0],`${name} ${note}`)
      assert.equal(seen.play.length,count,`${name} ${note} 누름 대상 수`)
      for (const box of seen.play) assert.ok(box.width >= 72 && box.height >= 72,`${name} ${note} 크기 ${JSON.stringify(box)}`)
      for (const box of seen.stop) assert.ok(box.width >= 44 && box.height >= 44)
      const all = [...seen.play,...seen.stop]
      for (const box of all) assert.ok(box.x >= Math.max(24,left) - 0.5 && box.x + box.width <= width - Math.max(24,right) + 0.5 &&
        box.y >= top && box.y + box.height <= height - bottom - 24 + 0.5,`${name} ${note} 여백 ${JSON.stringify(box)}`)
      all.forEach((a,i) => all.slice(i + 1).forEach(b => assert.ok(apart(a,b),`${name} ${note} 겹침`)))
      return seen
    }
    const page = await openBoard(browser,server.url,villageState('b1',() => true),{ screen, reducedMotion:true, before:FAST })
    const map = await check(page,'지도',6)
    // 보호자 화면으로 들어갈 오른쪽 위는 비어 있다.
    const corner = { x:width - Math.max(24,right) - 76, y:top + 10, width:76, height:76 }
    assert.ok(map.play.every(box => apart(box,corner)),`${name} 보호자 자리`)
    await page.tap('.start')
    await onto(page,'count')
    await check(page,'판 수 고르기',3)
    await page.tap('.stop')
    await onto(page,'map')
    await page.tap('.place[data-step="a3"]')
    await onto(page,'place')
    await check(page,'가득 찬 장소',8)
    await page.tap('.work[data-id="a3-d1"]')
    await button(page,'.choose')
    await check(page,'다시 보기',2)
    await page.tap('[data-hit="redo"]')
    await onto(page,'board')
    await quit(page)
    await button(page,'.wrap-screen .big-button')
    await check(page,'마무리',1)
    assert.deepEqual(page.errors,[])
    await closePage(page)
    const empty = await openBoard(browser,server.url,villageState(),{ screen, reducedMotion:true, before:FAST })
    await check(empty,'처음 지도',6)
    await empty.tap('.place[data-step="a1"]')
    await onto(empty,'place')
    await check(empty,'빈 장소',0)
    assert.deepEqual(empty.errors,[])
    await closePage(empty)
  }
  await Promise.all([browser,other].map(async (where,lane) => {
    for (const item of Object.entries(SCREENS).filter((_,i) => i % 2 === lane)) await visit(where,item)
  }))
})
