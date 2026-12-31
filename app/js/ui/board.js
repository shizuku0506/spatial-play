// 판 화면. 놀이 입력을 help.js의 play에 넘기고, 바뀐 상태를 바로 저장한 뒤, 일어난 일을 차례로 보여 준다.
// 화면에 보이는 것은 언제나 draw로 상태에서 다시 그릴 수 있다. 재생이 끊겨도 draw 한 번이면 맞는 모습이 된다.
import { IDLE_NUDGE_SECONDS } from '../core/config.js'
import { hasCell } from '../core/grid.js'
import { beforeDemo, openingDemo, play as handle, restartsIdle } from '../core/help.js'
import { boardOfPlay, record, replaysDemo } from '../core/progress.js'
import { createState, occupancy } from '../core/rules.js'
import { goIcon, handArt, HAND_TIP, hintIcon, homeIcon, lotsArt, turnIcon } from './art.js'
import { applyStep } from './demo.js'
import { leavePlay } from './flow.js'
import { middleOf, playLayout } from './layout.js'
import { accepts, createPlayer } from './player.js'
import { frameArt, hatchArt, outlinePath, sheetSpan, UNIT } from './shapes.js'
import { createStage, place } from './stage.js'

// 움직임의 길이(ms).
const MOVE = 280
const RETURN = 750
const HATCH = 950
const APPEAR = 900
const SETTLE = 520
// 거절된 조각과 화면 끝 사이에 남길 폭(px).
const SHOWN = 6

const NAMES = { one:'한 칸 조각', bar2:'두 칸 막대', bar3:'세 칸 막대', bar4:'네 칸 막대', square:'네모 조각', corner:'꺾인 조각' }

