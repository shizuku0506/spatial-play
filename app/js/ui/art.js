// 직접 그린 그림. 토끼, 손, 버튼 그림, 풀밭 장식이다. 모두 SVG 글자이며 색은 app.css에 있다.
const svg = (width,height,body,name = '') =>
  `<svg class="${name}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">${body}</svg>`

// 안전모를 쓴 토끼. 발끝이 [60, 152]다. mood가 'glad'면 눈웃음을 짓는다.
export const rabbitArt = (mood = 'calm') => svg(120,156,`<g class="rabbit">
  <ellipse class="rabbit-shade" cx="60" cy="150" rx="34" ry="5"/>
  <g class="fur"><path d="M43 44C27 30 26 3 36 2s19 20 18 40z"/><path d="M77 44C93 30 94 3 84 2S65 22 66 42z"/></g>
  <g class="ear"><path d="M43 34C36 25 34 11 38 11s9 12 9 22z"/><path d="M77 34C84 25 86 11 82 11s-9 12-9 22z"/></g>
  <circle class="fur" cx="93" cy="128" r="9"/>
  <path class="fur" d="M35 122q0-24 25-24t25 24v9q0 14-25 14t-25-14z"/>
  <path class="overall" d="M35 124q12 5 14-10h22q2 15 14 10v7q0 14-25 14t-25-14z"/>
  <path class="strap" d="M49 115l-3-13M71 115l3-13"/>
  <path class="pocket" d="M52 125h16v5q0 6-8 6t-8-6z"/>
  <g class="fur"><ellipse cx="46" cy="147" rx="13" ry="6.5"/><ellipse cx="74" cy="147" rx="13" ry="6.5"/>
  <path d="M37 106c-9 2-12 12-8 16s10-1 12-7M83 106c9 2 12 12 8 16s-10-1-12-7"/>
  <path d="M26 72q0-31 34-31t34 31q0 31-34 31T26 72z"/></g>
  <g class="cheek"><ellipse cx="38" cy="83" rx="6.5" ry="4.5"/><ellipse cx="82" cy="83" rx="6.5" ry="4.5"/></g>
  ${mood === 'glad' ? '<path class="face" d="M42 76q5-7 10 0M68 76q5-7 10 0"/>'
    : '<g class="eye"><ellipse cx="47" cy="74" rx="4" ry="5"/><ellipse cx="73" cy="74" rx="4" ry="5"/></g><g class="glint"><circle cx="48.5" cy="72" r="1.5"/><circle cx="74.5" cy="72" r="1.5"/></g>'}
  <path class="nose" d="M56 81h8l-4 4.5z"/><path class="face" d="M60 86q-1 6-7 5M60 86q1 6 7 5"/>
  <path class="hat" d="M33 58q0-27 27-27t27 27z"/><path class="hat-ridge" d="M54 32q-2 12-2 25M66 32q2 12 2 25"/>
  <path class="hat" d="M27 57q33-9 66 0 3 6-2 6-31-7-62 0-5 0-2-6z"/></g>`)

// 가리키는 손. 집게손가락 끝이 [36, 8]이다.
export const HAND_TIP = [0.36,0.07]
export const handArt = () => {
  const parts = `<rect x="26" y="6" width="21" height="64" rx="10.5"/><rect x="43" y="42" width="20" height="36" rx="10"/>
    <rect x="58" y="47" width="19" height="34" rx="9.5"/><rect x="72" y="54" width="17" height="30" rx="8.5"/>
    <path d="M27 82L14 66q-6-9 2-13t14 5l12 14z"/><path d="M26 62h63v24q0 28-29 28h-6q-17 0-24-15l-7-19z"/>`
  return svg(100,120,`<g class="hand-line">${parts}</g><g class="hand-fill">${parts}</g>
    <path class="hand-fold" d="M46 60v14M61 63v13M75 67v11"/><path class="hand-cuff" d="M31 104h52l3 14H28z"/>`)
}

export const homeIcon = () => svg(64,64,`<path class="icon-fill" d="M13 30v25h38V30"/><path class="icon-roof" d="M6 33L32 10l26 23"/>
  <path class="icon-door" d="M26 55V41q0-5 6-5t6 5v14z"/>`)
export const hintIcon = () => svg(64,64,`<path class="bulb" d="M32 7c-12 0-20 9-20 20 0 8 5 12 8 17 1 2 1 4 2 5h20c1-1 1-3 2-5 3-5 8-9 8-17C52 16 44 7 32 7z"/>
  <path class="bulb-wire" d="M26 47l-3-15 5 3 4-4 4 4 5-3-3 15"/><path class="bulb-base" d="M24 52h16M27 58h10"/>`)
