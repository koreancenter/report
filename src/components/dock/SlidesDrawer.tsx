import React from 'react';
import { Copy, Trash2, Plus } from 'lucide-react';
import { SlideData, ThemeId, CuratedFontSetId } from '../../types';
import { SlideThumbnail } from '../SlideThumbnail';
import { HorizontalScrollShelf } from './dockUtils';

export interface SlidesDrawerProps {
  slides: SlideData[];
  currentSlideIdx: number;
  currentThemeId: ThemeId;
  currentFontSetId: CuratedFontSetId;
  onSelectSlide?: (idx: number) => void;
  onAddSlide?: (templateId?: string) => void;
  onDuplicateSlide?: (idx?: number, e?: React.MouseEvent) => void;
  onDeleteSlide?: (idx?: number, e?: React.MouseEvent) => void;
  draggedIdx?: number | null;
  dragOverIdx?: number | null;
  handleDragStart?: (e: React.DragEvent, idx: number) => void;
  handleDragOver?: (e: React.DragEvent, idx: number) => void;
  handleDragEnd?: () => void;
  handleDrop?: (e: React.DragEvent, idx: number) => void;
}

export const SlidesDrawer: React.FC<SlidesDrawerProps> = ({
  slides,
  currentSlideIdx,
  currentThemeId,
  currentFontSetId,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  draggedIdx,
  dragOverIdx,
  handleDragStart,
  handleDragOver,
  handleDragEnd,
  handleDrop
}) => {
  return (
    <HorizontalScrollShelf className="pt-1 pb-1 gap-4">
      {slides.map((s, idx) => {
        const isSelected = idx === currentSlideIdx;
        const isDragging = draggedIdx === idx;
        const isOver = dragOverIdx === idx;

        return (
          <div
            key={s.id || idx}
            draggable
            onDragStart={(e) => handleDragStart?.(e, idx)}
            onDragOver={(e) => handleDragOver?.(e, idx)}
            onDragEnd={handleDragEnd}
            onDrop={(e) => handleDrop?.(e, idx)}
            onClick={() => onSelectSlide?.(idx)}
            className={`group relative flex-1 min-w-[160px] max-w-[212px] text-left transition-all duration-150 cursor-pointer flex flex-col gap-2 select-none ${
              isDragging ? 'opacity-30' : ''
            } ${isOver ? 'scale-[1.02]' : ''}`}
            title={`${idx + 1}번 슬라이드: ${s.title || '제목 없음'}`}
          >
            <div
              className={`relative w-full aspect-video rounded-[2px] overflow-hidden bg-[var(--studio-bg)] transition-all duration-150 border ${
                isSelected
                  ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]'
                  : 'border-[var(--studio-border)] group-hover:border-[var(--studio-border-strong)]'
              }`}
            >
              <SlideThumbnail
                slide={s}
                themeId={currentThemeId}
                isActive={isSelected}
                fontSetId={currentFontSetId}
              />

              {/* Quick Actions */}
              <div
                className={`absolute top-1.5 right-1.5 flex items-center gap-1 transition-opacity duration-150 bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[2px] p-0.5 ${
                  isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                {onDuplicateSlide && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateSlide(idx, e);
                    }}
                    className="p-1 rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                    title="슬라이드 복제"
                  >
                    <Copy className="w-2.5 h-2.5" />
                  </button>
                )}
                {onDeleteSlide && slides.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSlide(idx, e);
                    }}
                    className="p-1 rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                    title="슬라이드 삭제"
                  >
                    <Trash2 className="w-2.5 h-2.5" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 px-0.5 text-[13px] leading-tight">
              <span
                className={`font-mono tabular-nums shrink-0 transition-colors ${
                  isSelected
                    ? 'text-[var(--studio-accent)] font-bold'
                    : 'text-[var(--studio-ink-muted)] font-medium group-hover:text-[var(--studio-ink-secondary)]'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span
                className={`truncate transition-colors ${
                  isSelected
                    ? 'text-[var(--studio-ink)] font-semibold'
                    : 'text-[var(--studio-ink-secondary)] font-medium group-hover:text-[var(--studio-ink)]'
                }`}
              >
                {s.title || '제목 없음'}
              </span>
            </div>
          </div>
        );
      })}

      {onAddSlide && (
        <button
          type="button"
          onClick={() => onAddSlide()}
          className="group flex-1 min-w-[152px] max-w-[205px] text-left transition-colors cursor-pointer flex flex-col gap-2 focus:outline-none"
          title="새 슬라이드 추가"
        >
          <div className="w-full aspect-video rounded-[2px] border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)]/40 group-hover:bg-[var(--studio-surface-alt)] group-hover:border-[var(--studio-accent)] flex items-center justify-center transition-colors">
            <Plus className="w-4 h-4 text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-accent)] transition-colors" />
          </div>
          <div className="px-0.5 text-[13px] font-medium leading-tight text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)] transition-colors">
            새 장면 추가
          </div>
        </button>
      )}
    </HorizontalScrollShelf>
  );
};
