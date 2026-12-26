import { SlideData } from '../types';
import { extractSlideMetrics } from './slideContentAnalyzer';
import { MissionSecurityConfig, applyMissionSecurityToText } from './missionSecurity';
import { resolveCanonicalLayoutId } from '../data/slideLayouts';

export type MobileCardRatio = '4:5' | '9:16';
export type MobileReaderMode = 'swipe' | 'scroll';
export type MobileBrevityLevel = 'concise' | 'moderate' | 'long';

export interface MobileRatioDimensions {
  ratio: MobileCardRatio;
  width: number;
  height: number;
  label: string;
  useCase: string;
  pdfWidthMm: number;
  pdfHeightMm: number;
}

export const MOBILE_RATIO_SPECS: Record<MobileCardRatio, MobileRatioDimensions> = {
  '4:5': {
    ratio: '4:5',
    width: 1080,
    height: 1350,
    label: '4:5 카드뉴스',
    useCase: '카카오톡 대화방 · 카페 최적',
    pdfWidthMm: 148,
    pdfHeightMm: 185,
  },
  '9:16': {
    ratio: '9:16',
    width: 1080,
    height: 1920,
    label: '9:16 세로 전체',
    useCase: '모바일 전체화면 · 스토리 최적',
    pdfWidthMm: 148,
    pdfHeightMm: 263,
  },
};

export interface PublicOgMetadata {
  title: string;
  description: string;
  siteName?: string;
}

export interface MobileCardAnalysis {
  slideIndex: number;
  slideId: number;
  title: string;
  canonicalLayout: string;
  layoutLabel: string;
  reflowDescription: string;
  charCount: number;
  imageCount: number;
  brevityLevel: MobileBrevityLevel;
  brevityLabel: string;
  brevityHint: string;
  priorityScore: number;
  selectionReason: string;
  isRecommended: boolean;
}

export interface MobileDeckSummary {
  totalSlides: number;
  selectedCount: number;
  recommendedIndices: number[];
  totalSelectedChars: number;
  estimatedReadSeconds: number;
  deckLengthStatus: 'ideal' | 'moderate' | 'heavy';
  deckLengthLabel: string;
  deckLengthAdvice: string;
  cards: MobileCardAnalysis[];
}

export const MOBILE_RECOMMENDED_CARD_COUNT = 5;
export const MOBILE_CONCISE_CHAR_LIMIT = 140;
export const MOBILE_MODERATE_CHAR_LIMIT = 240;

