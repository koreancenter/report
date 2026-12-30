import React, { useRef, useState } from 'react';
import {
  Check,
  ShieldCheck,
  ShieldOff,
  Layers,
  RotateCcw,
  UploadCloud,
  Trash2,
  ImagePlus,
  SlidersHorizontal,
  Loader2,
  X,
  Contrast,
} from 'lucide-react';
import {
  BackgroundImageFit,
  BackgroundImagePosition,
  SlideData,
  SlideTheme,
} from '../../types';
import {
  SLIDE_BACKGROUND_PRESETS,
  BackgroundFilter,
  DEFAULT_BG_OPACITY,
  MIN_BG_OPACITY,
  MAX_BG_OPACITY,
  DEFAULT_BG_IMAGE_OPACITY,
  MIN_BG_IMAGE_OPACITY,
  MAX_BG_IMAGE_OPACITY,
  DEFAULT_BG_IMAGE_BRIGHTNESS,
  MIN_BG_IMAGE_BRIGHTNESS,
  MAX_BG_IMAGE_BRIGHTNESS,
  DEFAULT_BG_IMAGE_CONTRAST,
  MIN_BG_IMAGE_CONTRAST,
  MAX_BG_IMAGE_CONTRAST,
  DEFAULT_BG_IMAGE_BLUR,
  MIN_BG_IMAGE_BLUR,
  MAX_BG_IMAGE_BLUR,
  DEFAULT_BG_IMAGE_SCALE,
  MIN_BG_IMAGE_SCALE,
  MAX_BG_IMAGE_SCALE,
  DEFAULT_BG_IMAGE_FIT,
  DEFAULT_BG_IMAGE_POSITION,
  resolveSlideBackgroundLayers,
} from '../../utils/slideBackgrounds';
import { SlideBackgroundPatch } from '../../utils/slideUtils';
import { UserGalleryImage } from '../../utils/userGalleryStorage';

export interface BackgroundDrawerProps {
  activeSlide?: SlideData;
  currentTheme: SlideTheme;
  customAccentColor?: string;
  filter: BackgroundFilter;
  onChangeFilter?: (filter: BackgroundFilter) => void;
  slidesCount: number;
  userImages: UserGalleryImage[];
  isOptimizingImages?: boolean;
  optimizationProgress?: { current: number; total: number } | null;
  onUploadBackgroundFiles?: (files: FileList | File[]) => Promise<UserGalleryImage[]>;
  onDeleteUserImage?: (e: React.MouseEvent, id: string) => void;
  onUpdateBackground: (patch: SlideBackgroundPatch) => void;
  onApplyToAllSlides: (patch: SlideBackgroundPatch) => void;
  onResetAllBackgrounds: () => void;
}

const FIT_OPTIONS: Array<{ id: BackgroundImageFit; label: string }> = [
  { id: 'cover', label: '꽉 차게' },
  { id: 'contain', label: '전체 맞춤' },
  { id: 'center', label: '가운데' },
];

const POSITION_GRID: Array<{ id: BackgroundImagePosition; label: string }> = [
  { id: 'top-left', label: '좌상' },
  { id: 'top', label: '상' },
  { id: 'top-right', label: '우상' },
  { id: 'left', label: '좌' },
  { id: 'center', label: '중앙' },
  { id: 'right', label: '우' },
  { id: 'bottom-left', label: '좌하' },
  { id: 'bottom', label: '하' },
  { id: 'bottom-right', label: '우하' },
];

