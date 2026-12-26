import { useState, useEffect, useCallback, useRef } from 'react';
import {
  SlideData,
  InsertImageOptions,
  SlideCanvasElement,
  SlideObjectTransform,
  SlideChartType,
} from '../types';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { parseMarkdownToSlides } from '../parser';
import { getChartTypeLabel } from '../utils/chartUtils';
import { optimizeSlideForMissionImage } from '../utils/missionLayoutOptimizer';
import { reformatSlideMarkdown, PREDEFINED_SLIDE_LAYOUTS, resolveCanonicalLayoutId } from '../data/slideLayouts';
import {
  findSlideRangeInMarkdown,
  updateSlideAlignInMarkdown,
  SlideBackgroundPatch,
  updateSlideBackgroundInMarkdown,
  updateAllSlidesBackgroundInMarkdown,
  sortMarkdownTableInSlide,
  updateMarkdownTableCellInSlide,
  TableSortDirection,
  SlideCanvasObjectPayload,
  SelectedSlideObject,
  extractMarkdownImageInSlide,
  removeMarkdownImageInSlide,
  extractMarkdownTableInSlide,
  removeMarkdownTableInSlide,
  extractMarkdownChartInSlide,
  removeMarkdownChartInSlide,
  insertMarkdownObjectInSlide,
  addCanvasElementToSlide,
  updateCanvasElementInSlide,
  batchUpdateCanvasElementsInSlide,
  removeCanvasElementInSlide,
  removeMultipleCanvasElementsInSlide,
  reorderCanvasElementInSlide,
  updateObjectLayoutInSlide,
  updateTextScaleInSlide,
} from '../utils/slideUtils';
import { getElementKindLabel } from '../utils/canvasObjectUtils';
import {
  DeckProjectRecord,
  ensureDeckLibraryInitialized,
  syncDeckInLibrary,
  createDeckRecord,
  duplicateDeckRecord,
  renameDeckRecord,
  deleteDeckRecord,
  setActiveDeckId as persistActiveDeckId,
} from '../utils/deckLibrary';

const MAX_HISTORY_SIZE = 60;

export interface TableSortState {
  slideIdx: number;
  colIdx: number;
  direction: TableSortDirection;
}

const DEFAULT_DOC_TITLE = '2026 동남아시아 선교 사역 보고';

interface UseSlideDeckOptions {
  onToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  isSandbox?: boolean;
}

