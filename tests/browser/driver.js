// 모의 검사 도구. 임시 프로필로 띄운 Chrome을 DevTools 프로토콜로 움직인다. 외부 패키지를 쓰지 않는다.
// 결과는 모의 검사일 뿐 실기기 확인이 아니다(기술 구조의 검증 구분).
// Chrome 위치가 다르면 CHROME 환경 변수로 알려 준다.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = process.env.CHROME ?? [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'
].find(existsSync)

// 태블릿의 정확한 크기를 몰라 흔한 안드로이드 태블릿 크기 여럿으로 본다.
export const SCREENS = {
  phone:{ width:393, height:852, safe:{ top:59, bottom:34 } },
  phoneBrowser:{ width:393, height:660 },
  phoneLandscape:{ width:852, height:393, safe:{ left:59, right:59, bottom:21 } },
  tabletPortrait:{ width:800, height:1280 },
  tabletLandscape:{ width:1280, height:800 },
  tabletLandscapeBrowser:{ width:1280, height:690 },
  tabletSmallPortrait:{ width:600, height:912 }
}

export const sleep = ms => new Promise(done => setTimeout(done,ms))

export async function until(check,what,limit = 8000) {
  const end = Date.now() + limit
  for (;;) {
    const value = await check()
    if (value) return value
    if (Date.now() > end) throw new Error(`기다렸지만 되지 않음: ${what}`)
    await sleep(25)
  }
}

const freePort = () => new Promise((resolve,reject) => {
  const probe = createServer().once('error',reject)
  probe.listen(0,'127.0.0.1',() => { const { port } = probe.address(); probe.close(() => resolve(port)) })
})

const stopped = child => child.exitCode !== null || child.signalCode !== null
async function stop(child) {
  if (stopped(child)) return
  const gone = new Promise(done => child.once('exit',done))
  child.kill()
  if (await Promise.race([gone.then(() => true),sleep(3000)]) !== true) { child.kill('SIGKILL'); await gone }
}

// 실제 시작 명령을 빈 포트로 띄운다.
export async function serve() {
  const port = await freePort()
  const [command,...args] = JSON.parse(readFileSync('package.json','utf8')).scripts.start.replace(' 8080 ',` ${port} `).split(' ')
  const child = spawn(command,args,{ stdio:'ignore' })
  const url = `http://127.0.0.1:${port}/`
  await until(async () => {
    if (stopped(child)) throw new Error('미리보기 서버가 시작되지 않음')
    return fetch(url).then(res => res.ok,() => false)
  },'미리보기 서버')
  return { url, close:() => stop(child) }
}

function connect(address) {
  const socket = new WebSocket(address)
  const waiting = new Map(), listeners = new Set()
  let last = 0
  socket.addEventListener('message',({ data }) => {
    const message = JSON.parse(data)
    if (!message.id) return listeners.forEach(listen => listen(message))
    const { resolve, reject, method } = waiting.get(message.id)
    waiting.delete(message.id)
    message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result)
  })
  socket.addEventListener('close',() => {
    waiting.forEach(({ reject, method }) => reject(new Error(`${method}: 연결이 끊김`)))
    waiting.clear()
  })
  return new Promise((resolve,reject) => {
    socket.addEventListener('error',() => reject(new Error('Chrome에 연결하지 못함')))
    socket.addEventListener('open',() => resolve({
      listen:listener => listeners.add(listener),
      send:(method,params = {},sessionId) => new Promise((ok,fail) => {
        waiting.set(++last,{ resolve:ok, reject:fail, method })
        socket.send(JSON.stringify({ id:last, method, params, sessionId }))
      }),
      close:() => socket.close()
    }))
  })
}

