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
  const stroke = active ? 'var(--studio-accent)' : 'var(--studio-ink-muted)';
  const fill = active ? 'var(--studio-border-strong)' : 'var(--studio-border)';
  const bg = active ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]' : 'bg-[var(--studio-bg)] border-[var(--studio-border)]';

  return (
    <div className={`w-11 h-8 rounded-[2px] border flex items-center justify-center shrink-0 p-1 overflow-hidden transition-colors ${bg}`}>
      {iconType === 'title' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="8" y="8" width="20" height="3" rx="0.5" fill={stroke} />
          <rect x="11" y="14" width="14" height="2" rx="0.5" fill={fill} />
        </svg>
      )}
      {iconType === 'split' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="3" y="4" width="13" height="16" rx="0.5" fill={fill} />
          <rect x="19" y="5" width="14" height="2.5" rx="0.5" fill={stroke} />
          <rect x="19" y="9.5" width="14" height="1.5" rx="0.5" fill={fill} />
          <rect x="19" y="13" width="11" height="1.5" rx="0.5" fill={fill} />
          <rect x="19" y="16.5" width="13" height="1.5" rx="0.5" fill={fill} />
        </svg>
      )}
      {iconType === 'quote' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="1" stroke={stroke} strokeWidth="1" />
          <line x1="6" y1="6" x2="6" y2="18" stroke={stroke} strokeWidth="1" strokeLinecap="round" />
          <rect x="10" y="7" width="20" height="2" rx="0.5" fill={stroke} />
          <rect x="10" y="11" width="17" height="2" rx="0.5" fill={stroke} />
          <rect x="12" y="16" width="10" height="1.5" rx="0.5" fill={fill} />
        </svg>
      )}
      {iconType === 'two-column' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="3" y="4" width="13" height="16" rx="0.5" fill={fill} />
          <rect x="20" y="4" width="13" height="16" rx="0.5" fill={fill} />
          <rect x="5" y="6" width="9" height="2" rx="0.5" fill={stroke} />
          <rect x="22" y="6" width="9" height="2" rx="0.5" fill={stroke} />
        </svg>
      )}
      {iconType === 'grid' && (
        <svg viewBox="0 0 36 24" className="w-full h-full" fill="none">
          <rect x="0.5" y="0.5" width="35" height="23" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="3" y="4" width="9" height="16" rx="0.5" fill={fill} />
          <rect x="13.5" y="4" width="9" height="16" rx="0.5" fill={fill} />
          <rect x="24" y="4" width="9" height="16" rx="0.5" fill={fill} />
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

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

  const buttonStyle = variant === 'canvas'
    ? `flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
        isOpen
          ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-border-strong)] text-[var(--studio-ink)]'
          : 'bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] border-[var(--studio-border)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
      }`
    : `flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
        isOpen
          ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-border-strong)] text-[var(--studio-ink)]'
          : 'bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] border-[var(--studio-border)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
      }`;

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={buttonStyle}
        title="슬라이드 레이아웃 적용 및 자동 재서식화"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <LayoutTemplate className={`w-4 h-4 ${isOpen || currentMatchedLayout ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink-muted)]'}`} strokeWidth={1.6} />
        <span className="font-sans">
          {currentMatchedLayout ? currentMatchedLayout.nameKo : '레이아웃 적용'}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-[var(--studio-ink-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--studio-accent)]' : ''}`} strokeWidth={1.6} />
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-1.5 w-[360px] bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] rounded-[2px] shadow-[0_14px_36px_rgba(0,0,0,0.28)] p-2.5 z-50 select-none"
          role="listbox"
          aria-label="사전 정의된 슬라이드 레이아웃 라이브러리"
        >
          <div className="flex items-center justify-between px-2.5 py-2 mb-1.5 border-b border-[var(--studio-border)]">
            <span className="text-[13px] tracking-wide text-[var(--studio-accent)] font-semibold">
              레이아웃 라이브러리
            </span>
            <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
              내용 보존 재서식화
            </span>
          </div>

          <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-0.5 custom-scrollbar">
            {PREDEFINED_SLIDE_LAYOUTS.map((layout) => {
              const isSelected = currentMatchedLayout?.id === layout.id;

              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => handleSelect(layout)}
                  role="option"
                  aria-selected={isSelected}
                  className={`w-full text-left p-2.5 rounded-[2px] border flex items-start gap-3 transition-colors cursor-pointer group ${
                    isSelected
                      ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-border-strong)]'
                      : 'border-transparent hover:bg-[var(--studio-surface-alt)] hover:border-[var(--studio-border)]'
                  }`}
                >
                  <LayoutMiniaturePreview iconType={layout.iconType} active={isSelected} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className={`text-[14px] font-semibold tracking-tight ${isSelected ? 'text-[var(--studio-ink)]' : 'text-[var(--studio-ink-secondary)] group-hover:text-[var(--studio-ink)]'}`}>
                          {layout.name}
                        </span>
                        <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                          · {layout.badge}
                        </span>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.8} />
                      )}
                    </div>
                    <p className="text-[13px] text-[var(--studio-ink-muted)] leading-relaxed font-sans line-clamp-1">
                      {layout.nameKo} — {layout.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2.5 px-2.5 pb-1 border-t border-[var(--studio-border)] text-[13px] font-medium text-[var(--studio-ink-muted)] font-sans">
            선택 즉시 슬라이드 마크다운이 해당 구조로 자동 재배치됩니다.
          </div>
        </div>
      )}
    </div>
  );
};
