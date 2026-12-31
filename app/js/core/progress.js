// 진행 규칙(명세 4·6·7장, 기록 계약 2장). 화면, 저장소, 시계에 기대지 않는 순수 함수다.
//
// 상태 { progress, play, today, tally }. 저장소의 state 키에 통째로 쓰는 것이 이것이다.
//   progress   진행 상태
//     step         지금 걸음. 만든 마지막 걸음의 기준을 채우면 아직 만들지 않은 다음 걸음이 되고, 사다리의 끝을 넘으면 END다
//     far          지금 걸음이었던 적이 있는 가장 뒤 걸음. 그 걸음까지의 장소가 열려 있다
//     steps        걸음마다 { spot, retry, clean, helped, prop, propDone, quits, finished, quit, passed }. 해 보지 않은 걸음은 적지 않는다
//       spot           본 순서에서 멈춘 자리. 다음에 낼 판 { id, variant }이고 해 보지 않았으면 null(시범 판)이다
//       retry          본 순서에서 그만두고 아직 끝내지 않은 판 { id, variant } 또는 null. 그 사이 복습이 spot을 옮겨도 본 순서는 이 판부터 낸다
//       clean, helped  단서 없이 낸 혼자 하는 판 가운데 도움 없이 끝낸 판과 도움이 나온 판의 수
//       prop, propDone 받침 판을 내는 중인지와 이번 받침에서 끝낸 판 수
//       quits          단서 없는 판을 이어 그만둔 수
//       finished, quit 이 걸음의 본 순서에서 끝낸 판 수와 그만둔 판 수. 보호자 표시에 쓴다
//       passed         기준을 채웠는지
//     cycle        완주 뒤 다음에 낼 걸음. 완주한 적이 없으면 null
//     met          만난 배치 ['원판 ID/개정 번호/변형 번호', ...]
//     works        원판 ID마다 가장 최근에 완성한 모양 { rev, variant, placed, fixed }.
//                  placed는 아이가 놓은 조각, fixed는 고정 조각이며 둘 다 [{ shape, turn, at }]다. 판이 바뀌어도 그릴 수 있다
//     sinceReview  지난 복습 뒤 본 순서에서 끝낸 판 수. REVIEW_GAP에서 멈춘다
//   play       진행 중인 판. 없으면 null
//     id, rev, variant   원판 ID, 개정 번호, 변형 번호
//     mode         낸 방식 'demo' | 'cued' | 'plain'. 받침 판은 혼자 하는 판을 'cued'로 낸 것이다
//     cause        낸 까닭 'main'(본 순서) | 'review'(복습, 완주 뒤의 판) | 'replay'(다시 하기) | 'taster'(맛보기)
//     meet         시작할 때 정한 만남 구분 'new' | 'again'. 맛보기는 null
//     applied      결과를 반영했는지. 완성하는 입력과 한 번에 true가 된다
//     game         놀이 상태. 규칙 엔진의 상태에 help가 더해진 것이다.
//                  이 파일은 pieces, turns, rejects, repicks, done과 help.extra('none' | 'cue' | 'demo')만 읽고 나머지는 그대로 둔다
//   today      오늘 고른 판 수와 남은 판 수 { chosen, left }. 본 순서와 복습의 판이 있을 때만 있고 아니면 null
//   tally      집계. tally.js에 있다
//
// 상태를 바꾸는 함수는 받은 상태를 고치지 않고 새 상태를 돌려준다. 돌려준 상태 하나가 한 번의 쓰기다.
// 할 수 없는 때(판이 있는데 놀이를 시작함 등)에는 받은 상태를 그대로 돌려준다.
// open은 (board, mode)를 받아 처음 놀이 상태를 만드는 함수다. 어느 판을 낼지를 여기서 정하므로 함수로 받는다.
// 판 자료 모음은 check.js의 형식이고, 불러온 상태는 reconcile을 거친 것이어야 한다.
import { SHAPES } from '../content/pieces.js'
import { PASS_CLEAN, PROP_BOARDS, PROP_HELPED, PROP_QUITS, REVIEW_GAP, STAY_QUIET } from './config.js'
import { addOutcome, addStart, byBundle, countsPlay, EXTRAS, isRegistered, MEETS, MODES, outcomeOf, registryOf, tallyProblems } from './tally.js'
import { makeVariant, VARIANTS } from './variants.js'