export function useSlideDeck({ onToast, isSandbox = false }: UseSlideDeckOptions) {
  const isSandboxRef = useRef<boolean>(isSandbox);
  isSandboxRef.current = isSandbox;

  // 0. Multi-Project Library Initialization
  const initialLibraryRef = useRef<{ decks: DeckProjectRecord[]; activeDeck: DeckProjectRecord } | null>(null);
  if (initialLibraryRef.current === null && !isSandbox) {
    initialLibraryRef.current = ensureDeckLibraryInitialized();
  }

  const [decks, setDecks] = useState<DeckProjectRecord[]>(() =>
    isSandbox
      ? []
      : initialLibraryRef.current?.decks || []
  );
  const [activeDeckId, setActiveDeckIdState] = useState<string | null>(() =>
    isSandbox
      ? null
      : initialLibraryRef.current?.activeDeck.id || null
  );
  const activeDeckIdRef = useRef<string | null>(activeDeckId);
  activeDeckIdRef.current = activeDeckId;

  // 1. Markdown Source State
  const [markdown, setMarkdown] = useState<string>(() => {
    if (isSandbox) return DEFAULT_MARKDOWN;
    if (initialLibraryRef.current?.activeDeck) {
      return initialLibraryRef.current.activeDeck.markdown;
    }
    try {
      const saved = localStorage.getItem('reportm_slide_markdown') || localStorage.getItem('retro_slide_markdown');
      return saved !== null ? saved : DEFAULT_MARKDOWN;
    } catch {
      return DEFAULT_MARKDOWN;
    }
  });

  // 2. Parsed Slides & Active Index
  const [slides, setSlides] = useState<SlideData[]>(() => parseMarkdownToSlides(markdown));
  const [currentSlideIdx, setCurrentSlideIdx] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<number>(1);

  const changeSlideIdx = useCallback((newIdx: number | ((prev: number) => number)) => {
    setCurrentSlideIdx((prev) => {
      const next = typeof newIdx === 'function' ? newIdx(prev) : newIdx;
      if (next > prev) setSlideDirection(1);
      else if (next < prev) setSlideDirection(-1);
      return next;
    });
  }, []);

  // 3. Document Title
  const [docTitle, setDocTitle] = useState<string>(() => {
    if (isSandbox) return DEFAULT_DOC_TITLE;
    if (initialLibraryRef.current?.activeDeck) {
      return initialLibraryRef.current.activeDeck.title;
    }
    try {
      return localStorage.getItem('reportm_slide_title') || DEFAULT_DOC_TITLE;
    } catch {
      return DEFAULT_DOC_TITLE;
    }
  });
  const docTitleRef = useRef<string>(docTitle);
  docTitleRef.current = docTitle;
  const markdownRef = useRef<string>(markdown);
  markdownRef.current = markdown;

  // 3-B. Deck-Wide Undo / Redo History
  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean }>({
    canUndo: false,
    canRedo: false,
  });
  const pastStackRef = useRef<string[]>([]);
  const futureStackRef = useRef<string[]>([]);
  const lastCommittedMarkdownRef = useRef<string>(markdown);
  const isApplyingHistoryRef = useRef<boolean>(false);
  const historyDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncHistoryMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: pastStackRef.current.length > 0,
      canRedo: futureStackRef.current.length > 0,
    });
  }, []);

  const resetHistory = useCallback((baselineMarkdown: string) => {
    if (historyDebounceTimerRef.current) {
      clearTimeout(historyDebounceTimerRef.current);
      historyDebounceTimerRef.current = null;
    }
    pastStackRef.current = [];
    futureStackRef.current = [];
    lastCommittedMarkdownRef.current = baselineMarkdown;
    syncHistoryMeta();
  }, [syncHistoryMeta]);

  useEffect(() => {
    if (isApplyingHistoryRef.current) {
      isApplyingHistoryRef.current = false;
      lastCommittedMarkdownRef.current = markdown;
      return;
    }
    if (markdown === lastCommittedMarkdownRef.current) return;

    if (historyDebounceTimerRef.current) {
      clearTimeout(historyDebounceTimerRef.current);
    }
    historyDebounceTimerRef.current = setTimeout(() => {
      const prevSnapshot = lastCommittedMarkdownRef.current;
      if (markdown !== prevSnapshot) {
        pastStackRef.current = [...pastStackRef.current.slice(-(MAX_HISTORY_SIZE - 1)), prevSnapshot];
        futureStackRef.current = [];
        lastCommittedMarkdownRef.current = markdown;
        syncHistoryMeta();
      }
      historyDebounceTimerRef.current = null;
    }, 350);

    return () => {
      if (historyDebounceTimerRef.current) {
        clearTimeout(historyDebounceTimerRef.current);
      }
    };
  }, [markdown, syncHistoryMeta]);

  const handleUndo = useCallback(() => {
    if (historyDebounceTimerRef.current) {
      clearTimeout(historyDebounceTimerRef.current);
      historyDebounceTimerRef.current = null;
    }
    const current = markdownRef.current;
    if (current !== lastCommittedMarkdownRef.current) {
      futureStackRef.current = [current, ...futureStackRef.current.slice(0, MAX_HISTORY_SIZE - 1)];
      isApplyingHistoryRef.current = true;
      setMarkdown(lastCommittedMarkdownRef.current);
      syncHistoryMeta();
      onToast('info', '직전 변경 사항을 되돌렸습니다.', '실행 취소');
      return true;
    }
    if (pastStackRef.current.length === 0) return false;
    const prev = pastStackRef.current[pastStackRef.current.length - 1];
    pastStackRef.current = pastStackRef.current.slice(0, -1);
    futureStackRef.current = [current, ...futureStackRef.current.slice(0, MAX_HISTORY_SIZE - 1)];
    isApplyingHistoryRef.current = true;
    lastCommittedMarkdownRef.current = prev;
    setMarkdown(prev);
    syncHistoryMeta();
    onToast('info', '이전 상태로 되돌렸습니다.', '실행 취소');
    return true;
  }, [syncHistoryMeta, onToast]);

  const handleRedo = useCallback(() => {
    if (futureStackRef.current.length === 0) return false;
    const next = futureStackRef.current[0];
    futureStackRef.current = futureStackRef.current.slice(1);
    pastStackRef.current = [...pastStackRef.current.slice(-(MAX_HISTORY_SIZE - 1)), markdownRef.current];
    isApplyingHistoryRef.current = true;
    lastCommittedMarkdownRef.current = next;
    setMarkdown(next);
    syncHistoryMeta();
    onToast('info', '취소했던 변경 사항을 다시 적용했습니다.', '다시 실행');
    return true;
  }, [syncHistoryMeta, onToast]);

  const handleUpdateDocTitle = useCallback((newTitle: string) => {
    setDocTitle(newTitle);
    docTitleRef.current = newTitle;
    if (!isSandboxRef.current) {
      try {
        localStorage.setItem('reportm_slide_title', newTitle);
        if (activeDeckIdRef.current) {
          const updated = syncDeckInLibrary(activeDeckIdRef.current, newTitle, markdownRef.current);
          setDecks(updated);
        }
      } catch (_) {}
    }
  }, []);

  // 4. Save Status & 3-Second Debounced Auto-Save
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('saved');
  const isFirstMountRef = useRef<boolean>(true);
  const lastSavedMarkdownRef = useRef<string>(markdown);

  const enterGuestSandbox = useCallback(() => {
    setMarkdown(DEFAULT_MARKDOWN);
    setDocTitle(DEFAULT_DOC_TITLE);
    docTitleRef.current = DEFAULT_DOC_TITLE;
    setCurrentSlideIdx(0);
    setSlideDirection(1);
    lastSavedMarkdownRef.current = DEFAULT_MARKDOWN;
    resetHistory(DEFAULT_MARKDOWN);
    setSaveStatus('saved');
  }, [resetHistory]);

  const reloadFromStorage = useCallback(() => {
    try {
      const { decks: nextDecks, activeDeck } = ensureDeckLibraryInitialized();
      setDecks(nextDecks);
      setActiveDeckIdState(activeDeck.id);
      activeDeckIdRef.current = activeDeck.id;
      setMarkdown(activeDeck.markdown);
      setDocTitle(activeDeck.title);
      docTitleRef.current = activeDeck.title;
      setCurrentSlideIdx(0);
      setSlideDirection(1);
      lastSavedMarkdownRef.current = activeDeck.markdown;
      resetHistory(activeDeck.markdown);
      setSaveStatus('saved');
    } catch {
      enterGuestSandbox();
    }
  }, [enterGuestSandbox, resetHistory]);

  const handleManualSave = useCallback(() => {
    if (isSandboxRef.current) {
      lastSavedMarkdownRef.current = markdown;
      setSaveStatus('saved');
      onToast(
        'info',
        '게스트 체험 모드에서는 편집 내용이 저장되지 않습니다. 로컬 계정을 만들면 브라우저에 자동 저장됩니다.',
        '저장되지 않음 (게스트)'
      );
      return;
    }
    setSaveStatus('saving');
    try {
      localStorage.setItem('reportm_slide_markdown', markdown);
      localStorage.setItem('reportm_slide_title', docTitleRef.current);
      localStorage.removeItem('retro_slide_markdown');
      if (activeDeckIdRef.current) {
        setDecks(syncDeckInLibrary(activeDeckIdRef.current, docTitleRef.current, markdown));
      }
    } catch (_) {}
    lastSavedMarkdownRef.current = markdown;
    setTimeout(() => {
      setSaveStatus('saved');
      onToast('success', '대본이 안전하게 저장되었습니다.', '저장 완료');
    }, 150);
  }, [markdown, onToast]);

  const handleCreateDeck = useCallback((customTitle?: string, initialMarkdown?: string) => {
    const title = (customTitle || '').trim() || `새 프로젝트 ${decks.length + 1}`;
    const starterMd =
      initialMarkdown && initialMarkdown.trim()
        ? initialMarkdown.trim()
        : `<!-- layout: cover, align: center -->\n# ${title}\n## 부제목을 입력하세요\n\n- 핵심 목표 1\n- 핵심 목표 2`;
    if (isSandboxRef.current) {
      setMarkdown(starterMd);
      setDocTitle(title);
      docTitleRef.current = title;
      changeSlideIdx(0);
      resetHistory(starterMd);
      lastSavedMarkdownRef.current = starterMd;
      setSaveStatus('saved');
      onToast('info', '게스트 체험 모드에서 새 문서를 열었습니다. (저장되지 않음)', '새 프로젝트');
      return;
    }
    // Persist current deck before switching
    if (activeDeckIdRef.current) {
      syncDeckInLibrary(activeDeckIdRef.current, docTitleRef.current, markdownRef.current);
    }
    const { created, decks: nextDecks } = createDeckRecord(title, starterMd);
    setDecks(nextDecks);
    setActiveDeckIdState(created.id);
    activeDeckIdRef.current = created.id;
    setMarkdown(created.markdown);
    setDocTitle(created.title);
    docTitleRef.current = created.title;
    changeSlideIdx(0);
    resetHistory(created.markdown);
    lastSavedMarkdownRef.current = created.markdown;
    try {
      localStorage.setItem('reportm_slide_markdown', created.markdown);
      localStorage.setItem('reportm_slide_title', created.title);
    } catch (_) {}
    setSaveStatus('saved');
    onToast('success', `'${created.title}' 프로젝트가 생성되었습니다.`, '새 프로젝트');
  }, [decks.length, changeSlideIdx, resetHistory, onToast]);

  const handleSelectDeck = useCallback((deckId: string) => {
    if (isSandboxRef.current) return;
    if (deckId === activeDeckIdRef.current) return;
    // Save current active deck first
    const currentId = activeDeckIdRef.current;
    const updatedDecks = currentId
      ? syncDeckInLibrary(currentId, docTitleRef.current, markdownRef.current)
      : decks;
    const target = updatedDecks.find((d) => d.id === deckId);
    if (!target) return;
    persistActiveDeckId(target.id);
    setDecks(updatedDecks);
    setActiveDeckIdState(target.id);
    activeDeckIdRef.current = target.id;
    setMarkdown(target.markdown);
    setDocTitle(target.title);
    docTitleRef.current = target.title;
    changeSlideIdx(0);
    resetHistory(target.markdown);
    lastSavedMarkdownRef.current = target.markdown;
    try {
      localStorage.setItem('reportm_slide_markdown', target.markdown);
      localStorage.setItem('reportm_slide_title', target.title);
    } catch (_) {}
    setSaveStatus('saved');
    onToast('success', `'${target.title}' 프로젝트를 열었습니다.`, '프로젝트 전환');
  }, [decks, changeSlideIdx, resetHistory, onToast]);

  const handleDuplicateDeck = useCallback((deckId: string) => {
    if (isSandboxRef.current) return;
    if (activeDeckIdRef.current === deckId) {
      syncDeckInLibrary(deckId, docTitleRef.current, markdownRef.current);
    }
    const { created, decks: nextDecks } = duplicateDeckRecord(deckId);
    if (!created) return;
    setDecks(nextDecks);
    onToast('success', `'${created.title}' 사본이 생성되었습니다.`, '프로젝트 복제');
  }, [onToast]);

  const handleRenameDeck = useCallback((deckId: string, newTitle: string) => {
    if (isSandboxRef.current) return;
    const nextDecks = renameDeckRecord(deckId, newTitle);
    setDecks(nextDecks);
    if (deckId === activeDeckIdRef.current) {
      setDocTitle(newTitle.trim());
      docTitleRef.current = newTitle.trim();
      try {
        localStorage.setItem('reportm_slide_title', newTitle.trim());
      } catch (_) {}
    }
    onToast('info', '프로젝트 이름이 변경되었습니다.', '이름 변경');
  }, [onToast]);

  const handleDeleteDeck = useCallback((deckId: string) => {
    if (isSandboxRef.current) return;
    const wasActive = deckId === activeDeckIdRef.current;
    const { decks: nextDecks, nextActiveDeck } = deleteDeckRecord(deckId);
    setDecks(nextDecks);
    if (wasActive && nextActiveDeck) {
      setActiveDeckIdState(nextActiveDeck.id);
      activeDeckIdRef.current = nextActiveDeck.id;
      setMarkdown(nextActiveDeck.markdown);
      setDocTitle(nextActiveDeck.title);
      docTitleRef.current = nextActiveDeck.title;
      changeSlideIdx(0);
      resetHistory(nextActiveDeck.markdown);
      lastSavedMarkdownRef.current = nextActiveDeck.markdown;
      try {
        localStorage.setItem('reportm_slide_markdown', nextActiveDeck.markdown);
        localStorage.setItem('reportm_slide_title', nextActiveDeck.title);
      } catch (_) {}
    }
    onToast('info', '프로젝트가 보관함에서 삭제되었습니다.', '프로젝트 삭제');
  }, [changeSlideIdx, resetHistory, onToast]);

  const handleNewProject = useCallback(() => {
    handleCreateDeck(DEFAULT_DOC_TITLE);
  }, [handleCreateDeck]);

  const handleResetTemplate = useCallback((templateMarkdown: string) => {
    setMarkdown(templateMarkdown);
    changeSlideIdx(0);
    handleUpdateDocTitle(DEFAULT_DOC_TITLE);
    if (!isSandboxRef.current) {
      try {
        localStorage.setItem('reportm_slide_markdown', templateMarkdown);
        if (activeDeckIdRef.current) {
          setDecks(syncDeckInLibrary(activeDeckIdRef.current, DEFAULT_DOC_TITLE, templateMarkdown));
        }
      } catch (_) {}
    }
    lastSavedMarkdownRef.current = templateMarkdown;
    resetHistory(templateMarkdown);
    setSaveStatus('saved');
    onToast('success', '선교 사역 보고서 템플릿으로 복원되었습니다.');
  }, [changeSlideIdx, handleUpdateDocTitle, resetHistory, onToast]);

  // Fast live parser for instant canvas & layout preview
  useEffect(() => {
    const parsed = parseMarkdownToSlides(markdown);
    setSlides(parsed);
    changeSlideIdx(prev => prev >= parsed.length ? Math.max(0, parsed.length - 1) : prev);
  }, [markdown, changeSlideIdx]);

  // Debounced AutoSave: saves to localStorage after 3 seconds of user inactivity (skipped in sandbox)
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }

    if (isSandbox) {
      setSaveStatus('saved');
      return;
    }

    if (markdown === lastSavedMarkdownRef.current) {
      return;
    }

    // Indicate that modifications are pending save
    setSaveStatus('saving');

    const autoSaveTimer = setTimeout(() => {
      if (isSandboxRef.current) return;
      try {
        localStorage.setItem('reportm_slide_markdown', markdown);
        localStorage.setItem('reportm_slide_title', docTitleRef.current);
        localStorage.removeItem('retro_slide_markdown');
        if (activeDeckIdRef.current) {
          setDecks(syncDeckInLibrary(activeDeckIdRef.current, docTitleRef.current, markdown));
        }
      } catch (_) {}
      lastSavedMarkdownRef.current = markdown;
      setSaveStatus('saved');
    }, 3000);

    return () => clearTimeout(autoSaveTimer);
  }, [markdown, isSandbox]);

  // 5. Drag and Drop Slide Reordering
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const moveSlide = useCallback((fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= slides.length) return;
    const updatedSlides = [...slides];
    const [movedItem] = updatedSlides.splice(fromIdx, 1);
    updatedSlides.splice(toIdx, 0, movedItem);
    const newMarkdown = updatedSlides.map(s => s.rawText.trim()).join('\n\n---\n\n');
    setMarkdown(newMarkdown);
    changeSlideIdx(toIdx);
  }, [slides, changeSlideIdx]);

  const handleDragStart = (_: React.DragEvent, idx: number) => setDraggedIdx(idx);
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === idx) return;
    setDragOverIdx(idx);
  };
  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
  };
  const handleDrop = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === targetIdx) return;
    moveSlide(draggedIdx, targetIdx);
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  // 6. Slide Mutation Helpers
  const handleAddSlideAfter = useCallback((idx: number = currentSlideIdx) => {
    const newSlidePattern = `<!-- layout: split -->\n# 새로운 슬라이드\n## 부제목을 입력하세요\n\n- 첫 번째 핵심 전략\n- 두 번째 핵심 전략\n- 세 번째 핵심 전략\n`;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
    if (idx >= 0 && idx < blocks.length) {
      blocks.splice(idx + 1, 0, newSlidePattern.trim());
      setMarkdown(blocks.join('\n\n---\n\n'));
      changeSlideIdx(idx + 1);
    } else {
      setMarkdown(prev => prev.trimEnd() + `\n\n---\n\n` + newSlidePattern.trim());
      changeSlideIdx(slides.length);
    }
    onToast('success', '새 슬라이드가 추가되었습니다.', '슬라이드 추가');
  }, [markdown, currentSlideIdx, slides.length, changeSlideIdx, onToast]);

  const handleAddSlide = useCallback(() => {
    handleAddSlideAfter(slides.length - 1);
  }, [handleAddSlideAfter, slides.length]);

  const handleDuplicateSlide = useCallback((idx: number = currentSlideIdx) => {
    if (!slides[idx]) return;
    const target = slides[idx];
    const slideTexts = slides.map(s => s.rawText.trim());
    slideTexts.splice(idx + 1, 0, target.rawText.trim());
    setMarkdown(slideTexts.join('\n\n---\n\n'));
    changeSlideIdx(idx + 1);
    onToast('success', `슬라이드 #${idx + 1}이(가) 복제되었습니다.`, '복제 완료');
  }, [slides, currentSlideIdx, changeSlideIdx, onToast]);

  const handleDeleteSlide = useCallback((idx: number = currentSlideIdx) => {
    if (slides.length <= 1) {
      onToast('info', '최소 1개의 슬라이드가 유지되어야 합니다.', '삭제 불가');
      return;
    }
    const updated = slides.filter((_, i) => i !== idx);
    setMarkdown(updated.map(s => s.rawText.trim()).join('\n\n---\n\n'));
    if (currentSlideIdx >= updated.length) {
      changeSlideIdx(updated.length - 1);
    } else if (currentSlideIdx === idx && idx > 0) {
      changeSlideIdx(idx - 1);
    }
    onToast('info', '슬라이드가 삭제되었습니다.', '삭제 완료');
  }, [slides, currentSlideIdx, changeSlideIdx, onToast]);

  const handleMoveSlideUp = useCallback((idx: number = currentSlideIdx) => {
    if (idx <= 0) return;
    moveSlide(idx, idx - 1);
    onToast('info', '슬라이드가 위로 이동했습니다.', '순서 변경');
  }, [currentSlideIdx, moveSlide, onToast]);

  const handleMoveSlideDown = useCallback((idx: number = currentSlideIdx) => {
    if (idx >= slides.length - 1) return;
    moveSlide(idx, idx + 1);
    onToast('info', '슬라이드가 아래로 이동했습니다.', '순서 변경');
  }, [currentSlideIdx, slides.length, moveSlide, onToast]);

  const handleInsertIconToCurrentSlide = useCallback((iconId: string) => {
    const token = `:${iconId}: `;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      const currentBlock = blocks[currentSlideIdx];
      blocks[currentSlideIdx] = currentBlock.trimEnd() + `\n- ${token}새 아이콘 항목`;
      setMarkdown(blocks.join('\n\n---\n\n'));
    }
  }, [markdown, currentSlideIdx]);

  const handleInsertTableToCurrentSlide = useCallback((tableMarkdown: string) => {
    const cleanTable = tableMarkdown.trim();
    if (!cleanTable) return;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      const currentBlock = blocks[currentSlideIdx];
      if (!currentBlock.trim()) {
        blocks[currentSlideIdx] = `# 데이터 요약\n\n${cleanTable}`;
      } else {
        blocks[currentSlideIdx] = `${currentBlock.trimEnd()}\n\n${cleanTable}`;
      }
      setMarkdown(blocks.join('\n\n---\n\n'));
      onToast('success', '현재 슬라이드에 마크다운 표가 삽입되었습니다.', '표 삽입');
    }
  }, [markdown, currentSlideIdx, onToast]);

  const [tableSortState, setTableSortState] = useState<TableSortState | null>(null);

  const onSortTable = useCallback(
    (columnIndex: number, explicitDirection?: TableSortDirection) => {
      const active = slides[currentSlideIdx];
      if (!active?.table || columnIndex < 0 || columnIndex >= active.table.headers.length) {
        return;
      }

      const nextDirection: TableSortDirection =
        explicitDirection ??
        (tableSortState &&
        tableSortState.slideIdx === currentSlideIdx &&
        tableSortState.colIdx === columnIndex &&
        tableSortState.direction === 'asc'
          ? 'desc'
          : 'asc');

      setMarkdown((prev) =>
        sortMarkdownTableInSlide(prev, currentSlideIdx, columnIndex, nextDirection)
      );
      setTableSortState({
        slideIdx: currentSlideIdx,
        colIdx: columnIndex,
        direction: nextDirection,
      });
    },
    [slides, currentSlideIdx, tableSortState]
  );

  const onEditTableCell = useCallback(
    (rowIdx: number, colIdx: number, newValue: string) => {
      setMarkdown((prev) =>
        updateMarkdownTableCellInSlide(prev, currentSlideIdx, rowIdx, colIdx, newValue)
      );
    },
    [currentSlideIdx]
  );

  const handleInsertChartToCurrentSlide = useCallback((
    chartType: SlideChartType,
    rows: Array<{ label: string; value: string }>
  ) => {
    const chartLines = rows
      .filter((r) => r.label.trim() && r.value.trim())
      .map((r) => `- ${r.label.trim()} : ${r.value.trim()}`);
    if (chartLines.length < 2) return;

    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      let currentBlock = blocks[currentSlideIdx];
      const allComments = Array.from(currentBlock.matchAll(/<!--\s*([\s\S]*?)\s*-->/g));
      const match = allComments.find(
        (m) => !/^(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(m[1].trim())
      );

      if (match) {
        const fullComment = match[0];
        const commentBody = match[1];
        const preservedParts = commentBody
          .split(/[,;]/)
          .map((p) => p.trim())
          .filter(Boolean)
          .filter((p) => {
            const colonIdx = p.indexOf(':');
            if (colonIdx === -1) return false;
            const key = p.slice(0, colonIdx).trim().toLowerCase();
            return !['type', 'style', 'layout', 'layout-preset', 'preset', 'chart', 'charttype', 'chart-type'].includes(key);
          });
        const nextDirective = [`type: chart`, `chartType: ${chartType}`, ...preservedParts].join('; ');
        currentBlock = currentBlock.replace(fullComment, `<!-- ${nextDirective} -->`);
      } else {
        currentBlock = `<!-- type: chart; chartType: ${chartType} -->\n` + currentBlock.trimStart();
      }

      const hasHeading = /(?:^|\n)#\s+\S/.test(currentBlock);
      if (!hasHeading) {
        currentBlock = currentBlock.replace(
          /^(<!--[\s\S]*?-->\s*)/,
          `$1\n# 주요 지표 차트\n`
        );
      }

      blocks[currentSlideIdx] = `${currentBlock.trimEnd()}\n\n${chartLines.join('\n')}`;
      setMarkdown(blocks.join('\n\n---\n\n'));
      onToast(
        'success',
        `${getChartTypeLabel(chartType)} 데이터(${chartLines.length}개 항목)가 삽입되었습니다.`,
        '차트 삽입'
      );
    }
  }, [markdown, currentSlideIdx, onToast]);

  const handleUpdateChartTypeToCurrentSlide = useCallback((chartType: SlideChartType) => {
    setMarkdown((prev) => {
      const blocks = prev.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
      if (currentSlideIdx < 0 || currentSlideIdx >= blocks.length) return prev;
      let currentBlock = blocks[currentSlideIdx];
      const allComments = Array.from(currentBlock.matchAll(/<!--\s*([\s\S]*?)\s*-->/g));
      const match = allComments.find(
        (m) => !/^(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(m[1].trim())
      );

      if (match) {
        const fullComment = match[0];
        const preservedParts = match[1]
          .split(/[,;]/)
          .map((p) => p.trim())
          .filter(Boolean)
          .filter((p) => {
            const colonIdx = p.indexOf(':');
            if (colonIdx === -1) return false;
            const key = p.slice(0, colonIdx).trim().toLowerCase();
            return !['type', 'style', 'layout', 'layout-preset', 'preset', 'chart', 'charttype', 'chart-type'].includes(key);
          });
        const nextDirective = [`type: chart`, `chartType: ${chartType}`, ...preservedParts].join('; ');
        currentBlock = currentBlock.replace(fullComment, `<!-- ${nextDirective} -->`);
      } else {
        currentBlock = `<!-- type: chart; chartType: ${chartType} -->\n` + currentBlock.trimStart();
      }
      blocks[currentSlideIdx] = currentBlock;
      return blocks.join('\n\n---\n\n');
    });
  }, [currentSlideIdx]);

  const handleApplyLayoutToCurrent = useCallback((layoutId: string, sampleMarkdown?: string) => {
    const canonicalId = resolveCanonicalLayoutId(layoutId);
    const targetLayout = PREDEFINED_SLIDE_LAYOUTS.find(
      (l) => l.id === canonicalId || l.layoutPreset === canonicalId
    );
    const diagramLabelMap: Record<string, string> = {
      process: '프로세스',
      timeline: '타임라인',
      matrix: '2×2 매트릭스',
    };
    const isDiagramType =
      canonicalId === 'process' || canonicalId === 'timeline' || canonicalId === 'matrix';
    const directive = isDiagramType ? `type: ${canonicalId}` : `layout: ${canonicalId}`;

    if (!markdown.trim() || slides.length === 0) {
      const fallbackSample = targetLayout ? targetLayout.defaultSample : sampleMarkdown;
      setMarkdown(
        fallbackSample
          ? fallbackSample.trim()
          : `<!-- ${directive} -->\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2`
      );
      const layoutLabel = targetLayout
        ? targetLayout.nameKo
        : diagramLabelMap[canonicalId] || canonicalId;
      onToast('success', `'${layoutLabel}' 레이아웃이 적용되었습니다.`, '레이아웃 적용');
      return;
    }

    if (currentSlideIdx < 0 || currentSlideIdx >= slides.length) return;
    const range = findSlideRangeInMarkdown(markdown, currentSlideIdx);
    const currentBlock = markdown.slice(range.start, range.end);
    const trimmed = currentBlock.trim();

    if (!trimmed) {
      const fallbackSample = targetLayout ? targetLayout.defaultSample : sampleMarkdown;
      const inserted = fallbackSample
        ? fallbackSample.trim()
        : `<!-- ${directive} -->\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2`;
      setMarkdown(markdown.slice(0, range.start) + inserted + markdown.slice(range.end));
      const layoutLabel = targetLayout
        ? targetLayout.nameKo
        : diagramLabelMap[canonicalId] || canonicalId;
      onToast('success', `'${layoutLabel}' 레이아웃이 적용되었습니다.`, '레이아웃 적용');
      return;
    }

    const activeSlide = slides[currentSlideIdx];
    const reformatted = reformatSlideMarkdown(activeSlide, canonicalId, currentBlock).trim();
    setMarkdown(markdown.slice(0, range.start) + reformatted + markdown.slice(range.end));

    const layoutLabel = targetLayout
      ? targetLayout.nameKo
      : diagramLabelMap[canonicalId] || canonicalId;
    onToast('success', `'${layoutLabel}' 레이아웃이 적용되었습니다.`, '레이아웃 전환');
  }, [markdown, currentSlideIdx, slides, onToast]);

  const handleChangeSlideAlign = useCallback((align: 'left' | 'center' | 'right') => {
    setMarkdown((prev) => updateSlideAlignInMarkdown(prev, currentSlideIdx, align));
  }, [currentSlideIdx]);

  const handleUpdateSlideBackground = useCallback((patch: SlideBackgroundPatch) => {
    setMarkdown((prev) => updateSlideBackgroundInMarkdown(prev, currentSlideIdx, patch));
  }, [currentSlideIdx]);

  const handleApplyBackgroundToAllSlides = useCallback((patch: SlideBackgroundPatch) => {
    setMarkdown((prev) => updateAllSlidesBackgroundInMarkdown(prev, patch));
    onToast('success', `총 ${slides.length}개 슬라이드 전체에 배경 스타일이 적용되었습니다.`, '전체 배경 적용');
  }, [slides.length, onToast]);

  const handleResetAllBackgrounds = useCallback(() => {
    setMarkdown((prev) =>
      updateAllSlidesBackgroundInMarkdown(prev, {
        background: null,
        backgroundPattern: null,
        backgroundOpacity: null,
        backgroundLegibilityGuard: null,
      })
    );
    onToast('info', '모든 슬라이드의 배경이 테마 기본 단색으로 초기화되었습니다.', '전체 배경 초기화');
  }, [onToast]);

  const handleInsertImageToCurrentSlide = useCallback((options: InsertImageOptions) => {
    const token = `\n\n![${options.alt}](${options.url})\n`;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      let currentBlock = blocks[currentSlideIdx];

      if (options.mode === 'new-slide') {
        const newBlock = `<!-- layout: split -->\n# ${options.alt}\n## 사역 현장 보고\n\n${token}`;
        blocks.splice(currentSlideIdx + 1, 0, newBlock);
        setMarkdown(blocks.join('\n\n---\n\n'));
        changeSlideIdx(currentSlideIdx + 1);
        onToast('success', `'${options.alt}' 새 슬라이드가 추가되었습니다.`, '이미지 슬라이드');
        return;
      }

      // 사역 맞춤 레이아웃 자동 최적화 배치 모드 (Smart Fit)
      if (options.mode === 'smart-fit' && slides[currentSlideIdx]) {
        const result = optimizeSlideForMissionImage(slides[currentSlideIdx], {
          url: options.url,
          alt: options.alt
        });
        blocks[currentSlideIdx] = result.updatedBlockMarkdown;
        setMarkdown(blocks.join('\n\n---\n\n'));
        onToast('success', result.explanation, `✨ ${result.badge}`);
        return;
      }

      if (/!\[(.*?)\]\((.*?)\)/.test(currentBlock)) {
        let replaced = false;
        const lines = currentBlock.split('\n');
        const newLines: string[] = [];
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/!\[(.*?)\]\((.*?)\)/.test(line)) {
            if (!replaced) {
              newLines.push(line.replace(/!\[(.*?)\]\((.*?)\)/, `![${options.alt}](${options.url})`));
              replaced = true;
            }
          } else {
            newLines.push(line);
          }
        }
        currentBlock = newLines.join('\n');
        blocks[currentSlideIdx] = currentBlock;
        setMarkdown(blocks.join('\n\n---\n\n'));
        onToast('success', `'${options.alt}' 이미지로 변경되었습니다.`, '이미지 변경');
        return;
      }

      if (options.mode === 'split') {
        let trimmedBlock = currentBlock.trimEnd();
        const allComments = Array.from(trimmedBlock.matchAll(/<!--\s*([\s\S]*?)\s*-->/g));
        const styleComment = allComments.find(
          (m) => !/^(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(m[1].trim())
        );
        if (styleComment) {
          const inner = styleComment[1];
          const updatedComment = /layout:\s*[^,>]+/i.test(inner)
            ? `<!--${inner.replace(/layout:\s*[^,>]+/i, 'layout: split')}-->`
            : `<!--${inner.trim()}, layout: split-->`;
          trimmedBlock = trimmedBlock.replace(styleComment[0], updatedComment);
        } else {
          trimmedBlock = `<!-- layout: split -->\n` + trimmedBlock;
        }
        blocks[currentSlideIdx] = trimmedBlock + token;
        setMarkdown(blocks.join('\n\n---\n\n'));
      } else {
        blocks[currentSlideIdx] = currentBlock.trimEnd() + token;
        setMarkdown(blocks.join('\n\n---\n\n'));
      }
      onToast('success', `'${options.alt}' 이미지가 슬라이드에 삽입되었습니다.`, '이미지 삽입');
    }
  }, [markdown, currentSlideIdx, slides, changeSlideIdx, onToast]);

  const [copiedSlideObject, setCopiedSlideObject] = useState<SlideCanvasObjectPayload | null>(null);
  const [pendingSelectElementToken, setPendingSelectElementToken] = useState<{
    id: string;
    ts: number;
  } | null>(null);

  const consumePendingSelectElement = useCallback((tokenTs?: number) => {
    setPendingSelectElementToken((prev) => {
      if (!prev) return null;
      if (tokenTs !== undefined && prev.ts !== tokenTs) return prev;
      return null;
    });
  }, []);

  const handleInsertCanvasElement = useCallback(
    (element: SlideCanvasElement) => {
      setMarkdown((prev) => addCanvasElementToSlide(prev, currentSlideIdx, element));
      setPendingSelectElementToken({ id: element.id, ts: Date.now() });
      onToast(
        'success',
        `'${getElementKindLabel(element.kind)}' 객체가 슬라이드에 삽입되었습니다.`,
        '객체 삽입'
      );
    },
    [currentSlideIdx, onToast]
  );

  const handleUpdateCanvasElement = useCallback(
    (elementId: string, patch: Partial<SlideCanvasElement>) => {
      setMarkdown((prev) => updateCanvasElementInSlide(prev, currentSlideIdx, elementId, patch));
    },
    [currentSlideIdx]
  );

  const handleBatchUpdateCanvasElements = useCallback(
    (patchesById: Record<string, Partial<SlideCanvasElement>>) => {
      setMarkdown((prev) => batchUpdateCanvasElementsInSlide(prev, currentSlideIdx, patchesById));
    },
    [currentSlideIdx]
  );

  const handleRemoveMultipleCanvasElements = useCallback(
    (elementIds: string[]) => {
      if (elementIds.length === 0) return;
      setMarkdown((prev) => removeMultipleCanvasElementsInSlide(prev, currentSlideIdx, elementIds));
      onToast('info', `${elementIds.length}개 객체가 슬라이드에서 삭제되었습니다.`, '객체 삭제');
    },
    [currentSlideIdx, onToast]
  );

  const handleReorderCanvasElement = useCallback(
    (elementId: string, direction: 'front' | 'back' | 'forward' | 'backward') => {
      setMarkdown((prev) => reorderCanvasElementInSlide(prev, currentSlideIdx, elementId, direction));
    },
    [currentSlideIdx]
  );

  const handleUpdateObjectLayout = useCallback(
    (key: string, transform: SlideObjectTransform | null) => {
      setMarkdown((prev) => updateObjectLayoutInSlide(prev, currentSlideIdx, key, transform));
    },
    [currentSlideIdx]
  );

  const handleUpdateTextScale = useCallback(
    (key: string, scale: number | null) => {
      setMarkdown((prev) => updateTextScaleInSlide(prev, currentSlideIdx, key, scale));
    },
    [currentSlideIdx]
  );

  const buildSlideObjectPayload = useCallback(
    (target: SelectedSlideObject): SlideCanvasObjectPayload | null => {
      if (target.kind === 'element' && target.elementId) {
        const liveEl =
          (slides[currentSlideIdx]?.canvasObjects || []).find((el) => el.id === target.elementId) ||
          target.element;
        if (!liveEl) return null;
        return {
          kind: 'element',
          label: getElementKindLabel(liveEl.kind),
          markdown: `<!-- canvas-objects: ${JSON.stringify([liveEl])} -->`,
          element: liveEl,
          sourceSlideIdx: currentSlideIdx,
        };
      }
      if (target.kind === 'image' && target.image?.url) {
        const md = extractMarkdownImageInSlide(
          markdown,
          currentSlideIdx,
          target.image.url,
          target.image.alt
        );
        if (!md) return null;
        return {
          kind: 'image',
          label: target.image.alt || target.label || '이미지',
          markdown: md,
          image: target.image,
          sourceSlideIdx: currentSlideIdx,
        };
      }
      if (target.kind === 'table') {
        const md = extractMarkdownTableInSlide(markdown, currentSlideIdx);
        if (!md) return null;
        return {
          kind: 'table',
          label: target.label || '데이터 표',
          markdown: md,
          sourceSlideIdx: currentSlideIdx,
        };
      }
      if (target.kind === 'chart') {
        const extracted = extractMarkdownChartInSlide(markdown, currentSlideIdx);
        if (!extracted) return null;
        return {
          kind: 'chart',
          label: target.label || '차트',
          markdown: extracted.markdown,
          chartType: extracted.chartType,
          sourceSlideIdx: currentSlideIdx,
        };
      }
      return null;
    },
    [markdown, currentSlideIdx, slides]
  );

  const handleCopySlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = buildSlideObjectPayload(target);
      if (!payload) return null;
      setCopiedSlideObject(payload);
      try {
        void navigator.clipboard?.writeText(payload.markdown);
      } catch (_) {}
      const kindLabel =
        payload.kind === 'image'
          ? '이미지'
          : payload.kind === 'table'
          ? '표'
          : payload.kind === 'chart'
          ? '차트'
          : payload.label;
      onToast('success', `${kindLabel} 객체가 복사되었습니다. (Cmd/Ctrl+V로 붙여넣기)`, '객체 복사');
      return payload;
    },
    [buildSlideObjectPayload, onToast]
  );

  const handleCutSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = buildSlideObjectPayload(target);
      if (!payload) return false;
      setCopiedSlideObject(payload);
      try {
        void navigator.clipboard?.writeText(payload.markdown);
      } catch (_) {}

      setMarkdown((prev) => {
        if (target.kind === 'element' && target.elementId) {
          return removeCanvasElementInSlide(prev, currentSlideIdx, target.elementId);
        }
        if (target.kind === 'image' && target.image?.url) {
          return removeMarkdownImageInSlide(prev, currentSlideIdx, target.image.url, target.image.alt);
        }
        if (target.kind === 'table') {
          return removeMarkdownTableInSlide(prev, currentSlideIdx);
        }
        if (target.kind === 'chart') {
          return removeMarkdownChartInSlide(prev, currentSlideIdx);
        }
        return prev;
      });
      const kindLabel =
        payload.kind === 'image'
          ? '이미지'
          : payload.kind === 'table'
          ? '표'
          : payload.kind === 'chart'
          ? '차트'
          : payload.label;
      onToast('info', `${kindLabel} 객체를 잘라내어 클립보드에 저장했습니다.`, '객체 자르기');
      return true;
    },
    [buildSlideObjectPayload, currentSlideIdx, onToast]
  );

  const handleDeleteSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      setMarkdown((prev) => {
        if (target.kind === 'element' && target.elementId) {
          return removeCanvasElementInSlide(prev, currentSlideIdx, target.elementId);
        }
        if (target.kind === 'image' && target.image?.url) {
          return removeMarkdownImageInSlide(prev, currentSlideIdx, target.image.url, target.image.alt);
        }
        if (target.kind === 'table') {
          return removeMarkdownTableInSlide(prev, currentSlideIdx);
        }
        if (target.kind === 'chart') {
          return removeMarkdownChartInSlide(prev, currentSlideIdx);
        }
        return prev;
      });
      const kindLabel =
        target.kind === 'image'
          ? '이미지'
          : target.kind === 'table'
          ? '표'
          : target.kind === 'chart'
          ? '차트'
          : target.label || '도형';
      onToast('info', `${kindLabel} 객체가 슬라이드에서 삭제되었습니다.`, '객체 삭제');
    },
    [currentSlideIdx, onToast]
  );

  const handlePasteSlideObject = useCallback(
    (overridePayload?: SlideCanvasObjectPayload) => {
      const payload = overridePayload ?? copiedSlideObject;
      if (!payload) return false;
      const result = insertMarkdownObjectInSlide(markdown, currentSlideIdx, payload);
      setMarkdown(result.updatedMarkdown);
      if (result.insertedElementId) {
        setPendingSelectElementToken({ id: result.insertedElementId, ts: Date.now() });
      }
      const kindLabel =
        payload.kind === 'image'
          ? '이미지'
          : payload.kind === 'table'
          ? '표'
          : payload.kind === 'chart'
          ? '차트'
          : payload.label;
      onToast(
        'success',
        result.replacedExisting
          ? `슬라이드의 기존 ${kindLabel}이(가) 붙여넣은 ${kindLabel}(으)로 교체되었습니다.`
          : `슬라이드에 ${kindLabel} 객체를 붙여넣었습니다.`,
        '객체 붙여넣기'
      );
      return true;
    },
    [copiedSlideObject, markdown, currentSlideIdx, onToast]
  );

  const handleDuplicateSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = buildSlideObjectPayload(target);
      if (!payload) return;
      if (payload.kind === 'image' || payload.kind === 'element') {
        const result = insertMarkdownObjectInSlide(markdown, currentSlideIdx, payload);
        setMarkdown(result.updatedMarkdown);
        if (result.insertedElementId) {
          setPendingSelectElementToken({ id: result.insertedElementId, ts: Date.now() });
        }
        onToast(
          'success',
          `${payload.kind === 'image' ? '이미지' : payload.label} 객체가 현재 슬라이드에 복제되었습니다.`,
          '객체 복제'
        );
        return;
      }
      setCopiedSlideObject(payload);
      try {
        void navigator.clipboard?.writeText(payload.markdown);
      } catch (_) {}
      const kindLabel = payload.kind === 'table' ? '표' : '차트';
      onToast('info', `${kindLabel}가 복사되었습니다. 다른 슬라이드에서 Cmd/Ctrl+V로 붙여넣으세요.`, '객체 복사');
    },
    [buildSlideObjectPayload, markdown, currentSlideIdx, onToast]
  );

  return {
    markdown,
    setMarkdown,
    slides,
    currentSlideIdx,
    changeSlideIdx,
    slideDirection,
    docTitle,
    handleUpdateDocTitle,
    decks,
    activeDeckId,
    handleCreateDeck,
    handleSelectDeck,
    handleDuplicateDeck,
    handleRenameDeck,
    handleDeleteDeck,
    canUndo: historyMeta.canUndo,
    canRedo: historyMeta.canRedo,
    handleUndo,
    handleRedo,
    saveStatus,
    handleManualSave,
    handleNewProject,
    handleResetTemplate,
    enterGuestSandbox,
    reloadFromStorage,
    moveSlide,
    draggedIdx,
    dragOverIdx,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDrop,
    handleAddSlideAfter,
    handleAddSlide,
    handleDuplicateSlide,
    handleDeleteSlide,
    handleMoveSlideUp,
    handleMoveSlideDown,
    handleInsertIconToCurrentSlide,
    handleInsertTableToCurrentSlide,
    handleInsertChartToCurrentSlide,
    handleUpdateChartTypeToCurrentSlide,
    onSortTable,
    onEditTableCell,
    tableSortState,
    handleApplyLayoutToCurrent,
    handleChangeSlideAlign,
    handleUpdateSlideBackground,
    handleApplyBackgroundToAllSlides,
    handleResetAllBackgrounds,
    handleInsertImageToCurrentSlide,
    handleInsertCanvasElement,
    handleUpdateCanvasElement,
    handleBatchUpdateCanvasElements,
    handleRemoveMultipleCanvasElements,
    handleReorderCanvasElement,
    handleUpdateObjectLayout,
    handleUpdateTextScale,
    pendingSelectElementToken,
    consumePendingSelectElement,
    copiedSlideObject,
    handleCopySlideObject,
    handleCutSlideObject,
    handlePasteSlideObject,
    handleDuplicateSlideObject,
    handleDeleteSlideObject,
  };
}
