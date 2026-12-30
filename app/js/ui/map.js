// 지도 자리. 지금은 시작 대상 하나만 있다. 장소와 판 수 고르기는 M01-1h가 이 파일을 바꿔 넣는다.
import { startSession } from '../core/progress.js'
import { goIcon, rabbitArt } from './art.js'

export function mount(root,app) {
  root.innerHTML = `<button class="start" data-hit="start" aria-label="놀이 시작">
    <span class="start-rabbit">${rabbitArt()}</span><span class="start-go">${goIcon()}</span></button>`
  return {
    layout() {},
    accepts:() => true,
    tap() {
      app.set(startSession(app.collection,app.state,app.settings.boards,app.begin))
      if (app.state.play) app.go('board')
    }
  }
}
