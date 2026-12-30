// 시범의 한 걸음을 그림용 배치에 적용한다. 놀이 상태를 바꾸지 않으며 규칙도 따지지 않는다. 걸음의 형식은 help.js에 있다.
// 돌리기는 한 번 누른 만큼이다. 횟수(times)는 화면이 되풀이한다. 놓을 때의 방향은 이미 돌린 그대로 둔다.
export function applyStep(shown,step) {
  const change = (item,held) => ({
    ...shown, held, pieces:shown.pieces.map((old,piece) => piece === step.piece ? { ...old, ...item } : old)
  })
  if (step.do === 'lift') return change({},step.piece)
  if (step.do === 'turn') return change({ turn:(shown.pieces[step.piece].turn + 1) % 4 },step.piece)
  if (step.do === 'place') return change({ at:step.at },null)
  if (step.do === 'repick') return change({ at:null },step.piece)
  return shown
}
