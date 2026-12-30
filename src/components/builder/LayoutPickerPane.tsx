import React, { useState } from 'react';
import { Check } from 'lucide-react';
import {
  ALL_LAYOUT_SPECS,
  LAYOUT_CATEGORY_LABELS,
  LayoutCategoryKey,
  getLayoutSpec,
} from '../../data/layoutFieldSchemas';
import { LayoutWireframe } from '../dock/dockUtils';

export interface LayoutPickerPaneProps {
  activeLayoutId?: string;
  onSelectLayout: (layoutId: string) => void;
}

export const LayoutPickerPane: React.FC<LayoutPickerPaneProps> = ({
  activeLayoutId,
  onSelectLayout,
}) => {
  const [category, setCategory] = useState<LayoutCategoryKey>('all');
  const resolvedActive = getLayoutSpec(activeLayoutId).id;

  const visibleLayouts =
    category === 'all'
      ? ALL_LAYOUT_SPECS
      : ALL_LAYOUT_SPECS.filter((l) => l.category === category);

  return (
    <aside
      aria-label="슬라이드 레이아웃 선택"
      className="h-full min-h-0 flex flex-col bg-[var(--studio-surface)] border-r border-[var(--studio-border)] select-none"
    >
      {/* Compact Header with Single Category Dropdown (44px total height) */}
      <div className="h-[44px] px-2 border-b border-[var(--studio-border)] flex items-center gap-1.5 shrink-0">
        <select
          aria-label="레이아웃 분류 선택"
          value={category}
          onChange={(e) => setCategory(e.target.value as LayoutCategoryKey)}
          className="flex-1 min-w-0 h-8 px-2 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] text-[12px] font-semibold text-[var(--studio-ink)] cursor-pointer focus:outline-none focus:border-[var(--studio-accent)]"
        >
          {LAYOUT_CATEGORY_LABELS.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.label}
            </option>
          ))}
        </select>
        <span className="text-[11px] font-mono tabular-nums text-[var(--studio-ink-muted)] shrink-0">
          {visibleLayouts.length}
        </span>
      </div>

      {/* Single-Column Scrollable Layout Cards (extra bottom clearance for floating dock) */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2 pb-20">
        <div className="grid grid-cols-1 gap-1.5">
          {visibleLayouts.map((layout) => {
            const isActive = layout.id === resolvedActive;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => onSelectLayout(layout.id)}
                title={layout.description}
                aria-pressed={isActive}
                className={`relative w-full py-2 px-2 rounded-[5px] border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--studio-accent)] ${
                  isActive
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] ring-1 ring-[var(--studio-accent)]/40'
                    : 'border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-alt)]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] flex items-center justify-center"
                  >
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                )}
                <LayoutWireframe id={layout.id} active={isActive} />
                <span
                  className={`text-[12px] leading-tight text-center break-keep w-full truncate ${
                    isActive
                      ? 'font-bold text-[var(--studio-ink)]'
                      : 'font-medium text-[var(--studio-ink-secondary)]'
                  }`}
                >
                  {layout.nameKo}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
