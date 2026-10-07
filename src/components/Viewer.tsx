import React, { useState, useEffect, useRef } from 'react';
import { SlideData, ThemeId, ExporterConfig } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { SlideRenderer } from './SlideRenderer';
import { parseMarkdownToSlides } from '../parser';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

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
  
  const currentTheme = SLIDE_THEMES[themeId] || SLIDE_THEMES['deep-mission'];
  
  const transitionType = exportConfig?.transition || 'none';
  const animationSpeed = exportConfig?.animationSpeed || 'normal';
  
  const getDuration = () => {
    switch (animationSpeed) {
      case 'none': return 0;
      case 'fast': return 0.2;
      case 'slow': return 0.8;
      case 'normal':
      default: return 0.4;
    }
  };

  const duration = getDuration();

  const variants = {
    initial: (dir: number) => {
      if (transitionType === 'none') return { opacity: 1, x: 0, scale: 1 };
      if (transitionType === 'fade') return { opacity: 0, x: 0, scale: 1 };
      if (transitionType === 'zoom') return { opacity: 0, scale: 0.9 };
      // slide
      return { opacity: 0, x: dir > 0 ? 50 : -50, scale: 1 };
    },
    animate: { opacity: 1, x: 0, scale: 1 },
    exit: (dir: number) => {
      if (transitionType === 'none') return { opacity: 1, x: 0, scale: 1 };
      if (transitionType === 'fade') return { opacity: 0, x: 0, scale: 1 };
      if (transitionType === 'zoom') return { opacity: 0, scale: 1.1 };
      // slide
      return { opacity: 0, x: dir > 0 ? -50 : 50, scale: 1 };
    }
  };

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
    
    // Get container dimensions minus some padding for safety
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

  // 마우스 휠로 위/아래 슬라이드 이동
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
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#090b0e] text-white">
        <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin mb-4" />
        <p className="text-sm text-[#94a3b8]">슬라이드를 불러오는 중입니다...</p>
      </div>
    );
  }

  const activeSlide = slides[currentSlideIdx];
  const progressPercent = slides.length > 1 ? (currentSlideIdx / (slides.length - 1)) * 100 : 100;

  return (
    <div className="w-screen h-screen flex flex-col bg-[#090b0e] overflow-hidden">
      <div 
        ref={containerRef}
        className="flex-1 flex items-center justify-center relative p-0 md:p-4 overflow-hidden bg-[#0c0d0f]"
      >
        <div 
          className="absolute shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9),0_20px_40px_-15px_rgba(0,0,0,0.7)] rounded-xl ring-1 ring-white/[0.1] border border-white/[0.06] pointer-events-auto select-none overflow-hidden"
          style={{
            width: '1920px',
            height: '1080px',
            transform: `translate(-50%, -50%) scale(${scaleFactor})`,
            left: '50%',
            top: '50%',
            transformOrigin: 'center center'
          }}
        >
          {transitionType === 'none' ? (
            <div key={currentSlideIdx} className="absolute inset-0 duration-0">
              <SlideRenderer slide={activeSlide} currentTheme={currentTheme} />
              
              {/* 마스터 슬라이드 카운터 푸터 */}
              <div className="absolute bottom-[35px] left-[100px] right-[100px] flex items-center justify-between text-[16px] opacity-35 tracking-wider uppercase pointer-events-none select-none">
                <span className={currentTheme.fontClass}>{currentTheme.name}</span>
                <span className={`font-mono font-bold ${currentTheme.fontClass}`}>
                  {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentSlideIdx}
                custom={direction}
                variants={variants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration, ease: "easeInOut" }}
                className="absolute inset-0"
              >
                <SlideRenderer slide={activeSlide} currentTheme={currentTheme} />
                
                {/* 마스터 슬라이드 카운터 푸터 */}
                <div className="absolute bottom-[35px] left-[100px] right-[100px] flex items-center justify-between text-[16px] opacity-35 tracking-wider uppercase pointer-events-none select-none">
                  <span className={currentTheme.fontClass}>{currentTheme.name}</span>
                  <span className={`font-mono font-bold ${currentTheme.fontClass}`}>
                    {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
      <div className={`h-16 shrink-0 bg-[#121316] border-t border-white/[0.07] flex flex-col relative z-20 transition-all duration-500 ${isFullscreen ? 'h-0 overflow-hidden border-t-0 opacity-0' : ''}`}>
        {/* Progress bar */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-white/[0.05]">
          <div 
            className="h-full bg-[#c8a97e] transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        
        <div className="flex-1 flex items-center justify-between px-6 pt-1">
          <div className="text-xs text-stone-400 font-mono tracking-wider">
            <span className="text-[#c8a97e] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span> / {String(slides.length).padStart(2, '0')}
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => changeSlide(prev => Math.max(0, prev - 1))}
              disabled={currentSlideIdx === 0}
              className="p-1.5 rounded-md hover:bg-white/[0.06] text-stone-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => changeSlide(prev => Math.min(slides.length - 1, prev + 1))}
              disabled={currentSlideIdx === slides.length - 1}
              className="p-1.5 rounded-md hover:bg-white/[0.06] text-stone-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div>
            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded-md hover:bg-white/[0.06] text-stone-400 hover:text-white transition-colors"
              title="전체화면 (F)"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
