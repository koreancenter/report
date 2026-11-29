import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, LineChart, Plus, Table2, Trash2, Check, Grid3X3, Eye, Code2, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { SlideData } from '../../types';
import { compareAlphanumericValues, TableSortDirection } from '../../utils/slideUtils';

export interface ChartInputRow {
  label: string;
  value: string;
}

export interface DataDrawerProps {
  activeSlide?: SlideData;
  isTableSortable?: boolean;
  onToggleTableSortable?: (sortable: boolean) => void;
  onSortTable?: (colIdx: number, direction?: TableSortDirection) => void;
  tableSortState?: { colIdx: number; direction: TableSortDirection } | null;
  onInsertTable: (tableMarkdown: string) => void;
  onInsertChart: (chartType: 'bar' | 'line', rows: ChartInputRow[]) => void;
}

type DataTab = 'table' | 'chart';
type PreviewMode = 'visual' | 'markdown';

const MAX_ROWS = 6;
const MAX_COLS = 5;

const TABLE_PRESETS = [
  { rows: 2, cols: 3, label: '2×3' },
  { rows: 3, cols: 3, label: '3×3' },
  { rows: 3, cols: 4, label: '3×4' },
  { rows: 4, cols: 4, label: '4×4' },
];

const DEFAULT_HEADERS = ['구분', '2025년', '2026년', '비고', '달성률'];
const DEFAULT_ROWS: string[][] = [
  ['협력 지역', '12개국', '15개국', '신규 개척', '125%'],
  ['현지 사역자', '38명', '52명', '장기 파송', '137%'],
  ['훈련 센터', '4개소', '6개소', '거점 확대', '150%'],
  ['후원 교회', '24개처', '31개처', '공동 협력', '129%'],
  ['차세대 캠프', '180명', '240명', '청년 리더', '133%'],
  ['의료 봉사', '6회', '9회', '순회 진료', '150%'],
];

const DEFAULT_CHART_ROWS: ChartInputRow[] = [
  { label: '1분기', value: '65' },
  { label: '2분기', value: '82' },
  { label: '3분기', value: '94' },
  { label: '4분기', value: '120' },
];

