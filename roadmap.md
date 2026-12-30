# Report M — 개발 로드맵 (roadmap.md)

- **기준일:** 2026-12-30
- **현재 전체 공정률:** **70%** (`██████████████░░░░░░` 70 / 100)
- **문서 연결:** [README.md](./README.md) · [SPEC.md](./SPEC.md) · [DESIGN.md](./DESIGN.md)

---

## 공정률 요약

| 단계 | 영역 | 상태 | 비중 | 완료율 |
| --- | --- | --- | --- | --- |
| Phase 1 | 코어 아키텍처 · 보안 · 로컬 우선 기반 | 완료 | 15% | 100% |
| Phase 2 | 구조화(JSON) 3분할 편집기 전면 전환 | 완료 | 15% | 100% |
| Phase 3 | 미니 독 · 사용자 배경 편집 · 미리보기 · 화면 최적화 | 완료 | 20% | 100% |
| Phase 4 | 코드 품질 · 타입/보안 하드닝 · 모듈 리팩터링 | 완료 | 20% | 100% |
| Phase 5 | 사용자 경험 고도화 · 접근성 · 모바일 최적화 | 예정 | 15% | 0% |
| Phase 6 | 협업 · 백업/동기화 · 정적 사전 렌더링(SSG) · 릴리스 | 예정 | 15% | 0% |
| **합계** | | **진행 중** | **100%** | **70%** |

---

## Phase 1. 코어 아키텍처 · 보안 · 로컬 우선 기반 (완료)

- [x] 로컬 우선(Local-First) 무쿠키 · 무추적 아키텍처 구축 (`localStorage` / IndexedDB)
- [x] 진입 및 로컬 계정 게이트 (`WelcomeOnboardingModal` — 계정 생성, 4자리 PIN 잠금, 게스트 모드)
- [x] PIN 해싱 및 단일 HTML 암호화 (`PBKDF2-SHA256` 100,000회+ · `AES-256-GCM`)
- [x] 선교 보안 민감 정보 탐지 및 마스킹 (`MissionSecurityModal`, `missionSecurity.ts`)
- [x] 다중 프로젝트 보관함(`ProjectLibraryModal`) 및 덱 전체 Undo/Redo 지원
- [x] 단일 소스 법적 고지 5종 · 관련 사이트 리스트 박스 · 슬라이드형 인라인 푸터 (`EditorialFooter`)
- [x] 게시 엔드포인트 구현 (`server.ts`, `functions/api/publish.ts` — 슬러그 검증, 속도 제한, LRU 캐시, 보안 헤더, 에디토리얼 404)
- [x] 기본 SEO 메타데이터, OpenGraph, JSON-LD, `robots.txt`, `sitemap.xml`, PWA 설정 (`vite-plugin-pwa`)
- [x] 단위 테스트 7종 구성 (`deckSearchUtils`, `exportSecurity`, `layoutAndScale`, `missionTemplates`, `pptxExporter`, `slideUtils`, `storageKeys`)

---

## Phase 2. 구조화(JSON) 3분할 편집기 전면 전환 (완료)

- [x] 레거시 마크다운/TipTap 원고 편집 엔진 제거 및 `SlideData[]` 구조화 필드(JSON) 모델 전면 전환
- [x] 31종 슬라이드 레이아웃 스키마 구축 (`src/data/layoutFieldSchemas.ts`)
- [x] 3분할 워크스페이스 구현 (레이아웃 선택 · 구조화 필드 폼 편집 · 실시간 미리보기)
- [x] 큰 입력칸과 최소 서식 버튼 중심의 시니어 친화 순수 텍스트 폼 (`SlideFieldEditorPane.tsx`)
- [x] 상단 슬라이드 탐색 · 추가 · 복제 · 삭제 · 순서 이동 · `한눈에 보기`(`SlideSorterModal`) 통합
- [x] 레거시 `.md` 가져오기(Import) 및 백업 내보내기 호환성 유지 (`slideJsonUtils.ts`)
- [x] 캔버스 객체 다중 선택, 자석 스냅 가이드, 6방향 정렬, 균등 분배, 레이어 순서 제어
- [x] 내보내기 채널 구축 (단일 HTML, 카카오톡 모바일 HTML 9:16/4:5, PPTX, 16:9/벡터 PDF, PNG ZIP)

---

## Phase 3. 미니 독 · 사용자 배경 편집 · 미리보기 · 화면 최적화 (완료)

