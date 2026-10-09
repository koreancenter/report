import { SlideData } from '../types';

export interface LayoutAnalysisResult {
  layoutId: string;
  name: string;
  badge: string;
  confidence: number; // 0 - 100
  reason: string;
  detail: string;
  metrics: {
    charCount: number;
    wordCount: number;
    lineCount: number;
    itemCount: number;
    imageCount: number;
    hasQuote: boolean;
    hasStats: boolean;
    hasAgenda: boolean;
    hasComparison: boolean;
  };
  alternatives: {
    layoutId: string;
    name: string;
    reason: string;
  }[];
}

export const LAYOUT_INFO: Record<string, { name: string; badge: string; description: string }> = {
  cover: {
    name: '타이틀 커버 (Cover)',
    badge: '표지',
    description: '제목과 부제목이 시선을 압도하는 고전적 표지 레이아웃'
  },
  agenda: {
    name: '아젠다 카탈로그 (Agenda)',
    badge: '목차',
    description: '프레젠테이션의 전체 순서와 흐름을 정리하는 인덱스 목차'
  },
  quote: {
    name: '에디토리얼 매니페스토 (Quote)',
    badge: '선언문',
    description: '핵심 철학과 강렬한 메시지를 여백 속에 담는 인용구'
  },
  split: {
    name: '4:6 분할 내러티브 (Split)',
    badge: '분할형',
    description: '좌측 타이포그래피와 우측 상세 본문의 황금비 분할'
  },
  lookbook: {
    name: '룩북 그리드 컬렉션 (Lookbook)',
    badge: '컬렉션',
    description: '3대 핵심 기둥과 구조화된 카드로 구성된 미니멀 컬렉션'
  },
  'visual-split': {
    name: '비주얼 분할 레이아웃 (Image Split)',
    badge: '이미지분할',
    description: '고해상도 이미지와 텍스트의 5:5 조화로운 분할'
  },
  gallery: {
    name: '갤러리 그리드 (Multi-Image)',
    badge: '갤러리',
    description: '2개 이상의 이미지를 반응형 그리드로 정렬'
  },
  'two-column': {
    name: '2열 비교 대조 (Two-Column)',
    badge: '2열분할',
    description: '좌우 2개 영역으로 개념과 전략을 직접 대조'
  },
  stats: {
    name: '핵심 지표 카드 (Stats)',
    badge: '수치통계',
    description: '압도적인 숫자와 핵심 성과를 강조하는 지표 카드'
  },
  list: {
    name: '넘버드 리스트 (List)',
    badge: '목록',
    description: '정갈한 넘버링과 리스트로 가독성을 극대화한 목록'
  },
  terminal: {
    name: '아키텍처 명세 (Specification)',
    badge: '명세서',
    description: '시스템 파라미터와 아키텍처 스펙을 명료하게 기술'
  }
};

/**
 * 슬라이드의 원본 마크다운 또는 텍스트 블록을 정밀 분석하여
 * 가장 이상적인 에디토리얼 레이아웃을 추천합니다.
 */
