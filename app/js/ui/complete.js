// 완료 화면. 토끼가 아이가 채운 모양 위를 건넌 뒤, 남은 판이 있으면 하나 더 할지 그만할지 고른다.
// 결과는 완성한 입력에서 이미 반영됐다. 다시 열면 이 장면이 다시 나올 뿐 더 세지 않는다.
// 모양이 지도로 옮겨 가는 장면은 M01-1h가 건넌 뒤(after)에 넣는다.
import { afterComplete, boardOfPlay, more, stop } from '../core/progress.js'
import { homeIcon, lotsArt, moreIcon } from './art.js'
import { playLayout } from './layout.js'
import { createPlayer } from './player.js'
import { createStage, place } from './stage.js'

const HOP = 460
// 건넌 뒤 완성한 모습을 보는 시간. 동작 줄이기에서는 건너지 않으므로 조금 더 둔다.
const LOOK = 1500
const LOOK_CALM = 2400

export function mount(root,app) {
  const { play, today } = app.state
  const { board, entry } = boardOfPlay(app.collection,play)
  const stage = createStage(root,board,entry.tray)
  root.insertAdjacentHTML('beforeend',`<div class="choose" hidden>
      <button class="big-button more" data-hit="more" aria-label="하나 더 하기">${moreIcon()}</button>
      <button class="big-button" data-hit="stop" aria-label="그만하기">${homeIcon()}</button></div>
    <div class="top-lots">${lotsArt(today)}</div>
    <button class="stop" data-hit="stop" aria-label="그만하기">${homeIcon()}</button>`)
  const [choose,lots,stopButton] = ['.choose','.top-lots','.stop'].map(name => root.querySelector(name))
  const player = createPlayer(kind => { root.dataset.busy = kind ?? '' })
  const next = afterComplete(app.collection,app.state)
  let crossed = false

  function draw() {
    const geometry = playLayout(app.view(),board,entry.tray)
    stage.layout(geometry)
    play.game.pieces.forEach((item,piece) => { stage.show(piece,item); if (!item.at) stage.hide(piece) })
    place(choose,geometry.tray)
    place(lots,geometry.lots)
    place(stopButton,geometry.stop)
  }
  const leave = () => {
    app.set(stop(app.collection,app.state))
    app.go(next === 'place' ? 'map' : 'wrap')
  }
  const after = () => {
    crossed = true
    if (next !== 'choose') return leave()
    choose.hidden = false
    stopButton.hidden = true
  }
  async function cross() {
    await player.play('finish',async wait => {
      app.sound.play('done')
      if (app.calm) {
        stage.arrive()
        return wait(LOOK_CALM)
      }
      await wait(500)
      let from = stage.waitSpot()
      for (const to of stage.stops()) {
        stage.hop(from,to,HOP)
        app.sound.play('hop')
        await wait(HOP + 70)
        from = to
      }
      stage.arrive()
      await wait(LOOK)
    })
    after()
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
    // 완료 뒤의 그만은 묻지 않고, 그만둔 횟수에도 들지 않는다.
    back:leave,
    accepts:hit => hit === 'stop' || crossed,
    tap(hit) {
      if (hit === 'stop') return app.back()
      app.set(more(app.collection,app.state,app.begin))
      app.go('board')
    }
  }
}
