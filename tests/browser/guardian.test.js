// A11 가운데 1단계 항목. 잠금, 보호자 화면의 설정과 걸음 고르기, 오래 머묾 표시, 맛보기 판, 기록 지우기, 그리고 잠금과 맛보기에서의 뒤로 가기와 새로고침.
// 특정 상태는 제품 코드에 통로를 두지 않고 scenes.js처럼 저장소에 합성 상태를 넣는다. 잠금 문제는 화면의 글을 읽어 푼다.
// 보호자 화면은 글이 길어 눌러야 할 단추가 화면 밖에 있을 수 있으므로, 누르기 전에 그 단추를 화면 안으로 가져온다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, SCREENS, serve, sleep, until } from './driver.js'
import { SETTINGS_KEY } from '../../app/js/core/store.js'
import { busy, button, closePage, closePages, FAST, game, heldIs, holding, onto, openAgain, openBoard, quit, rest, saved, solveByTap, villageState } from './scenes.js'

let server, browser
test.before(async () => { server = await serve(); browser = await launch() })
test.afterEach(closePages)
test.after(async () => { await browser?.close(); await server?.close() })
const open = (state,options) => openBoard(browser,server.url,state,{ before:FAST, ...options })
const sum = ({ tally },name) => tally.reduce((total,item) => total + item[name],0)
const settings = page => page.run(key => JSON.parse(localStorage.getItem(key)),SETTINGS_KEY)

// 화면에 적힌 문제를 글로 읽어 푼다. 검사가 쓰는 읽기는 제품 코드와 따로 적었다.
const DIGIT = { 일:1, 이:2, 삼:3, 사:4, 오:5, 육:6, 칠:7, 팔:8, 구:9 }
const readNumber = word => {
  const at = word.indexOf('십')
  return at < 0 ? DIGIT[word] : (at ? DIGIT[word[0]] : 1) * 10 + (DIGIT[word[at + 1]] ?? 0)
}
const quiz = async page => {
  const text = await page.run(() => document.querySelector('.quiz').textContent)
  const [, a, word, b] = text.match(/^(\S+) (더하기|빼기|곱하기) (\S+), 답은 몇일까요\?$/)
  return { text, answer:{ 더하기:(x,y) => x + y, 빼기:(x,y) => x - y, 곱하기:(x,y) => x * y }[word](readNumber(a),readNumber(b)) }
}
const type = async (page,answer) => {
  for (const digit of String(answer)) await page.tap(`.key[data-key="${digit}"]`)
  await page.tap('.key.ok')
}
// 지도에서 보호자 버튼을 눌러 잠금을 풀고 보호자 화면까지 간다.
const enter = async page => {
  await page.tap('.guardian')
  await onto(page,'lock')
  await type(page,(await quiz(page)).answer)
  await onto(page,'guardian')
}
// 화면 밖에 있는 단추도 누를 수 있게 가운데로 가져온 뒤 누른다.
const act = async (page,selector) => {
  await until(() => page.box(selector),selector)
  await page.run(target => document.querySelector(target).scrollIntoView({ block:'center' }),selector)
  await until(() => page.run(target => { const { top, bottom } = document.querySelector(target).getBoundingClientRect(); return top > 0 && bottom < innerHeight },selector),`${selector} 가운데로`)
  await page.tap(selector)
}
// 닫은 직후의 누름은 받지 않으므로 그 시간이 지나기를 기다린다.
const settle = () => sleep(400)
const back = async (page,shows,what) => {
  assert.ok(await page.back(),'돌아갈 항목')
  await until(shows,what)
}
const home = async page => {
  await onto(page,'map')
  await until(async () => (await page.trail())[0] === 1,'쌓아 둔 항목 되돌리기')
}
const pressed = (page,name,value) => page.run((n,v) => document.querySelector(`[data-hit="set"][data-name="${n}"][data-value="${v}"]`).getAttribute('aria-pressed') === 'true',name,String(value))
const picked = page => page.run(() => document.querySelector('[data-hit="step"][aria-pressed="true"]')?.dataset.step ?? null)
const stayed = (finished,quit) => {
  const state = villageState('a3',id => /^a[12]-/.test(id))
  state.progress.steps.a3 = { spot:null, clean:0, helped:0, prop:false, propDone:0, quits:0, finished, quit, passed:false }
  return state
}
// 쓰기를 막고 풀 수 있는 저장소. window.refuses가 참이면 거절한다.
const GATE = `const put = Storage.prototype.setItem
  Storage.prototype.setItem = function (...given) { if (window.refuses) throw new DOMException('막힘','QuotaExceededError'); return put.apply(this,given) }`

