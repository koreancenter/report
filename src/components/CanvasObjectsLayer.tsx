import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { SlideCanvasElement, SlideTheme } from '../types';
import { SelectedSlideObject } from '../utils/slideUtils';
import {
  isConnectorElementKind,
  getElementKindLabel,
  resolveCanvasElementColors,
  buildConnectorGeometry,
} from '../utils/canvasObjectUtils';
import {
  collectSlideSnapTargets,
  getSlideCanvasScale,
  SnapGuidesState,
  solveBoxMoveSnap,
  solvePointSnap,
  solveResizeEdgeSnap,
} from '../utils/snapGuideUtils';

export type ResizeHandleDirection = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface CanvasObjectsLayerProps {
  elements: SlideCanvasElement[];
  currentTheme: SlideTheme;
  bodyFontFamily: string;
  headingFontFamily: string;
  editable: boolean;
  selectedElementId: string | null;
  selectedElementIds?: string[];
  editingElementId: string | null;
  onRequestEditElement: (id: string | null) => void;
  onSelectObject: (obj: SelectedSlideObject, anchorEl: HTMLElement | null) => void;
  onToggleSelectElement?: (el: SlideCanvasElement, anchorEl: HTMLElement | null) => void;
  onUpdateElement: (elementId: string, patch: Partial<SlideCanvasElement>) => void;
  onBatchUpdateElements?: (patchesById: Record<string, Partial<SlideCanvasElement>>) => void;
  onAnchorMoved?: (elementId: string, anchorEl: HTMLElement | null) => void;
  onInteractionEnd?: () => void;
  onSnapGuidesChange?: (guides: SnapGuidesState | null) => void;
}

function clampCanvasX(x: number): number {
  return Math.max(-200, Math.min(2120, Math.round(x)));
}

function clampCanvasY(y: number): number {
  return Math.max(-200, Math.min(1280, Math.round(y)));
}

