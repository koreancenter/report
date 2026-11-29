import React from 'react';
import { Check } from 'lucide-react';
import { CuratedFontSetId } from '../../types';
import { CURATED_FONT_SETS } from '../../utils/typography';

export type TypographyFilter = 'all' | 'serif' | 'sans';

export interface TypographyDrawerProps {
  currentFontSetId: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
  filter?: TypographyFilter;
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
}) => {
  const visibleFonts = Object.values(CURATED_FONT_SETS).filter((fontSet) => {
    if (filter === 'all') return true;
    const isSerif = SERIF_FONT_IDS.has(fontSet.id);
    return filter === 'serif' ? isSerif : !isSerif;
  });

  return (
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
  );
};
