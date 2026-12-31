// 보호자 화면. 잠금(lock.js)을 풀고서만 들어오며 지도에서만 열린다. 글이 많아 이 화면에서만 위아래로 밀 수 있다.
// 설정은 app.update로 바꾼다. 효과음과 동작 줄이기는 바로 적용되고, 나머지는 다음에 시작하는 판부터 읽힌다.
// 지금 할 걸음은 설정이 아니라 진행 상태의 지금 걸음이라 progress.js의 moveTo로 옮긴다. 맛보기 판은 결과를 남기지 않는다.
// 기록 지우기는 지워질 것을 먼저 보이고 묻는다. store.clear가 쓰기에 성공했을 때만 지웠다고 알린다.
// 음성, 기록 보기, 내보내기, 걸음별 질문과 실물 놀이 안내는 2단계라 없다.
// 다른 탭이 설정을 바꿔 화면이 다시 열릴 때는 잠금부터 다시 묻는다(reopen).
import { HELP_AT_CHOICES, MOST_BOARDS } from '../core/config.js'
import { moveTo, startTaster, stayOf } from '../core/progress.js'
import { eraseSummary, stayNotice, stepName, stepTitle } from './adults.js'
import { homeIcon } from './art.js'
import { workArt, WORK_BOX } from './shapes.js'
import { boardOfWork, stepOfId } from './works.js'

const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.500l4.500 4.500L19 7"/></svg>'
const GO = '<svg class="goto" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>'

const option = (name,value,label) => `<button class="opt" data-hit="set" data-name="${name}" data-value="${value}" aria-pressed="false">${TICK}<span>${label}</span></button>`
// 고르는 값 하나. options는 [값, 글]의 목록이다.
const field = (name,title,options,notes = []) => `<div class="field"><h3 id="field-${name}">${title}</h3>
  <div class="opts" role="group" aria-labelledby="field-${name}">${options.map(([value,label]) => option(name,value,label)).join('')}</div>
  ${notes.map(note => `<p class="note">${note}</p>`).join('')}</div>`
const section = (id,title,body) => `<section class="sec" aria-labelledby="sec-${id}"><h2 id="sec-${id}">${title}</h2>${body}</section>`

const list = items => `<ul class="list">${items.map(text => `<li>${text}</li>`).join('')}</ul>`

const ON_OFF = [[true,'켜기'],[false,'끄기']]
const NOTICES = [
  '이 앱의 기록은 검사가 아니에요. 아이의 능력이나 발달을 알려 주지 않아요.',
  '누가 화면을 눌렀는지는 알 수 없어요. 어른이 대신 눌러도 구분하지 못해요.',
  '여러 아이가 같은 기기로 놀면 기록이 섞여요.',
  '기록은 다음에 할 판을 고르는 참고일 뿐, 점검표가 아니에요.',
  '기록은 이 기기 안에만 있고 어디로도 보내지 않아요. 브라우저가 오래 쓰지 않은 앱의 기록을 지울 수 있고, 사생활 보호 모드에서는 닫으면 사라져요.',
  '홈 화면에 추가해서 여는 편을 권해요. 화면이 넓어지고 기록도 덜 지워져요. 추가하기 전의 기록은 옮겨지지 않을 수 있으니 처음부터 홈 화면에서 여는 편이 좋아요.'
]
const TOGETHER = [
  '아이가 멈춰 있어도 잠시 기다려 주세요. 기다린다고 답이 저절로 나오지는 않아요.',
  '화면은 아이가 직접 누르게 해 주세요.',
  '이렇게 하라고 알려 주기보다 물어봐 주세요.'
]