const RESIZE_HANDLES: Array<{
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

export const CanvasObjectsLayer: React.FC<CanvasObjectsLayerProps> = ({
  elements,
  currentTheme,
  bodyFontFamily,
  headingFontFamily,
  editable,
  selectedElementId,
  selectedElementIds = [],
  editingElementId,
  onRequestEditElement,
  onSelectObject,
  onToggleSelectElement,
  onUpdateElement,
  onBatchUpdateElements,
  onAnchorMoved,
  onInteractionEnd,
  onSnapGuidesChange,
}) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const elementRefs = useRef<Record<string, HTMLElement | null>>({});
  const [liveOverrides, setLiveOverrides] = useState<Record<string, Partial<SlideCanvasElement>>>({});
  const [textDraft, setTextDraft] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeInteractionRef = useRef(false);

  const themePalette = {
    accentHex: currentTheme.accentHex || currentTheme.previewColors?.accent || '#B81D24',
    textHex: currentTheme.previewColors?.text || '#111111',
    bgHex: currentTheme.previewColors?.bg || '#FFFFFF',
  };

  useLayoutEffect(() => {
    if (!editable || !selectedElementId) return;
    onAnchorMoved?.(selectedElementId, elementRefs.current[selectedElementId] || null);
  }, [editable, selectedElementId, liveOverrides, elements, onAnchorMoved]);

  useEffect(() => {
    if (!editingElementId) return;
    const el = elements.find((item) => item.id === editingElementId);
    setTextDraft(el?.text ?? '');
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (ta) {
        ta.focus({ preventScroll: true });
        ta.select();
      }
    });
  }, [editingElementId, elements]);

  const commitElementText = useCallback(
    (elementId: string, nextText: string) => {
      onUpdateElement(elementId, { text: nextText });
      onRequestEditElement(null);
    },
    [onUpdateElement, onRequestEditElement]
  );

  const selectElement = useCallback(
    (el: SlideCanvasElement) => {
      const anchor = elementRefs.current[el.id] || null;
      onSelectObject(
        {
          kind: 'element',
          label: getElementKindLabel(el.kind),
          elementId: el.id,
          element: el,
        },
        anchor
      );
    },
    [onSelectObject]
  );

  const startBoxMove = useCallback(
    (e: React.PointerEvent<HTMLElement>, el: SlideCanvasElement) => {
      if (!editable || editingElementId === el.id) return;
      if (e.button !== 0) return;
      e.stopPropagation();
      window.getSelection()?.removeAllRanges();

      if (e.shiftKey && onToggleSelectElement) {
        onToggleSelectElement(el, elementRefs.current[el.id] || null);
        return;
      }

      const isAlreadyInMulti = selectedElementIds.length > 1 && selectedElementIds.includes(el.id);
      if (!isAlreadyInMulti) {
        selectElement(el);
      }

      const groupIds = isAlreadyInMulti ? selectedElementIds : [el.id];
      const groupElements = elements.filter((item) => groupIds.includes(item.id));
      const initialPositions = new Map<string, SlideCanvasElement>();
      for (const item of groupElements) {
        initialPositions.set(item.id, item);
      }

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const { slideEl, scaleX, scaleY } = getSlideCanvasScale(layerRef.current);
      const targets = !isAlreadyInMulti ? collectSlideSnapTargets(slideEl, { elementId: el.id }) : null;
      let hasMoved = false;
      let latestPatches: Record<string, Partial<SlideCanvasElement>> = {};

      activeInteractionRef.current = true;

      const onPointerMove = (moveEvt: PointerEvent) => {
        const rawDx = (moveEvt.clientX - startClientX) / scaleX;
        const rawDy = (moveEvt.clientY - startClientY) / scaleY;
        if (!hasMoved && Math.hypot(moveEvt.clientX - startClientX, moveEvt.clientY - startClientY) < 3) {
          return;
        }
        hasMoved = true;

        let dx = rawDx;
        let dy = rawDy;

        if (targets && !moveEvt.altKey) {
          const proposedX = clampCanvasX(el.x + rawDx);
          const proposedY = clampCanvasY(el.y + rawDy);
          const snap = solveBoxMoveSnap(
            { x: proposedX, y: proposedY, width: el.width, height: el.height },
            targets
          );
          dx = proposedX + snap.dx - el.x;
          dy = proposedY + snap.dy - el.y;
          onSnapGuidesChange?.(snap.guides);
        } else {
          onSnapGuidesChange?.(null);
        }

        const nextPatches: Record<string, Partial<SlideCanvasElement>> = {};
        for (const item of groupElements) {
          const orig = initialPositions.get(item.id) || item;
          if (isConnectorElementKind(orig.kind)) {
            const x2Orig = orig.x2 ?? orig.x + orig.width;
            const y2Orig = orig.y2 ?? orig.y + orig.height;
            nextPatches[item.id] = {
              x: clampCanvasX(orig.x + dx),
              y: clampCanvasY(orig.y + dy),
              x2: clampCanvasX(x2Orig + dx),
              y2: clampCanvasY(y2Orig + dy),
            };
          } else {
            nextPatches[item.id] = {
              x: clampCanvasX(orig.x + dx),
              y: clampCanvasY(orig.y + dy),
            };
          }
        }

        latestPatches = nextPatches;
        setLiveOverrides((prev) => ({ ...prev, ...nextPatches }));
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        activeInteractionRef.current = false;
        onSnapGuidesChange?.(null);
        setLiveOverrides((prev) => {
          const next = { ...prev };
          for (const id of groupIds) delete next[id];
          return next;
        });
        if (hasMoved) {
          onInteractionEnd?.();
          if (isAlreadyInMulti && onBatchUpdateElements) {
            onBatchUpdateElements(latestPatches);
          } else if (latestPatches[el.id]) {
            onUpdateElement(el.id, latestPatches[el.id]);
          }
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [
      editable,
      editingElementId,
      selectedElementIds,
      elements,
      onToggleSelectElement,
      selectElement,
      onUpdateElement,
      onBatchUpdateElements,
      onInteractionEnd,
      onSnapGuidesChange,
    ]
  );

  const startBoxResize = useCallback(
    (e: React.PointerEvent<HTMLElement>, el: SlideCanvasElement, dir: ResizeHandleDirection) => {
      if (!editable) return;
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const { slideEl, scaleX, scaleY } = getSlideCanvasScale(layerRef.current);
      const targets = !(el.rotation || 0)
        ? collectSlideSnapTargets(slideEl, { elementId: el.id })
        : null;
      const minH = el.kind === 'divider' ? 12 : 24;
      const minW = 24;
      const aspectRatio = el.height > 0 ? el.width / el.height : 1;
      const angleRad = ((el.rotation || 0) * Math.PI) / 180;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);
      let hasChanged = false;
      let latestPatch: Partial<SlideCanvasElement> = {
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
      };

      const onPointerMove = (moveEvt: PointerEvent) => {
        const dxWorld = (moveEvt.clientX - startClientX) / scaleX;
        const dyWorld = (moveEvt.clientY - startClientY) / scaleY;
        if (!hasChanged && Math.hypot(moveEvt.clientX - startClientX, moveEvt.clientY - startClientY) < 2) {
          return;
        }
        hasChanged = true;

        const localDx = dxWorld * cos + dyWorld * sin;
        const localDy = -dxWorld * sin + dyWorld * cos;

        let newW = el.width;
        let newH = el.height;
        let dCenterLocalX = 0;
        let dCenterLocalY = 0;

        if (dir.includes('e')) {
          newW = Math.max(minW, el.width + localDx);
          dCenterLocalX = (newW - el.width) / 2;
        } else if (dir.includes('w')) {
          newW = Math.max(minW, el.width - localDx);
          dCenterLocalX = -(newW - el.width) / 2;
        }

        if (dir.includes('s')) {
          newH = Math.max(minH, el.height + localDy);
          dCenterLocalY = (newH - el.height) / 2;
        } else if (dir.includes('n')) {
          newH = Math.max(minH, el.height - localDy);
          dCenterLocalY = -(newH - el.height) / 2;
        }

        if (moveEvt.shiftKey && dir.length === 2 && aspectRatio > 0) {
          if (Math.abs(localDx) >= Math.abs(localDy)) {
            const targetH = Math.max(minH, newW / aspectRatio);
            dCenterLocalY = (dir.includes('s') ? 1 : -1) * ((targetH - el.height) / 2);
            newH = targetH;
          } else {
            const targetW = Math.max(minW, newH * aspectRatio);
            dCenterLocalX = (dir.includes('e') ? 1 : -1) * ((targetW - el.width) / 2);
            newW = targetW;
          }
        }

        const origCenterX = el.x + el.width / 2;
        const origCenterY = el.y + el.height / 2;
        const newCenterX = origCenterX + dCenterLocalX * cos - dCenterLocalY * sin;
        const newCenterY = origCenterY + dCenterLocalX * sin + dCenterLocalY * cos;

        let nextX = Math.round(newCenterX - newW / 2);
        let nextY = Math.round(newCenterY - newH / 2);
        let finalW = Math.round(newW);
        let finalH = Math.round(newH);

        if (targets && !moveEvt.altKey && !moveEvt.shiftKey) {
          const edgeSnap = solveResizeEdgeSnap(
            { x: nextX, y: nextY, width: finalW, height: finalH },
            dir,
            targets
          );
          if (edgeSnap.snapLeftDelta !== 0 && finalW - edgeSnap.snapLeftDelta >= minW) {
            nextX = Math.round(nextX + edgeSnap.snapLeftDelta);
            finalW = Math.round(finalW - edgeSnap.snapLeftDelta);
          } else if (edgeSnap.snapRightDelta !== 0 && finalW + edgeSnap.snapRightDelta >= minW) {
            finalW = Math.round(finalW + edgeSnap.snapRightDelta);
          }
          if (edgeSnap.snapTopDelta !== 0 && finalH - edgeSnap.snapTopDelta >= minH) {
            nextY = Math.round(nextY + edgeSnap.snapTopDelta);
            finalH = Math.round(finalH - edgeSnap.snapTopDelta);
          } else if (edgeSnap.snapBottomDelta !== 0 && finalH + edgeSnap.snapBottomDelta >= minH) {
            finalH = Math.round(finalH + edgeSnap.snapBottomDelta);
          }
          onSnapGuidesChange?.(edgeSnap.guides);
        } else {
          onSnapGuidesChange?.(null);
        }

        latestPatch = {
          x: nextX,
          y: nextY,
          width: finalW,
          height: finalH,
        };
        setLiveOverrides((prev) => ({ ...prev, [el.id]: latestPatch }));
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        onSnapGuidesChange?.(null);
        onInteractionEnd?.();
        setLiveOverrides((prev) => {
          const next = { ...prev };
          delete next[el.id];
          return next;
        });
        if (hasChanged) {
          onUpdateElement(el.id, latestPatch);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [editable, onUpdateElement, onInteractionEnd, onSnapGuidesChange]
  );

  const startBoxRotate = useCallback(
    (e: React.PointerEvent<HTMLElement>, el: SlideCanvasElement) => {
      if (!editable) return;
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const slideEl = layerRef.current?.closest('[data-slide-renderer]') as HTMLElement | null;
      const slideRect = slideEl?.getBoundingClientRect();
      if (!slideRect) return;
      const scaleX = slideRect.width / 1920;
      const scaleY = slideRect.height / 1080;

      const centerClientX = slideRect.left + (el.x + el.width / 2) * scaleX;
      const centerClientY = slideRect.top + (el.y + el.height / 2) * scaleY;
      let latestRot = el.rotation || 0;

      const onPointerMove = (moveEvt: PointerEvent) => {
        const angle =
          (Math.atan2(moveEvt.clientY - centerClientY, moveEvt.clientX - centerClientX) * 180) /
            Math.PI +
          90;
        let normalized = ((angle % 360) + 360) % 360;
        if (normalized > 180) normalized -= 360;
        if (moveEvt.shiftKey) {
          normalized = Math.round(normalized / 15) * 15;
        } else {
          normalized = Math.round(normalized);
        }
        latestRot = normalized;
        setLiveOverrides((prev) => ({ ...prev, [el.id]: { rotation: latestRot } }));
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        onInteractionEnd?.();
        setLiveOverrides((prev) => {
          const next = { ...prev };
          delete next[el.id];
          return next;
        });
        onUpdateElement(el.id, { rotation: latestRot });
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [editable, onUpdateElement, onInteractionEnd]
  );

  const startConnectorMove = useCallback(
    (e: React.PointerEvent<SVGElement>, el: SlideCanvasElement) => {
      if (!editable) return;
      if (e.button !== 0) return;
      e.stopPropagation();
      window.getSelection()?.removeAllRanges();
      if (e.shiftKey && onToggleSelectElement) {
        onToggleSelectElement(el, elementRefs.current[el.id] || null);
        return;
      }
      selectElement(el);

      const x1Orig = el.x;
      const y1Orig = el.y;
      const x2Orig = el.x2 ?? el.x + el.width;
      const y2Orig = el.y2 ?? el.y + el.height;

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const { slideEl, scaleX, scaleY } = getSlideCanvasScale(layerRef.current);
      const targets = collectSlideSnapTargets(slideEl, { elementId: el.id });
      let hasMoved = false;
      let latestPatch: Partial<SlideCanvasElement> = {};

      const onPointerMove = (moveEvt: PointerEvent) => {
        if (!hasMoved && Math.hypot(moveEvt.clientX - startClientX, moveEvt.clientY - startClientY) < 3) {
          return;
        }
        hasMoved = true;

        const dx = (moveEvt.clientX - startClientX) / scaleX;
        const dy = (moveEvt.clientY - startClientY) / scaleY;
        let nextX1 = clampCanvasX(x1Orig + dx);
        let nextY1 = clampCanvasY(y1Orig + dy);
        let nextX2 = clampCanvasX(x2Orig + dx);
        let nextY2 = clampCanvasY(y2Orig + dy);

        if (!moveEvt.altKey) {
          const midX = (nextX1 + nextX2) / 2;
          const midY = (nextY1 + nextY2) / 2;
          const snap = solvePointSnap(midX, midY, targets);
          const sdx = snap.guides.vertical ? snap.x - midX : 0;
          const sdy = snap.guides.horizontal ? snap.y - midY : 0;
          nextX1 = Math.round(nextX1 + sdx);
          nextY1 = Math.round(nextY1 + sdy);
          nextX2 = Math.round(nextX2 + sdx);
          nextY2 = Math.round(nextY2 + sdy);
          onSnapGuidesChange?.(snap.guides);
        } else {
          onSnapGuidesChange?.(null);
        }

        latestPatch = {
          x: nextX1,
          y: nextY1,
          x2: nextX2,
          y2: nextY2,
          width: Math.abs(nextX2 - nextX1),
          height: Math.abs(nextY2 - nextY1),
        };
        setLiveOverrides((prev) => ({ ...prev, [el.id]: latestPatch }));
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        onSnapGuidesChange?.(null);
        setLiveOverrides((prev) => {
          const next = { ...prev };
          delete next[el.id];
          return next;
        });
        if (hasMoved) {
          onInteractionEnd?.();
          onUpdateElement(el.id, latestPatch);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [editable, selectElement, onToggleSelectElement, onUpdateElement, onInteractionEnd, onSnapGuidesChange]
  );

  const startConnectorEndpoint = useCallback(
    (e: React.PointerEvent<HTMLElement>, el: SlideCanvasElement, end: 'start' | 'end') => {
      if (!editable) return;
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const startX1 = el.x;
      const startY1 = el.y;
      const startX2 = el.x2 ?? el.x + el.width;
      const startY2 = el.y2 ?? el.y + el.height;

      const fixedX = end === 'start' ? startX2 : startX1;
      const fixedY = end === 'start' ? startY2 : startY1;
      const movingOrigX = end === 'start' ? startX1 : startX2;
      const movingOrigY = end === 'start' ? startY1 : startY2;

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const { slideEl, scaleX, scaleY } = getSlideCanvasScale(layerRef.current);
      const targets = collectSlideSnapTargets(slideEl, { elementId: el.id });
      let hasMoved = false;
      let latestPatch: Partial<SlideCanvasElement> = {};

      const onPointerMove = (moveEvt: PointerEvent) => {
        if (!hasMoved && Math.hypot(moveEvt.clientX - startClientX, moveEvt.clientY - startClientY) < 2) {
          return;
        }
        hasMoved = true;

        let targetX = clampCanvasX(movingOrigX + (moveEvt.clientX - startClientX) / scaleX);
        let targetY = clampCanvasY(movingOrigY + (moveEvt.clientY - startClientY) / scaleY);

        if (moveEvt.shiftKey) {
          const dx = targetX - fixedX;
          const dy = targetY - fixedY;
          const len = Math.hypot(dx, dy);
          if (len > 4) {
            const angle = Math.atan2(dy, dx);
            const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
            targetX = clampCanvasX(fixedX + Math.cos(snappedAngle) * len);
            targetY = clampCanvasY(fixedY + Math.sin(snappedAngle) * len);
          }
          onSnapGuidesChange?.(null);
        } else if (!moveEvt.altKey) {
          const snap = solvePointSnap(targetX, targetY, targets);
          targetX = Math.round(snap.x);
          targetY = Math.round(snap.y);
          onSnapGuidesChange?.(snap.guides);
        } else {
          onSnapGuidesChange?.(null);
        }

        const nextX1 = end === 'start' ? targetX : fixedX;
        const nextY1 = end === 'start' ? targetY : fixedY;
        const nextX2 = end === 'end' ? targetX : fixedX;
        const nextY2 = end === 'end' ? targetY : fixedY;

        latestPatch = {
          x: nextX1,
          y: nextY1,
          x2: nextX2,
          y2: nextY2,
          width: Math.abs(nextX2 - nextX1),
          height: Math.abs(nextY2 - nextY1),
        };
        setLiveOverrides((prev) => ({ ...prev, [el.id]: latestPatch }));
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        onInteractionEnd?.();
        onSnapGuidesChange?.(null);
        setLiveOverrides((prev) => {
          const next = { ...prev };
          delete next[el.id];
          return next;
        });
        if (hasMoved) {
          onUpdateElement(el.id, latestPatch);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },
    [editable, onUpdateElement, onInteractionEnd, onSnapGuidesChange]
  );

  if (elements.length === 0) return null;

  return (
    <div
      ref={layerRef}
      data-canvas-objects-layer="true"
      className="absolute inset-0 pointer-events-none z-30 overflow-visible"
    >

      {elements.map((rawEl) => {
        const el: SlideCanvasElement = liveOverrides[rawEl.id]
          ? { ...rawEl, ...liveOverrides[rawEl.id] }
          : rawEl;
        const isPrimarySelected = editable && selectedElementId === el.id;
        const isMultiSelected = editable && selectedElementIds.includes(el.id);
        const isSelected = isPrimarySelected || isMultiSelected;
        const isEditingText = editable && editingElementId === el.id;
        const colors = resolveCanvasElementColors(el.color, el.fillStyle, themePalette);

        if (isConnectorElementKind(el.kind)) {
          const geom = buildConnectorGeometry(el);
          const strokeW = Math.max(1.5, el.strokeWidth ?? 3);
          const minX = Math.min(geom.x1, geom.x2);
          const minY = Math.min(geom.y1, geom.y2);
          const rawW = Math.abs(geom.x2 - geom.x1);
          const rawH = Math.abs(geom.y2 - geom.y1);
          const boxW = Math.max(20, rawW);
          const boxH = Math.max(20, rawH);
          const anchorLeft = minX - (boxW - rawW) / 2;
          const anchorTop = minY - (boxH - rawH) / 2;

          return (
            <React.Fragment key={el.id}>
              {/* Bounding Anchor Ref for Floating Context Toolbar */}
              <div
                ref={(node) => {
                  elementRefs.current[el.id] = node;
                }}
                data-slide-object="element"
                data-element-id={el.id}
                data-connector-bounds={`${geom.x1},${geom.y1},${geom.x2},${geom.y2}`}
                aria-hidden="true"
                className="absolute pointer-events-none"
                style={{
                  left: `${anchorLeft}px`,
                  top: `${anchorTop}px`,
                  width: `${boxW}px`,
                  height: `${boxH}px`,
                }}
              />
              <svg
                viewBox="0 0 1920 1080"
                className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
              >
                {isSelected && (
                  <path
                    d={geom.pathD}
                    fill="none"
                    stroke="var(--studio-accent)"
                    strokeOpacity={0.28}
                    strokeWidth={strokeW + 8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <path
                  d={geom.pathD}
                  fill="none"
                  stroke={colors.stroke}
                  strokeWidth={strokeW}
                  strokeDasharray={el.dashed ? `${strokeW * 3} ${strokeW * 2.2}` : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {geom.startHeadPoints && (
                  <polygon points={geom.startHeadPoints} fill={colors.stroke} />
                )}
                {geom.endHeadPoints && (
                  <polygon points={geom.endHeadPoints} fill={colors.stroke} />
                )}
                {editable && (
                  <path
                    d={geom.pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={26}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pointerEvents="stroke"
                    className="cursor-move"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    onPointerDown={(e) => startConnectorMove(e, el)}
                  />
                )}
              </svg>

              {isPrimarySelected && selectedElementIds.length <= 1 && (
                <>
                  <button
                    type="button"
                    aria-label="시작점 이동"
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => startConnectorEndpoint(e, el, 'start')}
                    style={{ left: `${geom.x1 - 7}px`, top: `${geom.y1 - 7}px` }}
                    className="absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-[var(--studio-accent)] shadow-sm pointer-events-auto cursor-crosshair z-50 hover:scale-125 transition-transform"
                  />
                  <button
                    type="button"
                    aria-label="끝점 이동"
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => startConnectorEndpoint(e, el, 'end')}
                    style={{ left: `${geom.x2 - 7}px`, top: `${geom.y2 - 7}px` }}
                    className="absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-[var(--studio-accent)] shadow-sm pointer-events-auto cursor-crosshair z-50 hover:scale-125 transition-transform"
                  />
                </>
              )}
            </React.Fragment>
          );
        }

        const strokeW = Math.max(1.5, el.strokeWidth ?? 2);
        const radius =
          el.kind === 'circle'
            ? '9999px'
            : el.kind === 'rounded-rect'
            ? '18px'
            : el.kind === 'badge'
            ? '4px'
            : el.kind === 'callout'
            ? '4px'
            : '3px';
        const showBoxChrome =
          el.kind === 'rect' ||
          el.kind === 'rounded-rect' ||
          el.kind === 'circle' ||
          el.kind === 'badge';

        return (
          <div
            key={el.id}
            ref={(node) => {
              elementRefs.current[el.id] = node;
            }}
            data-slide-object="element"
            data-element-id={el.id}
            onClick={(e) => {
              if (!editable) return;
              e.stopPropagation();
            }}
            onPointerDown={(e) => startBoxMove(e, el)}
            onDoubleClick={(e) => {
              if (!editable || el.kind === 'divider') return;
              e.stopPropagation();
              selectElement(el);
              onRequestEditElement(el.id);
            }}
            style={{
              left: `${el.x}px`,
              top: `${el.y}px`,
              width: `${el.width}px`,
              height: `${el.height}px`,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
              transformOrigin: 'center center',
            }}
            className={`absolute pointer-events-auto select-none ${
              editable ? (isEditingText ? 'cursor-text' : 'cursor-move') : ''
            } ${isSelected ? 'z-40' : 'z-30'}`}
          >
            {/* Visual Shape Body */}
            {showBoxChrome && (
              <div
                className="w-full h-full flex items-center justify-center px-5 py-3 overflow-hidden transition-colors"
                style={{
                  borderRadius: radius,
                  backgroundColor: colors.fill,
                  border:
                    el.fillStyle === 'filled'
                      ? 'none'
                      : `${strokeW}px solid ${colors.stroke}`,
                  color: colors.text,
                  fontFamily: el.kind === 'badge' ? 'ui-monospace, monospace' : bodyFontFamily,
                }}
              />
            )}

            {el.kind === 'textbox' && (
              <div
                className="w-full h-full flex items-center px-3 py-2"
                style={{
                  border: isSelected
                    ? '1px dashed var(--studio-accent)'
                    : editable
                    ? '1px dashed rgba(128,128,128,0.28)'
                    : 'none',
                  borderRadius: '3px',
                  color: colors.text,
                  fontFamily: bodyFontFamily,
                }}
              />
            )}

            {el.kind === 'callout' && (
              <div
                className="w-full h-full rounded-[3px] flex items-center"
                style={{
                  backgroundColor: colors.fill === 'transparent' ? 'rgba(128,128,128,0.06)' : colors.fill,
                  border: `1px solid ${colors.stroke}`,
                  borderLeft: `6px solid ${themePalette.accentHex === colors.stroke ? colors.stroke : (el.color === 'accent' ? themePalette.accentHex : el.color === 'ink' ? themePalette.textHex : el.color)}`,
                  color: colors.text,
                  fontFamily: bodyFontFamily,
                }}
              />
            )}

            {el.kind === 'divider' && (
              <div className="w-full h-full flex items-center justify-center">
                <div
                  className="w-full"
                  style={{
                    height: `${strokeW}px`,
                    backgroundColor: colors.stroke,
                    borderRadius: '1px',
                  }}
                />
              </div>
            )}

            {(el.kind === 'diamond' || el.kind === 'triangle') && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
              >
                <polygon
                  points={el.kind === 'diamond' ? '50,2 98,50 50,98 2,50' : '50,3 97,97 3,97'}
                  fill={colors.fill}
                  stroke={el.fillStyle === 'filled' ? 'none' : colors.stroke}
                  strokeWidth={strokeW * 1.4}
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                />
              </svg>
            )}

            {/* Text Overlay / Inline Textarea for Non-Divider Box Elements */}
            {el.kind !== 'divider' && (
              <div
                className={`absolute inset-0 flex items-center ${
                  el.align === 'left'
                    ? 'justify-start text-left'
                    : el.align === 'right'
                    ? 'justify-end text-right'
                    : 'justify-center text-center'
                } ${el.kind === 'callout' ? 'pl-6 pr-5 py-3' : 'px-5 py-3'}`}
                style={{
                  color: colors.text,
                  fontFamily: el.kind === 'badge' ? 'ui-monospace, monospace' : headingFontFamily,
                  fontSize: `${el.fontSize || 26}px`,
                  fontWeight: el.kind === 'badge' ? 600 : 500,
                  letterSpacing: el.kind === 'badge' ? '0.12em' : '-0.01em',
                  lineHeight: 1.4,
                }}
              >
                {isEditingText ? (
                  <textarea
                    ref={textareaRef}
                    data-inline-slide-editor="true"
                    value={textDraft}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setTextDraft(e.target.value)}
                    onBlur={() => commitElementText(el.id, textDraft)}
                    onKeyDown={(e) => {
                      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        e.stopPropagation();
                        onRequestEditElement(null);
                      } else if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        e.stopPropagation();
                        commitElementText(el.id, textDraft);
                      }
                    }}
                    className="w-full h-full resize-none bg-transparent outline-none text-inherit font-inherit leading-inherit"
                    style={{ textAlign: el.align || 'center' }}
                  />
                ) : el.text ? (
                  <span className="whitespace-pre-wrap break-keep w-full">{el.text}</span>
                ) : editable && isSelected ? (
                  <span className="opacity-35 text-[15px] font-sans font-normal pointer-events-none">
                    더블클릭하여 텍스트 입력
                  </span>
                ) : null}
              </div>
            )}

            {/* Selection Bounding Chrome: Multi-Select Ring or 8 Resize Handles + Top Rotation Handle */}
            {isSelected && !isEditingText && (
              <div
                aria-hidden="true"
                className={`absolute inset-0 pointer-events-none rounded-[1px] ${
                  selectedElementIds.length > 1
                    ? 'border-2 border-dashed border-[var(--studio-accent)]'
                    : 'border-2 border-[var(--studio-accent)]'
                }`}
              >
                {selectedElementIds.length <= 1 && (
                  <>
                    {/* Rotation Handle */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                      style={{ top: '-32px' }}
                    >
                      <button
                        type="button"
                        aria-label="회전"
                        onPointerDown={(e) => startBoxRotate(e, el)}
                        onClick={(e) => e.stopPropagation()}
                        className="w-3.5 h-3.5 rounded-full bg-white border-2 border-[var(--studio-accent)] shadow-sm pointer-events-auto cursor-grab active:cursor-grabbing hover:scale-125 transition-transform"
                      />
                      <div className="w-px h-4 bg-[var(--studio-accent)]" />
                    </div>

                    {/* 8 Corner & Edge Resize Handles */}
                    {RESIZE_HANDLES.map((h) => (
                      <div
                        key={h.dir}
                        onPointerDown={(e) => startBoxResize(e, el, h.dir)}
                        onClick={(e) => e.stopPropagation()}
                        style={{ ...h.style, cursor: h.cursor }}
                        className="absolute w-2.5 h-2.5 bg-white border-[1.5px] border-[var(--studio-accent)] rounded-[1px] pointer-events-auto shadow-xs hover:scale-125 transition-transform"
                      />
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
