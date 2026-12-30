import { COLLECTION } from './content/puzzles.js'
import { createApp } from './ui/app.js'
import { mount as board } from './ui/board.js'
import { mount as complete } from './ui/complete.js'
import { mount as count } from './ui/count.js'
import { mount as guardian } from './ui/guardian.js'
import { mount as lock } from './ui/lock.js'
import { mount as look } from './ui/look.js'
import { mount as map } from './ui/map.js'
import { mount as place } from './ui/place.js'
import { mount as wrap } from './ui/wrap.js'

// 저장소에 손대는 것만으로 막히는 환경이 있다. 저장하지 못해도 놀이는 된다.
let storage = null
try { storage = localStorage } catch {}

createApp({ host:document.querySelector('#app'), storage, collection:COLLECTION, screens:{ map, count, board, complete, wrap, place, look, lock, guardian } })
