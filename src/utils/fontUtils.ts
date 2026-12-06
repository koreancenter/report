export interface GoogleFontOption {
  id: string;
  name: string;
  koreanName: string;
  category: 'sans-serif' | 'serif' | 'display';
  previewText: string;
  fontFamily: string;
  weights: string[];
}

const SYSTEM_SANS = 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Roboto';
const SYSTEM_SERIF = 'ui-serif, Georgia, "AppleMyungjo", "Batang"';

export const GOOGLE_FONTS: GoogleFontOption[] = [
  {
    id: 'noto-sans-kr',
    name: 'Noto Sans KR',
    koreanName: '본고딕 (Noto Sans)',
    category: 'sans-serif',
    previewText: '대한민국 슬라이드 표준 본고딕',
    fontFamily: `${SYSTEM_SANS}, "Noto Sans KR", sans-serif`,
    weights: ['300', '400', '500', '700', '900']
  },
  {
    id: 'pretendard',
    name: 'Pretendard',
    koreanName: '프리텐다드 (Pretendard)',
    category: 'sans-serif',
    previewText: '현대 비즈니스 제안서 최고 선호 폰트',
    fontFamily: `${SYSTEM_SANS}, "Pretendard", sans-serif`,
    weights: ['300', '400', '500', '600', '700', '800']
  },
  {
    id: 'nanum-gothic',
    name: 'Nanum Gothic',
    koreanName: '나눔고딕 (Nanum Gothic)',
    category: 'sans-serif',
    previewText: '신뢰감을 주는 반듯한 고딕 서체',
    fontFamily: `${SYSTEM_SANS}, "Nanum Gothic", sans-serif`,
    weights: ['400', '700', '800']
  },
  {
    id: 'nanum-myeongjo',
    name: 'Nanum Myeongjo',
    koreanName: '나눔명조 (Nanum Myeongjo)',
    category: 'serif',
    previewText: '품격과 서정성을 겸비한 명조 서체',
    fontFamily: `${SYSTEM_SERIF}, "Nanum Myeongjo", serif`,
    weights: ['400', '700', '800']
  },
  {
    id: 'black-han-sans',
    name: 'Black Han Sans',
    koreanName: '검은고딕 (Black Han Sans)',
    category: 'display',
    previewText: '강력한 헤드라인과 표지용 볼드 폰트',
    fontFamily: `${SYSTEM_SANS}, "Black Han Sans", sans-serif`,
    weights: ['400']
  },
  {
    id: 'do-hyeon',
    name: 'Do Hyeon',
    koreanName: '도현체 (Do Hyeon)',
    category: 'display',
    previewText: '단단하고 곧은 직선형 기획서 타이틀',
    fontFamily: `${SYSTEM_SANS}, "Do Hyeon", sans-serif`,
    weights: ['400']
  },
  {
    id: 'gowun-dodum',
    name: 'Gowun Dodum',
    koreanName: '고운돋움 (Gowun Dodum)',
    category: 'sans-serif',
    previewText: '단아하고 가독성이 뛰어난 돋움체',
    fontFamily: `${SYSTEM_SANS}, "Gowun Dodum", sans-serif`,
    weights: ['400']
  },
  {
    id: 'gowun-batang',
    name: 'Gowun Batang',
    koreanName: '고운바탕 (Gowun Batang)',
    category: 'serif',
    previewText: '정갈하고 부드러운 한국적 바탕체',
    fontFamily: `${SYSTEM_SERIF}, "Gowun Batang", serif`,
    weights: ['400', '700']
  },
  {
    id: 'song-myung',
    name: 'Song Myung',
    koreanName: '송명체 (Song Myung)',
    category: 'serif',
    previewText: '전통과 격식을 담은 공문서·제안서체',
    fontFamily: `${SYSTEM_SERIF}, "Song Myung", serif`,
    weights: ['400']
  },
  {
    id: 'ibm-plex-sans-kr',
    name: 'IBM Plex Sans KR',
    koreanName: 'IBM 플렉스 산스 (IBM Plex KR)',
    category: 'sans-serif',
    previewText: '글로벌 엔터프라이즈 테크 기획서체',
    fontFamily: `${SYSTEM_SANS}, "IBM Plex Sans KR", sans-serif`,
    weights: ['300', '400', '500', '600', '700']
  },
  {
    id: 'jua',
    name: 'Jua',
    koreanName: '주아체 (Jua)',
    category: 'display',
    previewText: '친근하고 따뜻한 원형 발표 서체',
    fontFamily: `${SYSTEM_SANS}, "Jua", sans-serif`,
    weights: ['400']
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    koreanName: '해바라기 (Sunflower)',
    category: 'sans-serif',
    previewText: '감각적이고 세련된 비즈니스 폰트',
    fontFamily: `${SYSTEM_SANS}, "Sunflower", sans-serif`,
    weights: ['300', '500', '700']
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    koreanName: '몬세라트 (Montserrat)',
    category: 'sans-serif',
    previewText: '글로벌 영문·숫자 수려한 프리미엄 서체',
    fontFamily: `${SYSTEM_SANS}, "Montserrat", "Noto Sans KR", sans-serif`,
    weights: ['400', '600', '700', '800']
  },
  {
    id: 'poppins',
    name: 'Poppins',
    koreanName: '포핀스 (Poppins)',
    category: 'sans-serif',
    previewText: '기하학적 라운딩의 모던 글로벌 폰트',
    fontFamily: `${SYSTEM_SANS}, "Poppins", "Noto Sans KR", sans-serif`,
    weights: ['400', '600', '700']
  },
  {
    id: 'roboto',
    name: 'Roboto',
    koreanName: '로보토 (Roboto)',
    category: 'sans-serif',
    previewText: '구글 머티리얼 디자인 표준 서체',
    fontFamily: `${SYSTEM_SANS}, "Roboto", "Noto Sans KR", sans-serif`,
    weights: ['400', '500', '700']
  },
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    koreanName: '플레이페어 (Playfair Display)',
    category: 'serif',
    previewText: '럭셔리 헤리티지 감성의 고품격 세리프',
    fontFamily: `${SYSTEM_SERIF}, "Playfair Display", "Nanum Myeongjo", serif`,
    weights: ['400', '600', '700', '900']
  },
  {
    id: 'oswald',
    name: 'Oswald',
    koreanName: '오스왈드 (Oswald)',
    category: 'display',
    previewText: '압도적인 세로형 임팩트 디스플레이 서체',
    fontFamily: `${SYSTEM_SANS}, "Oswald", "Black Han Sans", sans-serif`,
    weights: ['400', '600', '700']
  },
  {
    id: 'quicksand',
    name: 'Quicksand',
    koreanName: '퀵샌드 (Quicksand)',
    category: 'sans-serif',
    previewText: '친근하고 따뜻한 지오메트릭 라운드 서체',
    fontFamily: `${SYSTEM_SANS}, "Quicksand", "Jua", sans-serif`,
    weights: ['500', '600', '700']
  }
];

