import { ThemeId, SlideTheme } from '../types';

export interface ComplementaryAccent {
  id: string;
  name: string;
  harmonyType: string; // e.g., 'Primary', 'Analogous', 'Warm Complement', 'Cool Accent', 'High Contrast'
  hex: string;
  description: string;
}

export const THEME_COMPLEMENTARY_PALETTES: Record<ThemeId, ComplementaryAccent[]> = {
  'sejong-editorial': [
    {
      id: 'sejong-vermilion',
      name: '세종 버밀리언 (기본)',
      harmonyType: 'Primary Cultural',
      hex: '#B81D24',
      description: '세종문화회관 포스터와 프로그램북의 절제된 시그니처 주홍빛 포인트'
    },
    {
      id: 'sumi-charcoal',
      name: '수미 차콜',
      harmonyType: 'Pure Monochrome',
      hex: '#111111',
      description: '색채를 극도로 절제한 순수 타이포그래피 중심 무채색 포인트'
    },
    {
      id: 'heritage-bronze',
      name: '헤리티지 브론즈',
      harmonyType: 'Warm Cultural',
      hex: '#8C6239',
      description: '고전 음악당과 전시 도록의 품격을 더하는 깊은 브론즈 골드'
    },
    {
      id: 'celadon-deep',
      name: '청자 딥 그린',
      harmonyType: 'Gallery Cool',
      hex: '#1E4D4B',
      description: '한국적 미감과 현대 미술관의 정갈함이 공존하는 깊은 청자빛'
    },
    {
      id: 'royal-lapis',
      name: '로열 라피스',
      harmonyType: 'Institutional',
      hex: '#1E3A8A',
      description: '공식 보고서와 공공 아카이브에 신뢰감을 부여하는 딥 블루'
    }
  ],

  'sumi-azure': [
    {
      id: 'luxury-light-blue',
      name: '럭셔리 라이트 블루 (기본)',
      harmonyType: 'Primary Glacier',
      hex: '#8EC5FC',
      description: '깊은 수미 블랙 위에 투명하게 빛나는 시그니처 라이트 블루'
    },
    {
      id: 'glacier-ice',
      name: '글래시어 아이스',
      harmonyType: 'High Contrast',
      hex: '#BAE6FD',
      description: '선명한 시인성과 차가운 빛의 여백을 강조하는 아이스 블루'
    },
    {
      id: 'cerulean-mist',
      name: '세룰리안 미스트',
      harmonyType: 'Cool Analogous',
      hex: '#60A5FA',
      description: '안정감과 신뢰도를 높여주는 깊이 있는 세룰리안 포인트'
    },
    {
      id: 'aurora-sky',
      name: '오로라 스카이',
      harmonyType: 'Vibrant Focus',
      hex: '#38BDF8',
      description: '핵심 지표와 데이터를 또렷하게 부각하는 스카이 블루'
    },
    {
      id: 'silver-frost',
      name: '실버 프로스트',
      harmonyType: 'Minimal Neutral',
      hex: '#CBD5E1',
      description: '군더더기 없는 미니멀리즘을 위한 정제된 실버 슬레이트'
    }
  ],

  'sacred-ivory': [
    {
      id: 'antique-brass',
      name: '앤티크 브라스 (기본)',
      harmonyType: 'Primary Brass',
      hex: '#B88646',
      description: '단아한 고전 서재의 깊이 있는 브라스 골드'
    },
    {
      id: 'terracotta-amber',
      name: '테라코타 앰버',
      harmonyType: 'Warm Analogous',
      hex: '#C26D38',
      description: '따뜻한 온기와 사역의 열정을 품은 토기빛'
    },
    {
      id: 'celadon-sage',
      name: '청자 세이지 그린',
      harmonyType: 'Split Complement',
      hex: '#4A7261',
      description: '고요한 평화와 절제미를 전달하는 한옥 청자빛'
    },
    {
      id: 'imperial-ochre',
      name: '임페리얼 오커',
      harmonyType: 'Deep Earth',
      hex: '#9C7A3C',
      description: '고문서와 양피지에 어울리는 진중한 황토색'
    },
    {
      id: 'seal-vermilion',
      name: '인장 주홍 (버밀리언)',
      harmonyType: 'Vibrant Accent',
      hex: '#A84234',
      description: '결단과 사명을 각인하는 고서 인장 붉은빛'
    }
  ],

  'dawn-indigo': [
    {
      id: 'slate-indigo',
      name: '슬레이트 인디고 (기본)',
      harmonyType: 'Primary Intellect',
      hex: '#3B5B75',
      description: '청아한 새벽 미스트와 어우러지는 지성의 잉크빛'
    },
    {
      id: 'frost-cyan',
      name: '프로스트 청록',
      harmonyType: 'Analogous Cyan',
      hex: '#2B7A8C',
      description: '맑은 영성과 신뢰감을 주는 쿨 사이언'
    },
    {
      id: 'nordic-cobalt',
      name: '노르딕 코발트',
      harmonyType: 'Deep Contrast',
      hex: '#1D4E76',
      description: '깊은 바다와 굳건한 기초를 상징하는 딥 블루'
    },
    {
      id: 'sunrise-coral',
      name: '여명 코랄',
      harmonyType: 'Warm Complement',
      hex: '#B85848',
      description: '어둠을 뚫고 솟아오르는 여명의 온기'
    },
    {
      id: 'mist-gold',
      name: '미스트 샴페인',
      harmonyType: 'Split Accent',
      hex: '#A08052',
      description: '차분한 차콜 네이비 위에 빛나는 지적인 골드'
    }
  ],

  'calm-monochrome': [
    {
      id: 'titanium-silver',
      name: '티타늄 실버 (기본)',
      harmonyType: 'Primary Minimal',
      hex: '#E4E4E7',
      description: '바우하우스와 라이카 흑백 사진의 순수 티타늄빛'
    },
    {
      id: 'pure-white',
      name: '순백 화이트',
      harmonyType: 'Absolute Contrast',
      hex: '#FFFFFF',
      description: '극도의 시인성과 미니멀리즘을 보장하는 순백색'
    },
    {
      id: 'cool-graphite',
      name: '쿨 그래파이트',
      harmonyType: 'Muted Tone',
      hex: '#A1A1AA',
      description: '절제된 모더니즘과 은은한 배경 조화'
    },
    {
      id: 'bauhaus-gold',
      name: '바우하우스 골드',
      harmonyType: 'Dynamic Point',
      hex: '#EAB308',
      description: '모노크롬 캔버스 위를 가르는 시각적 초점'
    },
    {
      id: 'electric-amber',
      name: '옵시디언 앰버',
      harmonyType: 'Warm Spot',
      hex: '#D97706',
      description: '차콜 블랙과 강렬한 대비를 이루는 앰버'
    }
  ],

  'modern-contemporary': [
    {
      id: 'champagne-gold',
      name: '샴페인 골드 (기본)',
      harmonyType: 'Primary Haute',
      hex: '#C8A97E',
      description: '현대 미술관 갤러리와 오트쿠튀르의 세련미'
    },
    {
      id: 'rose-vermeil',
      name: '로즈 베르메유',
      harmonyType: 'Warm Luxury',
      hex: '#D49B7A',
      description: '우아한 핑크 골드의 따뜻한 광택'
    },
    {
      id: 'pale-sandstone',
      name: '샌드스톤 아이보리',
      harmonyType: 'Soft Contrast',
      hex: '#DFCFB7',
      description: '건축적 조화와 편안한 가독성을 제공하는 미색'
    },
    {
      id: 'heritage-bronze',
      name: '헤리티지 브론즈',
      harmonyType: 'Deep Earth',
      hex: '#B0824B',
      description: '장인의 손길이 닿은 깊은 황동 브론즈'
    },
    {
      id: 'emerald-patina',
      name: '파티나 에메랄드',
      harmonyType: 'Complementary Patina',
      hex: '#457B69',
      description: '샴페인 골드와 완벽한 조화를 이루는 청동 녹청빛'
    }
  ],

  'sacred-burgundy': [
    {
      id: 'crimson-seal',
      name: '언약의 인장 (기본)',
      harmonyType: 'Primary Burgundy',
      hex: '#9E3D3D',
      description: '영원한 언약과 진중한 결단을 상징하는 버건디'
    },
    {
      id: 'garnet-wine',
      name: '가넷 로즈우드',
      harmonyType: 'Deep Analogous',
      hex: '#872B3F',
      description: '깊은 와인 차콜과 일체감을 주는 가넷빛'
    },
    {
      id: 'sacred-brass',
      name: '앤티크 황동 골드',
      harmonyType: 'Warm Complement',
      hex: '#C49352',
      description: '버건디 배경에서 성결하게 빛나는 황동 활자'
    },
    {
      id: 'dusky-mauve',
      name: '더스키 모브',
      harmonyType: 'Muted Mauve',
      hex: '#8E596D',
      description: '황혼의 묵상과 차분한 사유를 돕는 모브'
    },
    {
      id: 'venetian-crimson',
      name: '베네치안 크림슨',
      harmonyType: 'Vivid Covenant',
      hex: '#B54343',
      description: '선명한 강조와 복음의 생명력을 전하는 레드'
    }
  ],

  // Heritage & Modern Variant Aliases
  'deep-mission': [],
  'dark-obsidian': [],
  'swiss-light': [],
  'modern-business': [],
  'cosmic-slate': [],
  'forest-sage': [],
  'warm-terracotta': [],
  'midnight-sapphire': [],
  'desert-sand': [],
  'espresso-bronze': [],
  'nordic-frost': [],

  'studio-bw': [
    {
      id: 'bw-ink',
      name: '에디토리얼 잉크 (기본)',
      harmonyType: 'Pure Monochrome',
      hex: '#111111',
      description: '순백 여백 위에서 가장 정갈하게 읽히는 무채색 타이포그래피 잉크'
    },
    {
      id: 'bw-vermilion',
      name: '갤러리 버밀리언',
      harmonyType: 'Editorial Spot',
      hex: '#B81D24',
      description: '흑백 지면 위 핵심 수치를 절제 있게 강조하는 주홍 포인트'
    },
    {
      id: 'bw-graphite',
      name: '그래파이트 슬레이트',
      harmonyType: 'Muted Neutral',
      hex: '#4A4A4E',
      description: '표제와 본문 사이의 계층을 부드럽게 나누는 중간 톤'
    }
  ],

  'studio-spring': [
    {
      id: 'spring-sage',
      name: '세이지 리프 (기본)',
      harmonyType: 'Botanical Primary',
      hex: '#3B6B4C',
      description: '따뜻한 크림 지면 위에 산뜻하게 스며드는 봄 세이지 그린'
    },
    {
      id: 'spring-blossom',
      name: '블라썸 테라코타',
      harmonyType: 'Warm Complement',
      hex: '#B8665A',
      description: '봄꽃의 생기 있는 온기를 전하는 절제된 로즈 테라코타'
    },
    {
      id: 'spring-olive',
      name: '올리브 모스',
      harmonyType: 'Earth Tone',
      hex: '#6B7448',
      description: '차분한 자연의 균형을 잡아주는 올리브 톤'
    }
  ],

  'studio-summer': [
    {
      id: 'summer-cobalt',
      name: '코발트 브리즈 (기본)',
      harmonyType: 'Coastal Primary',
      hex: '#1C5F8C',
      description: '시원한 페일 아이스 캔버스 위를 수놓는 딥 코발트'
    },
    {
      id: 'summer-teal',
      name: '에게해 틸',
      harmonyType: 'Cool Analogous',
      hex: '#1E7A82',
      description: '맑고 청량한 여름 바다빛 틸 포인트'
    },
    {
      id: 'summer-coral',
      name: '선릿 코랄',
      harmonyType: 'Warm Complement',
      hex: '#C45B47',
      description: '차가운 블루 계열에 생동감을 불어넣는 포인트 컬러'
    }
  ],

  'studio-autumn': [
    {
      id: 'autumn-terracotta',
      name: '번트 테라코타 (기본)',
      harmonyType: 'Harvest Primary',
      hex: '#9E472A',
      description: '오트밀 지면 위에 깊이를 더하는 가을 테라코타'
    },
    {
      id: 'autumn-ochre',
      name: '골든 오커',
      harmonyType: 'Warm Analogous',
      hex: '#A87028',
      description: '가을 햇살을 머금은 차분한 황토 골드'
    },
    {
      id: 'autumn-espresso',
      name: '로스트 에스프레소',
      harmonyType: 'Deep Neutral',
      hex: '#5A3E31',
      description: '중후하고 안정감 있는 브라운 잉크'
    }
  ],

  'studio-winter': [
    {
      id: 'winter-fjord',
      name: '피오르드 블루 (기본)',
      harmonyType: 'Nordic Primary',
      hex: '#1D5D8E',
      description: '서리 슬레이트 지면 위에서 선명하게 읽히는 겨울 피오르드 블루'
    },
    {
      id: 'winter-ice',
      name: '글래시어 아이스 블루',
      harmonyType: 'Frost Analogous',
      hex: '#2F74A6',
      description: '차분하고 맑은 겨울 빙하빛을 담은 아이스 블루'
    },
    {
      id: 'winter-slate',
      name: '딥 슬레이트 잉크',
      harmonyType: 'Editorial Neutral',
      hex: '#111C28',
      description: '겨울 호수의 정적을 닮은 깊이 있는 슬레이트 모노톤'
    }
  ]
};

