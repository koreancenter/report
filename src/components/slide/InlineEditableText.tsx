import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useContext } from 'react';
import { createPortal } from 'react-dom';
import { Bold, Italic, Strikethrough, Code2, CornerDownLeft, Check, X, Copy, Scissors, ClipboardPaste, Pencil } from 'lucide-react';
import { SlideTextFieldHint } from '../../utils/slideUtils';
import { mapRenderedRangeToRawRange, mapRenderedOffsetToRawOffset } from '../../utils/slideIcons';
import {
  writeTextToAppClipboard,
  readTextFromAppClipboard,
  toEditorDraft,
  InlineWrapMarker,
  isSelectionWrappedWith,
  toggleMarkdownWrap,
  insertExplicitBreakToken,
  removeRawRangeCleaningEmptyMarkers,
  CanvasTextSelectionState,
  computePopoverCoords,
} from './slideTextEditingUtils';
import { SlideObjectInteractionContext, SlideCursorContext } from './slideRendererContexts';
export interface InlineEditableTextProps {
  rawText: string;
  fieldHint?: SlideTextFieldHint;
  scaleKey?: string;
  editable?: boolean;
  singleLine?: boolean;
  className?: string;
  onCommit?: (oldText: string, newText: string, fieldHint?: SlideTextFieldHint) => void;
  onNotify?: (type: 'success' | 'info' | 'error', message: string, title?: string) => void;
  children: React.ReactNode;
}


