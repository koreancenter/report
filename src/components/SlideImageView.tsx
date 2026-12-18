import React, { useState, useCallback } from 'react';
import { SlideImage, SlideTheme } from '../types';
import { Image as ImageIcon, Sparkles } from 'lucide-react';
import { analyzeImageAspect, ImageAspectAnalysis, LuxuryFramingMode } from '../utils/luxuryImageEffects';

export interface SlideImageViewProps {
  image: SlideImage;
  currentTheme: SlideTheme;
  className?: string;
  imageClassName?: string;
  showCaption?: boolean;
  maxHeight?: string;
  framingMode?: LuxuryFramingMode;
  showAspectBadge?: boolean;
}

export const SlideImageView = React.memo(function SlideImageView({
  image,
  currentTheme,
  className = '',
  imageClassName = '',
  showCaption = true,
  maxHeight = 'max-h-[500px]',
  framingMode = 'ambient-blur',
  showAspectBadge = false
}: SlideImageViewProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [aspectAnalysis, setAspectAnalysis] = useState<ImageAspectAnalysis | null>(null);

  const handleImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const target = e.currentTarget;
    if (target.naturalWidth && target.naturalHeight) {
      const analysis = analyzeImageAspect(target.naturalWidth, target.naturalHeight);
      setAspectAnalysis(analysis);
    }
    setIsLoading(false);
  }, []);

  const handleImageError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  if (hasError) {
    return (
      <div
        className={`w-full ${maxHeight} min-h-[160px] rounded-lg ${currentTheme.cardBg} flex flex-col items-center justify-center p-8 text-center ${className}`}
        style={{ backgroundColor: currentTheme.previewColors?.card }}
      >
        <ImageIcon className={`w-9 h-9 mb-3 opacity-35 ${currentTheme.accent}`} />
        <p className="text-base font-medium opacity-75 mb-1 leading-relaxed">{image.alt || '이미지를 불러올 수 없습니다'}</p>
        <p className="text-xs opacity-40 truncate max-w-xs">{image.url}</p>
      </div>
    );
  }

  const isCoverMode = framingMode === 'cinematic-fill';

  return (
    <figure className={`flex flex-col items-center justify-center w-full h-full relative group ${className}`}>
      {/* Borderless Editorial Frame Container */}
      <div 
        className={`w-full h-full ${maxHeight} rounded-md ${currentTheme.cardBg} overflow-hidden flex items-center justify-center relative shadow-[0_18px_48px_rgba(0,0,0,0.45)] transition-all duration-300`}
        style={{ backgroundColor: currentTheme.previewColors?.card }}
      >
        {/* 1. Loading Skeleton */}
        {isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/15 dark:bg-white/5">
            <ImageIcon className="w-8 h-8 opacity-45 text-[#9E9A92]" />
          </div>
        )}

        {/* 2. Ambient Bokeh Reflection Layer (Dual-layer Backdrop) */}
        {!isCoverMode && (
          <>
            <img
              src={image.url}
              alt=""
              aria-hidden="true"
              className={`absolute -inset-6 w-[calc(100%+48px)] h-[calc(100%+48px)] object-cover pointer-events-none transform-gpu scale-135 filter blur-3xl saturate-125 opacity-35 transition-opacity duration-700 select-none ${
                isLoading ? 'opacity-0' : 'opacity-35'
              }`}
            />
            <div className="absolute inset-0 bg-black/25 dark:bg-black/40 backdrop-blur-[1px] pointer-events-none z-1" />
            <div className="absolute inset-0 shadow-[inset_0_0_60px_rgba(0,0,0,0.55)] pointer-events-none z-2" />
          </>
        )}

        {/* 3. Foreground High-Resolution Master Image */}
        <div className="relative z-10 w-full h-full flex items-center justify-center p-2 md:p-3">
          <img
            src={image.url}
            alt={image.alt || 'Slide visual'}
            loading="lazy"
            decoding="async"
            onLoad={handleImageLoad}
            onError={handleImageError}
            className={`transition-all duration-500 ease-out group-hover:scale-[1.015] ${
              isCoverMode
                ? 'w-full h-full object-cover'
                : 'max-w-full max-h-full object-contain rounded-[4px] drop-shadow-[0_16px_36px_rgba(0,0,0,0.45)]'
            } ${imageClassName} ${isLoading ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
          />
        </div>

        {/* 4. Subtle Aspect Ratio Tag on Hover */}
        {aspectAnalysis && (showAspectBadge || aspectAnalysis.isPortrait || aspectAnalysis.isSquare) && (
          <div className="absolute bottom-3 left-3 z-20 pointer-events-none select-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-[#121215]/90 border border-white/15 text-[11px] text-[#F2EFE9]">
              <Sparkles className="w-3 h-3 text-[#DFD6C7]" />
              <span className="text-[#DFD6C7] font-medium">{aspectAnalysis.label}</span>
              <span className="opacity-50">·</span>
              <span className="text-[#C8C3B8]">에지 최적화</span>
            </div>
          </div>
        )}
      </div>

      {/* Caption in Refined Editorial Style */}
      {showCaption && image.alt && (
        <figcaption className="mt-3.5 text-[14px] tracking-[0.06em] opacity-60 text-center leading-relaxed truncate max-w-full">
          {image.alt}
        </figcaption>
      )}
    </figure>
  );
});

export function parseMarkdownImageToken(str: string): SlideImage | null {
  const match = str.match(/^!\[(.*?)\]\((.*?)\)$/);
  if (match) {
    return { alt: match[1]?.trim() || '', url: match[2]?.trim() || '', caption: match[1]?.trim() || undefined };
  }
  return null;
}
