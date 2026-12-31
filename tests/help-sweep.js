// 도움 훑기(명세 8장, 인수 기준 A3). 판 하나에서 닿을 수 있는 모든 놀이 상태를 넓이 우선으로 돌며 도움의 성질을 본다.
// 합성 판과 실제 판 자료에 똑같이 쓴다. sweepBoards에 판 목록을 넘기고 돌려받은 faults가 비어 있으면 통과다.
//
// 보는 것
//   silent    힌트를 눌러도 아무 도움이 나오지 않는 배치
//   stray     단서가 완성으로 이어지지 않는 수이거나, 막힌 배치에서 가장 적게 집는 방법에 들지 않는 조각
//   stall     시범에 이르지 않고 어긋남을 끝없이 되풀이할 수 있는 순환
//   early     앞선 단서 없이 나온 풀이 중 시범
//   crowd     한 번의 입력에서 새 단서나 시범이 둘 이상
//   그 밖에 시범이 상태를 바꾸는지(rules), 추가 도움의 구분이 나온 도움과 맞는지(extra), 저장했다 되살려 같은지(json),
//   새 판에 도움이 남아 있는지(fresh), 가장 많이 채운 칸 수가 맞는지(best), 가리키는 것이 든 조각과 맞는지(point)를 함께 본다.
//   닿을 수 있는 상태는 모두 다시 열 수 있어야 한다(restore).
//   limit는 상태가 한도를 넘어 다 돌지 못했다는 뜻이다.
//
// 앞선 단서에는 함께 하는 판과 받침 판이 처음부터 보이는 단서도 든다. 놓는 단서는 조각 모양별로, 집기 안내는 조각별로 본다.
// 조각 둘을 돌리는 판은 상태가 십만 개 안팎, 조각이 셋이면 수십만 개가 되어 판 하나에 몇 초에서 수십 초가 걸린다.
//
// 횟수는 끝없이 늘 수 있으므로 돌린 횟수, 거절, 다시 집기는 견주지 않고 어긋난 횟수는 기준(after)까지만 견준다.
// 도움은 어긋난 횟수가 기준에 닿았는지만 보기 때문이다. 기준을 넘긴 횟수가 결과를 바꾸지 않는지도 군데군데 확인한다.
import { cellKey, cellsAt, sameCell, sameCells } from '../app/js/core/grid.js'
import { fitsBoard, outlineOf, play, startPlay } from '../app/js/core/help.js'
import { badCells, drag, tapBoard, tapTray, tapTurn } from '../app/js/core/rules.js'
import { canComplete, facingOf, nextMoves } from '../app/js/core/solve.js'
import { boardOf } from '../app/js/core/variants.js'

const RANK = ['none','cue','demo']
const KEPT = 12
const text = value => JSON.stringify(value)
const same = (a,b) => text(a) === text(b)
const helpsIn = events => events.filter(event => event.type === 'cue' || event.type === 'demo')
const rulesOnly = ({ help, ...rest }) => rest

// 끌기는 조각이 놓이는 자리 모두, 거절되는 자리 하나, 윤곽 밖 한 곳에 놓아 본다.
// 거절은 어느 자리에서든 같은 상태를 남기고, 윤곽에 걸치지 않는 자리는 모두 윤곽 밖과 같기 때문이다.
function dragsOf(puzzle,state) {
  const span = axis => puzzle.cells.map(cell => cell[axis])
  const far = [Math.min(...span(0)) - 9,Math.min(...span(1)) - 9]
  return state.pieces.flatMap(({ turn, at:home },piece) => {
    const local = cellsAt(puzzle.pieces[piece].shape,turn,[0,0])
    const corners = new Map(puzzle.cells.flatMap(cell => local.map(([x,y]) => [cell[0] - x,cell[1] - y])).map(at => [cellKey(at),at]))
    const fits = [], misfits = []
    for (const at of corners.values())
      if (!home || !sameCell(home,at)) (badCells(puzzle,state,piece,at).length ? misfits : fits).push(at)
    return [far,...fits,...misfits.slice(0,1)].map(corner => ({ type:'drag', piece, corner }))
  })
}

