// 재생과 입력 막기. 시범, 되돌아오는 움직임, 완료, 단서가 나타나는 움직임을 하나씩만 재생한다.
//   'demo' | 'return' | 'finish'   놀이 상태를 바꾸는 입력과 힌트를 받지 않는다
//   'cue'                          힌트만 받지 않는다. 조각과 판은 바로 누를 수 있다
// 그만하기는 언제나 받는다. 받지 않은 입력은 버리며 쌓아 두지 않는다.
export const accepts = (busy,input) => input === 'stop' || !busy || busy === 'cue' && input !== 'hint'

// changed는 재생하는 것이 바뀔 때마다 그 이름이나 null을 받는다.
export function createPlayer(changed = () => {}) {
  const timers = new Set()
  let busy = null
  let run = 0
  const set = kind => { busy = kind; changed(kind) }
  const player = {
    get busy() { return busy },
    // 멈춘 재생은 기다리던 곳에서 다시 이어지지 않는다.
    stop() {
      run++
      if (busy) set(null)
      timers.forEach(id => clearTimeout(id))
      timers.clear()
    },
    // script는 wait(ms)를 받아 차례를 적은 함수다. 끝까지 재생하면 true, 도중에 멈추면 끝나지 않는다.
    async play(kind,script) {
      player.stop()
      const mine = run
      set(kind)
      await script(ms => new Promise(done => {
        const id = setTimeout(() => { timers.delete(id); done() },ms)
        timers.add(id)
      }))
      if (mine !== run) return new Promise(() => {})
      set(null)
      return true
    }
  }
  return player
}
