// 변형과 배치(명세 3·5장).
//
// 변형은 판 전체를 좌우로 뒤집은 다음 시계 방향으로 90도씩 돌린 것이다.
// 변형 번호 = 돌린 횟수(0~3) + 뒤집었으면 4. 0은 원판 그대로다.
// 윤곽, 고정 조각, 처음 놓인 조각, 조각함 조각의 처음 방향에 함께 적용한다. 조각의 차례는 바뀌지 않으므로 조각함 순서를 그대로 쓴다.
// 뒤집으면 조각이 거울상이 되므로 등록 목록에서 그 모양의 이름과 방향을 다시 찾는다. 거울상을 등록하지 않은 조각이면 그 변형은 만들 수 없다.
// 원판의 윤곽은 0에서 시작해야 하고(check.js가 본다) 변형의 윤곽도 0에서 시작한다. 방향은 겹치는 방향 가운데 가장 작은 값으로 적는다.
//
// 뒤집은 변형은 돌려야 하는 횟수가 1회에서 3회로 바뀔 수 있다. 처음 방향을 고쳐 맞추지 않고 variantReport가 가려내며,
// 그런 변형은 쓰지 않는다. 목록의 항목이 원판 ID, 변형 번호, 조각함 순서뿐이라 고친 방향을 적어 둘 곳이 없기 때문이다.
import { SHAPES } from '../content/pieces.js'
import { cellsAt, rotateCells, sameCells } from './grid.js'
import { facingOf, sameTraits, traitsOf } from './solve.js'

export const VARIANTS = [0,1,2,3,4,5,6,7]

const reach = (cells,axis) => Math.max(...cells.map(cell => cell[axis]))
const turned = (shapes,shape,turn) => {
  let cells = shapes[shape]
  for (let i = 0; i < turn; i++) cells = rotateCells(cells)
  return cells
}

// 폭이 right + 1, 높이가 bottom + 1인 네모 안에서 뒤집고 돌린다.
function transform(cells,variant,[right,bottom]) {
  let moved = variant >= 4 ? cells.map(([x,y]) => [right - x,y]) : cells
  for (let i = 0; i < variant % 4; i++) {
    moved = moved.map(([x,y]) => [bottom - y,x])
    ;[right,bottom] = [bottom,right]
  }
  return moved
}

// 칸 모음이 어느 조각의 어느 방향인지 찾는다. 없으면 null.
function identify(cells,shapes) {
  const at = [0,1].map(axis => Math.min(...cells.map(cell => cell[axis])))
  const local = cells.map(([x,y]) => [x - at[0],y - at[1]])
  for (const turn of [0,1,2,3])
    for (const shape of Object.keys(shapes))
      if (sameCells(turned(shapes,shape,turn),local)) return { shape, turn, at }
  return null
}

// 원판과 변형 번호로 실제 판을 만든다. variant 필드가 붙고 나머지 필드는 원판과 같다. 만들 수 없으면 null.
// shapes는 등록 목록에 없는 조각으로 거울상 처리를 검사할 때만 넘긴다.
export function makeVariant(puzzle,variant,shapes = SHAPES) {
  if (!VARIANTS.includes(variant)) return null
  const board = [reach(puzzle.cells,0),reach(puzzle.cells,1)]
  const placed = piece => {
    const cells = turned(shapes,piece.shape,piece.turn).map(([x,y]) => [x + piece.at[0],y + piece.at[1]])
    const found = identify(transform(cells,variant,board),shapes)
    return found && { ...piece, ...found }
  }
  // 조각함의 조각은 모양과 방향만 쓴다. identify가 자리를 다시 재므로 어느 네모 안에서 움직이든 같다.
  const loose = piece => {
    const found = identify(transform(turned(shapes,piece.shape,piece.turn),variant,board),shapes)
    return found && { ...piece, shape:found.shape, turn:found.turn }
  }
  const fixed = puzzle.fixed.map(placed)
  const pieces = puzzle.pieces.map(piece => piece.at ? placed(piece) : loose(piece))
  if ([...fixed,...pieces].includes(null)) return null
  return { ...puzzle, variant, cells:transform(puzzle.cells,variant,board), fixed, pieces }
}

// 판 자료 모음의 항목 { id, variant, tray }가 가리키는 실제 판. 없으면 null.
export function boardOf(collection,entry) {
  const puzzle = collection.puzzles.find(item => item.id === entry.id)
  return puzzle ? makeVariant(puzzle,entry.variant) : null
}

// 배치의 이름표. 윤곽, 고정 조각, 조각 구성, 처음 방향이 같으면 같은 글자가 나온다.
// - 윤곽이 격자에서 옮겨진 것은 같은 배치다. 아이가 보는 모양이 같기 때문이며, 옮겨서 배치 수를 늘릴 수 없게 한다.
// - 돌려도 겹치는 방향(두 칸 막대의 0과 2)은 같은 방향이다. 화면에서 가려낼 수 없다.
// - 조각의 차례, 조각함 순서, 칸선, 처음 놓인 조각의 자리는 넣지 않는다. 명세가 든 네 가지에 없다.
//   그래서 조각을 미리 놓아 두기만 한 판은 새 배치가 아니다.
// - 돌리거나 뒤집은 판은 다른 배치다. 다만 대칭인 판은 변형끼리 같은 배치가 된다.
export function layoutKey(puzzle) {
  const edge = [0,1].map(axis => Math.min(...puzzle.cells.map(cell => cell[axis])))
  const text = cells => cells.map(([x,y]) => `${x - edge[0]},${y - edge[1]}`).sort().join(' ')
  const fixed = puzzle.fixed.map(({ shape, turn, at }) => text(cellsAt(shape,turn,at))).sort()
  const pieces = puzzle.pieces.map(({ shape, turn }) => `${shape}/${facingOf(shape,turn)}`).sort()
  return [text(puzzle.cells),fixed.join(' + '),pieces.join(' ')].join(' | ')
}

// 같은 배치끼리 묶는다. 둘 이상 겹친 묶음만 차례의 목록으로 돌려준다.
export function duplicates(puzzles) {
  const groups = new Map()
  puzzles.forEach((puzzle,i) => {
    const key = layoutKey(puzzle)
    groups.set(key,[...groups.get(key) ?? [],i])
  })
  return [...groups.values()].filter(group => group.length > 1)
}

// 여덟 변형을 만들어 쓸 수 있는지 가려낸다.
//   board  만든 판. 만들 수 없으면 null
//   key    배치의 이름표
//   same   걸음 속성이 원판과 같은지. 다르면 쓰지 않는다
//   twin   같은 배치인 앞선 변형 번호. 없으면 null
export function variantReport(puzzle) {
  const traits = traitsOf(puzzle)
  const seen = new Map()
  return VARIANTS.map(variant => {
    const board = makeVariant(puzzle,variant)
    if (!board) return { variant, board, key:null, same:false, twin:null }
    const key = layoutKey(board)
    const twin = seen.get(key) ?? null
    if (twin === null) seen.set(key,variant)
    return { variant, board, key, same:sameTraits(traitsOf(board),traits), twin }
  })
}