const LAYOUT_DISPLAY_MAP: Record<string, { label: string; reflow: string; baseScore: number; reason: string }> = {
  cover: {
    label: '표지',
    reflow: '중앙 제목 + 하단 대표 사진',
    baseScore: 100,
    reason: '표지 카드',
  },
  scripture: {
    label: '말씀',
    reflow: '장절 + 중앙 인용구 + 묵상 요약',
    baseScore: 90,
    reason: '핵심 말씀',
  },
  prayer: {
    label: '기도 제목',
    reflow: '번호별 수직 기도 목록',
    baseScore: 94,
    reason: '중보기도 요청',
  },
  'field-report': {
    label: '현장 보고',
    reflow: '상단 사진 + 하단 사역 요약',
    baseScore: 86,
    reason: '현장 소식',
  },
  stats: {
    label: '핵심 지표',
    reflow: '대표 수치 강조 + 2열 지표',
    baseScore: 84,
    reason: '핵심 수치',
  },
  stewardship: {
    label: '재정 보고',
    reflow: '총액 강조 + 수직 집행 막대',
    baseScore: 82,
    reason: '재정 요약',
  },
  testimony: {
    label: '간증',
    reflow: '인물 프레임 + 한 줄 인용',
    baseScore: 80,
    reason: '사역 간증',
  },
  partnership: {
    label: '동역 안내',
    reflow: '항목별 수직 안내 블록',
    baseScore: 78,
    reason: '동역 · 참여',
  },
  quote: {
    label: '인용구',
    reflow: '중앙 강조 인용문',
    baseScore: 72,
    reason: '핵심 메시지',
  },
  'visual-split': {
    label: '이미지 분할',
    reflow: '상단 사진 + 하단 본문 적층',
    baseScore: 70,
    reason: '사진 · 요약',
  },
  split: {
    label: '분할',
    reflow: '상하 1단 수직 흐름',
    baseScore: 62,
    reason: '핵심 요약',
  },
  gallery: {
    label: '갤러리',
    reflow: '대표 1장 + 하단 2열 사진',
    baseScore: 68,
    reason: '현장 사진',
  },
  lookbook: {
    label: '화보',
    reflow: '대표 1장 + 캡션 수직 배치',
    baseScore: 64,
    reason: '시각 소식',
  },
  timeline: {
    label: '타임라인',
    reflow: '세로 시간순 흐름',
    baseScore: 60,
    reason: '주요 일정',
  },
  process: {
    label: '단계 흐름',
    reflow: '세로 단계별 카드',
    baseScore: 56,
    reason: '진행 단계',
  },
  matrix: {
    label: '매트릭스',
    reflow: '순차 번호 1~4 카드',
    baseScore: 52,
    reason: '핵심 정리',
  },
  chart: {
    label: '차트',
    reflow: '모바일 최적화 비율 그래프',
    baseScore: 66,
    reason: '데이터 요약',
  },
  'two-column': {
    label: '2단 비교',
    reflow: '상하 섹션 순차 적층',
    baseScore: 54,
    reason: '비교 요약',
  },
  list: {
    label: '목록',
    reflow: '번호형 1단 수직 목록',
    baseScore: 63,
    reason: '요점 정리',
  },
  'content-focus': {
    label: '본문 집중',
    reflow: '읽기 중심 1단 + 더 보기',
    baseScore: 46,
    reason: '상세 본문',
  },
  terminal: {
    label: '요약 박스',
    reflow: '고정폭 수직 정렬 블록',
    baseScore: 40,
    reason: '참고 정보',
  },
  text: {
    label: '텍스트',
    reflow: '여백 중심 1단 본문',
    baseScore: 50,
    reason: '일반 본문',
  },
};

