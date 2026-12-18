import React, { useState } from 'react';
import {
  SlideCanvasElement,
  SlideCanvasElementFillStyle,
  SlideCanvasElementKind,
} from '../../types';
import {
  SHAPE_COLOR_SWATCHES,
  SHAPE_PRESET_CATALOG,
  ShapePresetCategory,
  createCanvasElementFromPreset,
} from '../../utils/canvasObjectUtils';

export type ShapeCategoryFilter = 'all' | ShapePresetCategory;

export interface ShapeDrawerProps {
  activeAccentHex: string;
  onInsertShape: (element: SlideCanvasElement) => void;
  filter?: ShapeCategoryFilter;
}

const FILL_STYLE_OPTIONS: Array<{ id: SlideCanvasElementFillStyle; label: string }> = [
  { id: 'tinted', label: '반투명' },
  { id: 'filled', label: '채움' },
  { id: 'outline', label: '윤곽선' },
];

function ShapeThumbnailSvg({
  kind,
  swatchColor,
  fillStyle,
}: {
  kind: SlideCanvasElementKind;
  swatchColor: string;
  fillStyle: SlideCanvasElementFillStyle;
}) {
  const fill =
    fillStyle === 'filled'
      ? swatchColor
      : fillStyle === 'tinted'
      ? `${swatchColor}24`
      : 'transparent';
  const stroke = swatchColor;
  const strokeOpacity = fillStyle === 'tinted' ? 0.78 : 1;

  switch (kind) {
    case 'rect':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <rect
            x="9"
            y="5"
            width="38"
            height="24"
            rx="1"
            fill={fill}
            stroke={stroke}
            strokeOpacity={strokeOpacity}
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'rounded-rect':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <rect
            x="9"
            y="5"
            width="38"
            height="24"
            rx="6"
            fill={fill}
            stroke={stroke}
            strokeOpacity={strokeOpacity}
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <circle
            cx="28"
            cy="17"
            r="12"
            fill={fill}
            stroke={stroke}
            strokeOpacity={strokeOpacity}
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <polygon
            points="28,4 45,17 28,30 11,17"
            fill={fill}
            stroke={stroke}
            strokeOpacity={strokeOpacity}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <polygon
            points="28,5 44,29 12,29"
            fill={fill}
            stroke={stroke}
            strokeOpacity={strokeOpacity}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'textbox':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <rect
            x="7"
            y="6"
            width="42"
            height="22"
            rx="2"
            stroke={stroke}
            strokeOpacity="0.65"
            strokeDasharray="3 2"
            strokeWidth="1.3"
          />
          <path
            d="M18 13h20M28 13v10"
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'callout':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <rect
            x="8"
            y="6"
            width="40"
            height="22"
            rx="2"
            fill={`${swatchColor}1c`}
            stroke={stroke}
            strokeOpacity="0.35"
            strokeWidth="1"
          />
          <rect x="8" y="6" width="3.5" height="22" rx="1" fill={stroke} />
          <line x1="16" y1="14" x2="41" y2="14" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="16" y1="20" x2="34" y2="20" stroke={stroke} strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'badge':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <rect
            x="10"
            y="10"
            width="36"
            height="14"
            rx="2.5"
            fill={fill}
            stroke={stroke}
            strokeOpacity={strokeOpacity}
            strokeWidth="1.4"
          />
          <line
            x1="17"
            y1="17"
            x2="39"
            y2="17"
            stroke={fillStyle === 'filled' ? '#ffffff' : stroke}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'divider':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <line x1="7" y1="17" x2="49" y2="17" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="28" cy="17" r="2.2" fill={stroke} />
        </svg>
      );
    case 'line':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <line x1="9" y1="24" x2="47" y2="10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="9" cy="24" r="2" fill={stroke} />
          <circle cx="47" cy="10" r="2" fill={stroke} />
        </svg>
      );
    case 'arrow':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <path
            d="M9 17h36M38 11l7 6-7 6"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'double-arrow':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <path
            d="M11 17h34M16 11l-6 6 6 6M40 11l6 6-6 6"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'elbow-arrow':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <path
            d="M10 10h18v14h16M39 19l6 5-6 5"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'dashed-arrow':
      return (
        <svg viewBox="0 0 56 34" className="w-14 h-8 shrink-0" fill="none">
          <path
            d="M9 17h34"
            stroke={stroke}
            strokeWidth="1.8"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
          <path
            d="M38 11l7 6-7 6"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      return null;
  }
}

