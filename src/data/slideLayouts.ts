import { SlideData, SlideTableData } from '../types';
import { EDITORIAL_LAYOUTS } from '../constants/layouts';

export interface SlideLayoutDefinition {
  id: string;
  name: string;
  nameKo: string;
  badge: string;
  category: 'cover' | 'split' | 'quote' | 'two-column' | 'lookbook' | 'diagram' | 'mission';
  description: string;
  layoutPreset: string;
  align?: 'left' | 'center' | 'right';
  iconType: 'title' | 'split' | 'quote' | 'two-column' | 'grid' | 'diagram';
  defaultSample: string;
}

const LEGACY_LAYOUT_ALIAS_MAP: Record<string, string> = {
  'big-title-centered': 'cover',
  'split-image-text': 'visual-split',
  'image-split': 'visual-split',
  'quote-highlight': 'quote',
  'two-column-compare': 'two-column',
  '2-column': 'two-column',
  'feature-grid': 'lookbook',
  'text-focus': 'content-focus',
  reading: 'content-focus',
  'image-gallery': 'gallery',
  narrative: 'split',
  bullets: 'list',
  bullet: 'list',
  metrics: 'stats',
  metric: 'stats',
  stat: 'stats',
  statement: 'quote',
  manifesto: 'quote',
  specification: 'terminal',
  verse: 'scripture',
  bible: 'scripture',
  intercession: 'prayer',
  dispatch: 'field-report',
  finance: 'stewardship',
  budget: 'stewardship',
  funding: 'stewardship',
  story: 'testimony',
  commissioning: 'partnership',
  benediction: 'partnership',
};

export function resolveCanonicalLayoutId(layoutId: string): string {
  const key = (layoutId || '').trim().toLowerCase();
  return LEGACY_LAYOUT_ALIAS_MAP[key] || key;
}

const getSample = (id: string, fallback: string): string =>
  EDITORIAL_LAYOUTS.find((l) => l.id === id)?.sample || fallback;

