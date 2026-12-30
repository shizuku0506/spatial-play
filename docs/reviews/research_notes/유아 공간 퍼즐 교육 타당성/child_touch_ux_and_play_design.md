# 만 4–7세 아동의 터치 인터랙션 UX와 놀이 설계 (폰·태블릿)

조사 기준일: 2026-12-30. 핵심 연령대 만 5–6세, 여유 범위 만 4–7세.

**검증 표기** (모든 항목 끝에 표기)

- `[원문·직독]` 원문 전문(PDF 텍스트)을 내려받아 직접 읽고 수치·문장을 확인함
- `[원문·도구]` 원 페이지를 웹 조회 도구로 읽음(인용문은 도구가 추출 → 어구가 미세하게 다를 위험 있음)
- `[초록]` 초록만 확인(출판사 초록 또는 OpenAlex 색인 초록). 본문 수치·방법은 미확인
- `[2차]` 검색 요약·보도자료·인용 논문을 통한 간접 확인. 원문 미확인 → 인용 전 재확인 필요

**초안 설계 선택별 판정 요약** (상세 근거는 각 질문 절 참조)

| 초안 선택 | 판정 | 한 줄 근거 |
|---|---|---|
| 탭으로 선택 → 탭으로 배치(드래그는 선택) | 대체로 지지, 단 직접 비교 근거 없음 | 탭이 가장 쉬움·드래그는 손가락 연속 접촉과 정밀 배치에서 실패(Sesame, NN/g), WCAG 2.5.7도 비드래그 대안 요구. 그러나 2단계 탭 방식은 스스로 발견하지 못함(NN/g) → 시연 필수 |
| 별도 "회전" 버튼, 90° 단위 | 운동 부담 면에서 지지, 학습 신호 면에서 주의 | 더블탭·롱프레스·두 손가락 회전은 어려움. 그러나 "즉시 90° 전환"식 디지털 탱그램은 실물 대비 회전 문항 향상이 없었음(Antrilli 2019) → 회전 과정을 애니메이션으로 보여줄 것 |
| 확정 전 미리보기 | 근거 부족(직접 연구 없음), 단계 추가 우려 | 아동은 터치에 즉각 반응을 기대(Sesame), 확인 절차는 "중대한 결과"에만 권고, 대화상자는 유아에게 문제(Tang 2013) → "즉시 배치 + 쉬운 되돌리기"와 사용성 테스트로 비교 필요 |
| 힌트는 아이가 요청할 때만 | 부분 지지, 위험 있음 | 유아도 불확실할 때 선택적으로 도움을 구하지만 개인차 큼(Coughlin 2015). 실무 표준(Sesame)은 오답·무반응 시 시스템이 단계적으로 제공. 요청 버튼은 상위 연령에서 저사용·부정적 함의 보고 |
| 힌트 3단계(빈칸 강조 → 방향 단서 → 시연) | 지지 | Sesame의 3단계 오답 스캐폴딩, 스캐폴딩형 피드백 실험(Callaghan & Reich 2021)과 구조가 일치 |
| 최소 타깃 44×44 CSS px | 유아 기준으로는 부족 | 44px은 성인 일반 기준(WCAG 2.5.5 AAA). 아동 실무 권고는 2cm×2cm(NN/g) — 폰에서 약 120 CSS px에 해당(추정 계산) |
| 타이머 없음 | 지지 | 시간 압박은 조작적 설계 범주(Radesky 2022), 쉬운 조건이 더 오래 플레이(Lomas 2013) |
| 실패 상태 없음 | 지지, 단 "틀렸다는 정보"는 필요 | 오답은 "learning moment"로 다루되 명확히 알려주고 단계적으로 돕는 것이 실무 표준 |
| 자동 진행 없음 | 강하게 지지 | 자동 진행은 조작적 "navigation constraint"로 분류(Radesky 2022), 자동 재생은 유아의 자율적 종료를 줄임(Hiniker 2018) |
| 도움 사용과 무관하게 같은 엔딩 | 지지(간접 근거) | 기대된 조건부 보상이 내재동기를 낮춘다는 문헌과 일치. 이 설계 자체를 검증한 연구는 없음 |

---

## 1. 연령별 제스처 수행 능력(만 3–7세)과 탭-탭 배치·회전 조작·다단계 모드 조작

### Takeaway
탭은 전 연령에서 가장 안정적이고, 한 손가락 드래그는 만 4–6세에 "가능하지만 끊기고 부정확"하며, 더블탭·롱프레스·두 손가락 제스처는 이 연령에 필수 조작으로 쓰면 안 된다는 데 문헌이 수렴한다. 다만 만 5–6세에서 "탭-탭 배치 대 드래그", "조각 직접 탭 회전 대 별도 회전 버튼", "선택→회전→확정 다단계 모드"를 터치스크린에서 직접 비교한 연구는 찾지 못했고, 결과가 엇갈리는 자료도 있다.

