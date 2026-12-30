// 진행, 집계, 저장 검사가 함께 쓰는 합성 판 자료 모음과 놀이 흉내. 실제 판 자료와 실제 기록을 쓰지 않는다.
import assert from 'node:assert/strict'
import { cellsAt, shapeCells } from '../app/js/core/grid.js'
import { boardOfPlay, more, moveTo, newState, record, startReplay, startSession, startTaster, stop } from '../app/js/core/progress.js'
import { createState, drag, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'
import { nextMoves, traitsOf } from '../app/js/core/solve.js'
import { area, BAR, freeze, piece } from './support.js'

const NO_TURN = ['a1','a2','a3']
const LETTER = { demo:'d', guided:'g', solo:'s' }
const bars = (gap,...lengths) => [area(gap,1),lengths.map(length => piece(BAR[length]))]
const withSquare = length => [area(length,1),[piece(BAR[length]),piece('square')]]
const inSquare = wrong => [area(2,2),[piece('square'),piece(BAR[wrong])]]
const lying = (length,turn) => [area(length,1),[piece(BAR[length],turn)]]
const preset = ([cells,[first,second]]) => [cells,[first,{ ...second, at:[0,0] }]]
const h = spec => ({ spec, variant:0 })
const v = spec => ({ spec, variant:1 })
const LRRLLRRL = [0,1,1,0,0,1,1,0]

// 명세 2·3장의 목록 조건을 지키는 가 구간. 혼자 하는 판은 가1~가3이 여덟, 가4와 가5가 여섯이다.
const PLAN = {
  a1:{
    demo:h(withSquare(2)), guided:h(withSquare(3)), seats:LRRLLRRL,
    solo:[h(inSquare(3)),v(inSquare(3)),h(inSquare(4)),v(inSquare(4)),h(withSquare(4)),v(withSquare(4)),v(withSquare(2)),v(withSquare(3))]
  },
  a2:{
    demo:h(bars(3,3,4)), guided:v(bars(2,2,4)), seats:LRRLLRRL,
    solo:[h(bars(1,1,2)),h(bars(2,2,3)),v(bars(1,1,2)),v(bars(2,2,3)),h(bars(1,1,3)),v(bars(3,3,4)),v(bars(1,1,3)),h(bars(2,2,4))]
  },
  a3:{
    demo:h(bars(3,3,2)), guided:h(preset(bars(3,3,1))), seats:[0,1,2,0,1,2,1,0],
    solo:[h(bars(4,4,3)),h(bars(1,1,4)),h(bars(2,2,1,3)),h(bars(4,4,2,3)),h(bars(1,1,2,3)),v(bars(2,2,1,3)),v(bars(4,4,2,3)),h(bars(3,3,1,4))]
  },
  a4:{
    demo:h(lying(2,1)), guided:v(lying(3,1)),
    solo:[h(lying(3,1)),v(lying(4,1)),h(lying(4,0)),h(lying(4,1)),v(lying(2,1)),v(lying(3,0))]
  },
  a5:{
    demo:h(bars(3,1,2)), guided:v(bars(2,1,1)),
    solo:[h(bars(2,1,1)),v(bars(3,1,2)),h(bars(4,1,3)),v(bars(4,1,3)),h(bars(4,2,2)),v(bars(4,2,2))]
  }
}

function puzzle(id,step,kind,cells,pieces,more = {}) {
  const made = { id, rev:1, step, kind, cells, fixed:[], pieces, lines:'solid', rotate:NO_TURN.includes(step) ? 'none' : 'tap', ...more }
  return { ...made, traits:traitsOf(made) }
}

const TASTERS = [
  puzzle('b1-s1','b1','solo',shapeCells('corner',1),[piece('corner')]),
  puzzle('b2-s1','b2','solo',area(3,2),[piece('corner',2)],{ fixed:[piece('corner',0,[0,0])] }),
  puzzle('b3-s1','b3','solo',area(3,2),[piece('corner',0),piece('corner',2)])
]

// 합성 판 자료 모음. steps로 만든 걸음을 고르고 change로 만든 모음을 고친다(개정 번호 올리기, 판 빼기 등).
export function makeCollection(steps = Object.keys(PLAN),change = () => {}) {
  const puzzles = []
  const entry = (step,kind,{ spec:[cells,pieces], variant },seat = 0) => {
    const content = JSON.stringify([step,kind,cells,pieces])
    let found = puzzles.find(item => item.content === content)
    if (!found) {
      const serial = puzzles.filter(item => item.step === step && item.kind === kind).length + 1
      found = { ...puzzle(`${step}-${LETTER[kind]}${serial}`,step,kind,cells,pieces), content }
      puzzles.push(found)
    }
    const tray = pieces.map((_,i) => i).slice(1)
    tray.splice(seat,0,0)
    return { id:found.id, variant, tray }
  }
  // 판마다 칸과 조각을 함께 쓰므로 베껴서 돌려준다. 한 모음을 고쳐도 다른 모음이 바뀌지 않는다.
  const collection = structuredClone({
    steps:steps.map(step => ({
      step,
      demo:entry(step,'demo',PLAN[step].demo),
      guided:entry(step,'guided',PLAN[step].guided),
      solo:PLAN[step].solo.map((item,i) => entry(step,'solo',item,PLAN[step].seats?.[i]))
    })),
    puzzles:[...puzzles.map(({ content, ...rest }) => rest),...TASTERS],
    tasters:TASTERS.map(({ id, pieces }) => ({ id, variant:0, tray:pieces.map((_,i) => i) }))
  })
  change(collection)
  return freeze(collection)
}

// 처음 놀이 상태. help에는 이 작업이 모르는 필드를 넣어 그대로 남는지 본다.
export const open = (board,mode) =>
  ({ ...createState(board), help:{ extra:'none', first:mode !== 'plain', misses:{}, shown:[] } })

export const center = ([x,y]) => [x + 0.5,y + 0.5]

// 지금 배치에서 완성까지 규칙 엔진으로 놓아 가며 입력마다의 놀이 상태를 돌려준다. 막힌 배치면 놓인 조각을 다시 집는다.
export function finishing(board,game) {
  const states = []
  let now = game
  while (!now.done) {
    assert.ok(states.length < 40,'완성에 이르지 못했다')
    const lead = nextMoves(board,now)[0]
    if (lead) {
      if (now.held !== lead.piece) now = tapTray(now,lead.piece).state
      for (let i = 0; i < lead.spins; i++) now = tapTurn(board,now).state
      now = drag(board,now,lead.piece,lead.at).state
    } else {
      const stuck = now.pieces.findIndex(item => item.at)
      const { turn, at } = now.pieces[stuck]
      now = tapBoard(board,now,center(cellsAt(board.pieces[stuck].shape,turn,at)[0])).state
    }
    states.push(now)
  }
  return states
}

// 진행 중인 판의 이름. 예: 'a4 demo', 'a4 solo2'(혼자 하는 둘째 판), 'taster1'. 뒤에 낸 방식과 낸 까닭을 붙인다.
export function nameOf(collection,play) {
  if (!play) return null
  const hit = entry => entry.id === play.id && entry.variant === play.variant
  let name = `taster${collection.tasters.findIndex(hit) + 1}`
  if (play.cause !== 'taster')
    for (const { step, demo, guided, solo } of collection.steps) {
      if (hit(demo)) name = `${step} demo`
      if (hit(guided)) name = `${step} guided`
      if (solo.some(hit)) name = `${step} solo${solo.findIndex(hit) + 1}`
    }
  return `${name} ${play.mode} ${play.cause}`
}

// 놀이를 이어 가는 도구. 상태를 바꿀 때마다 얼려서 진행 함수가 받은 상태를 고치지 않는지도 함께 본다.
// changed는 상태가 바뀔 때마다 불린다. 저장 검사가 여기서 저장한다.
export function runner(collection,state = newState(),changed = () => {}) {
  const to = next => {
    run.state = freeze(next)
    changed(run.state)
    return run
  }
  const run = {
    state:freeze(state),
    get play() { return run.state.play },
    get progress() { return run.state.progress },
    get name() { return nameOf(collection,run.state.play) },
    get board() { return boardOfPlay(collection,run.state.play).board },
    here:step => run.state.progress.steps[step],
    session:(count = 3) => to(startSession(collection,run.state,count,open)),
    replay:id => to(startReplay(collection,run.state,id,open)),
    taster:index => to(startTaster(collection,run.state,index,open)),
    move:step => to(moveTo(collection,run.state,step)),
    more:() => to(more(collection,run.state,open)),
    stop:() => to(stop(collection,run.state)),
    // 규칙 엔진의 입력 하나. act는 (board, game)을 받아 { state }를 돌려준다.
    input:act => to(record(collection,run.state,act(run.board,run.play.game).state)),
    // 이 판에서 추가 도움이 나왔다고 적는다. 도움 계산은 다른 작업의 것이라 결과만 흉내 낸다.
    help:extra => to(record(collection,run.state,{ ...run.play.game, help:{ ...run.play.game.help, extra } })),
    // 지금 판을 끝낸다. extra를 주면 추가 도움이 나온 뒤 끝낸 것이다.
    finish(extra) {
      if (extra) run.help(extra)
      for (const game of finishing(run.board,run.play.game)) to(record(collection,run.state,game))
      return run
    },
    // 한 판만 하고 그만두는 놀이.
    once:extra => run.session(1).finish(extra).stop(),
    // 판을 열자마자 그만두는 놀이.
    quit:(count = 1) => run.session(count).stop(),
    // 한 번 놀이에서 여러 판을 이어서 끝낸다. extras에 판마다의 추가 도움을 적는다.
    round(...extras) {
      run.session(extras.length)
      extras.forEach((extra,i) => {
        if (i) run.more()
        run.finish(extra === 'none' ? null : extra)
      })
      return run.stop()
    }
  }
  return run
}
