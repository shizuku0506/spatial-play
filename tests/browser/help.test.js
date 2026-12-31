// A3의 화면 몫. 어떤 도움이 나올지는 tests/help.test.js가 보고, 여기서는 그려지는 것과 재생 중의 누름을 본다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, serve } from './driver.js'
import { boardState, busy, button, cell, center, closePages, game, gameWhen, heldIs, middleOf, openBoard, rest, saved, slot, solveByTap } from './scenes.js'

let server, browser
test.before(async () => { server = await serve(); browser = await launch() })
test.afterEach(closePages)
test.after(async () => { await browser?.close(); await server?.close() })
const open = (state,options) => openBoard(browser,server.url,state,options)

const near = ([ax,ay],[bx,by],gap = 3) => Math.hypot(ax - bx,ay - by) <= gap
const pieceAt = (page,piece) => middleOf(page,`.piece[data-piece="${piece}"] .edge`)
// 손끝이 가리키는 곳.
const handTip = page => page.run(() => {
  const hand = document.querySelector('.hand')
  if (hand.hidden) return null
  const { e, f } = new DOMMatrix(getComputedStyle(hand).transform)
  return [e,f]
})
const inside = ([x,y],box) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height
const shown = async (page,selector) => Boolean(await page.box(selector))

test('거절되면 맞지 않는 칸에 빗금이 보인 뒤 조각이 제자리로 돌아오고 든 상태와 방향이 남는다', async () => {
  // 세로 두 칸 윤곽에 눕힌 막대. 아래 칸을 누르면 오른쪽이나 왼쪽 한 칸이 삐져나온다.
  const page = await open(boardState('a4',3))
  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tap(cell(0,1))
  await busy(page,'return')
  const box = await page.box(cell(0,1))
  const hatched = await middleOf(page,'.hatch-edge')
  assert.ok(near([Math.abs(hatched[0] - center(box)[0]),hatched[1]],[box.width,center(box)[1]]),'빗금 자리')
  const state = await game(page)
  assert.deepEqual([state.held,state.rejects,state.pieces[0].turn],[0,1,0])
  // 돌아오는 동안의 누름은 버린다. 그만하기는 받는다.
  await page.tap(slot(0))
  await page.tap('.hint')
  await page.tap(cell(0,0))
  await rest(page)
  assert.deepEqual(await game(page),state)
  assert.ok(near(await pieceAt(page,0),await middleOf(page,slot(0)),8),'조각함의 제자리')
  assert.equal(await shown(page,'.hatch-edge'),false)
  assert.ok(await shown(page,'.raised'))
  assert.ok(await shown(page,'.turn'))
  // 두 번째 거절에는 도움이 하나 나온다. 조각이 돌아온 뒤에 보인다.
  await page.tap(cell(0,1))
  await busy(page,'return')
  assert.equal(await handTip(page),null)
  await busy(page,'cue')
  assert.equal((await game(page)).help.cue.point,'turn')
  assert.ok(inside(await handTip(page),await page.box('.turn')))
  assert.deepEqual(await page.run(() => [...document.querySelectorAll('#app *')].filter(item => !item.children.length && item.textContent.trim() && item.checkVisibility()).length),0,'판 화면에 글이 없다')
  assert.deepEqual(page.errors,[])
})

test('힌트는 빈 틀, 맞는 조각, 시범 순으로 나오고 시범 뒤에는 직전과 같다', async () => {
  const page = await open(boardState('a2',3),{ reducedMotion:true })
  assert.equal(await shown(page,'.frame'),false)
  // 빠르게 여러 번 눌러도 단서는 하나다.
  const at = await middleOf(page,'.hint')
  for (let i = 0; i < 5; i++) await page.tapAt(...at)
  await rest(page)
  let state = await game(page)
  assert.deepEqual([state.help.stage,state.help.cue.frame,state.help.cue.point],[{ bar2:2 },true,null])
  assert.equal(await handTip(page),null,'어느 조각이 맞는지 가리키지 않는다')
  // 빈 틀은 조각함의 조각과 같은 비율이다.
  const frame = await page.box('.frame .frame-line'), piece = await page.box('.piece[data-piece="0"] .edge')
  assert.ok(Math.abs(frame.width - piece.width) < 4 && Math.abs(frame.height - piece.height) < 4)
  await page.tapAt(...center(frame))
  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tapAt(...center(frame))
  assert.equal((await game(page)).rejects,0)
  await page.tap(slot(0))
  await heldIs(page,null)

  await page.tap('.hint')
  await rest(page)
  state = await game(page)
  assert.equal(state.help.cue.point,'piece')
  assert.ok(inside(await handTip(page),await page.box(slot(0))))
  assert.ok(await shown(page,'.frame'),'같은 자리를 안내하는 동안 빈 틀이 남는다')

  await page.tap('.hint')
  await busy(page,'demo')
  state = await game(page)
  const home = await pieceAt(page,0)
  await page.tap(slot(1))
  await page.tap(cell(0,0))
  await rest(page)
  assert.deepEqual(await game(page),state,'시범 중의 누름은 버린다')
  assert.deepEqual([state.held,state.pieces.map(item => item.at),state.help.extra],[null,[null,null],'demo'])
  assert.ok(near(await pieceAt(page,0),home))
  assert.ok(await shown(page,'.frame'))
  assert.ok((await solveByTap(page)).applied)
})

