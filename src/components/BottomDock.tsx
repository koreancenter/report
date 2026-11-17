import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Maximize2, 
  ArrowUp,
  Zap, 
  Play, 
  Square, 
  Download, 
  Image as ImageIcon,
  Pin,
  Pipette,
  RotateCcw,
  UploadCloud,
  Trash2,
  Loader2,
  Plus,
  RotateCw,
  Layers,
  Gauge,
  Eye,
  Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ThemeId, SlideData, CuratedFontSetId, TransitionType, InsertImageOptions } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { CURATED_FONT_SETS, getCuratedFontSet } from '../utils/typography';
import { EDITORIAL_LAYOUTS } from '../constants/layouts';
import { 
  SLIDE_ICON_LIST, 
  ICON_CATEGORIES, 
  SlideIconSvg, 
  IconCategory, 
  SlideIconDefinition 
} from '../utils/slideIcons';
import { BIBLICAL_IMAGES, BIBLICAL_CATEGORIES, BiblicalImageItem } from '../data/biblicalImages';
import { getComplementaryAccentsForTheme, ComplementaryAccent } from '../utils/themePalettes';
import { batchOptimizeImages, formatBytes } from '../utils/imageUtils';
import { 
  getUserGalleryImages, 
  saveMultipleUserGalleryImages, 
  deleteUserGalleryImage, 
  UserGalleryImage 
} from '../utils/userGalleryStorage';
import { detectMinistryGenre } from '../utils/missionLayoutOptimizer';
import { CustomThemeData } from '../utils/customThemes';
import { getRecommendedFontForTheme } from '../utils/themeFontMatcher';
import { analyzeSlideContent } from '../utils/slideContentAnalyzer';
import { SlideThumbnail } from './SlideThumbnail';

export type { TransitionType };

export interface BottomDockProps {
  slides?: SlideData[];
  onSelectSlide?: (idx: number) => void;
  onAddSlide?: (templateId?: string) => void;
  onAddSlideAfter?: (idx?: number) => void;
  onDuplicateSlide?: (idx?: number, e?: React.MouseEvent) => void;
  onDeleteSlide?: (idx?: number, e?: React.MouseEvent) => void;
  onMoveSlideUp?: (idx?: number, e?: React.MouseEvent) => void;
  onMoveSlideDown?: (idx?: number, e?: React.MouseEvent) => void;
  draggedIdx?: number | null;
  dragOverIdx?: number | null;
  handleDragStart?: (e: React.DragEvent, idx: number) => void;
  handleDragOver?: (e: React.DragEvent, idx: number) => void;
  handleDragEnd?: () => void;
  handleDrop?: (e: React.DragEvent, idx: number) => void;
  isSlidesDrawerOpen?: boolean;
  onToggleSlidesDrawer?: (open: boolean) => void;
  currentFontSetId?: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
  currentThemeId?: ThemeId;
  onChangeTheme?: (themeId: ThemeId) => void;
  customThemes?: CustomThemeData[];
  onOpenCustomThemeModal?: (editingTheme?: CustomThemeData | null) => void;
  onDeleteCustomTheme?: (id: string) => void;
  customAccentColor?: string;
  onChangeAccentColor?: (hex: string) => void;
  activeSlide?: SlideData;
  onApplyLayoutToCurrent: (layoutId: string, sampleMarkdown?: string) => void;
  onAutoOptimizeAll?: () => void;
  onInsertIcon: (iconId: string) => void;
  onInsertImage?: (options: InsertImageOptions) => void;
  isImageDrawerOpen?: boolean;
  onToggleImageDrawer?: (open: boolean) => void;
  onOpenImageGallery?: () => void;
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
  transitionDuration?: number;
  onChangeTransitionDuration?: (duration: number) => void;
  saveStatus?: string;
  onOpenShortcuts?: () => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onOpenExporter?: () => void;
  onToggleFullscreen?: () => void;
  isDimmed?: boolean;
}

type DrawerType = 'slides' | 'typography' | 'theme' | 'palette' | 'layout' | 'transition' | 'icon' | 'image' | null;

/**
 * Architectural wireframe miniature SVG for each editorial layout
 */
function LayoutWireframe({ id, active }: { id: string; active?: boolean }) {
  const stroke = active ? '#DFD6C7' : 'rgba(242,239,233,0.42)';
  const fill = active ? 'rgba(223,214,199,0.28)' : 'rgba(242,239,233,0.12)';

  switch (id) {
    case 'cover':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="8" y="9" width="24" height="3" rx="1" fill={stroke} />
          <rect x="12" y="15" width="16" height="2" rx="0.5" fill={fill} />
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
    case 'content-focus':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="2" stroke={stroke} strokeWidth="1" />
          <rect x="6" y="5" width="16" height="2.5" rx="0.5" fill={stroke} />
          <rect x="6" y="9" width="8" height="1" rx="0.5" fill={stroke} />
          <rect x="6" y="12" width="28" height="1.8" rx="0.5" fill={fill} />
          <rect x="6" y="15" width="26" height="1.8" rx="0.5" fill={fill} />
          <rect x="6" y="18" width="22" height="1.8" rx="0.5" fill={fill} />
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

/**
 * Visual Geometric Icon representing each Transition Animation Style
 * (e.g. Simple square motion for Slide, Circle for Zoom, Layered dissolving square for Fade, etc.)
 */
export function TransitionVisualIcon({ 
  type, 
  className = "w-4 h-4", 
  strokeWidth = 1.4 
}: { 
  type: TransitionType; 
  className?: string; 
  strokeWidth?: number; 
}) {
  switch (type) {
    case 'slide':
      // Simple square motion with horizontal direction track
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="가로 슬라이드 (스퀘어 모션)">
          <path d="M2.5 8.5h4M1.5 12h5M3 15.5h3.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" opacity="0.65" />
          <rect x="8.5" y="4.5" width="12" height="15" rx="2" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'zoom':
      // Concentric circles representing zoom / scale pulse
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="줌 디졸브 (원형 펄스)">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray="3 2" opacity="0.6" />
          <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.25" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'fade':
      // Layered dissolving squares with subtle opacity feather
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="부드러운 페이드 (스퀘어 디졸브)">
          <rect x="4" y="4" width="16" height="16" rx="2.5" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray="2.5 2" opacity="0.5" />
          <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth={strokeWidth * 0.8} />
        </svg>
      );
    case 'rise':
      // Square rising upward with vertical motion track
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="수직 상승 (스퀘어 라이즈)">
          <rect x="5.5" y="4" width="13" height="11" rx="2" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.2" />
          <path d="M12 21v-4m-3.5 2.5l3.5-3 3.5 3" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'flip':
      // 3D revolving square on Y axis
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="3D 플립 (입체 회전)">
          <path d="M7 4h10c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth={strokeWidth * 0.9} fill="currentColor" fillOpacity="0.15" />
          <path d="M12 3.5v17M3.5 9l2.5-2.5-2.5-2.5M20.5 15l-2.5 2.5 2.5 2.5" stroke="currentColor" strokeWidth={strokeWidth * 0.85} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'blur':
      // Luminous aperture / soft blurred orb
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="시네마틱 블러 (포커스 링)">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={1} strokeDasharray="1.5 2.5" opacity="0.5" />
          <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth={strokeWidth * 0.9} fill="currentColor" fillOpacity="0.3" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" fillOpacity="0.8" />
        </svg>
      );
    case 'stack':
      // Overlapping stacked card squares
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="카드 스택 (레이어 덱)">
          <rect x="7.5" y="3.5" width="12" height="12" rx="2" stroke="currentColor" strokeWidth={strokeWidth * 0.8} opacity="0.4" />
          <rect x="4.5" y="7.5" width="12" height="12" rx="2" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'none':
    default:
      // Crisp static square with cut indicator
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="즉각 전환 (직접 전환)">
          <rect x="4.5" y="4.5" width="15" height="15" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
          <line x1="4.5" y1="19.5" x2="19.5" y2="4.5" stroke="currentColor" strokeWidth={strokeWidth * 0.8} strokeDasharray="3 2" opacity="0.5" />
        </svg>
      );
  }
}

interface TransitionGalleryOption {
  id: TransitionType;
  name: string;
  badge: string;
  activeColor: string;
  activeBorder: string;
  activeBg: string;
  activeGlow: string;
}

