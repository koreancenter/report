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
  currentFontSetId = 'classic-serif',
  onChangeFontSet
}) => {
  const [name, setName] = useState('');
  const [bgHex, setBgHex] = useState('#0B0D12');
  const [cardHex, setCardHex] = useState('#141822');
  const [textHex, setTextHex] = useState('#F8FAFC');
  const [accentHex, setAccentHex] = useState('#E2B714');
  
  // Font matching states
  const [selectedFontSetId, setSelectedFontSetId] = useState<CuratedFontSetId>(currentFontSetId);
  const [autoSwitchFont, setAutoSwitchFont] = useState<boolean>(true);
  const [presetCategory, setPresetCategory] = useState<'starter' | 'curated'>('starter');
  const [showAllFonts, setShowAllFonts] = useState<boolean>(false);

  // Compute recommended font dynamically based on current color combination or theme ID
  const fontRecommendation = useMemo(() => {
    return getRecommendedFontForTheme(editingTheme?.id, {
      bgHex,
      cardHex,
      textHex,
      accentHex
    });
  }, [editingTheme?.id, bgHex, cardHex, textHex, accentHex]);

  // When modal opens or editingTheme changes, initialize states
  useEffect(() => {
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
      setBgHex('#0B0D12');
      setCardHex('#141822');
      setTextHex('#F8FAFC');
      setAccentHex('#E2B714');
      const rec = getRecommendedFontForTheme(undefined, {
        bgHex: '#0B0D12',
        cardHex: '#141822',
        textHex: '#F8FAFC',
        accentHex: '#E2B714'
      });
      setSelectedFontSetId(rec.fontSetId);
    }
  }, [editingTheme, isOpen]);

  // Selected Font Set metadata
  const currentFontSet = useMemo(() => {
    return getCuratedFontSet(selectedFontSetId);
  }, [selectedFontSetId]);

  // Recommended Font Set metadata
  const recFontSet = useMemo(() => {
    return getCuratedFontSet(fontRecommendation.fontSetId);
  }, [fontRecommendation.fontSetId]);

  if (!isOpen) return null;

  // Apply a starter preset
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

  // Apply a 16 curated theme preset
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

  const handleInvertLightDark = () => {
    const isDark = bgHex === '#0B0D12';
    const nextBg = isDark ? '#FAF7F0' : '#0B0D12';
    const nextCard = isDark ? '#FFFFFF' : '#141822';
    const nextText = isDark ? '#2A2723' : '#F8FAFC';
    setBgHex(nextBg);
    setCardHex(nextCard);
    setTextHex(nextText);

    // Auto-update font if auto switch is on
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
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-3xl bg-[#131418] border border-white/[0.12] rounded-2xl shadow-[0_24px_70px_-12px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#c8a97e]/15 border border-[#c8a97e]/30 flex items-center justify-center text-[#c8a97e]">
              <Palette className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-stone-100">
                  {editingTheme ? '커스텀 테마 수정 & 서체 매칭' : '새 커스텀 테마 & 서체 추천'}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#c8a97e]/20 text-[#c8a97e] font-semibold border border-[#c8a97e]/30">
                  SMART TYPOGRAPHY
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                테마 색상 분위기에 최적화된 폰트 세트를 자동으로 추천하고 함께 전환합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Section A: Theme Name & Invert */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-mono uppercase tracking-wider text-stone-400 mb-1.5">
                테마 이름
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 2026 선교보고 다크 골드, 부흥회 아이보리"
                maxLength={40}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/[0.12] text-sm text-stone-100 placeholder-stone-600 focus:outline-none focus:border-[#c8a97e] focus:ring-1 focus:ring-[#c8a97e] transition-all"
              />
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={handleInvertLightDark}
                className="w-full h-[42px] px-3 rounded-xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-medium text-stone-300 hover:text-stone-100 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="라이트 / 다크 배경 반전 및 어울리는 서체 재분석"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#c8a97e]" />
                라이트 / 다크 반전
              </button>
            </div>
          </div>

          {/* Section B: Theme Selection Presets */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#c8a97e]" />
                  테마 프리셋 선택
                </span>
                <div className="flex items-center rounded-lg bg-black/40 border border-white/[0.08] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPresetCategory('starter')}
                    className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
                      presetCategory === 'starter'
                        ? 'bg-[#c8a97e] text-stone-950 font-semibold'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    디자이너 팔레트 (6종)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPresetCategory('curated')}
                    className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
                      presetCategory === 'curated'
                        ? 'bg-[#c8a97e] text-stone-950 font-semibold'
                        : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    큐레이티드 테마 (16종)
                  </button>
                </div>
              </div>
            </div>

            {presetCategory === 'starter' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {THEME_STARTER_PRESETS.map((preset, idx) => {
                  const fontMatch = CURATED_FONT_SETS[preset.recommendedFontSetId];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyStarterPreset(preset)}
                      className="p-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-[#c8a97e]/40 text-left transition-all group flex flex-col justify-between gap-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-medium text-stone-200 group-hover:text-stone-100 truncate">
                          {preset.name}
                        </span>
                        <div className="flex -space-x-1 shrink-0">
                          <span 
                            className="w-3 h-3 rounded-full border border-black/40 shadow-xs" 
                            style={{ backgroundColor: preset.bgHex }} 
                          />
                          <span 
                            className="w-3 h-3 rounded-full border border-black/40 shadow-xs" 
                            style={{ backgroundColor: preset.cardHex }} 
                          />
                          <span 
                            className="w-3 h-3 rounded-full border border-black/40 shadow-xs" 
                            style={{ backgroundColor: preset.accentHex }} 
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-stone-400 font-mono">
                        <span className="truncate">{preset.desc}</span>
                        <span className="text-[#c8a97e] shrink-0 font-semibold ml-1">
                          {fontMatch?.badge || 'FONT'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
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
                      className="p-2 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-[#c8a97e]/40 text-left transition-all group cursor-pointer flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-xs font-medium text-stone-200 group-hover:text-stone-100 truncate">
                          {cleanName}
                        </span>
                        <span 
                          className="w-2.5 h-2.5 rounded-full shrink-0" 
                          style={{ backgroundColor: p.accent }} 
                        />
                      </div>
                      <div className="flex items-center justify-between text-[9px] text-stone-400 font-mono">
                        <span className="text-[#c8a97e]">{fontInfo?.badge || 'SERIF'}</span>
                        <span className="opacity-60">{theme.categoryBadge || 'PRESET'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section C: 4 Color Palette Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#c8a97e]" />
                상세 색상 구성
              </span>
              <span className="text-[11px] text-stone-500 font-mono">
                색상 변경 시 추천 서체가 실시간 재계산됩니다
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* Background Color */}
              <div className="p-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-400">
                  <span>배경색</span>
                  <span className="font-mono uppercase text-[10px] text-stone-500">{bgHex}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={bgHex}
                    onChange={(e) => setBgHex(e.target.value)}
                    className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={bgHex}
                    onChange={(e) => setBgHex(e.target.value)}
                    maxLength={7}
                    className="flex-1 px-2 py-1 rounded bg-black/40 border border-white/[0.1] text-[11px] font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                  />
                </div>
              </div>

              {/* Card Color */}
              <div className="p-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-400">
                  <span>카드/박스</span>
                  <span className="font-mono uppercase text-[10px] text-stone-500">{cardHex}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={cardHex}
                    onChange={(e) => setCardHex(e.target.value)}
                    className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={cardHex}
                    onChange={(e) => setCardHex(e.target.value)}
                    maxLength={7}
                    className="flex-1 px-2 py-1 rounded bg-black/40 border border-white/[0.1] text-[11px] font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                  />
                </div>
              </div>

              {/* Text Color */}
              <div className="p-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-400">
                  <span>텍스트 본문</span>
                  <span className="font-mono uppercase text-[10px] text-stone-500">{textHex}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={textHex}
                    onChange={(e) => setTextHex(e.target.value)}
                    className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={textHex}
                    onChange={(e) => setTextHex(e.target.value)}
                    maxLength={7}
                    className="flex-1 px-2 py-1 rounded bg-black/40 border border-white/[0.1] text-[11px] font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                  />
                </div>
              </div>

              {/* Accent Color */}
              <div className="p-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-400">
                  <span>포인트 강조</span>
                  <span className="font-mono uppercase text-[10px] text-stone-500">{accentHex}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={accentHex}
                    onChange={(e) => setAccentHex(e.target.value)}
                    className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={accentHex}
                    onChange={(e) => setAccentHex(e.target.value)}
                    maxLength={7}
                    className="flex-1 px-2 py-1 rounded bg-black/40 border border-white/[0.1] text-[11px] font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section D: Smart Typography Matching & Recommendation */}
          <div className="rounded-2xl border border-[#c8a97e]/35 bg-[#c8a97e]/[0.03] p-4.5 space-y-3.5 shadow-[0_8px_24px_rgba(200,169,126,0.06)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#c8a97e]/20 flex items-center justify-center text-[#c8a97e]">
                  <Type className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-stone-100">
                      테마 분위기 매칭 추천 서체
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#c8a97e] text-stone-950 font-bold">
                      MATCHING AI
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {fontRecommendation.reason}
                  </p>
                </div>
              </div>

              {/* Auto-switch Toggle Switch */}
              <label className="flex items-center gap-2 cursor-pointer select-none shrink-0 self-start sm:self-center">
                <input
                  type="checkbox"
                  checked={autoSwitchFont}
                  onChange={(e) => setAutoSwitchFont(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-8 h-4.5 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-[#c8a97e]" />
                <span className="text-xs font-medium text-stone-300 peer-checked:text-[#c8a97e]">
                  테마 적용 시 서체 자동 전환
                </span>
              </label>
            </div>

            {/* Recommended Font Highlight Card */}
            <div className="p-3.5 rounded-xl border border-[#c8a97e]/40 bg-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#c8a97e]">
                    [추천] {recFontSet.name}
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-stone-300">
                    {recFontSet.badge}
                  </span>
                </div>
                <div 
                  className="text-base text-stone-100 font-medium tracking-tight"
                  style={{ fontFamily: recFontSet.fontFamily }}
                >
                  {recFontSet.previewSpecimen}
                </div>
                <div 
                  className="text-xs text-[#c8a97e]/80 italic"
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
                    className="px-3 py-1.5 rounded-lg bg-[#c8a97e] text-stone-950 font-semibold text-xs hover:bg-[#d6ba93] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    추천 서체로 선택
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c8a97e]/15 border border-[#c8a97e]/40 text-[#c8a97e] text-xs font-semibold">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    현재 선택됨
                  </div>
                )}
                
                <button
                  type="button"
                  onClick={() => setShowAllFonts(prev => !prev)}
                  className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-xs text-stone-300 transition-colors cursor-pointer"
                >
                  {showAllFonts ? '서체 목록 닫기' : '다른 서체 둘러보기'}
                </button>
              </div>
            </div>

            {/* Optional Collapsible List of All 13 Curated Font Sets */}
            {showAllFonts && (
              <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                <div className="text-[11px] font-mono text-stone-400 flex items-center justify-between">
                  <span>전체 13종 큐레이션 서체 중 선택</span>
                  <span>클릭 시 미리보기에 즉시 적용됩니다</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                  {Object.values(CURATED_FONT_SETS).map((font) => {
                    const isSelected = selectedFontSetId === font.id;
                    const isRecommended = fontRecommendation.fontSetId === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => setSelectedFontSetId(font.id)}
                        className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#c8a97e] bg-[#c8a97e]/15 shadow-sm'
                            : 'border-white/[0.08] bg-black/30 hover:bg-white/[0.05] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className="text-xs font-medium text-stone-200 truncate">
                            {font.shortName}
                          </span>
                          {isRecommended && (
                            <span className="text-[9px] font-mono font-bold text-[#c8a97e] flex items-center gap-0.5">
                              <Sparkles className="w-2.5 h-2.5" />
                              추천
                            </span>
                          )}
                          {isSelected && !isRecommended && (
                            <Check className="w-3 h-3 text-[#c8a97e]" />
                          )}
                        </div>
                        <div 
                          className="text-[11px] text-stone-300 truncate"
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

          {/* Section E: Live 16:9 Real-time Preview with Colors + Selected Font */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#c8a97e]" />
                실시간 16:9 슬라이드 프리뷰 (색상 + 서체 조화)
              </span>
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#c8a97e]">
                <span>적용 서체: {currentFontSet.shortName}</span>
                <span className="opacity-40">|</span>
                <span className="text-stone-400">{name || '에디토리얼 테마'}</span>
              </div>
            </div>

            <div 
              className="w-full aspect-[16/9] rounded-xl p-6 sm:p-8 flex flex-col justify-between overflow-hidden shadow-2xl border transition-all duration-300 relative select-none"
              style={{
                backgroundColor: bgHex,
                color: textHex,
                borderColor: `${accentHex}40`,
                fontFamily: currentFontSet.bodyFont
              }}
            >
              {/* Header Badge */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span 
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: accentHex }}
                  />
                  <span 
                    className="text-[11px] font-mono uppercase tracking-widest font-semibold"
                    style={{ color: accentHex }}
                  >
                    EDITORIAL // {currentFontSet.badge}
                  </span>
                </div>
                <span className="text-[11px] font-mono opacity-40">01 / 08</span>
              </div>

              {/* Center Typography & Sample Card */}
              <div className="my-auto space-y-3.5">
                <h4 
                  className="text-lg sm:text-2xl font-bold tracking-tight leading-snug"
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

                {/* Sample Card */}
                <div 
                  className="p-3 sm:p-3.5 rounded-lg border flex items-center justify-between mt-2 max-w-md"
                  style={{
                    backgroundColor: cardHex,
                    borderColor: `${accentHex}35`
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span style={{ color: accentHex }} className="font-bold">—</span>
                    <span className="text-xs font-medium">현장 선교지 동역 결실 보고</span>
                  </div>
                  <span 
                    className="text-[10px] font-mono px-2 py-0.5 rounded font-semibold"
                    style={{
                      backgroundColor: `${accentHex}20`,
                      color: accentHex
                    }}
                  >
                    COMPLETE
                  </span>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-2 border-t border-current/10 flex items-center justify-between text-[10px] opacity-40 font-mono">
                <span>ATELIER PRESENTATION SUITE</span>
                <span className="uppercase">{currentFontSet.englishPair}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Modal Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/[0.08] bg-white/[0.02]">
          <div>
            {editingTheme && onDeleteTheme && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`'${editingTheme.name}' 커스텀 테마를 삭제하시겠습니까?`)) {
                    onDeleteTheme(editingTheme.id);
                    onClose();
                  }
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                테마 삭제
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-stone-400 hover:text-stone-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#c8a97e] text-stone-950 hover:bg-[#d6ba93] active:scale-95 transition-all shadow-[0_4px_16px_rgba(200,169,126,0.3)] flex items-center gap-2 cursor-pointer"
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
