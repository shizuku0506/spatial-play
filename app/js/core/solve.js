// 풀이 탐색과 걸음 속성(명세 1·3·8장). 화면과 저장소에 기대지 않는 순수 함수다.
//
// 풀이는 놓임 { shape, turn, at, cells }의 목록이다. 어느 조각인지가 아니라 어떤 모양이 어디에 놓이는지로 적는다.
// 모양이 같은 조각을 맞바꾼 것과 돌려도 겹치는 방향은 같은 풀이이기 때문이다. turn은 겹치는 방향 가운데 가장 작은 값이다.
// 수는 { piece, turn, at, cells, spins }다. spins는 지금 방향에서 돌리기 표시를 누를 횟수, turn은 그만큼 돌린 뒤의 방향이다.
//
// 상태에서는 pieces의 turn과 at만 읽는다. 놓인 조각은 그대로 두고 조각함의 조각(든 조각 포함)만 쓴다.
// 상태를 주지 않으면 openState, 곧 처음 놓인 조각까지 모두 조각함에 있는 상태로 본다. 판 자체의 풀이를 물을 때 쓴다.
// 돌리기가 없는 판(rotate 'none')에서는 지금 방향만 쓴다.
// 칸을 비트로 세므로 윤곽은 31칸까지다. 판의 한도는 check.js가 먼저 본다.
import { cellKey, cellsAt, sameCells, shapeCells } from './grid.js'

const TURNS = [0,1,2,3]

// 돌려서 겹치는 방향 가운데 가장 작은 값. 두 칸 막대의 0과 2는 둘 다 0이다.
export function facingOf(shape,turn) {
  const cells = shapeCells(shape,turn % 4)
  return TURNS.find(other => sameCells(shapeCells(shape,other),cells))
}

// from 방향에서 facing과 겹치는 방향이 되기까지 돌리는 가장 적은 횟수.
export const spinsTo = (shape,from,facing) => TURNS.find(spins => facingOf(shape,from + spins) === facing)

export const openState = puzzle => ({ pieces:puzzle.pieces.map(({ turn }) => ({ turn, at:null })) })

const byPlace = (a,b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]
const seatKey = (shape,turn,at) => `${shape}/${facingOf(shape,turn)}/${at}`

function frame(puzzle,state) {
  const bits = new Map(puzzle.cells.map((cell,i) => [cellKey(cell),i]))
  let empty = 2 ** puzzle.cells.length - 1
  const fill = ({ shape },{ turn, at }) => {
    for (const cell of cellsAt(shape,turn,at)) if (bits.has(cellKey(cell))) empty &= ~(1 << bits.get(cellKey(cell)))
  }
  puzzle.fixed.forEach(item => fill(item,item))
  state.pieces.forEach((item,i) => item.at && fill(puzzle.pieces[i],item))
  // 그 방향으로 지금 빈칸에 온전히 들어가는 자리. 위쪽, 그다음 왼쪽부터다.
  const seats = (shape,turn) => puzzle.cells.flatMap(cell => {
    const [x,y] = shapeCells(shape,turn)[0]
    const at = [cell[0] - x,cell[1] - y]
    const cells = cellsAt(shape,turn,at)
    if (!cells.every(item => bits.has(cellKey(item)))) return []
    const mask = cells.reduce((sum,item) => sum | 1 << bits.get(cellKey(item)),0)
    return mask & ~empty ? [] : [{ shape, turn, at, cells, mask }]
  }).sort(byPlace)
  return { empty, seats }
}

// 빈칸을 남김없이 덮는 방법을 찾는다. found가 true를 돌려주면 그만 찾는다.
// 가장 낮은 빈칸을 덮는 놓임만 차례로 고르므로 같은 덮기가 두 번 나오지 않는다.
function search(puzzle,state,found) {
  const { empty, seats } = frame(puzzle,state)
  const free = puzzle.rotate !== 'none'
  const kinds = new Map()
  state.pieces.forEach(({ turn, at },piece) => {
    if (at) return
    const { shape } = puzzle.pieces[piece]
    const facing = facingOf(shape,turn)
    // 돌릴 수 있으면 모양이 같은 조각이 한 종류고, 돌릴 수 없으면 방향까지 같아야 한 종류다.
    const key = free ? shape : `${shape}/${facing}`
    const facings = free ? TURNS.filter(other => facingOf(shape,other) === other) : [facing]
    if (!kinds.has(key)) kinds.set(key,{ left:0, seats:facings.flatMap(other => seats(shape,other)) })
    kinds.get(key).left++
  })
  const step = (rest,chosen) => {
    if (!rest) return found(chosen)
    const lowest = rest & -rest
    for (const kind of kinds.values()) {
      if (!kind.left) continue
      for (const seat of kind.seats) {
        if (!(seat.mask & lowest) || seat.mask & ~rest) continue
        kind.left--
        const stop = step(rest & ~seat.mask,[...chosen,seat])
        kind.left++
        if (stop) return true
      }
    }
    return false
  }
  return step(empty,[])
}

