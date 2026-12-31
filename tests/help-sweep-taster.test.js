// 도움 훑기 검사(명세 8장, 인수 기준 A3). 나 구간 맛보기 모양의 합성 판과, 조각 둘을 돌리는 판의 다른 기준을 돈다.
// 가 구간과 나눠 둔 것은 검사 파일이 함께 돌아 전체 시간이 줄기 때문이다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { sweepBoards } from './help-sweep.js'
import { area, board, piece } from './support.js'

const named = boards => Object.entries(boards).map(([name,puzzle]) => ({ name, puzzle }))

const TASTERS = named({
  '나1 한 번 돌려야 맞음':board([[0,0],[1,0],[0,1]],[piece('corner')]),
  '나1 세 번 돌려야 맞음':board([[1,0],[0,1],[1,1]],[piece('corner')]),
  '나2 한 조각이 미리 놓임':board(area(3,2),[piece('corner',2)],{ fixed:[{ shape:'corner', turn:0, at:[0,0] }] }),
  '나3 꺾인 조각과 한 칸':board(area(2,2),[piece('corner'),piece('one')])
})

test('나 구간 맛보기 모양의 판: 도움이 멈추거나 어긋나는 상태가 없다', () => {
  const { states, faults } = sweepBoards(TASTERS)
  assert.deepEqual(faults,[])
  assert.ok(states > 60000,`돌아본 상태 ${states}개`)
})

test('나1과 나2 모양의 판: 낸 방식 셋과 기준 셋에서도 같다', () => {
  const { faults } = sweepBoards(TASTERS.slice(0,3),{ modes:['plain','cued','demo'], afters:[1,3] })
  assert.deepEqual(faults,[])
})

test('가5 모양의 판: 기준이 한 번일 때도 같다', () => {
  const row = board(area(3,1),[piece('one'),piece('bar2')])
  const { faults } = sweepBoards(named({ '가5 한 칸과 두 칸':row }),{ afters:[1] })
  assert.deepEqual(faults,[])
})
