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
} from '../types';
import { SLIDE_ICON_LIST, IconCategory } from '../utils/slideIcons';
import { batchOptimizeImages, OptimizedImageResult } from '../utils/imageUtils';
import {
  getUserGalleryImages,
  saveUserGalleryImage,
  saveMultipleUserGalleryImages,
  deleteUserGalleryImage,
  UserGalleryImage,
} from '../utils/userGalleryStorage';
import { ImageDrawer } from './dock/ImageDrawer';
import { IconDrawer } from './dock/IconDrawer';
import { DataDrawer, ChartInputRow } from './dock/DataDrawer';
import { ShapeDrawer, ShapeCategoryFilter } from './dock/ShapeDrawer';

export type EditorInsertTool = 'image' | 'icon' | 'data' | 'shape' | null;

export interface EditorInsertTrayProps {
  activeTool: EditorInsertTool;
  onChangeActiveTool: (tool: EditorInsertTool) => void;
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

const TOOL_BUTTONS: Array<{
  id: Exclude<EditorInsertTool, null>;
  label: string;
  title: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'image',
    label: '내 사진',
    title: '내 사진 업로드 · 스마트 크롭 · 삽입',
    icon: <ImageIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />,
  },
  {
    id: 'icon',
    label: '아이콘',
    title: '커서 위치에 심볼/아이콘 삽입',
    icon: <Shapes className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />,
  },
  {
    id: 'data',
    label: '표·차트',
    title: '현재 슬라이드에 표 또는 차트 삽입',
    icon: <Table2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />,
  },
  {
    id: 'shape',
    label: '도형',
    title: '현재 슬라이드에 도형·연결선 삽입',
    icon: <Spline className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />,
  },
];

export const EditorInsertTray: React.FC<EditorInsertTrayProps> = ({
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
      .catch((err) => console.warn('Failed to load user gallery from IndexedDB:', err));
    return () => {
      isMounted = false;
    };
  }, [isGuestSession]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeTool) {
        onChangeActiveTool(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
      console.error('Error optimizing user images to WebP:', err);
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

  const handleSelectUserImage = (
    img: UserGalleryImage,
    mode: 'smart-fit' | 'append' = 'smart-fit'
  ) => {
    onInsertImage?.({ url: img.dataUrl, alt: img.name, mode });
    onChangeActiveTool(null);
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

  const toggleTool = (tool: Exclude<EditorInsertTool, null>) => {
    const next = activeTool === tool ? null : tool;
    if (next !== 'image') setIsImageCropping(false);
    onChangeActiveTool(next);
  };

  return (
    <div className="flex flex-col gap-1.5 shrink-0">
      {/* Compact Insert Action Row */}
      <div
        role="toolbar"
        aria-label="콘텐츠 삽입 도구"
        className="flex items-center gap-1 flex-wrap"
      >
        <span className="text-[11px] font-medium text-[var(--studio-ink-muted)] mr-1 select-none shrink-0">
          삽입
        </span>
        {TOOL_BUTTONS.map((btn) => {
          const isActive = activeTool === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleTool(btn.id)}
              title={btn.title}
              aria-pressed={isActive}
              className={`h-7 px-2 rounded-[2px] border text-[11.5px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                  : 'border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-border-strong)]'
              }`}
            >
              <span className={isActive ? 'text-[var(--studio-accent)]' : 'opacity-80'}>
                {btn.icon}
              </span>
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      {/* Expandable Inline Insertion Tray (never obstructs right slide stage) */}
      {activeTool && (
        <div className="rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] flex flex-col overflow-hidden">
          <div className="h-8 px-2.5 border-b border-[var(--studio-border)] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0 text-[12px]">
              <span className="font-medium text-[var(--studio-ink)] whitespace-nowrap">
                {activeTool === 'image'
                  ? '내 사진 삽입'
                  : activeTool === 'icon'
                  ? '아이콘 삽입'
                  : activeTool === 'data'
                  ? '표 · 차트 삽입'
                  : '도형 · 연결선 삽입'}
              </span>
              {activeTool === 'shape' && (
                <div className="flex items-center gap-0.5 ml-1">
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
                      className={`h-5 px-1.5 rounded-[2px] text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                        shapeFilter === tab.id
                          ? 'bg-current/10 text-[var(--studio-ink)]'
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
              aria-label="삽입 패널 닫기"
              title="닫기 (ESC)"
              className="w-6 h-6 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/8 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
          </div>

          <div
            className={`p-2.5 flex flex-col min-h-0 ${
              activeTool === 'image' && isImageCropping
                ? 'h-[340px] overflow-hidden'
                : activeTool === 'data'
                ? 'h-[290px] overflow-hidden'
                : 'max-h-[260px] overflow-y-auto custom-scrollbar'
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
                onSelectUserImage={handleSelectUserImage}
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
    </div>
  );
};
