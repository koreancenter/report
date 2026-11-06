import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  LayoutTemplate, 
  Check, 
  ChevronDown, 
  Sparkles,
  Heading,
  Columns,
  Quote,
  LayoutGrid,
  Image as ImageIcon
} from 'lucide-react';
import { SlideData } from '../types';
import { PREDEFINED_SLIDE_LAYOUTS, SlideLayoutDefinition } from '../data/slideLayouts';

export interface ApplyLayoutDropdownProps {
  activeSlide?: SlideData;
  onApplyLayout: (layoutId: string) => void;
  className?: string;
  variant?: 'header' | 'canvas' | 'dock';
}

/**
 * Miniature Wireframe representation for each predefined layout
 */
function LayoutMiniaturePreview({ iconType, active }: { iconType: string; active: boolean }) {
  const stroke = active ? '#c8a97e' : 'rgba(255,255,255,0.45)';
  const fill = active ? 'rgba(200,169,126,0.35)' : 'rgba(255,255,255,0.15)';
  const bg = active ? 'bg-[#c8a97e]/10 border-[#c8a97e]/40' : 'bg-black/30 border-white/10';

  return (
    <div className={`w-11 h-8 rounded-md border flex items-center justify-center shrink-0 p-0.5 overflow-hidden transition-colors ${bg}`}>
      {iconType === 'title' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="8" y="8" width="20" height="3" rx="1" fill={stroke} />
          <rect x="11" y="14" width="14" height="2" rx="0.5" fill={fill} />
        </svg>
      )}
      {iconType === 'split' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="3" y="4" width="13" height="16" rx="1.5" fill={fill} />
          <rect x="19" y="5" width="14" height="2.5" rx="0.5" fill={stroke} />
          <rect x="19" y="9.5" width="14" height="1.5" rx="0.5" fill={fill} />
          <rect x="19" y="13" width="11" height="1.5" rx="0.5" fill={fill} />
          <rect x="19" y="16.5" width="13" height="1.5" rx="0.5" fill={fill} />
        </svg>
      )}
      {iconType === 'quote' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="2" stroke={stroke} strokeWidth="1" />
          <line x1="6" y1="5" x2="6" y2="19" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="10" y="7" width="20" height="2" rx="0.5" fill={stroke} />
          <rect x="10" y="11" width="17" height="2" rx="0.5" fill={stroke} />
          <rect x="12" y="16" width="10" height="1.5" rx="0.5" fill={fill} />
        </svg>
      )}
      {iconType === 'two-column' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="3" y="4" width="13" height="16" rx="1" fill={fill} />
          <rect x="20" y="4" width="13" height="16" rx="1" fill={fill} />
          <rect x="5" y="6" width="9" height="2" rx="0.5" fill={stroke} />
          <rect x="22" y="6" width="9" height="2" rx="0.5" fill={stroke} />
        </svg>
      )}
      {iconType === 'grid' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="3" y="4" width="9" height="16" rx="1" fill={fill} />
          <rect x="13.5" y="4" width="9" height="16" rx="1" fill={fill} />
          <rect x="24" y="4" width="9" height="16" rx="1" fill={fill} />
        </svg>
      )}
    </div>
  );
}

