import React, { useState, useEffect, useRef } from 'react';
import { 
  Type, 
  Palette, 
  Columns, 
  Shapes, 
  X, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  Sparkles, 
  ArrowRightLeft, 
  Zap, 
  Play, 
  Square, 
  Download, 
  Maximize2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ThemeId, SlideData, CuratedFontSetId } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { CURATED_FONT_SETS, getCuratedFontSet } from '../utils/typography';
import { EDITORIAL_LAYOUTS } from './LeftSidebar';
import { 
  SLIDE_ICON_LIST, 
  ICON_CATEGORIES, 
  SlideIconSvg, 
  IconCategory,
  SlideIconDefinition 
} from '../utils/slideIcons';

export type TransitionType = 'fade' | 'slide' | 'none';

export interface BottomDockProps {
  currentFontSetId?: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
  currentThemeId?: ThemeId;
  onChangeTheme?: (themeId: ThemeId) => void;
  activeSlide?: SlideData;
  onApplyLayoutToCurrent: (layoutId: string, sampleMarkdown?: string) => void;
  onInsertIcon: (iconId: string) => void;
  currentSlideIdx: number;
  slidesCount: number;
  onPrevSlide: () => void;
  onNextSlide: () => void;
  timerSeconds?: number;
  isTimerRunning?: boolean;
  onToggleTimer?: () => void;
  onResetTimer?: () => void;
  formatTimer?: (seconds: number) => string;
  transitionEffect: TransitionType;
  onChangeTransitionEffect: (effect: TransitionType) => void;
  saveStatus?: string;
  onOpenShortcuts?: () => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onOpenExporter?: () => void;
  onToggleFullscreen?: () => void;
}

type DrawerType = 'typography' | 'theme' | 'layout' | 'transition' | 'icon' | null;

/**
 * Architectural wireframe miniature SVG for each editorial layout
 */
function LayoutWireframe({ id, active }: { id: string; active?: boolean }) {
  const stroke = active ? '#c8a97e' : 'rgba(255,255,255,0.45)';
  const fill = active ? 'rgba(200,169,126,0.28)' : 'rgba(255,255,255,0.12)';

  switch (id) {
    case 'cover':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="8" y="9" width="24" height="3" rx="1" fill={stroke} />
          <rect x="12" y="15" width="16" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'agenda':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="6" y="5" width="12" height="2.5" rx="0.5" fill={stroke} />
          <rect x="6" y="10" width="28" height="2" rx="0.5" fill={fill} />
          <rect x="6" y="14" width="24" height="2" rx="0.5" fill={fill} />
          <rect x="6" y="18" width="26" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'quote':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <path d="M10 8c-1.5 1-2 2.5-2 4h3v4H8v-2c0-3 1.5-5 3-6l-1 0zm6 0c-1.5 1-2 2.5-2 4h3v4h-3v-2c0-3 1.5-5 3-6l-1 0z" fill={stroke} />
          <rect x="18" y="11" width="16" height="2" rx="0.5" fill={fill} />
          <rect x="18" y="15" width="12" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'split':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="6" width="12" height="14" rx="1" fill={fill} />
          <rect x="20" y="7" width="16" height="2" rx="0.5" fill={stroke} />
          <rect x="20" y="11" width="16" height="1.5" rx="0.5" fill={fill} />
          <rect x="20" y="14.5" width="13" height="1.5" rx="0.5" fill={fill} />
          <rect x="20" y="18" width="15" height="1.5" rx="0.5" fill={fill} />
        </svg>
      );
    case 'lookbook':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="6" width="8" height="14" rx="1" fill={fill} />
          <rect x="16" y="6" width="8" height="14" rx="1" fill={fill} />
          <rect x="27" y="6" width="8" height="14" rx="1" fill={fill} />
        </svg>
      );
    case 'visual-split':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="5" width="14" height="16" rx="1" fill={fill} stroke={stroke} strokeWidth="0.8" />
          <rect x="22" y="8" width="14" height="2" rx="0.5" fill={stroke} />
          <rect x="22" y="13" width="13" height="1.5" rx="0.5" fill={fill} />
          <rect x="22" y="17" width="10" height="1.5" rx="0.5" fill={fill} />
        </svg>
      );
    case 'gallery':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="5" width="13" height="7" rx="0.8" fill={fill} />
          <rect x="22" y="5" width="13" height="7" rx="0.8" fill={fill} />
          <rect x="5" y="14" width="13" height="7" rx="0.8" fill={fill} />
          <rect x="22" y="14" width="13" height="7" rx="0.8" fill={fill} />
        </svg>
      );
    case 'two-column':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="6" width="13" height="14" rx="1" fill={fill} />
          <rect x="22" y="6" width="13" height="14" rx="1" fill={fill} />
          <line x1="20" y1="5" x2="20" y2="21" stroke={stroke} strokeWidth="0.8" strokeDasharray="1 1" />
        </svg>
      );
    case 'stats':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="6" y="6" width="12" height="6" rx="0.5" fill={fill} />
          <rect x="22" y="6" width="12" height="6" rx="0.5" fill={fill} />
          <rect x="6" y="14" width="12" height="6" rx="0.5" fill={fill} />
          <rect x="22" y="14" width="12" height="6" rx="0.5" fill={fill} />
        </svg>
      );
    case 'list':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <circle cx="7" cy="8" r="1.5" fill={stroke} />
          <rect x="11" y="7" width="22" height="2" rx="0.5" fill={fill} />
          <circle cx="7" cy="13" r="1.5" fill={stroke} />
          <rect x="11" y="12" width="18" height="2" rx="0.5" fill={fill} />
          <circle cx="7" cy="18" r="1.5" fill={stroke} />
          <rect x="11" y="17" width="24" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'terminal':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <path d="M6 8l3 3-3 3" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="12" y1="14" x2="18" y2="14" stroke={fill} strokeWidth="1.2" />
          <rect x="6" y="17" width="26" height="1.5" rx="0.5" fill={fill} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="6" y="6" width="28" height="14" rx="1" fill={fill} />
        </svg>
      );
  }
}

