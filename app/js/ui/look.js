// 다시 보기. 가장 최근에 완성한 모양 위로 토끼가 다시 건넌다. 보기만 해서는 아무것도 세거나 쓰지 않는다.
// 건넌 뒤에 다시 하기를 고를 수 있다. 판이 바뀌어 다시 할 수 없는 작품이면 돌아가는 버튼만 있다.
import { canReplay, startReplay } from '../core/progress.js'
import { redoIcon } from './art.js'
import { crossOver } from './cross.js'
import { playLayout } from './layout.js'
import { landmarkIcon, placeOfStep } from './places.js'
import { createPlayer } from './player.js'
import { createStage, place } from './stage.js'
import { boardOfWork } from './works.js'

export function mount(root,app,{ step, id }) {
  const board = boardOfWork(app.state.progress.works[id])
  const order = [...board.pieces.keys()]
  const stage = createStage(root,board,order)
  const home = `data-hit="stop" aria-label="${placeOfStep(step).name}로 돌아가기">${landmarkIcon(step)}</button>`
  root.insertAdjacentHTML('beforeend',`<div class="choose" hidden>${canReplay(app.collection,app.state.progress,id)
    ? `<button class="big-button more" data-hit="redo" aria-label="다시 만들기">${redoIcon()}</button>` : ''}
    <button class="big-button" ${home}</div><button class="stop" ${home}`)
  const [choose,stopButton] = ['.choose','.stop'].map(name => root.querySelector(`:scope > ${name}`))
  const player = createPlayer(kind => { root.dataset.busy = kind ?? '' })
  let crossed = false

  function draw() {
    const geometry = playLayout(app.view(),board,order)
    stage.layout(geometry)
    board.pieces.forEach((item,piece) => stage.show(piece,item))
    place(choose,geometry.tray)
    place(stopButton,geometry.stop)
  }
  async function cross() {
    await player.play('finish',wait => crossOver(app,stage,wait))
    crossed = true
    choose.hidden = false
    stopButton.hidden = true
    app.appeared()
  }
  draw()
  cross()
  return {
    layout() {
      draw()
      if (crossed) stage.arrive()
      else cross()
    },
    close:player.stop,
    back:() => app.go('place',{ step }),
    accepts:() => app.settled,
    tap(hit) {
      if (hit === 'stop') return app.back()
      app.set(startReplay(app.collection,app.state,id,app.begin))
      if (app.state.play) app.go('board')
    }
  }
}
