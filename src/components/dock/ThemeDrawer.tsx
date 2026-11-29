import React from 'react';
import { Palette, Plus, Trash2, Check } from 'lucide-react';
import { ThemeId } from '../../types';
import { SLIDE_THEMES } from '../../exporter';
import { CURATED_FONT_SETS } from '../../utils/typography';
import { CustomThemeData } from '../../utils/customThemes';
import { getRecommendedFontForTheme } from '../../utils/themeFontMatcher';
import {
  STUDIO_THEMES,
  STUDIO_THEME_ORDER,
  StudioThemeId,
  isLightHex
} from '../../utils/studioTheme';
import { getAccessibleTextColor } from '../../utils/themePalettes';

export type ThemeFilter = 'all' | 'light' | 'dark' | 'custom';

export interface ThemeDrawerProps {
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  onPreviewStudioTheme?: (themeId: StudioThemeId | null) => void;
  currentThemeId: ThemeId;
  customThemes: CustomThemeData[];
  onChangeTheme?: (themeId: ThemeId) => void;
  onOpenCustomThemeModal?: (editingTheme?: CustomThemeData | null) => void;
  onDeleteCustomTheme?: (id: string) => void;
  filter?: ThemeFilter;
}

const SHORT_THEME_LABELS: Record<string, string> = {
  'sejong-editorial': '세종 에디토리얼',
  'sumi-azure': '수미 아주르',
  'modern-contemporary': '컨템포러리',
};

function getConciseThemeLabel(id: string, rawName: string): string {
  if (SHORT_THEME_LABELS[id]) return SHORT_THEME_LABELS[id];
  return rawName.split('(')[0].trim();
}

