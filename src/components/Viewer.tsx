import React, { useState, useEffect, useRef } from 'react';
import { SlideData, ThemeId, ExporterConfig } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { SlideRenderer } from './SlideRenderer';
import { MobileCardRenderer } from './MobileCardRenderer';
import { importLegacyMarkdownToSlides } from '../utils/slideJsonUtils';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Loader2, Monitor, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { calculateSlide16x9Scale, calculateSlide9x16Scale } from '../utils/slideUtils';

import { 
  createSlideVariants, 
  getSlideTransitionConfig 
} from '../utils/transitionVariants';

import { getStudioToneFromTheme, loadStudioTheme, STUDIO_THEMES } from '../utils/studioTheme';
import { useSwipeNavigation } from '../hooks/useSwipeNavigation';

interface ViewerProps {
  markdown?: string;
  slides?: SlideData[];
  themeId: ThemeId;
  exportConfig?: ExporterConfig;
}

export function Viewer({ markdown, slides: initialSlides, themeId, exportConfig }: ViewerProps) {
  const [slides, setSlides] = useState<SlideData[]>(() => initialSlides || []);
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const [direction, setDirection] = useState(1); // 1 for forward, -1 for backward
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scaleFactor, setScaleFactor] = useState<number>(0.5);
  const [verticalScaleFactor, setVerticalScaleFactor] = useState<number>(0.35);
  const [viewerOrientation, setViewerOrientation] = useState<'16:9' | '9:16'>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const mode = (params.get('mode') || params.get('ratio') || params.get('view') || '').toLowerCase();
      if (mode === 'vertical' || mode === '9:16' || mode === 'mobile' || mode === 'portrait') {
        return '9:16';
      }
      if (mode === 'horizontal' || mode === '16:9' || mode === 'desktop' || mode === 'landscape') {
        return '16:9';
      }
      if (window.innerWidth < 640 && window.innerHeight > window.innerWidth) {
        return '9:16';
      }
    } catch (_) {}
    return '16:9';
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const studioThemeId = loadStudioTheme();
  const currentTheme = SLIDE_THEMES[themeId] || SLIDE_THEMES[STUDIO_THEMES[studioThemeId].slideThemeId] || SLIDE_THEMES['studio-bw'];
  const studioTone = getStudioToneFromTheme(currentTheme);

  const transitionType = exportConfig?.transition || 'slide';
  const animationSpeed = exportConfig?.animationSpeed || 'normal';
  const transitionMode = exportConfig?.transitionMode || 'popLayout';

  useEffect(() => {
    if (initialSlides && initialSlides.length > 0) {
      setSlides(initialSlides);
    } else if (markdown) {
      setSlides(importLegacyMarkdownToSlides(markdown));
    }
  }, [initialSlides, markdown]);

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

    const containerWidth = Math.max(200, container.clientWidth - (isFullscreen ? 0 : 32));
    const containerHeight = Math.max(200, container.clientHeight - (isFullscreen ? 0 : 32));

    setScaleFactor(calculateSlide16x9Scale(containerWidth, containerHeight));
    setVerticalScaleFactor(calculateSlide9x16Scale(containerWidth, containerHeight));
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

  const swipeHandlers = useSwipeNavigation({
    enabled: slides.length > 0,
    onSwipeLeft: () => changeSlide((prev) => Math.min(slides.length - 1, prev + 1)),
    onSwipeRight: () => changeSlide((prev) => Math.max(0, prev - 1)),
    onTapLeftEdge: () => changeSlide((prev) => Math.max(0, prev - 1)),
    onTapRightEdge: () => changeSlide((prev) => Math.min(slides.length - 1, prev + 1)),
    onSwipeDown: () => {
      if (isFullscreen) toggleFullscreen();
    },
  });

  if (slides.length === 0) {
    return (
      <div
        data-studio-theme={studioThemeId}
        data-studio-tone={studioTone}
        className="w-screen h-screen flex flex-col items-center justify-center bg-[var(--studio-bg)] text-[var(--studio-ink)] gap-3 font-sans"
      >
        <Loader2 className="w-6 h-6 text-[var(--studio-accent)] animate-spin" strokeWidth={1.5} />
        <p className="font-sans text-sm font-medium text-[var(--studio-ink-secondary)]">전시 슬라이드를 준비하고 있습니다</p>
      </div>
    );
  }

  const activeSlide = slides[currentSlideIdx];
  const progressPercent = slides.length > 1 ? (currentSlideIdx / (slides.length - 1)) * 100 : 100;

  return (
    <div
      data-studio-theme={studioThemeId}
      data-studio-tone={studioTone}
      className="group/viewer relative w-screen h-screen flex flex-col bg-[var(--studio-bg)] text-[var(--studio-ink)] overflow-hidden font-sans"
    >
      <div
        ref={containerRef}
        {...swipeHandlers}
        style={{
          backgroundImage: isFullscreen ? undefined : 'var(--studio-stage-vignette)',
          touchAction: 'pan-y',
        }}
        className={`flex-1 flex items-center justify-center relative p-0 md:p-6 overflow-hidden transition-colors duration-200 ${
          isFullscreen ? 'bg-[#050506]' : 'bg-[var(--studio-stage-bg)]'
        }`}
      >
        <div
          className={`absolute pointer-events-auto select-none overflow-hidden transition-all duration-200 ${
            isFullscreen ? 'rounded-none' : viewerOrientation === '9:16' ? 'rounded-[4px] ring-1 ring-[var(--studio-border-strong)]' : 'rounded-[2px] ring-1 ring-[var(--studio-border-strong)]'
          }`}
          style={{
            width: viewerOrientation === '9:16' ? '1080px' : '1920px',
            height: viewerOrientation === '9:16' ? '1920px' : '1080px',
            transform: `translate(-50%, -50%) scale(${
              viewerOrientation === '9:16' ? verticalScaleFactor : scaleFactor
            })`,
            left: '50%',
            top: '50%',
            transformOrigin: 'center center',
            boxShadow: isFullscreen ? 'none' : 'var(--studio-canvas-shadow)'
          }}
        >
          <AnimatePresence mode={transitionMode} custom={direction} initial={false}>
            <motion.div
              key={`${viewerOrientation}-${currentSlideIdx}`}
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
              {viewerOrientation === '9:16' ? (
                <MobileCardRenderer
                  slide={activeSlide}
                  currentTheme={currentTheme}
                  cardIndex={currentSlideIdx}
                  totalCards={slides.length}
                  ratio="9:16"
                  masterConfig={exportConfig?.masterConfig}
                  fontSetId={exportConfig?.fontSetId}
                />
              ) : (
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
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Anchored Sejong Exhibition Viewer Footer Bar */}
      <div className="relative min-h-[56px] pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] px-3 sm:px-6 bg-[var(--studio-surface)] border-t border-[var(--studio-border)] flex items-center justify-between text-[13px] select-none shrink-0">
        <div
          className="absolute top-0 left-0 h-[2px] bg-[var(--studio-accent)] transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />

        <div className="flex items-center gap-2.5 min-w-0 max-w-[48%] sm:max-w-[55%]">
          <span className="font-sans text-[14px] sm:text-[15px] font-semibold tracking-[-0.015em] text-[var(--studio-ink)] truncate">
            {activeSlide?.title || currentTheme.name}
          </span>
          <span className="hidden sm:inline text-[var(--studio-ink-muted)]" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-[13px] font-medium text-[var(--studio-ink-muted)] truncate shrink-0">
            {currentTheme.name.split('(')[0].trim()}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="16:9 가로형 · 9:16 세로형 전환"
            className="inline-flex items-center rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] p-0.5 mr-0.5"
          >
            <button
              type="button"
              onClick={() => setViewerOrientation('16:9')}
              aria-pressed={viewerOrientation === '16:9'}
              title="예배용 16:9 가로 슬라이드"
              className={`min-h-[36px] sm:min-h-0 sm:h-7 px-2 rounded-[1px] inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewerOrientation === '16:9'
                  ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                  : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
              <span className="hidden sm:inline">16:9</span>
            </button>
            <button
              type="button"
              onClick={() => setViewerOrientation('9:16')}
              aria-pressed={viewerOrientation === '9:16'}
              title="카카오톡 공유용 9:16 세로 카드뉴스"
              className={`min-h-[36px] sm:min-h-0 sm:h-7 px-2 rounded-[1px] inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewerOrientation === '9:16'
                  ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                  : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
              <span className="hidden sm:inline">9:16</span>
            </button>
          </div>
          <span className="hidden lg:inline text-[12px] font-mono font-medium text-[var(--studio-ink-muted)] mr-1">
            ← / → · F
          </span>
          <div className="px-1 sm:px-1.5 text-[13px] sm:text-[14px] text-[var(--studio-ink-muted)] font-mono tabular-nums">
            <span className="text-[var(--studio-ink)] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
            <span className="mx-1">/</span>
            <span>{String(slides.length).padStart(2, '0')}</span>
          </div>

          <button
            type="button"
            onClick={() => changeSlide((prev) => Math.max(0, prev - 1))}
            disabled={currentSlideIdx === 0}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 transition-colors cursor-pointer"
            title="이전 슬라이드 (←)"
            aria-label="이전 슬라이드"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => changeSlide((prev) => Math.min(slides.length - 1, prev + 1))}
            disabled={currentSlideIdx === slides.length - 1}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 transition-colors cursor-pointer"
            title="다음 슬라이드 (→)"
            aria-label="다음 슬라이드"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
            title={isFullscreen ? '전체화면 종료 (F)' : '전체화면 (F)'}
            aria-label={isFullscreen ? '전체화면 종료' : '전체화면'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" strokeWidth={1.6} />
            ) : (
              <Maximize2 className="w-4 h-4" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
