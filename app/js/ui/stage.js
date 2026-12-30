// 풀밭과 강, 윤곽, 조각, 토끼를 그리는 무대. 판 화면과 완료 화면이 함께 써서 둘 사이에 그림이 바뀌지 않는다.
// 놀이 규칙은 모르며 넘겨받은 배치를 그 자리에 그리기만 한다.
import { centerOf, cellsAt, shapeCells } from '../core/grid.js'
import { bushArt, carrotArt, flowerArt, rabbitArt, tuftArt } from './art.js'
import { crossing, middleOf, span } from './layout.js'
import { gridArt, outlinePath, pieceArt, sheetSpan, UNIT } from './shapes.js'

export const place = (element,{ x, y, width, height }) =>
  Object.assign(element.style,{ left:`${x}px`, top:`${y}px`, width:`${width}px`, height:`${height}px` })

// 강과 풀밭. 강은 윤곽의 양 끝에 딱 맞고 위아래로는 휘어서 토끼가 기다릴 땅과 건너갈 땅이 생긴다.
// 강을 건너는 쪽을 u, 강이 흐르는 쪽을 v로 두고 그린 뒤 위에서 아래로 건너는 판이면 둘을 바꾼다.
function landscape({ scene, board, cell },down) {
  const flip = down ? (u,v) => [v,u] : (u,v) => [u,v]
  const [u0,v0] = flip(board.x,board.y)
  const [u1,v1] = flip(board.x + board.width,board.y + board.height)
  const end = down ? scene.width : scene.height
  const bend = cell * (down ? 1.25 : 0.95)
  const at = (u,v) => flip(u,v).map(value => Math.round(value * 10) / 10).join(' ')
  const curve = spots => spots.slice(1).map(([x,v],i) => {
    const [px,pv] = spots[i]
    const half = (pv + v) / 2
    return `C${at(px,half)} ${at(x,half)} ${at(x,v)}`
  }).join('')
  const lower = u => [[u,v1 + 3],[u - bend * 0.95,v1 + cell * 0.75],[u - bend,end + 10]]
  // 가까운 쪽 땅은 윤곽 바로 곁까지 내밀어 토끼가 물이 아니라 땅에서 기다리게 한다.
  const lip = u0 + bend * 0.95, edge = v0 - 6, round = cell * 0.3
  const near = `M${at(u0 + bend,-10)}C${at(u0 + bend,(v0 - cell) / 2)} ${at(lip,(v0 - cell) / 2)} ${at(lip,edge - round)}Q${at(lip,edge)} ${at(lip - round,edge)}` +
    `L${at(u0 + round * 0.4,edge)}Q${at(u0,edge)} ${at(u0,edge + round * 0.4)}L${at(u0,v1 + 3)}${curve(lower(u0))}`
  const farSpots = [...lower(u1).reverse(),[u1,v0 - 3],[u1 + bend * 0.95,v0 - cell * 0.75],[u1 + bend,-10]]
  const far = `${at(...farSpots[0])}${curve(farSpots)}`
  const wait = [u0 + cell * (down ? 0.92 : 0.36),v0 - cell * (down ? 0.6 : 0.14)]
  const goal = [u1 - cell * (down ? 0.14 : 0.2),v1 + cell * (down ? 1 : 0.95)]
  // 물결은 강 가운데 줄을 따라 몇 개만 둔다.
  const waves = [0.1,0.24,0.8,0.93].map((share,i) => {
    const v = end * share
    if (v > v0 - 14 && v < v1 + 14) return ''
    const shift = v < v0 ? bend * 0.9 : -bend * 0.9
    const [x,y] = flip((u0 + u1) / 2 + shift + (i % 2 ? 22 : -20),v)
    return `<path class="wave" d="M${x - 18} ${y}q9-7 18 0t18 0"/>`
  }).join('')
  // 풀과 꽃은 늘 땅인 곳에만 둔다.
  const half = (v0 + v1) / 2
  const grass = [[u0 - cell * 0.16,down ? v0 - cell * 1.5 : half],[u1 + cell * 0.18,down ? v1 + cell * 1.3 : half + cell * 0.2]]
  const flowers = [[u0 - cell * 0.15,v0 - cell * (down ? 0.95 : 0.2)],[u1 - cell * (down ? 0.55 : 0.5),v1 + cell * (down ? 1.55 : 1.25)]]
  return {
    wait:flip(...wait), goal:flip(...goal),
    art:`<rect class="meadow" width="${scene.width}" height="${scene.height}"/>
      <path class="sand" d="${near}M${far}"/><path class="river" d="${near}L${far}Z"/>${waves}${grass.map(point => tuftArt(...flip(...point))).join('')}${flowers.map(point => flowerArt(...flip(...point))).join('')}`
  }
}

