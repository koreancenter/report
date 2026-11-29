import React, { useState, useEffect, useRef } from 'react';
import { Plus, UploadCloud, Trash2, Loader2, Sparkles } from 'lucide-react';
import { BIBLICAL_IMAGES, BIBLICAL_CATEGORIES, BiblicalImageItem } from '../data/biblicalImages';
import { InsertImageOptions, SlideData } from '../types';
import { batchOptimizeImages, formatBytes } from '../utils/imageUtils';
import { 
  getUserGalleryImages, 
  saveMultipleUserGalleryImages, 
  deleteUserGalleryImage, 
  UserGalleryImage 
} from '../utils/userGalleryStorage';
import { detectMinistryGenre } from '../utils/missionLayoutOptimizer';
import { analyzeImageAspect } from '../utils/luxuryImageEffects';

export interface ImageGalleryDrawerProps {
  onInsertImage: (options: InsertImageOptions) => void;
  onClose?: () => void;
  activeSlide?: SlideData;
}

export const ImageGalleryDrawer: React.FC<ImageGalleryDrawerProps> = ({
  onInsertImage,
  onClose,
  activeSlide
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [userImages, setUserImages] = useState<UserGalleryImage[]>([]);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState<{ current: number; total: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;
    getUserGalleryImages()
      .then((imgs) => {
        if (isMounted) setUserImages(imgs);
      })
      .catch((err) => console.warn('Failed to load gallery images:', err));
    return () => {
      isMounted = false;
    };
  }, []);

  const handleFilesUpload = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsOptimizing(true);
    setOptimizationProgress({ current: 0, total: files.length });

    try {
      const optimized = await batchOptimizeImages(files, (current, total) => {
        setOptimizationProgress({ current, total });
      });

      if (optimized.length > 0) {
        const saved = await saveMultipleUserGalleryImages(optimized);
        setUserImages(prev => [...saved, ...prev]);
        setSelectedCategory('user');
      }
    } catch (err) {
      console.error('Failed to optimize images:', err);
    } finally {
      setIsOptimizing(false);
      setOptimizationProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteImage = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteUserGalleryImage(id);
      setUserImages(prev => prev.filter(img => img.id !== id));
    } catch (err) {
      console.error('Failed to delete image:', err);
    }
  };

  const filteredImages = BIBLICAL_IMAGES.filter(img => {
    if (selectedCategory === 'all') return true;
    return img.category === selectedCategory;
  });

  // Intelligent Mission Context Analysis for the Active Slide
  const ministryContext = activeSlide ? detectMinistryGenre(activeSlide) : null;

  const handleSelectBiblicalImage = (img: BiblicalImageItem, mode: 'smart-fit' | 'append' = 'smart-fit') => {
    onInsertImage({ url: img.url, alt: img.title, mode });
    onClose?.();
  };

  const handleSelectUserImage = (img: UserGalleryImage, mode: 'smart-fit' | 'append' = 'smart-fit') => {
    onInsertImage({ url: img.dataUrl, alt: img.name, mode });
    onClose?.();
  };

  const categories = [
    { id: 'all', label: '전체' },
    { id: 'user', label: userImages.length > 0 ? `내 사진 (${userImages.length})` : '내 사진' },
    ...BIBLICAL_CATEGORIES.filter(c => c.id !== 'all')
  ];

  return (
    <div
      className="flex flex-col flex-1 min-h-0 pt-2 gap-3"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files?.length) handleFilesUpload(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => e.target.files && handleFilesUpload(e.target.files)}
        className="hidden"
      />

      {/* Top Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar text-[13px] font-medium shrink-0 pb-0.5">
        {categories.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1.5 rounded-[2px] border transition-colors shrink-0 whitespace-nowrap cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-[var(--studio-ink)] border-[var(--studio-ink)] text-[var(--studio-bg)] font-semibold'
                : 'border-transparent text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
          >
            {cat.label}
          </button>
        ))}

        {ministryContext ? (
          <div className="ml-auto hidden sm:flex items-center gap-1.5 text-[13px] font-medium text-[var(--studio-ink-secondary)] shrink-0 select-none px-2">
            <span>사역 분석:</span>
            <span className="font-semibold text-[var(--studio-ink)]">{ministryContext.label}</span>
            <span aria-hidden="true" className="text-[var(--studio-ink-muted)]">·</span>
            <span className="text-[var(--studio-accent)] font-semibold">{ministryContext.badge} 추천</span>
          </div>
        ) : (
          <span className="ml-auto text-[13px] font-medium text-[var(--studio-ink-muted)] hidden sm:inline px-2">
            클릭 시 사역 맞춤 레이아웃으로 자동 배치됩니다
          </span>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 rounded-[2px] border border-[var(--studio-border-strong)] text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-1.5 bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] shrink-0 whitespace-nowrap ml-2"
          title="고해상도 사진 추가"
        >
          <Plus className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
          <span className="font-semibold">사진 등록</span>
        </button>
      </div>

      {/* Horizontal Grid of 16:9 Thumbnail Cards */}
      <div
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            const maxScroll = e.currentTarget.scrollWidth - e.currentTarget.clientWidth;
            if (maxScroll > 0) {
              e.preventDefault();
              e.currentTarget.scrollLeft += e.deltaY * 0.95;
            }
          }
        }}
        className="flex items-center gap-3.5 overflow-x-auto pt-1 pb-1 flex-1 min-h-0 luxury-stealth-scroll"
      >
        {/* 1. Optimizing Status Card */}
        {isOptimizing && (
          <div className="h-full aspect-video shrink-0 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex flex-col items-center justify-center gap-1.5 p-3 text-center select-none">
            <Loader2 className="w-5 h-5 text-[var(--studio-accent)] animate-spin" />
            <span className="text-[13.5px] font-medium text-[var(--studio-ink)]">
              이미지 최적화 중 ({optimizationProgress?.current}/{optimizationProgress?.total})
            </span>
            <span className="text-[13px] font-mono font-medium text-[var(--studio-ink-muted)] tabular-nums">
              {formatBytes(0).replace('0 Bytes', '고해상도 변환')}
            </span>
          </div>
        )}

        {/* 2. User Images */}
        {(selectedCategory === 'all' || selectedCategory === 'user') && (
          userImages.map((img) => (
            <div
              key={img.id}
              className="group relative h-full aspect-video shrink-0 rounded-[2px] border border-[var(--studio-border)] overflow-hidden bg-[var(--studio-surface-alt)] transition-colors cursor-pointer"
              title={`${img.name} (${img.width}×${img.height})`}
            >
              <img
                src={img.thumbUrl || img.dataUrl}
                alt={img.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onClick={() => handleSelectUserImage(img, 'smart-fit')}
              />

              <button
                type="button"
                onClick={(e) => handleDeleteImage(e, img.id)}
                className="absolute top-2 right-2 z-20 w-7 h-7 rounded-[2px] flex items-center justify-center bg-black/70 hover:bg-[var(--studio-accent)] text-white/85 hover:text-white opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                title="내 갤러리에서 삭제"
                aria-label="사진 삭제"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {/* Interactive Actions Overlay on Hover */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-left z-15">
                <div className="mb-2">
                  <span className="text-[13.5px] font-semibold text-white truncate block">
                    {img.name}
                  </span>
                  <span className="text-[13px] text-white font-mono tabular-nums truncate block mt-0.5">
                    {img.width}×{img.height} · {analyzeImageAspect(img.width, img.height).label}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 w-full">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectUserImage(img, 'smart-fit');
                    }}
                    className="flex-1 py-1.5 px-2 rounded-[2px] bg-white hover:bg-white/90 text-[#0A0A0A] font-semibold text-[13px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    title="현재 슬라이드 사역 내용에 맞게 최적화하여 자동 배치"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span className="truncate">사역 맞춤 배치</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectUserImage(img, 'append');
                    }}
                    className="py-1.5 px-2.5 rounded-[2px] bg-white/20 hover:bg-white/30 text-white font-medium text-[13px] transition-colors cursor-pointer shrink-0"
                    title="단순 이미지 삽입"
                  >
                    단순 삽입
                  </button>
                </div>
              </div>
            </div>
          ))
        )}

        {/* 3. Empty State for user tab */}
        {selectedCategory === 'user' && userImages.length === 0 && !isOptimizing && (
          <div className="flex items-center gap-4 px-5 py-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink-secondary)] text-[14px] my-auto mx-auto max-w-lg">
            <UploadCloud className="w-5 h-5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
            <div className="flex flex-col flex-1">
              <span className="text-[var(--studio-ink)] font-semibold">등록된 사용자 사진이 없습니다</span>
              <span className="text-[var(--studio-ink-muted)] text-[13px] font-medium mt-0.5 leading-relaxed">
                사역 현장 사진을 추가하면 16:9 고해상도 포맷으로 자동 최적화 보관됩니다.
              </span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-[2px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold text-[13.5px] transition-colors shrink-0 cursor-pointer"
            >
              사진 등록
            </button>
          </div>
        )}

        {/* Biblical Images */}
        {selectedCategory !== 'user' && (
          filteredImages.map((img) => (
            <button
              key={img.id}
              type="button"
              onClick={() => handleSelectBiblicalImage(img)}
              className="group relative h-full aspect-video shrink-0 rounded-[2px] border border-[var(--studio-border)] overflow-hidden bg-[var(--studio-surface-alt)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--studio-accent)]"
              title={`${img.title} (${img.scripture})`}
            >
              <img
                src={img.thumbUrl || img.url}
                alt={img.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-left">
                <span className="text-[13.5px] font-semibold text-white truncate">
                  {img.title}
                </span>
                <span className="text-[13px] text-white font-medium truncate mt-0.5">
                  {img.scripture}
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
