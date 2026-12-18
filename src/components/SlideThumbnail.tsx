import React, { useRef, useState, useEffect } from 'react';
import { SlideData, SlideTheme, ThemeId } from '../types';
import { SlideRenderer } from './SlideRenderer';
import { getThemeById } from '../utils/customThemes';

interface SlideThumbnailProps {
  slide: SlideData;
  themeId?: ThemeId;
  currentTheme?: SlideTheme;
  className?: string;
  isActive?: boolean;
  fontSetId?: string;
}

// 1920x1080 슬라이드를 작은 썸네일 박스 안에 완벽한 16:9 비율로 스케일링하여 렌더링
export const SlideThumbnail: React.FC<SlideThumbnailProps> = React.memo(({
  slide,
  themeId = 'sejong-editorial',
  currentTheme: currentThemeProp,
  className = '',
  isActive = false,
  fontSetId
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0.15);
  const currentTheme = currentThemeProp || getThemeById(themeId);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / 1920);
      }
    };

    updateScale();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const width = entry.contentRect.width;
          if (width > 0) {
            setScale(width / 1920);
          }
        }
      });
      resizeObserver.observe(el);
    }

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-video rounded-[2px] overflow-hidden ${currentTheme.bg} select-none pointer-events-none transition-all ${
        isActive 
          ? 'opacity-100' 
          : 'opacity-90 group-hover:opacity-100'
      } ${className}`}
      style={{
        backgroundColor: currentTheme.previewColors?.bg,
        color: currentTheme.previewColors?.text,
      }}
    >
      <div
        className="absolute top-0 left-0 w-[1920px] h-[1080px] origin-top-left pointer-events-none"
        style={{
          transform: `scale(${scale})`,
          width: '1920px',
          height: '1080px',
        }}
      >
        <SlideRenderer slide={slide} currentTheme={currentTheme} fontSetId={fontSetId} />
      </div>
    </div>
  );
});
