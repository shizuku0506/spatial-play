// 출발값을 모아 두는 곳. 아이와 확인한 뒤 여기서만 고친다.

// 자리 맞춤에서 같은 거리로 볼 차이(칸). 이보다 작으면 위쪽, 그다음 왼쪽 자리를 고른다.
export const SNAP_TIE = 0.01

// 판의 폭과 높이의 한도(칸).
export const BOARD_MAX = 4

// 걸음별 혼자 하는 판의 서로 다른 배치 목표. 적지 않은 걸음은 LAYOUT_TARGET_DEFAULT다.
export const LAYOUT_TARGET = Object.freeze({ a1:8, a2:8, a3:8, a4:6, a5:6 })
export const LAYOUT_TARGET_DEFAULT = 8

// 판 목록의 조건(명세 2·3장). 목록의 끝과 처음을 이어서 센다.
// 맞는 조각의 조각함 자리가 이만큼 이어 같으면 안 된다.
export const SEAT_RUN = 3
// 맞는 조각의 자리가 이만큼 이어 번갈아 나오면 안 된다(가1, 가2).
export const SEAT_ALTERNATE = 5
// 가3에서 맞는 막대가 가장 짧은 판의 한도.
export const A3_SHORTEST_MAX = 2
// 가4의 혼자 하는 판은 처음 이만큼이 돌려야 맞는 판이다.
export const A4_TURNED_FIRST = 2
// 가4에서 이어진 A4_WINDOW판에 처음부터 방향이 맞는 판은 A4_READY_MAX판까지다.
export const A4_WINDOW = 3
export const A4_READY_MAX = 1

// 진행 규칙(명세 4장). 직접 근거가 없는 출발값이다.
// 단서 없이 낸 혼자 하는 판을 도움 없이 이만큼 끝내면 다음 걸음이 열린다.
export const PASS_CLEAN = 2
// 도움이 나온 판이 이만큼 먼저 차면 받침 판으로 넘어간다.
export const PROP_HELPED = 2
// 받침 판을 이만큼 끝내면 단서 없는 판으로 돌아간다.
export const PROP_BOARDS = 2
// 단서 없는 판을 이만큼 이어 그만두면 같은 판부터 받침 판으로 낸다.
export const PROP_QUITS = 2
// 지난 복습 뒤 본 순서의 판을 이만큼 끝내야 다음 놀이의 첫 판으로 복습 판을 낸다.
export const REVIEW_GAP = 2
// 한 걸음의 본 순서에서 끝냈거나 그만둔 판이 이 수를 넘도록 다음 걸음이 열리지 않으면 보호자에게 표시한다.
export const STAY_QUIET = 10

// 설정의 처음 값과 고를 수 있는 값(명세 7·8장).
// 오늘 고를 수 있는 가장 많은 판 수와 그 처음 값, 기본 판 수의 처음 값.
export const MOST_BOARDS = [2,3]
export const MOST_BOARDS_START = 3
export const BOARDS_START = 3
// 같은 조각이 몇 번째로 어긋날 때부터 도움이 나올지.
export const HELP_AT_CHOICES = [1,2,3]
export const HELP_AT_START = 2

// 도움(명세 8장). 놓기, 다시 집기, 돌리기, 거절 없이 이만큼(초) 지나면 힌트 버튼이 움직여 알린다. 시계는 화면이 잰다.
export const IDLE_NUDGE_SECONDS = 30
