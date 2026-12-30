import React from 'react';
import { ChevronLeft, ChevronRight, Check, X } from 'lucide-react';

export interface SmartLayoutBarProps {
  currentIndex: number;
  totalCount: number;
  layoutName: string;
  onPrev: () => void;
  onNext: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export const SmartLayoutBar: React.FC<SmartLayoutBarProps> = ({
  currentIndex,
  totalCount,
  layoutName,
  onPrev,
  onNext,
  onConfirm,
  onCancel,
}) => {
  return (
    <div
      role="toolbar"
      aria-label="스마트 레이아웃 미리보기 제어"
      className="shrink-0 h-[44px] px-3 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border-strong)] flex items-center justify-between gap-2 select-none"
    >
      {/* Left: Prev / Counter / Layout Name / Next */}
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={onPrev}
          title="이전 추천 레이아웃 (←)"
          aria-label="이전 추천 레이아웃"
          className="w-7 h-7 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink)] inline-flex items-center justify-center hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] cursor-pointer shrink-0 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={2} />
        </button>

        <span className="font-mono text-[12px] font-semibold tabular-nums text-[var(--studio-ink-secondary)] px-1 whitespace-nowrap shrink-0">
          {currentIndex + 1} / {totalCount}
        </span>

        <span className="text-[var(--studio-border-strong)] shrink-0" aria-hidden="true">
          ·
        </span>

        <span className="text-[12.5px] font-bold text-[var(--studio-ink)] truncate">
          {layoutName}
        </span>

        <button
          type="button"
          onClick={onNext}
          title="다음 추천 레이아웃 (→)"
          aria-label="다음 추천 레이아웃"
          className="w-7 h-7 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink)] inline-flex items-center justify-center hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] cursor-pointer shrink-0 transition-colors"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>

      {/* Right: Confirm / Cancel */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onConfirm}
          title="이 레이아웃으로 확정 (Enter)"
          className="h-7 px-2.5 rounded-[4px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] text-[12px] font-bold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0 transition-opacity"
        >
          <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>확정</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          title="원래 레이아웃으로 취소 (Esc)"
          className="h-7 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          <X className="w-3.5 h-3.5" strokeWidth={2.2} />
          <span>취소</span>
        </button>
      </div>
    </div>
  );
};