test('A11 잠금은 열 때마다 새로 묻고, 틀려도 벌 없이 새 문제이며, 새로고침과 뒤로 가기와 다른 탭의 변경으로 건너뛸 수 없다', async () => {
  const page = await open(villageState('a3',id => /^a[12]-/.test(id)))
  const before = await saved(page)
  await page.tap('.guardian')
  await onto(page,'lock')
  const first = await quiz(page)
  assert.deepEqual(await page.run(() => [document.querySelector('.answer').textContent,document.querySelector('.lock-status').textContent]),['',''])
  // 아무것도 누르지 않고 확인을 눌러도 아무 일이 없다.
  await page.tap('.key.ok')
  assert.equal((await quiz(page)).text,first.text)
  // 틀리면 다른 문제로 바뀌고 입력은 비며 알리는 것은 바뀌었다는 사실뿐이다.
  await type(page,first.answer + 1)
  await until(async () => (await quiz(page)).text !== first.text,'새 문제')
  assert.deepEqual(await page.run(() => [document.querySelector('.answer').textContent,document.querySelector('.lock-status').textContent,
    !document.querySelector('.guardian-screen')]),['','다른 문제로 바꿨어요.',true])
  // 지우기와 세 자리 한도.
  for (const digit of '1234') await page.tap(`.key[data-key="${digit}"]`)
  assert.equal(await page.run(() => document.querySelector('.answer').textContent),'123')
  await page.tap('.key[data-key="erase"]')
  assert.equal(await page.run(() => document.querySelector('.answer').textContent),'12')
  await page.tap('.key[data-key="erase"]')
  await page.tap('.key[data-key="erase"]')
  const second = await quiz(page)
  await type(page,second.answer)
  await onto(page,'guardian')
  assert.deepEqual(await saved(page),before)

  // 보호자 화면에서 뒤로 가기는 지도로, 다시 열면 또 묻는다.
  await back(page,() => page.box('.map-screen'),'지도')
  await home(page)
  await page.tap('.guardian')
  await onto(page,'lock')
  assert.equal(await page.box('.guardian-screen'),null)
  // 잠금에서 뒤로 가기도 지도로 간다.
  await back(page,() => page.box('.map-screen'),'지도')
  await home(page)
  // 잠금에서 새로고침하면 지도다.
  await page.tap('.guardian')
  await onto(page,'lock')
  await page.reload()
  await onto(page,'map')
  assert.deepEqual(await saved(page),before)
  // 보호자 화면에서 새로고침해도 지도이고, 다시 들어가려면 풀어야 한다.
  await enter(page)
  await page.reload()
  await onto(page,'map')
  assert.deepEqual([await page.box('.guardian-screen'),await page.box('.lock-screen')],[null,null])
  await page.tap('.guardian')
  await onto(page,'lock')
  await type(page,(await quiz(page)).answer)
  await onto(page,'guardian')

  // 다른 탭이 설정을 바꾸면 보던 보호자 화면은 잠금부터 다시 묻는다.
  const other = await openAgain(browser,server.url,page)
  await other.run(key => localStorage.setItem(key,JSON.stringify({ sound:false })),SETTINGS_KEY)
  await page.front()
  await until(() => page.box('.lock-screen'),'잠금을 다시 물음')
  assert.equal(await page.box('.guardian-screen'),null)
  await onto(page,'lock')
  await type(page,(await quiz(page)).answer)
  await onto(page,'guardian')
  assert.equal(await pressed(page,'sound',false),true)
  assert.deepEqual([...page.errors,...other.errors],[])
})

