import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Palette,
  Grid2x2,
} from 'lucide-react';
import { SlideData, SlideTheme, ThemeId, CuratedFontSetId } from '../../types';
import { SlideThumbnail } from '../SlideThumbnail';
import { getLayoutSpec } from '../../data/layoutFieldSchemas';

export interface SlideNavigatorBarProps {
  slides: SlideData[];
  previewSlides?: SlideData[];
  currentSlideIdx: number;
  currentThemeId: ThemeId;
  currentTheme: SlideTheme;
  currentFontSetId?: CuratedFontSetId;
  onSelectSlide: (idx: number) => void;
  onAddSlideAfter: (idx: number) => void;
  onDuplicateSlide: (idx: number) => void;
  onDeleteSlide: (idx: number) => void;
  onMoveSlideUp: (idx: number) => void;
  onMoveSlideDown: (idx: number) => void;
  onOpenSlideSorter?: () => void;
  isStyleOpen: boolean;
  onToggleStyle: () => void;
}

export const SlideNavigatorBar: React.FC<SlideNavigatorBarProps> = ({
  slides,
  previewSlides,
  currentSlideIdx,
  currentThemeId,
  currentTheme,
  currentFontSetId,
  onSelectSlide,
  onAddSlideAfter,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlideUp,
  onMoveSlideDown,
  onOpenSlideSorter,
  isStyleOpen,
  onToggleStyle,
}) => {
  const [isListOpen, setIsListOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isListOpen) return;
    const onDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsListOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsListOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [isListOpen]);

  const activeSlide = slides[currentSlideIdx];
  const activeTitle = activeSlide?.title?.trim() || '제목 없는 슬라이드';

  return (
    <div
      role="navigation"
      aria-label="슬라이드 이동 및 관리 바"
      className="min-h-[52px] px-3 sm:px-5 py-1.5 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border)] flex items-center justify-between gap-2 shrink-0 select-none z-30"
    >
      {/* Left: Prev / Slide Number & List Dropdown / Next */}
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={() => onSelectSlide(Math.max(0, currentSlideIdx - 1))}
          disabled={currentSlideIdx <= 0}
          className="h-10 px-3 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1 disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors whitespace-nowrap shrink-0"
          title="이전 슬라이드 (←)"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={2} />
          <span className="hidden sm:inline">이전</span>
        </button>

        {/* Slide Number + Dropdown List Trigger */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsListOpen((prev) => !prev)}
            aria-expanded={isListOpen}
            aria-label="슬라이드 목록 열기"
            className={`h-10 px-3.5 rounded-[4px] border inline-flex items-center gap-2 text-[14px] font-semibold cursor-pointer transition-colors whitespace-nowrap max-w-[260px] sm:max-w-[340px] ${
              isListOpen
                ? 'border-[var(--studio-accent)] bg-[var(--studio-surface)] text-[var(--studio-ink)]'
                : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[var(--studio-ink)]'
            }`}
          >
            <span className="font-mono tabular-nums text-[var(--studio-accent)] shrink-0">
              {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
            <span aria-hidden="true" className="opacity-30 shrink-0">·</span>
            <span className="truncate font-medium text-[13.5px]">{activeTitle}</span>
            <ChevronDown
              className={`w-4 h-4 opacity-65 shrink-0 transition-transform ${
                isListOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={2}
            />
          </button>

          {isListOpen && (
            <div className="absolute left-0 top-full mt-2 w-[340px] sm:w-[400px] max-h-[68vh] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[6px] shadow-[0_18px_48px_rgba(0,0,0,0.22)] flex flex-col overflow-hidden z-50">
              <div className="px-3.5 py-2.5 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-center justify-between gap-2 shrink-0">
                <span className="text-[13.5px] font-semibold text-[var(--studio-ink)]">
                  전체 슬라이드 목록 ({slides.length}장)
                </span>
                {onOpenSlideSorter && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsListOpen(false);
                      onOpenSlideSorter();
                    }}
                    className="h-8 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Grid2x2 className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.8} />
                    <span>한눈에 보기</span>
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[var(--studio-border)]">
                {slides.map((s, idx) => {
                  const isActive = idx === currentSlideIdx;
                  const thumb = previewSlides?.[idx] ?? s;
                  const spec = getLayoutSpec(thumb.layoutPreset || thumb.type);
                  return (
                    <div
                      key={s.id || idx}
                      className={`px-2.5 py-2 flex items-center gap-2.5 transition-colors ${
                        isActive
                          ? 'bg-[var(--studio-surface-hover)]'
                          : 'hover:bg-[var(--studio-surface-alt)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSlide(idx);
                          setIsListOpen(false);
                        }}
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <div className="w-[74px] aspect-video rounded-[3px] overflow-hidden border border-[var(--studio-border-strong)] shrink-0 bg-[var(--studio-bg)]">
                          <SlideThumbnail
                            slide={thumb}
                            themeId={currentThemeId}
                            currentTheme={currentTheme}
                            isActive={isActive}
                            fontSetId={currentFontSetId}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[12px] font-mono">
                            <span
                              className={`tabular-nums font-bold ${
                                isActive ? 'text-[var(--studio-accent)]' : 'opacity-60'
                              }`}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="opacity-35">·</span>
                            <span className="font-sans opacity-65 truncate">{spec.nameKo}</span>
                          </div>
                          <div className="text-[13.5px] font-semibold text-[var(--studio-ink)] truncate mt-0.5">
                            {thumb.title?.trim() || '제목 없는 슬라이드'}
                          </div>
                        </div>
                      </button>

                      {/* Reorder & Quick Delete Buttons */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onMoveSlideUp(idx)}
                          disabled={idx === 0}
                          title="위로 이동"
                          aria-label="슬라이드 위로 이동"
                          className="w-8 h-8 rounded-[3px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/8 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveSlideDown(idx)}
                          disabled={idx === slides.length - 1}
                          title="아래로 이동"
                          aria-label="슬라이드 아래로 이동"
                          className="w-8 h-8 rounded-[3px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/8 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-2.5 border-t border-[var(--studio-border)] bg-[var(--studio-surface-alt)] shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onAddSlideAfter(currentSlideIdx);
                    setIsListOpen(false);
                  }}
                  className="w-full h-10 rounded-[4px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer transition-opacity"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.2} />
                  <span>현재 장 뒤에 새 슬라이드 추가</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectSlide(Math.min(slides.length - 1, currentSlideIdx + 1))}
          disabled={currentSlideIdx >= slides.length - 1}
          className="h-10 px-3 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1 disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors whitespace-nowrap shrink-0"
          title="다음 슬라이드 (→)"
        >
          <span className="hidden sm:inline">다음</span>
          <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={2} />
        </button>
      </div>

      {/* Right: Add / Duplicate / Delete / Style Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onAddSlideAfter(currentSlideIdx)}
          className="h-10 px-3.5 rounded-[4px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] hover:opacity-90 text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap shrink-0"
          title="현재 슬라이드 뒤에 새 장 추가"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />
          <span>새 슬라이드</span>
        </button>

        <button
          type="button"
          onClick={() => onDuplicateSlide(currentSlideIdx)}
          className="h-10 px-3 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[13.5px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          title="현재 슬라이드 복제"
        >
          <Copy className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span className="hidden md:inline">복제</span>
        </button>

        <button
          type="button"
          onClick={() => onDeleteSlide(currentSlideIdx)}
          disabled={slides.length <= 1}
          className="h-10 px-3 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-red-500/60 hover:text-red-600 text-[13.5px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1.5 disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors whitespace-nowrap shrink-0"
          title={slides.length <= 1 ? '최소 1장은 유지되어야 합니다' : '현재 슬라이드 삭제'}
        >
          <Trash2 className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span className="hidden md:inline">삭제</span>
        </button>

        <span className="hidden sm:inline-block h-5 w-px bg-[var(--studio-border-strong)] mx-1" aria-hidden="true" />

        <button
          type="button"
          onClick={onToggleStyle}
          aria-pressed={isStyleOpen}
          className={`h-10 px-3.5 rounded-[4px] border text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
            isStyleOpen
              ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] text-[var(--studio-accent)]'
              : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[var(--studio-ink)]'
          }`}
          title="슬라이드 테마 · 서체 · 색조 · 배경 · 전환 효과"
        >
          <Palette className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span className="hidden lg:inline">스타일 · 배경</span>
        </button>
      </div>
    </div>
  );
};
