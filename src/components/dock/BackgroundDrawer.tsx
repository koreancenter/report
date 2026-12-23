import React from 'react';
import { Check, ShieldCheck, ShieldOff, Layers, RotateCcw } from 'lucide-react';
import { SlideData, SlideTheme } from '../../types';
import {
  SLIDE_BACKGROUND_PRESETS,
  BackgroundFilter,
  DEFAULT_BG_OPACITY,
  MIN_BG_OPACITY,
  MAX_BG_OPACITY,
  resolveSlideBackgroundLayers,
} from '../../utils/slideBackgrounds';
import { SlideBackgroundPatch } from '../../utils/slideUtils';

export interface BackgroundDrawerProps {
  activeSlide?: SlideData;
  currentTheme: SlideTheme;
  customAccentColor?: string;
  filter: BackgroundFilter;
  slidesCount: number;
  onUpdateBackground: (patch: SlideBackgroundPatch) => void;
  onApplyToAllSlides: (patch: SlideBackgroundPatch) => void;
  onResetAllBackgrounds: () => void;
}

export const BackgroundDrawer: React.FC<BackgroundDrawerProps> = ({
  activeSlide,
  currentTheme,
  customAccentColor,
  filter,
  slidesCount,
  onUpdateBackground,
  onApplyToAllSlides,
  onResetAllBackgrounds,
}) => {
  const bgHex = currentTheme.previewColors?.bg || '#FFFFFF';
  const textHex = currentTheme.previewColors?.text || '#111111';
  const accentHex = customAccentColor || currentTheme.previewColors?.accent || currentTheme.accentHex || '#B81D24';

  const activeGradientId = activeSlide?.background;
  const activePatternId = activeSlide?.backgroundPattern;
  const activeOpacity =
    typeof activeSlide?.backgroundOpacity === 'number'
      ? Math.max(MIN_BG_OPACITY, Math.min(MAX_BG_OPACITY, Math.round(activeSlide.backgroundOpacity)))
      : DEFAULT_BG_OPACITY;
  const legibilityGuard = activeSlide?.backgroundLegibilityGuard !== false;
  const hasAnyBg = Boolean(activeGradientId || activePatternId);

  const visiblePresets = SLIDE_BACKGROUND_PRESETS.filter((preset) =>
    filter === 'all' ? true : preset.category === filter
  );

  const isGradientFilter = filter === 'adaptive' || filter === 'gradient';
  const isPatternFilter = filter === 'pattern' || filter === 'texture';

  const handleSelectPreset = (presetId: string, slot: 'background' | 'pattern') => {
    if (slot === 'background') {
      const nextVal = activeGradientId === presetId ? null : presetId;
      onUpdateBackground({ background: nextVal });
    } else {
      const nextVal = activePatternId === presetId ? null : presetId;
      onUpdateBackground({ backgroundPattern: nextVal });
    }
  };

  const handleClearCurrentSlot = () => {
    if (isGradientFilter) {
      onUpdateBackground({ background: null });
    } else if (isPatternFilter) {
      onUpdateBackground({ backgroundPattern: null });
    } else {
      onUpdateBackground({
        background: null,
        backgroundPattern: null,
        backgroundOpacity: null,
        backgroundLegibilityGuard: null,
      });
    }
  };

  const clearIsSelected = isGradientFilter
    ? !activeGradientId
    : isPatternFilter
    ? !activePatternId
    : !hasAnyBg;

  const clearLabel = isGradientFilter
    ? '그라데이션 없음'
    : isPatternFilter
    ? '패턴·질감 없음'
    : '기본 단색';

  return (
    <div className="flex flex-col gap-2.5 w-full min-h-0">
      {/* 16:9 Live Preview Preset Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 w-full max-h-[248px] overflow-y-auto custom-scrollbar pr-1">
        {/* Clean Solid / Slot Clear Card */}
        <button
          type="button"
          onClick={handleClearCurrentSlot}
          className={`group rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border ${
            clearIsSelected
              ? 'bg-current/8 border-[var(--studio-accent)]'
              : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
          }`}
          title={clearLabel}
        >
          <div
            className="relative w-full aspect-video rounded-[2px] overflow-hidden border border-black/10 flex flex-col justify-between p-1.5"
            style={{ backgroundColor: bgHex, color: textHex }}
          >
            <div className="h-[2px] w-4" style={{ backgroundColor: accentHex, opacity: 0.7 }} />
            <div className="space-y-1">
              <div className="h-[2.5px] w-9 rounded-full" style={{ backgroundColor: textHex, opacity: 0.75 }} />
              <div className="h-[2px] w-12 rounded-full" style={{ backgroundColor: textHex, opacity: 0.35 }} />
            </div>
          </div>
          <div className="flex items-center justify-between gap-1 min-w-0">
            <span
              className={`text-[12px] font-medium leading-tight truncate ${
                clearIsSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
              }`}
            >
              {clearLabel}
            </span>
            {clearIsSelected && (
              <Check className="w-3 h-3 text-[var(--studio-accent)] shrink-0" strokeWidth={2} />
            )}
          </div>
        </button>

        {/* Curated Background Preset Cards */}
        {visiblePresets.map((preset) => {
          const isSelected =
            preset.slot === 'background'
              ? activeGradientId === preset.id
              : activePatternId === preset.id;

          // Preview shows this preset layered cleanly with the other active slot if present
          const previewLayers = resolveSlideBackgroundLayers({
            background: preset.slot === 'background' ? preset.id : activeGradientId,
            backgroundPattern: preset.slot === 'pattern' ? preset.id : activePatternId,
            backgroundOpacity: Math.max(55, activeOpacity),
            backgroundLegibilityGuard: legibilityGuard,
            bgHex,
            accentHex,
            textHex,
          });

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id, preset.slot)}
              className={`group rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border ${
                isSelected
                  ? 'bg-current/8 border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
              }`}
              title={`${preset.label} · ${preset.description}`}
            >
              <div
                className="relative w-full aspect-video rounded-[2px] overflow-hidden border border-black/10 flex flex-col justify-between p-1.5"
                style={{ backgroundColor: bgHex, color: textHex }}
              >
                {previewLayers.gradientStyle && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={previewLayers.gradientStyle}
                  />
                )}
                {previewLayers.patternStyle && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={previewLayers.patternStyle}
                  />
                )}
                {previewLayers.scrimStyle && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={previewLayers.scrimStyle}
                  />
                )}
                <div className="relative z-10 h-[2px] w-4" style={{ backgroundColor: accentHex }} />
                <div className="relative z-10 space-y-1">
                  <div className="h-[2.5px] w-10 rounded-full" style={{ backgroundColor: textHex, opacity: 0.85 }} />
                  <div className="h-[2px] w-13 rounded-full" style={{ backgroundColor: textHex, opacity: 0.42 }} />
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 min-w-0">
                <span
                  className={`text-[12px] font-medium leading-tight truncate ${
                    isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
                  }`}
                >
                  {preset.label}
                </span>
                {isSelected && (
                  <Check className="w-3 h-3 text-[var(--studio-accent)] shrink-0" strokeWidth={2} />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Controls Strip: Opacity Slider + Auto Legibility Guard + Apply All / Reset All */}
      <div className="pt-2.5 border-t border-[var(--studio-border)] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[12px]">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <label className="flex items-center gap-2 text-[var(--studio-ink-secondary)] whitespace-nowrap shrink-0">
            <span className="font-medium">강도</span>
            <input
              type="range"
              min={MIN_BG_OPACITY}
              max={MAX_BG_OPACITY}
              step={5}
              value={activeOpacity}
              disabled={!hasAnyBg}
              onChange={(e) =>
                onUpdateBackground({ backgroundOpacity: Number(e.target.value) })
              }
              className="w-24 sm:w-28 accent-[var(--studio-accent)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              aria-label="배경 강도 조절"
            />
            <span className="font-mono tabular-nums text-[var(--studio-ink)] w-9 text-right">
              {activeOpacity}%
            </span>
          </label>

          <button
            type="button"
            onClick={() =>
              onUpdateBackground({
                backgroundLegibilityGuard: !legibilityGuard,
              })
            }
            disabled={!hasAnyBg}
            className={`h-7 px-2.5 rounded-[3px] border text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
              legibilityGuard && hasAnyBg
                ? 'border-[var(--studio-accent)] bg-current/6 text-[var(--studio-ink)]'
                : 'border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
            }`}
            title="테마 명도에 맞춘 반투명 보호막으로 텍스트 가독성 자동 유지"
          >
            {legibilityGuard ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
            ) : (
              <ShieldOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
            )}
            <span>가독성 보호</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onResetAllBackgrounds}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--studio-border)] bg-transparent hover:bg-current/6 text-[12px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            title="모든 슬라이드의 배경 스타일을 기본 단색으로 초기화"
          >
            <RotateCcw className="w-3 h-3 shrink-0" strokeWidth={1.6} />
            <span>전체 초기화</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onApplyToAllSlides({
                background: activeGradientId ?? null,
                backgroundPattern: activePatternId ?? null,
                backgroundOpacity: hasAnyBg ? activeOpacity : null,
                backgroundLegibilityGuard: hasAnyBg ? legibilityGuard : null,
              })
            }
            className="h-7 px-3 rounded-[3px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[12px] font-semibold flex items-center gap-1 transition-opacity cursor-pointer whitespace-nowrap"
            title={`현재 슬라이드의 배경 설정을 전체 ${slidesCount}장에 일괄 적용`}
          >
            <Layers className="w-3 h-3 shrink-0" strokeWidth={1.7} />
            <span>전체 적용</span>
          </button>
        </div>
      </div>
    </div>
  );
};
