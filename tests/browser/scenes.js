// 특정 판을 여는 도구. 제품 코드에 통로를 만들지 않고, core 함수로 만든 합성 상태를 앱보다 먼저 저장소에 넣는다.
import { COLLECTION } from '../../app/js/content/puzzles.js'
import { cellsAt } from '../../app/js/core/grid.js'
import { play, startPlay } from '../../app/js/core/help.js'
import { boardOfPlay, isState, LADDER, moveTo, newState, record, startSession, startTaster } from '../../app/js/core/progress.js'
import { snap } from '../../app/js/core/rules.js'
import { nextMoves } from '../../app/js/core/solve.js'
import { boardOf } from '../../app/js/core/variants.js'
import { newSettings, SETTINGS_KEY, STATE_KEY } from '../../app/js/core/store.js'
import { sleep, until } from './driver.js'

const act = (state,input) => record(COLLECTION,state,play(boardOfPlay(COLLECTION,state.play).board,state.play.game,input).state)

// 걸음 목록의 판 하나를 연 상태. which는 'demo' | 'guided' | 혼자 하는 판의 차례다. mode를 넘기면 받침 판처럼 낸다.
export function boardState(step,which,{ inputs = [], mode, count = 3, helpAt } = {}) {
  let state = moveTo(COLLECTION,newState(),step)
  const list = COLLECTION.steps.find(item => item.step === step)
  const entry = typeof which === 'number' ? list.solo[which] : list[which]
  const spot = which === 'demo' ? null : { id:entry.id, variant:entry.variant }
  const blank = { spot, retry:null, clean:0, helped:0, prop:mode === 'cued', propDone:0, quits:0, finished:0, quit:0, passed:false }
  state = { ...state, progress:{ ...state.progress, steps:{ [step]:blank } } }
  state = startSession(COLLECTION,state,count,(board,how) => startPlay(board,how,helpAt))
  return checked(inputs.reduce(act,state))
}
export const tasterState = (index,inputs = []) =>
  checked(inputs.reduce(act,startTaster(COLLECTION,newState(),index,(board,mode) => startPlay(board,mode))))
// 풀이로 가는 다음 입력 하나. 막힌 배치면 놓인 조각을 다시 집는다. 자리는 core의 풀이 탐색이 정한다.
function nextInput(board,state) {
  const moves = nextMoves(board,state)
  const move = moves.find(({ piece }) => piece === state.held) ?? moves[0]
  const press = ([x,y]) => ({ type:'board', point:[x + 0.5,y + 0.5] })
  if (!move) {
    const stuck = state.pieces.findIndex(({ at }) => at)
    return press(cellsAt(board.pieces[stuck].shape,state.pieces[stuck].turn,state.pieces[stuck].at)[0])
  }
  if (state.held !== move.piece) return { type:'tray', piece:move.piece }
  if (move.spins) return { type:'turn' }
  return move.cells.map(press).find(({ point }) => String(snap(board,state,move.piece,point).at) === String(move.at))
}
function solved(board) {
  let state = startPlay(board,'plain')
  while (!state.done) state = play(board,state,nextInput(board,state)).state
  return state
}
// 끝낸 판이 있는 지도의 상태. step은 지금 걸음, made는 작품이 있는 원판을 고르는 함수나 ID 목록이다. rev를 바꾸면 다시 할 수 없는 작품이 된다.
export function villageState(step = 'a1',made = [],{ rev = 1 } = {}) {
  const wanted = typeof made === 'function' ? made : id => made.includes(id)
  const start = newState()
  const at = { spot:null, retry:null, clean:0, helped:0, prop:false, propDone:0, quits:0, finished:0, quit:0, passed:true }
  const steps = LADDER.slice(0,LADDER.indexOf(step)).filter(item => COLLECTION.steps.some(list => list.step === item))
  const works = Object.fromEntries(COLLECTION.steps.flatMap(({ demo, guided, solo }) => [demo,guided,...solo]).filter(({ id }) => wanted(id)).map(entry => {
    const board = boardOf(COLLECTION,entry)
    const { pieces } = solved(board)
    return [entry.id,{ rev, variant:entry.variant, fixed:board.fixed,
      placed:pieces.flatMap(({ turn, at:spot },i) => spot ? [{ shape:board.pieces[i].shape, turn, at:spot }] : []) }]
  }))
  return checked({ ...start, progress:{ ...start.progress, step, far:step, works,
    steps:Object.fromEntries(steps.map(item => [item,at])) } })
}
function checked(state) {
  if (!isState(JSON.parse(JSON.stringify(state)))) throw new Error('합성 상태의 형식이 맞지 않음')
  return state
}

// 앱이 읽기 전에 저장소를 채우는 글. 새로고침 때 다시 덮어쓰지 않도록 비어 있을 때만 넣는다.
export const seed = (state,settings = {}) => `try {
  if (!localStorage.getItem('${STATE_KEY}')) localStorage.setItem('${STATE_KEY}',${JSON.stringify(JSON.stringify(state))})
  if (!localStorage.getItem('${SETTINGS_KEY}')) localStorage.setItem('${SETTINGS_KEY}',${JSON.stringify(JSON.stringify({ ...newSettings(), ...settings }))})
} catch {}`
export const saved = page => page.run(key => JSON.parse(localStorage.getItem(key)),STATE_KEY)