// 사다리의 걸음(명세 2장). 지금 걸음은 만들지 않은 걸음일 수도 있어 판 자료 모음과 따로 둔다.
export const LADDER = ['a1','a2','a3','a4','a5','b1','b2','b3','b4','c1','c2','c3','d1','d2','d3','d4']
export const END = 'end'
export const CAUSES = ['main','review','replay','taster']
const KINDS = { d:'demo', g:'guided', s:'solo' }
const ID = /^[a-d][1-9]-([dgs])[1-9]\d*$/
const BLANK = Object.freeze({ spot:null, retry:null, clean:0, helped:0, prop:false, propDone:0, quits:0, finished:0, quit:0, passed:false })

const rank = step => step === END ? LADDER.length : LADDER.indexOf(step)
const same = (entry,{ id, variant }) => entry.id === id && entry.variant === variant
const listOf = (collection,step) => collection.steps.find(item => item.step === step) ?? null
const puzzleOf = (collection,id) => collection.puzzles.find(item => item.id === id) ?? null
const markOf = ({ id, rev, variant }) => `${id}/${rev}/${variant}`
const bundleOf = ({ id, rev, mode, meet }) => ({ level:id, rev, mode, meet })

export const newProgress = () => ({ step:LADDER[0], far:LADDER[0], steps:{}, cycle:null, met:[], works:{}, sinceReview:0 })
export const newState = () => ({ progress:newProgress(), play:null, today:null, tally:[] })

// 걸음 하나의 진행. 해 보지 않은 걸음은 처음 값이다.
export const stepOf = (progress,step) => progress.steps[step] ?? BLANK
// 이름 순서로 둔다. 생긴 차례로 두면 저장된 글자에 무엇을 먼저 했는지가 남는다.
const sorted = object => Object.fromEntries(Object.entries(object).sort(([a],[b]) => a < b ? -1 : 1))
const withStep = (progress,step,change) =>
  ({ ...progress, steps:sorted({ ...progress.steps, [step]:{ ...stepOf(progress,step), ...change } }) })
// 지금 걸음이 바뀐다. 다음 놀이는 복습 없이 그 걸음에서 시작한다.
const goTo = (progress,step) =>
  ({ ...progress, step, far:rank(step) > rank(progress.far) ? step : progress.far, sinceReview:0 })

// 멈춘 자리가 가리키는 본 순서의 차례 { kind, index }. 그 판이 없어졌으면 종류만 보고 지금의 시범 판, 함께 하는 판, 목록의 처음을 낸다.
function placeOf(list,spot) {
  if (!spot) return { kind:'demo', index:0 }
  if (same(list.demo,spot)) return { kind:'demo', index:0 }
  if (same(list.guided,spot)) return { kind:'guided', index:0 }
  const index = list.solo.findIndex(entry => same(entry,spot))
  return index < 0 ? { kind:KINDS[spot.id.match(ID)?.[1]] ?? 'demo', index:0 } : { kind:'solo', index }
}
// 본 순서에서 이번에 낼 자리. 그만둔 판이 있으면 그 판이 먼저다.
const mainPlace = (list,{ spot, retry }) =>
  placeOf(list,retry && [list.demo,list.guided,...list.solo].some(entry => same(entry,retry)) ? retry : spot)
const entryAt = (list,{ kind, index }) => kind === 'solo' ? list.solo[index] : list[kind]
const spotAfter = (list,{ kind, index }) => {
  const { id, variant } = kind === 'demo' ? list.guided : list.solo[kind === 'guided' ? 0 : (index + 1) % list.solo.length]
  return { id, variant }
}

