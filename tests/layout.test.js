// 판 화면의 배치 계산(A1, A9의 여백). 실제 화면에서의 좌표는 tests/browser가 다시 잰다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { COLLECTION } from '../app/js/content/puzzles.js'
import { openingDemo } from '../app/js/core/help.js'
import { createState, isComplete } from '../app/js/core/rules.js'
import { boardOf } from '../app/js/core/variants.js'
import { applyStep } from '../app/js/ui/demo.js'
import { crossing, EDGE, mapLayout, placeLayout, playLayout, tile, TOUCH, trayNeeds } from '../app/js/ui/layout.js'
import { loopsOf, outlinePath } from '../app/js/ui/shapes.js'
import { boardOfWork, seatsOf } from '../app/js/ui/works.js'
import { newProgress } from '../app/js/core/progress.js'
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

test('안전 영역이 있는 낮은 세로 화면에서도 칸이 72이고, 주소창까지 보이는 가로 화면에서도 자리가 정해진다', () => {
  const low = { width:393, height:660, safe:{ top:0, right:0, bottom:34, left:0 } }
  const flat = height => ({ width:852, height, safe:{ top:0, right:59, bottom:21, left:59 } })
  for (const entry of entries) {
    const board = boardOf(COLLECTION,entry)
    const tall = playLayout(low,board,entry.tray)
    assert.ok(tall.cell >= TOUCH && tall.slots.every(({ width, height }) => width >= TOUCH && height >= TOUCH),entry.id)
    for (const height of [330,290,240,160]) {
      const { slots, trayCell, cell, tray } = playLayout(flat(height),board,entry.tray)
      assert.ok(cell > 0 && trayCell > 0,`${entry.id} ${height}`)
      for (const slot of slots) for (const box of [slot,slot.turn].filter(Boolean))
        assert.ok(box.y >= tray.y - 0.5 && box.y + box.height <= tray.y + tray.height + 0.5,`${entry.id} ${height}`)
    }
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

test('장소와 작품은 수가 늘어도 한 화면에 겹치지 않고 누름 대상 크기를 지킨다', () => {
  for (const [name,screen] of Object.entries(SCREENS)) {
    const { left = 0, right = 0, bottom = 0 } = screen.safe ?? {}
    const fits = (boxes,note) => boxes.forEach((box,i) => {
      assert.ok(box.width >= TOUCH && box.height >= TOUCH,`${name} ${note} 크기`)
      assert.ok(box.x >= Math.max(EDGE,left) - 0.01 && box.x + box.width <= screen.width - Math.max(EDGE,right) + 0.01 &&
        box.y >= 0 && box.y + box.height <= screen.height - bottom - EDGE + 0.01,`${name} ${note} 여백`)
      boxes.slice(i + 1).forEach(other => assert.ok(apart(box,other),`${name} ${note} 겹침`))
    })
    for (let count = 1; count <= 20; count++) {
      const { seats, stop } = placeLayout(view(screen),count)
      fits(seats,`작품 ${count}`)
      assert.ok(seats.every(seat => apart(seat,stop)))
    }
    for (const count of [1,5,9]) {
      const { places, door, corner, stop } = mapLayout(view(screen),count)
      fits([...places,door],`장소 ${count}`)
      assert.ok([...places,door].every(box => apart(box,corner) && apart(box,stop)),`${name} 위쪽 버튼 줄`)
    }
  }
})

test('늘어놓기는 가장 크게 놓이는 줄 수를 고르고 덜 찬 줄을 가운데에 둔다', () => {
  assert.deepEqual(tile({ x:0, y:0, width:100, height:100 },3,{ gap:0 }).map(({ x, y, width }) => [x,y,width]),[[0,0,50],[50,0,50],[25,50,50]])
})

test('작품의 자리는 원판마다 정해져 있고 빠진 원판의 작품은 맨 뒤다', () => {
  const work = { rev:1, variant:0, placed:[{ shape:'bar2', turn:1, at:[3,2] }], fixed:[{ shape:'one', turn:0, at:[2,3] }] }
  const seats = works => seatsOf(COLLECTION,{ ...newProgress(), works },'a4')
  assert.deepEqual(seats({ 'a4-s2':work, 'a4-s9':work, 'a5-s1':work }).map(seat => [seat.id,Boolean(seat.work)]),
    [['a4-d1',false],['a4-g1',false],['a4-s1',false],['a4-s2',true],['a4-s3',false],['a4-s9',true]])
  const { cells, pieces, fixed } = boardOfWork(work)
  assert.deepEqual([cells,pieces[0].at,fixed[0].at],[[[1,0],[1,1],[0,1]],[1,0],[0,1]])
})