export const ShapeDrawer: React.FC<ShapeDrawerProps> = ({
  activeAccentHex,
  onInsertShape,
  filter = 'all',
}: ShapeDrawerProps & { filter?: ShapeCategoryFilter }) => {
  const [selectedColor, setSelectedColor] = useState<string>('accent');
  const [selectedFillStyle, setSelectedFillStyle] = useState<SlideCanvasElementFillStyle>('tinted');

  const resolvePreviewHex = (token: string): string => {
    if (token === 'accent') return activeAccentHex || '#B81D24';
    if (token === 'ink') return 'currentColor';
    return token;
  };

  const swatchPreviewColor =
    selectedColor === 'accent'
      ? activeAccentHex || '#B81D24'
      : selectedColor === 'ink'
      ? '#6b7280'
      : selectedColor;

  const filteredPresets = SHAPE_PRESET_CATALOG.filter((item) =>
    filter === 'all' ? true : item.category === filter
  );

  return (
    <div className="flex flex-col gap-2.5 min-h-0">
      {/* Compact Style & Color Toolbar */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--studio-border)] shrink-0">
        {/* Fill Style Segmented Bar */}
        <div className="flex items-center gap-0.5 p-0.5 rounded-[3px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)]">
          {FILL_STYLE_OPTIONS.map((opt) => {
            const isSelected = selectedFillStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedFillStyle(opt.id)}
                className={`h-6 px-2 rounded-[2px] text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)] shadow-xs border border-[var(--studio-border-strong)]'
                    : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Color Swatches */}
        <div className="flex items-center gap-1.5">
          {SHAPE_COLOR_SWATCHES.map((sw) => {
            const isActive = selectedColor === sw.value;
            const cssBg = resolvePreviewHex(sw.value);
            return (
              <button
                key={sw.id}
                type="button"
                onClick={() => setSelectedColor(sw.value)}
                title={sw.label}
                aria-label={sw.label}
                aria-pressed={isActive}
                className={`w-5 h-5 rounded-[3px] flex items-center justify-center border transition-all cursor-pointer ${
                  isActive
                    ? 'border-[var(--studio-ink)] scale-105 ring-1 ring-[var(--studio-accent)]'
                    : 'border-[var(--studio-border-strong)] hover:scale-105 opacity-85 hover:opacity-100'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-[2px]"
                  style={{
                    backgroundColor: sw.value === 'ink' ? 'var(--studio-ink)' : cssBg,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* At-a-Glance Compact Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
        {filteredPresets.map((preset) => (
          <button
            key={preset.kind}
            type="button"
            onClick={() =>
              onInsertShape(
                createCanvasElementFromPreset(preset.kind, {
                  color: selectedColor,
                  fillStyle:
                    preset.kind === 'textbox' || preset.kind === 'divider'
                      ? 'outline'
                      : selectedFillStyle,
                })
              )
            }
            className="p-2 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/50 hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-center transition-transform group-hover:scale-[1.03]">
              <ShapeThumbnailSvg
                kind={preset.kind}
                swatchColor={swatchPreviewColor}
                fillStyle={
                  preset.kind === 'textbox' || preset.kind === 'divider'
                    ? 'outline'
                    : selectedFillStyle
                }
              />
            </div>
            <span className="text-[12px] font-medium text-[var(--studio-ink)] leading-tight whitespace-nowrap">
              {preset.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
