import React from 'react';
import { Check } from 'lucide-react';
import { CuratedFontSetId } from '../../types';
import { CURATED_FONT_SETS } from '../../utils/typography';
import { HorizontalScrollShelf } from './dockUtils';

export interface TypographyDrawerProps {
  currentFontSetId: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
}

export const TypographyDrawer: React.FC<TypographyDrawerProps> = ({
  currentFontSetId,
  onChangeFontSet
}) => {
  return (
    <HorizontalScrollShelf className="pt-1 pb-1">
      {Object.values(CURATED_FONT_SETS).map((fontSet) => {
        const isSelected = currentFontSetId === fontSet.id;
        const cleanName = fontSet.name.split('(')[0].trim();

        return (
          <button
            key={fontSet.id}
            type="button"
            onClick={() => onChangeFontSet?.(fontSet.id)}
            className={`group relative h-full flex-1 min-w-[172px] rounded-[2px] overflow-hidden p-3.5 text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isSelected
                ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title={`${fontSet.name} — ${fontSet.description}`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] tracking-[0.02em] truncate">
                {fontSet.englishPair}
              </span>
              {isSelected && <Check className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0 ml-1.5" />}
            </div>

            <div className="my-auto select-none py-1">
              <div
                className="text-base sm:text-lg font-semibold text-[var(--studio-ink)] tracking-tight leading-snug truncate"
                style={{ fontFamily: fontSet.fontFamily }}
              >
                {cleanName}
              </div>
              <div
                className="text-[13.5px] font-medium text-[var(--studio-ink-secondary)] italic tracking-normal truncate mt-1"
                style={{ fontFamily: fontSet.headingFont }}
              >
                {fontSet.englishSpecimen}
              </div>
            </div>
          </button>
        );
      })}
    </HorizontalScrollShelf>
  );
};
