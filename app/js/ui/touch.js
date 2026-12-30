// 접촉 처리. 한 접촉은 뗀 때 한 번만 처리하고, 이어서 누른 것과 다른 손가락은 각각 처리한다.
// 누를 수 있는 것은 data-hit을 가진 요소다. 윤곽 밖이나 빈 곳에 닿아 있는 손은 아무것도 막지 않는다.
//
// target() 이 돌려주는 받는 쪽(지금 화면)
//   accepts(hit, element)          지금 받을 누름인지. 닿을 때와 뗄 때 모두 물어보며, 닿을 때 받지 않은 접촉은 떼도 버린다
//   tap(hit, element, point)       누름. point는 닿은 곳(화면 좌표)이고 키보드로 눌렀으면 null이다
//   grab(hit, element, point)      끌기를 시작할 수 있으면 { move(point), end(), cancel() }. 없으면 null
// used()는 손을 뗀 때마다 부르고, stale()은 접촉을 받기 전에 불러 그 사이 화면이 다시 열렸으면(true) 그 접촉을 버린다.
const DRAG_START = 14
const TAP_SLIP = 40

export function createTouch(host,{ target, used, stale }) {
  const contacts = new Map()
  let drag = null

  const here = event => [event.clientX,event.clientY]
  const release = id => {
    contacts.get(id)?.element.classList.remove('pressed')
    contacts.delete(id)
  }
  const drop = () => {
    const ended = drag
    drag = null
    ended?.held.cancel()
  }
  const cancel = () => {
    [...contacts.keys()].forEach(release)
    drop()
  }

  host.addEventListener('pointerdown',event => {
    if (event.pointerType === 'mouse' && event.button || stale()) return
    const element = event.target.closest('[data-hit]')
    const screen = target()
    if (!element || !screen?.accepts(element.dataset.hit,element)) return
    // 닿은 요소가 그 사이 숨겨져도 뗀 것을 받는다.
    host.setPointerCapture(event.pointerId)
    element.classList.add('pressed')
    contacts.set(event.pointerId,{ screen, element, from:here(event) })
  })
  host.addEventListener('pointermove',event => {
    const contact = contacts.get(event.pointerId)
    if (!contact) return
    const point = here(event)
    if (drag?.id === event.pointerId) return drag.held.move(point)
    if (drag || contact.stuck || Math.hypot(point[0] - contact.from[0],point[1] - contact.from[1]) < DRAG_START) return
    const { screen, element, from } = contact
    const held = screen === target() && screen.accepts(element.dataset.hit,element) && screen.grab?.(element.dataset.hit,element,from)
    if (!held) { contact.stuck = true; return }
    drag = { id:event.pointerId, held }
    held.move(point)
  })
  host.addEventListener('pointerup',event => {
    used()
    // 화면이 다시 열렸으면 닿아 있던 것은 이미 모두 버려졌다.
    stale()
    const contact = contacts.get(event.pointerId)
    if (!contact) return
    const { screen, element, from } = contact
    release(event.pointerId)
    if (drag?.id === event.pointerId) {
      const { held } = drag
      drag = null
      held.move(here(event))
      return held.end()
    }
    const [x,y] = here(event)
    if (Math.hypot(x - from[0],y - from[1]) > TAP_SLIP) return
    if (screen === target() && screen.accepts(element.dataset.hit,element)) screen.tap(element.dataset.hit,element,from)
  })
  host.addEventListener('pointercancel',event => {
    release(event.pointerId)
    if (drag?.id === event.pointerId) drop()
  })
  // 키보드와 보조 기술의 누름은 접촉 없이 click만 온다. 접촉이 만든 click은 이미 처리했으므로 버린다.
  host.addEventListener('click',event => {
    if (event.detail) return
    used()
    if (stale()) return
    const element = event.target.closest('[data-hit]')
    const screen = target()
    if (element && screen?.accepts(element.dataset.hit,element)) screen.tap(element.dataset.hit,element,null)
  })
  return { cancel, get dragging() { return Boolean(drag) } }
}
