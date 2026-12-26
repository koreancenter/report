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
  stageBg: string;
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
    subtitle: '청량한 지면 · 포레스트 그린',
    tone: 'light',
    slideThemeId: 'studio-spring',
    stageBg: '#DCE6D9',
    swatches: {
      bg: '#FAFBF9',
      surface: '#F1F5EE',
      surfaceAlt: '#E7EEE3',
      ink: '#111915',
      accent: '#24543B',
    },
  },
  summer: {
    id: 'summer',
    labelEn: 'Summer',
    labelKo: '여름',
    shortLabel: '여름',
    displayName: 'Summer (여름)',
    subtitle: '선명한 블루 · 딥 마린',
    tone: 'light',
    slideThemeId: 'studio-summer',
    stageBg: '#D4E2EC',
    swatches: {
      bg: '#F8FAFC',
      surface: '#EDF3F7',
      surfaceAlt: '#E2ECF3',
      ink: '#0E1A24',
      accent: '#144B69',
    },
  },
  autumn: {
    id: 'autumn',
    labelEn: 'Autumn',
    labelKo: '가을',
    shortLabel: '가을',
    displayName: 'Autumn (가을)',
    subtitle: '따뜻한 한지 · 딥 테라코타',
    tone: 'light',
    slideThemeId: 'studio-autumn',
    stageBg: '#E6D8C5',
    swatches: {
      bg: '#FBF9F5',
      surface: '#F3ECE1',
      surfaceAlt: '#EAE0D1',
      ink: '#1A1410',
      accent: '#8A381D',
    },
  },
  winter: {
    id: 'winter',
    labelEn: 'Winter',
    labelKo: '겨울',
    shortLabel: '겨울',
    displayName: 'Winter (겨울)',
    subtitle: '맑은 슬레이트 · 피오르드 네이비',
    tone: 'light',
    slideThemeId: 'studio-winter',
    stageBg: '#D7E0EA',
    swatches: {
      bg: '#F7F9FB',
      surface: '#EBF0F5',
      surfaceAlt: '#E0E7EF',
      ink: '#10161D',
      accent: '#1F3F5B',
    },
  },
  bw: {
    id: 'bw',
    labelEn: 'Black & White',
    labelKo: '모노크롬',
    shortLabel: 'B&W',
    displayName: 'Black & White',
    subtitle: '고대비 순백 · 흑백 매거진',
    tone: 'light',
    slideThemeId: 'studio-bw',
    stageBg: '#E7E7EA',
    swatches: {
      bg: '#FFFFFF',
      surface: '#F5F5F5',
      surfaceAlt: '#EBEBEB',
      ink: '#0A0A0A',
      accent: '#111111',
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
