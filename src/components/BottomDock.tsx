import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Type,
  Palette,
  Columns,
  Shapes,
  X,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Pin,
  Pipette,
  RotateCcw,
  UploadCloud,
  Trash2,
  Plus,
  Minus,
  Layers,
  Gauge,
  Copy,
  Table2,
  Zap,
  Spline,
  Blend
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ThemeId, SlideData, SlideTheme, CuratedFontSetId, TransitionType, InsertImageOptions, SlideCanvasElement, SlideChartType } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { getCuratedFontSet } from '../utils/typography';
import { EDITORIAL_LAYOUTS } from '../constants/layouts';
import { SLIDE_ICON_LIST, IconCategory } from '../utils/slideIcons';
import { BIBLICAL_IMAGES, BIBLICAL_CATEGORIES, BiblicalImageItem } from '../data/biblicalImages';
import { getAccessibleTextColor, getComplementaryAccentsForTheme } from '../utils/themePalettes';
import { batchOptimizeImages, OptimizedImageResult } from '../utils/imageUtils';
import {
  getUserGalleryImages,
  saveUserGalleryImage,
  saveMultipleUserGalleryImages,
  deleteUserGalleryImage,
  UserGalleryImage
} from '../utils/userGalleryStorage';
import { detectMinistryGenre } from '../utils/missionLayoutOptimizer';
import { analyzeSlideContent } from '../utils/slideContentAnalyzer';
import { resolveCanonicalLayoutId } from '../data/slideLayouts';
import { CustomThemeData } from '../utils/customThemes';
import { StudioThemeId } from '../utils/studioTheme';
import {
  DrawerType,
  TRANSITION_LABEL_MAP,
  TransitionVisualIcon
} from './dock/dockUtils';
import { SlidesDrawer } from './dock/SlidesDrawer';
import { TypographyDrawer, TypographyFilter } from './dock/TypographyDrawer';
import { ThemeDrawer, ThemeFilter } from './dock/ThemeDrawer';
import { PaletteDrawer } from './dock/PaletteDrawer';
import { LayoutDrawer, LayoutFilter } from './dock/LayoutDrawer';
import { TransitionDrawer } from './dock/TransitionDrawer';
import { IconDrawer } from './dock/IconDrawer';
import { ImageDrawer } from './dock/ImageDrawer';
import { DataDrawer, ChartInputRow } from './dock/DataDrawer';
import { ShapeDrawer, ShapeCategoryFilter } from './dock/ShapeDrawer';
import { BackgroundDrawer } from './dock/BackgroundDrawer';
import {
  BackgroundFilter,
  BACKGROUND_CATEGORY_TABS,
  getBackgroundPresetById,
} from '../utils/slideBackgrounds';
import { SlideBackgroundPatch } from '../utils/slideUtils';

export type { TransitionType };
export { TransitionVisualIcon };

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
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  onPreviewStudioTheme?: (themeId: StudioThemeId | null) => void;
  currentThemeId?: ThemeId;
  currentTheme?: SlideTheme;
  onChangeTheme?: (themeId: ThemeId) => void;
  customThemes?: CustomThemeData[];
  onOpenCustomThemeModal?: (editingTheme?: CustomThemeData | null) => void;
  onDeleteCustomTheme?: (id: string) => void;
  customAccentColor?: string;
  onChangeAccentColor?: (hex: string) => void;
  activeSlide?: SlideData;
  onApplyLayoutToCurrent: (layoutId: string, sampleMarkdown?: string) => void;
  onChangeSlideAlign?: (align: 'left' | 'center' | 'right') => void;
  onUpdateSlideBackground?: (patch: SlideBackgroundPatch) => void;
  onApplyBackgroundToAllSlides?: (patch: SlideBackgroundPatch) => void;
  onResetAllBackgrounds?: () => void;
  onAutoOptimizeAll?: () => void;
  onInsertIcon: (iconId: string) => void;
  onInsertCanvasElement?: (element: SlideCanvasElement) => void;
  onInsertTable?: (tableMarkdown: string) => void;
  onInsertChart?: (chartType: SlideChartType, rows: ChartInputRow[]) => void;
  isTableSortable?: boolean;
  onToggleTableSortable?: (sortable: boolean) => void;
  onSortTable?: (colIdx: number, direction?: 'asc' | 'desc') => void;
  tableSortState?: { colIdx: number; direction: 'asc' | 'desc' } | null;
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
  uiFontScale?: number;
  onChangeUiFontScale?: (scale: number) => void;
  isDimmed?: boolean;
  isGuestSession?: boolean;
}

interface DockButtonProps {
  icon: React.ReactNode;
  label?: string;
  showActiveLabel?: boolean;
  tooltip: string;
  ariaLabel: string;
  isActive?: boolean;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  children?: React.ReactNode;
}