// 넓은 풀밭. 판 수 고르기와 마무리의 배경이다. 강은 ground보다 위쪽을 지난다. 그 아래에 토끼와 집이 선다.
export function fieldArt({ width, height },ground = height * 0.8) {
  const y = ground - Math.min(width,height) * 0.42
  const band = (from,back) => back ? `L${width + 10} ${from - 14}C${width * 0.7} ${from + 22} ${width * 0.35} ${from - 30} -10 ${from}`
    : `M-10 ${from}C${width * 0.35} ${from - 30} ${width * 0.7} ${from + 22} ${width + 10} ${from - 14}`
  const deep = Math.min(width,height) * 0.13
  const wave = (x,at) => `<path class="wave" d="M${x - 18} ${at}q9-7 18 0t18 0"/>`
  return `<rect class="meadow" width="${width}" height="${height}"/><path class="river" d="${band(y - deep)}${band(y,true)}Z"/>
    <path class="sand" d="${band(y - deep)}${band(y)}"/>${wave(width * 0.2,y - deep * 0.62)}${wave(width * 0.72,y - deep * 0.4)}${
    bushArt(width * 0.9,ground - 4)}${tuftArt(width * 0.08,ground + 18)}${flowerArt(width * 0.88,ground + 26)}${tuftArt(width * 0.8,ground + 34)}`
}

// 장소의 연못. 위쪽 땅(shore까지)에 상징물이, 물 위에 만든 것들이 놓인다. empty는 비어 있는 자리이며 물결만 있다.
// 모두 비었으면(all) 토끼가 기다릴 작은 섬을 가운데에 둔다.
export function pondArt({ width, height, shore, foot, isle },empty,all) {
  const edge = (y,back) => back ? `L${width + 10} ${y}Q${width * 0.6} ${y - 9} -10 ${y + 4}` : `M-10 ${y}Q${width * 0.4} ${y + 9} ${width + 10} ${y - 3}`
  return `<rect class="meadow" width="${width}" height="${height}"/><path class="river" d="${edge(shore - 8)}${edge(foot,true)}Z"/>
    <path class="sand" d="${edge(shore - 8)}M${width + 10} ${foot}Q${width * 0.6} ${foot - 9} -10 ${foot + 4}"/>${empty.map(({ x, y, width:w, height:h },i) =>
      `<path class="wave" d="M${x + w * (i % 2 ? 0.55 : 0.4) - 18} ${y + h * (i % 3 ? 0.42 : 0.6)}q9-7 18 0t18 0"/>`).join('')}${all ? `<ellipse class="isle" cx="${width / 2}" cy="${isle}" rx="${Math.min(width * 0.36,230)}" ry="46"/>` : ''}${
    tuftArt(width * 0.3,shore - 22)}${flowerArt(width * 0.74,shore - 26)}${tuftArt(width * 0.9,shore - 34)}`
}