export const PREDEFINED_SLIDE_LAYOUTS: SlideLayoutDefinition[] = [
  {
    id: 'cover',
    name: 'Title Cover',
    nameKo: '타이틀 커버',
    badge: '표지',
    category: 'cover',
    layoutPreset: 'cover',
    align: 'center',
    iconType: 'title',
    description: '중앙 또는 좌측 포컬 헤드라인과 부제목 중심의 프리미엄 표지/간지 레이아웃',
    defaultSample: getSample(
      'cover',
      `<!-- layout: cover, align: center -->\n# EDITORIAL TITLE\n## 서브 타이틀 및 핵심 테마\n- 2026 전략 보고\n- 현장 사역 프로젝트`
    ),
  },
  {
    id: 'quote',
    name: 'Editorial Quote',
    nameKo: '인용문 강조',
    badge: '선언문',
    category: 'quote',
    layoutPreset: 'quote',
    align: 'left',
    iconType: 'quote',
    description: '선언문, 성경 구절, 핵심 어록을 대형 이탤릭 타이포와 출처로 강조',
    defaultSample: getSample(
      'quote',
      `<!-- layout: quote -->\n# MANIFESTO\n## 디자인 철학\n\n> "좋은 디자인은 가능한 한 최소한으로 디자인하는 것이다."\n— DIETER RAMS`
    ),
  },
  {
    id: 'split',
    name: 'Narrative Split',
    nameKo: '4:6 분할 내러티브',
    badge: '분할형',
    category: 'split',
    layoutPreset: 'split',
    align: 'left',
    iconType: 'split',
    description: '좌측 제목·요약과 우측 상세 내러티브 및 목록을 4:6 비율로 균형 배치',
    defaultSample: getSample(
      'split',
      `<!-- layout: split -->\n# STRUCTURAL DUALITY\n## 비대칭 분할을 통한 시선 유도\n\n### 핵심 추진 과제\n- 핵심 아젠다 1\n- 핵심 아젠다 2`
    ),
  },
  {
    id: 'visual-split',
    name: 'Visual Split',
    nameKo: '비주얼 분할',
    badge: '이미지분할',
    category: 'split',
    layoutPreset: 'visual-split',
    align: 'left',
    iconType: 'split',
    description: '한쪽에 텍스트와 핵심 목록을, 반대쪽에 대표 이미지를 배치하는 비주얼 분할 구성',
    defaultSample: getSample(
      'visual-split',
      `<!-- layout: visual-split -->\n# ARCHITECTURAL PURITY\n## 시각 자료와 텍스트의 균형\n\n- 여백과 빛을 통한 공간적 긴장감 형성\n- 무손실 벡터 텍스트와 고해상도 비주얼 결합`
    ),
  },
  {
    id: 'lookbook',
    name: 'Editorial Spread',
    nameKo: '에디토리얼 스프레드',
    badge: '컬렉션',
    category: 'lookbook',
    layoutPreset: 'lookbook',
    align: 'left',
    iconType: 'grid',
    description: '넉넉한 여백과 비대칭 매거진 그리드로 핵심 아젠다와 섹션을 돋보이게 구성',
    defaultSample: getSample(
      'lookbook',
      `<!-- layout: lookbook -->\n# CORE STRATEGIC PILLARS\n## 3대 핵심 추진 기둥\n\n- PILLAR 01 : 첫 번째 핵심 전략과 실행 계획\n- PILLAR 02 : 두 번째 핵심 전략과 현장 실행\n- PILLAR 03 : 세 번째 지속 가능한 확장 전략`
    ),
  },
  {
    id: 'content-focus',
    name: 'Content Focus',
    nameKo: '본문 집중',
    badge: '본문집중',
    category: 'quote',
    layoutPreset: 'content-focus',
    align: 'left',
    iconType: 'quote',
    description: '긴 호흡의 글, 설교, 칼럼, 서술형 보고를 편안한 독서 폭과 드롭캡으로 배치',
    defaultSample: getSample(
      'content-focus',
      `<!-- layout: content-focus -->\n# 신앙과 사역의 본질에 대한 고찰\n## 긴 호흡의 글을 위한 에디토리얼 가독성 중심 레이아웃\n\n현장의 본질을 깊이 있게 담아내는 장문 중심 슬라이드입니다.`
    ),
  },
  {
    id: 'gallery',
    name: 'Image Gallery',
    nameKo: '비대칭 이미지 갤러리',
    badge: '갤러리',
    category: 'lookbook',
    layoutPreset: 'gallery',
    align: 'left',
    iconType: 'grid',
    description: '여러 장의 사진과 도판을 비대칭 전시 도록 비율로 배치하는 갤러리',
    defaultSample: getSample(
      'gallery',
      `<!-- layout: gallery -->\n# EDITORIAL GALLERY\n## 비대칭 딥티크 · 전시 도록형 그리드`
    ),
  },
  {
    id: 'two-column',
    name: 'Two-Column Compare',
    nameKo: '비대칭 2열 대조',
    badge: '2열분할',
    category: 'two-column',
    layoutPreset: 'two-column',
    align: 'left',
    iconType: 'two-column',
    description: '좌우 2개 섹션으로 현황과 전략, 비교 항목을 명확하게 대조 배치',
    defaultSample: getSample(
      'two-column',
      `<!-- layout: two-column -->\n# 2열 비교 분석\n## 현재 단계와 미래 전략 대비\n\n### 현황 및 과제\n- 핵심 과제 1\n- 핵심 과제 2\n\n### 실행 전략\n- 실행 전략 1\n- 실행 전략 2`
    ),
  },
  {
    id: 'stats',
    name: 'Annual Stats',
    nameKo: '연차보고서형 지표',
    badge: '수치통계',
    category: 'diagram',
    layoutPreset: 'stats',
    align: 'left',
    iconType: 'diagram',
    description: '대표 핵심 수치와 보조 지표 원장을 비대칭 타이포그래피로 강조',
    defaultSample: getSample(
      'stats',
      `<!-- layout: stats -->\n# 핵심 성과 지표\n## 숫자와 여백으로 증명하는 성과 요약\n\n- 98% : 현장 만족도\n- 120명 : 참여 인원\n- 14개국 : 협력 네트워크\n- 3.2배 : 전년 대비 성장`
    ),
  },
  {
    id: 'list',
    name: 'Numbered List',
    nameKo: '넘버드 리스트',
    badge: '목록',
    category: 'lookbook',
    layoutPreset: 'list',
    align: 'left',
    iconType: 'grid',
    description: '좌측 제목 컬럼과 우측 번호 매겨진 헤어라인 목록으로 핵심 요점을 정리',
    defaultSample: getSample(
      'list',
      `<!-- layout: list -->\n# 핵심 추진 원칙\n## 명확하고 간결한 실행 목록\n\n- 첫 번째 핵심 원칙\n- 두 번째 핵심 원칙\n- 세 번째 핵심 원칙`
    ),
  },
  {
    id: 'terminal',
    name: 'Specification',
    nameKo: '아키텍처 명세',
    badge: '명세서',
    category: 'quote',
    layoutPreset: 'terminal',
    align: 'left',
    iconType: 'grid',
    description: '고정폭(모노스페이스) 인덱스와 헤어라인으로 시스템 사양·기록을 정갈하게 표현',
    defaultSample: getSample(
      'terminal',
      `<!-- layout: terminal -->\n# ARCHITECTURE SPECIFICATION\n## 시스템 구조 및 세부 명세\n— CORE: High-Typographic Minimal Architecture\n— PERFORMANCE: 0ms Local-First Execution`
    ),
  },
  {
    id: 'process',
    name: 'Process Flow',
    nameKo: '프로세스',
    badge: '단계 흐름',
    category: 'diagram',
    layoutPreset: 'process',
    align: 'left',
    iconType: 'diagram',
    description: '준비에서 정착까지 3~5단계 실행 흐름을 화살표 연결 다이어그램으로 시각화',
    defaultSample: getSample(
      'process',
      `<!-- type: process -->\n# 추진 프로세스\n## 4단계 실행 흐름\n- 1단계 준비 : 현황 조사\n- 2단계 설계 : 전략 수립\n- 3단계 실행 : 파일럿 운영\n- 4단계 확산 : 정착 및 고도화`
    ),
  },
  {
    id: 'timeline',
    name: 'Timeline',
    nameKo: '타임라인',
    badge: '연혁·일정',
    category: 'diagram',
    layoutPreset: 'timeline',
    align: 'left',
    iconType: 'diagram',
    description: '연도·분기별 주요 이정표를 수평 또는 수직 연대기 축으로 배치',
    defaultSample: getSample(
      'timeline',
      `<!-- type: timeline -->\n# 로드맵 타임라인\n## 단계별 핵심 이정표\n- 2024 Q1 : 기반 구축\n- 2025 Q2 : 파일럿 확장\n- 2026 Q4 : 통합 네트워크 완성`
    ),
  },
  {
    id: 'matrix',
    name: '2x2 Matrix',
    nameKo: '2×2 매트릭스',
    badge: '핵심 비교',
    category: 'diagram',
    layoutPreset: 'matrix',
    align: 'left',
    iconType: 'diagram',
    description: '우선순위나 전략 축을 4사분면 격자 레이아웃으로 명쾌하게 분류',
    defaultSample: getSample(
      'matrix',
      `<!-- type: matrix -->\n# 2×2 전략 매트릭스\n## 우선순위 및 파급력 배치\n- Q1 · 즉각 실행 : 핵심 과제 집중\n- Q2 · 전략 육성 : 장기 역량 강화\n- Q3 · 시스템화 : 표준화 및 자동화\n- Q4 · 점검 정리 : 비효율 제거`
    ),
  },
  {
    id: 'scripture',
    name: 'Scripture Focus',
    nameKo: '말씀 · 본문 강해',
    badge: '말씀',
    category: 'mission',
    layoutPreset: 'scripture',
    align: 'center',
    iconType: 'quote',
    description: '성경 구절과 출처를 절제된 세리프 위계와 헤어라인 구분선으로 경건하게 배치',
    defaultSample: getSample(
      'scripture',
      `<!-- layout: scripture, align: center -->\n# 주제 말씀\n## 마태복음 28:19–20\n\n> "그러므로 너희는 가서 모든 민족을 제자로 삼아..."\n— 마태복음 28:19–20`
    ),
  },
  {
    id: 'prayer',
    name: 'Prayer Requests',
    nameKo: '중보기도 제목',
    badge: '중보기도',
    category: 'mission',
    layoutPreset: 'prayer',
    align: 'left',
    iconType: 'grid',
    description: '번호가 매겨진 중보기도 제목과 세부 내용을 차분한 헤어라인 원장으로 정리',
    defaultSample: getSample(
      'prayer',
      `<!-- layout: prayer -->\n# 함께 드리는 중보기도\n## 현장 사역을 위한 기도 제목\n\n- 현지 리더십 : 지혜와 성실함으로 섬기도록\n- 안전과 건강 : 모든 사역팀과 학생들의 평안을 위해`
    ),
  },
  {
    id: 'field-report',
    name: 'Field Report',
    nameKo: '현장 사역 보고',
    badge: '현장보고',
    category: 'mission',
    layoutPreset: 'field-report',
    align: 'left',
    iconType: 'split',
    description: '지역·기간·대상 메타데이터 리본과 현장 사진, 핵심 보고 요점을 균형 있게 구성',
    defaultSample: getSample(
      'field-report',
      `<!-- layout: field-report -->\n# 현장 사역 보고\n## 지역: 인도네시아 · 기간: 2026 상반기\n\n현장 보고 내용을 입력하세요.\n\n- 핵심 성과 1\n- 핵심 성과 2`
    ),
  },
  {
    id: 'stewardship',
    name: 'Financial Stewardship',
    nameKo: '재정 · 후원 보고',
    badge: '재정투명성',
    category: 'mission',
    layoutPreset: 'stewardship',
    align: 'left',
    iconType: 'diagram',
    description: '후원금 총액·항목별 비중 막대와 상세 집행 내역표를 투명하게 제시하는 연차보고서형 레이아웃',
    defaultSample: getSample(
      'stewardship',
      `<!-- layout: stewardship -->\n# 재정 · 후원 결산\n## 총 집행액 ₩48,000,000\n\n- 교육 · 장학 : 45% · ₩21,600,000\n- 현장 운영 : 35% · ₩16,800,000\n- 예비비 : 20% · ₩9,600,000`
    ),
  },
  {
    id: 'testimony',
    name: 'Ministry Testimony',
    nameKo: '사역 간증 · 스토리',
    badge: '간증',
    category: 'mission',
    layoutPreset: 'testimony',
    align: 'left',
    iconType: 'split',
    description: '인물 포트레이트(또는 이니셜 프레임)와 핵심 인용, 간증 서사를 품격 있게 구성',
    defaultSample: getSample(
      'testimony',
      `<!-- layout: testimony -->\n# 현장의 고백\n## 이름 · 직분 · 동역 기간\n\n> "작은 나눔이 공동체를 세우는 기쁨이 되었습니다."\n\n간증 본문을 입력하세요.`
    ),
  },
  {
    id: 'partnership',
    name: 'Mission Partnership',
    nameKo: '파송 · 동역 안내',
    badge: '동역안내',
    category: 'mission',
    layoutPreset: 'partnership',
    align: 'left',
    iconType: 'two-column',
    description: '기도·후원·연락 안내를 2~3열 에디토리얼 컬럼으로 정돈하는 마무리 슬라이드',
    defaultSample: getSample(
      'partnership',
      `<!-- layout: partnership -->\n# 감사와 동역 안내\n## 함께해 주신 모든 동역자분들께 감사드립니다\n\n### 기도 동역\n- 월간 기도편지 신청\n\n### 후원 참여\n- 정기 후원 안내\n\n### 연락 · 소식\n- 이메일 및 웹사이트`
    ),
  },
];