// 격리된 브라우저. page()로 만든 화면은 같은 저장소를 나눠 쓰므로 두 탭 검사에 쓴다. 새 저장소가 필요하면 page({ fresh:true })다.
// 새 저장소를 다른 화면과 나눠 쓰거나 닫았다 다시 열려면 page.context를 page({ context })로 넘기고, 먼저 닫는 화면은 close({ keep:true })로 닫는다.
export async function launch() {
  if (!CHROME) throw new Error('Chrome을 찾지 못함. CHROME 환경 변수로 위치를 알려 준다')
  const profile = mkdtempSync(join(tmpdir(),'spatial-play-'))
  const child = spawn(CHROME,[
    '--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--mute-audio',
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1','about:blank'
  ],{ stdio:'ignore' })
  const portFile = join(profile,'DevToolsActivePort')
  const address = await until(() => {
    if (stopped(child)) throw new Error('Chrome이 시작되지 않음')
    const [port,path] = existsSync(portFile) ? readFileSync(portFile,'utf8').split('\n') : []
    return path && `ws://127.0.0.1:${port}${path}`
  },'Chrome 시작',20000)
  const link = await connect(address)
  return {
    page:options => openPage(link,options),
    async close() {
      link.close()
      await stop(child)
      rmSync(profile,{ recursive:true, force:true, maxRetries:10, retryDelay:100 })
    }
  }
}