export const ThemeDrawer: React.FC<ThemeDrawerProps> = ({
  studioThemeId = 'bw',
  onChangeStudioTheme,
  onPreviewStudioTheme,
  currentThemeId,
  customThemes,
  onChangeTheme,
  onOpenCustomThemeModal,
  onDeleteCustomTheme,
  filter = 'all',
}) => {
  const showStudioThemes = Boolean(onChangeStudioTheme) && (filter === 'all' || filter === 'light');
  const showCustomThemes = filter === 'all' || filter === 'custom';
  const presetThemes = Object.values(SLIDE_THEMES)
    .filter((theme) => !theme.id.startsWith('studio-'))
    .filter((theme) => {
      if (filter === 'custom') return false;
      if (filter === 'all') return true;
      const bgHex = theme.previewColors?.bg || '#0C0C0E';
      const isLight = isLightHex(bgHex);
      return filter === 'light' ? isLight : !isLight;
    });

  return (
    <div
      className="grid grid-cols-4 sm:grid-cols-5 gap-2 w-full"
      onMouseLeave={() => onPreviewStudioTheme?.(null)}
    >
      {/* Studio Themes */}
      {showStudioThemes &&
        STUDIO_THEME_ORDER.map((id) => {
          const st = STUDIO_THEMES[id];
          const isSelected = studioThemeId === id;
          const koLabel = id === 'bw' ? '모노크롬' : `스튜디오 ${st.labelKo}`;
          return (
            <button
              key={`studio-theme-${id}`}
              type="button"
              onMouseEnter={() => onPreviewStudioTheme?.(id)}
              onFocus={() => onPreviewStudioTheme?.(id)}
              onMouseLeave={() => onPreviewStudioTheme?.(null)}
              onClick={() => {
                onPreviewStudioTheme?.(null);
                onChangeStudioTheme?.(id);
              }}
              className={`group relative rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                isSelected
                  ? 'bg-current/8 border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
              }`}
              title={`${st.displayName} — ${st.subtitle}`}
            >
              <div
                className="w-full h-10 rounded-[3px] p-1.5 flex flex-col justify-between overflow-hidden relative select-none border border-black/10"
                style={{ backgroundColor: st.swatches.bg, color: st.swatches.ink }}
              >
                <div className="flex items-center justify-between">
                  <span className="w-4 h-[2px]" style={{ backgroundColor: st.swatches.accent }} />
                  {isSelected && (
                    <Check
                      className="w-3 h-3 shrink-0"
                      style={{ color: st.swatches.accent }}
                      strokeWidth={1.5}
                    />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="h-[3px] w-10" style={{ backgroundColor: st.swatches.ink, opacity: 0.8 }} />
                  <div className="h-[2px] w-14" style={{ backgroundColor: st.swatches.ink, opacity: 0.35 }} />
                </div>
              </div>

              <span
                className={`text-[12px] font-medium leading-tight whitespace-nowrap ${
                  isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
                }`}
              >
                {koLabel}
              </span>
            </button>
          );
        })}

      {/* Saved Custom Themes */}
      {showCustomThemes &&
        customThemes.map((cTheme) => {
          const isSelected = currentThemeId === cTheme.id;
          const accessibleTextHex = getAccessibleTextColor(cTheme.bgHex, cTheme.textHex);
          return (
            <div
              key={cTheme.id}
              onClick={() => onChangeTheme?.(cTheme.id)}
              className={`group relative rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border ${
                isSelected
                  ? 'bg-current/8 border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
              }`}
              title={cTheme.name}
            >
              <div
                className="w-full h-10 rounded-[3px] p-1.5 flex flex-col justify-between overflow-hidden relative select-none border border-black/10"
                style={{ backgroundColor: cTheme.bgHex, color: accessibleTextHex }}
              >
                <div className="flex items-center justify-between">
                  <span className="w-4 h-[2px]" style={{ backgroundColor: cTheme.accentHex }} />
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCustomThemeModal?.(cTheme);
                      }}
                      className="p-0.5 rounded-[3px] bg-black/25 text-white hover:bg-black/45 cursor-pointer"
                      title="테마 색상 수정"
                    >
                      <Palette className="w-2.5 h-2.5" strokeWidth={1.5} />
                    </button>
                    {onDeleteCustomTheme && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomTheme(cTheme.id);
                        }}
                        className="p-0.5 rounded-[3px] bg-black/25 text-white hover:bg-black/45 cursor-pointer"
                        title="테마 삭제"
                      >
                        <Trash2 className="w-2.5 h-2.5" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="h-[3px] w-10" style={{ backgroundColor: accessibleTextHex, opacity: 0.85 }} />
                  <div className="h-[2px] w-14" style={{ backgroundColor: accessibleTextHex, opacity: 0.4 }} />
                </div>
              </div>

              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[12px] font-medium leading-tight ${
                    isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
                  }`}
                >
                  {cTheme.name}
                </span>
                {isSelected && <Check className="w-3 h-3 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />}
              </div>
            </div>
          );
        })}

      {/* Curated Slide Presets */}
      {presetThemes.map((theme) => {
        const isSelected = currentThemeId === theme.id;
        const cleanName = getConciseThemeLabel(theme.id, theme.name);
        const p = theme.previewColors || {
          bg: '#0C0C0E',
          card: '#151518',
          text: '#F2EFE9',
          accent: '#DFD6C7'
        };
        const recFont = getRecommendedFontForTheme(theme.id);
        const fontInfo = CURATED_FONT_SETS[recFont.fontSetId];

        return (
          <div
            key={theme.id}
            onClick={() => onChangeTheme?.(theme.id)}
            className={`group relative rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isSelected
                ? 'bg-current/8 border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
            }`}
            title={`${cleanName} — 추천 서체: ${fontInfo?.shortName || recFont.fontSetId}`}
          >
            <div
              className="w-full h-10 rounded-[3px] p-1.5 flex flex-col justify-between overflow-hidden relative select-none border border-black/10"
              style={{ backgroundColor: p.bg, color: p.text }}
            >
              <div className="flex items-center justify-between">
                <span className="w-4 h-[2px]" style={{ backgroundColor: p.accent }} />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCustomThemeModal?.({
                        id: `custom-from-${theme.id}`,
                        name: `${cleanName} 커스텀`,
                        bgHex: p.bg,
                        cardHex: p.card,
                        textHex: p.text,
                        accentHex: p.accent,
                        recommendedFontSetId: recFont.fontSetId,
                        createdAt: Date.now()
                      });
                    }}
                    className="p-0.5 rounded-[3px] bg-black/25 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="이 테마를 기반으로 커스텀 테마 만들기"
                  >
                    <Palette className="w-2.5 h-2.5" strokeWidth={1.5} />
                  </button>
                  {isSelected && (
                    <Check
                      className="w-3 h-3 shrink-0"
                      style={{ color: p.accent }}
                      strokeWidth={1.5}
                    />
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <div className="h-[3px] w-10" style={{ backgroundColor: p.text, opacity: 0.85 }} />
                <div className="h-[2px] w-14" style={{ backgroundColor: p.text, opacity: 0.4 }} />
              </div>
            </div>

            <span
              className={`text-[12px] font-medium leading-tight whitespace-nowrap ${
                isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
              }`}
            >
              {cleanName}
            </span>
          </div>
        );
      })}

      {/* Create Custom Theme Card */}
      {showCustomThemes && (
        <button
          type="button"
          onClick={() => onOpenCustomThemeModal?.()}
          className="group relative rounded-[3px] bg-[var(--studio-surface-alt)] hover:bg-current/6 border border-dashed border-[var(--studio-border-strong)] hover:border-[var(--studio-accent)] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)]"
          title="나만의 커스텀 테마 생성 및 저장"
        >
          <div className="w-full h-10 rounded-[3px] bg-[var(--studio-bg)] border border-[var(--studio-border)] flex items-center justify-center">
            <Plus className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.5} />
          </div>
          <span className="text-[12px] font-medium leading-tight text-[var(--studio-ink)] whitespace-nowrap">
            새 테마 만들기
          </span>
        </button>
      )}
    </div>
  );
};
