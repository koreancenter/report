import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { SlideChartType, SlideData, SlideTableData } from '../../types';
import { getLayoutSpec, LayoutFieldDef } from '../../data/layoutFieldSchemas';

export interface SlideFieldEditorPaneProps {
  slide?: SlideData;
  slideIndex: number;
  totalSlides: number;
  onUpdateSlide: (updater: (prev: SlideData) => SlideData) => void;
  onOpenImageDock: () => void;
  onRegisterInsertIconHandler?: (handler: ((iconId: string) => void) | null) => void;
}

type FocusedTarget = {
  el: HTMLInputElement | HTMLTextAreaElement;
  applyValue: (nextVal: string) => void;
};

const FONT_SIZE_OPTIONS: Array<{ id: NonNullable<SlideData['fontSize']>; label: string }> = [
  { id: 'normal', label: '보통' },
  { id: 'large', label: '크게' },
  { id: 'xl', label: '아주 크게' },
  { id: 'xxl', label: '특대' },
];

const CHART_TYPE_OPTIONS: Array<{ id: SlideChartType; label: string }> = [
  { id: 'bar', label: '막대' },
  { id: 'horizontal-bar', label: '가로 막대' },
  { id: 'line', label: '꺾은선' },
  { id: 'area', label: '영역' },
  { id: 'pie', label: '원형' },
  { id: 'donut', label: '도넛' },
  { id: 'radar', label: '방사형' },
];

