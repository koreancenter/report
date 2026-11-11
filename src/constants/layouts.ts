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
    id: 'agenda',
    name: '아젠다 카탈로그 (Agenda)',
    badge: '목차',
    sample: `<!-- layout: agenda -->\n# AGENDA & INDEX\n## 전체 프레젠테이션 핵심 순서\n\n- 01. EDITORIAL MANIFESTO : 타이포그래피 미니멀리즘 선언\n- 02. SPLIT ARCHITECTURE : 4:6 구조적 분할 설계\n- 03. LOOKBOOK COLLECTION : 3대 핵심 디자인 기둥\n- 04. BENCHMARK METRICS : Lighthouse 100점 달성`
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
    name: '룩북 그리드 컬렉션 (Lookbook)',
    badge: '컬렉션',
    sample: `<!-- layout: lookbook -->\n# LOOKBOOK COLLECTION\n## 에디토리얼 3대 디자인 기둥\n\n- TYPOGRAPHIC DISCIPLINE : 세리프와 산세리프의 섬세한 결합 및 제로-필 원칙 준수\n- ZERO-LATENCY ENGINE : 0ms 브라우저 로컬 퍼스트로 프라이버시와 속도 보장\n- LOSSLESS VECTOR EXPORT : 네이티브 브라우저 인쇄 엔진을 통한 무손실 벡터 PDF 출력`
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
    name: '이미지 갤러리 (Image Gallery)',
    badge: '갤러리',
    sample: `<!-- layout: gallery -->\n# EDITORIAL GALLERY\n## 멀티 이미지 자동 반응형 그리드\n\n![컬렉션 01 - 미니멀 인테리어](https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80)\n![컬렉션 02 - 건축 조형미](https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80)`
  },
  {
    id: 'two-column',
    name: '2열 비교 대조 (Two-Column)',
    badge: '2열분할',
    sample: `<!-- layout: two-column -->\n# 2열 비교 분석\n## 현재 단계와 미래 전략 대비\n\n### 현재 단계\n- 불필요한 시각적 노이즈\n- 무거운 런타임 및 외부 렌더링 지연\n\n### 미래 전략\n- 0ms 초고속 마크다운 에디터\n- 단일 HTML 영구 독립 배포`
  },
  {
    id: 'stats',
    name: '핵심 지표 카드 (Stats)',
    badge: '수치통계',
    sample: `<!-- layout: stats -->\n# 핵심 성과 지표\n## 숫자로 증명하는 압도적 결과\n\n- 100/100 : Lighthouse 웹 표준 점수\n- 0ms : API 대기 시간 (Zero-Latency)\n- 100% : 로컬 프라이버시 보장\n- 1-FILE : 단일 HTML 배포`
  },
  {
    id: 'list',
    name: '넘버드 리스트 (List)',
    badge: '목록',
    sample: `<!-- layout: list -->\n# 3대 핵심 추진 원칙\n## 효율성과 가독성을 극대화하는 규칙\n\n- 첫째, 불필요한 시각적 장식 전면 배제\n- 둘째, 완벽한 오프라인 작동성 및 로컬 보존\n- 셋째, 타이포그래피 중심의 고품격 가독성`
  },
  {
    id: 'terminal',
    name: '아키텍처 명세 (Specification)',
    badge: '명세서',
    sample: `<!-- layout: terminal -->\n# ARCHITECTURE SPECIFICATION\n## 시스템 상태 및 구조 분석\n— CORE: High-Typographic Minimal Architecture\n— PERFORMANCE: 0ms Local-First Execution\n— RUNTIME: Pure Browser Standalone`
  }
];
