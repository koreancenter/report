import React from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { SlideData } from '../../types';
import { EDITORIAL_LAYOUTS } from '../../constants/layouts';
import { SlideContentAnalysis } from '../../utils/slideContentAnalyzer';
import { HorizontalScrollShelf, LayoutWireframe } from './dockUtils';

export interface LayoutDrawerProps {
  activeSlide?: SlideData;
  activeAnalysis: SlideContentAnalysis | null;
  onApplyLayoutToCurrent: (layoutId: string, sampleMarkdown?: string) => void;
  onAutoOptimizeAll?: () => void;
}

export const LayoutDrawer: React.FC<LayoutDrawerProps> = ({
  activeSlide,
  activeAnalysis,
  onApplyLayoutToCurrent,
  onAutoOptimizeAll
}) => {
  return (
    <div className="flex flex-col gap-2 pt-0.5 pb-1 flex-1 min-h-0 w-full">
      {activeAnalysis && (
        <div className="flex items-center justify-between px-1 py-0.5 text-[13px] shrink-0 select-none">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
            <div className="flex items-center gap-1.5 text-[13.5px] font-medium truncate">
              <span className="text-[var(--studio-ink-secondary)] font-sans truncate">
                {activeAnalysis.reason}
              </span>
              <span className="text-[var(--studio-ink-muted)]">·</span>
              <span className="text-[var(--studio-accent)] font-semibold truncate">
                {activeAnalysis.recommendedLayoutName} 제안
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-2">
            {!activeAnalysis.isCurrentLayoutMatching && (
              <button
                type="button"
                onClick={() => onApplyLayoutToCurrent(activeAnalysis.recommendedLayout as string)}
                className="px-2.5 py-1 rounded-[2px] text-[13px] font-semibold transition-colors flex items-center gap-1 cursor-pointer text-[var(--studio-ink)] bg-[var(--studio-surface-hover)] border border-[var(--studio-border-strong)] hover:border-[var(--studio-accent)]"
                title={`현재 슬라이드에 '${activeAnalysis.recommendedLayoutName}' 레이아웃 즉시 적용`}
              >
                <Sparkles className="w-3 h-3 text-[var(--studio-accent)]" strokeWidth={1.5} />
                <span>제안 적용</span>
              </button>
            )}
            {onAutoOptimizeAll && (
              <button
                type="button"
                onClick={onAutoOptimizeAll}
                className="px-2.5 py-1 rounded-[2px] text-[13px] font-medium transition-colors flex items-center gap-1 cursor-pointer text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)]"
                title="전체 슬라이드의 텍스트 분량과 이미지를 자동 분석하여 최적 레이아웃으로 일괄 최적화합니다"
              >
                <Zap className="w-3 h-3 text-[var(--studio-accent)]" />
                <span>전체 최적화</span>
              </button>
            )}
          </div>
        </div>
      )}

      <HorizontalScrollShelf className="gap-2.5 pt-0.5 pb-0.5">
        {EDITORIAL_LAYOUTS.map((layout) => {
          const isSelected = activeSlide?.type === layout.id || activeSlide?.layoutPreset === layout.id;
          const isRecommended = activeAnalysis?.recommendedLayout === layout.id;
          const cleanName = layout.name.split('(')[0].trim();

          return (
            <button
              key={layout.id}
              type="button"
              onClick={() => onApplyLayoutToCurrent(layout.id, layout.sample)}
              className={`group relative flex-1 min-w-[112px] p-2.5 rounded-[2px] text-center transition-colors duration-150 cursor-pointer flex flex-col items-center justify-center gap-2 h-full border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                isSelected
                  ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]'
                  : isRecommended
                  ? 'bg-[var(--studio-surface-alt)] border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
              }`}
            >
              <LayoutWireframe id={layout.id} active={isSelected || isRecommended} />
              <span
                className={`text-[13px] font-semibold truncate w-full ${
                  isSelected
                    ? 'text-[var(--studio-accent)]'
                    : isRecommended
                    ? 'text-[var(--studio-ink)]'
                    : 'text-[var(--studio-ink-secondary)] group-hover:text-[var(--studio-ink)]'
                }`}
              >
                {cleanName}
              </span>
              {isRecommended && !isSelected && (
                <span className="text-[13px] font-medium text-[var(--studio-accent)] tracking-[0.04em]">제안</span>
              )}
            </button>
          );
        })}
      </HorizontalScrollShelf>
    </div>
  );
};
