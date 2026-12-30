// 효과음. 파일 없이 브라우저에서 합성한다. 첫 조작 뒤에만 시작하고, 만들지 못하거나 막혀도 놀이는 그대로 간다.
// 어긋났을 때의 소리는 따로 없다. 조각이 조각함에 내려앉는 소리뿐이다.
//   note(높이, 길이, 크기, 늦춤)는 실로폰 같은 소리, knock은 나무를 두드리는 소리다.
const SOUNDS = {
  lift:({ note }) => note(520,0.12,0.16),
  lower:({ knock }) => knock(190,0.1),
  turn:({ knock }) => knock(420,0.12),
  place:({ knock, note }) => { knock(240,0.32); note(392,0.22,0.1,0.03) },
  cue:({ note }) => note(660,0.4,0.09),
  hop:({ note }) => note(440,0.14,0.12),
  done:({ note }) => [523,659,784].forEach((pitch,i) => note(pitch,0.5,0.15,i * 0.14))
}

export function createSound(enabled) {
  let context = null
  const voice = (type,[from,to],length,level,late) => {
    const start = context.currentTime + late
    const source = context.createOscillator()
    const gain = context.createGain()
    source.type = type
    source.frequency.setValueAtTime(from,start)
    source.frequency.exponentialRampToValueAtTime(to,start + length)
    gain.gain.setValueAtTime(0.0001,start)
    gain.gain.exponentialRampToValueAtTime(level,start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001,start + length)
    source.connect(gain).connect(context.destination)
    source.start(start)
    source.stop(start + length + 0.02)
  }
  const kit = {
    note:(pitch,length,level,late = 0) => voice('sine',[pitch,pitch],length,level,late),
    knock:(pitch,level) => voice('triangle',[pitch,pitch * 0.55],0.11,level,0)
  }
  return {
    // 조작할 때마다 부른다. 다른 앱에 다녀와 멈춘 소리도 여기서 다시 잇는다.
    unlock() {
      if (!enabled()) return
      try {
        context ??= new AudioContext()
        if (context.state !== 'running') context.resume().catch(() => {})
      } catch {}
    },
    play(name) {
      if (!enabled() || context?.state !== 'running') return
      try { SOUNDS[name](kit) } catch {}
    }
  }
}
