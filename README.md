# Report M

> **Since 2011, Connecting South Korea and Indonesia**  
> **K-WAVE MISSION (케이웨이브 미션)**이 제공하는 오프라인 우선 에디토리얼 슬라이드 저작 및 단일 HTML·모바일 배포 스튜디오

Report M은 회원가입, 중앙 서버, 추적 쿠키 없이 브라우저 내부에서 동작하는 구조화 필드(JSON) 기반 슬라이드 스튜디오입니다. 선교 보고서, 설교문, 강연 자료를 31종 레이아웃 폼으로 간편하게 작성하고 단일 HTML·카카오톡 모바일 카드·PPTX·PDF·PNG 묶음으로 안전하게 공유할 수 있습니다.

- **개발 진행 현황:** 전체 공정 **50%** — 상세 체크리스트는 [roadmap.md](./roadmap.md)를 참고하세요.

---

## 핵심 가치

- **개인정보 수집 없음 (Zero Collection):** 성명·이메일·전화번호·원고 등 어떠한 데이터도 외부 서버로 전송하지 않습니다.
- **무쿠키 · 오프라인 완결형(PWA):** HTTP 쿠키 0개, 텔레메트리 0개. 모든 덱·사용자 배경 갤러리·설정은 기기 내 `localStorage`와 IndexedDB에 보관되며 PWA 설치를 지원합니다.
- **클라이언트 종단간 암호화 & 선교 보안:** 선택형 4자리 로컬 잠금(PBKDF2-SHA256), 단일 HTML 열람 비밀번호 잠금(PBKDF2-SHA256 + AES-256-GCM), 민감 지역/인명 마스킹(`MissionSecurityModal`)을 제공합니다.
- **럭셔리 미니멀 · 시니어 친화 3분할 편집:** 48px 통합 상단 바, 156px 단일 열 레이아웃 레일, 45% 순수 텍스트 폼 편집기, 55% 확대/축소 미리보기, 플로팅 하단 미니 독으로 넓고 직관적인 작업 환경을 제공합니다.

---

## 주요 기능

| 영역 | 기능 요약 |
| --- | --- |
| **통합 상단 바** | 로고 · 프로젝트 보관함 · Undo/Redo · 슬라이드 탐색/썸네일 드롭다운/순서 이동/추가/복제/삭제 · 검색(`⌘K`) · PWA 설치 · 통합 `[메뉴]`(작업 화면 색상 포함) · `[발표 시작]` |
| **3분할 워크스페이스** | `156px` 레이아웃 레일(카테고리 드롭다운 + 1줄 1카드, 31종) · `45%` 구조화 필드 폼 편집기(단일 44px 서식 바) · `55%` 실시간 미리보기 |
| **미리보기 & 조작** | 16:9 / 9:16 비율 전환(9:16 글자 크기 배율 연동), 확대/축소(50%–200%), 확대 상태에서 마우스 휠로 상하 스크롤 끝까지 본 뒤 슬라이드 전환 |
| **플로팅 미니 독** | 아이콘 전용 10개 버튼(삽입 4종: 사진·아이콘·표/차트·도형 + 스타일 6종: 테마·글꼴·강조색·배경·전환·글자 크기), 고정 높이 팝오버로 덜컹거림 제거 |
| **배경 & 사용자 이미지** | 21종 내장 CSS/SVG 배경 프리셋 + 사용자 배경 이미지 업로드(드래그 앤 드롭, 공용 로컬 갤러리) 및 세부 편집(채우기 모드, 3×3 위치, 투명도, 배율, 밝기, 대비, 블러, 흑백) |
| **캔버스 편집** | 객체 다중 선택, 일괄 이동/삭제/미세 이동, 스냅 가이드 시각화, 6방향 정렬 및 균등 분배, 레이어 순서 관리 |
| **발표 & 내보내기** | 발표자 프롬프터, 전체화면 슬라이드쇼, 집중 읽기 모드, 단일 HTML(암호화·선교 보안 마스킹), 카카오톡 모바일 HTML(9:16/4:5), PPTX, 16:9/벡터 PDF, PNG ZIP, JSON·레거시 `.md` 백업 |
| **정책 및 SEO** | 인라인 슬라이드형 법적 고지 5종, 관련 사이트 리스트 박스, JSON-LD 구조화 데이터 |

---

## 시작하기

```bash
# 의존성 설치
bun install

# 개발 서버 실행 (포트 3000)
bun run dev

# 타입 체크
bun run lint

# 단위 테스트 실행
bun run test

# 프로덕션 빌드 및 실행
bun run build
bun run start
```

---

## 디렉터리 구조

```text
├── index.html                    # SEO 메타데이터, JSON-LD, 초기 테마 부트스트랩
├── public/                       # robots.txt, sitemap.xml, favicon.svg, og-image.jpg, site.webmanifest
├── server.ts                     # Express 서버 (개발용 Vite 미들웨어 + /api/publish + /:slug)
├── functions/                    # Cloudflare Pages Functions (/api/publish, /:slug)
├── tests/                        # 단위 테스트 7종 (tsx --test)
├── src/
│   ├── App.tsx                   # 앱 셸, 인증 게이트, 3분할 워크스페이스, 단축키, 모달 통합
│   ├── parser.ts                 # 레거시 마크다운 가져오기 호환 파서
│   ├── exporter.ts               # 단일 HTML · 암호화 봉투 · 인쇄/배포 렌더러
│   ├── components/
│   │   ├── Header.tsx            # 48px 통합 상단 바 (슬라이드 탐색기·메뉴·테마 스와치 포함)
│   │   ├── builder/              # 3분할 핵심 UI (LayoutPickerPane, SlideFieldEditorPane, InsertMiniDock)
│   │   ├── dock/                 # 미니 독 드로어 11종 + 스마트 이미지 크로퍼
│   │   ├── SlideRenderer.tsx     # 16:9 캔버스 렌더러 & 객체 편집
│   │   ├── MobileCardRenderer.tsx# 9:16 / 4:5 모바일 카드 렌더러
│   │   └── ...                   # 각종 모달, 프롬프터, 슬라이드 정렬기, 푸터, PWA 버튼 등
│   ├── data/                     # layoutFieldSchemas.ts (31종), legalNotices.ts, missionDeckTemplates.ts 등
│   ├── hooks/                    # useSlideDeck, useSlideHotkeys, useResponsiveViewport, usePWAInstall 등
│   └── utils/                    # slideBackgrounds, userGalleryStorage, slideJsonUtils, vaultCrypto, pptxExporter, mobileHtmlExporter 등
├── README.md
├── SPEC.md
├── DESIGN.md
└── roadmap.md
```

---

## 운영 단체

- **단체명:** K-WAVE MISSION (케이웨이브 미션)
- **태그라인:** Since 2011, Connecting South Korea and Indonesia
- **소개:** 한국학 기반 고등교육선교 전문가 그룹. 대한민국의 경제발전과 교회부흥의 경험을 교육을 통해 세계선교의 자원으로 연결합니다.
- **고유번호:** 106-82-76139
- **웹사이트:** https://kwavemission.org
- **이메일:** admin@kwavemission.org

---

## 라이선스

**MIT License** — Copyright (c) K-Wave Mission Support Team (케이웨이브 미션 선교지원실).