THEME_COMPLEMENTARY_PALETTES['deep-mission'] = THEME_COMPLEMENTARY_PALETTES['sacred-ivory'];
THEME_COMPLEMENTARY_PALETTES['dark-obsidian'] = THEME_COMPLEMENTARY_PALETTES['calm-monochrome'];
THEME_COMPLEMENTARY_PALETTES['swiss-light'] = THEME_COMPLEMENTARY_PALETTES['sacred-ivory'];
THEME_COMPLEMENTARY_PALETTES['modern-business'] = THEME_COMPLEMENTARY_PALETTES['modern-contemporary'];
THEME_COMPLEMENTARY_PALETTES['cosmic-slate'] = THEME_COMPLEMENTARY_PALETTES['calm-monochrome'];
THEME_COMPLEMENTARY_PALETTES['forest-sage'] = THEME_COMPLEMENTARY_PALETTES['dawn-indigo'];
THEME_COMPLEMENTARY_PALETTES['warm-terracotta'] = THEME_COMPLEMENTARY_PALETTES['sacred-ivory'];
THEME_COMPLEMENTARY_PALETTES['midnight-sapphire'] = THEME_COMPLEMENTARY_PALETTES['dawn-indigo'];
THEME_COMPLEMENTARY_PALETTES['desert-sand'] = THEME_COMPLEMENTARY_PALETTES['sacred-ivory'];
THEME_COMPLEMENTARY_PALETTES['espresso-bronze'] = THEME_COMPLEMENTARY_PALETTES['sacred-burgundy'];
THEME_COMPLEMENTARY_PALETTES['nordic-frost'] = THEME_COMPLEMENTARY_PALETTES['modern-contemporary'];

