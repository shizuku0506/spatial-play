// 오조작 방지 가운데 브라우저가 하는 일. 뒤로 가기를 화면의 back()으로 바꿔 받고, 길게 눌러 뜨는 메뉴와 그림 끌기를 막는다.
// 밀기, 확대, 글자 선택, 당겨서 새로고침은 CSS(touch-action, user-select, overscroll-behavior)로 막는다.
//
// 뒤로 가기. 지도가 아닌 화면에 있는 동안 방문 기록 항목을 DEPTH개 쌓아 둔다. 뒤로 가기가 눌리면 한 칸 내려오며 popstate가 온다.
// 항목은 누름 안에서만 쌓는다. Chrome과 Safari는 조작 없이 쌓은 항목을 뒤로 가기 버튼에서 건너뛰는데,
// 그때 앱이 쌓은 항목 전체를 지나쳐 앱 밖으로 나가므로 조작 없이 다시 쌓으면 오히려 묻지도 못하고 나가게 된다.
// 뒤로 가기로 줄어든 항목은 다음 누름 때 다시 채운다. 둘을 쌓는 것은 묻는 창이 뜬 뒤 화면을 누르지 않고 한 번 더 눌린 뒤로 가기를 취소로 받기 위해서다.
// 지도에서는 쌓아 둔 항목을 스스로 되돌려 둔다. 지도에서 누른 뒤로 가기가 헛돌지 않고 바로 앱을 떠나게 하기 위해서다.
const DEPTH = 2
// 스스로 되돌린 것의 popstate를 기다리는 시간(ms). 오지 않으면 그만 기다린다.
const UNWIND_WAIT = 1000

// blocks()는 지금 화면이 뒤로 가기를 받는지, back()은 뒤로 가기가 눌렸을 때 할 일이다.
export function createBackGuard({ blocks, back }) {
  // 새로고침해도 방문 기록 항목과 거기 적어 둔 값은 남는다.
  const here = () => {
    const depth = history.state?.back
    return Number.isInteger(depth) && depth > 0 ? depth : 0
  }
  let depth = here()
  let unwinding = 0

  function arm() {
    if (unwinding || !blocks()) return
    // 짧은 시간에 너무 많이 쌓으면 브라우저가 예외를 낸다. 쌓지 못한 것은 다음 누름 때 다시 쌓는다.
    try {
      while (depth < DEPTH) {
        history.pushState({ back:depth + 1 },'')
        depth++
      }
    } catch {}
  }
  // 화면이 바뀐 뒤에 부른다.
  function settle() {
    if (unwinding || blocks() || !depth) return
    unwinding = setTimeout(() => { unwinding = 0 },UNWIND_WAIT)
    history.go(-depth)
  }
  addEventListener('popstate',() => {
    const was = depth
    depth = here()
    if (unwinding) {
      clearTimeout(unwinding)
      unwinding = 0
    } else if (depth < was) back()
    // 앞으로 가기는 화면을 바꾸지 않는다.
    settle()
  })
  // 화면의 누름 처리가 끝난 뒤에 온다. 방금 누른 것으로 쳐 주는지 브라우저에 물을 수 있으면 묻고, 물을 수 없으면 click에서만 쌓는다.
  // 오래 끌다 뗀 손은 누름으로 쳐 주지 않는 브라우저가 있고, 누른 요소가 사라지면 click이 오지 않는 브라우저가 있다.
  for (const type of ['pointerup','click']) {
    addEventListener(type,event => { if (navigator.userActivation?.isActive ?? event.type === 'click') arm() })
  }
  // 뒤로/앞으로 캐시에서 돌아왔을 때.
  addEventListener('pageshow',event => {
    if (!event.persisted) return
    clearTimeout(unwinding)
    unwinding = 0
    depth = here()
    settle()
  })
  return { settle }
}

export function blockBrowserActions(host) {
  for (const type of ['contextmenu','dragstart']) host.addEventListener(type,event => event.preventDefault())
}