test('A11 설정은 효과음과 동작 줄이기가 바로, 나머지는 다음에 시작하는 판부터 적용되고, 저장하지 못하면 그 사실이 보인다', async () => {
  const page = await open(villageState('a3',id => /^a[12]-/.test(id)),{ reducedMotion:true, before:`${FAST}\n${GATE}` })
  const calm = () => page.run(() => document.querySelector('#app').classList.contains('calm'))
  assert.equal(await calm(),true)
  // 키보드만으로 들어가 설정을 바꾼다.
  const focus = async selector => {
    for (let i = 0; i < 60 && !await page.run(target => document.activeElement.matches(target),selector); i++) await page.key('Tab')
    assert.ok(await page.run(target => document.activeElement.matches(target),selector),selector)
  }
  await focus('.guardian')
  await page.key('Enter')
  await onto(page,'lock')
  for (const digit of String((await quiz(page)).answer)) await page.key(digit)
  await page.key('Enter')
  await onto(page,'guardian')
  assert.equal(await pressed(page,'sound',true),true)
  await focus('[data-name="sound"][data-value="false"]')
  await page.key('Enter')
  await until(async () => (await settings(page))?.sound === false,'효과음 끄기')
  // 단추마다 읽을 수 있는 이름이 있고, 화면은 밀리는 곳 말고는 움직이지 않는다.
  assert.equal(await page.run(() => [...document.querySelectorAll('.guardian-screen button')].filter(item => !(item.textContent.trim() || item.getAttribute('aria-label'))).length),0)
  assert.deepEqual(await page.run(() => ['html','body','#app','.adult-scroll','.adult-scroll .opt'].map(name => getComputedStyle(document.querySelector(name)).touchAction)),
    ['none','none','none','pan-y','pan-y'])

  // 동작 줄이기는 바로 바뀐다. 기기 설정 따르기는 기기가 줄이는 쪽이라 줄어든 상태다.
  assert.equal(await pressed(page,'calm','null'),true)
  await act(page,'[data-name="calm"][data-value="false"]')
  assert.deepEqual([await calm(),(await settings(page)).calm,await pressed(page,'calm',false)],[false,false,true])
  assert.match(await page.run(() => document.querySelector('.calm-note').textContent),/그대로인/)
  await act(page,'[data-name="calm"][data-value="true"]')
  assert.deepEqual([await calm(),(await settings(page)).calm],[true,true])
  await act(page,'[data-name="calm"][data-value="null"]')
  assert.deepEqual([await calm(),(await settings(page)).calm],[true,null])

  // 가장 많은 판 수를 줄이면 기본 판 수도 줄고 더 큰 수는 고를 수 없다.
  await act(page,'[data-name="mostBoards"][data-value="2"]')
  assert.deepEqual([(await settings(page)).mostBoards,(await settings(page)).boards,await page.box('[data-name="boards"][data-value="3"]'),await pressed(page,'boards',2)],[2,2,null,true])
  await act(page,'[data-name="boards"][data-value="1"]')
  await act(page,'[data-name="skipChoice"][data-value="true"]')
  await act(page,'[data-name="helpAt"][data-value="1"]')
  assert.deepEqual(await settings(page),{ sound:false, voice:false, mostBoards:2, boards:1, skipChoice:true, helpAt:1, calm:null })
  // 지금 할 걸음. 다른 걸음을 고르면 바뀌고, 이미 지금 걸음이면 아무것도 바뀌지 않는다.
  assert.equal(await picked(page),'a3')
  await act(page,'[data-step="a2"]')
  assert.equal(await picked(page),'a2')
  const moved = await saved(page)
  assert.equal(moved.progress.step,'a2')
  await act(page,'[data-step="a2"]')
  assert.deepEqual(await saved(page),moved)

  // 저장하지 못하면 보호자 화면에 그 사실이 보인다. 지금 놀이는 이어 갈 수 있다.
  assert.equal(await page.box('.card.trouble'),null)
  await page.run(() => { window.refuses = true })
  await act(page,'[data-name="sound"][data-value="true"]')
  assert.match(await page.run(() => document.querySelector('.card.trouble').textContent),/저장하지 못하고 있어요/)
  assert.equal((await settings(page)).sound,false)
  await page.run(() => { window.refuses = false })
  await act(page,'[data-name="sound"][data-value="false"]')
  assert.equal(await page.box('.card.trouble'),null)
  await act(page,'[data-name="sound"][data-value="true"]')
  await until(async () => (await settings(page)).sound === true,'효과음 켜기')

  // 바꾼 것은 다음에 시작하는 판부터 읽힌다. 판 수 고르기를 건너뛰고 기본 판 수 1판으로 바로 걸음 a2의 시범부터 시작하며 도움은 첫 번째부터다.
  await page.tap('.stop')
  await onto(page,'map')
  await page.tap('.start')
  await onto(page,'board')
  const now = await saved(page)
  assert.deepEqual([now.play.id,now.play.mode,now.today,(await game(page)).help.after],['a2-d1','demo',{ chosen:1, left:1 },1])
  assert.deepEqual(page.errors,[])
})