export function createStage(host,board,order) {
  host.insertAdjacentHTML('beforeend',`<svg class="scene" aria-hidden="true"></svg><div class="panel"></div>
    <svg class="outline" aria-hidden="true"></svg><div class="goal">${carrotArt()}</div><div class="rabbit-box">${rabbitArt()}</div><div class="pieces"></div>`)
  const find = name => host.querySelector(`:scope > .${name}`)
  const [scene,panel,outline,goal,rabbit,pieces] = ['scene','panel','outline','goal','rabbit-box','pieces'].map(find)
  const route = crossing(board.cells)
  let geometry = null
  let anchors = null

  const make = ({ shape },kind) => {
    const element = document.createElement('div')
    element.className = `piece ${kind}-piece`
    element.innerHTML = `<div class="spin">${pieceArt(shape,kind)}</div>`
    pieces.append(element)
    return { element, spin:element.firstChild, shape, degrees:0 }
  }
  const fixed = board.fixed.map(item => make(item,'stone'))
  const movers = board.pieces.map(item => make(item,'wood'))
  movers.forEach(({ element },piece) => { element.dataset.piece = piece })

  // 화면 위의 한 점. point는 격자 단위다.
  const spot = ([x,y]) => [geometry.origin[0] + x * geometry.cell,geometry.origin[1] + y * geometry.cell]
  // 놓인 조각을 감싸는 네모의 가운데(격자 단위).
  const seatMiddle = (shape,turn,at) => span(shapeCells(shape,turn)).map((count,axis) => at[axis] + count / 2)

  function pose(item,[x,y],scale,turn,ms) {
    // 지금 방향에서 가까운 쪽으로 돈다. 반 바퀴는 시계 방향이다.
    const gap = ((turn * 90 - item.degrees) % 360 + 360) % 360
    item.degrees += gap > 180 ? gap - 360 : gap
    item.element.style.setProperty('--ms',`${ms}ms`)
    item.element.style.transform = `translate(${x}px,${y}px) scale(${scale})`
    item.spin.style.transform = `rotate(${item.degrees}deg)`
  }
  const size = ({ element, shape }) => {
    const [w,h] = sheetSpan(shape).map(count => count * geometry.cell)
    Object.assign(element.style,{ width:`${w}px`, height:`${h}px`, margin:`${-h / 2}px 0 0 ${-w / 2}px` })
  }
  const standAt = (element,[x,y]) => { element.style.transform = `translate(${x}px,${y}px)` }
  // 칸에 섰을 때 발끝이 닿는 곳.
  const footing = cell => spot([cell[0] + 0.5,cell[1] + 0.8])
  // 당근 곁에 선다.
  const arrival = () => [anchors.goal[0] - geometry.cell * (route.down ? 0.46 : 0.3),anchors.goal[1] + geometry.cell * 0.04]

  const stage = {
    get geometry() { return geometry },
    spot,
    // 조각의 자리에 든 칸들의 가운데(화면 좌표).
    centerOf:cells => spot(centerOf(cells)),
    layout(next) {
      geometry = next
      const { scene:view, cell } = next
      scene.setAttribute('viewBox',`0 0 ${view.width} ${view.height}`)
      place(scene,view)
      const land = landscape(next,route.down)
      anchors = land
      scene.innerHTML = land.art
      place(panel,next.panel)
      panel.classList.toggle('wide',next.wide)
      place(outline,next.board)
      outline.setAttribute('viewBox',`0 0 ${next.board.width / cell * UNIT} ${next.board.height / cell * UNIT}`)
      const line = outlinePath(board.cells,{ inset:3, radius:18 })
      outline.innerHTML = `<path class="gap" d="${line}"/>${gridArt(board.cells,board.lines)}<path class="gap-under" d="${line}"/><path class="gap-line" d="${line}"/>`
      rabbit.style.setProperty('--size',`${cell * 1.02}px`)
      goal.style.setProperty('--size',`${cell * 0.78}px`)
      standAt(goal,land.goal)
      rabbit.getAnimations().forEach(animation => animation.cancel())
      standAt(rabbit,land.wait)
      ;[...fixed,...movers].forEach(size)
      board.fixed.forEach(({ shape, turn, at },i) => pose(fixed[i],spot(seatMiddle(shape,turn,at)),1,turn,0))
    },
    // 조각 하나를 그린다. at이 있으면 판 위, 없으면 조각함의 제자리다. raised면 떠오른 모습이다.
    show(piece,{ turn, at },{ raised = false, ms = 0 } = {}) {
      const item = movers[piece]
      item.element.classList.toggle('raised',raised)
      item.element.classList.toggle('placed',Boolean(at))
      item.element.classList.remove('dragging')
      if (at) return pose(item,spot(seatMiddle(item.shape,turn,at)),1,turn,ms)
      const [x,y] = middleOf(geometry.slots[piece])
      pose(item,[x,y - (raised ? 5 : 0)],geometry.trayCell / geometry.cell * (raised ? 1.04 : 1),turn,ms)
    },
    // 끄는 동안의 조각. corner는 판 크기로 그린 조각의 왼쪽 위(화면 좌표)다.
    float(piece,corner,turn) {
      const item = movers[piece]
      const half = span(shapeCells(item.shape,turn)).map(count => count * geometry.cell / 2)
      item.element.classList.add('raised','dragging')
      pose(item,[corner[0] + half[0],corner[1] + half[1]],1,turn,0)
    },
    hide:piece => { movers[piece].element.hidden = true },
    // 지금 보이는 조각의 네모 { from, size }(화면 좌표)와 칸 수 span.
    pieceBox(piece,{ turn, at }) {
      const count = span(shapeCells(movers[piece].shape,turn))
      const cell = at ? geometry.cell : geometry.trayCell
      const size = count.map(value => value * cell)
      const center = at ? spot(seatMiddle(movers[piece].shape,turn,at)) : middleOf(geometry.slots[piece])
      return { from:center.map((value,axis) => value - size[axis] / 2), size, span:count }
    },
    front(piece) {
      movers.forEach(({ element },i) => element.classList.toggle('front',i === piece))
    },
    point:(piece,on) => movers[piece].element.classList.toggle('pointed',on),
    unpoint:() => movers.forEach(({ element }) => element.classList.remove('pointed')),
    // 놓인 조각이 차지한 칸.
    cellsOf:(piece,{ turn, at }) => cellsAt(movers[piece].shape,turn,at),
    // 토끼가 디딜 곳을 차례로. 마지막은 강 건너편이다.
    stops:() => [...route.steps.map(footing),arrival()],
    arrive() {
      rabbit.innerHTML = rabbitArt('glad')
      standAt(rabbit,arrival())
    },
    // 한 번 뛴다. 멈춘 재생을 남기지 않도록 끝난 자리를 먼저 적어 둔다.
    hop(from,to,ms) {
      standAt(rabbit,to)
      const top = [(from[0] + to[0]) / 2,Math.min(from[1],to[1]) - geometry.cell * 0.34]
      rabbit.animate([from,top,to].map(([x,y],i) => ({ transform:`translate(${x}px,${y}px)`, easing:i ? 'ease-in' : 'ease-out' })),{ duration:ms })
    },
    waitSpot:() => anchors.wait
  }
  return stage
}