// 한 판을 훑는다. { states, faults }를 돌려준다.
export function sweepHelp(puzzle,{ mode = 'plain', after = 2, drags = 'all', limit = 400000 } = {}) {
  const faults = []
  const fault = (code,state,input,detail = '') => {
    if (faults.length < KEPT) faults.push({ code, detail, input:text(input), state:text(state) })
  }
  const shapeOf = piece => puzzle.pieces[piece].shape
  const size = piece => cellsAt(shapeOf(piece),0,[0,0]).length
  const filled = state => state.pieces.reduce((sum,{ at },piece) => sum + (at ? size(piece) : 0),0)

  // 돌려도 겹치는 방향은 같은 상태다. 한 칸 조각을 돌린 횟수만 다른 상태를 따로 세지 않는다.
  // 조각 목록은 바뀌지 않으면 같은 객체로 이어지므로 글자로 바꾼 것을 객체마다 적어 둔다.
  const named = new WeakMap()
  const once = (value,make) => {
    if (!named.has(value)) named.set(value,make(value))
    return named.get(value)
  }
  const layout = state => once(state.pieces,pieces =>
    text(pieces.map(({ turn, at, preset },piece) => [facingOf(shapeOf(piece),turn),at,preset])))
  const solved = new Map()
  const solve = state => {
    const key = layout(state)
    if (!solved.has(key)) {
      const open = canComplete(puzzle,state)
      const placed = state.pieces.flatMap(({ at },piece) => at ? [piece] : [])
      let lifts = []
      // 가장 적게 집는 방법에 드는 조각을 모두 모은다. 도움 계산과 따로 센다.
      for (let count = 1; !open && !lifts.length && count <= placed.length; count++) {
        for (let mask = 0; mask < 2 ** placed.length; mask++) {
          const way = placed.filter((_,i) => mask >> i & 1)
          if (way.length !== count) continue
          const lifted = { pieces:state.pieces.map((item,piece) => way.includes(piece) ? { ...item, at:null } : item) }
          if (canComplete(puzzle,lifted)) lifts = [...lifts,...way]
        }
      }
      solved.set(key,{ open, leads:open ? nextMoves(puzzle,state) : [], lifts, drags:dragsOf(puzzle,state) })
    }
    return solved.get(key)
  }

  const flat = (map,most = Infinity) => Object.keys(map).sort().map(name => `${name}:${Math.min(map[name],most)}`).join()
  const keyOf = ({ state, shadow }) => {
    const { cue, misses, stage, lift, last, best, extra } = state.help
    return [
      layout(state),state.held,state.done,cue && once(cue,text),flat(misses,after),flat(stage),flat(lift),last,best,extra,
      once(shadow,text)
    ].join('|')
  }

  const checkState = state => {
    if (!same(JSON.parse(text(state)),state)) fault('json',state,null,'저장했다 되살리면 달라진다')
    const { cue, extra, best } = state.help
    if (!RANK.includes(extra)) fault('extra',state,null,'추가 도움의 값이 셋 가운데 하나가 아니다')
    const { open, leads, lifts } = solve(state)
    if (open && filled(state) > best) fault('best',state,null,'가장 많이 채운 칸 수가 지금 배치보다 작다')
    if (!fitsBoard(puzzle,state)) fault('restore',state,null,'놀이에서 나온 상태인데 다시 열 때 버려진다')
    if (!cue) return
    if (state.done) return fault('stray',state,null,'완성한 뒤에 단서가 남았다')
    if (cue.type === 'repick') {
      if (open) fault('stray',state,null,'완성할 수 있는 배치에 다시 집기 단서가 보인다')
      else if (!lifts.includes(cue.piece)) fault('stray',state,null,'가장 적게 집는 방법에 들지 않는 조각이다')
      return
    }
    const held = state.held === cue.piece
    if (!open || state.pieces[cue.piece].at) return fault('stray',state,null,'막힌 배치나 놓인 조각에 놓는 단서가 보인다')
    if (!leads.some(move => move.piece === cue.piece && sameCells(move.cells,cue.cells) && sameCell(move.at,cue.at)))
      fault('stray',state,null,'단서의 자리가 완성으로 이어지지 않는다')
    if (cue.point !== (held ? cue.goal : cue.hand ? 'piece' : null)) fault('point',state,null,'가리키는 것이 든 조각과 맞지 않는다')
    // 손이 놓을 자리를 가리키면 지금 방향 그대로 그 칸을 눌러 놓여야 한다.
    if (cue.point === 'seat' && !cue.cells.every(([x,y]) =>
      tapBoard(puzzle,state,[x + 0.5,y + 0.5],outlineOf(state)).events.some(event => event.type === 'placed')))
      fault('point',state,null,'손이 가리키는 자리를 눌러도 놓이지 않는다')
    if (cue.point === 'turn' && puzzle.rotate === 'none') fault('point',state,null,'돌리기가 없는 판에서 돌리기 표시를 가리킨다')
  }

  // 시범의 걸음을 규칙 엔진으로 따라 해 본다. 상태를 바꾸지 않았는지는 부른 쪽이 본다.
  const checkDemo = (state,input,{ piece, steps }) => {
    const { open, lifts } = solve(state)
    if (!open) {
      const fine = steps.length === 1 && steps[0].do === 'repick' && steps[0].piece === piece &&
        lifts.includes(piece) && same(steps[0].at,state.pieces[piece].at)
      if (!fine) fault('stray',state,input,'막힌 배치의 시범이 가장 적게 집는 방법의 조각을 집는 모습이 아니다')
      return
    }
    let at = state
    for (const step of steps) {
      const done = step.do === 'lift' ? tapTray(at,step.piece)
        : step.do === 'turn' ? Array.from({ length:step.times }).reduce(result => tapTurn(puzzle,result.state),{ state:at, events:[0] })
        : step.do === 'place' ? drag(puzzle,at,step.piece,step.at)
        : { state:at, events:[] }
      if (!done.events.length || done.events.some(event => event.type === 'rejected'))
        return fault('stray',state,input,'시범의 걸음을 따라 할 수 없다')
      at = done.state
    }
    const last = steps.at(-1)
    if (last?.do !== 'place' || last.piece !== piece || !sameCell(at.pieces[piece].at ?? [NaN,NaN],last.at) || !solve(at).open)
      fault('stray',state,input,'시범이 완성으로 이어지는 한 수를 놓지 않는다')
  }

  const taps = [
    { type:'hint' }, { type:'turn' },
    ...puzzle.pieces.map((_,piece) => ({ type:'tray', piece })),
    ...puzzle.cells.map(([x,y]) => ({ type:'board', point:[x + 0.5,y + 0.5] }))
  ]
  const start = { state:startPlay(puzzle,mode,after), shadow:{ move:[], lift:[], best:0 } }
  if (solve(start.state).open) start.shadow.best = filled(start.state)
  if (start.state.help.cue) {
    if (mode !== 'cued') fault('fresh',start.state,null,'단서 없이 낸 판이 단서를 보이며 시작한다')
    const { type, piece } = start.state.help.cue
    if (type === 'repick') start.shadow.lift.push(piece)
    else start.shadow.move.push(shapeOf(piece))
  }
  if (start.state.help.extra !== 'none') fault('fresh',start.state,null,'새 판에 추가 도움이 적혀 있다')
  const queue = [start]
  const index = new Map([[keyOf(start),0]])
  const edges = []

  for (let n = 0; n < queue.length; n++) {
    const { state, shadow } = queue[n]
    edges.push([])
    checkState(state)
    if (queue.length > limit) { fault('limit',state,null,`상태가 ${limit}개를 넘는다`); break }
    const pulls = drags === 'none' ? [] : solve(state).drags.filter(({ piece }) => drags === 'all' || state.pieces[piece].at)
    for (const input of [...taps,...pulls]) {
      const result = play(puzzle,state,input)
      const { events } = result
      if (!events.length) {
        if (result.state !== state) fault('idle',state,input,'아무 일도 없는데 상태가 바뀌었다')
        if (input.type === 'hint' && !state.done) fault('silent',state,input,'힌트를 눌러도 아무 도움이 나오지 않는다')
        continue
      }
      const next = result.state
      const helps = helpsIn(events)
      const demo = helps.find(event => event.type === 'demo')
      if (helps.length > 1) fault('crowd',state,input,'한 번의 입력에서 도움이 둘 이상 나왔다')
      if (input.type === 'hint' && helps.length !== 1) fault('silent',state,input,'힌트가 도움 하나를 내지 않았다')
      if (state.done) fault('idle',state,input,'완성한 뒤에 일이 생겼다')

      // 도움 계산은 규칙 엔진의 결과를 그대로 둔다. 시범과 단서가 나온 입력은 모두, 나머지는 군데군데 견준다.
      // 테두리를 넘겼는지는 따로 검사하므로 판 누름은 두 경우를 모두 받는다.
      if (input.type === 'hint') {
        if (Object.keys(rulesOnly(next)).some(name => next[name] !== state[name])) fault('rules',state,input,'힌트가 놀이 상태를 바꿨다')
      } else if (helps.length || n % 4 === 0) {
        const plain = input.type === 'tray' ? [tapTray(rulesOnly(state),input.piece)]
          : input.type === 'turn' ? [tapTurn(puzzle,rulesOnly(state))]
          : input.type === 'drag' ? [drag(puzzle,rulesOnly(state),input.piece,input.corner)]
          : [null,state.help.cue?.cells ?? null].map(outline => tapBoard(puzzle,rulesOnly(state),input.point,outline))
        if (!plain.some(item => same(item.state,rulesOnly(next)))) fault('rules',state,input,'규칙 엔진의 결과와 다르다')
      }
      if (demo) checkDemo(next,input,demo)

      const before = RANK.indexOf(state.help.extra), now = RANK.indexOf(next.help.extra)
      const earned = Math.max(before,...helps.map(event => event.type === 'demo' ? 2 : event.free ? 0 : 1))
      if (now !== earned) fault('extra',state,input,'추가 도움의 구분이 나온 도움과 맞지 않는다')
      if (mode !== 'cued' && helps.some(event => event.free)) fault('extra',state,input,'단서 없이 낸 판에서 세지 않는 단서가 나왔다')

      const placed = events.find(event => event.type === 'placed')
      const rejected = events.some(event => event.type === 'rejected')
      const { open } = solve(next)
      const miss = rejected || Boolean(placed && !open)
      // 완성할 수 있는 채로 전보다 더 채웠으면 앞선 단서를 처음부터 다시 센다.
      // 다시 집어서 더 채운 배치가 됐으면 칸 수만 고친다.
      const most = open ? filled(next) : 0
      let seen = most <= shadow.best ? shadow : placed ? { move:[], lift:[], best:most } : { ...shadow, best:most }
      for (const event of helps) {
        const stuck = event.type === 'cue' ? event.step === 'repick' : !solve(next).open
        const list = stuck ? 'lift' : 'move'
        // 놓는 단서는 모양별로, 집기 안내는 조각별로 이어진다.
        const shape = stuck ? event.piece : shapeOf(event.piece)
        if (event.type === 'demo' && !seen[list].includes(shape)) fault('early',state,input,'앞선 단서 없이 시범이 나왔다')
        if (event.type === 'cue' && !seen[list].includes(shape)) seen = { ...seen, [list]:[...seen[list],shape].sort() }
        if (event.type === 'cue' && event.piece !== next.help.cue?.piece) fault('stray',state,input,'알린 단서와 보이는 단서의 조각이 다르다')
      }

      const node = { state:next, shadow:seen }
      const key = keyOf(node)
      if (!index.has(key)) { index.set(key,queue.length); queue.push(node) }
      edges[n].push({ to:index.get(key), miss, demo:Boolean(demo) })
    }

    // 기준을 넘긴 어긋난 횟수는 결과를 바꾸지 않아야 한다. 위에서 상태를 합쳐 본 근거다.
    if (n % 5 === 0 && !state.done) {
      const more = Object.fromEntries(Object.entries(state.help.misses).map(([name,count]) => [name,count >= after ? count + 3 : count]))
      const bumped = { ...state, help:{ ...state.help, misses:more } }
      for (const input of taps)
        if (!same(play(puzzle,bumped,input).events,play(puzzle,state,input).events)) fault('merge',state,input,'기준을 넘긴 횟수가 결과를 바꾼다')
    }
  }

  // 시범이 나오지 않는 길만 남겼을 때 어긋남이 순환 위에 있으면, 시범 없이 같은 어긋남을 끝없이 되풀이할 수 있다.
  const group = groups(edges.map(list => list.filter(edge => !edge.demo).map(edge => edge.to)))
  edges.forEach((list,n) => {
    for (const edge of list)
      if (edge.miss && !edge.demo && group[n] === group[edge.to])
        fault('stall',queue[n].state,null,'시범에 이르지 않고 어긋남을 되풀이할 수 있다')
  })
  return { states:queue.length, faults }
}

