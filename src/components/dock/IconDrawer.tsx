import React from 'react';
import { Search } from 'lucide-react';
import {
  ICON_CATEGORIES,
  IconCategory,
  SlideIconDefinition,
  SlideIconSvg
} from '../../utils/slideIcons';

export interface IconDrawerProps {
  selectedIconCategory: IconCategory;
  onSelectIconCategory: (cat: IconCategory) => void;
  iconSearchTerm: string;
  onChangeIconSearchTerm: (term: string) => void;
  filteredIcons: SlideIconDefinition[];
  onInsertIcon: (iconId: string) => void;
}

export const IconDrawer: React.FC<IconDrawerProps> = ({
  selectedIconCategory,
  onSelectIconCategory,
  iconSearchTerm,
  onChangeIconSearchTerm,
  filteredIcons,
  onInsertIcon
}) => {
  return (
    <div className="flex flex-col flex-1 min-h-0 pt-1 gap-2">
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar text-[13px] font-medium">
          {ICON_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectIconCategory(cat.id)}
              className={`px-3 py-1 rounded-[2px] transition-colors shrink-0 cursor-pointer border ${
                selectedIconCategory === cat.id
                  ? 'text-[var(--studio-ink)] font-semibold bg-[var(--studio-surface-hover)] border-[var(--studio-border-strong)]'
                  : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border-transparent hover:bg-[var(--studio-surface-alt)]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="relative w-44 sm:w-60 ml-auto shrink-0">
          <Search className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={iconSearchTerm}
            onChange={(e) => onChangeIconSearchTerm(e.target.value)}
            placeholder="아이콘 검색..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[14px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)] placeholder:text-[var(--studio-ink-muted)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--studio-bg)] border border-[var(--studio-border)] rounded-[2px] p-2.5">
        {filteredIcons.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
            {filteredIcons.map((icon: SlideIconDefinition) => (
              <button
                key={icon.id}
                type="button"
                onClick={() => onInsertIcon(icon.id)}
                className="p-2 rounded-[2px] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] flex flex-col items-center justify-center gap-1 text-[var(--studio-ink-secondary)] hover:text-[var(--studio-accent)] transition-colors cursor-pointer group"
                title={icon.name}
              >
                <SlideIconSvg id={icon.id} size={18} strokeWidth={1.5} />
                <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink)] truncate w-full text-center">
                  {icon.name}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="py-4 text-center text-[14px] font-medium text-[var(--studio-ink-muted)]">
            검색 결과가 없습니다.
          </div>
        )}
      </div>
    </div>
  );
};
