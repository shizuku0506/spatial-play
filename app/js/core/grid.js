// 격자 계산. 칸은 [x, y]이고 x는 오른쪽, y는 아래로 커진다. 점은 같은 단위의 실수이며 칸의 중심은 [x+0.5, y+0.5]다.
// 조각의 자리 at은 돌린 조각을 감싸는 네모의 왼쪽 위 칸, 방향 turn은 시계 방향으로 돈 횟수(0~3)다.
import { SHAPES } from '../content/pieces.js'

export const cellKey = ([x,y]) => `${x},${y}`
export const sameCell = (a,b) => a[0] === b[0] && a[1] === b[1]
export const hasCell = (cells,cell) => cells.some(other => sameCell(other,cell))
export const sameCells = (a,b) => a.length === b.length && a.every(cell => hasCell(b,cell))

export function rotateCells(cells) {
  const bottom = Math.max(...cells.map(([,y]) => y))
  return cells.map(([x,y]) => [bottom - y,x])
}

export function shapeCells(shape,turn) {
  let cells = SHAPES[shape]
  for (let i = 0; i < turn; i++) cells = rotateCells(cells)
  return cells
}

export const cellsAt = (shape,turn,at) => shapeCells(shape,turn).map(([x,y]) => [x + at[0],y + at[1]])

// 감싸는 네모의 중심이 아니라 칸 중심의 평균이다. 꺾인 조각에서 둘이 다르다.
export function centerOf(cells) {
  const mean = axis => cells.reduce((sum,cell) => sum + cell[axis] + 0.5,0) / cells.length
  return [mean(0),mean(1)]
}

export const distance = (a,b) => Math.hypot(a[0] - b[0],a[1] - b[1])
