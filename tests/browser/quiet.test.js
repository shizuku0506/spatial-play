// A5(음성 제외). 소리, 재생 실패, 동작 줄이기, 키보드.
import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, serve, sleep, until } from './driver.js'
import { boardState, busy, cell, closePages, game, gameWhen, heldIs, openBoard, rest, saved, slot, solveByTap } from './scenes.js'

let server, browser
test.before(async () => { server = await serve(); browser = await launch() })
test.afterEach(closePages)
test.after(async () => { await browser?.close(); await server?.close() })
const open = (state,options) => openBoard(browser,server.url,state,options)

// 소리를 만든 횟수를 세는 흉내.
const COUNT = `window.made = 0; window.notes = 0
  const Real = window.AudioContext
  window.AudioContext = class extends Real { constructor() { super(); made++ } createOscillator() { notes++; return super.createOscillator() } }`
const counts = page => page.run('[made,notes]')

test('A5 소리는 첫 조작 뒤에만 시작하고, 꺼 두면 만들지 않는다', async () => {
  const on = await open(boardState('a1',0),{ before:COUNT, reducedMotion:true })
  assert.deepEqual(await counts(on),[0,0])
  await on.tap(slot(0))
  await heldIs(on,0)
  await until(async () => (await counts(on))[0] === 1,'소리 시작')
  await solveByTap(on)
  await until(async () => (await counts(on))[1] > 0,'효과음')
  assert.equal((await counts(on))[0],1)
  assert.ok(on.requests.every(url => url.startsWith(server.url)),on.requests.join('\n'))

  const off = await open(boardState('a1',0),{ before:COUNT, settings:{ sound:false }, reducedMotion:true })
  assert.ok((await solveByTap(off)).applied)
  assert.deepEqual(await counts(off),[0,0])
})

test('A5 소리를 만들지 못하거나 저장소가 막혀도 끝까지 할 수 있다', async () => {
  for (const before of [
    'window.AudioContext = class { constructor() { throw new Error("막힘") } }',
    'delete window.AudioContext',
    'AudioContext.prototype.createOscillator = () => { throw new Error("막힘") }'
  ]) {
    const page = await open(boardState('a5',1),{ before, reducedMotion:true })
    assert.ok((await solveByTap(page)).applied,before)
    assert.deepEqual(page.errors,[])
  }
  const blocked = await browser.page({ fresh:true, before:'Object.defineProperty(window,"localStorage",{ get() { throw new Error("막힘") } })' })
  await blocked.goto(server.url)
  await blocked.tap('.start')
  await until(() => blocked.box('.count-screen'),'저장소 없이 판 수 고르기')
  await sleep(400)
  await blocked.tap('.count.usual')
  await until(() => blocked.box('.board-screen'),'저장소 없이 시작')
  assert.deepEqual(blocked.errors,[])
})

test('A5 동작 줄이기에서는 멈춘 그림으로 바뀌고 건너는 장면 대신 완성 그림이 나온다', async () => {
  const running = page => page.run(() => document.getAnimations().length)
  const page = await open(boardState('a4','demo'),{ reducedMotion:true })
  await busy(page,'demo')
  let arrows = 0
  const seen = new Set()
  while (await page.run(() => document.querySelector('.screen').dataset.busy) === 'demo') {
    assert.equal(await running(page),0)
    if (await page.box('.arrow-line')) arrows++
    const { width, height } = await page.box('.piece .edge')
    seen.add(`${Math.round(width)}x${Math.round(height)}`)
    await new Promise(done => setTimeout(done,40))
  }
  assert.ok(arrows > 0,'놓을 곳까지의 화살표')
  // 세운 조각, 든 조각, 돌린 조각, 놓인 조각의 네 그림뿐이다. 도는 중간 모습이 없다.
  assert.ok(seen.size <= 4,[...seen].join(' '))
  await solveByTap(page)
  await until(() => page.box('.complete-screen'),'완료 화면')
  assert.equal(await running(page),0)
  const rabbit = () => page.run(() => document.querySelector('.rabbit-box').style.transform)
  const stood = await rabbit()
  await until(() => page.box('.choose'),'고르는 화면')
  assert.equal(await rabbit(),stood)

  // 보호자가 정한 값이 기기 설정보다 앞선다.
  const forced = await open(boardState('a4',0),{ settings:{ calm:true } })
  assert.equal(await forced.run(() => document.querySelector('#app').classList.contains('calm')),true)
  const lively = await open(boardState('a4',0),{ settings:{ calm:false }, reducedMotion:true })
  assert.equal(await lively.run(() => document.querySelector('#app').classList.contains('calm')),false)
  const device = await open(boardState('a4',0))
  await device.motion(true)
  await until(() => device.run(() => document.querySelector('#app').classList.contains('calm')),'기기 설정을 바로 따름')
})