const loadedFonts = new Set<string>();

const LOCAL_FONT_LOADERS: Record<string, () => Promise<unknown>> = {
  'noto-sans-kr': () => Promise.all([
    import('@fontsource/noto-sans-kr/400.css'),
    import('@fontsource/noto-sans-kr/500.css'),
    import('@fontsource/noto-sans-kr/600.css'),
    import('@fontsource/noto-sans-kr/700.css'),
    import('@fontsource/noto-sans-kr/800.css'),
    import('@fontsource/noto-sans-kr/900.css'),
  ]),
  'pretendard': () => import('pretendard/dist/web/static/pretendard-subset.css'),
  'nanum-gothic': () => Promise.all([
    import('@fontsource/nanum-gothic/400.css'),
    import('@fontsource/nanum-gothic/700.css'),
    import('@fontsource/nanum-gothic/800.css'),
  ]),
  'nanum-myeongjo': () => Promise.all([
    import('@fontsource/nanum-myeongjo/400.css'),
    import('@fontsource/nanum-myeongjo/700.css'),
    import('@fontsource/nanum-myeongjo/800.css'),
  ]),
  'black-han-sans': () => import('@fontsource/black-han-sans/400.css'),
  'do-hyeon': () => import('@fontsource/do-hyeon/400.css'),
  'gowun-dodum': () => import('@fontsource/gowun-dodum/400.css'),
  'gowun-batang': () => Promise.all([
    import('@fontsource/gowun-batang/400.css'),
    import('@fontsource/gowun-batang/700.css'),
  ]),
  'song-myung': () => import('@fontsource/song-myung/400.css'),
  'ibm-plex-sans-kr': () => Promise.all([
    import('@fontsource/ibm-plex-sans-kr/400.css'),
    import('@fontsource/ibm-plex-sans-kr/500.css'),
    import('@fontsource/ibm-plex-sans-kr/600.css'),
    import('@fontsource/ibm-plex-sans-kr/700.css'),
  ]),
  'ibm-plex-sans': () => Promise.all([
    import('@fontsource/ibm-plex-sans/400.css'),
    import('@fontsource/ibm-plex-sans/600.css'),
    import('@fontsource/ibm-plex-sans/700.css'),
  ]),
  'jua': () => import('@fontsource/jua/400.css'),
  'sunflower': () => Promise.all([
    import('@fontsource/sunflower/300.css'),
    import('@fontsource/sunflower/500.css'),
    import('@fontsource/sunflower/700.css'),
  ]),
  'montserrat': () => Promise.all([
    import('@fontsource/montserrat/400.css'),
    import('@fontsource/montserrat/600.css'),
    import('@fontsource/montserrat/700.css'),
    import('@fontsource/montserrat/800.css'),
  ]),
  'poppins': () => Promise.all([
    import('@fontsource/poppins/400.css'),
    import('@fontsource/poppins/600.css'),
    import('@fontsource/poppins/700.css'),
  ]),
  'roboto': () => Promise.all([
    import('@fontsource/roboto/400.css'),
    import('@fontsource/roboto/500.css'),
    import('@fontsource/roboto/700.css'),
  ]),
  'playfair-display': () => Promise.all([
    import('@fontsource/playfair-display/400.css'),
    import('@fontsource/playfair-display/600.css'),
    import('@fontsource/playfair-display/700.css'),
    import('@fontsource/playfair-display/900.css'),
  ]),
  'oswald': () => Promise.all([
    import('@fontsource/oswald/400.css'),
    import('@fontsource/oswald/600.css'),
    import('@fontsource/oswald/700.css'),
  ]),
  'quicksand': () => Promise.all([
    import('@fontsource/quicksand/500.css'),
    import('@fontsource/quicksand/600.css'),
    import('@fontsource/quicksand/700.css'),
  ]),
  'cinzel': () => Promise.all([
    import('@fontsource/cinzel/500.css'),
    import('@fontsource/cinzel/700.css'),
    import('@fontsource/cinzel/900.css'),
  ]),
  'cormorant-garamond': () => Promise.all([
    import('@fontsource/cormorant-garamond/400.css'),
    import('@fontsource/cormorant-garamond/600.css'),
    import('@fontsource/cormorant-garamond/700.css'),
    import('@fontsource/cormorant-garamond/400-italic.css'),
  ]),
  'noto-serif-kr': () => Promise.all([
    import('@fontsource/noto-serif-kr/400.css'),
    import('@fontsource/noto-serif-kr/600.css'),
    import('@fontsource/noto-serif-kr/700.css'),
  ]),
  'inter': () => Promise.all([
    import('@fontsource/inter/400.css'),
    import('@fontsource/inter/500.css'),
    import('@fontsource/inter/600.css'),
    import('@fontsource/inter/700.css'),
  ]),
  'plus-jakarta-sans': () => Promise.all([
    import('@fontsource/plus-jakarta-sans/400.css'),
    import('@fontsource/plus-jakarta-sans/600.css'),
    import('@fontsource/plus-jakarta-sans/700.css'),
    import('@fontsource/plus-jakarta-sans/800.css'),
  ]),
};

