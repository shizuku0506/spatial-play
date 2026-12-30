// 실제 판 자료로 도움, 진행, 저장을 이어서 돌리는 검사(A3, A6, A9, A12). 화면이 부르는 순서와 같다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { COLLECTION } from '../app/js/content/puzzles.js'
import { checkCollection } from '../app/js/core/check.js'
import { openingDemo, outlineOf, play, startPlay } from '../app/js/core/help.js'
import {
  afterComplete, boardOfPlay, isState, more, moveTo, newState, record, startReplay, startSession, startTaster, stop, worksOf
} from '../app/js/core/progress.js'
import { nextMoves } from '../app/js/core/solve.js'
import { createStore } from '../app/js/core/store.js'
import { registryOf, tallyProblems, totals } from '../app/js/core/tally.js'
import { boardOf } from '../app/js/core/variants.js'
import { dice } from './support.js'

const open = (board,mode) => startPlay(board,mode)
const storage = () => {
  const data = new Map()
  return { getItem:key => data.get(key) ?? null, setItem:(key,value) => data.set(key,value) }
}
const act = (state,input) => {
  const { board } = boardOfPlay(COLLECTION,state.play)
  return record(COLLECTION,state,play(board,state.play.game,input).state)
}
// 칸의 중심을 누르는 것만으로 푼다.
function solve(state) {
  for (let guard = 0; !state.play.applied; guard++) {
    assert.ok(guard < 40,`${state.play.id}를 누르기만으로 끝내지 못함`)
    const { board } = boardOfPlay(COLLECTION,state.play)
    const { game } = state.play
    const stuck = !nextMoves(board,game).length
    if (stuck) {
      const piece = game.pieces.findIndex(item => item.at)
      const [x,y] = cellsOf(board,game,piece)[0]
      state = act(state,{ type:'board', point:[x + 0.5,y + 0.5] })
      continue
    }
    const move = nextMoves(board,game).find(item => item.piece === game.held) ?? nextMoves(board,game)[0]
    if (game.held !== move.piece) { state = act(state,{ type:'tray', piece:move.piece }); continue }
    if (move.spins) { state = act(state,{ type:'turn' }); continue }
    const tries = move.cells.map(([x,y]) => act(state,{ type:'board', point:[x + 0.5,y + 0.5] }))
    state = tries.find(({ play:{ game:next } }) => String(next.pieces[move.piece].at) === String(move.at)) ?? tries[0]
  }
  return state
}
const cellsOf = (board,game,piece) => {
  const cells = []
  for (const [x,y] of board.cells) {
    const { events } = play(board,{ ...game, held:null },{ type:'board', point:[x + 0.5,y + 0.5] })
    if (events[0]?.type === 'repicked' && events[0].piece === piece) cells.push([x,y])
  }
  return cells
}

test('목록과 맛보기의 모든 판을 누르기만으로 끝낼 수 있다', () => {
  for (const { step, demo, guided, solo } of COLLECTION.steps) {
    let state = moveTo(COLLECTION,newState(),step)
    for (const entry of [demo,guided,...solo]) {
      const board = boardOf(COLLECTION,entry)
      const mode = entry === demo ? 'demo' : entry === guided ? 'cued' : 'plain'
      const fresh = { ...state, today:{ chosen:1, left:1 },
        play:{ id:entry.id, rev:1, variant:entry.variant, mode, cause:'main', meet:'new', applied:false, game:open(board,mode) } }
      assert.ok(solve(fresh).play.applied,entry.id)
    }
  }
  for (const index of [0,1,2]) assert.ok(solve(startTaster(COLLECTION,newState(),index,open)).play.applied)
})