export const cell = (x,y) => `[data-cell="${x},${y}"]`
export const slot = piece => `.slot[data-piece="${piece}"]`
export const center = ({ x, y, width, height }) => [x + width / 2,y + height / 2]

// 판을 연 새 화면. 저장소는 화면마다 따로다. state가 null이면 저장소가 빈 채로 연다. before는 앱보다 먼저 돌릴 글이다.
// 열어 둔 화면이 쌓이면 Chrome이 접촉에 답하지 않는 때가 있어, 새 화면을 앞으로 가져오고 검사마다 closePages로 닫는다.
const pages = new Set()
export const closePage = (page,options) => { pages.delete(page); return page.close(options) }
export async function closePages() {
  for (const page of [...pages]) await closePage(page)
}
export async function openBoard(browser,url,state,{ settings, before = '', ...options } = {}) {
  const page = await browser.page({ fresh:true, before:`${before}\n${state ? seed(state,settings) : ''}`, ...options })
  pages.add(page)
  await page.front()
  await page.goto(url)
  return page
}
// 같은 저장소로 화면을 하나 더 연다. 닫았다 다시 여는 검사와 두 탭 검사에 쓴다. 먼저 닫는 화면은 closePage(page,{ keep:true })로 닫는다.
export async function openAgain(browser,url,{ context },options) {
  const page = await browser.page({ context, ...options })
  pages.add(page)
  await page.front()
  await page.goto(url)
  return page
}
// 재생이 끝날 때까지. 재생하는 것은 화면의 data-busy에 적힌다.
export const rest = page => until(() => page.run(() => !document.querySelector('.screen').dataset.busy),'재생이 끝나기',20000)
export const busy = (page,kind) => until(() => page.run(want => document.querySelector('.screen').dataset.busy === want,kind),`${kind} 재생`)
export const game = async page => (await saved(page)).play.game
// 저장된 놀이 상태가 조건에 맞을 때까지 기다려 돌려준다.
export async function gameWhen(page,fits,what) {
  let now
  await until(async () => fits(now = await game(page)),what)
  return now
}
export const heldIs = (page,piece) => gameWhen(page,({ held }) => held === piece,`${piece} 들기`)
export const middleOf = async (page,selector) => center(await until(() => page.box(selector),selector))

// 칸과 조각을 눌러 지금 판을 끝낸다. 놓을 자리는 core의 풀이 탐색이 정하고 누르는 것은 실제 화면이다. placed를 넘기면 조각을 그만큼 놓았을 때 멈춘다.
export async function solveByTap(page,placed = Infinity) {
  for (let guard = 0; guard < 30; guard++) {
    const { play:now } = await saved(page)
    if (now.applied || now.game.pieces.filter(({ at, preset }) => at && !preset).length >= placed) return now
    await rest(page)
    const { board } = boardOfPlay(COLLECTION,now)
    const before = JSON.stringify(now.game)
    const { type, piece, point } = nextInput(board,now.game)
    await page.tap(type === 'tray' ? slot(piece) : type === 'turn' ? '.turn' : cell(...point.map(Math.floor)))
    await gameWhen(page,next => JSON.stringify(next) !== before,`${now.id} 누름`)
  }
  throw new Error('판을 끝내지 못함')
}

// 저장하지 못하는 화면에서 state의 판을 끝낸다. 저장된 상태를 읽을 수 없어 같은 입력을 core에도 넣어 가며 다음 누름을 정한다. 돌리지 않는 판에만 쓴다.
export async function solveUnsaved(page,state) {
  const { board } = boardOfPlay(COLLECTION,state.play)
  let now = state.play.game
  while (!now.done) {
    await rest(page)
    const input = nextInput(board,now)
    await page.tap(input.type === 'tray' ? slot(input.piece) : cell(...input.point.map(Math.floor)))
    now = play(board,now,input).state
    await until(() => page.run((held,placed) => (document.querySelector('.slot[aria-pressed="true"]')?.dataset.piece ?? null) === held &&
      document.querySelectorAll('.slot[hidden]').length === placed,now.held === null ? null : String(now.held),now.pieces.filter(({ at }) => at).length),'누름이 화면에 보이기')
  }
}

// 장면의 시계만 줄이는 글. before에 넣는다. 차례와 입력 막기는 그대로다.
export const FAST = 'const wait = setTimeout; window.setTimeout = (run,ms,...rest) => wait(run,ms / 5,...rest)'
// 화면이나 버튼이 나타나고, 앱이 이어 누른 손으로 보는 시간까지 지날 때까지.
export const button = async (page,selector) => { await until(() => page.box(selector),selector); await sleep(400) }
export const onto = (page,name) => button(page,`.${name}-screen`)
export const quit = async page => { await page.tap('.stop'); await page.tap('[data-hit="leave"]') }

// 한 단추를 누른 채 두고, 다른 일을 한 뒤 늦게 뗀다. 취소한 뒤에 떨어진 손이 옛 단추를 확정하지 않는지 볼 때 쓴다.
export async function holding(page,selector,during) {
  const [x,y] = await middleOf(page,selector)
  await page.touch('touchStart',[[x,y,1]])
  await during(async other => {
    const at = await middleOf(page,other)
    await page.touch('touchStart',[[...at,2]])
    await page.touch('touchEnd',[[...at,2]])
  })
  await sleep(500)
  await page.touch('touchEnd')
  await sleep(150)
}
