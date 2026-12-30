import { useState, useEffect, useCallback, useRef } from 'react';
import {
  SlideData,
  InsertImageOptions,
  SlideCanvasElement,
  SlideObjectTransform,
  SlideChartType,
  SlideTableData,
} from '../types';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { getChartTypeLabel } from '../utils/chartUtils';
import { SlideBackgroundPatch, SlideCanvasObjectPayload, SelectedSlideObject, TableSortDirection } from '../utils/slideUtils';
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
import {
  createSlideForLayout,
  convertSlideToLayout,
  getLayoutSpec,
  syncSlideDerivedFields,
  hydrateStructuredFields,
} from '../data/layoutFieldSchemas';
import {
  importLegacyMarkdownToSlides,
  serializeSlidesToMarkdownBackup,
  createStarterJsonDeck,
} from '../utils/slideJsonUtils';

const MAX_HISTORY_SIZE = 60;
const DEFAULT_DOC_TITLE = '2026 동남아시아 선교 사역 보고';

export interface TableSortState {
  slideIdx: number;
  colIdx: number;
  direction: TableSortDirection;
}

interface UseSlideDeckOptions {
  onToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  isSandbox?: boolean;
}

function cloneSlides(list: SlideData[]): SlideData[] {
  return JSON.parse(JSON.stringify(list)) as SlideData[];
}

function parseSimpleMarkdownTable(tableMd: string): SlideTableData | null {
  const lines = tableMd
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.includes('|'));
  if (lines.length < 2) return null;
  const splitRow = (line: string) =>
    line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  const headers = splitRow(lines[0]);
  const dataLines = lines.slice(1).filter((l) => !/^\|?[\s:\-|]+\|?$/.test(l));
  const rows = dataLines.map((l) => {
    const parsed = splitRow(l);
    return headers.map((_, i) => parsed[i] ?? '');
  });
  return { headers, rows };
}

function generateNextSlideId(list: SlideData[]): number {
  let maxId = 0;
  for (const s of list) {
    if (typeof s.id === 'number' && s.id > maxId) maxId = s.id;
  }
  return maxId + 1;
}