test('돌려야 하는 판의 힌트는 조각을 가리키고, 들면 돌리기 표시를, 돌리면 아무것도 가리키지 않는다', async () => {
  const page = await open(boardState('a4',0),{ reducedMotion:true })
  await page.tap('.hint')
  await rest(page)
  assert.ok(inside(await handTip(page),await page.box(slot(0))))
  await page.tap(slot(0))
  await heldIs(page,0)
  assert.ok(inside(await handTip(page),await page.box('.turn')))
  await page.tap('.turn')
  const state = await gameWhen(page,({ turns }) => turns === 1,'돌리기')
  assert.equal(await handTip(page),null)
  assert.equal(state.help.stage.bar2,4)
})

test('자리 단서는 그 칸들을 두르고, 단서가 나타나는 동안에도 놓을 수 있다', async () => {
  const page = await open(boardState('a5',2))
  await page.tap(slot(0))
  await heldIs(page,0)
  await page.tap('.hint')
  await busy(page,'cue')
  const { help:{ cue } } = await game(page)
  assert.equal(cue.outline,true)
  const line = await page.box('.seat-line'), first = await page.box(cell(...cue.cells[0]))
  assert.ok(Math.abs(line.width - first.width * 3) < 12 && Math.abs(line.x - first.x) < 8)
  await page.tap(cell(...cue.cells[1]))
  const state = await gameWhen(page,({ pieces }) => pieces[0].at,'놓기')
  assert.deepEqual([state.pieces[0].at,state.rejects,state.help.cue],[cue.at,0,null])
  assert.equal(await shown(page,'.seat-line'),false)
})

test('막힌 배치에서는 다시 집을 조각을 가리키고, 시범은 집는 모습만 보인 뒤 그대로 둔다', async () => {
  // 세 칸 줄 가운데에 한 칸을 놓아 막힌 가5
  const page = await open(boardState('a5',1,{ inputs:[{ type:'tray', piece:1 },{ type:'board', point:[0.5,1.5] }] }),{ reducedMotion:true })
  await page.tap('.hint')
  await rest(page)
  assert.ok(inside(await handTip(page),await page.box(cell(0,1))))
  assert.ok(await shown(page,'.piece.pointed[data-piece="1"]'))
  await page.tap('.hint')
  await busy(page,'demo')
  const state = await game(page)
  await rest(page)
  assert.deepEqual((await game(page)).pieces,state.pieces)
  assert.ok(near(await pieceAt(page,1),await middleOf(page,cell(0,1))))
  assert.ok((await solveByTap(page)).applied)
})

test('짧은 막대가 놓인 채 시작하는 판은 집을 조각을 가리키고, 집으면 빈 틀이 이어진다', async () => {
  const page = await open(boardState('a3','guided'),{ reducedMotion:true })
  assert.ok(inside(await handTip(page),await page.box(cell(0,0))) || inside(await handTip(page),await page.box(cell(0,1))))
  await page.tap(cell(0,1))
  const state = await heldIs(page,1)
  await rest(page)
  assert.ok(await shown(page,'.frame'))
  assert.equal(await handTip(page),null)
  assert.deepEqual([state.repicks,state.help.extra],[0,'none'])
})

test('걸음을 여는 시범은 처음부터 나오고, 그만을 취소하면 처음부터 다시, 다시 열면 복원한 모습으로 돌아온다', async () => {
  const page = await open(boardState('a4','demo'))
  await busy(page,'demo')
  const start = await game(page)
  const upright = await page.box('.piece .edge')
  await page.tap(slot(0))
  // 손이 조각을 돌린 다음에 끊는다.
  await gameWhen(page,async () => { const now = await page.box('.piece .edge'); return now.width > upright.height * 0.95 },'시범에서 돌아감')
  await page.tap('.stop')
  assert.ok(await shown(page,'.ask'))
  assert.equal(await page.run(() => document.querySelector('.screen').dataset.busy),'')
  await page.tap('.hint')
  await page.tap('[data-hit="stay"]')
  await busy(page,'demo')
  const again = await page.box('.piece .edge')
  assert.ok(again.height > again.width,'시범이 처음 방향부터 다시 시작한다')
  await rest(page)
  assert.deepEqual(await game(page),start,'시범은 상태를 바꾸지 않는다')

  await page.tap(slot(0))
  await page.tap('.turn')
  const held = await gameWhen(page,({ turns }) => turns === 1,'들고 돌리기')
  await page.reload()
  await busy(page,'demo')
  await rest(page)
  assert.deepEqual(await game(page),held)
  const back = await page.box('.piece.raised .edge')
  assert.ok(back.width > back.height,'돌린 방향과 든 상태로 돌아온다')

  // 확정하면 그만둔 판 1회
  await page.tap('.stop')
  await page.tap('[data-hit="leave"]')
  await gameWhen({ run:async () => ({ play:{ game:null } }) },async () => (await saved(page)).play === null,'그만두기')
  assert.deepEqual((await saved(page)).tally.map(({ started, stopped }) => [started,stopped]),[[1,1]])
  assert.deepEqual(page.errors,[])
})