test('A11 오래 머묾 표시는 열한 판째에 생기고, 다음 걸음을 열거나 다른 걸음으로 옮기면 사라진다', async () => {
  const plain = await open(stayed(8,2))
  assert.equal(await plain.box('.guardian .flag'),null)
  assert.equal(await plain.run(() => document.querySelector('.guardian').getAttribute('aria-label')),'보호자 화면')
  await enter(plain)
  assert.equal(await plain.box('.card.stay'),null)

  const page = await open(stayed(8,3))
  assert.ok(await page.box('.guardian .flag'))
  assert.equal(await page.run(() => document.querySelector('.guardian').getAttribute('aria-label')),'보호자 화면, 알려 드릴 것이 있어요')
  const before = await saved(page)
  await enter(page)
  const card = await page.run(() => ({
    text:document.querySelector('.card.stay p').textContent,
    actions:[...document.querySelectorAll('.card.stay .opt')].map(item => item.textContent.trim())
  }))
  // 평가하는 말, 백분율, 점수, 등급 색 같은 것이 없다.
  const all = await page.run(() => document.querySelector('.guardian-screen').textContent)
  assert.doesNotMatch(all,/%|퍼센트|점수|등급|잘했|못했어요\. 다|부족|우수|느려|뒤처/)
  assert.equal(await page.run(() => document.querySelectorAll('.guardian-screen [class*="good"],.guardian-screen [class*="bad"],.guardian-screen [class*="grade"]').length),0)
  assert.equal(card.text,'이 걸음에서 11판을 했고, 그중 3판은 도중에 그만뒀어요. 다음 걸음은 아직 열리지 않았어요.')
  assert.deepEqual(card.actions,['다음 걸음 열기 · 가4 · 막대를 돌려서 넣기','앞 걸음으로 가기 · 가2 · 길이가 맞는 막대 고르기','도움이 나오는 시점 바꾸기'])
  // 보호자 화면을 여는 것만으로는 표시도 진행도 바뀌지 않는다. 도움이 나오는 시점 바꾸기는 그 설정으로 안내한다.
  assert.deepEqual(await saved(page),before)
  await act(page,'.card.stay [data-hit="helpAt"]')
  assert.equal(await page.run(() => document.activeElement.dataset.name),'helpAt')
  await page.run(() => document.querySelector('.adult-scroll').scrollTo({ top:0 }))
  // 다음 걸음 열기. 표시가 사라지고 다음 놀이는 복습 없이 그 걸음의 시범부터다.
  await act(page,'.card.stay [data-hit="move"][data-step="a4"]')
  assert.deepEqual([await picked(page),await page.box('.card.stay'),(await saved(page)).progress.step],['a4',null,'a4'])
  await page.tap('.stop')
  await onto(page,'map')
  assert.equal(await page.box('.guardian .flag'),null)
  // 머물던 걸음으로 되돌아오면 그 걸음에서 센 수로 다시 정해진다.
  await enter(page)
  await act(page,'[data-step="a3"]')
  assert.ok(await page.box('.card.stay'))
  await act(page,'.card.stay [data-hit="move"][data-step="a2"]')
  assert.equal(await page.box('.card.stay'),null)
  await page.tap('.stop')
  await onto(page,'map')
  await page.tap('.start')
  await onto(page,'count')
  await page.tap('.count.usual')
  await onto(page,'board')
  assert.equal((await saved(page)).play.id,'a2-d1')
  assert.deepEqual(page.errors,[])
})

