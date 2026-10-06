import React, { useRef, useState, useEffect } from 'react';
import { SlideData, ThemeId } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { SlideRenderer } from './SlideRenderer';

interface SlideThumbnailProps {
  slide: SlideData;
  themeId?: ThemeId;
  className?: string;
  isActive?: boolean;
}

// 1920x1080 슬라이드를 작은 썸네일 박스 안에 완벽한 16:9 비율로 스케일링하여 렌더링
export const SlideThumbnail: React.FC<SlideThumbnailProps> = React.memo(({
  slide,
  themeId = 'deep-mission',
  className = '',
  isActive = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0.15);
  const currentTheme = SLIDE_THEMES[themeId] || SLIDE_THEMES['deep-mission'];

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
      className={`relative w-full aspect-video rounded-md overflow-hidden bg-[#0c0d0f] select-none pointer-events-none transition-all ${
        isActive 
          ? 'border-2 border-[#c8a97e] shadow-lg ring-1 ring-[#c8a97e]/30' 
          : 'border border-white/[0.08] shadow-xs'
      } ${className}`}
    >
      <div
        className="absolute top-0 left-0 w-[1920px] h-[1080px] origin-top-left pointer-events-none"
        style={{
          transform: `scale(${scale})`,
          width: '1920px',
          height: '1080px',
        }}
      >
        <SlideRenderer slide={slide} currentTheme={currentTheme} />
      </div>

      {/* 미묘한 선택 하이라이트 글래스 오버레이 */}
      {isActive && (
        <div className="absolute inset-0 border border-[#c8a97e]/40 rounded-md pointer-events-none bg-[#c8a97e]/5" />
      )}
    </div>
  );
});