function loadLocalFontId(fontId: string) {
  if (typeof document === 'undefined' || loadedFonts.has(fontId)) return;
  const loader = LOCAL_FONT_LOADERS[fontId];
  if (!loader) return;
  loadedFonts.add(fontId);
  void loader();
}

/**
 * 로컬 번들 폰트를 문서에 온디맨드 로드합니다 (외부 CDN 네트워크 요청 없음).
 */
export function loadGoogleFont(fontNameOrId: string) {
  if (typeof document === 'undefined') return;

  const font = GOOGLE_FONTS.find(
    f => f.id === fontNameOrId || f.name.toLowerCase() === fontNameOrId.toLowerCase() || f.fontFamily.toLowerCase().includes(fontNameOrId.toLowerCase())
  );

  if (!font) return;
  loadLocalFontId(font.id);
}

/**
 * 폰트 ID나 이름으로 해당 폰트의 fontFamily CSS 값을 구합니다 (시스템 폰트 최우선 적용).
 */
export function getFontFamilyValue(fontNameOrId?: string): string {
  if (!fontNameOrId) {
    return `${SYSTEM_SANS}, "Pretendard", "Noto Sans KR", sans-serif`;
  }
  const found = GOOGLE_FONTS.find(
    f => f.id === fontNameOrId || f.name.toLowerCase() === fontNameOrId.toLowerCase()
  );
  return found ? found.fontFamily : fontNameOrId;
}