export function useSlideDeck({ onToast, isSandbox = false }: UseSlideDeckOptions) {
  const isSandboxRef = useRef<boolean>(isSandbox);
  isSandboxRef.current = isSandbox;

  // 0. Multi-Project JSON Library Initialization (with automatic 1-time legacy migration)
  const initialLibraryRef = useRef<{ decks: DeckProjectRecord[]; activeDeck: DeckProjectRecord } | null>(null);
  if (initialLibraryRef.current === null && !isSandbox) {
    initialLibraryRef.current = ensureDeckLibraryInitialized();
  }

  const [decks, setDecks] = useState<DeckProjectRecord[]>(() =>
    isSandbox ? [] : initialLibraryRef.current?.decks || []
  );
  const [activeDeckId, setActiveDeckIdState] = useState<string | null>(() =>
    isSandbox ? null : initialLibraryRef.current?.activeDeck.id || null
  );
  const activeDeckIdRef = useRef<string | null>(activeDeckId);
  activeDeckIdRef.current = activeDeckId;

  // 1. Primary Single Source of Truth: Structured JSON SlideData[]
  const [slides, setSlides] = useState<SlideData[]>(() => {
    if (isSandbox) return importLegacyMarkdownToSlides(DEFAULT_MARKDOWN);
    if (initialLibraryRef.current?.activeDeck?.slides?.length) {
      return initialLibraryRef.current.activeDeck.slides;
    }
    return createStarterJsonDeck();
  });

  const [currentSlideIdx, setCurrentSlideIdx] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const slidesRef = useRef<SlideData[]>(slides);
  slidesRef.current = slides;
  const currentSlideIdxRef = useRef<number>(currentSlideIdx);
  currentSlideIdxRef.current = currentSlideIdx;

  const changeSlideIdx = useCallback((newIdx: number | ((prev: number) => number)) => {
    setCurrentSlideIdx((prev) => {
      const next = typeof newIdx === 'function' ? newIdx(prev) : newIdx;
      const clamped = Math.max(0, Math.min(Math.max(0, slidesRef.current.length - 1), next));
      if (clamped > prev) setSlideDirection(1);
      else if (clamped < prev) setSlideDirection(-1);
      return clamped;
    });
  }, []);

  // 2. Document Title
  const [docTitle, setDocTitle] = useState<string>(() => {
    if (isSandbox) return DEFAULT_DOC_TITLE;
    if (initialLibraryRef.current?.activeDeck) {
      return initialLibraryRef.current.activeDeck.title;
    }
    return DEFAULT_DOC_TITLE;
  });
  const docTitleRef = useRef<string>(docTitle);
  docTitleRef.current = docTitle;

  // 3. JSON Undo / Redo History Stack
  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean }>({
    canUndo: false,
    canRedo: false,
  });
  const pastStackRef = useRef<SlideData[][]>([]);
  const futureStackRef = useRef<SlideData[][]>([]);
  const lastCommittedRef = useRef<string>(JSON.stringify(slides));
  const lastCommittedSnapshotRef = useRef<SlideData[]>(cloneSlides(slides));
  const isApplyingHistoryRef = useRef<boolean>(false);
  const historyDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncHistoryMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: pastStackRef.current.length > 0,
      canRedo: futureStackRef.current.length > 0,
    });
  }, []);

  const resetHistory = useCallback(
    (baseline: SlideData[]) => {
      if (historyDebounceTimerRef.current) {
        clearTimeout(historyDebounceTimerRef.current);
        historyDebounceTimerRef.current = null;
      }
      pastStackRef.current = [];
      futureStackRef.current = [];
      lastCommittedRef.current = JSON.stringify(baseline);
      lastCommittedSnapshotRef.current = cloneSlides(baseline);
      syncHistoryMeta();
    },
    [syncHistoryMeta]
  );

  useEffect(() => {
    if (isApplyingHistoryRef.current) {
      isApplyingHistoryRef.current = false;
      lastCommittedRef.current = JSON.stringify(slides);
      lastCommittedSnapshotRef.current = cloneSlides(slides);
      return;
    }
    const serialized = JSON.stringify(slides);
    if (serialized === lastCommittedRef.current) return;

    if (historyDebounceTimerRef.current) {
      clearTimeout(historyDebounceTimerRef.current);
    }
    historyDebounceTimerRef.current = setTimeout(() => {
      const nextStr = JSON.stringify(slidesRef.current);
      if (nextStr !== lastCommittedRef.current) {
        pastStackRef.current = [
          ...pastStackRef.current.slice(-(MAX_HISTORY_SIZE - 1)),
          lastCommittedSnapshotRef.current,
        ];
        futureStackRef.current = [];
        lastCommittedRef.current = nextStr;
        lastCommittedSnapshotRef.current = cloneSlides(slidesRef.current);
        syncHistoryMeta();
      }
      historyDebounceTimerRef.current = null;
    }, 350);

    return () => {
      if (historyDebounceTimerRef.current) {
        clearTimeout(historyDebounceTimerRef.current);
      }
    };
  }, [slides, syncHistoryMeta]);

  const handleUndo = useCallback(() => {
    if (historyDebounceTimerRef.current) {
      clearTimeout(historyDebounceTimerRef.current);
      historyDebounceTimerRef.current = null;
    }
    const curStr = JSON.stringify(slidesRef.current);
    if (curStr !== lastCommittedRef.current) {
      futureStackRef.current = [cloneSlides(slidesRef.current), ...futureStackRef.current.slice(0, MAX_HISTORY_SIZE - 1)];
      isApplyingHistoryRef.current = true;
      const restore = cloneSlides(lastCommittedSnapshotRef.current);
      setSlides(restore);
      syncHistoryMeta();
      onToast('info', '직전 변경 사항을 되돌렸습니다.', '실행 취소');
      return true;
    }
    if (pastStackRef.current.length === 0) return false;
    const prev = pastStackRef.current[pastStackRef.current.length - 1];
    pastStackRef.current = pastStackRef.current.slice(0, -1);
    futureStackRef.current = [cloneSlides(slidesRef.current), ...futureStackRef.current.slice(0, MAX_HISTORY_SIZE - 1)];
    isApplyingHistoryRef.current = true;
    setSlides(cloneSlides(prev));
    syncHistoryMeta();
    onToast('info', '이전 상태로 되돌렸습니다.', '실행 취소');
    return true;
  }, [syncHistoryMeta, onToast]);

  const handleRedo = useCallback(() => {
    if (futureStackRef.current.length === 0) return false;
    const next = futureStackRef.current[0];
    futureStackRef.current = futureStackRef.current.slice(1);
    pastStackRef.current = [...pastStackRef.current.slice(-(MAX_HISTORY_SIZE - 1)), cloneSlides(slidesRef.current)];
    isApplyingHistoryRef.current = true;
    setSlides(cloneSlides(next));
    syncHistoryMeta();
    onToast('info', '취소했던 변경 사항을 다시 적용했습니다.', '다시 실행');
    return true;
  }, [syncHistoryMeta, onToast]);

  // 4. Core Helper: Immutably update the active slide JSON
  const updateSlideAt = useCallback(
    (idx: number, updater: (slide: SlideData) => SlideData) => {
      setSlides((prev) => {
        if (idx < 0 || idx >= prev.length) return prev;
        const next = [...prev];
        const updated = syncSlideDerivedFields(hydrateStructuredFields(updater(prev[idx])));
        next[idx] = updated;
        return next;
      });
    },
    []
  );

  const handleUpdateCurrentSlide = useCallback(
    (updater: (slide: SlideData) => SlideData) => {
      updateSlideAt(currentSlideIdxRef.current, updater);
    },
    [updateSlideAt]
  );

  const handleReplaceAllSlides = useCallback((nextSlides: SlideData[]) => {
    if (!nextSlides || nextSlides.length === 0) return;
    setSlides(nextSlides.map((s) => syncSlideDerivedFields(hydrateStructuredFields(s))));
  }, []);

  // 5. Save Status & Auto-Save (2-second debounce)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('saved');
  const isFirstMountRef = useRef<boolean>(true);
  const lastSavedStrRef = useRef<string>(JSON.stringify(slides));

  const handleUpdateDocTitle = useCallback((newTitle: string) => {
    setDocTitle(newTitle);
    docTitleRef.current = newTitle;
    if (!isSandboxRef.current) {
      try {
        localStorage.setItem('reportm_slide_title', newTitle);
        if (activeDeckIdRef.current) {
          setDecks(syncDeckInLibrary(activeDeckIdRef.current, newTitle, slidesRef.current));
        }
      } catch (_) {}
    }
  }, []);

  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    if (isSandbox) {
      setSaveStatus('saved');
      return;
    }
    const serialized = JSON.stringify(slides);
    if (serialized === lastSavedStrRef.current) return;
    setSaveStatus('saving');

    const timer = setTimeout(() => {
      if (isSandboxRef.current) return;
      if (activeDeckIdRef.current) {
        setDecks(syncDeckInLibrary(activeDeckIdRef.current, docTitleRef.current, slidesRef.current));
      }
      lastSavedStrRef.current = JSON.stringify(slidesRef.current);
      setSaveStatus('saved');
    }, 2000);

    return () => clearTimeout(timer);
  }, [slides, isSandbox]);

  const enterGuestSandbox = useCallback(() => {
    const starter = importLegacyMarkdownToSlides(DEFAULT_MARKDOWN);
    setSlides(starter);
    setDocTitle(DEFAULT_DOC_TITLE);
    docTitleRef.current = DEFAULT_DOC_TITLE;
    setCurrentSlideIdx(0);
    setSlideDirection(1);
    lastSavedStrRef.current = JSON.stringify(starter);
    resetHistory(starter);
    setSaveStatus('saved');
  }, [resetHistory]);

  const reloadFromStorage = useCallback(() => {
    try {
      const { decks: nextDecks, activeDeck } = ensureDeckLibraryInitialized();
      setDecks(nextDecks);
      setActiveDeckIdState(activeDeck.id);
      activeDeckIdRef.current = activeDeck.id;
      setSlides(activeDeck.slides);
      setDocTitle(activeDeck.title);
      docTitleRef.current = activeDeck.title;
      setCurrentSlideIdx(0);
      setSlideDirection(1);
      lastSavedStrRef.current = JSON.stringify(activeDeck.slides);
      resetHistory(activeDeck.slides);
      setSaveStatus('saved');
    } catch {
      enterGuestSandbox();
    }
  }, [enterGuestSandbox, resetHistory]);

  const handleManualSave = useCallback(() => {
    if (isSandboxRef.current) {
      lastSavedStrRef.current = JSON.stringify(slidesRef.current);
      setSaveStatus('saved');
      onToast(
        'info',
        '게스트 체험 모드에서는 편집 내용이 저장되지 않습니다. 로컬 계정을 만들면 자동 저장됩니다.',
        '저장되지 않음 (게스트)'
      );
      return;
    }
    setSaveStatus('saving');
    if (activeDeckIdRef.current) {
      setDecks(syncDeckInLibrary(activeDeckIdRef.current, docTitleRef.current, slidesRef.current));
    }
    lastSavedStrRef.current = JSON.stringify(slidesRef.current);
    setTimeout(() => {
      setSaveStatus('saved');
      onToast('success', '슬라이드 보고서가 안전하게 저장되었습니다.', '저장 완료');
    }, 150);
  }, [onToast]);

  // 6. Deck Library CRUD
  const handleCreateDeck = useCallback(
    (customTitle?: string, initialSlidesOrMarkdown?: SlideData[] | string) => {
      const title = (customTitle || '').trim() || `새 보고서 ${decks.length + 1}`;
      let nextSlides: SlideData[];
      if (Array.isArray(initialSlidesOrMarkdown) && initialSlidesOrMarkdown.length > 0) {
        nextSlides = initialSlidesOrMarkdown.map((s) => syncSlideDerivedFields(hydrateStructuredFields(s)));
      } else if (typeof initialSlidesOrMarkdown === 'string' && initialSlidesOrMarkdown.trim()) {
        nextSlides = importLegacyMarkdownToSlides(initialSlidesOrMarkdown);
      } else {
        const cover = createSlideForLayout('cover', 1);
        cover.title = title;
        nextSlides = [syncSlideDerivedFields(cover)];
      }

      if (isSandboxRef.current) {
        setSlides(nextSlides);
        setDocTitle(title);
        docTitleRef.current = title;
        setCurrentSlideIdx(0);
        resetHistory(nextSlides);
        lastSavedStrRef.current = JSON.stringify(nextSlides);
        setSaveStatus('saved');
        onToast('info', '게스트 체험 모드에서 새 보고서를 열었습니다.', '새 보고서');
        return;
      }

      if (activeDeckIdRef.current) {
        syncDeckInLibrary(activeDeckIdRef.current, docTitleRef.current, slidesRef.current);
      }
      const { created, decks: nextDecks } = createDeckRecord(title, nextSlides);
      setDecks(nextDecks);
      setActiveDeckIdState(created.id);
      activeDeckIdRef.current = created.id;
      setSlides(created.slides);
      setDocTitle(created.title);
      docTitleRef.current = created.title;
      setCurrentSlideIdx(0);
      resetHistory(created.slides);
      lastSavedStrRef.current = JSON.stringify(created.slides);
      setSaveStatus('saved');
      onToast('success', `'${created.title}' 보고서가 생성되었습니다.`, '새 보고서');
    },
    [decks.length, resetHistory, onToast]
  );

  const handleSelectDeck = useCallback(
    (deckId: string) => {
      if (isSandboxRef.current || deckId === activeDeckIdRef.current) return;
      const currentId = activeDeckIdRef.current;
      const updatedDecks = currentId
        ? syncDeckInLibrary(currentId, docTitleRef.current, slidesRef.current)
        : decks;
      const target = updatedDecks.find((d) => d.id === deckId);
      if (!target) return;
      persistActiveDeckId(target.id);
      setDecks(updatedDecks);
      setActiveDeckIdState(target.id);
      activeDeckIdRef.current = target.id;
      setSlides(target.slides);
      setDocTitle(target.title);
      docTitleRef.current = target.title;
      setCurrentSlideIdx(0);
      resetHistory(target.slides);
      lastSavedStrRef.current = JSON.stringify(target.slides);
      setSaveStatus('saved');
      onToast('success', `'${target.title}' 보고서를 열었습니다.`, '보고서 전환');
    },
    [decks, resetHistory, onToast]
  );

  const handleDuplicateDeck = useCallback(
    (deckId: string) => {
      if (isSandboxRef.current) return;
      if (activeDeckIdRef.current === deckId) {
        syncDeckInLibrary(deckId, docTitleRef.current, slidesRef.current);
      }
      const { created, decks: nextDecks } = duplicateDeckRecord(deckId);
      if (!created) return;
      setDecks(nextDecks);
      onToast('success', `'${created.title}' 사본이 생성되었습니다.`, '보고서 복제');
    },
    [onToast]
  );

  const handleRenameDeck = useCallback(
    (deckId: string, newTitle: string) => {
      if (isSandboxRef.current) return;
      const nextDecks = renameDeckRecord(deckId, newTitle);
      setDecks(nextDecks);
      if (deckId === activeDeckIdRef.current) {
        setDocTitle(newTitle.trim());
        docTitleRef.current = newTitle.trim();
      }
      onToast('info', '보고서 이름이 변경되었습니다.', '이름 변경');
    },
    [onToast]
  );

  const handleDeleteDeck = useCallback(
    (deckId: string) => {
      if (isSandboxRef.current) return;
      const wasActive = deckId === activeDeckIdRef.current;
      const { decks: nextDecks, nextActiveDeck } = deleteDeckRecord(deckId);
      setDecks(nextDecks);
      if (wasActive && nextActiveDeck) {
        setActiveDeckIdState(nextActiveDeck.id);
        activeDeckIdRef.current = nextActiveDeck.id;
        setSlides(nextActiveDeck.slides);
        setDocTitle(nextActiveDeck.title);
        docTitleRef.current = nextActiveDeck.title;
        setCurrentSlideIdx(0);
        resetHistory(nextActiveDeck.slides);
        lastSavedStrRef.current = JSON.stringify(nextActiveDeck.slides);
      }
      onToast('info', '보고서가 보관함에서 삭제되었습니다.', '보고서 삭제');
    },
    [resetHistory, onToast]
  );

  const handleNewProject = useCallback(() => {
    handleCreateDeck(DEFAULT_DOC_TITLE);
  }, [handleCreateDeck]);

  const handleResetTemplate = useCallback(
    (templateMarkdown?: string) => {
      const nextSlides = templateMarkdown
        ? importLegacyMarkdownToSlides(templateMarkdown)
        : importLegacyMarkdownToSlides(DEFAULT_MARKDOWN);
      setSlides(nextSlides);
      setCurrentSlideIdx(0);
      handleUpdateDocTitle(DEFAULT_DOC_TITLE);
      if (!isSandboxRef.current && activeDeckIdRef.current) {
        setDecks(syncDeckInLibrary(activeDeckIdRef.current, DEFAULT_DOC_TITLE, nextSlides));
      }
      lastSavedStrRef.current = JSON.stringify(nextSlides);
      resetHistory(nextSlides);
      setSaveStatus('saved');
      onToast('success', '기본 선교 보고서 템플릿으로 복원되었습니다.');
    },
    [handleUpdateDocTitle, resetHistory, onToast]
  );

  // 7. Slide Reordering
  const moveSlide = useCallback((fromIdx: number, toIdx: number) => {
    setSlides((prev) => {
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= prev.length || toIdx >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setCurrentSlideIdx(toIdx);
  }, []);

  // 8. Slide CRUD
  const handleAddSlideAfter = useCallback(
    (idx: number = currentSlideIdxRef.current, layoutId?: string) => {
      const targetLayout = getLayoutSpec(layoutId || 'field-report').id;
      setSlides((prev) => {
        const nextId = generateNextSlideId(prev);
        const created = createSlideForLayout(targetLayout, nextId);
        const next = [...prev];
        const insertAt = Math.min(next.length, Math.max(0, idx + 1));
        next.splice(insertAt, 0, created);
        return next;
      });
      setCurrentSlideIdx((prev) => Math.min(slidesRef.current.length, idx + 1));
      onToast('success', '새 슬라이드가 추가되었습니다.', '슬라이드 추가');
    },
    [onToast]
  );

  const handleAddSlide = useCallback(
    (templateId?: string) => {
      handleAddSlideAfter(slidesRef.current.length - 1, templateId);
    },
    [handleAddSlideAfter]
  );

  const handleDuplicateSlide = useCallback(
    (idx: number = currentSlideIdxRef.current) => {
      const src = slidesRef.current[idx];
      if (!src) return;
      setSlides((prev) => {
        const copy = JSON.parse(JSON.stringify(prev[idx])) as SlideData;
        copy.id = generateNextSlideId(prev);
        const next = [...prev];
        next.splice(idx + 1, 0, copy);
        return next;
      });
      setCurrentSlideIdx(idx + 1);
      onToast('success', `슬라이드 ${idx + 1}번이 복제되었습니다.`, '복제 완료');
    },
    [onToast]
  );

  const handleDeleteSlide = useCallback(
    (idx: number = currentSlideIdxRef.current) => {
      if (slidesRef.current.length <= 1) {
        onToast('info', '최소 1장의 슬라이드는 남아 있어야 합니다.', '삭제 불가');
        return;
      }
      setSlides((prev) => prev.filter((_, i) => i !== idx));
      setCurrentSlideIdx((prev) => {
        const nextLen = slidesRef.current.length - 1;
        if (prev >= nextLen) return Math.max(0, nextLen - 1);
        if (prev === idx && idx > 0) return idx - 1;
        return prev;
      });
      onToast('info', '슬라이드가 삭제되었습니다.', '삭제 완료');
    },
    [onToast]
  );

  const handleMoveSlideUp = useCallback(
    (idx: number = currentSlideIdxRef.current) => {
      if (idx <= 0) return;
      moveSlide(idx, idx - 1);
    },
    [moveSlide]
  );

  const handleMoveSlideDown = useCallback(
    (idx: number = currentSlideIdxRef.current) => {
      if (idx >= slidesRef.current.length - 1) return;
      moveSlide(idx, idx + 1);
    },
    [moveSlide]
  );

  // 9. Layout & Style Mutations
  const handleApplyLayoutToCurrent = useCallback(
    (layoutId: string) => {
      const spec = getLayoutSpec(layoutId);
      handleUpdateCurrentSlide((slide) => convertSlideToLayout(slide, spec.id));
      onToast('success', `'${spec.nameKo}' 레이아웃으로 변경되었습니다.`, '레이아웃 적용');
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const handleChangeSlideAlign = useCallback(
    (align: 'left' | 'center' | 'right') => {
      handleUpdateCurrentSlide((slide) => ({ ...slide, align }));
    },
    [handleUpdateCurrentSlide]
  );

  const applyBackgroundPatchToSlide = useCallback((slide: SlideData, patch: SlideBackgroundPatch): SlideData => {
    const pick = <K extends keyof SlideBackgroundPatch>(key: K, current: SlideData[K]) => {
      if (!(key in patch)) return current;
      const val = patch[key];
      return val === null ? undefined : (val as SlideData[K]);
    };
    return {
      ...slide,
      background: pick('background', slide.background),
      backgroundPattern: pick('backgroundPattern', slide.backgroundPattern),
      backgroundOpacity: pick('backgroundOpacity', slide.backgroundOpacity),
      backgroundLegibilityGuard: pick('backgroundLegibilityGuard', slide.backgroundLegibilityGuard),
      backgroundImage: pick('backgroundImage', slide.backgroundImage),
      backgroundImageFit: pick('backgroundImageFit', slide.backgroundImageFit),
      backgroundImageOpacity: pick('backgroundImageOpacity', slide.backgroundImageOpacity),
      backgroundImagePosition: pick('backgroundImagePosition', slide.backgroundImagePosition),
      backgroundImageBrightness: pick('backgroundImageBrightness', slide.backgroundImageBrightness),
      backgroundImageContrast: pick('backgroundImageContrast', slide.backgroundImageContrast),
      backgroundImageBlur: pick('backgroundImageBlur', slide.backgroundImageBlur),
      backgroundImageGrayscale: pick('backgroundImageGrayscale', slide.backgroundImageGrayscale),
      backgroundImageScale: pick('backgroundImageScale', slide.backgroundImageScale),
    };
  }, []);

  const handleUpdateSlideBackground = useCallback(
    (patch: SlideBackgroundPatch) => {
      handleUpdateCurrentSlide((slide) => applyBackgroundPatchToSlide(slide, patch));
    },
    [handleUpdateCurrentSlide, applyBackgroundPatchToSlide]
  );

  const handleApplyBackgroundToAllSlides = useCallback(
    (patch: SlideBackgroundPatch) => {
      setSlides((prev) =>
        prev.map((slide) => syncSlideDerivedFields(applyBackgroundPatchToSlide(slide, patch)))
      );
      onToast('success', `전체 ${slidesRef.current.length}장에 배경이 적용되었습니다.`, '전체 배경 적용');
    },
    [onToast, applyBackgroundPatchToSlide]
  );

  const handleResetAllBackgrounds = useCallback(() => {
    setSlides((prev) =>
      prev.map((slide) =>
        syncSlideDerivedFields({
          ...slide,
          background: undefined,
          backgroundPattern: undefined,
          backgroundOpacity: undefined,
          backgroundLegibilityGuard: undefined,
          backgroundImage: undefined,
          backgroundImageFit: undefined,
          backgroundImageOpacity: undefined,
          backgroundImagePosition: undefined,
          backgroundImageBrightness: undefined,
          backgroundImageContrast: undefined,
          backgroundImageBlur: undefined,
          backgroundImageGrayscale: undefined,
          backgroundImageScale: undefined,
        })
      )
    );
    onToast('info', '모든 슬라이드 배경이 기본 단색으로 초기화되었습니다.', '배경 초기화');
  }, [onToast]);

  // 10. Insert Tools (Icon, Image, Table, Chart, Shapes)
  const handleInsertIconToCurrentSlide = useCallback(
    (iconId: string) => {
      const token = `:${iconId}: `;
      handleUpdateCurrentSlide((slide) => {
        const spec = getLayoutSpec(slide.layoutPreset || slide.type);
        const usesPairs = spec.fields.some((f) => f.kind === 'pair-list');
        if (usesPairs) {
          return {
            ...slide,
            pairItems: [...(slide.pairItems || []), { left: `${token}항목`, right: '' }],
          };
        }
        return {
          ...slide,
          icon: slide.icon || iconId,
          items: [...(slide.items || []), `${token}새 항목`],
        };
      });
      onToast('success', '아이콘이 현재 슬라이드에 추가되었습니다.', '아이콘 삽입');
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const handleInsertImageToCurrentSlide = useCallback(
    (options: InsertImageOptions) => {
      if (options.mode === 'new-slide') {
        const nextId = generateNextSlideId(slidesRef.current);
        const created = createSlideForLayout('image-full', nextId);
        created.title = options.alt || '현장 사진';
        created.images = [{ url: options.url, alt: options.alt || '사진' }];
        const synced = syncSlideDerivedFields(created);
        setSlides((prev) => {
          const next = [...prev];
          next.splice(currentSlideIdxRef.current + 1, 0, synced);
          return next;
        });
        setCurrentSlideIdx(currentSlideIdxRef.current + 1);
        onToast('success', `'${options.alt}' 사진 슬라이드가 추가되었습니다.`, '사진 추가');
        return;
      }

      handleUpdateCurrentSlide((slide) => {
        const currentImages = slide.images ? [...slide.images] : [];
        if (options.mode === 'replace' && currentImages.length > 0) {
          currentImages[0] = { url: options.url, alt: options.alt || '사진' };
        } else if (slide.type === 'gallery') {
          currentImages.push({ url: options.url, alt: options.alt || '사진' });
        } else if (currentImages.length === 0) {
          currentImages.push({ url: options.url, alt: options.alt || '사진' });
        } else {
          currentImages[0] = { url: options.url, alt: options.alt || '사진' };
        }

        // Automatically switch to visual-split if current layout has no image slot
        const spec = getLayoutSpec(slide.layoutPreset || slide.type);
        const hasImageSlot = spec.fields.some((f) => f.kind === 'image-slot');
        const nextSlide = hasImageSlot
          ? { ...slide, images: currentImages }
          : convertSlideToLayout({ ...slide, images: currentImages }, 'visual-split');

        return nextSlide;
      });
      onToast('success', `'${options.alt}' 사진이 슬라이드에 적용되었습니다.`, '사진 삽입');
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const handleInsertTableToCurrentSlide = useCallback(
    (tableMarkdown: string) => {
      const parsed = parseSimpleMarkdownTable(tableMarkdown);
      if (!parsed) return;
      handleUpdateCurrentSlide((slide) => ({
        ...slide,
        table: parsed,
      }));
      onToast('success', '현재 슬라이드에 표가 삽입되었습니다.', '표 삽입');
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const [tableSortState, setTableSortState] = useState<TableSortState | null>(null);

  const onSortTable = useCallback(
    (columnIndex: number, explicitDirection?: TableSortDirection) => {
      const active = slidesRef.current[currentSlideIdxRef.current];
      if (!active?.table || columnIndex < 0 || columnIndex >= active.table.headers.length) return;
      const nextDirection: TableSortDirection =
        explicitDirection ??
        (tableSortState &&
        tableSortState.slideIdx === currentSlideIdxRef.current &&
        tableSortState.colIdx === columnIndex &&
        tableSortState.direction === 'asc'
          ? 'desc'
          : 'asc');

      handleUpdateCurrentSlide((slide) => {
        if (!slide.table) return slide;
        const rows = [...slide.table.rows].sort((a, b) => {
          const av = (a[columnIndex] ?? '').trim();
          const bv = (b[columnIndex] ?? '').trim();
          const an = parseFloat(av.replace(/[^\d.-]/g, ''));
          const bn = parseFloat(bv.replace(/[^\d.-]/g, ''));
          const cmp =
            !Number.isNaN(an) && !Number.isNaN(bn)
              ? an - bn
              : av.localeCompare(bv, 'ko');
          return nextDirection === 'asc' ? cmp : -cmp;
        });
        return { ...slide, table: { ...slide.table, rows } };
      });
      setTableSortState({
        slideIdx: currentSlideIdxRef.current,
        colIdx: columnIndex,
        direction: nextDirection,
      });
    },
    [tableSortState, handleUpdateCurrentSlide]
  );

  const onEditTableCell = useCallback(
    (rowIdx: number, colIdx: number, newValue: string) => {
      handleUpdateCurrentSlide((slide) => {
        if (!slide.table) return slide;
        const rows = slide.table.rows.map((r, ri) =>
          ri === rowIdx ? r.map((c, ci) => (ci === colIdx ? newValue : c)) : r
        );
        return { ...slide, table: { ...slide.table, rows } };
      });
    },
    [handleUpdateCurrentSlide]
  );

  const handleInsertChartToCurrentSlide = useCallback(
    (chartType: SlideChartType, rows: Array<{ label: string; value: string }>) => {
      const dataPoints = rows
        .filter((r) => r.label.trim() && r.value.trim())
        .map((r) => ({
          label: r.label.trim(),
          value: parseFloat(r.value.replace(/[^\d.-]/g, '')) || 0,
          formattedValue: r.value.trim(),
        }));
      if (dataPoints.length < 2) return;

      handleUpdateCurrentSlide((slide) => ({
        ...slide,
        type: 'chart',
        layoutPreset: 'chart',
        chartType,
        chart: {
          type: chartType,
          title: slide.chart?.title || slide.title,
          dataPoints,
        },
      }));
      onToast(
        'success',
        `${getChartTypeLabel(chartType)} (${dataPoints.length}개 항목)가 삽입되었습니다.`,
        '차트 삽입'
      );
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const handleUpdateChartTypeToCurrentSlide = useCallback(
    (chartType: SlideChartType) => {
      handleUpdateCurrentSlide((slide) => ({
        ...slide,
        chartType,
        chart: slide.chart ? { ...slide.chart, type: chartType } : undefined,
      }));
    },
    [handleUpdateCurrentSlide]
  );

  // 11. Canvas Objects (Shapes, Connectors, Transforms)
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
      handleUpdateCurrentSlide((slide) => ({
        ...slide,
        canvasObjects: [...(slide.canvasObjects || []), element],
      }));
      setPendingSelectElementToken({ id: element.id, ts: Date.now() });
      onToast(
        'success',
        `'${getElementKindLabel(element.kind)}' 도형이 슬라이드에 추가되었습니다.`,
        '도형 삽입'
      );
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const handleUpdateCanvasElement = useCallback(
    (elementId: string, patch: Partial<SlideCanvasElement>) => {
      handleUpdateCurrentSlide((slide) => ({
        ...slide,
        canvasObjects: (slide.canvasObjects || []).map((el) =>
          el.id === elementId ? { ...el, ...patch } : el
        ),
      }));
    },
    [handleUpdateCurrentSlide]
  );

  const handleBatchUpdateCanvasElements = useCallback(
    (patchesById: Record<string, Partial<SlideCanvasElement>>) => {
      handleUpdateCurrentSlide((slide) => ({
        ...slide,
        canvasObjects: (slide.canvasObjects || []).map((el) =>
          patchesById[el.id] ? { ...el, ...patchesById[el.id] } : el
        ),
      }));
    },
    [handleUpdateCurrentSlide]
  );

  const handleRemoveMultipleCanvasElements = useCallback(
    (elementIds: string[]) => {
      if (elementIds.length === 0) return;
      const idSet = new Set(elementIds);
      handleUpdateCurrentSlide((slide) => ({
        ...slide,
        canvasObjects: (slide.canvasObjects || []).filter((el) => !idSet.has(el.id)),
      }));
      onToast('info', `${elementIds.length}개 객체가 삭제되었습니다.`, '삭제 완료');
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const handleReorderCanvasElement = useCallback(
    (elementId: string, direction: 'front' | 'back' | 'forward' | 'backward') => {
      handleUpdateCurrentSlide((slide) => {
        const list = [...(slide.canvasObjects || [])];
        const idx = list.findIndex((el) => el.id === elementId);
        if (idx === -1) return slide;
        const [item] = list.splice(idx, 1);
        if (direction === 'front') list.push(item);
        else if (direction === 'back') list.unshift(item);
        else if (direction === 'forward') list.splice(Math.min(list.length, idx + 1), 0, item);
        else list.splice(Math.max(0, idx - 1), 0, item);
        return { ...slide, canvasObjects: list };
      });
    },
    [handleUpdateCurrentSlide]
  );

  const handleUpdateObjectLayout = useCallback(
    (key: string, transform: SlideObjectTransform | null) => {
      handleUpdateCurrentSlide((slide) => {
        const next = { ...(slide.objectLayouts || {}) };
        if (transform === null) delete next[key];
        else next[key] = transform;
        return { ...slide, objectLayouts: next };
      });
    },
    [handleUpdateCurrentSlide]
  );

  const handleUpdateTextScale = useCallback(
    (key: string, scale: number | null) => {
      handleUpdateCurrentSlide((slide) => {
        const next = { ...(slide.textScales || {}) };
        if (scale === null) delete next[key];
        else next[key] = scale;
        return { ...slide, textScales: next };
      });
    },
    [handleUpdateCurrentSlide]
  );

  const handleCopySlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const active = slidesRef.current[currentSlideIdxRef.current];
      if (!active) return null;
      if (target.kind === 'element' && target.elementId) {
        const el = (active.canvasObjects || []).find((o) => o.id === target.elementId) || target.element;
        if (!el) return null;
        const payload: SlideCanvasObjectPayload = {
          kind: 'element',
          label: getElementKindLabel(el.kind),
          markdown: '',
          element: el,
          sourceSlideIdx: currentSlideIdxRef.current,
        };
        setCopiedSlideObject(payload);
        onToast('success', `${payload.label} 복사됨`, '복사');
        return payload;
      }
      if (target.kind === 'image' && target.image) {
        const payload: SlideCanvasObjectPayload = {
          kind: 'image',
          label: target.image.alt || '사진',
          markdown: '',
          image: target.image,
          sourceSlideIdx: currentSlideIdxRef.current,
        };
        setCopiedSlideObject(payload);
        onToast('success', '사진 복사됨', '복사');
        return payload;
      }
      return null;
    },
    [onToast]
  );

  const handleDeleteSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      handleUpdateCurrentSlide((slide) => {
        if (target.kind === 'element' && target.elementId) {
          return {
            ...slide,
            canvasObjects: (slide.canvasObjects || []).filter((o) => o.id !== target.elementId),
          };
        }
        if (target.kind === 'image' && target.image?.url) {
          return {
            ...slide,
            images: (slide.images || []).filter((img) => img.url !== target.image!.url),
          };
        }
        if (target.kind === 'table') {
          return { ...slide, table: undefined };
        }
        if (target.kind === 'chart') {
          return { ...slide, chart: undefined };
        }
        return slide;
      });
      onToast('info', '선택한 객체가 삭제되었습니다.', '삭제 완료');
    },
    [handleUpdateCurrentSlide, onToast]
  );

  const handleCutSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = handleCopySlideObject(target);
      if (!payload) return false;
      handleDeleteSlideObject(target);
      return true;
    },
    [handleCopySlideObject, handleDeleteSlideObject]
  );

  const handlePasteSlideObject = useCallback(
    (overridePayload?: SlideCanvasObjectPayload) => {
      const payload = overridePayload ?? copiedSlideObject;
      if (!payload) return false;
      if (payload.kind === 'element' && payload.element) {
        const cloned: SlideCanvasElement = {
          ...payload.element,
          id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          x: payload.element.x + 28,
          y: payload.element.y + 28,
        };
        handleInsertCanvasElement(cloned);
        return true;
      }
      if (payload.kind === 'image' && payload.image) {
        handleInsertImageToCurrentSlide({
          url: payload.image.url,
          alt: payload.image.alt || '사진',
          mode: 'append',
        });
        return true;
      }
      return false;
    },
    [copiedSlideObject, handleInsertCanvasElement, handleInsertImageToCurrentSlide]
  );

  const handleDuplicateSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = handleCopySlideObject(target);
      if (payload) handlePasteSlideObject(payload);
    },
    [handleCopySlideObject, handlePasteSlideObject]
  );

  // Derived one-way markdown string ONLY for backup download compatibility
  const getMarkdownBackup = useCallback(
    () => serializeSlidesToMarkdownBackup(slidesRef.current),
    []
  );

  return {
    slides,
    setSlides: handleReplaceAllSlides,
    updateCurrentSlide: handleUpdateCurrentSlide,
    updateSlideAt,
    getMarkdownBackup,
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
    pendingSelectElementToken,
    consumePendingSelectElement,
    copiedSlideObject,
    handleCopySlideObject,
    handleCutSlideObject,
    handlePasteSlideObject,
    handleDuplicateSlideObject,
    handleDeleteSlideObject,
    handleUpdateTextScale,
  };
}