test('30초 동안 아무 일이 없으면 힌트 버튼만 알리고 단서는 열지 않는다', async () => {
  // 30초를 기다리지 않도록 그 시계만 빠르게 한다.
  const before = 'const wait = setTimeout; window.setTimeout = (run,ms,...rest) => wait(run,ms === 30000 ? 400 : ms,...rest)'
  const page = await open(boardState('a2',3),{ before })
  await gameWhen(page,() => page.run(() => document.querySelector('.hint').classList.contains('nudge')),'알림')
  assert.equal((await game(page)).help.cue,null)
  assert.equal(await page.run(() => document.querySelector('.hint').getAnimations().length),1)
  await page.tap(slot(1))
  await heldIs(page,1)
  assert.ok(await shown(page,'.hint.nudge'),'들기만 해서는 시계를 다시 재지 않는다')
  await page.tap(cell(0,0))
  await busy(page,'return')
  assert.equal(await shown(page,'.hint.nudge'),false)
  await gameWhen(page,() => page.run(() => document.querySelector('.hint').classList.contains('nudge')),'다시 알림')
  await page.tap('.hint')
  await gameWhen(page,() => page.run(() => !document.querySelector('.hint').classList.contains('nudge')),'힌트를 누르면 알림이 걷힘')
})

test('다음 판에는 앞 판의 도움이 남지 않는다', async () => {
  const page = await open(boardState('a1',0),{ reducedMotion:true })
  await page.tap('.hint')
  await rest(page)
  assert.ok(await shown(page,'.frame'))
  await solveByTap(page)
  await button(page,'.choose')
  await page.tap('.choose .more')
  const state = await gameWhen(page,({ done }) => !done,'하나 더')
  assert.deepEqual([state.help.cue,state.help.extra,state.help.stage],[null,'none',{}])
  assert.equal(await shown(page,'.frame'),false)
  assert.equal(await handTip(page),null)
})

test('막대를 돌리면 놓을 자리를 가리키던 손이 사라지고, 되돌려 누르면 놓인다', async () => {
  const page = await open(boardState('a5',2,{ inputs:[{ type:'tray', piece:1 },{ type:'board', point:[0.5,0.5] },{ type:'tray', piece:0 },{ type:'hint' }] }),{ reducedMotion:true })
  await rest(page)
  assert.equal((await game(page)).help.cue.point,'seat')
  const tip = await handTip(page)
  await page.tap('.turn')
  await gameWhen(page,({ turns }) => turns === 1,'돌리기')
  assert.equal(await handTip(page),null)
  await page.tap('.turn')
  await gameWhen(page,({ turns }) => turns === 2,'되돌리기')
  await rest(page)
  await page.tapAt(...tip)
  const end = await gameWhen(page,({ done }) => done,'놓기')
  assert.deepEqual([end.rejects,end.help.extra],[0,'cue'])
})

test('판을 열 때와 손이 다음 곳으로 옮겨 갈 때도 단서가 나타나는 동안 힌트만 받지 않는다', async () => {
  const page = await open(boardState('a2','guided'))
  await busy(page,'cue')
  assert.ok(await page.run(() => document.querySelector('.frame').getAnimations().length > 0))
  await page.tap('.hint')
  // 조각은 바로 들 수 있다.
  await page.tap(slot(0))
  const first = await heldIs(page,0)
  assert.equal(first.help.extra,'none')

  const other = await open(boardState('a4',0,{ inputs:[{ type:'hint' }] }))
  await rest(other)
  await other.tap(slot(0))
  await heldIs(other,0)
  await busy(other,'cue')
  await other.tap('.hint')
  await other.tap('.turn')
  const turned = await gameWhen(other,({ turns }) => turns === 1,'돌리기')
  assert.equal(turned.help.extra,'cue')
  await other.tap('.stop')
  assert.ok(await other.box('.ask'))
  assert.deepEqual([page.errors,other.errors],[[],[]])
})
