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
