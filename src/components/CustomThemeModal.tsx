import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, Trash2, Palette, RefreshCw } from 'lucide-react';
import { CustomThemeData, THEME_STARTER_PRESETS, ThemeStarterPreset } from '../utils/customThemes';

export interface CustomThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTheme: (data: { name: string; bgHex: string; cardHex: string; textHex: string; accentHex: string }, existingId?: string) => void;
  onDeleteTheme?: (id: string) => void;
  editingTheme?: CustomThemeData | null;
}

export const CustomThemeModal: React.FC<CustomThemeModalProps> = ({
  isOpen,
  onClose,
  onSaveTheme,
  onDeleteTheme,
  editingTheme
}) => {
  const [name, setName] = useState('');
  const [bgHex, setBgHex] = useState('#0B0D12');
  const [cardHex, setCardHex] = useState('#141822');
  const [textHex, setTextHex] = useState('#F8FAFC');
  const [accentHex, setAccentHex] = useState('#E2B714');

  useEffect(() => {
    if (editingTheme) {
      setName(editingTheme.name);
      setBgHex(editingTheme.bgHex);
      setCardHex(editingTheme.cardHex);
      setTextHex(editingTheme.textHex);
      setAccentHex(editingTheme.accentHex);
    } else {
      setName('');
      setBgHex('#0B0D12');
      setCardHex('#141822');
      setTextHex('#F8FAFC');
      setAccentHex('#E2B714');
    }
  }, [editingTheme, isOpen]);

  if (!isOpen) return null;

  const handleApplyPreset = (preset: ThemeStarterPreset) => {
    setName(preset.name);
    setBgHex(preset.bgHex);
    setCardHex(preset.cardHex);
    setTextHex(preset.textHex);
    setAccentHex(preset.accentHex);
  };

  const handleInvertLightDark = () => {
    // Quick flip
    setBgHex(prev => (prev === '#0B0D12' ? '#FAF7F0' : '#0B0D12'));
    setCardHex(prev => (prev === '#141822' ? '#FFFFFF' : '#141822'));
    setTextHex(prev => (prev === '#F8FAFC' ? '#2A2723' : '#F8FAFC'));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || (editingTheme ? editingTheme.name : '나만의 에디토리얼 테마');
    onSaveTheme({
      name: finalName,
      bgHex,
      cardHex,
      textHex,
      accentHex
    }, editingTheme?.id);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-[#141519] border border-white/[0.12] rounded-2xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#c8a97e]/15 border border-[#c8a97e]/30 flex items-center justify-center text-[#c8a97e]">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-100">
                {editingTheme ? '커스텀 테마 수정' : '새 커스텀 테마 만들기'}
              </h3>
              <p className="text-xs text-stone-400">
                원하는 색상을 조합하여 나만의 독창적인 슬라이드 테마를 저장하세요.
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

        {/* Content Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. Theme Name Input */}
          <div>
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

          {/* 2. Quick Starter Presets */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#c8a97e]" />
                원클릭 디자이너 추천 팔레트
              </span>
              <button
                type="button"
                onClick={handleInvertLightDark}
                className="text-[11px] text-stone-400 hover:text-[#c8a97e] flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                라이트/다크 전환
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {THEME_STARTER_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="p-2 rounded-lg border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-white/[0.18] text-left transition-all group flex items-center gap-2 cursor-pointer"
                >
                  <div className="flex -space-x-1 shrink-0">
                    <span 
                      className="w-3.5 h-3.5 rounded-full border border-black/40 shadow-xs" 
                      style={{ backgroundColor: preset.bgHex }} 
                    />
                    <span 
                      className="w-3.5 h-3.5 rounded-full border border-black/40 shadow-xs" 
                      style={{ backgroundColor: preset.cardHex }} 
                    />
                    <span 
                      className="w-3.5 h-3.5 rounded-full border border-black/40 shadow-xs" 
                      style={{ backgroundColor: preset.accentHex }} 
                    />
                  </div>
                  <span className="text-xs text-stone-300 group-hover:text-stone-100 truncate">
                    {preset.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 3. 4 Color Pickers Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Background Color */}
            <div className="p-3.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-300">
                  1. 슬라이드 배경색
                </label>
                <span className="text-[11px] font-mono text-stone-500 uppercase">{bgHex}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={bgHex}
                  onChange={(e) => setBgHex(e.target.value)}
                  className="w-9 h-9 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={bgHex}
                  onChange={(e) => setBgHex(e.target.value)}
                  maxLength={7}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-xs font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                />
              </div>
            </div>

            {/* Card Background Color */}
            <div className="p-3.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-300">
                  2. 카드 / 박스 배경색
                </label>
                <span className="text-[11px] font-mono text-stone-500 uppercase">{cardHex}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={cardHex}
                  onChange={(e) => setCardHex(e.target.value)}
                  className="w-9 h-9 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={cardHex}
                  onChange={(e) => setCardHex(e.target.value)}
                  maxLength={7}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-xs font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                />
              </div>
            </div>

            {/* Primary Text Color */}
            <div className="p-3.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-300">
                  3. 본문 텍스트 색상
                </label>
                <span className="text-[11px] font-mono text-stone-500 uppercase">{textHex}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={textHex}
                  onChange={(e) => setTextHex(e.target.value)}
                  className="w-9 h-9 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={textHex}
                  onChange={(e) => setTextHex(e.target.value)}
                  maxLength={7}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-xs font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                />
              </div>
            </div>

            {/* Accent Color */}
            <div className="p-3.5 rounded-xl border border-white/[0.08] bg-white/[0.02] space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-300">
                  4. 포인트 강조색
                </label>
                <span className="text-[11px] font-mono text-stone-500 uppercase">{accentHex}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={accentHex}
                  onChange={(e) => setAccentHex(e.target.value)}
                  className="w-9 h-9 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={accentHex}
                  onChange={(e) => setAccentHex(e.target.value)}
                  maxLength={7}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-xs font-mono text-stone-200 uppercase focus:outline-none focus:border-[#c8a97e]"
                />
              </div>
            </div>
          </div>

          {/* 4. Live 16:9 Real-time Preview */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-stone-400">
                실시간 16:9 슬라이드 미리보기
              </span>
              <span className="text-[11px] text-stone-500 font-mono">
                {name || '나만의 에디토리얼 테마'}
              </span>
            </div>

            <div 
              className="w-full aspect-[16/9] rounded-xl p-6 flex flex-col justify-between overflow-hidden shadow-2xl border transition-all duration-300 relative select-none"
              style={{
                backgroundColor: bgHex,
                color: textHex,
                borderColor: `${accentHex}40`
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
                    EDITORIAL // CUSTOM
                  </span>
                </div>
                <span className="text-[11px] font-mono opacity-40">01 / 08</span>
              </div>

              {/* Center Typography & Card */}
              <div className="my-auto space-y-3">
                <h4 className="text-lg sm:text-xl font-bold tracking-tight">
                  {name || '우리의 비전과 2026 사역 결산'}
                </h4>
                <p className="text-xs opacity-75 max-w-md line-clamp-1">
                  어둠을 밝히고 땅 끝까지 나아가는 생명의 사역 결산 보고서
                </p>

                {/* Sample Card */}
                <div 
                  className="p-3 rounded-lg border flex items-center justify-between mt-2"
                  style={{
                    backgroundColor: cardHex,
                    borderColor: `${accentHex}35`
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span style={{ color: accentHex }}>—</span>
                    <span className="text-xs font-medium">현장 선교지 동역 결실 보고</span>
                  </div>
                  <span 
                    className="text-[10px] font-mono px-2 py-0.5 rounded"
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
                <span>PURE ARCHITECTURE</span>
              </div>
            </div>
          </div>
        </form>

        {/* Modal Footer Actions */}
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

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-stone-400 hover:text-stone-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#c8a97e] text-stone-950 hover:bg-[#d6ba93] active:scale-95 transition-all shadow-[0_4px_16px_rgba(200,169,126,0.3)] flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              {editingTheme ? '테마 수정 완료' : '테마 저장 및 즉시 적용'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