async function openPage(link,{ screen = SCREENS.phone, fresh = false, context, reducedMotion = false, before } = {}) {
  const browserContextId = context ?? (fresh ? (await link.send('Target.createBrowserContext')).browserContextId : undefined)
  const { targetId } = await link.send('Target.createTarget',{ url:'about:blank', browserContextId })
  const { sessionId } = await link.send('Target.attachToTarget',{ targetId, flatten:true })
  const send = (method,params) => link.send(method,params,sessionId)
  const requests = [], errors = []
  let loads = 0
  link.listen(({ method, params, sessionId:from }) => {
    if (from !== sessionId) return
    if (method === 'Page.loadEventFired') loads++
    if (method === 'Network.requestWillBeSent') requests.push(params.request.url)
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text)
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map(arg => arg.value ?? arg.description).join(' '))
    if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(`${params.entry.text} ${params.entry.url ?? ''}`)
  })
  for (const domain of ['Page','Runtime','Network','Log']) await send(`${domain}.enable`)
  // 저장 거부처럼 앱보다 먼저 바꿔 둘 것을 넣는다.
  if (before) await send('Page.addScriptToEvaluateOnNewDocument',{ source:before })

  const page = {
    requests, errors, send, context:browserContextId,
    async screen({ width, height, safe = {} }) {
      await send('Emulation.setDeviceMetricsOverride',{ width, height, deviceScaleFactor:2, mobile:true,
        screenOrientation:width > height ? { type:'landscapePrimary', angle:90 } : { type:'portraitPrimary', angle:0 } })
      await send('Emulation.setTouchEmulationEnabled',{ enabled:true, maxTouchPoints:5 })
      const { top = 0, bottom = 0, left = 0, right = 0 } = safe
      await send('Emulation.setSafeAreaInsetsOverride',{ insets:{ top, bottom, left, right } })
    },
    motion:reduced => send('Emulation.setEmulatedMedia',{ features:[{ name:'prefers-reduced-motion', value:reduced ? 'reduce' : 'no-preference' }] }),
    // 식이나 함수를 화면 안에서 돌린다. 함수의 인자는 JSON으로 넘어간다.
    async run(code,...args) {
      const expression = typeof code === 'function' ? `(${code})(${args.map(arg => JSON.stringify(arg) ?? 'undefined').join(',')})` : code
      const { result, exceptionDetails } = await send('Runtime.evaluate',{ expression, awaitPromise:true, returnByValue:true, userGesture:false })
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
      return result.value
    },
    async loading(action) {
      const seen = loads
      await action()
      await until(() => loads > seen,'화면 읽기')
    },
    goto:url => page.loading(() => send('Page.navigate',{ url })),
    reload:() => page.loading(() => send('Page.reload')),
    // 기기의 뒤로 가기와 앞으로 가기. 앱 안의 방문 기록이면 popstate가 일어난다. 갈 곳이 없으면 false다.
    // 정해진 항목으로 바로 가므로, 조작 없이 쌓은 항목을 건너뛰는 브라우저의 뒤로 가기 버튼과는 다르다.
    async back(steps = -1) {
      const { currentIndex, entries } = await send('Page.getNavigationHistory')
      const to = entries[currentIndex + steps]
      if (to) await send('Page.navigateToHistoryEntry',{ entryId:to.id })
      return Boolean(to)
    },
    forward:() => page.back(1),
    // 방문 기록에서 지금 항목의 앞과 뒤에 있는 항목 수.
    async trail() {
      const { currentIndex, entries } = await send('Page.getNavigationHistory')
      return [currentIndex,entries.length - 1 - currentIndex]
    },
    // 손가락이 여럿이면 셋째 값으로 번호를 적는다. 하나만 떼려면 touchEnd에 그 손가락만 넘긴다.
    touch:(type,points = []) => send('Input.dispatchTouchEvent',{ type, touchPoints:points.map(([x,y,id = 0]) => ({ x, y, id })) }),
    async tapAt(x,y) {
      await page.touch('touchStart',[[x,y]])
      await page.touch('touchEnd')
    },
    async dragTo(from,to,{ steps = 8, cancel = false } = {}) {
      await page.touch('touchStart',[from])
      for (let i = 1; i <= steps; i++) await page.touch('touchMove',[[0,1].map(axis => from[axis] + (to[axis] - from[axis]) * i / steps)])
      await page.touch(cancel ? 'touchCancel' : 'touchEnd')
    },
    // 보이는 요소의 네모. 없거나 숨겨져 있으면 null.
    box:selector => page.run(target => {
      const found = document.querySelector(target)
      // 숨긴 SVG 묶음 안의 그림은 checkVisibility가 보인다고 답하므로 그려진 네모가 있는지도 본다.
      if (!found?.checkVisibility({ visibilityProperty:true }) || !found.getClientRects().length) return null
      const { x, y, width, height } = found.getBoundingClientRect()
      return { x, y, width, height }
    },selector),
    async tap(selector) {
      const box = await until(() => page.box(selector),`${selector} 보이기`)
      await page.tapAt(box.x + box.width / 2,box.y + box.height / 2)
    },
    // 화면이 가려지거나 다시 보인 것처럼 알린다. 값만 바꾸는 흉내이며 실제 기기의 앱 전환과 다르다.
    visible:shown => page.run(state => {
      Object.defineProperty(document,'visibilityState',{ configurable:true, get:() => state })
      Object.defineProperty(document,'hidden',{ configurable:true, get:() => state === 'hidden' })
      document.dispatchEvent(new Event('visibilitychange',{ bubbles:true }))
    },shown ? 'visible' : 'hidden'),
    async shot(path) {
      const { data } = await send('Page.captureScreenshot',{ format:'png' })
      writeFileSync(path,Buffer.from(data,'base64'))
    },
    async key(name) {
      const digit = /^\d$/.test(name)
      const code = { Tab:9, Enter:13, ' ':32, PageDown:34, End:35, ArrowDown:40 }[name] ?? (digit ? 48 + Number(name) : undefined)
      const text = { Enter:'\r', ' ':' ' }[name] ?? (digit ? name : undefined)
      const key = { key:name, code:name === ' ' ? 'Space' : digit ? `Digit${name}` : name, windowsVirtualKeyCode:code }
      await send('Input.dispatchKeyEvent',{ type:'keyDown', ...key, text })
      await send('Input.dispatchKeyEvent',{ type:'keyUp', ...key })
    },
    front:() => send('Page.bringToFront'),
    async close({ keep = false } = {}) {
      // 저장소를 나눠 쓰던 다른 화면이 저장소째 닫았으면 이미 닫혀 있다.
      await link.send('Target.closeTarget',{ targetId }).catch(() => {})
      if (browserContextId && !keep) await link.send('Target.disposeBrowserContext',{ browserContextId }).catch(() => {})
    }
  }
  await page.screen(screen)
  await page.motion(reducedMotion)
  return page
}
