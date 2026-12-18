import React, { useState, useRef, useLayoutEffect, useCallback } from 'react';
import { SlideObjectTransform } from '../types';
import { ResizeHandleDirection } from './CanvasObjectsLayer';
import {
  clientRectToSlideBox,
  collectSlideSnapTargets,
  getSlideCanvasScale,
  SnapGuidesState,
  solveBoxMoveSnap,
  solveResizeEdgeSnap,
} from '../utils/snapGuideUtils';

interface FreeTransformObjectWrapperProps {
  objectKey: string;
  transform?: SlideObjectTransform;
  selected: boolean;
  editable: boolean;
  dragMode?: 'body' | 'handle';
  minWidth?: number;
  minHeight?: number;
  className?: string;
  style?: React.CSSProperties;
  onSelect?: (anchorEl: HTMLElement | null) => void;
  onCommitTransform?: (key: string, nextTransform: SlideObjectTransform) => void;
  onAnchorUpdated?: (anchorEl: HTMLElement | null) => void;
  onInteractionEnd?: () => void;
  onSnapGuidesChange?: (guides: SnapGuidesState | null) => void;
  children: (ctx: {
    hasCustomSize: boolean;
    liveTransform: SlideObjectTransform | undefined;
    startHandleDrag: (e: React.PointerEvent<HTMLElement>) => void;
  }) => React.ReactNode;
}

