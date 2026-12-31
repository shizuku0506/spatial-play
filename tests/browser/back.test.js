// A8 가운데 뒤로 가기, 브라우저 동작 차단, 안전 영역과 가장자리, 앱 정보 파일. 판 화면의 누름과 재생 중의 누름은 touch.test.js와 help.test.js가 본다.
// 뒤로 가기는 방문 기록을 실제로 옮겨 popstate를 일으킨다. 조작 없이 쌓은 항목을 건너뛰는 브라우저의 뒤로 가기 버튼, 가장자리 쓸기,
// 당겨서 새로고침, 길게 눌러 뜨는 메뉴는 여기서 흉내 낼 수 없어 실기기에서 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, SCREENS, serve, sleep, until } from './driver.js'
import { boardState, busy, button, closePages, FAST, game, gameWhen, heldIs, holding, middleOf, onto, openBoard, rest, saved, slot, solveByTap, tasterState, villageState } from './scenes.js'

let server, browser
test.before(async () => { server = await serve(); browser = await launch() })
test.afterEach(closePages)
test.after(async () => { await browser?.close(); await server?.close() })
const open = (state,options) => openBoard(browser,server.url,state,{ before:FAST, ...options })
const sum = ({ tally },name) => tally.reduce((total,item) => total + item[name],0)
const asks = async page => Boolean(await page.box('.ask'))
// 기기의 뒤로 가기를 누르고 그 결과를 기다린다.
const back = async (page,shows,what) => {
  assert.ok(await page.back(),'돌아갈 항목')
  await until(shows,what)
}
// 지도로 돌아오면 쌓아 둔 항목을 스스로 되돌려, 다음 뒤로 가기가 곧바로 앱 앞의 항목으로 간다.
const home = async page => {
  await onto(page,'map')
  await until(async () => (await page.trail())[0] === 1,'쌓아 둔 항목 되돌리기')
}
const own = page => assert.ok(page.requests.every(url => url.startsWith(server.url)),page.requests.join('\n'))

test('A4 그만을 누른 채 계속이나 뒤로 가기로 닫고 늦게 떼어도 그만두지 않는다', async () => {
  const page = await open(boardState('a5',1))
  await page.tap(slot(0))
  await heldIs(page,0)
  const before = await saved(page)
  for (const close of [tap => tap('[data-hit="stay"]'),() => page.back()]) {
    await page.tap('.stop')
    await until(() => asks(page),'묻기')
    await holding(page,'[data-hit="leave"]',async tap => {
      await close(tap)
      await until(async () => !await asks(page),'닫기')
    })
    assert.deepEqual(await saved(page),before)
    assert.ok(await page.box('.board-screen'))
  }
  await page.tap('.stop')
  await page.tap('[data-hit="leave"]')
  await onto(page,'wrap')
  assert.equal(sum(await saved(page),'stopped') + sum(await saved(page),'stoppedHelped'),1)
  assert.deepEqual(page.errors,[])
})