// 서로 오갈 수 있는 상태끼리 같은 번호를 준다(타잔의 방법). 깊이가 깊어 되부르지 않고 쌓아 가며 돈다.
function groups(links) {
  const order = new Array(links.length).fill(-1), low = [], group = new Array(links.length).fill(-1)
  const stack = []
  let count = 0, made = 0
  for (let root = 0; root < links.length; root++) {
    if (order[root] >= 0) continue
    const work = [[root,0]]
    while (work.length) {
      const frame = work.at(-1)
      const [node,at] = frame
      if (!at) { order[node] = low[node] = count++; stack.push(node) }
      if (at < links[node].length) {
        frame[1]++
        const to = links[node][at]
        if (order[to] < 0) work.push([to,0])
        else if (group[to] < 0) low[node] = Math.min(low[node],order[to])
        continue
      }
      if (low[node] === order[node]) {
        for (let item = -1; item !== node;) { item = stack.pop(); group[item] = made }
        made++
      }
      work.pop()
      if (work.length) low[work.at(-1)[0]] = Math.min(low[work.at(-1)[0]],low[node])
    }
  }
  return group
}

// 판 목록을 낸 방식과 기준마다 훑는다. boards는 { name, puzzle, modes? }의 목록이다. 판에 modes가 있으면 그 방식으로만 돈다.
// 돌려주는 faults의 항목에는 어느 판의 어느 방식인지가 where로 붙는다.
// drags는 끌기를 어디까지 넣을지다. 'all' 모든 조각, 'placed' 놓인 조각만(한 손짓의 다시 집기와 놓기), 'none' 누름만.
export function sweepBoards(boards,{ modes = ['plain','cued'], afters = [2], drags = 'all', limit } = {}) {
  const faults = []
  let states = 0
  for (const { name, puzzle, modes:own } of boards) {
    for (const mode of own ?? modes) {
      for (const after of afters) {
        const result = sweepHelp(puzzle,{ mode, after, drags, limit })
        states += result.states
        faults.push(...result.faults.map(item => ({ where:`${name} ${mode} ${after}`, ...item })))
      }
    }
  }
  return { states, faults }
}

// 판 자료 모음(check.js)의 목록에 실린 판을 실제로 내는 방식과 함께 꺼낸다. sweepBoards에 그대로 넘긴다.
// 시범 판은 demo, 함께 하는 판은 cued, 혼자 하는 판은 plain과 받침 판으로 낼 때의 cued, 맛보기 판은 plain이다.
export function servedBoards(collection) {
  const entry = (label,item,modes) => ({ name:`${label} ${item.id}#${item.variant}`, puzzle:boardOf(collection,item), modes })
  return [
    ...collection.steps.flatMap(({ step, demo, guided, solo }) => [
      entry(step,demo,['demo']), entry(step,guided,['cued']),
      ...solo.map(item => entry(step,item,['plain','cued']))
    ]),
    ...collection.tasters.map(item => entry('taster',item,['plain']))
  ]
}
