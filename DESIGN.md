# Report M — 디자인 시스템 및 톤앤 매너 (DESIGN.md)

- **문서 상태:** 확정 (v1.0 — 2026-12-22 기준)
- **디자인 철학:** **Swiss Museum Editorial · Luxury Minimalism** — 장식을 걷어내고 여백, 활자, 헤어라인 구분선으로 콘텐츠의 권위를 세운다.

---

## 1. 핵심 시각 원칙

1. **절제된 평면 구조:** 강한 드롭 섀도우·네온 글로우·장식용 그라데이션 대신 1px 헤어라인 보더(`--studio-border`, `--studio-border-strong`)로 계층을 구분한다.
2. **직각 에디토리얼 프레임:** 버튼, 입력창, 카드, 리스트 박스, 모달, 404 및 암호화 게이트까지 일관되게 `rounded-[2px]`를 사용한다. (상태 표시 점 등 미세 원형 요소만 예외.)
3. **고정폭 숫자 정렬:** 슬라이드 번호(`01 / 05`), 고유번호, 카운터, 지표는 `font-mono tabular-nums`로 수직 정렬을 맞춘다.
4. **알약(Pill) 억제:** 정적 메타데이터나 카테고리 라벨을 과도한 둥근 배지로 감싸지 않고, 타이포그래피·간격·밑줄로 위계를 표현한다.
5. **단일 행 컨트롤:** 헤더·탭·액션 버튼은 `whitespace-nowrap shrink-0`을 유지해 줄바꿈이나 찌그러짐을 방지한다.

---

## 2. 컬러 토큰 (`data-studio-theme`)

모든 UI 컴포넌트는 하드코딩된 `#HEX` 대신 CSS 변수(`src/index.css`)를 사용한다.

| 테마 ID | 이름 | 배경 (`--studio-bg`) | 표면 (`--studio-surface`) | 본문 (`--studio-ink`) | 강조 (`--studio-accent`) |
| --- | --- | --- | --- | --- | --- |
| `bw` | 기본 흑백 | `#FFFFFF` | `#F5F5F5` | `#0A0A0A` | `#111111` |
| `spring` | 봄 | `#FAFBF9` | `#F1F5EE` | `#111915` | `#24543B` |
| `summer` | 여름 | `#F8FAFC` | `#EDF3F7` | `#0E1A24` | `#144B69` |
| `autumn` | 가을 | `#FBF9F5` | `#F3ECE1` | `#1A1410` | `#8A381D` |
| `winter` | 겨울 | `#F7F9FB` | `#EBF0F5` | `#0E1722` | `#263F60` |

> 진입 화면(`WelcomeOnboardingModal`), 404 페이지(`server.ts`), 암호화 열람 게이트(`server.ts`, `functions/api/publish.ts`)는 브랜드 아카이브 톤의 따뜻한 알라바스터 아이보리(`#FBF9F5`) + 딥 차콜(`#1C1917`) 직각 2px 에디토리얼 팔레트로 통일한다.

---

## 3. 타이포그래피

- **UI / 본문 산세리프:** `Pretendard`, `Plus Jakarta Sans`, `IBM Plex Sans KR`, `Noto Sans KR`, 시스템 폴백
- **에디토리얼 세리프(슬라이드/표지):** `Cormorant Garamond`, `Noto Serif KR`, `Playfair Display`
- **모노스페이스(인덱스·코드·고유번호·이메일):** `JetBrains Mono`
- **가독성 기준:** 한국어 단락은 `break-keep`과 `leading-[1.68]–[1.75]`를 기본으로 하고, 한 줄 길이는 `54ch–74ch` 이내로 제한한다.

---

## 4. 핵심 컴포넌트 패턴

### 4.1 푸터 (`EditorialFooter`)
- **상단 12열 그리드:** 좌측 7열 K-WAVE MISSION 단체 정보(`<address>`, 웹사이트, 이메일, 카카오톡 복사, Net-to-Dot 배너) + 우측 5열 전면 노출 **관련 사이트 리스트 박스**.
- **하단 슬라이드형 법적 고지:** 상단 인덱스 탭 레일 + 수평 슬라이드 트랙(`translateX`) + 진행 막대/이전·다음 버튼 + `슬라이드` / `전체 펼쳐보기` 전환 토글.
- 모든 `<article>` 슬라이드는 비활성 상태에서도 DOM에 유지되어 검색 엔진과 스크린 리더가 원문에 접근할 수 있다.

### 4.2 시스템 페이지 (404 · 암호화 해제 게이트)
- 구 다크 글로우/`rounded-2xl` 스타일을 폐기하고, 알라바스터 배경(`#FBF9F5`) · 순백 카드(`#FFFFFF`) · 헤어라인 테두리 · `2px` 모서리 · 차콜 CTA 버튼으로 본 서비스와 동일한 인상을 제공한다.

---

## 5. 향후 디자인 고도화 로드맵
- `WelcomeOnboardingModal.tsx` 내부의 반복 `#HEX` 값을 스코프 CSS 변수(`var(--studio-*)`)로 점진 치환해 하드코딩 색상 0건 달성
- `SlideRenderer.tsx` / `BottomDock.tsx` 등 거대 UI 모듈을 도메인 단위로 분할하여 유지보수성 강화
- 상단/하단 보조 도구의 점진적 노출(Progressive Disclosure)을 다듬어 캔버스 집중도 극대화
