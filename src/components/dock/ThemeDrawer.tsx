import React from 'react';
import { Palette, Plus, Trash2, Check } from 'lucide-react';
import { ThemeId } from '../../types';
import { SLIDE_THEMES } from '../../exporter';
import { CURATED_FONT_SETS } from '../../utils/typography';
import { CustomThemeData } from '../../utils/customThemes';
import { getRecommendedFontForTheme } from '../../utils/themeFontMatcher';
import { STUDIO_THEMES, STUDIO_THEME_ORDER, StudioThemeId } from '../../utils/studioTheme';
import { getAccessibleTextColor } from '../../utils/themePalettes';
import { HorizontalScrollShelf } from './dockUtils';

export interface ThemeDrawerProps {
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  onPreviewStudioTheme?: (themeId: StudioThemeId | null) => void;
  currentThemeId: ThemeId;
  customThemes: CustomThemeData[];
  onChangeTheme?: (themeId: ThemeId) => void;
  onOpenCustomThemeModal?: (editingTheme?: CustomThemeData | null) => void;
  onDeleteCustomTheme?: (id: string) => void;
}

export const ThemeDrawer: React.FC<ThemeDrawerProps> = ({
  studioThemeId = 'bw',
  onChangeStudioTheme,
  onPreviewStudioTheme,
  currentThemeId,
  customThemes,
  onChangeTheme,
  onOpenCustomThemeModal,
  onDeleteCustomTheme
}) => {
  return (
    <HorizontalScrollShelf
      className="pt-1 pb-1"
      onMouseLeave={() => onPreviewStudioTheme?.(null)}
    >
      {/* 0. Global 5 Studio Themes (Spring, Summer, Autumn, Winter, Black & White) */}
      {onChangeStudioTheme && (
        <>
          {STUDIO_THEME_ORDER.map((id) => {
            const st = STUDIO_THEMES[id];
            const isSelected = studioThemeId === id;
            return (
              <button
                key={`studio-theme-${id}`}
                type="button"
                onMouseEnter={() => onPreviewStudioTheme?.(id)}
                onFocus={() => onPreviewStudioTheme?.(id)}
                onMouseLeave={() => onPreviewStudioTheme?.(null)}
                onClick={() => {
                  onPreviewStudioTheme?.(null);
                  onChangeStudioTheme(id);
                }}
                className={`group relative h-full flex-1 min-w-[168px] rounded-[2px] overflow-hidden p-2.5 text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                  isSelected
                    ? 'bg-[var(--studio-accent-soft)] border-[var(--studio-accent)]'
                    : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
                }`}
                title={`${st.displayName} — ${st.subtitle}`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="text-[13px] tracking-[0.04em] uppercase text-[var(--studio-ink-muted)] font-semibold">
                    {st.labelEn}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={2} />}
                </div>

                {/* Live Swatch Editorial Card */}
                <div
                  className="w-full h-14 rounded-[2px] p-2 flex flex-col justify-between overflow-hidden relative select-none my-auto border border-black/10"
                  style={{ backgroundColor: st.swatches.bg, color: st.swatches.ink }}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-6 h-[2px]" style={{ backgroundColor: st.swatches.accent }} />
                    <div
                      className="w-8 h-2.5 rounded-[1px] border border-black/10"
                      style={{ backgroundColor: st.swatches.surface }}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[13px] font-semibold tracking-[-0.02em] leading-none" style={{ color: st.swatches.ink }}>
                      {st.displayName}
                    </div>
                    <div className="h-0.5 w-16 opacity-35" style={{ backgroundColor: st.swatches.ink }} />
                  </div>
                </div>

                <div className="text-[13px] font-medium text-[var(--studio-ink-secondary)] truncate mt-1">
                  {st.subtitle}
                </div>
              </button>
            );
          })}

          <div className="w-px self-stretch bg-[var(--studio-border)] my-1 shrink-0" aria-hidden="true" />
        </>
      )}

      {/* 1. Create Custom Theme */}
      <button
        type="button"
        onClick={() => onOpenCustomThemeModal?.()}
        className="group relative h-full flex-1 min-w-[164px] rounded-[2px] overflow-hidden bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] border border-dashed border-[var(--studio-border-strong)] hover:border-[var(--studio-accent)] p-3 text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)]"
        title="나만의 커스텀 테마 생성 및 저장"
      >
        <div className="flex items-center justify-between w-full">
          <span className="text-[13px] text-[var(--studio-accent)] tracking-[0.04em] font-semibold">
            스튜디오
          </span>
          <Plus className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0 transition-transform group-hover:rotate-90 duration-200" />
        </div>

        <div className="my-auto select-none py-1">
          <div className="text-[15px] font-semibold text-[var(--studio-ink)] tracking-tight leading-snug flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-[var(--studio-accent)]" />
            새 테마 만들기
          </div>
          <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] truncate mt-1">
            배경·카드·강조색 조합
          </div>
        </div>

        <div className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
          저장 및 바로 적용
        </div>
      </button>

      {/* 2. Saved Custom Themes */}
      {customThemes.map((cTheme) => {
        const isSelected = currentThemeId === cTheme.id;
        const accessibleTextHex = getAccessibleTextColor(cTheme.bgHex, cTheme.textHex);
        return (
          <div
            key={cTheme.id}
            className={`group relative h-full flex-1 min-w-[164px] rounded-[2px] overflow-hidden p-2.5 text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between border ${
              isSelected
                ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            onClick={() => onChangeTheme?.(cTheme.id)}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <span className="text-[13px] tracking-[0.03em] text-[var(--studio-accent)] font-semibold">
                사용자 테마
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenCustomThemeModal?.(cTheme);
                  }}
                  className="p-1 rounded-[2px] hover:bg-[var(--studio-surface)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors"
                  title="테마 색상 수정"
                >
                  <Palette className="w-3 h-3" />
                </button>
                {onDeleteCustomTheme && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteCustomTheme(cTheme.id);
                    }}
                    className="p-1 rounded-[2px] hover:bg-[var(--studio-surface)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors"
                    title="테마 삭제"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                  </button>
                )}
                {isSelected && <Check className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0 ml-0.5" />}
              </div>
            </div>

            <div className="text-[14px] font-semibold text-[var(--studio-ink)] truncate mb-1">
              {cTheme.name}
            </div>

            <div
              className="w-full h-14 rounded-[2px] p-1.5 flex flex-col justify-between overflow-hidden relative select-none my-auto border border-black/10"
              style={{ backgroundColor: cTheme.bgHex, color: accessibleTextHex }}
            >
              <div className="flex items-center justify-between">
                <div className="w-6 h-0.5" style={{ backgroundColor: cTheme.accentHex }} />
                <div className="w-10 h-0.5 opacity-30" style={{ backgroundColor: accessibleTextHex }} />
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-16" style={{ backgroundColor: accessibleTextHex, opacity: 0.85 }} />
                <div className="h-1 w-20" style={{ backgroundColor: accessibleTextHex, opacity: 0.4 }} />
              </div>
            </div>
          </div>
        );
      })}

      {/* 3. Curated Slide Presets (excluding studio-* which are featured first) */}
      {Object.values(SLIDE_THEMES)
        .filter((theme) => !theme.id.startsWith('studio-'))
        .map((theme) => {
          const isSelected = currentThemeId === theme.id;
          const cleanName = theme.name.split('(')[0].trim();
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
              className={`group relative h-full flex-1 min-w-[164px] rounded-[2px] overflow-hidden p-2.5 text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                isSelected
                  ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
              }`}
              title={`${theme.name} — 추천 서체: ${fontInfo?.name || recFont.fontSetId}`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span
                  className={`text-[14px] font-semibold truncate ${
                    isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
                  }`}
                >
                  {cleanName}
                </span>
                <div className="flex items-center gap-1 shrink-0">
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
                    className="p-1 rounded-[2px] hover:bg-[var(--studio-surface)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors"
                    title="이 테마를 기반으로 색상 & 서체 매칭 수정"
                  >
                    <Palette className="w-3 h-3" />
                  </button>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[var(--studio-accent)] ml-0.5" />}
                </div>
              </div>

              <div
                className="w-full h-14 rounded-[2px] p-1.5 flex flex-col justify-between overflow-hidden relative select-none my-auto border border-black/10"
                style={{ backgroundColor: p.bg, color: p.text }}
              >
                <div className="flex items-center justify-between">
                  <div className="w-6 h-0.5" style={{ backgroundColor: p.accent }} />
                  <div className="w-10 h-0.5 opacity-30" style={{ backgroundColor: p.text }} />
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 w-16" style={{ backgroundColor: p.text, opacity: 0.85 }} />
                  <div className="h-1 w-24" style={{ backgroundColor: p.text, opacity: 0.4 }} />
                </div>
              </div>

              <div className="flex items-center justify-between w-full mt-1 text-[13px] font-medium">
                <span
                  className="text-[var(--studio-ink-muted)] truncate flex items-center gap-1"
                  title={`추천 서체: ${fontInfo?.name}`}
                >
                  {fontInfo?.shortName.split('(')[0].trim() || '추천 서체'}
                </span>
                <div className="flex items-center shrink-0 ml-1">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] border border-black/15"
                    style={{ backgroundColor: p.accent }}
                    title={`테마 강조색: ${p.accent}`}
                  />
                </div>
              </div>
            </div>
          );
        })}
    </HorizontalScrollShelf>
  );
};