export function mount(root,app) {
  const { board, entry } = boardOfPlay(app.collection,app.state.play)
  const stage = createStage(root,board,entry.tray)
  root.insertAdjacentHTML('beforeend',`
    <div class="cells">${board.cells.map(([x,y]) => `<button class="cell" data-hit="cell" data-cell="${x},${y}"></button>`).join('')}</div>
    <div class="slots">${entry.tray.map(piece => `<button class="slot" data-hit="slot" data-piece="${piece}"></button>`).join('')}</div>
    <div class="frame" hidden></div>
    <svg class="marks" aria-hidden="true"><g class="seat-mark"></g><g class="hatch"></g><g class="arrow"></g></svg>
    <button class="turn" data-hit="turn" aria-label="조각 돌리기" hidden>${turnIcon()}</button>
    <div class="hand" hidden>${handArt()}</div>
    <div class="top-lots">${lotsArt(app.state.today)}</div>
    <button class="stop" data-hit="stop" aria-label="그만하기">${homeIcon()}</button>
    <button class="hint" data-hit="hint" aria-label="도움 보기">${hintIcon()}</button>
    <div class="ask" role="dialog" aria-modal="true" aria-label="그만할까요?" hidden>
      <div class="ask-card"><button class="big-button go-on" data-hit="stay" aria-label="계속하기">${goIcon()}<span>계속</span></button>
      <button class="big-button" data-hit="leave" aria-label="그만하기">${homeIcon()}<span>그만</span></button></div></div>`)
  const find = selector => root.querySelector(selector)
  const [frame,marks,seatMark,hatch,arrow,turn,hand,lots,stopButton,hint,ask] =
    ['.frame','.marks','.seat-mark','.hatch','.arrow','.turn','.hand','.top-lots','.stop','.hint','.ask'].map(find)
  const cells = [...root.querySelectorAll('.cell')]
  const slots = [...root.querySelectorAll('.slot')]
  const player = createPlayer(kind => { root.dataset.busy = kind ?? '' })
  let geometry = null
  // 보여 주는 중이거나 끊긴 시범 { steps, from, help }. 끝까지 보여 주면 비운다.
  // help는 시범을 본 것으로 센 도움이다. 시범이 시작될 때 상태에 적고 비운다. 걸음을 여는 시범에는 없다.
  let demo = null
  let idle = 0

  const game = () => app.state.play.game
  // 돌리기 표시를 가리키는 곳. 화살표 그림이 손에 가리지 않게 아래쪽을 짚는다.
  const turnSpot = piece => {
    const { x, y, width, height } = geometry.slots[piece].turn
    return [x + width * 0.6,y + height * 0.72]
  }
  const pace = ms => app.calm ? 0 : ms

  // 힌트 알림. 기다리는 것만으로는 단서를 열지 않고 버튼이 한 번 움직인 뒤 테두리만 남는다.
  function restIdle() {
    clearTimeout(idle)
    hint.classList.remove('nudge')
    idle = setTimeout(() => {
      if (player.busy || !ask.hidden) return restIdle()
      hint.classList.add('nudge')
    },IDLE_NUDGE_SECONDS * 1000)
  }

  // 조각과 버튼. 시범 중에는 실제 상태 대신 시범의 배치를 넘겨받는다.
  function pose(state,ms = 0) {
    state.pieces.forEach((item,piece) => stage.show(piece,item,{ raised:state.held === piece, ms:pace(ms) }))
    const slot = state.held === null ? null : geometry.slots[state.held]
    turn.hidden = !slot?.turn
    if (slot?.turn) place(turn,slot.turn)
    const owners = occupancy(board,state)
    for (const element of slots) {
      const piece = Number(element.dataset.piece)
      element.hidden = Boolean(state.pieces[piece].at)
      element.setAttribute('aria-pressed',state.held === piece)
      element.setAttribute('aria-label',NAMES[board.pieces[piece].shape])
    }
    for (const element of cells) {
      const [x,y] = element.dataset.cell.split(',').map(Number)
      const owner = owners.get(element.dataset.cell)
      const what = owner === undefined ? '빈칸' : owner === 'fixed' ? '고정된 돌' : `놓인 ${NAMES[board.pieces[owner].shape]}`
      element.setAttribute('aria-label',`${y + 1}줄 ${x + 1}칸, ${what}`)
    }
  }

  // 겉모습이 바뀐 것만 새로 그린다. 새로 나타난 것에만 나타나는 움직임이 붙고, 그런 것이 있으면 appeared가 참이 된다.
  let appeared = false
  function renew(element,key,paint) {
    if (element.dataset.key === key) return
    element.dataset.key = key
    element.classList.remove('appear')
    if (key) {
      paint()
      element.getBoundingClientRect()
      element.classList.add('appear')
      appeared = true
    }
    element.toggleAttribute('hidden',!key)
  }
  const markSeat = spots => renew(seatMark,spots ? String(spots) : '',() => {
    const line = outlinePath(spots,{ inset:4, radius:18 })
    seatMark.innerHTML = `<path class="seat-under" d="${line}"/><path class="seat-line" d="${line}"/>`
  })
  const pointAt = (key,at) => renew(hand,key,() => {
    hand.style.transform = `translate(${at[0]}px,${at[1]}px)`
    hand.style.setProperty('--ms','0ms')
  })

  function drawCue(cue) {
    const move = cue?.type === 'move' ? cue : null
    markSeat(move?.outline ? move.cells : null)
    const shape = move?.frame ? board.pieces[move.piece].shape : null
    renew(frame,shape ? `${shape}/${move.turn}` : '',() => { frame.innerHTML = frameArt(shape,move.turn) })
    if (shape) {
      const [w,h] = sheetSpan(shape).map(count => count * geometry.trayCell)
      const [x,y] = middleOf(geometry.frame)
      const [fw,fh] = move.turn % 2 ? [h,w] : [w,h]
      place(frame,{ x:x - fw / 2, y:y - fh / 2, width:fw, height:fh })
    }
    stage.unpoint()
    const state = game()
    if (cue?.type === 'repick') {
      stage.point(cue.piece,true)
      pointAt(`repick ${cue.piece}`,stage.centerOf(stage.cellsOf(cue.piece,state.pieces[cue.piece])))
    } else if (cue?.point === 'piece') {
      stage.point(cue.piece,true)
      pointAt(`piece ${cue.piece}`,middleOf(geometry.slots[cue.piece]))
    } else if (cue?.point === 'turn') pointAt('turn',turnSpot(cue.piece))
    else if (cue?.point === 'seat') pointAt(`seat ${cue.cells}`,stage.centerOf(cue.cells))
    else pointAt('',null)
  }

  // 단서의 그림이 나타나는 동안에는 힌트만 받지 않는다. 새 단서뿐 아니라 판을 열 때와, 들어서 손이 다음 곳으로 옮겨 갈 때도 같다.
  const showCue = () => player.play('cue',wait => wait(APPEAR))
  function draw(ms = 0) {
    appeared = false
    slide([0,0],0)
    hatch.innerHTML = ''
    arrow.innerHTML = ''
    pose(game(),ms)
    drawCue(game().help.cue)
  }

  // 시범. 손 그림이 실제 조각 위에서 한 걸음씩 해 보인 뒤 지금 상태로 되돌린다.
  // 동작 줄이기에서는 손과 조각이 미끄러지지 않고 걸음마다 멈춘 그림으로 바뀌며, 놓을 곳까지 화살표를 그린다.
  async function runDemo() {
    const { steps, from, help } = demo
    if (help) {
      if (app.follow()) return
      demo.help = null
      app.set(record(app.collection,app.state,{ ...game(), help }))
    }
    let shown = from
    draw()
    drawCue(null)
    pose(shown)
    const home = middleOf(geometry.tray)
    const reach = async (at,wait) => {
      hand.hidden = false
      hand.dataset.key = 'demo'
      hand.classList.remove('appear')
      hand.style.setProperty('--ms',`${pace(620)}ms`)
      hand.style.transform = `translate(${at[0]}px,${at[1]}px)`
      await wait(app.calm ? 900 : 700)
    }
    const press = async wait => {
      hand.classList.add('press')
      await wait(app.calm ? 300 : 200)
      hand.classList.remove('press')
    }
    await player.play('demo',async wait => {
      hand.style.setProperty('--ms','0ms')
      hand.style.transform = `translate(${home[0]}px,${home[1]}px)`
      await wait(500)
      for (const step of steps) {
        if (step.do === 'look') {
          // 남은 틈을 손으로 짚어 보인다.
          markSeat(step.cells)
          await reach(stage.centerOf(step.cells),wait)
          await wait(900)
          markSeat(null)
          continue
        }
        const slot = geometry.slots[step.piece]
        const at = step.do === 'lift' ? middleOf(slot) : step.do === 'turn' ? turnSpot(step.piece)
          : stage.centerOf(step.do === 'place' ? step.cells : stage.cellsOf(step.piece,shown.pieces[step.piece]))
        if (step.do === 'place' && app.calm) drawArrow(middleOf(slot),at)
        await reach(at,wait)
        for (let count = step.times ?? 1; count > 0; count--) {
          await press(wait)
          shown = applyStep(shown,step)
          stage.front(step.piece)
          app.sound.play({ lift:'lift', repick:'lift', turn:'turn', place:'place' }[step.do])
          pose(shown,MOVE)
          await wait(app.calm ? 900 : 560)
        }
        arrow.innerHTML = ''
      }
      await wait(900)
    })
    demo = null
    draw(RETURN)
    if (!app.calm) await player.play('demo',wait => wait(RETURN))
    restIdle()
  }
  // 조각함에서 놓을 곳까지. 손 그림에 가리지 않게 손가락의 왼쪽으로 비켜 그린다.
  function drawArrow([x1,y1],[x2,y2]) {
    const [ox,oy] = geometry.origin.map(value => value + geometry.cell * 0.32)
    const map = (x,y) => [(x - ox) / geometry.cell * UNIT,(y - oy) / geometry.cell * UNIT]
    const from = map(x1,y1), to = map(x2,y2)
    const long = Math.hypot(to[0] - from[0],to[1] - from[1])
    const [dx,dy] = [0,1].map(axis => (to[axis] - from[axis]) / long)
    const tip = [to[0] - dx * 6,to[1] - dy * 6]
    const wing = side => [tip[0] - dx * 34 - dy * 26 * side,tip[1] - dy * 34 + dx * 26 * side]
    const line = `M${from}L${tip}M${wing(1)}L${tip}L${wing(-1)}`
    arrow.innerHTML = `<path class="arrow-under" d="${line}"/><path class="arrow-line" d="${line}"/>`
  }

  // 거절된 조각이 화면 밖으로 나가면 어디가 맞지 않는지 볼 수 없다. 그동안만 화면 전체를 조각이 들어올 만큼 민다.
  function slide([x,y],ms) {
    root.style.transition = ms ? `transform ${ms}ms ease` : 'none'
    root.style.transform = x || y ? `translate(${x}px,${y}px)` : ''
    // 화면의 테두리도 함께 밀리므로 그동안은 자르지 않는다. 바깥(#app)이 화면 끝에서 자른다.
    if (x || y) root.style.overflow = 'visible'
    else if (!ms) root.style.overflow = ''
  }
  function inward({ from, size }) {
    const { width, height, safe } = app.view()
    const [low,high] = [[safe.left + SHOWN,safe.top + SHOWN],[width - safe.right - SHOWN,height - safe.bottom - SHOWN]]
    return [0,1].map(axis => Math.round(Math.max(0,low[axis] - from[axis]) || Math.min(0,high[axis] - from[axis] - size[axis])))
  }

  // 거절. 맞지 않는 칸을 빗금으로 잠깐 보여 준 뒤 조각이 조각함으로 천천히 돌아온다. 든 상태와 방향은 그대로다.
  const showReject = ({ piece, turn:way, at, bad },{ pieces }) => player.play('return',async wait => {
    turn.hidden = true
    stage.front(piece)
    pieces.forEach((item,other) => { if (other !== piece) stage.show(other,item,{ ms:pace(MOVE) }) })
    stage.show(piece,{ turn:way, at },{ ms:pace(MOVE) })
    slide(inward(stage.pieceBox(piece,{ turn:way, at })),pace(MOVE))
    await wait(pace(MOVE))
    hatch.innerHTML = hatchArt(bad)
    await wait(app.calm ? HATCH * 1.6 : HATCH)
    hatch.innerHTML = ''
    slide([0,0],pace(RETURN))
    pose(game(),RETURN)
    app.sound.play('lower')
    await wait(pace(RETURN))
  })

  async function present(events,help) {
    const by = type => events.find(event => event.type === type)
    const rejected = by('rejected'), placed = by('placed'), turned = by('turned'), shown = by('demo')
    const raised = by('lifted') ?? by('repicked')
    if (shown) demo = { steps:shown.steps, from:game(), help }
    if (rejected) await showReject(rejected,game())
    else {
      if (placed ?? raised) stage.front((placed ?? raised).piece)
      const sound = placed ? 'place' : raised ? 'lift' : turned ? 'turn' : by('lowered') ? 'lower' : null
      if (sound) app.sound.play(sound)
    }
    if (by('completed')) {
      draw(MOVE)
      await player.play('finish',wait => wait(SETTLE))
      return app.go('complete')
    }
    if (demo) {
      // 놓거나 집은 모습을 먼저 보고 시범을 본다.
      if (placed || raised) {
        draw(MOVE)
        await player.play('demo',wait => wait(SETTLE))
      }
      return runDemo()
    }
    draw(rejected ? 0 : MOVE)
    if (by('cue')) app.sound.play('cue')
    if (by('cue') || appeared) await showCue()
  }

  function act(input) {
    const { state, events } = handle(board,game(),input)
    if (!events.length) return draw(MOVE)
    // 시범은 시작될 때 본 것으로 센다. 거절된 조각이 돌아오는 동안 닫히면 시범은 나오지 않은 것이다.
    const waits = events.some(event => event.type === 'demo')
    app.set(record(app.collection,app.state,waits ? beforeDemo(game(),state) : state))
    if (restartsIdle(events)) restIdle()
    present(events,state.help)
  }

  // 그만할지 묻는다. 묻는 동안에는 재생을 멈추고 지금 상태를 보여 준다.
  function openAsk() {
    app.cancelTouch()
    player.stop()
    draw()
    ask.hidden = false
    for (const element of root.children) element.inert = element !== ask
    find('[data-hit="stay"]').focus()
  }
  function closeAsk() {
    // 그만을 누르고 있던 손이 창이 닫힌 뒤에 떨어져도 그만두지 않는다.
    app.cancelTouch()
    ask.hidden = true
    for (const element of root.children) element.inert = false
    stopButton.focus()
    // 끊긴 시범은 그 시범 직전 상태에서 처음부터 다시 보여 준다.
    if (demo) runDemo()
    else restIdle()
  }
  const leave = () => leavePlay(app)

  function grab(hit,element,from) {
    const state = game()
    const piece = hit === 'slot' ? Number(element.dataset.piece)
      : hit === 'cell' ? occupancy(board,state).get(element.dataset.cell) : undefined
    if (typeof piece !== 'number') return null
    const { turn:way, at } = state.pieces[piece]
    // 손가락이 조각의 어디를 짚었는지를 지켜 판 크기로 키운다.
    const box = stage.pieceBox(piece,{ turn:way, at })
    const share = [0,1].map(axis => Math.min(1,Math.max(0,(from[axis] - box.from[axis]) / box.size[axis])))
    const full = box.span.map(count => count * geometry.cell)
    let corner = null
    stage.front(piece)
    turn.hidden = true
    return {
      move(point) {
        corner = [0,1].map(axis => point[axis] - share[axis] * full[axis])
        stage.float(piece,corner,way)
      },
      end:() => act({ type:'drag', piece, corner:corner.map((value,axis) => (value - geometry.origin[axis]) / geometry.cell) }),
      cancel:() => draw(MOVE)
    }
  }

  function layout() {
    // 자리를 새로 잡을 때는 조각이 미끄러지지 않는다.
    root.classList.add('still')
    geometry = playLayout(app.view(),board,entry.tray)
    stage.layout(geometry)
    for (const element of cells) {
      const [x,y] = stage.spot(element.dataset.cell.split(',').map(Number))
      place(element,{ x, y, width:geometry.cell, height:geometry.cell })
    }
    for (const element of slots) place(element,geometry.slots[Number(element.dataset.piece)])
    place(marks,geometry.board)
    marks.setAttribute('viewBox',`0 0 ${geometry.board.width / geometry.cell * UNIT} ${geometry.board.height / geometry.cell * UNIT}`)
    place(lots,geometry.lots)
    place(stopButton,geometry.stop)
    place(hint,geometry.hint)
    for (const element of [hand,frame,seatMark]) element.dataset.key = 'stale'
    hand.style.setProperty('--size',`${Math.max(60,geometry.cell * 0.72)}px`)
    hand.style.setProperty('--tip-x',HAND_TIP[0])
    hand.style.setProperty('--tip-y',HAND_TIP[1])
    draw()
    root.getBoundingClientRect()
    root.classList.remove('still')
  }

  // 걸음을 여는 시범은 판의 처음 상태에서 보여 주고, 끝나면 복원한 방향과 든 조각으로 돌아온다.
  if (replaysDemo(app.state.play)) demo = { steps:openingDemo(board), from:createState(board) }
  layout()
  restIdle()
  if (demo) runDemo()
  else if (game().help.cue) showCue()

  return {
    layout() {
      const finishing = app.state.play.applied
      player.stop()
      layout()
      if (finishing) return app.go('complete')
      if (demo && ask.hidden) runDemo()
    },
    close() {
      player.stop()
      clearTimeout(idle)
    },
    // 다 채운 뒤 완료로 넘어가는 사이에 다시 열리면 완료로 간다. 판을 다시 열면 넘어갈 재생이 없어 멈춘다.
    reopen:() => [app.state.play.applied ? 'complete' : 'board'],
    // 그만하기와 뒤로 가기. 바로 나가지 않고 묻고, 묻는 중에는 취소와 같다. 다 채운 뒤에는 묻지 않고 그만을 고른 것으로 본다.
    back() {
      if (app.state.play.applied) return leave()
      ask.hidden ? openAsk() : closeAsk()
    },
    accepts(hit) {
      if (!ask.hidden) return hit === 'stay' || hit === 'leave'
      return accepts(player.busy,hit) && (!app.dragging || hit === 'stop')
    },
    tap(hit,element,point) {
      if (hit === 'stop' || hit === 'stay') return app.back()
      if (hit === 'leave') return leave()
      if (hit === 'hint') {
        // 알림을 보고 눌렀으면 알림은 할 일을 다 했다.
        hint.classList.remove('nudge')
        return act({ type:'hint' })
      }
      if (hit === 'turn') return act({ type:'turn' })
      if (hit === 'slot') return act({ type:'tray', piece:Number(element.dataset.piece) })
      const cell = element.dataset.cell.split(',').map(Number)
      const aimed = point?.map((value,axis) => (value - geometry.origin[axis]) / geometry.cell)
      act({ type:'board', point:aimed && hasCell([cell],aimed.map(Math.floor)) ? aimed : cell.map(value => value + 0.5) })
    },
    grab
  }
}