test('A8 판에서 뒤로 가기는 묻고, 묻는 중에는 취소이며, 취소한 뒤와 재생 중과 화면을 돌린 뒤에도 받는다', async () => {
  const page = await open(villageState())
  // 앱을 열기만 해서는 방문 기록을 쌓지 않는다. 지도에서 누른 것으로도 쌓지 않는다.
  assert.deepEqual(await page.trail(),[1,0])
  await page.tap('.place[data-step="a2"]')
  await sleep(150)
  assert.deepEqual(await page.trail(),[1,0])
  await page.tap('.start')
  await onto(page,'count')
  assert.deepEqual(await page.trail(),[3,0])
  await page.tap('.count.usual')
  await busy(page,'demo')
  const start = await saved(page)

  // 시범이 재생되는 중. 묻는 동안 재생이 멈추고, 한 번 더 누르면 취소되어 시범이 처음부터 다시 나온다.
  await back(page,() => asks(page),'묻기')
  assert.equal(await page.run(() => document.querySelector('.screen').dataset.busy),'')
  await back(page,async () => !await asks(page),'묻는 중의 뒤로 가기는 취소')
  await busy(page,'demo')
  await rest(page)
  assert.deepEqual(await saved(page),start)
  // 줄어든 항목은 다음 누름 때 다시 채운다.
  assert.deepEqual(await page.trail(),[1,2])
  await page.tap(slot(0))
  const held = await heldIs(page,0)
  assert.deepEqual(await page.trail(),[3,0])
  // 새로 읽어도 쌓아 둔 항목이 남아, 손대기 전의 뒤로 가기도 받는다.
  await page.reload()
  await busy(page,'demo')
  assert.deepEqual([await page.trail(),await game(page)],[[3,0],held])

  // 취소한 뒤 다시 뒤로 가기. 앞으로 가기는 화면을 바꾸지 않는다.
  await back(page,() => asks(page),'다시 묻기')
  assert.ok(await page.forward())
  await until(async () => (await page.trail())[1] === 0,'앞으로 가기')
  assert.ok(await asks(page))
  await back(page,async () => !await asks(page),'취소')
  // 묻는 창이 뜬 채 화면을 돌려도 창과 배치가 남는다.
  await page.tap('.stop')
  await until(() => asks(page),'그만하기로 묻기')
  await page.screen(SCREENS.phoneLandscape)
  await until(() => page.run(() => innerWidth > innerHeight),'가로 화면')
  assert.ok(await asks(page))
  await back(page,async () => !await asks(page),'돌린 뒤 취소')
  await page.screen(SCREENS.phone)
  // 새로 읽은 뒤 다시 나온 시범이 끝나면 든 조각이 그대로 보인다.
  await rest(page)
  assert.deepEqual(await game(page),held)
  assert.ok(await page.box('.piece.raised'))

  // 확정하면 그만둔 판 하나다. 마무리 장면에서 뒤로 가기는 장면을 끝내고 지도로 간다.
  await back(page,() => asks(page),'묻기')
  await page.tap('[data-hit="leave"]')
  await until(() => page.box('.wrap-screen'),'마무리')
  await busy(page,'finish')
  await back(page,() => page.box('.map-screen'),'지도')
  await home(page)
  const end = await saved(page)
  assert.deepEqual([end.play,end.today,sum(end,'started'),sum(end,'stopped')],[null,null,1,1])

  // 지도에서는 막지 않는다. 한 번에 앱을 떠나고, 돌아오면 지도와 저장된 것이 그대로다.
  assert.ok(await page.back())
  await until(async () => await page.run('location.href') === 'about:blank','앱을 떠남')
  await page.loading(() => page.forward())
  await onto(page,'map')
  assert.deepEqual(await saved(page),end)
  assert.deepEqual(page.errors,[])
  own(page)
})