function serializeMarkdownTable(table: SlideTableData): string {
  if (!table || !table.headers || table.headers.length === 0) return '';
  const headerLine = `| ${table.headers.join(' | ')} |`;
  const sepLine = `| ${table.headers.map(() => '---').join(' | ')} |`;
  const rowLines = (table.rows || []).map(
    (row) => `| ${table.headers.map((_, idx) => row[idx] ?? '').join(' | ')} |`
  );
  return [headerLine, sepLine, ...rowLines].join('\n');
}

function isStandaloneImageToken(line: string): boolean {
  return /^!\[[^\]]*\]\s*\([^)]+\)$/.test(line.trim());
}

/**
 * 기존 슬라이드의 모든 데이터(제목, 부제, 본문, 목록, 표, 이미지, 발표자 노트, 캔버스 객체 등)를
 * 손실 없이 목표 레이아웃 마크다운 형식으로 재구성합니다.
 */
export function reformatSlideMarkdown(
  slide: SlideData | undefined,
  layoutId: string,
  rawMarkdownBlock?: string
): string {
  const canonicalId = resolveCanonicalLayoutId(layoutId);
  const layoutDef =
    PREDEFINED_SLIDE_LAYOUTS.find((l) => l.id === canonicalId) ||
    PREDEFINED_SLIDE_LAYOUTS[0];

  if (!slide && (!rawMarkdownBlock || !rawMarkdownBlock.trim())) {
    return layoutDef.defaultSample.trim();
  }

  const title = (slide?.title || '제목 없는 슬라이드').trim();
  let subtitle = (slide?.subtitle || '').trim();
  const category = slide?.category;
  const items = slide?.items
    ? slide.items.filter((it) => !isStandaloneImageToken(it))
    : [];
  const content = slide?.content ? [...slide.content] : [];
  const images = slide?.images ? [...slide.images] : [];
  const table = slide?.table;
  const speakerNotes = slide?.speakerNotes;

  const existingQuotes: string[] = [];
  const regularParagraphs: string[] = [];
  const subheadings: { title: string; lines: string[] }[] = [];
  let currentSubheading: { title: string; lines: string[] } | null = null;

  for (const line of content) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (isStandaloneImageToken(trimmed)) continue;

    if (trimmed.startsWith('> ')) {
      existingQuotes.push(trimmed.replace(/^>\s*/, ''));
    } else if (trimmed.startsWith('### ')) {
      if (currentSubheading) subheadings.push(currentSubheading);
      currentSubheading = { title: trimmed.replace(/^###\s+/, ''), lines: [] };
    } else {
      if (currentSubheading) {
        currentSubheading.lines.push(trimmed);
      } else {
        regularParagraphs.push(trimmed);
      }
    }
  }
  if (currentSubheading) subheadings.push(currentSubheading);

  if (!subtitle && regularParagraphs.length > 0 && layoutDef.id === 'cover') {
    subtitle = regularParagraphs.shift()!;
  }

  // 스타일 주석 메타데이터 재조립 (불필요한 과거 type/chartType 제거, 배경/패턴/서체/카테고리/아이콘/정렬/표정렬 보존)
  const isDiagramType =
    layoutDef.id === 'process' ||
    layoutDef.id === 'timeline' ||
    layoutDef.id === 'matrix';
  const commentParts: string[] = [
    isDiagramType ? `type: ${layoutDef.id}` : `layout: ${layoutDef.layoutPreset}`,
  ];

  const resolvedAlign =
    slide?.align && slide.align !== 'left'
      ? slide.align
      : layoutDef.id === 'cover' && !slide?.align
      ? layoutDef.align
      : undefined;
  if (resolvedAlign && resolvedAlign !== 'left') {
    commentParts.push(`align: ${resolvedAlign}`);
  }
  if (slide?.fontSize && slide.fontSize !== 'normal') {
    commentParts.push(`size: ${slide.fontSize}`);
  }
  if (category) commentParts.push(`category: ${category}`);
  if (slide?.background) commentParts.push(`bg: ${slide.background}`);
  if (slide?.backgroundPattern) commentParts.push(`pattern: ${slide.backgroundPattern}`);
  if (typeof slide?.backgroundOpacity === 'number' && slide.backgroundOpacity !== 70) {
    commentParts.push(`bg-opacity: ${slide.backgroundOpacity}`);
  }
  if (slide?.backgroundLegibilityGuard === false) {
    commentParts.push(`bg-guard: off`);
  }
  if (slide?.fontFamily) commentParts.push(`font: ${slide.fontFamily}`);
  if (slide?.icon) commentParts.push(`icon: ${slide.icon}`);
  if (slide?.tableSortable) commentParts.push(`sortable: true`);

  const sections: string[] = [`<!-- ${commentParts.join(', ')} -->`];

  sections.push(`# ${title}`);
  if (subtitle) {
    sections.push(`## ${subtitle}`);
  }

  const appendSubheadingsAndItems = (includeHeadingForItems?: string) => {
    if (subheadings.length > 0) {
      subheadings.forEach((sub) => {
        sections.push(`\n### ${sub.title}`);
        if (sub.lines.length > 0) {
          sections.push(sub.lines.map((l) => (l.startsWith('-') ? l : `- ${l}`)).join('\n'));
        }
      });
    }
    if (items.length > 0) {
      if (includeHeadingForItems && subheadings.length === 0) {
        sections.push(`\n### ${includeHeadingForItems}`);
      }
      sections.push(items.map((it) => `- ${it}`).join('\n'));
    }
  };

  const appendImages = (max?: number) => {
    const list = typeof max === 'number' ? images.slice(0, max) : images;
    if (list.length > 0) {
      sections.push(
        `\n${list.map((img) => `![${img.alt || title}](${img.url})`).join('\n')}`
      );
    }
  };

  const appendTable = () => {
    if (table) {
      const mdTable = serializeMarkdownTable(table);
      if (mdTable) sections.push(`\n${mdTable}`);
    }
  };

  switch (layoutDef.id) {
    case 'cover': {
      appendImages();
      if (existingQuotes.length > 0) {
        sections.push(`\n> "${existingQuotes[0]}"`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendTable();
      break;
    }

    case 'split': {
      appendImages();
      if (existingQuotes.length > 0) {
        sections.push(`\n> "${existingQuotes[0]}"`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendTable();
      break;
    }

    case 'visual-split': {
      appendImages();
      if (existingQuotes.length > 0) {
        sections.push(`\n> "${existingQuotes[0]}"`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendTable();
      break;
    }

    case 'quote': {
      let quoteText = '';
      let author = '';
      const consumedItemIndices = new Set<number>();
      const consumedParaIndices = new Set<number>();

      if (existingQuotes.length > 0) {
        quoteText = existingQuotes[0];
        if (items.length > 0) {
          author = items[0];
          consumedItemIndices.add(0);
        }
      } else if (regularParagraphs.length > 0) {
        quoteText = regularParagraphs[0];
        consumedParaIndices.add(0);
      } else if (items.length > 0) {
        quoteText = items[0];
        consumedItemIndices.add(0);
      } else {
        quoteText = subtitle || title;
      }

      const dashMatch = quoteText.match(/^(.*?)\s*[—\-]\s*(.*?)$/);
      if (dashMatch && !author) {
        quoteText = dashMatch[1].trim();
        author = dashMatch[2].trim();
      } else if (!author) {
        author = category ? `${category}` : '핵심 선언';
      }

      quoteText = quoteText.replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim();
      sections.push(`\n> "${quoteText}"\n— ${author}`);

      const remainingItems = items.filter((_, idx) => !consumedItemIndices.has(idx));
      if (remainingItems.length > 0) {
        sections.push(`\n${remainingItems.map((it) => `- ${it}`).join('\n')}`);
      }
      const remainingParas = regularParagraphs.filter((_, idx) => !consumedParaIndices.has(idx));
      if (remainingParas.length > 0) {
        sections.push(`\n${remainingParas.join('\n\n')}`);
      }
      subheadings.forEach((sub) => {
        sections.push(`\n### ${sub.title}`);
        if (sub.lines.length > 0) {
          sections.push(sub.lines.join('\n'));
        }
      });
      appendImages();
      appendTable();
      break;
    }

    case 'two-column': {
      if (subheadings.length >= 2) {
        subheadings.forEach((sub) => {
          sections.push(`\n### ${sub.title}`);
          if (sub.lines.length > 0) {
            sections.push(sub.lines.map((l) => (l.startsWith('-') ? l : `- ${l}`)).join('\n'));
          }
        });
        if (items.length > 0) {
          sections.push(items.map((it) => `- ${it}`).join('\n'));
        }
      } else {
        const combined = [
          ...subheadings.flatMap((s) => [`${s.title}`, ...s.lines]),
          ...items,
          ...regularParagraphs.map((p) => (p.startsWith('-') ? p.slice(1).trim() : p)),
        ].filter(Boolean);

        if (combined.length === 0) {
          sections.push(
            `\n### 01. 현황 및 과제\n- 핵심 분석 항목 1\n\n### 02. 실행 및 전략\n- 추진 전략 항목 1`
          );
        } else if (combined.length === 1) {
          sections.push(
            `\n### 01. 핵심 요약\n- ${combined[0]}\n\n### 02. 세부 실행\n- 확장 전략 및 후속 과제`
          );
        } else {
          const half = Math.ceil(combined.length / 2);
          const col1 = combined.slice(0, half);
          const col2 = combined.slice(half);
          sections.push(`\n### 01. 현황 및 분석\n${col1.map((c) => `- ${c}`).join('\n')}`);
          sections.push(`\n### 02. 전략 및 실행\n${col2.map((c) => `- ${c}`).join('\n')}`);
        }
      }
      appendImages();
      appendTable();
      break;
    }

    case 'lookbook':
    case 'list': {
      const entries = [
        ...subheadings.map((s) =>
          s.lines.length > 0 ? `${s.title} : ${s.lines.join(' ')}` : s.title
        ),
        ...items,
      ];
      if (entries.length > 0) {
        sections.push(`\n${entries.map((it) => `- ${it}`).join('\n')}`);
        if (regularParagraphs.length > 0) {
          sections.push(`\n${regularParagraphs.join('\n\n')}`);
        }
      } else if (regularParagraphs.length > 0) {
        if (layoutDef.id === 'lookbook') {
          sections.push(
            `\n${regularParagraphs.map((p, idx) => `- POINT 0${idx + 1} : ${p}`).join('\n')}`
          );
        } else {
          sections.push(`\n${regularParagraphs.map((p) => `- ${p}`).join('\n')}`);
        }
      }
      appendImages();
      appendTable();
      break;
    }

    case 'stats': {
      const entries = [
        ...items,
        ...subheadings.map((s) =>
          s.lines.length > 0 ? `${s.title} : ${s.lines.join(' ')}` : s.title
        ),
        ...regularParagraphs,
      ].filter(Boolean);

      if (entries.length > 0) {
        const formatted = entries.map((entry, idx) => {
          if (entry.includes(':')) return `- ${entry}`;
          const numMatch = entry.match(
            /(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|개처|개교|가정|배|ms|fps|KB|MB)\b)/i
          );
          if (numMatch) {
            const num = numMatch[1];
            const rest = entry.replace(num, '').trim().replace(/^[:\-\s]+/, '');
            return `- ${num} : ${rest || '핵심 성과'}`;
          }
          return `- 0${idx + 1} : ${entry}`;
        });
        sections.push(`\n${formatted.join('\n')}`);
      } else {
        sections.push(`\n- 01 : 핵심 지표 입력`);
      }
      appendImages();
      appendTable();
      break;
    }

    case 'process':
    case 'timeline':
    case 'matrix': {
      const entries = [
        ...items,
        ...subheadings.map((s) =>
          s.lines.length > 0 ? `${s.title} : ${s.lines.join(' ')}` : s.title
        ),
        ...regularParagraphs,
      ].filter(Boolean);
      if (entries.length > 0) {
        sections.push(`\n${entries.map((it) => `- ${it}`).join('\n')}`);
      }
      appendImages();
      appendTable();
      break;
    }

    case 'content-focus': {
      appendImages();
      if (existingQuotes.length > 0) {
        sections.push(`\n> "${existingQuotes[0]}"`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendTable();
      break;
    }

    case 'gallery': {
      appendImages();
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendTable();
      break;
    }

    case 'terminal': {
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n')}`);
      }
      appendSubheadingsAndItems();
      appendImages();
      appendTable();
      break;
    }

    case 'scripture': {
      if (existingQuotes.length > 0) {
        sections.push(`\n> ${existingQuotes[0]}`);
      } else if (regularParagraphs.length > 0) {
        sections.push(`\n> "${regularParagraphs.shift()!.replace(/^["'“”]+|["'“”]+$/g, '')}"`);
      } else if (items.length > 0) {
        sections.push(`\n> "${items[0]}"`);
      }
      if (subtitle && existingQuotes.length === 0) {
        sections.push(`— ${subtitle}`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendImages();
      appendTable();
      break;
    }

    case 'prayer':
    case 'field-report':
    case 'stewardship':
    case 'testimony':
    case 'partnership': {
      appendImages();
      if (existingQuotes.length > 0) {
        sections.push(`\n> ${existingQuotes[0]}`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendTable();
      break;
    }

    default: {
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      appendSubheadingsAndItems();
      appendImages();
      appendTable();
      break;
    }
  }

  if (speakerNotes) {
    sections.push(`\n<!-- notes: ${speakerNotes} -->`);
  }

  const preservedDirectives: string[] = [];
  if (rawMarkdownBlock) {
    for (const m of rawMarkdownBlock.matchAll(
      /<!--\s*(?:canvas-objects|object-layouts)\s*:[\s\S]*?-->/gi
    )) {
      preservedDirectives.push(m[0].trim());
    }
  } else {
    if (slide?.canvasObjects && slide.canvasObjects.length > 0) {
      preservedDirectives.push(
        `<!-- canvas-objects: ${JSON.stringify(slide.canvasObjects)} -->`
      );
    }
    if (slide?.objectLayouts && Object.keys(slide.objectLayouts).length > 0) {
      preservedDirectives.push(
        `<!-- object-layouts: ${JSON.stringify(slide.objectLayouts)} -->`
      );
    }
  }
  if (preservedDirectives.length > 0) {
    sections.push(`\n${preservedDirectives.join('\n')}`);
  }

  return sections.join('\n');
}
