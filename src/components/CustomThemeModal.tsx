import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Sparkles, 
  Check, 
  Trash2, 
  Palette, 
  RefreshCw, 
  Type, 
  Sliders, 
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { CustomThemeData, THEME_STARTER_PRESETS, ThemeStarterPreset } from '../utils/customThemes';
import { SLIDE_THEMES } from '../exporter';
import { CuratedFontSetId } from '../types';
import { CURATED_FONT_SETS, getCuratedFontSet } from '../utils/typography';
import { getRecommendedFontForTheme } from '../utils/themeFontMatcher';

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
  onChangeFontSet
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
      accentHex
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
          accentHex: editingTheme.accentHex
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
        accentHex: '#DFD6C7'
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

  if (!isOpen) return null;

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

  const handleInvertLightDark = () => {
    const currentlyLight = isHexLight(bgHex);
    const nextBg = currentlyLight ? '#0C0C0E' : '#F4F3EE';
    const nextCard = currentlyLight ? '#151518' : '#FFFFFF';
    const nextText = currentlyLight ? '#F2EFE9' : '#111111';
    setBgHex(nextBg);
    setCardHex(nextCard);
    setTextHex(nextText);

    const nextRec = getRecommendedFontForTheme(undefined, {
      bgHex: nextBg,
      cardHex: nextCard,
      textHex: nextText,
      accentHex
    });
    if (autoSwitchFont) {
      setSelectedFontSetId(nextRec.fontSetId);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalName = name.trim() || (editingTheme ? editingTheme.name : '나만의 에디토리얼 테마');
    onSaveTheme({
      name: finalName,
      bgHex,
      cardHex,
      textHex,
      accentHex,
      recommendedFontSetId: selectedFontSetId
    }, editingTheme?.id, autoSwitchFont);
    if (!autoSwitchFont && onChangeFontSet) {
      // Keep parent font unchanged unless autoSwitchFont is enabled
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[var(--studio-backdrop)] font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[0_20px_56px_rgba(0,0,0,0.22)] overflow-hidden flex flex-col max-h-[92vh] text-[var(--studio-ink)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border)]">
          <div className="flex items-start gap-3">
            <Palette className="w-4 h-4 text-[var(--studio-accent)] mt-1 shrink-0" strokeWidth={1.6} />
            <div>
              <h3 className="font-sans text-[17px] sm:text-lg font-semibold text-[var(--studio-ink)] tracking-[-0.02em]">
                {editingTheme ? '커스텀 테마 수정 및 서체 매칭' : '새 커스텀 테마 만들기'}
              </h3>
              <p className="text-[11px] text-[var(--studio-ink-muted)] mt-0.5">
                테마 색상 분위기에 어울리는 서체 세트를 자동으로 추천하고 함께 전환합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
            title="닫기"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {/* Section A: Theme Name & Invert */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--studio-ink-secondary)] mb-1.5">
                테마 이름
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 2026 선교보고 모노크롬, 에디토리얼 라이트"
                maxLength={40}
                className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-bg)] text-sm text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
              />
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={handleInvertLightDark}
                className="w-full h-[42px] px-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-xs font-medium text-[var(--studio-ink)] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                title="라이트 / 다크 배경 반전 및 어울리는 서체 재분석"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                <span>라이트 / 다크 반전</span>
              </button>
            </div>
          </div>

          {/* Section B: Theme Selection Presets */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-[var(--studio-accent)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                <span>테마 프리셋 불러오기</span>
              </span>
              <div className="flex items-center rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] p-0.5 text-[11px] gap-0.5">
                <button
                  type="button"
                  onClick={() => setPresetCategory('starter')}
                  className={`px-3 py-1 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                    presetCategory === 'starter'
                      ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] font-medium'
                      : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                  }`}
                >
                  디자이너 팔레트 ({THEME_STARTER_PRESETS.length}종)
                </button>
                <button
                  type="button"
                  onClick={() => setPresetCategory('curated')}
                  className={`px-3 py-1 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                    presetCategory === 'curated'
                      ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] font-medium'
                      : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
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
                      className="p-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] hover:border-[var(--studio-border-strong)] text-left transition-colors group flex flex-col justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center justify-between w-full gap-2">
                        <span className="text-xs font-medium text-[var(--studio-ink)] truncate">
                          {preset.name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <span className="w-3 h-3 rounded-[2px] border border-black/20" style={{ backgroundColor: preset.bgHex }} />
                          <span className="w-3 h-3 rounded-[2px] border border-black/20" style={{ backgroundColor: preset.cardHex }} />
                          <span className="w-3 h-3 rounded-[2px] border border-black/20" style={{ backgroundColor: preset.accentHex }} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[var(--studio-ink-muted)]">
                        <span className="truncate">{preset.desc}</span>
                        <span className="text-[var(--studio-accent)] shrink-0 ml-1.5 font-mono text-[10px]">
                          {fontMatch?.badge || 'FONT'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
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
                      className="p-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] hover:border-[var(--studio-border-strong)] text-left transition-colors group cursor-pointer flex flex-col justify-between gap-1.5"
                    >
                      <div className="flex items-center justify-between w-full gap-2">
                        <span className="text-xs font-medium text-[var(--studio-ink)] truncate">
                          {cleanName}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] shrink-0 border border-black/20"
                          style={{ backgroundColor: p.accent }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[var(--studio-ink-muted)] font-mono">
                        <span className="text-[var(--studio-accent)]">{fontInfo?.badge || 'SERIF'}</span>
                        <span>{theme.categoryBadge || 'PRESET'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section C: 4 Color Palette Editor */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-[var(--studio-accent)] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                <span>상세 색상 구성</span>
              </span>
              <span className="text-[11px] text-[var(--studio-ink-muted)]">
                색상 변경 시 추천 서체가 실시간 재계산됩니다
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: '배경색', value: bgHex, setter: setBgHex },
                { label: '카드/박스', value: cardHex, setter: setCardHex },
                { label: '텍스트 본문', value: textHex, setter: setTextHex },
                { label: '포인트 강조', value: accentHex, setter: setAccentHex }
              ].map((item) => (
                <div key={item.label} className="p-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[var(--studio-ink-secondary)]">
                    <span>{item.label}</span>
                    <span className="font-mono uppercase text-[10px] text-[var(--studio-ink-muted)]">{item.value}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={item.value}
                      onChange={(e) => item.setter(e.target.value)}
                      className="w-7 h-7 rounded-[2px] bg-transparent cursor-pointer p-0 border-0"
                    />
                    <input
                      type="text"
                      value={item.value}
                      onChange={(e) => item.setter(e.target.value)}
                      maxLength={7}
                      className="flex-1 min-w-0 px-2 py-1 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[11px] font-mono text-[var(--studio-ink)] uppercase focus:outline-none focus:border-[var(--studio-accent)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section D: Typography Recommendation */}
          <div className="rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Type className="w-4 h-4 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.6} />
                <div>
                  <span className="text-xs font-medium text-[var(--studio-ink)]">
                    테마 분위기 추천 서체
                  </span>
                  <p className="text-[11px] text-[var(--studio-ink-muted)] mt-0.5">
                    {fontRecommendation.reason}
                  </p>
                </div>
              </div>

              <label className="relative flex items-center gap-2 cursor-pointer select-none shrink-0 self-start sm:self-center">
                <input
                  type="checkbox"
                  checked={autoSwitchFont}
                  onChange={(e) => setAutoSwitchFont(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="relative w-8 h-4.5 bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[2px] peer peer-checked:bg-[var(--studio-accent)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[var(--studio-ink)] peer-checked:after:bg-[var(--studio-accent-ink)] after:rounded-[1px] after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-3.5" />
                <span className="text-xs font-medium text-[var(--studio-ink-secondary)]">
                  서체 자동 전환
                </span>
              </label>
            </div>

            <div className="p-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-[var(--studio-accent)]">
                    추천 · {recFontSet.name}
                  </span>
                  <span className="text-[11px] text-[var(--studio-ink-muted)] font-mono">
                    {recFontSet.badge}
                  </span>
                </div>
                <div
                  className="text-base text-[var(--studio-ink)] font-medium tracking-tight"
                  style={{ fontFamily: recFontSet.fontFamily }}
                >
                  {recFontSet.previewSpecimen}
                </div>
                <div
                  className="text-xs text-[var(--studio-ink-secondary)] italic"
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
                    className="px-3.5 py-1.5 rounded-[2px] bg-[var(--studio-ink)] hover:opacity-90 text-[var(--studio-bg)] font-medium text-xs transition-opacity flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>추천 서체 선택</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] text-[var(--studio-accent)] text-xs font-medium whitespace-nowrap">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>현재 선택됨</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowAllFonts(prev => !prev)}
                  className="px-3 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-xs text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {showAllFonts ? '목록 닫기' : '다른 서체 보기'}
                </button>
              </div>
            </div>

            {showAllFonts && (
              <div className="space-y-2.5 pt-1">
                <div className="text-[11px] text-[var(--studio-ink-muted)] flex items-center justify-between">
                  <span>전체 {Object.keys(CURATED_FONT_SETS).length}종 큐레이션 서체</span>
                  <span>클릭 시 미리보기에 즉시 적용됩니다</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                  {Object.values(CURATED_FONT_SETS).map((font) => {
                    const isSelected = selectedFontSetId === font.id;
                    const isRecommended = fontRecommendation.fontSetId === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => setSelectedFontSetId(font.id)}
                        className={`p-2.5 rounded-[2px] border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 ${
                          isSelected
                            ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]'
                            : 'bg-[var(--studio-surface)] border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-medium text-[var(--studio-ink)] truncate">
                            {font.shortName}
                          </span>
                          {isRecommended && (
                            <span className="text-[10px] text-[var(--studio-accent)] shrink-0">추천</span>
                          )}
                          {isSelected && !isRecommended && (
                            <Check className="w-3 h-3 text-[var(--studio-accent)] shrink-0" />
                          )}
                        </div>
                        <div
                          className="text-[11px] text-[var(--studio-ink-secondary)] truncate"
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
          </div>

          {/* Section E: Live 16:9 Real-time Preview */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-[var(--studio-accent)] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                <span>실시간 16:9 슬라이드 프리뷰</span>
              </span>
              <div className="flex items-center gap-2 text-[11px] text-[var(--studio-ink-muted)]">
                <span className="text-[var(--studio-accent)]">{currentFontSet.shortName}</span>
                <span aria-hidden="true">·</span>
                <span>{name || '에디토리얼 테마'}</span>
              </div>
            </div>

            <div
              className="w-full aspect-[16/9] rounded-[2px] border border-[var(--studio-border-strong)] p-7 sm:p-9 flex flex-col justify-between overflow-hidden shadow-[0_14px_36px_rgba(0,0,0,0.3)] transition-all duration-300 relative select-none"
              style={{
                backgroundColor: bgHex,
                color: textHex,
                fontFamily: currentFontSet.bodyFont
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] tracking-[0.16em] uppercase font-medium"
                  style={{ color: accentHex }}
                >
                  {currentFontSet.badge}
                </span>
                <span className="text-[11px] font-mono tabular-nums opacity-55">01 / 08</span>
              </div>

              <div className="my-auto space-y-3.5">
                <h4
                  className="text-lg sm:text-2xl font-medium tracking-tight leading-snug"
                  style={{ fontFamily: currentFontSet.headingFont }}
                >
                  {name || '우리의 비전과 2026 사역 결산'}
                </h4>
                <p
                  className="text-xs sm:text-sm opacity-80 max-w-lg leading-relaxed line-clamp-2"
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
                  <ArrowRight className="w-3.5 h-3.5 opacity-60" style={{ color: accentHex }} />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-[10px] opacity-55 tracking-wider">
                <span>에디토리얼 프레젠테이션</span>
                <span className="uppercase">{currentFontSet.englishPair}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Modal Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)]">
          <div>
            {editingTheme && onDeleteTheme && (
              confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTheme(editingTheme.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-[2px] text-xs font-medium bg-[#B81D24] hover:opacity-90 text-white transition-opacity cursor-pointer"
                  >
                    삭제 확인
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3 py-1.5 rounded-[2px] border border-[var(--studio-border)] text-xs text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] bg-[var(--studio-surface)] transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="px-3.5 py-2 rounded-[2px] text-xs font-medium text-[var(--studio-accent)] hover:bg-[var(--studio-accent)]/10 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>테마 삭제</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[2px] border border-[var(--studio-border)] text-xs font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="px-5 py-2 rounded-[2px] text-xs font-medium bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] transition-opacity flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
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
