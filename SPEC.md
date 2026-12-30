# Report M — 제품 및 기술 명세서 (SPEC.md)

- **문서 상태:** v2.0 (2026-12-30 기준 · 공정률 50%)
- **운영 주체:** K-WAVE MISSION (케이웨이브 미션 · 고유번호 106-82-76139)
- **대상 스택:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Express 4, Cloudflare Pages Functions, `vite-plugin-pwa`, `pptxgenjs`

---

## 1. 아키텍처 원칙

1. **로컬 우선(Local-First):** 사용자 인증·슬라이드 덱·사용자 갤러리·설정은 중앙 DB 없이 브라우저 `localStorage` / IndexedDB에만 저장한다.
2. **구조화된 JSON 데이터 모델:** 기존 마크다운/TipTap 원고 편집 엔진을 제거하고 `SlideData[]` 구조화 필드(JSON) 모델로 전면 전환했다. 레거시 마크다운(`.md`)은 가져오기(Import) 및 백업 다운로드 호환용으로만 유지한다.
3. **무쿠키·무추적:** HTTP 쿠키, 분석 텔레메트리, 광고 스크립트를 사용하지 않는다.
4. **단일 소스 법적 고지:** 단체 정보, 관련 사이트, 5개 법적 고지 문구는 `src/data/legalNotices.ts`에서 단일 관리하고 인라인 푸터와 모달이 공유한다.
5. **오프라인 호환 · PWA 지원:** 단일 HTML 및 21종 배경 프리셋(CSS + 인라인 SVG)은 외부 CDN 의존성 없이 렌더링되며, 서비스 워커·웹 매니페스트(`vite-plugin-pwa`)로 오프라인 실행과 앱 설치를 지원한다.

---

## 2. 기능 명세

### 2.1 진입 및 로컬 계정 게이트 (`WelcomeOnboardingModal`)
- 로컬 계정 생성(별칭, 사역 라벨, 선택형 4자리 PIN), PIN 잠금 해제, 게스트 모드 진입(메모리 전용)을 지원한다.
- 히어로 섹션 하단에서 스크롤 또는 바로가기 버튼으로 `EditorialFooter`로 이동하며, 페이지 로드 시 모든 단체 정보·관련 사이트 리스트 박스·법적 고지 본문이 DOM에 존재한다.

### 2.2 통합 상단 헤더 (`Header.tsx`)
- 기존 2줄 구조(헤더 + 별도 슬라이드 번호 바)를 **단일 48px 3영역 헤더**로 통합해 세로 공간을 60px 확보했다.
  - **좌측:** `Report M` 워드마크, 프로젝트 보관함(`ProjectLibraryModal`), 실행 취소/다시 실행(Undo/Redo).
  - **중앙:** 슬라이드 탐색기(`[◀]`, live `SlideThumbnail` 드롭다운·위/아래 순서 이동·`한눈에 보기` `SlideSorterModal` 연동, `[▶]`, `[+ 새 장]`, `[복제]`, `[삭제]`).
  - **우측:** 저장/게스트 상태, 빠른 검색(`⌘K` `CommandPaletteModal`), `PWAInstallButton`, 통합 `[메뉴]`, `[발표 시작]`.
- `[메뉴]` 내부에 중복 항목(`새 슬라이드 추가`, `성경 · 선교 이미지 갤러리`)을 제거하고, `"문서 · 파일"` 섹션 명칭 정리 및 **작업 화면 색상(5종 스튜디오 테마 스와치 + 호버 미리보기)**을 통합했다.

