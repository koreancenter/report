export interface ImageOptimizationOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0 to 1, default 0.82
  thumbMaxWidth?: number;
  thumbQuality?: number; // default 0.70
}

export interface OptimizedImageResult {
  id: string;
  name: string;
  originalName: string;
  dataUrl: string; // Full-resolution WebP DataURL
  thumbUrl: string; // Lightweight WebP thumbnail DataURL for fast gallery shelf rendering
  width: number;
  height: number;
  format: 'image/webp' | 'image/jpeg';
  originalSizeBytes: number;
  optimizedSizeBytes: number;
  compressionRatio: number; // e.g. 0.22 (78% reduction)
  createdAt: number;
}

/**
 * Checks if browser canvas supports WebP export
 */
export const supportsWebPExport = (): boolean => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
};

/**
 * Helper to render an HTMLImageElement to a canvas and export to dataUrl
 */
const renderToCanvasDataUrl = (
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  format: string,
  quality: number
): string => {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get 2D canvas context');
  }

  // High quality bicubic downscaling
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL(format, quality);
};

/**
 * Estimates base64 DataURL byte size
 */
const estimateDataUrlBytes = (dataUrl: string): number => {
  const base64Index = dataUrl.indexOf(',');
  if (base64Index === -1) return dataUrl.length;
  const base64 = dataUrl.substring(base64Index + 1);
  return Math.round((base64.length * 3) / 4);
};

/**
 * Automatically optimizes, resizes, and converts high-resolution images to WebP format.
 * Generates both a high-fidelity presentation image (e.g. 1920px max) and a snappy gallery thumbnail.
 */
