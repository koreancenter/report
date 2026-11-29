export interface EditorialLayoutPreset {
  id: string;
  name: string;
  badge: string;
  sample: string;
}

export const EDITORIAL_LAYOUTS: EditorialLayoutPreset[] = [
  {
    id: 'cover',
    name: '타이틀 커버 (Cover)',
    badge: '표지',
    sample: `<!-- layout: cover -->\n# EDITORIAL SLIDE TITLE\n## 서브 타이틀 및 발표 주제\n- 작성자: 발표자\n- 날짜: 2026`
  },
  {
    id: 'quote',
    name: '에디토리얼 매니페스토 (Quote)',
    badge: '선언문',
    sample: `<!-- layout: quote -->\n# MANIFESTO\n## 디자인 철학\n\n> "좋은 디자인은 가능한 한 최소한으로 디자인하는 것이다. 장식을 덜어낼수록 텍스트의 본질이 극대화된다."\n— DIETER RAMS`
  },
  {
    id: 'split',
    name: '4:6 분할 내러티브 (Split)',
    badge: '분할형',
    sample: `<!-- layout: split -->\n# STRUCTURAL DUALITY\n## 비대칭 분할을 통한 시선 유도\n\n좌측의 대형 타이포그래피는 슬라이드의 핵심 주제를 단숨에 각인시키고, 우측의 내러티브 블록은 상세한 논리를 전달합니다.\n\n### ARCHITECTURAL BALANCE\n- 텍스트 밀도에 따라 clamp 기반으로 폰트 크기가 자동 스케일링됩니다.\n- 복잡한 그래픽 요소 없이도 시각적 긴장감과 품격을 부여합니다.\n- 긴 호흡의 문장도 자연스럽게 소화하는 그리드 시스템을 채택했습니다.`
  },
  {
    id: 'lookbook',
    name: '에디토리얼 스프레드 (Lookbook)',
    badge: '컬렉션',
    sample: `<!-- layout: lookbook -->\n# LOOKBOOK COLLECTION\n## 비대칭 매거진 3대 디자인 기둥\n\n- TYPOGRAPHIC DISCIPLINE : 세리프와 산세리프의 섬세한 결합 및 여백 중심의 타이포 위계\n- ZERO-LATENCY ENGINE : 0ms 브라우저 로컬 퍼스트 실행으로 프라이버시와 즉각성 보장\n- LOSSLESS VECTOR EXPORT : 네이티브 브라우저 인쇄 엔진을 통한 무손실 벡터 PDF 출력`
  },
  {
    id: 'visual-split',
    name: '비주얼 분할 레이아웃 (Image Split)',
    badge: '이미지분할',
    sample: `<!-- layout: visual-split -->\n# ARCHITECTURAL PURITY\n## 감각적인 시각 자료와 텍스트의 조화\n\n![현대 건축 아카이브](https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80)\n\n- 여백과 빛을 통한 공간적 긴장감 형성\n- 무손실 벡터 텍스트와 고해상도 비주얼 결합\n- 슬라이드 뷰포트에 반응형으로 자동 배치`
  },
  {
    id: 'content-focus',
    name: '본문 집중 (Content Focus)',
    badge: '본문집중',
    sample: `<!-- layout: content-focus -->\n# 신앙과 사역의 본질에 대한 고찰\n## 긴 호흡의 글을 위한 에디토리얼 가독성 중심 레이아웃\n\n우리가 마주하는 수많은 사역의 현장 속에서 가장 중요한 것은 숫자가 아닌 본질입니다. 묵상과 설교, 심도 있는 간증 문단이 자연스럽게 눈에 들어오도록 설계된 에디토리얼 본문 집중 레이아웃은 청중이 텍스트에 깊이 몰입할 수 있도록 돕습니다.\n\n줄 간격과 폰트 크기가 최적의 비례로 조절되어 장문의 글도 피로감 없이 편안하게 전달됩니다.`
  },
  {
    id: 'gallery',
    name: '비대칭 이미지 갤러리 (Gallery)',
    badge: '갤러리',
    sample: `<!-- layout: gallery -->\n# EDITORIAL GALLERY\n## 비대칭 딥티크 · 전시 도록형 그리드\n\n![컬렉션 01 - 미니멀 인테리어](https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80)\n![컬렉션 02 - 건축 조형미](https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80)`
  },
  {
    id: 'two-column',
    name: '비대칭 2열 대조 (Two-Column)',
    badge: '2열분할',
    sample: `<!-- layout: two-column -->\n# 2열 비교 분석\n## 현재 단계와 미래 전략 대비\n\n### 현재 단계\n- 불필요한 시각적 노이즈\n- 무거운 런타임 및 외부 렌더링 지연\n\n### 미래 전략\n- 0ms 초고속 마크다운 에디터\n- 단일 HTML 영구 독립 배포`
  },
  {
    id: 'stats',
    name: '연차보고서형 지표 (Stats)',
    badge: '수치통계',
    sample: `<!-- layout: stats -->\n# 핵심 성과 지표\n## 숫자와 여백으로 증명하는 연차 보고서 스프레드\n\n- 100/100 : Lighthouse 웹 표준 및 접근성 만점\n- 0ms : API 대기 없는 로컬 퍼스트 지연 시간\n- 100% : 외부 서버 전송 없는 프라이버시 보장\n- 1-FILE : 단일 HTML 파일 영구 독립 배포`
  },
  {
    id: 'list',
    name: '에디토리얼 넘버드 리스트 (List)',
    badge: '목록',
    sample: `<!-- layout: list -->\n# 3대 핵심 추진 원칙\n## 효율성과 가독성을 극대화하는 규칙\n\n- 불필요한 시각적 장식과 박스 경계선 전면 배제\n- 완벽한 오프라인 작동성 및 로컬 데이터 보존\n- 타이포그래피 중심의 고품격 에디토리얼 가독성`
  },
  {
    id: 'terminal',
    name: '아키텍처 명세 (Specification)',
    badge: '명세서',
    sample: `<!-- layout: terminal -->\n# ARCHITECTURE SPECIFICATION\n## 시스템 상태 및 구조 분석\n— CORE: High-Typographic Minimal Architecture\n— PERFORMANCE: 0ms Local-First Execution\n— RUNTIME: Pure Browser Standalone`
  },
  {
    id: 'process',
    name: '프로세스 (Process)',
    badge: '단계 흐름',
    sample: `<!-- type: process -->\n# 사역 추진 프로세스\n## 준비에서 정착까지 4단계 실행 흐름\n- 기도 및 비전 공유 : 선교지 현황 조사와 중보기도 팀 구성\n- 현지 리서치 : 지역 리더십 연결 및 문화·언어 사전 탐방\n- 파일럿 사역 : 단기 팀 파송과 핵심 거점 프로그램 시범 운영\n- 자립 및 이양 : 현지 리더 양육을 통한 지속 가능한 사역 정착`
  },
  {
    id: 'timeline',
    name: '타임라인 (Timeline)',
    badge: '연혁·일정',
    sample: `<!-- type: timeline -->\n# 발리 선교센터 로드맵\n## 2023년부터 2026년까지의 핵심 이정표\n- 2023 Q2 : 사역 비전 선포 및 초기 후원 네트워크 결성\n- 2024 Q1 : 발리 거점 센터 개소 및 첫 현지어 예배 시작\n- 2025 Q3 : 차세대 미디어 스쿨 1기 수료 및 지역 교회 협력\n- 2026 Q4 : 동남아 3개 거점 통합 선교 허브 네트워크 완성`
  },
  {
    id: 'matrix',
    name: '2x2 매트릭스 (Matrix)',
    badge: '핵심 비교',
    sample: `<!-- type: matrix -->\n# 사역 우선순위 2x2 매트릭스\n## 긴급성과 장기적 파급력에 따른 전략 배치\n- Q1 · 즉각 실행 : 긴급성과 파급력이 모두 높은 핵심 사역 집중 투자\n- Q2 · 전략 육성 : 장기적 열매를 위한 현지 리더십 제자훈련 강화\n- Q3 · 시스템화 : 반복되는 행정·홍보 업무의 표준화 및 위임\n- Q4 · 점검 및 정리 : 비효율적 일회성 행사 축소 및 본질 회복`
  }
];
