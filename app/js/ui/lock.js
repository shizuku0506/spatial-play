// 보호자 잠금. 글로 적힌 간단한 셈 문제에 숫자판으로 답하면 보호자 화면이 열린다(명세 10장).
// 보호자 화면은 열 때마다 이 화면을 거친다. 풀었다는 표시를 어디에도 남기지 않으므로 새로고침, 뒤로 가기, 다른 탭의 변경으로는 건너뛸 수 없다.
// 틀리면 벌 없이 다른 문제로 바뀐다. 길게 누르는 조작은 쓰지 않는다.
import { homeIcon } from './art.js'
import { keypad, makeQuiz } from './adults.js'
import { screenLayout } from './layout.js'
import { place } from './stage.js'

const KEYS = [1,2,3,4,5,6,7,8,9].map(String).concat('erase','0','ok')
const LABELS = { erase:'지우기', ok:'확인' }

export function mount(root,app) {
  root.innerHTML = `<button class="stop" data-hit="stop" aria-label="지도로 가기">${homeIcon()}</button>
    <div class="lock-card"><div class="lock-ask"><h1>보호자 확인</h1>
      <p class="quiz"></p><p class="lock-help">답을 숫자로 눌러 주세요.</p>
      <output class="answer" aria-label="누른 답"></output><p class="lock-status" role="status"></p></div>
      <div class="keys">${KEYS.map(key => `<button class="key${key === 'ok' ? ' ok' : ''}" data-hit="key" data-key="${key}"${
        LABELS[key] ? '' : ` aria-label="${key}"`}>${LABELS[key] ?? key}</button>`).join('')}</div></div>`
  const [stop,card,quizText,answer,status] = ['.stop','.lock-card','.quiz','.answer','.lock-status'].map(name => root.querySelector(name))
  let quiz = makeQuiz(Math.random)
  let typed = ''

  const show = () => {
    quizText.textContent = quiz.text
    answer.textContent = typed
    answer.classList.toggle('empty',!typed)
  }
  function press(key) {
    status.textContent = ''
    if (key === 'ok') return submit()
    typed = keypad(typed,key)
    show()
  }
  function submit() {
    if (!typed) return
    if (Number(typed) === quiz.answer) return app.go('guardian')
    // 틀려도 알리는 것은 문제가 바뀌었다는 사실뿐이다.
    quiz = makeQuiz(Math.random,quiz.text)
    typed = ''
    status.textContent = '다른 문제로 바꿨어요.'
    show()
  }
  const layout = () => {
    const at = screenLayout(app.view())
    place(stop,at.stop)
    card.classList.toggle('wide',at.wide)
    // 위의 버튼 줄 아래, 좌우와 아래 가장자리 안쪽에 둔다.
    const { safe } = app.view()
    const left = Math.max(24,safe.left), right = Math.max(24,safe.right)
    Object.assign(card.style,{ left:`${left}px`, right:`${right}px`, top:`${at.hint.y + at.hint.height + 8}px`, bottom:`${safe.bottom + 24}px` })
  }
  // 숫자판이 있는 키보드에서도 풀 수 있게 한다.
  const keydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (/^\d$/.test(event.key)) press(event.key)
    else if (event.key === 'Backspace') press('erase')
    else if (event.key === 'Enter' && !event.target.closest?.('button')) press('ok')
  }
  document.addEventListener('keydown',keydown)
  show()
  layout()
  return {
    layout,
    close:() => document.removeEventListener('keydown',keydown),
    back:() => app.go('map'),
    accepts:() => app.settled,
    tap(hit,element) {
      if (hit === 'stop') return app.back()
      press(element.dataset.key)
    }
  }
}
