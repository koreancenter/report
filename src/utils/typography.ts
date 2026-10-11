import { loadCuratedFontSet } from './fontUtils';

export type CuratedFontSetId = 
  | 'classic-serif' 
  | 'delicate-batang' 
  | 'precision-sans' 
  | 'bold-editorial';

export interface CuratedFontSet {
  id: CuratedFontSetId;
  name: string;
  shortName: string;
  englishPair: string;
  description: string;
  badge: string;
  previewSpecimen: string;
  englishSpecimen: string;
  fontFamily: string;
  headingFont: string;
  bodyFont: string;
}

export const CURATED_FONT_SETS: Record<CuratedFontSetId, CuratedFontSet> = {
  'classic-serif': {
    id: 'classic-serif',
    name: '클래식 세리프 (Classic Serif)',
    shortName: '클래식 세리프',
    englishPair: 'Noto Serif KR + Cormorant Garamond',
    description: '단아한 한지 서재 톤에 최적화된 품격 있는 클래식 명조 서체',
    badge: 'SERIF',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'In the beginning was the Word',
    fontFamily: '"Cormorant Garamond", "Noto Serif KR", Georgia, serif',
    headingFont: '"Cormorant Garamond", "Noto Serif KR", serif',
    bodyFont: '"Noto Serif KR", Georgia, serif'
  },
  'delicate-batang': {
    id: 'delicate-batang',
    name: '문학적 묵상 (Delicate Batang)',
    shortName: '고운바탕 (Batang)',
    englishPair: 'Gowun Batang + Baskerville',
    description: '서정적 묵상과 차분한 에세이 톤에 어울리는 유려한 바탕 서체',
    badge: 'BATANG',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Grace and Peace in Quiet Solitude',
    fontFamily: '"Baskerville", "Gowun Batang", Georgia, serif',
    headingFont: '"Baskerville", "Gowun Batang", serif',
    bodyFont: '"Gowun Batang", Georgia, serif'
  },
  'precision-sans': {
    id: 'precision-sans',
    name: '차분한 모노크롬 (Precision Sans)',
    shortName: '모노크롬 (Sans)',
    englishPair: 'Pretendard + Inter',
    description: '절제된 흑백 모노크롬 미학과 선명한 가독성의 모던 산세리프',
    badge: 'SANS',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Precision Minimalism & Clarity',
    fontFamily: '"Pretendard", "Inter", -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif',
    headingFont: '"Inter", "Pretendard", sans-serif',
    bodyFont: '"Pretendard", "Inter", sans-serif'
  },
  'bold-editorial': {
    id: 'bold-editorial',
    name: '현대적 컨템포러리 (Bold Editorial)',
    shortName: '컨템포러리 (Editorial)',
    englishPair: 'Song Myung + Didot',
    description: '단호한 선언과 건축적 긴장감을 전달하는 볼드 에디토리얼 서체',
    badge: 'EDITORIAL',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Contemporary Architectural Spirit',
    fontFamily: '"Didot", "Song Myung", "Playfair Display", serif',
    headingFont: '"Didot", "Song Myung", "Playfair Display", serif',
    bodyFont: '"Song Myung", serif'
  }
};

export const DEFAULT_FONT_SET_ID: CuratedFontSetId = 'classic-serif';

export function getCuratedFontSet(id?: string): CuratedFontSet {
  if (id && id in CURATED_FONT_SETS) {
    return CURATED_FONT_SETS[id as CuratedFontSetId];
  }
  return CURATED_FONT_SETS[DEFAULT_FONT_SET_ID];
}

/**
 * 활성 서체 세트의 CSS 변수들을 HTML 문서 루트에 즉각 동기화하고 필요 시 웹폰트를 지연 로드합니다.
 */
export function applyCuratedTypography(fontSetId: CuratedFontSetId) {
  const set = getCuratedFontSet(fontSetId);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--slide-font-family', set.fontFamily);
    document.documentElement.style.setProperty('--slide-heading-font', set.headingFont);
    document.documentElement.style.setProperty('--slide-body-font', set.bodyFont);
    loadCuratedFontSet(fontSetId);
  }
}
