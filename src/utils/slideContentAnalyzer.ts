import { SlideData, SlideType } from '../types';

export interface SlideContentMetrics {
  pureTextLength: number;
  paragraphCount: number;
  itemCount: number;
  imageCount: number;
  hasQuote: boolean;
  hasStats: boolean;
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
  const imageRegex = /!\[(.*?)\]\((.*?)\)/g;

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

  // 2. 순수 본문 문단 추출 (이미지 태그, 헤딩 제외)
  const nonImageParagraphs = slide.content.filter(line => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('![')) return false;
    if (trimmed.startsWith('<!--')) return false;
    return true;
  });

  const paragraphCount = nonImageParagraphs.length;
  const itemCount = slide.items.length;

  // 3. 순수 텍스트 합산 (제목, 부제, 본문, 아이템)
  const cleanTitle = (slide.title || '').replace(imageRegex, '').trim();
  const cleanSubtitle = (slide.subtitle || '').replace(imageRegex, '').trim();
  const cleanParagraphs = nonImageParagraphs.map(p => p.replace(imageRegex, '').replace(/^###?\s+/, '').replace(/^>\s*/, '').trim());
  const cleanItems = slide.items.map(it => it.replace(imageRegex, '').trim());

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
    hasStats
  };
}

/**
 * 슬라이드 컨텐츠를 실시간 정밀 분석하여 최적의 레이아웃을 추천합니다.
 * - 텍스트 양이 많을 경우: '본문 집중 (content-focus)'
 * - 이미지 위주일 경우: '이미지 갤러리 (gallery)'
 */
