import { SlideData, SlideType } from '../types';
import { resolveCanonicalLayoutId } from '../data/slideLayouts';
import { findSlideRangeInMarkdown } from './slideUtils';

export interface SlideContentMetrics {
  pureTextLength: number;
  paragraphCount: number;
  itemCount: number;
  imageCount: number;
  hasQuote: boolean;
  hasStats: boolean;
  hasMultipleSections: boolean;
  hasTable: boolean;
}

export interface SlideContentAnalysis {
  slideId: number;
  slideTitle: string;
  recommendedLayout: SlideType | string;
  recommendedLayoutName: string;
  isTextHeavy: boolean;
  isImageCentric: boolean;
  confidence: 'high' | 'medium' | 'neutral';
  reason: string;
  metrics: SlideContentMetrics;
  currentLayout: string;
  isCurrentLayoutMatching: boolean;
  shouldRecommendSwitch: boolean;
}

/**
 * 슬라이드 텍스트에서 마크다운 이미지 태그 및 공백을 정제하고 순수 텍스트 길이를 계산합니다.
 */
export function extractSlideMetrics(slide: SlideData): SlideContentMetrics {
  const imageRegex = /!\[(.*?)\]\s*\((.*?)\)/g;

  // 1. 이미지 수량 계산 (slide.images 객체 및 인라인 마크다운 이미지 포함)
  let inlineImageCount = 0;
  for (const c of slide.content) {
    const matches = c.match(imageRegex);
    if (matches) inlineImageCount += matches.length;
  }
  for (const it of slide.items) {
    const matches = it.match(imageRegex);
    if (matches) inlineImageCount += matches.length;
  }
  const imageCount = Math.max((slide.images || []).length, inlineImageCount);

  // 2. 순수 본문 문단 추출 (이미지 태그, 주석 제외)
  const nonImageParagraphs = slide.content.filter(line => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (/^!\[(.*?)\]\s*\((.*?)\)$/.test(trimmed)) return false;
    if (trimmed.startsWith('<!--')) return false;
    return true;
  });

  const paragraphCount = nonImageParagraphs.length;
  const itemCount = slide.items.filter(it => !/^!\[(.*?)\]\s*\((.*?)\)$/.test(it.trim())).length;
  const hasMultipleSections = nonImageParagraphs.filter(l => l.trim().startsWith('### ')).length >= 2;
  const hasTable = Boolean(slide.table && slide.table.headers.length > 0);

  // 3. 순수 텍스트 합산 (제목, 부제, 본문, 아이템)
  const cleanTitle = (slide.title || '').replace(imageRegex, '').trim();
  const cleanSubtitle = (slide.subtitle || '').replace(imageRegex, '').trim();
  const cleanParagraphs = nonImageParagraphs.map(p => p.replace(imageRegex, '').replace(/^###?\s+/, '').replace(/^>\s*/, '').trim());
  const cleanItems = slide.items.map(it => it.replace(imageRegex, '').trim()).filter(Boolean);

  const fullText = [cleanTitle, cleanSubtitle, ...cleanParagraphs, ...cleanItems].join(' ').trim();
  const pureTextLength = fullText.length;

  // 4. 인용구 및 수치/통계 여부 감지
  const hasQuote = slide.content.some(c => c.trim().startsWith('> '));
  const hasStats = /\b\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|배|ms|fps|KB|MB)\b/i.test(fullText);

  return {
    pureTextLength,
    paragraphCount,
    itemCount,
    imageCount,
    hasQuote,
    hasStats,
    hasMultipleSections,
    hasTable
  };
}

/**
 * 슬라이드 컨텐츠를 실시간 정밀 분석하여 최적의 레이아웃을 추천합니다.
 */
