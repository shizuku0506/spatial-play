// 기기 내 저장(기록 계약 2·4장, 명세 7·10장). 저장소 객체(localStorage 꼴)를 인자로 받으며 시계에 기대지 않는다.
// 아래 두 키만 읽고 쓴다. 다른 키를 열람하지 않고 저장소 전체를 지우지 않는다.
//
// 설정
//   sound        효과음. 처음에 켜져 있다
//   voice        음성 안내. 2단계에서 만들며 처음에 꺼져 있다
//   mostBoards   오늘 고를 수 있는 가장 많은 판 수
//   boards       기본 판 수. 1부터 mostBoards까지다
//   skipChoice   판 수 고르기를 건너뛰고 기본 판 수로 시작할지
//   helpAt       같은 조각이 몇 번째로 어긋날 때부터 도움이 나올지
//   calm         동작 줄이기. null이면 기기 설정을 따른다
// 상태의 형식은 progress.js에 있다. 할 걸음은 설정이 아니라 상태의 지금 걸음이다.
import { BOARDS_START, HELP_AT_CHOICES, HELP_AT_START, MOST_BOARDS, MOST_BOARDS_START } from './config.js'
import { isState, newState, reconcile, screenOf } from './progress.js'

export const SETTINGS_KEY = 'spatial-play:settings:v1'
export const STATE_KEY = 'spatial-play:state:v1'

export const newSettings = () => ({
  sound:true, voice:false, mostBoards:MOST_BOARDS_START, boards:BOARDS_START, skipChoice:false, helpAt:HELP_AT_START, calm:null
})

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const isFlag = value => typeof value === 'boolean'

// 설정의 검증. 맞지 않는 값은 버리고 base의 값을 쓰며 모르는 필드는 버린다.
// 가장 많은 판 수가 기본 판 수보다 작으면 기본 판 수도 그 수로 낮춘다.
export function fixSettings(value,base = newSettings()) {
  const from = isObject(value) ? value : {}
  const pick = (name,fits) => fits(from[name]) ? from[name] : base[name]
  const mostBoards = pick('mostBoards',most => MOST_BOARDS.includes(most))
  return {
    sound:pick('sound',isFlag), voice:pick('voice',isFlag), mostBoards,
    boards:Math.min(mostBoards,pick('boards',count => Number.isInteger(count) && count >= 1)),
    skipChoice:pick('skipChoice',isFlag), helpAt:pick('helpAt',at => HELP_AT_CHOICES.includes(at)),
    calm:pick('calm',calm => calm === null || isFlag(calm))
  }
}

// 보호자가 설정을 바꾼다. change에는 바꿀 필드만 적는다.
export const changeSettings = (settings,change) => fixSettings({ ...settings, ...change },settings)

// 오늘 고를 수 있는 판 수. 1판부터 가장 많은 수까지다.
export const boardChoices = settings => Array.from({ length:settings.mostBoards },(_,i) => i + 1)

// 화면 하나(탭 하나)가 쓰는 저장. collection은 판 자료 모음이다.
//   load()                 처음 열 때 { settings, state, screen }. screen은 'board' | 'complete' | 'map'
//   save(state)            상태가 바뀔 때마다 전체를 한 번에 쓴다. 쓰지 못한 것이 남지 않았으면 true
//   saveSettings(settings) 설정을 쓴다
//   unsaved                저장되지 않고 있는지. 보호자 화면에 보인다
//   refresh({ settings, state })  화면이 다시 보일 때 { settings, state, screen, reloaded }.
//                          저장된 내용이 이 화면이 마지막으로 읽었거나 쓴 것과 다르면 저장된 것을 따르고 reloaded가 true다.
//                          이때만 화면을 screen으로 바꾼다. 같거나 읽을 수 없으면 받은 것을 그대로 돌려준다
//   clear(state)           기록 지우기 { cleared, state }. 지운 상태를 쓰는 데 성공한 뒤에만 처음 상태를 돌려준다
// 맞지 않는 자료는 버리고 처음 상태로 시작한다. 읽기만 해서는 아무것도 쓰지 않는다.
// 쓰기에 실패하면 알리지 않고 다음 쓰기 때 함께 다시 쓴다.
// fits는 progress.js의 reconcile에 넘기는 것이다.
export function createStore(storage,collection,fits) {
  // 이 화면이 마지막으로 읽었거나 쓰는 데 성공한 글자. 실패한 쓰기는 넣지 않는다.
  const seen = { [SETTINGS_KEY]:null, [STATE_KEY]:null }
  // 쓰지 못한 글자.
  const unsent = {}
  // 처음 열 때 저장소를 읽지 못했는지. 한 번이라도 쓰면 풀린다.
  let blocked = false

  const parse = raw => {
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }
  const settingsFrom = raw => fixSettings(parse(raw))
  const stateFrom = raw => {
    const value = parse(raw)
    return isState(value) ? reconcile(collection,value,fits) : newState()
  }
  const flush = () => {
    for (const key of Object.keys(unsent)) {
      try {
        storage.setItem(key,unsent[key])
        seen[key] = unsent[key]
        delete unsent[key]
        blocked = false
      } catch {}
    }
    return !Object.keys(unsent).length
  }
  const write = (key,value) => {
    unsent[key] = JSON.stringify(value)
    return flush()
  }
  const opened = (settings,state,more) => ({ settings, state, screen:screenOf(state), ...more })

  return {
    get unsaved() {
      return blocked || Object.keys(unsent).length > 0
    },
    load() {
      try {
        for (const key of [SETTINGS_KEY,STATE_KEY]) seen[key] = storage.getItem(key) ?? null
      } catch {
        blocked = true
      }
      return opened(settingsFrom(seen[SETTINGS_KEY]),stateFrom(seen[STATE_KEY]))
    },
    save:state => write(STATE_KEY,state),
    saveSettings:settings => write(SETTINGS_KEY,settings),
    refresh({ settings, state }) {
      let stored
      try {
        stored = [SETTINGS_KEY,STATE_KEY].map(key => storage.getItem(key) ?? null)
      } catch {
        return opened(settings,state,{ reloaded:false })
      }
      // 다른 탭이 쓴 것을 따른다. 이 화면이 쓰지 못한 채 들고 있던 것은 버려야 새 진행을 덮어쓰지 않는다.
      const follows = [SETTINGS_KEY,STATE_KEY].map((key,i) => {
        if (stored[i] === seen[key]) return false
        seen[key] = stored[i]
        delete unsent[key]
        return true
      })
      return opened(follows[0] ? settingsFrom(stored[0]) : settings,follows[1] ? stateFrom(stored[1]) : state,{ reloaded:follows[1] })
    },
    clear(state) {
      const blank = newState()
      const text = JSON.stringify(blank)
      try {
        storage.setItem(STATE_KEY,text)
      } catch {
        // 지우기 전 그대로 둔다. 저절로 다시 지우지 않고, 다음 쓰기 때 지금 상태를 다시 쓴다.
        unsent[STATE_KEY] = JSON.stringify(state)
        return { cleared:false, state }
      }
      seen[STATE_KEY] = text
      delete unsent[STATE_KEY]
      return { cleared:true, state:blank }
    }
  }
}