test('A11 기록 지우기를 이어 누르거나, 지우기를 누른 채 취소하고 늦게 떼어도 지워지지 않는다', async () => {
  const page = await open(villageState('a2',id => id.startsWith('a1-')),{ screen:SCREENS.phoneBrowser })
  const before = await saved(page)
  await enter(page)
  // 기록 지우기의 자리에 새로 뜬 지우기가 겹치게 맞춘 뒤 같은 점을 이어 누른다.
  await act(page,'[data-hit="erase"]')
  await button(page,'.ask [data-hit="confirm"]')
  const confirm = await page.box('.ask [data-hit="confirm"]')
  await page.tap('.ask [data-hit="cancel"]')
  await until(async () => !await page.box('.ask'),'취소')
  await settle()
  await page.run(y => {
    const scroll = document.querySelector('.adult-scroll')
    const { top, height } = document.querySelector('[data-hit="erase"]').getBoundingClientRect()
    document.querySelector('.page').style.paddingBottom = '600px'
    scroll.scrollTop += top + height / 2 - y
  },confirm.y + confirm.height / 2)
  const erase = await page.box('[data-hit="erase"]')
  const [x,y] = [(Math.max(confirm.x,erase.x) + Math.min(confirm.x + confirm.width,erase.x + erase.width)) / 2,confirm.y + confirm.height / 2]
  assert.ok(x > erase.x && x < erase.x + erase.width && x > confirm.x && y > erase.y && y < erase.y + erase.height,`두 단추가 겹치는 점 ${JSON.stringify([confirm,erase])}`)
  await page.tapAt(x,y)
  await page.tapAt(x,y)
  await sleep(200)
  assert.ok(await page.box('.ask'))
  assert.deepEqual(await saved(page),before)

  // 취소 단추와 뒤로 가기로 각각 닫는다.
  for (const close of [tap => tap('.ask [data-hit="cancel"]'),() => page.back()]) {
    await button(page,'.ask [data-hit="confirm"]')
    await holding(page,'.ask [data-hit="confirm"]',async tap => {
      await close(tap)
      await until(async () => !await page.box('.ask'),'닫기')
    })
    assert.deepEqual(await saved(page),before)
    assert.ok(await page.box('.guardian-screen'))
    await act(page,'[data-hit="erase"]')
  }
  await button(page,'.ask [data-hit="confirm"]')
  await page.tap('.ask [data-hit="confirm"]')
  await until(() => page.box('.card.done'),'의도한 확정')
  assert.deepEqual((await saved(page)).progress.works,{})
  assert.deepEqual(page.errors,[])
})

test('A11 저장소를 쓸 수 없는 브라우저에서는 처음 여는 보호자 화면부터 저장되지 않는다고 알린다', async () => {
  const deny = `Object.defineProperty(window,'localStorage',{ get() { throw new DOMException('거부','SecurityError') } })`
  const page = await open(null,{ before:`${FAST}\n${deny}` })
  await enter(page)
  assert.match(await page.run(() => document.querySelector('.card.trouble').textContent),/저장하지 못하고 있어요/)
  assert.deepEqual(page.errors,[])
})

