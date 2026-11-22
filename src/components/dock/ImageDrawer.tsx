import React from 'react';
import { Loader2, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import { BiblicalImageItem } from '../../data/biblicalImages';
import { formatBytes } from '../../utils/imageUtils';
import { UserGalleryImage } from '../../utils/userGalleryStorage';
import { HorizontalScrollShelf } from './dockUtils';

export interface ImageDrawerProps {
  galleryCategories: { id: string; label: string }[];
  selectedImageCategory: string;
  onSelectImageCategory: (catId: string) => void;
  ministryContext: { label: string; badge: string } | null;
  userImages: UserGalleryImage[];
  filteredGalleryImages: BiblicalImageItem[];
  isOptimizingImages: boolean;
  optimizationProgress: { current: number; total: number } | null;
  isDraggingOverShelf: boolean;
  onSetDraggingOverShelf: (dragging: boolean) => void;
  userImageInputRef: React.RefObject<HTMLInputElement | null>;
  onUserFilesUpload: (files: FileList | File[]) => void;
  onDeleteUserImage: (e: React.MouseEvent, id: string) => void;
  onSelectImage: (img: BiblicalImageItem, mode?: 'smart-fit' | 'append') => void;
  onSelectUserImage: (img: UserGalleryImage, mode?: 'smart-fit' | 'append') => void;
}

export const ImageDrawer: React.FC<ImageDrawerProps> = ({
  galleryCategories,
  selectedImageCategory,
  onSelectImageCategory,
  ministryContext,
  userImages,
  filteredGalleryImages,
  isOptimizingImages,
  optimizationProgress,
  isDraggingOverShelf,
  onSetDraggingOverShelf,
  userImageInputRef,
  onUserFilesUpload,
  onDeleteUserImage,
  onSelectImage,
  onSelectUserImage
}) => {
  return (
    <div
      className="flex flex-col flex-1 min-h-0 pt-1 gap-2 relative"
      onDragOver={(e) => {
        e.preventDefault();
        onSetDraggingOverShelf(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          onSetDraggingOverShelf(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        onSetDraggingOverShelf(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onUserFilesUpload(e.dataTransfer.files);
        }
      }}
    >
      {isDraggingOverShelf && (
        <div className="absolute inset-0 z-30 bg-[var(--studio-surface)]/95 border border-dashed border-[var(--studio-accent)] flex flex-col items-center justify-center rounded-[2px] m-1 pointer-events-none transition-all">
          <UploadCloud className="w-8 h-8 text-[var(--studio-accent)] mb-2" />
          <span className="text-sm font-medium text-[var(--studio-ink)]">사진을 여기에 놓으세요</span>
          <span className="text-xs text-[var(--studio-ink-muted)] mt-0.5">
            16:9 고해상도 WebP 자동 최적화 등록
          </span>
        </div>
      )}

      <input
        ref={userImageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onUserFilesUpload(e.target.files);
          }
        }}
        className="hidden"
      />

      <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar text-[11px] shrink-0 pb-0.5">
        {galleryCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectImageCategory(cat.id)}
            className={`px-3 py-1 rounded-[2px] transition-colors shrink-0 cursor-pointer border ${
              selectedImageCategory === cat.id
                ? 'text-[var(--studio-ink)] font-medium bg-[var(--studio-surface-hover)] border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] border-transparent hover:bg-[var(--studio-surface-alt)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
        {ministryContext && (
          <div className="ml-auto hidden sm:flex items-center gap-1.5 text-[11px] text-[var(--studio-ink-muted)] shrink-0 select-none">
            <Sparkles className="w-3 h-3 text-[var(--studio-accent)]" strokeWidth={1.5} />
            <span className="text-[var(--studio-ink)]">{ministryContext.label}</span>
            <span className="opacity-40">·</span>
            <span className="text-[var(--studio-accent)]">{ministryContext.badge}</span>
          </div>
        )}
      </div>

      <HorizontalScrollShelf className="pt-1 pb-1">
        {isOptimizingImages && (
          <div className="h-full aspect-video shrink-0 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] flex flex-col items-center justify-center gap-1.5 p-3 text-center select-none">
            <Loader2 className="w-5 h-5 text-[var(--studio-accent)] animate-spin" strokeWidth={1.5} />
            <span className="text-xs font-medium text-[var(--studio-ink)]">
              WebP 최적화 중 ({optimizationProgress?.current}/{optimizationProgress?.total})
            </span>
          </div>
        )}

        {(selectedImageCategory === 'all' || selectedImageCategory === 'user') &&
          userImages.map((img) => (
            <div
              key={img.id}
              className="group relative h-full aspect-video shrink-0 rounded-[2px] overflow-hidden bg-[var(--studio-bg)] border border-[var(--studio-border)] transition-all cursor-pointer"
              title={`${img.name} (${img.width}×${img.height} WebP)`}
            >
              <img
                src={img.thumbUrl || img.dataUrl}
                alt={img.name}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onClick={() => onSelectUserImage(img, 'smart-fit')}
              />

              <button
                type="button"
                onClick={(e) => onDeleteUserImage(e, img.id)}
                className="absolute top-2 right-2 z-20 w-6 h-6 rounded-[2px] flex items-center justify-center bg-black/75 hover:bg-black/90 text-[#C8C3B8] hover:text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                title="내 갤러리에서 삭제"
                aria-label="사진 삭제"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>

              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left z-15">
                <div className="mb-2">
                  <span className="text-xs font-medium text-[#F2EFE9] truncate block">{img.name}</span>
                  <span className="text-[10px] text-[#C8C3B8] font-mono truncate block">
                    {img.width}×{img.height} · {formatBytes(img.optimizedSizeBytes)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 w-full">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectUserImage(img, 'smart-fit');
                    }}
                    className="flex-1 py-1 px-1.5 rounded-[2px] bg-white/[0.16] hover:bg-white/[0.24] text-[#F2EFE9] font-medium text-[10px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    title="현재 슬라이드 내용에 맞게 최적화하여 자동 배치"
                  >
                    <Sparkles className="w-2.5 h-2.5 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">맞춤 배치</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectUserImage(img, 'append');
                    }}
                    className="py-1 px-2 rounded-[2px] bg-white/[0.08] hover:bg-white/[0.16] text-[#E6E2DA] hover:text-white text-[10px] transition-colors cursor-pointer shrink-0"
                    title="단순 이미지 삽입"
                  >
                    단순 삽입
                  </button>
                </div>
              </div>
            </div>
          ))}

        {selectedImageCategory === 'user' && userImages.length === 0 && !isOptimizingImages && (
          <div className="flex items-center gap-4 px-6 py-4 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[var(--studio-ink-secondary)] text-xs my-auto mx-auto max-w-md">
            <div className="w-10 h-10 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-accent)] shrink-0">
              <UploadCloud className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div className="flex flex-col flex-1">
              <span className="text-[var(--studio-ink)] font-medium">등록된 사용자 사진이 없습니다</span>
              <span className="text-[var(--studio-ink-muted)] text-[11px] mt-0.5 leading-relaxed">
                사진을 추가하면 16:9 WebP로 자동 최적화 보관됩니다.
              </span>
            </div>
            <button
              type="button"
              onClick={() => userImageInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-[2px] bg-[var(--studio-surface-hover)] hover:border-[var(--studio-accent)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] font-medium text-xs transition-colors shrink-0 cursor-pointer"
            >
              사진 등록
            </button>
          </div>
        )}

        {selectedImageCategory !== 'user' &&
          filteredGalleryImages.map((img) => (
            <button
              key={img.id}
              type="button"
              onClick={() => onSelectImage(img)}
              className="group relative h-full aspect-video shrink-0 rounded-[2px] overflow-hidden bg-[var(--studio-bg)] border border-[var(--studio-border)] transition-all cursor-pointer focus:outline-none"
              title={`${img.title} (${img.scripture})`}
            >
              <img
                src={img.thumbUrl || img.url}
                alt={img.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2.5 flex flex-col justify-end text-left">
                <span className="text-xs font-medium text-[#F2EFE9] truncate">{img.title}</span>
                <span className="text-[10px] text-[#DFD6C7] truncate">{img.scripture}</span>
              </div>
            </button>
          ))}
      </HorizontalScrollShelf>
    </div>
  );
};