### 2.3 3분할 편집 워크스페이스 (`App.tsx`)
- 데스크톱(`lg` 이상)에서 **`156px | 45% | 55%`**(`lg:grid-cols-[156px_minmax(0,9fr)_minmax(0,11fr)]`) 비율로 구성되며, 세 패널의 상단 바 높이를 **`44px`**로 수평 정렬한다.
  - **좌측 156px — 슬라이드 레이아웃 패널 (`LayoutPickerPane.tsx`):** 단일 카테고리 `<select>` 드롭다운 + 1줄 1카드(`grid-cols-1`)로 31종 레이아웃(`src/data/layoutFieldSchemas.ts`)을 선택한다.
  - **중앙 45% — 구조화 필드 폼 편집기 (`SlideFieldEditorPane.tsx`):** 단일 `44px` 서식 툴바(레이아웃명, 굵게·기울임·3종 정렬 아이콘, 글자 크기 `<select>`)와 큰 입력칸 중심의 순수 텍스트 폼(70+ 시니어 친화 가독성).
  - **우측 55% — 실시간 미리보기 (`SlideRenderer.tsx`, `MobileCardRenderer.tsx`):** 16:9 / 9:16 전환, **확대/축소 컨트롤(50%–200%, 10% 단위, `%` 클릭 시 100% 초기화)**, 확대 시 마우스 휠로 **슬라이드 상하 끝까지 스크롤한 뒤 다음/이전 슬라이드로 전환**(`useSlideHotkeys.ts`).
- **9:16 글자 크기 연동:** `MobileCardRenderer`에 `slide.fontSize` 및 `slideFontScale`을 반영해 세로 모드에서도 글자 크기 조절이 일관되게 동작한다.
- **모바일/태블릿(`1024px` 미만):** 상단 3탭 스위처(`레이아웃` / `편집` / `미리보기`)로 전환한다.

### 2.4 플로팅 하단 미니 독 (`InsertMiniDock.tsx`)
- 하단 고정 줄을 제거하고 워크스페이스 하단 중앙에 **경량 플로팅 캡슐 바**(`h-[50px]`, `rounded-[10px]`, `backdrop-blur-md`)로 배치해 전 영역 세로 공간을 60px 추가 확보했다.
- **아이콘 전용 10개 버튼**으로 구성된다:
  - 삽입 4종: 사진(`image`), 아이콘(`icon`), 표·차트(`data`), 도형(`shape`).
  - 스타일 6종(구 우측 상단 `[스타일 배경]` 분해 이동): 테마(`theme`), 글꼴(`typography`), 강조색(`palette`), 배경(`background`), 전환 효과(`transition`), 글자 크기(`scale`).
- **덜컹거림 제거:** 팝오버 드로어 높이를 `h-[min(436px,calc(100dvh-132px))]`, 헤더 `h-[46px]`, 툴바 높이와 버튼 크기를 고정하고 `[scrollbar-gutter:stable]` 및 내부 스크롤 분리로 탭 전환 시 위아래 흔들림을 제거했다.
- 하단 플로팅 독과 겹치지 않도록 레이아웃 패널·필드 편집기 하단에 `pb-20` 여백을 확보했다.

### 2.5 슬라이드 배경 시스템 & 사용자 배경 이미지 편집 (`slideBackgrounds.ts`, `BackgroundDrawer.tsx`)
- **내장 프리셋 21종:** 순수 CSS + 인라인 SVG 기반 `adaptive`(4), `gradient`(7), `pattern`(6), `texture`(4).
- **사용자 배경 이미지 추가·편집:** 파일 선택 및 드래그 앤 드롭 업로드, 공용 로컬 갤러리(`userGalleryStorage.ts`) 연동, 채우기 모드(`cover` / `contain` / `center`), **3×3 기준 위치 그리드**, 투명도(5–100%), 배율(50–200%), 밝기(20–180%), 대비(50–180%), 블러(0–20px, 가장자리 블리드 보정 포함), 흑백 필터, 초기화/제거.
- 개별 슬라이드 및 전체 슬라이드 일괄 적용, 텍스트 가독성 보호가 `SlideRenderer`, `MobileCardRenderer`, `exporter.ts`, `mobileHtmlExporter.ts` 전반에 동일하게 반영된다.

### 2.6 캔버스 객체 편집 & 스냅 가이드
- 객체 드래그/리사이즈 시 중앙선 및 다른 객체 경계에 자석 스냅 + 가이드라인 시각화(`snapGuideUtils.ts`).
- 다중 선택, 일괄 드래그/삭제/방향키 미세 이동, 6방향 정렬(좌/가로중앙/우/상/세로중앙/하), 3개 이상 균등 분배, 레이어 순서(맨 앞/앞/뒤/맨 뒤) 제어, 복사/잘라내기/붙여넣기/복제.

