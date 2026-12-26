import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Plus,
  Copy,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Grid2x2,
  GripVertical,
} from 'lucide-react';
import { CuratedFontSetId, SlideData, SlideMasterConfig, SlideTheme } from '../types';
import { SlideRenderer } from './SlideRenderer';

export interface SlideSorterModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: SlideData[];
  currentSlideIdx: number;
  currentTheme: SlideTheme;
  masterConfig?: SlideMasterConfig;
  fontSetId?: CuratedFontSetId;
  slideFontScale?: number;
  activeAccentHex?: string;
  onSelectSlide: (idx: number) => void;
  onMoveSlide: (fromIdx: number, toIdx: number) => void;
  onDuplicateSlide: (idx: number) => void;
  onDeleteSlide: (idx: number) => void;
  onAddSlide: () => void;
}

const ThumbnailCanvas: React.FC<{
  slide: SlideData;
  index: number;
  total: number;
  currentTheme: SlideTheme;
  masterConfig?: SlideMasterConfig;
  fontSetId?: CuratedFontSetId;
  slideFontScale?: number;
  activeAccentHex?: string;
}> = React.memo(
  ({
    slide,
    index,
    total,
    currentTheme,
    masterConfig,
    fontSetId,
    slideFontScale,
    activeAccentHex,
  }) => {
    const boxRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0.16);

    useEffect(() => {
      const el = boxRef.current;
      if (!el) return;
      const update = () => {
        if (el.clientWidth > 0) setScale(el.clientWidth / 1920);
      };
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    return (
      <div
        ref={boxRef}
        className="relative w-full aspect-video overflow-hidden bg-[#111]"
        style={
          activeAccentHex
            ? ({ ['--accent-color' as string]: activeAccentHex } as React.CSSProperties)
            : undefined
        }
      >
        <div
          className="absolute top-0 left-0 pointer-events-none select-none origin-top-left"
          style={{
            width: '1920px',
            height: '1080px',
            transform: `scale(${scale})`,
          }}
        >
          <SlideRenderer
            slide={slide}
            currentTheme={currentTheme}
            slideIndex={index}
            totalSlides={total}
            masterConfig={masterConfig}
            fontSetId={fontSetId}
            slideFontScale={slideFontScale}
            editable={false}
          />
        </div>
      </div>
    );
  }
);

export const SlideSorterModal: React.FC<SlideSorterModalProps> = ({
  isOpen,
  onClose,
  slides,
  currentSlideIdx,
  currentTheme,
  masterConfig,
  fontSetId,
  slideFontScale,
  activeAccentHex,
  onSelectSlide,
  onMoveSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onAddSlide,
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setDragIdx(null);
      setHoverIdx(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleDrop = (targetIdx: number) => {
    if (dragIdx !== null && dragIdx !== targetIdx) {
      onMoveSlide(dragIdx, targetIdx);
    }
    setDragIdx(null);
    setHoverIdx(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--studio-backdrop)] p-3 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="전체 슬라이드 정렬 개요"
            className="w-full max-w-6xl max-h-[90vh] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[3px] shadow-[var(--studio-canvas-shadow)] flex flex-col overflow-hidden text-[var(--studio-ink)]"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-[var(--studio-border)] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Grid2x2 className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] truncate">
                  슬라이드 정렬 개요
                </h2>
                <span className="text-[12px] font-mono text-[var(--studio-ink-muted)] tabular-nums shrink-0">
                  총 {slides.length}장
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onAddSlide}
                  className="h-8 px-3 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.7} />
                  <span>슬라이드 추가</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="닫기"
                  className="w-8 h-8 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/6 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* Subtle Instruction Bar */}
            <div className="px-5 sm:px-6 py-2 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border)] text-[12px] text-[var(--studio-ink-muted)] flex items-center justify-between gap-4 shrink-0">
              <span>카드를 드래그하거나 좌·우 화살표로 순서를 바꿀 수 있습니다. 클릭하면 해당 슬라이드로 이동합니다.</span>
              <span className="hidden sm:inline font-mono text-[11px] shrink-0">G / ESC</span>
            </div>

            {/* Responsive Thumbnail Grid */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[var(--studio-stage-bg)] custom-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {slides.map((slide, idx) => {
                  const isActive = idx === currentSlideIdx;
                  const isDragging = dragIdx === idx;
                  const isDropTarget = hoverIdx === idx && dragIdx !== null && dragIdx !== idx;

                  return (
                    <div
                      key={slide.id ?? idx}
                      draggable
                      onDragStart={(e) => {
                        setDragIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                        try {
                          e.dataTransfer.setData('text/plain', String(idx));
                        } catch (_) {}
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (hoverIdx !== idx) setHoverIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (hoverIdx === idx) setHoverIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDrop(idx);
                      }}
                      onDragEnd={() => {
                        setDragIdx(null);
                        setHoverIdx(null);
                      }}
                      className={`group flex flex-col rounded-[2px] bg-[var(--studio-surface)] border transition-all overflow-hidden ${
                        isDragging
                          ? 'opacity-45 scale-[0.98] border-[var(--studio-accent)]'
                          : isDropTarget
                          ? 'border-[var(--studio-accent)] ring-2 ring-[var(--studio-accent)]/35'
                          : isActive
                          ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]/30'
                          : 'border-[var(--studio-border-strong)] hover:border-[var(--studio-accent)]/70'
                      }`}
                    >
                      {/* Thumbnail Surface */}
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSlide(idx);
                          onClose();
                        }}
                        className="relative w-full text-left cursor-pointer focus:outline-none"
                      >
                        <ThumbnailCanvas
                          slide={slide}
                          index={idx}
                          total={slides.length}
                          currentTheme={currentTheme}
                          masterConfig={masterConfig}
                          fontSetId={fontSetId}
                          slideFontScale={slideFontScale}
                          activeAccentHex={activeAccentHex}
                        />
                        {isActive && (
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-[2px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-mono text-[10px] font-semibold tracking-wider">
                            현재
                          </span>
                        )}
                      </button>

                      {/* Metadata & Reorder Controls */}
                      <div className="px-3 py-2.5 border-t border-[var(--studio-border)] flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
                              <GripVertical className="w-3 h-3 opacity-45 shrink-0 cursor-grab" strokeWidth={1.6} />
                              <span className={isActive ? 'text-[var(--studio-accent)] font-semibold' : ''}>
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{slide.type}</span>
                            </div>
                            <p className="text-[12.5px] font-medium text-[var(--studio-ink)] truncate mt-0.5">
                              {slide.title?.trim() || '제목 없는 슬라이드'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1.5 border-t border-[var(--studio-border)]/70">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onMoveSlide(idx, idx - 1)}
                              disabled={idx === 0}
                              title="앞으로 이동"
                              aria-label={`${idx + 1}번 슬라이드 앞으로 이동`}
                              className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/6 disabled:opacity-25 cursor-pointer transition-colors"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveSlide(idx, idx + 1)}
                              disabled={idx === slides.length - 1}
                              title="뒤로 이동"
                              aria-label={`${idx + 1}번 슬라이드 뒤로 이동`}
                              className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/6 disabled:opacity-25 cursor-pointer transition-colors"
                            >
                              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onDuplicateSlide(idx)}
                              title="슬라이드 복제"
                              aria-label={`${idx + 1}번 슬라이드 복제`}
                              className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/6 cursor-pointer transition-colors"
                            >
                              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            {slides.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteSlide(idx)}
                                title="슬라이드 삭제"
                                aria-label={`${idx + 1}번 슬라이드 삭제`}
                                className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
