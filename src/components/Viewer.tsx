import React, { useState, useEffect, useRef } from 'react';
import { SlideData, ThemeId, ExporterConfig } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { SlideRenderer } from './SlideRenderer';
import { parseMarkdownToSlides } from '../parser';
import { calculateSlide16x9Scale } from '../utils/slideUtils';
import { ChevronLeft, ChevronRight, Maximize2, Scan } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { applyCuratedTypography } from '../utils/typography';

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
  const [isEdgeToEdge, setIsEdgeToEdge] = useState(true);
  const [scaleFactor, setScaleFactor] = useState<number>(0.5);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const currentTheme = SLIDE_THEMES[themeId] || SLIDE_THEMES['deep-mission'];
  
  const transitionType = exportConfig?.transition || 'none';
  const animationSpeed = exportConfig?.animationSpeed || 'normal';
  
  const getDuration = () => {
    if (exportConfig?.transitionDuration !== undefined) {
      return exportConfig.transitionDuration;
    }
    switch (animationSpeed) {
      case 'none': return 0;
      case 'fast': return 0.2;
      case 'slow': return 0.8;
      case 'normal':
      default: return 0.35;
    }
  };

  const duration = getDuration();

  const variants = {
    initial: (dir: number) => {
      if (transitionType === 'none') return { opacity: 1, x: 0, y: 0, scale: 1 };
      if (transitionType === 'fade') return { opacity: 0, x: 0, y: 0, scale: 1 };
      if (transitionType === 'zoom') return { opacity: 0, scale: 0.95, x: 0, y: 0 };
      if (transitionType === 'rise') return { opacity: 0, y: 22, x: 0, scale: 1 };
      if (transitionType === 'flip') return { opacity: 0, rotateY: dir > 0 ? 32 : -32, scale: 0.95 };
      if (transitionType === 'blur') return { opacity: 0, filter: 'blur(12px)', scale: 0.98 };
      if (transitionType === 'stack') return { opacity: 0, y: dir > 0 ? 40 : -40, scale: 0.92 };
      // slide
      return { opacity: 0, x: dir > 0 ? 60 : -60, y: 0, scale: 1 };
    },
    animate: { opacity: 1, x: 0, y: 0, scale: 1, rotateY: 0, filter: 'blur(0px)' },
    exit: (dir: number) => {
      if (transitionType === 'none') return { opacity: 1, x: 0, y: 0, scale: 1 };
      if (transitionType === 'fade') return { opacity: 0, x: 0, y: 0, scale: 1 };
      if (transitionType === 'zoom') return { opacity: 0, scale: 1.04, x: 0, y: 0 };
      if (transitionType === 'rise') return { opacity: 0, y: -22, x: 0, scale: 1 };
      if (transitionType === 'flip') return { opacity: 0, rotateY: dir > 0 ? -32 : 32, scale: 0.95 };
      if (transitionType === 'blur') return { opacity: 0, filter: 'blur(12px)', scale: 1.02 };
      if (transitionType === 'stack') return { opacity: 0, y: dir > 0 ? -24 : 24, scale: 0.88 };
      // slide
      return { opacity: 0, x: dir > 0 ? -60 : 60, y: 0, scale: 1 };
    }
  };

  useEffect(() => {
    setSlides(parseMarkdownToSlides(markdown));
  }, [markdown]);

  useEffect(() => {
    applyCuratedTypography(exportConfig?.fontSetId || 'classic-serif');
  }, [exportConfig?.fontSetId]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && !isFullscreen) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().then(() => {
          setIsFullscreen(true);
        }).catch((err) => {
          console.warn(`Fullscreen request failed: ${err.message}`);
          setIsFullscreen(true);
        });
      } else {
        setIsFullscreen(true);
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const resizeSlides = () => {
    if (!containerRef.current) return;
    const isFs = !!document.fullscreenElement || isFullscreen;
    const container = containerRef.current;
    
    // In fullscreen mode, calculate viewport fit without static constraints or padding
    const containerWidth = isFs ? window.innerWidth : Math.max(260, container.clientWidth - 32); 
    const containerHeight = isFs ? window.innerHeight : Math.max(150, container.clientHeight - 32);

    const bestScale = calculateSlide16x9Scale(containerWidth, containerHeight);
    setScaleFactor(bestScale);
  };

  useEffect(() => {
    resizeSlides();
    let resizeTimer: NodeJS.Timeout;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resizeSlides, 50);
    };
    const handleFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      resizeSlides();
      requestAnimationFrame(resizeSlides);
      setTimeout(resizeSlides, 100);
    };
    window.addEventListener('resize', handleResize);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFsChange);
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
      } else if (e.key === 't' || e.key === 'T') {
        setIsEdgeToEdge(prev => !prev);
      } else if (e.key === 'Escape' && isFullscreen) {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length, isFullscreen]);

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
        className={`flex-1 flex items-center justify-center relative overflow-hidden bg-[#0c0d0f] ${
          isFullscreen ? 'p-0' : 'p-0 md:p-4'
        }`}
      >
        <div 
          id="viewer-presentation-canvas"
          className={`relative flex items-center justify-center pointer-events-auto select-none overflow-hidden transition-[border-radius,box-shadow] duration-200 ${
            isFullscreen
              ? (isEdgeToEdge
                  ? 'rounded-none shadow-none ring-0 border-0'
                  : 'rounded-2xl shadow-2xl ring-1 ring-white/10 border border-white/[0.06]')
              : 'rounded-xl shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9),0_20px_40px_-15px_rgba(0,0,0,0.7)] ring-1 ring-white/[0.1] border border-white/[0.06]'
          }`}
          style={{
            width: isFullscreen
              ? 'min(100vw, calc(100vh * (16 / 9)))'
              : `${1920 * scaleFactor}px`,
            height: isFullscreen
              ? 'min(100vh, calc(100vw * (9 / 16)))'
              : `${1080 * scaleFactor}px`,
            maxWidth: 'none',
            maxHeight: 'none',
          }}
        >
          {/* 1920x1080 design plate */}
          <div
            style={{
              width: '1920px',
              height: '1080px',
              transform: `scale(${scaleFactor})`,
              transformOrigin: 'center center',
              position: 'absolute',
              top: '50%',
              left: '50%',
              marginLeft: '-960px',
              marginTop: '-540px',
            }}
          >
            {transitionType === 'none' ? (
              <div key={currentSlideIdx} className="absolute inset-0 duration-0">
                <SlideRenderer slide={activeSlide} currentTheme={currentTheme} transitionType="none" transitionDuration={duration} />
                
                {/* 마스터 슬라이드 카운터 푸터 */}
                <div className="absolute bottom-[35px] left-[100px] right-[100px] flex items-center justify-end text-[16px] opacity-35 tracking-wider uppercase pointer-events-none select-none">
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
                  <SlideRenderer slide={activeSlide} currentTheme={currentTheme} transitionType={transitionType} transitionDuration={duration} />
                  
                  {/* 마스터 슬라이드 카운터 푸터 */}
                  <div className="absolute bottom-[35px] left-[100px] right-[100px] flex items-center justify-end text-[16px] opacity-35 tracking-wider uppercase pointer-events-none select-none">
                    <span className={`font-mono font-bold ${currentTheme.fontClass}`}>
                      {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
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

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEdgeToEdge(prev => !prev)}
              className={`p-1.5 rounded-md transition-colors ${
                isEdgeToEdge 
                  ? 'bg-[#c8a97e]/20 text-[#c8a97e]' 
                  : 'hover:bg-white/[0.06] text-stone-400 hover:text-white'
              }`}
              title={isEdgeToEdge ? "엣지 투 엣지 모드 켜짐 (클릭시 카드 모드)" : "카드 모드 (클릭시 엣지 투 엣지)"}
            >
              <Scan className="w-4 h-4" />
            </button>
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
