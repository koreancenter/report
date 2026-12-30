import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Replace,
  CornerDownLeft,
  X,
  Play,
  Plus,
  Copy,
  Download,
  FileText,
  FolderOpen,
  BookOpen,
  Keyboard,
  Undo2,
  Redo2,
  Image as ImageIcon,
  Grid2x2,
} from 'lucide-react';
import { SlideData } from '../types';
import { findAndReplaceInSlidesJson } from '../utils/slideJsonUtils';

export interface CommandPaletteAction {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  icon: React.ReactNode;
  run: () => void;
}

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: SlideData[];
  currentSlideIdx: number;
  onReplaceSlides: (nextSlides: SlideData[]) => void;
  onSelectSlide: (idx: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: () => void;
  onToggleFullscreen: () => void;
  onOpenPrompter: () => void;
  onOpenExporter: () => void;
  onOpenProjectLibrary: () => void;
  onOpenSlideSorter?: () => void;
  onOpenImageGallery: () => void;
  onToggleFocusReadMode: () => void;
  onOpenShortcuts: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

type PaletteTab = 'command' | 'replace';

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  slides,
  currentSlideIdx,
  onReplaceSlides,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onToggleFullscreen,
  onOpenPrompter,
  onOpenExporter,
  onOpenProjectLibrary,
  onOpenSlideSorter,
  onOpenImageGallery,
  onToggleFocusReadMode,
  onOpenShortcuts,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onToast,
}) => {
  const [tab, setTab] = useState<PaletteTab>('command');
  const [query, setQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIndex(0);
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [isOpen, tab]);

  const actions = useMemo<CommandPaletteAction[]>(() => {
    const base: CommandPaletteAction[] = [
      {
        id: 'present',
        label: '전체화면 발표 시작',
        group: '발표',
        shortcut: 'F',
        icon: <Play className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onToggleFullscreen,
      },
      {
        id: 'prompter',
        label: '발표자 프롬프터 열기',
        group: '발표',
        shortcut: 'P',
        icon: <FileText className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onOpenPrompter,
      },
      {
        id: 'focus',
        label: '집중 읽기 모드 전환',
        group: '발표',
        shortcut: 'R',
        icon: <BookOpen className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onToggleFocusReadMode,
      },
      {
        id: 'add-slide',
        label: '새 슬라이드 추가',
        group: '편집',
        icon: <Plus className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onAddSlide,
      },
      {
        id: 'duplicate-slide',
        label: '현재 슬라이드 복제',
        group: '편집',
        icon: <Copy className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onDuplicateSlide,
      },
      {
        id: 'gallery',
        label: '이미지 라이브러리 열기',
        group: '편집',
        shortcut: 'Ctrl+G',
        icon: <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onOpenImageGallery,
      },
      {
        id: 'export',
        label: '내보내기 및 웹 링크 공유',
        group: '문서',
        shortcut: 'E',
        icon: <Download className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onOpenExporter,
      },
      {
        id: 'library',
        label: '프로젝트 보관함 열기',
        group: '문서',
        icon: <FolderOpen className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onOpenProjectLibrary,
      },
      ...(onOpenSlideSorter
        ? [
            {
              id: 'slide-sorter',
              label: '슬라이드 정렬 개요 열기',
              group: '문서',
              shortcut: 'G',
              icon: <Grid2x2 className="w-3.5 h-3.5" strokeWidth={1.6} />,
              run: onOpenSlideSorter,
            },
          ]
        : []),
      {
        id: 'shortcuts',
        label: '키보드 단축키 가이드',
        group: '도움말',
        shortcut: '?',
        icon: <Keyboard className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onOpenShortcuts,
      },
    ];
    if (canUndo) {
      base.push({
        id: 'undo',
        label: '실행 취소',
        group: '편집',
        shortcut: 'Ctrl+Z',
        icon: <Undo2 className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onUndo,
      });
    }
    if (canRedo) {
      base.push({
        id: 'redo',
        label: '다시 실행',
        group: '편집',
        shortcut: 'Ctrl+Shift+Z',
        icon: <Redo2 className="w-3.5 h-3.5" strokeWidth={1.6} />,
        run: onRedo,
      });
    }
    return base;
  }, [
    canUndo,
    canRedo,
    onToggleFullscreen,
    onOpenPrompter,
    onToggleFocusReadMode,
    onAddSlide,
    onDuplicateSlide,
    onOpenImageGallery,
    onOpenExporter,
    onOpenProjectLibrary,
    onOpenShortcuts,
    onUndo,
    onRedo,
  ]);

  const trimmed = query.trim().toLowerCase();

  const filteredActions = useMemo(() => {
    if (!trimmed) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(trimmed) ||
        a.group.toLowerCase().includes(trimmed)
    );
  }, [actions, trimmed]);

  const filteredSlides = useMemo(() => {
    return slides
      .map((s, idx) => ({
        idx,
        title: s.title?.trim() || '제목 없는 장면',
        subtitle: s.subtitle?.trim() || '',
        searchBlob: `${idx + 1} ${s.title || ''} ${s.subtitle || ''} ${s.content.join(' ')} ${s.items.join(' ')}`.toLowerCase(),
      }))
      .filter((s) => (!trimmed ? true : s.searchBlob.includes(trimmed)));
  }, [slides, trimmed]);

  const combinedItems = useMemo(() => {
    const items: Array<
      | { kind: 'action'; action: CommandPaletteAction }
      | { kind: 'slide'; slideIdx: number; title: string; subtitle: string }
    > = [];
    for (const action of filteredActions) {
      items.push({ kind: 'action', action });
    }
    for (const s of filteredSlides) {
      items.push({ kind: 'slide', slideIdx: s.idx, title: s.title, subtitle: s.subtitle });
    }
    return items;
  }, [filteredActions, filteredSlides]);

  useEffect(() => {
    setSelectedIndex((prev) =>
      combinedItems.length === 0 ? 0 : Math.min(prev, combinedItems.length - 1)
    );
  }, [combinedItems.length]);

  const searchResults = useMemo(() => {
    if (tab !== 'replace' || !query.trim()) {
      return { matches: [] as Array<{ slideIdx: number; slideTitle: string; matchCount: number; snippet: string }>, totalMatches: 0 };
    }
    const cleanQuery = query.trim();
    const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
    const matches: Array<{ slideIdx: number; slideTitle: string; matchCount: number; snippet: string }> = [];
    let totalMatches = 0;

    slides.forEach((s, slideIdx) => {
      const textParts = [
        s.title,
        s.subtitle,
        s.category,
        s.metaLine,
        s.quoteText,
        s.quoteAuthor,
        s.bigStatValue,
        s.bigStatLabel,
        s.bigStatNote,
        s.profileRole,
        s.profileContact,
        ...(s.bodyParagraphs || []),
        ...(s.items || []),
        ...(s.pairItems || []).flatMap((p) => [p.left, p.right]),
        ...(s.columns || []).flatMap((c) => [c.title, ...c.items]),
      ].filter(Boolean) as string[];
      const blob = textParts.join(' · ');
      const found = blob.match(regex);
      if (found && found.length > 0) {
        totalMatches += found.length;
        const firstIdx = blob.search(regex);
        const start = Math.max(0, firstIdx - 20);
        const snippet = blob.slice(start, start + 90);
        matches.push({
          slideIdx,
          slideTitle: s.title?.trim() || '제목 없는 슬라이드',
          matchCount: found.length,
          snippet: start > 0 ? `…${snippet}` : snippet,
        });
      }
    });

    return { matches, totalMatches };
  }, [tab, slides, query, caseSensitive]);

  const executeReplace = (scope: 'current' | 'all') => {
    if (!query.trim()) return;
    if (scope === 'current') {
      const target = slides[currentSlideIdx];
      if (!target) return;
      const { nextSlides: replacedArr, totalReplaced } = findAndReplaceInSlidesJson(
        [target],
        query,
        replaceText,
        caseSensitive
      );
      if (totalReplaced === 0) {
        onToast?.('info', '일치하는 텍스트가 없습니다.', '바꾸기 결과');
        return;
      }
      const nextAll = slides.map((s, idx) => (idx === currentSlideIdx ? replacedArr[0] : s));
      onReplaceSlides(nextAll);
      onToast?.(
        'success',
        `${currentSlideIdx + 1}번 슬라이드에서 ${totalReplaced}곳을 변경했습니다.`,
        '텍스트 바꾸기 완료'
      );
      return;
    }

    const { nextSlides, totalReplaced } = findAndReplaceInSlidesJson(
      slides,
      query,
      replaceText,
      caseSensitive
    );
    if (totalReplaced === 0) {
      onToast?.('info', '일치하는 텍스트가 없습니다.', '바꾸기 결과');
      return;
    }
    onReplaceSlides(nextSlides);
    onToast?.('success', `전체 슬라이드에서 총 ${totalReplaced}곳을 변경했습니다.`, '텍스트 바꾸기 완료');
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        if (document.activeElement === searchInputRef.current) {
          e.preventDefault();
          setTab((prev) => (prev === 'command' ? 'replace' : 'command'));
          return;
        }
      }
      if (tab === 'command' && combinedItems.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % combinedItems.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + combinedItems.length) % combinedItems.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = combinedItems[selectedIndex];
          if (!chosen) return;
          onClose();
          if (chosen.kind === 'action') {
            chosen.action.run();
          } else {
            onSelectSlide(chosen.slideIdx);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, tab, combinedItems, selectedIndex, onClose, onSelectSlide]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-[var(--studio-backdrop)] flex items-start justify-center pt-[12vh] p-4 font-sans"
        >
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="빠른 명령 및 전체 검색·치환"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-elevated)] text-[var(--studio-ink)] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.28)] overflow-hidden flex flex-col max-h-[72vh]"
          >
            {/* Mode Tabs */}
            <div className="flex items-center justify-between px-4 border-b border-[var(--studio-border)] bg-[var(--studio-surface)] shrink-0">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setTab('command')}
                  className={`relative py-2.5 inline-flex items-center gap-1.5 text-[12.5px] cursor-pointer transition-colors ${
                    tab === 'command'
                      ? 'font-semibold text-[var(--studio-ink)]'
                      : 'font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>빠른 명령 · 이동</span>
                  {tab === 'command' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--studio-ink)]"
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('replace')}
                  className={`relative py-2.5 inline-flex items-center gap-1.5 text-[12.5px] cursor-pointer transition-colors ${
                    tab === 'replace'
                      ? 'font-semibold text-[var(--studio-ink)]'
                      : 'font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  <Replace className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>전체 찾기 · 바꾸기</span>
                  {tab === 'replace' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--studio-ink)]"
                    />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="p-1 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="px-4 py-3 border-b border-[var(--studio-border)] space-y-2.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <Search className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" strokeWidth={1.7} />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  placeholder={
                    tab === 'command'
                      ? '명령어 또는 슬라이드 제목·내용 검색...'
                      : '찾을 단어 또는 문장 입력...'
                  }
                  className="flex-1 bg-transparent text-[14.5px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none"
                />
                {tab === 'replace' && (
                  <button
                    type="button"
                    onClick={() => setCaseSensitive((prev) => !prev)}
                    aria-pressed={caseSensitive}
                    title="대소문자 구분"
                    className={`h-7 px-2 rounded-[2px] border font-mono text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      caseSensitive
                        ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] border-[var(--studio-accent)]'
                        : 'border-[var(--studio-border)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    Aa
                  </button>
                )}
              </div>

              {tab === 'replace' && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="flex-1 flex items-center gap-2.5 px-2.5 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)]/55">
                    <Replace className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] shrink-0" strokeWidth={1.6} />
                    <input
                      type="text"
                      value={replaceText}
                      onChange={(e) => setReplaceText(e.target.value)}
                      placeholder="바꿀 내용 입력..."
                      className="flex-1 bg-transparent text-[13.5px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={!query}
                      onClick={() => executeReplace('current')}
                      className="h-8 px-2.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 text-[12px] font-medium cursor-pointer whitespace-nowrap"
                    >
                      현재 슬라이드
                    </button>
                    <button
                      type="button"
                      disabled={!query || searchResults.totalMatches === 0}
                      onClick={() => executeReplace('all')}
                      className="h-8 px-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-35 text-[var(--studio-accent-ink)] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      전체 바꾸기{searchResults.totalMatches > 0 ? ` (${searchResults.totalMatches})` : ''}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="overflow-y-auto custom-scrollbar divide-y divide-[var(--studio-border)]">
              {tab === 'command' ? (
                combinedItems.length === 0 ? (
                  <div className="py-10 text-center text-[13px] text-[var(--studio-ink-muted)]">
                    일치하는 명령이나 슬라이드가 없습니다.
                  </div>
                ) : (
                  combinedItems.map((item, idx) => {
                    const isSelected = idx === selectedIndex;
                    if (item.kind === 'action') {
                      return (
                        <button
                          key={item.action.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => {
                            onClose();
                            item.action.run();
                          }}
                          className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                              : 'hover:bg-[var(--studio-surface)]/70 text-[var(--studio-ink-secondary)]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[var(--studio-accent)] shrink-0">
                              {item.action.icon}
                            </span>
                            <span className="text-[13.5px] font-medium truncate">
                              {item.action.label}
                            </span>
                            <span className="text-[11px] font-mono text-[var(--studio-ink-muted)] shrink-0">
                              {item.action.group}
                            </span>
                          </div>
                          {item.action.shortcut && (
                            <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink-muted)] shrink-0">
                              {item.action.shortcut}
                            </kbd>
                          )}
                        </button>
                      );
                    }
                    return (
                      <button
                        key={`slide-${item.slideIdx}`}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => {
                          onClose();
                          onSelectSlide(item.slideIdx);
                        }}
                        className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                            : 'hover:bg-[var(--studio-surface)]/70 text-[var(--studio-ink-secondary)]'
                        }`}
                      >
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono text-[11.5px] font-semibold tabular-nums text-[var(--studio-ink-muted)] shrink-0">
                            {String(item.slideIdx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-[13.5px] font-medium truncate">
                            {item.title}
                          </span>
                          {item.subtitle && (
                            <span className="hidden sm:inline text-[12px] text-[var(--studio-ink-muted)] truncate">
                              {item.subtitle}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-[var(--studio-ink-muted)] shrink-0 inline-flex items-center gap-1">
                          이동
                          <CornerDownLeft className="w-3 h-3" />
                        </span>
                      </button>
                    );
                  })
                )
              ) : !query ? (
                <div className="py-10 text-center text-[13px] text-[var(--studio-ink-muted)]">
                  찾을 단어를 입력하면 전체 슬라이드의 일치 위치가 표시됩니다.
                </div>
              ) : searchResults.matches.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[var(--studio-ink-muted)]">
                  일치하는 항목이 없습니다.
                </div>
              ) : (
                searchResults.matches.map((m) => (
                  <button
                    key={m.slideIdx}
                    type="button"
                    onClick={() => {
                      onSelectSlide(m.slideIdx);
                      onClose();
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-mono text-[11.5px] font-semibold tabular-nums text-[var(--studio-ink-muted)] shrink-0">
                          {String(m.slideIdx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[13.5px] font-semibold text-[var(--studio-ink)] truncate">
                          {m.slideTitle}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--studio-accent)] font-semibold shrink-0">
                        {m.matchCount}건
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[var(--studio-ink-muted)] truncate pl-6">
                      {m.snippet}
                    </p>
                  </button>
                ))
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2 border-t border-[var(--studio-border)] bg-[var(--studio-surface)] flex items-center justify-between text-[11.5px] font-mono text-[var(--studio-ink-muted)] shrink-0">
              <span>↑↓ 이동 · Enter 실행 · Tab 탭 전환</span>
              <span>ESC 닫기</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
