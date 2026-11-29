import { Variants, Transition } from 'motion/react';
import { SlideTransitionType, AnimationSpeed } from '../types';

/**
 * Standard cubic-bezier easing curve for silky, modern presentation deck transitions.
 * Fast acceleration, smooth deceleration, zero overshoot.
 */
export const SLIDE_EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const FADE_EASE_CURVE: [number, number, number, number] = [0.4, 0, 0.2, 1];

/**
 * Get transition duration in seconds based on speed preset
 */
export function getTransitionDuration(speed: AnimationSpeed = 'normal'): number {
  switch (speed) {
    case 'none':
      return 0;
    case 'fast':
      return 0.2;
    case 'slow':
      return 0.52;
    case 'normal':
    default:
      return 0.34;
  }
}

/**
 * Motion transition options generator
 */
export function getSlideTransitionConfig(
  type: SlideTransitionType = 'slide',
  speed: AnimationSpeed = 'normal'
): Transition {
  const duration = getTransitionDuration(speed);
  if (type === 'none' || speed === 'none' || duration === 0) {
    return { duration: 0 };
  }

  if (type === 'fade') {
    return {
      duration,
      ease: FADE_EASE_CURVE
    };
  }

  return {
    duration,
    ease: SLIDE_EASE_CURVE
  };
}

/**
 * Motion variants generator supporting:
 * - 'slide': Directional slide-in & slide-out (smooth horizontal momentum with subtle fade)
 * - 'fade': Cinematic cross-fade dissolve (simultaneous opacity transition)
 * - 'zoom': Editorial scale focus (subtle depth zoom-in / zoom-out)
 * - 'slide-vertical': Vertical presentation slide-in / slide-out
 * - 'none': Instant cut without motion
 */
export function createSlideVariants(
  type: SlideTransitionType = 'slide'
): Variants {
  switch (type) {
    case 'fade':
      return {
        enter: {
          opacity: 0,
          scale: 0.992,
          x: 0,
          y: 0,
          zIndex: 2,
        },
        center: {
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          zIndex: 1,
        },
        exit: {
          opacity: 0,
          scale: 1.008,
          x: 0,
          y: 0,
          zIndex: 0,
        }
      };

    case 'zoom':
      return {
        enter: (dir: number) => ({
          opacity: 0,
          scale: dir > 0 ? 0.92 : 1.08,
          x: 0,
          y: 0,
          zIndex: 2,
        }),
        center: {
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          zIndex: 1,
        },
        exit: (dir: number) => ({
          opacity: 0,
          scale: dir > 0 ? 1.08 : 0.92,
          x: 0,
          y: 0,
          zIndex: 0,
        })
      };

    case 'slide-vertical':
      return {
        enter: (dir: number) => ({
          y: dir > 0 ? '100%' : '-100%',
          opacity: 0.1,
          x: 0,
          scale: 1,
          zIndex: 2,
        }),
        center: {
          y: 0,
          opacity: 1,
          x: 0,
          scale: 1,
          zIndex: 1,
        },
        exit: (dir: number) => ({
          y: dir > 0 ? '-100%' : '100%',
          opacity: 0.1,
          x: 0,
          scale: 1,
          zIndex: 0,
        })
      };

    case 'none':
      return {
        enter: { opacity: 1, x: 0, y: 0, scale: 1 },
        center: { opacity: 1, x: 0, y: 0, scale: 1 },
        exit: { opacity: 1, x: 0, y: 0, scale: 1 }
      };

    case 'slide':
    default:
      return {
        enter: (dir: number) => ({
          x: dir > 0 ? '100%' : '-100%',
          opacity: 0.15,
          y: 0,
          scale: 1,
          zIndex: 2,
        }),
        center: {
          x: 0,
          opacity: 1,
          y: 0,
          scale: 1,
          zIndex: 1,
        },
        exit: (dir: number) => ({
          x: dir > 0 ? '-100%' : '100%',
          opacity: 0.15,
          y: 0,
          scale: 1,
          zIndex: 0,
        })
      };
  }
}

/**
 * Human-readable metadata for transitions
 */
export const TRANSITION_PRESETS: Array<{
  id: SlideTransitionType;
  label: string;
  shortLabel: string;
  description: string;
  iconName: 'slide' | 'fade' | 'zoom' | 'vertical' | 'none';
}> = [
  {
    id: 'slide',
    label: '수평 슬라이드 (Slide In/Out)',
    shortLabel: '슬라이드',
    description: '좌우 방향성을 감지하여 부드럽게 밀려 들어오는 프리미엄 데크 효과',
    iconName: 'slide'
  },
  {
    id: 'fade',
    label: '크로스페이드 (Cross-fade)',
    shortLabel: '크로스페이드',
    description: '이전 슬라이드와 새 슬라이드가 자연스럽게 겹치며 녹아드는 디졸브 효과',
    iconName: 'fade'
  },
  {
    id: 'zoom',
    label: '에디토리얼 줌 (Editorial Zoom)',
    shortLabel: '줌 포커스',
    description: '원근감 있는 스케일 변화로 시선을 집중시키는 갤러리형 효과',
    iconName: 'zoom'
  },
  {
    id: 'slide-vertical',
    label: '수직 슬라이드 (Vertical Slide)',
    shortLabel: '수직 슬라이드',
    description: '상하 방향으로 시원하게 전환되는 스토리보드형 효과',
    iconName: 'vertical'
  },
  {
    id: 'none',
    label: '전환 효과 없음 (Instant Cut)',
    shortLabel: '효과 없음',
    description: '애니메이션 없이 0ms 즉각 전환',
    iconName: 'none'
  }
];

export const SPEED_PRESETS: Array<{
  id: AnimationSpeed;
  label: string;
  durationLabel: string;
}> = [
  { id: 'fast', label: '빠름', durationLabel: '0.2s' },
  { id: 'normal', label: '보통', durationLabel: '0.34s' },
  { id: 'slow', label: '부드럽게', durationLabel: '0.52s' },
  { id: 'none', label: '즉시', durationLabel: '0s' }
];
