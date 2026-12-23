# Report M — 제품 및 기술 명세서 (SPEC.md)

- **문서 상태:** 확정 (v1.0 — 2026-12-22 기준)
- **운영 주체:** K-WAVE MISSION (케이웨이브 미션 · 고유번호 106-82-76139)
- **대상 스택:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Express 4, Cloudflare Pages Functions

---

## 1. 아키텍처 원칙

1. **로컬 우선(Local-First):** 사용자 인증·원고·설정은 중앙 DB 없이 브라우저 `localStorage` / IndexedDB에만 저장한다.
2. **무쿠키·무추적:** HTTP 쿠키, 분석 텔레메트리, 광고 스크립트를 사용하지 않는다.
3. **단일 소스 법적 고지:** 단체 정보, 관련 사이트, 5개 법적 고지 문구는 `src/data/legalNotices.ts`에서 단일 관리하고 인라인 푸터와 모달이 공유한다.
4. **오프라인 호환 내보내기:** 단일 HTML 및 배경 텍스처(CSS + 인라인 SVG)는 외부 CDN 의존성 없이 렌더링된다.

---

## 2. 기능 명세

### 2.1 진입 및 로컬 계정 게이트 (`WelcomeOnboardingModal`)
- 로컬 계정 생성(별칭, 사역 라벨, 선택형 4자리 PIN), PIN 잠금 해제, 게스트 모드 진입(메모리 전용)을 지원한다.
- 히어로 섹션 하단에서 스크롤 또는 바로가기 버튼으로 `EditorialFooter`로 이동하며, 페이지 로드 시 모든 단체 정보·관련 사이트 리스트 박스·법적 고지 본문이 DOM에 존재한다.

### 2.2 편집 워크벤치 & 분리형 패널
- `LeftSidebar`: 목차, 원고 편집(`RetroTiptapEditor`), 마크다운 소스 3개 탭.
- **고정/플로팅 전환:** 좌측 고정(docked)과 자유 이동 플로팅 창(floating) 전환, 위치·크기·최소화 상태 저장.
- **서브 패널 분리/합체:** `useDetachedSubPanels`로 목차/원고 편집/마크다운 패널을 개별 플로팅 창으로 분리·재합체(`모두 합체` 지원).

### 2.3 캔버스 객체 편집 & 스냅 가이드
- 객체 드래그/리사이즈 시 중앙선 및 다른 객체 경계에 자석 스냅 + 가이드라인 시각화(`snapGuideUtils`).
- 다중 선택, 일괄 드래그/삭제/방향키 미세 이동, 6방향 정렬(좌/가로중앙/우/상/세로중앙/하), 3개 이상 균등 분배, 레이어 순서(맨 앞/앞/뒤/맨 뒤) 제어.

### 2.4 슬라이드 배경 시스템 (`slideBackgrounds.ts`, `BackgroundDrawer.tsx`)
- 순수 CSS + 인라인 SVG 기반 21종 프리셋(`adaptive`, `gradient`, `pattern`, `texture`).
- 개별 슬라이드 적용 및 전체 슬라이드 일괄 적용, 강도/불투명도 슬라이더, 텍스트 가독성 자동 보호 토글 지원.
- `SlideRenderer`, `SlideThumbnail`, 전체화면, PDF/PNG 추출 및 단일 HTML 내보내기에 동일하게 반영된다.

### 2.5 내보내기 및 게시 API
- 클라이언트 내보내기: 단일 HTML(`.html`, 선택형 `AES-256-GCM` 암호화), 16:9 PDF(`jsPDF` + `html2canvas`), 슬라이드별 PNG ZIP(`jszip`), 마크다운(`.md`).
- 게시 엔드포인트:
  - `POST /api/publish` (`server.ts`, `functions/api/publish.ts`): 슬러그 검증(`^[a-zA-Z0-9-]{3,40}$`), 예약어 차단, 속도 제한(Express: IP당 분당 10회), 암호화 봉투 재포장(`tryRewrapEncryptedEnvelope`), HTML 정제.
  - `GET /:slug`: LRU 캐시(최대 50건), 보안 헤더(`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`), 암호화 문서 `X-Robots-Tag: noindex`, 에디토리얼 404 페이지 응답.

---

## 3. 보안 명세

| 항목 | 적용 기준 |
| --- | --- |
| **로컬 PIN 저장** | `PBKDF2` (100,000회, `SHA-256`) + 랜덤 Salt + 상수 시간 비교 (`vaultCrypto.ts`) |
| **배포 슬러그 PIN 저장** | `PBKDF2` (100,000회, `SHA-256`) + 랜덤 Salt + 상수 시간 비교 (`server.ts`, `functions/api/publish.ts`, 평문 폴백 제거) |
| **배포 HTML 암호화** | `PBKDF2-SHA256` (100,000회+) + `AES-256-GCM` 클라이언트 복호화 |
| **마크다운 링크 검증** | `SlideRenderer`에서 `http:`, `https:`, `mailto:`, `/`, `#` 허용 목록 외 스킴(`javascript:`, `data:`) 차단 |
| **리치 에디터 파싱** | `RetroTiptapEditor` HTML→Markdown 변환 시 `DOMParser` 사용 |
| **의존성 보안** | `bun audit` 취약점 0건 유지 (356개 패키지 점검 기준) |

### 향후 보안 고도화 백로그
- 정규식 기반 `sanitizePublishedHtml`을 허용 목록 기반 HTML 파서(DOMPurify 등)로 교체
- `server.ts`와 `functions/api/publish.ts` 간 공통 검증/템플릿 유틸 단일 모듈화
- `localStorage` 키 접두사(`atelier_*`, `slideos_*`, `reportm_*`)를 `reportm_*`로 점진 마이그레이션

---

## 4. SEO 명세

- `index.html`: `<title>`, `<meta name="description">`, `keywords`, `author`, `robots`, `canonical`, `theme-color`, OpenGraph(`ko_KR`, `og:image`), Twitter Card(`summary_large_image`), JSON-LD(`Organization`, `WebSite`, `WebApplication`), `<noscript>` 요약.
- `public/`: `robots.txt`, `sitemap.xml`, `favicon.svg`, `og-image.jpg`, `site.webmanifest`.
- 푸터 내 법적 고지 5종은 슬라이드 전환 중에도 모든 `<article>`이 DOM에 상시 유지되어 검색 크롤러가 수집할 수 있다.
- **향후 고도화:** 정적 HTML 사전 렌더링(SSG/Prerender) 도입으로 JS 미실행 크롤러 대응력 강화.