/**
 * Returns suggested complementary accents for a given theme id
 */
export function getComplementaryAccentsForTheme(themeId: ThemeId): ComplementaryAccent[] {
  return THEME_COMPLEMENTARY_PALETTES[themeId] || THEME_COMPLEMENTARY_PALETTES['studio-bw'];
}

/**
 * Converts a hex color string to rgba format
 */
export function hexToRgba(hex: string, alpha: number = 1): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return `rgba(0, 0, 0, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export interface AccessibleTextColorResult {
  textHex: string;
  contrastRatio: number;
  originalContrastRatio: number;
  adjusted: boolean;
}

/**
 * Parses a 3-digit or 6-digit hex color string into RGB channels (0-255)
 */
export function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

function normalizeHex(hex: string): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

/**
 * Computes WCAG 2.1 relative luminance for an sRGB hex color (0 to 1)
 */
export function getRelativeLuminance(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) return null;

  const linearize = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };

  const r = linearize(rgb.r);
  const g = linearize(rgb.g);
  const b = linearize(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Calculates the WCAG contrast ratio (1 to 21) between a background and text hex color
 */
export function getWcagContrastRatio(bgHex: string, textHex: string): number {
  const bgLum = getRelativeLuminance(bgHex);
  const textLum = getRelativeLuminance(textHex);
  if (bgLum === null || textLum === null) return 0;

  const lighter = Math.max(bgLum, textLum);
  const darker = Math.min(bgLum, textLum);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Checks the WCAG contrast ratio between background and text colors, and adjusts the
 * text color to pure black (#000000) or pure white (#FFFFFF) if below minContrastRatio (default 4.5).
 */
export function resolveAccessibleTextColor(
  bgHex: string,
  textHex: string,
  minContrastRatio: number = 4.5
): AccessibleTextColorResult {
  const bgLum = getRelativeLuminance(bgHex);
  if (bgLum === null) {
    return {
      textHex,
      contrastRatio: 0,
      originalContrastRatio: 0,
      adjusted: false,
    };
  }

  const normalizedBg = normalizeHex(bgHex);
  const hasValidText = parseHexRgb(textHex) !== null;
  const normalizedText = hasValidText ? normalizeHex(textHex) : '';
  const originalContrastRatio = hasValidText ? getWcagContrastRatio(normalizedBg, normalizedText) : 0;

  if (hasValidText && originalContrastRatio >= minContrastRatio) {
    return {
      textHex: normalizedText,
      contrastRatio: originalContrastRatio,
      originalContrastRatio,
      adjusted: false,
    };
  }

  const blackContrast = getWcagContrastRatio(normalizedBg, '#000000');
  const whiteContrast = getWcagContrastRatio(normalizedBg, '#FFFFFF');
  const bestTextHex = blackContrast >= whiteContrast ? '#000000' : '#FFFFFF';
  const bestContrastRatio = Math.max(blackContrast, whiteContrast);

  return {
    textHex: bestTextHex,
    contrastRatio: bestContrastRatio,
    originalContrastRatio,
    adjusted: !hasValidText || normalizedText !== bestTextHex,
  };
}

/**
 * Convenience helper returning an accessible hex text color (#000000, #FFFFFF, or original if >= minContrastRatio)
 */
export function getAccessibleTextColor(
  bgHex: string,
  textHex: string,
  minContrastRatio: number = 4.5
): string {
  return resolveAccessibleTextColor(bgHex, textHex, minContrastRatio).textHex;
}

/**
 * Derives a dynamically adjusted theme with custom accent color
 */
export function createThemeWithCustomAccent(baseTheme: SlideTheme, accentHex: string): SlideTheme {
  return {
    ...baseTheme,
    accentHex,
    accent: 'text-custom-accent',
    accentBg: 'bg-custom-accent-subtle',
    accentBorder: 'border-custom-accent-subtle',
    previewColors: {
      ...baseTheme.previewColors,
      accent: accentHex
    }
  };
}

export interface ThemeThumbnailHighlightTokens {
  rawAccentHex: string;
  borderHex: string;
  selectedRingRgba: string;
  selectedGlowRgba: string;
  selectedSoftBgRgba: string;
  hoverBorderRgba: string;
  hoverRingRgba: string;
  hoverGlowRgba: string;
  hoverBgRgba: string;
}

function blendHexTowardDark(hex: string, darkWeight: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const target = { r: 17, g: 24, b: 39 }; // #111827 slate anchor
  const mix = (a: number, b: number) => Math.round(a * (1 - darkWeight) + b * darkWeight);
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(mix(rgb.r, target.r))}${toHex(mix(rgb.g, target.g))}${toHex(mix(rgb.b, target.b))}`;
}