export const BackgroundDrawer: React.FC<BackgroundDrawerProps> = ({
  activeSlide,
  currentTheme,
  customAccentColor,
  filter,
  onChangeFilter,
  slidesCount,
  userImages,
  isOptimizingImages = false,
  optimizationProgress,
  onUploadBackgroundFiles,
  onDeleteUserImage,
  onUpdateBackground,
  onApplyToAllSlides,
  onResetAllBackgrounds,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const bgHex = currentTheme.previewColors?.bg || '#FFFFFF';
  const textHex = currentTheme.previewColors?.text || '#111111';
  const accentHex =
    customAccentColor || currentTheme.previewColors?.accent || currentTheme.accentHex || '#B81D24';

  const activeGradientId = activeSlide?.background;
  const activePatternId = activeSlide?.backgroundPattern;
  const activeOpacity =
    typeof activeSlide?.backgroundOpacity === 'number'
      ? Math.max(MIN_BG_OPACITY, Math.min(MAX_BG_OPACITY, Math.round(activeSlide.backgroundOpacity)))
      : DEFAULT_BG_OPACITY;
  const legibilityGuard = activeSlide?.backgroundLegibilityGuard !== false;

  const activeBgImage = activeSlide?.backgroundImage;
  const activeImageFit: BackgroundImageFit = activeSlide?.backgroundImageFit || DEFAULT_BG_IMAGE_FIT;
  const activeImagePosition: BackgroundImagePosition =
    activeSlide?.backgroundImagePosition || DEFAULT_BG_IMAGE_POSITION;
  const activeImageOpacity =
    typeof activeSlide?.backgroundImageOpacity === 'number'
      ? Math.max(
          MIN_BG_IMAGE_OPACITY,
          Math.min(MAX_BG_IMAGE_OPACITY, Math.round(activeSlide.backgroundImageOpacity))
        )
      : DEFAULT_BG_IMAGE_OPACITY;
  const activeImageBrightness =
    typeof activeSlide?.backgroundImageBrightness === 'number'
      ? Math.max(
          MIN_BG_IMAGE_BRIGHTNESS,
          Math.min(MAX_BG_IMAGE_BRIGHTNESS, Math.round(activeSlide.backgroundImageBrightness))
        )
      : DEFAULT_BG_IMAGE_BRIGHTNESS;
  const activeImageContrast =
    typeof activeSlide?.backgroundImageContrast === 'number'
      ? Math.max(
          MIN_BG_IMAGE_CONTRAST,
          Math.min(MAX_BG_IMAGE_CONTRAST, Math.round(activeSlide.backgroundImageContrast))
        )
      : DEFAULT_BG_IMAGE_CONTRAST;
  const activeImageBlur =
    typeof activeSlide?.backgroundImageBlur === 'number'
      ? Math.max(MIN_BG_IMAGE_BLUR, Math.min(MAX_BG_IMAGE_BLUR, Math.round(activeSlide.backgroundImageBlur)))
      : DEFAULT_BG_IMAGE_BLUR;
  const activeImageScale =
    typeof activeSlide?.backgroundImageScale === 'number'
      ? Math.max(
          MIN_BG_IMAGE_SCALE,
          Math.min(MAX_BG_IMAGE_SCALE, Math.round(activeSlide.backgroundImageScale))
        )
      : DEFAULT_BG_IMAGE_SCALE;
  const activeImageGrayscale = Boolean(activeSlide?.backgroundImageGrayscale);

  const hasCustomImage = Boolean(activeBgImage);
  const hasAnyBg = Boolean(activeGradientId || activePatternId || activeBgImage);

  const visiblePresets = SLIDE_BACKGROUND_PRESETS.filter((preset) =>
    filter === 'all' ? true : preset.category === filter
  );

  const isGradientFilter = filter === 'adaptive' || filter === 'gradient';
  const isPatternFilter = filter === 'pattern' || filter === 'texture';
  const isCustomFilter = filter === 'custom';

  const handleSelectPreset = (presetId: string, slot: 'background' | 'pattern') => {
    if (slot === 'background') {
      const nextVal = activeGradientId === presetId ? null : presetId;
      onUpdateBackground({ background: nextVal });
    } else {
      const nextVal = activePatternId === presetId ? null : presetId;
      onUpdateBackground({ backgroundPattern: nextVal });
    }
  };

  const handleSelectBackgroundImage = (dataUrl: string) => {
    onUpdateBackground({
      backgroundImage: dataUrl,
      backgroundImageFit: activeBgImage ? activeImageFit : DEFAULT_BG_IMAGE_FIT,
      backgroundImageOpacity: activeBgImage ? activeImageOpacity : DEFAULT_BG_IMAGE_OPACITY,
      backgroundImagePosition: activeBgImage ? activeImagePosition : DEFAULT_BG_IMAGE_POSITION,
      backgroundImageBrightness: activeBgImage ? activeImageBrightness : DEFAULT_BG_IMAGE_BRIGHTNESS,
      backgroundImageContrast: activeBgImage ? activeImageContrast : DEFAULT_BG_IMAGE_CONTRAST,
      backgroundImageBlur: activeBgImage ? activeImageBlur : DEFAULT_BG_IMAGE_BLUR,
      backgroundImageScale: activeBgImage ? activeImageScale : DEFAULT_BG_IMAGE_SCALE,
      backgroundImageGrayscale: activeBgImage ? activeImageGrayscale : false,
    });
  };

  const handleUploadFiles = async (files: FileList | File[]) => {
    if (!onUploadBackgroundFiles || !files || files.length === 0) return;
    const saved = await onUploadBackgroundFiles(files);
    if (saved.length > 0) {
      handleSelectBackgroundImage(saved[0].dataUrl);
      onChangeFilter?.('custom');
    }
  };

  const handleResetImageAdjustments = () => {
    onUpdateBackground({
      backgroundImageFit: DEFAULT_BG_IMAGE_FIT,
      backgroundImagePosition: DEFAULT_BG_IMAGE_POSITION,
      backgroundImageOpacity: DEFAULT_BG_IMAGE_OPACITY,
      backgroundImageBrightness: DEFAULT_BG_IMAGE_BRIGHTNESS,
      backgroundImageContrast: DEFAULT_BG_IMAGE_CONTRAST,
      backgroundImageBlur: DEFAULT_BG_IMAGE_BLUR,
      backgroundImageScale: DEFAULT_BG_IMAGE_SCALE,
      backgroundImageGrayscale: false,
    });
  };

  const handleRemoveBackgroundImage = () => {
    onUpdateBackground({
      backgroundImage: null,
      backgroundImageFit: null,
      backgroundImageOpacity: null,
      backgroundImagePosition: null,
      backgroundImageBrightness: null,
      backgroundImageContrast: null,
      backgroundImageBlur: null,
      backgroundImageGrayscale: null,
      backgroundImageScale: null,
    });
  };

  const handleClearCurrentSlot = () => {
    if (isGradientFilter) {
      onUpdateBackground({ background: null });
    } else if (isPatternFilter) {
      onUpdateBackground({ backgroundPattern: null });
    } else {
      onUpdateBackground({
        background: null,
        backgroundPattern: null,
        backgroundOpacity: null,
        backgroundLegibilityGuard: null,
        backgroundImage: null,
        backgroundImageFit: null,
        backgroundImageOpacity: null,
        backgroundImagePosition: null,
        backgroundImageBrightness: null,
        backgroundImageContrast: null,
        backgroundImageBlur: null,
        backgroundImageGrayscale: null,
        backgroundImageScale: null,
      });
    }
  };

  const buildCurrentFullPatch = (): SlideBackgroundPatch => ({
    background: activeGradientId ?? null,
    backgroundPattern: activePatternId ?? null,
    backgroundOpacity: hasAnyBg ? activeOpacity : null,
    backgroundLegibilityGuard: hasAnyBg ? legibilityGuard : null,
    backgroundImage: activeBgImage ?? null,
    backgroundImageFit: hasCustomImage ? activeImageFit : null,
    backgroundImageOpacity: hasCustomImage ? activeImageOpacity : null,
    backgroundImagePosition: hasCustomImage ? activeImagePosition : null,
    backgroundImageBrightness: hasCustomImage ? activeImageBrightness : null,
    backgroundImageContrast: hasCustomImage ? activeImageContrast : null,
    backgroundImageBlur: hasCustomImage ? activeImageBlur : null,
    backgroundImageGrayscale: hasCustomImage ? activeImageGrayscale : null,
    backgroundImageScale: hasCustomImage ? activeImageScale : null,
  });

  const clearIsSelected = isGradientFilter
    ? !activeGradientId
    : isPatternFilter
    ? !activePatternId
    : !hasAnyBg;

  const clearLabel = isGradientFilter
    ? '그라데이션 없음'
    : isPatternFilter
    ? '패턴·질감 없음'
    : '기본 단색';

  const activeCustomPreviewLayers = resolveSlideBackgroundLayers({
    background: activeGradientId,
    backgroundPattern: activePatternId,
    backgroundOpacity: activeOpacity,
    backgroundLegibilityGuard: legibilityGuard,
    backgroundImage: activeBgImage,
    backgroundImageFit: activeImageFit,
    backgroundImageOpacity: activeImageOpacity,
    backgroundImagePosition: activeImagePosition,
    backgroundImageBrightness: activeImageBrightness,
    backgroundImageContrast: activeImageContrast,
    backgroundImageBlur: activeImageBlur,
    backgroundImageGrayscale: activeImageGrayscale,
    backgroundImageScale: activeImageScale,
    bgHex,
    accentHex,
    textHex,
  });

  return (
    <div
      className="flex flex-col flex-1 min-h-0 w-full gap-2 relative"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingFile(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        const files = e.dataTransfer.files
          ? Array.from<File>(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'))
          : [];
        if (files.length > 0) {
          void handleUploadFiles(files);
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleUploadFiles(e.target.files);
            e.currentTarget.value = '';
          }
        }}
      />

      {isDraggingFile && (
        <div className="absolute inset-0 z-30 rounded-[6px] border-2 border-dashed border-[var(--studio-accent)] bg-[var(--studio-surface)]/95 flex flex-col items-center justify-center gap-1.5 pointer-events-none">
          <UploadCloud className="w-7 h-7 text-[var(--studio-accent)]" strokeWidth={1.6} />
          <span className="text-[13.5px] font-bold text-[var(--studio-ink)]">
            배경 이미지를 여기에 놓으세요
          </span>
          <span className="text-[12px] text-[var(--studio-ink-muted)]">
            자동 최적화 후 현재 슬라이드 배경으로 적용됩니다
          </span>
        </div>
      )}

      {/* Main Content Area (always fills remaining fixed height) */}
      {isCustomFilter ? (
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[248px_1fr] gap-3 overflow-hidden">
          {/* Left Column: Upload + Live Mini Preview + Saved Background Images */}
          <div className="flex flex-col min-h-0 gap-2 overflow-hidden">
            {/* Live Preview of Current Custom Background */}
            <div
              className="relative w-full aspect-video rounded-[5px] overflow-hidden border border-[var(--studio-border-strong)] shrink-0 flex flex-col justify-between p-2.5"
              style={{ backgroundColor: bgHex, color: textHex }}
            >
              {activeCustomPreviewLayers.imageStyle && (
                <div
                  aria-hidden="true"
                  className="absolute pointer-events-none z-0"
                  style={activeCustomPreviewLayers.imageStyle}
                />
              )}
              {activeCustomPreviewLayers.gradientStyle && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none z-0"
                  style={activeCustomPreviewLayers.gradientStyle}
                />
              )}
              {activeCustomPreviewLayers.patternStyle && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none z-0"
                  style={activeCustomPreviewLayers.patternStyle}
                />
              )}
              {activeCustomPreviewLayers.scrimStyle && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none z-[1]"
                  style={activeCustomPreviewLayers.scrimStyle}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-1">
                <div className="h-[2.5px] w-7" style={{ backgroundColor: accentHex }} />
                {hasCustomImage && (
                  <button
                    type="button"
                    onClick={handleRemoveBackgroundImage}
                    title="현재 슬라이드 배경 사진 제거"
                    aria-label="배경 사진 제거"
                    className="w-5 h-5 rounded-[3px] bg-black/60 text-white hover:bg-red-600 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-3 h-3" strokeWidth={2.2} />
                  </button>
                )}
              </div>
              <div className="relative z-10 space-y-1">
                <div className="text-[11px] font-bold leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.18)]">
                  {hasCustomImage ? '미리보기 제목 텍스트' : '아래에서 배경 사진을 추가하세요'}
                </div>
                <div className="h-[2px] w-20 rounded-full" style={{ backgroundColor: textHex, opacity: 0.45 }} />
              </div>
            </div>

            {/* Upload Button */}
            <button
              type="button"
              disabled={isOptimizingImages}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3 rounded-[4px] border border-dashed border-[var(--studio-accent)] bg-[var(--studio-surface-alt)] hover:bg-current/6 text-[12.5px] font-semibold text-[var(--studio-accent)] flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors disabled:opacity-60"
            >
              {isOptimizingImages ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>
                    최적화 중 {optimizationProgress ? `(${optimizationProgress.current}/${optimizationProgress.total})` : '...'}
                  </span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                  <span>내 배경 이미지 추가</span>
                </>
              )}
            </button>

            {/* Saved User Gallery Strip (scrollable inside left column) */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar [scrollbar-gutter:stable] pr-1">
              {userImages.length === 0 ? (
                <div className="h-full min-h-[70px] rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-bg)] flex items-center justify-center p-2 text-center text-[11.5px] text-[var(--studio-ink-muted)] leading-snug">
                  컴퓨터의 사진 파일을 선택하거나<br />여기로 끌어다 놓으세요.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {userImages.map((img) => {
                    const isSelected = activeBgImage === img.dataUrl;
                    return (
                      <div
                        key={img.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectBackgroundImage(img.dataUrl)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectBackgroundImage(img.dataUrl);
                          }
                        }}
                        title={img.name}
                        className={`group relative aspect-video rounded-[3px] overflow-hidden border cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]'
                            : 'border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]'
                        }`}
                      >
                        <img
                          src={img.thumbUrl || img.dataUrl}
                          alt={img.name}
                          className="w-full h-full object-cover"
                        />
                        {isSelected && (
                          <div className="absolute top-0.5 left-0.5 w-4 h-4 rounded-[2px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={2.5} />
                          </div>
                        )}
                        {onDeleteUserImage && (
                          <button
                            type="button"
                            onClick={(e) => {
                              if (isSelected) handleRemoveBackgroundImage();
                              onDeleteUserImage(e, img.id);
                            }}
                            title="갤러리에서 삭제"
                            aria-label={`${img.name} 삭제`}
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-[2px] bg-black/65 text-white opacity-0 group-hover:opacity-100 hover:bg-red-600 flex items-center justify-center cursor-pointer transition-opacity"
                          >
                            <Trash2 className="w-2.5 h-2.5" strokeWidth={2} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Background Image Editing Controls */}
          <div className="flex flex-col min-h-0 rounded-[5px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] p-3 overflow-y-auto custom-scrollbar [scrollbar-gutter:stable]">
            <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={2} />
                <span className="text-[13px] font-bold text-[var(--studio-ink)] truncate">
                  배경 이미지 편집
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={!hasCustomImage}
                  onClick={() => onUpdateBackground({ backgroundImageGrayscale: !activeImageGrayscale })}
                  className={`h-6.5 px-2 rounded-[3px] border text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                    activeImageGrayscale && hasCustomImage
                      ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                      : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                  }`}
                  title="배경 이미지를 흑백 톤으로 전환"
                >
                  <Contrast className="w-3 h-3" strokeWidth={2} />
                  <span>흑백</span>
                </button>
                <button
                  type="button"
                  disabled={!hasCustomImage}
                  onClick={handleResetImageAdjustments}
                  className="h-6.5 px-2 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-current/6 text-[11.5px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  title="이미지 편집 수치를 기본값으로 초기화"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.8} />
                  <span>편집 초기화</span>
                </button>
              </div>
            </div>

            {!hasCustomImage ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 py-6 text-[var(--studio-ink-muted)]">
                <ImagePlus className="w-7 h-7 opacity-40" strokeWidth={1.4} />
                <span className="text-[13px] font-medium text-[var(--studio-ink-secondary)]">
                  선택된 배경 이미지가 없습니다
                </span>
                <span className="text-[11.5px] opacity-80">
                  왼쪽의 [내 배경 이미지 추가] 버튼이나 사진 썸네일을 눌러 배경을 지정하세요.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Fit Mode + 3x3 Position Anchor */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <div className="text-[11.5px] font-semibold text-[var(--studio-ink-secondary)]">
                      채우기 방식
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {FIT_OPTIONS.map((opt) => {
                        const selected = activeImageFit === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdateBackground({ backgroundImageFit: opt.id })}
                            className={`h-8 rounded-[4px] border text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                              selected
                                ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5 shrink-0">
                    <div className="text-[11.5px] font-semibold text-[var(--studio-ink-secondary)] text-center">
                      위치
                    </div>
                    <div className="grid grid-cols-3 gap-0.5 p-1 rounded-[4px] border border-[var(--studio-border)] bg-[var(--studio-surface)]">
                      {POSITION_GRID.map((pos) => {
                        const selected = activeImagePosition === pos.id;
                        return (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => onUpdateBackground({ backgroundImagePosition: pos.id })}
                            title={`배경 위치: ${pos.label}`}
                            aria-label={`배경 위치 ${pos.label}`}
                            className={`w-4 h-4 rounded-[2px] flex items-center justify-center cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[var(--studio-accent)]'
                                : 'bg-current/12 hover:bg-current/25'
                            }`}
                          >
                            <span
                              className={`w-1 h-1 rounded-full ${
                                selected ? 'bg-[var(--studio-accent-ink)]' : 'bg-[var(--studio-ink-muted)]'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Sliders Grid (Opacity, Scale, Brightness, Contrast, Blur) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 pt-1">
                  <AdjustmentSlider
                    label="투명도"
                    value={activeImageOpacity}
                    min={MIN_BG_IMAGE_OPACITY}
                    max={MAX_BG_IMAGE_OPACITY}
                    step={5}
                    unit="%"
                    onChange={(val) => onUpdateBackground({ backgroundImageOpacity: val })}
                  />
                  <AdjustmentSlider
                    label="크기"
                    value={activeImageScale}
                    min={MIN_BG_IMAGE_SCALE}
                    max={MAX_BG_IMAGE_SCALE}
                    step={5}
                    unit="%"
                    onChange={(val) => onUpdateBackground({ backgroundImageScale: val })}
                  />
                  <AdjustmentSlider
                    label="밝기"
                    value={activeImageBrightness}
                    min={MIN_BG_IMAGE_BRIGHTNESS}
                    max={MAX_BG_IMAGE_BRIGHTNESS}
                    step={5}
                    unit="%"
                    onChange={(val) => onUpdateBackground({ backgroundImageBrightness: val })}
                  />
                  <AdjustmentSlider
                    label="명암"
                    value={activeImageContrast}
                    min={MIN_BG_IMAGE_CONTRAST}
                    max={MAX_BG_IMAGE_CONTRAST}
                    step={5}
                    unit="%"
                    onChange={(val) => onUpdateBackground({ backgroundImageContrast: val })}
                  />
                  <div className="sm:col-span-2">
                    <AdjustmentSlider
                      label="흐림(블러)"
                      value={activeImageBlur}
                      min={MIN_BG_IMAGE_BLUR}
                      max={MAX_BG_IMAGE_BLUR}
                      step={1}
                      unit="px"
                      onChange={(val) => onUpdateBackground({ backgroundImageBlur: val })}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Curated Preset Grid (scrollable within fixed drawer body height) */
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar [scrollbar-gutter:stable] pr-1">
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 w-full">
            {/* Quick Add Custom Background Image Card inside "전체" view */}
            {filter === 'all' && (
              <button
                type="button"
                onClick={() => onChangeFilter?.('custom')}
                className={`group rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border ${
                  hasCustomImage
                    ? 'bg-current/8 border-[var(--studio-accent)]'
                    : 'bg-[var(--studio-surface-alt)] border-dashed border-[var(--studio-accent)]/70 hover:border-[var(--studio-accent)] hover:bg-current/6'
                }`}
                title="사용자 배경 이미지 추가 및 편집"
              >
                <div
                  className="relative w-full aspect-video rounded-[2px] overflow-hidden border border-black/10 flex flex-col items-center justify-center gap-0.5"
                  style={{ backgroundColor: bgHex, color: textHex }}
                >
                  {hasCustomImage ? (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute pointer-events-none z-0"
                        style={activeCustomPreviewLayers.imageStyle || undefined}
                      />
                      <span className="relative z-10 px-1.5 py-0.5 rounded-[2px] bg-black/60 text-white text-[10px] font-semibold">
                        편집하기
                      </span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.8} />
                      <span className="text-[10px] font-semibold text-[var(--studio-accent)]">
                        사진 배경
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1 min-w-0">
                  <span className="text-[12px] font-semibold leading-tight truncate text-[var(--studio-accent)]">
                    {hasCustomImage ? '내 배경 편집' : '내 배경 추가'}
                  </span>
                  {hasCustomImage && (
                    <Check className="w-3 h-3 text-[var(--studio-accent)] shrink-0" strokeWidth={2} />
                  )}
                </div>
              </button>
            )}

            {/* Clean Solid / Slot Clear Card */}
            <button
              type="button"
              onClick={handleClearCurrentSlot}
              className={`group rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border ${
                clearIsSelected
                  ? 'bg-current/8 border-[var(--studio-accent)]'
                  : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
              }`}
              title={clearLabel}
            >
              <div
                className="relative w-full aspect-video rounded-[2px] overflow-hidden border border-black/10 flex flex-col justify-between p-1.5"
                style={{ backgroundColor: bgHex, color: textHex }}
              >
                <div className="h-[2px] w-4" style={{ backgroundColor: accentHex, opacity: 0.7 }} />
                <div className="space-y-1">
                  <div className="h-[2.5px] w-9 rounded-full" style={{ backgroundColor: textHex, opacity: 0.75 }} />
                  <div className="h-[2px] w-12 rounded-full" style={{ backgroundColor: textHex, opacity: 0.35 }} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-1 min-w-0">
                <span
                  className={`text-[12px] font-medium leading-tight truncate ${
                    clearIsSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
                  }`}
                >
                  {clearLabel}
                </span>
                {clearIsSelected && (
                  <Check className="w-3 h-3 text-[var(--studio-accent)] shrink-0" strokeWidth={2} />
                )}
              </div>
            </button>

            {/* Curated Background Preset Cards */}
            {visiblePresets.map((preset) => {
              const isSelected =
                preset.slot === 'background'
                  ? activeGradientId === preset.id
                  : activePatternId === preset.id;

              const previewLayers = resolveSlideBackgroundLayers({
                background: preset.slot === 'background' ? preset.id : activeGradientId,
                backgroundPattern: preset.slot === 'pattern' ? preset.id : activePatternId,
                backgroundOpacity: Math.max(55, activeOpacity),
                backgroundLegibilityGuard: legibilityGuard,
                bgHex,
                accentHex,
                textHex,
              });

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id, preset.slot)}
                  className={`group rounded-[3px] p-2 text-left transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 border ${
                    isSelected
                      ? 'bg-current/8 border-[var(--studio-accent)]'
                      : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
                  }`}
                  title={`${preset.label} · ${preset.description}`}
                >
                  <div
                    className="relative w-full aspect-video rounded-[2px] overflow-hidden border border-black/10 flex flex-col justify-between p-1.5"
                    style={{ backgroundColor: bgHex, color: textHex }}
                  >
                    {previewLayers.gradientStyle && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={previewLayers.gradientStyle}
                      />
                    )}
                    {previewLayers.patternStyle && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={previewLayers.patternStyle}
                      />
                    )}
                    {previewLayers.scrimStyle && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={previewLayers.scrimStyle}
                      />
                    )}
                    <div className="relative z-10 h-[2px] w-4" style={{ backgroundColor: accentHex }} />
                    <div className="relative z-10 space-y-1">
                      <div className="h-[2.5px] w-10 rounded-full" style={{ backgroundColor: textHex, opacity: 0.85 }} />
                      <div className="h-[2px] w-13 rounded-full" style={{ backgroundColor: textHex, opacity: 0.42 }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1 min-w-0">
                    <span
                      className={`text-[12px] font-medium leading-tight truncate ${
                        isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
                      }`}
                    >
                      {preset.label}
                    </span>
                    {isSelected && (
                      <Check className="w-3 h-3 text-[var(--studio-accent)] shrink-0" strokeWidth={2} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pinned Bottom Controls Strip */}
      <div className="pt-2.5 border-t border-[var(--studio-border)] flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-[12px] shrink-0">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {isCustomFilter ? (
            <button
              type="button"
              onClick={handleRemoveBackgroundImage}
              disabled={!hasCustomImage}
              className="h-7 px-2.5 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-red-500/10 hover:border-red-400/50 hover:text-red-600 text-[12px] font-medium text-[var(--studio-ink-secondary)] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3 h-3 shrink-0" strokeWidth={1.7} />
              <span>배경 사진 제거</span>
            </button>
          ) : (
            <label className="flex items-center gap-2 text-[var(--studio-ink-secondary)] whitespace-nowrap shrink-0">
              <span className="font-medium">강도</span>
              <input
                type="range"
                min={MIN_BG_OPACITY}
                max={MAX_BG_OPACITY}
                step={5}
                value={activeOpacity}
                disabled={!activeGradientId && !activePatternId}
                onChange={(e) =>
                  onUpdateBackground({ backgroundOpacity: Number(e.target.value) })
                }
                className="w-24 sm:w-28 accent-[var(--studio-accent)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                aria-label="배경 강도 조절"
              />
              <span className="font-mono tabular-nums text-[var(--studio-ink)] w-9 text-right">
                {activeOpacity}%
              </span>
            </label>
          )}

          <button
            type="button"
            onClick={() =>
              onUpdateBackground({
                backgroundLegibilityGuard: !legibilityGuard,
              })
            }
            disabled={!hasAnyBg}
            className={`h-7 px-2.5 rounded-[3px] border text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
              legibilityGuard && hasAnyBg
                ? 'border-[var(--studio-accent)] bg-current/6 text-[var(--studio-ink)]'
                : 'border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
            }`}
            title="테마 명도에 맞춘 반투명 보호막으로 텍스트 가독성 자동 유지"
          >
            {legibilityGuard ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
            ) : (
              <ShieldOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
            )}
            <span>가독성 보호</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onResetAllBackgrounds}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--studio-border)] bg-transparent hover:bg-current/6 text-[12px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            title="모든 슬라이드의 배경 스타일과 사진을 초기화"
          >
            <RotateCcw className="w-3 h-3 shrink-0" strokeWidth={1.6} />
            <span>전체 초기화</span>
          </button>

          <button
            type="button"
            onClick={() => onApplyToAllSlides(buildCurrentFullPatch())}
            className="h-7 px-3 rounded-[3px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[12px] font-semibold flex items-center gap-1 transition-opacity cursor-pointer whitespace-nowrap"
            title={`현재 슬라이드의 배경 설정을 전체 ${slidesCount}장에 일괄 적용`}
          >
            <Layers className="w-3 h-3 shrink-0" strokeWidth={1.7} />
            <span>전체 적용</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface AdjustmentSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}

const AdjustmentSlider: React.FC<AdjustmentSliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}) => (
  <label className="flex flex-col gap-1 min-w-0">
    <div className="flex items-center justify-between text-[11.5px]">
      <span className="font-semibold text-[var(--studio-ink-secondary)]">{label}</span>
      <span className="font-mono tabular-nums text-[var(--studio-ink)] font-semibold">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
      className="w-full accent-[var(--studio-accent)] cursor-pointer"
    />
  </label>
);
