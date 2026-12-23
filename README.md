# Report M

> **Since 2011, Connecting South Korea and Indonesia**  
> **K-WAVE MISSION (케이웨이브 미션)**이 제공하는 오프라인 우선 에디토리얼 슬라이드 저작 및 단일 HTML 배포 스튜디오

Report M은 회원가입, 중앙 서버, 추적 쿠키 없이 브라우저 내부에서만 동작하는 텍스트 중심 16:9 슬라이드 스튜디오입니다. 설교문, 사역 보고서, 강연 자료를 마크다운으로 작성하고 단일 HTML·PDF·PNG 묶음으로 안전하게 공유할 수 있습니다.

---

## 핵심 가치

- **개인정보 수집 없음 (Zero Collection):** 성명·이메일·전화번호·원고 등 어떠한 데이터도 외부 서버로 전송하지 않습니다.
- **무쿠키 · 오프라인 완결형:** HTTP 쿠키 0개, 텔레메트리 0개. 모든 초안·설정·다중 프로젝트 보관함은 기기 내 `localStorage`와 IndexedDB에 보관됩니다.
- **클라이언트 종단간 암호화:** 선택형 4자리 로컬 잠금(PBKDF2-SHA256)과 단일 HTML 열람 비밀번호 잠금(PBKDF2-SHA256 + AES-256-GCM)을 브라우저 내장 Web Crypto API로 처리합니다.
- **럭셔리 미니멀 에디토리얼 조판:** 5종 스튜디오 테마(`bw`, `spring`, `summer`, `autumn`, `winter`), 21종 CSS/SVG 슬라이드 배경, 스냅 가이드 및 다중 객체 정렬 도구를 지원합니다.

---

## 주요 기능

| 영역 | 기능 요약 |
| --- | --- |
| **편집 워크벤치** | 마크다운 편집기 · TipTap 리치 텍스트 · 목차 패널, 좌측 고정/플로팅 전환 및 서브 패널 분리·합체 |
| **캔버스 편집** | 객체 다중 선택, 일괄 이동/삭제/미세 이동, 스냅 가이드 시각화, 6방향 정렬 및 균등 분배, 레이어 순서 관리 |
| **덱 & 보관함** | 덱 전체 실행 취소/다시 실행(Undo/Redo), 다중 프로젝트 로컬 보관함 |
| **미니 덱 & 배경** | 16:9 배경 서랍(적응형·그라데이션·패턴·텍스처 21종), 강도 슬라이더, 가독성 보호, 현재/전체 슬라이드 적용 |
| **발표 & 내보내기** | 발표자 프롬프터, 전체화면 슬라이드쇼, 단일 HTML 배포(암호화·선교 보안 마스킹·EXIF 제거), 16:9 PDF, `.md`, 슬라이드별 PNG 일괄 ZIP 다운로드 |
| **정책 및 SEO** | 인라인 슬라이드형 법적 고지 5종(개인정보처리방침·이용약관·오픈소스 라이선스·커뮤니티 이용 규약·쿠키 정책), 관련 사이트 리스트 박스, JSON-LD 구조화 데이터 |

---

## 시작하기

```bash
# 의존성 설치
bun install

# 개발 서버 실행 (포트 3000)
bun run dev

# 타입 체크
bun run lint

# 프로덕션 빌드 및 실행
bun run build
bun run start
```

---

## 디렉터리 구조

```text
├── index.html                  # SEO 메타데이터, JSON-LD, 초기 테마 부트스트랩
├── public/                     # robots.txt, sitemap.xml, favicon.svg, og-image.jpg, site.webmanifest
├── server.ts                   # Express 서버 (개발용 Vite 미들웨어 + /api/publish + /:slug)
├── functions/                  # Cloudflare Pages Functions (/api/publish, /:slug)
├── src/
│   ├── App.tsx                 # 앱 셸, 인증 게이트, 단축키, 모달/패널 통합
│   ├── parser.ts               # 마크다운 → 슬라이드 데이터 파서
│   ├── exporter.ts             # 단일 HTML · 암호화 봉투 · 인쇄/배포 렌더러
│   ├── components/             # 스튜디오 UI (Header, LeftSidebar, BottomDock, SlideRenderer, EditorialFooter 등)
│   ├── components/dock/        # 하단 미니 덱 서랍 (Layout, Theme, Background, Typography, Shape, Image, Data 등)
│   ├── data/                   # 공유 데이터 (legalNotices.ts, slideLayouts.ts, biblicalImages.ts)
│   ├── hooks/                  # useSlideDeck, useDetachedSubPanels, useSlideHotkeys 등
│   └── utils/                  # vaultCrypto, slideBackgrounds, missionSecurity, deckLibrary, snapGuideUtils 등
├── README.md
├── SPEC.md
└── DESIGN.md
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
