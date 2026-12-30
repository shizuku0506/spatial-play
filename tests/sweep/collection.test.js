// 실제 판 자료 전체의 도움 훑기(명세 8장, A3). 목록의 판을 실제로 내는 방식대로 닿을 수 있는 모든 상태에서 본다.
// 수십 초가 걸려 npm test에 넣지 않고 npm run test:sweep으로 돌린다. 판 자료나 도움 계산을 고치면 돌린다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { COLLECTION } from '../../app/js/content/puzzles.js'
import { servedBoards, sweepBoards } from '../help-sweep.js'

test('실제 판 자료 전체에서 도움이 멈추거나 어긋나는 상태가 없다', t => {
  const boards = servedBoards(COLLECTION)
  const { states, faults } = sweepBoards(boards,{ drags:'placed' })
  t.diagnostic(`판 ${boards.length}개, 상태 ${states}개`)
  assert.deepEqual(faults,[])
  assert.ok(states > 400000,`돌아본 상태 ${states}개`)
})