// 기준을 채운 만든 걸음. 사다리 순서다.
const passedSteps = (collection,progress) =>
  collection.steps.map(item => item.step).filter(step => stepOf(progress,step).passed).sort((a,b) => rank(a) - rank(b))

// 완주 뒤 이번에 낼 걸음. 저장해 둔 차례가 없으면 가장 앞 걸음부터다.
function cycleStep(collection,progress) {
  const steps = passedSteps(collection,progress)
  return steps.find(step => progress.cycle !== null && rank(step) >= rank(progress.cycle)) ?? steps[0] ?? null
}

// 걸음의 혼자 하는 판 목록에서 멈춘 자리의 판을 단서 없이 낸다. 복습 판과 완주 뒤의 판이다.
function soloPlan(collection,progress,step) {
  const list = listOf(collection,step)
  const place = placeOf(list,stepOf(progress,step).spot)
  const index = place.kind === 'solo' ? place.index : 0
  return { step, kind:'solo', index, entry:list.solo[index], mode:'plain', cause:'review' }
}

// 다음에 낼 판 { step, kind, index, entry, mode, cause }. first는 한 번 놀이의 첫 판인지다. 낼 판이 없으면 null.
// 다시 하기와 맛보기는 startReplay와 startTaster가 따로 정한다.
export function nextBoard(collection,progress,first = false) {
  const list = listOf(collection,progress.step)
  if (!list) {
    const step = cycleStep(collection,progress)
    return step && soloPlan(collection,progress,step)
  }
  if (first && progress.sinceReview >= REVIEW_GAP) {
    // 기준을 채운 앞선 걸음 가운데 가장 가까운 걸음. 없으면 복습을 건너뛴다.
    const back = passedSteps(collection,progress).filter(step => rank(step) < rank(list.step)).at(-1)
    if (back) return soloPlan(collection,progress,back)
  }
  const mine = stepOf(progress,list.step)
  const place = mainPlace(list,mine)
  const mode = place.kind === 'demo' ? 'demo' : place.kind === 'guided' || mine.prop ? 'cued' : 'plain'
  return { step:list.step, ...place, entry:entryAt(list,place), mode, cause:'main' }
}

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const isCount = value => Number.isSafeInteger(value) && value >= 0
const isCell = value => Array.isArray(value) && value.length === 2 && value.every(Number.isSafeInteger)
const isTurn = value => [0,1,2,3].includes(value)
const isId = value => typeof value === 'string' && ID.test(value)

// 놀이 상태의 형식. help는 extra만 보고 나머지는 모르는 채로 둔다.
export function isGame(game) {
  return isObject(game) && Array.isArray(game.pieces) && game.pieces.length > 0 &&
    game.pieces.every(item => isObject(item) && isTurn(item.turn) && (item.at === null || isCell(item.at)) &&
      typeof item.preset === 'boolean') &&
    (game.held === null || Number.isInteger(game.held) && game.pieces[game.held]?.at === null) &&
    [game.turns,game.rejects,game.repicks].every(isCount) && typeof game.done === 'boolean' &&
    isObject(game.help) && EXTRAS.includes(game.help.extra)
}

const needGame = game => {
  if (!isGame(game)) throw new TypeError('놀이 상태의 형식이 맞지 않는다. 규칙 엔진의 상태에 help.extra가 있어야 한다')
  return game
}