// 지금 배치에서 완성에 이르는 모든 풀이. 이미 완성이면 빈 풀이 하나다.
export function solutions(puzzle,state = openState(puzzle)) {
  const all = []
  search(puzzle,state,chosen => {
    all.push(chosen.map(({ shape, turn, at, cells }) => ({ shape, turn, at, cells }))
      .sort((a,b) => byPlace(a,b) || (a.shape < b.shape ? -1 : 1)))
  })
  return all
}

export const canComplete = (puzzle,state = openState(puzzle)) => search(puzzle,state,() => true)

// 조각함의 조각마다 지금 놓을 수 있는 모든 수. 풀이로 이어지는지는 보지 않는다.
// 조각, 덜 돌리는 방향, 위쪽, 왼쪽 순이다. 겹치는 방향은 가장 덜 돌리는 것만 넣는다.
export function moves(puzzle,state = openState(puzzle)) {
  const { seats } = frame(puzzle,state)
  const reach = puzzle.rotate === 'none' ? [0] : TURNS
  return state.pieces.flatMap(({ turn, at },piece) => {
    if (at) return []
    const { shape } = puzzle.pieces[piece]
    return reach.filter(spins => spinsTo(shape,turn,facingOf(shape,turn + spins)) === spins)
      .flatMap(spins => seats(shape,facingOf(shape,turn + spins))
        .map(seat => ({ piece, turn:(turn + spins) % 4, at:seat.at, cells:seat.cells, spins })))
  })
}

function sorted(puzzle,state) {
  const good = new Set(solutions(puzzle,state).flat().map(({ shape, turn, at }) => seatKey(shape,turn,at)))
  const leads = [], blocks = []
  for (const move of moves(puzzle,state))
    (good.has(seatKey(puzzle.pieces[move.piece].shape,move.turn,move.at)) ? leads : blocks).push(move)
  return { leads, blocks }
}

// 완성으로 이어지는 다음 수 전부.
export const nextMoves = (puzzle,state = openState(puzzle)) => sorted(puzzle,state).leads

// 놓이기는 하지만 그 뒤로는 완성할 수 없는 수 전부.
export const deadEnds = (puzzle,state = openState(puzzle)) => sorted(puzzle,state).blocks

// 걸음 속성(명세 3장). 처음 놓인 조각도 조각함에 있다고 보고 판 자체를 잰다.
//   place     놓을 조각 수. 가장 적게 놓는 풀이로 센다. 풀이가 없으면 null
//   fixed     고정 조각이 있는지
//   spins     조각마다 필요한 가장 적은 돌리기의 구간 '0' | '1' | '2-3'. 어느 풀이에도 들지 않는 조각은 null
//   unturned  돌리지 않고 푸는 풀이가 있는지
//   deadEnd   막다른 첫 수가 있는지
//   lines     칸선 단계
//   size      [긴 쪽, 짧은 쪽] 칸 수. 가로 판과 세로 판이 같아진다
export const TRAITS = ['place','fixed','spins','unturned','deadEnd','lines','size']
const BANDS = ['0','1','2-3','2-3']

export function traitsOf(puzzle) {
  const open = openState(puzzle)
  const all = solutions(puzzle,open)
  const free = puzzle.rotate !== 'none'
  const spins = puzzle.pieces.map(({ shape, turn }) => {
    const needs = all.flat().filter(seat => seat.shape === shape).map(seat => spinsTo(shape,turn,seat.turn))
      .filter(count => free || !count)
    return needs.length ? BANDS[Math.min(...needs)] : null
  })
  const span = axis => {
    const values = puzzle.cells.map(cell => cell[axis])
    return Math.max(...values) - Math.min(...values) + 1
  }
  return {
    place:all.length ? Math.min(...all.map(solution => solution.length)) : null,
    fixed:puzzle.fixed.length > 0,
    spins,
    unturned:canComplete({ ...puzzle, rotate:'none' },open),
    deadEnd:deadEnds(puzzle,open).length > 0,
    lines:puzzle.lines,
    size:[Math.max(span(0),span(1)),Math.min(span(0),span(1))]
  }
}

export const sameTraits = (a,b) => TRAITS.every(name => JSON.stringify(a?.[name]) === JSON.stringify(b?.[name]))
