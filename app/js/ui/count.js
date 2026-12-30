// 오늘 판 수 고르기. 다리 그림 한 개부터 보호자가 정한 가장 많은 수까지 가운데 하나를 누르면 바로 시작한다.
import { startSession } from '../core/progress.js'
import { boardChoices } from '../core/store.js'
import { homeIcon, lotArt, rabbitArt, timberArt } from './art.js'
import { screenLayout } from './layout.js'
import { fieldArt, place } from './stage.js'

export function mount(root,app) {
  const { boards } = app.settings
  root.innerHTML = `<svg class="scene" aria-hidden="true"></svg><div class="panel"></div>
    <div class="greet"><div class="greet-rabbit">${rabbitArt()}</div><div class="timber">${timberArt()}</div></div>
    <div class="counts">${boardChoices(app.settings).map(count => `<button class="count${count === boards ? ' usual' : ''}" data-hit="count" data-count="${count}"
      aria-label="${count}판 하기${count === boards ? ', 늘 하던 만큼' : ''}">${lotArt(true).repeat(count)}</button>`).join('')}</div>
    <button class="stop" data-hit="stop" aria-label="지도로 가기">${homeIcon()}</button>`
  const [scene,panel,greet,counts,stop] = ['.scene','.panel','.greet','.counts','.stop'].map(name => root.querySelector(name))
  const layout = () => {
    const at = screenLayout(app.view())
    place(scene,at.scene)
    scene.setAttribute('viewBox',`0 0 ${at.scene.width} ${at.scene.height}`)
    scene.innerHTML = fieldArt(at.scene)
    place(panel,at.panel)
    panel.classList.toggle('wide',at.wide)
    place(greet,at.box)
    place(counts,at.tray)
    place(stop,at.stop)
  }
  layout()
  return {
    layout,
    back:() => app.go('map'),
    accepts:() => app.settled,
    tap(hit,element) {
      if (hit === 'stop') return app.back()
      app.set(startSession(app.collection,app.state,Number(element.dataset.count),app.begin))
      if (app.state.play) app.go('board')
    }
  }
}