const TRANSITION_GALLERY_OPTIONS: TransitionGalleryOption[] = [
  {
    id: 'none',
    name: '효과 없음',
    badge: 'Direct Cut',
    activeColor: 'text-[#F2EFE9]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  },
  {
    id: 'fade',
    name: '부드러운 페이드',
    badge: 'Cross Dissolve',
    activeColor: 'text-[#DFD6C7]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  },
  {
    id: 'slide',
    name: '가로 슬라이드',
    badge: 'Horizontal Glide',
    activeColor: 'text-[#DFD6C7]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  },
  {
    id: 'zoom',
    name: '줌 디졸브',
    badge: 'Optical Scale',
    activeColor: 'text-[#DFD6C7]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  },
  {
    id: 'rise',
    name: '수직 상승',
    badge: 'Vertical Rise',
    activeColor: 'text-[#DFD6C7]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  },
  {
    id: 'flip',
    name: '3D 플립',
    badge: 'Spatial Turn',
    activeColor: 'text-[#DFD6C7]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  },
  {
    id: 'blur',
    name: '시네마틱 블러',
    badge: 'Soft Focus',
    activeColor: 'text-[#DFD6C7]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  },
  {
    id: 'stack',
    name: '카드 스택',
    badge: 'Layered Folio',
    activeColor: 'text-[#DFD6C7]',
    activeBorder: 'border-transparent',
    activeBg: 'bg-[#222228]',
    activeGlow: 'shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
  }
];

/**
 * Luxury Horizontal Scroll Shelf with Smooth Mouse Wheel & Vignette Edge Masks
 */
interface HorizontalScrollShelfProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  enableVignette?: boolean;
}

const HorizontalScrollShelf: React.FC<HorizontalScrollShelfProps> = ({
  children,
  className = '',
  enableVignette = true,
  ...props
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 6);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    checkScroll();

    const onWheel = (e: WheelEvent) => {
      // If predominantly vertical scroll, map deltaY to horizontal scroll
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 0) {
          e.preventDefault();
          el.scrollLeft += e.deltaY * 0.95;
          checkScroll();
        }
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll]);

  return (
    <div className="relative flex-1 min-h-0 w-full overflow-hidden flex flex-col justify-center">
      {/* Edge gradient vignette masks for effortless seamless infinity look */}
      {enableVignette && canScrollLeft && (
        <div className="absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-[#0B0B0D] via-[#0B0B0D]/85 to-transparent z-20 pointer-events-none transition-opacity duration-200" />
      )}
      {enableVignette && canScrollRight && (
        <div className="absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-[#0B0B0D] via-[#0B0B0D]/85 to-transparent z-20 pointer-events-none transition-opacity duration-200" />
      )}

      <div
        ref={scrollRef}
        className={`flex items-center gap-3 overflow-x-auto flex-1 min-h-0 luxury-stealth-scroll ${className}`}
        {...props}
      >
        {children}
      </div>
    </div>
  );
};

export function BottomDock({
  slides = [],
  onSelectSlide,
  onAddSlide,
  onAddSlideAfter,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlideUp: _onMoveSlideUp,
  onMoveSlideDown: _onMoveSlideDown,
  draggedIdx,
  dragOverIdx,
  handleDragStart,
  handleDragOver,
  handleDragEnd,
  handleDrop,
  isSlidesDrawerOpen,
  onToggleSlidesDrawer,
  currentFontSetId = 'editorial-minimal',
  onChangeFontSet,
  currentThemeId = 'calm-monochrome',
  onChangeTheme,
  customThemes = [],
  onOpenCustomThemeModal,
  onDeleteCustomTheme,
  customAccentColor,
  onChangeAccentColor,
  activeSlide,
  onApplyLayoutToCurrent,
  onAutoOptimizeAll,
  onInsertIcon,
  onInsertImage,
  isImageDrawerOpen,
  onToggleImageDrawer,
  onOpenImageGallery,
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
  transitionDuration = 0.3,
  onChangeTransitionDuration,
  saveStatus: _saveStatus = 'saved',
  onOpenShortcuts: _onOpenShortcuts,
  isPlaying = false,
  onTogglePlay,
  onOpenExporter,
  onToggleFullscreen,
  isDimmed = false
}: BottomDockProps) {
  const [activeDrawer, setActiveDrawer] = useState<DrawerType>(null);
  const [isPinned, setIsPinned] = useState(false);

  // 실시간 컨텐츠 분석 (텍스트 분량 vs 이미지 밀도 ➔ 본문 집중 / 이미지 갤러리 추천)
  const activeAnalysis = activeSlide 
    ? analyzeSlideContent(activeSlide, currentSlideIdx, slides.length) 
    : null;
  const [iconSearchTerm, setIconSearchTerm] = useState('');
  const [selectedIconCategory, setSelectedIconCategory] = useState<IconCategory>('faith');
  const [selectedImageCategory, setSelectedImageCategory] = useState<string>('all');
  const [userImages, setUserImages] = useState<UserGalleryImage[]>([]);
  const [isOptimizingImages, setIsOptimizingImages] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState<{ current: number; total: number } | null>(null);
  const [isDraggingOverShelf, setIsDraggingOverShelf] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const userImageInputRef = useRef<HTMLInputElement>(null);

  // Sync isSlidesDrawerOpen prop with activeDrawer
  useEffect(() => {
    if (isSlidesDrawerOpen !== undefined) {
      if (isSlidesDrawerOpen) {
        setActiveDrawer('slides');
      } else {
        setActiveDrawer(prev => (prev === 'slides' ? null : prev));
      }
    }
  }, [isSlidesDrawerOpen]);

  // Load user gallery from offline IndexedDB on mount
  useEffect(() => {
    let isMounted = true;
    getUserGalleryImages()
      .then((imgs) => {
        if (isMounted) setUserImages(imgs);
      })
      .catch((err) => console.warn('Failed to load user gallery from IndexedDB:', err));
    return () => {
      isMounted = false;
    };
  }, []);

  const handleUserFilesUpload = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsOptimizingImages(true);
    setOptimizationProgress({ current: 0, total: files.length });

    try {
      // Auto-compress to 16:9 WebP and downscale high-res photos
      const optimized = await batchOptimizeImages(files, (current, total) => {
        setOptimizationProgress({ current, total });
      });

      if (optimized.length > 0) {
        const saved = await saveMultipleUserGalleryImages(optimized);
        setUserImages(prev => [...saved, ...prev]);
        setSelectedImageCategory('user'); // Switch to user gallery tab to immediately preview
      }
    } catch (err) {
      console.error('Error optimizing user images to WebP:', err);
    } finally {
      setIsOptimizingImages(false);
      setOptimizationProgress(null);
      if (userImageInputRef.current) {
        userImageInputRef.current.value = '';
      }
    }
  };

  const handleDeleteUserImage = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteUserGalleryImage(id);
      setUserImages(prev => prev.filter(img => img.id !== id));
    } catch (err) {
      console.error('Failed to delete image:', err);
    }
  };

  // Sync external image drawer trigger
  useEffect(() => {
    if (isImageDrawerOpen) {
      setActiveDrawer('image');
    } else {
      setActiveDrawer(prev => (prev === 'image' ? null : prev));
    }
  }, [isImageDrawerOpen]);

  const customThemeObj = customThemes.find(ct => ct.id === currentThemeId);
  const currentTheme = customThemeObj 
    ? {
        id: customThemeObj.id,
        name: customThemeObj.name,
        bg: `bg-[${customThemeObj.bgHex}]`,
        text: `text-[${customThemeObj.textHex}]`,
        accent: 'text-custom-accent',
        muted: `text-[${customThemeObj.textHex}]/60`,
        fontFamily: '',
        fontClass: '',
        cardBg: `bg-[${customThemeObj.cardHex}]`,
        accentBg: 'bg-custom-accent-subtle',
        accentBorder: 'border-custom-accent-subtle',
        categoryBadge: '사용자 정의',
        previewColors: {
          bg: customThemeObj.bgHex,
          card: customThemeObj.cardHex,
          text: customThemeObj.textHex,
          accent: customThemeObj.accentHex
        },
        accentHex: customThemeObj.accentHex,
        isCustom: true
      }
    : (SLIDE_THEMES[currentThemeId] || SLIDE_THEMES['calm-monochrome']);
  const complementaryAccents = getComplementaryAccentsForTheme(currentThemeId);
  const activeAccentHex = customAccentColor || currentTheme.previewColors?.accent || '#DFD6C7';
  const currentAccent = complementaryAccents.find(a => a.hex.toLowerCase() === activeAccentHex.toLowerCase());
  const currentAccentName = currentAccent ? currentAccent.name : '사용자 조색';

  const currentFontSet = getCuratedFontSet(currentFontSetId);
  const currentLayoutPreset = EDITORIAL_LAYOUTS.find(l => l.id === activeSlide?.type) || {
    id: activeSlide?.type || 'cover',
    name: '커스텀 레이아웃',
    badge: (activeSlide?.type || 'cover').toUpperCase(),
    sample: ''
  };

  const transitionLabelMap: Record<TransitionType, string> = {
    fade: '부드러운 페이드',
    slide: '가로 슬라이드',
    zoom: '줌 디졸브',
    rise: '수직 상승',
    flip: '3D 플립',
    blur: '시네마틱 블러',
    stack: '카드 스택',
    'slide-vertical': '수직 슬라이드',
    none: '효과 없음'
  };

  const handleCloseDrawer = () => {
    setActiveDrawer(null);
    if (isImageDrawerOpen) {
      onToggleImageDrawer?.(false);
    }
  };

  // Close drawer on click outside (respect isPinned)
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (isPinned) return;
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleCloseDrawer();
      }
    };
    if (activeDrawer) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeDrawer, isImageDrawerOpen, isPinned]);

  // Close drawer on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeDrawer) {
        e.preventDefault();
        handleCloseDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeDrawer, isImageDrawerOpen]);

  const handleToggleDrawer = (type: NonNullable<DrawerType>) => {
    const next = activeDrawer === type ? null : type;
    setActiveDrawer(next);
    if (next === 'image') {
      if (!isImageDrawerOpen) {
        onToggleImageDrawer?.(true);
      }
    } else {
      if (isImageDrawerOpen) {
        onToggleImageDrawer?.(false);
      }
    }
    if (type === 'slides') {
      onToggleSlidesDrawer?.(next === 'slides');
    }
  };

  // Filtered icons: category directly defaults to 'faith', no 'all' category
  const filteredIcons = SLIDE_ICON_LIST.filter(icon => {
    if (icon.category !== selectedIconCategory) return false;
    if (!iconSearchTerm.trim()) return true;
    const term = iconSearchTerm.toLowerCase().trim();
    return (
      icon.name.toLowerCase().includes(term) ||
      icon.id.toLowerCase().includes(term) ||
      icon.keywords.some(k => k.toLowerCase().includes(term))
    );
  });

  // Filtered gallery images: clean categories
  const filteredGalleryImages = BIBLICAL_IMAGES.filter(img => {
    if (selectedImageCategory === 'all') return true;
    return img.category === selectedImageCategory;
  });

  // Intelligent Mission Context Analysis for the Active Slide
  const ministryContext = activeSlide ? detectMinistryGenre(activeSlide) : null;

  const handleSelectImage = (img: BiblicalImageItem, mode: 'smart-fit' | 'append' = 'smart-fit') => {
    if (onInsertImage) {
      onInsertImage({ url: img.url, alt: img.title, mode });
    } else if (onOpenImageGallery) {
      onOpenImageGallery();
    }
    if (!isPinned) {
      handleCloseDrawer();
    }
  };

  const handleSelectUserImage = (img: UserGalleryImage, mode: 'smart-fit' | 'append' = 'smart-fit') => {
    if (onInsertImage) {
      onInsertImage({ url: img.dataUrl, alt: img.name, mode });
    }
    if (!isPinned) {
      handleCloseDrawer();
    }
  };

  // Category list including dynamic user gallery count
  const galleryCategories = [
    { id: 'all', label: '전체' },
    { 
      id: 'user', 
      label: userImages.length > 0 ? `내 사진 (${userImages.length})` : '내 사진' 
    },
    ...BIBLICAL_CATEGORIES.filter(c => c.id !== 'all')
  ];

  return (
    <div ref={containerRef} className="relative w-full shrink-0 select-none pointer-events-none">
      
      {/* ================= Centered Floating Editorial Shelf ================= */}
      <AnimatePresence>
        {activeDrawer && (
          <motion.div
            initial={{ y: 16, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto absolute bottom-16 left-4 right-4 max-w-5xl mx-auto z-40 rounded-2xl bg-[#0D0D10]/94 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.72)] ring-1 ring-white/[0.06] px-6 py-4 flex flex-col h-[206px] overflow-hidden"
          >
            {/* Shelf Header: Borderless quiet Korean label + minimal side controls */}
            <div className="flex items-center justify-between pb-2.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-white/[0.04] flex items-center justify-center text-[#DFD6C7]">
                  {activeDrawer === 'slides' && <Layers className="w-3.5 h-3.5" strokeWidth={1.4} />}
                  {activeDrawer === 'typography' && <Type className="w-3.5 h-3.5" strokeWidth={1.4} />}
                  {activeDrawer === 'theme' && <Palette className="w-3.5 h-3.5" strokeWidth={1.4} />}
                  {activeDrawer === 'palette' && <Pipette className="w-3.5 h-3.5" strokeWidth={1.4} />}
                  {activeDrawer === 'layout' && <Columns className="w-3.5 h-3.5" strokeWidth={1.4} />}
                  {activeDrawer === 'transition' && <TransitionVisualIcon type={transitionEffect} className="w-3.5 h-3.5 text-[#DFD6C7]" strokeWidth={1.4} />}
                  {activeDrawer === 'icon' && <Shapes className="w-3.5 h-3.5" strokeWidth={1.4} />}
                  {activeDrawer === 'image' && <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.4} />}
                </div>
                <span className="text-[13px] font-medium text-[#F2EFE9] tracking-[0.01em]">
                  {activeDrawer === 'slides' && `슬라이드 · ${slidesCount}장`}
                  {activeDrawer === 'typography' && '서체 큐레이션'}
                  {activeDrawer === 'theme' && '테마 팔레트'}
                  {activeDrawer === 'palette' && `강조 색조 · ${currentTheme.name.split('(')[0].trim()}`}
                  {activeDrawer === 'layout' && '레이아웃 구성'}
                  {activeDrawer === 'transition' && '장면 전환'}
                  {activeDrawer === 'icon' && '아이콘 라이브러리'}
                  {activeDrawer === 'image' && '사진 라이브러리'}
                </span>
                {activeDrawer === 'slides' && (
                  <span className="hidden sm:inline-block text-[11px] text-[#9E9A92] ml-1 tabular-nums">
                    {String(currentSlideIdx + 1).padStart(2, '0')}번 선택 중
                  </span>
                )}
                {activeDrawer === 'transition' && (
                  <span className="hidden sm:inline-block text-[11px] text-[#DFD6C7] ml-1">
                    · {transitionLabelMap[transitionEffect] || '효과 없음'}
                  </span>
                )}
              </div>

              {/* Side controls: Minimalist borderless icon buttons */}
              <div className="flex items-center gap-2">
                {activeDrawer === 'slides' && (
                  <div className="flex items-center gap-1.5">
                    {onAddSlide && (
                      <button
                        type="button"
                        onClick={() => onAddSlide()}
                        className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer text-[#DFD6C7] bg-[#1C1C22] hover:bg-[#25252C]"
                        title="슬라이드 추가"
                        aria-label="슬라이드 추가"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {activeDrawer === 'transition' && (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#18181D]">
                      <Gauge className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" />
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.05"
                        value={transitionDuration}
                        onChange={(e) => onChangeTransitionDuration?.(parseFloat(e.target.value))}
                        className="w-16 sm:w-24 h-1 bg-[#2A2A32] rounded-lg appearance-none cursor-pointer accent-[#DFD6C7]"
                        title={`전환 속도: ${transitionDuration.toFixed(2)}초`}
                        aria-label="슬라이드 전환 애니메이션 속도"
                      />
                      <span className="text-[11px] font-mono tabular-nums text-[#DFD6C7] min-w-[32px] text-right">
                        {transitionDuration.toFixed(2)}s
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onChangeTransitionEffect?.('none')}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                        transitionEffect === 'none'
                          ? 'bg-[#26262E] text-[#DFD6C7]'
                          : 'text-[#9E9A92] hover:text-[#F2EFE9] bg-[#18181D] hover:bg-[#222229]'
                      }`}
                      title="전환 효과 해제"
                      aria-label="전환 효과 해제"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {activeDrawer === 'image' && (
                  <button
                    type="button"
                    onClick={() => userImageInputRef.current?.click()}
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer text-[#DFD6C7] bg-[#1C1C22] hover:bg-[#25252C]"
                    title="고해상도 사진 등록 (WebP 변환)"
                    aria-label="사진 등록"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                  </button>
                )}

                {activeDrawer === 'palette' && customAccentColor && (
                  <button
                    type="button"
                    onClick={() => onChangeAccentColor?.('')}
                    className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer text-[#DFD6C7] bg-[#18181D] hover:bg-[#222229]"
                    title="테마 기본 색조로 복원"
                    aria-label="기본색 복원"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="w-1 shrink-0" />

                <button
                  type="button"
                  onClick={() => setIsPinned(prev => !prev)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                    isPinned
                      ? 'text-[#DFD6C7] bg-[#24242B]'
                      : 'text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-white/[0.05]'
                  }`}
                  title={isPinned ? "서랍 고정 해제" : "서랍 고정"}
                  aria-label="드로워 고정"
                >
                  <Pin className={`w-3.5 h-3.5 transition-transform ${isPinned ? 'fill-current rotate-45 text-[#DFD6C7]' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-white/[0.05] transition-colors cursor-pointer"
                  title="닫기 (ESC)"
                  aria-label="서랍 닫기"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Shelf Body: 0. 슬라이드 썸네일 (Unboxed Minimalist Poster Strip) */}
            {activeDrawer === 'slides' && (
              <HorizontalScrollShelf className="pt-1 pb-1 gap-4">
                {slides && slides.map((s, idx) => {
                  const isSelected = idx === currentSlideIdx;
                  const isDragging = draggedIdx === idx;
                  const isOver = dragOverIdx === idx;

                  return (
                    <div
                      key={s.id || idx}
                      draggable
                      onDragStart={(e) => handleDragStart?.(e, idx)}
                      onDragOver={(e) => handleDragOver?.(e, idx)}
                      onDragEnd={handleDragEnd}
                      onDrop={(e) => handleDrop?.(e, idx)}
                      onClick={() => onSelectSlide?.(idx)}
                      className={`group relative w-[168px] shrink-0 text-left transition-all duration-200 cursor-pointer flex flex-col gap-2 select-none ${
                        isDragging ? 'opacity-25' : ''
                      } ${isOver ? 'scale-[1.03]' : ''}`}
                      title={`${idx + 1}번 슬라이드: ${s.title || '제목 없음'}`}
                    >
                      {/* Clean 16:9 Poster Tile */}
                      <div
                        className={`relative w-full aspect-video rounded-[4px] overflow-hidden bg-[#09090A] transition-all duration-200 ${
                          isSelected
                            ? 'opacity-100 ring-1 ring-[#DFD6C7]/55 shadow-[0_12px_32px_rgba(0,0,0,0.65)]'
                            : 'opacity-50 group-hover:opacity-95'
                        }`}
                      >
                        <SlideThumbnail
                          slide={s}
                          themeId={currentThemeId as ThemeId}
                          isActive={isSelected}
                          fontSetId={currentFontSetId}
                        />

                        {/* Hover-only Quick Actions */}
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 bg-[#09090A]/80 backdrop-blur-md rounded-md p-0.5">
                          {onDuplicateSlide && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateSlide(idx, e);
                              }}
                              className="p-1 rounded hover:bg-white/[0.12] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors cursor-pointer"
                              title="슬라이드 복제"
                            >
                              <Copy className="w-2.5 h-2.5" />
                            </button>
                          )}
                          {onDeleteSlide && slides.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteSlide(idx, e);
                              }}
                              className="p-1 rounded hover:bg-white/[0.12] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors cursor-pointer"
                              title="슬라이드 삭제"
                            >
                              <Trash2 className="w-2.5 h-2.5" strokeWidth={1.4} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quiet Editorial Caption: Tabular Number + Title */}
                      <div className="flex items-center gap-2 px-0.5 text-[11px] leading-none">
                        <span
                          className={`font-mono tabular-nums shrink-0 transition-colors ${
                            isSelected ? 'text-[#DFD6C7]' : 'text-[#5E5A54] group-hover:text-[#9E9A92]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`truncate transition-colors ${
                            isSelected ? 'text-[#F2EFE9] font-medium' : 'text-[#7D786F] group-hover:text-[#D5D1C8]'
                          }`}
                        >
                          {s.title || '제목 없음'}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* + 새 슬라이드 추가 (Subtle Ghost Frame) */}
                {onAddSlide && (
                  <button
                    type="button"
                    onClick={() => onAddSlide()}
                    className="group w-[148px] shrink-0 text-left transition-all duration-200 cursor-pointer flex flex-col gap-2 focus:outline-none"
                    title="새 슬라이드 추가"
                  >
                    <div className="w-full aspect-video rounded-[4px] bg-white/[0.025] group-hover:bg-white/[0.055] flex items-center justify-center transition-colors">
                      <Plus className="w-4 h-4 text-[#6A665F] group-hover:text-[#DFD6C7] transition-all duration-200 group-hover:scale-110" />
                    </div>
                    <div className="px-0.5 text-[11px] leading-none text-[#6A665F] group-hover:text-[#DFD6C7] transition-colors">
                      새 장면 추가
                    </div>
                  </button>
                )}
              </HorizontalScrollShelf>
            )}

            {/* Shelf Body: 1. 서체 (Minimalist 16:9 Aspect-Video Cards) */}
            {activeDrawer === 'typography' && (
              <HorizontalScrollShelf className="pt-1 pb-1">
                {Object.values(CURATED_FONT_SETS).map((fontSet) => {
                  const isSelected = currentFontSetId === fontSet.id;
                  const cleanName = fontSet.name.split('(')[0].trim();

                  return (
                    <button
                      key={fontSet.id}
                      type="button"
                      onClick={() => onChangeFontSet?.(fontSet.id)}
                      className={`group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden p-3.5 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between focus:outline-none ${
                        isSelected
                          ? 'bg-[#222229] shadow-[0_12px_32px_rgba(0,0,0,0.55)]'
                          : 'bg-[#16161B] hover:bg-[#1E1E24]'
                      }`}
                      title={`${fontSet.name} — ${fontSet.description}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-[10px] text-[#9E9A92] tracking-[0.06em] truncate">
                          {fontSet.englishPair}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0 ml-1.5" />}
                      </div>

                      <div className="my-auto select-none py-1">
                        <div 
                          className="text-base sm:text-lg font-medium text-[#F2EFE9] tracking-tight leading-snug truncate"
                          style={{ fontFamily: fontSet.fontFamily }}
                        >
                          {cleanName}
                        </div>
                        <div 
                          className="text-[11px] text-[#DFD6C7] italic tracking-normal truncate mt-1"
                          style={{ fontFamily: fontSet.headingFont }}
                        >
                          {fontSet.englishSpecimen}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </HorizontalScrollShelf>
            )}

            {/* Shelf Body: 2. 테마 */}
            {activeDrawer === 'theme' && (
              <HorizontalScrollShelf className="pt-1 pb-1">
                {/* 1. 커스텀 테마 만들기 */}
                <button
                  type="button"
                  onClick={() => onOpenCustomThemeModal?.()}
                  className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden bg-[#16161B] hover:bg-[#1E1E25] p-3 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between focus:outline-none"
                  title="나만의 커스텀 테마 생성 및 저장"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] text-[#DFD6C7] tracking-[0.12em]">
                      스튜디오
                    </span>
                    <Plus className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0 transition-transform group-hover:rotate-90 duration-200" />
                  </div>

                  <div className="my-auto select-none py-1">
                    <div className="text-sm font-medium text-[#F2EFE9] tracking-tight leading-snug flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-[#DFD6C7]" />
                      새 테마 만들기
                    </div>
                    <div className="text-[11px] text-[#9E9A92] truncate mt-1">
                      배경·카드·강조색 조합
                    </div>
                  </div>

                  <div className="text-[10px] text-[#9E9A92]">
                    저장 및 바로 적용
                  </div>
                </button>

                {/* 2. 사용자 저장 커스텀 테마들 */}
                {customThemes && customThemes.map((cTheme) => {
                  const isSelected = currentThemeId === cTheme.id;
                  return (
                    <div
                      key={cTheme.id}
                      className={`group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden p-2.5 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-[#222229] shadow-[0_12px_32px_rgba(0,0,0,0.55)]'
                          : 'bg-[#16161B] hover:bg-[#1E1E24]'
                      }`}
                      onClick={() => onChangeTheme?.(cTheme.id)}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-[10px] tracking-[0.08em] text-[#DFD6C7]">
                          사용자 테마
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCustomThemeModal?.(cTheme);
                            }}
                            className="p-1 rounded hover:bg-white/[0.1] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors"
                            title="테마 색상 수정"
                          >
                            <Palette className="w-3 h-3" />
                          </button>
                          {onDeleteCustomTheme && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteCustomTheme(cTheme.id);
                              }}
                              className="p-1 rounded hover:bg-white/[0.1] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors"
                              title="테마 삭제"
                            >
                              <Trash2 className="w-3 h-3" strokeWidth={1.4} />
                            </button>
                          )}
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0 ml-0.5" />}
                        </div>
                      </div>

                      <div className="text-xs font-medium text-[#F2EFE9] truncate mb-1">
                        {cTheme.name}
                      </div>

                      <div 
                        className="w-full h-14 rounded-[4px] p-1.5 flex flex-col justify-between overflow-hidden relative select-none my-auto"
                        style={{ backgroundColor: cTheme.bgHex, color: cTheme.textHex }}
                      >
                        <div className="flex items-center justify-between">
                          <div 
                            className="w-6 h-0.5 rounded-full"
                            style={{ backgroundColor: cTheme.accentHex }}
                          />
                          <div 
                            className="w-10 h-0.5 rounded-full opacity-30"
                            style={{ backgroundColor: cTheme.textHex }}
                          />
                        </div>
                        <div className="space-y-1">
                          <div 
                            className="h-1.5 w-16 rounded-full"
                            style={{ backgroundColor: cTheme.textHex, opacity: 0.85 }}
                          />
                          <div 
                            className="h-1 w-20 rounded-full"
                            style={{ backgroundColor: cTheme.textHex, opacity: 0.4 }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* 3. 큐레이티드 프리셋 테마 전체 */}
                {Object.values(SLIDE_THEMES).map((theme) => {
                  const isSelected = currentThemeId === theme.id;
                  const cleanName = theme.name.split('(')[0].trim();
                  const p = theme.previewColors || {
                    bg: '#0C0C0E',
                    card: '#151518',
                    text: '#F2EFE9',
                    accent: '#DFD6C7'
                  };
                  const recFont = getRecommendedFontForTheme(theme.id);
                  const fontInfo = CURATED_FONT_SETS[recFont.fontSetId];

                  return (
                    <div
                      key={theme.id}
                      onClick={() => onChangeTheme?.(theme.id)}
                      className={`group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden p-2.5 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between focus:outline-none ${
                        isSelected
                          ? 'bg-[#222229] shadow-[0_12px_32px_rgba(0,0,0,0.55)]'
                          : 'bg-[#16161B] hover:bg-[#1E1E24]'
                      }`}
                      title={`${theme.name} — 추천 서체: ${fontInfo?.name || recFont.fontSetId}`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className={`text-xs font-medium truncate ${isSelected ? 'text-[#DFD6C7]' : 'text-[#F2EFE9]'}`}>
                          {cleanName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCustomThemeModal?.({
                                id: `custom-from-${theme.id}`,
                                name: `${cleanName} 커스텀`,
                                bgHex: p.bg,
                                cardHex: p.card,
                                textHex: p.text,
                                accentHex: p.accent,
                                recommendedFontSetId: recFont.fontSetId,
                                createdAt: Date.now()
                              });
                            }}
                            className="p-1 rounded hover:bg-white/[0.1] text-[#9E9A92] hover:text-[#DFD6C7] transition-colors"
                            title="이 테마를 기반으로 색상 & 서체 매칭 수정"
                          >
                            <Palette className="w-3 h-3" />
                          </button>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#DFD6C7] ml-0.5" />}
                        </div>
                      </div>

                      <div 
                        className="w-full h-14 rounded-[4px] p-1.5 flex flex-col justify-between overflow-hidden relative select-none my-auto"
                        style={{ backgroundColor: p.bg, color: p.text }}
                      >
                        <div className="flex items-center justify-between">
                          <div 
                            className="w-6 h-0.5 rounded-full"
                            style={{ backgroundColor: p.accent }}
                          />
                          <div 
                            className="w-10 h-0.5 rounded-full opacity-30"
                            style={{ backgroundColor: p.text }}
                          />
                        </div>
                        <div className="space-y-1">
                          <div 
                            className="h-1.5 w-16 rounded-full"
                            style={{ backgroundColor: p.text, opacity: 0.85 }}
                          />
                          <div 
                            className="h-1 w-24 rounded-full"
                            style={{ backgroundColor: p.text, opacity: 0.4 }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between w-full mt-1 text-[10px]">
                        <span className="text-[#9E9A92] truncate flex items-center gap-1" title={`추천 서체: ${fontInfo?.name}`}>
                          {fontInfo?.shortName.split('(')[0].trim() || '추천 서체'}
                        </span>
                        <div className="flex items-center shrink-0 ml-1">
                          <span 
                            className="w-2 h-2 rounded-full" 
                            style={{ backgroundColor: p.accent }} 
                            title={`테마 강조색: ${p.accent}`} 
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </HorizontalScrollShelf>
            )}

            {/* Shelf Body: 2-B. 동적 보완 악센트 컬러 팔레트 */}
            {activeDrawer === 'palette' && (
              <div className="flex flex-col gap-2 pt-1 flex-1 min-h-0">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 flex-1 min-h-0 items-stretch">
                  {complementaryAccents.map((accent) => {
                    const isSelected = activeAccentHex.toLowerCase() === accent.hex.toLowerCase();

                    return (
                      <button
                        key={accent.id}
                        type="button"
                        onClick={() => onChangeAccentColor?.(accent.hex)}
                        className={`p-3 rounded-xl text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group relative ${
                          isSelected
                            ? 'bg-[#222229] shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
                            : 'bg-[#16161B] hover:bg-[#1E1E24]'
                        }`}
                        title={`${accent.name} (${accent.hex})`}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <div className="flex items-center gap-2">
                            <span 
                              className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110"
                              style={{ backgroundColor: accent.hex }}
                            >
                              {isSelected && <Check className="w-3 h-3 text-[#09090A]" />}
                            </span>
                            <span className="text-[10px] text-[#9E9A92] tracking-[0.06em]">
                              {accent.harmonyType}
                            </span>
                          </div>
                        </div>

                        <div className="my-auto py-1">
                          <div className={`text-xs font-medium tracking-tight truncate ${isSelected ? 'text-[#F2EFE9]' : 'text-[#DFD6C7] group-hover:text-[#F2EFE9]'}`}>
                            {accent.name}
                          </div>
                        </div>

                        <div className="pt-1 flex items-center justify-between font-mono text-[10px] text-[#6A665F]">
                          <span className="uppercase">{accent.hex}</span>
                        </div>
                      </button>
                    );
                  })}

                  {/* 6번째 카드: 정밀 커스텀 조색기 */}
                  <div className="p-3 rounded-xl bg-[#16161B] flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] tracking-[0.08em] text-[#DFD6C7]">
                        직접 조색
                      </span>
                      <Pipette className="w-3.5 h-3.5 text-[#9E9A92]" />
                    </div>

                    <div className="flex items-center gap-2 my-auto">
                      <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 cursor-pointer">
                        <input
                          type="color"
                          value={activeAccentHex}
                          onChange={(e) => onChangeAccentColor?.(e.target.value)}
                          className="absolute -top-3 -left-3 w-14 h-14 cursor-pointer opacity-0"
                          title="자유 색상 선택기"
                        />
                        <div 
                          className="w-full h-full pointer-events-none"
                          style={{ backgroundColor: activeAccentHex }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={activeAccentHex.toUpperCase()}
                          onChange={(e) => {
                            const val = e.target.value.trim();
                            if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                              if (val.length === 7) onChangeAccentColor?.(val);
                            }
                          }}
                          className="w-full bg-[#111114] rounded-md px-1.5 py-1 text-[11px] font-mono text-[#F2EFE9] text-center tracking-wider focus:outline-none"
                          placeholder="#HEX"
                          maxLength={7}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onChangeAccentColor?.('')}
                      className="w-full py-1 rounded-md bg-[#1F1F25] hover:bg-[#282830] text-[10px] text-[#9E9A92] hover:text-[#F2EFE9] text-center transition-colors cursor-pointer"
                    >
                      기본값 복원
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Shelf Body: 3. 레이아웃 */}
            {activeDrawer === 'layout' && (
              <div className="flex flex-col gap-2 pt-0.5 pb-1 flex-1 min-h-0 w-full">
                {activeAnalysis && (
                  <div className="flex items-center justify-between px-1 py-0.5 text-xs shrink-0 select-none">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-3 h-3 text-[#DFD6C7] shrink-0" />
                      <div className="flex items-center gap-1.5 text-[11px] truncate">
                        <span className="text-[#9E9A92] font-sans truncate">{activeAnalysis.reason}</span>
                        <span className="text-[#6A665F]">·</span>
                        <span className="text-[#DFD6C7] font-medium truncate">
                          {activeAnalysis.recommendedLayoutName} 제안
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      {!activeAnalysis.isCurrentLayoutMatching && (
                        <button
                          type="button"
                          onClick={() => onApplyLayoutToCurrent(activeAnalysis.recommendedLayout as string)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer text-[#F2EFE9] bg-white/[0.1] hover:bg-white/[0.16]"
                          title={`현재 슬라이드에 '${activeAnalysis.recommendedLayoutName}' 레이아웃 즉시 적용`}
                        >
                          <Sparkles className="w-2.5 h-2.5" strokeWidth={1.4} />
                          <span>제안 적용</span>
                        </button>
                      )}
                      {onAutoOptimizeAll && (
                        <button
                          type="button"
                          onClick={onAutoOptimizeAll}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer text-[#DFD6C7] bg-[#1A1A20] hover:bg-[#24242B]"
                          title="전체 슬라이드의 텍스트 분량과 이미지를 자동 분석하여 최적 레이아웃으로 일괄 최적화합니다"
                        >
                          <Zap className="w-2.5 h-2.5 text-[#DFD6C7]" />
                          <span>전체 최적화</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <HorizontalScrollShelf className="gap-3 pt-0.5 pb-0.5">
                  {EDITORIAL_LAYOUTS.map((layout) => {
                    const isSelected = activeSlide?.type === layout.id;
                    const isRecommended = activeAnalysis?.recommendedLayout === layout.id;
                    const cleanName = layout.name.split('(')[0].trim();

                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() => onApplyLayoutToCurrent(layout.id, layout.sample)}
                        className={`group relative w-[114px] shrink-0 p-2.5 rounded-lg text-center transition-all duration-150 cursor-pointer flex flex-col items-center justify-center gap-2 h-full ${
                          isSelected
                            ? 'bg-[#222229] shadow-[0_12px_28px_rgba(0,0,0,0.45)]'
                            : isRecommended
                            ? 'bg-[#1A1A21] hover:bg-[#222229]'
                            : 'bg-[#16161B] hover:bg-[#1E1E24]'
                        }`}
                      >
                        <LayoutWireframe id={layout.id} active={isSelected || isRecommended} />
                        <span className={`text-[11px] font-medium truncate w-full ${
                          isSelected ? 'text-[#DFD6C7]' : isRecommended ? 'text-[#F2EFE9]' : 'text-[#9E9A92] group-hover:text-[#F2EFE9]'
                        }`}>
                          {cleanName}
                        </span>
                        {isRecommended && !isSelected && (
                          <span className="text-[9px] text-[#DFD6C7]/80 tracking-[0.08em]">제안</span>
                        )}
                      </button>
                    );
                  })}
                </HorizontalScrollShelf>
              </div>
            )}

            {/* Shelf Body: 4. 전환 갤러리 */}
            {activeDrawer === 'transition' && (
              <HorizontalScrollShelf className="pt-1 pb-1 gap-3">
                {TRANSITION_GALLERY_OPTIONS.map((item) => {
                  const isSelected = transitionEffect === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeTransitionEffect(item.id)}
                      className={`w-[138px] shrink-0 p-3 rounded-lg text-left transition-all duration-150 cursor-pointer flex flex-col justify-between group h-full ${
                        isSelected
                          ? `${item.activeBg} ${item.activeGlow}`
                          : 'bg-[#16161B] hover:bg-[#1E1E24]'
                      }`}
                      title={`${item.name} (${item.badge})`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TransitionVisualIcon 
                            type={item.id} 
                            className={`w-3.5 h-3.5 shrink-0 ${isSelected ? item.activeColor : 'text-[#9E9A92] group-hover:text-[#F2EFE9]'}`} 
                          />
                          <span className={`text-xs font-medium truncate ${isSelected ? 'text-[#F2EFE9]' : 'text-[#9E9A92] group-hover:text-[#F2EFE9]'}`}>
                            {item.name}
                          </span>
                        </div>
                        {isSelected && <Check className={`w-3.5 h-3.5 shrink-0 ${item.activeColor}`} />}
                      </div>

                      <div className="w-full h-16 rounded-md bg-[#0E0E11] flex items-center justify-center overflow-hidden my-auto relative">
                        {item.id === 'slide' && (
                          <div className="w-full h-full flex items-center justify-center relative">
                            <div className="absolute inset-x-3 h-px bg-white/[0.08]" />
                            <motion.div 
                              animate={{ x: [-16, 16, -16] }}
                              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                              className="flex items-center gap-1.5 relative z-10"
                            >
                              <div className="w-6 h-6 rounded-md bg-[#DFD6C7]/20" />
                              <div className="w-6 h-6 rounded-md bg-[#DFD6C7]/85 flex items-center justify-center">
                                <div className="w-2 h-2 rounded-xs bg-[#09090A]" />
                              </div>
                            </motion.div>
                          </div>
                        )}

                        {item.id === 'zoom' && (
                          <div className="w-full h-full flex items-center justify-center">
                            <motion.div 
                              animate={{ scale: [0.72, 1.15, 0.72], opacity: [0.4, 1, 0.4] }}
                              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                              className="flex items-center justify-center"
                            >
                              <div className="w-10 h-10 rounded-full bg-[#DFD6C7]/20 flex items-center justify-center">
                                <div className="w-4 h-4 rounded-full bg-[#DFD6C7]/85" />
                              </div>
                            </motion.div>
                          </div>
                        )}

                        {item.id === 'fade' && (
                          <motion.div 
                            animate={{ opacity: [0.2, 1, 0.2] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                            className="flex items-center gap-2"
                          >
                            <div className="w-8 h-6 rounded bg-[#DFD6C7]/25" />
                            <div className="w-8 h-6 rounded bg-[#DFD6C7]/80" />
                          </motion.div>
                        )}

                        {item.id === 'rise' && (
                          <motion.div 
                            animate={{ y: [7, -7, 7], opacity: [0.35, 1, 0.35] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                            className="flex flex-col items-center gap-1"
                          >
                            <div className="w-10 h-5 rounded bg-[#DFD6C7]/25 flex items-center justify-center">
                              <div className="w-4 h-1.5 rounded-xs bg-[#DFD6C7]/85" />
                            </div>
                            <div className="w-8 h-1 rounded-full bg-[#DFD6C7]/55" />
                          </motion.div>
                        )}

                        {item.id === 'flip' && (
                          <div className="w-full h-full flex items-center justify-center" style={{ perspective: '400px' }}>
                            <motion.div 
                              animate={{ rotateY: [-36, 36, -36], opacity: [0.4, 1, 0.4] }}
                              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                              className="w-10 h-7 rounded bg-[#DFD6C7]/25 flex items-center justify-center"
                            >
                              <div className="w-5 h-3 rounded-xs bg-[#DFD6C7]/75" />
                            </motion.div>
                          </div>
                        )}

                        {item.id === 'blur' && (
                          <motion.div 
                            animate={{ filter: ['blur(5px)', 'blur(0px)', 'blur(5px)'], scale: [0.92, 1.05, 0.92], opacity: [0.35, 1, 0.35] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                            className="flex items-center justify-center"
                          >
                            <div className="w-9 h-9 rounded-full bg-[#DFD6C7]/25 flex items-center justify-center">
                              <div className="w-3.5 h-3.5 rounded-full bg-[#DFD6C7]/90" />
                            </div>
                          </motion.div>
                        )}

                        {item.id === 'stack' && (
                          <motion.div 
                            animate={{ y: [4, -4, 4], scale: [0.92, 1, 0.92] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                            className="relative w-10 h-7"
                          >
                            <div className="absolute inset-0 translate-x-1.5 translate-y-1 rounded bg-[#DFD6C7]/20" />
                            <div className="absolute inset-0 rounded bg-[#DFD6C7]/45 flex items-center justify-center">
                              <div className="w-4 h-2 rounded-xs bg-[#F2EFE9]/85" />
                            </div>
                          </motion.div>
                        )}

                        {item.id === 'none' && (
                          <div className="flex flex-col items-center justify-center gap-1">
                            <div className="w-10 h-6 rounded flex items-center justify-center bg-[#18181D]">
                              <RotateCcw className="w-3.5 h-3.5 text-[#9E9A92]" />
                            </div>
                            <span className="text-[9px] text-[#6A665F]">직접 전환</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-1 flex items-center justify-between text-[10px] text-[#6A665F]">
                        <span>{item.badge}</span>
                      </div>
                    </button>
                  );
                })}
              </HorizontalScrollShelf>
            )}

            {/* Shelf Body: 5. 아이콘 */}
            {activeDrawer === 'icon' && (
              <div className="flex flex-col flex-1 min-h-0 pt-1 gap-2.5">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar text-[11px]">
                    {ICON_CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedIconCategory(cat.id)}
                        className={`px-3 py-1 rounded-lg transition-colors shrink-0 cursor-pointer ${
                          selectedIconCategory === cat.id
                            ? 'text-[#F2EFE9] font-medium bg-white/[0.1]'
                            : 'text-[#8C877E] hover:text-[#F2EFE9] hover:bg-white/[0.04]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-44 sm:w-60 ml-auto shrink-0">
                    <Search className="w-3.5 h-3.5 text-[#6A665F] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={iconSearchTerm}
                      onChange={(e) => setIconSearchTerm(e.target.value)}
                      placeholder="아이콘 검색..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#18181D] text-xs text-[#F2EFE9] focus:outline-none placeholder:text-[#6A665F]"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#141418] rounded-xl p-2.5">
                  {filteredIcons.length > 0 ? (
                    <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 gap-2">
                      {filteredIcons.map((icon: SlideIconDefinition) => (
                        <button
                          key={icon.id}
                          type="button"
                          onClick={() => onInsertIcon(icon.id)}
                          className="p-2 rounded-lg bg-[#1A1A20] hover:bg-[#24242B] flex flex-col items-center justify-center gap-1 text-[#9E9A92] hover:text-[#DFD6C7] transition-all cursor-pointer group"
                          title={icon.name}
                        >
                          <SlideIconSvg id={icon.id} size={18} strokeWidth={1.7} />
                          <span className="text-[9px] text-[#6A665F] group-hover:text-[#F2EFE9] truncate w-full text-center">
                            {icon.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 text-center text-xs text-[#6A665F]">
                      검색 결과가 없습니다.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Shelf Body: 6. 이미지 갤러리 */}
            {activeDrawer === 'image' && (
              <div 
                className="flex flex-col flex-1 min-h-0 pt-1 gap-2 relative"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingOverShelf(true);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setIsDraggingOverShelf(false);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingOverShelf(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleUserFilesUpload(e.dataTransfer.files);
                  }
                }}
              >
                {isDraggingOverShelf && (
                  <div className="absolute inset-0 z-30 bg-[#101013]/95 backdrop-blur-md flex flex-col items-center justify-center rounded-xl m-1 pointer-events-none transition-all">
                    <UploadCloud className="w-8 h-8 text-[#DFD6C7] animate-bounce mb-2" />
                    <span className="text-sm font-medium text-[#F2EFE9]">사진을 여기에 놓으세요</span>
                    <span className="text-xs text-[#9E9A92] mt-0.5">16:9 고해상도 WebP 자동 최적화 등록</span>
                  </div>
                )}

                <input
                  ref={userImageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleUserFilesUpload(e.target.files);
                    }
                  }}
                  className="hidden"
                />

                <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar text-[11px] shrink-0 pb-0.5">
                  {galleryCategories.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedImageCategory(cat.id)}
                      className={`px-3 py-1 rounded-lg transition-colors shrink-0 cursor-pointer ${
                        selectedImageCategory === cat.id
                          ? 'text-[#F2EFE9] font-medium bg-white/[0.1]'
                          : 'text-[#8C877E] hover:text-[#F2EFE9] hover:bg-white/[0.04]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                  {ministryContext && (
                    <div className="ml-auto hidden sm:flex items-center gap-1.5 text-[11px] text-[#9E9A92] shrink-0 select-none">
                      <Sparkles className="w-3 h-3 text-[#DFD6C7]" strokeWidth={1.4} />
                      <span className="text-[#F2EFE9]">{ministryContext.label}</span>
                      <span className="opacity-40">·</span>
                      <span className="text-[#DFD6C7]">{ministryContext.badge}</span>
                    </div>
                  )}
                </div>

                <HorizontalScrollShelf className="pt-1 pb-1">
                  {isOptimizingImages && (
                    <div className="h-full aspect-video shrink-0 rounded-lg bg-[#1A1A20] flex flex-col items-center justify-center gap-1.5 p-3 text-center select-none">
                      <Loader2 className="w-5 h-5 text-[#DFD6C7] animate-spin" strokeWidth={1.4} />
                      <span className="text-xs font-medium text-[#F2EFE9]">
                        WebP 최적화 중 ({optimizationProgress?.current}/{optimizationProgress?.total})
                      </span>
                    </div>
                  )}

                  {(selectedImageCategory === 'all' || selectedImageCategory === 'user') && (
                    userImages.map((img) => (
                      <div
                        key={img.id}
                        className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden bg-[#16161B] transition-all cursor-pointer"
                        title={`${img.name} (${img.width}×${img.height} WebP)`}
                      >
                        <img
                          src={img.thumbUrl || img.dataUrl}
                          alt={img.name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onClick={() => handleSelectUserImage(img, 'smart-fit')}
                        />

                        <button
                          type="button"
                          onClick={(e) => handleDeleteUserImage(e, img.id)}
                          className="absolute top-2 right-2 z-20 w-6 h-6 rounded-md flex items-center justify-center bg-black/75 hover:bg-black/90 text-[#9E9A92] hover:text-[#F2EFE9] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                          title="내 갤러리에서 삭제"
                          aria-label="사진 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.4} />
                        </button>

                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left z-15">
                          <div className="mb-2">
                            <span className="text-xs font-medium text-[#F2EFE9] truncate block">
                              {img.name}
                            </span>
                            <span className="text-[10px] text-[#9E9A92] font-mono truncate block">
                              {img.width}×{img.height} · {formatBytes(img.optimizedSizeBytes)}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 w-full">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectUserImage(img, 'smart-fit');
                              }}
                              className="flex-1 py-1 px-1.5 rounded-md bg-[#F2EFE9] hover:bg-white text-[#09090A] font-medium text-[10px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                              title="현재 슬라이드 내용에 맞게 최적화하여 자동 배치"
                            >
                              <Sparkles className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">맞춤 배치</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectUserImage(img, 'append');
                              }}
                              className="py-1 px-2 rounded-md bg-white/15 hover:bg-white/25 text-[#F2EFE9] text-[10px] transition-colors cursor-pointer shrink-0"
                              title="단순 이미지 삽입"
                            >
                              단순 삽입
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}

                  {selectedImageCategory === 'user' && userImages.length === 0 && !isOptimizingImages && (
                    <div className="flex items-center gap-4 px-6 py-4 rounded-xl bg-[#16161B] text-[#9E9A92] text-xs my-auto mx-auto max-w-md">
                      <div className="w-10 h-10 rounded-full bg-[#1E1E24] flex items-center justify-center text-[#DFD6C7] shrink-0">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col flex-1">
                        <span className="text-[#F2EFE9] font-medium">등록된 사용자 사진이 없습니다</span>
                        <span className="text-[#6A665F] text-[11px] mt-0.5 leading-relaxed">
                          사진을 추가하면 16:9 WebP로 자동 최적화 보관됩니다.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => userImageInputRef.current?.click()}
                        className="px-3.5 py-1.5 rounded-lg bg-[#F2EFE9] hover:bg-white text-[#09090A] font-medium text-xs transition-colors shrink-0 cursor-pointer"
                      >
                        사진 등록
                      </button>
                    </div>
                  )}

                  {selectedImageCategory !== 'user' && (
                    filteredGalleryImages.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => handleSelectImage(img)}
                        className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden bg-[#16161B] transition-all cursor-pointer focus:outline-none"
                        title={`${img.title} (${img.scripture})`}
                      >
                        <img
                          src={img.thumbUrl || img.url}
                          alt={img.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left">
                          <span className="text-xs font-medium text-[#F2EFE9] truncate">
                            {img.title}
                          </span>
                          <span className="text-[10px] text-[#DFD6C7] truncate">
                            {img.scripture}
                          </span>
                        </div>
                      </button>
                    ))
                  )}

                </HorizontalScrollShelf>
              </div>
            )}

          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= Unified Floating Minimal Editorial Toolbar ================= */}
      <div className="group/dock h-14 px-4 sm:px-6 bg-transparent flex items-center justify-center select-none text-xs text-[#8C877E]">
        
        {/* Sleek Floating Monochrome Bar — fades in softly when interacting with canvas */}
        <div
          className={`pointer-events-auto flex items-center gap-0.5 px-2.5 py-1.5 bg-[#111114]/78 group-hover/stage:bg-[#141418]/92 group-hover/dock:bg-[#141418]/95 focus-within:bg-[#141418]/95 backdrop-blur-2xl rounded-2xl shadow-[0_14px_44px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.06] transition-all duration-300 ease-out ${
            activeDrawer
              ? 'opacity-100 translate-y-0 bg-[#141418]/95'
              : isDimmed
              ? 'opacity-15 translate-y-0.5 group-hover/stage:opacity-100 group-hover/stage:translate-y-0 hover:opacity-100 hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0'
              : 'opacity-25 translate-y-0.5 group-hover/stage:opacity-100 group-hover/stage:translate-y-0 hover:opacity-100 hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0'
          }`}
        >
          {/* Unified Slide Quick Actions */}
          {(onAddSlideAfter || onAddSlide) && (
            <button
              type="button"
              onClick={() => (onAddSlideAfter ? onAddSlideAfter(currentSlideIdx) : onAddSlide?.())}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
              title="현재 슬라이드 뒤에 추가"
              aria-label="슬라이드 추가"
            >
              <Plus className="w-4 h-4" strokeWidth={1.4} />
            </button>
          )}

          {onDuplicateSlide && (
            <button
              type="button"
              onClick={(e) => onDuplicateSlide(currentSlideIdx, e)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
              title="현재 슬라이드 복제"
              aria-label="슬라이드 복제"
            >
              <Copy className="w-3.5 h-3.5" strokeWidth={1.4} />
            </button>
          )}

          {onDeleteSlide && slidesCount > 1 && (
            <button
              type="button"
              onClick={(e) => onDeleteSlide(currentSlideIdx, e)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
              title="현재 슬라이드 삭제"
              aria-label="슬라이드 삭제"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.4} />
            </button>
          )}

          <div className="mx-1 shrink-0" />

          {/* Atelier Tool 0: Slide Thumbnails */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('slides')}
            className={`h-8 px-2.5 rounded-xl flex items-center gap-1.5 transition-all duration-200 cursor-pointer ${
              activeDrawer === 'slides'
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
            }`}
            title={`슬라이드 목록 (총 ${slidesCount}장)`}
            aria-label="슬라이드 썸네일"
          >
            <Layers className="w-4 h-4 transition-colors" strokeWidth={1.4} />
            <span className="text-[11px] font-mono tabular-nums opacity-80">{slidesCount}</span>
          </button>

          {/* Atelier Tool 1: Typography */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('typography')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              activeDrawer === 'typography'
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
            }`}
            title={`서체 선택: ${currentFontSet.shortName}`}
            aria-label="서체 선택"
          >
            <Type className="w-4 h-4 transition-colors" strokeWidth={1.4} />
          </button>

          {/* Atelier Tool 2: Theme Palette */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('theme')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              activeDrawer === 'theme'
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
            }`}
            title={`테마 선택: ${currentTheme.name}`}
            aria-label="슬라이드 테마"
          >
            <Palette className="w-4 h-4 transition-colors" strokeWidth={1.4} />
          </button>

          {/* Atelier Tool 2-B: Dynamic Accent Palette */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('palette')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer group ${
              activeDrawer === 'palette'
                ? 'bg-white/[0.1]'
                : 'hover:bg-white/[0.06]'
            }`}
            title={`강조 색조 (${currentAccentName}): ${activeAccentHex}`}
            aria-label="보완 악센트 컬러 선택기"
          >
            <span 
              className={`w-3 h-3 rounded-full transition-transform duration-200 inline-block ring-1 ring-white/15 ${
                activeDrawer === 'palette' ? 'scale-110' : 'group-hover:scale-110'
              }`} 
              style={{ backgroundColor: activeAccentHex }}
            />
          </button>

          {/* Atelier Tool 3: Layout */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('layout')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              activeDrawer === 'layout'
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
            }`}
            title={`레이아웃 구성: ${currentLayoutPreset.name}`}
            aria-label="레이아웃 구조"
          >
            <Columns className="w-4 h-4 transition-colors" strokeWidth={1.4} />
          </button>

          {/* Atelier Tool 4: Transition Gallery */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('transition')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              activeDrawer === 'transition'
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
            }`}
            title={`전환 효과: ${transitionLabelMap[transitionEffect] || '효과 없음'}`}
            aria-label="전환 갤러리"
          >
            <TransitionVisualIcon 
              type={transitionEffect} 
              className="w-4 h-4 transition-colors"
              strokeWidth={1.4}
            />
          </button>

          {/* Atelier Tool 5: Icon Library */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('icon')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              activeDrawer === 'icon'
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
            }`}
            title="심볼 라이브러리"
            aria-label="심볼 라이브러리"
          >
            <Shapes className="w-4 h-4 transition-colors" strokeWidth={1.4} />
          </button>

          {/* Atelier Tool 6: Image Gallery */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('image')}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
              activeDrawer === 'image'
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
            }`}
            title="이미지 라이브러리"
            aria-label="이미지 갤러리"
          >
            <ImageIcon className="w-4 h-4 transition-colors" strokeWidth={1.4} />
          </button>

          <div className="mx-1 shrink-0" />

          {/* Slide Navigation Stepper */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onPrevSlide}
              disabled={currentSlideIdx === 0}
              className="w-7 h-7 rounded-xl flex items-center justify-center text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06] disabled:opacity-20 transition-all duration-200 cursor-pointer"
              title="이전 슬라이드 (←)"
              aria-label="이전 슬라이드"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.4} />
            </button>

            <button
              type="button"
              onClick={() => handleToggleDrawer('slides')}
              className="px-2 py-1 rounded-lg text-[11px] font-mono tabular-nums text-[#8C877E] hover:text-[#F2EFE9] hover:bg-white/[0.05] transition-all duration-200 cursor-pointer select-none"
              title="클릭하여 전체 슬라이드 목록 열기"
            >
              <span className="font-medium text-[#E6E2DA]">
                {String(currentSlideIdx + 1).padStart(2, '0')}
              </span>
              <span className="text-[#55524B] mx-1">/</span>
              <span>{String(slidesCount).padStart(2, '0')}</span>
            </button>

            <button
              type="button"
              onClick={onNextSlide}
              disabled={currentSlideIdx === slidesCount - 1}
              className="w-7 h-7 rounded-xl flex items-center justify-center text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06] disabled:opacity-20 transition-all duration-200 cursor-pointer"
              title="다음 슬라이드 (→)"
              aria-label="다음 슬라이드"
            >
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.4} />
            </button>
          </div>

          <div className="mx-1 shrink-0" />

          {/* Play/Pause */}
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
                isPlaying 
                  ? 'bg-white/[0.12] text-[#F2EFE9]' 
                  : 'text-[#8C877E] hover:text-[#F2EFE9] hover:bg-white/[0.06]'
              }`}
              title={isPlaying ? "슬라이드쇼 정지 (Space)" : "슬라이드쇼 재생 (Space)"}
              aria-label={isPlaying ? "슬라이드쇼 정지" : "슬라이드쇼 재생"}
            >
              {isPlaying ? (
                <Square className="w-3.5 h-3.5" strokeWidth={1.4} />
              ) : (
                <Play className="w-3.5 h-3.5" strokeWidth={1.4} />
              )}
            </button>
          )}

          {/* Export / Share */}
          {onOpenExporter && (
            <button
              type="button"
              onClick={onOpenExporter}
              className="w-8 h-8 rounded-xl flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.14] text-[#DFD6C7] hover:text-[#F2EFE9] transition-all duration-200 cursor-pointer"
              title="슬라이드 배포 및 내보내기 (E)"
              aria-label="슬라이드 배포 및 내보내기"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.4} />
            </button>
          )}

          {/* Fullscreen */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#7D786F] hover:text-[#F2EFE9] hover:bg-white/[0.06] transition-all duration-200 cursor-pointer"
              title="전체화면 프레젠테이션 (F / Ctrl+Enter)"
              aria-label="전체화면 프레젠테이션"
            >
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.4} />
            </button>
          )}

        </div>

      </div>

    </div>
  );
}
