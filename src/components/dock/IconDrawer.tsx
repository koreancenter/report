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
    <div className="flex flex-col flex-1 min-h-0 gap-2">
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-0.5 overflow-x-auto luxury-stealth-scroll">
          {ICON_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onSelectIconCategory(cat.id)}
              className={`h-7 px-2.5 rounded-[3px] text-[12px] font-medium transition-colors shrink-0 cursor-pointer ${
                selectedIconCategory === cat.id
                  ? 'bg-current/8 text-[var(--studio-ink)] opacity-100'
                  : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="relative w-40 sm:w-52 ml-auto shrink-0">
          <Search className="w-3.5 h-3.5 text-[var(--studio-ink)] opacity-55 absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
          <input
            type="text"
            value={iconSearchTerm}
            onChange={(e) => onChangeIconSearchTerm(e.target.value)}
            placeholder="심볼 검색..."
            className="w-full h-7 pl-8 pr-2.5 rounded-[3px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[12px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)] placeholder:text-[var(--studio-ink-muted)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[var(--studio-bg)] border border-[var(--studio-border)] rounded-[3px] p-2.5">
        {filteredIcons.length > 0 ? (
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {filteredIcons.map((icon: SlideIconDefinition) => (
              <button
                key={icon.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onInsertIcon(icon.id)}
                className="p-2 rounded-[3px] bg-[var(--studio-surface)] hover:bg-current/6 border border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] flex flex-col items-center justify-center gap-1.5 text-[var(--studio-ink)] opacity-75 hover:opacity-100 hover:text-[var(--studio-accent)] transition-colors cursor-pointer group"
                title={`${icon.name} · 텍스트 커서 위치에 삽입`}
              >
                <SlideIconSvg id={icon.id} size={18} strokeWidth={1.5} />
                <span className="text-[12px] font-medium text-[var(--studio-ink)] opacity-75 group-hover:opacity-100 truncate w-full text-center">
                  {icon.name}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-[12px] opacity-55">
            검색 결과가 없습니다.
          </div>
        )}
      </div>
    </div>
  );
};