### 2.7 발표, 내보내기, 선교 보안 & 게시 API
- **발표 모드:** 전체화면 슬라이드쇼(`FullscreenPresenterHUD`), 집중 읽기 모드, 발표자 프롬프터(`PresenterPrompterModal`), 발표 타이머(`usePresentationTimer`).
- **클라이언트 내보내기:** 단일 HTML(`.html`, 선택형 `AES-256-GCM` 암호화), 카카오톡 모바일 HTML(9:16 / 4:5, `mobileHtmlExporter.ts`, `KakaoMobileSharePanel.tsx`), PowerPoint(`.pptx`, `pptxExporter.ts`), 16:9 PDF(`jsPDF` + `html2canvas`), 벡터 인쇄 PDF, 슬라이드별 PNG ZIP(`jszip`), JSON/레거시 `.md` 백업.
- **선교 보안 마스킹 (`MissionSecurityModal.tsx`, `missionSecurity.ts`):** 민감 지역/인명 패턴 탐지 및 배포본 치환·마스킹.
- **게시 엔드포인트:**
  - `POST /api/publish` (`server.ts`, `functions/api/publish.ts`): 슬러그 검증(`^[a-zA-Z0-9-]{3,40}$`), 예약어 차단, 속도 제한(Express: IP당 분당 10회), 암호화 봉투 재포장(`tryRewrapEncryptedEnvelope`), HTML 정제.
  - `GET /:slug`: LRU 캐시(최대 50건), 보안 헤더(`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`), 암호화 문서 `X-Robots-Tag: noindex`, 에디토리얼 404 페이지 응답.

---

## 3. 보안 명세

| 항목 | 적용 기준 |
| --- | --- |
| **로컬 PIN 저장** | `PBKDF2` (100,000회, `SHA-256`) + 랜덤 Salt + 상수 시간 비교 (`vaultCrypto.ts`) |
| **배포 슬러그 PIN 저장** | `PBKDF2` (100,000회, `SHA-256`) + 랜덤 Salt + 상수 시간 비교 (`server.ts`, `functions/api/publish.ts`) |
| **배포 HTML 암호화** | `PBKDF2-SHA256` (100,000회+) + `AES-256-GCM` 클라이언트 복호화 |
| **선교 보안 마스킹** | 내보내기·발표 시 민감 정보 탐지 및 대체 문자열 치환 (`missionSecurity.ts`) |
| **링크 스킴 검증** | `SlideRenderer`에서 `http:`, `https:`, `mailto:`, `/`, `#` 허용 목록 외 스킴(`javascript:`, `data:`) 차단 |
| **의존성 및 저장 키** | `src/utils/storageKeys.ts`로 키 정의 중앙화 진행 중 |

### 향후 보안 · 품질 고도화 백로그
- 정규식 기반 `sanitizePublishedHtml`을 허용 목록 기반 HTML 파서(DOMPurify 등)로 교체
- `server.ts`와 `functions/api/publish.ts` 간 공통 검증/템플릿 유틸 단일 모듈화
- 기존 `tsc --noEmit` 타입 오류 정리 (`SlideRenderer.tsx`, `useSlideHotkeys.ts`, `luxuryImageEffects.ts`)
- `localStorage` 레거시 키 접두사의 `reportm_*` 완전 마이그레이션

---

## 4. SEO 및 테스트

- `index.html`: `<title>`, `<meta name="description">`, `keywords`, `author`, `robots`, `canonical`, `theme-color`, OpenGraph(`ko_KR`, `og:image`), Twitter Card(`summary_large_image`), JSON-LD(`Organization`, `WebSite`, `WebApplication`), `<noscript>` 요약.
- `public/`: `robots.txt`, `sitemap.xml`, `favicon.svg`, `og-image.jpg`, `site.webmanifest`.
- `tests/`: `deckSearchUtils`, `exportSecurity`, `layoutAndScale`, `missionTemplates`, `pptxExporter`, `slideUtils`, `storageKeys` 등 7개 테스트 파일(`bun run test` / `tsx --test tests/*.test.ts`).
- **향후 고도화:** 정적 HTML 사전 렌더링(SSG/Prerender) 도입 및 주요 3분할 편집 플로우 E2E 테스트 추가.
