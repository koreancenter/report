import React from 'react';
import { Plus, Copy, Trash2, ChevronUp, ChevronDown, Image as ImageIcon } from 'lucide-react';
import { SlideData } from '../types';

export interface SlideActionControlsProps {
  onAdd: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  onMoveUp: (e: React.MouseEvent) => void;
  onMoveDown: (e: React.MouseEvent) => void;
  onInsertImage?: (e: React.MouseEvent) => void;
  onApplyLayout?: (layoutId: string) => void;
  activeSlide?: SlideData;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  canDelete?: boolean;
  size?: 'canvas' | 'sidebar';
  className?: string;
  isSelected?: boolean;
}

/**
 * SlideActionControls:
 * Refined monochrome quick-action cluster with light 1.4px strokes.
 */
export const SlideActionControls: React.FC<SlideActionControlsProps> = React.memo(({
  onAdd,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onInsertImage,
  canMoveUp = true,
  canMoveDown = true,
  canDelete = true,
  size = 'canvas',
  className = '',
  isSelected = false
}) => {
  if (size === 'canvas') {
    return (
      <div
        className={`flex items-center gap-0.5 px-1.5 py-1 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] shadow-[0_8px_24px_rgba(0,0,0,0.2)] opacity-90 hover:opacity-100 focus-within:opacity-100 select-none pointer-events-auto transition-opacity duration-200 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onAdd}
          title="슬라이드 추가"
          aria-label="슬라이드 추가"
          className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={onDuplicate}
          title="슬라이드 복제"
          aria-label="슬라이드 복제"
          className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        {onInsertImage && (
          <button
            type="button"
            onClick={onInsertImage}
            title="성경 & 선교 이미지 갤러리 삽입"
            aria-label="성경 & 선교 이미지 갤러리"
            className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        )}

        <div className="w-px h-4 bg-[var(--studio-border)] mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={onMoveUp}
          disabled={!canMoveUp}
          title={canMoveUp ? '위로 이동' : '첫 번째 슬라이드입니다'}
          aria-label="위로 이동"
          className={`w-7 h-7 rounded-[2px] flex items-center justify-center transition-colors ${
            canMoveUp
              ? 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] cursor-pointer'
              : 'text-[var(--studio-ink-muted)] opacity-35 cursor-not-allowed pointer-events-none'
          }`}
        >
          <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={onMoveDown}
          disabled={!canMoveDown}
          title={canMoveDown ? '아래로 이동' : '마지막 슬라이드입니다'}
          aria-label="아래로 이동"
          className={`w-7 h-7 rounded-[2px] flex items-center justify-center transition-colors ${
            canMoveDown
              ? 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] cursor-pointer'
              : 'text-[var(--studio-ink-muted)] opacity-35 cursor-not-allowed pointer-events-none'
          }`}
        >
          <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <div className="w-px h-4 bg-[var(--studio-border)] mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={onDelete}
          disabled={!canDelete}
          title={canDelete ? '슬라이드 삭제' : '최소 1개의 슬라이드가 필요합니다'}
          aria-label="슬라이드 삭제"
          className={`w-7 h-7 rounded-[2px] flex items-center justify-center transition-colors ${
            canDelete
              ? 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] cursor-pointer'
              : 'text-[var(--studio-ink-muted)] opacity-35 cursor-not-allowed pointer-events-none'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] border transition-colors select-none pointer-events-auto ${
        isSelected
          ? 'bg-[var(--studio-surface-alt)] border-[var(--studio-border-strong)] text-[var(--studio-ink)]'
          : 'bg-[var(--studio-surface)] border-[var(--studio-border)] text-[var(--studio-ink-secondary)]'
      } ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onAdd}
        title="슬라이드 추가"
        aria-label="슬라이드 추가"
        className="p-1 rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
      >
        <Plus className="w-3 h-3" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        onClick={onDuplicate}
        title="슬라이드 복제"
        aria-label="슬라이드 복제"
        className="p-1 rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
      >
        <Copy className="w-3 h-3" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        onClick={onMoveUp}
        disabled={!canMoveUp}
        title={canMoveUp ? '위로 이동' : '첫 번째 슬라이드'}
        aria-label="위로 이동"
        className={`p-1 rounded-[2px] transition-colors ${
          canMoveUp
            ? 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] cursor-pointer'
            : 'text-[var(--studio-ink-muted)] opacity-35 cursor-not-allowed pointer-events-none'
        }`}
      >
        <ChevronUp className="w-3 h-3" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        onClick={onMoveDown}
        disabled={!canMoveDown}
        title={canMoveDown ? '아래로 이동' : '마지막 슬라이드'}
        aria-label="아래로 이동"
        className={`p-1 rounded-[2px] transition-colors ${
          canMoveDown
            ? 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] cursor-pointer'
            : 'text-[var(--studio-ink-muted)] opacity-35 cursor-not-allowed pointer-events-none'
        }`}
      >
        <ChevronDown className="w-3 h-3" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        onClick={onDelete}
        disabled={!canDelete}
        title={canDelete ? '슬라이드 삭제' : '삭제 불가'}
        aria-label="슬라이드 삭제"
        className={`p-1 rounded-[2px] transition-colors ${
          canDelete
            ? 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] cursor-pointer'
            : 'text-[var(--studio-ink-muted)] opacity-35 cursor-not-allowed pointer-events-none'
        }`}
      >
        <Trash2 className="w-3 h-3" strokeWidth={1.5} />
      </button>
    </div>
  );
});
