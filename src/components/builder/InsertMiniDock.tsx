import React, { useState, useEffect, useRef } from 'react';
import {
  Image as ImageIcon,
  Shapes,
  Table2,
  Spline,
  Palette,
  Type,
  Pipette,
  Blend,
  Sparkles,
  ALargeSmall,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import {
  CuratedFontSetId,
  InsertImageOptions,
  SlideCanvasElement,
  SlideChartType,
  SlideData,
  SlideTheme,
  ThemeId,
  TransitionType,
} from '../../types';
import { SLIDE_ICON_LIST, IconCategory } from '../../utils/slideIcons';
import { batchOptimizeImages, OptimizedImageResult } from '../../utils/imageUtils';
import {
  getUserGalleryImages,
  saveUserGalleryImage,
  saveMultipleUserGalleryImages,
  deleteUserGalleryImage,
  UserGalleryImage,
} from '../../utils/userGalleryStorage';
import { CustomThemeData } from '../../utils/customThemes';
import { getComplementaryAccentsForTheme } from '../../utils/themePalettes';
import { SlideBackgroundPatch } from '../../utils/slideUtils';
import { BackgroundFilter, BACKGROUND_CATEGORY_TABS } from '../../utils/slideBackgrounds';
import { ImageDrawer } from '../dock/ImageDrawer';
import { IconDrawer } from '../dock/IconDrawer';
import { DataDrawer, ChartInputRow } from '../dock/DataDrawer';
import { ShapeDrawer, ShapeCategoryFilter } from '../dock/ShapeDrawer';
import { ThemeDrawer, ThemeFilter } from '../dock/ThemeDrawer';
import { TypographyDrawer, TypographyFilter } from '../dock/TypographyDrawer';
import { PaletteDrawer } from '../dock/PaletteDrawer';
import { BackgroundDrawer } from '../dock/BackgroundDrawer';
import { TransitionDrawer } from '../dock/TransitionDrawer';

export type InsertMiniDockTool =
  | 'image'
  | 'icon'
  | 'data'
  | 'shape'
  | 'theme'
  | 'typography'
  | 'palette'
  | 'background'
  | 'transition'
  | 'scale'
  | null;

export interface InsertMiniDockProps {
  activeTool: InsertMiniDockTool;
  onChangeActiveTool: (tool: InsertMiniDockTool) => void;
  activeSlide?: SlideData;
  slidesCount: number;
  currentThemeId: ThemeId;
  currentTheme: SlideTheme;
  customThemes: CustomThemeData[];
  onChangeTheme: (themeId: ThemeId) => void;
  onOpenCustomThemeModal: (editing?: CustomThemeData | null) => void;
  onDeleteCustomTheme: (id: string) => void;
  currentFontSetId: CuratedFontSetId;
  onChangeFontSet: (fontSetId: CuratedFontSetId) => void;
  customAccentColor?: string;
  activeAccentHex: string;
  onChangeAccentColor: (hex: string) => void;
  onUpdateSlideBackground: (patch: SlideBackgroundPatch) => void;
  onApplyBackgroundToAllSlides: (patch: SlideBackgroundPatch) => void;
  onResetAllBackgrounds: () => void;
  transitionEffect: TransitionType;
  onChangeTransitionEffect: (effect: TransitionType) => void;
  transitionDuration: number;
  onChangeTransitionDuration: (duration: number) => void;
  slideFontScale: number;
  onChangeSlideFontScale: (scale: number) => void;
  uiFontScale: number;
  onChangeUiFontScale: (scale: number) => void;
  isGuestSession?: boolean;
  onInsertIcon?: (iconId: string) => void;
  onInsertImage?: (options: InsertImageOptions) => void;
  onInsertCanvasElement?: (element: SlideCanvasElement) => void;
  onInsertTable?: (tableMarkdown: string) => void;
  onInsertChart?: (chartType: SlideChartType, rows: ChartInputRow[]) => void;
  isTableSortable?: boolean;
  onToggleTableSortable?: (sortable: boolean) => void;
  onSortTable?: (colIdx: number, direction?: 'asc' | 'desc') => void;
  tableSortState?: { colIdx: number; direction: 'asc' | 'desc' } | null;
}

type DockToolMeta = {
  id: Exclude<InsertMiniDockTool, null>;
  label: string;
  title: string;
  popoverTitle: string;
  icon: React.ReactNode;
};

const INSERT_DOCK_ITEMS: DockToolMeta[] = [
  {
    id: 'image',
    label: '내 사진',
    title: '내 사진',
    popoverTitle: '내 사진 삽입',
    icon: <ImageIcon className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'icon',
    label: '아이콘',
    title: '아이콘',
    popoverTitle: '아이콘 삽입',
    icon: <Shapes className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'data',
    label: '표 · 차트',
    title: '표 · 차트',
    popoverTitle: '표 · 차트 삽입',
    icon: <Table2 className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'shape',
    label: '도형',
    title: '도형 · 화살표',
    popoverTitle: '도형 · 화살표 삽입',
    icon: <Spline className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
];

const STYLE_DOCK_ITEMS: DockToolMeta[] = [
  {
    id: 'theme',
    label: '테마',
    title: '테마',
    popoverTitle: '슬라이드 테마',
    icon: <Palette className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'typography',
    label: '서체',
    title: '서체',
    popoverTitle: '슬라이드 서체',
    icon: <Type className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'palette',
    label: '강조색',
    title: '강조색',
    popoverTitle: '강조색 팔레트',
    icon: <Pipette className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'background',
    label: '배경',
    title: '배경',
    popoverTitle: '슬라이드 배경',
    icon: <Blend className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'transition',
    label: '전환 효과',
    title: '전환 효과',
    popoverTitle: '화면 전환 효과',
    icon: <Sparkles className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'scale',
    label: '글자 크기',
    title: '글자 크기',
    popoverTitle: '글자 크기 조절',
    icon: <ALargeSmall className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
];

const ALL_DOCK_ITEMS = [...INSERT_DOCK_ITEMS, ...STYLE_DOCK_ITEMS];

export const InsertMiniDock: React.FC<InsertMiniDockProps> = ({
  activeTool,
  onChangeActiveTool,
  activeSlide,
  slidesCount,
  currentThemeId,
  currentTheme,
  customThemes,
  onChangeTheme,
  onOpenCustomThemeModal,
  onDeleteCustomTheme,
  currentFontSetId,
  onChangeFontSet,
  customAccentColor,
  activeAccentHex,
  onChangeAccentColor,
  onUpdateSlideBackground,
  onApplyBackgroundToAllSlides,
  onResetAllBackgrounds,
  transitionEffect,
  onChangeTransitionEffect,
  transitionDuration,
  onChangeTransitionDuration,
  slideFontScale,
  onChangeSlideFontScale,
  uiFontScale,
  onChangeUiFontScale,
  isGuestSession = false,
  onInsertIcon,
  onInsertImage,
  onInsertCanvasElement,
  onInsertTable,
  onInsertChart,
  isTableSortable = false,
  onToggleTableSortable,
  onSortTable,
  tableSortState,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [iconSearchTerm, setIconSearchTerm] = useState('');
  const [selectedIconCategory, setSelectedIconCategory] = useState<IconCategory>('faith');
  const [shapeFilter, setShapeFilter] = useState<ShapeCategoryFilter>('all');
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [fontFilter, setFontFilter] = useState<TypographyFilter>('all');
  const [backgroundFilter, setBackgroundFilter] = useState<BackgroundFilter>('all');

  const [userImages, setUserImages] = useState<UserGalleryImage[]>([]);
  const [isOptimizingImages, setIsOptimizingImages] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [isDraggingOverShelf, setIsDraggingOverShelf] = useState(false);
  const [isImageCropping, setIsImageCropping] = useState(false);
  const userImageInputRef = useRef<HTMLInputElement>(null);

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
      .catch((err) => console.warn('Failed to load user gallery:', err));
    return () => {
      isMounted = false;
    };
  }, [isGuestSession]);

  useEffect(() => {
    if (!activeTool) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsImageCropping(false);
        onChangeActiveTool(null);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsImageCropping(false);
        onChangeActiveTool(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [activeTool, onChangeActiveTool]);

  const handleUserFilesUpload = async (
    files: FileList | File[]
  ): Promise<UserGalleryImage[]> => {
    if (!files || files.length === 0) return [];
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
          return guestImgs;
        } else {
          const saved = await saveMultipleUserGalleryImages(optimized);
          setUserImages((prev) => [...saved, ...prev]);
          return saved;
        }
      }
      return [];
    } catch (err) {
      console.error('Error optimizing user images:', err);
      return [];
    } finally {
      setIsOptimizingImages(false);
      setOptimizationProgress(null);
      if (userImageInputRef.current) {
        userImageInputRef.current.value = '';
      }
    }
  };

  const handleSaveCroppedImage = async (
    cropped: OptimizedImageResult
  ): Promise<UserGalleryImage> => {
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
        createdAt: cropped.createdAt,
      };
      setUserImages((prev) => [guestImg, ...prev]);
      return guestImg;
    }

    const saved = await saveUserGalleryImage(cropped);
    setUserImages((prev) => [saved, ...prev]);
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

  const toggleTool = (tool: Exclude<InsertMiniDockTool, null>) => {
    const next = activeTool === tool ? null : tool;
    if (next !== 'image') setIsImageCropping(false);
    onChangeActiveTool(next);
  };

  const activeMeta = ALL_DOCK_ITEMS.find((item) => item.id === activeTool);
  const complementaryAccents = getComplementaryAccentsForTheme(currentThemeId);

  const renderDockButton = (item: DockToolMeta) => {
    const isActive = activeTool === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => toggleTool(item.id)}
        title={item.title}
        aria-label={item.label}
        aria-pressed={isActive}
        className={`w-[40px] h-[40px] rounded-[7px] border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
          isActive
            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
            : 'border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)]'
        }`}
      >
        {item.icon}
      </button>
    );
  };

  const usesInternalScroll =
    activeTool === 'image' ||
    activeTool === 'background' ||
    activeTool === 'icon' ||
    activeTool === 'data';

  return (
    <div
      ref={containerRef}
      className="absolute bottom-2.5 left-1/2 -translate-x-1/2 max-w-[calc(100vw-24px)] z-40 pointer-events-auto"
    >
      {/* Floating Popover Drawer directly above the bottom dock — fixed height prevents vertical jumping */}
      {activeTool && activeMeta && (
        <div
          role="dialog"
          aria-label={activeMeta.popoverTitle}
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-[10px] w-[min(780px,calc(100vw-24px))] h-[min(436px,calc(100dvh-132px))] rounded-[8px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-[0_-10px_40px_rgba(0,0,0,0.22)] flex flex-col overflow-hidden z-50"
        >
          <div className="h-[46px] px-4 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0 overflow-x-auto luxury-stealth-scroll">
              <span className="text-[14.5px] font-bold text-[var(--studio-ink)] whitespace-nowrap shrink-0">
                {activeMeta.popoverTitle}
              </span>

              {activeTool === 'shape' && (
                <div className="flex items-center gap-1 ml-2 shrink-0">
                  {(
                    [
                      { id: 'all', label: '전체' },
                      { id: 'shapes', label: '도형' },
                      { id: 'connectors', label: '선' },
                      { id: 'annotations', label: '카드' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setShapeFilter(tab.id)}
                      className={`h-7 px-2.5 rounded-[4px] text-[12.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        shapeFilter === tab.id
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                          : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {activeTool === 'theme' && (
                <div className="flex items-center gap-1 ml-2 shrink-0">
                  {(
                    [
                      { id: 'all', label: '전체' },
                      { id: 'light', label: '밝은' },
                      { id: 'dark', label: '어두운' },
                      { id: 'custom', label: '내 테마' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setThemeFilter(tab.id)}
                      className={`h-7 px-2.5 rounded-[4px] text-[12.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        themeFilter === tab.id
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                          : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {activeTool === 'typography' && (
                <div className="flex items-center gap-1 ml-2 shrink-0">
                  {(
                    [
                      { id: 'all', label: '전체' },
                      { id: 'serif', label: '명조' },
                      { id: 'sans', label: '고딕' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFontFilter(tab.id)}
                      className={`h-7 px-2.5 rounded-[4px] text-[12.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        fontFilter === tab.id
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                          : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {activeTool === 'background' && (
                <div className="flex items-center gap-1 ml-2 shrink-0">
                  {BACKGROUND_CATEGORY_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBackgroundFilter(tab.id)}
                      className={`h-7 px-2.5 rounded-[4px] text-[12.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        backgroundFilter === tab.id
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                          : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsImageCropping(false);
                onChangeActiveTool(null);
              }}
              aria-label="창 닫기"
              className="w-8 h-8 rounded-[4px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/8 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>

          <div
            className={`p-3.5 flex flex-col flex-1 min-h-0 ${
              usesInternalScroll
                ? 'overflow-hidden'
                : 'overflow-y-auto custom-scrollbar [scrollbar-gutter:stable]'
            }`}
          >
            {activeTool === 'image' && (
              <ImageDrawer
                userImages={userImages}
                isOptimizingImages={isOptimizingImages}
                optimizationProgress={optimizationProgress}
                isDraggingOverShelf={isDraggingOverShelf}
                onSetDraggingOverShelf={setIsDraggingOverShelf}
                userImageInputRef={userImageInputRef}
                onUserFilesUpload={handleUserFilesUpload}
                onDeleteUserImage={handleDeleteUserImage}
                onSelectUserImage={(img, mode = 'smart-fit') => {
                  onInsertImage?.({ url: img.dataUrl, alt: img.name, mode });
                  onChangeActiveTool(null);
                }}
                onSaveCroppedImage={handleSaveCroppedImage}
                onCropModeChange={setIsImageCropping}
              />
            )}

            {activeTool === 'icon' && (
              <IconDrawer
                selectedIconCategory={selectedIconCategory}
                onSelectIconCategory={setSelectedIconCategory}
                iconSearchTerm={iconSearchTerm}
                onChangeIconSearchTerm={setIconSearchTerm}
                filteredIcons={filteredIcons}
                onInsertIcon={(iconId) => onInsertIcon?.(iconId)}
              />
            )}

            {activeTool === 'data' && (
              <DataDrawer
                activeSlide={activeSlide}
                currentTheme={currentTheme}
                isTableSortable={isTableSortable}
                onToggleTableSortable={onToggleTableSortable}
                onSortTable={onSortTable}
                tableSortState={tableSortState}
                onInsertTable={(tableMd) => {
                  onInsertTable?.(tableMd);
                  onChangeActiveTool(null);
                }}
                onInsertChart={(chartType, rows) => {
                  onInsertChart?.(chartType, rows);
                  onChangeActiveTool(null);
                }}
              />
            )}

            {activeTool === 'shape' && (
              <ShapeDrawer
                activeAccentHex={activeAccentHex}
                filter={shapeFilter}
                onInsertShape={(element) => {
                  onInsertCanvasElement?.(element);
                  onChangeActiveTool(null);
                }}
              />
            )}

            {activeTool === 'theme' && (
              <ThemeDrawer
                currentThemeId={currentThemeId}
                customThemes={customThemes}
                onChangeTheme={onChangeTheme}
                onOpenCustomThemeModal={onOpenCustomThemeModal}
                onDeleteCustomTheme={onDeleteCustomTheme}
                filter={themeFilter}
              />
            )}

            {activeTool === 'typography' && (
              <TypographyDrawer
                currentFontSetId={currentFontSetId}
                onChangeFontSet={onChangeFontSet}
                filter={fontFilter}
                slideFontScale={slideFontScale}
                onChangeSlideFontScale={onChangeSlideFontScale}
              />
            )}

            {activeTool === 'palette' && (
              <PaletteDrawer
                complementaryAccents={complementaryAccents}
                activeAccentHex={activeAccentHex}
                onChangeAccentColor={onChangeAccentColor}
              />
            )}

            {activeTool === 'background' && (
              <BackgroundDrawer
                activeSlide={activeSlide}
                currentTheme={currentTheme}
                customAccentColor={customAccentColor}
                filter={backgroundFilter}
                onChangeFilter={setBackgroundFilter}
                slidesCount={slidesCount}
                userImages={userImages}
                isOptimizingImages={isOptimizingImages}
                optimizationProgress={optimizationProgress}
                onUploadBackgroundFiles={handleUserFilesUpload}
                onDeleteUserImage={handleDeleteUserImage}
                onUpdateBackground={onUpdateSlideBackground}
                onApplyToAllSlides={onApplyBackgroundToAllSlides}
                onResetAllBackgrounds={onResetAllBackgrounds}
              />
            )}

            {activeTool === 'transition' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--studio-border)]">
                  <span className="text-[14px] font-semibold">전환 속도</span>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.05"
                      value={transitionDuration}
                      onChange={(e) => onChangeTransitionDuration(parseFloat(e.target.value))}
                      className="w-40 accent-[var(--studio-accent)] cursor-pointer"
                    />
                    <span className="font-mono text-[13.5px] tabular-nums w-12 text-right">
                      {transitionDuration.toFixed(2)}초
                    </span>
                  </div>
                </div>
                <TransitionDrawer
                  transitionEffect={transitionEffect}
                  onChangeTransitionEffect={onChangeTransitionEffect}
                />
              </div>
            )}

            {activeTool === 'scale' && (
              <div className="space-y-6 py-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold">슬라이드 전체 글자 크기</span>
                    <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--studio-accent)]">
                      {Math.round(slideFontScale * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeSlideFontScale(Math.max(0.75, slideFontScale - 0.05))}
                      aria-label="슬라이드 글자 작게"
                      className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="range"
                      min="0.75"
                      max="1.5"
                      step="0.05"
                      value={slideFontScale}
                      onChange={(e) => onChangeSlideFontScale(parseFloat(e.target.value))}
                      className="flex-1 accent-[var(--studio-accent)] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeSlideFontScale(Math.min(1.5, slideFontScale + 0.05))}
                      aria-label="슬라이드 글자 크게"
                      className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeSlideFontScale(1)}
                      className="h-10 px-3 rounded-[4px] border border-[var(--studio-border)] text-[13px] font-medium hover:bg-current/6 cursor-pointer whitespace-nowrap"
                    >
                      기본(100%)
                    </button>
                  </div>
                </div>

                <div className="h-px bg-[var(--studio-border)]" />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold">작업 화면(버튼·입력칸) 글자 크기</span>
                    <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--studio-accent)]">
                      {Math.round(uiFontScale * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeUiFontScale(Math.max(0.9, uiFontScale - 0.1))}
                      aria-label="화면 글자 작게"
                      className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="range"
                      min="0.9"
                      max="1.45"
                      step="0.05"
                      value={uiFontScale}
                      onChange={(e) => onChangeUiFontScale(parseFloat(e.target.value))}
                      className="flex-1 accent-[var(--studio-accent)] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeUiFontScale(Math.min(1.45, uiFontScale + 0.1))}
                      aria-label="화면 글자 크게"
                      className="h-10 w-10 rounded-[4px] border border-[var(--studio-border-strong)] flex items-center justify-center hover:bg-current/6 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeUiFontScale(1)}
                      className="h-10 px-3 rounded-[4px] border border-[var(--studio-border)] text-[13px] font-medium hover:bg-current/6 cursor-pointer whitespace-nowrap"
                    >
                      기본(100%)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Centered Floating Icon-Only Bottom Dock (4 Insert Tools + 6 Style Tools) — fixed height prevents vertical jitter */}
      <div
        role="toolbar"
        aria-label="슬라이드 도구 독"
        className="h-[50px] px-2 flex items-center justify-center gap-1 rounded-[10px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)]/92 backdrop-blur-md shadow-[0_8px_28px_rgba(0,0,0,0.16)] overflow-x-auto overflow-y-hidden luxury-stealth-scroll"
      >
        {INSERT_DOCK_ITEMS.map(renderDockButton)}
        <span className="h-[22px] w-px bg-[var(--studio-border-strong)] mx-1 shrink-0" aria-hidden="true" />
        {STYLE_DOCK_ITEMS.map(renderDockButton)}
      </div>
    </div>
  );
};