- [x] 우측 상단 `[스타일 배경]` 6개 메뉴를 하단 미니 독으로 분해 이동 (삽입 4종 + 스타일 6종, 전체 아이콘 전용 버튼)
- [x] 9:16 모바일 카드 모드 글자 크기 조절 버그 수정 (`slide.fontSize` · `slideFontScale` 연동)
- [x] 미니 독 도구 전환 시 위아래 덜컹거림 현상 해결 (팝오버·헤더·툴바 고정 높이 + 내부 스크롤 분리)
- [x] 슬라이드 사용자 배경 이미지 추가 기능 (파일 업로드, 드래그 앤 드롭, 공용 로컬 갤러리 `userGalleryStorage.ts`)
- [x] 사용자 배경 이미지 세부 편집 기능 (채우기 모드 `cover`/`contain`/`center`, 3×3 위치 그리드, 투명도, 배율, 밝기, 대비, 블러 블리드 보정, 흑백, 초기화/제거)
- [x] 사용자 배경 이미지의 16:9 · 9:16 · 단일 HTML · 모바일 HTML 내보내기 일관 반영
- [x] 미리보기 확대/축소 버튼 추가 (50%–200%, 10% 단위, `%` 클릭 시 100% 초기화)
- [x] 확대 상태에서 마우스 휠로 슬라이드를 위아래 끝까지 본 뒤 다음/이전 슬라이드로 전환되도록 개선 (`useSlideHotkeys.ts`)
- [x] 상단 헤더와 슬라이드 번호 바를 단일 48px 바로 통합하고 구 `SlideNavigatorBar.tsx` 제거
- [x] 왼쪽 레이아웃 패널 폭을 `156px`로 고정하고 단일 카테고리 드롭다운 + 1줄 1카드 구성으로 최적화
- [x] 작업 공간 비율을 편집 `45%` : 미리보기 `55%`로 재조정하고 3개 패널 상단 바 높이를 `44px`로 정렬
- [x] 하단 미니 독을 경량 플로팅 캡슐 바(`h-[50px]`, 반투명 블러)로 전환 및 패널 하단 여백(`pb-20`) 확보
- [x] 우측 상단 `[메뉴]` 중복 항목 제거, `"문서 · 파일"` 명칭 정리, 5종 스튜디오 테마 스와치를 메뉴 내로 통합

---

## Phase 4. 코드 품질 · 타입/보안 하드닝 · 모듈 리팩터링 (완료)

- [x] 기존 `tsc --noEmit` 타입 오류 0건 달성 (`SlideRenderer.tsx` 테이블 셀 `React.Fragment` key 래핑, `useSlideHotkeys.ts` · `luxuryImageEffects.ts` React 타입 import)
- [x] `sanitizePublishedHtml` 정규식 방식을 `htmlparser2` 기반 허용 목록 스트리밍 HTML 파서로 교체 (태그·속성·URL 스킴·CSS·`meta http-equiv` 정제 및 단위 테스트 검증)
- [x] `server.ts`, `functions/api/publish.ts`, `functions/[slug].ts` 공통 검증 · 정제 · OG 메타 · 암호화 게이트 · 에디토리얼 404 유틸을 `shared/publishUtils.ts`로 단일 모듈화 및 경로 경계 검증 강화
- [x] `localStorage` 레거시 키 직접 참조 제거 (`deckLibrary.ts`, `userGalleryStorage.ts` → `REPORTM_STORAGE_KEYS` 중앙화 완료; 기존 사용자 이미지 보존을 위해 IndexedDB 이름과 기존 PIN 호환을 위한 PBKDF2 salt 접두사는 안전하게 유지)
- [x] `InsertMiniDock.tsx` 모듈 분할 (`miniDockConfig.tsx` 메타/타입 분리 + `ScaleDrawer.tsx` 서랍 컴포넌트 추출)
- [x] `WelcomeOnboardingModal.tsx` CSS 토큰 점검 완료 (하드코딩 `#HEX` 0건 확인, `WelcomeLiveSlidePreview.tsx`의 토큰 정의 및 테마 폴백만 유지)

---

## Phase 5. 사용자 경험 고도화 · 접근성 · 모바일 최적화 (예정)

- [ ] 태블릿/모바일(`1024px` 미만)에서 플로팅 미니 독과 탭 스위처 간 터치 동선 및 팝오버 레이아웃 최적화
- [ ] 키보드 포커스 링, ARIA 라벨, 스크린 리더 읽기 순서 전수 점검 (시니어 접근성 강화)
- [ ] 16:9 / 9:16 미리보기 내 드래그 팬(Hand Tool) 및 확대 단축키(`Ctrl/⌘ + +/-/0`) 지원
- [ ] 슬라이드 템플릿·사역 보고서 샘플 덱 추가 및 빈 슬라이드 시작 가이드 개선
- [ ] 다크 스튜디오 테마(저조도 환경용) 옵션 검토 및 색상 대비(WCAG AA) 검증
- [ ] 필드 편집 중 사용자 맞춤 자주 쓰는 문구/성경 구절 빠른 삽입 기능 검토

---

## Phase 6. 협업 · 백업/동기화 · 정적 사전 렌더링(SSG) · 릴리스 (예정)

- [ ] 전체 프로젝트(덱 + 사용자 이미지 갤러리 + 설정) 단일 `.reportm` 암호화 백업/복원 파일 지원
- [ ] 인쇄용 PDF/PPTX 렌더링 품질 검증 (사용자 배경 블러·투명도·9:16 폰트 배율 일치성 전수 테스트)
- [ ] 주요 3분할 편집 · 배경 편집 · 내보내기 시나리오 E2E 자동화 테스트 구축
- [ ] 정적 HTML 사전 렌더링(SSG/Prerender) 도입으로 JS 미실행 크롤러 SEO 강화
- [ ] 선택형 클라우드 백업/교차 기기 동기화 옵션 설계(기본 로컬 우선 원칙 유지)
- [ ] v2.0 정식 릴리스 노트, 사용자 매뉴얼(큰 글씨 PDF) 및 배포 체크리스트 확정
