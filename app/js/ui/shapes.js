// 조각과 윤곽의 그림. 칸 하나를 100으로 보는 SVG 글자를 만든다. 색은 app.css의 변수를 쓴다.
import { BOARD_MAX } from '../core/config.js'
import { shapeCells } from '../core/grid.js'
import { span } from './layout.js'

export const UNIT = 100
const MARGIN = 12
const right = ([x,y]) => [-y,x]

// 칸 모음의 바깥선. 시계 방향으로 도는 꼭짓점 목록들이다. 이어진 칸 모음이면 하나다.
export function loopsOf(cells) {
  const has = (x,y) => cells.some(cell => cell[0] === x && cell[1] === y)
  const edges = cells.flatMap(([x,y]) => [
    !has(x,y - 1) && [[x,y],[x + 1,y]],
    !has(x + 1,y) && [[x + 1,y],[x + 1,y + 1]],
    !has(x,y + 1) && [[x + 1,y + 1],[x,y + 1]],
    !has(x - 1,y) && [[x,y + 1],[x,y]]
  ].filter(Boolean))
  const loops = []
  while (edges.length) {
    const loop = [edges.shift()]
    for (;;) {
      const next = edges.findIndex(([from]) => String(from) === String(loop.at(-1)[1]))
      if (next < 0) break
      loop.push(...edges.splice(next,1))
    }
    const way = ([a,b]) => [b[0] - a[0],b[1] - a[1]]
    // 곧게 이어지는 점은 뺀다.
    loops.push(loop.filter((edge,i) => String(way(edge)) !== String(way(loop.at(i - 1)))).map(([from]) => from))
  }
  return loops
}

// 바깥선을 inset만큼 안으로 들이고 모서리를 radius로 둥글린 경로.
export function outlinePath(cells,{ inset = 0, radius = 16, size = UNIT } = {}) {
  return loopsOf(cells).map(loop => {
    const points = loop.map((point,i) => {
      const before = loop.at(i - 1), after = loop[(i + 1) % loop.length]
      const into = [0,1].map(axis => Math.sign(point[axis] - before[axis]))
      const out = [0,1].map(axis => Math.sign(after[axis] - point[axis]))
      const at = [0,1].map(axis => point[axis] * size + (right(into)[axis] + right(out)[axis]) * inset)
      return { at, from:at.map((value,axis) => value - into[axis] * radius), to:at.map((value,axis) => value + out[axis] * radius) }
    })
    return `M${points.map(({ at, from, to }) => `${from}Q${at} ${to}`).join('L')}Z`
  }).join('')
}

let serial = 0
const sheet = (cells,body) => {
  const [w,h] = span(cells)
  return `<svg viewBox="${-MARGIN} ${-MARGIN} ${w * UNIT + MARGIN * 2} ${h * UNIT + MARGIN * 2}" aria-hidden="true">${body}</svg>`
}
// 그림의 폭과 높이가 칸의 몇 배인지. 바깥선이 잘리지 않게 둔 여백까지다.
export const sheetSpan = shape => span(shapeCells(shape,0)).map(count => count + MARGIN * 2 / UNIT)

// 나뭇결. 줄마다 살짝 휜 선 셋과 옹이 하나이며, 모양이 같으면 늘 같다.
function grain(w,h) {
  const lines = []
  for (let row = 0; row < h; row++) {
    const y = row * UNIT
    for (const [dy,bend] of [[24,5],[50,-7],[76,6]])
      lines.push(`M-5 ${y + dy}Q${w * 25} ${y + dy + bend} ${w * 50} ${y + dy}T${w * UNIT + 5} ${y + dy}`)
  }
  const knots = Array.from({ length:h },(_,row) => {
    const x = row % 2 ? 36 : w * UNIT - 40, y = row * UNIT + 50
    return `<ellipse cx="${x}" cy="${y - 1}" rx="13" ry="7.5"/><ellipse cx="${x}" cy="${y - 1}" rx="5.5" ry="3"/>`
  }).join('')
  return `<path d="${lines.join('')}"/>${knots}`
}

