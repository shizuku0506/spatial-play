// 마을 지도. 기다리는 토끼를 누르면 오늘 놀이가 시작되고, 장소를 누르면 그 걸음에서 만든 것들이 크게 보인다.
// 보호자 화면으로 들어가는 작은 버튼은 mapLayout의 corner(오른쪽 위)에 둔다. 오래 머묾 표시가 있으면 버튼에 작은 점이 생긴다.
// 뒤로 가기의 뜻(back)이 없다. 지도에서는 나가는 것을 막지 않는다.
import { startSession, stayOf } from '../core/progress.js'
import { gearIcon, goIcon, rabbitArt } from './art.js'
import { place } from './stage.js'
import { createVillage } from './village.js'

// 보호자 버튼의 한 변. 보조 버튼의 하한(44) 위에서 눈에 덜 띄게 작게 둔다.
const GUARDIAN = 48

export function mount(root,app) {
  const village = createVillage(root,app)
  root.insertAdjacentHTML('beforeend',`<button class="start" data-hit="start" aria-label="놀이 시작">
    <span class="start-rabbit">${rabbitArt()}</span><span class="start-go">${goIcon()}</span></button>`)
  const flag = stayOf(app.collection,app.state.progress).flag
  root.insertAdjacentHTML('beforeend',`<button class="guardian" data-hit="guardian" aria-label="${flag ? '보호자 화면, 알려 드릴 것이 있어요' : '보호자 화면'}">${
    gearIcon()}${flag ? '<span class="flag" aria-hidden="true"></span>' : ''}</button>`)
  const [start,guardian] = ['.start','.guardian'].map(name => root.querySelector(name))
  const layout = () => {
    const { door, wide, rabbit, corner } = village.layout()
    place(guardian,{ x:corner.x + corner.width - GUARDIAN, y:corner.y, width:GUARDIAN, height:GUARDIAN })
    place(start,door)
    start.classList.toggle('wide',wide)
    start.style.setProperty('--size',`${rabbit}px`)
  }
  layout()
  return {
    layout,
    accepts:() => app.settled,
    tap(hit,element) {
      if (hit === 'guardian') return app.go('lock')
      if (hit === 'place') return app.go('place',{ step:element.dataset.step })
      if (!app.settings.skipChoice) return app.go('count')
      app.set(startSession(app.collection,app.state,app.settings.boards,app.begin))
      if (app.state.play) app.go('board')
    }
  }
}
