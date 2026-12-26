import React, { useState, useRef, useEffect, useLayoutEffect, useContext } from 'react';
import { toEditorDraft } from './slideTextEditingUtils';
import { SlideCursorContext } from './slideRendererContexts';
export interface InlineTableCellProps {
  value: string;
  rowIdx: number;
  colIdx: number;
  totalRows: number;
  totalCols: number;
  isEditing: boolean;
  editable: boolean;
  className: string;
  onStartEdit: (rowIdx: number, colIdx: number) => void;
  onStopEdit: (rowIdx: number, colIdx: number) => void;
  onNavigateCell: (nextRow: number, nextCol: number) => void;
  onChangeValue: (rowIdx: number, colIdx: number, nextValue: string) => void;
  children: React.ReactNode;
}

export function InlineTableCell({
  value,
  rowIdx,
  colIdx,
  totalRows,
  totalCols,
  isEditing,
  editable,
  className,
  onStartEdit,
  onStopEdit,
  onNavigateCell,
  onChangeValue,
  children,
}: InlineTableCellProps) {
  const { slideIndex, onCursorTargetChange } = useContext(SlideCursorContext);
  const [draft, setDraft] = useState(() => toEditorDraft(value));
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const initialValueRef = useRef(value);
  const skipBlurRef = useRef(false);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(null);

  useEffect(() => {
    if (isEditing) {
      initialValueRef.current = value;
      setDraft(toEditorDraft(value));
      skipBlurRef.current = false;
    } else {
      setDraft(toEditorDraft(value));
    }
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) {
      setDraft(toEditorDraft(value));
    }
  }, [value, isEditing]);

  useLayoutEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
    onCursorTargetChange?.({
      source: 'canvas-table-cell',
      slideIdx: slideIndex,
      rowIdx,
      colIdx,
      cellRaw: el.value,
      start: len,
      end: len,
    });
  }, [isEditing]);

  useLayoutEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (!el) return;
    if (pendingSelectionRef.current) {
      const p = pendingSelectionRef.current;
      pendingSelectionRef.current = null;
      el.focus();
      try {
        el.setSelectionRange(p.start, p.end);
      } catch (_) {}
    }
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, isEditing]);

  useEffect(() => {
    if (!editable || !isEditing) return;
    const handleInsertSymbolEvent = (ev: Event) => {
      const customEv = ev as CustomEvent<{ token?: string }>;
      const token = customEv.detail?.token;
      const el = textareaRef.current;
      if (!token || !el) return;
      ev.preventDefault();
      const start = el.selectionStart ?? draft.length;
      const end = el.selectionEnd ?? draft.length;
      const nextVal = draft.slice(0, start) + token + draft.slice(end);
      const nextCursor = start + token.length;
      pendingSelectionRef.current = { start: nextCursor, end: nextCursor };
      setDraft(nextVal);
      onChangeValue(rowIdx, colIdx, nextVal);
      onCursorTargetChange?.({
        source: 'canvas-table-cell',
        slideIdx: slideIndex,
        rowIdx,
        colIdx,
        cellRaw: nextVal,
        start: nextCursor,
        end: nextCursor,
      });
    };
    window.addEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
    return () => window.removeEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
  }, [editable, isEditing, draft, slideIndex, rowIdx, colIdx, onChangeValue, onCursorTargetChange]);

  const reportCellCursor = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    onCursorTargetChange?.({
      source: 'canvas-table-cell',
      slideIdx: slideIndex,
      rowIdx,
      colIdx,
      cellRaw: el.value,
      start,
      end,
    });
  };

  return (
    <td
      onClick={(e) => {
        if (!editable) return;
        if ((e.target as HTMLElement)?.closest('a')) return;
        e.stopPropagation();
        if (!isEditing) {
          onStartEdit(rowIdx, colIdx);
        }
      }}
      title={editable && !isEditing ? '클릭하여 셀 직접 편집 (Tab: 다음 셀, Enter: 완료)' : undefined}
      className={`${className} ${
        editable && !isEditing
          ? 'cursor-text hover:bg-current/[0.04] hover:ring-1 hover:ring-inset hover:ring-current/20 rounded-[2px] transition-colors'
          : isEditing
          ? 'bg-current/[0.05] ring-1 ring-inset ring-current/40 rounded-[2px]'
          : ''
      }`}
    >
      {isEditing ? (
        <textarea
          ref={textareaRef}
          data-inline-slide-editor="true"
          rows={1}
          value={draft}
          onChange={(e) => {
            const nextVal = e.target.value;
            setDraft(nextVal);
            onChangeValue(rowIdx, colIdx, nextVal);
            onCursorTargetChange?.({
              source: 'canvas-table-cell',
              slideIdx: slideIndex,
              rowIdx,
              colIdx,
              cellRaw: nextVal,
              start: e.target.selectionStart ?? nextVal.length,
              end: e.target.selectionEnd ?? nextVal.length,
            });
          }}
          onSelect={reportCellCursor}
          onKeyUp={reportCellCursor}
          onMouseUp={reportCellCursor}
          onClick={(e) => {
            e.stopPropagation();
            reportCellCursor();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onBlur={() => {
            if (skipBlurRef.current) {
              skipBlurRef.current = false;
              return;
            }
            onStopEdit(rowIdx, colIdx);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Escape') {
              e.preventDefault();
              skipBlurRef.current = true;
              onChangeValue(rowIdx, colIdx, initialValueRef.current);
              onStopEdit(rowIdx, colIdx);
              return;
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              skipBlurRef.current = true;
              onStopEdit(rowIdx, colIdx);
              return;
            }
            if (e.key === 'Tab') {
              e.preventDefault();
              skipBlurRef.current = true;
              if (!e.shiftKey) {
                if (colIdx + 1 < totalCols) {
                  onNavigateCell(rowIdx, colIdx + 1);
                } else if (rowIdx + 1 < totalRows) {
                  onNavigateCell(rowIdx + 1, 0);
                } else {
                  onStopEdit(rowIdx, colIdx);
                }
              } else {
                if (colIdx - 1 >= 0) {
                  onNavigateCell(rowIdx, colIdx - 1);
                } else if (rowIdx - 1 >= 0) {
                  onNavigateCell(rowIdx - 1, totalCols - 1);
                } else {
                  onStopEdit(rowIdx, colIdx);
                }
              }
            }
          }}
          style={{
            font: 'inherit',
            fontSize: 'inherit',
            fontFamily: 'inherit',
            fontWeight: 'inherit',
            lineHeight: 'inherit',
            letterSpacing: 'inherit',
            color: 'inherit',
            overflowWrap: 'break-word',
          }}
          className="w-full block bg-transparent border-0 p-0 m-0 resize-none overflow-hidden focus:outline-none break-keep whitespace-pre-wrap"
          aria-label={`${rowIdx + 1}행 ${colIdx + 1}열 데이터 셀 편집`}
        />
      ) : value.trim() ? (
        children
      ) : editable ? (
        <span className="opacity-25 select-none">—</span>
      ) : null}
    </td>
  );
}