test('A8 판이 아닌 화면의 뒤로 가기는 화면마다 정해진 곳으로 간다', async () => {
  const page = await open(villageState('b1',() => true))
  const before = await saved(page)
  const session = async count => {
    await page.tap('.start')
    await onto(page,'count')
    await page.tap(`.count[data-count="${count}"]`)
    await onto(page,'board')
    await solveByTap(page)
    await until(() => page.box('.complete-screen'),'완료 화면')
  }
  const look = async () => {
    await page.tap('.place[data-step="a5"]')
    await onto(page,'place')
    await page.tap('.work[data-id="a5-s3"]')
    await until(() => page.box('.look-screen'),'다시 보기')
  }
  // 다시 보기는 건너는 중에도 장소로, 장소와 판 수 고르기는 지도로.
  await look()
  await busy(page,'finish')
  await back(page,() => page.box('.place-screen'),'장소')
  await onto(page,'place')
  await back(page,() => page.box('.map-screen'),'지도')
  await home(page)
  await page.tap('.start')
  await onto(page,'count')
  await back(page,() => page.box('.map-screen'),'지도')
  await home(page)
  assert.deepEqual(await saved(page),before)

  // 완료 장면이 재생되는 중과 고르는 화면. 묻지 않고 그만을 고른 것으로 하며 그만둔 횟수에 넣지 않는다.
  for (const chooses of [false,true]) {
    await session(2)
    if (chooses) await button(page,'.choose')
    await back(page,() => page.box('.wrap-screen'),'마무리')
    const now = await saved(page)
    assert.deepEqual([now.play,now.today,sum(now,'started'),sum(now,'stopped'),sum(now,'stoppedHelped')],[null,null,chooses ? 2 : 1,0,0])
    await back(page,() => page.box('.map-screen'),'지도')
    await home(page)
  }

  // 다시 하기의 완료 장면에서는 장소로 돌아간다.
  await look()
  await button(page,'.choose')
  await page.tap('[data-hit="redo"]')
  await onto(page,'board')
  await solveByTap(page)
  await until(() => page.box('.complete-screen'),'완료 화면')
  await back(page,() => page.box('.place-screen'),'장소')
  assert.equal((await saved(page)).play,null)
  assert.deepEqual(page.errors,[])

  // 맛보기의 고르는 화면에서도 묻지 않고 그만이다.
  const taster = await open(tasterState(0))
  const { progress, tally } = await saved(taster)
  await solveByTap(taster)
  await button(taster,'.choose')
  await back(taster,() => taster.box('.wrap-screen'),'마무리')
  assert.deepEqual(await saved(taster),{ progress, tally, play:null, today:null })
  await back(taster,() => taster.box('.map-screen'),'지도')
  assert.deepEqual(taster.errors,[])
})

