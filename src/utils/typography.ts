import { loadCuratedFontSet } from './fontUtils';
import { CuratedFontSetId } from '../types';

export type { CuratedFontSetId };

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

const SYS_SANS = '"Pretendard", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", ui-sans-serif, system-ui';
const SYS_SERIF = '"Cormorant Garamond", "Noto Serif KR", ui-serif, Georgia, "AppleMyungjo", "Batang"';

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
    fontFamily: `"Noto Serif KR", "Cormorant Garamond", ${SYS_SERIF}, serif`,
    headingFont: `"Noto Serif KR", "Cormorant Garamond", ${SYS_SERIF}, serif`,
    bodyFont: `"Noto Serif KR", ${SYS_SERIF}, serif`
  },
  'delicate-batang': {
    id: 'delicate-batang',
    name: '문학적 묵상 (Delicate Batang)',
    shortName: '고운바탕 (Batang)',
    englishPair: 'Gowun Batang + Cormorant',
    description: '서정적 묵상과 차분한 에세이 톤에 어울리는 유려한 바탕 서체',
    badge: 'BATANG',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Grace and Peace in Quiet Solitude',
    fontFamily: `"Gowun Batang", "Cormorant Garamond", ${SYS_SERIF}, serif`,
    headingFont: `"Gowun Batang", "Cormorant Garamond", ${SYS_SERIF}, serif`,
    bodyFont: `"Gowun Batang", ${SYS_SERIF}, serif`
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
    fontFamily: `"Pretendard", "Inter", ${SYS_SANS}, sans-serif`,
    headingFont: `"Pretendard", "Inter", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Pretendard", "Inter", ${SYS_SANS}, sans-serif`
  },
  'bold-editorial': {
    id: 'bold-editorial',
    name: '현대적 컨템포러리 (Bold Editorial)',
    shortName: '컨템포러리 (Editorial)',
    englishPair: 'Song Myung + Playfair Display',
    description: '단호한 선언과 건축적 긴장감을 전달하는 볼드 에디토리얼 서체',
    badge: 'EDITORIAL',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Contemporary Architectural Spirit',
    fontFamily: `"Song Myung", "Playfair Display", ${SYS_SERIF}, serif`,
    headingFont: `"Song Myung", "Playfair Display", ${SYS_SERIF}, serif`,
    bodyFont: `"Song Myung", ${SYS_SERIF}, serif`
  },
  'solid-dodum': {
    id: 'solid-dodum',
    name: '단단한 고딕 (Solid Dodum)',
    shortName: '고운돋움 (Dodum)',
    englishPair: 'Gowun Dodum + Plus Jakarta Sans',
    description: '정갈하고 반듯한 조형미로 신뢰감과 명료함을 전달하는 현대적 돋움 서체',
    badge: 'DODUM',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Architectural Balance & Clarity',
    fontFamily: `"Gowun Dodum", "Plus Jakarta Sans", ${SYS_SANS}, sans-serif`,
    headingFont: `"Gowun Dodum", "Plus Jakarta Sans", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Gowun Dodum", "Plus Jakarta Sans", ${SYS_SANS}, sans-serif`
  },
  'graceful-myeongjo': {
    id: 'graceful-myeongjo',
    name: '단아한 명조 (Graceful Myeongjo)',
    shortName: '나눔명조 (Myeongjo)',
    englishPair: 'Nanum Myeongjo + Cinzel',
    description: '고전 비문과 거룩한 성전의 장중함을 담아낸 정통 클래식 명조 서체',
    badge: 'MYEONGJO',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Sacred Heritage & Timeless Grace',
    fontFamily: `"Nanum Myeongjo", "Cinzel", ${SYS_SERIF}, serif`,
    headingFont: `"Nanum Myeongjo", "Cinzel", ${SYS_SERIF}, serif`,
    bodyFont: `"Nanum Myeongjo", ${SYS_SERIF}, serif`
  },
  'modern-grotesque': {
    id: 'modern-grotesque',
    name: '기술 지성 (Modern Grotesque)',
    shortName: 'IBM 플렉스 (Tech)',
    englishPair: 'IBM Plex Sans KR + IBM Plex Sans',
    description: '글로벌 엔터프라이즈와 선교 전략 지표 보고에 최적화된 테크니컬 산스 서체',
    badge: 'GROTESQUE',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Global Strategy & Quantitative Rigor',
    fontFamily: `"IBM Plex Sans KR", "IBM Plex Sans", ${SYS_SANS}, sans-serif`,
    headingFont: `"IBM Plex Sans KR", "IBM Plex Sans", ${SYS_SANS}, sans-serif`,
    bodyFont: `"IBM Plex Sans KR", "IBM Plex Sans", ${SYS_SANS}, sans-serif`
  },
  'pure-gothic': {
    id: 'pure-gothic',
    name: '신뢰의 고딕 (Pure Gothic)',
    shortName: '나눔고딕 (Gothic)',
    englishPair: 'Nanum Gothic + Montserrat',
    description: '신뢰감을 주는 반듯하고 정직한 정통 나눔고딕과 볼드 모던 몬세라트 서체',
    badge: 'GOTHIC',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Enduring Truth & Solid Conviction',
    fontFamily: `"Nanum Gothic", "Montserrat", ${SYS_SANS}, sans-serif`,
    headingFont: `"Nanum Gothic", "Montserrat", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Nanum Gothic", ${SYS_SANS}, sans-serif`
  },
  'headline-black': {
    id: 'headline-black',
    name: '임팩트 헤드라인 (Headline Impact)',
    shortName: '검은고딕 (Impact)',
    englishPair: 'Black Han Sans + Oswald',
    description: '시선을 사로잡는 굵고 선명한 타이틀 표지와 강렬한 비전 선포용 볼드 서체',
    badge: 'IMPACT',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Bold Vision & Decisive Action',
    fontFamily: `"Black Han Sans", "Oswald", ${SYS_SANS}, sans-serif`,
    headingFont: `"Black Han Sans", "Oswald", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Pretendard", "Noto Sans KR", ${SYS_SANS}, sans-serif`
  },
  'warm-humanist': {
    id: 'warm-humanist',
    name: '따뜻한 동행 (Warm Humanist)',
    shortName: '주아체 (Warm)',
    englishPair: 'Jua + Quicksand',
    description: '다음세대 및 선교지 공동체의 온기와 친근한 환대를 전하는 둥근 서체',
    badge: 'HUMANIST',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Warm Fellowship & Living Hope',
    fontFamily: `"Jua", "Quicksand", "Gowun Dodum", ${SYS_SANS}, sans-serif`,
    headingFont: `"Jua", "Quicksand", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Gowun Dodum", "Pretendard", ${SYS_SANS}, sans-serif`
  },
  'modernist': {
    id: 'modernist',
    name: '모더니스트 (Modernist)',
    shortName: '모더니스트 (Modernist)',
    englishPair: 'Plus Jakarta Sans + Pretendard',
    description: '모던하고 진취적인 조형미와 뛰어난 가독성을 겸비한 현대적 산세리프',
    badge: 'MODERNIST',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Modern Geometry & Clean Balance',
    fontFamily: `"Pretendard", "Plus Jakarta Sans", "Inter", ${SYS_SANS}, sans-serif`,
    headingFont: `"Pretendard", "Plus Jakarta Sans", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Pretendard", "Inter", ${SYS_SANS}, sans-serif`
  },
  'editorial-minimal': {
    id: 'editorial-minimal',
    name: '에디토리얼 매거진 (Editorial Minimal)',
    shortName: '에디토리얼 매거진',
    englishPair: 'Plus Jakarta Sans + Pretendard',
    description: '정제된 웨이트 대비와 여유로운 행간이 돋보이는 미니멀리스트 매거진 산세리프',
    badge: 'EDITORIAL',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Minimalist Editorial & Refined Form',
    fontFamily: `"Pretendard", "Plus Jakarta Sans", "IBM Plex Sans KR", ${SYS_SANS}, sans-serif`,
    headingFont: `"Plus Jakarta Sans", "Pretendard", "IBM Plex Sans KR", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Pretendard", "Plus Jakarta Sans", "Noto Sans KR", ${SYS_SANS}, sans-serif`
  },
  'classic-gothic': {
    id: 'classic-gothic',
    name: '클래식 고딕 (Classic Gothic)',
    shortName: '클래식 고딕',
    englishPair: 'Nanum Gothic + Oswald',
    description: '균형 잡힌 자형과 단정한 직선미로 신뢰와 깊이를 전하는 정통 클래식 고딕',
    badge: 'GOTHIC',
    previewSpecimen: '태초에 말씀이 계시니라',
    englishSpecimen: 'Classic Structure & Enduring Reliability',
    fontFamily: `"Nanum Gothic", "Oswald", "Noto Sans KR", ${SYS_SANS}, sans-serif`,
    headingFont: `"Nanum Gothic", "Oswald", ${SYS_SANS}, sans-serif`,
    bodyFont: `"Nanum Gothic", "Noto Sans KR", ${SYS_SANS}, sans-serif`
  }
};

