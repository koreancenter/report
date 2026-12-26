import React, { useState } from 'react';
import { Check, Sparkles, AlignLeft, AlignCenter, AlignRight } from 'lucide-react';
import { SlideData } from '../../types';
import { EDITORIAL_LAYOUTS } from '../../constants/layouts';
import { PREDEFINED_SLIDE_LAYOUTS, resolveCanonicalLayoutId } from '../../data/slideLayouts';
import { SlideContentAnalysis } from '../../utils/slideContentAnalyzer';
import { LayoutWireframe } from './dockUtils';

export type LayoutFilter = 'all' | 'mission' | 'basic' | 'split' | 'diagram';

export interface LayoutDrawerProps {
  activeSlide?: SlideData;
  activeAnalysis?: SlideContentAnalysis | null;
  onApplyLayoutToCurrent: (layoutId: string, sampleMarkdown?: string) => void;
  onChangeSlideAlign?: (align: 'left' | 'center' | 'right') => void;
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
  scripture: 'mission',
  prayer: 'mission',
  'field-report': 'mission',
  stewardship: 'mission',
  testimony: 'mission',
  partnership: 'mission',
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
  scripture: '말씀 강해',
  prayer: '중보기도',
  'field-report': '현장 보고',
  stewardship: '재정 결산',
  testimony: '사역 간증',
  partnership: '동역 안내',
};

export const LayoutDrawer: React.FC<LayoutDrawerProps> = ({
  activeSlide,
  activeAnalysis,
  onApplyLayoutToCurrent,
  onChangeSlideAlign,
  filter = 'all',
}) => {
  const [hoveredLayoutId, setHoveredLayoutId] = useState<string | null>(null);

  const visibleLayouts = EDITORIAL_LAYOUTS.filter((layout) => {
    if (filter === 'all') return true;
    return LAYOUT_CATEGORY_MAP[layout.id] === filter;
  });

  const resolvedActiveId = resolveCanonicalLayoutId(
    activeSlide?.layoutPreset || activeSlide?.type || ''
  );
  const currentAlign: 'left' | 'center' | 'right' = activeSlide?.align || 'left';

  const inspectedLayoutId = hoveredLayoutId || resolvedActiveId;
  const inspectedDef = PREDEFINED_SLIDE_LAYOUTS.find((d) => d.id === inspectedLayoutId);
  const inspectedLabel =
    SHORT_LAYOUT_LABELS[inspectedLayoutId] || inspectedDef?.nameKo || '커스텀';

  return (
    <div className="flex flex-col gap-2.5 w-full">
      {/* Compact Analysis & Alignment Control Strip */}
      {(activeAnalysis || onChangeSlideAlign) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--studio-border)]">
          {/* Left: Metrics + 1-Click Recommendation */}
          <div className="flex items-center gap-2.5 min-w-0">
            {activeAnalysis && (
              <span className="text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums whitespace-nowrap">
                글자 {activeAnalysis.metrics.pureTextLength} · 항목 {activeAnalysis.metrics.itemCount} · 이미지 {activeAnalysis.metrics.imageCount}
              </span>
            )}
            {activeAnalysis?.shouldRecommendSwitch && (
              <button
                type="button"
                onClick={() => {
                  const sample = EDITORIAL_LAYOUTS.find(
                    (l) => l.id === activeAnalysis.recommendedLayout
                  )?.sample;
                  onApplyLayoutToCurrent(activeAnalysis.recommendedLayout as string, sample);
                }}
                className="h-6 px-2 rounded-[3px] border border-[var(--studio-accent)]/40 bg-current/6 hover:bg-current/12 text-[11px] font-medium text-[var(--studio-accent)] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title={`${activeAnalysis.reason} — 추천 레이아웃 적용`}
              >
                <Sparkles className="w-3 h-3 shrink-0" strokeWidth={1.6} />
                <span>추천: {activeAnalysis.recommendedLayoutName}</span>
              </button>
            )}
          </div>

          {/* Right: Alignment / Split Flip Control */}
          {onChangeSlideAlign && (
            <div className="flex items-center gap-0.5 shrink-0">
              {(
                [
                  { id: 'left', label: '좌측', icon: <AlignLeft className="w-3 h-3" strokeWidth={1.5} /> },
                  { id: 'center', label: '중앙', icon: <AlignCenter className="w-3 h-3" strokeWidth={1.5} /> },
                  { id: 'right', label: '우측·반전', icon: <AlignRight className="w-3 h-3" strokeWidth={1.5} /> },
                ] as const
              ).map((opt) => {
                const isActive = currentAlign === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSlideAlign(opt.id)}
                    aria-pressed={isActive}
                    title={`정렬 및 분할 방향: ${opt.label}`}
                    className={`h-6 px-2 rounded-[3px] text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-current/8 text-[var(--studio-ink)] opacity-100'
                        : 'text-[var(--studio-ink)] opacity-55 hover:opacity-100 hover:bg-current/6'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 14-Layout Wireframe Selector Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 w-full">
        {visibleLayouts.map((layout) => {
          const isSelected = resolvedActiveId === layout.id;
          const isRecommended = Boolean(
            activeAnalysis?.shouldRecommendSwitch &&
              activeAnalysis.recommendedLayout === layout.id &&
              !isSelected
          );
          const label = SHORT_LAYOUT_LABELS[layout.id] || layout.name.split('(')[0].trim();

          return (
            <button
              key={layout.id}
              type="button"
              onClick={() => onApplyLayoutToCurrent(layout.id, layout.sample)}
              onMouseEnter={() => setHoveredLayoutId(layout.id)}
              onMouseLeave={() => setHoveredLayoutId(null)}
              className={`group relative p-2 rounded-[3px] text-center transition-colors duration-150 cursor-pointer flex flex-col items-center gap-1.5 border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                isSelected
                  ? 'bg-current/8 border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
              }`}
            >
              <div className="w-full h-10 rounded-[3px] bg-[var(--studio-bg)] border border-[var(--studio-border)] flex items-center justify-center relative">
                <LayoutWireframe id={layout.id} active={isSelected} />
                {isRecommended && (
                  <span className="absolute top-1 left-1.5 text-[10px] font-medium text-[var(--studio-accent)] leading-none">
                    추천
                  </span>
                )}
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

      {/* Concise Single-Line Layout Guidance Footer */}
      {inspectedDef && (
        <div className="pt-1.5 border-t border-[var(--studio-border)] flex items-center justify-between gap-3 text-[11px] text-[var(--studio-ink-muted)]">
          <span className="truncate">
            <span className="font-medium text-[var(--studio-ink)] mr-1.5">{inspectedLabel}</span>
            {inspectedDef.description}
          </span>
          <span className="font-mono text-[10px] opacity-70 shrink-0 tabular-nums">
            {visibleLayouts.length}종
          </span>
        </div>
      )}
    </div>
  );
};
