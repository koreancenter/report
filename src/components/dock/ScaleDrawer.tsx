import React from 'react';
import { Minus, Plus } from 'lucide-react';

export interface ScaleDrawerProps {
  slideFontScale: number;
  onChangeSlideFontScale: (scale: number) => void;
  uiFontScale: number;
  onChangeUiFontScale: (scale: number) => void;
}

export const ScaleDrawer: React.FC<ScaleDrawerProps> = ({
  slideFontScale,
  onChangeSlideFontScale,
  uiFontScale,
  onChangeUiFontScale,
}) => {
  return (
    <div className="space-y-6 py-2">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-semibold">슬라이드 전체 글자 크기</span>
          <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--studio-accent)]">
            {Math.round(slideFontScale * 100)}%
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangeSlideFontScale(Math.max(0.75, slideFontScale - 0.05))}
            aria-label="슬라이드 글자 작게"
            className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <input
            type="range"
            min="0.75"
            max="1.5"
            step="0.05"
            value={slideFontScale}
            onChange={(e) => onChangeSlideFontScale(parseFloat(e.target.value))}
            className="flex-1 accent-[var(--studio-accent)] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => onChangeSlideFontScale(Math.min(1.5, slideFontScale + 0.05))}
            aria-label="슬라이드 글자 크게"
            className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeSlideFontScale(1)}
            className="h-10 px-3 rounded-[4px] border border-[var(--studio-border)] text-[13px] font-medium hover:bg-current/6 cursor-pointer whitespace-nowrap"
          >
            기본(100%)
          </button>
        </div>
      </div>

      <div className="h-px bg-[var(--studio-border)]" />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-semibold">작업 화면(버튼·입력칸) 글자 크기</span>
          <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--studio-accent)]">
            {Math.round(uiFontScale * 100)}%
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangeUiFontScale(Math.max(0.9, uiFontScale - 0.1))}
            aria-label="화면 글자 작게"
            className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <input
            type="range"
            min="0.9"
            max="1.45"
            step="0.05"
            value={uiFontScale}
            onChange={(e) => onChangeUiFontScale(parseFloat(e.target.value))}
            className="flex-1 accent-[var(--studio-accent)] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => onChangeUiFontScale(Math.min(1.45, uiFontScale + 0.1))}
            aria-label="화면 글자 크게"
            className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeUiFontScale(1)}
            className="h-10 px-3 rounded-[4px] border border-[var(--studio-border)] text-[13px] font-medium hover:bg-current/6 cursor-pointer whitespace-nowrap"
          >
            기본(100%)
          </button>
        </div>
      </div>
    </div>
  );
};