// 판을 시작한다. started, 만남 구분, 만난 배치, 진행 중인 판을 함께 만들고 복습 판이면 자리도 함께 옮긴다.
function begin(collection,state,plan,open,today) {
  const puzzle = puzzleOf(collection,plan.entry.id)
  const board = puzzle && makeVariant(puzzle,plan.entry.variant)
  if (!board) return state
  const taster = plan.cause === 'taster'
  const mark = markOf({ ...puzzle, variant:plan.entry.variant })
  const known = state.progress.met.includes(mark)
  const play = {
    id:puzzle.id, rev:puzzle.rev, variant:plan.entry.variant, mode:plan.mode, cause:plan.cause,
    meet:taster ? null : known ? 'again' : 'new', applied:false, game:needGame(open(board,plan.mode))
  }
  // 맛보기는 진행 중인 판만 만든다.
  if (taster) return { ...state, play, today:null }
  let progress = known ? state.progress : { ...state.progress, met:[...state.progress.met,mark].sort() }
  if (plan.cause === 'review') {
    // 판을 시작할 때 그 목록의 자리가 나아가며 그만둬도 되풀이하지 않는다.
    progress = withStep(progress,plan.step,{ spot:spotAfter(listOf(collection,plan.step),plan) })
    if (listOf(collection,progress.step)) progress.sinceReview = 0
    else {
      const steps = passedSteps(collection,progress)
      progress.cycle = steps[(steps.indexOf(plan.step) + 1) % steps.length]
    }
  }
  return { ...state, progress, play, today, tally:addStart(state.tally,bundleOf(play)) }
}

// 지도의 시작 대상에서 판 수를 골라 한 번 놀이를 시작한다. 복습 판은 여기서만 끼운다.
export function startSession(collection,state,count,open) {
  if (state.play || !Number.isInteger(count) || count < 1) return state
  const plan = nextBoard(collection,state.progress,true)
  return plan ? begin(collection,state,plan,open,{ chosen:count, left:count }) : state
}

const tasterAfter = (collection,play) => {
  const index = collection.tasters.findIndex(entry => same(entry,play))
  return index < 0 ? null : collection.tasters[index + 1] ?? null
}

// 보호자 화면에서 맛보기 판을 연다. index는 0부터다. 결과를 남기지 않는다.
export function startTaster(collection,state,index,open) {
  const entry = collection.tasters[index]
  return state.play || !entry ? state : begin(collection,state,{ entry, mode:'plain', cause:'taster' },open,null)
}

// 목록에서 그 원판과 변형을 쓰는 항목. 조각함 순서를 여기서 얻는다. 맛보기 목록은 보지 않는다.
export function entryOf(collection,id,variant) {
  for (const { demo, guided, solo } of collection.steps) {
    const found = [demo,guided,...solo].find(entry => same(entry,{ id, variant }))
    if (found) return found
  }
  return null
}

// 장소의 작품을 다시 할 수 있는지. 개정이 다르거나 없어진 배치는 다시 보기만 된다.
export function canReplay(collection,progress,id) {
  const work = progress.works[id]
  return Boolean(work) && puzzleOf(collection,id)?.rev === work.rev && Boolean(entryOf(collection,id,work.variant))
}

// 장소에서 고른 다시 하기. 가장 최근에 완성한 배치를 처음 상태에서 단서 없이 낸다.
export function startReplay(collection,state,id,open) {
  if (state.play || !canReplay(collection,state.progress,id)) return state
  const entry = entryOf(collection,id,state.progress.works[id].variant)
  return begin(collection,state,{ entry, mode:'plain', cause:'replay' },open,null)
}

// 진행 중인 판의 실제 판과 목록 항목 { board, entry }. 판이 없어졌거나 개정이 바뀌었거나 목록에서 빠졌으면 null.
export function boardOfPlay(collection,play) {
  const puzzle = puzzleOf(collection,play.id)
  if (!puzzle || puzzle.rev !== play.rev) return null
  const entry = play.cause === 'taster'
    ? collection.tasters.find(item => same(item,play)) : entryOf(collection,play.id,play.variant)
  const board = entry && makeVariant(puzzle,play.variant)
  return board && board.pieces.length === play.game.pieces.length ? { board, entry } : null
}