export const DataDrawer: React.FC<DataDrawerProps> = ({
  activeSlide,
  isTableSortable,
  onToggleTableSortable,
  onSortTable,
  tableSortState,
  onInsertTable,
  onInsertChart,
}) => {
  const [activeTab, setActiveTab] = useState<DataTab>('table');

  // Table Builder State
  const [rowCount, setRowCount] = useState<number>(2);
  const [colCount, setColCount] = useState<number>(3);
  const [headers, setHeaders] = useState<string[]>(() => DEFAULT_HEADERS.slice(0, 3));
  const [cells, setCells] = useState<string[][]>(() =>
    DEFAULT_ROWS.slice(0, 2).map((r) => r.slice(0, 3))
  );
  const [isGridPickerOpen, setIsGridPickerOpen] = useState(false);
  const [gridPickerPos, setGridPickerPos] = useState<{ top: number; left: number } | null>(null);
  const [hoverDim, setHoverDim] = useState<{ rows: number; cols: number } | null>(null);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('visual');
  const [localSortable, setLocalSortable] = useState<boolean>(false);
  const [previewSort, setPreviewSort] = useState<{ colIdx: number; direction: TableSortDirection } | null>(null);
  const gridPickerRef = useRef<HTMLDivElement>(null);
  const gridPopoverRef = useRef<HTMLDivElement>(null);

  const sortableEnabled = isTableSortable ?? localSortable;
  const effectiveSortState = previewSort ?? tableSortState ?? null;

  // Chart Builder State
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const [chartRows, setChartRows] = useState<ChartInputRow[]>(DEFAULT_CHART_ROWS);

  useEffect(() => {
    if (!isGridPickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        gridPickerRef.current &&
        !gridPickerRef.current.contains(target) &&
        (!gridPopoverRef.current || !gridPopoverRef.current.contains(target))
      ) {
        setIsGridPickerOpen(false);
        setHoverDim(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsGridPickerOpen(false);
        setHoverDim(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isGridPickerOpen]);

  const resizeTable = (nextRows: number, nextCols: number) => {
    const clampedRows = Math.min(MAX_ROWS, Math.max(1, nextRows));
    const clampedCols = Math.min(MAX_COLS, Math.max(2, nextCols));
    setRowCount(clampedRows);
    setColCount(clampedCols);

    setHeaders((prev) =>
      Array.from({ length: clampedCols }, (_, c) =>
        prev[c] !== undefined ? prev[c] : DEFAULT_HEADERS[c] || `열 ${c + 1}`
      )
    );

    setCells((prev) =>
      Array.from({ length: clampedRows }, (_, r) =>
        Array.from({ length: clampedCols }, (_, c) =>
          prev[r]?.[c] !== undefined ? prev[r][c] : DEFAULT_ROWS[r]?.[c] || `항목 ${r + 1}-${c + 1}`
        )
      )
    );
  };

  const handleHeaderChange = (colIdx: number, val: string) => {
    setHeaders((prev) => prev.map((h, i) => (i === colIdx ? val : h)));
  };

  const handleCellChange = (rowIdx: number, colIdx: number, val: string) => {
    setCells((prev) =>
      prev.map((row, r) => (r === rowIdx ? row.map((cell, c) => (c === colIdx ? val : cell)) : row))
    );
  };

  const sanitizeCellText = (text: string, fallback: string) =>
    (text.trim() || fallback).replace(/\|/g, '/').replace(/\r?\n/g, ' ');

  const sanitizedHeaders = headers
    .slice(0, colCount)
    .map((h, idx) => sanitizeCellText(h, `열 ${idx + 1}`));

  const sanitizedRows = cells.slice(0, rowCount).map((row) =>
    Array.from({ length: colCount }, (_, c) => sanitizeCellText(row[c] ?? '', '-'))
  );

  const buildMarkdownTable = (): string => {
    const separatorCells = sanitizedHeaders.map(() => '---');
    const bodyLines = sanitizedRows.map((lineCells) => `| ${lineCells.join(' | ')} |`);

    return [
      `| ${sanitizedHeaders.join(' | ')} |`,
      `| ${separatorCells.join(' | ')} |`,
      ...bodyLines,
    ].join('\n');
  };

  const markdownPreview = buildMarkdownTable();

  const handleToggleSortable = () => {
    const next = !sortableEnabled;
    setLocalSortable(next);
    onToggleTableSortable?.(next);
  };

  const handleHeaderSortClick = (colIdx: number) => {
    if (!sortableEnabled) return;
    const nextDirection: TableSortDirection =
      effectiveSortState && effectiveSortState.colIdx === colIdx && effectiveSortState.direction === 'asc'
        ? 'desc'
        : 'asc';

    setCells((prev) => {
      const visible = prev.slice(0, rowCount).map((row, idx) => ({ row, idx }));
      visible.sort((a, b) => {
        const cmp = compareAlphanumericValues(
          a.row[colIdx] ?? '',
          b.row[colIdx] ?? '',
          nextDirection
        );
        return cmp !== 0 ? cmp : a.idx - b.idx;
      });
      return [...visible.map((v) => v.row), ...prev.slice(rowCount)];
    });
    setPreviewSort({ colIdx, direction: nextDirection });

    if (activeSlide?.table && colIdx < activeSlide.table.headers.length) {
      onSortTable?.(colIdx, nextDirection);
    }
  };

  const handleInsertTableClick = () => {
    onInsertTable(markdownPreview);
  };

  const handleChartRowChange = (idx: number, field: 'label' | 'value', val: string) => {
    setChartRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const handleAddChartRow = () => {
    if (chartRows.length >= 6) return;
    setChartRows((prev) => [...prev, { label: `항목 ${prev.length + 1}`, value: '50' }]);
  };

  const handleRemoveChartRow = (idx: number) => {
    if (chartRows.length <= 2) return;
    setChartRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const validChartRows = chartRows.filter(
    (r) => r.label.trim().length > 0 && /[+-]?\d/.test(r.value)
  );
  const canInsertChart = validChartRows.length >= 2;

  const handleInsertChartClick = () => {
    if (!canInsertChart) return;
    onInsertChart(chartType, validChartRows);
  };

  const activeGridRows = hoverDim?.rows ?? rowCount;
  const activeGridCols = hoverDim?.cols ?? colCount;

  return (
    <div className="flex flex-col flex-1 min-h-0 pt-1.5 gap-2">
      {/* Top Toolbar: Single Flat Row (No Box-in-Box Clutter) */}
      <div className="flex items-center justify-between gap-2 flex-nowrap overflow-x-auto luxury-stealth-scroll shrink-0">
        {/* Flat Tab Switcher */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('table')}
            className={`h-8 px-2.5 rounded-[3px] text-[13px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'table'
                ? 'bg-current/8 opacity-100 text-[var(--studio-ink)]'
                : 'opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]'
            }`}
          >
            <Table2 className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.5} />
            <span>표 삽입</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chart')}
            className={`h-8 px-2.5 rounded-[3px] text-[13px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'chart'
                ? 'bg-current/8 opacity-100 text-[var(--studio-ink)]'
                : 'opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.5} />
            <span>차트 삽입</span>
          </button>
        </div>

        {/* Contextual Controls */}
        {activeTab === 'table' ? (
          <div className="flex items-center gap-1 flex-nowrap ml-auto shrink-0">
            {/* Quick Dimension Presets */}
            <div className="hidden lg:flex items-center gap-0.5 shrink-0">
              {TABLE_PRESETS.map((preset) => {
                const isActive = rowCount === preset.rows && colCount === preset.cols;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => resizeTable(preset.rows, preset.cols)}
                    className={`h-8 px-2 rounded-[3px] font-mono text-[12px] tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-current/8 text-[var(--studio-accent)] opacity-100 font-medium'
                        : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <span className="hidden lg:inline-block h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

            {/* Interactive Visual Row/Col Grid-Selector */}
            <div ref={gridPickerRef} className="relative shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  const next = !isGridPickerOpen;
                  if (next) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setGridPickerPos({
                      top: rect.bottom + 6,
                      left: Math.max(16, Math.min(rect.right - 160, window.innerWidth - 176)),
                    });
                  }
                  setIsGridPickerOpen(next);
                  setHoverDim(null);
                }}
                className={`h-8 px-2 rounded-[3px] text-[12px] font-mono tabular-nums flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isGridPickerOpen
                    ? 'bg-current/8 text-[var(--studio-accent)] opacity-100 font-medium'
                    : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                }`}
                title="마우스로 행·열 크기를 직관적으로 선택합니다"
              >
                <Grid3X3 className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.5} />
                <span>{rowCount}×{colCount} 그리드</span>
              </button>

              {isGridPickerOpen &&
                gridPickerPos &&
                typeof document !== 'undefined' &&
                createPortal(
                  <div
                    ref={gridPopoverRef}
                    style={{
                      position: 'fixed',
                      top: `${gridPickerPos.top}px`,
                      left: `${gridPickerPos.left}px`,
                      zIndex: 9999,
                    }}
                    className="p-2.5 rounded-[3px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] shadow-[0_12px_28px_rgba(0,0,0,0.22)]"
                    onMouseLeave={() => setHoverDim(null)}
                  >
                    <div className="flex items-center justify-between gap-4 mb-2 text-[11px] font-mono tabular-nums">
                      <span className="opacity-55">크기 선택</span>
                      <span className="font-semibold text-[var(--studio-accent)]">
                        {activeGridRows}행 × {activeGridCols}열
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {Array.from({ length: MAX_ROWS }, (_, rIdx) =>
                        Array.from({ length: MAX_COLS }, (_, cIdx) => {
                          const r = rIdx + 1;
                          const c = cIdx + 1;
                          const targetCols = Math.max(2, c);
                          const isHighlighted = r <= activeGridRows && c <= activeGridCols;
                          return (
                            <button
                              key={`${r}-${c}`}
                              type="button"
                              onMouseEnter={() => setHoverDim({ rows: r, cols: targetCols })}
                              onFocus={() => setHoverDim({ rows: r, cols: targetCols })}
                              onClick={() => {
                                resizeTable(r, targetCols);
                                setIsGridPickerOpen(false);
                                setHoverDim(null);
                              }}
                              className={`w-5 h-4 rounded-[3px] border transition-colors cursor-pointer ${
                                isHighlighted
                                  ? 'bg-[var(--studio-accent)]/25 border-[var(--studio-accent)]'
                                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]'
                              }`}
                              aria-label={`${r}행 ${targetCols}열 표 선택`}
                            />
                          );
                        })
                      )}
                    </div>
                  </div>,
                  document.body
                )}
            </div>

            <span className="h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

            {/* Flat Row/Col Stepper (No Outer Box) */}
            <div className="flex items-center gap-0.5 text-[12px] font-mono tabular-nums shrink-0">
              <span className="text-[11px] font-mono opacity-55 mr-0.5">행</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount - 1, colCount)}
                disabled={rowCount <= 1}
                className="w-6 h-8 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 cursor-pointer"
                aria-label="행 줄이기"
              >
                -
              </button>
              <span className="font-medium text-[var(--studio-ink)] w-3.5 text-center">{rowCount}</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount + 1, colCount)}
                disabled={rowCount >= MAX_ROWS}
                className="w-6 h-8 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 cursor-pointer"
                aria-label="행 늘리기"
              >
                +
              </button>

              <span className="text-[11px] font-mono opacity-55 ml-1.5 mr-0.5">열</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount, colCount - 1)}
                disabled={colCount <= 2}
                className="w-6 h-8 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 cursor-pointer"
                aria-label="열 줄이기"
              >
                -
              </button>
              <span className="font-medium text-[var(--studio-ink)] w-3.5 text-center">{colCount}</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount, colCount + 1)}
                disabled={colCount >= MAX_COLS}
                className="w-6 h-8 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 cursor-pointer"
                aria-label="열 늘리기"
              >
                +
              </button>
            </div>

            <span className="h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

            {/* Flat Sortable Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={sortableEnabled}
              onClick={handleToggleSortable}
              className={`h-8 px-2 rounded-[3px] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sortableEnabled
                  ? 'bg-current/8 text-[var(--studio-accent)] opacity-100'
                  : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
              }`}
              title="표 열 헤더 클릭 시 알파벳·숫자순 정렬을 활성화합니다 (Sortable)"
            >
              <ArrowUpDown className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Sortable</span>
              <span
                className={`text-[11px] font-mono px-1 rounded-[3px] ${
                  sortableEnabled
                    ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] opacity-100'
                    : 'opacity-55'
                }`}
              >
                {sortableEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <span className="h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

            {/* Primary Insert CTA */}
            <button
              type="button"
              onClick={handleInsertTableClick}
              className="h-8 px-3 rounded-[3px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] text-[12px] font-medium flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>슬라이드에 표 삽입</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 flex-nowrap ml-auto shrink-0">
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`h-8 px-2 rounded-[3px] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  chartType === 'bar'
                    ? 'bg-current/8 text-[var(--studio-accent)] opacity-100'
                    : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>막대</span>
              </button>
              <button
                type="button"
                onClick={() => setChartType('line')}
                className={`h-8 px-2 rounded-[3px] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  chartType === 'line'
                    ? 'bg-current/8 text-[var(--studio-accent)] opacity-100'
                    : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                }`}
              >
                <LineChart className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>선형</span>
              </button>
            </div>

            <span className="h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={handleAddChartRow}
              disabled={chartRows.length >= 6}
              className="h-8 px-2.5 rounded-[3px] text-[12px] font-medium text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6 disabled:opacity-30 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>항목 추가</span>
            </button>

            <span className="h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={handleInsertChartClick}
              disabled={!canInsertChart}
              className="h-8 px-3 rounded-[3px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] text-[12px] font-medium flex items-center gap-1.5 hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>슬라이드에 차트 삽입</span>
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Editor & Live Preview Surface */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'table' ? (
          <div className="h-full grid grid-cols-1 md:grid-cols-[1.45fr_1fr] gap-2.5 min-h-0">
            {/* Left: Editable Cell Grid */}
            <div className="h-full min-h-0 overflow-auto custom-scrollbar bg-[var(--studio-bg)] border border-[var(--studio-border)] rounded-[3px] p-2.5">
              <div className="w-full overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--studio-border-strong)]">
                      {headers.slice(0, colCount).map((header, cIdx) => (
                        <th key={cIdx} className="pb-1.5 pr-2 last:pr-0 min-w-[92px]">
                          <input
                            type="text"
                            value={header}
                            onChange={(e) => handleHeaderChange(cIdx, e.target.value)}
                            placeholder={`헤더 ${cIdx + 1}`}
                            className="w-full px-2 py-1 rounded-[3px] bg-[var(--studio-surface)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[12px] font-medium text-[var(--studio-accent)] placeholder:text-[var(--studio-ink-muted)]"
                          />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cells.slice(0, rowCount).map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-[var(--studio-border)]/60 last:border-b-0">
                        {Array.from({ length: colCount }, (_, cIdx) => (
                          <td key={cIdx} className="pt-1.5 pb-1 pr-2 last:pr-0">
                            <input
                              type="text"
                              value={row[cIdx] ?? ''}
                              onChange={(e) => handleCellChange(rIdx, cIdx, e.target.value)}
                              placeholder="내용 입력"
                              className="w-full px-2 py-1 rounded-[3px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[12px] text-[var(--studio-ink)] tabular-nums placeholder:text-[var(--studio-ink-muted)]"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Live Editorial Preview & Clean Markdown Output */}
            <div className="h-full min-h-0 flex flex-col bg-[var(--studio-bg)] border border-[var(--studio-border)] rounded-[3px] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] shrink-0">
                <span className="text-[11px] font-mono opacity-55">
                  표 미리보기 · {rowCount}×{colCount}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('visual')}
                    className={`h-6 px-2 rounded-[3px] text-[12px] flex items-center gap-1 cursor-pointer transition-colors ${
                      previewMode === 'visual'
                        ? 'bg-current/8 text-[var(--studio-accent)] opacity-100 font-medium'
                        : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>미리보기</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('markdown')}
                    className={`h-6 px-2 rounded-[3px] text-[12px] flex items-center gap-1 cursor-pointer transition-colors ${
                      previewMode === 'markdown'
                        ? 'bg-current/8 text-[var(--studio-accent)] opacity-100 font-medium'
                        : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>마크다운</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-auto custom-scrollbar px-3 pt-3 pb-2.5">
                {previewMode === 'visual' ? (
                  <table className="w-full border-collapse text-left tabular-nums text-[12px]">
                    <thead>
                      <tr className="border-b border-[var(--studio-border-strong)]">
                        {sanitizedHeaders.map((h, idx) => {
                          const isColSorted = sortableEnabled && effectiveSortState?.colIdx === idx;
                          return (
                            <th
                              key={idx}
                              className="pb-2 pt-0.5 px-2 first:pl-0 last:pr-0 font-semibold text-[11px] font-mono tracking-[0.04em] text-[var(--studio-accent)] whitespace-nowrap align-middle"
                            >
                              {sortableEnabled ? (
                                <button
                                  type="button"
                                  onClick={() => handleHeaderSortClick(idx)}
                                  className="inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 hover:bg-current/6 transition-colors cursor-pointer text-left"
                                  title={`${h} 열 기준 정렬 (${isColSorted && effectiveSortState?.direction === 'asc' ? '내림차순' : '오름차순'})`}
                                >
                                  <span>{h}</span>
                                  {isColSorted ? (
                                    effectiveSortState?.direction === 'asc' ? (
                                      <ArrowUp className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                                    ) : (
                                      <ArrowDown className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                                    )
                                  ) : (
                                    <ArrowUpDown className="w-3.5 h-3.5 opacity-55 shrink-0" strokeWidth={1.5} />
                                  )}
                                </button>
                              ) : (
                                h
                              )}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {sanitizedRows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-[var(--studio-border)]/70">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-1.5 px-2 first:pl-0 last:pr-0 ${
                                cIdx === 0 ? 'font-medium text-[var(--studio-ink)]' : 'text-[var(--studio-ink-secondary)]'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <pre className="font-mono text-[11px] leading-[1.6] text-[var(--studio-ink-secondary)] whitespace-pre overflow-x-auto select-text">
                    {markdownPreview}
                  </pre>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full overflow-y-auto custom-scrollbar bg-[var(--studio-bg)] border border-[var(--studio-border)] rounded-[3px] p-2.5">
            <div className="space-y-1.5 max-w-3xl">
              <div className="grid grid-cols-[28px_1fr_1fr_32px] gap-2 px-1 text-[11px] font-mono opacity-55">
                <span>#</span>
                <span>항목 라벨</span>
                <span>수치 (예: 85, 120명, 64%)</span>
                <span />
              </div>
              {chartRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[28px_1fr_1fr_32px] gap-2 items-center"
                >
                  <span className="font-mono text-[11px] opacity-55 tabular-nums text-center">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) => handleChartRowChange(idx, 'label', e.target.value)}
                    placeholder="항목명"
                    className="w-full px-2.5 py-1 rounded-[3px] bg-[var(--studio-surface)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[12px] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]"
                  />
                  <input
                    type="text"
                    value={row.value}
                    onChange={(e) => handleChartRowChange(idx, 'value', e.target.value)}
                    placeholder="숫자 입력"
                    className="w-full px-2.5 py-1 rounded-[3px] bg-[var(--studio-surface)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[12px] font-mono tabular-nums text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveChartRow(idx)}
                    disabled={chartRows.length <= 2}
                    className="w-7 h-7 rounded-[3px] flex items-center justify-center text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 cursor-pointer"
                    title="행 삭제"
                    aria-label="차트 항목 삭제"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
