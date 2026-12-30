import React, { useState, useEffect } from 'react';
import { X, Palette, Type, Pipette, Blend, Sparkles, Minus, Plus } from 'lucide-react';
import {
  ThemeId,
  SlideData,
  SlideTheme,
  CuratedFontSetId,
  TransitionType,
} from '../../types';
import { CustomThemeData } from '../../utils/customThemes';
import { getComplementaryAccentsForTheme } from '../../utils/themePalettes';
import { SlideBackgroundPatch } from '../../utils/slideUtils';
import { BackgroundFilter, BACKGROUND_CATEGORY_TABS } from '../../utils/slideBackgrounds';
import { ThemeDrawer, ThemeFilter } from '../dock/ThemeDrawer';
import { TypographyDrawer, TypographyFilter } from '../dock/TypographyDrawer';
import { PaletteDrawer } from '../dock/PaletteDrawer';
import { BackgroundDrawer } from '../dock/BackgroundDrawer';
import { TransitionDrawer } from '../dock/TransitionDrawer';

type StyleTab = 'theme' | 'typography' | 'palette' | 'background' | 'transition' | 'scale';

export interface StyleSettingsPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  activeSlide?: SlideData;
  slidesCount: number;
  currentThemeId: ThemeId;
  currentTheme: SlideTheme;
  customThemes: CustomThemeData[];
  onChangeTheme: (themeId: ThemeId) => void;
  onOpenCustomThemeModal: (editing?: CustomThemeData | null) => void;
  onDeleteCustomTheme: (id: string) => void;
  currentFontSetId: CuratedFontSetId;
  onChangeFontSet: (fontSetId: CuratedFontSetId) => void;
  customAccentColor?: string;
  onChangeAccentColor: (hex: string) => void;
  onUpdateSlideBackground: (patch: SlideBackgroundPatch) => void;
  onApplyBackgroundToAllSlides: (patch: SlideBackgroundPatch) => void;
  onResetAllBackgrounds: () => void;
  transitionEffect: TransitionType;
  onChangeTransitionEffect: (effect: TransitionType) => void;
  transitionDuration: number;
  onChangeTransitionDuration: (duration: number) => void;
  slideFontScale: number;
  onChangeSlideFontScale: (scale: number) => void;
  uiFontScale: number;
  onChangeUiFontScale: (scale: number) => void;
}

const STYLE_TABS: Array<{ id: StyleTab; label: string; icon: React.ReactNode }> = [
  { id: 'theme', label: '테마', icon: <Palette className="w-4 h-4" strokeWidth={1.8} /> },
  { id: 'typography', label: '서체', icon: <Type className="w-4 h-4" strokeWidth={1.8} /> },
  { id: 'palette', label: '강조색', icon: <Pipette className="w-4 h-4" strokeWidth={1.8} /> },
  { id: 'background', label: '배경', icon: <Blend className="w-4 h-4" strokeWidth={1.8} /> },
  { id: 'transition', label: '전환 효과', icon: <Sparkles className="w-4 h-4" strokeWidth={1.8} /> },
  { id: 'scale', label: '글자 크기', icon: <Type className="w-4 h-4" strokeWidth={2.2} /> },
];