### Cited Findings
- **탭이 가장 직관적.** "Tap is the most intuitive and foundational touch interaction for children." 드래그는 가능하나 "have difficulty with finger-on-screen continuity. When applicable, support partial completion." 더블탭은 "Children expect immediate feedback from their touch and tend to think the app is unresponsive when a double tap is required" → 실수 방지용 이탈 차단에만 권고. 핀치는 비필수 동작에만, 멀티터치는 의도치 않게 발생하므로 정답이 필요한 동작에 쓰지 말 것. 플릭은 탭·드래그로 대체되므로 둘 다 동작하게. (2012년 발행, 50건 이상의 자체 터치스크린 연구 기반, 대상은 유아(preschool). **2012년 태블릿 기준이므로 기기 관련 세부는 재검증 필요**) `[원문·직독]` — [Sesame Workshop (2012) Best Practices: Designing Touch Tablet Experiences for Preschoolers](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **입력은 뗄 때가 아니라 닿을 때 등록 권고.** "Children tend to tap the screen too hard, long, or multiple times ... We recommend programming input registration upon touch rather than on lift." 또한 "vast differences between 2-, 3-, and 4-year-olds' dexterity". `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **NN/g(2018, 만 3–12세, 미국·중국 사용성 테스트; 표본 수 미기재):** 만 3–5세는 "Tapping, swiping, dragging on touchscreens"를 수행. 그러나 "Even on touchscreens, dragging can become difficult", "Precise dragging of target through a tunnel or to a specific spot was hard for kids." 대상을 옮기는 방법은 드래그 또는 목적지 탭 두 가지이며 "Designs can be flexible by allowing both forms of interaction." `[원문·도구]` — [Liu (2018) Design for Kids Based on Their Stage of Physical Development, NN/g](https://www.nngroup.com/articles/children-ux-physical-development/)
- **2단계 클릭-클릭 대안은 발견되지 않았다.** 같은 NN/g 글에서, 데스크톱 PBS Kids 게임이 "도구를 클릭/탭한 뒤 대상을 클릭/탭"하는 방식을 허용했지만 참가 아동 중 아무도 이 방법을 발견하지 못했다고 보고(데스크톱 사례, 터치 아님). `[원문·도구]` — [NN/g 2018](https://www.nngroup.com/articles/children-ux-physical-development/)
- **반증 성격의 자료 — 스마트폰에서 만 4–6세 성공률이 낮게 나온 연구.** 뉴델리 유치원·초등 90명(연령군당 30명, 2019년 7월), 자체 제작 스마트폰 앱, "4개 도형 모두에 2분 안에 제스처 수행"이라는 엄격한 기준. 만 4–6세: 의도한 위치 탭 57%, 움직이는 대상 탭 37%, 탭-앤-홀드 20%. 그림 2의 인원수로 계산하면 슬라이드 5/30(17%), 드래그-앤-드롭 3/30(10%), 두 손가락 제스처 0/30(계산은 본 조사자가 그림 수치로 수행). 만 7–8세: 탭 83%, 드래그-앤-드롭 30%, 핀치 회전 10%. 저자 결론: "only single-finger touchscreen gestures should be required". (윤리위 심의 없음, 사전 기기 경험 통제 없음, 인도 표본 → 일반화 주의) `[원문·직독]` — [Yadav et al. (2020) Ability of children to perform touchscreen gestures and follow prompting techniques when using mobile apps, Clin Exp Pediatr 63(6)](https://koreascience.kr/article/JAKO202026163872504.pdf)
- **위와 엇갈리는 자료 — 만 4세면 7개 제스처를 모두 수행.** Hiniker 등(2016)의 선행연구 정리: "at age 4, children were able to learn and successfully perform all of the seven common touchscreen gestures ... tap, flick, slide, drag and drop, rotate, pinch and spread (Aziz et al., 2013)". 같은 저자들의 2013년 관련 논문 초록 기준으로 iPad, 만 2–4세 대상(**2015년 이전 하드웨어**, Hiniker가 인용한 논문과 초록을 확인한 논문이 동일한지는 미확인). `[2차: 인용 논문은 직독, Aziz 원문은 관련 논문 초록만]` — [Hiniker et al. (2016) Hidden symbols, IJHCS 90](https://faculty.washington.edu/alexisr/HiddenSymbols.pdf); [Aziz et al. (2013) Selection of touch gestures for children's applications](https://repository.lboro.ac.uk/articles/conference_contribution/Selection_of_touch_gestures_for_children_s_applications/9403874)
- **만 3–6세는 연령에 따라 정확도가 유의하게 향상.** 아동 89명(만 3–6세)을 포함한 총 129명·4,069회 터치 데이터(페이지 기재 수치, 성인 참가자 수 표기와 합계가 맞지 않아 원 논문 확인 필요), 스마트폰과 태블릿. "significant improvements in children's touch input accuracy from 3 to 6 years old", 과제 시간·정확도는 손가락 민첩성, 그리기 운동, 시공간 처리 능력과 상관. `[원문·도구: 저자 데이터셋 페이지]` — [Vatavu, Cramariuc & Schipor (2015) Touch interaction for children aged 3 to 6 years, IJHCS 74 — dataset page](https://raduvatavu.usv.ro/projects/ChildrenTouchInput)
- 같은 연구에 대해: 성인은 이 연령대 아동보다 제스처 성공률이 약 30% 높다("adults are still 30% more successful"), 탭·더블탭·한 손 드래그-앤-드롭은 성공률이 높았으나 양손(멀티터치) 드래그-앤-드롭은 53.7%로 하락. `[2차: 앞 문장은 Hiniker 2016 인용문 직독, 53.7%는 검색 요약]` — [Hiniker et al. 2016](https://faculty.washington.edu/alexisr/HiddenSymbols.pdf); [원 논문 DOI](https://doi.org/10.1016/j.ijhcs.2014.10.007)
- **만 2–3세(pre-kindergarten)도 한 손가락 회전·확대/축소는 도움 없이 수행, 더블탭·롱탭·두 손가락 회전은 어려움.** 같은 팀이 아동용 앱 100개를 분석한 결과 1개를 뺀 전부가 탭을, 52%가 드래그를 사용. `[2차: 대학 보도자료]` — [ScienceDaily/RUVID (2016) on Nacher et al., Multi-touch gestures for pre-kindergarten children, IJHCS 73](https://www.sciencedaily.com/releases/2016/01/160104080900.htm); [원 논문 DOI](https://doi.org/10.1016/j.ijhcs.2014.08.004)
- **만 4–5세 17명, iPad(석사 논문, 2014):** 네 실험(포인트-터치, 드래그-앤-드롭, 확대/축소, 회전) 모두에서 5세가 4세보다 우수. 포인트-터치는 타깃 간 거리, 드래그-앤-드롭은 타깃 크기를 고려해야 하고, 회전은 시계 방향이 더 수월("smoother"). 구체 치수는 초록에 없음. `[초록]` — [Hamza (2014) Study of Touch Gesture Performance by Four and Five Year-Old Children, MNSU thesis](https://cornerstone.lib.mnsu.edu/etds/354)
- **회전 조작 방식과 공간 학습 — 가장 직접적인 자료.** 만 6세 부모-아동 60쌍을 실물 탱그램 / 디지털-회전(두 손가락 비틀기) / 디지털-탭(더블탭하면 조각이 즉시 90° 시계 방향 전환)에 무선 배정, 약 45분 1회 세션. 사후 공간 과제(CMTT)의 "대각선 회전" 문항 향상: 실물 +18.75%(SD 37.94) 대 디지털-탭 −6.25%(SD 27.95), p = .03. 실물 대 디지털-회전(−1.25%)은 유의하지 않음(p = .12), 두 디지털 조건 간 차이 없음(p = 1.0), 다른 문항 유형은 차이 없음. 저자 해석: "the tap mechanic did not allow for incremental rotation ... it would immediately switch orientation by 90° clockwise in a set order." (박사학위 논문, 조건당 20명, 단기 효과만 측정, 조작 성공률 자체는 측정하지 않음) `[원문·직독]` — [Antrilli (2019) Tangrams 101: Effects of Tangible and Digital Play on Children's Spatial Reasoning and Parental Spatial Language, UC Santa Cruz](https://escholarship.org/uc/item/6mn424sx)
- **탭은 "생각 없이 나오는 우세 반응"일 수 있다.** 만 2–4세 170명 단어 학습 실험: 저소득층 아동은 대상을 탭할 때보다 드래그할 때 더 많이 학습 — "possibly because tapping is a prepotent response that does not require thoughtful attention." 드래그는 "a motorically challenging behavior"로 기술. 만 4–6세(N = 47)는 2세보다 설명 중 탭을 유의하게 덜 함. `[초록: 출판사 페이지 직독]` — [Russo-Johnson et al. (2017) All Tapped Out: Touchscreen Interactivity and Young Children's Word Learning, Front. Psychol.](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.00578/full)
- **마우스 시대 연구는 서로 반대 결론(모두 2015년 이전·비터치).** Inkpen(2001): 아동은 point-and-click이 drag-and-drop보다 빠르고 오류가 적고 선호되었으며, 퍼즐 게임에서 드래그 버전은 푼 퍼즐 수와 동기가 낮았다(연령은 초록에 미기재) `[초록]` — [Inkpen (2001) Drag-and-drop versus point-and-click mouse interaction styles for children](https://doi.org/10.1145/371127.371146); 반면 Donker & Reitsma는 어린 아동에게 drag-and-drop이 click-move-click보다 빠르고 오류가 적다고 보고 `[2차: 검색 요약]` — [Donker & Reitsma, Young children's ability to use a computer mouse, Computers & Education](https://research.vu.nl/en/publications/young-childrens-ability-to-use-a-computer-mouse/)
- **접근성 표준은 드래그의 단일 포인터 대안을 요구.** WCAG 2.2 SC 2.5.7(AA): "All functionality that uses a dragging movement for operation can be achieved by a single pointer without dragging". 허용 예시에 "항목을 탭한 뒤 목적지를 탭"이 포함됨. `[원문·도구]` — [W3C Understanding SC 2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- **조작 용어.** 만 6–7세는 "select", "press and hold" 같은 용어는 낯설어하고 "slide", "swipe"처럼 현실에 대응되는 말은 이해(McKnight & Fitton 2010). `[2차: Hiniker 2016 인용문 직독]` — [Hiniker et al. 2016](https://faculty.washington.edu/alexisr/HiddenSymbols.pdf)

### Inferences
- "탭 선택 → 탭 배치, 드래그는 선택"은 운동 능력 근거(탭 최우선, 드래그의 연속 접촉·정밀 배치 실패)와 접근성 표준(2.5.7)에 부합한다. NN/g의 "둘 다 허용" 권고와도 일치한다. 단, 만 5–6세 터치스크린에서 두 방식을 직접 비교한 실험은 없으므로 "탭-탭이 드래그보다 쉽다"는 증명된 사실이 아니라 합리적 가설이다.
- 탭-탭의 약점은 두 가지다. (1) 발견 가능성: 아동은 2단계 방식을 스스로 찾지 못했다(NN/g) → 첫 퍼즐에서 반드시 시연해야 한다. (2) 탭은 우세 반응이라(Russo-Johnson) 생각 없이 여기저기 눌러 맞추는 시행착오를 부추길 수 있다 → 배치 결과에 정보성 피드백이 붙어야 한다(5절).
- 드래그를 선택 기능으로 둘 때는 Sesame 권고대로 "부분 완료"를 지원해야 한다(손가락이 떨어져도 조각이 원위치로 튕겨 돌아가지 않고, 가까운 칸에 붙거나 선택 상태로 남는 방식).
- 별도 회전 버튼(탭 1회 = 90°)은 더블탭·롱프레스·두 손가락 회전을 피하므로 운동 부담 면에서 가장 안전하다. "조각 자체를 탭해 회전"은 탭-선택과 의미가 충돌하고(같은 탭이 선택/회전 두 뜻), 더블탭으로 구분하는 방식은 Sesame가 명시적으로 비권고한다. 두 방식의 직접 비교 근거는 없다.
- Antrilli(2019)는 "즉시 90° 전환"이 회전 과정의 시각 정보를 없애 공간 학습 신호를 약화시킬 수 있음을 시사한다. 회전 버튼을 쓰더라도 조각이 실제로 도는 과정을 짧은 애니메이션으로 보여주는 것이 교육 목적상 합리적이다(이는 추론이며, 애니메이션 유무를 비교한 연구는 찾지 못함). 시계 방향 고정 회전은 Hamza(2014)의 "시계 방향이 수월"과 상충하지 않는다.
- 선택→회전→확정은 최소 3단계에 상태(선택됨/미리보기 중)가 끼어드는 모드형 조작이다. 직접 근거는 없지만 "즉각 반응 기대", "2단계 방식 미발견", "select 같은 용어 미숙"을 종합하면, 단계 수를 줄이고 매 탭마다 즉각적인 시청각 반응을 주며 현재 상태(어느 조각이 선택됐는지)를 크게 보여주는 것이 안전하다.
- Sesame의 "터치 즉시 등록" 권고와 WCAG 2.5.2(다운 이벤트로 기능을 실행하지 말 것)는 충돌한다. 절충안(추론): 누르는 순간 눌림 표시·소리로 즉각 반응을 주되, 실제 기능 실행은 뗄 때 하고 되돌리기를 쉽게 한다.

### Gaps
- 만 5–6세 대상 터치스크린에서 탭-탭 배치와 드래그를 직접 비교한 실험을 찾지 못함(마우스 연구만 존재하고 서로 상충).
- 조각 직접 탭 회전 대 별도 회전 버튼, 다단계 모드형 조작(선택→회전→확정)을 이 연령에서 다룬 연구를 찾지 못함.
- Nacher 등(2015), Vatavu 등(2015), Anthony 등(2019), Woodward 등(2016)의 원문은 유료·봇 차단·서버 오류로 읽지 못해 성공률 수치가 2차 인용에 의존함.
- Yadav(2020)의 낮은 성공률과 Aziz(2013)·Vatavu(2015)의 높은 성공률의 차이가 기기(폰 대 태블릿), 성공 기준, 표본(사전 경험) 중 무엇에서 오는지 분리한 연구 없음. 폰 화면에서 만 5–6세의 드래그 정확도 자료가 특히 부족.
- 롱프레스의 만 5–6세 수행 자료는 Yadav(만 4–6세 20%, 엄격 기준) 외에 찾지 못함.
- 2023–2025년에 유아 터치 제스처·인터랙션 설계를 다룬 체계적 문헌고찰은 검색되지 않음. 통합 권고로는 Anthony 등(2019, MTAGIC 프로젝트 6개 연구 종합, DOI 10.1016/j.ijhcs.2019.02.005)이 가장 최근으로 보이며, 핵심 실증 연구 대부분이 2012–2016년 기기 기준임.

---

## 2. 미리보기 후 확정 대 즉시 배치 + 쉬운 되돌리기

### Takeaway
어린 아동에게 "미리보기 후 확정"과 "즉시 실행 + 되돌리기"를 비교한 실증 연구는 찾지 못했다. 간접 근거는 일상적 조작에 확인 단계를 넣는 것에 불리하다: 아동은 즉각 반응을 기대하고, 확인 절차는 "중대한 결과"에만 권고되며, 확인 대화상자는 미취학·저학년 아동에게 실제로 문제를 일으켰다.

### Cited Findings
- **확인은 중대한 결과에만.** "It is a good idea to require confirmation when a major program consequence will result, such as deleting a picture" — 색상과 익숙한 아이콘(초록 체크, 빨간 X)을 쓴 확인 오버레이 권고. `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **즉각 반응 기대.** "Children expect immediate feedback from their touch. Sound effects are an effective way to communicate input registration." `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **대화상자는 아동에게 "놀랄 만큼 문제".** 과학관에서 만 3–12세 111명이 그림 프로그램(Tux Paint, 데스크톱)을 쓰는 것을 관찰: "dialogs were surprisingly problematic to the children". 읽기 전 아동(만 3–5세)은 인과(왜 떴는지), 목적, 방해, 의사소통 문제를, 반-읽기 아동(만 6–7세)은 결과(선택의 귀결) 이해 문제를 주로 겪음. 제안: 행동과 연결된 말풍선형 대화, 비텍스트 단서로 "안전한 버튼" 유도. (2013년, 마우스 기반, 2쪽 분량의 탐색적 관찰 → **근거 강도 낮음, 2015년 이전**) `[원문·직독]` — [Tang, Rajamanickam & McGrenere (2013) Mommy! Which one should I choose? Exploring the Design of Dialog Boxes for Children](https://www.cs.ubc.ca/labs/edapt/papers/tang2013.pdf)
- **일반 HCI 원칙(아동 특정 아님):** 되돌릴 수 있는 동작은 사전 확인보다 실행 후 되돌리기가 낫다는 실무 논의. `[2차: 검색 요약, 비학술 글]` — [informIT: Ask Forgiveness, Not Permission](https://informit.com/articles/article.aspx?p=1091575)
- **접근성 표준은 "중단 또는 되돌리기"를 인정.** WCAG 2.2 SC 2.5.2(A)는 업 이벤트에서 완료하고 완료 전 중단하거나 완료 후 되돌릴 수 있으면 충족. 목적은 "prevent accidental or erroneous pointer input". `[원문·도구]` — [W3C Understanding SC 2.5.2 Pointer Cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html)
- **상징적 UI 요소는 만 4세 전후까지 이해가 불완전.** 만 2–5세 34명 무선 통제 실험: 상징적 진행 표시·만화 손 시연은 만 3세 미만에게 접근 불가, 만 3–5세는 설계 조건에 따라 이해, "by age 4, children were equally successful in the symbolic and non-symbolic variants". `[원문·직독]` — [Hiniker et al. (2016) Hidden symbols](https://faculty.washington.edu/alexisr/HiddenSymbols.pdf)

### Inferences
- 실패 상태가 없는 퍼즐에서 잘못 놓은 조각의 비용은 "다시 집어 옮기기"뿐이므로, Sesame 기준("중대한 결과")으로는 배치마다 확정 단계를 둘 근거가 약하다. 확정 단계는 탭 횟수를 늘리고 "미리보기 중"이라는 추가 모드를 만든다.
- 반투명 미리보기는 "아직 놓이지 않은 미래 상태"를 나타내는 상징적 표현이다. Hiniker(2016)에 비추면 핵심 연령(만 5–6세)은 이해할 가능성이 높지만 만 4세 여유 범위에서는 "이미 놓였다"고 오해할 수 있다(추론).
- 대안은 "탭하면 즉시 놓이고, 놓인 조각을 다시 탭하면 집힌다"는 대칭 구조다. 별도의 되돌리기 버튼(상징 아이콘) 없이 되돌리기가 조작 자체에 내장된다.
- 미리보기가 "예측 → 확인"이라는 학습적 가치를 줄 수 있다는 가설은 그럴듯하지만 이 연령에서 근거를 찾지 못했다. 팀이 미리보기를 유지하려면 모달 대화상자가 아닌 제자리 표시여야 하고, 두 방식을 아동 5–8명 수준의 사용성 테스트로 비교하는 것이 이 질문을 닫는 유일한 방법으로 보인다.

### Gaps
- 만 4–7세 대상 미리보기-확정 대 즉시 실행-되돌리기 비교 연구 없음(검색 범위 내).
- 어린 아동이 되돌리기(undo) 아이콘·개념을 이해하는 연령에 대한 자료를 찾지 못함.
- Hourcade의 아동 인터랙션 설계 개론서와 "4Cs" 논문에 관련 지침이 있을 수 있으나 해당 본문을 확인하지 못함.

---

## 3. 어린 아동용 터치 타깃 크기와 간격(일반 44px/48dp 지침과 비교)

### Takeaway
44×44 CSS px은 성인 일반 접근성 기준(WCAG AAA)이지 아동 기준이 아니다. 아동 대상 실무 권고는 2cm×2cm(NN/g)로 물리 크기가 훨씬 크고, 아동은 작은 타깃·가장자리 타깃에서 성인보다 더 자주 빗맞힌다. 다만 만 4–7세의 "크기별 정확도 곡선"을 최신 폰에서 측정한 통제 실험은 찾지 못했다.

### Cited Findings
- **아동 권고 2cm×2cm.** "We recommend at least 2cm × 2cm touch targets for young children" — 성인 권고(1cm×1cm)의 면적 4배. 5mm 닫기 버튼은 너무 작았다는 사례 포함. (정성적 사용성 테스트 기반 실무 권고, 크기 통제 실험 아님) `[원문·도구]` — [NN/g 2018](https://www.nngroup.com/articles/children-ux-physical-development/)
- **성인 기준 1cm×1cm와 간격.** Parhi, Karlson & Bederson(2006) 연구에 기반. "Citing dimensions in pixel value doesn't effectively communicate this physical aspect of touch targets." 간격은 약 2mm가 "the often-recommended minimum". "Young children require large, easy-to-reach controls". `[원문·도구]` — [Harley (2019) Touch Targets on Touchscreens, NN/g](https://www.nngroup.com/articles/touch-target-size/)
- **WCAG 2.2:** SC 2.5.8 Target Size (Minimum, AA)는 24×24 CSS px, SC 2.5.5 (Enhanced, AAA)는 44×44 CSS px. 수혜 대상은 손 떨림 등 운동 장애, 큰 손가락, 터치가 주 입력인 모바일 사용자로 기술되며 아동은 언급되지 않음. `[원문·도구]` — [W3C Understanding SC 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **수치 없는 실무 원칙.** "Hot spots must be large and adequately isolated from one another." 태블릿에서 아동은 손목을 화면 아래 가장자리에 올려놓아 그곳의 아이콘을 실수로 눌러 활동에서 이탈 → 아래 가장자리에서 떨어뜨려 배치. `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **아동은 성인보다 더 자주 빗맞힌다(MTAGIC 계열).** 첫 연구에서 전체 타깃 빗맞힘 아동 46% 대 성인 32%, 두 번째 연구 23% 대 17%. 가장 작은 타깃이 가장 어렵고, 가장자리 여백(edge padding)이 있는 타깃은 빗맞힘이 약 2배. "holdover"(직전 타깃 위치를 다시 누름)의 96%가 아동, 81%가 가장 작은 타깃에서 발생. 권고: 타깃 활성 영역 확대. (초기 연구의 정확한 연령 범위와 타깃 치수는 미확인) `[2차: 발표 슬라이드·논문의 검색 요약]` — [Anthony et al., ITS 2012 talk slides](https://fr.slideshare.net/umbcinfosystems/anthony-etalits2012talk); [Anthony et al. (2019) IJHCS](https://doi.org/10.1016/j.ijhcs.2019.02.005)
- **만 5–10세 30명과 성인 30명 비교(CHI 2016):** 인터페이스의 시각적 복잡도가 일부 터치 상호작용(주로 시각적 현저성 관련)에 영향, 제스처 인식에는 영향 없음. `[초록]` — [Woodward et al. (2016) Characterizing How Interface Complexity Affects Children's Touchscreen Interactions](https://doi.org/10.1145/2858036.2858200)
- **만 5–10세 54명:** 아동의 터치 포인팅 시간은 표준 Fitts 법칙(명목 타깃 폭)으로 잘 예측됨(R² = 0.93). 즉 타깃이 크고 가까울수록 빠르다는 일반 원리가 아동에게도 적용. `[원문·도구: NSF 저장소 초록]` — [Woodward et al. (2020) Examining Fitts' and FFitts' Law Models for Children's Pointing Tasks on Touchscreens](https://par.nsf.gov/biblio/10175145)
- **만 4–5세:** 포인트-터치는 타깃 간 거리, 드래그-앤-드롭은 타깃 크기가 수행에 영향(치수 미기재). `[초록]` — [Hamza 2014](https://cornerstone.lib.mnsu.edu/etds/354)

### Inferences
- **물리 크기 환산(본 조사자의 계산, 가정: 폰에서 1인치 ≈ 150–165 CSS px).** 44 CSS px ≈ 7–7.5mm로, NN/g 아동 권고 2cm의 약 3분의 1 길이다. 2cm는 폰에서 약 118–126 CSS px, 9.7–10.2인치급 태블릿(1인치 ≈ 132pt)에서 약 104pt에 해당한다. 실제 기기별 밀도는 다르므로 실측이 필요하다.
- 따라서 "44×44 CSS px 최소"는 보조 컨트롤(부모용 설정, 닫기 등)의 하한으로는 타당하지만, 아동이 직접 조작하는 조각·칸·회전/놓기 버튼의 기준으로는 근거가 부족하다. 핵심 조작 대상은 가능한 한 2cm에 가깝게(적어도 10mm보다 뚜렷이 크게), 보이는 크기보다 넓은 보이지 않는 히트 영역과 충분한 간격을 두는 쪽이 문헌과 맞는다.
- **폰 화면 제약(계산).** 폭 360 CSS px 폰은 물리적으로 약 5.7cm다. 2cm 타깃은 가로로 2–3개만 들어간다. 4열 격자는 칸당 약 80–85px(약 13mm)이 한계다. 즉 폰 세로 화면에서는 격자 크기(칸 수)와 타깃 크기가 직접 충돌하므로, 초기 단계의 작은 격자, 가로 화면, 태블릿 우선 여부를 설계 결정으로 다뤄야 한다.
- 아래 가장자리 실수 터치(Sesame)와 가장자리 여백 빗맞힘(Anthony)을 함께 고려하면, 주요 버튼은 화면 가장자리에 "붙이되 여백을 터치 영역에 포함"하거나 가장자리에서 충분히 띄우는 둘 중 하나로 일관되게 처리해야 한다. 이탈을 일으키는 버튼(홈, 종료)은 아래 가장자리에 두지 않는다.
- holdover 현상은 연속 배치에서 "방금 누른 자리를 다시 누르는" 오류가 아동에게 흔함을 뜻한다. 같은 자리의 연속 탭이 의도치 않은 동작(예: 방금 놓은 조각을 다시 집기)을 일으키지 않도록 짧은 무시 구간을 두는 것을 검토할 만하다(추론).

### Gaps
- 만 4–7세의 타깃 크기별 정확도를 최신 폰에서 측정한 통제 실험을 찾지 못함. 2cm는 실무 권고이고 실험적 최적값이 아님.
- Anthony 등의 수치는 원문 미확인(서버 오류). 대상 연령이 초기 연구에서는 학령기 중심일 가능성이 있어 만 4–6세로의 일반화는 불확실.
- 아동용 간격(타깃 사이 거리) 수치 권고는 찾지 못함(성인 약 2mm만 확인).
- Apple(44pt)·Google(48dp) 지침의 현행 문구는 이번 조사에서 원문 확인하지 못함.

---

## 4. 글을 읽지 못하는 아동에게 목표 전달하기

### Takeaway
만 3.5세 이후에는 앱 내 음성 지시와 화면 시연을 따를 수 있지만, 음성만으로는 주의를 끌지 못하고 시각적 상태 변화(반짝임 등)만으로는 무엇을 하라는 것인지 전달되지 않는다. 가장 일관되게 지지되는 조합은 "짧은 음성 + 실제 대상 위에서의 움직이는 시연 + 강조 표시"이며, 장식이 많은 상징과 텍스트 도움말은 실패한다.

### Cited Findings
- **만 2–5세 34명, 앱 100개 검토(IDC 2015):** "children under 3 were only able to interpret instructions when they came from an adult model, but that children made rapid gains between age 3 and 3-and-a-half, at which point they were able to follow in-app audio instructions and on-screen demonstrations. The common technique of using visual state changes to prompt gestures was ineffective across this age range." `[초록]` — [Hiniker et al. (2015) Touchscreen prompts for preschoolers](https://doi.org/10.1145/2771839.2771851)
- **상징적 UI의 한계(만 2–5세 34명, 무선 통제 실험).** 인기 앱 94개 중 44%가 상징적 기법(진행 막대, 만화 손 시연)을 사용. 만화 손을 "내 손의 상징"으로 해석한 아동은 전체의 50%이고 연령과 강한 상관(r = .644, p < .001). 만 4세에는 상징/비상징 과제 성공률이 같아짐. 장식을 더한 상징은 성공률을 크게 낮춤. 사전 터치스크린 경험은 수행과 무관(모든 r < .29). `[원문·직독]` — [Hiniker et al. (2016) Hidden symbols](https://faculty.washington.edu/alexisr/HiddenSymbols.pdf)
- **같은 논문의 설계 원칙:** (1) 만 4세 미만에는 대상 연속성 유지(예: 완성한 도형 자체가 줄어들어 진행 표시가 됨, 별 같은 상징 대신), (2) 상징을 장식하지 말 것, (3) 상징과 지시 대상의 연결을 명시("Move your hand just like this one!"), (4) 상징과 대상의 시각적 유사성 유지. 슬라이더, 타이머, 보상, 아바타 등 "state-tracking of any kind"가 같은 부담을 가질 수 있다고 명시. `[원문·직독]` — [Hiniker et al. 2016](https://faculty.washington.edu/alexisr/HiddenSymbols.pdf)
- **음성만으로는 부족.** "Assume preschool-aged children cannot read"; "Children typically do not pay attention to audio instructions alone. Instructions benefit from a corresponding visual component" — 예: 옮길 경로를 잠깐 강조. `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **음성 지시 작성법.** 목표와 방법을 함께 말할 것("State the objective, as well as how to accomplish that objective"), 핵심 지시는 문장 끝에, 짧고 정확하게, 터치 용어는 구체적으로. 비필수 음성은 끊을 수 있게("Children often become impatient with the uninterruptible audio prompts ... especially on replay"). `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **무반응 시 안내와 상호작용 가능 표시.** 게임에서는 6–8초 무반응 후 짧은 다음 행동 제안(time-out). 터치 가능한 것만 터치 가능해 보이게, 보기에서 놀이로 넘어갈 때 소리·시각으로 전환을 알릴 것. 텍스트 "도움말" 섹션은 무용, 성인도 도움말의 튜토리얼을 쓰지 않으므로 시작 화면에 내장. `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **스마트폰, 만 4–6세 30명:** 하나 이상의 앱 내 안내를 따른 비율 63%(초록). 따를 수 있었던 가장 어려운 안내 형식은 음성 17%, 영상 17%, 애니메이션(움직이는 손 기호) 37% — 텍스트를 따른 아동은 없음. 만 7–8세는 97%가 하나 이상을 따랐고 텍스트 안내는 그중 일부(17% + 17%)만 가능. (본문 세부 합계 약 70%와 초록 63%가 정확히 일치하지 않음. 난이도 순서를 고정해 "가장 어려운 것부터" 제시한 설계) `[원문·직독]` — [Yadav et al. 2020](https://koreascience.kr/article/JAKO202026163872504.pdf)
- **시장 실태:** 인기 유아 수학·문해 앱 내용 분석에서 발달에 적합한 안내를 제공하는 앱은 소수. `[초록]` — [Callaghan & Reich (2018) Are educational preschool apps designed to teach?](https://doi.org/10.1080/17439884.2018.1498355)
- **상충 지점:** Sesame는 지시 후 핫스팟을 "glow"나 "sparkle"로 알려주라고 권고하지만, Hiniker(2015)는 시각적 상태 변화만으로 제스처를 유도하는 기법이 만 2–5세에서 비효과적이었다고 보고. `[원문·직독 / 초록]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf); [Hiniker et al. 2015](https://doi.org/10.1145/2771839.2771851)

### Inferences
- 위 상충은 역할 구분으로 해소된다(추론): 반짝임은 "어디가 반응하는지"는 알려주지만 "무엇을 어떻게 하라는지"는 알려주지 못한다. 반짝임은 음성·시연의 보조로만 쓰고 단독 안내로 쓰지 않는다.
- 탭-탭 배치와 회전 버튼은 발견 가능성이 낮으므로(1절), 글 없는 온보딩은 "첫 퍼즐 자체가 시연"인 형태가 적합하다: 실제 조각 위에서 손이 탭 → 회전 버튼 탭 → 칸 탭을 보여주고 바로 아이가 따라 한다. 손 그림은 장식 없는 사실적 형태로, 추상 아이콘이 아닌 실제 조작 대상 위에서 움직여야 한다(Hiniker의 유사성·연결 원칙).
- 소리를 끈 사용을 지원하려면 애니메이션 시연만으로 의미가 완결되어야 한다. 이는 "음성만으로는 어차피 부족하다"는 근거와 같은 방향이므로 추가 비용이 아니라 기본 요건이다.
- 진행 표시·수집 요소도 상징이다. 만 4세 여유 범위를 고려하면 별·막대 대신 "아이가 완성한 것 자체가 쌓이는" 표현이 안전하다(6절과 연결).
- 다시 하기에서는 지시 음성을 끊을 수 있어야 하고, 같은 설명을 매번 강제로 듣게 하면 조급함을 유발한다.

### Gaps
- Hiniker(2015) 본문(연령별 성공률, 시연 유형별 차이)을 읽지 못함.
- 만 5–7세만 따로 본 안내 기법 비교는 Yadav(2020) 외에 찾지 못함. 대부분 만 2–5세 연구.
- 한국어 음성 안내(존댓말/반말, 문장 끝 지시 배치의 한국어 어순 적용)에 대한 근거는 검색하지 못함.
- 아동이 소리를 끄고 쓰는 비율에 대한 자료를 찾지 못함.

---

## 5. 피드백과 힌트: 정보성 피드백, 요청형 대 시스템 제공형, 단계적 스캐폴딩, 반복 오류·무반응 처리

### Takeaway
만 4–5세에서 "왜 맞았는지/틀렸는지"를 담은 스캐폴딩형 피드백은 소리나 일반 칭찬보다 정확도를 높였고, 단계적으로 강해지는 3단계 지원은 실무 표준이다. 힌트를 아이의 요청에만 맡기는 것에는 직접 근거가 없다: 유아는 불확실할 때 선택적으로 도움을 구하지만 개인차가 크고, 상위 연령 게임 연구에서는 힌트 버튼이 저사용되거나 성과를 낮췄다.

### Cited Findings
- **Sesame의 3단계 오답 스캐폴딩(시스템 제공형).** 오답은 "learning moment", 피드백은 "encouraging and incremental". 1차: 오답임을 알리고 격려("That's not it. Try again!"). 2차: 목표 재진술 + 힌트. 3차: 목표 재진술 + 힌트 + 정답 강조 표시, 정답 선택까지 반복. "In some cases, we may suggest moving a child forward if he/she is struggling for a determined period of time." `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **정답 피드백과 무반응 처리.** "Payoffs are very important to children. They keep them motivated and invested" — 가능하면 학습 개념과 아이의 선택을 반영("Nice job choosing the letter A!"). 정오답이 없는 활동에도 입력에 대한 반응은 필요. 무반응 time-out은 게임 6–8초. 도움은 텍스트가 아닌 "context-specific dialogue and visual reinforcement". `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **피드백 유형 실험(만 4–5세 240명, 3×2 설계).** 비언어 소리 / 언어 격려 / 스캐폴딩형 언어 힌트 × 점진적 / 무작위 난이도. "scaffolded feedback was especially useful when provided at the beginning of app play (p < .01)". `[초록]` — [Callaghan & Reich (2021) Mobile app features that scaffold pre-school learning: Verbal feedback and leveling designs, BJET](https://doi.org/10.1111/bjet.13055)
- 같은 연구의 학회 초록: 소리 피드백은 속도를 높였고, 스캐폴딩형 피드백이 정확도에 가장 좋았음. 스캐폴딩형 예시 "You selected the green Plickatoo!", 격려형 예시 "Great job". `[원문·도구]` — [Callaghan & Reich (2019) SRCD abstract](https://reacheveryreader.gse.harvard.edu/which-mobile-app-feedback-and-leveling-designs-best-scaffold-preschool-learning)
- 같은 연구에 대한 2차 요약: 일반 칭찬은 다른 피드백 대비 정확도를 높이지 못했고, 설명형 피드백의 효과는 앱 사용이 늘면서 사라짐. `[2차: 검색 요약(UCL 리뷰 경유)]` — [Outhwaite et al. (2023) review](https://discovery.ucl.ac.uk/10170561/1/Outhwaite%20et%20al.%202023.pdf)
- **시장 실태:** 유아 앱 다수가 정답에 긍정 피드백을 주지만 스캐폴딩형 안내는 드묾. 구조화된 피드백·난이도 조절이 없으면 아동이 시행착오에 의존할 수 있다는 저자 경고. `[초록 + 원문·도구(대학 보도자료)]` — [Callaghan & Reich 2018](https://doi.org/10.1080/17439884.2018.1498355); [UCI News 2018](https://news.uci.edu/2018/09/19/most-preschool-math-literacy-apps-not-designed-to-help-children-learn-uci-study-finds)
- **오답 피드백의 세 모델(유아 수학 앱):** Implication(오답의 결과를 보여주고 스스로 고침), Corrective(정답과 이유를 보여주고 따라 함), Answer-until-correct(틀렸다는 표시만 주고 맞을 때까지). 초록 시점에는 진행 중 연구로 결과 미보고. `[초록]` — [Blair (2013) Learning in Critter Corral, IDC](https://doi.org/10.1145/2485760.2485814)
- **유아의 도움 요청은 선택적.** 만 3–5세 125명 지각 과제: 혼자 답할 때 확신이 낮았던 문항에서 도움을 더 자주 요청. 여아와 마음이론이 발달한 아동이 더 많이 요청. (사람에게 요청하는 상황, 앱 버튼 아님) `[초록]` — [Coughlin et al. (2015) Introspection on uncertainty and judicious help-seeking during the preschool years, Dev. Sci.](https://doi.org/10.1111/desc.12271)
- **힌트가 성과를 낮춘 대규모 실험(초등학생, 분수 게임 Refraction, 약 5만 명).** 네 가지 힌트 설계(내장형/획득형 × 구체/추상) 모두 무힌트 대비 성과 저하: 평가 레벨 승률 무힌트 77.82% 대 힌트 조건 75.52–77.01%(효과크기 V ≈ 0.01–0.04로 매우 작음). 획득형 힌트는 지속 시간을 약간 늘렸지만 성과 이득 없음. (초등 대상, 글과 이미지 힌트, 익명 온라인 플레이 → 만 4–7세·무글자 힌트에 그대로 적용 불가) `[원문·직독]` — [O'Rourke, Ballweber & Popović (2014) Hint Systems May Negatively Impact Performance in Educational Games](https://grail.cs.washington.edu/wp-content/uploads/2015/08/orourke2014hsm.pdf)
- 같은 논문이 인용한 선행 결과: 도움 버튼을 추가하자 레벨 완료 12% 감소, 플레이 시간 15% 감소, 버튼을 실제로 누른 플레이어는 31%. 한 상용 게임에서는 플레이어가 힌트를 "벌"로 여겨 회피했고 "hint"를 "advice"로 바꾸자 반전. 지능형 튜터 문헌에서는 요청형 힌트에서 "students frequently abuse help when it is not needed or refuse help"가 알려져 있음. `[2차: O'Rourke 2014의 인용 서술을 직독]` — [O'Rourke et al. 2014](https://grail.cs.washington.edu/wp-content/uploads/2015/08/orourke2014hsm.pdf)
- **안내된 놀이의 효과(성인 안내, 앱 아님).** 메타분석(17개 연구, N = 3,893, 만 1–8세): 안내된 놀이는 직접 교수 대비 초기 수학(g = 0.24), 도형 지식(g = 0.63), 과제 전환(g = 0.40)에서, 자유 놀이 대비 공간 어휘(g = 0.93)에서 우세. 다른 주요 결과에서는 차이 없음, 연구 간 이질성 큼. 연구비: LEGO Foundation. `[원문·직독]` — [Skene et al. (2022) Can guidance during play enhance children's learning and development in educational contexts?, Child Development](https://www.repository.cam.ac.uk/bitstream/handle/1810/331609/Child%20Development%20-%202022%20-%20Skene%20-%20Can%20guidance%20during%20play%20enhance%20children%20s%20learning%20and%20development%20in%20educational.pdf?sequence=4)
- **만 4–5세 70명:** 안내된 놀이로 도형 속성을 배운 집단이 자유 놀이·교수 집단보다 도형 지식이 높았고 1주 후에도 유지. `[초록]` — [Fisher et al. (2013) Taking Shape, Child Development](https://doi.org/10.1111/cdev.12091)
- **"먼저 혼자 풀기"는 어린 학습자에게 불리한 경향.** 생산적 실패 메타분석(53개 연구): 전체로는 문제 해결 후 교수가 우세(g = 0.36)이나 "Contrasting trends were, however, observed for younger age learners (second to fifth graders)". `[초록]` — [Sinha & Kapur (2021) When Problem Solving Followed by Instruction Works, Rev. Educ. Res.](https://doi.org/10.3102/00346543211019105)
- **"실패하면 더 돕고 성공하면 덜 돕는다"(contingent shift)의 근거는 불안정.** Wood 등의 블록 피라미드 연구(만 3–5세)에서 유래했으나, 사전등록 재현 연구(만 3세 285명)는 조건부 교수가 이후 독립 수행에 미치는 효과를 재현하지 못함. `[2차: 검색 요약]` — [Smit, de Kleijn & Wicherts, What it takes to tutor — a preregistered direct replication](https://research-portal.uu.nl/en/publications/what-it-takes-to-tutora-preregistered-direct-replication-of-the-s/)
- **무반응·포기 시 캐릭터의 압박은 조작적 설계로 분류됨.** 예: 캐릭터가 "Do you want to give up?"이라고 묻는 것(parasocial relationship pressure). `[원문·도구]` — [Radesky et al. (2022) JAMA Network Open](https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2793493)

### Inferences
- 초안의 3단계 힌트(빈칸 강조 → 방향 단서 → 시연)는 Sesame의 3단계(알림 → 목표 재진술 + 힌트 → 정답 강조)와 구조가 같고, 약한 도움에서 강한 도움으로 가는 순서도 일치한다. 이 부분은 근거와 잘 맞는다.
- "요청할 때만"은 Sesame 실무(오답·무반응이 트리거)와 다르다. 요청형만 둘 경우의 위험: (a) 도움을 구하지 않는 아이(Coughlin의 개인차: 남아, 마음이론이 덜 발달한 아동)가 조용히 막힌 채 이탈, (b) 버튼 아이콘이 상징이라 의미를 모를 수 있음(4절), (c) 상위 연령에서 보고된 "도움 요청의 부정적 함의". 반대로 시스템이 자동으로 답을 보여주면 자율성과 시행착오 학습을 해친다.
- 근거와 양립하는 절충(추론, 검증 필요): 힌트 버튼은 항상 보이게 두고, 같은 조각에서 오류가 반복되거나 무반응이 길어지면 버튼이나 캐릭터가 "도움이 있다"는 것을 부드럽게 알리되(자동 공개가 아닌 제안), 실제 공개는 아이의 탭으로만 일어나게 한다. 퍼즐은 생각하는 시간이 정상이므로 Sesame의 6–8초를 그대로 쓰기보다 더 길게 잡고 테스트로 조정한다. 제안 문구·표정은 압박("포기할 거야?")이 아니라 중립이어야 한다.
- 힌트 남용: 점수·보상·엔딩 차이가 없으므로 남용의 유인은 작다. 다만 "힌트 3번 = 자동 풀이"가 가장 쉬운 경로가 되면 퍼즐이 탭 반복으로 변한다. 3단계 시연 후에도 마지막 배치는 아이가 직접 하게 하는 것이 Corrective 모델("보여주고 따라 하게")과 맞는다.
- 오답 피드백은 맞음/틀림 신호보다 "왜 안 맞는지"가 보이는 형태가 지지된다: 조각이 칸에서 삐져나오는 부분이나 겹치는 부분을 잠깐 보여주는 Implication형 시각 피드백. 음성을 쓸 경우 일반 칭찬("잘했어") 대신 무엇을 했는지 말해주는 문장("세모를 돌려서 딱 맞췄네")이 근거에 가깝다. 단, 이 연령에서 Implication형이 Corrective형보다 낫다는 결과는 확인하지 못했다.
- "실패 상태 없음"은 오답을 알리지 않는다는 뜻이 되어서는 안 된다. Sesame도 "That's not it"을 분명히 말한다. 없애야 할 것은 벌(생명 감소, 처음부터 다시, 부정적 소리)이지 정보가 아니다.
- 오랜 고전 시 "앞으로 넘겨주기"(Sesame)에 해당하는 장치로, 더 쉬운 퍼즐을 제안하거나 나중에 다시 하도록 남겨두는 선택지를 줄 수 있다. 자동 이동이 아니라 선택지여야 초안의 "자동 진행 없음"과 일관된다.

### Gaps
- 만 4–7세가 앱의 힌트 버튼을 실제로 얼마나 누르는지(회피·남용 비율)를 측정한 연구를 찾지 못함. 요청형 대 시스템 제공형 힌트를 이 연령에서 비교한 실험도 없음.
- Blair(2013)의 세 피드백 모델 비교 결과를 확인하지 못함.
- 공간 퍼즐에서 "틀린 배치의 시각적 귀결을 보여주는" 피드백의 효과를 직접 검증한 연구 없음(검색 범위 내).
- 무반응 안내의 적정 지연 시간에 대한 실험 근거 없음(Sesame의 6–8초는 내부 테스트 기반 실무값, 2012년).

---

## 6. 화폐·순위·연속 출석·타이머 없이 지속 참여 만들기, 조작적 설계

### Takeaway
기대된 조건부 보상이 아동의 이후 자발적 흥미를 낮춘다는 것은 고전 실험과 메타분석으로 지지되지만 효과 크기와 일반성에는 오랜 논쟁이 있다. 유아 앱의 조작적 설계(캐릭터 압박, 시간 압박, 자동 진행, 유인물)는 매우 흔하며 피해야 할 구체 목록이 있다. 반면 "보상 없는 설계가 유아 앱에서 장기 참여를 유지한다"는 직접 근거와, 만 4–7세 게임에서 자기결정이론을 검증한 실험은 찾지 못했다.

### Cited Findings
- **과잉정당화 고전 실험.** 활동에 흥미가 있던 아동을 세 조건에 배정: 보상을 약속받고 활동 / 예고 없이 보상 / 보상 없음. 약속된 보상 조건만 이후 자발적 흥미가 감소. (유아원 아동 대상이라는 점은 2차 확인) `[초록]` — [Lepper, Greene & Nisbett (1973) Undermining children's intrinsic interest with extrinsic reward](https://doi.org/10.1037/h0035519)
- **메타분석(128개 연구).** 참여 조건부, 완료 조건부, 수행 조건부 보상이 자유 선택 내재동기를 저해(d = −0.40, −0.36, −0.28). 긍정적 피드백은 향상(자유 선택 d = 0.33, 자기보고 흥미 d = 0.31). "Tangible rewards tended to be more detrimental for children than college students, and verbal rewards tended to be less enhancing for children than college students." `[초록]` — [Deci, Koestner & Ryan (1999) Psychological Bulletin 125(6)](https://doi.org/10.1037/0033-2909.125.6.627)
- **논쟁:** Cameron & Pierce(1994)의 메타분석은 저해 효과가 미미하다고 결론, Deci 등은 그 분석에 결함이 있다고 반박. 논쟁이 지속되므로 효과 크기는 "논쟁 중"으로 취급해야 함. `[2차: 검색 요약]` — [Deci, Koestner & Ryan (2001) Rev. Educ. Res.](https://journals.sagepub.com/doi/10.3102/00346543071001001)
- **20개월 영아:** 물질 보상을 받은 뒤 도움 행동이 칭찬·무보상 조건보다 감소. `[초록]` — [Warneken & Tomasello (2008) Extrinsic rewards undermine altruistic tendencies in 20-month-olds](https://doi.org/10.1037/a0013860)
- **유아 앱의 조작적 설계 실태(만 3–5세 160명이 가장 오래 쓴 앱 133개).** 범주와 앱 비율(플레이 연장 목적 / 구매 유도 목적): 캐릭터의 관계 압박 24.8% / 18.8%, 시간 압박(카운트다운, "Limited time only!") 17.3% / 10.5%, 내비게이션 제약(나가기 숨김, 자동 진행 레벨) 45.9% / 36.8%, 유인물(결정 지점의 스티커·트로피·반짝이는 버튼) 45.1% / 45.9%. 플레이 연장 요소 보유 앱 64.7%, 조작 요소가 전혀 없는 앱 19.6%, 아동의 98.8%가 하나 이상에 노출. 무료 앱 중앙값 3.0개 대 유료 1.0개. PBS KIDS 앱은 자동 재생 외에 없음. 저학력 가정 아동의 앱에 더 많음(탐색적 분석). 연구의 정의: "used age-inappropriate interaction or reduced user autonomy in service of the monetization goals". `[원문·도구]` — [Radesky et al. (2022) Prevalence and Characteristics of Manipulative Design in Mobile Applications Used by Children, JAMA Netw Open 5(6):e2217641](https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2793493)
- **교육 앱 품질(다운로드 상위 100개 + 유아가 자주 쓴 24개).** 네 기둥 전반에서 점수 낮음. 무료 앱은 "distracting enhancements" 때문에 학습 몰입(기둥 2) 점수가 유의하게 낮음. `[초록]` — [Meyer et al. (2021) How educational are "educational" apps for young children?, J. Children and Media](https://doi.org/10.1080/17482798.2021.1882516)
- **네 기둥 프레임워크:** 능동적, 몰입적, 의미 있는, 사회적 상호작용이 있는 학습 + 지원된 학습 목표. `[초록]` — [Hirsh-Pasek et al. (2015) Putting Education in "Educational" Apps, Psychol. Sci. Public Interest](https://doi.org/10.1177/1529100615569721)
- **선택·새로움·긴장감이 난이도보다 동기에 중요할 수 있음(온라인 교육 게임 2만여 세션).** 난이도를 스스로 고르면 중간 난이도가 가장 동기 부여, 임의 배정하면 가장 쉬운 것이 가장 동기 부여. 새로움은 중간 수준이 최적. 결론: "not too hard, not too boring". (같은 연구진의 2013년 논문에 따르면 플랫폼 이용자는 4–8학년 중심 → 만 4–7세 일반화 주의) `[초록 / 2013년 논문은 원문·직독]` — [Lomas et al. (2017) Is Difficulty Overrated?, CHI](https://doi.org/10.1145/3025453.3025638); [Lomas et al. (2013)](https://www.stat.cmu.edu/~brian/463-663/project-part-one/Optimizing%20Challenge.pdf)
- **진행 표시는 상징보다 대상 자체로.** 별 같은 상징 보상을 "완성한 도형 자체가 줄어들어 화면 가장자리에 남는" 방식으로 바꾸는 설계를 제안. `[원문·직독]` — [Hiniker et al. 2016](https://faculty.washington.edu/alexisr/HiddenSymbols.pdf)
- **배지·스티커보다 다음 단계 열기.** 유아 앱 내용 분석 저자들은 배지·스티커보다 기술·상위 레벨이 열리는 방식이 더 내재적 동기에 가깝다고 권고(검증된 결과가 아니라 저자 권고). `[원문·도구: 대학 보도자료]` — [UCI News 2018](https://news.uci.edu/2018/09/19/most-preschool-math-literacy-apps-not-designed-to-help-children-learn-uci-study-finds)
- **정답 보상에 대한 실무 관점은 다름.** Sesame는 "Payoffs are very important to children"이라며 정답 시 효과음·애니메이션을 권고 — 단 학습 개념과 아이의 선택을 반영하는 보상. `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **소아과·규제 관점.** AAP 2026 정책 성명: "digital ecosystems that prioritize engagement and commercialization often encourage prolonged use, which in turn can displace healthy behaviors". 부모용 해설은 자동 재생, 끝없는 스크롤, "rewards that keep them playing"을 지목. `[초록 + 원문·도구]` — [AAP (2026) Digital Ecosystems, Children, and Adolescents: Policy Statement, Pediatrics](https://doi.org/10.1542/peds.2025-075320); [HealthyChildren.org 해설(2026-06-03 갱신)](https://www.healthychildren.org/English/family-life/Media/Pages/helping-kids-thrive-in-a-digital-world-AAP-Policy-Explained.aspx)
- 영국 ICO 아동 규약(표준 5)은 보상 루프, 연속 스크롤, 알림, 자동 재생을 참여 연장용 "sticky" 기능으로 열거하고, 진행을 잃지 않고 언제든 쉴 수 있는 일시정지 장치를 권고. `[2차: 검색 요약, 원 페이지 접속 차단]` — [ICO Age appropriate design code, Standard 5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/)
- UNICEF RITEC-8 프레임워크(자율성, 유능감 등 8개 차원)와 설계 도구(2024년 11월)는 18개국 787명, 주로 만 8–12세 아동 연구에 기반, LEGO 재단 지원. 대상 연령이 본 제품보다 높음. `[2차: 검색 요약]` — [UNICEF RITEC Design Toolbox](https://www.unicef.org/childrightsandbusiness/workstreams/responsible-technology/online-gaming/ritec-design-toolbox)

### Inferences
- 화폐·순위·연속 출석·타이머를 쓰지 않는 결정은 두 갈래 근거와 맞는다: (a) 기대된 조건부 보상이 아동의 이후 자발적 흥미를 낮춘다는 실험·메타분석, (b) 유아 앱의 조작적 설계 목록(시간 압박, 유인물, 자동 진행). 단, (a)는 대부분 실험실 단기 과제이고 효과 크기 논쟁이 있으므로 "보상을 넣으면 반드시 해롭다"가 아니라 "넣을 이유가 약하고 위험이 있다" 수준으로 서술하는 것이 정확하다.
- "도움 사용과 무관하게 같은 엔딩"은 힌트 미사용에 수행 조건부 보상을 걸지 않는다는 뜻이다. Lepper(1973)에서 저해가 나타난 것은 "약속된" 보상뿐이었으므로, 약속하지 않은 동일한 마무리 연출은 그 위험 범주에 들지 않는다(추론).
- 보상 전면 배제와 "payoff는 중요하다"(Sesame)는 상충해 보이지만 구분이 가능하다: 정보성·과제 내재적 반응(조각이 딱 맞는 연출, 완성된 건축물이 세계에 놓임, 무엇을 해냈는지 말해주는 음성)은 Deci 메타분석의 "긍정적 피드백" 쪽이고, 과제와 무관한 누적 화폐·스티커는 "유형 보상" 쪽이다.
- 서사·세계 꾸미기·수집을 메타 진행으로 쓰는 것 자체를 검증한 유아 연구는 찾지 못했다. 설계 조건은 도출할 수 있다: (1) 수집물은 추상 카운터가 아니라 아이가 만든 것 자체(Hiniker), (2) "하나만 더 하면 얻는다"처럼 계속할지 결정하는 지점에 유인물로 제시하지 않을 것(Radesky의 lure 정의), (3) 캐릭터가 계속하라고 조르거나 떠나면 슬퍼하지 않을 것(parasocial pressure), (4) 미완성 세트를 압박으로 쓰지 않을 것.
- 주의: Radesky의 정의는 "수익화 목적"을 전제하므로 수익화가 없는 제품의 수집 요소가 곧 조작적 설계인 것은 아니다. 그러나 같은 기법은 목적과 무관하게 아동의 중단 결정을 어렵게 만들 수 있다.
- "다음 퍼즐 열기"도 완료 조건부 보상의 성격을 가진다(Deci의 d = −0.36 범주). 완전히 피하려면 열림을 보상으로 포장하지 말고 처음부터 보이는 지도에서 순서대로 갈 수 있게 하거나, 몇 개 중 고르게 하는 방식이 있다(Lomas 2017의 "선택" 효과와도 맞음).
- 재방문 동기는 새로움(중간 수준의 변화)과 선택에서 얻는 쪽이 근거에 가깝다: 같은 조작 규칙에 새 모양·새 주제를 조금씩 바꾸는 구성.

### Gaps
- 만 4–7세 디지털 게임에서 자기결정이론(자율성·유능감·관계성)을 실험적으로 검증한 연구를 찾지 못함.
- 보상 없는 유아 앱의 장기 재방문·유지율 자료 없음. 서사·세계 꾸미기·수집의 효과를 이 연령에서 검증한 연구 없음.
- 보상 저해 효과가 "아이가 스스로 선택해 시작한 앱 놀이" 맥락에서 재현되는지 불명(대부분 그리기 등 오프라인 과제).
- ICO 규약 원문과 UNICEF RITEC 원문은 직접 확인하지 못함. 한국 내 아동 대상 조작적 설계 규제·가이드는 조사하지 못함.

---

## 7. 세션 길이와 화면 시간 지침(AAP, WHO, 한국), 자연스러운 종료 지점

### Takeaway
만 5세 미만에 대해 WHO와 한국 스마트쉼센터 가이드라인은 "하루 1시간 이내, 적을수록 좋음"을 유지하고, AAP는 2026년 정책 성명에서 시간 한도 중심 접근을 벗어나 질·맥락·설계 책임을 강조했다. 단일 앱의 적정 세션 길이를 정한 근거는 없지만, 자동 재생이 유아의 자율적 종료를 줄이고 자연스러운 종료 지점과 아이가 세운 계획이 전환을 쉽게 한다는 근거는 직접적이다.

### Cited Findings
- **WHO(2019, 만 5세 미만 지침):** 만 3–4세 "Sedentary screen time should be no more than 1 hour; less is better." 만 2세 동일, 만 1세는 비권장. `[원문·도구]` — [WHO news release, 24 April 2019](https://www.who.int/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more)
- **AAP(2016) Media and Young Minds:** 만 0–5세 대상. 초록은 시간 한도뿐 아니라 부모-자녀 공동 이용과 다른 건강한 활동 시간을 강조 `[초록]` — [AAP Council on Communications and Media (2016) Pediatrics 138(5)](https://doi.org/10.1542/peds.2016-2591). 만 2–5세 "1 hour per day of high-quality programs"와 공동 시청 권고 문구 `[2차: 보도자료 재게재]` — [EurekAlert 2016](https://www.eurekalert.org/news-releases/695617)
- **AAP(2026) 정책 성명 — 방향 전환.** "'media and children' cannot be viewed solely through the lens of individual child behaviors or screen limits alone." 가족·의료진·실무자·산업·정책 입안자에게 권고 `[초록]` — [AAP (2026) Digital Ecosystems, Children, and Adolescents: Policy Statement](https://doi.org/10.1542/peds.2025-075320). 부모용 해설(2026-06-03 갱신)에는 연령별 일일 시간 한도가 없고 "move beyond simple screen-time limits and focus on quality, context and conversation", 함께 보고 놀기, 공용 기기 사용, 개인 태블릿은 늦추기를 권고 `[원문·도구]` — [HealthyChildren.org](https://www.healthychildren.org/English/family-life/Media/Pages/helping-kids-thrive-in-a-digital-world-AAP-Policy-Explained.aspx). AAP 해설 페이지(2026-01-20 갱신)도 "the focus goes way beyond the amount of time children, teens, and parents spend on screens"라고 서술 `[원문·도구]` — [AAP: Understanding the new AAP digital media guidelines](https://www.aap.org/en/patient-care/media-and-children/center-of-excellence-on-social-media-and-youth-mental-health/understanding-the-new-aap-digital-media-guidelines/). 이 성명이 2026년 2월호 Pediatrics에 실렸고 기존 AAP 미디어 지침을 대체한다는 서술 `[2차: 검색 요약]` — [HealthyChildren.org 보도](https://www.healthychildren.org/English/news/Pages/creating-a-child-friendly-digital-world-AAP-releases-new-media-recommendations.aspx)
- **한국 — 과학기술정보통신부·NIA 스마트쉼센터 「스마트폰 과의존 예방·해소 가이드라인」 유아(만 3–5세) 보호자용:** "스마트폰 이용시간은 적을수록 좋고, 보호자가 함께 보고 시청 내용에 대해 이야기 하기를 권합니다. 만 3세~4세의 경우 앉은 채 수동적으로 화면을 보는 시간은 1시간 이내로 허용하는 것이 좋습니다." 또한 "가정 내 스마트폰을 사용하는 공간과 시간을 구체적으로 정해 주세요", "놀이와 달리 스마트폰 이용의 주도권은 아이에게 주지 마세요." 근거 문헌으로 WHO(2019)와 AAP(2016)를 인용. (문서에 발행 연도 미기재, 2020년 실태조사를 인용하고 2021년 6월 게시본) `[원문·직독]` — [스마트폰 과의존 예방·해소 가이드라인(대학 게시 사본 PDF)](https://www.syu.ac.kr/wp-content/uploads/2021/06/%EC%8A%A4%EB%A7%88%ED%8A%B8%ED%8F%B0-%EA%B3%BC%EC%9D%98%EC%A1%B4-%EC%98%88%EB%B0%A9.%ED%95%B4%EC%86%8C-%EA%B0%80%EC%9D%B4%EB%93%9C%EB%9D%BC%EC%9D%B8%EC%B5%9C%EC%A2%85.pdf)
- 같은 가이드라인의 아동(만 6–9세)용에는 분·시간 수치가 없고 "가까운 어른과 함께 사용 시간과 장소를 정해요"로 안내. `[원문·도구: 지자체 게시본]` — [김해시 게시 스마트쉼센터 가이드라인](https://www.gimhae.go.kr/01546/07352/07360.web)
- **한국 실태:** 2025년 스마트폰 과의존 실태조사(2026-03-27 발표)에서 유·아동 과의존 위험군 26.0%(전년 25.9%), 전체 22.7%. 유아동은 보호자 관찰 9문항 척도. `[2차: 언론 보도·검색 요약]` — [머니투데이 2026-03-27](https://www.mt.co.kr/tech/2026/03/27/2026032710122977237)
- **실제 사용량:** 만 3–5세 346명 기기 로그 연구에서 자기 기기를 가진 121명의 일평균 사용 115.3분(SD 115.1). 부모 보고는 부정확(35.7% 과소, 34.8% 과대 추정). `[초록]` — [Radesky et al. (2020) Young Children's Use of Smartphones and Tablets, Pediatrics](https://doi.org/10.1542/peds.2019-3518)
- **전환(끄기) 연구 — 만 1–5세 가정, 인터뷰 27가구 + 일기 연구 28가구(CHI 2016).** "Technology-mediated transitions are significantly more successful than parent-mediated transitions". 화면을 끄는 계기 중 하나가 "technology presents a natural stopping point". `[초록]` — [Hiniker et al. (2016) Screen Time Tantrums](https://doi.org/10.1145/2858036.2858278)
- 같은 연구의 대학 보도: 전환 반응은 중립 59%, 긍정 19%, 부정 22%. 부모의 "2분 전 예고"는 오히려 아이를 더 속상하게 함. 일과, 자연스러운 종료 지점, 배터리 방전은 전환을 쉽게, 자동 재생과 추천 영상은 어렵게 함. `[원문·도구]` — [UW News 2016](https://www.washington.edu/news/2016/05/05/two-minute-warnings-make-kids-screen-time-tantrums-worse/)
- **자동 재생의 효과 — 만 3–5세 24가정, 3주 가정 배치 실험(CHI 2018).** 아이가 스스로 볼 목록을 정하는 영상 앱의 세 버전(중립 / 종료 후 잠금 / 종료 후 자동 재생). 자동 재생은 아이의 자율적 전환을 유의하게 줄이고(χ²(2) = 14.655, p = .001), 시청 시간을 늘리고, 부모 개입을 늘림. 잠금은 시청 시간도 부모 개입도 줄이지 못함. 아이가 만든 재생 목록 평균 18.44분(SD 21.00). 결론: "avoiding platforms that work to undermine the user's intentions is more likely to help children self-regulate their media use than rigid parental controls." `[원문·직독]` — [Hiniker et al. (2018) Coco's Videos](https://faculty.washington.edu/alexisr/CocosVideos.pdf)
- **아이가 세운 계획.** 부모-아동 11쌍 관찰: 아이가 계획한 놀이를 끝까지 했을 때 개입 없이 다음 활동으로 넘어간 비율 93%. `[초록]` — [Hiniker et al. (2017) Plan & Play, IDC](https://doi.org/10.1145/3078072.3079752)
- **자동 진행 레벨은 조작적 설계 범주.** `[원문·도구]` — [Radesky et al. 2022](https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2793493)
- **종료와 재시작을 설계 대상으로.** "End of Play/Replay: Interactive design should consider how the experience may end and how users may replay." `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)

### Inferences
- "자동 진행 없음"과 "타이머 없음"은 이 절의 근거와 가장 직접적으로 일치하는 초안 선택이다. 퍼즐 하나가 끝날 때마다 명확한 마무리 화면에서 멈추고, 다음 행동(하나 더 / 그만)을 아이가 고르게 하는 것이 "자연스러운 종료 지점"의 구현이다.
- Plan & Play와 Coco's Videos는 "오늘 몇 개 할지"를 시작할 때 아이(또는 부모와 아이)가 정하고, 다 하면 앱이 중립적으로 끝을 알리는 구조를 지지한다. 부모의 예고보다 기술이 알리는 끝이 덜 갈등적이라는 결과와도 맞는다. 강제 잠금은 효과가 확인되지 않았다.
- 한국 가이드라인은 "주도권은 아이에게 주지 말라"고 하므로, 계획 설정의 범위(예: 최대 개수)는 보호자가 정하고 그 안에서 아이가 고르는 2층 구조가 국내 지침과 연구 결과를 함께 만족시킨다(추론).
- 일일 1시간(만 5세 미만) 지침은 모든 화면 사용의 합계이므로 단일 앱은 그 일부만 차지해야 한다. 한 세션이 퍼즐 몇 개(대략 10–15분 규모)로 끝나도록 묶음을 설계하는 것은 합리적이나, 이 수치를 지지하는 실험 근거는 없다.
- 만 6–7세에 대해서는 한국 가이드라인과 AAP 2026 모두 수치 한도를 제시하지 않으므로, 제품 문서에서 "권장 시간"을 단정적으로 표기하기보다 "보호자가 정한 약속 안에서"로 서술하는 편이 근거에 부합한다.
- 진행 상황이 언제 멈춰도 보존되는 것(일시정지·이어하기)은 "하던 걸 잃기 싫어서 계속하는" 압력을 없애는 장치다(ICO 권고와 같은 방향, 2차 확인).

### Gaps
- 만 4–7세의 단일 교육 앱 적정 세션 길이에 대한 실험 근거를 찾지 못함.
- AAP 2026 정책 성명 본문(산업 대상 권고의 구체 문구, 연령별 권고)을 직접 읽지 못함. 2016년 "1시간" 문구가 2026년 성명에서 어떻게 처리됐는지는 부모용 해설로만 확인.
- 한국: 스마트쉼센터 가이드라인의 최신 개정판 여부, 대한소아청소년과학회 등 학회 차원의 권고, 2025년 실태조사 원문은 확인하지 못함.
- 상용 아동 앱이 자연스러운 종료 지점을 실제로 어떻게 구현하는지에 대한 체계적 자료는 찾지 못함(연구 프로토타입 사례만 확인).

---

## 8. 난이도 진행: 적응형 대 고정 순서, 한 번에 한 변수, 지루함과 좌절 회피

### Takeaway
유치원 연령에서 적응형 난이도가 잘 설계된 고정 순서보다 학습·동기를 더 높인다는 근거는 약하고 엇갈린다. 반면 "점진적으로 어려워지는 순서가 무작위 순서보다 낫다"는 것과 "배정된 난이도는 쉬울수록 오래 한다(단 학습은 느려진다)"는 근거가 있다. "한 번에 한 변수만 바꾼다"는 원칙을 직접 검증한 연구는 찾지 못했다.

### Cited Findings
- **적응형 대 비적응형, 차이 없음(유치원 3년차 191명, 플랑드르).** 적응형 읽기 게임 / 비적응형 읽기 게임 / 지필 연습, 주 1회 30분 × 5주. 모든 조건에서 음운 인식·글자 지식 향상, "no differences between the conditions were observed", 동기와 자기개념에서도 차이 없음. `[원문·직독: 저자 원고]` — [Vanbecelaere et al. (2020) The effectiveness of adaptive versus non-adaptive learning with digital educational games, J. Comput. Assist. Learn.](https://lirias.kuleuven.be/retrieve/a9d3983d-01ef-468c-8c6c-e6a9c12bcf45)
- **같은 연구진의 수 감각 게임(84명 무선 배정, 적응형 대 비적응형):** 두 조건 모두 초기 수 능력이 향상되고 3주 후에도 유지, 수학 불안은 두 조건 모두 감소. 차이는 효율에서만 나타남: "Children in the adaptive condition learned more efficiently", 그리고 "children with low prior knowledge benefited more from a nonadaptive training while children with high prior knowledge benefited more from an adaptive training in terms of learning efficiency." `[초록]` — [Vanbecelaere et al. (2020/2021) The effectiveness of an adaptive digital educational game for the training of early numerical abilities, BJET](https://doi.org/10.1111/bjet.12957)
- **적응형이 참여를 높였다는 결과(유아, 도형·패턴 게임).** 적응형 44명 / 비적응형 47명 / 무게임 통제 48명, 베이지안 IRT로 실시간 조정. "adaptivity led to higher engagement, and we found some evidence of greater learning". 적응형 학습 회사(Kidaptive) 소속 저자, 원문은 접속 실패로 미확인. `[2차: 검색 요약]` — [Verhagen et al., Shapes and patterns of adaptive game-based learning: an experiment (ETC Press)](https://press.etc.cmu.edu/file/download/1955/8fa985bd-1a90-42ff-a215-c618c906e16a)
- **점진적 순서 대 무작위 순서(만 4–5세 240명).** "scaffolded leveling through gradual increases in difficulty supported faster and more accurate responses than random order challenge (p < .001)". `[초록]` — [Callaghan & Reich 2021](https://doi.org/10.1111/bjet.13055)
- **쉬울수록 오래 하지만 학습은 느려진다(온라인 수학 게임, 1만 명 + 7만 명 규모 실험).** "in almost all cases, subjects were more engaged and played longer when the game was easier, which seems to contradict the generality of the Inverted-U Hypothesis. Troublingly, we also found that the most engaging design conditions produced the slowest rates of learning." (BrainPOP, 4–8학년 교실 중심, 익명 세션 단위) `[원문·직독]` — [Lomas et al. (2013) Optimizing Challenge in an Educational Game Using Large-Scale Design Experiments, CHI](https://www.stat.cmu.edu/~brian/463-663/project-part-one/Optimizing%20Challenge.pdf)
- **스스로 고른 난이도.** 난이도를 직접 고르게 하면 중간 난이도가 가장 동기 부여, 배정하면 가장 쉬운 것이 가장 동기 부여. 새로움은 중간 수준이 최적. `[초록]` — [Lomas et al. 2017](https://doi.org/10.1145/3025453.3025638)
- **어린 학습자는 "먼저 보여주기"가 유리한 경향.** `[초록]` — [Sinha & Kapur 2021](https://doi.org/10.3102/00346543211019105)
- **실무:** 오래 고전하면 앞으로 넘겨주는 것을 고려(Sesame). 유아 앱 내용 분석 저자들은 진행에 따라 난이도를 올리고 고전하면 낮추라고 권고하며, 난이도 조절 기능을 가진 앱은 소수였다고 보고. `[원문·직독 / 원문·도구]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf); [UCI News 2018](https://news.uci.edu/2018/09/19/most-preschool-math-literacy-apps-not-designed-to-help-children-learn-uci-study-finds)

### Inferences
- 초기 버전에서 손으로 설계한 고정·점진 순서를 쓰는 것은 근거상 방어 가능하다. 이 연령대의 가장 직접적인 비교(Vanbecelaere 2020)는 차이를 찾지 못했고, 적응형의 이득을 보고한 연구는 회사 소속 저자이거나 "효율" 지표에 한정된다. 수 감각 게임 연구에서는 사전 지식이 낮은 아동이 오히려 비적응형에서 더 효율적이었다. 적응 알고리즘의 구현·검증 비용을 고려하면 우선순위가 낮다.
- 다만 고정 순서도 "막히면 내려갈 길"은 있어야 한다. 실패 상태가 없는 구조에서는 (a) 힌트 단계(5절), (b) 더 쉬운 퍼즐로 돌아갈 선택지, (c) 몇 개 중 고르기가 사실상의 수동 적응 역할을 한다. 아이가 고르는 방식은 Lomas(2017)의 "스스로 고른 중간 난이도" 결과와 자율성 측면에서 맞는다.
- Lomas(2013)의 교훈은 "참여 지표(플레이 시간)만 최적화하면 학습이 느린 쉬운 설계로 수렴한다"는 것이다. 지루함 회피를 난이도 인상이 아니라 새로움(새 모양·새 주제)과 선택으로 푸는 편이 좌절 위험이 적다. 단, 대상이 4–8학년이므로 만 5–6세에 대한 직접 근거는 아니다.
- "한 번에 한 변수"(예: 조각 수, 회전 필요 여부, 윤곽선 안내 유무 중 하나만 변경)는 Callaghan & Reich의 "점진적 > 무작위" 결과와 어린 학습자에게 시연 우선이 유리하다는 경향에서 합리적으로 도출되는 설계 원칙이지만, 그 자체를 검증한 연구는 아니다. 새 변수가 처음 등장하는 퍼즐에서는 다른 변수를 이전보다 쉽게 낮추는 방식이 같은 논리의 연장이다(추론).
- 공간 퍼즐에서 어떤 변수가 실제로 난이도를 올리는지(회전 각도, 조각 수, 내부 경계선 유무 등)의 발달 근거는 본 노트의 범위 밖이며 공간 인지 담당 조사에서 다뤄야 한다. Antrilli(2019)가 인용한 선행연구에 따르면 회전 문항이 이동 문항보다 어렵다.

### Gaps
- 만 4–7세 공간 퍼즐에서 적응형과 고정 순서를 비교한 연구 없음(읽기·수 감각·도형 패턴 게임만 확인).
- 디지털 게임 기반 학습에서 적응형 대 비적응형을 직접 분리한 메타분석은 검색되지 않음.
- "한 번에 한 변수만 변경"을 통제 조건과 비교한 실험을 찾지 못함.
- 적정 성공률(예: 몇 %가 맞아야 지루하지도 좌절하지도 않는가)에 대한 유아 대상 실증 수치를 찾지 못함.
- Verhagen 등의 원문 수치(효과 크기, 참여 지표 정의)는 미확인.

---

## 9. 어린 아동을 위한 접근성(운동 편차, 색 의존, 소리 끔, 동작 줄이기)

### Takeaway
어린 아동용 접근성을 직접 다룬 실증 연구는 드물고, 적용 가능한 근거는 일반 표준(WCAG 2.2)과 아동 터치 연구의 조합이다. 초안의 "드래그 없이도 되는 탭 조작"은 WCAG 2.5.7을 충족하며, 남은 과제는 타깃 크기의 개인차 대응, 색만으로 정보를 전달하지 않기, 소리 없이도 완결되는 안내, 장식적 동작의 축소다.

### Cited Findings
- **드래그 대안 필수(AA).** WCAG 2.2 SC 2.5.7: 드래그를 쓰는 모든 기능은 드래그 없는 단일 포인터 방식으로도 가능해야 함. 근거: "Not all users can accurately press and hold that contact while also repositioning the pointer." `[원문·도구]` — [W3C Understanding SC 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- **타깃 크기.** SC 2.5.8(AA) 24×24 CSS px, SC 2.5.5(AAA) 44×44 CSS px. 손 떨림 등 운동 장애 사용자에게 이득. `[원문·도구]` — [W3C Understanding SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **우발적 입력 방지(A).** SC 2.5.2: 다운 이벤트로 기능을 실행하지 말거나, 업 이벤트에서 완료하되 중단·되돌리기를 제공. 시각·인지·운동 장애 사용자에게 도움이 된다고 명시. `[원문·도구]` — [W3C Understanding SC 2.5.2](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html)
- **동작 줄이기(AAA).** SC 2.3.3: "Motion animation triggered by interaction can be disabled, unless the animation is essential to the functionality or the information being conveyed." 전정 장애 사용자는 어지럼·메스꺼움·두통을 겪을 수 있음. `prefers-reduced-motion` 미디어 쿼리를 따르는 것이 충족 기법(C39)으로 제시. `[원문·도구]` — [W3C Understanding SC 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
- **운동 능력의 개인차.** 만 3–6세의 터치 정확도·소요 시간은 손가락 민첩성, 그리기 운동, 시공간 처리 능력과 상관 `[원문·도구]` — [Vatavu et al. dataset page](https://raduvatavu.usv.ro/projects/ChildrenTouchInput). 만 2·3·4세 사이에 손재주 차이가 크고 의도치 않은 멀티터치에 대비해야 함 `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **다운증후군 아동**은 대부분의 멀티터치 제스처를 100%에 가까운 성공률로 수행했으나 롱프레스는 보조 전략 없이는 불가능. `[2차: 검색 요약]` — [Nacher et al., touch gestures for children with Down syndrome(저자 원고)](https://riunet.upv.es/bitstream/10251/123466/3/ManuscriptAV.pdf)
- **색각 이상.** "About 1 in 12 men have color vision deficiency"; 가장 흔한 유형은 적록 구분 곤란. "It can be tricky to diagnose color vision deficiency in children", "Kids who have color vision deficiency may try to hide it." (미국 기관 수치, 2025-11-05 갱신) `[원문·도구]` — [National Eye Institute: Color Blindness](https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness)
- **색에 의존하는 권고가 실무 문헌에 존재.** 확인 오버레이를 초록 체크/빨간 X로(Sesame), 버튼을 빨강 = 위험·초록 = 안전으로 색 구분(Tang 2013). 두 자료 모두 색과 아이콘을 함께 쓰는 예를 듦. `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf); [Tang et al. 2013](https://www.cs.ubc.ca/labs/edapt/papers/tang2013.pdf)
- **소리 없는 환경을 전제로 한 설계 사례.** 아동용 대화상자 연구는 음성 지원을 의도적으로 배제: "partly because noise can be an issue in public or group settings and partly because sound may be used for other purposes." `[원문·직독]` — [Tang et al. 2013](https://www.cs.ubc.ca/labs/edapt/papers/tang2013.pdf)
- **소리 관련 실무:** 부모는 음악·소리·핫스팟을 끌 수 있는 설정을 원함. 배경 음악은 놀이를 방해하지 않도록 음량과 양식에 주의. 효과음은 입력이 등록됐음을 알리는 효과적 수단. `[원문·직독]` — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf)
- **가장자리와 직전 위치 오류.** 태블릿 아래 가장자리 손목 접촉으로 인한 실수 터치(Sesame, `[원문·직독]`), 가장자리 여백 타깃 빗맞힘과 holdover(Anthony 등, `[2차]`). — [Sesame Workshop 2012](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf); [Anthony et al. ITS 2012 slides](https://fr.slideshare.net/umbcinfosystems/anthony-etalits2012talk)

### Inferences
- 탭-탭 배치를 기본으로 하고 드래그를 선택으로 두는 초안은 SC 2.5.7을 설계 단계에서 충족한다. 롱프레스·더블탭·두 손가락 제스처를 필수 조작에서 빼는 것은 운동 편차가 큰 아동과 운동 장애 아동 모두에게 이득이다.
- 44×44 CSS px은 WCAG AAA를 충족하지만 3절의 아동 권고(2cm)에는 못 미친다. 운동 편차 대응은 최소 크기 준수보다 "핵심 타깃을 크게 + 히트 영역 확대 + 근접 타깃 간 간격"으로 접근해야 한다. 의도치 않은 둘째 손가락·손바닥 접촉은 무시하도록 처리한다(추론).
- 조각의 구분이나 "맞음/안 맞음"을 색만으로 전달하면 남아 약 12명 중 1명(미국 수치 기준)이 불리할 수 있고, 유아기에는 진단되지 않은 경우가 많다. 모양·무늬·윤곽선·움직임을 함께 쓰고, 빨강/초록 대비에 의미를 싣지 않는 것이 안전하다. 힌트 강조색도 색만이 아니라 밝기 대비와 움직임(또는 윤곽선 굵기)으로 이중화한다.
- 소리 끔 대응은 4절의 "음성만으로는 어차피 부족" 근거와 합쳐져 하나의 요건이 된다: 모든 지시·피드백·힌트가 시각 채널만으로 완결되어야 하고, 소리는 강화 수단이다. 효과음에 의존하던 "입력 등록 확인"은 눌림 표시 같은 시각 반응으로 중복 제공해야 한다.
- 동작 줄이기: 조각의 회전·이동 애니메이션은 변환 과정을 전달하는 "정보"이므로 SC 2.3.3의 essential 예외에 해당한다고 볼 수 있다(1절의 Antrilli 근거와 일관). `prefers-reduced-motion`에서는 배경 움직임, 축하 연출, 화면 전환 같은 장식적 동작을 줄이고 회전은 짧고 단순한 형태로 유지하는 구분이 합리적이다(해석이며 표준의 명시 판정은 아님).
- 터치 즉시 등록(Sesame)과 SC 2.5.2의 충돌은 1절의 절충(누를 때 시각·청각 반응, 뗄 때 실행, 쉬운 되돌리기)으로 해소 가능하다.

### Gaps
- 만 4–7세 아동이 소리를 끄고 앱을 쓰는 비율, 상황(대중교통, 형제 옆 등)에 대한 자료를 찾지 못함.
- 어린 아동의 동작 민감성(전정 반응)이나 동작 줄이기 설정 사용 실태 자료 없음.
- 한국 아동의 색각 이상 유병률을 확인하지 못함(인용 수치는 미국 기관 자료이며 여성 유병률은 해당 페이지에 없음).
- 발달성 협응 장애, 저시력 등 특정 집단의 만 4–7세 터치 퍼즐 사용성 연구는 검색하지 못함.
- 왼손잡이 아동의 화면 배치(버튼 위치) 영향에 대한 근거는 찾지 못함.
