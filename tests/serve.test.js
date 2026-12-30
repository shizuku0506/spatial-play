// A13: 미리보기는 app 폴더만 제공한다. 실제 시작 명령을 빈 포트로 띄워 확인한다.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { createServer } from 'node:net'
import { basename } from 'node:path'

const start = JSON.parse(readFileSync('package.json','utf8')).scripts.start

const freePort = () => new Promise((resolve,reject) => {
  const probe = createServer().once('error',reject)
  probe.listen(0,'127.0.0.1',() => { const { port } = probe.address(); probe.close(() => resolve(port)) })
})
// fetch는 상위 폴더 경로를 스스로 정리해 버리므로 경로를 적은 그대로 보낸다.
const get = (port,path) => new Promise((resolve,reject) => {
  request({ host:'127.0.0.1', port, path, agent:false },res => {
    let body = ''
    res.setEncoding('utf8').on('data',part => { body += part }).on('end',() => resolve({ status:res.statusCode, body }))
  }).on('error',reject).end()
})
async function ready(port,server) {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error('미리보기 서버가 시작되지 않음')
    try { return await get(port,'/') } catch { await new Promise(done => setTimeout(done,50)) }
  }
  throw new Error('미리보기 서버가 응답하지 않음')
}

test('미리보기는 app 폴더 밖의 파일을 열지 않는다', async t => {
  assert.match(start,/ 8080 /)
  const marker = 'synthetic-outside-app'
  const dir = mkdtempSync('.outside-')
  t.after(() => rmSync(dir,{ recursive:true, force:true }))
  writeFileSync(`${dir}/sample.txt`,marker)

  const port = await freePort()
  const [command,...args] = start.replace(' 8080 ',` ${port} `).split(' ')
  const server = spawn(command,args,{ stdio:'ignore' })
  t.after(() => server.kill())

  const home = await ready(port,server)
  assert.equal(home.status,200)
  assert.match(home.body,/뚝딱뚝딱 건축가/)

  const file = `${basename(dir)}/sample.txt`
  const paths = [`/${file}`,`/../${file}`,`/%2e%2e/${file}`,`/..%2f${file}`,`/js/../../${file}`,`//../${file}`,`/..%5c${file}`,
    '/package.json','/../package.json','/%2e%2e/package.json','/docs/HANDOFF.md','/../docs/HANDOFF.md','/.git/HEAD','/../.git/HEAD']
  for (const path of paths) {
    const { status, body } = await get(port,path)
    assert.equal(status,404,path)
    assert.ok(!body.includes(marker),path)
  }
})

test('app 폴더에 밖을 가리키는 링크가 없다', () => {
  for (const entry of readdirSync('app',{ recursive:true, withFileTypes:true }))
    assert.ok(!entry.isSymbolicLink(),entry.name)
})
