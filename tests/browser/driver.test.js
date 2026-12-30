// 모의 검사 도구 자체와 시작 화면의 검사.
import test from 'node:test'
import assert from 'node:assert/strict'
import { launch, SCREENS, serve } from './driver.js'

test('격리 프로필에서 앱을 열고 누르고 새로고침한다', async t => {
  const server = await serve()
  t.after(server.close)
  const browser = await launch()
  t.after(browser.close)
  const page = await browser.page({ screen:SCREENS.phone, reducedMotion:true })
  await page.goto(server.url)
  assert.deepEqual(await page.run(() => [innerWidth,innerHeight,matchMedia('(prefers-reduced-motion: reduce)').matches,localStorage.length]),[393,852,true,0])

  // 안전 영역, 접촉 하나에 누름 하나, 끌기
  await page.run(() => {
    window.seen = []
    document.body.insertAdjacentHTML('beforeend','<i id="probe" style="position:fixed;inset:200px auto auto 100px;width:90px;height:90px;touch-action:none;padding-bottom:env(safe-area-inset-bottom)"></i>')
    for (const type of ['pointerdown','pointermove','pointerup','pointercancel']) document.querySelector('#probe').addEventListener(type,event => seen.push(event.type))
  })
  assert.equal(await page.run(() => getComputedStyle(document.querySelector('#probe')).paddingBottom),'34px')
  await page.tap('#probe')
  assert.deepEqual(await page.run('seen'),['pointerdown','pointerup'])
  await page.run('seen.length = 0')
  await page.dragTo([120,220],[180,300])
  assert.deepEqual(await page.run('[...new Set(seen)]'),['pointerdown','pointermove','pointerup'])

  // 새로고침해도 남고, 같은 저장소의 다른 탭에서 보이고, 새 저장소에서는 비어 있다
  await page.run(() => localStorage.setItem('synthetic','1'))
  await page.reload()
  assert.equal(await page.run(() => localStorage.getItem('synthetic')),'1')
  const other = await browser.page()
  await other.goto(server.url)
  assert.equal(await other.run(() => localStorage.getItem('synthetic')),'1')
  const fresh = await browser.page({ fresh:true })
  await fresh.goto(server.url)
  assert.equal(await fresh.run(() => localStorage.length),0)
  assert.ok(page.requests.every(url => url.startsWith(server.url)),page.requests.join('\n'))
})
