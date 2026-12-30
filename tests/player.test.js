// 재생 막기(명세 1장의 누름 처리).
import test from 'node:test'
import assert from 'node:assert/strict'
import { accepts, createPlayer } from '../app/js/ui/player.js'

test('재생하는 동안에는 그만하기만 받고, 단서가 나타나는 동안에는 힌트만 막는다', () => {
  const inputs = ['stop','hint','slot','cell','turn']
  const taken = busy => inputs.filter(input => accepts(busy,input))
  assert.deepEqual(taken(null),inputs)
  for (const busy of ['demo','return','finish']) assert.deepEqual(taken(busy),['stop'],busy)
  assert.deepEqual(taken('cue'),['stop','slot','cell','turn'])
})

test('멈춘 재생은 이어지지 않고 새 재생이 앞 재생을 대신한다', async t => {
  t.mock.timers.enable({ apis:['setTimeout'] })
  const seen = []
  const player = createPlayer(kind => seen.push(kind))
  const settle = () => new Promise(done => setImmediate(done))
  const run = (kind,name) => player.play(kind,async wait => { await wait(100); seen.push(name) }).then(() => seen.push(`${name} 끝`))

  run('demo','가')
  assert.equal(player.busy,'demo')
  player.stop()
  assert.equal(player.busy,null)
  t.mock.timers.tick(200)
  await settle()
  run('demo','나')
  run('cue','다')
  t.mock.timers.tick(100)
  await settle()
  assert.deepEqual(seen,['demo',null,'demo',null,'cue','다',null,'다 끝'])
  assert.equal(player.busy,null)
})