// 기준을 채웠다. 세는 값을 비우고 멈춘 자리와 표시만 남긴 뒤 사다리의 다음 차례로 간다. 만들지 않은 걸음이어도 같다.
function pass(progress,step,mine) {
  return goTo(withStep(progress,step,{ ...BLANK, spot:mine.spot, passed:true }),LADDER[rank(step) + 1] ?? END)
}

// 본 순서의 판을 끝냈다. 종류와 상관없이 자리가 나아가고, 세는 것은 단서 없이 낸 혼자 하는 판과 받침 판뿐이다.
function finishMain(collection,progress,play) {
  const { step } = puzzleOf(collection,play.id)
  const list = listOf(collection,step)
  const place = placeOf(list,play)
  const before = stepOf(progress,step)
  // 그만둔 판을 끝낸 사이에 복습이 자리를 앞으로 옮겼으면 그 자리를 그대로 쓴다.
  const moved = before.retry && before.spot && !same(before.spot,play)
  const mine = { ...before, spot:moved ? before.spot : spotAfter(list,place), retry:null, finished:before.finished + 1, quits:0 }
  const counted = { ...progress, sinceReview:Math.min(REVIEW_GAP,progress.sinceReview + 1) }
  if (place.kind !== 'solo') return withStep(counted,step,mine)
  if (play.mode === 'cued') {
    // 받침 판은 추가 도움이 나왔어도 끝낸 것으로 센다.
    const propDone = mine.propDone + 1
    return withStep(counted,step,propDone < PROP_BOARDS ? { ...mine, propDone } : { ...mine, prop:false, propDone:0 })
  }
  const helped = play.game.help.extra !== 'none'
  const clean = mine.clean + (helped ? 0 : 1)
  const aided = mine.helped + (helped ? 1 : 0)
  if (clean >= PASS_CLEAN) return pass(counted,step,mine)
  if (aided >= PROP_HELPED) return withStep(counted,step,{ ...mine, clean:0, helped:0, prop:true, propDone:0 })
  return withStep(counted,step,{ ...mine, clean, helped:aided })
}

// 본 순서의 판을 그만뒀다. 자리는 그대로다. 단서 없는 판을 이어 그만두면 같은 판부터 받침 판으로 내며 걸음을 여는 두 수는 그대로 둔다.
function quitMain(collection,progress,play) {
  const { step, kind } = puzzleOf(collection,play.id)
  const before = stepOf(progress,step)
  const mine = { ...before, retry:{ id:play.id, variant:play.variant }, quit:before.quit + 1 }
  if (kind !== 'solo' || play.mode !== 'plain') return withStep(progress,step,mine)
  const quits = mine.quits + 1
  return withStep(progress,step,quits < PROP_QUITS ? { ...mine, quits } : { ...mine, quits:0, prop:true, propDone:0 })
}

const shapeOf = (board,game) => ({
  placed:game.pieces.flatMap(({ turn, at },i) => at ? [{ shape:board.pieces[i].shape, turn, at:[...at] }] : []),
  fixed:board.fixed.map(({ shape, turn, at }) => ({ shape, turn, at:[...at] }))
})

// 놀이 상태가 바뀔 때마다 부른다. 완성한 입력이면 집계, 진도, 작품, 남은 판 수를 함께 반영하고 반영했다는 표시를 남긴다.
// 이미 반영한 판과 아무 일도 없던 입력(받은 놀이 상태 그대로)에서는 받은 상태를 돌려주므로 완료가 두 번 세어지지 않는다.
export function record(collection,state,game) {
  const { play } = state
  if (!play || play.applied || game === play.game) return state
  if (!needGame(game).done) return { ...state, play:{ ...play, game } }
  const done = { ...play, game, applied:true }
  if (play.cause === 'taster') return { ...state, play:done }
  const { board } = boardOfPlay(collection,done)
  const works = sorted({ ...state.progress.works, [play.id]:{ rev:play.rev, variant:play.variant, ...shapeOf(board,game) } })
  const progress = play.cause === 'main' ? finishMain(collection,state.progress,done) : state.progress
  return {
    ...state, play:done, progress:{ ...progress, works },
    today:state.today && { ...state.today, left:state.today.left - 1 },
    tally:addOutcome(state.tally,bundleOf(play),outcomeOf(game))
  }
}

