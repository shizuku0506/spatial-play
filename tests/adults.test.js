// 어른용 화면의 순수 계산(잠금 문제, 숫자판, 걸음 이름, 오래 머묾 안내, 지우기 요약).
import test from 'node:test'
import assert from 'node:assert/strict'
import { COLLECTION } from '../app/js/content/puzzles.js'
import { newState, stayOf } from '../app/js/core/progress.js'
import { eraseSummary, keypad, makeQuiz, sino, stayNotice, stepName, stepTitle } from '../app/js/ui/adults.js'

// 글로 적힌 수를 다시 수로 읽는다. 화면의 글만 보고 푸는 검사가 쓰는 것과 같은 방법이다.
const DIGIT = { 일:1, 이:2, 삼:3, 사:4, 오:5, 육:6, 칠:7, 팔:8, 구:9 }
const read = word => {
  const at = word.indexOf('십')
  if (at < 0) return DIGIT[word]
  return (at ? DIGIT[word[0]] : 1) * 10 + (DIGIT[word[at + 1]] ?? 0)
}
const solve = ({ text }) => {
  const [, a, word, b] = text.match(/^(\S+) (더하기|빼기|곱하기) (\S+), 답은 몇일까요\?$/)
  return { 더하기:(x,y) => x + y, 빼기:(x,y) => x - y, 곱하기:(x,y) => x * y }[word](read(a),read(b))
}
const sequence = values => { let i = 0; return () => values[i++ % values.length] }

test('수를 한자어 글로 읽고 다시 수로 읽으면 같다', () => {
  assert.deepEqual([1,9,10,11,18,20,21,99].map(sino),['일','구','십','십일','십팔','이십','이십일','구십구'])
  for (let n = 1; n < 100; n++) assert.equal(read(sino(n)),n)
  assert.throws(() => sino(0))
  assert.throws(() => sino(100))
  assert.throws(() => sino(1.5))
})

test('잠금 문제는 어떤 수가 나와도 글만 읽고 풀 수 있고 답이 늘 자연수다', () => {
  for (let step = 0; step < 400; step++) {
    const quiz = makeQuiz(sequence([(step * 0.37) % 1,(step * 0.11 + 0.05) % 1,(step * 0.73) % 1,0.999,0]))
    const answer = solve(quiz)
    assert.equal(answer,quiz.answer,quiz.text)
    assert.ok(Number.isInteger(answer) && answer >= 1 && answer <= 99,quiz.text)
    // 숫자로 적힌 곳이 없다. 읽을 수 있어야 풀린다.
    assert.doesNotMatch(quiz.text,/\d/)
  }
  // 세 가지 셈이 모두 나온다.
  const words = new Set(Array.from({ length:60 },(_,i) => makeQuiz(sequence([i / 60,(i * 7 % 60) / 60,(i * 13 % 60) / 60])).text.match(/더하기|빼기|곱하기/)[0]))
  assert.deepEqual([...words].sort(),['곱하기','더하기','빼기'])
  // 실제 난수에서도 같다.
  for (let i = 0; i < 200; i++) { const quiz = makeQuiz(Math.random); assert.equal(solve(quiz),quiz.answer) }
})

test('틀린 뒤의 새 문제는 앞 문제와 다르다', () => {
  for (let i = 0; i < 300; i++) {
    const first = makeQuiz(Math.random)
    assert.notEqual(makeQuiz(Math.random,first.text).text,first.text)
  }
  // 같은 수만 주는 흉내에서도 끝난다.
  assert.equal(typeof makeQuiz(() => 0.5,makeQuiz(() => 0.5).text).text,'string')
})

test('숫자판은 세 자리까지 받고 지우면 한 글자씩 줄며 앞의 0을 받지 않는다', () => {
  assert.equal(['1','2','3','4'].reduce(keypad,''),'123')
  assert.equal(keypad('12','erase'),'1')
  assert.equal(keypad('','erase'),'')
  assert.equal(keypad('0','7'),'7')
  assert.equal(keypad('','0'),'0')
  assert.equal(keypad('5','ok'),'5')
  assert.equal(keypad('5','x'),'5')
})

test('걸음 이름은 만든 걸음과 맛보기 걸음에 모두 있고 구간 글자와 번호로 시작한다', () => {
  assert.deepEqual(['a1','b3','c2','d4'].map(stepName),['가1','나3','다2','라4'])
  for (const { step } of COLLECTION.steps) assert.match(stepTitle(step),new RegExp(`^${stepName(step)} · .{3,}$`),step)
  for (const { id } of COLLECTION.tasters) assert.match(stepTitle(id.split('-')[0]),/^나[123] · /)
  // 이름이 없는 걸음은 번호만 적는다.
  assert.equal(stepTitle('c1'),'다1')
})

test('오래 머묾 안내는 사실과 할 수 있는 일만 적고, 없는 걸음의 일은 뺀다', () => {
  const stay = (step,finished,quit) => {
    const state = newState()
    const progress = { ...state.progress, step, steps:{ [step]:{ ...state.progress.steps[step], spot:null, clean:0, helped:0, prop:false, propDone:0, quits:0, finished, quit, passed:false } } }
    return stayOf(COLLECTION,progress)
  }
  assert.equal(stayNotice(stay('a3',5,5)),null)
  const middle = stayNotice(stay('a3',8,3))
  assert.equal(middle.text,'이 걸음에서 11판을 했고, 그중 3판은 도중에 그만뒀어요. 다음 걸음은 아직 열리지 않았어요.')
  assert.deepEqual(middle.actions,[{ kind:'next', step:'a4' },{ kind:'prev', step:'a2' },{ kind:'help' }])
  // 앞 걸음이 없으면 앞 걸음으로 가기가, 만든 다음 걸음이 없으면 다음 걸음 열기가 빠진다.
  assert.deepEqual(stayNotice(stay('a1',11,0)).actions.map(({ kind }) => kind),['next','help'])
  assert.deepEqual(stayNotice(stay('a5',6,6)).actions.map(({ kind }) => kind),['prev','help'])
  // 그만둔 판이 없으면 그 문장을 쓰지 않는다.
  assert.equal(stayNotice(stay('a2',11,0)).text,'이 걸음에서 11판을 했어요. 다음 걸음은 아직 열리지 않았어요.')
  // 평가하는 말, 백분율, 점수는 없다.
  for (const { text } of [middle,stayNotice(stay('a1',11,0))]) assert.doesNotMatch(text,/%|퍼센트|점수|등급|잘|못했|부족|느리|빠르|늘었|좋아/)
})

test('지울 것의 요약은 작품 수, 해 본 걸음 수, 시작한 판 수다', () => {
  assert.deepEqual(eraseSummary(newState()),{ works:0, steps:0, started:0 })
  const state = newState()
  const made = {
    ...state,
    progress:{ ...state.progress, works:{ 'a1-d1':{}, 'a1-g1':{} }, steps:{ a1:{}, a2:{} } },
    tally:[{ level:'a1-d1', rev:1, mode:'demo', meet:'new', started:2 }, { level:'a1-g1', rev:1, mode:'cued', meet:'new', started:3 }]
      .map(row => ({ stopped:0, stoppedHelped:0, cleanR0:0, cleanR1:0, cleanR3:0, retried1:0, retried3:0, helpCue:0, helpDemo:0, ...row }))
  }
  assert.deepEqual(eraseSummary(made),{ works:2, steps:2, started:5 })
})
