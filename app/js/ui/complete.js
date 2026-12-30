// 완료 화면. 토끼가 아이가 채운 모양 위를 건너고, 그 모양이 지도의 제자리로 옮겨 간 뒤, 남은 판이 있으면 하나 더 할지 그만할지 고른다.
// 맛보기는 결과를 남기지 않으므로 지도로 옮겨 가지 않고, 다시 하기는 장소로 돌아가 그 자리에 내려앉는다.
// 결과는 완성한 입력에서 이미 반영됐다. 다시 열면 이 장면이 다시 나올 뿐 더 세지 않는다.
import { afterComplete, boardOfPlay, more } from '../core/progress.js'
import { homeIcon, lotsArt, moreIcon } from './art.js'
import { crossOver } from './cross.js'
import { leavePlay } from './flow.js'
import { playLayout } from './layout.js'
import { createPlayer } from './player.js'
import { workArt, WORK_BOX } from './shapes.js'
import { createStage, place } from './stage.js'
import { createVillage } from './village.js'
import { boardOfWork, stepOfId } from './works.js'

// 건넌 뒤 완성한 모습을 보는 시간과, 지도로 옮겨 가는 시간, 내려앉은 자리를 보는 시간(ms).
const LOOK = 1000
const FLY = 1100
const LANDED = 1100
const LANDED_CALM = 2200

export function mount(root,app) {
  const { play, today, progress } = app.state
  const { board, entry } = boardOfPlay(app.collection,play)
  const stage = createStage(root,board,entry.tray)
  const next = afterComplete(app.collection,app.state)
  const step = stepOfId(play.id)
  const carries = play.cause === 'main' || play.cause === 'review'
  let village = null
  let flying = null
  if (carries) {
    village = createVillage(root,app)
    village.element.inert = true
    village.element.hidden = true
    root.insertAdjacentHTML('beforeend',`<svg class="flying" viewBox="0 0 ${WORK_BOX} ${WORK_BOX}" aria-hidden="true" hidden>${workArt(boardOfWork(progress.works[play.id]))}</svg>`)
    flying = root.lastElementChild
  }
  root.insertAdjacentHTML('beforeend',`<div class="choose" hidden>
      <button class="big-button more" data-hit="more" aria-label="하나 더 하기">${moreIcon()}</button>
      <button class="big-button" data-hit="stop" aria-label="그만하기">${homeIcon()}</button></div>
    <div class="top-lots">${lotsArt(today)}</div>
    <button class="stop" data-hit="stop" aria-label="그만하기">${homeIcon()}</button>`)
  const [choose,lots,stopButton] = ['.choose','.top-lots','.stop'].map(name => root.querySelector(`:scope > ${name}`))
  const player = createPlayer(kind => { root.dataset.busy = kind ?? '' })
  let geometry = null
  // 'cross'(건넘) | 'carry'(지도로 옮겨 감) | 'done'
  let phase = 'cross'

  function draw() {
    geometry = playLayout(app.view(),board,entry.tray)
    stage.layout(geometry)
    play.game.pieces.forEach((item,piece) => { stage.show(piece,item); if (!item.at) stage.hide(piece) })
    place(choose,village ? village.layout().door : geometry.tray)
    place(lots,geometry.lots)
    place(stopButton,geometry.stop)
  }
  const land = () => {
    flying.toggleAttribute('hidden',true)
    village.mini(play.id).style.visibility = ''
    village.placeOf(step).classList.add('landed')
  }
  // 판의 네 칸 네모가 지도의 자리로 줄어든다. 두 곳 모두 모양을 네 칸 네모의 가운데에 그려 크기와 자리가 이어진다.
  async function carry(wait) {
    phase = 'carry'
    village.element.hidden = false
    if (app.calm) {
      land()
      return wait(LANDED_CALM)
    }
    village.mini(play.id).style.visibility = 'hidden'
    flying.toggleAttribute('hidden',false)
    place(flying,geometry.box)
    const seat = village.seat(step,play.id)
    const { box } = geometry
    flying.getAnimations().forEach(animation => animation.cancel())
    await wait(450)
    flying.animate([{ transform:'none' },{ transform:`translate(${seat.x - box.x}px,${seat.y - box.y}px) scale(${seat.width / box.width})` }],
      { duration:FLY, easing:'cubic-bezier(.45,.05,.3,1)', fill:'forwards' })
    await wait(FLY)
    land()
    app.sound.play('place')
    await wait(LANDED)
  }
  async function show() {
    await player.play('finish',async wait => {
      if (phase === 'cross') {
        await crossOver(app,stage,wait)
        if (!app.calm) await wait(LOOK)
      }
      if (carries) await carry(wait)
    })
    phase = 'done'
    if (next !== 'choose') return leavePlay(app)
    choose.hidden = false
    stopButton.hidden = true
    app.appeared()
  }

  draw()
  show()
  return {
    layout() {
      draw()
      if (phase === 'done') stage.arrive()
      else show()
    },
    close:player.stop,
    // 완료 뒤의 그만은 묻지 않고, 그만둔 횟수에도 들지 않는다.
    back:() => leavePlay(app),
    accepts:(hit,element) => choose.contains(element) ? app.settled : hit === 'stop',
    tap(hit) {
      if (hit === 'stop') return app.back()
      app.set(more(app.collection,app.state,app.begin))
      app.go('board')
    }
  }
}
