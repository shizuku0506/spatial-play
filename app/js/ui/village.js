// 마을 그림. 지도와, 완성한 모양이 지도로 옮겨 가는 장면이 함께 써서 두 곳의 자리가 같다.
// 장소는 연못 하나와 상징물이다. 만든 것이 연못 위에 자리마다 작게 놓인다.
import { openSteps } from '../core/progress.js'
import { bushArt, flowerArt, tuftArt } from './art.js'
import { mapLayout, middleOf, PLACE_RATIO, tile } from './layout.js'
import { placeOfStep } from './places.js'
import { workArt, WORK_BOX } from './shapes.js'
import { place } from './stage.js'
import { boardOfWork, seatsOf } from './works.js'

// 장소 하나를 그리는 넓이. 폭과 높이의 비는 자리와 같다.
const WIDE = 240
const TALL = WIDE / PLACE_RATIO
const PONDS = [
  'M34 90q34-12 88-9t88 9q24 8 24 52t-24 50q-40 5-92 4t-86-6q-26-8-26-50t28-50z',
  'M30 92q40-12 92-11t88 7q24 6 24 54t-26 50q-38 5-90 4t-84-6q-28-6-28-48t24-50z'
]
const seatRects = count => tile({ x:18, y:91, width:204, height:101 },count,{ gap:3, max:66 })

export function createVillage(host,app) {
  host.insertAdjacentHTML('beforeend',`<div class="village"><svg class="land" aria-hidden="true"></svg></div>`)
  const element = host.lastElementChild
  const land = element.firstElementChild
  const steps = app.collection.steps.map(({ step }) => step)
  const open = openSteps(app.collection,app.state.progress)
  const seats = new Map(steps.map(step => [step,seatsOf(app.collection,app.state.progress,step)]))
  let geometry = null

  element.insertAdjacentHTML('beforeend',steps.map((step,i) => {
    const { name, art } = placeOfStep(step)
    const mine = seats.get(step), made = mine.filter(({ work }) => work).length
    const rects = seatRects(mine.length)
    const picture = `<svg viewBox="0 0 ${WIDE} ${TALL}" aria-hidden="true" focusable="false"><path class="pond" d="${PONDS[i % PONDS.length]}"/>
      <g class="landmark" transform="translate(120 88)">${art}</g>${mine.map(({ id, work },seat) => {
        const { x, y, width } = rects[seat]
        return work ? `<svg class="mini" data-work="${id}" x="${x}" y="${y}" width="${width}" height="${width}" viewBox="0 0 ${WORK_BOX} ${WORK_BOX}">${workArt(boardOfWork(work),true)}</svg>` : ''
      }).join('')}</svg>`
    return open.includes(step)
      ? `<button class="place" data-hit="place" data-step="${step}" aria-label="${name}, 만든 것 ${made}개">${picture}</button>`
      : `<div class="place not-yet" data-step="${step}" role="img" aria-label="나중에 갈 곳">${picture}</div>`
  }).join(''))
  const placeOf = step => element.querySelector(`.place[data-step="${step}"]`)

  return {
    element,
    layout() {
      geometry = mapLayout(app.view(),steps.length)
      const { width, height, places, door, wide, feet } = geometry
      steps.forEach((step,i) => place(placeOf(step),places[i]))
      land.setAttribute('viewBox',`0 0 ${width} ${height}`)
      // 시작 대상에서 장소를 차례로 잇는 길. 장소의 가운데를 지나며 휘어진다.
      // 세로 화면에서는 왼쪽에 선 토끼의 발밑에서, 가로 화면에서는 버튼 뒤에서 시작한다.
      const centers = places.map(middleOf)
      const stops = [wide ? middleOf(door) : [feet,door.y + door.height * 0.6],...centers]
      const line = stops.map(([x,y],i) => {
        if (!i) return `M${x} ${y}`
        const [px,py] = stops[i - 1]
        return Math.abs(x - px) > Math.abs(y - py) ? `Q${(px + x) / 2} ${(py + y) / 2 + 26} ${x} ${y}` : `Q${(px + x) / 2 + 30} ${(py + y) / 2} ${x} ${y}`
      }).join('')
      // 풀과 꽃은 늘 비는 곳에만 둔다. 덜 찬 맨 윗줄의 양옆과 시작 대상의 구석이다.
      const top = Math.min(...places.map(({ y }) => y))
      const row = places.filter(({ y }) => y === top)
      const from = Math.min(...row.map(({ x }) => x)), to = Math.max(...row.map(({ x, width:w }) => x + w))
      const low = top + row[0].height
      const spare = from - Math.min(...places.map(({ x }) => x)) > 60
        ? [[from - 42,low - 66,'bush'],[from - 24,low - 30,'flower'],[to + 34,low - 44,'tuft'],[to + 56,low - 84,'flower']] : []
      const foot = [[door.x + 8,door.y + door.height - 4,'tuft'],[door.x + door.width - 8,door.y + door.height - 8,'flower'],[door.x + door.width - 10,door.y + 14,'tuft']]
      land.innerHTML = `<rect class="meadow" width="${width}" height="${height}"/><path class="road" d="${line}"/>${
        [...spare,...foot].map(([x,y,kind]) => ({ bush:bushArt, tuft:tuftArt, flower:flowerArt })[kind](x,y)).join('')}`
      return geometry
    },
    placeOf,
    mini:id => element.querySelector(`.mini[data-work="${id}"]`),
    // 작품의 자리(화면 좌표). 옮겨 가는 모양이 내려앉을 곳이다.
    seat(step,id) {
      const box = geometry.places[steps.indexOf(step)]
      const scale = box.width / WIDE
      const list = seats.get(step)
      const { x, y, width } = seatRects(list.length)[list.findIndex(item => item.id === id)]
      return { x:box.x + x * scale, y:box.y + y * scale, width:width * scale, height:width * scale }
    }
  }
}