export const DEFAULT_FONT_SET_ID: CuratedFontSetId = 'editorial-minimal';

export function getCuratedFontSet(id?: string): CuratedFontSet {
  if (id && id in CURATED_FONT_SETS) {
    return CURATED_FONT_SETS[id as CuratedFontSetId];
  }
  // 대소문자나 공백/하이픈 차이도 유연하게 해석
  if (id) {
    const normalized = id.toLowerCase().replace(/\s+/g, '-');
    if (normalized in CURATED_FONT_SETS) {
      return CURATED_FONT_SETS[normalized as CuratedFontSetId];
    }
    const found = Object.values(CURATED_FONT_SETS).find(
      s => s.name.toLowerCase().includes(id.toLowerCase()) || 
           s.shortName.toLowerCase().includes(id.toLowerCase())
    );
    if (found) return found;
  }
  return CURATED_FONT_SETS[DEFAULT_FONT_SET_ID];
}

/**
 * 활성 서체 세트의 CSS 변수들을 HTML 문서 루트에 즉각 동기화하고 필요 시 웹폰트를 지연 로드합니다.
 */
export function applyCuratedTypography(fontSetId: CuratedFontSetId | string) {
  const set = getCuratedFontSet(fontSetId);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--slide-font-family', set.fontFamily);
    document.documentElement.style.setProperty('--slide-heading-font', set.headingFont);
    document.documentElement.style.setProperty('--slide-body-font', set.bodyFont);
    loadCuratedFontSet(set.id);
  }
}
