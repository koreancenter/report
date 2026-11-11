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
  onOpenAgendaGenerator?: () => void;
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
}

type DrawerType = 'slides' | 'typography' | 'theme' | 'palette' | 'layout' | 'transition' | 'icon' | 'image' | null;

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
  strokeWidth = 1.8 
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
    name: '효과 없음 (None)',
    badge: 'Reset / Direct Cut',
    activeColor: 'text-stone-100',
    activeBorder: 'border-white/30',
    activeBg: 'bg-white/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(255,255,255,0.08)]'
  },
  {
    id: 'fade',
    name: '부드러운 페이드',
    badge: 'Cross Dissolve',
    activeColor: 'text-[#c8a97e]',
    activeBorder: 'border-[#c8a97e]',
    activeBg: 'bg-[#c8a97e]/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(200,169,126,0.12)]'
  },
  {
    id: 'slide',
    name: '가로 슬라이드',
    badge: 'Square Motion',
    activeColor: 'text-sky-400',
    activeBorder: 'border-sky-400/80',
    activeBg: 'bg-sky-500/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(56,189,248,0.12)]'
  },
  {
    id: 'zoom',
    name: '줌 디졸브',
    badge: 'Circle Scale',
    activeColor: 'text-amber-400',
    activeBorder: 'border-amber-400/80',
    activeBg: 'bg-amber-500/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(245,158,11,0.12)]'
  },
  {
    id: 'rise',
    name: '수직 상승',
    badge: 'Upward Rise',
    activeColor: 'text-emerald-400',
    activeBorder: 'border-emerald-400/80',
    activeBg: 'bg-emerald-500/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(52,211,153,0.12)]'
  },
  {
    id: 'flip',
    name: '3D 플립',
    badge: '3D Revolving',
    activeColor: 'text-violet-400',
    activeBorder: 'border-violet-400/80',
    activeBg: 'bg-violet-500/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(167,139,250,0.12)]'
  },
  {
    id: 'blur',
    name: '시네마틱 블러',
    badge: 'Aperture Lens',
    activeColor: 'text-cyan-400',
    activeBorder: 'border-cyan-400/80',
    activeBg: 'bg-cyan-500/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(34,211,238,0.12)]'
  },
  {
    id: 'stack',
    name: '카드 스택',
    badge: 'Elevation Deck',
    activeColor: 'text-rose-400',
    activeBorder: 'border-rose-400/80',
    activeBg: 'bg-rose-500/[0.08]',
    activeGlow: 'shadow-[0_0_16px_rgba(251,113,133,0.12)]'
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
        <div className="absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-[#0e0f13] via-[#0e0f13]/80 to-transparent z-20 pointer-events-none transition-opacity duration-200" />
      )}
      {enableVignette && canScrollRight && (
        <div className="absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-[#0e0f13] via-[#0e0f13]/80 to-transparent z-20 pointer-events-none transition-opacity duration-200" />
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
  onAddSlideAfter: _onAddSlideAfter,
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
  onOpenAgendaGenerator,
  isSlidesDrawerOpen,
  onToggleSlidesDrawer,
  currentFontSetId = 'classic-serif',
  onChangeFontSet,
  currentThemeId = 'sacred-ivory',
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
  onToggleFullscreen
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
        categoryBadge: 'CUSTOM',
        previewColors: {
          bg: customThemeObj.bgHex,
          card: customThemeObj.cardHex,
          text: customThemeObj.textHex,
          accent: customThemeObj.accentHex
        },
        accentHex: customThemeObj.accentHex,
        isCustom: true
      }
    : (SLIDE_THEMES[currentThemeId] || SLIDE_THEMES['sacred-ivory']);
  const complementaryAccents = getComplementaryAccentsForTheme(currentThemeId);
  const activeAccentHex = customAccentColor || currentTheme.previewColors?.accent || '#c8a97e';
  const currentAccent = complementaryAccents.find(a => a.hex.toLowerCase() === activeAccentHex.toLowerCase());
  const currentAccentName = currentAccent ? currentAccent.name : '커스텀 조색';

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
    none: '효과 없음 (None)'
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
    <div ref={containerRef} className="relative w-full shrink-0 select-none">
      
      {/* ================= Full-Width Edge-to-Edge Bottom Shelf Atelier ================= */}
      <AnimatePresence>
        {activeDrawer && (
          <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280, mass: 0.7 }}
            className="absolute bottom-12 left-0 right-0 w-full z-40 bg-[#0e0f13]/95 backdrop-blur-2xl border-t border-neutral-800 px-6 py-3 flex flex-col h-[210px] overflow-hidden"
          >
            {/* Shelf Header: Single quiet Korean label + minimal side controls */}
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#c8a97e]">
                  {activeDrawer === 'slides' && <Layers className="w-3 h-3" />}
                  {activeDrawer === 'typography' && <Type className="w-3 h-3" />}
                  {activeDrawer === 'theme' && <Palette className="w-3 h-3" />}
                  {activeDrawer === 'palette' && <Pipette className="w-3 h-3" />}
                  {activeDrawer === 'layout' && <Columns className="w-3 h-3" />}
                  {activeDrawer === 'transition' && <TransitionVisualIcon type={transitionEffect} className="w-3.5 h-3.5 text-[#c8a97e]" />}
                  {activeDrawer === 'icon' && <Shapes className="w-3 h-3" />}
                  {activeDrawer === 'image' && <ImageIcon className="w-3 h-3" />}
                </div>
                <span className="text-xs font-medium text-stone-200">
                  {activeDrawer === 'slides' && `슬라이드 (총 ${slidesCount}개)`}
                  {activeDrawer === 'typography' && '서체'}
                  {activeDrawer === 'theme' && '테마'}
                  {activeDrawer === 'palette' && `보완 악센트 컬러 (${currentTheme.name.split('(')[0].trim()})`}
                  {activeDrawer === 'layout' && '레이아웃'}
                  {activeDrawer === 'transition' && '전환 갤러리 (Transition Gallery)'}
                  {activeDrawer === 'icon' && '아이콘'}
                  {activeDrawer === 'image' && '성경 · 선교 이미지'}
                </span>
                {activeDrawer === 'slides' && (
                  <span className="hidden sm:inline-block text-[11px] font-mono text-stone-400">
                    현재 <span className="text-[#c8a97e] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>번 선택 중
                  </span>
                )}
                {activeDrawer === 'transition' && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono text-[#c8a97e] bg-[#c8a97e]/10 border border-[#c8a97e]/25">
                    <TransitionVisualIcon type={transitionEffect} className="w-2.5 h-2.5 shrink-0" />
                    <span>{transitionLabelMap[transitionEffect] || '즉각 전환'}</span>
                  </span>
                )}
              </div>

              {/* Side controls (Transition has clean None toggle pill on the side) */}
              <div className="flex items-center gap-2">
                {activeDrawer === 'slides' && (
                  <div className="flex items-center gap-2">
                    {onAddSlide && (
                      <button
                        type="button"
                        onClick={() => onAddSlide()}
                        className="px-2.5 py-1 rounded text-xs transition-colors cursor-pointer flex items-center gap-1 text-[#c8a97e] bg-[#c8a97e]/10 border border-[#c8a97e]/30 hover:bg-[#c8a97e]/20"
                        title="새 슬라이드 추가"
                      >
                        <Plus className="w-3 h-3" />
                        <span className="font-medium text-[11px]">슬라이드 추가</span>
                      </button>
                    )}
                    {onOpenAgendaGenerator && (
                      <button
                        type="button"
                        onClick={onOpenAgendaGenerator}
                        className="px-2.5 py-1 rounded text-xs transition-colors cursor-pointer flex items-center gap-1 text-stone-300 hover:text-stone-100 bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08]"
                        title="에디토리얼 목차(TOC) 생성기 열기"
                      >
                        <Sparkles className="w-3 h-3 text-[#c8a97e]" />
                        <span className="text-[11px]">목차 생성</span>
                      </button>
                    )}
                  </div>
                )}

                {activeDrawer === 'transition' && (
                  <div className="flex items-center gap-2 sm:gap-3">
                    {/* Precision Duration Slider */}
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08]">
                      <Gauge className="w-3.5 h-3.5 text-[#c8a97e] shrink-0" />
                      <span className="text-[11px] font-sans text-stone-400 select-none whitespace-nowrap hidden sm:inline">속도</span>
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.05"
                        value={transitionDuration}
                        onChange={(e) => onChangeTransitionDuration?.(parseFloat(e.target.value))}
                        className="w-16 sm:w-28 h-1 bg-stone-700 rounded-lg appearance-none cursor-pointer accent-[#c8a97e]"
                        title={`전환 애니메이션 속도: ${transitionDuration.toFixed(2)}초`}
                        aria-label="슬라이드 전환 애니메이션 속도"
                      />
                      <span className="text-[11px] font-mono tabular-nums text-[#c8a97e] font-semibold min-w-[32px] text-right">
                        {transitionDuration.toFixed(2)}s
                      </span>
                    </div>

                    {/* Single-Click Reset / None Button */}
                    <button
                      type="button"
                      onClick={() => onChangeTransitionEffect?.('none')}
                      className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer flex items-center gap-1.5 ${
                        transitionEffect === 'none'
                          ? 'bg-white/[0.14] text-stone-100 font-medium border border-white/[0.22] shadow-xs'
                          : 'text-stone-400 hover:text-stone-100 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08]'
                      }`}
                      title="클릭 한 번으로 모든 전환 애니메이션을 끄고 즉각 전환으로 초기화합니다 (Clear all animation effects)"
                    >
                      <RotateCcw className={`w-3 h-3 ${transitionEffect === 'none' ? 'text-amber-400' : 'text-stone-400'}`} />
                      <span className="text-[11px] whitespace-nowrap">효과 해제 (None)</span>
                      {transitionEffect === 'none' && <Check className="w-3 h-3 text-[#c8a97e]" />}
                    </button>
                  </div>
                )}

                {activeDrawer === 'image' && (
                  <button
                    type="button"
                    onClick={() => userImageInputRef.current?.click()}
                    className="px-2.5 py-1 rounded text-xs transition-colors cursor-pointer flex items-center gap-1.5 text-[#c8a97e] bg-[#c8a97e]/10 border border-[#c8a97e]/30 hover:bg-[#c8a97e]/20"
                    title="고해상도 사진을 WebP 포맷으로 자동 변환하여 내 갤러리에 추가합니다"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span className="font-medium">사진 등록</span>
                  </button>
                )}

                {activeDrawer === 'palette' && customAccentColor && (
                  <button
                    type="button"
                    onClick={() => onChangeAccentColor?.('')}
                    className="px-2.5 py-1 rounded text-xs transition-colors cursor-pointer flex items-center gap-1.5 text-stone-400 hover:text-stone-200 border border-white/[0.08] hover:bg-white/[0.06]"
                    title="선택된 테마의 고유 기본 악센트 컬러로 복원합니다"
                  >
                    <RotateCcw className="w-3 h-3 text-[#c8a97e]" />
                    <span>테마 기본색 복원</span>
                  </button>
                )}

                {(activeDrawer === 'transition' || activeDrawer === 'image' || (activeDrawer === 'palette' && customAccentColor)) && <div className="w-px h-3.5 bg-neutral-800" />}

                {/* 1. 드로워 타이틀 닫기 버튼 왼쪽 고정 버튼 */}
                <button
                  type="button"
                  onClick={() => setIsPinned(prev => !prev)}
                  className={`px-2 py-1 rounded text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                    isPinned
                      ? 'text-[#c8a97e] bg-[#c8a97e]/15 border border-[#c8a97e]/40 shadow-xs font-medium'
                      : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.06] border border-transparent'
                  }`}
                  title={isPinned ? "드로워 고정 해제 (열린 상태 유지 중)" : "드로워 고정 (자동 닫힘 방지)"}
                  aria-label="드로워 고정"
                >
                  <Pin className={`w-3.5 h-3.5 transition-transform ${isPinned ? 'fill-current rotate-45 text-[#c8a97e]' : ''}`} />
                  <span className="hidden sm:inline text-[11px] font-sans">{isPinned ? '고정됨' : '고정'}</span>
                </button>

                <div className="w-px h-3.5 bg-neutral-800" />

                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="w-5 h-5 rounded flex items-center justify-center text-stone-400 hover:text-stone-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                  title="닫기 (ESC)"
                  aria-label="서랍 닫기"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Shelf Body: 0. 슬라이드 썸네일 (16:9 Filmstrip Gallery Shelf) */}
            {activeDrawer === 'slides' && (
              <HorizontalScrollShelf className="pt-1 pb-1">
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
                      className={`group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border p-1 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between select-none ${
                        isSelected
                          ? 'border-[#c8a97e] bg-[#c8a97e]/[0.12] ring-2 ring-[#c8a97e]/60 shadow-[0_0_20px_rgba(200,169,126,0.18)]'
                          : 'border-neutral-800 bg-stone-900/90 hover:bg-stone-850 hover:border-neutral-700'
                      } ${isDragging ? 'opacity-30' : ''} ${isOver ? 'border-sky-400 scale-[1.02]' : ''}`}
                      title={`${idx + 1}번 슬라이드: ${s.title || '제목 없음'}`}
                    >
                      {/* Top: Slide Number Badge + Quick Actions */}
                      <div className="flex items-center justify-between w-full mb-0.5">
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${
                          isSelected ? 'bg-[#c8a97e] text-stone-950' : 'bg-black/75 text-amber-300'
                        }`}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {onDuplicateSlide && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateSlide(idx, e);
                              }}
                              className="p-0.5 rounded hover:bg-white/[0.15] text-stone-300 hover:text-white transition-colors cursor-pointer"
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
                              className="p-0.5 rounded hover:bg-rose-500/20 text-stone-300 hover:text-rose-400 transition-colors cursor-pointer"
                              title="슬라이드 삭제"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          )}
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 ml-0.5" />}
                        </div>
                      </div>

                      {/* Center: Scaled 16:9 Thumbnail Preview */}
                      <div className="relative w-full h-14 rounded overflow-hidden bg-[#07090e] border border-black/30 my-auto shadow-inner">
                        <SlideThumbnail
                          slide={s}
                          themeId={currentThemeId as ThemeId}
                          isActive={isSelected}
                          fontSetId={currentFontSetId}
                        />
                      </div>

                      {/* Bottom: Slide Title */}
                      <div className="mt-0.5 flex items-center justify-between w-full text-[10px]">
                        <span className={`truncate font-medium text-[10px] ${
                          isSelected ? 'text-[#c8a97e]' : 'text-stone-300 group-hover:text-stone-100'
                        }`}>
                          {s.title || '제목 없음'}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* + 새 슬라이드 추가 액션 카드 */}
                {onAddSlide && (
                  <button
                    type="button"
                    onClick={() => onAddSlide()}
                    className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border border-dashed border-[#c8a97e]/40 bg-[#c8a97e]/[0.03] hover:bg-[#c8a97e]/[0.09] hover:border-[#c8a97e] p-2.5 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between focus:outline-none focus:ring-1 focus:ring-[#c8a97e]"
                    title="새 슬라이드 추가"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[10px] text-[#c8a97e] font-mono tracking-wider font-semibold">
                        NEW SLIDE
                      </span>
                      <Plus className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 transition-transform group-hover:rotate-90 duration-200" />
                    </div>

                    <div className="my-auto select-none py-0.5">
                      <div className="text-xs font-semibold text-stone-100 tracking-tight leading-snug flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5 text-[#c8a97e]" />
                        슬라이드 추가
                      </div>
                      <div className="text-[10px] text-stone-400 truncate mt-0.5">
                        현재 슬라이드 뒤에 추가
                      </div>
                    </div>

                    <div className="text-[9px] text-[#c8a97e]/80 font-mono tracking-wider">
                      + 템플릿 슬라이드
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
                      className={`group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border p-3.5 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between focus:outline-none focus:ring-1 focus:ring-[#c8a97e] ${
                        isSelected
                          ? 'border-[#c8a97e] bg-[#c8a97e]/[0.09] shadow-[0_0_16px_rgba(200,169,126,0.12)] ring-1 ring-[#c8a97e]/40'
                          : 'border-neutral-800 bg-stone-900/90 hover:bg-stone-850 hover:border-neutral-700'
                      }`}
                      title={`${fontSet.name} — ${fontSet.description}`}
                    >
                      {/* Top: Minimalist Header (English Pair + Check if selected) */}
                      <div className="flex items-center justify-between w-full">
                        <span className="text-[10px] text-stone-400 font-mono tracking-wider truncate">
                          {fontSet.englishPair}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 ml-1.5" />}
                      </div>

                      {/* Center: Font Title as primary specimen (No box-in-box) */}
                      <div className="my-auto select-none py-1">
                        <div 
                          className="text-base sm:text-lg font-medium text-stone-100 tracking-tight leading-snug truncate"
                          style={{ fontFamily: fontSet.fontFamily }}
                        >
                          {cleanName}
                        </div>
                        <div 
                          className="text-[11px] text-[#c8a97e]/90 italic tracking-normal truncate mt-1"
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

            {/* Shelf Body: 2. 테마 (수평 스크롤 쉘프: 커스텀 테마 생성 + 사용자 저장 테마 + 16종 큐레이티드 프리셋) */}
            {activeDrawer === 'theme' && (
              <HorizontalScrollShelf className="pt-1 pb-1">
                {/* 1. 커스텀 테마 만들기 액션 버튼 */}
                <button
                  type="button"
                  onClick={() => onOpenCustomThemeModal?.()}
                  className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border border-dashed border-[#c8a97e]/40 bg-[#c8a97e]/[0.03] hover:bg-[#c8a97e]/[0.08] hover:border-[#c8a97e] p-3 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between focus:outline-none focus:ring-1 focus:ring-[#c8a97e]"
                  title="나만의 커스텀 테마 생성 및 저장"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] text-[#c8a97e] font-mono tracking-wider font-semibold">
                      CUSTOM STUDIO
                    </span>
                    <Plus className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 transition-transform group-hover:rotate-90 duration-200" />
                  </div>

                  <div className="my-auto select-none py-1">
                    <div className="text-sm font-semibold text-stone-100 tracking-tight leading-snug flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-[#c8a97e]" />
                      새 테마 만들기
                    </div>
                    <div className="text-[11px] text-stone-400 truncate mt-1">
                      배경·카드·강조색 직접 조합
                    </div>
                  </div>

                  <div className="text-[10px] text-[#c8a97e]/80 font-mono tracking-wider">
                    + 저장 및 바로 적용
                  </div>
                </button>

                {/* 2. 사용자 저장 커스텀 테마들 */}
                {customThemes && customThemes.map((cTheme) => {
                  const isSelected = currentThemeId === cTheme.id;
                  return (
                    <div
                      key={cTheme.id}
                      className={`group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border p-2.5 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#c8a97e] bg-[#c8a97e]/[0.08] shadow-[0_0_16px_rgba(200,169,126,0.12)] ring-1 ring-[#c8a97e]/40'
                          : 'border-neutral-800 bg-stone-900/90 hover:bg-stone-850 hover:border-neutral-700'
                      }`}
                      onClick={() => onChangeTheme?.(cTheme.id)}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#c8a97e]/20 text-[#c8a97e]">
                          CUSTOM
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCustomThemeModal?.(cTheme);
                            }}
                            className="p-1 rounded hover:bg-white/[0.1] text-stone-400 hover:text-stone-200 transition-colors"
                            title="테마 색상 수정"
                          >
                            <Palette className="w-3 h-3" />
                          </button>
                          {onDeleteCustomTheme && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`'${cTheme.name}' 커스텀 테마를 삭제하시겠습니까?`)) {
                                  onDeleteCustomTheme(cTheme.id);
                                }
                              }}
                              className="p-1 rounded hover:bg-rose-500/20 text-stone-400 hover:text-rose-400 transition-colors"
                              title="테마 삭제"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 ml-0.5" />}
                        </div>
                      </div>

                      <div className="text-xs font-medium text-stone-200 truncate mb-1">
                        {cTheme.name}
                      </div>

                      <div 
                        className="w-full h-14 rounded p-1.5 flex flex-col justify-between overflow-hidden relative shadow-sm border border-black/20 select-none my-auto"
                        style={{ backgroundColor: cTheme.bgHex, color: cTheme.textHex }}
                      >
                        <div className="flex items-center justify-between">
                          <div 
                            className="w-2 h-2 rounded-full"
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

                {/* 3. 큐레이티드 프리셋 테마 전체 16종 */}
                {Object.values(SLIDE_THEMES).map((theme) => {
                  const isSelected = currentThemeId === theme.id;
                  const cleanName = theme.name.split('(')[0].trim();
                  const p = theme.previewColors || {
                    bg: '#F8F5EE',
                    card: '#FAF8F3',
                    text: '#1A1C1E',
                    accent: '#B88646'
                  };
                  const recFont = getRecommendedFontForTheme(theme.id);
                  const fontInfo = CURATED_FONT_SETS[recFont.fontSetId];

                  return (
                    <div
                      key={theme.id}
                      onClick={() => onChangeTheme?.(theme.id)}
                      className={`group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border p-2.5 text-left transition-all duration-150 cursor-pointer flex flex-col justify-between focus:outline-none focus:ring-1 focus:ring-[#c8a97e] ${
                        isSelected
                          ? 'border-[#c8a97e] bg-[#c8a97e]/[0.08] shadow-[0_0_16px_rgba(200,169,126,0.12)] ring-1 ring-[#c8a97e]/40'
                          : 'border-neutral-800 bg-stone-900/90 hover:bg-stone-850 hover:border-neutral-700'
                      }`}
                      title={`${theme.name} — 추천 서체: ${fontInfo?.name || recFont.fontSetId}`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className={`text-xs font-medium truncate ${isSelected ? 'text-[#c8a97e]' : 'text-stone-200 group-hover:text-stone-100'}`}>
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
                            className="p-1 rounded hover:bg-white/[0.12] text-stone-400 hover:text-[#c8a97e] transition-colors"
                            title="이 테마를 기반으로 색상 & 서체 매칭 수정"
                          >
                            <Palette className="w-3 h-3" />
                          </button>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#c8a97e] ml-0.5" />}
                        </div>
                      </div>

                      <div 
                        className="w-full h-14 rounded p-1.5 flex flex-col justify-between overflow-hidden relative shadow-sm border border-black/20 select-none my-auto"
                        style={{ backgroundColor: p.bg, color: p.text }}
                      >
                        <div className="flex items-center justify-between">
                          <div 
                            className="w-2 h-2 rounded-full"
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

                      <div className="flex items-center justify-between w-full mt-1 text-[9px] font-mono">
                        <span className="text-[#c8a97e]/90 truncate flex items-center gap-0.5" title={`추천 서체: ${fontInfo?.name}`}>
                          <Sparkles className="w-2.5 h-2.5 shrink-0" />
                          {fontInfo?.shortName.split('(')[0].trim() || '추천 서체'}
                        </span>
                        <div className="flex items-center gap-1 shrink-0 ml-1">
                          <span 
                            className="w-2 h-2 rounded-full border border-black/20" 
                            style={{ backgroundColor: p.bg }} 
                            title={`배경: ${p.bg}`} 
                          />
                          <span 
                            className="w-2 h-2 rounded-full border border-black/20" 
                            style={{ backgroundColor: p.accent }} 
                            title={`강조: ${p.accent}`} 
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </HorizontalScrollShelf>
            )}

            {/* Shelf Body: 2-B. 동적 보완 악센트 컬러 팔레트 (Dynamic Accent Palette) */}
            {activeDrawer === 'palette' && (
              <div className="flex flex-col gap-2 pt-2 flex-1 min-h-0">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 flex-1 min-h-0 items-stretch">
                  {/* 테마별 5종 추천 보완 악센트 컬러 카드 */}
                  {complementaryAccents.map((accent) => {
                    const isSelected = activeAccentHex.toLowerCase() === accent.hex.toLowerCase();

                    return (
                      <button
                        key={accent.id}
                        type="button"
                        onClick={() => onChangeAccentColor?.(accent.hex)}
                        className={`p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between group relative ${
                          isSelected
                            ? 'border-white/[0.4] bg-white/[0.08] shadow-[0_0_20px_rgba(255,255,255,0.08)] scale-[1.01]'
                            : 'border-neutral-800/80 bg-white/[0.02] hover:bg-white/[0.05] hover:border-neutral-700'
                        }`}
                        title={`${accent.name} (${accent.hex})`}
                      >
                        {/* Swatch & Harmony Type */}
                        <div className="flex items-center justify-between w-full mb-1">
                          <div className="flex items-center gap-2">
                            <span 
                              className="w-5 h-5 rounded-full border border-black/20 shadow-xs flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110"
                              style={{ backgroundColor: accent.hex }}
                            >
                              {isSelected && <Check className="w-3 h-3 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />}
                            </span>
                            <span className="text-[10px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-white/[0.06] text-stone-300">
                              {accent.harmonyType}
                            </span>
                          </div>
                        </div>

                        {/* Title */}
                        <div className="my-auto py-1.5">
                          <div className={`text-xs font-semibold tracking-tight truncate ${isSelected ? 'text-white' : 'text-stone-200 group-hover:text-white'}`}>
                            {accent.name}
                          </div>
                        </div>

                        {/* Hex Code Badge */}
                        <div className="pt-1.5 border-t border-white/[0.06] flex items-center justify-between font-mono text-[10px] text-stone-400">
                          <span className="uppercase">{accent.hex}</span>
                          <span 
                            className="w-2 h-2 rounded-full inline-block"
                            style={{ backgroundColor: accent.hex }}
                          />
                        </div>
                      </button>
                    );
                  })}

                  {/* 6번째 카드: 정밀 커스텀 조색기 (Custom Tone Picker) */}
                  <div className="p-2.5 rounded-xl border border-neutral-800/80 bg-white/[0.02] flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-[#c8a97e]/10 text-[#c8a97e]">
                        CUSTOM TONE
                      </span>
                      <Pipette className="w-3.5 h-3.5 text-stone-400" />
                    </div>

                    <div className="flex items-center gap-2 my-auto">
                      <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-white/20 shrink-0 cursor-pointer shadow-xs">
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
                          className="w-full bg-black/40 border border-neutral-800 rounded px-1.5 py-1 text-[11px] font-mono text-stone-200 text-center tracking-wider focus:outline-none focus:border-[#c8a97e]/50"
                          placeholder="#HEX"
                          maxLength={7}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onChangeAccentColor?.('')}
                      className="w-full py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] text-[10px] text-stone-400 hover:text-stone-200 text-center transition-colors font-mono cursor-pointer"
                    >
                      기본값 복원
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Shelf Body: 3. 레이아웃 (컨텐츠 실시간 분석 & 자동 추천/적용) */}
            {activeDrawer === 'layout' && (
              <div className="flex flex-col gap-1.5 pt-1 pb-1 flex-1 min-h-0 w-full">
                {/* 실시간 컨텐츠 분석 스마트 추천 바 */}
                {activeAnalysis && (
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#c8a97e]/[0.08] border border-[#c8a97e]/25 text-xs shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 animate-pulse" />
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="font-semibold text-stone-200">컨텐츠 분석:</span>
                        <span className="text-[#c8a97e] font-medium truncate">{activeAnalysis.reason}</span>
                        <span className="text-stone-400">➔</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#c8a97e]/20 text-[#c8a97e] font-semibold text-[11px] shrink-0">
                          {activeAnalysis.recommendedLayoutName} 추천
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      {!activeAnalysis.isCurrentLayoutMatching && (
                        <button
                          type="button"
                          onClick={() => onApplyLayoutToCurrent(activeAnalysis.recommendedLayout as string)}
                          className="px-2.5 py-1 rounded bg-[#c8a97e] hover:bg-[#d8b98e] text-black text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer shadow-sm"
                          title={`현재 슬라이드에 '${activeAnalysis.recommendedLayoutName}' 레이아웃 즉시 적용`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>추천 레이아웃 적용</span>
                        </button>
                      )}
                      {onAutoOptimizeAll && (
                        <button
                          type="button"
                          onClick={onAutoOptimizeAll}
                          className="px-2.5 py-1 rounded bg-white/[0.08] hover:bg-white/[0.14] text-stone-200 hover:text-white text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer border border-white/10"
                          title="전체 슬라이드의 텍스트 분량과 이미지를 자동 분석하여 '본문 집중' 또는 '이미지 갤러리' 레이아웃으로 일괄 최적화합니다"
                        >
                          <Zap className="w-3 h-3 text-[#c8a97e]" />
                          <span>전체 일괄 자동 최적화</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* 에디토리얼 레이아웃 카드 스크롤 쉘프 */}
                <HorizontalScrollShelf className="gap-2.5 pt-0.5 pb-0.5">
                  {EDITORIAL_LAYOUTS.map((layout) => {
                    const isSelected = activeSlide?.type === layout.id;
                    const isRecommended = activeAnalysis?.recommendedLayout === layout.id;
                    const cleanName = layout.name.split('(')[0].trim();

                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() => onApplyLayoutToCurrent(layout.id, layout.sample)}
                        className={`group relative w-[112px] shrink-0 p-2 rounded-lg border text-center transition-all duration-150 cursor-pointer flex flex-col items-center justify-center gap-1.5 h-full ${
                          isSelected
                            ? 'border-[#c8a97e] bg-[#c8a97e]/[0.12] shadow-[0_0_16px_rgba(200,169,126,0.14)] ring-1 ring-[#c8a97e]/50'
                            : isRecommended
                            ? 'border-[#c8a97e]/70 bg-[#c8a97e]/[0.05] hover:bg-[#c8a97e]/[0.1] hover:border-[#c8a97e]'
                            : 'border-neutral-800 bg-white/[0.02] hover:bg-white/[0.05] hover:border-neutral-700'
                        }`}
                      >
                        {isRecommended && (
                          <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#c8a97e] text-black shadow-xs tracking-tight flex items-center gap-0.5">
                            <Sparkles className="w-2 h-2" />
                            추천
                          </span>
                        )}
                        <LayoutWireframe id={layout.id} active={isSelected || isRecommended} />
                        <span className={`text-[11px] font-medium truncate w-full ${
                          isSelected ? 'text-[#c8a97e] font-semibold' : isRecommended ? 'text-stone-100 font-medium' : 'text-stone-300 group-hover:text-stone-100'
                        }`}>
                          {cleanName}
                        </span>
                      </button>
                    );
                  })}
                </HorizontalScrollShelf>
              </div>
            )}

            {/* Shelf Body: 4. 전환 갤러리 (Transition Gallery with Visual Icons & Motion Miniatures) */}
            {activeDrawer === 'transition' && (
              <HorizontalScrollShelf className="pt-2 pb-1 gap-2.5">
                {TRANSITION_GALLERY_OPTIONS.map((item) => {
                  const isSelected = transitionEffect === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeTransitionEffect(item.id)}
                      className={`w-[136px] shrink-0 p-2.5 rounded-lg border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between group h-full ${
                        isSelected
                          ? `${item.activeBorder} ${item.activeBg} ${item.activeGlow} ring-1 ring-white/10`
                          : 'border-neutral-800 bg-white/[0.02] hover:bg-white/[0.05] hover:border-neutral-700'
                      }`}
                      title={`${item.name} (${item.badge})`}
                    >
                      {/* Top: Visual Icon + Title + Check indicator */}
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <TransitionVisualIcon 
                            type={item.id} 
                            className={`w-3.5 h-3.5 shrink-0 ${isSelected ? item.activeColor : 'text-stone-400 group-hover:text-stone-200'}`} 
                          />
                          <span className={`text-xs font-medium truncate ${isSelected ? 'text-stone-100 font-semibold' : 'text-stone-300 group-hover:text-stone-200'}`}>
                            {item.name}
                          </span>
                        </div>
                        {isSelected && <Check className={`w-3.5 h-3.5 shrink-0 ${item.activeColor}`} />}
                      </div>

                      {/* Center: Live Geometric Visual Motion Graphic Miniature */}
                      <div className="w-full h-16 rounded bg-black/40 border border-white/[0.04] flex items-center justify-center overflow-hidden my-auto relative">
                        {item.id === 'slide' && (
                          <div className="w-full h-full flex items-center justify-center relative">
                            {/* Horizontal guide track */}
                            <div className="absolute inset-x-3 h-px bg-white/[0.08]" />
                            <motion.div 
                              animate={{ x: [-16, 16, -16] }}
                              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                              className="flex items-center gap-1.5 relative z-10"
                            >
                              <div className="w-6 h-6 rounded-md bg-sky-500/20 border border-sky-400/40" />
                              <div className="w-6 h-6 rounded-md bg-sky-500/80 border border-sky-400 shadow-sm flex items-center justify-center">
                                <div className="w-2 h-2 rounded-xs bg-white/90" />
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
                              <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shadow-xs">
                                <div className="w-4 h-4 rounded-full bg-amber-400/85" />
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
                            <div className="w-8 h-6 rounded bg-[#c8a97e]/25 border border-[#c8a97e]/40" />
                            <div className="w-8 h-6 rounded bg-[#c8a97e]/70 border border-[#c8a97e]/90" />
                          </motion.div>
                        )}

                        {item.id === 'rise' && (
                          <motion.div 
                            animate={{ y: [7, -7, 7], opacity: [0.35, 1, 0.35] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                            className="flex flex-col items-center gap-1"
                          >
                            <div className="w-10 h-5 rounded bg-emerald-500/30 border border-emerald-400/50 flex items-center justify-center">
                              <div className="w-4 h-1.5 rounded-xs bg-emerald-400/80" />
                            </div>
                            <div className="w-8 h-1 rounded-full bg-emerald-400/60" />
                          </motion.div>
                        )}

                        {item.id === 'flip' && (
                          <div className="w-full h-full flex items-center justify-center" style={{ perspective: '400px' }}>
                            <motion.div 
                              animate={{ rotateY: [-36, 36, -36], opacity: [0.4, 1, 0.4] }}
                              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                              className="w-10 h-7 rounded bg-violet-500/30 border border-violet-400/60 flex items-center justify-center"
                            >
                              <div className="w-5 h-3 rounded-xs bg-violet-400/70" />
                            </motion.div>
                          </div>
                        )}

                        {item.id === 'blur' && (
                          <motion.div 
                            animate={{ filter: ['blur(5px)', 'blur(0px)', 'blur(5px)'], scale: [0.92, 1.05, 0.92], opacity: [0.35, 1, 0.35] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                            className="flex items-center justify-center"
                          >
                            <div className="w-9 h-9 rounded-full bg-cyan-500/30 border border-cyan-400/60 flex items-center justify-center">
                              <div className="w-3.5 h-3.5 rounded-full bg-cyan-400/90 shadow-sm" />
                            </div>
                          </motion.div>
                        )}

                        {item.id === 'stack' && (
                          <motion.div 
                            animate={{ y: [4, -4, 4], scale: [0.92, 1, 0.92] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                            className="relative w-10 h-7"
                          >
                            <div className="absolute inset-0 translate-x-1.5 translate-y-1 rounded bg-rose-500/20 border border-rose-500/30" />
                            <div className="absolute inset-0 rounded bg-rose-500/40 border border-rose-400/70 flex items-center justify-center">
                              <div className="w-4 h-2 rounded-xs bg-rose-300/80" />
                            </div>
                          </motion.div>
                        )}

                        {item.id === 'none' && (
                          <div className="flex flex-col items-center justify-center gap-1">
                            <div className="w-10 h-6 rounded border border-dashed border-white/20 flex items-center justify-center bg-white/[0.03]">
                              <RotateCcw className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-200" />
                            </div>
                            <span className="text-[9px] font-mono text-stone-400">Clear / Off</span>
                          </div>
                        )}
                      </div>

                      {/* Bottom Visual Style Sub-Label */}
                      <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-stone-500 group-hover:text-stone-400">
                        <span>{item.badge}</span>
                      </div>
                    </button>
                  );
                })}
              </HorizontalScrollShelf>
            )}

            {/* Shelf Body: 5. 아이콘 (전체 탭 제거, 기본: 사역 · 영성) */}
            {activeDrawer === 'icon' && (
              <div className="flex flex-col flex-1 min-h-0 pt-2 gap-2">
                {/* Compact Horizontal Category Pill Tab + Search Bar */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar text-[11px]">
                    {ICON_CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedIconCategory(cat.id)}
                        className={`px-2.5 py-1 rounded-md transition-colors shrink-0 cursor-pointer ${
                          selectedIconCategory === cat.id
                            ? 'text-[#f5ede0] font-medium bg-[#c8a97e]/15 border border-[#c8a97e]/40 shadow-xs'
                            : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.04]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-44 sm:w-60 ml-auto shrink-0">
                    <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={iconSearchTerm}
                      onChange={(e) => setIconSearchTerm(e.target.value)}
                      placeholder="아이콘 검색..."
                      className="w-full pl-8 pr-2.5 py-1 rounded bg-white/[0.03] border border-neutral-800 text-xs text-stone-200 focus:outline-none focus:border-[#c8a97e]/60 placeholder:text-stone-500"
                    />
                  </div>
                </div>

                {/* Clean SVG Icon Grid */}
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-black/20 rounded-lg border border-neutral-800/80 p-2">
                  {filteredIcons.length > 0 ? (
                    <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 gap-1.5">
                      {filteredIcons.map((icon: SlideIconDefinition) => (
                        <button
                          key={icon.id}
                          type="button"
                          onClick={() => onInsertIcon(icon.id)}
                          className="p-1.5 rounded bg-white/[0.02] hover:bg-white/[0.08] border border-transparent hover:border-[#c8a97e]/40 flex flex-col items-center justify-center gap-1 text-stone-300 hover:text-[#c8a97e] transition-all cursor-pointer group"
                          title={icon.name}
                        >
                          <SlideIconSvg id={icon.id} size={18} strokeWidth={1.8} />
                          <span className="text-[9px] text-stone-400 group-hover:text-stone-200 truncate w-full text-center">
                            {icon.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 text-center text-xs text-stone-500">
                      검색 결과가 없습니다.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Shelf Body: 6. 이미지 갤러리 (Full-Width Edge-to-Edge Shelf Drawer) */}
            {activeDrawer === 'image' && (
              <div 
                className="flex flex-col flex-1 min-h-0 pt-2 gap-2 relative"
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
                {/* Drag-and-Drop Luxury Ambient Backdrop */}
                {isDraggingOverShelf && (
                  <div className="absolute inset-0 z-30 bg-[#0e0f13]/95 backdrop-blur-md flex flex-col items-center justify-center border-2 border-dashed border-[#c8a97e] rounded-xl m-1 pointer-events-none transition-all">
                    <UploadCloud className="w-8 h-8 text-[#c8a97e] animate-bounce mb-2" />
                    <span className="text-sm font-semibold text-[#f5ede0]">사진을 여기에 놓으세요</span>
                    <span className="text-xs text-stone-400 font-mono mt-0.5">16:9 고해상도 WebP 자동 최적화 등록</span>
                  </div>
                )}

                {/* Hidden File Input for User Image Upload */}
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

                {/* Top Category Filter: [ 전체 | 내 사진 (N) | 예배 · 말씀 | 선교 · 현장 | 다음세대 | 기도 · 교제 ] */}
                <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar text-[11px] shrink-0 pb-0.5">
                  {galleryCategories.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedImageCategory(cat.id)}
                      className={`px-3 py-1 rounded-md transition-colors shrink-0 cursor-pointer ${
                        selectedImageCategory === cat.id
                          ? 'text-[#f5ede0] font-medium bg-[#c8a97e]/15 border border-[#c8a97e]/40 shadow-xs'
                          : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.04]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                  {ministryContext && (
                    <div className="ml-auto flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#c8a97e]/10 border border-[#c8a97e]/30 text-[10px] text-[#c8a97e] shrink-0 font-medium select-none hidden sm:flex">
                      <Sparkles className="w-3 h-3 text-[#c8a97e]" />
                      <span className="opacity-75">사역 분석:</span>
                      <span className="font-semibold text-stone-200">{ministryContext.label}</span>
                      <span className="opacity-40">|</span>
                      <span className="text-[#f5ede0]">{ministryContext.badge} 추천</span>
                    </div>
                  )}
                </div>

                {/* Horizontal Grid of Clean 16:9 Thumbnail Cards with Wheel & Vignette */}
                <HorizontalScrollShelf className="pt-1 pb-1">
                  
                  {/* 1. WebP 변환 진행 상태 카드 */}
                  {isOptimizingImages && (
                    <div className="h-full aspect-video shrink-0 rounded-lg border border-[#c8a97e]/50 bg-[#c8a97e]/[0.08] flex flex-col items-center justify-center gap-1.5 p-3 text-center select-none animate-pulse">
                      <Loader2 className="w-5 h-5 text-[#c8a97e] animate-spin" />
                      <span className="text-xs font-semibold text-[#f5ede0]">
                        WebP 최적화 중 ({optimizationProgress?.current}/{optimizationProgress?.total})
                      </span>
                    </div>
                  )}

                  {/* 2. 사용자 등록 갤러리 이미지 ('전체' 또는 '내 사진' 탭) */}
                  {(selectedImageCategory === 'all' || selectedImageCategory === 'user') && (
                    userImages.map((img) => (
                      <div
                        key={img.id}
                        className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border border-neutral-800 hover:border-[#c8a97e] bg-stone-900 transition-all cursor-pointer focus-within:ring-1 focus-within:ring-[#c8a97e]"
                        title={`${img.name} (${img.width}×${img.height} WebP)`}
                      >
                        <img
                          src={img.thumbUrl || img.dataUrl}
                          alt={img.name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onClick={() => handleSelectUserImage(img, 'smart-fit')}
                        />
                        
                        {/* WebP Format Badge */}
                        <div className="absolute top-2 left-2 z-10 pointer-events-none">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono tracking-wider bg-black/80 backdrop-blur-xs text-[#c8a97e] border border-white/10 shadow-xs">
                            WebP
                          </span>
                        </div>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={(e) => handleDeleteUserImage(e, img.id)}
                          className="absolute top-2 right-2 z-20 w-6 h-6 rounded flex items-center justify-center bg-black/80 hover:bg-rose-950/90 text-stone-400 hover:text-rose-400 border border-white/10 opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-sm"
                          title="내 갤러리에서 삭제"
                          aria-label="사진 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Interactive Actions Overlay on Hover */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left z-15">
                          <div className="mb-2">
                            <span className="text-xs font-semibold text-stone-100 truncate block">
                              {img.name}
                            </span>
                            <span className="text-[10px] text-stone-400 font-mono truncate block">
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
                              className="flex-1 py-1 px-1.5 rounded bg-[#c8a97e] hover:bg-[#d6b78d] text-stone-950 font-medium text-[10px] flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer"
                              title="현재 슬라이드 사역 내용에 맞게 최적화하여 자동 배치"
                            >
                              <Sparkles className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">사역 맞춤 배치</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectUserImage(img, 'append');
                              }}
                              className="py-1 px-2 rounded bg-white/10 hover:bg-white/20 text-stone-300 text-[10px] transition-colors cursor-pointer shrink-0"
                              title="단순 이미지 삽입"
                            >
                              단순 삽입
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}

                  {/* 3. 내 사진 탭의 빈 상태 (사용자 사진이 아직 없을 때) */}
                  {selectedImageCategory === 'user' && userImages.length === 0 && !isOptimizingImages && (
                    <div className="flex items-center gap-4 px-6 py-4 rounded-xl border border-dashed border-stone-700/70 bg-stone-900/40 text-stone-400 text-xs my-auto mx-auto max-w-md">
                      <div className="w-10 h-10 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#c8a97e] shrink-0">
                        <UploadCloud className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col flex-1">
                        <span className="text-stone-200 font-medium">등록된 사용자 사진이 없습니다</span>
                        <span className="text-stone-500 text-[11px] mt-0.5">
                          사역 현장 사진을 추가하면 16:9 고해상도 WebP로 자동 최적화 보관됩니다.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => userImageInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-md bg-[#c8a97e] hover:bg-[#d6b78d] text-stone-950 font-medium text-xs transition-colors shrink-0 cursor-pointer shadow-sm"
                      >
                        사진 등록
                      </button>
                    </div>
                  )}

                  {/* 4. 큐레이션된 성경/선교 이미지들 ('내 사진' 전용 탭이 아닐 때 노출) */}
                  {selectedImageCategory !== 'user' && (
                    filteredGalleryImages.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => handleSelectImage(img)}
                        className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border border-neutral-800 hover:border-[#c8a97e] bg-stone-900 transition-all cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#c8a97e]"
                        title={`${img.title} (${img.scripture})`}
                      >
                        <img
                          src={img.thumbUrl || img.url}
                          alt={img.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {/* Clean title overlay on hover */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left">
                          <span className="text-xs font-semibold text-stone-100 truncate">
                            {img.title}
                          </span>
                          <span className="text-[10px] text-[#c8a97e] font-mono truncate">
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

      {/* ================= Persistent Centered Monolithic Dock Bar (h-12) ================= */}
      <div className="h-12 px-3 sm:px-4 bg-[#0d0e11]/95 backdrop-blur-xl border-t border-white/[0.06] flex items-center justify-center select-none text-xs text-stone-300">
        
        {/* Unified Centered Floating Atelier Island (Minimalist Pure Icon Buttons) */}
        <div className="flex items-center gap-1 p-1 bg-[#121316]/90 backdrop-blur-2xl rounded-full border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
          
          {/* Atelier Tool 0: Slide Thumbnails */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('slides')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group relative ${
              activeDrawer === 'slides'
                ? 'bg-white/[0.12] text-[#c8a97e] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.06]'
            }`}
            title={`슬라이드 썸네일 패널 (총 ${slidesCount}개)`}
            aria-label="슬라이드 썸네일"
          >
            <Layers className={`w-4 h-4 transition-colors ${activeDrawer === 'slides' ? 'text-[#c8a97e]' : 'text-stone-400 group-hover:text-stone-200'}`} />
            <span className="absolute -top-1 -right-1 px-1 min-w-[14px] h-3.5 rounded-full bg-[#c8a97e] text-stone-950 text-[9px] font-mono font-bold flex items-center justify-center">
              {slidesCount}
            </span>
          </button>

          {/* Atelier Tool 1: Typography */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('typography')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group ${
              activeDrawer === 'typography'
                ? 'bg-white/[0.12] text-[#c8a97e] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.06]'
            }`}
            title={`서체 선택: ${currentFontSet.shortName}`}
            aria-label="서체 선택"
          >
            <Type className={`w-4 h-4 transition-colors ${activeDrawer === 'typography' ? 'text-[#c8a97e]' : 'text-stone-400 group-hover:text-stone-200'}`} />
          </button>

          {/* Atelier Tool 2: Theme Palette */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('theme')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group ${
              activeDrawer === 'theme'
                ? 'bg-white/[0.12] text-[#c8a97e] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.06]'
            }`}
            title={`테마 선택: ${currentTheme.name}`}
            aria-label="슬라이드 테마"
          >
            <Palette className={`w-4 h-4 transition-colors ${activeDrawer === 'theme' ? 'text-[#c8a97e]' : 'text-stone-400 group-hover:text-stone-200'}`} />
          </button>

          {/* Atelier Tool 2-B: Dynamic Accent Palette (Live Swatch) */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('palette')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group ${
              activeDrawer === 'palette'
                ? 'bg-white/[0.12] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'hover:bg-white/[0.06]'
            }`}
            title={`보완 악센트 컬러 (${currentAccentName}): ${activeAccentHex}`}
            aria-label="보완 악센트 컬러 선택기"
          >
            <span 
              className={`w-3.5 h-3.5 rounded-full transition-transform duration-150 inline-block ${
                activeDrawer === 'palette'
                  ? 'scale-110 ring-2 ring-white/60 shadow-xs'
                  : 'ring-1 ring-white/25 group-hover:scale-105 group-hover:ring-white/40'
              }`} 
              style={{ backgroundColor: activeAccentHex }}
            />
          </button>

          {/* Atelier Tool 3: Layout */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('layout')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group ${
              activeDrawer === 'layout'
                ? 'bg-white/[0.12] text-[#c8a97e] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.06]'
            }`}
            title={`레이아웃 구조: ${currentLayoutPreset.name}`}
            aria-label="레이아웃 구조"
          >
            <Columns className={`w-4 h-4 transition-colors ${activeDrawer === 'layout' ? 'text-[#c8a97e]' : 'text-stone-400 group-hover:text-stone-200'}`} />
          </button>

          {/* Atelier Tool 4: Transition Gallery */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('transition')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group relative ${
              activeDrawer === 'transition'
                ? 'bg-white/[0.12] text-[#c8a97e] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.06]'
            }`}
            title={`전환 갤러리: ${transitionLabelMap[transitionEffect] || '즉각 전환'}`}
            aria-label="전환 갤러리"
          >
            <TransitionVisualIcon 
              type={transitionEffect} 
              className={`w-4 h-4 transition-colors ${
                activeDrawer === 'transition' 
                  ? 'text-[#c8a97e]' 
                  : transitionEffect !== 'none'
                  ? 'text-stone-300 group-hover:text-stone-100'
                  : 'text-stone-400 group-hover:text-stone-200'
              }`} 
            />
          </button>

          {/* Atelier Tool 5: Icon Library */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('icon')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group ${
              activeDrawer === 'icon'
                ? 'bg-white/[0.12] text-[#c8a97e] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'text-stone-400 hover:text-stone-200 hover:bg-white/[0.06]'
            }`}
            title="SVG 심볼 라이브러리"
            aria-label="심볼 라이브러리"
          >
            <Shapes className={`w-4 h-4 transition-colors ${activeDrawer === 'icon' ? 'text-[#c8a97e]' : 'text-stone-400 group-hover:text-stone-200'}`} />
          </button>

          {/* Atelier Tool 6: Image Gallery Bottom Shelf */}
          <button
            type="button"
            onClick={() => handleToggleDrawer('image')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 group ${
              activeDrawer === 'image'
                ? 'bg-white/[0.12] text-[#c8a97e] ring-1 ring-[#c8a97e]/60 shadow-xs'
                : 'text-stone-400 hover:text-[#f5ede0] hover:bg-white/[0.08]'
            }`}
            title="성경 & 선교 이미지 갤러리 서랍"
            aria-label="성경 & 선교 이미지 갤러리"
          >
            <ImageIcon className={`w-4 h-4 transition-colors ${activeDrawer === 'image' ? 'text-[#c8a97e]' : 'text-stone-400 group-hover:text-stone-200'}`} />
          </button>

          {/* Hairline Divider */}
          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5 shrink-0" />

          {/* Slide Navigation Stepper */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onPrevSlide}
              disabled={currentSlideIdx === 0}
              className="w-7 h-7 rounded-full flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/[0.06] active:scale-95 disabled:opacity-20 transition-all cursor-pointer"
              title="이전 슬라이드 (←)"
              aria-label="이전 슬라이드"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handleToggleDrawer('slides')}
              className="px-1 py-0.5 rounded text-[11px] font-mono tabular-nums text-stone-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer select-none group"
              title="클릭하여 전체 슬라이드 썸네일 릴 열기"
            >
              <span className={`font-medium group-hover:underline ${activeDrawer === 'slides' ? 'text-[#c8a97e]' : 'text-[#c8a97e]'}`}>
                {String(currentSlideIdx + 1).padStart(2, '0')}
              </span>
              <span className="text-stone-600 mx-0.5">/</span>
              <span>{String(slidesCount).padStart(2, '0')}</span>
            </button>

            <button
              type="button"
              onClick={onNextSlide}
              disabled={currentSlideIdx === slidesCount - 1}
              className="w-7 h-7 rounded-full flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/[0.06] active:scale-95 disabled:opacity-20 transition-all cursor-pointer"
              title="다음 슬라이드 (→)"
              aria-label="다음 슬라이드"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Hairline Divider */}
          <div className="w-px h-3.5 bg-white/[0.08] mx-0.5 shrink-0" />

          {/* Play/Pause */}
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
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

          {/* Export / Share */}
          {onOpenExporter && (
            <button
              type="button"
              onClick={onOpenExporter}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[#c8a97e] hover:bg-[#d8bc93] active:scale-95 text-[#0e0f12] shadow-[0_2px_10px_rgba(200,169,126,0.25)] transition-all duration-150 cursor-pointer"
              title="슬라이드 배포 및 내보내기 (E)"
              aria-label="슬라이드 배포 및 내보내기"
            >
              <Download className="w-3.5 h-3.5 stroke-[2.2]" />
            </button>
          )}

          {/* Fullscreen */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer"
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