test('A5 동작 줄이기가 아니면 거절, 단서, 돌리기, 건넘, 옮겨 감이 실제로 움직인다', async () => {
  const page = await open(boardState('a4',0))
  // 꾸밈 규칙 한 줄이 깨지면 그 뒤가 앞 규칙 속에 묻히거나 버려진다. 적은 규칙이 모두 제 층에서 읽혔는지 센다.
  const [written,readBack,nested] = await page.run(async () => {
    const text = (await (await fetch('css/app.css')).text()).replace(/\/\*[^]*?\*\//g,'')
    const count = rules => [...rules].reduce((sum,rule) => sum + 1 + (rule.cssRules ? count(rule.cssRules) : 0),0)
    const inside = rules => [...rules].reduce((sum,rule) => sum + (rule instanceof CSSStyleRule ? rule.cssRules.length : rule.cssRules ? inside(rule.cssRules) : 0),0)
    const { cssRules } = document.styleSheets[0]
    return [text.split('{').length - 1,count(cssRules),inside(cssRules)]
  })
  assert.deepEqual([readBack,nested],[written,0])

  // 움직이는 요소와 움직임의 이름. 이름이 없는 것은 자리나 방향이 미끄러지는 전환이고, script는 코드로 움직이는 것이다.
  await page.run(() => {
    window.moves = new Set()
    const look = () => {
      for (const { effect, animationName, transitionProperty, playState } of document.getAnimations()) {
        const owner = ['spin','piece','hand','rabbit-box','flying','place'].find(name => effect.target.closest(`.${name}`))
        if (playState === 'running') moves.add(`${owner} ${animationName ?? transitionProperty ?? 'script'}`)
      }
      requestAnimationFrame(look)
    }
    look()
  })
  const moved = async what => { await until(() => page.run(name => moves.has(name),what),what); await page.run(() => moves.clear()) }
  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tap(cell(0,0))
  await until(() => page.box('.hatch-edge'),'빗금')
  await page.run(() => moves.clear())
  // 빗금을 보인 뒤 조각함으로 미끄러져 돌아온다.
  await moved('piece transform')
  await rest(page)
  await page.tap('.hint')
  await moved('hand tap-twice')
  await rest(page)
  await page.tap('.turn')
  await moved('spin transform')
  await solveByTap(page)
  await until(() => page.box('.complete-screen'),'완료 화면')
  await moved('rabbit-box script')
  await moved('flying script')
  await moved('place land')
  assert.deepEqual(page.errors,[])

  const framed = await open(boardState('a2',3))
  await framed.tap('.hint')
  await until(() => framed.run(() => document.querySelector('.frame').getAnimations().some(({ animationName }) => animationName === 'appear')),'빈 틀이 나타남')
})

test('키보드만으로 조각을 돌려 놓고 그만하기를 취소한다', async () => {
  const page = await open(boardState('a4',0),{ reducedMotion:true })
  const enter = () => page.key('Enter')
  const reach = async selector => {
    for (let i = 0; i < 20; i++) {
      if (await page.run(target => document.activeElement.matches(target),selector)) return
      await page.key('Tab')
    }
    assert.fail(`${selector}에 초점이 가지 않음`)
  }
  await reach(slot(0))
  assert.notEqual(await page.run(() => getComputedStyle(document.activeElement).outlineStyle),'none')
  await enter()
  await heldIs(page,0)
  await reach('.turn')
  await page.key(' ')
  await gameWhen(page,({ turns }) => turns === 1,'돌리기')

  await reach('.stop')
  await enter()
  await until(() => page.box('.ask'),'그만할지 묻기')
  for (let i = 0; i < 4; i++) {
    assert.ok(await page.run(() => Boolean(document.activeElement.closest('.ask')) || document.activeElement === document.body),'묻는 동안 초점이 창 밖의 버튼으로 가지 않는다')
    await page.key('Tab')
  }
  await reach('[data-hit="stay"]')
  await enter()
  await until(async () => !await page.box('.ask'),'취소')
  assert.deepEqual((await game(page)).pieces[0].turn,2)

  await reach(cell(1,0))
  await enter()
  await gameWhen(page,({ done }) => done,'놓기')
  assert.equal((await saved(page)).play.applied,true)
  await until(() => page.box('.choose'),'고르는 화면')
  assert.ok(await page.run(() => [...document.querySelectorAll('button')].every(item => item.getAttribute('aria-label'))))
  await rest(page)
  assert.deepEqual(page.errors,[])
})
