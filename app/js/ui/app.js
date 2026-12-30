// 화면들의 공통 셸. 상태와 설정을 들고, 화면을 갈아 끼우고, 누름과 화면 크기를 지금 화면에 넘긴다.
//
// 화면 하나는 mount(root, app) 함수다. root는 빈 요소이며 화면이 바뀌면 통째로 버려진다. 돌려주는 것은 다음과 같다.
//   layout()    화면 크기가 바뀌었을 때. 붙인 뒤 처음 한 번은 셸이 부르지 않으므로 mount가 스스로 그린다
//   close()     떠날 때. 재생과 시계를 멈춘다. 없어도 된다
//   back()      그만하기를 눌렀거나 뒤로 가기가 눌렸을 때 그 화면이 할 일. 없으면 아무 일도 없다
//   accepts, tap, grab   누름. touch.js의 머리 주석에 있다
// 화면은 상태를 직접 고치지 않고 progress.js가 돌려준 새 상태를 app.set에 넘긴다. 화면 이름은 저장하지 않는다.
import { startPlay } from '../core/help.js'
import { createStore } from '../core/store.js'
import { createSound } from './sound.js'
import { createTouch } from './touch.js'

export function createApp({ host, storage, collection, screens }) {
  const store = createStore(storage,collection)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const probe = host.querySelector('.safe')
  let current = null
  let root = null
  let size = ''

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
    // 화면의 크기와 안전 영역(CSS px).
    view() {
      const style = getComputedStyle(probe)
      const [top,right,bottom,left] = ['Top','Right','Bottom','Left'].map(side => parseFloat(style[`padding${side}`]) || 0)
      return { width:host.clientWidth, height:host.clientHeight, safe:{ top, right, bottom, left } }
    },
    go(name) {
      touch.cancel()
      current?.close?.()
      root?.remove()
      root = document.createElement('div')
      root.className = `screen ${name}-screen`
      root.dataset.screen = name
      root.tabIndex = -1
      host.append(root)
      applyCalm()
      size = JSON.stringify(app.view())
      current = screens[name](root,app)
      if (!root.contains(document.activeElement)) root.focus({ preventScroll:true })
    },
    // 저장된 상태로 화면을 정한다. 처음 열 때와 저장된 내용을 다시 읽었을 때 쓴다.
    open({ settings, state, screen }) {
      app.settings = settings
      app.state = state
      app.go(screen)
    },
    back:() => current?.back?.(),
    cancelTouch:() => touch.cancel()
  }
  const touch = createTouch(host,{ target:() => current, used:app.sound.unlock })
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
  document.addEventListener('visibilitychange',() => { if (document.hidden) touch.cancel() })

  app.open(store.load())
  return app
}