export const ApplyLayoutDropdown: React.FC<ApplyLayoutDropdownProps> = ({
  activeSlide,
  onApplyLayout,
  className = '',
  variant = 'header'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Determine current active layout match
  const currentMatchedLayout = activeSlide ? PREDEFINED_SLIDE_LAYOUTS.find(layout => {
    if (layout.layoutPreset === activeSlide.layoutPreset) return true;
    if (layout.category === activeSlide.type) return true;
    if (layout.id === 'big-title-centered' && (activeSlide.type === 'cover' || activeSlide.layoutPreset === 'cover')) return true;
    if (layout.id === 'split-image-text' && (activeSlide.type === 'split' || activeSlide.layoutPreset === 'split')) return true;
    if (layout.id === 'quote-highlight' && (activeSlide.type === 'quote' || activeSlide.layoutPreset === 'quote')) return true;
    if (layout.id === 'two-column-compare' && (activeSlide.type === 'two-column' || activeSlide.layoutPreset === 'two-column')) return true;
    if (layout.id === 'feature-grid' && (activeSlide.type === 'lookbook' || activeSlide.layoutPreset === 'lookbook')) return true;
    return false;
  }) : null;

  const handleSelect = useCallback((layoutDef: SlideLayoutDefinition) => {
    onApplyLayout(layoutDef.id);
    setIsOpen(false);
  }, [onApplyLayout]);

  // Styling by variant
  const buttonStyle = variant === 'canvas'
    ? `flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#141519]/90 hover:bg-[#1f2027] text-stone-200 hover:text-white border border-white/10 hover:border-[#c8a97e]/40 transition-all cursor-pointer shadow-sm ${isOpen ? 'ring-1 ring-[#c8a97e] border-[#c8a97e] text-[#c8a97e]' : ''}`
    : `flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all duration-200 cursor-pointer ${
        isOpen
          ? 'bg-[#c8a97e]/20 text-[#f5ede0] border-[#c8a97e] shadow-[0_0_14px_rgba(200,169,126,0.25)] ring-1 ring-[#c8a97e]/40'
          : 'bg-[#16171b] hover:bg-[#202228] border-neutral-800 text-stone-300 hover:text-white'
      }`;

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      {/* Dropdown Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={buttonStyle}
        title="슬라이드 레이아웃 적용 및 자동 재서식화"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <LayoutTemplate className={`w-3.5 h-3.5 ${isOpen || currentMatchedLayout ? 'text-[#c8a97e]' : 'text-stone-400'}`} />
        <span className="font-sans">
          {currentMatchedLayout ? currentMatchedLayout.nameKo : '레이아웃 적용'}
        </span>
        <ChevronDown className={`w-3 h-3 text-stone-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#c8a97e]' : ''}`} />
      </button>

      {/* Floating Menu Modal */}
      {isOpen && (
        <div 
          className="absolute right-0 top-full mt-2 w-80 bg-[#141519]/98 backdrop-blur-2xl border border-neutral-700/80 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_0_1px_rgba(200,169,126,0.2)] p-2 z-50 animate-in fade-in zoom-in-95 duration-150 select-none"
          role="listbox"
          aria-label="사전 정의된 슬라이드 레이아웃 라이브러리"
        >
          {/* Menu Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.08] mb-1.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#c8a97e]" />
              <span className="text-[11px] font-mono tracking-widest text-[#c8a97e] font-semibold uppercase">
                레이아웃 라이브러리 (Layouts)
              </span>
            </div>
            <span className="text-[10px] text-stone-500 font-mono">
              내용 보존 재서식화
            </span>
          </div>

          {/* Layout List */}
          <div className="space-y-1 max-h-[380px] overflow-y-auto pr-0.5 custom-scrollbar">
            {PREDEFINED_SLIDE_LAYOUTS.map((layout) => {
              const isSelected = currentMatchedLayout?.id === layout.id;

              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => handleSelect(layout)}
                  role="option"
                  aria-selected={isSelected}
                  className={`w-full text-left p-2.5 rounded-xl flex items-start gap-3 transition-all duration-150 cursor-pointer group ${
                    isSelected
                      ? 'bg-[#c8a97e]/15 border border-[#c8a97e]/50 shadow-[0_0_12px_rgba(200,169,126,0.15)]'
                      : 'hover:bg-white/[0.06] border border-transparent hover:border-white/10'
                  }`}
                >
                  {/* Miniature Architectural Wireframe */}
                  <LayoutMiniaturePreview iconType={layout.iconType} active={isSelected} />

                  {/* Info Column */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className={`text-xs font-semibold tracking-tight ${isSelected ? 'text-[#f5ede0]' : 'text-stone-200 group-hover:text-white'}`}>
                          {layout.name}
                        </span>
                        <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-white/[0.08] text-stone-400 group-hover:text-stone-300">
                          {layout.badge}
                        </span>
                      </div>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[#c8a97e] shrink-0" strokeWidth={2.5} />
                      )}
                    </div>
                    <p className="text-[11px] text-stone-400 leading-tight font-sans line-clamp-1">
                      {layout.nameKo} — {layout.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Footer Guide */}
          <div className="mt-2 pt-2 border-t border-white/[0.08] px-3 py-1 flex items-center justify-between text-[10px] text-stone-500 font-sans">
            <span>선택 즉시 슬라이드 마크다운이 해당 구조로 자동 재배치됩니다.</span>
          </div>
        </div>
      )}
    </div>
  );
};