export const SlideFieldEditorPane: React.FC<SlideFieldEditorPaneProps> = ({
  slide,
  slideIndex,
  totalSlides,
  onUpdateSlide,
  onOpenImageDock,
  onRegisterInsertIconHandler,
}) => {
  const focusedTargetRef = useRef<FocusedTarget | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);

  const registerFocus = useCallback(
    (
      el: HTMLInputElement | HTMLTextAreaElement,
      applyValue: (nextVal: string) => void
    ) => {
      focusedTargetRef.current = { el, applyValue };
    },
    []
  );

  // Wrap selection (or insert placeholder) with **bold** / *italic*
  const wrapSelection = useCallback((wrapper: '**' | '*') => {
    const target = focusedTargetRef.current;
    if (!target || !target.el || !document.body.contains(target.el)) return;
    const { el, applyValue } = target;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const selected = el.value.slice(start, end);
    const inner = selected || (wrapper === '**' ? '강조할 글자' : '기울일 글자');
    const nextValue =
      el.value.slice(0, start) + wrapper + inner + wrapper + el.value.slice(end);
    applyValue(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      const selStart = start + wrapper.length;
      el.setSelectionRange(selStart, selStart + inner.length);
    });
  }, []);

  // Expose cursor-aware icon insertion to InsertMiniDock
  useEffect(() => {
    if (!onRegisterInsertIconHandler) return;
    const handler = (iconId: string) => {
      const token = `:${iconId}: `;
      const target = focusedTargetRef.current;
      if (target && target.el && document.body.contains(target.el)) {
        const { el, applyValue } = target;
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const nextValue = el.value.slice(0, start) + token + el.value.slice(end);
        applyValue(nextValue);
        requestAnimationFrame(() => {
          el.focus();
          const pos = start + token.length;
          el.setSelectionRange(pos, pos);
        });
      } else {
        // Fallback: append to title
        onUpdateSlide((prev) => ({
          ...prev,
          title: `${prev.title || ''} ${token}`.trim(),
        }));
      }
    };
    onRegisterInsertIconHandler(handler);
    return () => onRegisterInsertIconHandler(null);
  }, [onRegisterInsertIconHandler, onUpdateSlide]);

  if (!slide) {
    return (
      <section className="h-full flex items-center justify-center p-8 text-center bg-[var(--studio-bg)]">
        <p className="text-[15px] text-[var(--studio-ink-muted)]">
          편집할 슬라이드를 선택하거나 상단 [새 슬라이드] 버튼을 눌러 주세요.
        </p>
      </section>
    );
  }

  const spec = getLayoutSpec(slide.layoutPreset || slide.type);
  const currentAlign = slide.align || spec.defaultAlign || 'left';
  const currentFontSize = slide.fontSize || 'normal';

  const inputBaseClass =
    'w-full rounded-[5px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]/70 focus:outline-none focus:border-[var(--studio-accent)] focus:ring-2 focus:ring-[var(--studio-accent)]/20 transition-colors';

  const getStringValue = (bind: LayoutFieldDef['bind']): string => {
    switch (bind) {
      case 'category':
        return slide.category ?? '';
      case 'title':
        return slide.title ?? '';
      case 'subtitle':
        return slide.subtitle ?? '';
      case 'metaLine':
        return slide.metaLine ?? '';
      case 'quoteText':
        return slide.quoteText ?? '';
      case 'quoteAuthor':
        return slide.quoteAuthor ?? '';
      case 'bigStatValue':
        return slide.bigStatValue ?? '';
      case 'bigStatUnit':
        return slide.bigStatUnit ?? '';
      case 'bigStatLabel':
        return slide.bigStatLabel ?? '';
      case 'bigStatNote':
        return slide.bigStatNote ?? '';
      case 'profileRole':
        return slide.profileRole ?? '';
      case 'profileContact':
        return slide.profileContact ?? '';
      case 'bodyParagraphs':
        return (slide.bodyParagraphs ?? []).join('\n\n');
      default:
        return '';
    }
  };

  const setStringValue = (bind: LayoutFieldDef['bind'], value: string) => {
    onUpdateSlide((prev) => {
      if (bind === 'bodyParagraphs') {
        const paragraphs = value
          .split(/\n{2,}/)
          .map((p) => p.replace(/\n/g, ' '))
          .filter((p) => p.trim().length > 0);
        return {
          ...prev,
          bodyParagraphs: value.trim().length === 0 ? [] : paragraphs.length ? paragraphs : [value],
        };
      }
      return { ...prev, [bind]: value };
    });
  };

  const renderField = (field: LayoutFieldDef) => {
    // ── Single-line Text Field ───────────────────────────────────────────────
    if (field.kind === 'text') {
      const val = getStringValue(field.bind);
      const isTitle = field.bind === 'title';
      return (
        <div key={field.key} className="space-y-1.5">
          <label
            htmlFor={`field-${slide.id}-${field.key}`}
            className="block text-[14px] font-bold text-[var(--studio-ink)]"
          >
            {field.label}
          </label>
          <input
            id={`field-${slide.id}-${field.key}`}
            type="text"
            value={val}
            placeholder={field.placeholder}
            onFocus={(e) =>
              registerFocus(e.currentTarget, (next) => setStringValue(field.bind, next))
            }
            onChange={(e) => setStringValue(field.bind, e.target.value)}
            className={`${inputBaseClass} min-h-[46px] px-3.5 py-2.5 ${
              isTitle ? 'text-[17.5px] font-bold' : 'text-[15.5px]'
            }`}
          />
          {field.helperText && (
            <p className="text-[12.5px] text-[var(--studio-ink-muted)]">{field.helperText}</p>
          )}
        </div>
      );
    }

    // ── Multi-line Textarea Field ────────────────────────────────────────────
    if (field.kind === 'textarea') {
      const val = getStringValue(field.bind);
      return (
        <div key={field.key} className="space-y-1.5">
          <label
            htmlFor={`field-${slide.id}-${field.key}`}
            className="block text-[14px] font-bold text-[var(--studio-ink)]"
          >
            {field.label}
          </label>
          <textarea
            id={`field-${slide.id}-${field.key}`}
            value={val}
            rows={field.rows || 4}
            placeholder={field.placeholder}
            onFocus={(e) =>
              registerFocus(e.currentTarget, (next) => setStringValue(field.bind, next))
            }
            onChange={(e) => setStringValue(field.bind, e.target.value)}
            className={`${inputBaseClass} min-h-[96px] px-3.5 py-3 text-[15.5px] leading-relaxed resize-y`}
          />
          {field.bind === 'bodyParagraphs' && (
            <p className="text-[12.5px] text-[var(--studio-ink-muted)]">
              빈 줄(엔터 두 번)을 넣으면 문단이 나뉩니다.
            </p>
          )}
          {field.helperText && (
            <p className="text-[12.5px] text-[var(--studio-ink-muted)]">{field.helperText}</p>
          )}
        </div>
      );
    }

    // ── Repeatable String List ───────────────────────────────────────────────
    if (field.kind === 'list') {
      const items = slide.items ?? [];
      const updateItem = (idx: number, nextVal: string) => {
        onUpdateSlide((prev) => {
          const next = [...(prev.items ?? [])];
          next[idx] = nextVal;
          return { ...prev, items: next };
        });
      };
      const addItem = () => {
        onUpdateSlide((prev) => ({ ...prev, items: [...(prev.items ?? []), ''] }));
      };
      const removeItem = (idx: number) => {
        onUpdateSlide((prev) => ({
          ...prev,
          items: (prev.items ?? []).filter((_, i) => i !== idx),
        }));
      };
      const moveItem = (idx: number, dir: -1 | 1) => {
        onUpdateSlide((prev) => {
          const next = [...(prev.items ?? [])];
          const target = idx + dir;
          if (target < 0 || target >= next.length) return prev;
          [next[idx], next[target]] = [next[target], next[idx]];
          return { ...prev, items: next };
        });
      };

      return (
        <div key={field.key} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-[var(--studio-ink)]">
              {field.label}
              <span className="ml-1.5 font-mono text-[12px] font-normal tabular-nums text-[var(--studio-ink-muted)]">
                ({items.length})
              </span>
            </span>
            <button
              type="button"
              onClick={addItem}
              className="h-9 px-3 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[13px] font-semibold text-[var(--studio-ink)] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={2.2} />
              <span>{field.addButtonLabel || '추가'}</span>
            </button>
          </div>

          {items.length === 0 ? (
            <button
              type="button"
              onClick={addItem}
              className="w-full min-h-[48px] rounded-[5px] border border-dashed border-[var(--studio-border-strong)] text-[14px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-accent)] transition-colors cursor-pointer"
            >
              + 첫 항목을 추가하려면 눌러 주세요
            </button>
          ) : (
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="w-6 text-center text-[13px] font-mono tabular-nums font-bold text-[var(--studio-ink-muted)] shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item}
                    placeholder={field.placeholder || `${idx + 1}번째 내용 입력`}
                    onFocus={(e) => registerFocus(e.currentTarget, (next) => updateItem(idx, next))}
                    onChange={(e) => updateItem(idx, e.target.value)}
                    className={`${inputBaseClass} min-h-[44px] px-3 py-2 text-[15px]`}
                  />
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      title="위로 이동"
                      aria-label="항목 위로 이동"
                      className="w-8 h-9 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-center disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      title="아래로 이동"
                      aria-label="항목 아래로 이동"
                      className="w-8 h-9 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-center disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      title="삭제"
                      aria-label="항목 삭제"
                      className="w-8 h-9 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-red-500/60 hover:text-red-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // ── Repeatable Pair List (Left / Right) ──────────────────────────────────
    if (field.kind === 'pair-list') {
      const pairs = slide.pairItems ?? [];
      const updatePair = (idx: number, side: 'left' | 'right', nextVal: string) => {
        onUpdateSlide((prev) => {
          const next = [...(prev.pairItems ?? [])];
          next[idx] = { ...next[idx], [side]: nextVal };
          return { ...prev, pairItems: next };
        });
      };
      const addPair = () => {
        onUpdateSlide((prev) => ({
          ...prev,
          pairItems: [...(prev.pairItems ?? []), { left: '', right: '' }],
        }));
      };
      const removePair = (idx: number) => {
        onUpdateSlide((prev) => ({
          ...prev,
          pairItems: (prev.pairItems ?? []).filter((_, i) => i !== idx),
        }));
      };
      const movePair = (idx: number, dir: -1 | 1) => {
        onUpdateSlide((prev) => {
          const next = [...(prev.pairItems ?? [])];
          const target = idx + dir;
          if (target < 0 || target >= next.length) return prev;
          [next[idx], next[target]] = [next[target], next[idx]];
          return { ...prev, pairItems: next };
        });
      };

      return (
        <div key={field.key} className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[14px] font-bold text-[var(--studio-ink)]">
                {field.label}
                <span className="ml-1.5 font-mono text-[12px] font-normal tabular-nums text-[var(--studio-ink-muted)]">
                  ({pairs.length})
                </span>
              </span>
              {field.helperText && (
                <p className="text-[12.5px] text-[var(--studio-ink-muted)] mt-0.5">
                  {field.helperText}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={addPair}
              className="h-9 px-3 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[13px] font-semibold text-[var(--studio-ink)] inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
            >
              <Plus className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={2.2} />
              <span>{field.addButtonLabel || '추가'}</span>
            </button>
          </div>

          {pairs.length === 0 ? (
            <button
              type="button"
              onClick={addPair}
              className="w-full min-h-[48px] rounded-[5px] border border-dashed border-[var(--studio-border-strong)] text-[14px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-accent)] transition-colors cursor-pointer"
            >
              + 항목을 추가하려면 눌러 주세요
            </button>
          ) : (
            <div className="space-y-2.5">
              {pairs.map((pair, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-[6px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-mono tabular-nums font-bold text-[var(--studio-accent)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => movePair(idx, -1)}
                        disabled={idx === 0}
                        title="위로 이동"
                        className="w-8 h-8 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] flex items-center justify-center disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePair(idx, 1)}
                        disabled={idx === pairs.length - 1}
                        title="아래로 이동"
                        className="w-8 h-8 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] flex items-center justify-center disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePair(idx)}
                        title="삭제"
                        className="w-8 h-8 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-red-500/60 hover:text-red-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[12px] font-medium text-[var(--studio-ink-muted)] mb-1">
                        {field.leftLabel || '항목'}
                      </span>
                      <input
                        type="text"
                        value={pair.left}
                        placeholder={field.leftPlaceholder}
                        onFocus={(e) =>
                          registerFocus(e.currentTarget, (next) => updatePair(idx, 'left', next))
                        }
                        onChange={(e) => updatePair(idx, 'left', e.target.value)}
                        className={`${inputBaseClass} min-h-[42px] px-3 py-2 text-[15px] font-semibold`}
                      />
                    </div>
                    <div>
                      <span className="block text-[12px] font-medium text-[var(--studio-ink-muted)] mb-1">
                        {field.rightLabel || '내용'}
                      </span>
                      <input
                        type="text"
                        value={pair.right}
                        placeholder={field.rightPlaceholder}
                        onFocus={(e) =>
                          registerFocus(e.currentTarget, (next) => updatePair(idx, 'right', next))
                        }
                        onChange={(e) => updatePair(idx, 'right', e.target.value)}
                        className={`${inputBaseClass} min-h-[42px] px-3 py-2 text-[15px]`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // ── Columns Editor (2 / 3 / 4 columns) ───────────────────────────────────
    if (field.kind === 'columns') {
      const targetCount = field.columnCount || 2;
      const defaultTitles = field.columnDefaultTitles || [];
      const columns =
        slide.columns && slide.columns.length > 0
          ? slide.columns
          : Array.from({ length: targetCount }, (_, i) => ({
              title: defaultTitles[i] || `구역 ${i + 1}`,
              items: [],
            }));

      const updateColTitle = (colIdx: number, title: string) => {
        onUpdateSlide((prev) => {
          const base =
            prev.columns && prev.columns.length > 0
              ? prev.columns.map((c) => ({ ...c, items: [...c.items] }))
              : Array.from({ length: targetCount }, (_, i) => ({
                  title: defaultTitles[i] || `구역 ${i + 1}`,
                  items: [],
                }));
          base[colIdx].title = title;
          return { ...prev, columns: base };
        });
      };

      const updateColItem = (colIdx: number, itemIdx: number, val: string) => {
        onUpdateSlide((prev) => {
          const base = columns.map((c) => ({ ...c, items: [...c.items] }));
          base[colIdx].items[itemIdx] = val;
          return { ...prev, columns: base };
        });
      };

      const addColItem = (colIdx: number) => {
        onUpdateSlide((prev) => {
          const base = columns.map((c) => ({ ...c, items: [...c.items] }));
          base[colIdx].items.push('');
          return { ...prev, columns: base };
        });
      };

      const removeColItem = (colIdx: number, itemIdx: number) => {
        onUpdateSlide((prev) => {
          const base = columns.map((c) => ({ ...c, items: [...c.items] }));
          base[colIdx].items = base[colIdx].items.filter((_, i) => i !== itemIdx);
          return { ...prev, columns: base };
        });
      };

      return (
        <div key={field.key} className="space-y-3">
          <span className="block text-[14px] font-bold text-[var(--studio-ink)]">
            {field.label}
          </span>
          <div className="space-y-3">
            {columns.slice(0, Math.max(targetCount, columns.length)).map((col, colIdx) => (
              <div
                key={colIdx}
                className="p-3.5 rounded-[6px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[var(--studio-accent)]">
                    {colIdx + 1}번째 칸 제목
                  </span>
                  <button
                    type="button"
                    onClick={() => addColItem(colIdx)}
                    className="h-8 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={2.2} />
                    <span>항목 추가</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={col.title}
                  placeholder={`구역 ${colIdx + 1} 제목`}
                  onFocus={(e) =>
                    registerFocus(e.currentTarget, (next) => updateColTitle(colIdx, next))
                  }
                  onChange={(e) => updateColTitle(colIdx, e.target.value)}
                  className={`${inputBaseClass} min-h-[42px] px-3 py-2 text-[15px] font-bold`}
                />
                <div className="space-y-1.5">
                  {col.items.map((it, itemIdx) => (
                    <div key={itemIdx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={it}
                        placeholder="세부 내용 입력"
                        onFocus={(e) =>
                          registerFocus(e.currentTarget, (next) =>
                            updateColItem(colIdx, itemIdx, next)
                          )
                        }
                        onChange={(e) => updateColItem(colIdx, itemIdx, e.target.value)}
                        className={`${inputBaseClass} min-h-[40px] px-3 py-1.5 text-[14.5px]`}
                      />
                      <button
                        type="button"
                        onClick={() => removeColItem(colIdx, itemIdx)}
                        title="삭제"
                        className="w-8 h-9 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-red-500/60 hover:text-red-600 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ── Direct Table Cell Editor ─────────────────────────────────────────────
    if (field.kind === 'table') {
      const table: SlideTableData = slide.table ?? {
        headers: ['구분', '내용', '비고'],
        rows: [
          ['항목 1', '', ''],
          ['항목 2', '', ''],
        ],
      };

      const commitTable = (nextTable: SlideTableData) => {
        onUpdateSlide((prev) => ({ ...prev, table: nextTable }));
      };

      return (
        <div key={field.key} className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-[var(--studio-ink)]">{field.label}</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  commitTable({
                    ...table,
                    rows: [...table.rows, table.headers.map(() => '')],
                  })
                }
                className="h-8 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-[var(--studio-accent)]"
              >
                <Plus className="w-3.5 h-3.5" />
                행 추가
              </button>
              <button
                type="button"
                onClick={() =>
                  commitTable({
                    headers: [...table.headers, `열 ${table.headers.length + 1}`],
                    rows: table.rows.map((r) => [...r, '']),
                  })
                }
                className="h-8 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:border-[var(--studio-accent)]"
              >
                <Plus className="w-3.5 h-3.5" />
                열 추가
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)]">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border-strong)]">
                  {table.headers.map((h, cIdx) => (
                    <th key={cIdx} className="p-1.5 min-w-[96px]">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={h}
                          onChange={(e) => {
                            const nextHeaders = [...table.headers];
                            nextHeaders[cIdx] = e.target.value;
                            commitTable({ ...table, headers: nextHeaders });
                          }}
                          className="w-full h-9 px-2 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] font-bold text-[13.5px] focus:outline-none focus:border-[var(--studio-accent)]"
                        />
                        {table.headers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              commitTable({
                                headers: table.headers.filter((_, i) => i !== cIdx),
                                rows: table.rows.map((r) => r.filter((_, i) => i !== cIdx)),
                              })
                            }
                            title="열 삭제"
                            className="w-6 h-7 shrink-0 rounded-[3px] flex items-center justify-center opacity-55 hover:opacity-100 hover:text-red-600 cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-[var(--studio-border)] last:border-b-0">
                    {table.headers.map((_, cIdx) => (
                      <td key={cIdx} className="p-1.5">
                        <input
                          type="text"
                          value={row[cIdx] ?? ''}
                          onChange={(e) => {
                            const nextRows = table.rows.map((r) => [...r]);
                            nextRows[rIdx][cIdx] = e.target.value;
                            commitTable({ ...table, rows: nextRows });
                          }}
                          className="w-full h-9 px-2 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[14px] focus:outline-none focus:border-[var(--studio-accent)]"
                        />
                      </td>
                    ))}
                    <td className="p-1 text-center">
                      {table.rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            commitTable({
                              ...table,
                              rows: table.rows.filter((_, i) => i !== rIdx),
                            })
                          }
                          title="행 삭제"
                          className="w-7 h-8 rounded-[3px] inline-flex items-center justify-center opacity-55 hover:opacity-100 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // ── Direct Chart Editor ──────────────────────────────────────────────────
    if (field.kind === 'chart') {
      const chart = slide.chart ?? {
        type: (slide.chartType || 'bar') as SlideChartType,
        dataPoints: [
          { label: '항목 1', value: 40 },
          { label: '항목 2', value: 70 },
          { label: '항목 3', value: 55 },
        ],
      };

      const commitChart = (nextChart: typeof chart) => {
        onUpdateSlide((prev) => ({
          ...prev,
          chartType: nextChart.type,
          chart: nextChart,
        }));
      };

      return (
        <div key={field.key} className="space-y-3">
          <span className="block text-[14px] font-bold text-[var(--studio-ink)]">{field.label}</span>
          <div className="flex flex-wrap gap-1.5">
            {CHART_TYPE_OPTIONS.map((opt) => {
              const active = chart.type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => commitChart({ ...chart, type: opt.id })}
                  className={`h-9 px-3 rounded-[4px] border text-[13px] font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                      : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {chart.dataPoints.map((pt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={pt.label}
                  placeholder="항목 이름"
                  onChange={(e) => {
                    const nextPts = chart.dataPoints.map((p, i) =>
                      i === idx ? { ...p, label: e.target.value } : p
                    );
                    commitChart({ ...chart, dataPoints: nextPts });
                  }}
                  className={`${inputBaseClass} min-h-[42px] px-3 py-1.5 text-[14.5px]`}
                />
                <input
                  type="number"
                  value={pt.value}
                  placeholder="수치"
                  onChange={(e) => {
                    const num = parseFloat(e.target.value);
                    const nextPts = chart.dataPoints.map((p, i) =>
                      i === idx ? { ...p, value: Number.isFinite(num) ? num : 0 } : p
                    );
                    commitChart({ ...chart, dataPoints: nextPts });
                  }}
                  className={`${inputBaseClass} w-[110px] shrink-0 min-h-[42px] px-3 py-1.5 text-[14.5px] font-mono tabular-nums`}
                />
                <button
                  type="button"
                  onClick={() =>
                    commitChart({
                      ...chart,
                      dataPoints: chart.dataPoints.filter((_, i) => i !== idx),
                    })
                  }
                  disabled={chart.dataPoints.length <= 1}
                  title="삭제"
                  className="w-9 h-10 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:text-red-600 flex items-center justify-center disabled:opacity-25 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              commitChart({
                ...chart,
                dataPoints: [
                  ...chart.dataPoints,
                  { label: `항목 ${chart.dataPoints.length + 1}`, value: 50 },
                ],
              })
            }
            className="h-10 px-3.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[var(--studio-accent)]" />
            <span>데이터 항목 추가</span>
          </button>
        </div>
      );
    }

    // ── Image Slot Field ─────────────────────────────────────────────────────
    if (field.kind === 'image-slot') {
      const images = slide.images ?? [];
      return (
        <div key={field.key} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-bold text-[var(--studio-ink)]">
              {field.label}
            </span>
            <button
              type="button"
              onClick={onOpenImageDock}
              className="h-9 px-3 rounded-[4px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] hover:opacity-90 text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-opacity"
            >
              <ImageIcon className="w-4 h-4" strokeWidth={2} />
              <span>내 사진에서 고르기</span>
            </button>
          </div>
          {images.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="relative group rounded-[5px] overflow-hidden border border-[var(--studio-border-strong)] aspect-video bg-[var(--studio-surface-alt)]"
                >
                  <img
                    src={img.url}
                    alt={img.alt || '슬라이드 사진'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSlide((prev) => ({
                        ...prev,
                        images: (prev.images ?? []).filter((_, i) => i !== idx),
                      }))
                    }
                    title="사진 빼기"
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-[4px] bg-black/70 text-white hover:bg-red-600 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenImageDock}
              className="w-full min-h-[60px] rounded-[5px] border border-dashed border-[var(--studio-border-strong)] text-[14px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-accent)] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <ImageIcon className="w-4 h-4 opacity-70" />
              <span>여기를 눌러 내 사진을 추가하세요</span>
            </button>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <section
      aria-label="슬라이드 내용 입력 폼"
      className="h-full min-h-0 flex flex-col bg-[var(--studio-bg)] border-r border-[var(--studio-border)]"
    >
      {/* Pane Header: Layout name + Minimal Formatting Bar */}
      <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-[var(--studio-border)] bg-[var(--studio-surface)] shrink-0 space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-[var(--studio-ink)] truncate">
              {spec.nameKo}
            </h2>
            <p className="text-[12.5px] text-[var(--studio-ink-muted)] truncate mt-0.5">
              {spec.description}
            </p>
          </div>
          <span className="text-[12.5px] font-mono tabular-nums font-semibold text-[var(--studio-accent)] shrink-0">
            {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </span>
        </div>

        {/* Minimal Formatting Buttons */}
        <div
          role="toolbar"
          aria-label="글자 서식 도구"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => wrapSelection('**')}
            title="선택한 글자 굵게"
            className="h-9 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:border-[var(--studio-accent)] text-[13px] font-bold text-[var(--studio-ink)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" strokeWidth={2.4} />
            <span>굵게</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => wrapSelection('*')}
            title="선택한 글자 기울임"
            className="h-9 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:border-[var(--studio-accent)] text-[13px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Italic className="w-3.5 h-3.5" strokeWidth={2} />
            <span>기울임</span>
          </button>

          <span className="h-5 w-px bg-[var(--studio-border-strong)] mx-0.5" aria-hidden="true" />

          {(
            [
              { id: 'left', label: '왼쪽', icon: <AlignLeft className="w-3.5 h-3.5" /> },
              { id: 'center', label: '가운데', icon: <AlignCenter className="w-3.5 h-3.5" /> },
              { id: 'right', label: '오른쪽', icon: <AlignRight className="w-3.5 h-3.5" /> },
            ] as const
          ).map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onUpdateSlide((prev) => ({ ...prev, align: a.id }))}
              title={`${a.label} 정렬`}
              aria-pressed={currentAlign === a.id}
              className={`w-9 h-9 rounded-[4px] border inline-flex items-center justify-center cursor-pointer transition-colors ${
                currentAlign === a.id
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                  : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
              }`}
            >
              {a.icon}
            </button>
          ))}

          <span className="h-5 w-px bg-[var(--studio-border-strong)] mx-0.5" aria-hidden="true" />

          <select
            aria-label="글자 크기"
            value={currentFontSize}
            onChange={(e) =>
              onUpdateSlide((prev) => ({
                ...prev,
                fontSize: e.target.value as SlideData['fontSize'],
              }))
            }
            className="h-9 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] text-[13px] font-semibold text-[var(--studio-ink)] cursor-pointer focus:outline-none focus:border-[var(--studio-accent)]"
          >
            {FONT_SIZE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                글자: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scrollable MS Access–Style Form Body */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-4 sm:px-5 py-5 space-y-5">
        {spec.fields.map((field) => renderField(field))}

        {/* Collapsible Speaker Notes */}
        <div className="pt-3 border-t border-[var(--studio-border)]">
          <button
            type="button"
            onClick={() => setNotesOpen((prev) => !prev)}
            className="w-full h-10 px-3 rounded-[5px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-[var(--studio-border-strong)] flex items-center justify-between text-[13.5px] font-semibold text-[var(--studio-ink-secondary)] cursor-pointer"
          >
            <span>발표자 메모 (발표할 때만 나에게 보임)</span>
            {notesOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {notesOpen && (
            <textarea
              value={slide.speakerNotes ?? ''}
              rows={3}
              placeholder="이 장을 발표할 때 읽을 메모를 자유롭게 적어 두세요."
              onChange={(e) =>
                onUpdateSlide((prev) => ({ ...prev, speakerNotes: e.target.value }))
              }
              className={`${inputBaseClass} mt-2 min-h-[84px] px-3.5 py-2.5 text-[14.5px] leading-relaxed resize-y`}
            />
          )}
        </div>
      </div>
    </section>
  );
};