export function analyzeSlideContent(
  slide: SlideData,
  slideIndex: number = 0,
  _totalSlides: number = 1
): SlideContentAnalysis {
  const metrics = extractSlideMetrics(slide);
  const currentLayout = resolveCanonicalLayoutId(slide.layoutPreset || slide.type || 'text');

  // 1. 이미지 + 텍스트 균형 분할 vs 순수 갤러리 판별
  const isVisualSplitCandidate =
    metrics.imageCount === 1 &&
    (metrics.itemCount >= 1 || metrics.pureTextLength >= 60 || metrics.hasTable);

  const isImageCentric =
    metrics.imageCount >= 2 ||
    (metrics.imageCount === 1 && !isVisualSplitCandidate);

  // 2. 텍스트 집중 판별
  const isTextHeavy =
    metrics.imageCount === 0 &&
    !metrics.hasMultipleSections &&
    (metrics.pureTextLength >= 150 || metrics.paragraphCount >= 3 || (metrics.paragraphCount >= 2 && metrics.pureTextLength >= 100));

  let recommendedLayout: SlideType | string = currentLayout;
  let recommendedLayoutName = '기본 레이아웃';
  let reason = '표준 구성';
  let confidence: 'high' | 'medium' | 'neutral' = 'neutral';

  if (slideIndex === 0 && (slide.type === 'cover' || currentLayout === 'cover')) {
    recommendedLayout = 'cover';
    recommendedLayoutName = '표지';
    reason = '도입부 표지';
    confidence = 'high';
  } else if (isVisualSplitCandidate) {
    recommendedLayout = 'visual-split';
    recommendedLayoutName = '이미지 분할';
    reason = '이미지 1장·본문 조합';
    confidence = 'high';
  } else if (isImageCentric) {
    recommendedLayout = 'gallery';
    recommendedLayoutName = '갤러리';
    reason = metrics.imageCount >= 2
      ? `이미지 ${metrics.imageCount}장 감지`
      : '시각 자료 중심';
    confidence = 'high';
  } else if (isTextHeavy) {
    recommendedLayout = 'content-focus';
    recommendedLayoutName = '본문 집중';
    reason = `본문 ${metrics.pureTextLength}자 감지`;
    confidence = 'high';
  } else if (metrics.hasMultipleSections && (metrics.itemCount >= 2 || metrics.paragraphCount >= 4)) {
    recommendedLayout = 'two-column';
    recommendedLayoutName = '2단 분할';
    reason = '2개 이상 섹션 감지';
    confidence = 'medium';
  } else if (metrics.hasQuote) {
    recommendedLayout = 'quote';
    recommendedLayoutName = '인용구';
    reason = '인용 블록 감지';
    confidence = 'medium';
  } else if (metrics.hasStats) {
    recommendedLayout = 'stats';
    recommendedLayoutName = '핵심 지표';
    reason = '수치 지표 감지';
    confidence = 'medium';
  } else if (metrics.itemCount >= 3) {
    recommendedLayout = 'list';
    recommendedLayoutName = '목록';
    reason = `목록 ${metrics.itemCount}개 감지`;
    confidence = 'medium';
  }

  const missionLayoutSet = new Set([
    'scripture',
    'prayer',
    'field-report',
    'stewardship',
    'testimony',
    'partnership',
  ]);
  if (missionLayoutSet.has(currentLayout)) {
    recommendedLayout = currentLayout;
    recommendedLayoutName =
      currentLayout === 'scripture' ? '말씀 · 본문 강해'
      : currentLayout === 'prayer' ? '중보기도 제목'
      : currentLayout === 'field-report' ? '현장 사역 보고'
      : currentLayout === 'stewardship' ? '재정 · 후원 보고'
      : currentLayout === 'testimony' ? '사역 간증'
      : '파송 · 동역 안내';
    reason = '선교·사역 전용 레이아웃 유지';
    confidence = 'high';
  }

  const isCurrentLayoutMatching = currentLayout === recommendedLayout;

  const shouldRecommendSwitch =
    !isCurrentLayoutMatching &&
    (confidence === 'high' || (confidence === 'medium' && (currentLayout === 'text' || currentLayout === 'split')));

  return {
    slideId: slide.id,
    slideTitle: slide.title || `슬라이드 ${slideIndex + 1}`,
    recommendedLayout,
    recommendedLayoutName,
    isTextHeavy,
    isImageCentric,
    confidence,
    reason,
    metrics,
    currentLayout,
    isCurrentLayoutMatching,
    shouldRecommendSwitch
  };
}

/**
 * 단일 마크다운 슬라이드 블록에 새로운 레이아웃 주석을 부여하거나 교체합니다.
 */
export function applyLayoutToMarkdownBlock(block: string, layoutId: string): string {
  const trimmed = block.trim();
  if (!trimmed) {
    return `<!-- layout: ${layoutId} -->\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2`;
  }

  const allComments = Array.from(block.matchAll(/<!--\s*([\s\S]*?)\s*-->/g));
  const styleComment = allComments.find(
    (m) => !/^\s*(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(m[1])
  );

  const isDiagramType = layoutId === 'process' || layoutId === 'timeline' || layoutId === 'matrix';
  const directiveKey = isDiagramType ? 'type' : 'layout';
  const stripSet = new Set(['layout', 'layout-preset', 'preset', 'type', 'style', 'chart', 'charttype', 'chart-type']);

  if (styleComment) {
    const fullComment = styleComment[0];
    const parts = styleComment[1]
      .split(/[,;]/)
      .map((p) => p.trim())
      .filter(Boolean)
      .filter((p) => {
        const idx = p.indexOf(':');
        if (idx === -1) return false;
        const key = p.slice(0, idx).trim().toLowerCase();
        return !stripSet.has(key);
      });

    const updatedBody = [`${directiveKey}: ${layoutId}`, ...parts].join(', ');
    return block.replace(fullComment, `<!-- ${updatedBody} -->`);
  }

  return `<!-- ${directiveKey}: ${layoutId} -->\n` + block.trimStart();
}

/**
 * 전체 슬라이드 덱을 분석하여 최적화가 필요한 슬라이드의 레이아웃 디렉티브를 안전하게 일괄 최적화합니다.
 */
export function autoOptimizeAllSlides(
  slides: SlideData[],
  markdown: string
): { updatedMarkdown: string; optimizedCount: number; details: string[] } {
  let updatedMarkdown = markdown;
  let optimizedCount = 0;
  const details: string[] = [];

  for (let idx = 0; idx < slides.length; idx++) {
    const slide = slides[idx];
    if (!slide) continue;

    // 표지 슬라이드는 첫 번째일 경우 건너뜀
    if (idx === 0 && (slide.type === 'cover' || slide.layoutPreset === 'cover')) {
      continue;
    }

    const analysis = analyzeSlideContent(slide, idx, slides.length);
    if (analysis.shouldRecommendSwitch) {
      const targetLayout = analysis.recommendedLayout as string;
      const range = findSlideRangeInMarkdown(updatedMarkdown, idx);
      const rawBlock = updatedMarkdown.slice(range.start, range.end);
      if (!rawBlock.trim()) continue;

      const updatedBlock = applyLayoutToMarkdownBlock(rawBlock, targetLayout);
      updatedMarkdown =
        updatedMarkdown.slice(0, range.start) + updatedBlock + updatedMarkdown.slice(range.end);

      optimizedCount++;
      details.push(
        `#${idx + 1} "${slide.title || '슬라이드'}" ➔ ${analysis.recommendedLayoutName} (${analysis.reason})`
      );
    }
  }

  return {
    updatedMarkdown,
    optimizedCount,
    details
  };
}
