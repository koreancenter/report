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
    // 2. Agenda / 목차
    if (slide.type === 'agenda' || slide.type === 'toc' || /목차|순서|개요|contents|agenda/i.test(title)) {
      return { score: 20, label: '목차/개요' };
    }
    // 3. Scripture / 말씀 / 비전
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div 
        className="w-full max-w-2xl bg-[#141519] border border-stone-800 rounded-xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden text-stone-200 font-sans"
        role="dialog"
        aria-modal="true"
        aria-labelledby="smart-sort-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-800/80 bg-[#17181d] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-stone-800/90 border border-stone-700/60 flex items-center justify-center text-[#c8a97e]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 id="smart-sort-title" className="text-sm font-semibold text-stone-100 flex items-center gap-2">
                <span>슬라이드 스마트 정렬</span>
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-stone-800 text-[#c8a97e] font-normal border border-stone-700/50">
                  총 {slides.length}장
                </span>
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                제목 길이, 핵심 키워드, 프레젠테이션 스토리텔링 흐름에 맞춰 슬라이드 순서를 재배치합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-stone-400 hover:text-white hover:bg-stone-800/80 transition-colors"
            title="닫기 (ESC)"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body: Left controls & Right Preview */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          
          {/* 1. Sorting Criteria Tabs */}
          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-stone-400 mb-2 font-medium">
              정렬 기준 선택 (Sorting Mode)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {/* Option 1: Title Length */}
              <button
                type="button"
                onClick={() => setSortMode('title-length')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                  sortMode === 'title-length'
                    ? 'bg-stone-800/90 border-[#c8a97e]/60 text-white shadow-xs'
                    : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200 hover:bg-stone-800/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <AlignLeft className={`w-4 h-4 ${sortMode === 'title-length' ? 'text-[#c8a97e]' : 'text-stone-500'}`} />
                  {sortMode === 'title-length' && <div className="w-1.5 h-1.5 rounded-full bg-[#c8a97e]" />}
                </div>
                <div className="text-xs font-semibold text-stone-200 mt-1">제목 길이 순</div>
                <div className="text-[11px] text-stone-400 leading-tight">글자수 기준 오름/내림차순</div>
              </button>

              {/* Option 2: Content Keywords */}
              <button
                type="button"
                onClick={() => setSortMode('keyword')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                  sortMode === 'keyword'
                    ? 'bg-stone-800/90 border-[#c8a97e]/60 text-white shadow-xs'
                    : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200 hover:bg-stone-800/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Search className={`w-4 h-4 ${sortMode === 'keyword' ? 'text-[#c8a97e]' : 'text-stone-500'}`} />
                  {sortMode === 'keyword' && <div className="w-1.5 h-1.5 rounded-full bg-[#c8a97e]" />}
                </div>
                <div className="text-xs font-semibold text-stone-200 mt-1">콘텐츠 키워드</div>
                <div className="text-[11px] text-stone-400 leading-tight">지정 단어 매칭 및 빈도순</div>
              </button>

              {/* Option 3: Presentation Flow */}
              <button
                type="button"
                onClick={() => setSortMode('flow')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                  sortMode === 'flow'
                    ? 'bg-stone-800/90 border-[#c8a97e]/60 text-white shadow-xs'
                    : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200 hover:bg-stone-800/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Layers className={`w-4 h-4 ${sortMode === 'flow' ? 'text-[#c8a97e]' : 'text-stone-500'}`} />
                  {sortMode === 'flow' && <div className="w-1.5 h-1.5 rounded-full bg-[#c8a97e]" />}
                </div>
                <div className="text-xs font-semibold text-stone-200 mt-1">스토리텔링 흐름</div>
                <div className="text-[11px] text-stone-400 leading-tight">표지 → 목차 → 본문 → 결론</div>
              </button>

              {/* Option 4: Alphabetical */}
              <button
                type="button"
                onClick={() => setSortMode('alphabetical')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                  sortMode === 'alphabetical'
                    ? 'bg-stone-800/90 border-[#c8a97e]/60 text-white shadow-xs'
                    : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200 hover:bg-stone-800/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <BookOpen className={`w-4 h-4 ${sortMode === 'alphabetical' ? 'text-[#c8a97e]' : 'text-stone-500'}`} />
                  {sortMode === 'alphabetical' && <div className="w-1.5 h-1.5 rounded-full bg-[#c8a97e]" />}
                </div>
                <div className="text-xs font-semibold text-stone-200 mt-1">가나다 / A-Z</div>
                <div className="text-[11px] text-stone-400 leading-tight">제목 기준 사전식 정렬</div>
              </button>
            </div>
          </div>

          {/* 2. Detailed Options for Selected Mode */}
          <div className="p-3.5 bg-stone-900/50 rounded-lg border border-stone-800/80 space-y-3">
            
            {/* Title Length Details */}
            {sortMode === 'title-length' && (
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-stone-300">정렬 방향</span>
                  <p className="text-[11px] text-stone-400">제목 텍스트의 글자수를 기준으로 정렬합니다.</p>
                </div>
                <div className="flex items-center gap-1 bg-stone-800/80 p-0.5 rounded-md border border-stone-700/60">
                  <button
                    type="button"
                    onClick={() => setDirection('asc')}
                    className={`px-2.5 py-1 text-xs rounded transition-colors ${
                      direction === 'asc' ? 'bg-[#c8a97e] text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    짧은 순 (오름차순)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('desc')}
                    className={`px-2.5 py-1 text-xs rounded transition-colors ${
                      direction === 'desc' ? 'bg-[#c8a97e] text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    긴 순 (내림차순)
                  </button>
                </div>
              </div>
            )}

            {/* Keyword Details */}
            {sortMode === 'keyword' && (
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-stone-300">검색할 핵심 키워드</span>
                    <span className="text-[11px] text-stone-400 font-mono">
                      매칭 슬라이드: {reorderPlan.filter(p => p.keywordCount > 0).length}장
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="슬라이드 본문이나 제목에서 찾을 단어를 입력하세요 (예: 선교, 사역, 통계...)"
                      className="w-full bg-[#111113] border border-stone-700 rounded-lg px-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-[#c8a97e]"
                    />
                  </div>
                </div>

                {/* Preset Keyword Pills */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-stone-400 font-mono mr-1">추천 태그:</span>
                  {PRESET_KEYWORDS.map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setKeyword(tag)}
                      className={`text-[11px] px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                        keyword === tag 
                          ? 'bg-[#c8a97e]/20 text-[#e6cb9e] border-[#c8a97e]/50 font-medium'
                          : 'bg-stone-800/60 text-stone-300 border-stone-700/60 hover:bg-stone-800 hover:text-white'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>

                {/* Keyword Match Strategy */}
                <div className="flex items-center justify-between pt-1 border-t border-stone-800">
                  <span className="text-xs text-stone-300">배치 방식</span>
                  <div className="flex items-center gap-1 bg-stone-800/80 p-0.5 rounded-md border border-stone-700/60">
                    <button
                      type="button"
                      onClick={() => setKeywordStrategy('presence')}
                      className={`px-2.5 py-1 text-xs rounded transition-colors ${
                        keywordStrategy === 'presence' ? 'bg-[#c8a97e] text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      포함된 슬라이드 우선 배치
                    </button>
                    <button
                      type="button"
                      onClick={() => setKeywordStrategy('frequency')}
                      className={`px-2.5 py-1 text-xs rounded transition-colors ${
                        keywordStrategy === 'frequency' ? 'bg-[#c8a97e] text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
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
              <div className="flex items-center justify-between text-xs text-stone-300">
                <div>
                  <span className="font-medium text-stone-200">표준 발표 시퀀스</span>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    도입(표지) → 목차(아젠다) → 말씀/비전 → 사역 본문 → 통계/현황 지표 → 결론 및 기도로 자동 정렬됩니다.
                  </p>
                </div>
                <div className="px-2 py-1 rounded bg-[#c8a97e]/15 text-[#e6cb9e] border border-[#c8a97e]/30 text-[11px] font-mono shrink-0">
                  표준 6단계 흐름
                </div>
              </div>
            )}

            {/* Alphabetical Details */}
            {sortMode === 'alphabetical' && (
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-stone-300">정렬 방향</span>
                  <p className="text-[11px] text-stone-400">제목 텍스트를 기준으로 사전순 정렬합니다.</p>
                </div>
                <div className="flex items-center gap-1 bg-stone-800/80 p-0.5 rounded-md border border-stone-700/60">
                  <button
                    type="button"
                    onClick={() => setDirection('asc')}
                    className={`px-2.5 py-1 text-xs rounded transition-colors ${
                      direction === 'asc' ? 'bg-[#c8a97e] text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    가나다 순 (ㄱ → ㅎ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('desc')}
                    className={`px-2.5 py-1 text-xs rounded transition-colors ${
                      direction === 'desc' ? 'bg-[#c8a97e] text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    역순 (ㅎ → ㄱ)
                  </button>
                </div>
              </div>
            )}

            {/* Common Option: Preserve First Slide (Title Cover) */}
            <div className="pt-2 border-t border-stone-800 flex items-center justify-between">
              <label 
                htmlFor="preserve-cover-toggle" 
                className="flex items-center gap-2 cursor-pointer select-none"
              >
                <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                  preserveFirstSlide ? 'bg-[#c8a97e] border-[#c8a97e] text-stone-950' : 'bg-stone-800 border-stone-600'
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
                <span className="text-xs text-stone-300 font-medium flex items-center gap-1.5">
                  <Pin className="w-3 h-3 text-[#c8a97e]" />
                  첫 번째 슬라이드(표지) 위치 고정
                </span>
              </label>
              <span className="text-[11px] text-stone-400 font-mono">
                {preserveFirstSlide ? '1번 슬라이드 유지' : '전체 슬라이드 재배치'}
              </span>
            </div>

          </div>

          {/* 3. Reorder Plan Live Preview List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400 font-medium">
                  순서 변경 미리보기 (Order Preview)
                </span>
                <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-stone-800 text-stone-300 border border-stone-700">
                  {changedCount > 0 ? `${changedCount}장 위치 변경` : '순서 변동 없음'}
                </span>
              </div>
              <span className="text-[11px] text-stone-400">
                현재 순서 → 예상 순서
              </span>
            </div>

            <div className="bg-[#111114] border border-stone-800 rounded-lg overflow-hidden divide-y divide-stone-800/80 max-h-56 overflow-y-auto custom-scrollbar">
              {reorderPlan.map((item) => {
                const isSelected = item.originalIdx === currentSlideIdx;
                const isPinned = preserveFirstSlide && item.originalIdx === 0 && item.newIdx === 0;

                return (
                  <div
                    key={`${item.slide.id}-${item.originalIdx}`}
                    className={`px-3 py-2 flex items-center justify-between text-xs transition-colors ${
                      isSelected ? 'bg-stone-800/50' : 'hover:bg-stone-900/60'
                    }`}
                  >
                    {/* Left: Original -> Target position */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex items-center gap-1 font-mono text-[11px] tabular-nums shrink-0">
                        <span className="text-stone-400">
                          #{String(item.originalIdx + 1).padStart(2, '0')}
                        </span>
                        <ArrowRight className="w-3 h-3 text-stone-600" />
                        <span className={`font-semibold ${
                          item.isMoved 
                            ? 'text-[#c8a97e] bg-[#c8a97e]/15 px-1 rounded border border-[#c8a97e]/30' 
                            : 'text-stone-300'
                        }`}>
                          #{String(item.newIdx + 1).padStart(2, '0')}
                        </span>
                      </div>

                      {/* Title */}
                      <span className="truncate text-stone-200 font-medium max-w-[260px] sm:max-w-[340px]">
                        {item.slide.title || '제목 없는 슬라이드'}
                      </span>
                    </div>

                    {/* Right: Mode Badge & Move Delta */}
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Metric Tag depending on mode */}
                      {sortMode === 'title-length' && (
                        <span className="text-[10px] font-mono text-stone-400 bg-stone-800 px-1.5 py-0.5 rounded border border-stone-700/60">
                          {item.titleLength}자
                        </span>
                      )}

                      {sortMode === 'keyword' && (
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          item.keywordCount > 0
                            ? 'bg-[#c8a97e]/20 text-[#e6cb9e] border-[#c8a97e]/40 font-semibold'
                            : 'bg-stone-800/60 text-stone-400 border-stone-700/60'
                        }`}>
                          {item.keywordCount > 0 ? `${item.keywordCount}회 일치` : '미포함'}
                        </span>
                      )}

                      {sortMode === 'flow' && (
                        <span className="text-[10px] font-mono text-stone-300 bg-stone-800 px-1.5 py-0.5 rounded border border-stone-700/60">
                          {item.flow.label}
                        </span>
                      )}

                      {/* Pinned Tag or Delta Tag */}
                      {isPinned ? (
                        <span className="text-[10px] font-mono text-[#c8a97e] bg-[#c8a97e]/10 px-1.5 py-0.5 rounded border border-[#c8a97e]/30 flex items-center gap-1">
                          <Pin className="w-2.5 h-2.5" />
                          고정
                        </span>
                      ) : item.isMoved ? (
                        <span className="text-[10px] font-mono text-[#e6cb9e] bg-[#c8a97e]/20 px-1.5 py-0.5 rounded font-medium">
                          {item.newIdx < item.originalIdx ? `↑ ${item.originalIdx - item.newIdx}` : `↓ ${item.newIdx - item.originalIdx}`}
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-stone-500">
                          유지
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-stone-800 bg-[#17181d] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-stone-400 hover:text-stone-200 hover:bg-stone-800/80 transition-colors cursor-pointer"
          >
            취소
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleApply}
              disabled={changedCount === 0}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-sm ${
                changedCount > 0
                  ? 'bg-[#c8a97e] hover:bg-[#d8b98e] text-stone-950 font-bold active:scale-[0.98]'
                  : 'bg-stone-800 text-stone-500 cursor-not-allowed border border-stone-700/50'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>정렬 적용하기 ({changedCount}장 재배치)</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