test('A11 기록 지우기는 지워질 것을 먼저 보이고, 취소하면 남고, 확정하면 걸음을 다시 고르게 하며 다시 실행해도 돌아오지 않는다', async () => {
  const page = await open(villageState('b1',() => true),{ settings:{ sound:false, helpAt:3 } })
  const before = await saved(page)
  const works = Object.keys(before.progress.works).length
  await enter(page)
  assert.equal(await picked(page),null)
  assert.ok(await page.box('.step-note'))
  await act(page,'[data-hit="erase"]')
  await until(() => page.box('.ask'),'묻기')
  assert.deepEqual(await page.run(() => [document.querySelector('#erase-title').textContent,document.querySelectorAll('.ask .thumbs svg').length]),['기록을 지울까요?',works])
  const text = await page.run(() => document.querySelector('.ask-card').textContent)
  for (const part of [`지도에 만든 작품 ${works}개`,'지금 할 걸음은 가1로 돌아가요','남아요','설정','되돌릴 수 없어요']) assert.ok(text.includes(part),part)
  // 묻는 동안 뒤의 화면은 눌리지 않는다. 뒤로 가기는 취소다.
  assert.equal(await page.run(() => document.querySelector('.adult-scroll').inert),true)
  assert.deepEqual(await saved(page),before)
  await back(page,async () => !await page.box('.ask'),'뒤로 가기로 취소')
  assert.ok(await page.box('.guardian-screen'))
  assert.deepEqual(await saved(page),before)
  await settle()
  await act(page,'[data-hit="erase"]')
  await until(() => page.box('.ask'),'다시 묻기')
  await button(page,'.ask [data-hit="cancel"]')
  await page.tap('.ask [data-hit="cancel"]')
  await until(async () => !await page.box('.ask'),'취소')
  assert.deepEqual(await saved(page),before)
  await settle()

  // 확정. 진행과 작품과 집계가 지워지고 설정은 남으며, 바로 걸음을 다시 고르게 한다.
  await act(page,'[data-hit="erase"]')
  await button(page,'.ask [data-hit="confirm"]')
  await page.tap('.ask [data-hit="confirm"]')
  await until(() => page.box('.card.done'),'지웠다는 알림')
  const cleared = await saved(page)
  assert.deepEqual([cleared.progress.works,cleared.progress.step,cleared.tally,cleared.play],[{},'a1',[],null])
  assert.deepEqual([(await settings(page)).sound,(await settings(page)).helpAt],[false,3])
  assert.equal(await picked(page),'a1')
  assert.match(await page.run(() => document.querySelector('.card.done').textContent),/기록을 지웠어요.*고르지 않고 나가면 가1부터 시작해요/)
  assert.equal(await page.box('.card.trouble'),null)
  // 고르지 않고 나가면(여기서는 새로고침) 가1 시범부터다. 지운 기록은 돌아오지 않는다.
  await page.reload()
  await onto(page,'map')
  assert.deepEqual(await saved(page),cleared)
  assert.equal(await page.box('.mini'),null)
  await page.tap('.start')
  await onto(page,'count')
  await page.tap('.count[data-count="1"]')
  await onto(page,'board')
  assert.equal((await saved(page)).play.id,'a1-d1')
  await quit(page)
  await button(page,'.wrap-screen .big-button')
  await page.tap('.big-button')
  await onto(page,'map')
  // 걸음을 골라 나가면 그 걸음의 시범부터다.
  await enter(page)
  await act(page,'[data-step="a3"]')
  assert.equal((await saved(page)).progress.step,'a3')
  await page.tap('.stop')
  await onto(page,'map')
  await page.tap('.start')
  await onto(page,'count')
  await page.tap('.count[data-count="1"]')
  await onto(page,'board')
  assert.equal((await saved(page)).play.id,'a3-d1')
  assert.deepEqual(page.errors,[])
})

test('A11 기록을 지우지 못하면 지웠다고 알리지 않고 지우기 전 그대로 두며, 그 뒤 놀이를 해도 작품과 진도가 남는다', async () => {
  const page = await open(villageState('b1',() => true),{ before:`${FAST}\n${GATE}` })
  const before = await saved(page)
  await enter(page)
  await act(page,'[data-hit="erase"]')
  await button(page,'.ask [data-hit="confirm"]')
  await page.run(() => { window.refuses = true })
  await page.tap('.ask [data-hit="confirm"]')
  await until(() => page.box('.card.trouble'),'알림')
  const notes = await page.run(() => [...document.querySelectorAll('.notes .card h2')].map(item => item.textContent))
  assert.deepEqual(notes,['기록을 지우지 못했어요','기록을 저장하지 못하고 있어요'])
  assert.equal(await page.box('.card.done'),null)
  assert.equal(await page.box('.ask'),null)
  assert.deepEqual(await saved(page),before)
  await until(() => page.run(() => document.activeElement === document.querySelector('.notes .card')),'알림에 초점')
  // 실행 중인 상태도 지우기 전 그대로라 지도의 작품이 남아 있다.
  await page.run(() => { window.refuses = false })
  await settle()
  await page.tap('.stop')
  await onto(page,'map')
  assert.equal(await page.run(() => document.querySelectorAll('.mini').length),Object.keys(before.progress.works).length)
  await page.tap('.start')
  await onto(page,'count')
  await page.tap('.count[data-count="1"]')
  await onto(page,'board')
  await rest(page)
  await solveByTap(page)
  const after = await saved(page)
  assert.deepEqual(Object.keys(after.progress.steps),Object.keys(before.progress.steps))
  assert.ok(Object.keys(before.progress.works).every(id => after.progress.works[id]))
  assert.equal(sum(after,'started'),1)
  assert.deepEqual(page.errors,[])
})

