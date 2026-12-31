// 판 화면의 배치 계산. 화면 크기와 판 모양만 받는 순수 함수이며 단위는 CSS px이다.
// 판이 놓이는 네모(box)와 조각함(panel)의 자리는 화면 크기로만 정한다. 판마다 자리가 달라지지 않게 하기 위해서다.
import { shapeCells } from '../core/grid.js'
import { BOARD_MAX } from '../core/config.js'

// 좌우와 아래에 비워 두는 폭, 놀이 누름 대상의 한 변(화면과 조작).
export const EDGE = 24
export const TOUCH = 72
const GAP = 8
const CELL_MAX = 150
// 판과 조각함이 남은 높이를 나누는 비율. 주소창이 보이는 폰에서 칸 72px과 네 칸 막대를 함께 넣는 값이다.
const BOX_SHARE = 0.555
// 판의 칸이 누름 대상보다 작아지지 않게 판이 더 가져갈 때도 조각함에 남길 높이. 막대 하나와 그 아래 돌리기 표시가 들어가는 높이다.
const TRAY_MIN = TOUCH * 2 + GAP + 12
// 버튼 줄 아래에 적어도 이만큼은 있는 것으로 보고 자리를 잡는다. 이보다 낮은 화면에서는 아래가 잘리지만 멈추지 않는다.
const ROOM_MIN = 96
// 조각함의 조각은 판의 칸보다 이만큼까지만 크게 그린다.
const TRAY_SHARE = 0.7
// 조각과 누름 대상의 테두리 사이.
const PAD = 7

const rect = (x,y,width,height) => ({ x, y, width, height })
export const middleOf = ({ x, y, width, height }) => [x + width / 2,y + height / 2]
export const span = cells => [0,1].map(axis => Math.max(...cells.map(cell => cell[axis])) - Math.min(...cells.map(cell => cell[axis])) + 1)

// 모든 화면이 함께 쓰는 틀. 누름 대상을 둘 수 있는 left, right, bottom 안쪽과, 위의 버튼 줄 아래에서 시작하는 start다.
function frameOf({ width, height, safe }) {
  const left = Math.max(EDGE,safe.left)
  const right = width - Math.max(EDGE,safe.right)
  const top = safe.top + 10
  const big = Math.min(width,height) >= 600
  const hintSize = big ? 88 : 76
  const stopSize = big ? 64 : 56
  return {
    wide:width > height, left, right, top, bottom:Math.max(height - safe.bottom - EDGE,top + hintSize + GAP + ROOM_MIN), big, hintSize, stopSize, start:top + hintSize + GAP,
    stop:rect(left,top + (hintSize - stopSize) / 2,stopSize,stopSize), hint:rect(right - hintSize,top,hintSize,hintSize)
  }
}

// 화면 { width, height, safe:{ top, right, bottom, left } }의 큰 자리.
//   wide     가로 화면. 판이 왼쪽, 조각함이 오른쪽이다
//   cell     판의 한 칸
//   box      폭과 높이가 네 칸인 판의 자리. 작은 판은 그 가운데에 둔다
//   scene    풀밭과 강을 그리는 곳
//   panel    조각함의 바닥. 화면 끝까지 닿는다
//   tray     조각함에서 누름 대상을 둘 수 있는 곳
//   turn     돌리기 표시의 한 변
//   stop, hint, lots   그만하기, 힌트, 남은 판 수 그림
export function screenLayout({ width, height, safe }) {
  const { wide, left, right, top, bottom, big, hintSize, stopSize, start, stop, hint } = frameOf({ width, height, safe })
  const room = bottom - start
  const cell = Math.floor(Math.min(CELL_MAX,wide
    ? Math.min(room / BOARD_MAX,(right - left) * 0.46 / BOARD_MAX)
    : Math.min((right - left) / BOARD_MAX,Math.max(room * BOX_SHARE / BOARD_MAX,Math.min(TOUCH,(room - 20 - TRAY_MIN) / BOARD_MAX)))))
  const side = cell * BOARD_MAX
  const panel = wide
    ? rect(Math.max(Math.round(width / 2),left + side + EDGE),0,0,height)
    : rect(0,start + side + 10,width,0)
  panel.width = width - panel.x
  panel.height = height - panel.y
  const box = wide
    ? rect(Math.round(left + (panel.x - left - side) / 2),Math.round(start + (room - side) / 2),side,side)
    : rect(Math.round((width - side) / 2),start,side,side)
  const tray = wide
    ? rect(panel.x + 16,start,right - panel.x - 16,room)
    : rect(left,panel.y + 10,right - left,bottom - panel.y - 10)
  return {
    width, height, wide, cell, box, panel, tray, stop, turn:big ? 96 : TOUCH,
    scene:wide ? rect(0,0,panel.x + 20,height) : rect(0,0,width,panel.y + 24),
    hint,
    lots:rect(left + stopSize + GAP,top,(wide ? panel.x : right - hintSize) - left - stopSize - GAP * 2,hintSize)
  }
}

