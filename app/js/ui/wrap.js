// 마무리 자리. 지금은 쉬는 토끼와 지도로 가는 버튼뿐이다. 장면은 M01-1h가 이 파일을 바꿔 넣는다.
// 들어올 때 진행 중인 판은 이미 비워져 있어 여기서 닫혔다 열리면 지도가 열린다.
import { homeIcon, rabbitArt } from './art.js'

export function mount(root,app) {
  root.innerHTML = `<div class="rest">${rabbitArt('glad')}</div>
    <button class="big-button" data-hit="home" aria-label="지도로 가기">${homeIcon()}</button>`
  return { layout() {}, accepts:() => true, tap:() => app.go('map'), back:() => app.go('map') }
}
