// 판을 떠나는 길. 판 화면과 완료 화면이 함께 쓴다.
import { stop } from '../core/progress.js'
import { stepOfId } from './works.js'

// 끝내지 않은 판이면 그만둔 것으로, 끝낸 판이면 완료 뒤의 그만으로 반영하고 다음 화면으로 간다.
// 다시 하기는 장소로 돌아간다. 끝냈으면 바로, 도중에 그만뒀으면 마무리 장면 뒤다. 나머지는 마무리 장면 뒤 지도다.
export function leavePlay(app) {
  const { play } = app.state
  const back = play.cause === 'replay' ? { step:stepOfId(play.id), id:play.id } : null
  app.set(stop(app.collection,app.state))
  if (back && play.applied) app.go('place',back)
  else app.go('wrap',back)
}