// 조각 하나의 속 그림. 돌리지 않은 방향이다. plain이면 나뭇결을 빼고 테두리만 굵게 그린다. 아주 작게 보일 때 쓴다.
function pieceBody(shape,kind,plain = false) {
  const cells = shapeCells(shape,0)
  const [w,h] = span(cells)
  const id = `piece-${++serial}`
  const body = outlinePath(cells,{ inset:3, radius:17 })
  if (plain) return `<path class="${kind}" d="${body}"/><path class="edge" d="${body}"/>`
  const detail = kind === 'wood'
    ? `<g class="grain">${grain(w,h)}</g>`
    : `<g class="speck">${cells.map(([x,y]) => {
        const [a,b] = [x * UNIT,y * UNIT]
        return `<path d="M${a + 18} ${b + 34}l16-9M${a + 62} ${b + 26}l20 7M${a + 26} ${b + 76}l19 5M${a + 68} ${b + 66}l13-11"/><circle cx="${a + 50}" cy="${b + 50}" r="4"/>`
      }).join('')}</g>`
  return `<clipPath id="${id}"><path d="${body}"/></clipPath>
    <path class="halo" d="${body}"/><path class="${kind}" d="${body}"/>
    <g clip-path="url(#${id})">${detail}<path class="shine" d="${outlinePath(cells,{ inset:10, radius:11 })}"/></g>
    <path class="edge" d="${body}"/>`
}

// 조각 하나의 그림. 화면이 돌린다. kind는 'wood'(움직일 수 있는 나무) | 'stone'(고정된 돌)이다.
export const pieceArt = (shape,kind = 'wood') => sheet(shapeCells(shape,0),pieceBody(shape,kind))

// 완성한 모양의 그림. board는 works.js의 boardOfWork가 만든 것이다. 폭과 높이가 네 칸인 네모(WORK_BOX)의 가운데에 그려
// 어디서나 같은 크기로 견줄 수 있다. plain은 pieceBody와 같다.
export const WORK_BOX = BOARD_MAX * UNIT
export function workArt({ cells, pieces, fixed },plain = false) {
  const [left,top] = span(cells).map(count => (BOARD_MAX - count) / 2)
  const draw = (list,kind) => list.map(({ shape, turn, at }) => {
    const [w,h] = span(shapeCells(shape,0))
    const [tw,th] = turn % 2 ? [h,w] : [w,h]
    const middle = [left + at[0] + tw / 2,top + at[1] + th / 2].map(value => value * UNIT)
    return `<g class="${kind}-piece" transform="translate(${middle}) rotate(${turn * 90}) translate(${-w * UNIT / 2} ${-h * UNIT / 2})">${pieceBody(shape,kind,plain)}</g>`
  }).join('')
  return draw(fixed,'stone') + draw(pieces,'wood')
}

// 견주기 단서의 빈 틀. 점선뿐이고 속은 비운다.
export const frameArt = (shape,turn) => {
  const cells = shapeCells(shape,turn)
  return sheet(cells,`<path class="frame-line" d="${outlinePath(cells,{ inset:5 })}"/>`)
}

// 칸선. 'solid' | 'faint' | 'dots' | 'none'
export function gridArt(cells,lines) {
  const has = (x,y) => cells.some(cell => cell[0] === x && cell[1] === y)
  if (lines === 'none') return ''
  if (lines === 'dots') {
    const corners = new Set(cells.flatMap(([x,y]) => [[x,y],[x + 1,y],[x,y + 1],[x + 1,y + 1]]).map(String))
    return [...corners].map(corner => {
      const [x,y] = corner.split(',')
      return `<circle class="grid-dot" cx="${x * UNIT}" cy="${y * UNIT}" r="6"/>`
    }).join('')
  }
  const inner = cells.flatMap(([x,y]) => [
    has(x + 1,y) && `M${(x + 1) * UNIT} ${y * UNIT + 9}v${UNIT - 18}`,
    has(x,y + 1) && `M${x * UNIT + 9} ${(y + 1) * UNIT}h${UNIT - 18}`
  ].filter(Boolean)).join('')
  return `<path class="grid-line ${lines}" d="${inner}"/>`
}

// 맞지 않는 칸의 빗금.
export function hatchArt(cells) {
  const id = `hatch-${++serial}`
  return cells.map(([x,y],i) => `<clipPath id="${id}-${i}"><rect x="${x * UNIT + 5}" y="${y * UNIT + 5}" width="90" height="90" rx="13"/></clipPath>
    <g clip-path="url(#${id}-${i})"><rect class="hatch-back" x="${x * UNIT}" y="${y * UNIT}" width="100" height="100"/>
    <path class="hatch-line" d="${[-60,-30,0,30,60,90].map(at => `M${x * UNIT + at} ${y * UNIT + 105}l110-110`).join('')}"/></g>
    <rect class="hatch-edge" x="${x * UNIT + 5}" y="${y * UNIT + 5}" width="90" height="90" rx="13"/>`).join('')
}
