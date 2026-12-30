import React from 'react';
import { BackgroundImageFit, BackgroundImagePosition } from '../types';
import { isLightHex } from './studioTheme';
import { hexToRgba } from './themePalettes';

export type BackgroundCategory = 'adaptive' | 'gradient' | 'pattern' | 'texture';
export type BackgroundFilter = 'all' | BackgroundCategory | 'custom';

export type BackgroundSlot = 'background' | 'pattern';

export interface SlideBackgroundPreset {
  id: string;
  label: string;
  category: BackgroundCategory;
  slot: BackgroundSlot;
  description: string;
}

export const DEFAULT_BG_OPACITY = 70;
export const MIN_BG_OPACITY = 10;
export const MAX_BG_OPACITY = 100;

export const DEFAULT_BG_IMAGE_OPACITY = 80;
export const MIN_BG_IMAGE_OPACITY = 5;
export const MAX_BG_IMAGE_OPACITY = 100;

export const DEFAULT_BG_IMAGE_BRIGHTNESS = 100;
export const MIN_BG_IMAGE_BRIGHTNESS = 20;
export const MAX_BG_IMAGE_BRIGHTNESS = 180;

export const DEFAULT_BG_IMAGE_CONTRAST = 100;
export const MIN_BG_IMAGE_CONTRAST = 50;
export const MAX_BG_IMAGE_CONTRAST = 180;

export const DEFAULT_BG_IMAGE_BLUR = 0;
export const MIN_BG_IMAGE_BLUR = 0;
export const MAX_BG_IMAGE_BLUR = 20;

export const DEFAULT_BG_IMAGE_SCALE = 100;
export const MIN_BG_IMAGE_SCALE = 50;
export const MAX_BG_IMAGE_SCALE = 200;

export const DEFAULT_BG_IMAGE_FIT: BackgroundImageFit = 'cover';
export const DEFAULT_BG_IMAGE_POSITION: BackgroundImagePosition = 'center';

export const BACKGROUND_POSITION_CSS: Record<BackgroundImagePosition, string> = {
  center: '50% 50%',
  top: '50% 0%',
  bottom: '50% 100%',
  left: '0% 50%',
  right: '100% 50%',
  'top-left': '0% 0%',
  'top-right': '100% 0%',
  'bottom-left': '0% 100%',
  'bottom-right': '100% 100%',
};

