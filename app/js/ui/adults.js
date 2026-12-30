// 어른이 보는 화면(잠금, 보호자 화면)이 함께 쓰는 순수 계산. 화면과 저장소를 모른다.
import { totals } from '../core/tally.js'

// 잠금 문제(명세 10장). 글로 적은 간단한 셈이고 숫자판으로 답한다. 수를 숫자가 아니라 글자로 적어 읽을 수 있어야 풀린다.
const DIGITS = ['','일','이','삼','사','오','육','칠','팔','구']

// 1부터 99까지의 수를 한자어로 읽은 글. 열 이상은 십을 앞세운다.
export function sino(count) {
  if (!Number.isInteger(count) || count < 1 || count > 99) throw new RangeError(`읽을 수 없는 수: ${count}`)
  const tens = Math.floor(count / 10)
  return `${tens > 1 ? DIGITS[tens] : ''}${tens ? '십' : ''}${DIGITS[count % 10]}`
}

// random은 0 이상 1 미만의 수를 돌려주는 함수다. avoid와 같은 문제는 피한다(틀린 뒤의 새 문제가 같은 문제이면 안 된다).
// 더하기, 빼기, 곱하기 가운데 하나이며 답은 늘 한 자리나 두 자리의 자연수다.
const KINDS = [
  { word:'더하기', make:pick => { const [a,b] = [pick(4,9),pick(4,9)]; return { a, b, answer:a + b } } },
  { word:'빼기', make:pick => { const [a,b] = [pick(11,18),pick(3,9)]; return { a, b, answer:a - b } } },
  { word:'곱하기', make:pick => { const [a,b] = [pick(3,9),pick(3,9)]; return { a, b, answer:a * b } } }
]
export function makeQuiz(random,avoid = '') {
  const pick = (from,to) => from + Math.min(to - from,Math.floor(random() * (to - from + 1)))
  let quiz = null
  // 어떤 수를 줘도 끝나게 횟수를 막아 둔다. 같은 수만 주는 흉내 낸 random에서만 같은 문제가 다시 나온다.
  for (let tries = 0; tries < 30; tries++) {
    const { word, make } = KINDS[pick(0,KINDS.length - 1)]
    const { a, b, answer } = make(pick)
    quiz = { text:`${sino(a)} ${word} ${sino(b)}, 답은 몇일까요?`, answer }
    if (quiz.text !== avoid) return quiz
  }
  return quiz
}

// 숫자판. value는 지금까지 누른 글자이고 key는 '0'~'9'나 'erase'다. 답은 세 자리까지다.
export const ANSWER_MAX = 3
export function keypad(value,key) {
  if (key === 'erase') return value.slice(0,-1)
  if (!/^\d$/.test(key) || value.length >= ANSWER_MAX) return value
  return value === '0' ? key : value + key
}

// 걸음의 이름. 보호자가 읽고 무엇을 하는 걸음인지 알 수 있게 한다. 만든 걸음과 맛보기 판의 걸음만 적는다.
const PARTS = { a:'가', b:'나', c:'다', d:'라' }
const NAMES = {
  a1:'같은 모양 찾아 넣기', a2:'길이가 맞는 막대 고르기', a3:'틈이 남으면 다시 집기', a4:'막대를 돌려서 넣기', a5:'막대 둘로 한 줄 채우기',
  b1:'꺾인 조각 돌려 넣기', b2:'남은 한 조각 놓기', b3:'두 조각으로 채우기'
}
export const stepName = step => `${PARTS[step[0]]}${step.slice(1)}`
export const stepTitle = step => NAMES[step] ? `${stepName(step)} · ${NAMES[step]}` : stepName(step)

// 오래 머묾 표시가 떴을 때 보여 줄 것(명세 4장). stay는 progress.js의 stayOf가 돌려준 값이다. 표시가 없으면 null.
// 평가하는 말 없이 한 일과 할 수 있는 일만 적는다. 만든 다음 걸음이 없으면 다음 걸음 열기를, 앞 걸음이 없으면 앞 걸음으로 가기를 뺀다.
export function stayNotice({ flag, played, quit, next, prev }) {
  if (!flag) return null
  const done = quit ? `이 걸음에서 ${played}판을 했고, 그중 ${quit}판은 도중에 그만뒀어요.` : `이 걸음에서 ${played}판을 했어요.`
  return {
    text:`${done} 다음 걸음은 아직 열리지 않았어요.`,
    actions:[...next ? [{ kind:'next', step:next }] : [],...prev ? [{ kind:'prev', step:prev }] : [],{ kind:'help' }]
  }
}

// 기록을 지우면 사라지는 것. 작품은 그림으로 보여 주므로 개수와 함께 목록을 돌려준다.
export function eraseSummary({ progress, tally }) {
  return {
    works:Object.keys(progress.works).length,
    steps:Object.keys(progress.steps).length,
    started:totals(tally).started
  }
}
