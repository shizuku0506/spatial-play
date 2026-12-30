// 도움 훑기 검사(명세 8장, 인수 기준 A3). 가 구간 모양의 합성 판에서 닿을 수 있는 모든 상태를 돈다.
// 보는 것은 help-sweep.js 머리 주석에 있다. 나 구간 맛보기 모양은 help-sweep-taster.test.js가 돈다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { sweepBoards, sweepHelp } from './help-sweep.js'
import { area, board, piece } from './support.js'

const still = { rotate:'none' }
const named = boards => Object.entries(boards).map(([name,puzzle]) => ({ name, puzzle }))

// 가1~가4. 판이 작아 낸 방식 셋과 기준 셋을 모두 돈다.
const SMALL = named({
  '가1 네모 자리':board(area(2,2),[piece('square'),piece('bar3')],still),
  '가1 막대 자리':board(area(3,1),[piece('square'),piece('bar3')],still),
  '가1 한 칸 자리':board(area(1,1),[piece('bar2'),piece('one')],still),
  '가2 두 칸 틈':board(area(2,1),[piece('bar3'),piece('bar2')],still),
  '가2 고정 조각 옆 세 칸 틈':board(area(4,1),[piece('bar3'),piece('bar4')],{ ...still, fixed:[{ shape:'one', turn:0, at:[0,0] }] }),
  '가2 세운 틈':board(area(1,3),[piece('bar3',1),piece('bar4',1)],still),
  '가3 짧은 보기':board(area(3,1),[piece('bar2'),piece('bar3')],{ ...still, step:'a3' }),
  '가3 짧은 막대가 놓인 채 시작':board(area(3,1),[piece('bar2',0,[0,0]),piece('bar3')],{ ...still, step:'a3' }),
  '가3 긴 보기':board(area(3,1),[piece('bar4'),piece('bar3')],still),
  '가3 맞는 막대가 가장 짧음':board(area(2,1),[piece('bar3'),piece('bar2'),piece('bar4')],still),
  '가4 세워야 맞음':board(area(1,3),[piece('bar3')]),
  '가4 눕혀야 맞음':board(area(2,1),[piece('bar2',1)]),
  '가4 처음부터 맞음':board(area(3,1),[piece('bar3')]),
  '가5 한 칸 막대 둘':board(area(2,1),[piece('one'),piece('one')])
})
// 보기가 셋이거나 조각 둘을 돌릴 수 있는 판은 상태가 많아 기본 기준으로만 돈다.
const LARGE = named({
  '가3 보기 셋':board(area(3,1),[piece('bar2'),piece('bar4'),piece('bar3')],still),
  '가5 한 칸과 두 칸':board(area(3,1),[piece('one'),piece('bar2')]),
  '가5 두 칸 막대 둘':board(area(4,1),[piece('bar2'),piece('bar2')])
})

test('가1~가4 모양의 판: 낸 방식 셋과 기준 셋에서 도움이 멈추거나 어긋나는 상태가 없다', () => {
  const { states, faults } = sweepBoards(SMALL,{ modes:['plain','cued','demo'], afters:[1,2,3] })
  assert.deepEqual(faults,[])
  assert.ok(states > 20000,`돌아본 상태 ${states}개`)
})

test('가3의 보기 셋과 가5 모양의 판: 도움이 멈추거나 어긋나는 상태가 없다', () => {
  const { states, faults } = sweepBoards(LARGE)
  assert.deepEqual(faults,[])
  assert.ok(states > 100000,`돌아본 상태 ${states}개`)
})

test('훑기는 힌트가 통하지 않는 판과 한도를 넘는 판을 알린다', () => {
  // 풀이가 없는 판은 알려 줄 수도 집을 조각도 없어 힌트가 아무것도 내지 못한다. 이런 판은 check.js가 먼저 거른다.
  const dead = board(area(2,1),[piece('bar3')],still)
  // 거절을 되풀이해도 시범에 이르지 못하므로 순환으로도 걸린다.
  assert.deepEqual([...new Set(sweepHelp(dead).faults.map(item => item.code))],['silent','stall'])
  const [fault] = sweepBoards(named({ 막힌판:dead }),{ modes:['cued'] }).faults
  assert.deepEqual([fault.where,fault.code],['막힌판 cued 2','silent'])
  const many = sweepHelp(LARGE[0].puzzle,{ limit:50 })
  assert.deepEqual(many.faults.map(item => item.code),['limit'])
})
