// 판 화면의 배치 계산(A1, A9의 여백). 실제 화면에서의 좌표는 tests/browser가 다시 잰다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { COLLECTION } from '../app/js/content/puzzles.js'
import { openingDemo } from '../app/js/core/help.js'
import { createState, isComplete } from '../app/js/core/rules.js'
import { boardOf } from '../app/js/core/variants.js'
import { applyStep } from '../app/js/ui/demo.js'
import { crossing, EDGE, playLayout, TOUCH, trayNeeds } from '../app/js/ui/layout.js'
import { loopsOf, outlinePath } from '../app/js/ui/shapes.js'
import { SCREENS } from './browser/driver.js'
import { area } from './support.js'

const view = ({ width, height, safe }) => ({ width, height, safe:{ top:0, right:0, bottom:0, left:0, ...safe } })
const entries = [...COLLECTION.steps.flatMap(({ demo, guided, solo }) => [demo,guided,...solo]),...COLLECTION.tasters]
const boards = entries.map(entry => ({ board:boardOf(COLLECTION,entry), order:entry.tray, name:`${entry.id}#${entry.variant}` }))
const apart = (a,b) => a.x + a.width <= b.x + 0.01 || b.x + b.width <= a.x + 0.01 || a.y + a.height <= b.y + 0.01 || b.y + b.height <= a.y + 0.01

test('모든 판이 모든 화면 크기에 들어가고 겹치지 않는다', () => {
  for (const [name,screen] of Object.entries(SCREENS)) for (const { board, order, name:id } of boards) {
    const at = playLayout(view(screen),board,order)
    const note = `${name} ${id}`
    const { left = 0, right = 0, bottom = 0 } = screen.safe ?? {}
    const turns = at.slots.flatMap(slot => slot.turn ? [slot.turn] : [])
    const targets = [at.board,...at.slots,...turns,at.hint,at.stop]
    for (const { x, y, width, height } of targets) {
      assert.ok(x >= Math.max(EDGE,left) && x + width <= screen.width - Math.max(EDGE,right),`${note} 좌우`)
      assert.ok(y >= 0 && y + height <= screen.height - bottom - EDGE + 0.01,`${note} 아래`)
    }
    for (const { width, height } of [...at.slots,...turns,at.hint]) assert.ok(width >= TOUCH && height >= TOUCH,note)
    assert.ok(at.stop.width >= 44,note)
    // 폰 가로는 유지와 완주만 본다.
    if (name !== 'phoneLandscape') assert.ok(at.cell >= TOUCH,`${note} 칸 ${at.cell}`)
    const parts = [at.board,at.hint,at.stop,...at.slots,...at.frame ? [at.frame] : []]
    parts.forEach((a,i) => parts.slice(i + 1).forEach(b => assert.ok(apart(a,b),`${note} 겹침`)))
    turns.forEach(turn => parts.forEach(part => assert.ok(apart(turn,part),`${note} 돌리기 표시가 가림`)))
  }
})

test('판의 자리와 칸의 크기는 화면으로만 정해진다', () => {
  for (const screen of Object.values(SCREENS)) {
    const seen = new Set(boards.map(({ board, order }) => {
      const { cell, box, panel } = playLayout(view(screen),board,order)
      return JSON.stringify([cell,box,panel])
    }))
    assert.equal(seen.size,1)
  }
})

test('빈 틀의 자리는 쓰지 않는 조각이 섞인 판에만 둔다', () => {
  const frame = id => {
    const { board, order } = boards.find(item => item.name === id)
    return trayNeeds(board,order).frame
  }
  assert.deepEqual(frame('a3-s4#0'),[4,1])
  assert.deepEqual(frame('a1-s2#0'),[2,2])
  for (const id of ['a4-s2#0','a5-s3#0','b2-s1#0','b3-s1#0']) assert.equal(frame(id),null,id)
})

test('토끼는 이어진 칸으로 끝에서 끝까지 건넌다', () => {
  assert.deepEqual(crossing(area(3,1)),{ down:false, steps:[[0,0],[1,0],[2,0]] })
  assert.deepEqual(crossing(area(1,2)),{ down:true, steps:[[0,0],[0,1]] })
  assert.deepEqual(crossing([[0,0]]),{ down:false, steps:[[0,0]] })
  assert.deepEqual(crossing([[0,0],[0,1],[1,1]]).steps,[[0,1],[1,1]])
  // 가장자리를 돌아가야만 이어지는 모양
  assert.equal(crossing([[0,0],[0,1],[1,1],[2,1],[2,0]]).steps.length,3)
  for (const { board, name } of boards) assert.ok(crossing(board.cells).steps.length > 0,name)
})

test('바깥선은 칸을 둘러싸고 안으로 들인 만큼 줄어든다', () => {
  assert.deepEqual(loopsOf(area(2,1)),[[[0,0],[2,0],[2,1],[0,1]]])
  assert.equal(loopsOf([[0,0],[0,1],[1,1]])[0].length,6)
  assert.equal(outlinePath([[0,0]],{ inset:10, radius:0 }),'M10,10Q10,10 10,10L90,10Q90,10 90,10L90,90Q90,90 90,90L10,90Q10,90 10,90Z')
})

test('걸음을 여는 시범의 그림이 완성으로 끝난다', () => {
  for (const { step, demo } of COLLECTION.steps) {
    const board = boardOf(COLLECTION,demo)
    const shown = openingDemo(board).reduce((state,item) =>
      Array.from({ length:item.times ?? 1 }).reduce(next => applyStep(next,item),state),createState(board))
    assert.ok(isComplete(board,shown),step)
    assert.equal(shown.held,null)
  }
})