test('A11 맛보기는 보호자 화면에서만 열려 결과를 남기지 않고, 맛보기 도중과 완료 장면에서 뒤로 가기와 새로고침을 받는다', async () => {
  // 완료 장면이 재생되는 중을 보려고 장면의 시계를 줄이지 않는다.
  const page = await open(villageState('a5',() => true),{ before:'' })
  const { progress, tally } = await saved(page)
  const same = async () => {
    const now = await saved(page)
    assert.deepEqual([now.progress,now.tally,now.today],[progress,tally,null])
    return now
  }
  await enter(page)
  await act(page,'[data-hit="taster"][data-index="0"]')
  await onto(page,'board')
  assert.deepEqual([(await same()).play.cause,(await saved(page)).play.id],['taster','b1-s1'])
  assert.equal(await page.box('.lots'),null)
  // 새로고침하면 판이 그대로 돌아온다. 뒤로 가기는 묻고, 한 번 더 누르면 취소다.
  await rest(page)
  await page.tap('.slot[data-piece="0"]')
  const held = await heldIs(page,0)
  await page.reload()
  await onto(page,'board')
  assert.deepEqual(await game(page),held)
  await back(page,() => page.box('.ask'),'묻기')
  await back(page,async () => !await page.box('.ask'),'취소')
  assert.deepEqual(await game(page),held)
  // 끝낸 뒤 완료 장면이 재생되는 중에 새로고침해도 완료 장면이 다시 나오고, 뒤로 가기는 묻지 않고 마무리로 간다.
  await solveByTap(page)
  await busy(page,'finish')
  await page.reload()
  await onto(page,'complete')
  await busy(page,'finish')
  await same()
  await back(page,() => page.box('.wrap-screen'),'마무리')
  assert.equal((await same()).play,null)
  await busy(page,'finish')
  await back(page,() => page.box('.map-screen'),'지도')
  await home(page)
  await same()

  // 남은 맛보기 판은 잠금을 다시 묻지 않고 고른다. 도중에 그만두면 마무리 뒤 지도이고 아무것도 남지 않는다.
  await enter(page)
  await act(page,'[data-hit="taster"][data-index="1"]')
  await onto(page,'board')
  assert.equal((await saved(page)).play.id,'b2-s1')
  await solveByTap(page)
  await button(page,'.choose')
  await page.tap('.more')
  await onto(page,'board')
  assert.deepEqual([(await same()).play.id,await page.box('.lock-screen')],['b3-s1',null])
  await quit(page)
  await onto(page,'wrap')
  await same()
  await back(page,() => page.box('.map-screen'),'지도')
  await home(page)
  await same()
  assert.deepEqual(page.errors,[])
})

