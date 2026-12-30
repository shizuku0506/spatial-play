import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
const read = path => readFileSync(path,'utf8')
test('기획 문서 연결', () => {
  for (const path of ['README.md','AGENTS.md','CLAUDE.md','docs/PRD.md']) {
    for (const [,link] of read(path).matchAll(/\]\((?!https?:)([^)]+)\)/g))
      assert.ok(existsSync((path.startsWith('docs/')?'docs/':'')+link),link)
  }
})
test('진입 파일은 app 폴더에 하나만 있다', () => {
  assert.match(read('app/index.html'),/뚝딱뚝딱 건축가/)
  for (const path of ['index.html','preview']) assert.ok(!existsSync(path),path)
})
test('기록 경로 분리 명시',()=>assert.match(read('docs/DATA.md'),/spatial-play\/v1\/batches\//))
test('앱 정보 파일과 진입 파일은 app 폴더의 파일만 가리키고, 아이콘에는 그림 말고 든 것이 없다', () => {
  const html = read('app/index.html')
  const manifest = JSON.parse(read('app/app.webmanifest'))
  assert.match(html,/<link rel="manifest" href="app\.webmanifest">/)
  assert.equal(manifest.display,'fullscreen')
  const links = [manifest.id,manifest.start_url,manifest.scope,...manifest.icons.map(icon => icon.src),...[...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(([,link]) => link)]
  for (const link of links) {
    assert.doesNotMatch(link,/^[a-z]+:|^\/|\.\.|\\/i,link)
    assert.ok(existsSync(`app/${link.replace(/^\.\//,'')}`),link)
  }
  const touch = html.match(/rel="apple-touch-icon" href="([^"]+)"/)[1]
  for (const { src, sizes } of [...manifest.icons,{ src:touch, sizes:'180x180' }]) {
    const file = readFileSync(`app/${src}`)
    assert.equal(file.subarray(0,8).toString('latin1'),'\x89PNG\r\n\x1a\n',src)
    const chunks = []
    for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) chunks.push(file.subarray(at + 4,at + 8).toString('latin1'))
    // 글자, 시각, 촬영 정보 같은 덧붙인 조각이 없다.
    assert.deepEqual([...new Set(chunks)],['IHDR','IDAT','IEND'],src)
    assert.equal(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`,sizes,src)
  }
})
test('서비스 워커와 오프라인 캐시를 쓰지 않는다', () => {
  for (const name of readdirSync('app',{ recursive:true }).filter(name => /\.(js|html|webmanifest)$/.test(name)))
    assert.doesNotMatch(read(`app/${name}`),/serviceWorker|caches\.|sw\.js/,name)
})
// A10. git이 무시하지 않는 파일을 모두 본다. 아직 올리지 않은 새 파일도 들어가고, 무시하는 폴더는 열지 않는다.
test('저장소의 글에 로컬 경로, 메일 주소, 비밀값이 없다', () => {
  const files = execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{ encoding:'utf8' }).split('\0')
    .filter(name => name && existsSync(name) && !/\.png$/.test(name))
  assert.ok(files.includes('app/js/main.js') && files.length > 60,`${files.length}개`)
  const kinds = {
    '로컬 경로':/(?:\/Users|\/home|\/private\/(?:tmp|var))\/\w|\b[A-Z]:\\\w|file:\/\/\//,
    '메일 주소':/[\w.+-]+@[\w-]+\.[a-z]{2,}/i,
    '비밀값':/-----BEGIN [A-Z ]*PRIVATE KEY|\b(?:ghp|gho|ghs|github_pat)_\w{16}|\bAKIA[0-9A-Z]{16}|\bsk-[\w-]{20}/
  }
  // 거르는 식이 살아 있는지 먼저 본다. 이 파일에 걸리지 않게 이어 붙인다.
  for (const [kind,sample] of [['로컬 경로','/Users' + '/someone'],['메일 주소','someone' + '@example.com'],['비밀값','ghp_' + 'a'.repeat(36)]]) assert.match(sample,kinds[kind])
  for (const name of files) for (const [kind,pattern] of Object.entries(kinds)) assert.ok(!pattern.test(read(name)),`${name} ${kind}`)
})
test('앱에 외부로 요청하는 코드와 주소가 없다', () => {
  const REQUEST = /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|importScripts|\bimport\s*\(|@import|url\((?!#)|\.src\s*=|<(?:iframe|form|object|embed)\b|window\.open|\blocation\s*[.=]/
  for (const name of readdirSync('app',{ recursive:true }).filter(name => /\.(js|css|html|svg|webmanifest)$/.test(name))) {
    const text = read(`app/${name}`).replaceAll('http://www.w3.org/2000/svg','')
    assert.equal(text.match(/https?:|wss?:|["'`(]\/\/\w/)?.[0],undefined,name)
    assert.equal(text.match(REQUEST)?.[0],undefined,name)
  }
})
