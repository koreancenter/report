import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Crop, Loader2, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import { OptimizedImageResult, formatBytes } from '../../utils/imageUtils';
import { UserGalleryImage } from '../../utils/userGalleryStorage';
import { CropSourceImage, SmartImageCropper } from './SmartImageCropper';
import { ToolbarIconButton } from './dockUtils';

export interface ImageDrawerProps {
  userImages: UserGalleryImage[];
  isOptimizingImages: boolean;
  optimizationProgress: { current: number; total: number } | null;
  isDraggingOverShelf: boolean;
  onSetDraggingOverShelf: (dragging: boolean) => void;
  userImageInputRef: React.RefObject<HTMLInputElement | null>;
  onUserFilesUpload: (files: FileList | File[]) => void;
  onDeleteUserImage: (e: React.MouseEvent, id: string) => void;
  onSelectUserImage: (img: UserGalleryImage, mode?: 'smart-fit' | 'append') => void;
  onSaveCroppedImage?: (cropped: OptimizedImageResult) => Promise<UserGalleryImage | void>;
  onCropModeChange?: (isCropping: boolean) => void;
}

export const ImageDrawer: React.FC<ImageDrawerProps> = ({
  userImages,
  isOptimizingImages,
  optimizationProgress,
  isDraggingOverShelf,
  onSetDraggingOverShelf,
  userImageInputRef,
  onUserFilesUpload,
  onDeleteUserImage,
  onSelectUserImage,
  onSaveCroppedImage,
  onCropModeChange
}) => {
  // undefined = gallery grid view, null = cropper file/camera picker, object = active 16:9 cropper
  const [cropSource, setCropSource] = useState<CropSourceImage | null | undefined>(undefined);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const isCropping = cropSource !== undefined;

  useEffect(() => {
    onCropModeChange?.(isCropping);
  }, [isCropping, onCropModeChange]);

  const openCropperWithFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const cleanName = file.name.replace(/\.[^/.]+$/, '').trim() || '스마트 크롭 사진';
      setCropSource({
        url: dataUrl,
        name: cleanName,
        originalName: file.name,
        originalSizeBytes: file.size
      });
    };
    reader.readAsDataURL(file);
  }, []);

  const handleFilesSelected = useCallback(
    (files: FileList | File[]) => {
      const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (fileArray.length === 0) return;
      if (fileArray.length === 1) {
        openCropperWithFile(fileArray[0]);
      } else {
        onUserFilesUpload(fileArray);
      }
    },
    [openCropperWithFile, onUserFilesUpload]
  );

  const handleConfirmCrop = async (cropped: OptimizedImageResult, mode: 'smart-fit' | 'append') => {
    const saved = await onSaveCroppedImage?.(cropped);
    const imgRecord: UserGalleryImage = saved || {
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
    setCropSource(undefined);
    onSelectUserImage(imgRecord, mode);
  };

  if (isCropping) {
    return (
      <SmartImageCropper
        initialSource={cropSource}
        userImages={userImages}
        onCancel={() => setCropSource(undefined)}
        onConfirmCrop={handleConfirmCrop}
      />
    );
  }

  return (
    <div
      className="flex flex-col flex-1 min-h-0 gap-2 relative"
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
          handleFilesSelected(e.dataTransfer.files);
        }
      }}
    >
      {isDraggingOverShelf && (
        <div className="absolute inset-0 z-30 bg-[var(--studio-surface)]/95 border border-dashed border-[var(--studio-accent)] flex flex-col items-center justify-center rounded-[3px] pointer-events-none transition-all">
          <UploadCloud className="w-7 h-7 text-[var(--studio-accent)] mb-1.5" strokeWidth={1.5} />
          <span className="text-[13px] font-medium text-[var(--studio-ink)]">사진을 여기에 놓으세요</span>
          <span className="text-[11px] font-mono opacity-55 mt-0.5">
            1장 드롭 시 16:9 스마트 크롭 · 다중 선택 시 일괄 WebP 등록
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
            handleFilesSelected(e.target.files);
            e.currentTarget.value = '';
          }
        }}
        className="hidden"
      />

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            openCropperWithFile(f);
            e.currentTarget.value = '';
          }
        }}
        className="hidden"
      />

      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0 text-[12px] text-[var(--studio-ink)]">
          <span className="font-medium whitespace-nowrap">내 사진</span>
          {userImages.length > 0 && (
            <>
              <span aria-hidden="true" className="opacity-35">·</span>
              <span className="font-mono tabular-nums text-[11px] opacity-60 whitespace-nowrap">
                {userImages.length}장
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-0.5 ml-auto shrink-0">
          <ToolbarIconButton
            icon={<UploadCloud className="w-4 h-4" strokeWidth={1.5} />}
            tooltip="사진 파일 업로드"
            ariaLabel="사진 파일 업로드"
            onClick={() => userImageInputRef.current?.click()}
          />

          <ToolbarIconButton
            icon={<Crop className="w-4 h-4" strokeWidth={1.5} />}
            tooltip="스마트 크롭 (16:9)"
            ariaLabel="스마트 크롭 (16:9)"
            onClick={() => setCropSource(null)}
          />

          <ToolbarIconButton
            icon={<Camera className="w-4 h-4" strokeWidth={1.5} />}
            tooltip="카메라 촬영 후 크롭"
            ariaLabel="카메라 촬영 후 스마트 크롭"
            onClick={() => cameraInputRef.current?.click()}
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        <div className="grid grid-cols-2 gap-2">
          {isOptimizingImages && (
            <div className="aspect-video rounded-[3px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] flex flex-col items-center justify-center gap-1.5 p-3 text-center select-none">
              <Loader2 className="w-5 h-5 text-[var(--studio-accent)] animate-spin" strokeWidth={1.5} />
              <span className="text-[12px] font-medium text-[var(--studio-ink)]">
                WebP 최적화 중 ({optimizationProgress?.current}/{optimizationProgress?.total})
              </span>
            </div>
          )}

          {userImages.map((img) => (
            <div
              key={img.id}
              className="group relative aspect-video rounded-[3px] overflow-hidden bg-[var(--studio-bg)] border border-[var(--studio-border)] transition-all cursor-pointer"
              title={`${img.name} (${img.width}×${img.height} WebP)`}
            >
              <img
                src={img.thumbUrl || img.dataUrl}
                alt={img.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onClick={() => onSelectUserImage(img, 'smart-fit')}
              />

              <div className="absolute top-1.5 right-1.5 z-20 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCropSource({
                      url: img.dataUrl,
                      name: img.name,
                      originalName: img.originalName,
                      originalSizeBytes: img.originalSizeBytes
                    });
                  }}
                  className="w-6 h-6 rounded-[3px] flex items-center justify-center bg-black/70 hover:bg-[var(--studio-accent)] text-white/90 hover:text-white transition-colors cursor-pointer"
                  title="16:9 스마트 크롭 편집"
                  aria-label="스마트 크롭 편집"
                >
                  <Crop className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={(e) => onDeleteUserImage(e, img.id)}
                  className="w-6 h-6 rounded-[3px] flex items-center justify-center bg-black/70 hover:bg-[var(--studio-accent)] text-white/85 hover:text-white transition-colors cursor-pointer"
                  title="내 사진에서 삭제"
                  aria-label="사진 삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end text-left z-15 pointer-events-none group-hover:pointer-events-auto">
                <div className="mb-1.5">
                  <span className="text-[12px] font-medium text-white truncate block">{img.name}</span>
                  <span className="text-[11px] text-white/80 font-mono truncate block">
                    {img.width}×{img.height} · {formatBytes(img.optimizedSizeBytes)}
                  </span>
                </div>

                <div className="flex items-center gap-1 w-full">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectUserImage(img, 'smart-fit');
                    }}
                    className="flex-1 py-1 px-1.5 rounded-[3px] bg-white hover:bg-white/90 text-[#0A0A0A] font-medium text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    title="현재 슬라이드 내용에 맞게 최적화하여 자동 배치"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">맞춤 배치</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectUserImage(img, 'append');
                    }}
                    className="py-1 px-2 rounded-[3px] bg-white/20 hover:bg-white/30 text-white font-medium text-[11px] transition-colors cursor-pointer shrink-0"
                    title="단순 이미지 삽입"
                  >
                    삽입
                  </button>
                </div>
              </div>
            </div>
          ))}

          {userImages.length === 0 && !isOptimizingImages && (
            <div className="col-span-full flex flex-col items-center justify-center text-center gap-2.5 px-4 py-6 rounded-[3px] border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)]/60 text-[var(--studio-ink-secondary)]">
              <UploadCloud className="w-5 h-5 text-[var(--studio-accent)] opacity-90 shrink-0" strokeWidth={1.5} />
              <div className="flex flex-col gap-1">
                <span className="text-[12.5px] font-medium text-[var(--studio-ink)]">내 사진을 추가하세요</span>
                <span className="text-[11px] opacity-65 leading-relaxed">
                  파일을 드래그해 놓거나 업로드·카메라로<br />16:9 비율에 맞춰 즉시 삽입할 수 있습니다.
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
                <button
                  type="button"
                  onClick={() => userImageInputRef.current?.click()}
                  className="h-7 px-2.5 rounded-[3px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-medium text-[12px] flex items-center gap-1 transition-opacity hover:opacity-95 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>사진 업로드</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCropSource(null)}
                  className="h-7 px-2.5 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink)] font-medium text-[12px] flex items-center gap-1 hover:bg-current/6 transition-colors cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>스마트 크롭</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-7 px-2.5 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink)] font-medium text-[12px] flex items-center gap-1 hover:bg-current/6 transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>카메라</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
