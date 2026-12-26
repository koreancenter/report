import React from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { CuratedFontSetId } from '../../types';
import { CURATED_FONT_SETS } from '../../utils/typography';

export type TypographyFilter = 'all' | 'serif' | 'sans';

export interface TypographyDrawerProps {
  currentFontSetId: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
  filter?: TypographyFilter;
  slideFontScale?: number;
  onChangeSlideFontScale?: (scale: number) => void;
}

const SERIF_FONT_IDS = new Set<string>([
  'classic-serif',
  'delicate-batang',
  'bold-editorial',
  'graceful-myeongjo',
]);

export const TypographyDrawer: React.FC<TypographyDrawerProps> = ({
  currentFontSetId,
  onChangeFontSet,
  filter = 'all',
  slideFontScale = 1,
  onChangeSlideFontScale,
}) => {
  const visibleFonts = Object.values(CURATED_FONT_SETS).filter((fontSet) => {
    if (filter === 'all') return true;
    const isSerif = SERIF_FONT_IDS.has(fontSet.id);
    return filter === 'serif' ? isSerif : !isSerif;
  });

  const clampedScale = Math.round(Math.max(0.75, Math.min(1.5, slideFontScale)) * 100) / 100;

  return (
    <div className="flex flex-col gap-3 w-full">
      {onChangeSlideFontScale && (
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[var(--studio-border)]">
          <div className="flex flex-col min-w-0">
            <span className="text-[12px] font-medium text-[var(--studio-ink)] leading-tight">
              전 슬라이드 글자 크기
            </span>
            <span className="text-[11px] text-[var(--studio-ink-muted)] leading-tight mt-0.5">
              개별 요소는 텍스트 선택·더블클릭 후 A-/A+로 조절
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={clampedScale <= 0.75}
              onClick={() => onChangeSlideFontScale(Math.max(0.75, Math.round((clampedScale - 0.05) * 100) / 100))}
              className="w-7 h-7 rounded-[3px] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-current/6 disabled:opacity-30 cursor-pointer transition-colors"
              aria-label="전 슬라이드 글자 축소"
              title="전 슬라이드 글자 축소 (-5%)"
            >
              <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <input
              type="range"
              min="0.75"
              max="1.5"
              step="0.05"
              value={clampedScale}
              onChange={(e) => onChangeSlideFontScale(parseFloat(e.target.value))}
              className="dock-flat-slider w-24 sm:w-28 mx-1 shrink-0"
              aria-label="전 슬라이드 글자 크기 슬라이더"
            />
            <button
              type="button"
              disabled={clampedScale >= 1.5}
              onClick={() => onChangeSlideFontScale(Math.min(1.5, Math.round((clampedScale + 0.05) * 100) / 100))}
              className="w-7 h-7 rounded-[3px] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-current/6 disabled:opacity-30 cursor-pointer transition-colors"
              aria-label="전 슬라이드 글자 확대"
              title="전 슬라이드 글자 확대 (+5%)"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => onChangeSlideFontScale(1)}
              className={`h-7 px-2 rounded-[3px] font-mono text-[11px] tabular-nums min-w-[46px] text-center transition-colors cursor-pointer hover:bg-current/6 ${
                Math.abs(clampedScale - 1) > 0.01
                  ? 'text-[var(--studio-accent)] font-semibold'
                  : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
              }`}
              title="클릭 시 100% 기본값으로 복원"
            >
              {Math.round(clampedScale * 100)}%
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 w-full">
      {visibleFonts.map((fontSet) => {
        const isSelected = currentFontSetId === fontSet.id;
        const cleanLabel =
          fontSet.shortName.split('(')[0].trim().replace('에디토리얼 매거진', '에디토리얼');

        return (
          <button
            key={fontSet.id}
            type="button"
            onClick={() => onChangeFontSet?.(fontSet.id)}
            className={`group relative rounded-[3px] p-2 text-center transition-colors duration-150 cursor-pointer flex flex-col items-center gap-1.5 border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isSelected
                ? 'bg-current/8 border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
            }`}
            title={fontSet.description}
          >
            <div className="w-full h-10 rounded-[3px] bg-[var(--studio-bg)] border border-[var(--studio-border)] flex items-center justify-center relative select-none overflow-hidden">
              <span
                className="text-[15px] font-semibold text-[var(--studio-ink)] tracking-tight"
                style={{ fontFamily: fontSet.headingFont }}
              >
                Aa 가나
              </span>
              {isSelected && (
                <Check
                  className="w-3 h-3 text-[var(--studio-accent)] absolute top-1 right-1"
                  strokeWidth={1.5}
                />
              )}
            </div>

            <span
              className={`text-[12px] font-medium leading-tight whitespace-nowrap ${
                isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
              }`}
            >
              {cleanLabel}
            </span>
          </button>
        );
      })}
      </div>
    </div>
  );
};
