// 실제 판 자료의 검사(명세 2·3·5·6장, A2). 도움 계산을 전체 목록에 적용하는 검사는 M01-1d 뒤에 더한다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { checkCollection } from '../app/js/core/check.js'
import { LAYOUT_TARGET, LAYOUT_TARGET_DEFAULT } from '../app/js/core/config.js'
import { traitsOf } from '../app/js/core/solve.js'
import { boardOf, layoutKey } from '../app/js/core/variants.js'
import { COLLECTION, REGISTRY } from '../app/js/content/puzzles.js'

const STEPS = ['a1','a2','a3','a4','a5']
const SOLO_COUNT = { a1:8, a2:8, a3:8, a4:6, a5:6 }
const entriesOf = line => [line.demo,line.guided,...line.solo]
const lineOf = step => COLLECTION.steps.find(line => line.step === step)

test('판 자료 모음이 검사기를 모두 통과한다', () => {
  assert.deepEqual(checkCollection(COLLECTION,{ steps:STEPS }),[])
})

test('검사기가 이 자료에서 실제로 걸러 낸다', () => {
  // 통과가 헛되지 않은지 본다. 가1의 둘째 판을 첫 판과 같은 자리로 바꾸면 걸린다.
  const broken = structuredClone(COLLECTION)
  broken.steps[0].solo[1].tray = broken.steps[0].solo[0].tray
  assert.ok(checkCollection(broken,{ steps:STEPS }).some(problem => problem.code === 'seat-first-two'))
  // 원판의 걸음 속성을 틀리게 적으면 걸린다.
  const wrong = structuredClone(COLLECTION)
  wrong.puzzles[0].traits.size = [3,1]
  assert.ok(checkCollection(wrong,{ steps:STEPS }).some(problem => problem.code === 'traits'))
})

test('등록 목록과 원판이 일치한다', () => {
  const ids = COLLECTION.puzzles.map(puzzle => puzzle.id)
  assert.equal(new Set(ids).size,ids.length)
  assert.deepEqual(Object.keys(REGISTRY).sort(),[...ids].sort())
  for (const puzzle of COLLECTION.puzzles) {
    const revs = REGISTRY[puzzle.id]
    assert.ok(Array.isArray(revs) && revs.length > 0,puzzle.id)
    assert.ok(revs.every((rev,i) => Number.isInteger(rev) && rev > 0 && (i === 0 || rev > revs[i - 1])),`${puzzle.id}: 개정 번호는 1 이상의 정수이고 오름차순이다`)
    // 지금 쓰는 개정은 등록 목록의 마지막이다.
    assert.equal(puzzle.rev,revs.at(-1),puzzle.id)
  }
})

test('원판 ID가 구간, 걸음, 종류, 일련번호로 지어지고 개정 번호는 지금 모두 1이다', () => {
  const LETTER = { demo:'d', guided:'g', solo:'s' }
  for (const puzzle of COLLECTION.puzzles) {
    assert.match(puzzle.id,/^[a-d][1-9]-[dgs][1-9]\d*$/)
    assert.equal(puzzle.id,`${puzzle.step}-${LETTER[puzzle.kind]}${puzzle.id.match(/\d+$/)[0]}`)
    assert.equal(puzzle.rev,1,puzzle.id)
  }
  // 일련번호는 걸음과 종류마다 1부터 빈틈없이 이어진다.
  const groups = Map.groupBy(COLLECTION.puzzles,puzzle => puzzle.id.replace(/\d+$/,''))
  for (const [prefix,puzzles] of groups)
    assert.deepEqual(puzzles.map(puzzle => puzzle.id.slice(prefix.length)).sort((a,b) => a - b),puzzles.map((_,i) => String(i + 1)),prefix)
})

test('가1~가5에 시범 판 하나, 함께 하는 판 하나, 목표 수 이상의 혼자 하는 판이 있다', () => {
  assert.deepEqual(COLLECTION.steps.map(line => line.step),STEPS)
  for (const step of STEPS) {
    const line = lineOf(step)
    assert.equal(line.solo.length,SOLO_COUNT[step],step)
    const layouts = entries => new Set(entries.map(entry => layoutKey(boardOf(COLLECTION,entry)))).size
    assert.ok(layouts(line.solo) >= (LAYOUT_TARGET[step] ?? LAYOUT_TARGET_DEFAULT),step)
    // 시범 판, 함께 하는 판, 혼자 하는 판이 모두 서로 다른 배치다.
    assert.equal(layouts(entriesOf(line)),entriesOf(line).length,step)
  }
})

test('나 구간 맛보기 판이 셋이고 목록에 들지 않은 원판이 없다', () => {
  assert.deepEqual(COLLECTION.tasters.map(entry => entry.id),['b1-s1','b2-s1','b3-s1'])
  const used = new Set([...COLLECTION.steps.flatMap(entriesOf),...COLLECTION.tasters].map(entry => entry.id))
  assert.deepEqual([...used].sort(),COLLECTION.puzzles.map(puzzle => puzzle.id).sort())
})

test('걸음마다 걸음 속성이 같은 서로 다른 배치가 둘 이상 있다', () => {
  for (const step of STEPS) {
    const groups = new Map()
    for (const entry of entriesOf(lineOf(step))) {
      const board = boardOf(COLLECTION,entry)
      const name = JSON.stringify(traitsOf(board))
      groups.set(name,new Map([...groups.get(name) ?? [],[layoutKey(board),entry.id]]))
    }
    const paired = [...groups.values()].filter(layouts => layouts.size >= 2)
    assert.ok(paired.length > 0,`${step}: 같은 어려움을 다른 배치로 다시 다루는 판이 없다`)
    // 혼자 하는 판 안에서도 짝이 있어야 놀이에서 다시 만난다.
    const solo = new Map()
    for (const entry of lineOf(step).solo) {
      const board = boardOf(COLLECTION,entry)
      const name = JSON.stringify(traitsOf(board))
      solo.set(name,new Set([...solo.get(name) ?? [],layoutKey(board)]))
    }
    assert.ok([...solo.values()].some(layouts => layouts.size >= 2),`${step}: 혼자 하는 판에 짝이 없다`)
  }
})

test('판 자료에 허용한 필드만 있고 경로와 사람 정보가 없다', () => {
  const FIELDS = ['cells','fixed','id','kind','lines','pieces','rev','rotate','step','traits']
  for (const puzzle of COLLECTION.puzzles) assert.deepEqual(Object.keys(puzzle).sort(),FIELDS,puzzle.id)
  const text = JSON.stringify([COLLECTION,REGISTRY])
  assert.doesNotMatch(text,/\/Users|\/home|[A-Za-z]:\\|@/)
})