// 판을 떠난다. 끝내지 않은 판이면 그만둔 판 1회로 반영하고, 이미 끝낸 판(완료 장면과 고르는 화면의 그만, 마무리,
// 다시 하기 뒤 장소로 돌아감)이면 그만둔 횟수에 넣지 않는다. 어느 쪽이든 진행 중인 판과 남은 판 수를 비운다.
export function stop(collection,state) {
  const { play } = state
  if (!play) return state
  const cleared = { ...state, play:null, today:null }
  if (play.applied || play.cause === 'taster') return cleared
  return {
    ...cleared,
    progress:play.cause === 'main' ? quitMain(collection,state.progress,play) : state.progress,
    tally:addOutcome(state.tally,bundleOf(play),outcomeOf(play.game))
  }
}

// 완료 장면 뒤에 갈 곳. 'choose'(하나 더와 그만을 고름) | 'wrap'(마무리 장면 뒤 지도) | 'place'(그 장소). 끝낸 판이 없으면 null.
export function afterComplete(collection,state) {
  const { play, today } = state
  if (!play?.applied) return null
  if (play.cause === 'replay') return 'place'
  if (play.cause === 'taster') return tasterAfter(collection,play) ? 'choose' : 'wrap'
  return today.left > 0 && nextBoard(collection,state.progress) ? 'choose' : 'wrap'
}

// 하나 더. 끝낸 판을 새 판으로 바꾼다. 걸음이 열렸으면 여기서 새 걸음으로 넘어간다. 맛보기는 남은 다음 판을 낸다.
export function more(collection,state,open) {
  const { play } = state
  if (afterComplete(collection,state) !== 'choose') return state
  if (play.cause === 'taster')
    return begin(collection,state,{ entry:tasterAfter(collection,play), mode:'plain', cause:'taster' },open,null)
  return begin(collection,state,nextBoard(collection,state.progress),open,state.today)
}

// 보호자가 지금 할 걸음을 옮긴다. 만든 걸음만 고를 수 있고 이미 지금 걸음이면 아무것도 바뀌지 않는다.
// 원래 걸음의 상태는 그대로 남고 다음 놀이는 복습 없이 그 걸음에서 시작한다.
export function moveTo(collection,state,step) {
  const { progress } = state
  if (state.play || !listOf(collection,step) || step === progress.step) return state
  return { ...state, progress:goTo(progress,step) }
}

// 열린 장소의 걸음. 만든 걸음 가운데 far까지다. 보호자가 걸음을 되돌려도 줄지 않는다.
export const openSteps = (collection,progress) =>
  collection.steps.map(item => item.step).filter(step => rank(step) <= rank(progress.far))

// 지금 걸음에 머문 정도. flag가 보호자 버튼의 표시다. 완주 뒤에는 표시가 없다.
//   played, quit   이 걸음의 본 순서에서 한 판 수와 그중 도중에 그만둔 판 수
//   next, prev     보호자가 열 수 있는 만든 다음 걸음과 앞 걸음. 없으면 null
export function stayOf(collection,progress) {
  const made = collection.steps.map(item => item.step).sort((a,b) => rank(a) - rank(b))
  const { finished, quit } = stepOf(progress,progress.step)
  return {
    flag:made.includes(progress.step) && finished + quit > STAY_QUIET,
    played:finished + quit, quit,
    next:made.find(step => rank(step) > rank(progress.step)) ?? null,
    prev:made.filter(step => rank(step) < rank(progress.step)).at(-1) ?? null
  }
}