export const SLIDE_BACKGROUND_PRESETS: SlideBackgroundPreset[] = [
  // Adaptive (테마 연동) — stored in `background`
  {
    id: 'adaptive-aurora',
    label: '오로라 글로우',
    category: 'adaptive',
    slot: 'background',
    description: '상단에서 은은하게 퍼지는 테마 강조 빛무리',
  },
  {
    id: 'adaptive-spotlight',
    label: '코너 스포트',
    category: 'adaptive',
    slot: 'background',
    description: '우상단 대각선으로 비추는 부드러운 강조 조명',
  },
  {
    id: 'adaptive-wash',
    label: '틴트 워시',
    category: 'adaptive',
    slot: 'background',
    description: '테마 강조 색조가 얇게 번진 대각선 수채 워시',
  },
  {
    id: 'adaptive-vignette',
    label: '에디토리얼 비네트',
    category: 'adaptive',
    slot: 'background',
    description: '가장자리를 차분하게 감싸는 전시 조명 프레임',
  },

  // Gradient & Mesh (그라데이션 · 메쉬 블러) — stored in `background`
  {
    id: 'horizon-mist',
    label: '수평 안개',
    category: 'gradient',
    slot: 'background',
    description: '차분한 블루그레이 수평 그라데이션',
  },
  {
    id: 'warm-parchment',
    label: '웜 파치먼트',
    category: 'gradient',
    slot: 'background',
    description: '따뜻한 모래빛과 알라바스터 톤의 부드러운 깊이',
  },
  {
    id: 'slate-depth',
    label: '슬레이트 딥',
    category: 'gradient',
    slot: 'background',
    description: '묵직한 석판 느낌의 차분한 사선 그라데이션',
  },
  {
    id: 'soft-mesh-sage',
    label: '메쉬 세이지',
    category: 'gradient',
    slot: 'background',
    description: '세이지·스톤 톤이 자연스럽게 섞인 멀티 메쉬',
  },
  {
    id: 'soft-mesh-dusk',
    label: '메쉬 더스크',
    category: 'gradient',
    slot: 'background',
    description: '인디고·슬레이트·앰버가 어우러진 저녁 메쉬',
  },
  {
    id: 'soft-mesh-amber',
    label: '메쉬 앰버',
    category: 'gradient',
    slot: 'background',
    description: '온화한 앰버와 크림 톤의 부드러운 광원 메쉬',
  },
  {
    id: 'dual-corner-glow',
    label: '듀얼 글로우',
    category: 'gradient',
    slot: 'background',
    description: '좌상단과 우하단에 균형 있게 배치된 쌍둥이 광원',
  },

  // Minimal Patterns (미니멀 패턴) — stored in `backgroundPattern`
  {
    id: 'dot-fine',
    label: '파인 도트',
    category: 'pattern',
    slot: 'pattern',
    description: '정갈한 간격의 미세 점자 그리드',
  },
  {
    id: 'grid-subtle',
    label: '모눈 그리드',
    category: 'pattern',
    slot: 'pattern',
    description: '건축 도면 느낌의 얇은 사각 모눈선',
  },
  {
    id: 'cross-iso',
    label: '플러스 마크',
    category: 'pattern',
    slot: 'pattern',
    description: '교차점에 찍힌 절제된 십자 가이드 마크',
  },
  {
    id: 'diagonal-hatch',
    label: '대각 해칭',
    category: 'pattern',
    slot: 'pattern',
    description: '동판화처럼 고운 45도 빗금 패턴',
  },
  {
    id: 'note-lines',
    label: '노트 라인',
    category: 'pattern',
    slot: 'pattern',
    description: '원고지와 노트 느낌의 편안한 수평 괘선',
  },
  {
    id: 'concentric-rings',
    label: '집중 동심원',
    category: 'pattern',
    slot: 'pattern',
    description: '화면 모서리에서 은은하게 퍼지는 기하 아크',
  },

  // Editorial Textures (에디토리얼 텍스처) — stored in `backgroundPattern`
  {
    id: 'hanji-fiber',
    label: '한지 결',
    category: 'texture',
    slot: 'pattern',
    description: '고운 한지 섬유질이 교차하는 따뜻한 종이 질감',
  },
  {
    id: 'grain-fine',
    label: '필름 그레인',
    category: 'texture',
    slot: 'pattern',
    description: '아날로그 인쇄물 같은 미세한 모노크롬 입자감',
  },
  {
    id: 'cotton-paper',
    label: '코튼 페이퍼',
    category: 'texture',
    slot: 'pattern',
    description: '고급 미술 도록용 면지 특유의 잔잔한 표면 질감',
  },
  {
    id: 'linen-weave',
    label: '리넨 직조',
    category: 'texture',
    slot: 'pattern',
    description: '섬세한 직물이 엇갈린 클래식 양장본 텍스처',
  },
];

export const BACKGROUND_CATEGORY_TABS: { id: BackgroundFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'custom', label: '내 배경' },
  { id: 'adaptive', label: '테마 연동' },
  { id: 'gradient', label: '그라데이션' },
  { id: 'pattern', label: '패턴' },
  { id: 'texture', label: '텍스처' },
];

export function getBackgroundPresetById(id?: string): SlideBackgroundPreset | undefined {
  if (!id) return undefined;
  return SLIDE_BACKGROUND_PRESETS.find((p) => p.id === id);
}

function encodeSvg(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;
}