export function mount(root,app) {
  const steps = app.collection.steps.map(({ step }) => step)
  // 지운 결과 알림. 'cleared' | 'failed' | null
  let message = null

  root.innerHTML = `<div class="adult-bar"><button class="stop" data-hit="stop" aria-label="지도로 가기">${homeIcon()}</button><h1>보호자 화면</h1></div>
    <div class="adult-scroll"><div class="page">
      <p class="lead">효과음과 동작 줄이기는 바로 바뀌고, 나머지는 다음에 시작하는 판부터 적용돼요.</p>
      <div class="notes" aria-live="polite"></div>
      ${section('step','지금 할 걸음',`<p class="note step-note" hidden>지금은 만든 걸음을 모두 마치고 돌아가며 놀고 있어요. 걸음을 고르면 그 걸음으로 돌아가요.</p>
        <div class="rows" role="group" aria-label="지금 할 걸음">${steps.map(step => `<button class="opt row" data-hit="step" data-step="${step}" aria-pressed="false">${TICK}<span>${stepTitle(step)}</span></button>`).join('')}</div>
        <p class="note">고르면 다음 놀이는 그 걸음에서 시작해요. 처음 가는 걸음은 시범부터, 해 본 걸음은 멈춘 곳부터 이어 가요.</p>`)}
      ${section('boards','오늘 하는 판 수',
        field('mostBoards','가장 많이 고를 수 있는 판 수',MOST_BOARDS.map(count => [count,`${count}판`]),['줄이면 기본 판 수도 함께 줄어요.']) +
        field('boards','기본 판 수',Array.from({ length:Math.max(...MOST_BOARDS) },(_,i) => [i + 1,`${i + 1}판`])) +
        field('skipChoice','판 수 고르기 건너뛰기',ON_OFF,['켜면 판 수를 고르는 화면 없이 기본 판 수로 바로 시작해요.']))}
      ${section('help','도움이 나오는 시점',
        field('helpAt','같은 조각이 맞지 않게 놓일 때, 몇 번째부터 도움이 나올까요?',HELP_AT_CHOICES.map(count => [count,`${['첫','두','세'][count - 1]} 번째부터`]),
          ['도움이 빨리 나오면 도움을 받은 판이 늘어, 다음 걸음이 늦게 열릴 수 있어요.']))}
      ${section('sound','소리와 움직임',
        field('sound','효과음',ON_OFF) +
        field('calm','동작 줄이기',[[null,'기기 설정 따르기'],[true,'켜기'],[false,'끄기']],
          ['켜면 토끼가 건너는 장면 대신 완성한 그림을 보여 주고 움직임이 줄어요.']) + '<p class="note calm-note"></p>')}
      ${section('taster','맛보기 판',`<p class="note">나 구간의 꺾인 조각을 아이가 어떻게 받아들이는지 보는 판이에요. 가4에서 돌리기를 해 본 뒤에 권해요.</p>
        <div class="rows">${app.collection.tasters.map((entry,i) => `<button class="opt row" data-hit="taster" data-index="${i}"><span>${stepTitle(stepOfId(entry.id))}</span>${GO}</button>`).join('')}</div>
        <p class="note">결과는 기록에 남지 않아요. 도움, 그만하기, 다시 열기는 처음 놀이와 같아요. 한 판을 마치면 남은 맛보기 판을 이어서 할지 아이가 골라요.</p>`)}
      ${section('together','함께 놀 때',list(TOGETHER))}
      ${section('notice','기록에 대해',list(NOTICES))}
      ${section('erase','기록 지우기',`<p class="note">이 앱의 기록만 지워요. 누르면 무엇이 사라지는지 먼저 보여 드려요.</p>
        <button class="act" data-hit="erase">기록 지우기</button>`)}
    </div></div>
    <div class="ask" role="dialog" aria-modal="true" aria-labelledby="erase-title" hidden><div class="ask-card adult-ask"></div></div>`
  const [scroll,notes,stepNote,calmNote,ask,askCard] = ['.adult-scroll','.notes','.step-note','.calm-note','.ask','.adult-ask'].map(name => root.querySelector(name))

  const card = (kind,title,body) => `<section class="card ${kind}" tabindex="-1" aria-label="${title}"><h2>${title}</h2>${body}</section>`
  const action = ({ kind, step }) => kind === 'help'
    ? `<button class="opt row" data-hit="helpAt"><span>도움이 나오는 시점 바꾸기</span>${GO}</button>`
    : `<button class="opt row" data-hit="move" data-step="${step}"><span>${kind === 'next' ? '다음 걸음 열기' : '앞 걸음으로 가기'} · ${stepTitle(step)}</span>${GO}</button>`
  function renderNotes() {
    const stay = stayNotice(stayOf(app.collection,app.state.progress))
    notes.innerHTML = [
      message === 'cleared' ? card('done','기록을 지웠어요','<p>다음 놀이를 시작할 걸음을 아래에서 골라 주세요. 고르지 않고 나가면 가1부터 시작해요.</p>') : '',
      message === 'failed' ? card('trouble','기록을 지우지 못했어요','<p>기록은 그대로 남아 있어요.</p>') : '',
      app.store.unsaved ? card('trouble','기록을 저장하지 못하고 있어요','<p>지금 하는 놀이는 이어 갈 수 있지만, 앱을 닫으면 사라질 수 있어요.</p>') : '',
      stay ? card('stay','지금 걸음의 판 수',`<p>${stay.text}</p><p class="can">할 수 있는 일</p><div class="rows">${stay.actions.map(action).join('')}</div>`) : ''
    ].join('')
  }
  function refresh() {
    const { settings, state } = app
    for (const element of root.querySelectorAll('[data-hit="set"]')) {
      element.setAttribute('aria-pressed',String(JSON.stringify(settings[element.dataset.name]) === element.dataset.value))
      // 가장 많이 고를 수 있는 수보다 큰 기본 판 수는 고를 수 없다.
      if (element.dataset.name === 'boards') element.hidden = Number(element.dataset.value) > settings.mostBoards
    }
    for (const element of root.querySelectorAll('[data-hit="step"]')) element.setAttribute('aria-pressed',String(element.dataset.step === state.progress.step))
    stepNote.hidden = steps.includes(state.progress.step)
    calmNote.textContent = `지금은 움직임이 ${app.calm ? '줄어든' : '그대로인'} 상태예요.`
    renderNotes()
  }
  function move(step) {
    app.set(moveTo(app.collection,app.state,step))
    if (message === 'cleared') message = null
    refresh()
  }
  // 묻는 창을 열고 닫을 때마다 닿아 있던 손을 버리고, 이어 누른 손으로 볼 시간을 새로 잰다.
  // 그러지 않으면 단추를 이어 누른 것이나 취소한 뒤 늦게 뗀 손이 지우기를 확정한다.
  function switched() {
    app.cancelTouch()
    app.appeared()
  }
  function openAsk() {
    const { works, steps: played, started } = eraseSummary(app.state)
    askCard.innerHTML = `<h2 id="erase-title" tabindex="-1">기록을 지울까요?</h2>
      <div class="gone"><h3>지워져요</h3>
        <p>지도에 만든 작품 ${works}개${works ? '' : ' (아직 없어요)'}</p>
        ${works ? `<div class="thumbs" aria-hidden="true">${Object.values(app.state.progress.works).map(work =>
          `<svg viewBox="-20 -20 ${WORK_BOX + 40} ${WORK_BOX + 40}" focusable="false">${workArt(boardOfWork(work))}</svg>`).join('')}</div>` : ''}
        <p>걸음 진행${played ? ` · 해 본 걸음 ${played}개` : ''}. 지금 할 걸음은 ${stepName('a1')}로 돌아가요.</p>
        <p>판마다 센 횟수 · 시작한 판 ${started}판</p></div>
      <div class="kept"><h3>남아요</h3><p>설정(효과음, 판 수, 도움이 나오는 시점, 동작 줄이기)</p></div>
      <p>지우면 되돌릴 수 없어요.</p>
      <div class="acts"><button class="act" data-hit="cancel">취소</button><button class="act" data-hit="confirm">지우기</button></div>`
    ask.hidden = false
    for (const element of root.children) element.inert = element !== ask
    // 길어도 위에서부터 읽도록 제목에 초점을 둔다.
    askCard.querySelector('#erase-title').focus()
    switched()
  }
  function closeAsk() {
    ask.hidden = true
    for (const element of root.children) element.inert = false
    switched()
  }
  function erase() {
    // 지운 상태를 쓰는 데 성공했을 때만 실행 중인 상태를 비운다. 이미 쓴 것이므로 app.set으로 다시 쓰지 않는다.
    const result = app.store.clear(app.state)
    if (result.cleared) app.state = result.state
    message = result.cleared ? 'cleared' : 'failed'
    closeAsk()
    refresh()
    scroll.scrollTo({ top:0 })
    // 누른 손가락 밑의 단추는 뒤따르는 누름으로 초점을 가져가므로 한 박자 뒤에 알림으로 옮긴다.
    setTimeout(() => notes.querySelector('.card')?.focus(),80)
  }
  const layout = () => {
    const { safe } = app.view()
    root.style.setProperty('--left',`${Math.max(24,safe.left)}px`)
    root.style.setProperty('--right',`${Math.max(24,safe.right)}px`)
    root.style.setProperty('--top',`${safe.top + 10}px`)
    root.style.setProperty('--bottom',`${safe.bottom + 24}px`)
  }
  layout()
  refresh()
  return {
    layout,
    // 잠금을 풀고 들어온 화면이라 다시 열 때는 잠금부터 묻는다.
    reopen:() => ['lock'],
    back:() => ask.hidden ? app.go('map') : (closeAsk(),root.querySelector('[data-hit="erase"]').focus()),
    accepts:() => app.settled,
    tap(hit,element) {
      switch (hit) {
        case 'stop': return app.back()
        case 'set': app.update({ [element.dataset.name]:JSON.parse(element.dataset.value) }); return refresh()
        case 'step': return move(element.dataset.step)
        case 'move':
          move(element.dataset.step)
          return root.querySelector('[data-hit="step"][aria-pressed="true"]')?.focus()
        case 'helpAt': return root.querySelector('[data-name="helpAt"][aria-pressed="true"]').focus()
        case 'taster':
          app.set(startTaster(app.collection,app.state,Number(element.dataset.index),app.begin))
          if (app.state.play) app.go('board')
          return
        case 'erase': return openAsk()
        case 'cancel': return app.back()
        case 'confirm': return erase()
      }
    }
  }
}
