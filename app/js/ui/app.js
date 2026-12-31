// 화면들의 공통 셸. 상태와 설정을 들고, 화면을 갈아 끼우고, 누름과 화면 크기를 지금 화면에 넘긴다.
//
// 화면 하나는 mount(root, app, given) 함수다. given은 app.go의 둘째 값이며 저장하지 않는다. root는 빈 요소이며 화면이 바뀌면 통째로 버려진다. 돌려주는 것은 다음과 같다.
//   layout()    화면 크기가 바뀌었을 때. 붙인 뒤 처음 한 번은 셸이 부르지 않으므로 mount가 스스로 그린다
//   close()     떠날 때. 재생과 시계를 멈춘다. 없어도 된다
//   reopen()    다른 탭이 설정을 바꿔 화면을 다시 열 때 [이름, 넘길 값]. 없으면 보던 화면을 같은 값으로 연다. 잠금을 풀고 들어온 화면이 다시 묻게 하려고 쓴다
//   back()      그만하기를 눌렀거나 뒤로 가기가 눌렸을 때 그 화면이 할 일. 지도에만 없다. 지도에서는 나가는 것을 막지 않는다.
//               back이 있는 화면에서만 guard.js가 뒤로 가기를 가로챈다
//   accepts, tap, grab   누름. touch.js의 머리 주석에 있다
// 화면은 상태를 직접 고치지 않고 progress.js가 돌려준 새 상태를 app.set에 넘긴다. 화면 이름은 저장하지 않는다.
//
// 다른 탭이 저장을 바꿨는지는 화면이 다시 보일 때, 뒤로/앞으로 캐시에서 돌아올 때, 다른 탭이 썼다는 알림(storage)이 올 때,
// 그리고 누름과 뒤로 가기를 처리하기 직전마다 본다(app.follow). 바뀌었으면 저장된 것을 따르고 화면을 다시 연다. 옛 화면을 겨냥한 그 누름은 버린다.
// 누름 없이 상태를 쓰는 곳(flow.js)은 쓰기 전에 app.follow를 스스로 부른다.
import { fitsBoard, startPlay } from '../core/help.js'
import { changeSettings, createStore } from '../core/store.js'
import { blockBrowserActions, createBackGuard } from './guard.js'
import { createSound } from './sound.js'
import { createTouch } from './touch.js'

// 화면이나 버튼이 새로 나타난 직후 이만큼(ms)은 이어 누른 손으로 보고 그 누름을 받지 않는다.
const SETTLE = 350

export function createApp({ host, storage, collection, screens }) {
  const store = createStore(storage,collection,fitsBoard)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const probe = host.querySelector('.safe')
  let current = null
  let root = null
  // 보고 있는 화면의 이름과 넘겨받은 것.
  let shown = null
  let size = ''
  let shownAt = -Infinity

  const app = {
    collection, store, settings:null, state:null,
    // 동작 줄이기. 보호자가 정하지 않았으면 기기 설정을 따른다.
    get calm() { return app.settings.calm ?? reduced.matches },
    get dragging() { return touch.dragging },
    sound:createSound(() => app.settings.sound),
    // 판을 시작하는 progress.js의 함수에 넘기는 것. 도움이 나오는 시점은 시작하는 판부터 적용된다.
    begin:(board,mode) => startPlay(board,mode,app.settings.helpAt),
    // 바뀐 것만 쓴다. 움직임이 끝나기를 기다리지 않는다.
    set(state) {
      if (state === app.state) return
      app.state = state
      store.save(state)
    },
    // 보호자 화면에서 설정 하나를 바꾼다. 효과음과 동작 줄이기는 바로 적용되고 나머지는 다음에 시작하는 판부터 읽힌다.
    update(change) {
      const next = changeSettings(app.settings,change)
      if (Object.keys(next).every(name => next[name] === app.settings[name])) return
      app.settings = next
      store.saveSettings(next)
      applyCalm()
    },
    // 화면의 크기와 안전 영역(CSS px).
    view() {
      const style = getComputedStyle(probe)
      const [top,right,bottom,left] = ['Top','Right','Bottom','Left'].map(side => parseFloat(style[`padding${side}`]) || 0)
      return { width:host.clientWidth, height:host.clientHeight, safe:{ top, right, bottom, left } }
    },
    // 새로 나타난 것을 알아볼 시간이 지났는지. 지도, 판 수 고르기, 장소처럼 누르면 바로 넘어가는 곳에서 쓴다.
    get settled() { return performance.now() - shownAt > SETTLE },
    // 화면은 그대로인데 버튼이 새로 나타났을 때 부른다.
    appeared() { shownAt = performance.now() },
    go(name,given) {
      touch.cancel()
      // 처음 여는 화면에는 이어 누르던 손이 없다.
      if (current) app.appeared()
      current?.close?.()
      root?.remove()
      root = document.createElement('div')
      root.className = `screen ${name}-screen`
      root.dataset.screen = name
      root.tabIndex = -1
      host.append(root)
      applyCalm()
      size = JSON.stringify(app.view())
      shown = { name, given }
      current = screens[name](root,app,given)
      if (!root.contains(document.activeElement)) root.focus({ preventScroll:true })
      guard.settle()
    },
    // 저장된 상태로 화면을 정한다. 처음 열 때와 저장된 내용을 다시 읽었을 때 쓴다.
    open({ settings, state, screen }) {
      // 끌던 조각은 상태를 바꾸기 전에 옛 화면에 돌려놓는다.
      touch.cancel()
      app.settings = settings
      app.state = state
      app.go(screen)
    },
    // 저장된 내용이 이 화면이 마지막으로 읽거나 쓴 것과 다르면 저장된 것을 따르고 화면을 다시 연다. 다시 열었으면 true다.
    // 상태가 바뀌었으면 새로 열 때와 같은 순서로 화면을 정하고, 설정만 바뀌었으면 보던 화면을 다시 연다.
    follow() {
      const next = store.refresh(app)
      if (next.reloaded) app.open(next)
      else if (next.settings !== app.settings) {
        app.settings = next.settings
        const [name,given] = current?.reopen?.() ?? [shown.name,shown.given]
        app.go(name,given)
      } else return false
      return true
    },
    back:() => current?.back?.(),
    cancelTouch:() => touch.cancel()
  }
  const touch = createTouch(host,{ target:() => current, used:app.sound.unlock, stale:app.follow })
  const guard = createBackGuard({ blocks:() => Boolean(current?.back), back:() => { if (!app.follow()) app.back() } })
  blockBrowserActions(host)
  const applyCalm = () => host.classList.toggle('calm',app.calm)
  const resized = () => {
    const now = JSON.stringify(app.view())
    if (now === size) return
    size = now
    // 끌던 중에 화면이 돌아가면 끌기 전으로 되돌린다.
    touch.cancel()
    current?.layout()
  }
  // 화면 크기는 그대로인데 안전 영역만 나중에 바뀔 수 있어 그 폭을 담은 요소도 함께 본다.
  const watch = new ResizeObserver(resized)
  watch.observe(host)
  watch.observe(probe,{ box:'border-box' })
  reduced.addEventListener('change',applyCalm)
  document.addEventListener('visibilitychange',() => { document.hidden ? touch.cancel() : app.follow() })
  addEventListener('pageshow',event => { if (event.persisted) app.follow() })
  // 두 탭이 함께 보일 때. 가려진 탭은 다시 보일 때 따른다.
  addEventListener('storage',() => { if (!document.hidden) app.follow() })

  app.open(store.load())
  return app
}
