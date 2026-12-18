import React, { useState, useEffect } from 'react';
import { Check, Pipette } from 'lucide-react';
import { ComplementaryAccent, parseHexRgb } from '../../utils/themePalettes';
import { isLightHex } from '../../utils/studioTheme';

export interface PaletteDrawerProps {
  complementaryAccents: ComplementaryAccent[];
  activeAccentHex: string;
  onChangeAccentColor?: (hex: string) => void;
}

function toNormalizedHex6(hex: string, fallback = '#111111'): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return fallback;
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

export const PaletteDrawer: React.FC<PaletteDrawerProps> = ({
  complementaryAccents,
  activeAccentHex,
  onChangeAccentColor
}) => {
  const normalizedActiveHex = toNormalizedHex6(activeAccentHex);
  const [hexDraft, setHexDraft] = useState(normalizedActiveHex);

  useEffect(() => {
    setHexDraft(normalizedActiveHex);
  }, [normalizedActiveHex]);

  const handleDraftChange = (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    const withHash = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    if (!/^#[0-9A-F]{0,6}$/.test(withHash)) return;
    setHexDraft(withHash);
    if (/^#[0-9A-F]{6}$/.test(withHash)) {
      onChangeAccentColor?.(withHash);
    }
  };

  const handleDraftBlur = () => {
    if (parseHexRgb(hexDraft)) {
      const normalized = toNormalizedHex6(hexDraft);
      setHexDraft(normalized);
      if (normalized !== normalizedActiveHex) {
        onChangeAccentColor?.(normalized);
      }
    } else {
      setHexDraft(normalizedActiveHex);
    }
  };

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 w-full">
      {complementaryAccents.map((accent) => {
        const isSelected = normalizedActiveHex.toLowerCase() === accent.hex.toLowerCase();
        const checkColor = isLightHex(accent.hex) ? '#111114' : '#FAF9F5';

        return (
          <button
            key={accent.id}
            type="button"
            onClick={() => onChangeAccentColor?.(accent.hex)}
            className={`p-2.5 rounded-[3px] text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-2 group relative border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isSelected
                ? 'bg-current/8 border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
            }`}
            title={`${accent.name} (${accent.hex})`}
          >
            <div className="flex items-center justify-between w-full">
              <span
                className="w-5 h-5 rounded-[3px] flex items-center justify-center shrink-0 border border-black/15"
                style={{ backgroundColor: accent.hex }}
              >
                {isSelected && <Check className="w-3 h-3" style={{ color: checkColor }} strokeWidth={1.5} />}
              </span>
              <span className="font-mono text-[11px] opacity-55 uppercase">
                {accent.hex}
              </span>
            </div>

            <span
              className={`text-[12px] font-medium leading-tight ${
                isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
              }`}
            >
              {accent.name}
            </span>
          </button>
        );
      })}

      {/* Custom Color Picker Card */}
      <div className="p-2.5 rounded-[3px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-[var(--studio-ink)]">
            직접 조색
          </span>
          <Pipette className="w-3.5 h-3.5 text-[var(--studio-ink)] opacity-60" strokeWidth={1.5} />
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative w-7 h-7 rounded-[3px] border border-[var(--studio-border-strong)] overflow-hidden shrink-0 cursor-pointer">
            <input
              type="color"
              value={normalizedActiveHex}
              onChange={(e) => onChangeAccentColor?.(e.target.value.toUpperCase())}
              className="absolute -top-3 -left-3 w-14 h-14 cursor-pointer opacity-0"
              title="자유 색상 선택기"
            />
            <div
              className="w-full h-full pointer-events-none"
              style={{ backgroundColor: normalizedActiveHex }}
            />
          </div>
          <input
            type="text"
            value={hexDraft}
            onChange={(e) => handleDraftChange(e.target.value)}
            onBlur={handleDraftBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            className="w-full min-w-0 h-7 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[3px] px-1.5 text-[11px] font-mono text-[var(--studio-ink)] text-center tracking-wider focus:outline-none focus:border-[var(--studio-accent)]"
            placeholder="#HEX"
            maxLength={7}
          />
        </div>
      </div>
    </div>
  );
};
