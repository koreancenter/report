import React, { useEffect, useState, useCallback } from 'react';
import {
  Play,
  Square,
  ChevronLeft,
  ChevronRight,
  Minimize2,
  Clock,
  Scan,
  Grid2x2,
  X,
} from 'lucide-react';
import { SlideData } from '../types';

export type FullscreenBlankMode = 'none' | 'black' | 'white';

export interface FullscreenPresenterHUDProps {
  isFullscreen: boolean;
  showHud: boolean;
  slides: SlideData[];
  currentSlideIdx: number;
  isPlaying: boolean;
  isEdgeToEdge: boolean;
  timerSeconds: number;
  formatTimer: (seconds: number) => string;
  onChangeSlideIdx: (updater: number | ((prev: number) => number)) => void;
  onTogglePlay: () => void;
  onToggleEdgeToEdge: () => void;
  onExitFullscreen: () => void;
}

export const FullscreenPresenterHUD: React.FC<FullscreenPresenterHUDProps> = ({
  isFullscreen,
  showHud,
  slides,
  currentSlideIdx,
  isPlaying,
  isEdgeToEdge,
  timerSeconds,
  formatTimer,
  onChangeSlideIdx,
  onTogglePlay,
  onToggleEdgeToEdge,
  onExitFullscreen,
}) => {
  const [laserActive, setLaserActive] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100,
    y: -100,
    visible: false,
  });
  const [blankMode, setBlankMode] = useState<FullscreenBlankMode>('none');
  const [showOverview, setShowOverview] = useState(false);
  const [jumpBuffer, setJumpBuffer] = useState('');

  // Reset presenter overlays when exiting fullscreen
  useEffect(() => {
    if (!isFullscreen) {
      setLaserActive(false);
      setBlankMode('none');
      setShowOverview(false);
      setJumpBuffer('');
      setLaserPos({ x: -100, y: -100, visible: false });
    }
  }, [isFullscreen]);

  // Pointer tracking for laser pointer
  useEffect(() => {
    if (!isFullscreen || !laserActive) return;

    const handleMove = (e: PointerEvent) => {
      setLaserPos({ x: e.clientX, y: e.clientY, visible: true });
    };
    const handleLeave = () => {
      setLaserPos((prev) => ({ ...prev, visible: false }));
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, [isFullscreen, laserActive]);

  // Toggle native cursor cleanly while laser pointer is on
  useEffect(() => {
    if (!isFullscreen || !laserActive || showOverview || blankMode !== 'none') return;
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = 'none';
    return () => {
      document.body.style.cursor = prevCursor;
    };
  }, [isFullscreen, laserActive, showOverview, blankMode]);

  const commitJumpBuffer = useCallback(
    (buf: string) => {
      const num = parseInt(buf, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= slides.length) {
        onChangeSlideIdx(num - 1);
      }
      setJumpBuffer('');
    },
    [slides.length, onChangeSlideIdx]
  );

  // Presenter-only hotkeys: L (laser), B (black), W (white), O/G (slide jump overview), digits+Enter
  useEffect(() => {
    if (!isFullscreen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl instanceof HTMLInputElement ||
        targetEl instanceof HTMLTextAreaElement ||
        targetEl instanceof HTMLSelectElement ||
        targetEl?.isContentEditable ||
        targetEl?.closest('[role="dialog"][aria-label*="명령"]')
      ) {
        return;
      }
      const key = e.key.toLowerCase();

      if (e.key === 'Escape') {
        if (blankMode !== 'none') {
          e.preventDefault();
          e.stopPropagation();
          setBlankMode('none');
          return;
        }
        if (showOverview) {
          e.preventDefault();
          e.stopPropagation();
          setShowOverview(false);
          return;
        }
        if (jumpBuffer) {
          e.preventDefault();
          e.stopPropagation();
          setJumpBuffer('');
          return;
        }
        return;
      }

      if (key === 'l') {
        e.preventDefault();
        setLaserActive((prev) => !prev);
      } else if (key === 'b') {
        e.preventDefault();
        setShowOverview(false);
        setBlankMode((prev) => (prev === 'black' ? 'none' : 'black'));
      } else if (key === 'w') {
        e.preventDefault();
        setShowOverview(false);
        setBlankMode((prev) => (prev === 'white' ? 'none' : 'white'));
      } else if (key === 'o' || key === 'g') {
        e.preventDefault();
        setBlankMode('none');
        setShowOverview((prev) => !prev);
      } else if (/^\d$/.test(e.key)) {
        e.preventDefault();
        setJumpBuffer((prev) => (prev + e.key).slice(-3));
      } else if (e.key === 'Enter' && jumpBuffer) {
        e.preventDefault();
        commitJumpBuffer(jumpBuffer);
      } else if (e.key === 'Backspace' && jumpBuffer) {
        e.preventDefault();
        setJumpBuffer((prev) => prev.slice(0, -1));
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isFullscreen, blankMode, showOverview, jumpBuffer, commitJumpBuffer]);

  if (!isFullscreen) return null;

  return (
    <>
      {/* Blank Screen Overlay (Blackout / Whiteout) */}
      {blankMode !== 'none' && (
        <div
          role="dialog"
          aria-label={blankMode === 'black' ? '화면 암전 중' : '흰 화면 대기 중'}
          onClick={() => setBlankMode('none')}
          className={`fixed inset-0 z-[55] flex items-end justify-center pb-10 transition-colors duration-200 cursor-pointer select-none ${
            blankMode === 'black'
              ? 'bg-[#000000] text-white/45'
              : 'bg-[#FFFFFF] text-black/45'
          }`}
        >
          <span className="font-mono text-[12px] tracking-[0.08em] opacity-0 hover:opacity-100 transition-opacity">
            {blankMode === 'black' ? 'BLACK SCREEN' : 'WHITE SCREEN'} · B / W / ESC 또는 클릭하여 복귀
          </span>
        </div>
      )}

      {/* Quick Slide Jump Overview Grid */}
      {showOverview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="전체 슬라이드 빠른 이동"
          onClick={() => setShowOverview(false)}
          className="fixed inset-0 z-[58] bg-[#0a0a0c]/92 backdrop-blur-md p-6 sm:p-10 overflow-y-auto flex flex-col"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl mx-auto flex flex-col gap-6"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/15 text-[#F5F2EC]">
              <div className="flex items-baseline gap-3">
                <h2 className="text-[18px] font-semibold tracking-[-0.02em]">
                  슬라이드 빠른 이동
                </h2>
                <span className="font-mono text-[12.5px] text-white/55 tabular-nums">
                  총 {slides.length}장 · O / ESC 닫기
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowOverview(false)}
                aria-label="슬라이드 목록 닫기"
                className="w-8 h-8 rounded-[2px] border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {slides.map((slide, idx) => {
                const isActive = idx === currentSlideIdx;
                return (
                  <button
                    key={slide.id || idx}
                    type="button"
                    onClick={() => {
                      onChangeSlideIdx(idx);
                      setShowOverview(false);
                    }}
                    className={`group text-left p-4 rounded-[2px] border transition-all cursor-pointer flex flex-col justify-between min-h-[112px] ${
                      isActive
                        ? 'border-[#e25b60] bg-white/[0.14] text-white'
                        : 'border-white/15 bg-white/[0.04] hover:bg-white/[0.10] hover:border-white/35 text-[#E7E4DC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className={`font-mono text-[12px] font-semibold tabular-nums ${
                          isActive ? 'text-[#ff7d82]' : 'text-white/50 group-hover:text-white/80'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {slide.layoutPreset && (
                        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/40 truncate max-w-[110px]">
                          {slide.layoutPreset}
                        </span>
                      )}
                    </div>
                    <div className="mt-3">
                      <p className="text-[14px] font-semibold leading-snug line-clamp-2 break-keep">
                        {slide.title?.trim() || '제목 없는 장면'}
                      </p>
                      {slide.subtitle && (
                        <p className="mt-1 text-[11.5px] text-white/55 truncate">
                          {slide.subtitle}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Numeric Slide Jump Toast */}
      {jumpBuffer && (
        <div className="fixed top-6 right-6 z-[60] pointer-events-none px-4 py-2 rounded-[2px] border border-white/25 bg-[#0e0e10]/95 text-[#F5F2EC] font-mono text-[14px] tabular-nums shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
          이동: <span className="font-bold text-white">{jumpBuffer}</span>
          <span className="text-white/50"> / {slides.length} · Enter</span>
        </div>
      )}

      {/* Laser Pointer Overlay */}
      {laserActive && laserPos.visible && !showOverview && blankMode === 'none' && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 z-[65] pointer-events-none will-change-transform"
          style={{
            transform: `translate3d(${laserPos.x - 14}px, ${laserPos.y - 14}px, 0)`,
          }}
        >
          <div className="w-7 h-7 rounded-full flex items-center justify-center bg-[#dc2626]/20 ring-1 ring-[#ef4444]/40">
            <div className="w-2.5 h-2.5 rounded-full bg-[#ff2a2a] shadow-[0_0_12px_4px_rgba(239,68,68,0.85)]" />
          </div>
        </div>
      )}

      {/* Fullscreen Projection Console HUD */}
      <div
        className={`absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[56] max-w-[calc(100vw-1rem)] transition-all duration-300 pointer-events-auto ${
          showHud || showOverview ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-2 sm:py-2.5 bg-[#0e0e10]/95 border border-white/20 rounded-[2px] shadow-[0_14px_36px_rgba(0,0,0,0.65)] text-[#F5F2EC] font-sans overflow-x-auto">
          {/* Slide Counter (Click to Jump) + Timer */}
          <div className="flex items-center gap-2 pr-2 sm:pr-3 border-r border-white/20 text-[12px] sm:text-[13px] font-mono tabular-nums tracking-wider text-[#D6D1C7] shrink-0">
            <button
              type="button"
              onClick={() => {
                setBlankMode('none');
                setShowOverview((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-1.5 py-0.5 -mx-1.5 rounded-[2px] hover:bg-white/[0.12] transition-colors cursor-pointer"
              title="전체 슬라이드 빠른 이동 (O / G)"
              aria-label="전체 슬라이드 빠른 이동"
            >
              <Grid2x2 className="w-3.5 h-3.5 text-white/60 shrink-0" strokeWidth={1.6} />
              <span className="text-[#FFFFFF] font-semibold">
                {String(currentSlideIdx + 1).padStart(2, '0')}
              </span>
              <span>/</span>
              <span>{String(slides.length).padStart(2, '0')}</span>
            </button>
            <span className="hidden sm:inline mx-0.5 opacity-45">·</span>
            <span className="hidden sm:flex text-[13px] font-medium items-center gap-1.5 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-[#e25b60]" strokeWidth={1.6} />
              {formatTimer(timerSeconds)}
            </span>
          </div>

          {/* Playback Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeSlideIdx((prev) => Math.max(0, prev - 1))}
              disabled={currentSlideIdx === 0}
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-[2px] border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
              title="이전 슬라이드 (←)"
              aria-label="이전 슬라이드"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className={`flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[44px] sm:min-h-0 sm:h-9 rounded-[2px] border text-[13px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                isPlaying
                  ? 'bg-[#b81d24] text-white border-[#b81d24] hover:opacity-90'
                  : 'bg-white/[0.08] hover:bg-white/[0.16] text-[#FFFFFF] border-white/20'
              }`}
            >
              {isPlaying ? <Square className="w-3.5 h-3.5" strokeWidth={1.6} /> : <Play className="w-3.5 h-3.5" strokeWidth={1.6} />}
              <span className="hidden sm:inline">{isPlaying ? '정지' : '재생'}</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeSlideIdx((prev) => Math.min(slides.length - 1, prev + 1))}
              disabled={currentSlideIdx === slides.length - 1}
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-9 sm:h-9 rounded-[2px] border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
              title="다음 슬라이드 (→)"
              aria-label="다음 슬라이드"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Live Presenter Tools: Laser, Blackout, Whiteout */}
          <div className="flex items-center gap-1 pl-3 border-l border-white/20">
            <button
              type="button"
              onClick={() => setLaserActive((prev) => !prev)}
              aria-pressed={laserActive}
              className={`flex items-center gap-1.5 px-2.5 h-9 rounded-[2px] border text-[12.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                laserActive
                  ? 'bg-[#b81d24]/90 text-white border-[#ff7d82]/70'
                  : 'bg-white/[0.06] hover:bg-white/[0.14] text-[#DFDBD2] hover:text-white border-white/15'
              }`}
              title="레이저 포인터 토글 (L)"
            >
              <span
                className={`w-2 h-2 rounded-full ${laserActive ? 'bg-white' : 'bg-[#ef4444]'}`}
                aria-hidden="true"
              />
              <span>레이저</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowOverview(false);
                setBlankMode((prev) => (prev === 'black' ? 'none' : 'black'));
              }}
              aria-pressed={blankMode === 'black'}
              className={`w-9 h-9 rounded-[2px] border font-mono text-[12px] font-semibold cursor-pointer transition-colors flex items-center justify-center ${
                blankMode === 'black'
                  ? 'bg-white text-black border-white'
                  : 'bg-white/[0.06] hover:bg-white/[0.14] text-[#DFDBD2] hover:text-white border-white/15'
              }`}
              title="검은 화면 암전 (B)"
              aria-label="검은 화면 암전"
            >
              B
            </button>

            <button
              type="button"
              onClick={() => {
                setShowOverview(false);
                setBlankMode((prev) => (prev === 'white' ? 'none' : 'white'));
              }}
              aria-pressed={blankMode === 'white'}
              className={`w-9 h-9 rounded-[2px] border font-mono text-[12px] font-semibold cursor-pointer transition-colors flex items-center justify-center ${
                blankMode === 'white'
                  ? 'bg-white text-black border-white'
                  : 'bg-white/[0.06] hover:bg-white/[0.14] text-[#DFDBD2] hover:text-white border-white/15'
              }`}
              title="흰 화면 대기 (W)"
              aria-label="흰 화면 대기"
            >
              W
            </button>
          </div>

          {/* Projection Mode & Exit */}
          <div className="flex items-center gap-1.5 pl-3 border-l border-white/20">
            <button
              type="button"
              onClick={onToggleEdgeToEdge}
              className={`hidden sm:flex items-center gap-1.5 px-3 h-9 rounded-[2px] border text-[12.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                isEdgeToEdge
                  ? 'bg-white/[0.16] text-[#FFFFFF] border-[#e25b60]/80'
                  : 'bg-white/[0.06] hover:bg-white/[0.14] text-[#DFDBD2] hover:text-[#FFFFFF] border-white/15'
              }`}
              title={isEdgeToEdge ? '현재: 엣지 투 엣지 영사판 모드 (T)' : '현재: 포스터 프레임 모드 (T)'}
            >
              <Scan className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>{isEdgeToEdge ? '꽉 찬 화면' : '프레임'}</span>
            </button>

            <button
              type="button"
              onClick={onExitFullscreen}
              className="flex items-center gap-1.5 px-3 h-9 rounded-[2px] border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] text-[12.5px] font-medium text-[#DFDBD2] hover:text-[#FFFFFF] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>복귀</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
