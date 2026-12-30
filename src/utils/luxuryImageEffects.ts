import type { CSSProperties } from 'react';

/**
 * Luxury Image Effects & Automatic Aspect Ratio Optimization Utility
 * 
 * Provides:
 * 1. Aspect ratio detection (16:9 cinematic, 4:3 standard, 1:1 square, 3:4 portrait, 9:16 tall, panoramic)
 * 2. Dual-layer ambient bokeh reflection backdrop generation
 * 3. Soft edge feathering and inner vignette scrims via CSS backdrop-filter & drop-shadows
 * 4. Adaptive layout framing recommendations to maintain ultra-luxury aesthetics across any photo dimension
 */

export type ImageAspectRatioCategory = 
  | '16:9-wide'
  | '4:3-standard'
  | '1:1-square'
  | '3:4-portrait'
  | '9:16-tall'
  | 'panoramic';

export type ImageOrientation = 'landscape' | 'square' | 'portrait';

export type LuxuryFramingMode = 'ambient-blur' | 'cinematic-fill' | 'crisp-contain';

export interface ImageAspectAnalysis {
  ratio: number;
  width?: number;
  height?: number;
  category: ImageAspectRatioCategory;
  orientation: ImageOrientation;
  label: string;
  recommendedFraming: LuxuryFramingMode;
  suggestedHeightClass: string;
  isWide: boolean;
  isPortrait: boolean;
  isSquare: boolean;
}

/**
 * Analyzes dimensions or ratio to determine the exact aspect category and luxury framing profile
 */
export function analyzeImageAspect(width: number, height: number): ImageAspectAnalysis {
  if (!width || !height || height <= 0 || width <= 0) {
    return {
      ratio: 16 / 9,
      category: '16:9-wide',
      orientation: 'landscape',
      label: '16:9 와이드',
      recommendedFraming: 'ambient-blur',
      suggestedHeightClass: 'max-h-[520px]',
      isWide: true,
      isPortrait: false,
      isSquare: false
    };
  }

  const ratio = width / height;

  if (ratio >= 2.1) {
    return {
      ratio,
      width,
      height,
      category: 'panoramic',
      orientation: 'landscape',
      label: '파노라마 와이드',
      recommendedFraming: 'ambient-blur',
      suggestedHeightClass: 'max-h-[380px]',
      isWide: true,
      isPortrait: false,
      isSquare: false
    };
  }

  if (ratio >= 1.55) {
    return {
      ratio,
      width,
      height,
      category: '16:9-wide',
      orientation: 'landscape',
      label: '16:9 시네마틱',
      recommendedFraming: 'ambient-blur',
      suggestedHeightClass: 'max-h-[540px]',
      isWide: true,
      isPortrait: false,
      isSquare: false
    };
  }

  if (ratio >= 1.2) {
    return {
      ratio,
      width,
      height,
      category: '4:3-standard',
      orientation: 'landscape',
      label: '4:3 에디토리얼',
      recommendedFraming: 'ambient-blur',
      suggestedHeightClass: 'max-h-[500px]',
      isWide: true,
      isPortrait: false,
      isSquare: false
    };
  }

  if (ratio >= 0.88) {
    return {
      ratio,
      width,
      height,
      category: '1:1-square',
      orientation: 'square',
      label: '1:1 정방형',
      recommendedFraming: 'ambient-blur',
      suggestedHeightClass: 'max-h-[480px]',
      isWide: false,
      isPortrait: false,
      isSquare: true
    };
  }

  if (ratio >= 0.68) {
    return {
      ratio,
      width,
      height,
      category: '3:4-portrait',
      orientation: 'portrait',
      label: '3:4 세로 인물',
      recommendedFraming: 'ambient-blur',
      suggestedHeightClass: 'max-h-[560px]',
      isWide: false,
      isPortrait: true,
      isSquare: false
    };
  }

  return {
    ratio,
    width,
    height,
    category: '9:16-tall',
    orientation: 'portrait',
    label: '9:16 롱 포트레이트',
    recommendedFraming: 'ambient-blur',
    suggestedHeightClass: 'max-h-[580px]',
    isWide: false,
    isPortrait: true,
    isSquare: false
  };
}

/**
 * Returns tailored CSS classes and inline style configurations for the ambient bokeh reflection layer
 */
export function getLuxuryBackdropStyles(options?: {
  blurRadius?: number;
  opacity?: number;
  saturation?: number;
  scale?: number;
}) {
  const {
    blurRadius = 32,
    opacity = 0.42,
    saturation = 1.3,
    scale = 1.3
  } = options || {};

  return {
    backdropContainerClass: 'relative overflow-hidden w-full h-full flex items-center justify-center select-none',
    ambientImageClass: 'absolute -inset-6 w-[calc(100%+48px)] h-[calc(100%+48px)] object-cover pointer-events-none transform-gpu will-change-transform transition-opacity duration-700',
    ambientImageStyle: {
      filter: `blur(${blurRadius}px) saturate(${saturation}) brightness(0.9)`,
      transform: `scale(${scale})`,
      opacity
    } as CSSProperties,
    glassScrimClass: 'absolute inset-0 bg-black/20 dark:bg-black/40 backdrop-blur-[2px] pointer-events-none',
    innerVignetteClass: 'absolute inset-0 shadow-[inset_0_0_60px_rgba(0,0,0,0.55)] pointer-events-none z-1',
    foregroundImageClass: 'relative z-10 max-w-full max-h-full object-contain rounded-lg drop-shadow-[0_16px_36px_rgba(0,0,0,0.45)] transition-transform duration-500 ease-out'
  };
}

/**
 * Estimates natural image dimensions from a URL asynchronously if not already known
 */
export function preloadImageDimensions(url: string): Promise<{ width: number; height: number; analysis: ImageAspectAnalysis }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 1920;
      const height = img.naturalHeight || 1080;
      resolve({
        width,
        height,
        analysis: analyzeImageAspect(width, height)
      });
    };
    img.onerror = () => {
      // Fallback 16:9
      resolve({
        width: 1920,
        height: 1080,
        analysis: analyzeImageAspect(1920, 1080)
      });
    };
    img.src = url;
  });
}
