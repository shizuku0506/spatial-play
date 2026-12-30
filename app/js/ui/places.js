// 장소마다의 이름과 상징물. 사다리의 차례대로 하나씩 쓴다. 이름은 화면에 적지 않고 버튼 이름으로만 쓴다.
// 상징물은 바닥 가운데가 [0, 0]이고 위로 84까지 올라가는 SVG 글자다. 색은 app.css에 있다.
import { LADDER } from '../core/progress.js'

const TREE = `<path class="trunk" d="M-9 0l3-32h12l3 32z"/>
  <path class="crown" d="M0-83q18 0 23 14 17 3 17 20 0 20-22 20-8 7-18 7t-18-7q-22 0-22-20 0-17 17-20 5-14 23-14z"/>
  <g class="fruit"><circle cx="-20" cy="-45" r="6"/><circle cx="1" cy="-62" r="6"/><circle cx="21" cy="-47" r="6"/><circle cx="-1" cy="-36" r="6"/></g>`
const MILL = `<path class="wall" d="M-19 0l6-50h26l6 50z"/><path class="roof" d="M-17-48L0-68l17 20z"/><path class="door" d="M-7 0v-13q0-8 7-8t7 8V0z"/>
  ${[20,110,200,290].map(turn => `<g transform="translate(0 -45) rotate(${turn})"><path class="sail" d="M2-6h12v-28H2z"/><path class="spar" d="M0 0v-37"/></g>`).join('')}<circle class="hub" cx="0" cy="-45" r="5"/>`
const WELL = `<path class="post" d="M-21-16v-42M21-16v-42"/><path class="roof" d="M-36-52L0-80l36 28z"/>
  <path class="spar" d="M0-52v18"/><path class="pail" d="M-9-35H9l-3 14H-6z"/>
  <path class="rock" d="M-29-22h58v15q0 7-7 7h-44q-7 0-7-7z"/><path class="rock-line" d="M-29-11h58M-10-22v11M12-22v11M-1-11V0"/>`
const LIGHT = `<path class="wall" d="M-18 0l6-52h24l6 52z"/><path class="stripe" d="M-16.200-16l1.800-16h28.800l1.800 16z"/>
  <path class="lamp" d="M-10-52v-15h20v15z"/><path class="roof" d="M-15-66L0-82l15 16z"/><path class="post" d="M-16-52h32"/><path class="door" d="M-6 0v-7q0-6 6-6t6 6v7z"/>`
const SHROOM = `<path class="wall" d="M-20-36q-7 20-4 36h48q3-16-4-36z"/><path class="door" d="M-8 0v-14q0-9 8-9t8 9V0z"/>
  <path class="cap" d="M-42-33q0-47 42-47t42 47q-20 8-42 8t-42-8z"/><g class="dot"><ellipse cx="-18" cy="-51" rx="8" ry="7"/><ellipse cx="9" cy="-62" rx="8" ry="6"/><ellipse cx="24" cy="-43" rx="6" ry="6"/></g>`

const PLACES = [
  { name:'과일나무 언덕', art:TREE }, { name:'풍차 들판', art:MILL }, { name:'우물가', art:WELL },
  { name:'등대 길', art:LIGHT }, { name:'버섯집 마당', art:SHROOM }
]
// 아직 그리지 않은 뒤쪽 걸음은 앞의 것을 돌려 쓴다.
export const placeOfStep = step => PLACES[LADDER.indexOf(step) % PLACES.length]
export const landmarkIcon = step => `<svg class="landmark" viewBox="-54 -88 108 92" aria-hidden="true" focusable="false">${placeOfStep(step).art}</svg>`
