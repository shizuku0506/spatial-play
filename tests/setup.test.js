import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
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
