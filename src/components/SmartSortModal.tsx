import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowUpDown,
  Sparkles,
  X,
  Check,
  ArrowRight,
  Search,
  BookOpen,
  AlignLeft,
  Layers,
  Pin,
} from 'lucide-react';
import { SlideData } from '../types';

export type SmartSortMode = 'title-length' | 'keyword' | 'flow' | 'alphabetical';
export type SortDirection = 'asc' | 'desc';
export type KeywordStrategy = 'presence' | 'frequency';

interface SmartSortModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: SlideData[];
  currentSlideIdx: number;
  onApplySort: (reorderedSlides: SlideData[], newSelectedIdx: number) => void;
}

const PRESET_KEYWORDS = [
  '선교',
  '사역',
  '성경',
  '말씀',
  '통계',
  '비전',
  '전략',
  '현황',
  '결론',
  '기도',
];

export const SmartSortModal: React.FC<SmartSortModalProps> = ({
  isOpen,
  onClose,
  slides,
  currentSlideIdx,
  onApplySort,
}) => {
  const [sortMode, setSortMode] = useState<SmartSortMode>('title-length');
  const [direction, setDirection] = useState<SortDirection>('asc');
  const [keyword, setKeyword] = useState<string>('선교');
  const [keywordStrategy, setKeywordStrategy] = useState<KeywordStrategy>('presence');
  const [preserveFirstSlide, setPreserveFirstSlide] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const getFlowScore = (slide: SlideData, originalIdx: number): { score: number; label: string } => {
    const raw = (slide.rawText || '').toLowerCase();
    const title = (slide.title || '').toLowerCase();

    if (originalIdx === 0 || slide.type === 'cover' || /표지|보고서|발표|intro|title/i.test(title)) {
      return { score: 10, label: '표지/도입' };
    }
    if (slide.type === 'quote' || /말씀|성경|구절|비전|사명|vision|scripture/i.test(title) || /말씀|구절/i.test(raw)) {
      return { score: 30, label: '말씀/비전' };
    }
    if (slide.type === 'stats' || slide.type === 'chart' || slide.chart || /통계|현황|수치|지표|데이터|참여율|stats/i.test(title)) {
      return { score: 50, label: '통계/지표' };
    }
    if (/결론|맺음말|마무리|기도|감사|q&a|질문|후원/i.test(title) || /기도제목|감사합니다/i.test(raw)) {
      return { score: 60, label: '결론/기도' };
    }
    return { score: 40, label: '본문/사역' };
  };

  const countKeywordMatches = (slide: SlideData, kw: string): number => {
    if (!kw.trim()) return 0;
    const target = `${slide.title} ${slide.subtitle || ''} ${(slide.items || []).join(' ')} ${(slide.content || []).join(' ')} ${slide.rawText}`.toLowerCase();
    const term = kw.trim().toLowerCase();
    if (!target.includes(term)) return 0;
    return target.split(term).length - 1;
  };

  const { reorderedSlides, reorderPlan, changedCount } = useMemo(() => {
    if (!slides || slides.length === 0) {
      return { reorderedSlides: [], reorderPlan: [], changedCount: 0 };
    }

    const indexedSlides = slides.map((slide, idx) => ({
      slide,
      originalIdx: idx,
      titleLength: (slide.title || '').trim().length,
      keywordCount: countKeywordMatches(slide, keyword),
      flow: getFlowScore(slide, idx),
    }));

    let toSort = [...indexedSlides];
    let pinnedHead: typeof indexedSlides = [];

    if (preserveFirstSlide && indexedSlides.length > 1) {
      pinnedHead = [indexedSlides[0]];
      toSort = indexedSlides.slice(1);
    }

    toSort.sort((a, b) => {
      if (sortMode === 'title-length') {
        const diff = a.titleLength - b.titleLength;
        if (diff !== 0) return direction === 'asc' ? diff : -diff;
        return a.originalIdx - b.originalIdx;
      }

      if (sortMode === 'keyword') {
        if (keywordStrategy === 'presence') {
          const aHas = a.keywordCount > 0 ? 1 : 0;
          const bHas = b.keywordCount > 0 ? 1 : 0;
          if (aHas !== bHas) return direction === 'asc' ? bHas - aHas : aHas - bHas;
        } else {
          const diff = a.keywordCount - b.keywordCount;
          if (diff !== 0) return direction === 'asc' ? -diff : diff;
        }
        return a.originalIdx - b.originalIdx;
      }

      if (sortMode === 'alphabetical') {
        const cmp = (a.slide.title || '').localeCompare(b.slide.title || '', 'ko');
        if (cmp !== 0) return direction === 'asc' ? cmp : -cmp;
        return a.originalIdx - b.originalIdx;
      }

      if (sortMode === 'flow') {
        const diff = a.flow.score - b.flow.score;
        if (diff !== 0) return direction === 'asc' ? diff : -diff;
        return a.originalIdx - b.originalIdx;
      }

      return a.originalIdx - b.originalIdx;
    });

    const finalIndexed = [...pinnedHead, ...toSort];
    const finalSlides = finalIndexed.map((item) => item.slide);

    let changed = 0;
    const plan = finalIndexed.map((item, newIdx) => {
      const isMoved = item.originalIdx !== newIdx;
      if (isMoved) changed++;
      return {
        ...item,
        newIdx,
        isMoved,
      };
    });

    return {
      reorderedSlides: finalSlides,
      reorderPlan: plan,
      changedCount: changed,
    };
  }, [slides, sortMode, direction, keyword, keywordStrategy, preserveFirstSlide]);

  if (!isOpen) return null;

  const handleApply = () => {
    const targetIdx = reorderPlan.findIndex((p) => p.originalIdx === currentSlideIdx);
    const newSelectedIdx = targetIdx >= 0 ? targetIdx : 0;
    onApplySort(reorderedSlides, newSelectedIdx);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--studio-backdrop)] p-3 sm:p-6 animate-in fade-in duration-150 select-none font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] flex flex-col max-h-[88vh] overflow-hidden text-[var(--studio-ink)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="smart-sort-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
            <div>
              <h2
                id="smart-sort-title"
                className="font-sans text-[18px] sm:text-[19px] font-bold text-[var(--studio-ink)] tracking-[-0.02em] flex items-center gap-2"
              >
                <span>슬라이드 스마트 정렬</span>
                <span className="text-[14px] font-medium text-[var(--studio-ink-muted)] font-mono tabular-nums">
                  · {slides.length}장
                </span>
              </h2>
              <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1">
                제목 길이, 핵심 키워드, 프레젠테이션 스토리텔링 흐름에 맞춰 슬라이드 순서를 재배치합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1.5 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
            title="닫기 (ESC)"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Criteria Underline Tab Bar */}
        <div className="px-6 sm:px-7 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center gap-6 overflow-x-auto scrollbar-none shrink-0">
          {[
            { id: 'title-length' as SmartSortMode, label: '제목 길이 순', icon: AlignLeft },
            { id: 'keyword' as SmartSortMode, label: '콘텐츠 키워드', icon: Search },
            { id: 'flow' as SmartSortMode, label: '스토리텔링 흐름', icon: Layers },
            { id: 'alphabetical' as SmartSortMode, label: '가나다 / A-Z', icon: BookOpen },
          ].map(({ id, label, icon: TabIcon }) => {
            const active = sortMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSortMode(id)}
                className={`py-3.5 border-b-2 text-[14px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                    : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                }`}
              >
                <TabIcon className="w-4 h-4" strokeWidth={1.7} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-7 space-y-6 custom-scrollbar">
          {/* 1. Selected Criteria Options */}
          <section className="space-y-4 pb-5 border-b border-[var(--studio-border)]">
            {sortMode === 'title-length' && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[14px] font-bold text-[var(--studio-ink)]">정렬 방향</span>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                    제목 텍스트의 글자수를 기준으로 정렬합니다.
                  </p>
                </div>
                <div className="flex items-center gap-1 border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] p-0.5 rounded-[2px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setDirection('asc')}
                    className={`px-3.5 py-1.5 text-[13px] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'asc'
                        ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                        : 'font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    짧은 순
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('desc')}
                    className={`px-3.5 py-1.5 text-[13px] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'desc'
                        ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                        : 'font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    긴 순
                  </button>
                </div>
              </div>
            )}

            {sortMode === 'keyword' && (
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[14px] font-bold text-[var(--studio-ink)]">검색할 핵심 키워드</span>
                    <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] font-mono tabular-nums">
                      매칭 슬라이드 {reorderPlan.filter((p) => p.keywordCount > 0).length}장
                    </span>
                  </div>
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="슬라이드 본문이나 제목에서 찾을 단어를 입력하세요 (예: 선교, 사역, 통계...)"
                    className="w-full bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] rounded-[2px] px-3.5 py-2.5 text-[14px] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] mr-1">추천어:</span>
                  {PRESET_KEYWORDS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setKeyword(tag)}
                      className={`text-[13px] px-3 py-1 rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap ${
                        keyword === tag
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] border-[var(--studio-accent)] font-semibold'
                          : 'bg-transparent border-[var(--studio-border)] font-medium text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[14px] font-medium text-[var(--studio-ink-secondary)]">배치 방식</span>
                  <div className="flex items-center gap-1 border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] p-0.5 rounded-[2px]">
                    <button
                      type="button"
                      onClick={() => setKeywordStrategy('presence')}
                      className={`px-3.5 py-1.5 text-[13px] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                        keywordStrategy === 'presence'
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                          : 'font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      포함된 슬라이드 우선
                    </button>
                    <button
                      type="button"
                      onClick={() => setKeywordStrategy('frequency')}
                      className={`px-3.5 py-1.5 text-[13px] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                        keywordStrategy === 'frequency'
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                          : 'font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      출현 빈도 높은 순
                    </button>
                  </div>
                </div>
              </div>
            )}

            {sortMode === 'flow' && (
              <div className="flex items-center justify-between text-[14px] text-[var(--studio-ink-secondary)] gap-4">
                <div>
                  <span className="font-bold text-[var(--studio-ink)]">표준 발표 시퀀스</span>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1 leading-relaxed">
                    도입(표지) → 말씀/비전 → 사역 본문 → 통계/현황 지표 → 결론 및 기도로 자동 정렬됩니다.
                  </p>
                </div>
                <span className="text-[13px] text-[var(--studio-accent)] shrink-0 font-semibold whitespace-nowrap">
                  표준 발표 흐름
                </span>
              </div>
            )}

            {sortMode === 'alphabetical' && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[14px] font-bold text-[var(--studio-ink)]">정렬 방향</span>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                    제목 텍스트를 기준으로 사전순 정렬합니다.
                  </p>
                </div>
                <div className="flex items-center gap-1 border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] p-0.5 rounded-[2px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setDirection('asc')}
                    className={`px-3.5 py-1.5 text-[13px] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'asc'
                        ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                        : 'font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    가나다 순 (ㄱ → ㅎ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('desc')}
                    className={`px-3.5 py-1.5 text-[13px] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'desc'
                        ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                        : 'font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    역순 (ㅎ → ㄱ)
                  </button>
                </div>
              </div>
            )}

            {/* Common Option: Preserve First Slide */}
            <div className="pt-4 border-t border-[var(--studio-border)] flex items-center justify-between gap-3">
              <label
                htmlFor="preserve-cover-toggle"
                className="flex items-center gap-2.5 cursor-pointer select-none"
              >
                <div
                  className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition-colors ${
                    preserveFirstSlide
                      ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                      : 'bg-transparent border-[var(--studio-border-strong)]'
                  }`}
                >
                  {preserveFirstSlide && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <input
                  id="preserve-cover-toggle"
                  type="checkbox"
                  checked={preserveFirstSlide}
                  onChange={(e) => setPreserveFirstSlide(e.target.checked)}
                  className="sr-only"
                />
                <span className="text-[14px] text-[var(--studio-ink)] font-semibold flex items-center gap-1.5">
                  <Pin className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                  첫 번째 슬라이드(표지) 위치 고정
                </span>
              </label>
              <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap">
                {preserveFirstSlide ? '1번 슬라이드 유지' : '전체 슬라이드 재배치'}
              </span>
            </div>
          </section>

          {/* 2. Reorder Plan Live Preview List */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[14px]">
                <span className="font-bold text-[var(--studio-ink)]">순서 변경 미리보기</span>
                <span aria-hidden="true" className="text-[var(--studio-ink-muted)]">·</span>
                <span className="text-[var(--studio-accent)] font-mono tabular-nums font-semibold">
                  {changedCount > 0 ? `${changedCount}장 위치 변경` : '순서 변동 없음'}
                </span>
              </div>
              <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">현재 순서 → 예상 순서</span>
            </div>

            <div className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)] max-h-60 overflow-y-auto custom-scrollbar">
              {reorderPlan.map((item) => {
                const isSelected = item.originalIdx === currentSlideIdx;
                const isPinned = preserveFirstSlide && item.originalIdx === 0 && item.newIdx === 0;

                return (
                  <div
                    key={`${item.slide.id}-${item.originalIdx}`}
                    className={`px-2 py-2.5 flex items-center justify-between text-[14px] transition-colors ${
                      isSelected ? 'bg-[var(--studio-surface-alt)]' : 'hover:bg-[var(--studio-surface-hover)]/45'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex items-center gap-1 font-mono text-[13px] tabular-nums shrink-0">
                        <span className="font-medium text-[var(--studio-ink-muted)]">
                          #{String(item.originalIdx + 1).padStart(2, '0')}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
                        <span
                          className={`font-semibold ${
                            item.isMoved ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink-secondary)]'
                          }`}
                        >
                          #{String(item.newIdx + 1).padStart(2, '0')}
                        </span>
                      </div>

                      <span className="truncate text-[var(--studio-ink)] font-medium max-w-[280px] sm:max-w-[380px]">
                        {item.slide.title || '제목 없는 슬라이드'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-[13px] font-medium">
                      {sortMode === 'title-length' && (
                        <span className="text-[var(--studio-ink-muted)]">{item.titleLength}자</span>
                      )}

                      {sortMode === 'keyword' && (
                        <span className={item.keywordCount > 0 ? 'text-[var(--studio-accent)] font-semibold' : 'text-[var(--studio-ink-muted)]'}>
                          {item.keywordCount > 0 ? `${item.keywordCount}회 일치` : '미포함'}
                        </span>
                      )}

                      {sortMode === 'flow' && (
                        <span className="text-[var(--studio-ink-secondary)] font-sans">{item.flow.label}</span>
                      )}

                      {isPinned ? (
                        <span className="text-[var(--studio-accent)] flex items-center gap-1 font-sans font-semibold">
                          <Pin className="w-3 h-3" />
                          고정
                        </span>
                      ) : item.isMoved ? (
                        <span className="text-[var(--studio-accent)] font-semibold">
                          {item.newIdx < item.originalIdx
                            ? `↑ ${item.originalIdx - item.newIdx}`
                            : `↓ ${item.newIdx - item.originalIdx}`}
                        </span>
                      ) : (
                        <span className="text-[var(--studio-ink-muted)] font-sans">유지</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 sm:px-7 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
          >
            취소
          </button>

          <button
            type="button"
            onClick={handleApply}
            disabled={changedCount === 0}
            className={`flex items-center gap-1.5 px-5 py-2 rounded-[2px] text-[14px] font-semibold transition-opacity whitespace-nowrap shrink-0 ${
              changedCount > 0
                ? 'bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] cursor-pointer'
                : 'bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[var(--studio-ink-muted)] cursor-not-allowed'
            }`}
          >
            <ArrowUpDown className="w-4 h-4" />
            <span>정렬 적용하기 ({changedCount}장 재배치)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
