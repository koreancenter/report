import React from 'react';
import { Copy, Trash2, Plus } from 'lucide-react';
import { SlideData, ThemeId, CuratedFontSetId } from '../../types';
import { SlideThumbnail } from '../SlideThumbnail';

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
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 w-full">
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
            className={`group relative text-left transition-all duration-150 cursor-pointer flex flex-col gap-1.5 select-none ${
              isDragging ? 'opacity-30' : ''
            } ${isOver ? 'scale-[1.02]' : ''}`}
            title={`${idx + 1}번 슬라이드: ${s.title || '제목 없음'}`}
          >
            <div
              className={`relative w-full aspect-video rounded-[3px] overflow-hidden bg-[var(--studio-bg)] transition-all duration-150 border ${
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
                className={`absolute top-1 right-1 flex items-center gap-0.5 transition-opacity duration-150 bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[3px] p-0.5 ${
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
                    className="p-1 rounded-[3px] hover:bg-current/6 text-[var(--studio-ink)] opacity-60 hover:opacity-100 transition-colors cursor-pointer"
                    title="슬라이드 복제"
                  >
                    <Copy className="w-3 h-3" strokeWidth={1.5} />
                  </button>
                )}
                {onDeleteSlide && slides.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSlide(idx, e);
                    }}
                    className="p-1 rounded-[3px] hover:bg-current/6 text-[var(--studio-ink)] opacity-60 hover:opacity-100 transition-colors cursor-pointer"
                    title="슬라이드 삭제"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-0.5 leading-tight">
              <span
                className={`text-[11px] font-mono tabular-nums shrink-0 ${
                  isSelected
                    ? 'text-[var(--studio-accent)] font-semibold'
                    : 'opacity-55'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span
                className={`text-[12px] font-medium truncate ${
                  isSelected
                    ? 'text-[var(--studio-ink)]'
                    : 'text-[var(--studio-ink)] opacity-75 group-hover:opacity-100'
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
          className="group text-left transition-colors cursor-pointer flex flex-col gap-1.5 focus:outline-none"
          title="새 슬라이드 추가"
        >
          <div className="w-full aspect-video rounded-[3px] border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)]/40 group-hover:bg-current/6 group-hover:border-[var(--studio-accent)] flex items-center justify-center transition-colors">
            <Plus className="w-4 h-4 text-[var(--studio-ink)] opacity-60 group-hover:text-[var(--studio-accent)] group-hover:opacity-100 transition-colors" strokeWidth={1.5} />
          </div>
          <div className="px-0.5 text-[12px] font-medium leading-tight opacity-60 group-hover:opacity-100 transition-colors">
            새 장면 추가
          </div>
        </button>
      )}
    </div>
  );
};