/**
 * Derives high-contrast, theme-accurate highlight border & glow tokens
 * for slide thumbnails in both the sidebar outline and bottom dock.
 */
export function getThemeThumbnailHighlightTokens(
  theme?: SlideTheme | null
): ThemeThumbnailHighlightTokens {
  const rawAccentHex =
    theme?.accentHex ||
    theme?.previewColors?.accent ||
    '#B81D24';

  const lum = getRelativeLuminance(rawAccentHex);
  // Keep vivid & dark accents 100% pure; softly anchor very pale/white accents
  // so borders and indicators stay razor-sharp against light studio panels.
  let borderHex = rawAccentHex;
  if (lum !== null) {
    if (lum > 0.72) {
      borderHex = blendHexTowardDark(rawAccentHex, 0.42);
    } else if (lum > 0.52) {
      borderHex = blendHexTowardDark(rawAccentHex, 0.18);
    }
  }

  return {
    rawAccentHex,
    borderHex,
    selectedRingRgba: hexToRgba(borderHex, 0.28),
    selectedGlowRgba: hexToRgba(borderHex, 0.34),
    selectedSoftBgRgba: hexToRgba(borderHex, 0.08),
    hoverBorderRgba: hexToRgba(borderHex, 0.72),
    hoverRingRgba: hexToRgba(borderHex, 0.20),
    hoverGlowRgba: hexToRgba(borderHex, 0.22),
    hoverBgRgba: hexToRgba(borderHex, 0.045),
  };
}

