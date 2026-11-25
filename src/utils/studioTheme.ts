import { SlideTheme, ThemeId } from '../types';

export type StudioTone = 'dark' | 'light';
export type StudioThemeId = 'spring' | 'summer' | 'autumn' | 'winter' | 'bw';

export const STUDIO_THEME_STORAGE_KEY = 'reportm_studio_theme';
export const DEFAULT_STUDIO_THEME_ID: StudioThemeId = 'bw';

export interface StudioThemeDefinition {
  id: StudioThemeId;
  labelEn: string;
  labelKo: string;
  shortLabel: string;
  displayName: string;
  subtitle: string;
  tone: StudioTone;
  slideThemeId: ThemeId;
  swatches: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    ink: string;
    accent: string;
  };
}

export const STUDIO_THEMES: Record<StudioThemeId, StudioThemeDefinition> = {
  spring: {
    id: 'spring',
    labelEn: 'Spring',
    labelKo: '봄',
    shortLabel: '봄',
    displayName: 'Spring (봄)',
    subtitle: '따스한 미백 지면과 동백 로즈 포인트',
    tone: 'light',
    slideThemeId: 'studio-spring',
    swatches: {
      bg: '#F7F5F0',
      surface: '#FFFFFF',
      surfaceAlt: '#EFECE4',
      ink: '#18201B',
      accent: '#B54B58',
    },
  },
  summer: {
    id: 'summer',
    labelEn: 'Summer',
    labelKo: '여름',
    shortLabel: '여름',
    displayName: 'Summer (여름)',
    subtitle: '청량한 에게해 라임스톤과 코발트 잉크',
    tone: 'light',
    slideThemeId: 'studio-summer',
    swatches: {
      bg: '#F2F5F8',
      surface: '#FFFFFF',
      surfaceAlt: '#E9EFF5',
      ink: '#0F1824',
      accent: '#14599D',
    },
  },
  autumn: {
    id: 'autumn',
    labelEn: 'Autumn',
    labelKo: '가을',
    shortLabel: '가을',
    displayName: 'Autumn (가을)',
    subtitle: '차분한 아카이브 리넨과 테라코타 오커',
    tone: 'light',
    slideThemeId: 'studio-autumn',
    swatches: {
      bg: '#F3ECE4',
      surface: '#FBF8F3',
      surfaceAlt: '#EBE2D6',
      ink: '#211915',
      accent: '#9A3B1E',
    },
  },
  winter: {
    id: 'winter',
    labelEn: 'Winter',
    labelKo: '겨울',
    shortLabel: '겨울',
    displayName: 'Winter (겨울)',
    subtitle: '깊은 밤의 슬레이트와 빙하 아이스 블루',
    tone: 'dark',
    slideThemeId: 'studio-winter',
    swatches: {
      bg: '#0B0F15',
      surface: '#121821',
      surfaceAlt: '#18202B',
      ink: '#EBF0F7',
      accent: '#7CC4FA',
    },
  },
  bw: {
    id: 'bw',
    labelEn: 'Black & White',
    labelKo: '모노크롬',
    shortLabel: 'B&W',
    displayName: 'Black & White',
    subtitle: '절제된 흑백 갤러리 매거진 에디션',
    tone: 'light',
    slideThemeId: 'studio-bw',
    swatches: {
      bg: '#F4F4F4',
      surface: '#FFFFFF',
      surfaceAlt: '#EEEEEE',
      ink: '#0A0A0A',
      accent: '#0A0A0A',
    },
  },
};

export const STUDIO_THEME_ORDER: StudioThemeId[] = [
  'spring',
  'summer',
  'autumn',
  'winter',
  'bw',
];

export function isValidStudioThemeId(value: string | null | undefined): value is StudioThemeId {
  return (
    value === 'spring' ||
    value === 'summer' ||
    value === 'autumn' ||
    value === 'winter' ||
    value === 'bw'
  );
}

export function loadStudioTheme(): StudioThemeId {
  if (typeof window === 'undefined') return DEFAULT_STUDIO_THEME_ID;
  try {
    const saved = localStorage.getItem(STUDIO_THEME_STORAGE_KEY);
    if (isValidStudioThemeId(saved)) {
      return saved;
    }
  } catch (_) {}
  return DEFAULT_STUDIO_THEME_ID;
}

export function saveStudioTheme(themeId: StudioThemeId): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STUDIO_THEME_STORAGE_KEY, themeId);
  } catch (_) {}
}

export function applyStudioThemeToRoot(themeId: StudioThemeId): StudioThemeDefinition {
  const def = STUDIO_THEMES[themeId] || STUDIO_THEMES[DEFAULT_STUDIO_THEME_ID];
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-studio-theme', def.id);
    root.setAttribute('data-studio-tone', def.tone);
  }
  return def;
}

export function getStudioThemeFromSlideThemeId(slideThemeId?: string | null): StudioThemeId | null {
  if (!slideThemeId) return null;
  const match = STUDIO_THEME_ORDER.find((id) => STUDIO_THEMES[id].slideThemeId === slideThemeId);
  return match || null;
}

/**
 * Compute perceived brightness (0-255) from a hex color string.
 */
export function getHexBrightness(hex?: string): number {
  if (!hex) return 12;
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return 12;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return 12;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function isLightHex(hex?: string): boolean {
  return getHexBrightness(hex) > 148;
}

/**
 * Determine whether the surrounding Studio Shell corresponds to a light or dark tone
 * based on the given slide theme.
 */
export function getStudioToneFromTheme(theme?: SlideTheme | null): StudioTone {
  if (!theme) return 'light';
  if (theme.previewColors?.bg) {
    return isLightHex(theme.previewColors.bg) ? 'light' : 'dark';
  }
  const bgMatch = theme.bg?.match(/#([0-9A-Fa-f]{3,6})/);
  if (bgMatch) {
    return isLightHex(`#${bgMatch[1]}`) ? 'light' : 'dark';
  }
  return 'light';
}