function DockButton({
  icon,
  label,
  showActiveLabel = true,
  tooltip,
  ariaLabel,
  isActive = false,
  disabled = false,
  onClick,
  className = '',
  children,
}: DockButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);

  const suppressTooltip = Boolean(disabled || (isActive && label && showActiveLabel) || isActive);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideTooltip = useCallback(() => {
    clearTimer();
    setTooltipPos(null);
  }, [clearTimer]);

  const scheduleTooltip = useCallback(() => {
    if (suppressTooltip) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      const el = btnRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const clampedLeft = Math.max(48, Math.min(rect.left + rect.width / 2, window.innerWidth - 48));
      setTooltipPos({
        top: rect.top - 8,
        left: clampedLeft,
      });
    }, 100);
  }, [clearTimer, suppressTooltip]);

  useEffect(() => {
    if (suppressTooltip) {
      hideTooltip();
    }
  }, [suppressTooltip, hideTooltip]);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        onClick={(e) => {
          hideTooltip();
          onClick?.(e);
        }}
        onMouseEnter={scheduleTooltip}
        onMouseLeave={hideTooltip}
        onFocus={scheduleTooltip}
        onBlur={hideTooltip}
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={hideTooltip}
        aria-label={ariaLabel}
        aria-pressed={isActive || undefined}
        className={`h-8 min-w-8 px-2 rounded-[3px] inline-flex items-center justify-center transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] disabled:opacity-30 disabled:pointer-events-none ${
          isActive
            ? 'bg-current/8 opacity-100 text-[var(--studio-ink)] font-medium'
            : 'opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]'
        } ${className}`}
      >
        <span className="inline-flex items-center justify-center shrink-0">{icon}</span>
        {children}
        <AnimatePresence initial={false}>
          {isActive && label && showActiveLabel && (
            <motion.span
              key="active-label"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden whitespace-nowrap inline-flex items-center"
            >
              <span className="pl-1.5 text-[12px] font-medium tracking-[-0.01em] whitespace-nowrap">
                {label}
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {tooltipPos && !suppressTooltip && (
              <motion.div
                role="tooltip"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 2 }}
                transition={{ duration: 0.11, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  top: `${tooltipPos.top}px`,
                  left: `${tooltipPos.left}px`,
                  transform: 'translate(-50%, -100%)',
                  zIndex: 9999,
                }}
                className="px-2 py-1 rounded-[3px] bg-[var(--studio-ink)] text-[var(--studio-bg)] text-[11px] font-mono leading-tight tracking-[-0.01em] shadow-[0_6px_16px_-4px_rgba(0,0,0,0.28)] whitespace-nowrap pointer-events-none select-none"
              >
                {tooltip}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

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
  studioThemeId = 'bw',
  onChangeStudioTheme,
  onPreviewStudioTheme,
  currentThemeId = 'studio-bw',
  currentTheme: currentThemeProp,
  onChangeTheme,
  customThemes = [],
  onOpenCustomThemeModal,
  onDeleteCustomTheme,
  customAccentColor,
  onChangeAccentColor,
  activeSlide,
  onApplyLayoutToCurrent,
  onChangeSlideAlign,
  onUpdateSlideBackground,
  onApplyBackgroundToAllSlides,
  onResetAllBackgrounds,
  onAutoOptimizeAll,
  onInsertIcon,
  onInsertCanvasElement,
  onInsertTable,
  onInsertChart,
  isTableSortable,
  onToggleTableSortable,
  onSortTable,
  tableSortState,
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
  uiFontScale = 1,
  onChangeUiFontScale,
  isDimmed = false,
  isGuestSession = false
}: BottomDockProps) {
  const [activeDrawer, setActiveDrawer] = useState<DrawerType>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [layoutFilter, setLayoutFilter] = useState<LayoutFilter>('all');
  const [fontFilter, setFontFilter] = useState<TypographyFilter>('all');
  const [shapeFilter, setShapeFilter] = useState<ShapeCategoryFilter>('all');
  const [backgroundFilter, setBackgroundFilter] = useState<BackgroundFilter>('all');

  const [iconSearchTerm, setIconSearchTerm] = useState('');
  const [selectedIconCategory, setSelectedIconCategory] = useState<IconCategory>('faith');
  const [selectedImageCategory, setSelectedImageCategory] = useState<string>('all');
  const [userImages, setUserImages] = useState<UserGalleryImage[]>([]);
  const [isOptimizingImages, setIsOptimizingImages] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState<{ current: number; total: number } | null>(null);
  const [isDraggingOverShelf, setIsDraggingOverShelf] = useState(false);
  const [isImageCropping, setIsImageCropping] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const userImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSlidesDrawerOpen !== undefined) {
      if (isSlidesDrawerOpen) {
        setActiveDrawer('slides');
      } else {
        setActiveDrawer((prev) => (prev === 'slides' ? null : prev));
      }
    }
  }, [isSlidesDrawerOpen]);

  useEffect(() => {
    if (isGuestSession) {
      setUserImages([]);
      return;
    }
    let isMounted = true;
    getUserGalleryImages()
      .then((imgs) => {
        if (isMounted) setUserImages(imgs);
      })
      .catch((err) => console.warn('Failed to load user gallery from IndexedDB:', err));
    return () => {
      isMounted = false;
    };
  }, [isGuestSession]);

  const handleUserFilesUpload = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsOptimizingImages(true);
    setOptimizationProgress({ current: 0, total: files.length });

    try {
      const optimized = await batchOptimizeImages(files, (current, total) => {
        setOptimizationProgress({ current, total });
      });

      if (optimized.length > 0) {
        if (isGuestSession) {
          const guestImgs: UserGalleryImage[] = optimized.map((item, idx) => ({
            id: `guest-img-${Date.now()}-${idx}`,
            name: item.name,
            originalName: item.originalName,
            dataUrl: item.dataUrl,
            thumbUrl: item.thumbUrl,
            width: item.width,
            height: item.height,
            format: item.format,
            originalSizeBytes: item.originalSizeBytes,
            optimizedSizeBytes: item.optimizedSizeBytes,
            createdAt: Date.now(),
          }));
          setUserImages((prev) => [...guestImgs, ...prev]);
        } else {
          const saved = await saveMultipleUserGalleryImages(optimized);
          setUserImages((prev) => [...saved, ...prev]);
        }
        setSelectedImageCategory('user');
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

  const handleSaveCroppedImage = async (cropped: OptimizedImageResult): Promise<UserGalleryImage> => {
    if (isGuestSession) {
      const guestImg: UserGalleryImage = {
        id: cropped.id,
        name: cropped.name,
        originalName: cropped.originalName,
        dataUrl: cropped.dataUrl,
        thumbUrl: cropped.thumbUrl,
        width: cropped.width,
        height: cropped.height,
        format: cropped.format,
        originalSizeBytes: cropped.originalSizeBytes,
        optimizedSizeBytes: cropped.optimizedSizeBytes,
        createdAt: cropped.createdAt
      };
      setUserImages((prev) => [guestImg, ...prev]);
      setSelectedImageCategory('user');
      return guestImg;
    }

    const saved = await saveUserGalleryImage(cropped);
    setUserImages((prev) => [saved, ...prev]);
    setSelectedImageCategory('user');
    return saved;
  };

  const handleDeleteUserImage = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      if (!isGuestSession) {
        await deleteUserGalleryImage(id);
      }
      setUserImages((prev) => prev.filter((img) => img.id !== id));
    } catch (err) {
      console.error('Failed to delete image:', err);
    }
  };

  useEffect(() => {
    if (isImageDrawerOpen) {
      setActiveDrawer('image');
    } else {
      setActiveDrawer((prev) => (prev === 'image' ? null : prev));
    }
  }, [isImageDrawerOpen]);

  const customThemeObj = customThemes.find((ct) => ct.id === currentThemeId);
  const customAccessibleTextHex = customThemeObj
    ? getAccessibleTextColor(customThemeObj.bgHex, customThemeObj.textHex)
    : '';
  const currentTheme =
    currentThemeProp ||
    (customThemeObj
      ? {
          id: customThemeObj.id,
          name: customThemeObj.name,
          bg: `bg-[${customThemeObj.bgHex}]`,
          text: `text-[${customAccessibleTextHex}]`,
          accent: 'text-custom-accent',
          muted: `text-[${customAccessibleTextHex}]/60`,
          fontFamily: '',
          fontClass: '',
          cardBg: `bg-[${customThemeObj.cardHex}]`,
          accentBg: 'bg-custom-accent-subtle',
          accentBorder: 'border-custom-accent-subtle',
          categoryBadge: '사용자 정의',
          previewColors: {
            bg: customThemeObj.bgHex,
            card: customThemeObj.cardHex,
            text: customAccessibleTextHex,
            accent: customThemeObj.accentHex
          },
          accentHex: customThemeObj.accentHex,
          isCustom: true
        }
      : SLIDE_THEMES[currentThemeId] || SLIDE_THEMES['sejong-editorial']);

  const complementaryAccents = getComplementaryAccentsForTheme(currentThemeId);
  const activeAccentHex = customAccentColor || currentTheme.previewColors?.accent || '#DFD6C7';
  const currentAccent = complementaryAccents.find(
    (a) => a.hex.toLowerCase() === activeAccentHex.toLowerCase()
  );
  const currentAccentName = currentAccent ? currentAccent.name : '사용자 조색';

  const currentFontSet = getCuratedFontSet(currentFontSetId);
  const resolvedLayoutId = resolveCanonicalLayoutId(
    activeSlide?.layoutPreset || activeSlide?.type || 'cover'
  );
  const currentLayoutPreset = EDITORIAL_LAYOUTS.find((l) => l.id === resolvedLayoutId) || {
    id: resolvedLayoutId || 'cover',
    name: '커스텀 레이아웃',
    badge: (resolvedLayoutId || 'cover').toUpperCase(),
    sample: ''
  };

  const activeAnalysis = useMemo(
    () => (activeSlide ? analyzeSlideContent(activeSlide, currentSlideIdx, slidesCount) : null),
    [activeSlide, currentSlideIdx, slidesCount]
  );

  const handleCloseDrawer = () => {
    setActiveDrawer(null);
    setIsImageCropping(false);
    if (isImageDrawerOpen) {
      onToggleImageDrawer?.(false);
    }
    if (isSlidesDrawerOpen) {
      onToggleSlidesDrawer?.(false);
    }
  };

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
  }, [activeDrawer, isImageDrawerOpen, isSlidesDrawerOpen, isPinned]);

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
  }, [activeDrawer, isImageDrawerOpen, isSlidesDrawerOpen]);

  const handleToggleDrawer = (type: NonNullable<DrawerType>) => {
    const next = activeDrawer === type ? null : type;
    setActiveDrawer(next);
    if (next !== 'image') {
      setIsImageCropping(false);
    }
    if (next === 'image') {
      if (!isImageDrawerOpen) onToggleImageDrawer?.(true);
    } else if (isImageDrawerOpen) {
      onToggleImageDrawer?.(false);
    }
    if (type === 'slides') {
      onToggleSlidesDrawer?.(next === 'slides');
    } else if (isSlidesDrawerOpen) {
      onToggleSlidesDrawer?.(false);
    }
  };

  const filteredIcons = SLIDE_ICON_LIST.filter((icon) => {
    if (icon.category !== selectedIconCategory) return false;
    if (!iconSearchTerm.trim()) return true;
    const term = iconSearchTerm.toLowerCase().trim();
    return (
      icon.name.toLowerCase().includes(term) ||
      icon.id.toLowerCase().includes(term) ||
      icon.keywords.some((k) => k.toLowerCase().includes(term))
    );
  });

  const filteredGalleryImages = BIBLICAL_IMAGES.filter((img) => {
    if (selectedImageCategory === 'all') return true;
    return img.category === selectedImageCategory;
  });

  const ministryContext = activeSlide ? detectMinistryGenre(activeSlide) : null;

  const handleSelectImage = (img: BiblicalImageItem, mode: 'smart-fit' | 'append' = 'smart-fit') => {
    if (onInsertImage) {
      onInsertImage({ url: img.url, alt: img.title, mode });
    } else if (onOpenImageGallery) {
      onOpenImageGallery();
    }
    if (!isPinned) handleCloseDrawer();
  };

  const handleSelectUserImage = (img: UserGalleryImage, mode: 'smart-fit' | 'append' = 'smart-fit') => {
    if (onInsertImage) {
      onInsertImage({ url: img.dataUrl, alt: img.name, mode });
    }
    if (!isPinned) handleCloseDrawer();
  };

  const galleryCategories = [
    { id: 'all', label: '전체' },
    {
      id: 'user',
      label: userImages.length > 0 ? `내 사진 (${userImages.length})` : '내 사진'
    },
    ...BIBLICAL_CATEGORIES.filter((c) => c.id !== 'all')
  ];

  return (
    <div ref={containerRef} className="relative w-full shrink-0 select-none pointer-events-auto">
      {/* Centered Floating Editorial Popover */}
      <AnimatePresence>
        {activeDrawer && (
          <div className="absolute bottom-[calc(100%+12px)] left-0 right-0 z-40 px-4 pointer-events-none flex justify-center">
            <motion.div
              initial={{ y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 6, opacity: 0 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto w-full mx-auto bg-[var(--studio-surface)]/95 backdrop-blur-md border border-[var(--studio-border-strong)] rounded-[3px] shadow-[0_12px_36px_rgba(0,0,0,0.08)] flex flex-col overflow-hidden ${
                activeDrawer === 'data' ? 'max-w-[820px]' : 'max-w-[740px]'
              }`}
            >
              {/* Ultra-Slim Popover Header (h-9 px-3.5) */}
              <div className="h-9 px-3.5 border-b border-[var(--studio-border)] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0 shrink-0">
                  <span className="flex items-center justify-center text-[var(--studio-accent)] shrink-0">
                    {activeDrawer === 'slides' && <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'typography' && <Type className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'theme' && <Palette className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'palette' && <Pipette className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'background' && <Blend className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'layout' && <Columns className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'transition' && (
                      <TransitionVisualIcon
                        type={transitionEffect}
                        className="w-3.5 h-3.5 text-[var(--studio-accent)]"
                        strokeWidth={1.5}
                      />
                    )}
                    {activeDrawer === 'icon' && <Shapes className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'shape' && <Spline className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'data' && <Table2 className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {activeDrawer === 'image' && <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  </span>
                  <span className="font-sans text-[13px] font-medium text-[var(--studio-ink)] tracking-[-0.01em] whitespace-nowrap">
                    {activeDrawer === 'slides' && `슬라이드 · ${slidesCount}장`}
                    {activeDrawer === 'typography' && '서체'}
                    {activeDrawer === 'theme' && '테마'}
                    {activeDrawer === 'palette' && '강조 색조'}
                    {activeDrawer === 'background' && '배경'}
                    {activeDrawer === 'layout' && '레이아웃'}
                    {activeDrawer === 'transition' && '장면 전환'}
                    {activeDrawer === 'icon' && '심볼'}
                    {activeDrawer === 'shape' && '도형 · 연결선'}
                    {activeDrawer === 'data' && '데이터 삽입'}
                    {activeDrawer === 'image' && '이미지'}
                  </span>
                  {activeDrawer === 'slides' && (
                    <span className="hidden sm:inline-block text-[11px] font-mono opacity-55 tabular-nums whitespace-nowrap">
                      {String(currentSlideIdx + 1).padStart(2, '0')}번
                    </span>
                  )}
                  {activeDrawer === 'background' && (activeSlide?.background || activeSlide?.backgroundPattern) && (
                    <span className="hidden sm:inline-block text-[12px] font-medium text-[var(--studio-accent)] whitespace-nowrap truncate max-w-[180px]">
                      · {[
                        getBackgroundPresetById(activeSlide?.background)?.label,
                        getBackgroundPresetById(activeSlide?.backgroundPattern)?.label,
                      ]
                        .filter(Boolean)
                        .join(' + ')}
                    </span>
                  )}
                  {activeDrawer === 'layout' && (
                    <span className="hidden sm:inline-block text-[12px] font-medium text-[var(--studio-accent)] whitespace-nowrap">
                      · {currentLayoutPreset.name.split('(')[0].trim()}
                    </span>
                  )}
                  {activeDrawer === 'transition' && (
                    <span className="hidden sm:inline-block text-[12px] font-medium text-[var(--studio-accent)] whitespace-nowrap">
                      · {TRANSITION_LABEL_MAP[transitionEffect] || '효과 없음'}
                    </span>
                  )}
                  {activeDrawer === 'image' && ministryContext && (
                    <span className="hidden sm:inline-block text-[11px] font-mono opacity-55 whitespace-nowrap">
                      · {ministryContext.label}
                    </span>
                  )}
                  {activeDrawer === 'icon' && (
                    <span className="hidden sm:inline-block text-[11px] opacity-55 whitespace-nowrap">
                      · 텍스트 커서 위치에 삽입
                    </span>
                  )}
                </div>

                {/* Center: Minimal Inline Category Filter Tabs */}
                {activeDrawer === 'background' && (
                  <div className="flex items-center gap-0.5 overflow-x-auto luxury-stealth-scroll">
                    {BACKGROUND_CATEGORY_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setBackgroundFilter(tab.id)}
                        className={`h-6 px-2 rounded-[3px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          backgroundFilter === tab.id
                            ? 'bg-current/8 text-[var(--studio-ink)] opacity-100'
                            : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {activeDrawer === 'theme' && (
                  <div className="flex items-center gap-0.5 overflow-x-auto luxury-stealth-scroll">
                    {(
                      [
                        { id: 'all', label: '전체' },
                        { id: 'light', label: '라이트' },
                        { id: 'dark', label: '다크' },
                        { id: 'custom', label: '커스텀' }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setThemeFilter(tab.id)}
                        className={`h-6 px-2 rounded-[3px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          themeFilter === tab.id
                            ? 'bg-current/8 text-[var(--studio-ink)] opacity-100'
                            : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {activeDrawer === 'layout' && (
                  <div className="flex items-center gap-0.5 overflow-x-auto luxury-stealth-scroll">
                    {(
                      [
                        { id: 'all', label: '전체' },
                        { id: 'basic', label: '기본' },
                        { id: 'split', label: '분할' },
                        { id: 'diagram', label: '다이어그램' }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setLayoutFilter(tab.id)}
                        className={`h-6 px-2 rounded-[3px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          layoutFilter === tab.id
                            ? 'bg-current/8 text-[var(--studio-ink)] opacity-100'
                            : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {activeDrawer === 'typography' && (
                  <div className="flex items-center gap-0.5 overflow-x-auto luxury-stealth-scroll">
                    {(
                      [
                        { id: 'all', label: '전체' },
                        { id: 'serif', label: '세리프' },
                        { id: 'sans', label: '산세리프' }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFontFilter(tab.id)}
                        className={`h-6 px-2 rounded-[3px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          fontFilter === tab.id
                            ? 'bg-current/8 text-[var(--studio-ink)] opacity-100'
                            : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {activeDrawer === 'shape' && (
                  <div className="flex items-center gap-0.5 overflow-x-auto luxury-stealth-scroll">
                    {(
                      [
                        { id: 'all', label: '전체' },
                        { id: 'shapes', label: '도형' },
                        { id: 'connectors', label: '연결선' },
                        { id: 'annotations', label: '텍스트·카드' }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setShapeFilter(tab.id)}
                        className={`h-6 px-2 rounded-[3px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          shapeFilter === tab.id
                            ? 'bg-current/8 text-[var(--studio-ink)] opacity-100'
                            : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Right Controls */}
                <div className="flex items-center gap-1 shrink-0">
                  {activeDrawer === 'slides' && onAddSlide && (
                    <button
                      type="button"
                      onClick={() => onAddSlide()}
                      className="w-6 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]"
                      title="슬라이드 추가"
                      aria-label="슬라이드 추가"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  )}

                  {activeDrawer === 'layout' && onAutoOptimizeAll && (
                    <button
                      type="button"
                      onClick={onAutoOptimizeAll}
                      className="h-6 px-2 rounded-[3px] text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)] whitespace-nowrap"
                      title="전체 슬라이드 자동 최적화"
                    >
                      <Zap className="w-3 h-3 text-[var(--studio-accent)]" strokeWidth={1.5} />
                      <span className="hidden sm:inline">전체 최적화</span>
                    </button>
                  )}

                  {activeDrawer === 'transition' && (
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)]">
                        <Gauge className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                        <input
                          type="range"
                          min="0.1"
                          max="1.0"
                          step="0.05"
                          value={transitionDuration}
                          onChange={(e) => onChangeTransitionDuration?.(parseFloat(e.target.value))}
                          className="w-14 sm:w-16 h-1 bg-[var(--studio-border-strong)] rounded-none appearance-none cursor-pointer accent-[var(--studio-accent)]"
                          title={`전환 속도: ${transitionDuration.toFixed(2)}초`}
                          aria-label="슬라이드 전환 애니메이션 속도"
                        />
                        <span className="text-[11px] font-mono opacity-55 tabular-nums text-[var(--studio-ink)] min-w-[34px] text-right">
                          {transitionDuration.toFixed(2)}s
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onChangeTransitionEffect?.('none')}
                        className={`w-6 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
                          transitionEffect === 'none'
                            ? 'bg-current/8 opacity-100 text-[var(--studio-ink)]'
                            : 'opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]'
                        }`}
                        title="전환 효과 해제"
                        aria-label="전환 효과 해제"
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  )}

                  {activeDrawer === 'image' && !isImageCropping && (
                    <button
                      type="button"
                      onClick={() => userImageInputRef.current?.click()}
                      className="w-6 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]"
                      title="고해상도 사진 등록 (WebP 변환)"
                      aria-label="사진 등록"
                    >
                      <UploadCloud className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  )}

                  {activeDrawer === 'palette' && customAccentColor && (
                    <button
                      type="button"
                      onClick={() => onChangeAccentColor?.('')}
                      className="w-6 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer opacity-60 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]"
                      title="테마 기본 색조로 복원"
                      aria-label="기본색 복원"
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  )}

                  <span className="h-3.5 w-[1px] bg-current/15 mx-0.5" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => setIsPinned((prev) => !prev)}
                    className={`w-6 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
                      isPinned
                        ? 'text-[var(--studio-accent)] bg-current/8 opacity-100'
                        : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
                    }`}
                    title={isPinned ? '서랍 고정 해제' : '서랍 고정'}
                    aria-label="드로워 고정"
                  >
                    <Pin className={`w-3.5 h-3.5 transition-transform ${isPinned ? 'rotate-45' : ''}`} strokeWidth={1.5} />
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseDrawer}
                    className="w-6 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6 transition-colors cursor-pointer"
                    title="닫기 (ESC)"
                    aria-label="서랍 닫기"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              {/* Popover Body */}
              <div
                className={`p-3 flex flex-col min-h-0 ${
                  activeDrawer === 'data'
                    ? 'h-[300px] overflow-hidden'
                    : activeDrawer === 'image' && isImageCropping
                    ? 'h-[380px] overflow-hidden'
                    : activeDrawer === 'icon' || activeDrawer === 'image'
                    ? 'h-[260px] overflow-hidden'
                    : activeDrawer === 'background'
                    ? 'max-h-[360px] overflow-hidden'
                    : activeDrawer === 'layout'
                    ? 'max-h-[340px] overflow-y-auto custom-scrollbar'
                    : 'max-h-[260px] overflow-y-auto custom-scrollbar'
                }`}
              >
                {activeDrawer === 'slides' && (
                  <SlidesDrawer
                    slides={slides}
                    currentSlideIdx={currentSlideIdx}
                    currentThemeId={currentThemeId}
                    currentTheme={currentTheme}
                    currentFontSetId={currentFontSetId}
                    onSelectSlide={onSelectSlide}
                    onAddSlide={onAddSlide}
                    onDuplicateSlide={onDuplicateSlide}
                    onDeleteSlide={onDeleteSlide}
                    draggedIdx={draggedIdx}
                    dragOverIdx={dragOverIdx}
                    handleDragStart={handleDragStart}
                    handleDragOver={handleDragOver}
                    handleDragEnd={handleDragEnd}
                    handleDrop={handleDrop}
                  />
                )}

                {activeDrawer === 'typography' && (
                  <TypographyDrawer
                    currentFontSetId={currentFontSetId}
                    onChangeFontSet={onChangeFontSet}
                    filter={fontFilter}
                  />
                )}

                {activeDrawer === 'theme' && (
                  <ThemeDrawer
                    currentThemeId={currentThemeId}
                    customThemes={customThemes}
                    onChangeTheme={onChangeTheme}
                    onOpenCustomThemeModal={onOpenCustomThemeModal}
                    onDeleteCustomTheme={onDeleteCustomTheme}
                    filter={themeFilter}
                  />
                )}

                {activeDrawer === 'palette' && (
                  <PaletteDrawer
                    complementaryAccents={complementaryAccents}
                    activeAccentHex={activeAccentHex}
                    onChangeAccentColor={onChangeAccentColor}
                  />
                )}

                {activeDrawer === 'background' && onUpdateSlideBackground && (
                  <BackgroundDrawer
                    activeSlide={activeSlide}
                    currentTheme={currentTheme}
                    customAccentColor={customAccentColor}
                    filter={backgroundFilter}
                    slidesCount={slidesCount}
                    onUpdateBackground={onUpdateSlideBackground}
                    onApplyToAllSlides={(patch) => onApplyBackgroundToAllSlides?.(patch)}
                    onResetAllBackgrounds={() => onResetAllBackgrounds?.()}
                  />
                )}

                {activeDrawer === 'layout' && (
                  <LayoutDrawer
                    activeSlide={activeSlide}
                    activeAnalysis={activeAnalysis}
                    onApplyLayoutToCurrent={onApplyLayoutToCurrent}
                    onChangeSlideAlign={onChangeSlideAlign}
                    onAutoOptimizeAll={onAutoOptimizeAll}
                    filter={layoutFilter}
                  />
                )}

                {activeDrawer === 'transition' && (
                  <TransitionDrawer
                    transitionEffect={transitionEffect}
                    onChangeTransitionEffect={onChangeTransitionEffect}
                  />
                )}

                {activeDrawer === 'icon' && (
                  <IconDrawer
                    selectedIconCategory={selectedIconCategory}
                    onSelectIconCategory={setSelectedIconCategory}
                    iconSearchTerm={iconSearchTerm}
                    onChangeIconSearchTerm={setIconSearchTerm}
                    filteredIcons={filteredIcons}
                    onInsertIcon={onInsertIcon}
                  />
                )}

                {activeDrawer === 'shape' && (
                  <ShapeDrawer
                    activeAccentHex={activeAccentHex}
                    filter={shapeFilter}
                    onInsertShape={(element) => {
                      onInsertCanvasElement?.(element);
                      if (!isPinned) handleCloseDrawer();
                    }}
                  />
                )}

                {activeDrawer === 'data' && (
                  <DataDrawer
                    activeSlide={activeSlide}
                    currentTheme={currentTheme}
                    isTableSortable={isTableSortable}
                    onToggleTableSortable={onToggleTableSortable}
                    onSortTable={onSortTable}
                    tableSortState={tableSortState}
                    onInsertTable={(tableMd) => {
                      onInsertTable?.(tableMd);
                      if (!isPinned) handleCloseDrawer();
                    }}
                    onInsertChart={(chartType, rows) => {
                      onInsertChart?.(chartType, rows);
                      if (!isPinned) handleCloseDrawer();
                    }}
                  />
                )}

                {activeDrawer === 'image' && (
                  <ImageDrawer
                    galleryCategories={galleryCategories}
                    selectedImageCategory={selectedImageCategory}
                    onSelectImageCategory={setSelectedImageCategory}
                    ministryContext={ministryContext}
                    userImages={userImages}
                    filteredGalleryImages={filteredGalleryImages}
                    isOptimizingImages={isOptimizingImages}
                    optimizationProgress={optimizationProgress}
                    isDraggingOverShelf={isDraggingOverShelf}
                    onSetDraggingOverShelf={setIsDraggingOverShelf}
                    userImageInputRef={userImageInputRef}
                    onUserFilesUpload={handleUserFilesUpload}
                    onDeleteUserImage={handleDeleteUserImage}
                    onSelectImage={handleSelectImage}
                    onSelectUserImage={handleSelectUserImage}
                    onSaveCroppedImage={handleSaveCroppedImage}
                    onCropModeChange={setIsImageCropping}
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Anchored Editorial Control Bar (VS Code Codicon-Inspired Flat Toolbar) */}
      <div
        data-dimmed={isDimmed ? 'true' : 'false'}
        className="min-h-12 py-1.5 px-4 sm:px-6 bg-[var(--studio-surface)] border-t border-[var(--studio-border)] flex items-center justify-between gap-2 text-[13px] text-[var(--studio-ink)] overflow-x-auto luxury-stealth-scroll"
      >
        {/* Left: Slide Actions & Deck List */}
        <div className="flex items-center gap-0.5 shrink-0">
          {(onAddSlideAfter || onAddSlide) && (
            <DockButton
              icon={<Plus className="w-4 h-4" strokeWidth={1.5} />}
              tooltip="현재 슬라이드 뒤에 추가"
              ariaLabel="슬라이드 추가"
              onClick={() => (onAddSlideAfter ? onAddSlideAfter(currentSlideIdx) : onAddSlide?.())}
            />
          )}

          {onDuplicateSlide && (
            <DockButton
              icon={<Copy className="w-4 h-4" strokeWidth={1.5} />}
              tooltip="현재 슬라이드 복제"
              ariaLabel="슬라이드 복제"
              onClick={(e) => onDuplicateSlide(currentSlideIdx, e)}
            />
          )}

          {onDeleteSlide && slidesCount > 1 && (
            <DockButton
              icon={<Trash2 className="w-4 h-4" strokeWidth={1.5} />}
              tooltip="현재 슬라이드 삭제"
              ariaLabel="슬라이드 삭제"
              onClick={(e) => onDeleteSlide(currentSlideIdx, e)}
            />
          )}

          <span className="h-3.5 w-[1px] bg-current/15 mx-1.5 shrink-0" aria-hidden="true" />

          <DockButton
            icon={<Layers className="w-4 h-4" strokeWidth={1.5} />}
            tooltip={`슬라이드 목록 (총 ${slidesCount}장)`}
            ariaLabel="슬라이드 썸네일"
            isActive={activeDrawer === 'slides'}
            showActiveLabel={false}
            onClick={() => handleToggleDrawer('slides')}
          >
            <span className="pl-1.5 text-[12px] font-medium font-mono tabular-nums">
              {slidesCount}
            </span>
          </DockButton>
        </div>

        {/* Center: 3 Semantic Tool Groups (Style | Structure | Insert) */}
        <div className="flex items-center gap-0.5 shrink-0">
          {/* Group 1: Style (테마, 서체, 색조) */}
          <DockButton
            icon={<Palette className="w-4 h-4" strokeWidth={1.5} />}
            label="테마"
            tooltip={`테마 · ${currentTheme.name.split('(')[0].trim()}`}
            ariaLabel="슬라이드 테마"
            isActive={activeDrawer === 'theme'}
            onClick={() => handleToggleDrawer('theme')}
          />

          <DockButton
            icon={<Type className="w-4 h-4" strokeWidth={1.5} />}
            label="서체"
            tooltip={`서체 · ${currentFontSet.shortName}`}
            ariaLabel="서체 선택"
            isActive={activeDrawer === 'typography'}
            onClick={() => handleToggleDrawer('typography')}
          />

          <DockButton
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={1.5} />
                <circle cx="12" cy="12" r="4.5" fill={activeAccentHex} />
              </svg>
            }
            label="색조"
            tooltip={`강조 색조 · ${currentAccentName}`}
            ariaLabel="보완 악센트 컬러 선택기"
            isActive={activeDrawer === 'palette'}
            onClick={() => handleToggleDrawer('palette')}
          />

          <DockButton
            icon={<Blend className="w-4 h-4" strokeWidth={1.5} />}
            label="배경"
            tooltip={
              activeSlide?.background || activeSlide?.backgroundPattern
                ? `배경 · ${[
                    getBackgroundPresetById(activeSlide?.background)?.label,
                    getBackgroundPresetById(activeSlide?.backgroundPattern)?.label,
                  ]
                    .filter(Boolean)
                    .join(' + ')}`
                : '슬라이드 배경 (그라데이션 · 패턴 · 텍스처)'
            }
            ariaLabel="슬라이드 배경 설정"
            isActive={activeDrawer === 'background'}
            onClick={() => handleToggleDrawer('background')}
          />

          <span className="h-3.5 w-[1px] bg-current/15 mx-1.5 shrink-0" aria-hidden="true" />

          {/* Group 2: Structure (레이아웃, 전환) */}
          <DockButton
            icon={<Columns className="w-4 h-4" strokeWidth={1.5} />}
            label="레이아웃"
            tooltip={`레이아웃 · ${currentLayoutPreset.name}`}
            ariaLabel="레이아웃 구조"
            isActive={activeDrawer === 'layout'}
            onClick={() => handleToggleDrawer('layout')}
          />

          <DockButton
            icon={
              <TransitionVisualIcon
                type={transitionEffect}
                className="w-4 h-4"
                strokeWidth={1.5}
              />
            }
            label="전환"
            tooltip={`전환 · ${TRANSITION_LABEL_MAP[transitionEffect] || '효과 없음'}`}
            ariaLabel="전환 갤러리"
            isActive={activeDrawer === 'transition'}
            onClick={() => handleToggleDrawer('transition')}
          />

          <span className="h-3.5 w-[1px] bg-current/15 mx-1.5 shrink-0" aria-hidden="true" />

          {/* Group 3: Insert (도형, 데이터, 심볼, 이미지) */}
          <DockButton
            icon={<Spline className="w-4 h-4" strokeWidth={1.5} />}
            label="도형"
            tooltip="도형 및 연결선 삽입"
            ariaLabel="도형 및 연결선 삽입"
            isActive={activeDrawer === 'shape'}
            onClick={() => handleToggleDrawer('shape')}
          />

          <DockButton
            icon={<Table2 className="w-4 h-4" strokeWidth={1.5} />}
            label="데이터"
            tooltip="표 / 차트 데이터 삽입"
            ariaLabel="데이터 표 및 차트 삽입"
            isActive={activeDrawer === 'data'}
            onClick={() => handleToggleDrawer('data')}
          />

          <DockButton
            icon={<Shapes className="w-4 h-4" strokeWidth={1.5} />}
            label="심볼"
            tooltip="심볼 라이브러리"
            ariaLabel="심볼 라이브러리"
            isActive={activeDrawer === 'icon'}
            onClick={() => handleToggleDrawer('icon')}
          />

          <DockButton
            icon={<ImageIcon className="w-4 h-4" strokeWidth={1.5} />}
            label="이미지"
            tooltip="이미지 라이브러리"
            ariaLabel="이미지 갤러리"
            isActive={activeDrawer === 'image'}
            onClick={() => handleToggleDrawer('image')}
          />
        </div>

        {/* Right: Stepper & Flattened Font Scale Control */}
        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center gap-0.5">
            <DockButton
              icon={<ChevronLeft className="w-4 h-4" strokeWidth={1.5} />}
              tooltip="이전 슬라이드 (←)"
              ariaLabel="이전 슬라이드"
              disabled={currentSlideIdx === 0}
              onClick={onPrevSlide}
            />

            <button
              type="button"
              onClick={() => handleToggleDrawer('slides')}
              className="h-8 px-2 rounded-[3px] text-[11px] font-mono tabular-nums opacity-55 hover:opacity-100 hover:bg-current/6 transition-colors cursor-pointer select-none whitespace-nowrap focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)]"
              title="클릭하여 전체 슬라이드 목록 열기"
              aria-label="전체 슬라이드 목록 열기"
            >
              <span className="font-semibold">
                {String(currentSlideIdx + 1).padStart(2, '0')}
              </span>
              <span className="mx-1 opacity-60">/</span>
              <span>{String(slidesCount).padStart(2, '0')}</span>
            </button>

            <DockButton
              icon={<ChevronRight className="w-4 h-4" strokeWidth={1.5} />}
              tooltip="다음 슬라이드 (→)"
              ariaLabel="다음 슬라이드"
              disabled={currentSlideIdx === slidesCount - 1}
              onClick={onNextSlide}
            />
          </div>

          <span className="h-3.5 w-[1px] bg-current/15 mx-1.5 shrink-0" aria-hidden="true" />

          {/* Flattened Global UI Font Scale Control (90% ~ 145%) */}
          <div className="flex items-center gap-0.5 shrink-0">
            <DockButton
              icon={<Minus className="w-4 h-4" strokeWidth={1.5} />}
              tooltip="글자 축소 (-10%)"
              ariaLabel="글자 크기 축소"
              disabled={uiFontScale <= 0.9}
              onClick={() => onChangeUiFontScale?.(Math.max(0.9, uiFontScale - 0.1))}
            />

            <input
              type="range"
              min="0.9"
              max="1.45"
              step="0.05"
              value={uiFontScale}
              onChange={(e) => onChangeUiFontScale?.(parseFloat(e.target.value))}
              className="dock-flat-slider w-16 sm:w-20 mx-1 shrink-0"
              aria-label="앱 전체 글자 크기 슬라이더"
              title={`현재 글자 크기: ${Math.round(uiFontScale * 100)}%`}
            />

            <DockButton
              icon={<Plus className="w-4 h-4" strokeWidth={1.5} />}
              tooltip="글자 확대 (+10%)"
              ariaLabel="글자 크기 확대"
              disabled={uiFontScale >= 1.45}
              onClick={() => onChangeUiFontScale?.(Math.min(1.45, uiFontScale + 0.1))}
            />

            <button
              type="button"
              onClick={() => onChangeUiFontScale?.(1)}
              className={`h-8 px-2 rounded-[3px] font-mono text-[11px] tabular-nums transition-colors cursor-pointer min-w-[44px] text-center whitespace-nowrap hover:bg-current/6 focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                Math.abs(uiFontScale - 1) > 0.01
                  ? 'text-[var(--studio-accent)] font-semibold opacity-100'
                  : 'opacity-55 hover:opacity-100'
              }`}
              title="클릭 시 기본 크기(100%)로 복원"
              aria-label="글자 크기 기본값으로 복원"
            >
              {Math.round(uiFontScale * 100)}%
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
