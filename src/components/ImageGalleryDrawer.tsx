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
      className="flex flex-col flex-1 min-h-0 pt-2 gap-2"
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
      <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar text-[11px] shrink-0 pb-0.5">
        {categories.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1 rounded-md transition-colors shrink-0 cursor-pointer ${
              selectedCategory === cat.id
                ? 'text-[#BAE6FD] font-medium bg-[#8EC5FC]/15 border border-[#8EC5FC]/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#141C2B]'
            }`}
          >
            {cat.label}
          </button>
        ))}
        {ministryContext ? (
          <div className="ml-auto flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#8EC5FC]/10 border border-[#8EC5FC]/30 text-[10px] text-[#8EC5FC] shrink-0 font-medium select-none hidden sm:flex">
            <Sparkles className="w-3 h-3 text-[#8EC5FC]" />
            <span className="opacity-75">사역 분석:</span>
            <span className="font-semibold text-slate-200">{ministryContext.label}</span>
            <span className="opacity-40">|</span>
            <span className="text-[#BAE6FD]">{ministryContext.badge} 추천</span>
          </div>
        ) : (
          <span className="ml-auto text-[10px] text-slate-500 font-mono hidden sm:inline">
            클릭 시 사역 맞춤 레이아웃으로 자동 배치됩니다
          </span>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-2.5 py-1 rounded text-xs transition-colors cursor-pointer flex items-center gap-1.5 text-[#BAE6FD] bg-[#8EC5FC]/12 border border-[#8EC5FC]/30 hover:bg-[#8EC5FC]/20 shrink-0 ml-2"
          title="고해상도 사진 추가 (WebP 자동 변환)"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="font-medium">사진 등록</span>
        </button>
      </div>

      {/* Horizontal Grid of 16:9 Thumbnail Cards with Wheel & Vignette */}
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
        className="flex items-center gap-3 overflow-x-auto pt-1 pb-1 flex-1 min-h-0 luxury-stealth-scroll"
      >
        {/* 1. Optimizing Status Card */}
        {isOptimizing && (
          <div className="h-full aspect-video shrink-0 rounded-lg border border-[#8EC5FC]/50 bg-[#8EC5FC]/[0.08] flex flex-col items-center justify-center gap-1.5 p-3 text-center select-none">
            <Loader2 className="w-5 h-5 text-[#8EC5FC] animate-spin" />
            <span className="text-xs font-semibold text-[#BAE6FD]">
              WebP 최적화 중 ({optimizationProgress?.current}/{optimizationProgress?.total})
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              0ms 로딩 리사이징
            </span>
          </div>
        )}

        {/* 2. User Images */}
        {(selectedCategory === 'all' || selectedCategory === 'user') && (
          userImages.map((img) => (
            <div
              key={img.id}
              className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border border-[#1E2634] hover:border-[#8EC5FC] bg-[#0D1017] transition-all cursor-pointer focus-within:ring-1 focus-within:ring-[#8EC5FC]"
              title={`${img.name} (${img.width}×${img.height} WebP)`}
            >
              <img
                src={img.thumbUrl || img.dataUrl}
                alt={img.name}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onClick={() => handleSelectUserImage(img, 'smart-fit')}
              />
              
              <div className="absolute top-2 left-2 z-10 pointer-events-none flex items-center gap-1">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono tracking-wider bg-[#08090C]/85 backdrop-blur-xs text-[#8EC5FC] border border-[#1E2634] shadow-xs">
                  WebP
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono tracking-wider bg-[#08090C]/85 backdrop-blur-xs text-slate-300 border border-[#1E2634] shadow-xs">
                  {analyzeImageAspect(img.width, img.height).label.split(' ')[0]}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => handleDeleteImage(e, img.id)}
                className="absolute top-2 right-2 z-20 w-6 h-6 rounded flex items-center justify-center bg-[#08090C]/85 hover:bg-rose-950/90 text-slate-400 hover:text-rose-400 border border-[#1E2634] opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow-sm"
                title="내 갤러리에서 삭제"
                aria-label="사진 삭제"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {/* Interactive Actions Overlay on Hover */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090C]/95 via-[#08090C]/55 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left z-15">
                <div className="mb-2">
                  <span className="text-xs font-semibold text-slate-100 truncate block">
                    {img.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono truncate block">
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
                    className="flex-1 py-1 px-1.5 rounded bg-[#8EC5FC] hover:bg-[#A8D4FE] text-[#08090C] font-medium text-[10px] flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer"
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
                    className="py-1 px-2 rounded bg-[#141C2B] hover:bg-[#1E2634] text-slate-300 text-[10px] transition-colors cursor-pointer shrink-0 border border-[#242E40]"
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
          <div className="flex items-center gap-4 px-6 py-4 rounded-xl border border-dashed border-[#242E40] bg-[#0D1017] text-slate-400 text-xs my-auto mx-auto max-w-md">
            <div className="w-10 h-10 rounded-full bg-[#10141D] border border-[#1E2634] flex items-center justify-center text-[#8EC5FC] shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="flex flex-col flex-1">
              <span className="text-slate-200 font-medium">등록된 사용자 사진이 없습니다</span>
              <span className="text-slate-500 text-[11px] mt-0.5">
                사역 현장 사진을 추가하면 16:9 고해상도 WebP로 자동 최적화 보관됩니다.
              </span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-md bg-[#8EC5FC] hover:bg-[#A8D4FE] text-[#08090C] font-medium text-xs transition-colors shrink-0 cursor-pointer shadow-sm"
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
              className="group relative h-full aspect-video shrink-0 rounded-lg overflow-hidden border border-[#1E2634] hover:border-[#8EC5FC] bg-[#0D1017] transition-all cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#8EC5FC]"
              title={`${img.title} (${img.scripture})`}
            >
              <img
                src={img.thumbUrl || img.url}
                alt={img.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090C]/90 via-[#08090C]/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left">
                <span className="text-xs font-semibold text-slate-100 truncate">
                  {img.title}
                </span>
                <span className="text-[10px] text-[#8EC5FC] font-mono truncate">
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
