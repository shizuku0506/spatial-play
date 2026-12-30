// 토끼가 완성한 모양 위를 건너는 장면. 완료 화면과 다시 보기가 함께 쓴다. wait는 player.js가 넘겨주는 것이다.
const HOP = 460
// 동작 줄이기에서는 건너지 않고 완성한 그림을 보여 준다. 건너는 시간만큼 그대로 둔다.
const LOOK_CALM = 2400

export async function crossOver(app,stage,wait) {
  app.sound.play('done')
  if (app.calm) {
    stage.arrive()
    return wait(LOOK_CALM)
  }
  await wait(500)
  let from = stage.waitSpot()
  for (const to of stage.stops()) {
    stage.hop(from,to,HOP)
    app.sound.play('hop')
    await wait(HOP + 70)
    from = to
  }
  stage.arrive()
}