export function stripMarkdownToPlainText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncateTextSmart(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, Math.max(10, maxLen - 1));
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace >= maxLen * 0.65 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[.,·\s]+$/, '')}…`;
}

export function analyzeMobileCards(
  slides: SlideData[],
  selectedIndices?: number[]
): MobileDeckSummary {
  const rawAnalyses: MobileCardAnalysis[] = slides.map((slide, idx) => {
    const metrics = extractSlideMetrics(slide);
    const canonical = resolveCanonicalLayoutId(slide.layoutPreset || slide.type || 'text');
    const info = LAYOUT_DISPLAY_MAP[canonical] || LAYOUT_DISPLAY_MAP.text;

    const charCount = metrics.pureTextLength;
    let brevityLevel: MobileBrevityLevel = 'concise';
    let brevityLabel = '간략·권장';
    let brevityHint = '카톡에서 한눈에 읽히는 길이';
    if (charCount > MOBILE_MODERATE_CHAR_LIMIT) {
      brevityLevel = 'long';
      brevityLabel = '축약 권장';
      brevityHint = '핵심만 남기거나 웹 더 보기 활용';
    } else if (charCount > MOBILE_CONCISE_CHAR_LIMIT) {
      brevityLevel = 'moderate';
      brevityLabel = '적정';
      brevityHint = '모바일 카드에 무난한 분량';
    }

    // Score boosts for visual clarity and brevity
    let score = info.baseScore;
    if (idx === 0) score += 20;
    if (metrics.imageCount > 0) score += 8;
    if (brevityLevel === 'concise') score += 7;
    if (brevityLevel === 'long') score -= 12;
    if (metrics.hasQuote && canonical !== 'scripture') score += 4;
    if (metrics.hasStats && canonical !== 'stats') score += 4;

    return {
      slideIndex: idx,
      slideId: slide.id,
      title: stripMarkdownToPlainText(slide.title) || `슬라이드 ${idx + 1}`,
      canonicalLayout: canonical,
      layoutLabel: info.label,
      reflowDescription: info.reflow,
      charCount,
      imageCount: metrics.imageCount,
      brevityLevel,
      brevityLabel,
      brevityHint,
      priorityScore: score,
      selectionReason: info.reason,
      isRecommended: false,
    };
  });

  // Pick top recommended indices while keeping natural deck order
  const targetCount = Math.min(rawAnalyses.length, MOBILE_RECOMMENDED_CARD_COUNT);
  const ranked = [...rawAnalyses].sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return a.slideIndex - b.slideIndex;
  });
  const recommendedSet = new Set<number>(ranked.slice(0, targetCount).map((c) => c.slideIndex));
  const recommendedIndices = Array.from(recommendedSet).sort((a, b) => a - b);

  const cards = rawAnalyses.map((card) => ({
    ...card,
    isRecommended: recommendedSet.has(card.slideIndex),
  }));

  const activeIndices =
    selectedIndices && selectedIndices.length > 0
      ? selectedIndices.filter((i) => i >= 0 && i < cards.length)
      : recommendedIndices;

  const totalSelectedChars = activeIndices.reduce((sum, idx) => sum + (cards[idx]?.charCount || 0), 0);
  // Average Korean mobile skimming speed ~ 380-420 chars/min + image pause
  const estimatedReadSeconds = Math.max(
    15,
    Math.round((totalSelectedChars / 420) * 60 + activeIndices.length * 4)
  );

  let deckLengthStatus: 'ideal' | 'moderate' | 'heavy' = 'ideal';
  let deckLengthLabel = '1분 브리핑 권장';
  let deckLengthAdvice = '카카오톡 단체방에서 끝까지 읽히기 좋은 간략한 구성입니다.';
  if (activeIndices.length > 7 || totalSelectedChars > 1300) {
    deckLengthStatus = 'heavy';
    deckLengthLabel = '다소 김 · 핵심 추림 권장';
    deckLengthAdvice = '장문 보고서는 열람률이 낮아집니다. 핵심 4~6장으로 줄여 자주 나누어 보세요.';
  } else if (activeIndices.length > 5 || totalSelectedChars > 850) {
    deckLengthStatus = 'moderate';
    deckLengthLabel = '적정 분량';
    deckLengthAdvice = '핵심 내용은 충분합니다. 더 자주 보내려면 3~5장 구성이 가장 좋습니다.';
  }

  return {
    totalSlides: slides.length,
    selectedCount: activeIndices.length,
    recommendedIndices,
    totalSelectedChars,
    estimatedReadSeconds,
    deckLengthStatus,
    deckLengthLabel,
    deckLengthAdvice,
    cards,
  };
}

export function buildDefaultPublicOg(
  slides: SlideData[],
  docTitle: string,
  securityConfig?: MissionSecurityConfig
): PublicOgMetadata {
  const first = slides[0];
  const rawTitle = stripMarkdownToPlainText(docTitle || first?.title || '현장 소식 브리핑');
  const firstSubtitle = stripMarkdownToPlainText(first?.subtitle || '');
  const firstContentLine = (first?.content || [])
    .map((line) => stripMarkdownToPlainText(line))
    .find((line) => line.length >= 6);
  const rawDesc =
    firstSubtitle ||
    firstContentLine ||
    (slides.length > 1
      ? `핵심 소식과 기도 제목을 ${Math.min(slides.length, MOBILE_RECOMMENDED_CARD_COUNT)}장의 모바일 카드로 정리했습니다.`
      : '모바일에서 1분 안에 읽는 간략 소식 카드입니다.');

  const applyMask = (text: string) =>
    securityConfig?.enabled ? applyMissionSecurityToText(text, securityConfig) : text;

  return {
    title: truncateTextSmart(applyMask(rawTitle), 44),
    description: truncateTextSmart(applyMask(rawDesc), 88),
    siteName: 'Report M',
  };
}

export function generateKakaoSummaryMessage(params: {
  slides: SlideData[];
  selectedIndices: number[];
  publicOg: PublicOgMetadata;
  shareUrl: string;
  isPinProtected: boolean;
  securityConfig?: MissionSecurityConfig;
}): string {
  const { slides, selectedIndices, publicOg, shareUrl, isPinProtected, securityConfig } = params;
  const mask = (text: string) =>
    securityConfig?.enabled ? applyMissionSecurityToText(text, securityConfig) : text;

  const pickedSlides = selectedIndices
    .map((i) => slides[i])
    .filter((s): s is SlideData => Boolean(s));

  const titleLine = publicOg.title.trim() || mask(stripMarkdownToPlainText(slides[0]?.title || '현장 소식'));
  const descLine = publicOg.description.trim();

  // Extract up to 3 concise highlights excluding pure cover if others exist
  const contentPool = pickedSlides.length > 1 ? pickedSlides.slice(1) : pickedSlides;
  const highlights: string[] = [];

  for (const slide of contentPool) {
    if (highlights.length >= 3) break;
    const canonical = resolveCanonicalLayoutId(slide.layoutPreset || slide.type || 'text');
    if (canonical === 'prayer') continue;
    const slideTitle = mask(stripMarkdownToPlainText(slide.title));
    if (!slideTitle || slideTitle === titleLine) continue;
    const firstItem = slide.items
      .map((it) => mask(stripMarkdownToPlainText(it)))
      .find((it) => it.length > 0 && it.length <= 54);
    const line = firstItem
      ? `${slideTitle} — ${truncateTextSmart(firstItem, 40)}`
      : truncateTextSmart(slideTitle, 52);
    if (!highlights.includes(line)) highlights.push(line);
  }

  // Extract prayer points separately if present (never leak private prayer items when PIN locked!)
  const prayerLines: string[] = [];
  if (!isPinProtected) {
    const prayerSlide = pickedSlides.find(
      (s) => resolveCanonicalLayoutId(s.layoutPreset || s.type || '') === 'prayer'
    );
    if (prayerSlide) {
      for (const item of prayerSlide.items.slice(0, 2)) {
        const clean = mask(stripMarkdownToPlainText(item));
        if (clean) prayerLines.push(truncateTextSmart(clean, 48));
      }
    }
  }

  const parts: string[] = [];
  parts.push(`[${titleLine}]`);
  if (descLine) {
    parts.push(descLine);
  }

  if (highlights.length > 0 && !isPinProtected) {
    parts.push('');
    parts.push('핵심 요약');
    highlights.forEach((h, i) => parts.push(`${i + 1}. ${h}`));
  }

  if (prayerLines.length > 0) {
    parts.push('');
    parts.push('함께 나누는 기도');
    prayerLines.forEach((p) => parts.push(`- ${p}`));
  }

  parts.push('');
  parts.push(`모바일 카드 보기 (${pickedSlides.length}장 · 약 1분)`);
  parts.push(shareUrl);

  if (isPinProtected) {
    parts.push('');
    parts.push('※ 본문은 보안을 위해 PIN으로 보호되어 있습니다. 별도로 전달받은 번호를 입력해 열람해 주세요.');
  }

  return parts.join('\n');
}

export function extractMobileCardImageUrl(slide: SlideData): string | null {
  if (slide.images && slide.images.length > 0 && slide.images[0].url) {
    return slide.images[0].url;
  }
  for (const line of [...slide.content, ...slide.items]) {
    const m = line.match(/!\[[^\]]*\]\s*\(([^)]+)\)/);
    if (m?.[1]) return m[1].trim();
  }
  return null;
}

export function isSafeLinkUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
