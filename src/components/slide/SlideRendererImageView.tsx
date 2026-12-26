import React, { useState, useContext, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { SlideImage, SlideTheme } from '../../types';
import { FreeTransformObjectWrapper } from '../FreeTransformObjectWrapper';
import { SlideObjectInteractionContext } from './slideRendererContexts';
export interface SlideImageViewProps {
  image: SlideImage;
  currentTheme: SlideTheme;
  className?: string;
  imageClassName?: string;
  showCaption?: boolean;
  maxHeight?: string;
}

export const SlideImageView = React.memo(function SlideImageView({
  image,
  currentTheme,
  className = '',
  imageClassName = '',
  showCaption = true,
  maxHeight = 'max-h-[500px]'
}: SlideImageViewProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
  }, [image.url]);
  const {
    editable,
    selectedObject,
    onSelectObject,
    objectLayouts,
    onUpdateObjectLayout,
    onAnchorUpdated,
    onInteractionEnd,
    onSnapGuidesChange,
  } = useContext(SlideObjectInteractionContext);

  const imageTransformKey = `image:${image.url}`;
  const imageTransform = objectLayouts?.[imageTransformKey];

  const isSelected = Boolean(
    editable &&
      selectedObject?.kind === 'image' &&
      selectedObject.image?.url === image.url &&
      (selectedObject.image?.alt || '') === (image.alt || '')
  );

  const handleSelectImage = (e: React.MouseEvent<HTMLElement>) => {
    if (!editable) return;
    e.stopPropagation();
    window.getSelection()?.removeAllRanges();
    const anchor =
      (e.currentTarget.closest(`[data-transform-key="${imageTransformKey}"]`) as HTMLElement | null) ||
      e.currentTarget;
    onSelectObject(
      {
        kind: 'image',
        label: image.alt || '이미지',
        image: { url: image.url, alt: image.alt || '' },
        transformKey: imageTransformKey,
      },
      anchor
    );
  };

  return (
    <FreeTransformObjectWrapper
      objectKey={imageTransformKey}
      transform={imageTransform}
      selected={isSelected}
      editable={editable}
      dragMode="body"
      minWidth={140}
      minHeight={100}
      className={`w-full h-full ${className}`}
      onSelect={(anchorEl) =>
        onSelectObject(
          {
            kind: 'image',
            label: image.alt || '이미지',
            image: { url: image.url, alt: image.alt || '' },
            transformKey: imageTransformKey,
          },
          anchorEl
        )
      }
      onCommitTransform={(key, nextTransform) => onUpdateObjectLayout?.(key, nextTransform)}
      onAnchorUpdated={onAnchorUpdated}
      onInteractionEnd={onInteractionEnd}
      onSnapGuidesChange={onSnapGuidesChange}
    >
      {({ hasCustomSize }) =>
        hasError ? (
          <div
            data-slide-object="image"
            onClick={handleSelectImage}
            className={`w-full h-full ${hasCustomSize ? 'max-h-none' : maxHeight} min-h-[160px] rounded-[3px] border border-current/15 bg-current/[0.025] flex flex-col items-center justify-center p-8 text-center transition-all ${
              editable ? 'cursor-move hover:ring-1 hover:ring-[var(--studio-accent)]/50' : ''
            }`}
          >
            <ImageIcon className={`w-7 h-7 mb-3 opacity-35 ${currentTheme.accent}`} strokeWidth={1.3} />
            <p className="text-base font-semibold tracking-[-0.01em] opacity-85 font-sans mb-1 leading-relaxed">
              {image.alt || '전시 아카이브 도판'}
            </p>
            <p className="text-xs opacity-45 tracking-[0.06em] font-sans">도판 이미지를 준비 중입니다</p>
          </div>
        ) : (
          <figure
            data-slide-object="image"
            onClick={handleSelectImage}
            title={editable ? '드래그하여 이동 · 모서리 핸들로 크기 조절' : undefined}
            className={`flex flex-col items-center justify-center w-full h-full relative group rounded-[3px] transition-shadow ${
              editable ? 'cursor-move' : ''
            }`}
          >
            <div
              className={`w-full ${hasCustomSize ? 'flex-1 min-h-0 max-h-none' : `h-full ${maxHeight}`} rounded-[3px] overflow-hidden flex items-center justify-center relative shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)] transition-all ${
                isSelected
                  ? 'border border-transparent'
                  : editable
                  ? 'border border-current/12 group-hover:ring-1 group-hover:ring-[var(--studio-accent)]/55'
                  : 'border border-current/12'
              }`}
            >
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-current/[0.03]">
                  <ImageIcon className="w-7 h-7 opacity-20" strokeWidth={1.3} />
                </div>
              )}
              <img
                src={image.url}
                alt={image.alt || 'Slide visual'}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                draggable={false}
                onLoad={() => setIsLoading(false)}
                onError={() => {
                  setIsLoading(false);
                  setHasError(true);
                }}
                className={`w-full h-full object-cover ${editable ? '' : 'transition-transform duration-700 ease-out group-hover:scale-[1.015]'} ${imageClassName} ${isLoading ? 'opacity-0' : 'opacity-100'}`}
              />
            </div>
            {showCaption && image.alt && (
              <figcaption className="mt-2.5 text-[13px] tracking-[0.02em] opacity-65 font-sans font-medium text-center leading-relaxed truncate max-w-full shrink-0">
                {image.alt}
              </figcaption>
            )}
          </figure>
        )
      }
    </FreeTransformObjectWrapper>
  );
});
