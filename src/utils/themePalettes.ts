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
  'nordic-frost': []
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
  return THEME_COMPLEMENTARY_PALETTES[themeId] || THEME_COMPLEMENTARY_PALETTES['sumi-azure'];
}

/**
 * Converts a hex color string to rgba format
 */
export function hexToRgba(hex: string, alpha: number = 1): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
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