test('A8 확대, 메뉴, 글자 선택, 끌기, 화면 밀림이 일어나지 않고, 화면 크기와 안전 영역이 바뀌어도 가장자리가 비어 있다', async () => {
  const page = await open(boardState('a4',0))
  const scale = () => page.run(() => [visualViewport.scale,scrollX,scrollY,document.querySelector('#app').scrollTop,document.querySelector('.screen').scrollTop])
  const still = [1,0,0,0,0]
  assert.deepEqual(await page.run(() => ['html','body','#app','.cell','.stop'].map(name => getComputedStyle(document.querySelector(name)).touchAction)),Array(5).fill('none'))
  assert.deepEqual(await page.run(() => ['#app','.cell','.stop'].map(name => getComputedStyle(document.querySelector(name)).userSelect)),Array(3).fill('none'))
  assert.deepEqual(await page.run(() => ['html','body'].map(name => getComputedStyle(document.querySelector(name)).overscrollBehaviorY)),['none','none'])
  // 확대를 화면 설정으로 통째로 잠그지는 않는다. 브라우저의 접근성 확대는 남긴다.
  assert.doesNotMatch(await page.run(() => document.querySelector('meta[name=viewport]').content),/user-scalable|maximum-scale/)
  // 길게 눌러 뜨는 메뉴와 그림 끌기. 일어난 것처럼 알려 막는지만 본다.
  assert.deepEqual(await page.run(() => ['contextmenu','dragstart'].map(type =>
    document.querySelector('.slot').dispatchEvent(new MouseEvent(type,{ bubbles:true, cancelable:true })))),[false,false])

  // 길게 누른 것도 한 번의 누름이고 글자가 선택되지 않는다.
  await page.run(() => { window.kept = true })
  const piece = await middleOf(page,slot(0))
  await page.touch('touchStart',[piece])
  await sleep(700)
  await page.touch('touchEnd')
  await heldIs(page,0)
  assert.equal(await page.run(() => String(getSelection())),'')
  // 두 번 누른 돌리기는 두 번 돌고 화면은 커지지 않는다.
  const turn = await middleOf(page,'.turn')
  await page.tapAt(...turn)
  await page.tapAt(...turn)
  const turned = await gameWhen(page,({ turns }) => turns === 2,'두 번 돌리기')
  // 두 손가락을 벌리거나 위에서 아래로 당겨도 화면이 커지거나 밀리거나 새로 읽히지 않는다.
  const pinch = async () => {
    await page.touch('touchStart',[[150,430,0],[240,430,1]])
    for (let i = 1; i <= 6; i++) await page.touch('touchMove',[[150 - i * 14,430,0],[240 + i * 14,430,1]])
    await page.touch('touchEnd')
    await sleep(150)
  }
  await pinch()
  await page.dragTo([196,150],[196,640])
  // 초점이 버튼에 없을 때 화면을 미는 글쇠.
  await page.run(() => document.querySelector('.screen').focus())
  for (const key of [' ','PageDown','End','ArrowDown']) await page.key(key)
  await sleep(150)
  assert.deepEqual(await scale(),still)
  assert.equal(await page.run(() => window.kept),true)
  assert.deepEqual(await game(page),turned)

  // 주소창이 나타나 높이가 줄거나, 홈 표시줄의 안전 영역이 없어졌다 생기거나, 가로로 돌아도 누름 대상이 가장자리 밖에 머문다.
  const hits = () => page.run(() => [...document.querySelectorAll('[data-hit]')].filter(item => item.checkVisibility({ visibilityProperty:true }))
    .map(item => { const { left, right, bottom } = item.getBoundingClientRect(); return [left,right,bottom] }))
  const clear = async ({ width, height, safe = {} }) => {
    const boxes = await hits()
    return boxes.length > 0 && boxes.every(([left,right,bottom]) => left >= Math.max(24,safe.left ?? 0) - 0.5 &&
      right <= width - Math.max(24,safe.right ?? 0) + 0.5 && bottom <= height - (safe.bottom ?? 0) - 24 + 0.5) && Math.max(...boxes.map(box => box[2]))
  }
  const low = await until(() => clear(SCREENS.phone),'기준 폰의 가장자리')
  for (const screen of [SCREENS.phoneBrowser,{ ...SCREENS.phone, safe:{ top:59 } },SCREENS.phone,SCREENS.phoneLandscape,SCREENS.phone]) {
    await page.screen(screen)
    const bottom = await until(async () => {
      const now = await clear(screen)
      // 안전 영역만 없어졌을 때는 조각함이 그만큼 내려와야 다시 배치한 것이다.
      return now && (screen.safe?.bottom !== undefined || screen.height !== SCREENS.phone.height || now > low) && now
    },`${JSON.stringify(screen)}의 가장자리`)
    if (screen === SCREENS.phone) assert.equal(bottom,low)
  }
  assert.deepEqual(await game(page),turned)

  // 앱 정보 파일은 읽을 때 걸리는 것이 없고 자기 파일만 가리킨다.
  const { url, errors, data } = await page.send('Page.getAppManifest')
  const manifest = JSON.parse(data)
  assert.deepEqual([errors,manifest.display],[[],'fullscreen'])
  const links = [manifest.id,manifest.start_url,manifest.scope,...manifest.icons.map(icon => icon.src)].map(link => new URL(link,url).href)
  assert.ok(links.every(link => link.startsWith(server.url)),links.join('\n'))
  const touchIcon = await page.run(() => document.querySelector('link[rel="apple-touch-icon"]').href)
  assert.deepEqual(await page.run(list => Promise.all(list.map(async link => { const got = await fetch(link); return [got.ok,got.headers.get('content-type')] })),
    [...links.slice(3),touchIcon]),Array(4).fill([true,'image/png']))
  assert.deepEqual(page.errors,[])
  own(page)

  // 이 흉내에서 확대가 실제로 되는지. 막는 것을 풀면 화면이 커져야 위의 확인이 뜻이 있다.
  await page.run(() => { for (const item of document.querySelectorAll('html, body, #app, #app *')) item.style.touchAction = 'auto' })
  await pinch()
  assert.ok((await scale())[0] > 1)
})