// 장소에 남은 작품 [{ id, rev, variant, placed, fixed }]. 시범, 함께, 혼자 하는 판의 일련번호 순이다.
export function worksOf(progress,step) {
  const order = id => {
    const [,kind,serial] = id.match(/-([dgs])(\d+)$/)
    return 'dgs'.indexOf(kind) * 1e6 + Number(serial)
  }
  return Object.entries(progress.works).filter(([id]) => id.startsWith(`${step}-`))
    .map(([id,work]) => ({ id, ...work })).sort((a,b) => order(a.id) - order(b.id))
}

// 다시 열 때의 화면. 끝내지 않은 판이 있으면 'board', 결과를 반영한 판이 남아 있으면 'complete', 없으면 'map'.
export const screenOf = state => !state.play ? 'map' : state.play.applied ? 'complete' : 'board'

// 걸음을 여는 시범을 다시 보여 줄 판인지. 시범 판을 다시 열었을 때 아이가 놓은 조각이 없으면 다시 보여 준다.
export const replaysDemo = play =>
  play.mode === 'demo' && !play.applied && play.game.pieces.every(item => !item.at || item.preset)

const isSeat = value => isObject(value) && typeof value.shape === 'string' && Object.hasOwn(SHAPES,value.shape) &&
  isTurn(value.turn) && isCell(value.at)
const isWork = value => isObject(value) && Number.isInteger(value.rev) && value.rev > 0 && VARIANTS.includes(value.variant) &&
  [value.placed,value.fixed].every(list => Array.isArray(list) && list.every(isSeat))
const isSpot = value => value === null || isObject(value) && isId(value.id) && VARIANTS.includes(value.variant)
const isStep = value => isObject(value) && isSpot(value.spot) && isSpot(value.retry ?? null) &&
  ['clean','helped','propDone','quits','finished','quit'].every(name => isCount(value[name])) &&
  typeof value.prop === 'boolean' && typeof value.passed === 'boolean'
const isPlace = value => LADDER.includes(value) || value === END

function isProgress(value) {
  return isObject(value) && isPlace(value.step) && isPlace(value.far) && rank(value.far) >= rank(value.step) &&
    isObject(value.steps) && Object.entries(value.steps).every(([step,item]) => LADDER.includes(step) && isStep(item)) &&
    (value.cycle === null || LADDER.includes(value.cycle)) &&
    Array.isArray(value.met) && value.met.every(mark => typeof mark === 'string') && new Set(value.met).size === value.met.length &&
    isObject(value.works) && Object.entries(value.works).every(([id,work]) => isId(id) && isWork(work)) &&
    isCount(value.sinceReview)
}

function isPlay(value) {
  return isObject(value) && isId(value.id) && Number.isInteger(value.rev) && value.rev > 0 && VARIANTS.includes(value.variant) &&
    MODES.includes(value.mode) && CAUSES.includes(value.cause) && (value.cause === 'main' || value.mode === 'plain') &&
    (value.cause === 'taster' ? value.meet === null : MEETS.includes(value.meet)) &&
    isGame(value.game) && value.applied === value.game.done
}

// 저장된 자료가 상태의 형식인지. 맞지 않으면 버리고 처음 상태로 시작한다. 판 자료 모음과 맞는지는 reconcile이 본다.
export function isState(value) {
  if (!isObject(value) || !isProgress(value.progress) || tallyProblems(value.tally).length) return false
  const { play, today } = value
  if (play === null) return today === null
  if (!isPlay(play)) return false
  if (play.cause === 'replay' || play.cause === 'taster') return today === null
  // 끝내지 않은 판이 있으면 남은 판이 하나는 있다.
  return isObject(today) && isCount(today.left) && isCount(today.chosen) && today.chosen >= 1 &&
    today.left <= today.chosen && today.left >= (play.applied ? 0 : 1)
}

