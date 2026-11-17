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
  TrendingUp,
  RotateCcw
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
  '기도'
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

  // Keyboard shortcut: Escape to close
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

  // Compute presentation flow category score for a slide
  const getFlowScore = (slide: SlideData, originalIdx: number): { score: number; label: string } => {
    const raw = (slide.rawText || '').toLowerCase();
    const title = (slide.title || '').toLowerCase();

    // 1. Cover / 표지
    if (originalIdx === 0 || slide.type === 'cover' || /표지|보고서|발표|intro|title/i.test(title)) {
      return { score: 10, label: '표지/도입' };
    }
    // 2. Scripture / 말씀 / 비전
    if (slide.type === 'quote' || /말씀|성경|구절|비전|사명|vision|scripture/i.test(title) || /말씀|구절/i.test(raw)) {
      return { score: 30, label: '말씀/비전' };
    }
    // 4. Data / 통계 / 지표
    if (slide.type === 'stats' || slide.type === 'chart' || slide.chart || /통계|현황|수치|지표|데이터|참여율|stats/i.test(title)) {
      return { score: 50, label: '통계/지표' };
    }
    // 5. Conclusion / 맺음말 / 기도
    if (/결론|맺음말|마무리|기도|감사|q&a|질문|후원/i.test(title) || /기도제목|감사합니다/i.test(raw)) {
      return { score: 60, label: '결론/기도' };
    }
    // 6. Body / 사역 본문
    return { score: 40, label: '본문/사역' };
  };

  // Count keyword occurrences in a slide
  const countKeywordMatches = (slide: SlideData, kw: string): number => {
    if (!kw.trim()) return 0;
    const target = `${slide.title} ${slide.subtitle || ''} ${(slide.items || []).join(' ')} ${(slide.content || []).join(' ')} ${slide.rawText}`.toLowerCase();
    const term = kw.trim().toLowerCase();
    if (!target.includes(term)) return 0;
    
    // Split count
    return target.split(term).length - 1;
  };

  // Calculate sorted slides with before & after mapping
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

    // Apply sorting
    toSort.sort((a, b) => {
      if (sortMode === 'title-length') {
        const diff = a.titleLength - b.titleLength;
        if (diff !== 0) {
          return direction === 'asc' ? diff : -diff;
        }
        return a.originalIdx - b.originalIdx;
      }

      if (sortMode === 'keyword') {
        if (keywordStrategy === 'presence') {
          const aHas = a.keywordCount > 0 ? 1 : 0;
          const bHas = b.keywordCount > 0 ? 1 : 0;
          if (aHas !== bHas) {
            return direction === 'asc' ? bHas - aHas : aHas - bHas;
          }
        } else {
          // frequency
          const diff = a.keywordCount - b.keywordCount;
          if (diff !== 0) {
            return direction === 'asc' ? -diff : diff;
          }
        }
        return a.originalIdx - b.originalIdx;
      }

      if (sortMode === 'alphabetical') {
        const cmp = (a.slide.title || '').localeCompare(b.slide.title || '', 'ko');
        if (cmp !== 0) {
          return direction === 'asc' ? cmp : -cmp;
        }
        return a.originalIdx - b.originalIdx;
      }

      if (sortMode === 'flow') {
        const diff = a.flow.score - b.flow.score;
        if (diff !== 0) {
          return direction === 'asc' ? diff : -diff;
        }
        return a.originalIdx - b.originalIdx;
      }

      return a.originalIdx - b.originalIdx;
    });

    const finalIndexed = [...pinnedHead, ...toSort];
    const finalSlides = finalIndexed.map(item => item.slide);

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
    // Find where currently selected slide moved to
    const targetIdx = reorderPlan.findIndex(p => p.originalIdx === currentSlideIdx);
    const newSelectedIdx = targetIdx >= 0 ? targetIdx : 0;
    onApplySort(reorderedSlides, newSelectedIdx);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl bg-[#111114] rounded-2xl shadow-[0_32px_96px_rgba(0,0,0,0.92)] flex flex-col max-h-[88vh] overflow-hidden text-[#F2EFE9] font-sans"
        role="dialog"
        aria-modal="true"
        aria-labelledby="smart-sort-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-7 py-5 bg-[#151519] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#1C1C22] flex items-center justify-center text-[#DFD6C7]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 id="smart-sort-title" className="text-sm font-medium text-[#F2EFE9] tracking-tight flex items-center gap-2">
                <span>슬라이드 스마트 정렬</span>
                <span className="text-xs font-normal text-[#9E9A92] font-mono tabular-nums">
                  · {slides.length}장
                </span>
              </h2>
              <p className="text-xs text-[#9E9A92] mt-0.5">
                제목 길이, 핵심 키워드, 프레젠테이션 스토리텔링 흐름에 맞춰 슬라이드 순서를 재배치합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1E1E24] transition-colors cursor-pointer"
            title="닫기 (ESC)"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-7 space-y-6 custom-scrollbar">

          {/* 1. Sorting Criteria Tabs */}
          <div>
            <label className="block text-xs font-medium tracking-wide text-[#DFD6C7] mb-3">
              정렬 기준 선택
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* Option 1: Title Length */}
              <button
                type="button"
                onClick={() => setSortMode('title-length')}
                className={`p-3.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                  sortMode === 'title-length'
                    ? 'bg-[#24242B] text-[#F2EFE9]'
                    : 'bg-[#17171B] text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1D1D23]'
                }`}
              >
                <AlignLeft className={`w-4 h-4 ${sortMode === 'title-length' ? 'text-[#DFD6C7]' : 'text-[#6A665F]'}`} />
                <div className="text-xs font-medium text-[#F2EFE9] mt-0.5">제목 길이 순</div>
                <div className="text-[11px] text-[#9E9A92] leading-snug">글자수 기준 오름/내림차순</div>
              </button>

              {/* Option 2: Content Keywords */}
              <button
                type="button"
                onClick={() => setSortMode('keyword')}
                className={`p-3.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                  sortMode === 'keyword'
                    ? 'bg-[#24242B] text-[#F2EFE9]'
                    : 'bg-[#17171B] text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1D1D23]'
                }`}
              >
                <Search className={`w-4 h-4 ${sortMode === 'keyword' ? 'text-[#DFD6C7]' : 'text-[#6A665F]'}`} />
                <div className="text-xs font-medium text-[#F2EFE9] mt-0.5">콘텐츠 키워드</div>
                <div className="text-[11px] text-[#9E9A92] leading-snug">지정 단어 매칭 및 빈도순</div>
              </button>

              {/* Option 3: Presentation Flow */}
              <button
                type="button"
                onClick={() => setSortMode('flow')}
                className={`p-3.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                  sortMode === 'flow'
                    ? 'bg-[#24242B] text-[#F2EFE9]'
                    : 'bg-[#17171B] text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1D1D23]'
                }`}
              >
                <Layers className={`w-4 h-4 ${sortMode === 'flow' ? 'text-[#DFD6C7]' : 'text-[#6A665F]'}`} />
                <div className="text-xs font-medium text-[#F2EFE9] mt-0.5">스토리텔링 흐름</div>
                <div className="text-[11px] text-[#9E9A92] leading-snug">표지 → 비전 → 본문 → 결론</div>
              </button>

              {/* Option 4: Alphabetical */}
              <button
                type="button"
                onClick={() => setSortMode('alphabetical')}
                className={`p-3.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                  sortMode === 'alphabetical'
                    ? 'bg-[#24242B] text-[#F2EFE9]'
                    : 'bg-[#17171B] text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1D1D23]'
                }`}
              >
                <BookOpen className={`w-4 h-4 ${sortMode === 'alphabetical' ? 'text-[#DFD6C7]' : 'text-[#6A665F]'}`} />
                <div className="text-xs font-medium text-[#F2EFE9] mt-0.5">가나다 / A-Z</div>
                <div className="text-[11px] text-[#9E9A92] leading-snug">제목 기준 사전식 정렬</div>
              </button>
            </div>
          </div>

          {/* 2. Detailed Options for Selected Mode */}
          <div className="p-4 bg-[#17171B] rounded-xl space-y-4">

            {/* Title Length Details */}
            {sortMode === 'title-length' && (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-medium text-[#F2EFE9]">정렬 방향</span>
                  <p className="text-[11px] text-[#9E9A92] mt-0.5">제목 텍스트의 글자수를 기준으로 정렬합니다.</p>
                </div>
                <div className="flex items-center gap-1 bg-[#121215] p-1 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setDirection('asc')}
                    className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'asc' ? 'bg-[#F2EFE9] text-[#09090A] font-medium' : 'text-[#9E9A92] hover:text-[#F2EFE9]'
                    }`}
                  >
                    짧은 순
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('desc')}
                    className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'desc' ? 'bg-[#F2EFE9] text-[#09090A] font-medium' : 'text-[#9E9A92] hover:text-[#F2EFE9]'
                    }`}
                  >
                    긴 순
                  </button>
                </div>
              </div>
            )}

            {/* Keyword Details */}
            {sortMode === 'keyword' && (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-[#F2EFE9]">검색할 핵심 키워드</span>
                    <span className="text-[11px] text-[#9E9A92] font-mono tabular-nums">
                      매칭 슬라이드 {reorderPlan.filter(p => p.keywordCount > 0).length}장
                    </span>
                  </div>
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="슬라이드 본문이나 제목에서 찾을 단어를 입력하세요 (예: 선교, 사역, 통계...)"
                    className="w-full bg-[#121215] rounded-lg px-3.5 py-2 text-xs text-[#F2EFE9] placeholder:text-[#6A665F] focus:outline-none focus:bg-[#1A1A20] transition-colors"
                  />
                </div>

                {/* Preset Keywords */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-[#6A665F] mr-1">추천어:</span>
                  {PRESET_KEYWORDS.map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setKeyword(tag)}
                      className={`text-[11px] px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        keyword === tag
                          ? 'bg-[#F2EFE9] text-[#09090A] font-medium'
                          : 'bg-[#1E1E24] text-[#9E9A92] hover:bg-[#26262E] hover:text-[#F2EFE9]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                {/* Keyword Match Strategy */}
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-[#9E9A92]">배치 방식</span>
                  <div className="flex items-center gap-1 bg-[#121215] p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setKeywordStrategy('presence')}
                      className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        keywordStrategy === 'presence' ? 'bg-[#F2EFE9] text-[#09090A] font-medium' : 'text-[#9E9A92] hover:text-[#F2EFE9]'
                      }`}
                    >
                      포함된 슬라이드 우선
                    </button>
                    <button
                      type="button"
                      onClick={() => setKeywordStrategy('frequency')}
                      className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        keywordStrategy === 'frequency' ? 'bg-[#F2EFE9] text-[#09090A] font-medium' : 'text-[#9E9A92] hover:text-[#F2EFE9]'
                      }`}
                    >
                      출현 빈도 높은 순
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Presentation Flow Details */}
            {sortMode === 'flow' && (
              <div className="flex items-center justify-between text-xs text-[#9E9A92] gap-3">
                <div>
                  <span className="font-medium text-[#F2EFE9]">표준 발표 시퀀스</span>
                  <p className="text-[11px] text-[#9E9A92] mt-1 leading-relaxed">
                    도입(표지) → 말씀/비전 → 사역 본문 → 통계/현황 지표 → 결론 및 기도로 자동 정렬됩니다.
                  </p>
                </div>
                <span className="text-[11px] text-[#DFD6C7] shrink-0">
                  표준 발표 흐름
                </span>
              </div>
            )}

            {/* Alphabetical Details */}
            {sortMode === 'alphabetical' && (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-medium text-[#F2EFE9]">정렬 방향</span>
                  <p className="text-[11px] text-[#9E9A92] mt-0.5">제목 텍스트를 기준으로 사전순 정렬합니다.</p>
                </div>
                <div className="flex items-center gap-1 bg-[#121215] p-1 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setDirection('asc')}
                    className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'asc' ? 'bg-[#F2EFE9] text-[#09090A] font-medium' : 'text-[#9E9A92] hover:text-[#F2EFE9]'
                    }`}
                  >
                    가나다 순 (ㄱ → ㅎ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('desc')}
                    className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      direction === 'desc' ? 'bg-[#F2EFE9] text-[#09090A] font-medium' : 'text-[#9E9A92] hover:text-[#F2EFE9]'
                    }`}
                  >
                    역순 (ㅎ → ㄱ)
                  </button>
                </div>
              </div>
            )}

            {/* Common Option: Preserve First Slide */}
            <div className="pt-2 flex items-center justify-between">
              <label
                htmlFor="preserve-cover-toggle"
                className="flex items-center gap-2.5 cursor-pointer select-none"
              >
                <div className={`w-4 h-4 rounded flex items-center justify-center transition-colors ${
                  preserveFirstSlide ? 'bg-[#F2EFE9] text-[#09090A]' : 'bg-[#222228]'
                }`}>
                  {preserveFirstSlide && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <input
                  id="preserve-cover-toggle"
                  type="checkbox"
                  checked={preserveFirstSlide}
                  onChange={(e) => setPreserveFirstSlide(e.target.checked)}
                  className="sr-only"
                />
                <span className="text-xs text-[#D6D2CA] font-medium flex items-center gap-1.5">
                  <Pin className="w-3 h-3 text-[#DFD6C7]" />
                  첫 번째 슬라이드(표지) 위치 고정
                </span>
              </label>
              <span className="text-[11px] text-[#6A665F]">
                {preserveFirstSlide ? '1번 슬라이드 유지' : '전체 슬라이드 재배치'}
              </span>
            </div>

          </div>

          {/* 3. Reorder Plan Live Preview List */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-[#DFD6C7]">순서 변경 미리보기</span>
                <span aria-hidden="true" className="text-[#6A665F]">·</span>
                <span className="text-[#9E9A92] font-mono tabular-nums">
                  {changedCount > 0 ? `${changedCount}장 위치 변경` : '순서 변동 없음'}
                </span>
              </div>
              <span className="text-[11px] text-[#6A665F]">
                현재 순서 → 예상 순서
              </span>
            </div>

            <div className="bg-[#121215] rounded-xl p-1.5 space-y-0.5 max-h-56 overflow-y-auto custom-scrollbar">
              {reorderPlan.map((item) => {
                const isSelected = item.originalIdx === currentSlideIdx;
                const isPinned = preserveFirstSlide && item.originalIdx === 0 && item.newIdx === 0;

                return (
                  <div
                    key={`${item.slide.id}-${item.originalIdx}`}
                    className={`px-3 py-2 rounded-lg flex items-center justify-between text-xs transition-colors ${
                      isSelected ? 'bg-[#1D1D24]' : 'hover:bg-[#18181D]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex items-center gap-1 font-mono text-[11px] tabular-nums shrink-0">
                        <span className="text-[#6A665F]">
                          #{String(item.originalIdx + 1).padStart(2, '0')}
                        </span>
                        <ArrowRight className="w-3 h-3 text-[#6A665F]" />
                        <span className={`font-medium ${
                          item.isMoved ? 'text-[#DFD6C7]' : 'text-[#9E9A92]'
                        }`}>
                          #{String(item.newIdx + 1).padStart(2, '0')}
                        </span>
                      </div>

                      <span className="truncate text-[#F2EFE9] font-normal max-w-[260px] sm:max-w-[340px]">
                        {item.slide.title || '제목 없는 슬라이드'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-[11px]">
                      {sortMode === 'title-length' && (
                        <span className="text-[#6A665F]">{item.titleLength}자</span>
                      )}

                      {sortMode === 'keyword' && (
                        <span className={item.keywordCount > 0 ? 'text-[#DFD6C7]' : 'text-[#6A665F]'}>
                          {item.keywordCount > 0 ? `${item.keywordCount}회 일치` : '미포함'}
                        </span>
                      )}

                      {sortMode === 'flow' && (
                        <span className="text-[#9E9A92] font-sans">{item.flow.label}</span>
                      )}

                      {isPinned ? (
                        <span className="text-[#DFD6C7] flex items-center gap-1 font-sans">
                          <Pin className="w-2.5 h-2.5" />
                          고정
                        </span>
                      ) : item.isMoved ? (
                        <span className="text-[#DFD6C7]">
                          {item.newIdx < item.originalIdx ? `↑ ${item.originalIdx - item.newIdx}` : `↓ ${item.newIdx - item.originalIdx}`}
                        </span>
                      ) : (
                        <span className="text-[#6A665F] font-sans">유지</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between px-7 py-4 bg-[#151519] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1E1E24] transition-colors cursor-pointer"
          >
            취소
          </button>

          <button
            type="button"
            onClick={handleApply}
            disabled={changedCount === 0}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              changedCount > 0
                ? 'bg-[#F2EFE9] hover:bg-white text-[#09090A]'
                : 'bg-[#1D1D24] text-[#6A665F] cursor-not-allowed'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>정렬 적용하기 ({changedCount}장 재배치)</span>
          </button>
        </div>

      </div>
    </div>
  );
};