function resolveGradientCss(
  presetId: string | undefined,
  bgHex: string,
  accentHex: string,
  isLight: boolean
): { backgroundImage: string; backgroundSize?: string; backgroundPosition?: string } | null {
  if (!presetId) return null;

  switch (presetId) {
    case 'adaptive-aurora':
      return {
        backgroundImage: [
          `radial-gradient(ellipse 92% 58% at 50% -6%, ${hexToRgba(accentHex, isLight ? 0.24 : 0.34)} 0%, transparent 66%)`,
          `radial-gradient(ellipse 64% 48% at 88% 108%, ${hexToRgba(accentHex, isLight ? 0.14 : 0.2)} 0%, transparent 64%)`,
        ].join(', '),
      };
    case 'adaptive-spotlight':
      return {
        backgroundImage: [
          `radial-gradient(circle at 88% 14%, ${hexToRgba(accentHex, isLight ? 0.28 : 0.36)} 0%, ${hexToRgba(accentHex, isLight ? 0.08 : 0.12)} 32%, transparent 64%)`,
          `linear-gradient(135deg, transparent 40%, ${hexToRgba(accentHex, isLight ? 0.08 : 0.12)} 100%)`,
        ].join(', '),
      };
    case 'adaptive-wash':
      return {
        backgroundImage: [
          `linear-gradient(132deg, ${hexToRgba(accentHex, isLight ? 0.18 : 0.24)} 0%, transparent 48%, ${hexToRgba(accentHex, isLight ? 0.11 : 0.16)} 100%)`,
        ].join(', '),
      };
    case 'adaptive-vignette':
      return {
        backgroundImage: [
          `radial-gradient(ellipse 84% 80% at 50% 50%, transparent 38%, ${hexToRgba(isLight ? '#1C1917' : '#000000', isLight ? 0.11 : 0.45)} 100%)`,
          `radial-gradient(ellipse 60% 45% at 50% 0%, ${hexToRgba(accentHex, isLight ? 0.1 : 0.16)} 0%, transparent 70%)`,
        ].join(', '),
      };
    case 'horizon-mist':
      return {
        backgroundImage: isLight
          ? 'linear-gradient(160deg, #EEF2F6 0%, #F7F8FA 46%, #E2E8F0 100%)'
          : 'linear-gradient(160deg, #1E293B 0%, #0F172A 52%, #18212F 100%)',
      };
    case 'warm-parchment':
      return {
        backgroundImage: isLight
          ? 'linear-gradient(145deg, #FBF8F1 0%, #F3ECE0 52%, #E8DDD0 100%)'
          : 'linear-gradient(145deg, #2B241E 0%, #1C1714 55%, #261E19 100%)',
      };
    case 'slate-depth':
      return {
        backgroundImage: isLight
          ? 'linear-gradient(135deg, #E5E7EB 0%, #F3F4F6 44%, #D1D5DB 100%)'
          : 'linear-gradient(135deg, #0B0D12 0%, #1B2029 50%, #11151C 100%)',
      };
    case 'soft-mesh-sage':
      return {
        backgroundImage: isLight
          ? [
              'radial-gradient(circle at 16% 18%, rgba(167, 196, 179, 0.42) 0%, transparent 52%)',
              'radial-gradient(circle at 86% 24%, rgba(214, 206, 190, 0.45) 0%, transparent 48%)',
              'radial-gradient(circle at 52% 90%, rgba(148, 175, 166, 0.34) 0%, transparent 55%)',
            ].join(', ')
          : [
              'radial-gradient(circle at 16% 18%, rgba(56, 102, 86, 0.42) 0%, transparent 54%)',
              'radial-gradient(circle at 86% 24%, rgba(84, 78, 66, 0.36) 0%, transparent 50%)',
              'radial-gradient(circle at 52% 90%, rgba(30, 64, 58, 0.42) 0%, transparent 58%)',
            ].join(', '),
      };
    case 'soft-mesh-dusk':
      return {
        backgroundImage: isLight
          ? [
              'radial-gradient(circle at 14% 22%, rgba(147, 168, 212, 0.38) 0%, transparent 54%)',
              'radial-gradient(circle at 84% 16%, rgba(219, 195, 174, 0.36) 0%, transparent 50%)',
              'radial-gradient(circle at 60% 92%, rgba(166, 155, 196, 0.28) 0%, transparent 56%)',
            ].join(', ')
          : [
              'radial-gradient(circle at 14% 22%, rgba(49, 68, 128, 0.48) 0%, transparent 54%)',
              'radial-gradient(circle at 84% 16%, rgba(120, 74, 58, 0.32) 0%, transparent 50%)',
              'radial-gradient(circle at 60% 92%, rgba(68, 52, 104, 0.42) 0%, transparent 56%)',
            ].join(', '),
      };
    case 'soft-mesh-amber':
      return {
        backgroundImage: isLight
          ? [
              'radial-gradient(circle at 20% 80%, rgba(226, 196, 156, 0.44) 0%, transparent 52%)',
              'radial-gradient(circle at 80% 18%, rgba(235, 214, 184, 0.48) 0%, transparent 50%)',
              'radial-gradient(circle at 50% 45%, rgba(246, 238, 224, 0.35) 0%, transparent 60%)',
            ].join(', ')
          : [
              'radial-gradient(circle at 20% 80%, rgba(146, 98, 48, 0.34) 0%, transparent 54%)',
              'radial-gradient(circle at 80% 18%, rgba(120, 82, 46, 0.28) 0%, transparent 52%)',
              'radial-gradient(circle at 50% 45%, rgba(64, 48, 34, 0.32) 0%, transparent 62%)',
            ].join(', '),
      };
    case 'dual-corner-glow':
      return {
        backgroundImage: [
          `radial-gradient(circle at 0% 0%, ${hexToRgba(accentHex, isLight ? 0.22 : 0.3)} 0%, transparent 45%)`,
          `radial-gradient(circle at 100% 100%, ${hexToRgba(isLight ? '#475569' : '#94A3B8', isLight ? 0.16 : 0.2)} 0%, transparent 48%)`,
        ].join(', '),
      };
    default:
      // Support raw CSS color or gradient values if present in legacy markdown
      if (/^(#|rgb|hsl|linear-gradient|radial-gradient)/i.test(presetId.trim())) {
        return {
          backgroundImage: presetId.includes('gradient')
            ? presetId
            : `linear-gradient(0deg, ${presetId}, ${presetId})`,
        };
      }
      return {
        backgroundImage: `radial-gradient(circle at 50% 50%, ${hexToRgba(accentHex, isLight ? 0.08 : 0.14)} 0%, ${hexToRgba(bgHex, 0)} 70%)`,
      };
  }
}

function resolvePatternCss(
  patternId: string | undefined,
  textHex: string,
  accentHex: string,
  isLight: boolean
): {
  backgroundImage: string;
  backgroundSize?: string;
  backgroundRepeat?: string;
  backgroundPosition?: string;
} | null {
  if (!patternId) return null;

  const ink = isLight ? '#1C1917' : '#F8FAFC';

  switch (patternId) {
    case 'dot-fine': {
      const color = hexToRgba(ink, isLight ? 0.22 : 0.24);
      return {
        backgroundImage: `radial-gradient(${color} 1.3px, transparent 1.3px)`,
        backgroundSize: '28px 28px',
        backgroundRepeat: 'repeat',
      };
    }
    case 'grid-subtle': {
      const line = hexToRgba(ink, isLight ? 0.1 : 0.12);
      return {
        backgroundImage: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`,
        backgroundSize: '64px 64px',
        backgroundRepeat: 'repeat',
      };
    }
    case 'cross-iso': {
      const stroke = hexToRgba(ink, isLight ? 0.2 : 0.22);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><path d="M28 23v10M23 28h10" stroke="${stroke}" stroke-width="1.2" stroke-linecap="round"/></svg>`;
      return {
        backgroundImage: encodeSvg(svg),
        backgroundSize: '56px 56px',
        backgroundRepeat: 'repeat',
      };
    }
    case 'diagonal-hatch': {
      const line = hexToRgba(ink, isLight ? 0.085 : 0.1);
      return {
        backgroundImage: `repeating-linear-gradient(-45deg, ${line} 0px, ${line} 1px, transparent 1px, transparent 18px)`,
        backgroundRepeat: 'repeat',
      };
    }
    case 'note-lines': {
      const line = hexToRgba(ink, isLight ? 0.11 : 0.12);
      const margin = hexToRgba(accentHex, isLight ? 0.18 : 0.2);
      return {
        backgroundImage: `linear-gradient(to right, transparent 92px, ${margin} 92px, ${margin} 93.5px, transparent 93.5px), repeating-linear-gradient(to bottom, transparent 0px, transparent 47px, ${line} 47px, ${line} 48px)`,
        backgroundRepeat: 'repeat',
      };
    }
    case 'concentric-rings': {
      const ring = hexToRgba(ink, isLight ? 0.09 : 0.11);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900" fill="none"><circle cx="900" cy="0" r="240" stroke="${ring}" stroke-width="1.4"/><circle cx="900" cy="0" r="400" stroke="${ring}" stroke-width="1.2"/><circle cx="900" cy="0" r="560" stroke="${ring}" stroke-width="1"/><circle cx="900" cy="0" r="720" stroke="${ring}" stroke-width="0.9"/><circle cx="0" cy="900" r="260" stroke="${ring}" stroke-width="1.2"/><circle cx="0" cy="900" r="440" stroke="${ring}" stroke-width="1"/></svg>`;
      return {
        backgroundImage: encodeSvg(svg),
        backgroundSize: 'cover',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center center',
      };
    }
    case 'hanji-fiber': {
      // Pure vector fiber strokes (no SVG <filter> so html2canvas renders identically)
      const f1 = hexToRgba(isLight ? '#6B5E4E' : '#E7E0D5', isLight ? 0.11 : 0.09);
      const f2 = hexToRgba(isLight ? '#8F7E6A' : '#CFC6B8', isLight ? 0.08 : 0.07);
      const dot = hexToRgba(isLight ? '#5C5043' : '#F3EDE2', isLight ? 0.06 : 0.05);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" fill="none">
        <path d="M8 32c22-4 36 8 58 2M110 18c18 6 42-2 64 5M182 54c16-6 30 4 48 1M24 96c28 5 46-6 78 1M138 88c26-5 50 7 76 0M12 148c20-6 44 6 68-2M98 164c30 4 54-7 82 2M190 132c14 5 28-3 42 4M36 206c26-5 52 5 74-1M142 216c24 3 48-6 78 2" stroke="${f1}" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M44 12c-4 20 6 38 1 56M156 26c5 18-4 42 2 62M212 68c-3 22 4 40 0 60M76 112c4 22-5 44 1 66M28 166c5 16-3 36 2 52M128 140c-4 20 5 38 0 58" stroke="${f2}" stroke-width="0.7" stroke-linecap="round"/>
        <circle cx="52" cy="48" r="0.9" fill="${dot}"/><circle cx="172" cy="36" r="1.1" fill="${dot}"/><circle cx="94" cy="128" r="0.8" fill="${dot}"/><circle cx="204" cy="186" r="1" fill="${dot}"/><circle cx="30" cy="196" r="0.9" fill="${dot}"/><circle cx="148" cy="194" r="0.7" fill="${dot}"/>
      </svg>`;
      return {
        backgroundImage: encodeSvg(svg),
        backgroundSize: '240px 240px',
        backgroundRepeat: 'repeat',
      };
    }
    case 'grain-fine': {
      // Deterministic micro-speckle tile (html2canvas safe)
      const d1 = hexToRgba(ink, isLight ? 0.14 : 0.15);
      const d2 = hexToRgba(ink, isLight ? 0.08 : 0.09);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
        <rect x="4" y="6" width="1.2" height="1.2" fill="${d1}"/><rect x="19" y="12" width="1" height="1" fill="${d2}"/><rect x="37" y="4" width="1.1" height="1.1" fill="${d1}"/>
        <rect x="58" y="15" width="1.2" height="1.2" fill="${d2}"/><rect x="81" y="9" width="1" height="1" fill="${d1}"/><rect x="12" y="29" width="1.1" height="1.1" fill="${d2}"/>
        <rect x="46" y="26" width="1.2" height="1.2" fill="${d1}"/><rect x="70" y="31" width="1" height="1" fill="${d2}"/><rect x="88" y="24" width="1.1" height="1.1" fill="${d1}"/>
        <rect x="8" y="48" width="1" height="1" fill="${d1}"/><rect x="27" y="41" width="1.2" height="1.2" fill="${d2}"/><rect x="53" y="46" width="1" height="1" fill="${d1}"/>
        <rect x="77" y="52" width="1.1" height="1.1" fill="${d2}"/><rect x="16" y="67" width="1.2" height="1.2" fill="${d1}"/><rect x="39" y="61" width="1" height="1" fill="${d2}"/>
        <rect x="64" y="70" width="1.1" height="1.1" fill="${d1}"/><rect x="85" y="66" width="1.2" height="1.2" fill="${d2}"/><rect x="24" y="86" width="1" height="1" fill="${d1}"/>
        <rect x="49" y="82" width="1.1" height="1.1" fill="${d2}"/><rect x="73" y="89" width="1.2" height="1.2" fill="${d1}"/><rect x="5" y="83" width="1" height="1" fill="${d2}"/>
        <rect x="31" y="18" width="0.9" height="0.9" fill="${d2}"/><rect x="62" y="34" width="0.9" height="0.9" fill="${d1}"/><rect x="91" y="42" width="0.9" height="0.9" fill="${d2}"/>
        <rect x="43" y="74" width="0.9" height="0.9" fill="${d1}"/><rect x="14" y="54" width="0.9" height="0.9" fill="${d2}"/><rect x="67" y="6" width="0.9" height="0.9" fill="${d1}"/>
      </svg>`;
      return {
        backgroundImage: encodeSvg(svg),
        backgroundSize: '96px 96px',
        backgroundRepeat: 'repeat',
      };
    }
    case 'cotton-paper': {
      const s1 = hexToRgba(isLight ? '#78716C' : '#E7E5E4', isLight ? 0.08 : 0.08);
      const s2 = hexToRgba(textHex, isLight ? 0.045 : 0.05);
      return {
        backgroundImage: [
          `repeating-linear-gradient(0deg, ${s1} 0px, ${s1} 1px, transparent 1px, transparent 5px)`,
          `repeating-linear-gradient(90deg, ${s2} 0px, ${s2} 1px, transparent 1px, transparent 6px)`,
          `radial-gradient(circle at 25% 35%, ${s1} 0%, transparent 45%)`,
        ].join(', '),
        backgroundSize: '100% 100%, 100% 100%, 360px 360px',
        backgroundRepeat: 'repeat',
      };
    }
    case 'linen-weave': {
      const w1 = hexToRgba(ink, isLight ? 0.08 : 0.09);
      const w2 = hexToRgba(ink, isLight ? 0.05 : 0.06);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        <path d="M0 3h24M0 9h24M0 15h24M0 21h24" stroke="${w1}" stroke-width="0.9"/>
        <path d="M3 0v24M9 0v24M15 0v24M21 0v24" stroke="${w2}" stroke-width="0.9"/>
        <rect x="2" y="2" width="2" height="2" fill="${w2}"/>
        <rect x="14" y="8" width="2" height="2" fill="${w2}"/>
        <rect x="8" y="14" width="2" height="2" fill="${w2}"/>
        <rect x="20" y="20" width="2" height="2" fill="${w2}"/>
      </svg>`;
      return {
        backgroundImage: encodeSvg(svg),
        backgroundSize: '24px 24px',
        backgroundRepeat: 'repeat',
      };
    }
    default:
      return null;
  }
}

export interface SlideBackgroundStyleInput {
  background?: string;
  backgroundPattern?: string;
  backgroundOpacity?: number;
  backgroundLegibilityGuard?: boolean;
  backgroundImage?: string;
  backgroundImageFit?: BackgroundImageFit;
  backgroundImageOpacity?: number;
  backgroundImagePosition?: BackgroundImagePosition;
  backgroundImageBrightness?: number;
  backgroundImageContrast?: number;
  backgroundImageBlur?: number;
  backgroundImageGrayscale?: boolean;
  backgroundImageScale?: number;
  bgHex: string;
  accentHex: string;
  textHex: string;
}

export interface ResolvedSlideBackgroundLayers {
  hasBackground: boolean;
  hasCustomImage: boolean;
  effectiveOpacity: number;
  legibilityGuard: boolean;
  imageStyle: React.CSSProperties | null;
  gradientStyle: React.CSSProperties | null;
  patternStyle: React.CSSProperties | null;
  scrimStyle: React.CSSProperties | null;
}

function isSafeBackgroundImageUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^blob:/i.test(trimmed)) return trimmed;
  return null;
}

function clampNum(val: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function resolveBackgroundImageCss(input: SlideBackgroundStyleInput): React.CSSProperties | null {
  const safeUrl = isSafeBackgroundImageUrl(input.backgroundImage);
  if (!safeUrl) return null;

  const fit: BackgroundImageFit = input.backgroundImageFit || DEFAULT_BG_IMAGE_FIT;
  const position: BackgroundImagePosition = input.backgroundImagePosition || DEFAULT_BG_IMAGE_POSITION;
  const opacityPct = Math.round(
    clampNum(input.backgroundImageOpacity, MIN_BG_IMAGE_OPACITY, MAX_BG_IMAGE_OPACITY, DEFAULT_BG_IMAGE_OPACITY)
  );
  const brightness = Math.round(
    clampNum(input.backgroundImageBrightness, MIN_BG_IMAGE_BRIGHTNESS, MAX_BG_IMAGE_BRIGHTNESS, DEFAULT_BG_IMAGE_BRIGHTNESS)
  );
  const contrast = Math.round(
    clampNum(input.backgroundImageContrast, MIN_BG_IMAGE_CONTRAST, MAX_BG_IMAGE_CONTRAST, DEFAULT_BG_IMAGE_CONTRAST)
  );
  const blur = Math.round(
    clampNum(input.backgroundImageBlur, MIN_BG_IMAGE_BLUR, MAX_BG_IMAGE_BLUR, DEFAULT_BG_IMAGE_BLUR)
  );
  const scale = Math.round(
    clampNum(input.backgroundImageScale, MIN_BG_IMAGE_SCALE, MAX_BG_IMAGE_SCALE, DEFAULT_BG_IMAGE_SCALE)
  );
  const grayscale = Boolean(input.backgroundImageGrayscale);

  const cssPos = BACKGROUND_POSITION_CSS[position] || '50% 50%';
  const escapedUrl = safeUrl.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

  let backgroundSize = 'cover';
  let transform: string | undefined = undefined;
  const scaleRatio = scale / 100;

  if (fit === 'cover') {
    backgroundSize = 'cover';
    if (scale !== 100) {
      transform = `scale(${scaleRatio.toFixed(3)})`;
    }
  } else if (fit === 'contain') {
    backgroundSize = 'contain';
    if (scale !== 100) {
      transform = `scale(${scaleRatio.toFixed(3)})`;
    }
  } else {
    // 'center': proportional centered graphic/photo that scales identically across 16:9, 9:16, and mini previews
    const pct = Math.max(20, Math.min(200, Math.round(62 * scaleRatio)));
    backgroundSize = `${pct}% auto`;
  }

  const filters: string[] = [];
  if (brightness !== 100) filters.push(`brightness(${brightness}%)`);
  if (contrast !== 100) filters.push(`contrast(${contrast}%)`);
  if (blur > 0) filters.push(`blur(${blur}px)`);
  if (grayscale) filters.push('grayscale(100%)');

  // Extend slightly outside frame when blurred so soft edges never show pale halos
  const bleed = blur > 0 ? Math.ceil(blur * 2) : 0;

  return {
    top: bleed > 0 ? `-${bleed}px` : '0',
    right: bleed > 0 ? `-${bleed}px` : '0',
    bottom: bleed > 0 ? `-${bleed}px` : '0',
    left: bleed > 0 ? `-${bleed}px` : '0',
    backgroundImage: `url("${escapedUrl}")`,
    backgroundSize,
    backgroundPosition: cssPos,
    backgroundRepeat: 'no-repeat',
    opacity: opacityPct / 100,
    ...(filters.length > 0 ? { filter: filters.join(' ') } : {}),
    ...(transform ? { transform, transformOrigin: cssPos } : {}),
  };
}

export function resolveSlideBackgroundLayers(input: SlideBackgroundStyleInput): ResolvedSlideBackgroundLayers {
  const {
    background,
    backgroundPattern,
    backgroundOpacity,
    backgroundLegibilityGuard,
    bgHex,
    accentHex,
    textHex,
  } = input;

  const isLight = isLightHex(bgHex || '#FFFFFF');
  const clampedOpacity =
    typeof backgroundOpacity === 'number' && Number.isFinite(backgroundOpacity)
      ? Math.max(MIN_BG_OPACITY, Math.min(MAX_BG_OPACITY, Math.round(backgroundOpacity)))
      : DEFAULT_BG_OPACITY;
  const opacityFactor = clampedOpacity / 100;
  const guardEnabled = backgroundLegibilityGuard !== false;

  const imageStyle = resolveBackgroundImageCss(input);
  const grad = resolveGradientCss(background, bgHex, accentHex, isLight);
  const pat = resolvePatternCss(backgroundPattern, textHex, accentHex, isLight);
  const hasCustomImage = Boolean(imageStyle);
  const hasBackground = Boolean(imageStyle || grad || pat);

  // Adaptive scrim keeps typography readable across bright/dark themes even at high intensity or on photos
  let scrimStyle: React.CSSProperties | null = null;
  if (hasBackground && guardEnabled) {
    let scrimAlpha: number;
    if (hasCustomImage) {
      const imgOp = typeof imageStyle?.opacity === 'number' ? imageStyle.opacity : 0.8;
      scrimAlpha = Math.min(0.68, 0.2 + imgOp * 0.42);
    } else if (grad) {
      scrimAlpha = Math.min(0.46, 0.14 + opacityFactor * 0.24);
    } else {
      scrimAlpha = Math.min(0.28, 0.08 + opacityFactor * 0.14);
    }
    scrimStyle = {
      background: `radial-gradient(ellipse 84% 78% at 50% 50%, ${hexToRgba(
        bgHex,
        scrimAlpha
      )} 0%, ${hexToRgba(bgHex, hasCustomImage ? scrimAlpha * 0.65 : scrimAlpha * 0.4)} 100%)`,
    };
  }

  return {
    hasBackground,
    hasCustomImage,
    effectiveOpacity: clampedOpacity,
    legibilityGuard: guardEnabled,
    imageStyle,
    gradientStyle: grad
      ? {
          ...grad,
          opacity: opacityFactor,
        }
      : null,
    patternStyle: pat
      ? {
          ...pat,
          opacity: opacityFactor,
        }
      : null,
    scrimStyle,
  };
}

function cssPropsToInlineString(style: React.CSSProperties): string {
  const parts: string[] = [];
  if (style.top !== undefined) parts.push(`top:${style.top}`);
  if (style.right !== undefined) parts.push(`right:${style.right}`);
  if (style.bottom !== undefined) parts.push(`bottom:${style.bottom}`);
  if (style.left !== undefined) parts.push(`left:${style.left}`);
  if (style.backgroundImage) parts.push(`background-image:${style.backgroundImage}`);
  if (style.background) parts.push(`background:${style.background}`);
  if (style.backgroundSize) parts.push(`background-size:${style.backgroundSize}`);
  if (style.backgroundRepeat) parts.push(`background-repeat:${style.backgroundRepeat}`);
  if (style.backgroundPosition) parts.push(`background-position:${style.backgroundPosition}`);
  if (typeof style.opacity === 'number') parts.push(`opacity:${style.opacity}`);
  if (style.filter) parts.push(`filter:${style.filter}`);
  if (style.transform) parts.push(`transform:${style.transform}`);
  if (style.transformOrigin) parts.push(`transform-origin:${style.transformOrigin}`);
  return parts.join(';');
}

export function renderExportedSlideBackgroundHtml(input: SlideBackgroundStyleInput): string {
  const resolved = resolveSlideBackgroundLayers(input);
  if (!resolved.hasBackground) return '';

  const layers: string[] = [];
  if (resolved.imageStyle) {
    layers.push(
      `<div class="slide-bg-image-layer" aria-hidden="true" style="position:absolute;pointer-events:none;z-index:0;${cssPropsToInlineString(
        resolved.imageStyle
      )}"></div>`
    );
  }
  if (resolved.gradientStyle) {
    layers.push(
      `<div class="slide-bg-layer" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;z-index:0;${cssPropsToInlineString(
        resolved.gradientStyle
      )}"></div>`
    );
  }
  if (resolved.patternStyle) {
    layers.push(
      `<div class="slide-bg-pattern-layer" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;z-index:0;${cssPropsToInlineString(
        resolved.patternStyle
      )}"></div>`
    );
  }
  if (resolved.scrimStyle) {
    layers.push(
      `<div class="slide-bg-scrim-layer" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;z-index:1;${cssPropsToInlineString(
        resolved.scrimStyle
      )}"></div>`
    );
  }
  return layers.join('\n');
}