const HANDLES: Array<{
  dir: ResizeHandleDirection;
  style: React.CSSProperties;
  cursor: string;
}> = [
  { dir: 'nw', style: { top: -5, left: -5 }, cursor: 'nwse-resize' },
  { dir: 'n', style: { top: -5, left: '50%', transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
  { dir: 'ne', style: { top: -5, right: -5 }, cursor: 'nesw-resize' },
  { dir: 'e', style: { top: '50%', right: -5, transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
  { dir: 'se', style: { bottom: -5, right: -5 }, cursor: 'nwse-resize' },
  { dir: 's', style: { bottom: -5, left: '50%', transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
  { dir: 'sw', style: { bottom: -5, left: -5 }, cursor: 'nesw-resize' },
  { dir: 'w', style: { top: '50%', left: -5, transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
];

export const FreeTransformObjectWrapper: React.FC<FreeTransformObjectWrapperProps> = ({
  objectKey,
  transform,
  selected,
  editable,
  dragMode = 'body',
  minWidth = 120,
  minHeight = 80,
  className = '',
  style,
  onSelect,
  onCommitTransform,
  onAnchorUpdated,
  onInteractionEnd,
  onSnapGuidesChange,
  children,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [livePreview, setLivePreview] = useState<SlideObjectTransform | null>(null);
  const effectiveTransform = livePreview ?? transform;

  useLayoutEffect(() => {
    if (!editable || !selected) return;
    onAnchorUpdated?.(wrapperRef.current);
  }, [editable, selected, livePreview, transform, onAnchorUpdated]);

  const beginMoveDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, forceDrag: boolean) => {
      if (!editable || !onCommitTransform) return;
      if (e.button !== 0) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        !forceDrag &&
        targetEl?.closest('input, textarea, select, [data-inline-slide-editor], a')
      ) {
        return;
      }

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const baseDx = transform?.dx ?? 0;
      const baseDy = transform?.dy ?? 0;
      const { slideEl, slideRect, scaleX, scaleY } = getSlideCanvasScale(wrapperRef.current);
      const elRect = wrapperRef.current?.getBoundingClientRect();
      const baseBox =
        elRect && slideRect
          ? clientRectToSlideBox(elRect, slideRect, scaleX, scaleY)
          : null;
      const targets = collectSlideSnapTargets(slideEl, { transformKey: objectKey });

      let hasMoved = false;
      let latest: SlideObjectTransform = { ...transform };

      const onPointerMove = (moveEvt: PointerEvent) => {
        if (!hasMoved && Math.hypot(moveEvt.clientX - startClientX, moveEvt.clientY - startClientY) < 4) {
          return;
        }
        hasMoved = true;
        window.getSelection()?.removeAllRanges();
        if (!selected) {
          onSelect?.(wrapperRef.current);
        }

        const rawDeltaX = (moveEvt.clientX - startClientX) / scaleX;
        const rawDeltaY = (moveEvt.clientY - startClientY) / scaleY;
        let snapDx = 0;
        let snapDy = 0;

        if (baseBox && !moveEvt.altKey) {
          const snap = solveBoxMoveSnap(
            {
              x: baseBox.x + rawDeltaX,
              y: baseBox.y + rawDeltaY,
              width: baseBox.width,
              height: baseBox.height,
            },
            targets
          );
          snapDx = snap.dx;
          snapDy = snap.dy;
          onSnapGuidesChange?.(snap.guides);
        } else {
          onSnapGuidesChange?.(null);
        }

        latest = {
          ...transform,
          dx: Math.round(baseDx + rawDeltaX + snapDx),
          dy: Math.round(baseDy + rawDeltaY + snapDy),
        };
        setLivePreview(latest);
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        onSnapGuidesChange?.(null);
        setLivePreview(null);
        if (hasMoved) {
          onInteractionEnd?.();
          onCommitTransform(objectKey, latest);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [editable, onCommitTransform, transform, selected, onSelect, objectKey, onInteractionEnd, onSnapGuidesChange]
  );

  const beginResizeDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, dir: ResizeHandleDirection) => {
      if (!editable || !onCommitTransform) return;
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const el = wrapperRef.current;
      if (!el) return;
      const { slideEl, slideRect, scaleX, scaleY } = getSlideCanvasScale(el);
      const rect = el.getBoundingClientRect();
      const baseBox =
        slideRect ? clientRectToSlideBox(rect, slideRect, scaleX, scaleY) : null;
      const targets = collectSlideSnapTargets(slideEl, { transformKey: objectKey });

      const origW = transform?.width ?? Math.round(rect.width / scaleX);
      const origH = transform?.height ?? Math.round(rect.height / scaleY);
      const origDx = transform?.dx ?? 0;
      const origDy = transform?.dy ?? 0;
      const aspect = origH > 0 ? origW / origH : 16 / 9;

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      let hasChanged = false;
      let latest: SlideObjectTransform = {
        dx: origDx,
        dy: origDy,
        width: origW,
        height: origH,
      };

      const onPointerMove = (moveEvt: PointerEvent) => {
        if (!hasChanged && Math.hypot(moveEvt.clientX - startClientX, moveEvt.clientY - startClientY) < 2) {
          return;
        }
        hasChanged = true;

        const dX = (moveEvt.clientX - startClientX) / scaleX;
        const dY = (moveEvt.clientY - startClientY) / scaleY;

        let nextW = origW;
        let nextH = origH;
        let nextDx = origDx;
        let nextDy = origDy;

        if (dir.includes('e')) {
          nextW = Math.max(minWidth, origW + dX);
        } else if (dir.includes('w')) {
          const candidateW = Math.max(minWidth, origW - dX);
          nextDx = origDx + (origW - candidateW);
          nextW = candidateW;
        }

        if (dir.includes('s')) {
          nextH = Math.max(minHeight, origH + dY);
        } else if (dir.includes('n')) {
          const candidateH = Math.max(minHeight, origH - dY);
          nextDy = origDy + (origH - candidateH);
          nextH = candidateH;
        }

        if (moveEvt.shiftKey && dir.length === 2 && aspect > 0) {
          if (Math.abs(dX) >= Math.abs(dY)) {
            const lockedH = Math.max(minHeight, nextW / aspect);
            if (dir.includes('n')) {
              nextDy = origDy + (origH - lockedH);
            }
            nextH = lockedH;
          } else {
            const lockedW = Math.max(minWidth, nextH * aspect);
            if (dir.includes('w')) {
              nextDx = origDx + (origW - lockedW);
            }
            nextW = lockedW;
          }
          onSnapGuidesChange?.(null);
        } else if (baseBox && !moveEvt.altKey) {
          const candBox = {
            x: baseBox.x + (nextDx - origDx),
            y: baseBox.y + (nextDy - origDy),
            width: nextW,
            height: nextH,
          };
          const edgeSnap = solveResizeEdgeSnap(candBox, dir, targets);
          if (edgeSnap.snapLeftDelta !== 0 && nextW - edgeSnap.snapLeftDelta >= minWidth) {
            nextDx += edgeSnap.snapLeftDelta;
            nextW -= edgeSnap.snapLeftDelta;
          } else if (edgeSnap.snapRightDelta !== 0 && nextW + edgeSnap.snapRightDelta >= minWidth) {
            nextW += edgeSnap.snapRightDelta;
          }
          if (edgeSnap.snapTopDelta !== 0 && nextH - edgeSnap.snapTopDelta >= minHeight) {
            nextDy += edgeSnap.snapTopDelta;
            nextH -= edgeSnap.snapTopDelta;
          } else if (edgeSnap.snapBottomDelta !== 0 && nextH + edgeSnap.snapBottomDelta >= minHeight) {
            nextH += edgeSnap.snapBottomDelta;
          }
          onSnapGuidesChange?.(edgeSnap.guides);
        } else {
          onSnapGuidesChange?.(null);
        }

        latest = {
          dx: Math.round(nextDx),
          dy: Math.round(nextDy),
          width: Math.round(nextW),
          height: Math.round(nextH),
        };
        setLivePreview(latest);
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        onSnapGuidesChange?.(null);
        onInteractionEnd?.();
        setLivePreview(null);
        if (hasChanged) {
          onCommitTransform(objectKey, latest);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [editable, onCommitTransform, transform, minWidth, minHeight, objectKey, onInteractionEnd, onSnapGuidesChange]
  );

  const hasCustomSize = Boolean(effectiveTransform?.width || effectiveTransform?.height);
  const dx = effectiveTransform?.dx ?? 0;
  const dy = effectiveTransform?.dy ?? 0;

  return (
    <div
      ref={wrapperRef}
      data-transform-key={objectKey}
      onPointerDown={
        dragMode === 'body' ? (e) => beginMoveDrag(e, false) : undefined
      }
      style={{
        ...style,
        ...(dx || dy ? { transform: `translate3d(${dx}px, ${dy}px, 0)` } : {}),
        ...(effectiveTransform?.width ? { width: `${effectiveTransform.width}px`, maxWidth: 'none' } : {}),
        ...(effectiveTransform?.height ? { height: `${effectiveTransform.height}px`, maxHeight: 'none' } : {}),
        ...(selected || dx || dy ? { position: 'relative', zIndex: selected ? 28 : 22 } : {}),
      }}
      className={`relative ${className}`}
    >
      {children({
        hasCustomSize,
        liveTransform: effectiveTransform,
        startHandleDrag: (e) => beginMoveDrag(e, true),
      })}

      {editable && selected && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none border-2 border-[var(--studio-accent)] rounded-[3px] z-30"
        >
          {HANDLES.map((h) => (
            <div
              key={h.dir}
              onPointerDown={(e) => beginResizeDrag(e, h.dir)}
              onClick={(e) => e.stopPropagation()}
              style={{ ...h.style, cursor: h.cursor }}
              className="absolute w-2.5 h-2.5 bg-white border-[1.5px] border-[var(--studio-accent)] rounded-[1px] pointer-events-auto shadow-xs hover:scale-125 transition-transform"
            />
          ))}
        </div>
      )}
    </div>
  );
};