export function analyzeSlideContent(
  slide: SlideData,
  slideIndex: number = 0,
  totalSlides: number = 1
): SlideContentAnalysis {
  const metrics = extractSlideMetrics(slide);
  const currentLayout = slide.layoutPreset || slide.type || 'text';

  // 1. 이미지 중심 판별:
  // - 이미지가 2개 이상이거나,
  // - 이미지가 1개이면서 텍스트 분량이 짧은(120자 미만) 시각 자료 중심인 경우
  const isImageCentric = 
    metrics.imageCount >= 2 || 
    (metrics.imageCount === 1 && metrics.pureTextLength < 120 && metrics.paragraphCount <= 1);

  // 2. 텍스트 집중 판별:
  // - 이미지가 없거나 1개 이하이고
  // - 텍스트 길이가 140자 이상이거나, 본문 문단이 3개 이상이거나,
  // - 2개 이상의 장문 문단(100자 이상)으로 구성된 경우
  const isTextHeavy = 
    metrics.imageCount <= 1 && 
    (metrics.pureTextLength >= 140 || metrics.paragraphCount >= 3 || (metrics.paragraphCount >= 2 && metrics.pureTextLength >= 90));

  let recommendedLayout: SlideType | string = currentLayout;
  let recommendedLayoutName = '기본 레이아웃';
  let reason = '표준 텍스트 레이아웃';
  let confidence: 'high' | 'medium' | 'neutral' = 'neutral';

  // 첫 번째 슬라이드이고 표지인 경우 표지 유지
  if (slideIndex === 0 && (slide.type === 'cover' || currentLayout === 'cover')) {
    recommendedLayout = 'cover';
    recommendedLayoutName = '타이틀 커버';
    reason = '프레젠테이션 도입부 표지 슬라이드';
    confidence = 'high';
  } else if (isImageCentric) {
    recommendedLayout = 'gallery';
    recommendedLayoutName = '이미지 갤러리';
    reason = metrics.imageCount >= 2 
      ? `멀티 이미지(${metrics.imageCount}장) 반응형 갤러리 최적화` 
      : '시각 자료 중심 단일/갤러리 레이아웃';
    confidence = 'high';
  } else if (isTextHeavy) {
    recommendedLayout = 'content-focus';
    recommendedLayoutName = '본문 집중';
    reason = `긴 호흡의 본문(${metrics.pureTextLength}자 / ${metrics.paragraphCount}문단) 에디토리얼 가독성 최적화`;
    confidence = 'high';
  } else if (metrics.hasQuote) {
    recommendedLayout = 'quote';
    recommendedLayoutName = '인용문 강조';
    reason = '선언문 및 인용 블록 감지';
    confidence = 'medium';
  } else if (metrics.hasStats) {
    recommendedLayout = 'stats';
    recommendedLayoutName = '핵심 지표 카드';
    reason = '핵심 통계 및 수치 지표 감지';
    confidence = 'medium';
  } else if (metrics.itemCount >= 3) {
    recommendedLayout = 'list';
    recommendedLayoutName = '넘버드 리스트';
    reason = `체계적인 목록형 항목(${metrics.itemCount}개) 감지`;
    confidence = 'medium';
  }

  const isCurrentLayoutMatching = 
    currentLayout === recommendedLayout ||
    (recommendedLayout === 'content-focus' && (currentLayout === 'content-focus' || currentLayout === 'text-focus')) ||
    (recommendedLayout === 'gallery' && currentLayout === 'gallery');

  const shouldRecommendSwitch = 
    !isCurrentLayoutMatching && 
    confidence === 'high' && 
    (isTextHeavy || isImageCentric);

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

  const layoutCommentRegex = /<!--\s*([\s\S]*?)\s*-->/;
  const match = block.match(layoutCommentRegex);

  if (match) {
    const fullComment = match[0];
    const commentBody = match[1];
    const isNotesOnly = /^(?:notes?|대본|스크립트|메모)\s*:/i.test(commentBody.trim());

    if (!isNotesOnly) {
      if (/layout\s*:\s*[^,>]+/i.test(commentBody)) {
        const updatedBody = commentBody.replace(/layout\s*:\s*[^,>]+/i, `layout: ${layoutId}`);
        return block.replace(fullComment, `<!-- ${updatedBody.trim()} -->`);
      } else if (/type\s*:\s*[^,>]+/i.test(commentBody)) {
        const updatedBody = commentBody.replace(/type\s*:\s*[^,>]+/i, `layout: ${layoutId}`);
        return block.replace(fullComment, `<!-- ${updatedBody.trim()} -->`);
      } else {
        const updatedBody = `layout: ${layoutId}, ${commentBody.trim()}`;
        return block.replace(fullComment, `<!-- ${updatedBody} -->`);
      }
    } else {
      return `<!-- layout: ${layoutId} -->\n` + block.trimStart();
    }
  } else {
    return `<!-- layout: ${layoutId} -->\n` + block.trimStart();
  }
}

/**
 * 전체 슬라이드 덱을 분석하여 텍스트가 많은 슬라이드는 '본문 집중',
 * 이미지가 많은 슬라이드는 '이미지 갤러리'로 일괄 자동 최적화합니다.
 */
export function autoOptimizeAllSlides(
  slides: SlideData[],
  markdown: string
): { updatedMarkdown: string; optimizedCount: number; details: string[] } {
  const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
  let optimizedCount = 0;
  const details: string[] = [];

  const updatedBlocks = blocks.map((rawBlock, idx) => {
    const slide = slides[idx];
    if (!slide) return rawBlock;

    const analysis = analyzeSlideContent(slide, idx, slides.length);

    // 표지 슬라이드는 첫 번째일 경우 건너뜀
    if (idx === 0 && (slide.type === 'cover' || slide.layoutPreset === 'cover')) {
      return rawBlock;
    }

    if (analysis.shouldRecommendSwitch) {
      const targetLayout = analysis.recommendedLayout as string;
      const updated = applyLayoutToMarkdownBlock(rawBlock, targetLayout);
      optimizedCount++;
      details.push(
        `#${idx + 1} "${slide.title || '슬라이드'}" ➔ ${analysis.recommendedLayoutName} (${analysis.reason})`
      );
      return updated;
    }

    return rawBlock;
  });

  return {
    updatedMarkdown: updatedBlocks.join('\n\n---\n\n'),
    optimizedCount,
    details
  };
}
