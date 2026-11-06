export interface GoogleFontOption {
  id: string;
  name: string;
  koreanName: string;
  category: 'sans-serif' | 'serif' | 'display';
  previewText: string;
  fontFamily: string;
  googleFontFamily?: string;
  cdnUrl?: string;
  weights: string[];
}

export const GOOGLE_FONTS: GoogleFontOption[] = [
  {
    id: 'noto-sans-kr',
    name: 'Noto Sans KR',
    koreanName: '본고딕 (Noto Sans)',
    category: 'sans-serif',
    previewText: '대한민국 슬라기서 표준 본고딕',
    fontFamily: '"Noto Sans KR", sans-serif',
    googleFontFamily: 'Noto+Sans+KR:wght@300;400;500;700;900',
    weights: ['300', '400', '500', '700', '900']
  },
  {
    id: 'pretendard',
    name: 'Pretendard',
    koreanName: '프리텐다드 (Pretendard)',
    category: 'sans-serif',
    previewText: '현대 비즈니스 제안서 최고 선호 폰트',
    fontFamily: '"Pretendard", -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif',
    cdnUrl: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css',
    weights: ['300', '400', '500', '600', '700', '800']
  },
  {
    id: 'nanum-gothic',
    name: 'Nanum Gothic',
    koreanName: '나눔고딕 (Nanum Gothic)',
    category: 'sans-serif',
    previewText: '신뢰감을 주는 반듯한 고딕 서체',
    fontFamily: '"Nanum Gothic", sans-serif',
    googleFontFamily: 'Nanum+Gothic:wght@400;700;800',
    weights: ['400', '700', '800']
  },
  {
    id: 'nanum-myeongjo',
    name: 'Nanum Myeongjo',
    koreanName: '나눔명조 (Nanum Myeongjo)',
    category: 'serif',
    previewText: '품격과 서정성을 겸비한 명조 서체',
    fontFamily: '"Nanum Myeongjo", serif',
    googleFontFamily: 'Nanum+Myeongjo:wght@400;700;800',
    weights: ['400', '700', '800']
  },
  {
    id: 'black-han-sans',
    name: 'Black Han Sans',
    koreanName: '검은고딕 (Black Han Sans)',
    category: 'display',
    previewText: '강력한 헤드라인과 표지용 볼드 폰트',
    fontFamily: '"Black Han Sans", sans-serif',
    googleFontFamily: 'Black+Han+Sans',
    weights: ['400']
  },
  {
    id: 'do-hyeon',
    name: 'Do Hyeon',
    koreanName: '도현체 (Do Hyeon)',
    category: 'display',
    previewText: '단단하고 곧은 직선형 기획서 타이틀',
    fontFamily: '"Do Hyeon", sans-serif',
    googleFontFamily: 'Do+Hyeon',
    weights: ['400']
  },
  {
    id: 'gowun-dodum',
    name: 'Gowun Dodum',
    koreanName: '고운돋움 (Gowun Dodum)',
    category: 'sans-serif',
    previewText: '단아하고 가독성이 뛰어난 돋움체',
    fontFamily: '"Gowun Dodum", sans-serif',
    googleFontFamily: 'Gowun+Dodum',
    weights: ['400']
  },
  {
    id: 'gowun-batang',
    name: 'Gowun Batang',
    koreanName: '고운바탕 (Gowun Batang)',
    category: 'serif',
    previewText: '정갈하고 부드러운 한국적 바탕체',
    fontFamily: '"Gowun Batang", serif',
    googleFontFamily: 'Gowun+Batang:wght@400;700',
    weights: ['400', '700']
  },
  {
    id: 'song-myung',
    name: 'Song Myung',
    koreanName: '송명체 (Song Myung)',
    category: 'serif',
    previewText: '전통과 격식을 담은 공문서·제안서체',
    fontFamily: '"Song Myung", serif',
    googleFontFamily: 'Song+Myung',
    weights: ['400']
  },
  {
    id: 'ibm-plex-sans-kr',
    name: 'IBM Plex Sans KR',
    koreanName: 'IBM 플렉스 산스 (IBM Plex KR)',
    category: 'sans-serif',
    previewText: '글로벌 엔터프라이즈 테크 기획서체',
    fontFamily: '"IBM Plex Sans KR", sans-serif',
    googleFontFamily: 'IBM+Plex+Sans+KR:wght@300;400;500;600;700',
    weights: ['300', '400', '500', '600', '700']
  },
  {
    id: 'jua',
    name: 'Jua',
    koreanName: '주아체 (Jua)',
    category: 'display',
    previewText: '친근하고 따뜻한 원형 발표 서체',
    fontFamily: '"Jua", sans-serif',
    googleFontFamily: 'Jua',
    weights: ['400']
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    koreanName: '해바라기 (Sunflower)',
    category: 'sans-serif',
    previewText: '감각적이고 세련된 비즈니스 폰트',
    fontFamily: '"Sunflower", sans-serif',
    googleFontFamily: 'Sunflower:wght@300;500;700',
    weights: ['300', '500', '700']
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    koreanName: '몬세라트 (Montserrat)',
    category: 'sans-serif',
    previewText: '글로벌 영문·숫자 수려한 프리미엄 서체',
    fontFamily: '"Montserrat", "Noto Sans KR", sans-serif',
    googleFontFamily: 'Montserrat:wght@400;600;700;800',
    weights: ['400', '600', '700', '800']
  },
  {
    id: 'poppins',
    name: 'Poppins',
    koreanName: '포핀스 (Poppins)',
    category: 'sans-serif',
    previewText: '기하학적 라운딩의 모던 글로벌 폰트',
    fontFamily: '"Poppins", "Noto Sans KR", sans-serif',
    googleFontFamily: 'Poppins:wght@400;600;700',
    weights: ['400', '600', '700']
  },
  {
    id: 'roboto',
    name: 'Roboto',
    koreanName: '로보토 (Roboto)',
    category: 'sans-serif',
    previewText: '구글 머티리얼 디자인 표준 서체',
    fontFamily: '"Roboto", "Noto Sans KR", sans-serif',
    googleFontFamily: 'Roboto:wght@400;500;700',
    weights: ['400', '500', '700']
  },
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    koreanName: '플레이페어 (Playfair Display)',
    category: 'serif',
    previewText: '럭셔리 헤리티지 감성의 고품격 세리프',
    fontFamily: '"Playfair Display", "Nanum Myeongjo", serif',
    googleFontFamily: 'Playfair+Display:wght@400;600;700;900',
    weights: ['400', '600', '700', '900']
  },
  {
    id: 'oswald',
    name: 'Oswald',
    koreanName: '오스왈드 (Oswald)',
    category: 'display',
    previewText: '압도적인 세로형 임팩트 디스플레이 서체',
    fontFamily: '"Oswald", "Black Han Sans", sans-serif',
    googleFontFamily: 'Oswald:wght@400;600;700',
    weights: ['400', '600', '700']
  },
  {
    id: 'quicksand',
    name: 'Quicksand',
    koreanName: '퀵샌드 (Quicksand)',
    category: 'sans-serif',
    previewText: '친근하고 따뜻한 지오메트릭 라운드 서체',
    fontFamily: '"Quicksand", "Jua", sans-serif',
    googleFontFamily: 'Quicksand:wght@500;600;700',
    weights: ['500', '600', '700']
  }
];

