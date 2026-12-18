import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Sparkles,
  Check,
  Trash2,
  Palette,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { CustomThemeData, THEME_STARTER_PRESETS, ThemeStarterPreset } from '../utils/customThemes';
import { SLIDE_THEMES } from '../exporter';
import { CuratedFontSetId } from '../types';
import { CURATED_FONT_SETS, getCuratedFontSet } from '../utils/typography';
import { getRecommendedFontForTheme } from '../utils/themeFontMatcher';
import { getAccessibleTextColor, parseHexRgb, resolveAccessibleTextColor } from '../utils/themePalettes';

export interface CustomThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTheme: (
    data: {
      name: string;
      bgHex: string;
      cardHex: string;
      textHex: string;
      accentHex: string;
      recommendedFontSetId?: CuratedFontSetId;
    },
    existingId?: string,
    applyFontSet?: boolean
  ) => void;
  onDeleteTheme?: (id: string) => void;
  editingTheme?: CustomThemeData | null;
  currentFontSetId?: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
}

export const CustomThemeModal: React.FC<CustomThemeModalProps> = ({
  isOpen,
  onClose,
  onSaveTheme,
  onDeleteTheme,
  editingTheme,
  currentFontSetId = 'editorial-minimal',
  onChangeFontSet,
}) => {
  const [name, setName] = useState('');
  const [bgHex, setBgHex] = useState('#0C0C0E');
  const [cardHex, setCardHex] = useState('#151518');
  const [textHex, setTextHex] = useState('#F2EFE9');
  const [accentHex, setAccentHex] = useState('#DFD6C7');

  const [selectedFontSetId, setSelectedFontSetId] = useState<CuratedFontSetId>(currentFontSetId);
  const [autoSwitchFont, setAutoSwitchFont] = useState<boolean>(true);
  const [presetCategory, setPresetCategory] = useState<'starter' | 'curated'>('starter');
  const [showAllFonts, setShowAllFonts] = useState<boolean>(false);
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);

  const fontRecommendation = useMemo(() => {
    return getRecommendedFontForTheme(editingTheme?.id, {
      bgHex,
      cardHex,
      textHex,
      accentHex,
    });
  }, [editingTheme?.id, bgHex, cardHex, textHex, accentHex]);

  useEffect(() => {
    setConfirmingDelete(false);
    if (editingTheme) {
      setName(editingTheme.name);
      setBgHex(editingTheme.bgHex);
      setCardHex(editingTheme.cardHex);
      setTextHex(editingTheme.textHex);
      setAccentHex(editingTheme.accentHex);
      if (editingTheme.recommendedFontSetId) {
        setSelectedFontSetId(editingTheme.recommendedFontSetId);
      } else {
        const rec = getRecommendedFontForTheme(editingTheme.id, {
          bgHex: editingTheme.bgHex,
          cardHex: editingTheme.cardHex,
          textHex: editingTheme.textHex,
          accentHex: editingTheme.accentHex,
        });
        setSelectedFontSetId(rec.fontSetId);
      }
    } else {
      setName('');
      setBgHex('#0C0C0E');
      setCardHex('#151518');
      setTextHex('#F2EFE9');
      setAccentHex('#DFD6C7');
      const rec = getRecommendedFontForTheme(undefined, {
        bgHex: '#0C0C0E',
        cardHex: '#151518',
        textHex: '#F2EFE9',
        accentHex: '#DFD6C7',
      });
      setSelectedFontSetId(rec.fontSetId);
    }
  }, [editingTheme, isOpen]);

  const currentFontSet = useMemo(() => {
    return getCuratedFontSet(selectedFontSetId);
  }, [selectedFontSetId]);

  const recFontSet = useMemo(() => {
    return getCuratedFontSet(fontRecommendation.fontSetId);
  }, [fontRecommendation.fontSetId]);

  const contrastEvaluation = useMemo(
    () => resolveAccessibleTextColor(bgHex, textHex),
    [bgHex, textHex]
  );

  const isEditingSavedTheme = Boolean(
    editingTheme?.id && !editingTheme.id.startsWith('custom-from-')
  );

  if (!isOpen) return null;

  const toColorInputHex = (hex: string, fallback = '#000000'): string => {
    const rgb = parseHexRgb(hex);
    if (!rgb) return fallback;
    const toHex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
  };

  const handleApplyStarterPreset = (preset: ThemeStarterPreset) => {
    setName(preset.name);
    setBgHex(preset.bgHex);
    setCardHex(preset.cardHex);
    setTextHex(preset.textHex);
    setAccentHex(preset.accentHex);
    if (preset.recommendedFontSetId) {
      setSelectedFontSetId(preset.recommendedFontSetId);
    }
  };

  const handleApplyCuratedTheme = (themeId: string) => {
    const theme = SLIDE_THEMES[themeId as keyof typeof SLIDE_THEMES];
    if (!theme) return;
    const cleanName = theme.name.split('(')[0].trim();
    setName(`${cleanName} 커스텀`);
    if (theme.previewColors) {
      setBgHex(theme.previewColors.bg);
      setCardHex(theme.previewColors.card);
      setTextHex(theme.previewColors.text);
      setAccentHex(theme.previewColors.accent);
    }
    const rec = getRecommendedFontForTheme(themeId);
    setSelectedFontSetId(rec.fontSetId);
  };

  const isHexLight = (hex: string): boolean => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55;
  };

  const handleBgHexChange = (nextBgHex: string) => {
    setBgHex(nextBgHex);
    if (parseHexRgb(nextBgHex)) {
      const adjustedText = getAccessibleTextColor(nextBgHex, textHex);
      if (adjustedText !== textHex) {
        setTextHex(adjustedText);
      }
    }
  };

  const handleInvertLightDark = () => {
    const currentlyLight = isHexLight(bgHex);
    const nextBg = currentlyLight ? '#0C0C0E' : '#F4F3EE';
    const nextCard = currentlyLight ? '#151518' : '#FFFFFF';
    const nextText = getAccessibleTextColor(nextBg, currentlyLight ? '#F2EFE9' : '#111111');
    setBgHex(nextBg);
    setCardHex(nextCard);
    setTextHex(nextText);

    const nextRec = getRecommendedFontForTheme(undefined, {
      bgHex: nextBg,
      cardHex: nextCard,
      textHex: nextText,
      accentHex,
    });
    if (autoSwitchFont) {
      setSelectedFontSetId(nextRec.fontSetId);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalName = name.trim() || (editingTheme ? editingTheme.name : '나만의 에디토리얼 테마');
    const accessibleTextHex = getAccessibleTextColor(bgHex, textHex);
    onSaveTheme(
      {
        name: finalName,
        bgHex,
        cardHex,
        textHex: accessibleTextHex,
        accentHex,
        recommendedFontSetId: selectedFontSetId,
      },
      isEditingSavedTheme ? editingTheme?.id : undefined,
      autoSwitchFont
    );
    if (!autoSwitchFont && onChangeFontSet) {
      // Keep parent font unchanged unless autoSwitchFont is enabled
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[var(--studio-backdrop)] font-sans select-none"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden flex flex-col max-h-[92vh] text-[var(--studio-ink)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-theme-modal-title"
      >
        {/* 1. Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
          <div className="flex items-start gap-3">
            <Palette className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
            <div>
              <h3
                id="custom-theme-modal-title"
                className="font-sans text-[18px] sm:text-[19px] font-bold text-[var(--studio-ink)] tracking-[-0.02em]"
              >
                {isEditingSavedTheme ? '커스텀 테마 수정 및 서체 매칭' : '새 커스텀 테마 만들기'}
              </h3>
              <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1">
                테마 색상 분위기에 어울리는 서체 세트를 자동으로 추천하고 함께 전환합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1.5 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
            title="닫기"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-7 space-y-7 custom-scrollbar">
          {/* Section A: Theme Name & Invert */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                테마 이름
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 2026 선교보고 모노크롬, 에디토리얼 라이트"
                maxLength={40}
                className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
              />
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={handleInvertLightDark}
                className="w-full h-[44px] px-3.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink)] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                title="라이트 / 다크 배경 반전 및 어울리는 서체 재분석"
              >
                <RefreshCw className="w-4 h-4 text-[var(--studio-accent)]" />
                <span>라이트 / 다크 반전</span>
              </button>
            </div>
          </section>

          {/* Section B: Theme Selection Presets */}
          <section className="pt-6 border-t border-[var(--studio-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-border)]">
              <span className="text-[14px] font-bold text-[var(--studio-ink)] pb-2.5">
                테마 프리셋 불러오기
              </span>
              <div className="flex items-center gap-5 text-[14px]">
                <button
                  type="button"
                  onClick={() => setPresetCategory('starter')}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    presetCategory === 'starter'
                      ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                      : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                  }`}
                >
                  디자이너 팔레트 ({THEME_STARTER_PRESETS.length}종)
                </button>
                <button
                  type="button"
                  onClick={() => setPresetCategory('curated')}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    presetCategory === 'curated'
                      ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                      : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                  }`}
                >
                  큐레이티드 테마 ({Object.keys(SLIDE_THEMES).length}종)
                </button>
              </div>
            </div>

            {presetCategory === 'starter' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {THEME_STARTER_PRESETS.map((preset, idx) => {
                  const fontMatch = CURATED_FONT_SETS[preset.recommendedFontSetId];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyStarterPreset(preset)}
                      className="p-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)]/60 text-left transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center justify-between w-full gap-2">
                        <span className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                          {preset.name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <span className="w-3 h-3 rounded-[1px] border border-[var(--studio-border-strong)]" style={{ backgroundColor: preset.bgHex }} />
                          <span className="w-3 h-3 rounded-[1px] border border-[var(--studio-border-strong)]" style={{ backgroundColor: preset.cardHex }} />
                          <span className="w-3 h-3 rounded-[1px] border border-[var(--studio-border-strong)]" style={{ backgroundColor: preset.accentHex }} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[13px] font-medium text-[var(--studio-ink-muted)]">
                        <span className="truncate">{preset.desc}</span>
                        <span className="text-[var(--studio-accent)] shrink-0 ml-1.5 font-mono text-[13px] font-semibold">
                          {fontMatch?.badge || 'FONT'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
                {Object.values(SLIDE_THEMES).map((theme) => {
                  const cleanName = theme.name.split('(')[0].trim();
                  const p = theme.previewColors || { bg: '#18181B', card: '#27272A', text: '#FAFAFA', accent: '#E4E4E7' };
                  const rec = getRecommendedFontForTheme(theme.id);
                  const fontInfo = CURATED_FONT_SETS[rec.fontSetId];

                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => handleApplyCuratedTheme(theme.id)}
                      className="p-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)]/60 text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5"
                    >
                      <div className="flex items-center justify-between w-full gap-2">
                        <span className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                          {cleanName}
                        </span>
                        <span
                          className="w-3 h-3 rounded-[1px] shrink-0 border border-[var(--studio-border-strong)]"
                          style={{ backgroundColor: p.accent }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[13px] font-medium text-[var(--studio-ink-muted)] font-mono">
                        <span className="text-[var(--studio-accent)] font-semibold">{fontInfo?.badge || 'SANS'}</span>
                        <span>{theme.categoryBadge || 'PRESET'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section C: 4 Color Palette Editor */}
          <section className="pt-6 border-t border-[var(--studio-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[14px] font-bold text-[var(--studio-ink)]">
                상세 색상 구성
              </span>
              <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                {contrastEvaluation.contrastRatio > 0 ? (
                  contrastEvaluation.adjusted ? (
                    <span className="text-[var(--studio-accent)] font-semibold">
                      WCAG 대비 보정 적용 ({contrastEvaluation.textHex} · {contrastEvaluation.contrastRatio.toFixed(1)}:1)
                    </span>
                  ) : (
                    <span>
                      WCAG 명도 대비 {contrastEvaluation.contrastRatio.toFixed(1)}:1 · 서체 실시간 매칭
                    </span>
                  )
                ) : (
                  '색상 변경 시 추천 서체가 실시간 재계산됩니다'
                )}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: '배경색', value: bgHex, setter: handleBgHexChange },
                { label: '카드/박스', value: cardHex, setter: setCardHex },
                { label: '텍스트 본문', value: textHex, setter: setTextHex },
                { label: '포인트 강조', value: accentHex, setter: setAccentHex },
              ].map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px] font-medium text-[var(--studio-ink-secondary)]">
                    <span>{item.label}</span>
                    <span className="font-mono uppercase text-[13px] text-[var(--studio-ink-muted)]">{item.value}</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]">
                    <input
                      type="color"
                      value={toColorInputHex(item.value)}
                      onChange={(e) => item.setter(e.target.value)}
                      className="w-6 h-6 rounded-[2px] bg-transparent cursor-pointer p-0 border-0 shrink-0"
                    />
                    <input
                      type="text"
                      value={item.value}
                      onChange={(e) => item.setter(e.target.value)}
                      maxLength={7}
                      className="flex-1 min-w-0 px-1.5 py-0.5 bg-transparent text-[13px] font-medium font-mono text-[var(--studio-ink)] uppercase focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section D: Typography Recommendation */}
          <section className="pt-6 border-t border-[var(--studio-border)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[14px] font-bold text-[var(--studio-ink)]">
                  테마 분위기 추천 서체
                </span>
                <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                  {fontRecommendation.reason}
                </p>
              </div>

              <label className="relative flex items-center gap-2.5 cursor-pointer select-none shrink-0 self-start sm:self-center">
                <input
                  type="checkbox"
                  checked={autoSwitchFont}
                  onChange={(e) => setAutoSwitchFont(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="relative w-9 h-5 bg-[var(--studio-surface-alt)] border border-[var(--studio-border-strong)] rounded-[2px] peer peer-checked:bg-[var(--studio-accent)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[var(--studio-ink)] peer-checked:after:bg-[var(--studio-accent-ink)] after:rounded-[1px] after:h-3.5 after:w-3.5 after:transition-all peer-checked:after:translate-x-4" />
                <span className="text-[14px] font-medium text-[var(--studio-ink-secondary)]">
                  서체 자동 전환
                </span>
              </label>
            </div>

            <div className="py-4 border-t border-b border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[14px]">
                  <span className="font-bold text-[var(--studio-accent)]">
                    추천 · {recFontSet.name}
                  </span>
                  <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] font-mono">
                    {recFontSet.badge}
                  </span>
                </div>
                <div
                  className="text-[17px] text-[var(--studio-ink)] font-semibold tracking-tight"
                  style={{ fontFamily: recFontSet.fontFamily }}
                >
                  {recFontSet.previewSpecimen}
                </div>
                <div
                  className="text-[14px] font-medium text-[var(--studio-ink-secondary)]"
                  style={{ fontFamily: recFontSet.headingFont }}
                >
                  {recFontSet.englishSpecimen}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {selectedFontSetId !== fontRecommendation.fontSetId ? (
                  <button
                    type="button"
                    onClick={() => setSelectedFontSetId(fontRecommendation.fontSetId)}
                    className="px-3.5 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-[13px] transition-opacity flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>추천 서체 선택</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-[2px] border border-[var(--studio-accent)] text-[var(--studio-accent)] text-[13px] font-semibold whitespace-nowrap">
                    <Check className="w-4 h-4 stroke-[2.2]" />
                    <span>현재 선택됨</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowAllFonts((prev) => !prev)}
                  className="px-3.5 py-2 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {showAllFonts ? '목록 닫기' : '다른 서체 보기'}
                </button>
              </div>
            </div>

            {showAllFonts && (
              <div className="space-y-2.5 pt-1">
                <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] flex items-center justify-between">
                  <span>전체 {Object.keys(CURATED_FONT_SETS).length}종 큐레이션 서체</span>
                  <span>클릭 시 미리보기에 즉시 적용됩니다</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
                  {Object.values(CURATED_FONT_SETS).map((font) => {
                    const isSelected = selectedFontSetId === font.id;
                    const isRecommended = fontRecommendation.fontSetId === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => setSelectedFontSetId(font.id)}
                        className={`p-3 rounded-[2px] border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 ${
                          isSelected
                            ? 'bg-[var(--studio-surface-alt)] border-[var(--studio-accent)]'
                            : 'bg-transparent border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                            {font.shortName}
                          </span>
                          {isRecommended && (
                            <span className="text-[13px] font-semibold text-[var(--studio-accent)] shrink-0">추천</span>
                          )}
                          {isSelected && !isRecommended && (
                            <Check className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                          )}
                        </div>
                        <div
                          className="text-[13px] font-medium text-[var(--studio-ink-secondary)] truncate"
                          style={{ fontFamily: font.fontFamily }}
                        >
                          태초에 말씀이 계시니라
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Section E: Live 16:9 Real-time Preview */}
          <section className="pt-6 border-t border-[var(--studio-border)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-[var(--studio-ink)]">
                실시간 16:9 슬라이드 프리뷰
              </span>
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--studio-ink-muted)]">
                <span className="text-[var(--studio-accent)] font-semibold">{currentFontSet.shortName}</span>
                <span aria-hidden="true">·</span>
                <span>{name || '에디토리얼 테마'}</span>
              </div>
            </div>

            <div
              className="w-full aspect-[16/9] rounded-[2px] border border-[var(--studio-border)] p-7 sm:p-9 flex flex-col justify-between overflow-hidden shadow-[var(--studio-canvas-shadow)] transition-all duration-300 relative select-none"
              style={{
                backgroundColor: bgHex,
                color: contrastEvaluation.textHex,
                fontFamily: currentFontSet.bodyFont,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] tracking-[0.14em] uppercase font-semibold"
                  style={{ color: accentHex }}
                >
                  {currentFontSet.badge}
                </span>
                <span className="text-[11px] font-mono tabular-nums opacity-75">01 / 08</span>
              </div>

              <div className="my-auto space-y-3.5">
                <h4
                  className="text-lg sm:text-2xl font-semibold tracking-tight leading-snug"
                  style={{ fontFamily: currentFontSet.headingFont }}
                >
                  {name || '우리의 비전과 2026 사역 결산'}
                </h4>
                <p
                  className="text-xs sm:text-sm max-w-lg leading-relaxed line-clamp-2"
                  style={{ fontFamily: currentFontSet.bodyFont }}
                >
                  어둠을 밝히고 땅 끝까지 나아가는 생명의 사역 결산 보고서. 단아한 서체와 테마 컬러가 조화를 이룹니다.
                </p>

                <div
                  className="p-3.5 rounded-[2px] flex items-center justify-between mt-2 max-w-md"
                  style={{ backgroundColor: cardHex }}
                >
                  <div className="flex items-center gap-2.5">
                    <span style={{ color: accentHex }} className="font-medium">—</span>
                    <span className="text-xs font-medium">현장 선교지 동역 결실 보고</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5" style={{ color: accentHex }} />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-[10px] tracking-wider">
                <span>에디토리얼 프레젠테이션</span>
                <span className="uppercase">{currentFontSet.englishPair}</span>
              </div>
            </div>
          </section>
        </div>

        {/* 3. Modal Footer Actions */}
        <div className="flex items-center justify-between px-6 sm:px-7 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] shrink-0">
          <div>
            {isEditingSavedTheme && editingTheme && onDeleteTheme && (
              confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTheme(editingTheme.id);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-[2px] text-[13px] font-semibold bg-[var(--studio-ink)] hover:opacity-90 text-[var(--studio-bg)] transition-opacity cursor-pointer"
                  >
                    삭제 확인
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3.5 py-2 rounded-[2px] border border-[var(--studio-border)] text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] bg-transparent transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="px-3.5 py-2 rounded-[2px] text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-[var(--studio-accent)]" />
                  <span>테마 삭제</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[2px] border border-[var(--studio-border)] text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="px-5 py-2 rounded-[2px] text-[14px] font-semibold bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] transition-opacity flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4 stroke-[2.2]" />
              <span>
                {autoSwitchFont ? '테마 저장 및 추천 서체 동시 적용' : '테마 저장 및 즉시 적용'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