export const turnIcon = () => svg(64,64,`<path class="turn-line" d="M50 37a18.5 18.5 0 1 1-7-19"/><path class="turn-head" d="M31 5l18 7-11 16z" transform="rotate(8 40 16)"/>`)
// 보호자 화면으로 가는 단추의 톱니. 눈에 덜 띄게 선만 그린다.
export const gearIcon = () => svg(64,64,`<g class="gear">${
  Array.from({ length:8 },(_,i) => `<path class="gear-tooth" d="M32 7v8" transform="rotate(${i * 45} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="13"/></g>`)
export const goIcon = () => svg(64,64,'<path class="go" d="M21 12l27 20-27 20z"/>')
// 하나 더. 나무다리 한 칸과 다음을 가리키는 화살표다.
export const moreIcon = () => svg(96,64,`<path class="water" d="M6 44q8-7 16 0t16 0 16 0 8-3"/>
  <rect class="plank" x="5" y="16" width="50" height="22" rx="6"/><path class="plank-line" d="M12 24h34M12 31h34"/><path class="go" d="M68 17l22 15-22 15z"/>`)

// 다시 하기. 빈 자리로 내려가는 나무 조각이다.
export const redoIcon = () => svg(96,64,`<rect class="redo-gap" x="20" y="38" width="56" height="21" rx="6"/>
  <rect class="plank" x="20" y="4" width="56" height="21" rx="6"/><path class="plank-line" d="M28 11.500h38M28 17.500h38"/><path class="redo-way" d="M48 29v10M42 34.500l6 6 6-6"/>`)

// 판 하나의 터. 다리가 놓였으면 끝낸 판이고 점선뿐이면 남은 판이다.
export const lotArt = built => svg(56,48,built
  ? `<rect class="lot-water" x="3" y="5" width="50" height="38" rx="11"/><rect class="plank" x="3" y="14" width="50" height="19" rx="5"/><path class="plank-line" d="M9 20.5h38M9 27h38"/>`
  : '<rect class="lot-empty" x="4" y="6" width="48" height="36" rx="11"/>',built ? 'lot built' : 'lot')

// 남은 판 수 그림. 다시 하기와 맛보기에서는 today가 null이라 그리지 않는다.
export function lotsArt(today) {
  if (!today) return ''
  const done = today.chosen - today.left
  return `<div class="lots" role="img" aria-label="오늘 ${today.chosen}판 가운데 ${done}판을 했어요">${
    Array.from({ length:today.chosen },(_,i) => lotArt(i < done)).join('')}</div>`
}

// 다리를 놓을 나무 더미.
export const timberArt = () => svg(130,80,`<ellipse class="rabbit-shade" cx="65" cy="72" rx="60" ry="7"/>${
  [[8,50],[69,50],[38,27]].map(([x,y]) => `<rect class="plank" x="${x}" y="${y}" width="54" height="21" rx="6"/><path class="plank-line" d="M${x + 7} ${y + 7}h38M${x + 7} ${y + 14}h38"/>`).join('')}`)

// 토끼의 집. 바닥이 y 196이다. 창의 불은 app.css의 .lit이 켠다.
export const houseArt = () => svg(200,200,`<ellipse class="rabbit-shade" cx="122" cy="195" rx="74" ry="7"/>
  <path class="chimney" d="M150 74V40h18v52z"/><path class="wall" d="M64 104l57-50 57 50v84q0 7-7 7H71q-7 0-7-7z"/>
  <path class="roof" d="M121 34q6 0 11 5l60 57q6 6 2 11t-11 3L121 62 59 110q-7 3-11-3t2-11l60-57q5-5 11-5z"/>
  <path class="door" d="M82 195v-42q0-20 18-20t18 20v42z"/><circle class="knob" cx="110" cy="167" r="3"/>
  <circle class="window" cx="146" cy="140" r="17"/><path class="window-bar" d="M146 123v34M129 140h34"/>`)

export const bushArt = (x,y) => `<path class="bush" d="M${x - 26} ${y}q-9-14 6-19 3-15 18-13 15-4 19 11 16 3 10 21z"/>`

export const carrotArt = () => svg(90,80,`<ellipse class="soil" cx="45" cy="66" rx="42" ry="12"/>${
  [[22,58],[46,62],[69,57]].map(([x,y]) => `<path class="leaf" d="M${x} ${y - 24}q-13-10-9-21 8 3 9 14 1-15 5-17 6 7 1 19 6-8 11-7-1 10-13 14z"/>
  <path class="carrot" d="M${x - 10} ${y - 20}q10-9 21 0 0 16-10 27-10-11-11-27z"/><path class="carrot-line" d="M${x - 7} ${y - 11}h7M${x + 1} ${y - 3}h6"/>`).join('')}`)

export const tuftArt = (x,y) => `<path class="tuft" d="M${x} ${y}q-2-9-8-12M${x} ${y}q0-11 1-16M${x} ${y}q3-8 9-10"/>`
export const flowerArt = (x,y) => `<g class="flower">${[0,72,144,216,288].map(turn =>
  `<ellipse cx="${x}" cy="${y - 5}" rx="3.2" ry="4.5" transform="rotate(${turn} ${x} ${y})"/>`).join('')}</g><circle class="flower-eye" cx="${x}" cy="${y}" r="2.8"/>`
