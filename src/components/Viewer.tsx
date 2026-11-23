import React, { useState, useEffect, useRef } from 'react';
import { SlideData, ThemeId, ExporterConfig } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { SlideRenderer } from './SlideRenderer';
import { parseMarkdownToSlides } from '../parser';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { 
  createSlideVariants, 
  getSlideTransitionConfig 
} from '../utils/transitionVariants';

import { getStudioToneFromTheme } from '../utils/studioTheme';

interface ViewerProps {
  markdown: string;
  themeId: ThemeId;
  exportConfig?: ExporterConfig;
}

export function Viewer({ markdown, themeId, exportConfig }: ViewerProps) {
  const [slides, setSlides] = useState<SlideData[]>([]);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const [direction, setDirection] = useState(1); // 1 for forward, -1 for backward
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scaleFactor, setScaleFactor] = useState<number>(0.5);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentTheme = SLIDE_THEMES[themeId] || SLIDE_THEMES['sejong-editorial'];
  const studioTone = getStudioToneFromTheme(currentTheme);

  const transitionType = exportConfig?.transition || 'slide';
  const animationSpeed = exportConfig?.animationSpeed || 'normal';
  const transitionMode = exportConfig?.transitionMode || 'popLayout';

  useEffect(() => {
    setSlides(parseMarkdownToSlides(markdown));
  }, [markdown]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const resizeSlides = () => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    const containerWidth = container.clientWidth - (isFullscreen ? 0 : 32);
    const containerHeight = container.clientHeight - (isFullscreen ? 0 : 32);

    const targetRatio = 1920 / 1080;
    const containerRatio = containerWidth / containerHeight;

    let bestScale = 1;
    if (containerRatio > targetRatio) {
      bestScale = containerHeight / 1080;
    } else {
      bestScale = containerWidth / 1920;
    }

    setScaleFactor(bestScale > 0 ? bestScale : 0.5);
  };

  useEffect(() => {
    resizeSlides();
    let resizeTimer: NodeJS.Timeout;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resizeSlides, 100);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimer);
    };
  }, [isFullscreen]);

  const changeSlide = (newIdx: number | ((prev: number) => number)) => {
    setCurrentSlideIdx((prev) => {
      const next = typeof newIdx === 'function' ? newIdx(prev) : newIdx;
      if (next > prev) setDirection(1);
      else if (next < prev) setDirection(-1);
      return next;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        changeSlide((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        changeSlide((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length]);

  const lastWheelTimeRef = useRef<number>(0);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) {
        return;
      }

      if (Math.abs(e.deltaY) < 15) return;

      const now = Date.now();
      if (now - lastWheelTimeRef.current < 350) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      lastWheelTimeRef.current = now;

      if (e.deltaY > 0) {
        changeSlide((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.deltaY < 0) {
        changeSlide((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [slides.length]);

  if (slides.length === 0) {
    return (
      <div
        data-studio-tone={studioTone}
        className="w-screen h-screen flex flex-col items-center justify-center bg-[var(--studio-bg)] text-[var(--studio-ink)]"
      >
        <div className="w-7 h-7 rounded-full border-2 border-[var(--studio-accent)] border-t-transparent animate-spin mb-4" />
        <p className="text-sm text-[var(--studio-ink-secondary)]">슬라이드를 불러오는 중입니다...</p>
      </div>
    );
  }

  const activeSlide = slides[currentSlideIdx];
  const progressPercent = slides.length > 1 ? (currentSlideIdx / (slides.length - 1)) * 100 : 100;

  return (
    <div
      data-studio-tone={studioTone}
      className="group/viewer relative w-screen h-screen flex flex-col bg-[var(--studio-bg)] text-[var(--studio-ink)] overflow-hidden"
    >
      <div
        ref={containerRef}
        style={{ backgroundImage: isFullscreen ? undefined : 'var(--studio-stage-vignette)' }}
        className="flex-1 flex items-center justify-center relative p-0 md:p-6 overflow-hidden"
      >
        <div
          className={`absolute pointer-events-auto select-none overflow-hidden transition-all duration-200 ${
            isFullscreen ? 'rounded-none' : 'rounded-[2px] ring-1 ring-[var(--studio-border-strong)]'
          }`}
          style={{
            width: '1920px',
            height: '1080px',
            transform: `translate(-50%, -50%) scale(${scaleFactor})`,
            left: '50%',
            top: '50%',
            transformOrigin: 'center center',
            boxShadow: isFullscreen ? 'none' : 'var(--studio-canvas-shadow)'
          }}
        >
          <AnimatePresence mode={transitionMode} custom={direction} initial={false}>
            <motion.div
              key={currentSlideIdx}
              custom={direction}
              variants={createSlideVariants(transitionType)}
              initial="enter"
              animate="center"
              exit="exit"
              transition={getSlideTransitionConfig(transitionType, animationSpeed)}
              className="absolute inset-0 w-full h-full will-change-transform"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transformStyle: 'preserve-3d'
              }}
            >
              <SlideRenderer
                slide={activeSlide}
                currentTheme={currentTheme}
                slideIndex={currentSlideIdx}
                totalSlides={slides.length}
                masterConfig={exportConfig?.masterConfig}
                onNavigateToSlide={changeSlide}
                allSlides={slides}
                fontSetId={exportConfig?.fontSetId}
              />

              {(!exportConfig?.masterConfig || !exportConfig.masterConfig.enabled) && (
                <div className="absolute bottom-[35px] left-[100px] right-[100px] flex items-center justify-between text-[16px] opacity-40 tracking-wider uppercase pointer-events-none select-none">
                  <span>{currentTheme.name}</span>
                  <span className="font-mono font-bold">
                    {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                  </span>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Anchored Legible Viewer Footer Bar */}
      <div className="relative h-11 px-4 sm:px-6 bg-[var(--studio-surface)] border-t border-[var(--studio-border)] flex items-center justify-between text-xs select-none shrink-0">
        <div
          className="absolute top-0 left-0 h-[2px] bg-[var(--studio-accent)] transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />

        <div className="text-[11.5px] text-[var(--studio-ink-secondary)] truncate max-w-[50%]">
          {activeSlide?.title || currentTheme.name}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="px-2 text-[11.5px] text-[var(--studio-ink-muted)] font-mono tabular-nums">
            <span className="text-[var(--studio-ink)] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
            <span className="opacity-45 mx-1">/</span>
            <span>{String(slides.length).padStart(2, '0')}</span>
          </div>

          <button
            type="button"
            onClick={() => changeSlide((prev) => Math.max(0, prev - 1))}
            disabled={currentSlideIdx === 0}
            className="w-8 h-8 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-30 transition-colors cursor-pointer"
            title="이전 슬라이드 (←)"
            aria-label="이전 슬라이드"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => changeSlide((prev) => Math.min(slides.length - 1, prev + 1))}
            disabled={currentSlideIdx === slides.length - 1}
            className="w-8 h-8 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-30 transition-colors cursor-pointer"
            title="다음 슬라이드 (→)"
            aria-label="다음 슬라이드"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="w-8 h-8 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
            title={isFullscreen ? '전체화면 종료 (F)' : '전체화면 (F)'}
            aria-label={isFullscreen ? '전체화면 종료' : '전체화면'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
