// 장소. 그 걸음에서 만든 것들이 원판마다 정해진 자리에 크게 보인다. 누르면 다시 보기로 간다.
// given은 { step, id }다. id는 방금 다시 만든 작품이며 있으면 그 자리에 내려앉는 모습을 한 번 보여 준다.
import { homeIcon, rabbitArt } from './art.js'
import { placeLayout } from './layout.js'
import { landmarkIcon, placeOfStep } from './places.js'
import { workArt, WORK_BOX } from './shapes.js'
import { place, pondArt } from './stage.js'
import { boardOfWork, seatsOf } from './works.js'

export function mount(root,app,{ step, id:landed }) {
  const seats = seatsOf(app.collection,app.state.progress,step)
  const made = seats.filter(({ work }) => work)
  root.innerHTML = `<svg class="scene" aria-hidden="true"></svg><div class="sign" role="img" aria-label="${placeOfStep(step).name}">${landmarkIcon(step)}</div>
    ${made.map(({ id, work },i) => `<button class="work${id === landed ? ' landed' : ''}" data-hit="work" data-id="${id}" aria-label="만든 것 ${i + 1}, 다시 보기">
      <svg viewBox="-20 -20 ${WORK_BOX + 40} ${WORK_BOX + 40}" aria-hidden="true" focusable="false">${workArt(boardOfWork(work))}</svg></button>`).join('')}
    ${made.length ? '' : `<div class="nobody" role="img" aria-label="아직 만든 것이 없어요">${rabbitArt()}</div>`}
    <button class="stop" data-hit="stop" aria-label="지도로 가기">${homeIcon()}</button>`
  const [scene,sign,stop] = ['.scene','.sign','.stop'].map(name => root.querySelector(name))
  const layout = () => {
    const at = placeLayout(app.view(),seats.length)
    place(scene,{ x:0, y:0, width:at.width, height:at.height })
    scene.setAttribute('viewBox',`0 0 ${at.width} ${at.height}`)
    scene.innerHTML = pondArt(at,at.seats.filter((_,i) => !seats[i].work),!made.length)
    place(sign,at.sign)
    place(stop,at.stop)
    const nobody = root.querySelector('.nobody')
    // 발끝이 섬 가운데에 온다.
    if (nobody) place(nobody,{ x:at.width / 2 - 77, y:at.isle - 195, width:154, height:200 })
    for (const element of root.querySelectorAll('.work')) place(element,at.seats[seats.findIndex(({ id }) => id === element.dataset.id)])
  }
  layout()
  return {
    layout,
    back:() => app.go('map'),
    accepts:() => app.settled,
    tap:(hit,element) => hit === 'stop' ? app.back() : app.go('look',{ step, id:element.dataset.id })
  }
}
