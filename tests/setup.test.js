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
test('초기 미리보기', () => {
  assert.equal(read('preview/index.html'),read('index.html'))
  assert.match(read('index.html'),/뚝딱뚝딱 건축가/)
})
test('기록 경로 분리 명시',()=>assert.match(read('docs/DATA.md'),/spatial-play\/v1\/batches\//))
