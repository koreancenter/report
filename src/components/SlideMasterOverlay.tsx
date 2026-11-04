import React from 'react';
import { SlideMasterConfig, SlideTheme } from '../types';
import { formatMasterPageNumber } from '../utils/masterUtils';

export interface SlideMasterOverlayProps {
  masterConfig?: SlideMasterConfig;
  slideIndex: number;
  totalSlides: number;
  isCover?: boolean;
  currentTheme: SlideTheme;
}

export const SlideMasterOverlay = React.memo(function SlideMasterOverlay({
  masterConfig,
  slideIndex,
  totalSlides,
  isCover = false,
  currentTheme,
}: SlideMasterOverlayProps) {
  if (!masterConfig || !masterConfig.enabled) return null;

  // Cover slide visibility checks
  const canShowLogo = !isCover || masterConfig.showLogoOnCover;
  const canShowPageNumber = (!isCover || masterConfig.showPageNumberOnCover) && masterConfig.pageNumberPosition !== 'none';
  const canShowHeader = (!isCover || masterConfig.showHeaderOnCover) && (Boolean(masterConfig.headerText) || masterConfig.showHeaderLine);
  const canShowFooter = (!isCover || masterConfig.showFooterOnCover) && (Boolean(masterConfig.footerText) || masterConfig.showFooterLine);

  // Position helper classes for 1920x1080 canvas
  const getLogoPositionClass = () => {
    switch (masterConfig.logoPosition) {
      case 'top-left':
        return 'top-[36px] left-[80px]';
      case 'top-right':
        return 'top-[36px] right-[80px]';
      case 'bottom-right':
        return 'bottom-[30px] right-[80px]';
      case 'bottom-left':
      default:
        return 'bottom-[30px] left-[80px]';
    }
  };

  const getPageNumberPositionClass = () => {
    switch (masterConfig.pageNumberPosition) {
      case 'top-left':
        return 'top-[36px] left-[80px]';
      case 'top-right':
        return 'top-[36px] right-[80px]';
      case 'bottom-left':
        return 'bottom-[30px] left-[80px]';
      case 'bottom-center':
        return 'bottom-[30px] left-1/2 -translate-x-1/2 text-center';
      case 'bottom-right':
      default:
        return 'bottom-[30px] right-[80px] text-right';
    }
  };

  const formattedPageNum = formatMasterPageNumber(
    slideIndex + 1,
    totalSlides,
    masterConfig.pageNumberFormat
  );

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-20 overflow-hidden font-sans">
      {/* 1. Master Header Line / Text */}
      {canShowHeader && (
        <div className="absolute top-[36px] left-[80px] right-[80px] flex items-center justify-between">
          <div className="text-[13px] font-mono tracking-widest uppercase opacity-40 truncate max-w-[70%]">
            {masterConfig.headerText}
          </div>
          {masterConfig.showHeaderLine && (
            <div className="absolute bottom-0 left-0 right-0 h-px bg-current opacity-15" />
          )}
        </div>
      )}

      {/* 2. Common Master Logo */}
      {canShowLogo && masterConfig.logoType !== 'none' && (
        <div 
          className={`absolute flex items-center gap-3 transition-opacity ${getLogoPositionClass()}`}
          style={{ opacity: masterConfig.logoOpacity }}
        >
          {masterConfig.logoType === 'image' && masterConfig.logoUrl ? (
            <img 
              src={masterConfig.logoUrl} 
              alt="Slide Master Logo" 
              style={{ height: `${masterConfig.logoHeight}px`, maxHeight: '80px', width: 'auto' }}
              className="object-contain"
            />
          ) : masterConfig.logoType === 'text' && masterConfig.logoText ? (
            <span 
              className="font-bold tracking-[0.25em] text-[15px] uppercase font-mono"
              style={{ fontSize: `${Math.max(12, Math.round(masterConfig.logoHeight * 0.65))}px` }}
            >
              {masterConfig.logoText}
            </span>
          ) : null}
        </div>
      )}

      {/* 3. Page Number Indicator */}
      {canShowPageNumber && (
        <div 
          className={`absolute text-[15px] font-mono font-medium tracking-widest opacity-45 transition-opacity ${getPageNumberPositionClass()}`}
        >
          <span>{formattedPageNum}</span>
        </div>
      )}

      {/* 4. Master Footer Line / Confidential Note */}
      {canShowFooter && (
        <div className="absolute bottom-[28px] left-[80px] right-[80px]">
          {masterConfig.showFooterLine && (
            <div className="w-full h-px bg-current opacity-15 mb-2.5" />
          )}
          {masterConfig.footerText && (
            <div className="text-[12px] font-mono tracking-wider opacity-35 text-center truncate">
              {masterConfig.footerText}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
