// 마무리 장면. 토끼가 집으로 돌아가고 창에 불이 켜진다. 다 했든 도중에 그만뒀든 같은 장면이며 몇 판을 했는지는 보이지 않는다.
// 장면이 끝나면 돌아가는 버튼이 나온다. 저절로 넘어가지 않아 여기서 화면을 덮고 끝내도 된다.
// given은 돌아갈 장소 { step }이다. 없으면 지도다. 들어올 때 진행 중인 판은 이미 비워져 있어 닫혔다 열리면 지도가 열린다.
import { homeIcon, houseArt, rabbitArt } from './art.js'
import { middleOf, screenLayout } from './layout.js'
import { landmarkIcon, placeOfStep } from './places.js'
import { createPlayer } from './player.js'
import { fieldArt, place } from './stage.js'

const HOP = 480
const HOPS = 3

export function mount(root,app,given) {
  root.innerHTML = `<svg class="scene" aria-hidden="true"></svg><div class="house">${houseArt()}</div><div class="walker">${rabbitArt()}</div>
    <div class="choose" hidden><button class="big-button" data-hit="stop" aria-label="${given ? `${placeOfStep(given.step).name}로 돌아가기` : '지도로 가기'}">${
      given ? landmarkIcon(given.step) : homeIcon()}</button></div>`
  const [scene,house,walker,choose] = ['.scene','.house','.walker','.choose'].map(name => root.querySelector(name))
  const player = createPlayer(kind => { root.dataset.busy = kind ?? '' })
  let geometry = null
  let rested = false

  // 집 앞까지 남은 걸음. 0이면 문 앞이다.
  const spot = left => {
    const { box } = geometry
    return `translate(${box.x + box.width * (0.24 - left * 0.09)}px,${box.y + box.height * (0.93 + left * 0.01)}px)`
  }
  const rest = () => {
    walker.style.transform = spot(0)
    walker.innerHTML = rabbitArt('glad')
    house.classList.add('lit')
  }
  function draw() {
    const { width, height } = app.view()
    geometry = screenLayout(app.view())
    place(scene,{ x:0, y:0, width, height })
    scene.setAttribute('viewBox',`0 0 ${width} ${height}`)
    scene.innerHTML = fieldArt({ width, height },middleOf(geometry.box)[1] + geometry.box.height * 0.38)
    place(house,geometry.box)
    place(choose,geometry.tray)
    walker.style.setProperty('--size',`${geometry.box.height * 0.5}px`)
    walker.getAnimations().forEach(animation => animation.cancel())
    walker.style.transform = spot(rested || app.calm ? 0 : HOPS)
  }
  async function show() {
    await player.play('finish',async wait => {
      if (!app.calm) {
        await wait(400)
        for (let left = HOPS - 1; left >= 0; left--) {
          const [from,to] = [spot(left + 1),spot(left)]
          walker.style.transform = to
          walker.animate([{ transform:from },{ transform:`${to} translate(0,-16%)`, easing:'ease-in' },{ transform:to }],{ duration:HOP, easing:'ease-out' })
          app.sound.play('hop')
          await wait(HOP + 60)
        }
      }
      rest()
      app.sound.play('cue')
      await wait(1100)
    })
    rested = true
    choose.hidden = false
    app.appeared()
  }
  draw()
  show()
  return {
    layout() {
      draw()
      if (!rested) show()
    },
    close:player.stop,
    back:() => given ? app.go('place',{ step:given.step }) : app.go('map'),
    accepts:() => app.settled,
    tap:() => app.back()
  }
}
