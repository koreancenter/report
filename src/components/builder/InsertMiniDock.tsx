import React, { useState, useEffect, useRef } from 'react';
import {
  Image as ImageIcon,
  Shapes,
  Table2,
  Spline,
  X,
} from 'lucide-react';
import {
  InsertImageOptions,
  SlideCanvasElement,
  SlideChartType,
  SlideData,
  SlideTheme,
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
import { ImageDrawer } from '../dock/ImageDrawer';
import { IconDrawer } from '../dock/IconDrawer';
import { DataDrawer, ChartInputRow } from '../dock/DataDrawer';
import { ShapeDrawer, ShapeCategoryFilter } from '../dock/ShapeDrawer';

export type InsertMiniDockTool = 'image' | 'icon' | 'data' | 'shape' | null;

export interface InsertMiniDockProps {
  activeTool: InsertMiniDockTool;
  onChangeActiveTool: (tool: InsertMiniDockTool) => void;
  activeSlide?: SlideData;
  currentTheme?: SlideTheme;
  activeAccentHex: string;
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

const DOCK_ITEMS: Array<{
  id: Exclude<InsertMiniDockTool, null>;
  label: string;
  title: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'image',
    label: '내 사진',
    title: '내 사진 올리기 · 자르기 · 삽입',
    icon: <ImageIcon className="w-4 h-4 shrink-0" strokeWidth={2} />,
  },
  {
    id: 'icon',
    label: '아이콘',
    title: '입력 칸 커서 위치에 아이콘 넣기',
    icon: <Shapes className="w-4 h-4 shrink-0" strokeWidth={2} />,
  },
  {
    id: 'data',
    label: '표 · 차트',
    title: '현재 슬라이드에 표 또는 차트 넣기',
    icon: <Table2 className="w-4 h-4 shrink-0" strokeWidth={2} />,
  },
  {
    id: 'shape',
    label: '도형',
    title: '현재 슬라이드에 도형이나 화살표 넣기',
    icon: <Spline className="w-4 h-4 shrink-0" strokeWidth={2} />,
  },
];

export const InsertMiniDock: React.FC<InsertMiniDockProps> = ({
  activeTool,
  onChangeActiveTool,
  activeSlide,
  currentTheme,
  activeAccentHex,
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
      }
    } catch (err) {
      console.error('Error optimizing user images:', err);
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

  return (
    <div
      ref={containerRef}
      className="relative shrink-0 bg-[var(--studio-surface)] border-t border-[var(--studio-border-strong)] z-40"
    >
      {/* Floating Popover Drawer directly above the bottom dock */}
      {activeTool && (
        <div
          role="dialog"
          aria-label="삽입 도구 창"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-[min(780px,calc(100vw-24px))] rounded-[8px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] shadow-[0_-10px_40px_rgba(0,0,0,0.22)] flex flex-col overflow-hidden z-50"
        >
          <div className="h-11 px-4 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[14.5px] font-bold text-[var(--studio-ink)] whitespace-nowrap">
                {activeTool === 'image'
                  ? '내 사진 삽입'
                  : activeTool === 'icon'
                  ? '아이콘 삽입'
                  : activeTool === 'data'
                  ? '표 · 차트 삽입'
                  : '도형 · 화살표 삽입'}
              </span>
              {activeTool === 'shape' && (
                <div className="flex items-center gap-1 ml-2">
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
            </div>
            <button
              type="button"
              onClick={() => {
                setIsImageCropping(false);
                onChangeActiveTool(null);
              }}
              aria-label="삽입 창 닫기"
              className="h-8 px-2 rounded-[4px] flex items-center gap-1 text-[12.5px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/8 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={2} />
              <span>닫기</span>
            </button>
          </div>

          <div
            className={`p-3.5 flex flex-col min-h-0 ${
              activeTool === 'image' && isImageCropping
                ? 'h-[400px] overflow-hidden'
                : activeTool === 'data'
                ? 'h-[360px] overflow-hidden'
                : 'max-h-[340px] overflow-y-auto custom-scrollbar'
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
          </div>
        </div>
      )}

      {/* Centered Simplified 4-Button Bottom Mini Dock */}
      <div
        role="toolbar"
        aria-label="슬라이드 요소 추가 도구"
        className="min-h-[58px] px-3 py-2 flex items-center justify-center gap-2 sm:gap-3"
      >
        {DOCK_ITEMS.map((item) => {
          const isActive = activeTool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleTool(item.id)}
              title={item.title}
              aria-pressed={isActive}
              className={`h-11 px-4 sm:px-5 rounded-[6px] border text-[14.5px] font-bold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                  : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
