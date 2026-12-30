// 장소에 남은 작품을 화면이 쓰는 꼴로 바꾼다. 상태를 읽기만 하는 순수 함수다.
import { cellsAt } from '../core/grid.js'
import { worksOf } from '../core/progress.js'

export const stepOfId = id => id.split('-')[0]

// 장소의 자리 [{ id, work }]. 원판 하나에 자리 하나이고 아직 만들지 않은 자리의 work는 null이다.
// 자리는 판 자료의 원판 차례라 새 작품이 생겨도 다른 작품이 옮겨 가지 않는다. 판 자료에서 빠진 원판의 작품은 맨 뒤에 둔다.
export function seatsOf(collection,progress,step) {
  const works = new Map(worksOf(progress,step).map(work => [work.id,work]))
  const ids = new Set([...collection.puzzles.filter(puzzle => puzzle.step === step).map(({ id }) => id),...works.keys()])
  return [...ids].map(id => ({ id, work:works.get(id) ?? null }))
}

// 작품을 판처럼 그릴 수 있게 바꾼 것. 윤곽은 완성한 모양 자체다. 판 자료가 바뀌었어도 저장된 모양만으로 만든다.
export function boardOfWork({ placed, fixed }) {
  const all = [...placed,...fixed].flatMap(({ shape, turn, at }) => cellsAt(shape,turn,at))
  const [left,top] = [0,1].map(axis => Math.min(...all.map(cell => cell[axis])))
  const move = ([x,y]) => [x - left,y - top]
  const moved = list => list.map(item => ({ ...item, at:move(item.at) }))
  return { cells:all.map(move), pieces:moved(placed), fixed:moved(fixed), lines:'none', rotate:'none' }
}