export const optimizeImageToWebP = (
  file: File,
  options: ImageOptimizationOptions = {}
): Promise<OptimizedImageResult> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(`'${file.name}'은(는) 유효한 이미지 파일이 아닙니다.`));
      return;
    }

    const {
      maxWidth = 1920,
      maxHeight = 1080,
      quality = 0.82,
      thumbMaxWidth = 360,
      thumbQuality = 0.70
    } = options;

    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        try {
          const originalWidth = img.naturalWidth || img.width;
          const originalHeight = img.naturalHeight || img.height;

          // 1. Calculate Target Dimensions preserving aspect ratio (Fit inside maxWidth x maxHeight)
          let targetWidth = originalWidth;
          let targetHeight = originalHeight;

          const widthRatio = maxWidth / originalWidth;
          const heightRatio = maxHeight / originalHeight;
          const scale = Math.min(1, widthRatio, heightRatio);

          if (scale < 1) {
            targetWidth = Math.max(1, Math.round(originalWidth * scale));
            targetHeight = Math.max(1, Math.round(originalHeight * scale));
          }

          // 2. Calculate Thumbnail Dimensions (for 16:9 shelf browsing)
          const thumbScale = Math.min(1, thumbMaxWidth / originalWidth);
          const thumbWidth = Math.max(1, Math.round(originalWidth * thumbScale));
          const thumbHeight = Math.max(1, Math.round(originalHeight * thumbScale));

          // 3. Format determination: WebP preferred, JPEG fallback
          const format = supportsWebPExport() ? 'image/webp' : 'image/jpeg';

          // 4. Render full resolution presentation image
          const fullDataUrl = renderToCanvasDataUrl(
            img,
            targetWidth,
            targetHeight,
            format,
            quality
          );

          // 5. Render fast gallery shelf thumbnail
          const thumbDataUrl = renderToCanvasDataUrl(
            img,
            thumbWidth,
            thumbHeight,
            format,
            thumbQuality
          );

          const originalSizeBytes = file.size;
          const optimizedSizeBytes = estimateDataUrlBytes(fullDataUrl);
          const compressionRatio = originalSizeBytes > 0
            ? Math.round((optimizedSizeBytes / originalSizeBytes) * 100) / 100
            : 1;

          // Generate clean title (strip file extension)
          const cleanName = file.name.replace(/\.[^/.]+$/, '').trim() || '사역 사진';

          const result: OptimizedImageResult = {
            id: `usr-img-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
            name: cleanName,
            originalName: file.name,
            dataUrl: fullDataUrl,
            thumbUrl: thumbDataUrl,
            width: targetWidth,
            height: targetHeight,
            format,
            originalSizeBytes,
            optimizedSizeBytes,
            compressionRatio,
            createdAt: Date.now()
          };

          resolve(result);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('이미지 WebP 변환 중 오류가 발생했습니다.'));
        }
      };

      img.onerror = () => {
        reject(new Error(`'${file.name}' 이미지를 로드할 수 없습니다.`));
      };

      if (typeof e.target?.result === 'string') {
        img.src = e.target.result;
      } else {
        reject(new Error('파일 데이터 URL 변환에 실패했습니다.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('파일을 읽는 도중 오류가 발생했습니다.'));
    };

    reader.readAsDataURL(file);
  });
};

/**
 * Batch processes multiple files sequentially or concurrently with progress notification
 */
export const batchOptimizeImages = async (
  files: FileList | File[],
  onProgress?: (current: number, total: number) => void
): Promise<OptimizedImageResult[]> => {
  const fileArray = Array.from(files).filter(f => f.type.startsWith('image/'));
  const results: OptimizedImageResult[] = [];
  const total = fileArray.length;

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    try {
      const optimized = await optimizeImageToWebP(fileArray[i]);
      results.push(optimized);
    } catch (err) {
      console.warn(`Failed to optimize image: ${fileArray[i].name}`, err);
    }
  }

  return results;
};

/**
 * Backward-compatible single file resizer
 */
export const resizeImageFile = async (
  file: File, 
  maxWidth: number = 1600, 
  quality: number = 0.78
): Promise<string> => {
  const res = await optimizeImageToWebP(file, {
    maxWidth,
    maxHeight: Math.round((maxWidth * 9) / 16),
    quality
  });
  return res.dataUrl;
};

/**
 * Helper to format byte sizes into readable KB / MB
 */
export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

/**
 * Re-encodes any raw embedded data:image/* DataURL onto a fresh Canvas (WebP preferred)
 * to strip embedded binary EXIF/GPS/camera metadata cleanly.
 */
export const reencodeDataUrlWithoutExif = (
  dataUrl: string,
  maxWidth: number = 1920,
  quality: number = 0.84
): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!dataUrl.startsWith('data:image/')) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxWidth / Math.max(1, w));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const format = supportsWebPExport() ? 'image/webp' : 'image/jpeg';
        resolve(renderToCanvasDataUrl(img, targetW, targetH, format, quality));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('이미지 EXIF 제거 처리에 실패했습니다.'));
    img.src = dataUrl;
  });
};

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes the largest centered 16:9 crop rectangle inside an image of naturalWidth x naturalHeight.
 */
export const computeDefault16x9Crop = (naturalWidth: number, naturalHeight: number): CropRect => {
  const targetRatio = 16 / 9;
  const imgRatio = naturalWidth / Math.max(1, naturalHeight);

  let width: number;
  let height: number;
  if (imgRatio >= targetRatio) {
    height = naturalHeight;
    width = height * targetRatio;
  } else {
    width = naturalWidth;
    height = width / targetRatio;
  }

  return {
    x: (naturalWidth - width) / 2,
    y: (naturalHeight - height) / 2,
    width,
    height,
  };
};

/**
 * Crops the provided image source using natural pixel CropRect (locked to 16:9),
 * scales up to 1920x1080, and exports a high-quality WebP + fast gallery thumbnail.
 */
export const cropAndOptimizeImageToWebP = (
  sourceUrl: string,
  cropRect: CropRect,
  options: {
    name?: string;
    originalName?: string;
    originalSizeBytes?: number;
    maxWidth?: number;
    quality?: number;
  } = {}
): Promise<OptimizedImageResult> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!sourceUrl.startsWith('data:') && !sourceUrl.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        const sx = Math.max(0, Math.min(natW - 1, cropRect.x));
        const sy = Math.max(0, Math.min(natH - 1, cropRect.y));
        const sw = Math.max(1, Math.min(natW - sx, cropRect.width));
        const sh = Math.max(1, Math.min(natH - sy, cropRect.height));

        const maxW = options.maxWidth ?? 1920;
        const quality = options.quality ?? 0.85;
        const outW = Math.min(maxW, Math.max(640, Math.round(sw)));
        const outH = Math.max(1, Math.round((outW * 9) / 16));

        const format = supportsWebPExport() ? 'image/webp' : 'image/jpeg';

        const fullCanvas = document.createElement('canvas');
        fullCanvas.width = outW;
        fullCanvas.height = outH;
        const fullCtx = fullCanvas.getContext('2d');
        if (!fullCtx) throw new Error('Failed to get 2D canvas context');
        fullCtx.imageSmoothingEnabled = true;
        fullCtx.imageSmoothingQuality = 'high';
        fullCtx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        const fullDataUrl = fullCanvas.toDataURL(format, quality);

        const thumbW = 360;
        const thumbH = Math.round((thumbW * 9) / 16);
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = thumbW;
        thumbCanvas.height = thumbH;
        const thumbCtx = thumbCanvas.getContext('2d');
        if (!thumbCtx) throw new Error('Failed to get 2D thumbnail canvas context');
        thumbCtx.imageSmoothingEnabled = true;
        thumbCtx.imageSmoothingQuality = 'high';
        thumbCtx.drawImage(img, sx, sy, sw, sh, 0, 0, thumbW, thumbH);
        const thumbDataUrl = thumbCanvas.toDataURL(format, 0.72);

        const optimizedSizeBytes = estimateDataUrlBytes(fullDataUrl);
        const originalSizeBytes = options.originalSizeBytes || optimizedSizeBytes;
        const rawName = (options.name || '스마트 크롭 사진').replace(/\.[^/.]+$/, '').trim() || '스마트 크롭 사진';

        resolve({
          id: `usr-img-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
          name: rawName,
          originalName: options.originalName || `${rawName}.webp`,
          dataUrl: fullDataUrl,
          thumbUrl: thumbDataUrl,
          width: outW,
          height: outH,
          format,
          originalSizeBytes,
          optimizedSizeBytes,
          compressionRatio:
            originalSizeBytes > 0
              ? Math.round((optimizedSizeBytes / originalSizeBytes) * 100) / 100
              : 1,
          createdAt: Date.now(),
        });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('이미지 16:9 크롭 처리 중 오류가 발생했습니다.'));
      }
    };

    img.onerror = () => reject(new Error('크롭할 이미지를 불러올 수 없습니다.'));
    img.src = sourceUrl;
  });
};