export function InlineEditableText({
  rawText,
  fieldHint,
  scaleKey,
  editable = false,
  singleLine = false,
  className = '',
  onCommit,
  onNotify,
  children,
}: InlineEditableTextProps) {
  const { slideIndex, onCursorTargetChange, textScales, onUpdateTextScale } = useContext(SlideCursorContext);
  const currentScale = scaleKey && textScales?.[scaleKey] ? textScales[scaleKey] : 1;
  const canScaleElement = Boolean(scaleKey && onUpdateTextScale);
  const handleStepScale = (delta: number) => {
    if (!scaleKey || !onUpdateTextScale) return;
    const next = Math.round(Math.max(0.6, Math.min(2.2, currentScale + delta)) * 100) / 100;
    onUpdateTextScale(scaleKey, Math.abs(next - 1) <= 0.01 ? null : next);
  };
  const handleResetScale = () => {
    if (!scaleKey || !onUpdateTextScale) return;
    onUpdateTextScale(scaleKey, null);
  };
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(() => toEditorDraft(rawText));
  const [selectionRange, setSelectionRange] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
  const [barPos, setBarPos] = useState<{ top: number; left: number; placement: 'top' | 'bottom' } | null>(null);
  const [canvasSelection, setCanvasSelection] = useState<CanvasTextSelectionState | null>(null);
  const [selectionBarPos, setSelectionBarPos] = useState<{ top: number; left: number; placement: 'top' | 'bottom' } | null>(null);

  const spanRef = useRef<HTMLSpanElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const miniBarRef = useRef<HTMLDivElement>(null);
  const selectionBarRef = useRef<HTMLDivElement>(null);
  const skipBlurRef = useRef(false);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(toEditorDraft(rawText));
    }
  }, [rawText, isEditing]);

  const updateMiniBarPosition = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const taRect = ta.getBoundingClientRect();
    const slideEl = ta.closest('[data-slide-renderer]') as HTMLElement | null;
    const slideRect = slideEl?.getBoundingClientRect() ?? null;
    const barWidth = miniBarRef.current?.offsetWidth || 260;
    const barHeight = miniBarRef.current?.offsetHeight || 34;
    const computedAlign = window.getComputedStyle(ta).textAlign;
    setBarPos(computePopoverCoords(taRect, barWidth, barHeight, slideRect, computedAlign));
  }, []);

  useLayoutEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${el.scrollHeight}px`;

    const pending = pendingSelectionRef.current;
    if (pending) {
      pendingSelectionRef.current = null;
      el.focus({ preventScroll: true });
      try {
        el.setSelectionRange(pending.start, pending.end);
      } catch (_) {}
      setSelectionRange(pending);
    }

    updateMiniBarPosition();
  }, [isEditing, draft, updateMiniBarPosition]);

  useEffect(() => {
    if (!isEditing) {
      setBarPos(null);
      return;
    }
    setCanvasSelection(null);
    setSelectionBarPos(null);

    const el = textareaRef.current;
    if (el) {
      el.focus({ preventScroll: true });
      const len = el.value.length;
      try {
        el.setSelectionRange(len, len);
      } catch (_) {}
      setSelectionRange({ start: len, end: len });
    }

    const handleReposition = () => updateMiniBarPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isEditing, updateMiniBarPosition]);

  // Mouse / keyboard DOM text selection detection while NOT in textarea edit mode
  const syncCanvasSelection = useCallback(() => {
    if (!editable || isEditing) return;
    const span = spanRef.current;
    if (!span) return;

    const activeEl = document.activeElement as HTMLElement | null;
    if (
      activeEl &&
      (activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl.isContentEditable)
    ) {
      setCanvasSelection(null);
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      setCanvasSelection(null);
      return;
    }

    const anchorNode = sel.anchorNode;
    const focusNode = sel.focusNode;
    if (!anchorNode || !focusNode || !span.contains(anchorNode) || !span.contains(focusNode)) {
      setCanvasSelection(null);
      return;
    }

    if (sel.isCollapsed) {
      try {
        const caretRange = sel.getRangeAt(0);
        const preRange = document.createRange();
        preRange.selectNodeContents(span);
        preRange.setEnd(caretRange.startContainer, caretRange.startOffset);
        const plainOffset = preRange.toString().length;
        const rawOffset = mapRenderedOffsetToRawOffset(rawText, plainOffset);
        onCursorTargetChange?.({
          source: 'canvas-field',
          slideIdx: slideIndex,
          rawText,
          fieldHint,
          start: rawOffset,
          end: rawOffset,
        });
      } catch (_) {}
      setCanvasSelection(null);
      return;
    }

    const selectedPlain = sel.toString();
    if (!selectedPlain || !selectedPlain.trim()) {
      setCanvasSelection(null);
      return;
    }

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setCanvasSelection(null);
      return;
    }

    const preRange = document.createRange();
    preRange.selectNodeContents(span);
    preRange.setEnd(range.startContainer, range.startOffset);
    const plainStart = preRange.toString().length;
    const plainEnd = plainStart + selectedPlain.length;

    const mapped = mapRenderedRangeToRawRange(rawText, plainStart, plainEnd);
    if (!mapped) {
      setCanvasSelection(null);
      return;
    }

    onCursorTargetChange?.({
      source: 'canvas-field',
      slideIdx: slideIndex,
      rawText,
      fieldHint,
      start: mapped.start,
      end: mapped.end,
    });

    setCanvasSelection({
      rawStart: mapped.start,
      rawEnd: mapped.end,
      selectedPlain,
      anchorRect: {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
      },
    });
  }, [editable, isEditing, rawText, slideIndex, fieldHint, onCursorTargetChange]);

  useEffect(() => {
    if (!editable || isEditing) {
      setCanvasSelection(null);
      setSelectionBarPos(null);
      return;
    }
    const handleSync = () => syncCanvasSelection();
    document.addEventListener('selectionchange', handleSync);
    document.addEventListener('mouseup', handleSync);
    document.addEventListener('keyup', handleSync);
    return () => {
      document.removeEventListener('selectionchange', handleSync);
      document.removeEventListener('mouseup', handleSync);
      document.removeEventListener('keyup', handleSync);
    };
  }, [editable, isEditing, syncCanvasSelection]);

  useLayoutEffect(() => {
    if (!canvasSelection || isEditing) {
      setSelectionBarPos(null);
      return;
    }
    const span = spanRef.current;
    const slideEl = span?.closest('[data-slide-renderer]') as HTMLElement | null;
    const slideRect = slideEl?.getBoundingClientRect() ?? null;
    const barWidth = selectionBarRef.current?.offsetWidth || 260;
    const barHeight = selectionBarRef.current?.offsetHeight || 34;
    setSelectionBarPos(computePopoverCoords(canvasSelection.anchorRect, barWidth, barHeight, slideRect));
  }, [canvasSelection, isEditing]);

  // Direct symbol insertion inside an open inline textarea
  useEffect(() => {
    if (!editable || !isEditing) return;
    const handleInsertSymbolEvent = (ev: Event) => {
      const customEv = ev as CustomEvent<{ token?: string }>;
      const token = customEv.detail?.token;
      const ta = textareaRef.current;
      if (!token || !ta) return;
      ev.preventDefault();
      const start = ta.selectionStart ?? selectionRange.start;
      const end = ta.selectionEnd ?? selectionRange.end;
      const nextValue = draft.slice(0, start) + token + draft.slice(end);
      const nextCursor = start + token.length;
      pendingSelectionRef.current = { start: nextCursor, end: nextCursor };
      setDraft(nextValue);
      onCursorTargetChange?.({
        source: 'canvas-field',
        slideIdx: slideIndex,
        rawText: nextValue,
        fieldHint,
        start: nextCursor,
        end: nextCursor,
      });
    };
    window.addEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
    return () => window.removeEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
  }, [editable, isEditing, draft, selectionRange, slideIndex, fieldHint, onCursorTargetChange]);

  const applyFormatOnCanvasSelection = useCallback(
    (marker: InlineWrapMarker) => {
      if (!canvasSelection || !onCommit) return;
      const { nextValue } = toggleMarkdownWrap(
        rawText,
        canvasSelection.rawStart,
        canvasSelection.rawEnd,
        marker
      );
      window.getSelection()?.removeAllRanges();
      setCanvasSelection(null);
      if (nextValue.trim() && nextValue.trim() !== rawText.trim()) {
        onCommit(rawText, nextValue, fieldHint);
      }
    },
    [canvasSelection, onCommit, rawText, fieldHint]
  );

  const handleCopyCanvasSelection = useCallback(async () => {
    if (!canvasSelection) return;
    await writeTextToAppClipboard(canvasSelection.selectedPlain);
    onNotify?.('success', '선택한 텍스트가 클립보드에 복사되었습니다.', '텍스트 복사');
  }, [canvasSelection, onNotify]);

  const handleCutCanvasSelection = useCallback(async () => {
    if (!canvasSelection || !onCommit) return;
    await writeTextToAppClipboard(canvasSelection.selectedPlain);
    const nextRaw = removeRawRangeCleaningEmptyMarkers(
      rawText,
      canvasSelection.rawStart,
      canvasSelection.rawEnd
    );
    window.getSelection()?.removeAllRanges();
    setCanvasSelection(null);
    if (!nextRaw) {
      onNotify?.('info', '텍스트가 복사되었습니다. 제목이나 본문 전체를 비울 수 없어 직접 편집으로 변경하세요.', '텍스트 복사');
      return;
    }
    onCommit(rawText, nextRaw, fieldHint);
    onNotify?.('info', '선택한 텍스트를 잘라내었습니다.', '텍스트 자르기');
  }, [canvasSelection, onCommit, rawText, fieldHint, onNotify]);

  const handlePasteCanvasSelection = useCallback(async () => {
    if (!canvasSelection || !onCommit) return;
    const clipText = await readTextFromAppClipboard();
    if (!clipText) {
      onNotify?.('info', '붙여넣을 텍스트가 클립보드에 없습니다.', '클립보드 비어 있음');
      return;
    }
    const cleanInsert = singleLine ? clipText.replace(/\r?\n/g, ' ') : clipText.replace(/\r?\n/g, ' <br> ');
    const nextRaw =
      rawText.slice(0, canvasSelection.rawStart) +
      cleanInsert +
      rawText.slice(canvasSelection.rawEnd);
    window.getSelection()?.removeAllRanges();
    setCanvasSelection(null);
    if (nextRaw.trim() && nextRaw.trim() !== rawText.trim()) {
      onCommit(rawText, nextRaw, fieldHint);
      onNotify?.('success', '클립보드 텍스트를 붙여넣었습니다.', '붙여넣기');
    }
  }, [canvasSelection, onCommit, singleLine, rawText, fieldHint, onNotify]);

  // Keyboard shortcuts when canvas text is selected without opening textarea
  useEffect(() => {
    if (!canvasSelection || isEditing) return;
    const handleSelectionKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        window.getSelection()?.removeAllRanges();
        setCanvasSelection(null);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'b') {
          e.preventDefault();
          e.stopPropagation();
          applyFormatOnCanvasSelection('**');
        } else if (lower === 'i') {
          e.preventDefault();
          e.stopPropagation();
          applyFormatOnCanvasSelection('*');
        } else if (lower === 'c') {
          void writeTextToAppClipboard(canvasSelection.selectedPlain);
        } else if (lower === 'x') {
          e.preventDefault();
          e.stopPropagation();
          void handleCutCanvasSelection();
        } else if (lower === 'v') {
          e.preventDefault();
          e.stopPropagation();
          void handlePasteCanvasSelection();
        }
      }
    };
    window.addEventListener('keydown', handleSelectionKeyDown, true);
    return () => window.removeEventListener('keydown', handleSelectionKeyDown, true);
  }, [
    canvasSelection,
    isEditing,
    applyFormatOnCanvasSelection,
    handleCutCanvasSelection,
    handlePasteCanvasSelection,
  ]);

  if (!editable || !onCommit || !rawText.trim()) {
    return <>{children}</>;
  }

  const syncSelectionFromTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    setSelectionRange({ start, end });
    onCursorTargetChange?.({
      source: 'canvas-field',
      slideIdx: slideIndex,
      rawText: el.value,
      fieldHint,
      start,
      end,
    });
    updateMiniBarPosition();
  };

  const applyWrapFormat = (marker: InlineWrapMarker) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const { nextValue, nextStart, nextEnd } = toggleMarkdownWrap(draft, start, end, marker);
    pendingSelectionRef.current = { start: nextStart, end: nextEnd };
    setDraft(nextValue);
  };

  const applyLineBreakInsert = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const { nextValue, nextStart, nextEnd } = insertExplicitBreakToken(draft, start, end);
    pendingSelectionRef.current = { start: nextStart, end: nextEnd };
    setDraft(nextValue);
  };

  const handleCopyInTextarea = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const targetText = end > start ? draft.slice(start, end) : draft;
    await writeTextToAppClipboard(targetText);
    onNotify?.('success', '텍스트가 복사되었습니다.', '복사');
  };

  const handleCutInTextarea = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    if (end <= start) {
      await writeTextToAppClipboard(draft);
      pendingSelectionRef.current = { start: 0, end: 0 };
      setDraft('');
      onNotify?.('info', '텍스트 전체를 잘라내었습니다.', '자르기');
      return;
    }
    const targetText = draft.slice(start, end);
    await writeTextToAppClipboard(targetText);
    const nextValue = draft.slice(0, start) + draft.slice(end);
    pendingSelectionRef.current = { start, end: start };
    setDraft(nextValue);
    onNotify?.('info', '선택한 텍스트를 잘라내었습니다.', '자르기');
  };

  const handlePasteInTextarea = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const clipText = await readTextFromAppClipboard();
    if (!clipText) {
      onNotify?.('info', '붙여넣을 텍스트가 클립보드에 없습니다.', '클립보드 비어 있음');
      return;
    }
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const normalizedClip = singleLine ? clipText.replace(/\r?\n/g, ' ') : clipText;
    const nextValue = draft.slice(0, start) + normalizedClip + draft.slice(end);
    const nextCursor = start + normalizedClip.length;
    pendingSelectionRef.current = { start: nextCursor, end: nextCursor };
    setDraft(nextValue);
  };

  const commitEdit = (explicitDraftValue?: string) => {
    const sourceVal = explicitDraftValue !== undefined ? explicitDraftValue : draft;
    const trimmedNext = sourceVal.trim();
    const initialDraft = toEditorDraft(rawText).trim();
    setIsEditing(false);
    if (trimmedNext && trimmedNext !== initialDraft) {
      const breakToken = /\\\\/.test(rawText) && !/<br/i.test(rawText) ? ' \\\\ ' : ' <br> ';
      const shouldConvertNewlines = singleLine || fieldHint !== 'quote';
      const normalized = shouldConvertNewlines
        ? trimmedNext.replace(/[ \t]*\r?\n[ \t]*/g, breakToken)
        : trimmedNext;
      onCommit(rawText, normalized, fieldHint);
    } else {
      setDraft(toEditorDraft(rawText));
    }
  };

  const cancelEdit = () => {
    skipBlurRef.current = true;
    setDraft(toEditorDraft(rawText));
    setIsEditing(false);
  };

  const activeSource = isEditing ? draft : rawText;
  const activeStart = isEditing ? selectionRange.start : (canvasSelection?.rawStart ?? 0);
  const activeEnd = isEditing ? selectionRange.end : (canvasSelection?.rawEnd ?? 0);
  const hasRangeForCheck = isEditing || Boolean(canvasSelection);

  const isBoldActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '**') !== null;
  const isItalicActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '*') !== null;
  const isStrikeActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '~~') !== null;
  const isCodeActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '`') !== null;

  const bubbleBtnCls = (active: boolean = false) =>
    `w-7 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
      active
        ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
        : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
    }`;

  if (isEditing) {
    return (
      <>
        <textarea
          ref={textareaRef}
          data-inline-slide-editor="true"
          rows={1}
          value={draft}
          onFocus={() => syncSelectionFromTextarea()}
          onChange={(e) => {
            const nextVal = e.target.value;
            const start = e.target.selectionStart ?? 0;
            const end = e.target.selectionEnd ?? 0;
            setDraft(nextVal);
            setSelectionRange({ start, end });
            onCursorTargetChange?.({
              source: 'canvas-field',
              slideIdx: slideIndex,
              rawText: nextVal,
              fieldHint,
              start,
              end,
            });
          }}
          onSelect={syncSelectionFromTextarea}
          onKeyUp={syncSelectionFromTextarea}
          onMouseUp={syncSelectionFromTextarea}
          onClick={(e) => {
            e.stopPropagation();
            syncSelectionFromTextarea();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onBlur={(e) => {
            if (skipBlurRef.current) {
              skipBlurRef.current = false;
              return;
            }
            const nextTarget = e.relatedTarget as Node | null;
            if (nextTarget && miniBarRef.current?.contains(nextTarget)) {
              return;
            }
            commitEdit();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.nativeEvent.isComposing) return;
            if ((e.metaKey || e.ctrlKey) && !e.altKey) {
              const lower = e.key.toLowerCase();
              if (lower === 'b') {
                e.preventDefault();
                applyWrapFormat('**');
                return;
              }
              if (lower === 'i') {
                e.preventDefault();
                applyWrapFormat('*');
                return;
              }
              if (lower === 'e') {
                e.preventDefault();
                applyWrapFormat('`');
                return;
              }
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              cancelEdit();
              return;
            }
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              skipBlurRef.current = true;
              commitEdit();
              return;
            }
            if (singleLine && e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              skipBlurRef.current = true;
              commitEdit();
            }
          }}
          style={{
            font: 'inherit',
            fontSize: 'inherit',
            fontFamily: 'inherit',
            fontWeight: 'inherit',
            fontStyle: 'inherit',
            lineHeight: 'inherit',
            letterSpacing: 'inherit',
            textAlign: 'inherit',
            color: 'inherit',
            overflowWrap: 'break-word',
          }}
          className={`w-full block bg-transparent border-0 p-0 m-0 resize-none overflow-hidden focus:outline-none ring-1 ring-current/25 rounded-[3px] break-keep whitespace-pre-wrap ${className}`}
          aria-label="슬라이드 텍스트 직접 편집"
        />
        {typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={miniBarRef}
              data-inline-slide-editor="true"
              role="toolbar"
              aria-label="슬라이드 텍스트 인라인 서식 도구"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                top: barPos ? `${barPos.top}px` : '-9999px',
                left: barPos ? `${barPos.left}px` : '-9999px',
                visibility: barPos ? 'visible' : 'hidden',
                zIndex: 9999,
              }}
              className="flex items-center gap-0.5 px-1.5 py-1 rounded-[3px] bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.22)] select-none whitespace-nowrap"
            >
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('**')}
                title="굵게 (**...**, Cmd/Ctrl+B)"
                aria-label="굵게"
                aria-pressed={isBoldActive}
                className={bubbleBtnCls(isBoldActive)}
              >
                <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('*')}
                title="기울임 (*...*, Cmd/Ctrl+I)"
                aria-label="기울임"
                aria-pressed={isItalicActive}
                className={bubbleBtnCls(isItalicActive)}
              >
                <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('~~')}
                title="취소선 (~~...~~)"
                aria-label="취소선"
                aria-pressed={isStrikeActive}
                className={bubbleBtnCls(isStrikeActive)}
              >
                <Strikethrough className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('`')}
                title="인라인 코드 (`...`, Cmd/Ctrl+E)"
                aria-label="인라인 코드"
                aria-pressed={isCodeActive}
                className={bubbleBtnCls(isCodeActive)}
              >
                <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={applyLineBreakInsert}
                title="줄바꿈 (<br>, Shift+Enter)"
                aria-label="줄바꿈 삽입"
                className={bubbleBtnCls(false)}
              >
                <CornerDownLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>

              <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleCopyInTextarea()}
                title="복사 (Cmd/Ctrl+C)"
                aria-label="텍스트 복사"
                className={bubbleBtnCls(false)}
              >
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleCutInTextarea()}
                title="자르기 (Cmd/Ctrl+X)"
                aria-label="텍스트 자르기"
                className={bubbleBtnCls(false)}
              >
                <Scissors className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handlePasteInTextarea()}
                title="붙여넣기 (Cmd/Ctrl+V)"
                aria-label="텍스트 붙여넣기"
                className={bubbleBtnCls(false)}
              >
                <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>

              {canScaleElement && (
                <>
                  <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleStepScale(-0.1)}
                    disabled={currentScale <= 0.6}
                    title="이 요소 글자 축소 (-10%)"
                    aria-label="이 요소 글자 축소"
                    className={`${bubbleBtnCls(false)} font-mono text-[11px] font-semibold w-auto px-1.5 disabled:opacity-30`}
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleResetScale}
                    title="클릭 시 기본 크기(100%)로 복원"
                    aria-label="이 요소 글자 크기 초기화"
                    className={`h-6 px-1 rounded-[3px] font-mono text-[10px] tabular-nums transition-colors cursor-pointer min-w-[34px] text-center ${
                      Math.abs(currentScale - 1) > 0.01
                        ? 'text-[var(--studio-accent)] font-semibold hover:bg-[var(--studio-accent-soft)]'
                        : 'text-[var(--studio-ink-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {Math.round(currentScale * 100)}%
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleStepScale(0.1)}
                    disabled={currentScale >= 2.2}
                    title="이 요소 글자 확대 (+10%)"
                    aria-label="이 요소 글자 확대"
                    className={`${bubbleBtnCls(false)} font-mono text-[11px] font-semibold w-auto px-1.5 disabled:opacity-30`}
                  >
                    A+
                  </button>
                </>
              )}

              <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  skipBlurRef.current = true;
                  commitEdit();
                }}
                title={singleLine ? '적용 (Enter)' : '적용 (Cmd/Ctrl+Enter)'}
                aria-label="적용"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-accent)] hover:bg-[var(--studio-accent-soft)] transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={cancelEdit}
                title="취소 (Esc)"
                aria-label="편집 취소"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>,
            document.body
          )}
      </>
    );
  }

  return (
    <>
      <span
        ref={spanRef}
        data-inline-text-span="true"
        onMouseUp={() => syncCanvasSelection()}
        onClick={() => syncCanvasSelection()}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement)?.closest('a')) return;
          e.stopPropagation();
          window.getSelection()?.removeAllRanges();
          setCanvasSelection(null);
          skipBlurRef.current = false;
          setDraft(toEditorDraft(rawText));
          setIsEditing(true);
        }}
        title="클릭/드래그 선택 또는 더블클릭하여 직접 편집"
        className={`cursor-text rounded-[3px] transition-colors hover:bg-current/[0.04] hover:ring-1 hover:ring-current/20 break-keep ${className}`}
      >
        {children}
      </span>
      {canvasSelection &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={selectionBarRef}
            data-inline-slide-editor="true"
            role="toolbar"
            aria-label="선택 텍스트 빠른 서식 및 편집 도구"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: selectionBarPos ? `${selectionBarPos.top}px` : '-9999px',
              left: selectionBarPos ? `${selectionBarPos.left}px` : '-9999px',
              visibility: selectionBarPos ? 'visible' : 'hidden',
              zIndex: 9999,
            }}
            className="flex items-center gap-0.5 px-1.5 py-1 rounded-[3px] bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.22)] select-none whitespace-nowrap"
          >
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('**')}
              title="굵게 (**...**, Cmd/Ctrl+B)"
              aria-label="굵게"
              aria-pressed={isBoldActive}
              className={bubbleBtnCls(isBoldActive)}
            >
              <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('*')}
              title="기울임 (*...*, Cmd/Ctrl+I)"
              aria-label="기울임"
              aria-pressed={isItalicActive}
              className={bubbleBtnCls(isItalicActive)}
            >
              <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('~~')}
              title="취소선 (~~...~~)"
              aria-label="취소선"
              aria-pressed={isStrikeActive}
              className={bubbleBtnCls(isStrikeActive)}
            >
              <Strikethrough className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('`')}
              title="인라인 코드 (`...`)"
              aria-label="인라인 코드"
              aria-pressed={isCodeActive}
              className={bubbleBtnCls(isCodeActive)}
            >
              <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>

            <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void handleCopyCanvasSelection()}
              title="복사 (Cmd/Ctrl+C)"
              aria-label="텍스트 복사"
              className={bubbleBtnCls(false)}
            >
              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void handleCutCanvasSelection()}
              title="자르기 (Cmd/Ctrl+X)"
              aria-label="텍스트 자르기"
              className={bubbleBtnCls(false)}
            >
              <Scissors className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void handlePasteCanvasSelection()}
              title="붙여넣기 (Cmd/Ctrl+V)"
              aria-label="텍스트 붙여넣기"
              className={bubbleBtnCls(false)}
            >
              <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>

            {canScaleElement && (
              <>
                <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleStepScale(-0.1)}
                  disabled={currentScale <= 0.6}
                  title="이 요소 글자 축소 (-10%)"
                  aria-label="이 요소 글자 축소"
                  className={`${bubbleBtnCls(false)} font-mono text-[11px] font-semibold w-auto px-1.5 disabled:opacity-30`}
                >
                  A-
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleResetScale}
                  title="클릭 시 기본 크기(100%)로 복원"
                  aria-label="이 요소 글자 크기 초기화"
                  className={`h-6 px-1 rounded-[3px] font-mono text-[10px] tabular-nums transition-colors cursor-pointer min-w-[34px] text-center ${
                    Math.abs(currentScale - 1) > 0.01
                      ? 'text-[var(--studio-accent)] font-semibold hover:bg-[var(--studio-accent-soft)]'
                      : 'text-[var(--studio-ink-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  {Math.round(currentScale * 100)}%
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleStepScale(0.1)}
                  disabled={currentScale >= 2.2}
                  title="이 요소 글자 확대 (+10%)"
                  aria-label="이 요소 글자 확대"
                  className={`${bubbleBtnCls(false)} font-mono text-[11px] font-semibold w-auto px-1.5 disabled:opacity-30`}
                >
                  A+
                </button>
              </>
            )}

            <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                window.getSelection()?.removeAllRanges();
                setCanvasSelection(null);
                skipBlurRef.current = false;
                setDraft(toEditorDraft(rawText));
                setIsEditing(true);
              }}
              title="전체 텍스트 편집"
              aria-label="직접 편집"
              className={bubbleBtnCls(false)}
            >
              <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                window.getSelection()?.removeAllRanges();
                setCanvasSelection(null);
              }}
              title="선택 해제 (Esc)"
              aria-label="선택 해제"
              className={bubbleBtnCls(false)}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>,
          document.body
        )}
    </>
  );
}