const only = (names,value) => Object.fromEntries(names.map(name => [name,value[name]]))
// 만난 배치의 이름이 형식에 맞고 등록된 원판의 것인지.
function isMark(registry,mark) {
  const [id,rev,variant,more] = mark.split('/')
  return more === undefined && isId(id) && isRegistered(registry,id,Number(rev)) && VARIANTS.includes(Number(variant)) &&
    mark === markOf({ id, rev:Number(rev), variant:Number(variant) })
}
// 허용한 필드와 등록된 원판의 줄만 남기고 차례를 고른다. 모르는 필드나 문장이 다음 쓰기에 섞이지 않게 하기 위해서다.
// 작품은 판이 없어져도 그대로 둔다. help의 필드는 그것을 아는 help.js가 본다(reconcile의 fits).
function tidy(collection,{ progress, play, today, tally }) {
  const registry = registryOf(collection)
  const seats = list => list.map(seat => only(['shape','turn','at'],seat))
  const spot = value => value ? only(['id','variant'],value) : null
  return {
    progress:{
      ...only(['step','far'],progress),
      steps:sorted(Object.fromEntries(Object.entries(progress.steps).map(([step,item]) =>
        [step,{ ...only(Object.keys(BLANK),item), spot:spot(item.spot), retry:spot(item.retry) }]))),
      cycle:progress.cycle, met:progress.met.filter(mark => isMark(registry,mark)).sort(),
      works:sorted(Object.fromEntries(Object.entries(progress.works).map(([id,work]) =>
        [id,{ ...only(['rev','variant'],work), placed:seats(work.placed), fixed:seats(work.fixed) }]))),
      sinceReview:progress.sinceReview
    },
    play:play && { ...only(['id','rev','variant','mode','cause','meet','applied'],play), game:{
      pieces:play.game.pieces.map(item => only(['turn','at','preset'],item)),
      ...only(['held','turns','rejects','repicks','done','help'],play.game)
    } },
    today:today && only(['chosen','left'],today),
    tally:tally.filter(({ level, rev }) => isRegistered(registry,level,rev)).sort(byBundle)
  }
}

// 불러온 상태를 지금의 판 자료 모음에 맞춘다.
// - 허용하지 않은 필드와 등록되지 않은 원판의 줄은 버린다(tidy).
// - 개정이 바뀌었거나 없어진 판의 진행 중인 배치는 버린다. 완료로도 그만둠으로도 세지 않고 남은 판 수를 비운다.
//   결과를 이미 반영한 판도 그릴 판이 없으므로 비우며, 반영한 결과는 그대로 남는다.
// - 진행 중인 판의 배치나 도움이 그 판과 맞지 않거나(fits) 집계에 그 판의 시작이 없으면 그 판만 같은 식으로 비운다.
//   작품과 진도는 멀쩡하므로 지우지 않는다. 그대로 열면 판을 그리다 멈추거나 다음 저장에서 집계가 어긋난다.
// - 지금 걸음이 만들지 않은 걸음인데 돌아가며 낼 걸음도 없으면 만든 첫 걸음으로 옮긴다. 낼 판이 없는 채로 두지 않기 위해서다.
// 멈춘 자리는 판을 낼 때마다 원판 ID와 변형 번호로 다시 찾으므로 여기서 고치지 않는다.
// fits는 (board, game)을 받아 놀이 상태가 그 판의 것인지 답하는 함수다. 화면은 help.js의 fitsBoard를 넘긴다.
export function reconcile(collection,given,fits = () => true) {
  const state = tidy(collection,given)
  const { play } = state
  const found = play && boardOfPlay(collection,play)
  const sound = found && fits(found.board,play.game) && (play.cause === 'taster' || countsPlay(state.tally,bundleOf(play),play.applied))
  const kept = play && !sound ? { ...state, play:null, today:null } : state
  if (nextBoard(collection,kept.progress) || !collection.steps.length) return kept
  return { ...kept, progress:goTo(kept.progress,collection.steps[0].step) }
}
