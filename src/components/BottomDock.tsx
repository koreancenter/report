import React, { useState, useEffect, useRef } from 'react';
import { 
  Palette, 
  Columns, 
  Shapes, 
  X, 
  Check, 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  Search,
  Sparkles,
  LayoutTemplate
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ThemeId, SlideData } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { EDITORIAL_LAYOUTS, EditorialLayoutPreset } from './LeftSidebar';
import { 
  SLIDE_ICON_LIST, 
  ICON_CATEGORIES, 
  SlideIconSvg, 
  IconCategory,
  SlideIconDefinition 
} from '../utils/slideIcons';

export interface BottomDockProps {
  currentThemeId: ThemeId;
  onChangeTheme: (themeId: ThemeId) => void;
  activeSlide?: SlideData;
  onApplyLayoutToCurrent: (layoutId: string, sampleMarkdown?: string) => void;
  onInsertIcon: (iconId: string) => void;
  currentSlideIdx: number;
  slidesCount: number;
  onPrevSlide: () => void;
  onNextSlide: () => void;
  timerSeconds: number;
  isTimerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  formatTimer: (seconds: number) => string;
}

type DrawerType = 'theme' | 'layout' | 'icon' | null;

export function BottomDock({
  currentThemeId,
  onChangeTheme,
  activeSlide,
  onApplyLayoutToCurrent,
  onInsertIcon,
  currentSlideIdx,
  slidesCount,
  onPrevSlide,
  onNextSlide,
  timerSeconds,
  isTimerRunning,
  onToggleTimer,
  onResetTimer,
  formatTimer
}: BottomDockProps) {
  const [activeDrawer, setActiveDrawer] = useState<DrawerType>(null);
  const [iconSearchTerm, setIconSearchTerm] = useState('');
  const [selectedIconCategory, setSelectedIconCategory] = useState<IconCategory | 'all'>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  const currentTheme = SLIDE_THEMES[currentThemeId] || SLIDE_THEMES['sacred-ivory'];
  const currentLayoutPreset = EDITORIAL_LAYOUTS.find(l => l.id === activeSlide?.type) || {
    id: activeSlide?.type || 'cover',
    name: '커스텀 레이아웃',
    badge: (activeSlide?.type || 'cover').toUpperCase(),
    sample: ''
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

  // Toggle drawer trigger
  const handleToggleDrawer = (type: 'theme' | 'layout' | 'icon') => {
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
      
      {/* ================= Expandable Floating Drawers ================= */}
      <AnimatePresence>
        {activeDrawer && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute bottom-13 left-2 right-2 sm:left-4 sm:right-4 md:left-1/2 md:-translate-x-1/2 md:w-[760px] lg:w-[840px] max-w-[96vw] z-40 bg-[#131418]/95 backdrop-blur-xl border border-neutral-800 rounded-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] p-4 flex flex-col max-h-[320px] overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-stone-800/70 border border-neutral-700/60 flex items-center justify-center text-[#c8a97e]">
                  {activeDrawer === 'theme' && <Palette className="w-3.5 h-3.5" />}
                  {activeDrawer === 'layout' && <Columns className="w-3.5 h-3.5" />}
                  {activeDrawer === 'icon' && <Shapes className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-stone-100 flex items-center gap-2">
                    {activeDrawer === 'theme' && '프레젠테이션 테마 컬렉션'}
                    {activeDrawer === 'layout' && '현재 슬라이드 레이아웃 프리셋'}
                    {activeDrawer === 'icon' && '슬라이드 벡터 SVG 아이콘'}
                    <span className="text-[10px] text-stone-400 font-mono tracking-wider uppercase">
                      · {activeDrawer.toUpperCase()}
                    </span>
                  </h3>
                  <p className="text-[10px] text-stone-400 mt-0.5 font-normal">
                    {activeDrawer === 'theme' && '원클릭으로 6가지 럭셔리 미니멀리즘 팔레트를 전체 슬라이드에 적용합니다.'}
                    {activeDrawer === 'layout' && '선택한 서식 구조를 활성 슬라이드 마크다운에 즉시 적용합니다.'}
                    {activeDrawer === 'icon' && '클릭하면 현재 슬라이드 본문에 SVG 아이콘 토큰을 삽입합니다.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800/80 transition-colors cursor-pointer"
                title="닫기 (ESC)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body: Drawer A - Theme Selector */}
            {activeDrawer === 'theme' && (
              <div className="flex-1 overflow-y-auto pt-3 custom-scrollbar">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {Object.values(SLIDE_THEMES).slice(0, 6).map((theme) => {
                    const isSelected = currentThemeId === theme.id;
                    const bgHex = theme.bg.match(/#[0-9a-fA-F]{6}/)?.[0] || '#1b1b1b';
                    const accentHex = theme.accent.match(/#[0-9a-fA-F]{6}/)?.[0] || '#c8a97e';

                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          onChangeTheme(theme.id);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative group flex items-start gap-3 ${
                          isSelected
                            ? 'border-[#c8a97e] bg-[#c8a97e]/10 shadow-[0_0_16px_rgba(200,169,126,0.18)] ring-1 ring-[#c8a97e]/30'
                            : 'border-neutral-800 bg-neutral-900/60 hover:bg-neutral-800/50 hover:border-neutral-700'
                        }`}
                      >
                        {/* Theme Swatch Preview */}
                        <div 
                          className="w-7 h-7 rounded-full border border-white/20 flex items-center justify-center overflow-hidden shrink-0 shadow-inner mt-0.5" 
                          style={{ backgroundColor: bgHex }}
                        >
                          <div 
                            className="w-2.5 h-2.5 rounded-full shadow-xs" 
                            style={{ backgroundColor: accentHex }} 
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-stone-100 truncate">
                              {theme.name.split('(')[0].trim()}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 ml-1" />}
                          </div>
                          <div className="text-[10px] text-stone-400 truncate mt-0.5 font-normal">
                            {theme.name.includes('(') ? theme.name.split('(')[1].replace(')', '') : theme.id}
                          </div>
                          <div className="text-[9px] font-mono tracking-widest text-[#c8a97e]/80 uppercase mt-1">
                            {theme.categoryBadge || 'EDITORIAL'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Drawer Body: Drawer B - Layout Selector */}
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
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer relative group flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#c8a97e] bg-[#c8a97e]/10 shadow-[0_0_14px_rgba(200,169,126,0.15)] ring-1 ring-[#c8a97e]/30'
                            : 'border-neutral-800 bg-neutral-900/60 hover:bg-neutral-800/50 hover:border-neutral-700'
                        }`}
                      >
                        <div className="flex items-start justify-between w-full mb-1.5">
                          <span className="text-[9px] font-mono tracking-widest text-[#c8a97e] uppercase">
                            {layout.id}
                          </span>
                          {isSelected && <Check className="w-3 h-3 text-[#c8a97e]" />}
                        </div>

                        <div>
                          <div className="text-xs font-medium text-stone-100 truncate">
                            {layout.name.split('(')[0].trim()}
                          </div>
                          <div className="text-[10px] text-stone-400 font-mono mt-0.5 truncate">
                            &lt;!-- {layout.id} --&gt;
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Drawer Body: Drawer C - SVG Icon Picker */}
            {activeDrawer === 'icon' && (
              <div className="flex-1 flex flex-col min-h-0 pt-3 gap-2.5">
                {/* Search Bar & Category Filters */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={iconSearchTerm}
                      onChange={(e) => setIconSearchTerm(e.target.value)}
                      placeholder="아이콘 검색 (십자가, 비둘기, 차트, 하트...)"
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-stone-200 focus:outline-none focus:border-[#c8a97e]/60 font-sans placeholder:text-stone-500"
                    />
                  </div>

                  {/* Category Pills */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
                    {ICON_CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedIconCategory(cat.id)}
                        className={`px-2 py-1 rounded-md text-[10px] font-medium transition-all shrink-0 cursor-pointer ${
                          selectedIconCategory === cat.id
                            ? 'bg-stone-800 text-stone-100 border border-neutral-700'
                            : 'text-stone-400 hover:text-stone-200 hover:bg-neutral-900/60'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Icons Grid */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-1.5 bg-neutral-900/40 rounded-xl border border-neutral-800/80">
                  {filteredIcons.length > 0 ? (
                    <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
                      {filteredIcons.map((icon: SlideIconDefinition) => (
                        <button
                          key={icon.id}
                          type="button"
                          onClick={() => {
                            onInsertIcon(icon.id);
                          }}
                          className="p-2 rounded-lg bg-neutral-900/80 hover:bg-stone-800 border border-neutral-800 hover:border-[#c8a97e]/50 flex flex-col items-center justify-center gap-1 text-stone-300 hover:text-[#c8a97e] transition-all cursor-pointer group"
                          title={`:${icon.id}: (${icon.name})`}
                        >
                          <SlideIconSvg id={icon.id} size={22} strokeWidth={1.8} />
                          <span className="text-[9px] text-stone-400 group-hover:text-stone-200 truncate w-full text-center">
                            {icon.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-stone-500">
                      검색 결과와 일치하는 아이콘이 없습니다.
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= Persistent Compact Bottom Bar ================= */}
      <div className="h-12 px-3 sm:px-5 bg-[#121316]/95 backdrop-blur-md border-t border-neutral-800 flex items-center justify-between select-none text-xs text-stone-300">
        
        {/* Left Section: Timer & Slide Plate Counter */}
        <div className="flex items-center gap-3">
          {/* Stopwatch Timer */}
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <button 
              type="button"
              onClick={onToggleTimer}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-all cursor-pointer ${
                isTimerRunning 
                  ? 'bg-[#c8a97e]/20 text-[#f5ede0] border border-[#c8a97e]/40 shadow-xs' 
                  : 'text-stone-400 hover:text-stone-200 hover:bg-neutral-800/60'
              }`}
              title={isTimerRunning ? "발표 타이머 일시정지" : "발표 타이머 시작"}
            >
              <Clock className="w-3.5 h-3.5 text-[#c8a97e]" />
              <span className="tabular-nums font-semibold">{formatTimer(timerSeconds)}</span>
            </button>
            {timerSeconds > 0 && (
              <button
                type="button"
                onClick={onResetTimer}
                className="text-[10px] text-stone-400 hover:text-stone-200 px-1 py-0.5 rounded transition-colors cursor-pointer"
                title="타이머 초기화"
              >
                리셋
              </button>
            )}
          </div>

          <div className="hidden sm:block h-3.5 w-px bg-neutral-800" />

          {/* Slide Navigation Index */}
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px] text-stone-400">
            <span className="tracking-wider">PLATE</span>
            <span className="text-[#c8a97e] font-semibold tabular-nums">
              {String(currentSlideIdx + 1).padStart(2, '0')}
            </span>
            <span className="text-stone-600">/</span>
            <span className="tabular-nums">{String(slidesCount).padStart(2, '0')}</span>

            <div className="flex items-center gap-0.5 ml-1">
              <button
                type="button"
                onClick={onPrevSlide}
                disabled={currentSlideIdx === 0}
                className="p-1 rounded hover:bg-neutral-800 disabled:opacity-20 text-stone-400 hover:text-white transition-colors cursor-pointer"
                title="이전 슬라이드 (←)"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onNextSlide}
                disabled={currentSlideIdx === slidesCount - 1}
                className="p-1 rounded hover:bg-neutral-800 disabled:opacity-20 text-stone-400 hover:text-white transition-colors cursor-pointer"
                title="다음 슬라이드 (→)"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Center Section: Core Formatting Triggers */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          
          {/* Trigger 1: Theme Selector Chip */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('theme')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
              activeDrawer === 'theme'
                ? 'bg-stone-800 text-stone-100 border-[#c8a97e]/70 shadow-sm ring-1 ring-[#c8a97e]/20'
                : 'bg-neutral-900/80 hover:bg-stone-800/60 border-neutral-800 text-stone-300 hover:text-stone-100'
            }`}
            title="프레젠테이션 테마 변경"
          >
            <Palette className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span className="hidden md:inline text-stone-400">테마:</span>
            <span className="truncate max-w-[110px] sm:max-w-[130px] font-sans">
              {currentTheme.name.split('(')[0].trim()}
            </span>
          </button>

          {/* Trigger 2: Layout Preset Chip */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('layout')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
              activeDrawer === 'layout'
                ? 'bg-stone-800 text-stone-100 border-[#c8a97e]/70 shadow-sm ring-1 ring-[#c8a97e]/20'
                : 'bg-neutral-900/80 hover:bg-stone-800/60 border-neutral-800 text-stone-300 hover:text-stone-100'
            }`}
            title="현재 슬라이드 레이아웃 변경"
          >
            <Columns className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span className="hidden md:inline text-stone-400">레이아웃:</span>
            <span className="font-mono text-[11px] text-[#c8a97e] uppercase tracking-wide">
              {currentLayoutPreset.badge || currentLayoutPreset.id}
            </span>
          </button>

          {/* Trigger 3: SVG Icon Picker Chip */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('icon')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
              activeDrawer === 'icon'
                ? 'bg-stone-800 text-stone-100 border-[#c8a97e]/70 shadow-sm ring-1 ring-[#c8a97e]/20'
                : 'bg-neutral-900/80 hover:bg-stone-800/60 border-neutral-800 text-stone-300 hover:text-stone-100'
            }`}
            title="슬라이드 SVG 아이콘 라이브러리"
          >
            <Shapes className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span>아이콘</span>
          </button>

        </div>

        {/* Right Section: Keyboard Shortcuts Guide */}
        <div className="hidden lg:flex items-center gap-2.5 text-[10px] text-stone-400 font-sans tracking-wide">
          <span>[←/→] 이동</span>
          <span>[CTRL+ENTER] 전체화면</span>
          <span>[CTRL+S] 저장</span>
        </div>

      </div>

    </div>
  );
}
