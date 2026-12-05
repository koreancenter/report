import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  Check,
  Crop,
  Loader2,
  RotateCcw,
  Sparkles,
  UploadCloud,
  X
} from 'lucide-react';
import {
  CropRect,
  OptimizedImageResult,
  computeDefault16x9Crop,
  cropAndOptimizeImageToWebP
} from '../../utils/imageUtils';
import { UserGalleryImage } from '../../utils/userGalleryStorage';

export interface CropSourceImage {
  url: string;
  name: string;
  originalName?: string;
  originalSizeBytes?: number;
}

export interface SmartImageCropperProps {
  initialSource?: CropSourceImage | null;
  userImages: UserGalleryImage[];
  onCancel: () => void;
  onConfirmCrop: (cropped: OptimizedImageResult, mode: 'smart-fit' | 'append') => Promise<void> | void;
}

type HandleCorner = 'nw' | 'ne' | 'sw' | 'se';

const ASPECT_16_9 = 16 / 9;

export const SmartImageCropper: React.FC<SmartImageCropperProps> = ({
  initialSource = null,
  userImages,
  onCancel,
  onConfirmCrop
}) => {
  const [source, setSource] = useState<CropSourceImage | null>(initialSource);
  const [imageTitle, setImageTitle] = useState<string>(initialSource?.name || '');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const dragStateRef = useRef<{
    type: 'move' | HandleCorner;
    startX: number;
    startY: number;
    initialCrop: CropRect;
    natW: number;
    natH: number;
    dispW: number;
    dispH: number;
  } | null>(null);

  useEffect(() => {
    setSource(initialSource);
    setImageTitle(initialSource?.name || '');
    setNaturalSize(null);
    setCropRect(null);
    setErrorMsg(null);
  }, [initialSource]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({ w: Math.max(0, rect.width - 16), h: Math.max(0, rect.height - 16) });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [source]);

  const loadLocalFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('이미지 파일만 선택할 수 있습니다.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setErrorMsg('이미지를 읽을 수 없습니다.');
        return;
      }
      const cleanName = file.name.replace(/\.[^/.]+$/, '').trim() || '스마트 크롭 사진';
      setSource({
        url: dataUrl,
        name: cleanName,
        originalName: file.name,
        originalSizeBytes: file.size
      });
      setImageTitle(cleanName);
      setNaturalSize(null);
      setCropRect(null);
    };
    reader.onerror = () => {
      setErrorMsg('이미지 파일을 불러오는 중 오류가 발생했습니다.');
    };
    reader.readAsDataURL(file);
  }, []);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (w > 0 && h > 0) {
      setNaturalSize({ w, h });
      setCropRect(computeDefault16x9Crop(w, h));
    }
  };

  // Calculate exact fitted preview image size inside stage
  let dispW = 0;
  let dispH = 0;
  if (naturalSize && stageSize.w > 0 && stageSize.h > 0) {
    const scale = Math.min(stageSize.w / naturalSize.w, stageSize.h / naturalSize.h);
    dispW = Math.max(1, Math.floor(naturalSize.w * scale));
    dispH = Math.max(1, Math.floor(naturalSize.h * scale));
  }

  const maxCrop = naturalSize ? computeDefault16x9Crop(naturalSize.w, naturalSize.h) : null;
  const minCropWidth = naturalSize ? Math.min(naturalSize.w, Math.max(120, naturalSize.w * 0.18)) : 120;

  const currentZoomPct =
    cropRect && maxCrop && maxCrop.width > 0
      ? Math.round((cropRect.width / maxCrop.width) * 100)
      : 100;

  const handleScaleChange = (pct: number) => {
    if (!naturalSize || !cropRect || !maxCrop) return;
    const ratio = Math.max(0.2, Math.min(1, pct / 100));
    const newW = Math.max(minCropWidth, Math.min(maxCrop.width, maxCrop.width * ratio));
    const newH = newW / ASPECT_16_9;
    const centerX = cropRect.x + cropRect.width / 2;
    const centerY = cropRect.y + cropRect.height / 2;
    const clampedX = Math.max(0, Math.min(naturalSize.w - newW, centerX - newW / 2));
    const clampedY = Math.max(0, Math.min(naturalSize.h - newH, centerY - newH / 2));
    setCropRect({ x: clampedX, y: clampedY, width: newW, height: newH });
  };

  const handleResetCrop = () => {
    if (!naturalSize) return;
    setCropRect(computeDefault16x9Crop(naturalSize.w, naturalSize.h));
  };

  const startPointerAction = (e: React.PointerEvent, type: 'move' | HandleCorner) => {
    if (!naturalSize || !cropRect || dispW <= 0 || dispH <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      type,
      startX: e.clientX,
      startY: e.clientY,
      initialCrop: { ...cropRect },
      natW: naturalSize.w,
      natH: naturalSize.h,
      dispW,
      dispH
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const state = dragStateRef.current;
    if (!state) return;
    const dxDisp = e.clientX - state.startX;
    const dyDisp = e.clientY - state.startY;
    const natDx = dxDisp * (state.natW / state.dispW);
    const natDy = dyDisp * (state.natH / state.dispH);
    const { initialCrop, natW, natH, type } = state;

    if (type === 'move') {
      const nextX = Math.max(0, Math.min(natW - initialCrop.width, initialCrop.x + natDx));
      const nextY = Math.max(0, Math.min(natH - initialCrop.height, initialCrop.y + natDy));
      setCropRect({
        ...initialCrop,
        x: nextX,
        y: nextY
      });
      return;
    }

    // Corner resize with locked 16:9 ratio & opposite corner anchored
    const anchorX = type === 'nw' || type === 'sw' ? initialCrop.x + initialCrop.width : initialCrop.x;
    const anchorY = type === 'nw' || type === 'ne' ? initialCrop.y + initialCrop.height : initialCrop.y;

    const availW = type === 'nw' || type === 'sw' ? anchorX : natW - anchorX;
    const availH = type === 'nw' || type === 'ne' ? anchorY : natH - anchorY;
    const maxWFromBounds = Math.min(availW, availH * ASPECT_16_9);
    const effectiveMinW = Math.min(maxWFromBounds, Math.max(100, natW * 0.15));

    // Determine desired width change from horizontal/vertical drag
    const signedDx = type === 'nw' || type === 'sw' ? -natDx : natDx;
    const signedDy = type === 'nw' || type === 'ne' ? -natDy : natDy;
    const deltaW = Math.abs(signedDx) >= Math.abs(signedDy * ASPECT_16_9)
      ? signedDx
      : signedDy * ASPECT_16_9;

    const newW = Math.max(effectiveMinW, Math.min(maxWFromBounds, initialCrop.width + deltaW));
    const newH = newW / ASPECT_16_9;

    const nextX = type === 'nw' || type === 'sw' ? anchorX - newW : anchorX;
    const nextY = type === 'nw' || type === 'ne' ? anchorY - newH : anchorY;

    setCropRect({
      x: Math.max(0, nextX),
      y: Math.max(0, nextY),
      width: newW,
      height: newH
    });
  };

  const endPointerAction = (e: React.PointerEvent) => {
    if (!dragStateRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    dragStateRef.current = null;
  };

  const handleApplyCrop = async (mode: 'smart-fit' | 'append') => {
    if (!source || !cropRect || isProcessing) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const cropped = await cropAndOptimizeImageToWebP(source.url, cropRect, {
        name: imageTitle.trim() || source.name,
        originalName: source.originalName,
        originalSizeBytes: source.originalSizeBytes,
        maxWidth: 1920,
        quality: 0.86
      });
      await onConfirmCrop(cropped, mode);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '이미지 크롭 처리에 실패했습니다.');
    } finally {
      setIsProcessing(false);
    }
  };

  const outPreviewW = cropRect ? Math.min(1920, Math.max(640, Math.round(cropRect.width))) : 1920;
  const outPreviewH = Math.round((outPreviewW * 9) / 16);

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-2.5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadLocalFile(f);
          e.currentTarget.value = '';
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
          if (f) loadLocalFile(f);
          e.currentTarget.value = '';
        }}
        className="hidden"
      />

      {!source ? (
        <div
          className={`flex-1 min-h-0 rounded-[3px] border border-dashed transition-colors flex flex-col items-center justify-center p-4 gap-3 text-center ${
            isDragOver
              ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)]/5'
              : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)]/50'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) loadLocalFile(f);
          }}
        >
          <div className="flex flex-col items-center gap-1">
            <Crop className="w-6 h-6 text-[var(--studio-accent)] mb-0.5" strokeWidth={1.5} />
            <span className="text-[13px] font-medium text-[var(--studio-ink)]">
              16:9 스마트 이미지 크롭
            </span>
            <span className="text-[11px] font-mono opacity-60 max-w-[380px]">
              사진을 드래그하거나 기기·카메라에서 불러와 슬라이드 비율에 맞게 자릅니다.
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3 rounded-[3px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] text-[12px] font-medium flex items-center gap-1.5 hover:opacity-95 transition-opacity cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>기기에서 사진 선택</span>
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="h-8 px-3 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink)] text-[12px] font-medium flex items-center gap-1.5 hover:bg-current/6 transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 opacity-75" strokeWidth={1.5} />
              <span>카메라 촬영</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="h-8 px-2.5 rounded-[3px] text-[12px] text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6 transition-colors cursor-pointer"
            >
              돌아가기
            </button>
          </div>

          {userImages.length > 0 && (
            <div className="w-full max-w-[540px] pt-2 border-t border-[var(--studio-border)] flex flex-col gap-1.5">
              <span className="text-[11px] font-mono opacity-55 text-left">
                또는 내 사진에서 선택하여 다시 자르기
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto luxury-stealth-scroll pb-0.5">
                {userImages.slice(0, 8).map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => {
                      setSource({
                        url: img.dataUrl,
                        name: img.name,
                        originalName: img.originalName,
                        originalSizeBytes: img.originalSizeBytes
                      });
                      setImageTitle(img.name);
                    }}
                    className="w-16 h-9 rounded-[3px] overflow-hidden border border-[var(--studio-border)] hover:border-[var(--studio-accent)] shrink-0 transition-colors cursor-pointer"
                    title={img.name}
                  >
                    <img
                      src={img.thumbUrl || img.dataUrl}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <span className="text-[11px] text-red-500 font-medium">{errorMsg}</span>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row gap-2.5">
          {/* Interactive 16:9 Crop Stage */}
          <div
            ref={stageRef}
            className="flex-1 min-h-[180px] rounded-[3px] border border-[var(--studio-border)] bg-[#0E0E11] flex items-center justify-center p-2 relative overflow-hidden select-none"
          >
            {/* Hidden probe image if dispW is not yet computed */}
            {(!naturalSize || dispW === 0) && (
              <img
                src={source.url}
                alt={source.name}
                onLoad={handleImageLoad}
                onError={() => setErrorMsg('이미지를 표시할 수 없습니다.')}
                className="max-w-full max-h-full object-contain opacity-0 pointer-events-none"
              />
            )}

            {naturalSize && cropRect && dispW > 0 && dispH > 0 && (
              <div
                className="relative overflow-hidden select-none shadow-sm"
                style={{ width: dispW, height: dispH }}
              >
                <img
                  src={source.url}
                  alt={source.name}
                  draggable={false}
                  className="w-full h-full block pointer-events-none select-none"
                />

                {/* 16:9 Locked Crop Frame */}
                <div
                  role="presentation"
                  onPointerDown={(e) => startPointerAction(e, 'move')}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endPointerAction}
                  onPointerCancel={endPointerAction}
                  style={{
                    left: `${(cropRect.x / naturalSize.w) * 100}%`,
                    top: `${(cropRect.y / naturalSize.h) * 100}%`,
                    width: `${(cropRect.width / naturalSize.w) * 100}%`,
                    height: `${(cropRect.height / naturalSize.h) * 100}%`,
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.58)'
                  }}
                  className="absolute border border-white/90 cursor-move touch-none"
                >
                  {/* Subtle Rule-of-Thirds Grid */}
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                    <div className="border-r border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-b border-white/20" />
                    <div className="border-r border-white/20" />
                    <div className="border-r border-white/20" />
                    <div />
                  </div>

                  {/* 16:9 Tag */}
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-[2px] bg-black/65 text-white/90 text-[10px] font-mono tabular-nums pointer-events-none">
                    16:9
                  </span>

                  {/* Corner Resize Handles */}
                  {(
                    [
                      { corner: 'nw', pos: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                      { corner: 'ne', pos: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                      { corner: 'sw', pos: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                      { corner: 'se', pos: '-bottom-1.5 -right-1.5 cursor-nwse-resize' }
                    ] as const
                  ).map(({ corner, pos }) => (
                    <div
                      key={corner}
                      onPointerDown={(e) => startPointerAction(e, corner)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={endPointerAction}
                      onPointerCancel={endPointerAction}
                      className={`absolute ${pos} w-3 h-3 bg-white border border-black/40 rounded-[1px] shadow-sm touch-none`}
                    />
                  ))}
                </div>
              </div>
            )}

            {isProcessing && (
              <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 z-20">
                <Loader2 className="w-5 h-5 text-white animate-spin" strokeWidth={1.5} />
                <span className="text-[12px] font-medium text-white">16:9 WebP 최적화 중...</span>
              </div>
            )}
          </div>

          {/* Compact Editorial Controls Panel */}
          <div className="w-full sm:w-[224px] shrink-0 flex flex-col justify-between gap-2 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)]/50 p-2.5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[var(--studio-ink)] flex items-center gap-1.5">
                  <Crop className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.5} />
                  <span>영역 지정</span>
                </span>
                <span className="text-[11px] font-mono opacity-60 tabular-nums">
                  {outPreviewW}×{outPreviewH}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-mono opacity-55" htmlFor="crop-image-title">
                  이미지 제목 / 캡션
                </label>
                <input
                  id="crop-image-title"
                  type="text"
                  value={imageTitle}
                  onChange={(e) => setImageTitle(e.target.value)}
                  placeholder="슬라이드 사진 설명"
                  className="h-7 px-2 rounded-[3px] bg-[var(--studio-surface)] border border-[var(--studio-border)] text-[12px] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
                />
              </div>

              <div className="flex flex-col gap-1 pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-mono opacity-60">
                  <span>크롭 범위</span>
                  <span className="tabular-nums">{currentZoomPct}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={1}
                  value={currentZoomPct}
                  onChange={(e) => handleScaleChange(Number(e.target.value))}
                  aria-label="16:9 크롭 범위 조절"
                  className="w-full h-1 bg-[var(--studio-border-strong)] rounded-none appearance-none cursor-pointer accent-[var(--studio-accent)]"
                />
              </div>

              <div className="flex items-center gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={handleResetCrop}
                  className="flex-1 h-7 px-2 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[11px] text-[var(--studio-ink)] opacity-75 hover:opacity-100 hover:bg-current/6 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="전체 16:9 영역으로 초기화"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                  <span>초기화</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-7 px-2 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[11px] text-[var(--studio-ink)] opacity-75 hover:opacity-100 hover:bg-current/6 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="다른 사진 선택"
                >
                  <UploadCloud className="w-3 h-3" strokeWidth={1.5} />
                  <span>교체</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="w-7 h-7 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] opacity-75 hover:opacity-100 hover:bg-current/6 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="카메라 촬영"
                  aria-label="카메라 촬영"
                >
                  <Camera className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>

              {errorMsg && (
                <span className="text-[11px] text-red-500 font-medium leading-tight">{errorMsg}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--studio-border)]">
              <button
                type="button"
                disabled={!cropRect || isProcessing}
                onClick={() => handleApplyCrop('smart-fit')}
                className="w-full h-8 px-2.5 rounded-[3px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] text-[12px] font-medium flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-45 transition-opacity cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>크롭 후 맞춤 배치</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!cropRect || isProcessing}
                  onClick={() => handleApplyCrop('append')}
                  className="flex-1 h-7 px-2 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[11px] font-medium text-[var(--studio-ink)] opacity-85 hover:opacity-100 hover:bg-current/6 flex items-center justify-center gap-1 disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Check className="w-3 h-3" strokeWidth={1.5} />
                  <span>단순 삽입</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={onCancel}
                  className="h-7 px-2.5 rounded-[3px] text-[11px] text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" strokeWidth={1.5} />
                  <span>취소</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