// 조각함에 둘 것. 조각마다 차지할 칸 수 [폭, 높이]와, 빈 틀이 나올 수 있으면 그 칸 수다.
// 돌리기가 있으면 어느 방향이든 들어가게 긴 쪽으로 네모를 잡는다. 빈 틀은 쓰지 않는 조각이 섞인 판에서만 나온다.
export function trayNeeds(board,order) {
  const spinning = board.rotate !== 'none'
  const items = order.map(piece => {
    const size = span(shapeCells(board.pieces[piece].shape,board.pieces[piece].turn))
    return spinning ? [Math.max(...size),Math.max(...size)] : size
  })
  const area = list => list.reduce((sum,{ shape }) => sum + shapeCells(shape,0).length,0)
  const spare = area(board.pieces) + area(board.fixed) > board.cells.length
  return { items, spinning, frame:spare ? span(board.cells) : null }
}

// 조각함 안의 자리를 정한다. 조각을 한 줄이나 두 줄로 놓고 빈 틀을 왼쪽이나 위에 두는 방법 가운데 조각을 가장 크게 그리는 것이다.
//   cell    조각함 조각의 한 칸
//   slots   조각마다 누름 대상 { x, y, width, height, turn }. turn은 그 조각을 들었을 때 돌리기 표시의 자리(없으면 null)다
//   frame   빈 틀의 자리. 나올 일이 없으면 null
// 돌리기 표시는 늘 든 조각의 바로 아래다. 손가락이 조각과 판을 가리지 않는다.
// 주소창까지 보이는 가로 폰처럼 낮은 화면에서는 72px 둘이 위아래로 들어가지 않는다. 그때만 사이와 누름 대상을 조금씩 줄여 들어가는 가장 큰 값을 쓴다.
export function trayLayout(area,needs,cellMax,turn = TOUCH) {
  for (let least = TOUCH; least > 0; least -= 4) {
    const found = fitTray(area,needs,cellMax,Math.min(turn,least < TOUCH ? least : turn),least)
    if (found) return found
  }
  return null
}
function fitTray(area,{ items, spinning, frame },cellMax,turn,least) {
  const half = Math.ceil(items.length / 2)
  const splits = items.length > 1 ? [[items],[items.slice(0,half),items.slice(half)]] : [[items]]
  const under = spinning ? GAP + turn : 0
  const sum = (list,gap) => list.reduce((total,value) => total + value,0) + gap * (list.length - 1)
  for (let cell = Math.floor(cellMax); cell > 0; cell--) {
    const hit = count => Math.max(least,count * cell + PAD * 2)
    for (const rows of splits) for (const side of frame ? ['left','top'] : [null]) {
      const heights = rows.map(row => Math.max(...row.map(([,h]) => hit(h))) + under)
      const widths = rows.map(row => sum(row.map(([w]) => hit(w)),GAP))
      const [fw,fh] = frame ? frame.map(count => count * cell + PAD * 2) : [0,0]
      const inner = [Math.max(...widths),sum(heights,GAP)]
      const width = side === 'left' ? inner[0] + GAP + fw : Math.max(inner[0],fw)
      const height = side === 'top' ? inner[1] + GAP + fh : Math.max(inner[1],fh)
      if (width > area.width || height > area.height) continue
      // 빈 틀은 가끔만 보이므로 조각들을 가운데에 두고, 자리가 모자랄 때만 빈 틀의 자리만큼 비켜 놓는다.
      const middle = [0,1].map(axis => [area.x,area.y][axis] + ([area.width,area.height][axis] - inner[axis]) / 2)
      const body = rect(
        side === 'left' ? Math.max(middle[0],area.x + fw + GAP) : middle[0],
        side === 'top' ? Math.max(middle[1],area.y + fh + GAP) : middle[1],...inner)
      const slots = []
      let down = body.y
      rows.forEach((row,r) => {
        let along = body.x + (body.width - widths[r]) / 2
        for (const [w,h] of row) {
          const slot = rect(along,down + (heights[r] - under - hit(h)) / 2,hit(w),hit(h))
          slots.push({ ...slot, turn:spinning ? rect(along + (slot.width - turn) / 2,down + heights[r] - turn,turn,turn) : null })
          along += slot.width + GAP
        }
        down += heights[r] + GAP
      })
      return { cell, slots, frame:side === 'left' ? rect(body.x - GAP - fw,body.y + (body.height - fh) / 2,fw,fh)
        : side === 'top' ? rect(body.x + (body.width - fw) / 2,body.y - GAP - fh,fw,fh) : null }
    }
  }
  return null
}

// 판 하나의 배치. origin은 격자 [0, 0]의 왼쪽 위다. order는 조각함 순서이며 slots는 조각의 차례로 다시 적는다.
export function playLayout(view,board,order) {
  const screen = screenLayout(view)
  const [w,h] = span(board.cells)
  const { cell, box } = screen
  const origin = [box.x + (BOARD_MAX - w) * cell / 2,box.y + (BOARD_MAX - h) * cell / 2]
  const tray = trayLayout(screen.tray,trayNeeds(board,order),cell * TRAY_SHARE,screen.turn)
  const slots = []
  order.forEach((piece,seat) => { slots[piece] = tray.slots[seat] })
  return { ...screen, origin, board:rect(...origin,w * cell,h * cell), trayCell:tray.cell, slots, frame:tray.frame }
}