export function analyzeSlideAndRecommendLayout(
  rawBlockOrSlide: string | SlideData | undefined,
  slideIndex: number = 0
): LayoutAnalysisResult {
  let rawText = '';
  if (!rawBlockOrSlide) {
    rawText = '';
  } else if (typeof rawBlockOrSlide === 'string') {
    rawText = rawBlockOrSlide;
  } else {
    rawText = rawBlockOrSlide.rawText || '';
  }

  // 주석 제거 후 순수 텍스트 추출
  const lines = rawText.split(/\r?\n/);
  const cleanLines: string[] = [];
  const commentDirectives: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('<!--') && trimmed.endsWith('-->')) {
      commentDirectives.push(trimmed);
      continue;
    }
    if (trimmed !== '') {
      cleanLines.push(trimmed);
    }
  }

  const cleanContent = cleanLines.join('\n');
  const charCount = cleanContent.length;
  const wordCount = cleanContent.split(/\s+/).filter(Boolean).length;
  const lineCount = cleanLines.length;

  // 1. 이미지 감지
  const imageMatches = rawText.match(/!\[(.*?)\]\((.*?)\)/g) || [];
  const imageCount = imageMatches.length;

  // 2. 인용문/매니페스토 감지
  const hasBlockQuote = cleanLines.some(l => l.startsWith('> '));
  const hasQuotationMarks = cleanLines.some(l => 
    (l.startsWith('"') && l.endsWith('"')) || 
    (l.startsWith('“') && l.endsWith('”')) ||
    (l.includes('"') && l.length < 150)
  );
  const hasQuote = hasBlockQuote || hasQuotationMarks || /매니페스토|manifesto|선언문|명언/i.test(cleanContent);

  // 3. 통계/수치 감지
  const statMatches = cleanContent.match(/\b\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|배|ms|fps|점|KB|MB|GB)\b|\b\d+\s*\/\s*\d+\b|\b\d+-FILE\b/gi) || [];
  const statKeyColonMatches = cleanLines.filter(l => /^-\s*.*?(?:\d+|%|ms|fps).*?:/i.test(l) || /^-\s*[\d%]+/.test(l));
  const hasStats = statMatches.length >= 2 || statKeyColonMatches.length >= 2 || /핵심 지표|통계|지표|metric|benchmark/i.test(cleanContent);

  // 4. 아젠다/목차 감지
  const numberedOutlineCount = cleanLines.filter(l => /^-\s*(?:0\d|\d)\.\s+/i.test(l) || /^(?:0\d|\d)\.\s+/i.test(l)).length;
  const hasAgenda = /목차|아젠다|agenda|index|table of contents|순서/i.test(cleanContent) || numberedOutlineCount >= 3;

  // 5. 2열 비교/대조 감지
  const h3Count = cleanLines.filter(l => l.startsWith('### ')).length;
  const hasComparisonKeywords = /비교|대비|대조|before\s*\/\s*after|as-is\s*\/\s*to-be|장점\s*\/\s*단점|현재\s*단계.*?미래\s*전략/i.test(cleanContent);
  const hasComparison = (h3Count === 2 && cleanLines.length >= 4) || (hasComparisonKeywords && h3Count >= 1);

  // 6. 리스트 항목 감지
  const listItems = cleanLines.filter(l => l.startsWith('- ') || l.startsWith('* ') || /^\d+\.\s+/.test(l));
  const itemCount = listItems.length;

  // 7. 룩북(기둥 카드) 포맷 감지
  const pillarFormatCount = listItems.filter(item => /^[A-Z0-9\s가-힣_-]{2,20}\s*:\s*.{6,}/.test(item.replace(/^[-*]\s*/, ''))).length;
  const hasLookbookFormat = pillarFormatCount >= 3 || (pillarFormatCount >= 2 && charCount > 180);

  // 8. 아키텍처 스펙 감지
  const hasSpecFormat = cleanLines.some(l => l.startsWith('— ') || /CORE:|PERFORMANCE:|RUNTIME:|SYSTEM:/.test(l)) || /명세|스펙|specification|architecture/i.test(cleanContent);

  // 9. 커버/표지 판별
  const isFirstSlide = slideIndex === 0;
  const hasOnlyHeadingsAndMeta = (
    cleanLines.length <= 4 &&
    cleanLines.some(l => l.startsWith('# ')) &&
    (cleanLines.some(l => /작성자|발표자|날짜|author|date/i.test(l)) || charCount < 100)
  );
  const isCoverContext = isFirstSlide && (hasOnlyHeadingsAndMeta || charCount < 120);

  // 분석 지표 객체
  const metrics = {
    charCount,
    wordCount,
    lineCount,
    itemCount,
    imageCount,
    hasQuote,
    hasStats,
    hasAgenda,
    hasComparison
  };

  // 규칙 기반 결정 엔진
  let layoutId = 'split';
  let confidence = 85;
  let reason = '';
  let detail = '';
  const alternatives: { layoutId: string; name: string; reason: string }[] = [];

  if (imageCount >= 2) {
    layoutId = 'gallery';
    confidence = 96;
    reason = `고해상도 이미지 ${imageCount}개 감지`;
    detail = `멀티 이미지를 가장 안정적인 비율로 자동 배치하는 반응형 갤러리 그리드입니다.`;
    alternatives.push(
      { layoutId: 'visual-split', name: LAYOUT_INFO['visual-split'].name, reason: '첫 번째 이미지를 강조하는 5:5 비주얼 분할' },
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '텍스트 중심의 4:6 분할' }
    );
  } else if (imageCount === 1) {
    layoutId = 'visual-split';
    confidence = 94;
    reason = `단일 시각 자료(이미지 1개) 감지`;
    detail = `좌측의 고해상도 비주얼과 우측의 정제된 텍스트가 5:5로 조화롭게 어우러집니다.`;
    alternatives.push(
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '이미지 축소 및 4:6 내러티브 중심 분할' },
      { layoutId: 'cover', name: LAYOUT_INFO.cover.name, reason: '전체 화면 커버 이미지' }
    );
  } else if (isCoverContext) {
    layoutId = 'cover';
    confidence = 95;
    reason = `슬라이드 첫 페이지 및 간결한 제목 구조 (${charCount}자)`;
    detail = `간결한 타이틀과 메타데이터로 청중의 시선을 사로잡는 오프닝 커버입니다.`;
    alternatives.push(
      { layoutId: 'quote', name: LAYOUT_INFO.quote.name, reason: '강렬한 한 줄 선언문 형식' },
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '좌우 분할 도입부' }
    );
  } else if (hasQuote) {
    layoutId = 'quote';
    confidence = 93;
    reason = `인용문(Quote) 및 선언적 문장 구조 감지`;
    detail = `풍부한 여백과 거대한 따옴표 활자로 메시지의 철학적 무게감을 극대화합니다.`;
    alternatives.push(
      { layoutId: 'cover', name: LAYOUT_INFO.cover.name, reason: '중앙 집중형 타이틀 커버' },
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '인용문과 배경 설명을 함께 배치하는 분할형' }
    );
  } else if (hasAgenda) {
    layoutId = 'agenda';
    confidence = 92;
    reason = `목차/순서형 번호 매기기 구조 감지 (${itemCount}개 항목)`;
    detail = `프레젠테이션의 순서와 챕터를 우아한 폰트와 인덱스 숫자로 정리합니다.`;
    alternatives.push(
      { layoutId: 'list', name: LAYOUT_INFO.list.name, reason: '정갈한 넘버드 리스트' },
      { layoutId: 'lookbook', name: LAYOUT_INFO.lookbook.name, reason: '카드형 컬렉션 그리드' }
    );
  } else if (hasStats) {
    layoutId = 'stats';
    confidence = 91;
    reason = `핵심 수치 및 지표 데이터(${statMatches.length}개) 감지`;
    detail = `백분율(%)과 벤치마크 지표를 대형 활자로 부각하여 신뢰도를 높입니다.`;
    alternatives.push(
      { layoutId: 'lookbook', name: LAYOUT_INFO.lookbook.name, reason: '수치와 설명을 담은 카드 컬렉션' },
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '지표와 상세 배경 설명을 분할 배치' }
    );
  } else if (hasComparison) {
    layoutId = 'two-column';
    confidence = 90;
    reason = `2개 영역 대조 구조(H3 2개 / 비교 키워드) 감지`;
    detail = `현재와 미래, 장점과 단점 등 2가지 개념을 좌우 열로 균형 있게 대비합니다.`;
    alternatives.push(
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '단일 시선 흐름의 4:6 분할' },
      { layoutId: 'list', name: LAYOUT_INFO.list.name, reason: '수직 순차 목록' }
    );
  } else if (hasSpecFormat) {
    layoutId = 'terminal';
    confidence = 88;
    reason = `시스템 명세 및 아키텍처 파라미터 구조 감지`;
    detail = `기술 명세서와 시스템 상태를 모노스페이스 타이포그래피로 단정하게 정리합니다.`;
    alternatives.push(
      { layoutId: 'lookbook', name: LAYOUT_INFO.lookbook.name, reason: '카드형 아키텍처 컬렉션' },
      { layoutId: 'list', name: LAYOUT_INFO.list.name, reason: '기본 리스트 포맷' }
    );
  } else if (hasLookbookFormat) {
    layoutId = 'lookbook';
    confidence = 89;
    reason = `3개 이상의 구조화된 핵심 기둥(Pillar) 카드 감지`;
    detail = `패션 하우스 룩북처럼 3개의 핵심 디자인 요소를 독립된 카드로 진열합니다.`;
    alternatives.push(
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '긴 호흡의 4:6 분할' },
      { layoutId: 'list', name: LAYOUT_INFO.list.name, reason: '순차적 넘버드 리스트' }
    );
  } else if (charCount >= 180 || (charCount >= 120 && cleanLines.some(l => l.startsWith('### ')))) {
    layoutId = 'split';
    confidence = 88;
    reason = `풍부한 내러티브 본문 (${charCount}자, ${lineCount}줄)`;
    detail = `좌측 핵심 헤드라인과 우측의 심도 깊은 상세 설명을 4:6 황금비로 분할합니다.`;
    alternatives.push(
      { layoutId: 'list', name: LAYOUT_INFO.list.name, reason: '항목별 순차 나열' },
      { layoutId: 'lookbook', name: LAYOUT_INFO.lookbook.name, reason: '핵심 요점 카드 분할' }
    );
  } else if (itemCount >= 3) {
    layoutId = 'list';
    confidence = 86;
    reason = `다수의 나열 항목 (${itemCount}개 리스트) 감지`;
    detail = `세밀한 줄 간격과 미니멀 불릿으로 여러 개의 항목을 깔끔하게 정리합니다.`;
    alternatives.push(
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '설명 문장이 긴 경우 4:6 분할' },
      { layoutId: 'lookbook', name: LAYOUT_INFO.lookbook.name, reason: '시각적 강조를 위한 카드 그리드' }
    );
  } else if (charCount < 70) {
    layoutId = 'quote';
    confidence = 82;
    reason = `극도로 절제된 초단문 (${charCount}자)`;
    detail = `짧은 문장을 넓은 여백 중앙에 품격 있게 배치하는 에디토리얼 레이아웃입니다.`;
    alternatives.push(
      { layoutId: 'cover', name: LAYOUT_INFO.cover.name, reason: '중앙 집중 커버' },
      { layoutId: 'split', name: LAYOUT_INFO.split.name, reason: '좌측 정렬 기본 레이아웃' }
    );
  } else {
    layoutId = 'split';
    confidence = 80;
    reason = `표준 에디토리얼 본문 구조 (${charCount}자)`;
    detail = `어떤 텍스트 양도 안정적으로 수용하는 4:6 비대칭 분할 내러티브입니다.`;
    alternatives.push(
      { layoutId: 'list', name: LAYOUT_INFO.list.name, reason: '리스트 중심 정렬' },
      { layoutId: 'lookbook', name: LAYOUT_INFO.lookbook.name, reason: '카드 컬렉션' }
    );
  }

  const info = LAYOUT_INFO[layoutId] || { name: layoutId, badge: '레이아웃', description: '' };

  return {
    layoutId,
    name: info.name,
    badge: info.badge,
    confidence,
    reason,
    detail,
    metrics,
    alternatives
  };
}

/**
 * 특정 마크다운 문자열에서 대상 슬라이드의 <!-- layout: ... --> 디렉티브를
 * 새로운 추천 layoutId로 안전하게 갱신하거나 삽입합니다.
 */
export function applyLayoutDirectiveToMarkdown(
  markdown: string,
  slideIndex: number,
  layoutId: string
): string {
  const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
  if (slideIndex < 0 || slideIndex >= blocks.length) {
    return markdown;
  }

  let currentBlock = blocks[slideIndex];
  if (/<!--.*?-->/.test(currentBlock)) {
    currentBlock = currentBlock.replace(/<!--(.*?)-->/, (_, inner) => {
      if (/layout:\s*[^,>]+/i.test(inner)) {
        return `<!--${inner.replace(/layout:\s*[^,>]+/i, `layout: ${layoutId}`)}-->`;
      }
      return `<!--${inner.trim()}, layout: ${layoutId}-->`;
    });
  } else {
    currentBlock = `<!-- layout: ${layoutId} -->\n` + currentBlock;
  }

  blocks[slideIndex] = currentBlock;
  return blocks.join('\n\n---\n\n');
}
