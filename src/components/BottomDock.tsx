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
  ArrowRightLeft,
  Zap,
  Wand2,
  Keyboard,
  Play,
  Square,
  Download,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ThemeId, SlideData } from '../types';
import { SLIDE_THEMES } from '../exporter';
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
  transitionEffect: TransitionType;
  onChangeTransitionEffect: (effect: TransitionType) => void;
  saveStatus?: string;
  onOpenShortcuts?: () => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onOpenExporter?: () => void;
  onToggleFullscreen?: () => void;
}

type DrawerType = 'theme' | 'layout' | 'transition' | 'icon' | null;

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
  formatTimer,
  transitionEffect,
  onChangeTransitionEffect,
  saveStatus = 'saved',
  onOpenShortcuts,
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
  const currentLayoutPreset = EDITORIAL_LAYOUTS.find(l => l.id === activeSlide?.type) || {
    id: activeSlide?.type || 'cover',
    name: '커스텀 레이아웃',
    badge: (activeSlide?.type || 'cover').toUpperCase(),
    sample: ''
  };

  const transitionLabelMap: Record<TransitionType, string> = {
    fade: '페이드',
    slide: '슬라이드',
    none: '없음'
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
  const handleToggleDrawer = (type: 'theme' | 'layout' | 'transition' | 'icon') => {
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
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute bottom-13 left-2 right-2 sm:left-4 sm:right-4 md:left-1/2 md:-translate-x-1/2 md:w-[760px] lg:w-[840px] max-w-[96vw] z-40 bg-[#131418]/95 backdrop-blur-xl border border-neutral-800 rounded-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] p-4 flex flex-col max-h-[320px] overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-stone-800/70 border border-neutral-700/60 flex items-center justify-center text-[#c8a97e]">
                  {activeDrawer === 'theme' && <Palette className="w-3.5 h-3.5" />}
                  {activeDrawer === 'layout' && <Columns className="w-3.5 h-3.5" />}
                  {activeDrawer === 'transition' && <Wand2 className="w-3.5 h-3.5" />}
                  {activeDrawer === 'icon' && <Shapes className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-stone-100 flex items-center gap-2">
                    {activeDrawer === 'theme' && '프레젠테이션 테마 컬렉션'}
                    {activeDrawer === 'layout' && '현재 슬라이드 레이아웃 프리셋'}
                    {activeDrawer === 'transition' && '슬라이드 전환 애니메이션 효과'}
                    {activeDrawer === 'icon' && '슬라이드 벡터 SVG 아이콘'}
                    <span className="text-[10px] text-stone-400 font-mono tracking-wider uppercase">
                      · {activeDrawer.toUpperCase()}
                    </span>
                  </h3>
                  <p className="text-[10px] text-stone-400 mt-0.5 font-normal">
                    {activeDrawer === 'theme' && '원클릭으로 6가지 럭셔리 미니멀리즘 팔레트를 전체 슬라이드에 적용합니다.'}
                    {activeDrawer === 'layout' && '선택한 서식 구조를 활성 슬라이드 마크다운에 즉시 적용합니다.'}
                    {activeDrawer === 'transition' && '슬라이드 전환 시 부드러운 시각 효과를 선택합니다 (페이드, 슬라이드, 없음).'}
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

            {/* Drawer Body: Drawer C - Transition Effect Selector */}
            {activeDrawer === 'transition' && (
              <div className="flex-1 overflow-y-auto pt-3 custom-scrollbar flex flex-col gap-3">
                {/* Fast Segmented Bar with Icons & Label Indicators */}
                <div className="flex items-center gap-1.5 p-1 bg-neutral-900/90 rounded-xl border border-neutral-800/80 shrink-0">
                  <span className="text-[11px] text-stone-400 font-mono px-2.5 shrink-0 hidden sm:inline">
                    빠른 선택:
                  </span>
                  
                  {/* Fade Tab */}
                  <button
                    type="button"
                    onClick={() => onChangeTransitionEffect('fade')}
                    className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      transitionEffect === 'fade'
                        ? 'bg-[#c8a97e]/20 text-[#f5ede0] border border-[#c8a97e]/40 shadow-xs'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-neutral-800/50'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#c8a97e]" />
                    <span>페이드</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono tracking-wider uppercase bg-[#c8a97e]/25 text-[#e6cb9f] border border-[#c8a97e]/40">
                      FADE
                    </span>
                  </button>

                  {/* Slide Tab */}
                  <button
                    type="button"
                    onClick={() => onChangeTransitionEffect('slide')}
                    className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      transitionEffect === 'slide'
                        ? 'bg-sky-500/20 text-sky-100 border border-sky-500/40 shadow-xs'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-neutral-800/50'
                    }`}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-sky-400" />
                    <span>슬라이드</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono tracking-wider uppercase bg-sky-500/20 text-sky-300 border border-sky-500/40">
                      SLIDE
                    </span>
                  </button>

                  {/* None Tab */}
                  <button
                    type="button"
                    onClick={() => onChangeTransitionEffect('none')}
                    className={`flex-1 flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      transitionEffect === 'none'
                        ? 'bg-stone-700/40 text-stone-100 border border-stone-600/60 shadow-xs'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-neutral-800/50'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 text-stone-300" />
                    <span>없음</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono tracking-wider uppercase bg-neutral-800 text-stone-300 border border-neutral-700">
                      NONE
                    </span>
                  </button>
                </div>

                {/* Detailed 3-Option Cards with Icon Previews and Label Indicators */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Option 1: Fade */}
                  <button
                    type="button"
                    onClick={() => {
                      onChangeTransitionEffect('fade');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative group flex flex-col justify-between ${
                      transitionEffect === 'fade'
                        ? 'border-[#c8a97e] bg-[#c8a97e]/10 shadow-[0_0_18px_rgba(200,169,126,0.18)] ring-1 ring-[#c8a97e]/30'
                        : 'border-neutral-800 bg-neutral-900/60 hover:bg-neutral-800/50 hover:border-neutral-700'
                    }`}
                  >
                    {/* Header: Icon Preview & Title + Label Indicator */}
                    <div className="flex items-start justify-between w-full mb-2.5">
                      <div className="flex items-center gap-2.5">
                        {/* Small Icon Preview Box */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                          transitionEffect === 'fade'
                            ? 'bg-[#c8a97e]/20 text-[#c8a97e] border border-[#c8a97e]/40 shadow-xs'
                            : 'bg-stone-800/80 text-[#c8a97e]/70 border border-neutral-700/60 group-hover:border-[#c8a97e]/40'
                        }`}>
                          <Sparkles className="w-4 h-4" />
                        </div>
                        
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-stone-100">페이드</span>
                            {/* Label Indicator next to option */}
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-medium tracking-wide bg-[#c8a97e]/20 text-[#e8cc9e] border border-[#c8a97e]/40">
                              FADE · 0.2s
                            </span>
                          </div>
                          <span className="text-[10px] text-stone-400 font-sans">부드러운 크로스페이드</span>
                        </div>
                      </div>

                      {transitionEffect === 'fade' && (
                        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#c8a97e]/15 text-[#c8a97e] text-[10px] font-mono border border-[#c8a97e]/30">
                          <Check className="w-3 h-3" />
                          <span>선택됨</span>
                        </div>
                      )}
                    </div>

                    {/* Small Visual Animation Preview Mockup */}
                    <div className="w-full h-11 rounded-lg bg-black/40 border border-white/[0.06] p-2 flex items-center justify-between overflow-hidden relative mb-2">
                      <div className="flex items-center gap-1.5 text-[10px] text-[#c8a97e] font-mono">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#c8a97e] animate-ping" />
                        <span>Dissolve</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-8 h-6 rounded bg-[#c8a97e]/30 border border-[#c8a97e]/50 opacity-40" />
                        <div className="w-8 h-6 rounded bg-[#c8a97e]/60 border border-[#c8a97e]/80 shadow-xs" />
                      </div>
                      <div className="text-[9px] font-mono text-stone-400">0.2s EASE</div>
                    </div>

                    <p className="text-[11px] text-stone-400 leading-relaxed">
                      화면이 자연스럽게 스며들듯 전환됩니다. 럭셔리 미니멀리즘 프레젠테이션의 권장 기본값입니다.
                    </p>
                    
                    <div className="mt-2.5 flex items-center justify-between text-[9px] font-mono tracking-widest text-[#c8a97e] uppercase">
                      <span>RECOMMENDED</span>
                      <span>SMOOTH BLEND</span>
                    </div>
                  </button>

                  {/* Option 2: Slide */}
                  <button
                    type="button"
                    onClick={() => {
                      onChangeTransitionEffect('slide');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative group flex flex-col justify-between ${
                      transitionEffect === 'slide'
                        ? 'border-sky-500/80 bg-sky-500/10 shadow-[0_0_18px_rgba(56,189,248,0.18)] ring-1 ring-sky-500/30'
                        : 'border-neutral-800 bg-neutral-900/60 hover:bg-neutral-800/50 hover:border-neutral-700'
                    }`}
                  >
                    {/* Header: Icon Preview & Title + Label Indicator */}
                    <div className="flex items-start justify-between w-full mb-2.5">
                      <div className="flex items-center gap-2.5">
                        {/* Small Icon Preview Box */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                          transitionEffect === 'slide'
                            ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40 shadow-xs'
                            : 'bg-stone-800/80 text-sky-400/70 border border-neutral-700/60 group-hover:border-sky-500/40'
                        }`}>
                          <ArrowRightLeft className="w-4 h-4" />
                        </div>
                        
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-stone-100">슬라이드</span>
                            {/* Label Indicator next to option */}
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-medium tracking-wide bg-sky-500/15 text-sky-300 border border-sky-500/30">
                              SLIDE · HORIZONTAL
                            </span>
                          </div>
                          <span className="text-[10px] text-stone-400 font-sans">수평 모션 슬라이딩</span>
                        </div>
                      </div>

                      {transitionEffect === 'slide' && (
                        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[10px] font-mono border border-sky-500/30">
                          <Check className="w-3 h-3" />
                          <span>선택됨</span>
                        </div>
                      )}
                    </div>

                    {/* Small Visual Animation Preview Mockup */}
                    <div className="w-full h-11 rounded-lg bg-black/40 border border-white/[0.06] p-2 flex items-center justify-between overflow-hidden relative mb-2">
                      <div className="flex items-center gap-1.5 text-[10px] text-sky-400 font-mono">
                        <ArrowRightLeft className="w-3 h-3 text-sky-400" />
                        <span>Left / Right</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-7 h-5 rounded bg-sky-500/20 border border-sky-500/40 -translate-x-1" />
                        <span className="text-[10px] text-sky-400">→</span>
                        <div className="w-7 h-5 rounded bg-sky-500/60 border border-sky-500/80 shadow-xs translate-x-0.5" />
                      </div>
                      <div className="text-[9px] font-mono text-stone-400">0.22s FLOW</div>
                    </div>

                    <p className="text-[11px] text-stone-400 leading-relaxed">
                      페이지 넘김 방향에 맞춰 좌우로 미끄러지는 역동적인 애니메이션 효과를 부여합니다.
                    </p>
                    
                    <div className="mt-2.5 flex items-center justify-between text-[9px] font-mono tracking-widest text-sky-400 uppercase">
                      <span>HORIZONTAL FLOW</span>
                      <span>INERTIA EASE</span>
                    </div>
                  </button>

                  {/* Option 3: None */}
                  <button
                    type="button"
                    onClick={() => {
                      onChangeTransitionEffect('none');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative group flex flex-col justify-between ${
                      transitionEffect === 'none'
                        ? 'border-stone-400 bg-stone-700/20 shadow-[0_0_18px_rgba(255,255,255,0.1)] ring-1 ring-stone-400/30'
                        : 'border-neutral-800 bg-neutral-900/60 hover:bg-neutral-800/50 hover:border-neutral-700'
                    }`}
                  >
                    {/* Header: Icon Preview & Title + Label Indicator */}
                    <div className="flex items-start justify-between w-full mb-2.5">
                      <div className="flex items-center gap-2.5">
                        {/* Small Icon Preview Box */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                          transitionEffect === 'none'
                            ? 'bg-stone-700/50 text-stone-100 border border-stone-500/50 shadow-xs'
                            : 'bg-stone-800/80 text-stone-400 border border-neutral-700/60 group-hover:border-stone-500/40'
                        }`}>
                          <Zap className="w-4 h-4" />
                        </div>
                        
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-stone-100">없음</span>
                            {/* Label Indicator next to option */}
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-medium tracking-wide bg-neutral-800 text-stone-300 border border-neutral-700">
                              NONE · 0ms
                            </span>
                          </div>
                          <span className="text-[10px] text-stone-400 font-sans">즉각 화면 교체</span>
                        </div>
                      </div>

                      {transitionEffect === 'none' && (
                        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-stone-700/30 text-stone-200 text-[10px] font-mono border border-stone-600/40">
                          <Check className="w-3 h-3" />
                          <span>선택됨</span>
                        </div>
                      )}
                    </div>

                    {/* Small Visual Animation Preview Mockup */}
                    <div className="w-full h-11 rounded-lg bg-black/40 border border-white/[0.06] p-2 flex items-center justify-between overflow-hidden relative mb-2">
                      <div className="flex items-center gap-1.5 text-[10px] text-stone-300 font-mono">
                        <Zap className="w-3 h-3 text-stone-400" />
                        <span>Instant Cut</span>
                      </div>
                      <div className="w-12 h-6 rounded bg-stone-700/50 border border-stone-500/50 flex items-center justify-center text-[9px] font-mono text-stone-200">
                        ⚡ 0ms
                      </div>
                      <div className="text-[9px] font-mono text-stone-400">NO DELAY</div>
                    </div>

                    <p className="text-[11px] text-stone-400 leading-relaxed">
                      애니메이션 딜레이 없이 0ms 즉시 화면을 교체합니다. 속도감 있는 발표 및 빠른 리허설에 적합합니다.
                    </p>
                    
                    <div className="mt-2.5 flex items-center justify-between text-[9px] font-mono tracking-widest text-stone-300 uppercase">
                      <span>ZERO LATENCY</span>
                      <span>INSTANT CUT</span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Drawer Body: Drawer D - SVG Icon Picker */}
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

      {/* ================= Unified Persistent Bottom Bar (h-12) ================= */}
      <div className="h-12 px-3 sm:px-4 bg-[#121316]/95 backdrop-blur-md border-t border-neutral-800 flex items-center justify-between select-none text-xs text-stone-300 shadow-xs">
        
        {/* Left Section: Timer & Auto-Save Status */}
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

          {/* Auto-Save Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-stone-400 font-sans">
            <span 
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                saveStatus === 'saving' ? 'bg-[#c8a97e] animate-pulse' : 'bg-emerald-400/80'
              }`} 
            />
            <span className="opacity-80">
              {saveStatus === 'saving' ? '저장 중' : '저장됨'}
            </span>
          </div>
        </div>

        {/* Center Section: Core Formatting & Animation Triggers */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          
          {/* Trigger 1: Theme Chip */}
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
            <span className="hidden md:inline text-stone-400 font-normal">테마:</span>
            <span className="truncate max-w-[100px] sm:max-w-[120px] font-sans">
              {currentTheme.name.split('(')[0].trim()}
            </span>
          </button>

          {/* Trigger 2: Layout Chip */}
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
            <span className="hidden md:inline text-stone-400 font-normal">레이아웃:</span>
            <span className="font-mono text-[11px] text-[#c8a97e] uppercase tracking-wide">
              {currentLayoutPreset.badge || currentLayoutPreset.id}
            </span>
          </button>

          {/* Trigger 3: Slide Transition Animation Chip with Icon Preview & Label Indicator */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('transition')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
              activeDrawer === 'transition'
                ? 'bg-stone-800 text-stone-100 border-[#c8a97e]/70 shadow-sm ring-1 ring-[#c8a97e]/20'
                : 'bg-neutral-900/80 hover:bg-stone-800/60 border-neutral-800 text-stone-300 hover:text-stone-100'
            }`}
            title="슬라이드 전환 애니메이션 효과 (페이드, 슬라이드, 없음)"
          >
            {/* Small Icon Preview for active transition */}
            {transitionEffect === 'fade' && <Sparkles className="w-3.5 h-3.5 text-[#c8a97e]" />}
            {transitionEffect === 'slide' && <ArrowRightLeft className="w-3.5 h-3.5 text-sky-400" />}
            {transitionEffect === 'none' && <Zap className="w-3.5 h-3.5 text-stone-400" />}

            <span className="hidden md:inline text-stone-400 font-normal">전환:</span>
            <span className="font-sans text-stone-200">
              {transitionLabelMap[transitionEffect] || '없음'}
            </span>

            {/* Small Label Indicator Badge */}
            <span className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded border hidden sm:inline-block ${
              transitionEffect === 'fade'
                ? 'bg-[#c8a97e]/20 text-[#e6cb9f] border-[#c8a97e]/40'
                : transitionEffect === 'slide'
                ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                : 'bg-neutral-800 text-stone-300 border-neutral-700'
            }`}>
              {transitionEffect.toUpperCase()}
            </span>
          </button>

          {/* Trigger 4: SVG Icon Picker Chip */}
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
            <span className="hidden sm:inline">아이콘</span>
          </button>

        </div>

        {/* Right Section: Slide Navigation Counter & Shortcuts */}
        <div className="flex items-center gap-2 font-mono text-[11px]">
          {/* Slide Navigation Index */}
          <div className="flex items-center gap-1 text-stone-400">
            <span className="tracking-wider hidden sm:inline">PLATE</span>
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

          {/* Presentation Play Trigger */}
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                isPlaying 
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-xs' 
                  : 'bg-stone-800/80 hover:bg-stone-700 text-stone-200 hover:text-white border border-neutral-700/60 hover:border-[#c8a97e]/40'
              }`}
              title={isPlaying ? "슬라이드쇼 정지 (Space)" : "슬라이드쇼 재생 (Space)"}
            >
              {isPlaying ? (
                <Square className="w-3 h-3 text-rose-400 fill-rose-400" />
              ) : (
                <Play className="w-3 h-3 text-[#c8a97e] fill-[#c8a97e]" />
              )}
              <span className="text-[11px] font-sans font-medium">{isPlaying ? '정지' : '재생'}</span>
            </button>
          )}

          {/* Primary Highlighted Action: [ 배포 (Share / Export) ] */}
          {onOpenExporter && (
            <button
              type="button"
              onClick={onOpenExporter}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#c8a97e] hover:bg-[#d4b992] text-[#0e0f12] font-semibold text-xs tracking-wide shadow-[0_2px_12px_rgba(200,169,126,0.22)] cursor-pointer"
              title="슬라이드 내보내기 & 영구 배포 (단축키: E)"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="font-sans font-semibold">배포</span>
            </button>
          )}

          {/* Fullscreen Button */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-1 rounded-md bg-stone-800/80 hover:bg-stone-700 border border-neutral-700/60 text-stone-300 hover:text-white cursor-pointer"
              title="전체화면 프레젠테이션 (F / Ctrl+Enter)"
              aria-label="전체화면"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Quick Shortcuts Guide Trigger */}
          {onOpenShortcuts && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-neutral-900/90 hover:bg-stone-800 border border-neutral-800 text-stone-400 hover:text-stone-200 transition-colors cursor-pointer text-[10px]"
              title="단축키 가이드 보기 (?)"
            >
              <Keyboard className="w-3 h-3 text-[#c8a97e]" />
              <span>단축키</span>
              <kbd className="font-mono text-[9px] text-[#c8a97e] bg-stone-900 px-1 py-0.2 rounded border border-neutral-700/60">?</kbd>
            </button>
          )}
        </div>

      </div>

    </div>
  );
}
