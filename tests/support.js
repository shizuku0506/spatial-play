// 합성 판을 만드는 도구. 검사 파일들이 함께 쓴다.
export const freeze = value => {
  if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(freeze)
  return value
}
export const area = (w,h) => Array.from({ length:w * h },(_,i) => [i % w,Math.floor(i / w)])
export const piece = (shape,turn = 0,at) => at ? { shape, turn, at } : { shape, turn }
export const board = (cells,pieces,more) => freeze({ cells, pieces, fixed:[], rotate:'tap', lines:'solid', ...more })
export const BAR = [null,'one','bar2','bar3','bar4']

// 씨앗이 같으면 늘 같은 수가 나오는 난수. pick(n)은 0부터 n-1까지의 정수다.
export function dice(seed) {
  const next = () => {
    seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15,1 | seed)
    t = t + Math.imul(t ^ t >>> 7,61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  return { next, pick:n => Math.floor(next() * n) }
}
