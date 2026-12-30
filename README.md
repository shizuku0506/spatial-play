# 뚝딱뚝딱 건축가 · spatial-play

토끼가 강을 건널 수 있도록 빈칸을 살피고, 나무 조각을 돌리고, 길을 잇는 모바일 공간 퍼즐을 설계합니다.

**M01 · 1단계 구현 중** — 1단계를 구현하고 있습니다. 진행 상황은 [인수인계](docs/HANDOFF.md)에 있습니다. 원격 동기화는 첫 제작 범위에 없습니다.

## 시작하기

Node.js 20 이상에서 `npm test`로 자동 검사를, `npm run test:browser`로 격리 프로필 Chrome의 모의 검사를 돌립니다. 앱 파일은 모두 `app` 폴더에 있고 미리보기는 이 폴더만 엽니다. 별도 패키지 설치나 빌드 없이 `npm start`로 로컬 미리보기를 열고 [시작 화면](http://127.0.0.1:8080/)을 확인합니다. Python 3이 필요합니다. Ctrl+C로 종료합니다.

## 문서 안내

- [제품 요구사항 PRD](docs/PRD.md) · 문제, 목표, 기대효과, 의사결정
- [기능 명세](docs/SPEC.md) · [화면과 조작](docs/DESIGN.md) · [소재 관리](docs/ASSETS.md)
- [데이터 계약](docs/DATA.md) · [기술 구조](docs/TECH.md) · [인수 기준](docs/ACCEPTANCE.md)
- [협업 규칙](AGENTS.md) · [현재 단계](docs/HANDOFF.md) · [버전 이력](CHANGELOG.md)

공개 소스에는 합성 예시만 사용합니다. 개인정보를 입력받지 않으며 초기 화면은 기록을 저장하거나 전송하지 않습니다.
