import React from 'react';
import { Copy, Trash2, Plus } from 'lucide-react';
import { SlideData, SlideTheme, ThemeId, CuratedFontSetId } from '../../types';
import { SlideThumbnail } from '../SlideThumbnail';
import { getThemeById } from '../../utils/customThemes';
import { getThemeThumbnailHighlightTokens } from '../../utils/themePalettes';

export interface SlidesDrawerProps {
  slides: SlideData[];
  currentSlideIdx: number;
  currentThemeId: ThemeId;
  currentTheme?: SlideTheme;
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
  currentTheme,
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
  const resolvedTheme = currentTheme || getThemeById(currentThemeId);
  const thumbTokens = getThemeThumbnailHighlightTokens(resolvedTheme);

  return (
    <div
      className="grid grid-cols-3 sm:grid-cols-4 gap-3 w-full p-0.5"
      style={{
        ['--thumb-accent' as any]: thumbTokens.borderHex,
        ['--thumb-accent-ring' as any]: thumbTokens.selectedRingRgba,
        ['--thumb-accent-glow' as any]: thumbTokens.selectedGlowRgba,
        ['--thumb-accent-soft' as any]: thumbTokens.selectedSoftBgRgba,
        ['--thumb-accent-hover-border' as any]: thumbTokens.hoverBorderRgba,
        ['--thumb-accent-hover-ring' as any]: thumbTokens.hoverRingRgba,
        ['--thumb-accent-hover-glow' as any]: thumbTokens.hoverGlowRgba,
        ['--thumb-accent-hover-bg' as any]: thumbTokens.hoverBgRgba,
      }}
    >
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
            data-selected={isSelected ? 'true' : 'false'}
            className={`group relative text-left transition-all duration-150 cursor-pointer flex flex-col gap-1.5 select-none ${
              isDragging ? 'opacity-30' : ''
            } ${isOver ? 'scale-[1.02]' : ''}`}
            title={`${idx + 1}번 슬라이드: ${s.title || '제목 없음'}`}
          >
            <div
              data-selected={isSelected ? 'true' : 'false'}
              className="slide-thumb-frame relative w-full aspect-video rounded-[3px] overflow-hidden bg-[var(--studio-bg)]"
            >
              <SlideThumbnail
                slide={s}
                themeId={currentThemeId}
                currentTheme={resolvedTheme}
                isActive={isSelected}
                fontSetId={currentFontSetId}
                className="slide-thumb-inner"
              />

              {/* Quick Actions */}
              <div
                className={`absolute top-1 right-1 flex items-center gap-0.5 transition-opacity duration-150 bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[3px] p-0.5 shadow-xs ${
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
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-[1px] shrink-0"
                  style={{ backgroundColor: thumbTokens.borderHex }}
                />
              )}
              <span
                className={`text-[11px] font-mono tabular-nums shrink-0 transition-colors ${
                  isSelected
                    ? 'font-semibold opacity-100'
                    : 'opacity-55 group-hover:opacity-95'
                }`}
                style={isSelected ? { color: thumbTokens.borderHex } : undefined}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span
                className={`text-[12px] font-medium truncate transition-opacity ${
                  isSelected
                    ? 'text-[var(--studio-ink)] font-semibold opacity-100'
                    : 'text-[var(--studio-ink)] opacity-70 group-hover:opacity-100'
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