export const StyleSettingsPopover: React.FC<StyleSettingsPopoverProps> = ({
  isOpen,
  onClose,
  activeSlide,
  slidesCount,
  currentThemeId,
  currentTheme,
  customThemes,
  onChangeTheme,
  onOpenCustomThemeModal,
  onDeleteCustomTheme,
  currentFontSetId,
  onChangeFontSet,
  customAccentColor,
  onChangeAccentColor,
  onUpdateSlideBackground,
  onApplyBackgroundToAllSlides,
  onResetAllBackgrounds,
  transitionEffect,
  onChangeTransitionEffect,
  transitionDuration,
  onChangeTransitionDuration,
  slideFontScale,
  onChangeSlideFontScale,
  uiFontScale,
  onChangeUiFontScale,
}) => {
  const [activeTab, setActiveTab] = useState<StyleTab>('theme');
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [fontFilter, setFontFilter] = useState<TypographyFilter>('all');
  const [backgroundFilter, setBackgroundFilter] = useState<BackgroundFilter>('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const complementaryAccents = getComplementaryAccentsForTheme(currentThemeId);
  const activeAccentHex = customAccentColor || currentTheme.previewColors?.accent || '#DFD6C7';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[108px] px-4 bg-[var(--studio-backdrop)]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="슬라이드 스타일 및 배경 설정"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[780px] max-h-[76vh] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[6px] shadow-[0_24px_64px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto luxury-stealth-scroll">
            {STYLE_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-10 px-3.5 rounded-[4px] text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                      : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-current/6'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="스타일 설정 닫기"
            className="w-9 h-9 rounded-[4px] flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-current/8 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Sub-filters */}
        {activeTab === 'background' && (
          <div className="px-4 py-2 border-b border-[var(--studio-border)] flex items-center gap-1 overflow-x-auto shrink-0">
            {BACKGROUND_CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBackgroundFilter(tab.id)}
                className={`h-8 px-3 rounded-[4px] text-[12.5px] font-medium cursor-pointer whitespace-nowrap ${
                  backgroundFilter === tab.id
                    ? 'bg-current/10 text-[var(--studio-ink)]'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'theme' && (
          <div className="px-4 py-2 border-b border-[var(--studio-border)] flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'all', label: '전체' },
                { id: 'light', label: '밝은 테마' },
                { id: 'dark', label: '어두운 테마' },
                { id: 'custom', label: '내 테마' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setThemeFilter(tab.id)}
                className={`h-8 px-3 rounded-[4px] text-[12.5px] font-medium cursor-pointer whitespace-nowrap ${
                  themeFilter === tab.id
                    ? 'bg-current/10 text-[var(--studio-ink)]'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'typography' && (
          <div className="px-4 py-2 border-b border-[var(--studio-border)] flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'all', label: '전체' },
                { id: 'serif', label: '명조(세리프)' },
                { id: 'sans', label: '고딕(산세리프)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFontFilter(tab.id)}
                className={`h-8 px-3 rounded-[4px] text-[12.5px] font-medium cursor-pointer whitespace-nowrap ${
                  fontFilter === tab.id
                    ? 'bg-current/10 text-[var(--studio-ink)]'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
          {activeTab === 'theme' && (
            <ThemeDrawer
              currentThemeId={currentThemeId}
              customThemes={customThemes}
              onChangeTheme={onChangeTheme}
              onOpenCustomThemeModal={onOpenCustomThemeModal}
              onDeleteCustomTheme={onDeleteCustomTheme}
              filter={themeFilter}
            />
          )}

          {activeTab === 'typography' && (
            <TypographyDrawer
              currentFontSetId={currentFontSetId}
              onChangeFontSet={onChangeFontSet}
              filter={fontFilter}
              slideFontScale={slideFontScale}
              onChangeSlideFontScale={onChangeSlideFontScale}
            />
          )}

          {activeTab === 'palette' && (
            <PaletteDrawer
              complementaryAccents={complementaryAccents}
              activeAccentHex={activeAccentHex}
              onChangeAccentColor={onChangeAccentColor}
            />
          )}

          {activeTab === 'background' && (
            <BackgroundDrawer
              activeSlide={activeSlide}
              currentTheme={currentTheme}
              customAccentColor={customAccentColor}
              filter={backgroundFilter}
              slidesCount={slidesCount}
              onUpdateBackground={onUpdateSlideBackground}
              onApplyToAllSlides={onApplyBackgroundToAllSlides}
              onResetAllBackgrounds={onResetAllBackgrounds}
            />
          )}

          {activeTab === 'transition' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--studio-border)]">
                <span className="text-[14px] font-semibold">전환 속도</span>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.05"
                    value={transitionDuration}
                    onChange={(e) => onChangeTransitionDuration(parseFloat(e.target.value))}
                    className="w-40 accent-[var(--studio-accent)] cursor-pointer"
                  />
                  <span className="font-mono text-[13.5px] tabular-nums w-12 text-right">
                    {transitionDuration.toFixed(2)}초
                  </span>
                </div>
              </div>
              <TransitionDrawer
                transitionEffect={transitionEffect}
                onChangeTransitionEffect={onChangeTransitionEffect}
              />
            </div>
          )}

          {activeTab === 'scale' && (
            <div className="space-y-6 py-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold">슬라이드 전체 글자 크기</span>
                  <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--studio-accent)]">
                    {Math.round(slideFontScale * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeSlideFontScale(Math.max(0.75, slideFontScale - 0.05))}
                    className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    min="0.75"
                    max="1.5"
                    step="0.05"
                    value={slideFontScale}
                    onChange={(e) => onChangeSlideFontScale(parseFloat(e.target.value))}
                    className="flex-1 accent-[var(--studio-accent)] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => onChangeSlideFontScale(Math.min(1.5, slideFontScale + 0.05))}
                    className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSlideFontScale(1)}
                    className="h-10 px-3 rounded-[4px] border border-[var(--studio-border)] text-[13px] font-medium hover:bg-current/6 cursor-pointer whitespace-nowrap"
                  >
                    기본(100%)
                  </button>
                </div>
              </div>

              <div className="h-px bg-[var(--studio-border)]" />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold">작업 화면(버튼·입력칸) 글자 크기</span>
                  <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--studio-accent)]">
                    {Math.round(uiFontScale * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeUiFontScale(Math.max(0.9, uiFontScale - 0.1))}
                    className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    min="0.9"
                    max="1.45"
                    step="0.05"
                    value={uiFontScale}
                    onChange={(e) => onChangeUiFontScale(parseFloat(e.target.value))}
                    className="flex-1 accent-[var(--studio-accent)] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => onChangeUiFontScale(Math.min(1.45, uiFontScale + 0.1))}
                    className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeUiFontScale(1)}
                    className="h-10 px-3 rounded-[4px] border border-[var(--studio-border)] text-[13px] font-medium hover:bg-current/6 cursor-pointer whitespace-nowrap"
                  >
                    기본(100%)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
