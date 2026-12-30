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
      {/* Header */}
      <div className="px-3.5 pt-3.5 pb-2.5 border-b border-[var(--studio-border)] shrink-0">
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <h2 className="text-[15px] font-bold text-[var(--studio-ink)] tracking-[-0.01em]">
            슬라이드 레이아웃
          </h2>
          <span className="text-[12px] font-mono tabular-nums text-[var(--studio-ink-muted)]">
            {visibleLayouts.length}종
          </span>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-1">
          {LAYOUT_CATEGORY_LABELS.map((cat) => {
            const isSelected = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                aria-pressed={isSelected}
                className={`h-8 px-2.5 rounded-[4px] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                    : 'bg-[var(--studio-surface-alt)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Layout Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2.5">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
          {visibleLayouts.map((layout) => {
            const isActive = layout.id === resolvedActive;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => onSelectLayout(layout.id)}
                title={layout.description}
                aria-pressed={isActive}
                className={`relative min-h-[76px] p-2.5 rounded-[5px] border text-left flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--studio-accent)] ${
                  isActive
                    ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] ring-1 ring-[var(--studio-accent)]/40'
                    : 'border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/55 hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-alt)]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] flex items-center justify-center"
                  >
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                )}
                <LayoutWireframe id={layout.id} active={isActive} />
                <span
                  className={`text-[12.5px] leading-tight text-center break-keep ${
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
