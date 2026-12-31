// 집계(기록 계약 3장). 화면, 저장소, 시계에 기대지 않는 순수 함수다. 내보내기는 2단계에서 만든다.
//
// 집계는 줄의 목록이다. 묶음(level, rev, mode, meet)마다 한 줄이며 맛보기 판은 넣지 않는다.
//   level, rev   원판 ID와 개정 번호. 변형은 원판과 같은 줄에 넣는다
//   mode         낸 방식 'demo'(시범 판) | 'cued'(함께 하는 판과 받침 판) | 'plain'(단서 없이 낸 판)
//   meet         만남 구분 'new' | 'again'. 판을 시작할 때 한 번 정한다
//   started      시작한 횟수
//   그 밖        결과마다의 횟수. OUTCOMES에 있다. 한 판의 결과는 하나로만 센다
// 저장하는 줄에는 내보낼 때 붙는 v와 appVersion을 넣지 않는다.
//
// 등록 목록은 원판 ID마다 받아들이는 가장 큰 개정 번호를 적은 Map이다. 1부터 그 번호까지를 받아들이므로
// 판을 고쳐 개정 번호를 올려도 지난 개정의 줄이 걸러지지 않는다.
// 뺀 원판은 판 자료 모음의 retired에 [{ id, rev }]로 남긴다. rev는 빼기 전의 마지막 개정 번호다. 없으면 적지 않아도 된다.
export const MODES = ['demo','cued','plain']
export const MEETS = ['new','again']
// 이 판에서 나온 가장 큰 추가 도움. 놀이 상태의 help.extra다.
export const EXTRAS = ['none','cue','demo']
export const OUTCOMES = ['stopped','stoppedHelped','cleanR0','cleanR1','cleanR3','retried1','retried3','helpCue','helpDemo']
export const COUNTS = ['started',...OUTCOMES]
const NAMES = ['level','rev','mode','meet',...COUNTS]
// 구간이 갈리는 횟수. 필드 이름(cleanR3, retried3)에 들어 있어 출발값이 아니다.
const MANY = 3

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const isCount = value => Number.isSafeInteger(value) && value >= 0
const sameBundle = (row,{ level, rev, mode, meet }) =>
  row.level === level && row.rev === rev && row.mode === mode && row.meet === meet

const nameOf = ({ level, rev, mode, meet }) => `${level}/${rev}/${mode}/${meet}`
export const byBundle = (a,b) => nameOf(a) < nameOf(b) ? -1 : 1

// 판 하나의 결과. 끝냈는지는 done으로 가린다. 낸 방식에 이미 든 시범과 첫 단서는 help.extra에 들지 않는다.
export function outcomeOf({ done, turns, rejects, repicks, help }) {
  if (!done) return help.extra === 'none' ? 'stopped' : 'stoppedHelped'
  if (help.extra === 'demo') return 'helpDemo'
  if (help.extra === 'cue') return 'helpCue'
  const fixes = rejects + repicks
  if (fixes) return fixes < MANY ? 'retried1' : 'retried3'
  return !turns ? 'cleanR0' : turns < MANY ? 'cleanR1' : 'cleanR3'
}

// 묶음 { level, rev, mode, meet }의 줄에서 field를 하나 올린 새 집계. 줄이 없으면 만든다.
function raised(tally,bundle,field) {
  const { level, rev, mode, meet } = bundle
  const blank = { level, rev, mode, meet, ...Object.fromEntries(COUNTS.map(name => [name,0])) }
  // 줄이 생긴 차례로 두면 어느 판을 먼저 만났는지가 남으므로 묶음의 이름 순서로 둔다.
  const rows = tally.some(row => sameBundle(row,bundle)) ? tally : [...tally,blank].sort(byBundle)
  return rows.map(row => sameBundle(row,bundle) ? { ...row, [field]:row[field] + 1 } : row)
}

export const addStart = (tally,bundle) => raised(tally,bundle,'started')
export const addOutcome = (tally,bundle,outcome) => raised(tally,bundle,outcome)

// 진행 중인 판과 집계가 맞는지. 끝내지 않은 판이면 결과가 아직 없는 시작이, 끝낸 판이면 반영한 결과가 하나는 있다.
export function countsPlay(tally,bundle,applied) {
  const row = rowOf(tally,bundle)
  if (!row) return false
  const ended = OUTCOMES.reduce((sum,name) => sum + row[name],0)
  return applied ? ended > 0 : row.started > ended
}

export const rowOf = (tally,bundle) => tally.find(row => sameBundle(row,bundle)) ?? null
// 여러 줄을 합친 횟수. pick으로 줄을 고른다.
export function totals(tally,pick = () => true) {
  const sum = Object.fromEntries(COUNTS.map(name => [name,0]))
  for (const row of tally.filter(pick)) for (const name of COUNTS) sum[name] += row[name]
  return sum
}

export function registryOf(collection) {
  const registry = new Map()
  for (const { id, rev } of [...collection.retired ?? [],...collection.puzzles])
    registry.set(id,Math.max(rev,registry.get(id) ?? 0))
  return registry
}

export const isRegistered = (registry,level,rev) => Number.isInteger(rev) && rev >= 1 && rev <= (registry.get(level) ?? 0)

// 줄 하나의 형식과 불변식. 걸린 것의 code를 돌려준다.
//   format  객체가 아니거나 필드가 빠졌거나 알 수 없는 필드가 있다
//   mode, meet  정해진 값이 아니다
//   number  0 이상의 안전한 정수가 아니다
//   sum     started를 뺀 횟수의 합이 started를 넘는다
function rowProblems(row) {
  if (!isObject(row)) return ['format']
  const found = []
  const names = Object.keys(row)
  if (names.length !== NAMES.length || !NAMES.every(name => names.includes(name)) ||
    typeof row.level !== 'string' || !Number.isInteger(row.rev)) found.push('format')
  if (!MODES.includes(row.mode)) found.push('mode')
  if (!MEETS.includes(row.meet)) found.push('meet')
  if (!COUNTS.every(name => isCount(row[name]))) found.push('number')
  else if (OUTCOMES.reduce((sum,name) => sum + row[name],0) > row.started) found.push('sum')
  return found
}

// 집계 전체의 검사. 걸린 것을 [{ row, code }]로 돌려준다. row는 줄의 차례이고 비어 있으면 통과다.
// 등록 목록을 주면 등록되지 않은 원판 ID와 개정 번호(code 'level')도 본다. 같은 묶음이 두 번 나오면 뒤의 줄이 'duplicate'다.
export function tallyProblems(tally,registry = null) {
  if (!Array.isArray(tally)) return [{ row:-1, code:'format' }]
  const found = []
  tally.forEach((row,i) => {
    const codes = rowProblems(row)
    if (!codes.includes('format')) {
      if (registry && !isRegistered(registry,row.level,row.rev)) codes.push('level')
      if (tally.slice(0,i).some(other => isObject(other) && sameBundle(other,row))) codes.push('duplicate')
    }
    for (const code of codes) found.push({ row:i, code })
  })
  return found
}
