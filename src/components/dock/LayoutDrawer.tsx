import React from 'react';
import { Check } from 'lucide-react';
import { SlideData } from '../../types';
import { EDITORIAL_LAYOUTS } from '../../constants/layouts';
import { SlideContentAnalysis } from '../../utils/slideContentAnalyzer';
import { LayoutWireframe } from './dockUtils';

export type LayoutFilter = 'all' | 'basic' | 'split' | 'diagram';

export interface LayoutDrawerProps {
  activeSlide?: SlideData;
  activeAnalysis?: SlideContentAnalysis | null;
  onApplyLayoutToCurrent: (layoutId: string, sampleMarkdown?: string) => void;
  onAutoOptimizeAll?: () => void;
  filter?: LayoutFilter;
}

const LAYOUT_CATEGORY_MAP: Record<string, Exclude<LayoutFilter, 'all'>> = {
  cover: 'basic',
  quote: 'basic',
  'content-focus': 'basic',
  list: 'basic',
  terminal: 'basic',
  split: 'split',
  'visual-split': 'split',
  'two-column': 'split',
  lookbook: 'split',
  gallery: 'split',
  stats: 'diagram',
  process: 'diagram',
  timeline: 'diagram',
  matrix: 'diagram',
};

const SHORT_LAYOUT_LABELS: Record<string, string> = {
  cover: '표지',
  quote: '인용구',
  split: '4:6 분할',
  lookbook: '컬렉션',
  'visual-split': '이미지 분할',
  'content-focus': '본문 집중',
  gallery: '갤러리',
  'two-column': '2단 분할',
  stats: '핵심 지표',
  list: '목록',
  terminal: '명세서',
  process: '프로세스',
  timeline: '타임라인',
  matrix: '2×2 매트릭스',
};

export const LayoutDrawer: React.FC<LayoutDrawerProps> = ({
  activeSlide,
  onApplyLayoutToCurrent,
  filter = 'all',
}) => {
  const visibleLayouts = EDITORIAL_LAYOUTS.filter((layout) => {
    if (filter === 'all') return true;
    return LAYOUT_CATEGORY_MAP[layout.id] === filter;
  });

  return (
    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 w-full">
      {visibleLayouts.map((layout) => {
        const isSelected = activeSlide?.type === layout.id || activeSlide?.layoutPreset === layout.id;
        const label = SHORT_LAYOUT_LABELS[layout.id] || layout.name.split('(')[0].trim();

        return (
          <button
            key={layout.id}
            type="button"
            onClick={() => onApplyLayoutToCurrent(layout.id, layout.sample)}
            className={`group relative p-2 rounded-[3px] text-center transition-colors duration-150 cursor-pointer flex flex-col items-center gap-1.5 border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isSelected
                ? 'bg-current/8 border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
            }`}
          >
            <div className="w-full h-10 rounded-[3px] bg-[var(--studio-bg)] border border-[var(--studio-border)] flex items-center justify-center relative">
              <LayoutWireframe id={layout.id} active={isSelected} />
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
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
