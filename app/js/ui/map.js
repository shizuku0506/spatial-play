// 마을 지도. 기다리는 토끼를 누르면 오늘 놀이가 시작되고, 장소를 누르면 그 걸음에서 만든 것들이 크게 보인다.
// 보호자 화면으로 들어가는 버튼(M01-1j)은 mapLayout의 corner에 둔다. 그때까지는 아무것도 보이지 않는다.
// 뒤로 가기의 뜻(back)이 없다. 지도에서는 나가는 것을 막지 않는다.
import { startSession } from '../core/progress.js'
import { goIcon, rabbitArt } from './art.js'
import { place } from './stage.js'
import { createVillage } from './village.js'

export function mount(root,app) {
  const village = createVillage(root,app)
  root.insertAdjacentHTML('beforeend',`<button class="start" data-hit="start" aria-label="놀이 시작">
    <span class="start-rabbit">${rabbitArt()}</span><span class="start-go">${goIcon()}</span></button>`)
  const start = root.querySelector('.start')
  const layout = () => {
    const { door, wide, rabbit } = village.layout()
    place(start,door)
    start.classList.toggle('wide',wide)
    start.style.setProperty('--size',`${rabbit}px`)
  }
  layout()
  return {
    layout,
    accepts:() => app.settled,
    tap(hit,element) {
      if (hit === 'place') return app.go('place',{ step:element.dataset.step })
      if (!app.settings.skipChoice) return app.go('count')
      app.set(startSession(app.collection,app.state,app.settings.boards,app.begin))
      if (app.state.play) app.go('board')
    }
  }
}