test('처음부터 도움 없이 이어 하면 가1에서 가5를 지나 완주하고 그 뒤에도 판이 나온다', () => {
  let state = newState()
  const met = []
  for (let session = 0; session < 12; session++) {
    state = startSession(COLLECTION,state,3,open)
    for (;;) {
      met.push(`${state.play.cause} ${state.play.id}#${state.play.variant}`)
      state = solve(state)
      assert.ok(isState(JSON.parse(JSON.stringify(state))))
      if (afterComplete(COLLECTION,state) !== 'choose') break
      state = more(COLLECTION,state,open)
    }
    state = stop(COLLECTION,state)
  }
  assert.equal(met.length,36)
  assert.equal(met[0],'main a1-d1#0')
  assert.equal(state.progress.step,'b1')
  assert.ok(COLLECTION.steps.every(({ step }) => state.progress.steps[step].passed && worksOf(state.progress,step).length > 0))
  assert.ok(met.slice(-3).every(item => item.startsWith('review ')))
  const sum = totals(state.tally)
  assert.equal(sum.started,36)
})

test('걸음을 여는 시범은 새 요소를 보여 준다', () => {
  const steps = id => openingDemo(COLLECTION.puzzles.find(item => item.id === id)).map(item => item.do)
  assert.deepEqual(steps('a1-d1'),['lift','place'])
  assert.deepEqual(steps('a2-d1'),['lift','place'])
  assert.deepEqual(steps('a3-d1'),['lift','place','look','repick','lift','place'])
  assert.deepEqual(steps('a4-d1'),['lift','turn','place'])
  assert.deepEqual(steps('a5-d1'),['lift','place','lift','place'])
})

test('아무렇게나 누르고 끌고 닫았다 열어도 상태와 집계가 어긋나지 않는다', () => {
  assert.deepEqual(checkCollection(COLLECTION),[])
  const registry = registryOf(COLLECTION)
  let finished = 0
  for (let seed = 1; seed <= 60; seed++) {
    const roll = dice(seed).pick
    const box = storage()
    let store = createStore(box,COLLECTION)
    let { state } = store.load()
    const set = next => { if (next !== state) { state = next; store.save(state) } }
    for (let i = 0; i < 400; i++) {
      const note = `씨앗 ${seed} 걸음 ${i}`
      if (roll(40) === 0) {
        const before = JSON.stringify(state)
        store = createStore(box,COLLECTION)
        state = store.load().state
        assert.equal(JSON.stringify(state),before,note)
      }
      if (!state.play) {
        const pick = roll(10)
        const works = Object.keys(state.progress.works)
        if (pick === 0) set(startTaster(COLLECTION,state,roll(3),open))
        else if (pick === 1 && works.length) set(startReplay(COLLECTION,state,works[roll(works.length)],open))
        else if (pick === 2) set(moveTo(COLLECTION,state,COLLECTION.steps[roll(5)].step))
        else set(startSession(COLLECTION,state,1 + roll(3),open))
        continue
      }
      if (state.play.applied) {
        finished++
        set(afterComplete(COLLECTION,state) === 'choose' && roll(4) ? more(COLLECTION,state,open) : stop(COLLECTION,state))
        continue
      }
      if (roll(60) === 0) { set(stop(COLLECTION,state)); continue }
      const { board } = boardOfPlay(COLLECTION,state.play)
      const piece = roll(board.pieces.length)
      const spot = () => [roll(60) / 10 - 1,roll(60) / 10 - 1]
      const guess = roll(10)
      const held = state.play.game.held !== null
      set(act(state,guess === 0 ? { type:'hint' }
        : guess === 1 ? { type:'drag', piece, corner:roll(8) ? spot() : null }
        : guess < 4 ? { type:'turn' }
        : guess < 6 || !held ? { type:'tray', piece }
        : { type:'board', point:board.cells[roll(board.cells.length)].map(value => value + 0.1 + roll(9) / 10) }))
      if (state.play) assert.equal(outlineOf(state.play.game) === null || Array.isArray(outlineOf(state.play.game)),true)
    }
    assert.ok(isState(JSON.parse(JSON.stringify(state))),`씨앗 ${seed}`)
    assert.deepEqual(tallyProblems(state.tally,registry),[],`씨앗 ${seed}`)
  }
  assert.ok(finished > 500,`끝낸 판 ${finished}`)
})