/**
 * 큐레이션 서체 세트에 필요한 로컬 Self-Hosted 웹폰트를 온디맨드 로드합니다 (100% 오프라인 동작).
 */
export function loadCuratedFontSet(fontSetId: string) {
  if (typeof document === 'undefined') return;

  const fontIds: string[] = [];
  if (fontSetId === 'classic-serif') {
    fontIds.push('cormorant-garamond', 'noto-serif-kr');
  } else if (fontSetId === 'delicate-batang') {
    fontIds.push('gowun-batang', 'cormorant-garamond');
  } else if (fontSetId === 'bold-editorial') {
    fontIds.push('song-myung', 'playfair-display');
  } else if (fontSetId === 'precision-sans') {
    fontIds.push('pretendard', 'inter');
  } else if (fontSetId === 'solid-dodum') {
    fontIds.push('gowun-dodum', 'plus-jakarta-sans');
  } else if (fontSetId === 'graceful-myeongjo') {
    fontIds.push('nanum-myeongjo', 'cinzel');
  } else if (fontSetId === 'modern-grotesque') {
    fontIds.push('ibm-plex-sans-kr', 'ibm-plex-sans');
  } else if (fontSetId === 'pure-gothic') {
    fontIds.push('nanum-gothic', 'montserrat');
  } else if (fontSetId === 'headline-black') {
    fontIds.push('black-han-sans', 'oswald', 'pretendard');
  } else if (fontSetId === 'warm-humanist') {
    fontIds.push('jua', 'quicksand', 'gowun-dodum', 'pretendard');
  } else if (fontSetId === 'modernist') {
    fontIds.push('pretendard', 'plus-jakarta-sans', 'inter');
  } else if (fontSetId === 'editorial-minimal') {
    fontIds.push('pretendard', 'plus-jakarta-sans', 'ibm-plex-sans-kr', 'noto-sans-kr');
  } else if (fontSetId === 'classic-gothic') {
    fontIds.push('nanum-gothic', 'oswald', 'noto-sans-kr');
  }

  fontIds.forEach(loadLocalFontId);
}
