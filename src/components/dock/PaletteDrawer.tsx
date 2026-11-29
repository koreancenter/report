import React from 'react';
import { Check, Pipette } from 'lucide-react';
import { ComplementaryAccent } from '../../utils/themePalettes';
import { isLightHex } from '../../utils/studioTheme';

export interface PaletteDrawerProps {
  complementaryAccents: ComplementaryAccent[];
  activeAccentHex: string;
  onChangeAccentColor?: (hex: string) => void;
}

export const PaletteDrawer: React.FC<PaletteDrawerProps> = ({
  complementaryAccents,
  activeAccentHex,
  onChangeAccentColor
}) => {
  return (
    <div className="flex flex-col gap-2 pt-1 flex-1 min-h-0">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 flex-1 min-h-0 items-stretch">
        {complementaryAccents.map((accent) => {
          const isSelected = activeAccentHex.toLowerCase() === accent.hex.toLowerCase();
          const checkColor = isLightHex(accent.hex) ? '#111114' : '#FAF9F5';

          return (
            <button
              key={accent.id}
              type="button"
              onClick={() => onChangeAccentColor?.(accent.hex)}
              className={`p-3 rounded-[2px] text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between group relative border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                isSelected
                  ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
              }`}
              title={`${accent.name} (${accent.hex})`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-5 h-5 rounded-[2px] flex items-center justify-center shrink-0 border border-black/15"
                    style={{ backgroundColor: accent.hex }}
                  >
                    {isSelected && <Check className="w-3 h-3" style={{ color: checkColor }} />}
                  </span>
                  <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] tracking-[0.02em] truncate">
                    {accent.harmonyType}
                  </span>
                </div>
              </div>

              <div className="my-auto py-1">
                <div className="text-[14px] font-semibold tracking-tight truncate text-[var(--studio-ink)]">
                  {accent.name}
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between font-mono text-[13px] font-medium text-[var(--studio-ink-muted)]">
                <span className="uppercase">{accent.hex}</span>
              </div>
            </button>
          );
        })}

        {/* Custom Color Picker Card */}
        <div className="p-3 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[13px] tracking-[0.02em] text-[var(--studio-ink-secondary)] font-semibold">
              직접 조색
            </span>
            <Pipette className="w-3.5 h-3.5 text-[var(--studio-ink-muted)]" />
          </div>

          <div className="flex items-center gap-2 my-auto">
            <div className="relative w-8 h-8 rounded-[2px] border border-[var(--studio-border-strong)] overflow-hidden shrink-0 cursor-pointer">
              <input
                type="color"
                value={activeAccentHex}
                onChange={(e) => onChangeAccentColor?.(e.target.value)}
                className="absolute -top-3 -left-3 w-14 h-14 cursor-pointer opacity-0"
                title="자유 색상 선택기"
              />
              <div
                className="w-full h-full pointer-events-none"
                style={{ backgroundColor: activeAccentHex }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <input
                type="text"
                value={activeAccentHex.toUpperCase()}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                    if (val.length === 7) onChangeAccentColor?.(val);
                  }
                }}
                className="w-full bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] px-1.5 py-1 text-[13px] font-medium font-mono text-[var(--studio-ink)] text-center tracking-wider focus:outline-none focus:border-[var(--studio-accent)]"
                placeholder="#HEX"
                maxLength={7}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChangeAccentColor?.('')}
            className="w-full py-1 rounded-[2px] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-center transition-colors cursor-pointer"
          >
            기본값 복원
          </button>
        </div>
      </div>
    </div>
  );
};