// 화면 크기마다 보호자 단추, 잠금, 보호자 화면이 가장자리 안쪽에 들어가고 누름 대상이 44 이상이다.
const measure = page => page.run(() => {
  const visible = [...document.querySelectorAll('[data-hit]')].filter(item => item.checkVisibility({ visibilityProperty:true }) && item.getClientRects().length)
  const root = document.scrollingElement
  return {
    hits:visible.map(item => { const { x, y, width, height } = item.getBoundingClientRect(); return { x, y, width, height, name:item.dataset.hit } }),
    unnamed:[...document.querySelectorAll('button')].filter(item => !(item.textContent.trim() || item.getAttribute('aria-label'))).length,
    scroll:[root.scrollWidth - innerWidth,root.scrollHeight - innerHeight,scrollX,scrollY]
  }
})
test('A1 보호자 단추와 잠금과 보호자 화면이 모든 화면 크기의 가장자리 안쪽에 들어가고 누름 대상이 44 이상이며 이 화면에서만 밀 수 있다', async () => {
  const other = await launch()
  try {
    const visit = async (where,[name,screen]) => {
      const { width, height, safe:{ left = 0, right = 0, top = 0, bottom = 0 } = {} } = screen
      const inside = (box,note) => {
        assert.ok(box.x >= Math.max(24,left) - 0.5 && box.x + box.width <= width - Math.max(24,right) + 0.5 && box.y >= top - 0.5 &&
          box.y + box.height <= height - bottom - 24 + 0.5,`${name} ${note} 여백 ${JSON.stringify(box)}`)
        assert.ok(box.width >= 44 && box.height >= 44,`${name} ${note} 크기 ${JSON.stringify(box)}`)
      }
      const page = await openBoard(where,server.url,stayed(8,3),{ screen, reducedMotion:true, before:FAST })
      const map = await measure(page)
      const corner = map.hits.find(box => box.name === 'guardian')
      inside(corner,'보호자 단추')
      // 오른쪽 위 구석이고 다른 누름 대상과 겹치지 않는다.
      assert.ok(corner.x + corner.width >= width - Math.max(24,right) - 0.5 && corner.y <= top + 12,`${name} 오른쪽 위 ${JSON.stringify(corner)}`)
      for (const box of map.hits.filter(item => item.name !== 'guardian')) assert.ok(box.x + box.width <= corner.x || corner.x + corner.width <= box.x ||
        box.y + box.height <= corner.y || corner.y + corner.height <= box.y,`${name} 겹침`)
      assert.deepEqual([map.unnamed,map.scroll],[0,[0,0,0,0]])

      await page.tap('.guardian')
      await onto(page,'lock')
      const lock = await measure(page)
      assert.equal(lock.hits.length,13)
      for (const box of lock.hits) inside(box,'잠금')
      lock.hits.forEach((a,i) => lock.hits.slice(i + 1).forEach(b => assert.ok(a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 ||
        a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5,`${name} 잠금 겹침`)))
      assert.deepEqual([lock.unnamed,lock.scroll],[0,[0,0,0,0]])
      await type(page,(await quiz(page)).answer)
      await onto(page,'guardian')

      // 보호자 화면. 맨 위와 맨 아래에서 모두 가장자리 안쪽이다.
      const measureAt = async top => {
        await page.run(to => { document.querySelector('.adult-scroll').scrollTop = to },top)
        // 화면 밖으로 밀려난 것은 빼고 보이는 것만 잰다.
        return (await measure(page)).hits.filter(box => box.y + box.height > 0 && box.y < height)
      }
      const room = await page.run(() => { const item = document.querySelector('.adult-scroll'); return item.scrollHeight - item.clientHeight })
      assert.ok(room > 0,`${name} 밀 수 있음`)
      for (const at of [0,room / 2,room]) for (const box of await measureAt(at)) {
        assert.ok(box.width >= 44 && box.height >= 44,`${name} 크기 ${JSON.stringify(box)}`)
        assert.ok(box.x >= Math.max(24,left) - 0.5 && box.x + box.width <= width - Math.max(24,right) + 0.5,`${name} 좌우 여백 ${JSON.stringify(box)}`)
      }
      // 맨 아래까지 밀면 마지막 단추가 아래 가장자리 위로 올라온다.
      const lowest = Math.max(...(await measureAt(room)).map(box => box.y + box.height))
      assert.ok(lowest <= height - bottom - 24 + 0.5,`${name} 맨 아래가 가려짐 ${lowest}`)
      assert.deepEqual((await measure(page)).scroll,[0,0,0,0],`${name} 문서는 밀리지 않음`)
      assert.equal((await measure(page)).unnamed,0)
      assert.deepEqual(page.errors,[])
      await closePage(page)
    }
    const lane = [browser,other]
    await Promise.all(lane.map(async (where,i) => {
      for (const item of Object.entries(SCREENS).filter((_,at) => at % 2 === i)) await visit(where,item)
    }))
  } finally {
    await other.close()
  }
})

test('A1 보호자 화면은 손가락으로 위아래로 밀 수 있다', async () => {
  const page = await open(villageState('a3',() => false),{ screen:SCREENS.phoneBrowser, reducedMotion:true })
  await enter(page)
  const offset = () => page.run(() => document.querySelector('.adult-scroll').scrollTop)
  assert.equal(await offset(),0)
  await page.dragTo([196,520],[196,200],{ steps:12 })
  await until(async () => await offset() > 100,'손가락으로 밀기')
  // 판 화면은 그대로 막혀 있다.
  assert.equal(await page.run(() => getComputedStyle(document.querySelector('.adult-bar .stop')).touchAction),'none')
  assert.deepEqual(page.errors,[])
})