const loadedFonts = new Set<string>();

/**
 * 구글 폰트 또는 CDN 웹폰트를 문서 헤드에 동적으로 로드합니다.
 */
export function loadGoogleFont(fontNameOrId: string) {
  if (typeof document === 'undefined') return;

  const font = GOOGLE_FONTS.find(
    f => f.id === fontNameOrId || f.name.toLowerCase() === fontNameOrId.toLowerCase() || f.fontFamily.toLowerCase().includes(fontNameOrId.toLowerCase())
  );

  if (!font) return;

  if (loadedFonts.has(font.id)) return;
  loadedFonts.add(font.id);

  if (font.cdnUrl) {
    const existing = document.querySelector(`link[href="${font.cdnUrl}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = font.cdnUrl;
      document.head.appendChild(link);
    }
    return;
  }

  if (font.googleFontFamily) {
    const href = `https://fonts.googleapis.com/css2?family=${font.googleFontFamily}&display=swap`;
    const existing = document.querySelector(`link[href*="${font.googleFontFamily.split(':')[0]}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
  }
}

/**
 * 폰트 ID나 이름으로 해당 폰트의 fontFamily CSS 값을 구합니다.
 */
export function getFontFamilyValue(fontNameOrId?: string): string {
  if (!fontNameOrId) return '"Noto Sans KR", "Pretendard", sans-serif';
  const found = GOOGLE_FONTS.find(
    f => f.id === fontNameOrId || f.name.toLowerCase() === fontNameOrId.toLowerCase()
  );
  return found ? found.fontFamily : fontNameOrId;
}

/**
 * 큐레이션 서체 세트에 필요한 웹폰트를 필요 시점에 지연 로드합니다 (Lighthouse 최적화).
 */
export function loadCuratedFontSet(fontSetId: string) {
  if (typeof document === 'undefined') return;

  const fontFamilies: string[] = [];
  if (fontSetId === 'classic-serif') {
    fontFamilies.push('Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600');
    fontFamilies.push('Noto+Serif+KR:wght@400;600;700;900');
  } else if (fontSetId === 'delicate-batang') {
    fontFamilies.push('Gowun+Batang:wght@400;700');
    fontFamilies.push('Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600');
  } else if (fontSetId === 'bold-editorial') {
    fontFamilies.push('Song+Myung');
    fontFamilies.push('Playfair+Display:wght@400;600;700;900');
  } else if (fontSetId === 'precision-sans') {
    fontFamilies.push('Inter:wght@400;500;600;700');
  } else if (fontSetId === 'solid-dodum') {
    fontFamilies.push('Gowun+Dodum');
    fontFamilies.push('Plus+Jakarta+Sans:wght@400;600;700;800');
  } else if (fontSetId === 'graceful-myeongjo') {
    fontFamilies.push('Nanum+Myeongjo:wght@400;700;800');
    fontFamilies.push('Cinzel:wght@500;700;900');
  } else if (fontSetId === 'modern-grotesque') {
    fontFamilies.push('IBM+Plex+Sans+KR:wght@300;400;500;600;700');
    fontFamilies.push('IBM+Plex+Sans:wght@400;600;700');
  } else if (fontSetId === 'pure-gothic') {
    fontFamilies.push('Nanum+Gothic:wght@400;700;800');
    fontFamilies.push('Montserrat:wght@400;600;700;800');
  } else if (fontSetId === 'headline-black') {
    fontFamilies.push('Black+Han+Sans');
    fontFamilies.push('Oswald:wght@400;600;700');
  } else if (fontSetId === 'warm-humanist') {
    fontFamilies.push('Jua');
    fontFamilies.push('Quicksand:wght@500;600;700');
    fontFamilies.push('Gowun+Dodum');
  } else if (fontSetId === 'modernist') {
    fontFamilies.push('Plus+Jakarta+Sans:wght@400;600;700;800');
    fontFamilies.push('Inter:wght@400;500;600;700');
  } else if (fontSetId === 'editorial-minimal') {
    fontFamilies.push('Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600');
    fontFamilies.push('Inter:wght@400;500;600;700');
    fontFamilies.push('Noto+Serif+KR:wght@400;600;700');
  } else if (fontSetId === 'classic-gothic') {
    fontFamilies.push('Nanum+Gothic:wght@400;700;800');
    fontFamilies.push('Oswald:wght@400;600;700');
  }

  const needsPretendard = [
    'precision-sans',
    'modernist',
    'editorial-minimal',
    'headline-black',
    'warm-humanist'
  ].includes(fontSetId);

  if (needsPretendard) {
    const pretendardCdn = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css';
    if (!document.querySelector(`link[href="${pretendardCdn}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = pretendardCdn;
      document.head.appendChild(link);
    }
  }

  fontFamilies.forEach(family => {
    const key = family.split(':')[0];
    if (loadedFonts.has(key)) return;
    loadedFonts.add(key);

    const href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
    const existing = document.querySelector(`link[href*="${key}"]`);
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
  });
}
