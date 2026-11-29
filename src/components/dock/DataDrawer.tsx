import React, { useState } from 'react';
import { BarChart3, LineChart, Plus, Table2, Trash2, Check } from 'lucide-react';

export interface ChartInputRow {
  label: string;
  value: string;
}

export interface DataDrawerProps {
  onInsertTable: (tableMarkdown: string) => void;
  onInsertChart: (chartType: 'bar' | 'line', rows: ChartInputRow[]) => void;
}

type DataTab = 'table' | 'chart';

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

  // Chart Builder State
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const [chartRows, setChartRows] = useState<ChartInputRow[]>(DEFAULT_CHART_ROWS);

  const resizeTable = (nextRows: number, nextCols: number) => {
    const clampedRows = Math.min(6, Math.max(1, nextRows));
    const clampedCols = Math.min(5, Math.max(2, nextCols));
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

  const buildMarkdownTable = (): string => {
    const sanitize = (text: string, fallback: string) =>
      (text.trim() || fallback).replace(/\|/g, '/').replace(/\r?\n/g, ' ');

    const headerCells = headers.slice(0, colCount).map((h, idx) => sanitize(h, `열 ${idx + 1}`));
    const separatorCells = headerCells.map(() => '---');
    const bodyLines = cells.slice(0, rowCount).map((row) => {
      const lineCells = Array.from({ length: colCount }, (_, c) => sanitize(row[c] ?? '', '-'));
      return `| ${lineCells.join(' | ')} |`;
    });

    return [
      `| ${headerCells.join(' | ')} |`,
      `| ${separatorCells.join(' | ')} |`,
      ...bodyLines,
    ].join('\n');
  };

  const handleInsertTableClick = () => {
    onInsertTable(buildMarkdownTable());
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

  return (
    <div className="flex flex-col flex-1 min-h-0 pt-1.5 gap-2">
      {/* Top Toolbar: Tabs + Contextual Controls + Primary Insert CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Segmented Editorial Tabs */}
        <div className="flex items-center border border-[var(--studio-border)] rounded-[2px] bg-[var(--studio-surface-alt)] p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('table')}
            className={`px-2.5 py-1 rounded-[2px] text-[13px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'table'
                ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)] font-semibold'
                : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border border-transparent'
            }`}
          >
            <Table2 className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.5} />
            <span>표 삽입</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chart')}
            className={`px-2.5 py-1 rounded-[2px] text-[13px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'chart'
                ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)] font-semibold'
                : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border border-transparent'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.5} />
            <span>차트 삽입</span>
          </button>
        </div>

        {/* Contextual Controls */}
        {activeTab === 'table' ? (
          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <div className="hidden sm:flex items-center gap-1">
              {TABLE_PRESETS.map((preset) => {
                const isActive = rowCount === preset.rows && colCount === preset.cols;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => resizeTable(preset.rows, preset.cols)}
                    className={`px-2 py-1 rounded-[2px] font-mono text-[12px] tabular-nums transition-colors cursor-pointer border ${
                      isActive
                        ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-accent)] border-[var(--studio-accent)] font-semibold'
                        : 'bg-[var(--studio-surface-alt)] text-[var(--studio-ink-secondary)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[12px] text-[var(--studio-ink-secondary)] font-mono tabular-nums">
              <span>행</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount - 1, colCount)}
                disabled={rowCount <= 1}
                className="w-5 h-5 flex items-center justify-center hover:text-[var(--studio-ink)] disabled:opacity-30 cursor-pointer"
                aria-label="행 줄이기"
              >
                -
              </button>
              <span className="font-semibold text-[var(--studio-ink)] w-3 text-center">{rowCount}</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount + 1, colCount)}
                disabled={rowCount >= 6}
                className="w-5 h-5 flex items-center justify-center hover:text-[var(--studio-ink)] disabled:opacity-30 cursor-pointer"
                aria-label="행 늘리기"
              >
                +
              </button>
              <span className="text-[var(--studio-border-strong)] mx-0.5">|</span>
              <span>열</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount, colCount - 1)}
                disabled={colCount <= 2}
                className="w-5 h-5 flex items-center justify-center hover:text-[var(--studio-ink)] disabled:opacity-30 cursor-pointer"
                aria-label="열 줄이기"
              >
                -
              </button>
              <span className="font-semibold text-[var(--studio-ink)] w-3 text-center">{colCount}</span>
              <button
                type="button"
                onClick={() => resizeTable(rowCount, colCount + 1)}
                disabled={colCount >= 5}
                className="w-5 h-5 flex items-center justify-center hover:text-[var(--studio-ink)] disabled:opacity-30 cursor-pointer"
                aria-label="열 늘리기"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleInsertTableClick}
              className="px-3 py-1 rounded-[2px] bg-[var(--studio-accent)] text-white text-[13px] font-semibold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2} />
              <span>슬라이드에 표 삽입</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <div className="flex items-center border border-[var(--studio-border)] rounded-[2px] bg-[var(--studio-surface-alt)] p-0.5">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`px-2 py-0.5 rounded-[2px] text-[12.5px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                  chartType === 'bar'
                    ? 'bg-[var(--studio-surface)] text-[var(--studio-accent)] font-semibold border border-[var(--studio-border-strong)]'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border border-transparent'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>막대</span>
              </button>
              <button
                type="button"
                onClick={() => setChartType('line')}
                className={`px-2 py-0.5 rounded-[2px] text-[12.5px] font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                  chartType === 'line'
                    ? 'bg-[var(--studio-surface)] text-[var(--studio-accent)] font-semibold border border-[var(--studio-border-strong)]'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border border-transparent'
                }`}
              >
                <LineChart className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>선형</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddChartRow}
              disabled={chartRows.length >= 6}
              className="px-2.5 py-1 rounded-[2px] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-[12.5px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] disabled:opacity-35 flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" strokeWidth={1.8} />
              <span>항목 추가</span>
            </button>

            <button
              type="button"
              onClick={handleInsertChartClick}
              disabled={!canInsertChart}
              className="px-3 py-1 rounded-[2px] bg-[var(--studio-accent)] text-white text-[13px] font-semibold flex items-center gap-1.5 hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2} />
              <span>슬라이드에 차트 삽입</span>
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Editor Surface */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar bg-[var(--studio-bg)] border border-[var(--studio-border)] rounded-[2px] p-2.5">
        {activeTab === 'table' ? (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--studio-border-strong)]">
                  {headers.slice(0, colCount).map((header, cIdx) => (
                    <th key={cIdx} className="pb-1.5 pr-2 last:pr-0 min-w-[100px]">
                      <input
                        type="text"
                        value={header}
                        onChange={(e) => handleHeaderChange(cIdx, e.target.value)}
                        placeholder={`헤더 ${cIdx + 1}`}
                        className="w-full px-2 py-1 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[13px] font-semibold text-[var(--studio-accent)] placeholder:text-[var(--studio-ink-muted)]"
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
                          className="w-full px-2 py-1 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[13px] text-[var(--studio-ink)] tabular-nums placeholder:text-[var(--studio-ink-muted)]"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-1.5 max-w-3xl">
            <div className="grid grid-cols-[28px_1fr_1fr_32px] gap-2 px-1 text-[11.5px] font-medium text-[var(--studio-ink-muted)]">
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
                <span className="font-mono text-[12px] text-[var(--studio-ink-muted)] tabular-nums text-center">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => handleChartRowChange(idx, 'label', e.target.value)}
                  placeholder="항목명"
                  className="w-full px-2.5 py-1 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[13px] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => handleChartRowChange(idx, 'value', e.target.value)}
                  placeholder="숫자 입력"
                  className="w-full px-2.5 py-1 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] focus:border-[var(--studio-accent)] focus:outline-none text-[13px] font-mono tabular-nums text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveChartRow(idx)}
                  disabled={chartRows.length <= 2}
                  className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-25 cursor-pointer"
                  title="행 삭제"
                  aria-label="차트 항목 삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
