import { SlideTheme } from '../types';

export type StudioTone = 'dark' | 'light';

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
 * Determine whether the surrounding Studio Shell should adapt to a light paper
 * or dark theatre tone based on the currently active slide theme.
 */
export function getStudioToneFromTheme(theme?: SlideTheme | null): StudioTone {
  if (!theme) return 'dark';
  if (theme.previewColors?.bg) {
    return isLightHex(theme.previewColors.bg) ? 'light' : 'dark';
  }
  const bgMatch = theme.bg?.match(/#([0-9A-Fa-f]{3,6})/);
  if (bgMatch) {
    return isLightHex(`#${bgMatch[1]}`) ? 'light' : 'dark';
  }
  return 'dark';
}