export function BottomDock({
  currentFontSetId = 'classic-serif',
  onChangeFontSet,
  currentThemeId = 'sacred-ivory',
  onChangeTheme,
  activeSlide,
  onApplyLayoutToCurrent,
  onInsertIcon,
  currentSlideIdx,
  slidesCount,
  onPrevSlide,
  onNextSlide,
  timerSeconds: _timerSeconds,
  isTimerRunning: _isTimerRunning,
  onToggleTimer: _onToggleTimer,
  onResetTimer: _onResetTimer,
  formatTimer: _formatTimer,
  transitionEffect,
  onChangeTransitionEffect,
  saveStatus: _saveStatus = 'saved',
  onOpenShortcuts: _onOpenShortcuts,
  isPlaying = false,
  onTogglePlay,
  onOpenExporter,
  onToggleFullscreen
}: BottomDockProps) {
  const [activeDrawer, setActiveDrawer] = useState<DrawerType>(null);
  const [iconSearchTerm, setIconSearchTerm] = useState('');
  const [selectedIconCategory, setSelectedIconCategory] = useState<IconCategory | 'all'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  const currentTheme = SLIDE_THEMES[currentThemeId] || SLIDE_THEMES['sacred-ivory'];
  const currentFontSet = getCuratedFontSet(currentFontSetId);
  const currentLayoutPreset = EDITORIAL_LAYOUTS.find(l => l.id === activeSlide?.type) || {
    id: activeSlide?.type || 'cover',
    name: '커스텀 레이아웃',
    badge: (activeSlide?.type || 'cover').toUpperCase(),
    sample: ''
  };

  const transitionLabelMap: Record<TransitionType, string> = {
    fade: '페이드',
    slide: '슬라이드',
    none: '즉각'
  };

  // Close drawer on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveDrawer(null);
      }
    };
    if (activeDrawer) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeDrawer]);

  // Close drawer on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeDrawer) {
        e.preventDefault();
        setActiveDrawer(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeDrawer]);

  const handleToggleDrawer = (type: 'typography' | 'theme' | 'layout' | 'transition' | 'icon') => {
    setActiveDrawer(prev => prev === type ? null : type);
  };

  // Filtered icons
  const filteredIcons = SLIDE_ICON_LIST.filter(icon => {
    const matchesCategory = selectedIconCategory === 'all' || icon.category === selectedIconCategory;
    if (!matchesCategory) return false;
    if (!iconSearchTerm.trim()) return true;
    const term = iconSearchTerm.toLowerCase().trim();
    return (
      icon.name.toLowerCase().includes(term) ||
      icon.id.toLowerCase().includes(term) ||
      icon.keywords.some(k => k.toLowerCase().includes(term))
    );
  });

  return (
    <div ref={containerRef} className="relative w-full shrink-0 select-none">
      
      {/* ================= Ultra-Luxury Minimalist Popover Atelier ================= */}
      <AnimatePresence>
        {activeDrawer && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-14 left-2 right-2 sm:left-4 sm:right-4 md:left-1/2 md:-translate-x-1/2 md:w-[740px] lg:w-[800px] max-w-[96vw] z-40 bg-[#0e0f13]/95 backdrop-blur-2xl border border-white/[0.08] rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.85)] p-4 flex flex-col max-h-[340px] overflow-hidden"
          >
            {/* Popover Header: Quiet, Typographic, Editorial */}
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#c8a97e]">
                  {activeDrawer === 'typography' && <Type className="w-3.5 h-3.5" />}
                  {activeDrawer === 'theme' && <Palette className="w-3.5 h-3.5" />}
                  {activeDrawer === 'layout' && <Columns className="w-3.5 h-3.5" />}
                  {activeDrawer === 'transition' && <Sparkles className="w-3.5 h-3.5" />}
                  {activeDrawer === 'icon' && <Shapes className="w-3.5 h-3.5" />}
                </div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-medium tracking-tight text-stone-200">
                    {activeDrawer === 'typography' && 'Typography Atelier'}
                    {activeDrawer === 'theme' && 'Theme Atelier'}
                    {activeDrawer === 'layout' && 'Slide Architecture'}
                    {activeDrawer === 'transition' && 'Transition Motion'}
                    {activeDrawer === 'icon' && 'Symbol Library'}
                  </h3>
                  <span className="text-[11px] text-stone-500 font-normal">
                    {activeDrawer === 'typography' && '· 4대 큐레이션 서체 컬렉션'}
                    {activeDrawer === 'theme' && '· 3대 럭셔리 미니멀리즘 슬라이드 테마'}
                    {activeDrawer === 'layout' && '· 슬라이드 구조 프리셋'}
                    {activeDrawer === 'transition' && '· 전환 애니메이션 모션'}
                    {activeDrawer === 'icon' && '· 벡터 SVG 심볼 라이브러리'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="w-6 h-6 rounded-md flex items-center justify-center text-stone-400 hover:text-stone-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="닫기 (ESC)"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Popover Body: 1. Typography Atelier */}
            {activeDrawer === 'typography' && (
              <div className="flex-1 overflow-y-auto pt-3 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.values(CURATED_FONT_SETS).map((fontSet, idx) => {
                    const isSelected = currentFontSetId === fontSet.id;
                    const romanNum = String(idx + 1).padStart(2, '0');

                    return (
                      <button
                        key={fontSet.id}
                        type="button"
                        onClick={() => {
                          if (onChangeFontSet) {
                            onChangeFontSet(fontSet.id);
                          }
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer relative group flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#c8a97e] bg-[#c8a97e]/[0.08] shadow-[0_0_24px_rgba(200,169,126,0.12)]'
                            : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.12]'
                        }`}
                      >
                        {/* Header: Roman Index + Name */}
                        <div className="flex items-center justify-between w-full mb-2">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-mono text-stone-500 tracking-wider">
                              {romanNum}
                            </span>
                            <span className="font-medium text-stone-200 group-hover:text-stone-100 transition-colors">
                              {fontSet.name.split('(')[0].trim()}
                            </span>
                          </div>
                          {isSelected && (
                            <div className="flex items-center gap-1 text-[10px] font-mono text-[#c8a97e]">
                              <Check className="w-3 h-3" />
                              <span>ACTIVE</span>
                            </div>
                          )}
                        </div>

                        {/* Font Specimen Preview: High-contrast, elegant typography */}
                        <div className="py-2.5 px-3 rounded-lg bg-black/40 border border-white/[0.04] mb-2 select-none">
                          <div 
                            className="text-base text-stone-100 tracking-tight leading-snug truncate"
                            style={{ fontFamily: fontSet.fontFamily }}
                          >
                            {fontSet.previewSpecimen}
                          </div>
                          <div 
                            className="text-xs text-stone-400/80 italic tracking-normal truncate mt-0.5"
                            style={{ fontFamily: fontSet.headingFont }}
                          >
                            {fontSet.englishSpecimen}
                          </div>
                        </div>

                        {/* Quiet Unboxed Metadata */}
                        <div className="flex items-center justify-between text-[10px] text-stone-400 font-mono tracking-tight">
                          <span className="truncate">{fontSet.englishPair}</span>
                          <span className="text-stone-400 uppercase text-[9px] shrink-0 ml-2">
                            {fontSet.badge}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Popover Body: 2. Theme Atelier */}
            {activeDrawer === 'theme' && (
              <div className="flex-1 overflow-y-auto pt-3 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    SLIDE_THEMES['sacred-ivory'],
                    SLIDE_THEMES['calm-monochrome'],
                    SLIDE_THEMES['modern-contemporary']
                  ].map((theme, idx) => {
                    const isSelected = currentThemeId === theme.id;
                    const romanNum = String(idx + 1).padStart(2, '0');
                    const p = theme.previewColors || {
                      bg: '#F8F5EE',
                      card: '#FAF8F3',
                      text: '#1A1C1E',
                      accent: '#B88646'
                    };

                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          if (onChangeTheme) {
                            onChangeTheme(theme.id);
                          }
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                          isSelected
                            ? 'border-[#c8a97e] bg-[#c8a97e]/[0.08] shadow-[0_0_24px_rgba(200,169,126,0.12)]'
                            : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.12]'
                        }`}
                      >
                        <div>
                          {/* Header: Roman Index + Name */}
                          <div className="flex items-center justify-between w-full mb-2">
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <span className="font-mono text-stone-500 tracking-wider">
                                {romanNum}
                              </span>
                              <span className="font-medium text-stone-200 group-hover:text-stone-100 transition-colors truncate max-w-[140px]">
                                {theme.name.split('(')[0].trim()}
                              </span>
                            </div>
                            {isSelected && (
                              <div className="flex items-center gap-1 text-[10px] font-mono text-[#c8a97e]">
                                <Check className="w-3 h-3" />
                                <span>ACTIVE</span>
                              </div>
                            )}
                          </div>

                          {/* Miniature 16:9 Live Preview Card */}
                          <div 
                            className="w-full h-16 rounded-lg p-2.5 flex flex-col justify-between overflow-hidden relative mb-2.5 shadow-sm border border-black/10 select-none"
                            style={{ backgroundColor: p.bg, color: p.text }}
                          >
                            <div className="flex items-center justify-between">
                              <div 
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: p.accent }}
                              />
                              <span 
                                className="text-[9px] font-mono uppercase tracking-wider opacity-60"
                              >
                                {theme.categoryBadge || 'ATELIER'}
                              </span>
                            </div>
                            <div>
                              <div 
                                className="h-1.5 w-16 rounded-full mb-1"
                                style={{ backgroundColor: p.text, opacity: 0.85 }}
                              />
                              <div 
                                className="h-1 w-24 rounded-full"
                                style={{ backgroundColor: p.text, opacity: 0.4 }}
                              />
                            </div>
                          </div>

                          {/* Subtitle & Description */}
                          <p className="text-[11px] text-stone-400 font-normal leading-relaxed line-clamp-2">
                            {theme.description || theme.subtitle}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-stone-500">
                          <span className="truncate">{theme.subtitle?.split('·')[0].trim()}</span>
                          <div className="flex items-center gap-1 shrink-0 ml-1">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.bg, border: '1px solid rgba(255,255,255,0.2)' }} />
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.accent }} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Popover Body: 3. Slide Architecture (Layouts) */}
            {activeDrawer === 'layout' && (
              <div className="flex-1 overflow-y-auto pt-3 custom-scrollbar">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {EDITORIAL_LAYOUTS.map((layout) => {
                    const isSelected = activeSlide?.type === layout.id;

                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() => {
                          onApplyLayoutToCurrent(layout.id, layout.sample);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col items-center text-center gap-2 group ${
                          isSelected
                            ? 'border-[#c8a97e] bg-[#c8a97e]/[0.08] shadow-[0_0_20px_rgba(200,169,126,0.12)]'
                            : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.12]'
                        }`}
                      >
                        {/* Architectural Wireframe Miniature */}
                        <div className="w-full flex items-center justify-center py-1">
                          <LayoutWireframe id={layout.id} active={isSelected} />
                        </div>

                        {/* Clean Layout Label (No code tags) */}
                        <div className="w-full">
                          <div className={`text-[11px] font-medium truncate ${
                            isSelected ? 'text-[#e6cb9f]' : 'text-stone-300 group-hover:text-stone-100'
                          }`}>
                            {layout.name.split('(')[0].trim()}
                          </div>
                          <div className="text-[9px] font-mono text-stone-400 uppercase tracking-wider mt-0.5 truncate">
                            {layout.id}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Popover Body: 3. Transition Motion */}
            {activeDrawer === 'transition' && (
              <div className="flex-1 overflow-y-auto pt-3 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Option 1: Fade */}
                  <button
                    type="button"
                    onClick={() => onChangeTransitionEffect('fade')}
                    className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                      transitionEffect === 'fade'
                        ? 'border-[#c8a97e] bg-[#c8a97e]/[0.08] shadow-[0_0_20px_rgba(200,169,126,0.12)]'
                        : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.12]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-[#c8a97e]" />
                          <span className="text-xs font-semibold text-stone-200">페이드 (Fade)</span>
                        </div>
                        {transitionEffect === 'fade' && (
                          <span className="text-[9px] font-mono text-[#c8a97e] flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> ACTIVE
                          </span>
                        )}
                      </div>

                      {/* Live Motion Visual Preview Box */}
                      <div className="w-full h-12 rounded-lg bg-black/40 border border-white/[0.04] mb-2.5 flex items-center justify-center overflow-hidden">
                        <motion.div 
                          animate={{ opacity: [0.2, 1, 0.2] }}
                          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                          className="flex items-center gap-2"
                        >
                          <div className="w-9 h-6 rounded bg-[#c8a97e]/25 border border-[#c8a97e]/40" />
                          <div className="w-9 h-6 rounded bg-[#c8a97e]/70 border border-[#c8a97e]/90" />
                        </motion.div>
                      </div>

                      <p className="text-[11px] text-stone-400 font-normal leading-relaxed">
                        화면이 부드럽게 스며드는 에디토리얼 기본 전환입니다.
                      </p>
                    </div>

                    <div className="mt-3 text-[10px] font-mono text-stone-400">
                      SOFT DISSOLVE · 0.2s
                    </div>
                  </button>

                  {/* Option 2: Slide */}
                  <button
                    type="button"
                    onClick={() => onChangeTransitionEffect('slide')}
                    className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                      transitionEffect === 'slide'
                        ? 'border-sky-400/80 bg-sky-500/[0.08] shadow-[0_0_20px_rgba(56,189,248,0.12)]'
                        : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.12]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <ArrowRightLeft className="w-3.5 h-3.5 text-sky-400" />
                          <span className="text-xs font-semibold text-stone-200">슬라이드 (Slide)</span>
                        </div>
                        {transitionEffect === 'slide' && (
                          <span className="text-[9px] font-mono text-sky-400 flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> ACTIVE
                          </span>
                        )}
                      </div>

                      {/* Live Motion Visual Preview Box */}
                      <div className="w-full h-12 rounded-lg bg-black/40 border border-white/[0.04] mb-2.5 flex items-center justify-center overflow-hidden">
                        <motion.div 
                          animate={{ x: [-8, 8, -8] }}
                          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                          className="flex items-center gap-1.5"
                        >
                          <div className="w-8 h-6 rounded bg-sky-500/25 border border-sky-500/40" />
                          <div className="w-8 h-6 rounded bg-sky-500/70 border border-sky-500/90" />
                        </motion.div>
                      </div>

                      <p className="text-[11px] text-stone-400 font-normal leading-relaxed">
                        페이지 넘김 방향에 맞춰 수평으로 미끄러집니다.
                      </p>
                    </div>

                    <div className="mt-3 text-[10px] font-mono text-stone-400">
                      HORIZONTAL FLOW · 0.22s
                    </div>
                  </button>

                  {/* Option 3: None (Cut) */}
                  <button
                    type="button"
                    onClick={() => onChangeTransitionEffect('none')}
                    className={`p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                      transitionEffect === 'none'
                        ? 'border-stone-400 bg-white/[0.08] shadow-[0_0_20px_rgba(255,255,255,0.08)]'
                        : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.12]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Zap className="w-3.5 h-3.5 text-stone-300" />
                          <span className="text-xs font-semibold text-stone-200">즉각 전환 (Cut)</span>
                        </div>
                        {transitionEffect === 'none' && (
                          <span className="text-[9px] font-mono text-stone-300 flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> ACTIVE
                          </span>
                        )}
                      </div>

                      {/* Live Motion Visual Preview Box */}
                      <div className="w-full h-12 rounded-lg bg-black/40 border border-white/[0.04] mb-2.5 flex items-center justify-center overflow-hidden">
                        <div className="w-14 h-6 rounded bg-stone-700/40 border border-stone-500/40 flex items-center justify-center font-mono text-[10px] text-stone-300">
                          0ms CUT
                        </div>
                      </div>

                      <p className="text-[11px] text-stone-400 font-normal leading-relaxed">
                        딜레이 없이 화면을 교체하여 신속한 검토에 적합합니다.
                      </p>
                    </div>

                    <div className="mt-3 text-[10px] font-mono text-stone-400">
                      ZERO LATENCY · 0ms
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Popover Body: 4. Symbol Library (Icons) */}
            {activeDrawer === 'icon' && (
              <div className="flex-1 flex flex-col min-h-0 pt-3 gap-2.5">
                {/* Search Bar & Categories */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={iconSearchTerm}
                      onChange={(e) => setIconSearchTerm(e.target.value)}
                      placeholder="심볼 검색 (십자가, 비둘기, 차트, 하트...)"
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-xs text-stone-200 focus:outline-none focus:border-[#c8a97e]/60 font-sans placeholder:text-stone-500"
                    />
                  </div>

                  {/* Clean Category Tabs */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar text-[11px]">
                    {ICON_CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedIconCategory(cat.id)}
                        className={`px-2.5 py-1 rounded-md transition-colors shrink-0 cursor-pointer ${
                          selectedIconCategory === cat.id
                            ? 'text-stone-100 font-medium bg-white/[0.08]'
                            : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {cat.name.replace('&', '·')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Icons Grid with Generous Padding */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 bg-black/30 rounded-xl border border-white/[0.05]">
                  {filteredIcons.length > 0 ? (
                    <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
                      {filteredIcons.map((icon: SlideIconDefinition) => (
                        <button
                          key={icon.id}
                          type="button"
                          onClick={() => {
                            onInsertIcon(icon.id);
                          }}
                          className="p-2 rounded-lg bg-white/[0.02] hover:bg-white/[0.08] border border-transparent hover:border-[#c8a97e]/40 flex flex-col items-center justify-center gap-1 text-stone-300 hover:text-[#c8a97e] transition-all duration-150 cursor-pointer group"
                          title={`:${icon.id}: (${icon.name})`}
                        >
                          <SlideIconSvg id={icon.id} size={20} strokeWidth={1.8} />
                          <span className="text-[9px] text-stone-400 group-hover:text-stone-200 truncate w-full text-center">
                            {icon.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-stone-500 font-normal">
                      검색 조건에 맞는 심볼이 없습니다.
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= Persistent Centered Monolithic Dock Bar (h-12) ================= */}
      <div className="h-12 px-3 sm:px-4 bg-[#0d0e11]/95 backdrop-blur-xl border-t border-white/[0.06] flex items-center justify-center select-none text-xs text-stone-300">
        
        {/* Unified Centered Floating Atelier Island (Textless Pure Icon Buttons) */}
        <div className="flex items-center gap-1 p-1 bg-black/50 backdrop-blur-2xl rounded-full border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
          
          {/* Atelier Tool 1: Typography (Icon Only) */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('typography')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer ${
              activeDrawer === 'typography'
                ? 'bg-white/[0.12] text-[#f5ede0] ring-1 ring-[#c8a97e]/40 shadow-xs'
                : 'text-stone-400 hover:text-stone-100 hover:bg-white/[0.06]'
            }`}
            title={`서체 선택: ${currentFontSet.shortName}`}
            aria-label="서체 선택"
          >
            <Type className="w-4 h-4 text-[#c8a97e]" />
          </button>

          {/* Atelier Tool 2: Theme Palette (Icon Only) */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('theme')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer ${
              activeDrawer === 'theme'
                ? 'bg-white/[0.12] text-[#f5ede0] ring-1 ring-[#c8a97e]/40 shadow-xs'
                : 'text-stone-400 hover:text-stone-100 hover:bg-white/[0.06]'
            }`}
            title={`테마 선택: ${currentTheme.name}`}
            aria-label="미니멀리즘 슬라이드 테마"
          >
            <Palette className="w-4 h-4 text-[#c8a97e]" />
          </button>

          {/* Atelier Tool 3: Layout (Icon Only) */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('layout')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer ${
              activeDrawer === 'layout'
                ? 'bg-white/[0.12] text-[#f5ede0] ring-1 ring-[#c8a97e]/40 shadow-xs'
                : 'text-stone-400 hover:text-stone-100 hover:bg-white/[0.06]'
            }`}
            title={`레이아웃 구조: ${currentLayoutPreset.name}`}
            aria-label="레이아웃 구조"
          >
            <Columns className="w-4 h-4 text-[#c8a97e]" />
          </button>

          {/* Atelier Tool 3: Transition (Icon Only) */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('transition')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer ${
              activeDrawer === 'transition'
                ? 'bg-white/[0.12] text-[#f5ede0] ring-1 ring-[#c8a97e]/40 shadow-xs'
                : 'text-stone-400 hover:text-stone-100 hover:bg-white/[0.06]'
            }`}
            title={`전환 효과: ${transitionLabelMap[transitionEffect] || '즉각'}`}
            aria-label="전환 모션 효과"
          >
            <Sparkles className="w-4 h-4 text-[#c8a97e]" />
          </button>

          {/* Atelier Tool 4: Icon Library (Icon Only) */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('icon')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer ${
              activeDrawer === 'icon'
                ? 'bg-white/[0.12] text-[#f5ede0] ring-1 ring-[#c8a97e]/40 shadow-xs'
                : 'text-stone-400 hover:text-stone-100 hover:bg-white/[0.06]'
            }`}
            title="SVG 심볼 라이브러리"
            aria-label="심볼 라이브러리"
          >
            <Shapes className="w-4 h-4 text-[#c8a97e]" />
          </button>

          {/* Hairline Divider */}
          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5 shrink-0" />

          {/* Slide Navigation Stepper */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onPrevSlide}
              disabled={currentSlideIdx === 0}
              className="w-7 h-7 rounded-full flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-20 transition-all cursor-pointer"
              title="이전 슬라이드 (←)"
              aria-label="이전 슬라이드"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <span className="px-1 text-[11px] font-mono tabular-nums text-stone-400 select-none">
              <span className="text-[#c8a97e] font-medium">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
              <span className="text-stone-600 mx-0.5">/</span>
              <span>{String(slidesCount).padStart(2, '0')}</span>
            </span>

            <button
              type="button"
              onClick={onNextSlide}
              disabled={currentSlideIdx === slidesCount - 1}
              className="w-7 h-7 rounded-full flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-20 transition-all cursor-pointer"
              title="다음 슬라이드 (→)"
              aria-label="다음 슬라이드"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Hairline Divider */}
          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5 shrink-0" />

          {/* Play/Pause (Icon Only) */}
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                isPlaying 
                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40' 
                  : 'text-stone-400 hover:text-white hover:bg-white/[0.06]'
              }`}
              title={isPlaying ? "슬라이드쇼 정지 (Space)" : "슬라이드쇼 재생 (Space)"}
              aria-label={isPlaying ? "슬라이드쇼 정지" : "슬라이드쇼 재생"}
            >
              {isPlaying ? (
                <Square className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              ) : (
                <Play className="w-3.5 h-3.5 text-[#c8a97e] fill-[#c8a97e]" />
              )}
            </button>
          )}

          {/* Export / Share (Icon Only, Luxury Gold Accent) */}
          {onOpenExporter && (
            <button
              type="button"
              onClick={onOpenExporter}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[#c8a97e] hover:bg-[#d8bc93] text-[#0e0f12] shadow-[0_2px_10px_rgba(200,169,126,0.25)] transition-all duration-150 cursor-pointer"
              title="슬라이드 배포 및 내보내기 (E)"
              aria-label="슬라이드 배포 및 내보내기"
            >
              <Download className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          )}

          {/* Fullscreen (Icon Only) */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/[0.06] transition-all cursor-pointer"
              title="전체화면 프레젠테이션 (F / Ctrl+Enter)"
              aria-label="전체화면 프레젠테이션"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}

        </div>

      </div>

    </div>
  );
}