// 토끼가 건너는 길. 폭이 높이보다 작은 판은 위에서 아래로, 나머지는 왼쪽에서 오른쪽으로 건넌다.
//   down   위에서 아래로 건너는지
//   steps  차례로 디딜 칸. 이웃한 칸으로만 이어지는 가장 짧은 길이다
export function crossing(cells) {
  const [w,h] = span(cells)
  const down = h > w
  const axis = down ? 1 : 0
  const ends = [Math.min,Math.max].map(pick => pick(...cells.map(cell => cell[axis])))
  const seen = new Set()
  let paths = cells.filter(cell => cell[axis] === ends[0]).map(cell => [cell])
  while (paths.length) {
    const arrived = paths.find(path => path.at(-1)[axis] === ends[1])
    if (arrived) return { down, steps:arrived }
    paths = paths.flatMap(path => {
      const [x,y] = path.at(-1)
      return cells.filter(cell => Math.abs(cell[0] - x) + Math.abs(cell[1] - y) === 1 && !seen.has(String(cell)))
        .map(cell => { seen.add(String(cell)); return [...path,cell] })
    })
  }
  return { down, steps:[] }
}

// 넓이 안에 count개를 가장 크게 늘어놓는다. 덜 찬 마지막 줄은 가운데에 둔다. ratio는 폭을 높이로 나눈 값이다.
export function tile(area,count,{ gap = GAP, ratio = 1, max = Infinity } = {}) {
  let best = { width:0 }
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols)
    const width = Math.min(max,(area.width - gap * (cols - 1)) / cols,(area.height - gap * (rows - 1)) / rows * ratio)
    if (width > best.width) best = { cols, rows, width }
  }
  const { cols, rows, width } = best
  const height = width / ratio
  const from = (start,room,size,number) => start + (room - size * number - gap * (number - 1)) / 2
  return Array.from({ length:count },(_,i) => {
    const row = Math.floor(i / cols)
    const x = from(area.x,area.width,width,Math.min(cols,count - row * cols)) + i % cols * (width + gap)
    return { ...rect(x,from(area.y,area.height,height,rows) + row * (height + gap),width,height), row }
  })
}

// 지도. 시작 대상은 판 화면의 조각함처럼 아래(가로 화면은 오른쪽)에 있고, 장소는 거기서 가까운 쪽부터 길을 따라 이어진다.
//   places   걸음 차례의 장소
//   door     시작 대상의 자리. 완료 뒤에는 하나 더와 그만이 여기에 놓인다
//   rabbit, feet  시작 대상에 선 토끼의 높이와 발의 가로 자리
//   stop     완료 화면의 그만하기. 지도에서는 비어 있다
//   corner   보호자 화면으로 들어갈 자리. 오른쪽 위이며 아무것도 겹치지 않는다
export const PLACE_RATIO = 1.2
export function mapLayout(view,count) {
  const { wide, left, right, bottom, start, stop, hint } = frameOf(view)
  const share = (room,most) => Math.min(most,Math.max(150,room * 0.3))
  const side = wide ? share(right - left,320) : share(bottom - start,300)
  const door = wide ? rect(right - side,start,side,bottom - start) : rect(left,bottom - side,right - left,side)
  const area = wide ? rect(left,start,door.x - GAP * 2 - left,bottom - start) : rect(left,start,right - left,door.y - GAP * 2 - start)
  const places = tile(area,count,{ gap:GAP + 4, ratio:PLACE_RATIO, max:340 }).map(({ x, y, width, height, row }) => rect(
    (row % 2 === 0) === wide ? area.x * 2 + area.width - x - width : x,area.y * 2 + area.height - y - height,width,height))
  // 시작 대상은 토끼와 버튼(폭 128)을 나란히, 가로 화면에서는 위아래로 놓은 것이다. 토끼 그림의 폭은 높이의 0.77배다.
  const rabbit = Math.min(230,wide ? door.height - 130 : door.height)
  const feet = door.x + door.width / 2 - (wide ? 0 : (128 + 18) / 2)
  return { width:view.width, height:view.height, wide, places, door, rabbit, feet, stop, corner:hint, lots:screenLayout(view).lots }
}

// 장소 안. 원판마다 자리 하나다. 자리가 많으면 쪽을 나누지 않고 조금씩 작게 그려 한 화면에 둔다.
export function placeLayout(view,count) {
  const { left, right, bottom, start, stop, hint } = frameOf(view)
  const width = hint.width * 1.5
  return {
    width:view.width, height:view.height, stop, shore:start - GAP / 2, foot:bottom + EDGE / 2,
    // 빈 장소에서 토끼가 서는 섬의 가운데 높이
    isle:Math.min((start + bottom) / 2 + 100,bottom - 50),
    sign:rect((view.width - width) / 2,hint.y,width,hint.height),
    seats:tile(rect(left,start + GAP,right - left,bottom - start - GAP),count,{ gap:GAP + 4, max:260 })
  }
}
