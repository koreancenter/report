import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  SlideData,
  SlideTheme,
  SlideMasterConfig,
  SlideTableData,
  ActiveTextCursorTarget,
  SlideCanvasElement,
  SlideCanvasElementFillStyle,
  SlideObjectTransform,
  SlideChartType,
} from '../types';
import { parseSlideChartType } from '../utils/chartUtils';
import {
  getSlideCategory,
  SlideTextFieldHint,
  parseDiagramEntries,
  SlideCanvasObjectPayload,
  SelectedSlideObject,
} from '../utils/slideUtils';
import { SlideChart } from './SlideChart';
import { resolveSlideBackgroundLayers } from '../utils/slideBackgrounds';
import {
  Image as ImageIcon,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  ArrowLeftRight,
  Minus,
  RotateCcw,
  Square,
  Copy,
  Scissors,
  ClipboardPaste,
  Pencil,
  Trash2,
  CopyPlus,
  Table as TableIcon,
  BarChart3,
  GripHorizontal,
  Layers,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignHorizontalSpaceAround,
  AlignVerticalSpaceAround,
  ChevronsUp,
  ChevronsDown,
} from 'lucide-react';
import { getFontFamilyValue } from '../utils/fontUtils';
import { SlideIconSvg, renderTextWithIcons } from '../utils/slideIcons';
import { getMasterFontFamilyCss } from '../utils/masterUtils';
import { getCuratedFontSet } from '../utils/typography';
import { SlideMasterOverlay } from './SlideMasterOverlay';
import { hexToRgba } from '../utils/themePalettes';
import { CanvasObjectsLayer } from './CanvasObjectsLayer';
import { FreeTransformObjectWrapper } from './FreeTransformObjectWrapper';
import { SnapGuidesOverlay } from './SnapGuidesOverlay';
import { SnapGuidesState } from '../utils/snapGuideUtils';
import {
  SHAPE_COLOR_SWATCHES,
  getElementKindLabel,
  isConnectorElementKind,
  computeAlignElementsPatches,
  computeDistributeElementsPatches,
  CanvasAlignMode,
} from '../utils/canvasObjectUtils';
import {
  parseMarkdownImageToken,
  renderContentWithLinks,
  computePopoverCoords,
} from './slide/slideTextEditingUtils';
import { SlideObjectInteractionContext, SlideCursorContext } from './slide/slideRendererContexts';
import { SlideImageView, SlideImageViewProps } from './slide/SlideRendererImageView';
import { InlineEditableText } from './slide/InlineEditableText';
import { InlineTableCell } from './slide/InlineTableCell';
import { SlideLayoutRenderContext } from './slide/layouts/layoutTypes';
import { renderDiagramLayout } from './slide/layouts/diagramLayouts';
import { renderEditorialLayout } from './slide/layouts/editorialLayouts';
import { renderDataAndCoverLayout } from './slide/layouts/dataAndCoverLayouts';
import { renderContentAndGalleryLayout } from './slide/layouts/contentAndGalleryLayouts';
import { renderMissionLayout } from './slide/layouts/missionLayouts';
import { renderStructuredLayout } from './slide/layouts/structuredLayouts';

export { parseMarkdownImageToken, renderContentWithLinks, SlideImageView };
export type { SlideImageViewProps };

export interface SlideRendererProps {
  slide: SlideData;
  currentTheme: SlideTheme;
  slideIndex?: number;
  totalSlides?: number;
  masterConfig?: SlideMasterConfig;
  onNavigateToSlide?: (slideIndex: number) => void;
  allSlides?: SlideData[];
  transitionType?: string;
  transitionDuration?: number;
  fontSetId?: string;
  editable?: boolean;
  onInlineEdit?: (oldText: string, newText: string, fieldHint?: SlideTextFieldHint) => void;
  tableSortable?: boolean;
  tableSortState?: { colIdx: number; direction: 'asc' | 'desc' } | null;
  onSortTable?: (colIdx: number) => void;
  onEditTableCell?: (rowIdx: number, colIdx: number, newValue: string) => void;
  copiedObject?: SlideCanvasObjectPayload | null;
  onCopyObject?: (target: SelectedSlideObject) => void;
  onCutObject?: (target: SelectedSlideObject) => void;
  onPasteObject?: () => void;
  onDuplicateObject?: (target: SelectedSlideObject) => void;
  onDeleteObject?: (target: SelectedSlideObject) => void;
  onUpdateCanvasElement?: (elementId: string, patch: Partial<SlideCanvasElement>) => void;
  onBatchUpdateCanvasElements?: (patchesById: Record<string, Partial<SlideCanvasElement>>) => void;
  onDeleteMultipleCanvasElements?: (elementIds: string[]) => void;
  onReorderCanvasElement?: (elementId: string, direction: 'front' | 'back' | 'forward' | 'backward') => void;
  onUpdateObjectLayout?: (key: string, transform: SlideObjectTransform | null) => void;
  onChangeChartType?: (chartType: SlideChartType) => void;
  pendingSelectElementToken?: { id: string; ts: number } | null;
  onConsumePendingSelectElement?: (tokenTs?: number) => void;
  onCursorTargetChange?: (target: ActiveTextCursorTarget | null) => void;
  slideFontScale?: number;
  onUpdateTextScale?: (key: string, scale: number | null) => void;
  onNotify?: (type: 'success' | 'info' | 'error', message: string, title?: string) => void;
}

function SlideRendererComponent({ 
  slide, 
  currentTheme,
  slideIndex,
  totalSlides,
  masterConfig,
  onNavigateToSlide,
  fontSetId,
  editable = false,
  onInlineEdit,
  tableSortable = false,
  tableSortState = null,
  onSortTable,
  onEditTableCell,
  copiedObject = null,
  onCopyObject,
  onCutObject,
  onPasteObject,
  onDuplicateObject,
  onDeleteObject,
  onUpdateCanvasElement,
  onBatchUpdateCanvasElements,
  onDeleteMultipleCanvasElements,
  onReorderCanvasElement,
  onUpdateObjectLayout,
  onChangeChartType,
  pendingSelectElementToken = null,
  onConsumePendingSelectElement,
  onCursorTargetChange,
  slideFontScale = 1,
  onUpdateTextScale,
  onNotify,
}: SlideRendererProps) {
  const [editingTableCell, setEditingTableCell] = useState<{ rowIdx: number; colIdx: number } | null>(null);
  const [selectedObject, setSelectedObject] = useState<SelectedSlideObject | null>(null);
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [showLayerPanel, setShowLayerPanel] = useState<boolean>(false);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [activeSnapGuides, setActiveSnapGuides] = useState<SnapGuidesState | null>(null);
  const slideRendererRef = useRef<HTMLDivElement>(null);
  const selectedAnchorRef = useRef<HTMLElement | null>(null);
  const objectBarRef = useRef<HTMLDivElement>(null);
  const [objectBarPos, setObjectBarPos] = useState<{ top: number; left: number } | null>(null);
  const selectedObjectRef = useRef<SelectedSlideObject | null>(null);
  selectedObjectRef.current = selectedObject;
  const editingElementIdRef = useRef<string | null>(null);
  editingElementIdRef.current = editingElementId;
  const editableRef = useRef<boolean>(editable);
  editableRef.current = editable;
  const canvasObjectsRef = useRef<SlideCanvasElement[] | undefined>(slide.canvasObjects);
  canvasObjectsRef.current = slide.canvasObjects;
  const lastHandledSelectTokenTsRef = useRef<number | null>(null);
  const suppressNextSlideClickUntilRef = useRef<number>(0);

  const handleObjectInteractionEnd = useCallback(() => {
    suppressNextSlideClickUntilRef.current = performance.now() + 260;
  }, []);

  useEffect(() => {
    setEditingTableCell(null);
    setSelectedObject(null);
    setEditingElementId(null);
    setActiveSnapGuides(null);
    selectedAnchorRef.current = null;
    setObjectBarPos(null);
  }, [slideIndex, slide.id, editable]);

  const resolveAnchorForObject = useCallback((obj: SelectedSlideObject | null): HTMLElement | null => {
    const slideEl = slideRendererRef.current;
    if (!obj || !slideEl) return null;

    if (obj.kind === 'element' && obj.elementId) {
      const nodes = slideEl.querySelectorAll<HTMLElement>('[data-element-id]');
      for (let i = 0; i < nodes.length; i += 1) {
        if (nodes[i].getAttribute('data-element-id') === obj.elementId) {
          return nodes[i];
        }
      }
    }

    if (obj.transformKey) {
      const nodes = slideEl.querySelectorAll<HTMLElement>('[data-transform-key]');
      for (let i = 0; i < nodes.length; i += 1) {
        if (nodes[i].getAttribute('data-transform-key') === obj.transformKey) {
          return nodes[i];
        }
      }
    }

    const fallback = selectedAnchorRef.current;
    if (fallback && fallback.isConnected && slideEl.contains(fallback)) {
      return fallback;
    }
    return null;
  }, []);

  const updateObjectBarPosition = useCallback(() => {
    const obj = selectedObjectRef.current;
    if (!obj || !editableRef.current) {
      setObjectBarPos(null);
      return;
    }
    const anchor = resolveAnchorForObject(obj);
    if (!anchor) {
      setObjectBarPos(null);
      return;
    }
    selectedAnchorRef.current = anchor;
    const anchorRect = anchor.getBoundingClientRect();
    if (anchorRect.width === 0 && anchorRect.height === 0) {
      return;
    }
    const slideEl = slideRendererRef.current;
    const slideRect = slideEl?.getBoundingClientRect() ?? null;
    const scaleY = slideRect && slideRect.height > 0 ? slideRect.height / 1080 : 1;
    const activeEl =
      obj.kind === 'element' && obj.elementId
        ? (canvasObjectsRef.current || []).find((el) => el.id === obj.elementId) || obj.element || null
        : null;
    const hasRotationHandle = Boolean(
      activeEl && !isConnectorElementKind(activeEl.kind) && editingElementIdRef.current !== activeEl.id
    );
    const topExtraGap = hasRotationHandle
      ? Math.max(12, Math.min(28, Math.round(32 * scaleY)))
      : 0;
    const barWidth = objectBarRef.current?.offsetWidth || 320;
    const barHeight = objectBarRef.current?.offsetHeight || 36;
    const coords = computePopoverCoords(anchorRect, barWidth, barHeight, slideRect, undefined, topExtraGap);
    setObjectBarPos((prev) =>
      prev && prev.top === coords.top && prev.left === coords.left
        ? prev
        : { top: coords.top, left: coords.left }
    );
  }, [resolveAnchorForObject]);

  useLayoutEffect(() => {
    if (!selectedObject || !editable) {
      setObjectBarPos(null);
      return;
    }
    updateObjectBarPosition();
    const handleReposition = () => updateObjectBarPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && objectBarRef.current) {
      resizeObserver = new ResizeObserver(() => updateObjectBarPosition());
      resizeObserver.observe(objectBarRef.current);
    }
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [
    selectedObject,
    editable,
    editingElementId,
    copiedObject,
    updateObjectBarPosition,
    slide.canvasObjects,
    slide.objectLayouts,
  ]);

  const handleSelectObject = useCallback((obj: SelectedSlideObject, anchorEl: HTMLElement | null) => {
    setEditingTableCell(null);
    if (obj.kind !== 'element' || obj.elementId !== editingElementIdRef.current) {
      setEditingElementId(null);
    }
    selectedObjectRef.current = obj;
    selectedAnchorRef.current = anchorEl;
    setSelectedObject(obj);
    if (obj.kind === 'element' && obj.elementId) {
      setSelectedElementIds([obj.elementId]);
    } else {
      setSelectedElementIds([]);
      setShowLayerPanel(false);
    }
  }, []);

  const handleToggleSelectElement = useCallback((el: SlideCanvasElement, anchorEl: HTMLElement | null) => {
    setEditingTableCell(null);
    setEditingElementId(null);
    setSelectedElementIds((prev) => {
      const exists = prev.includes(el.id);
      const next = exists ? prev.filter((id) => id !== el.id) : [...prev, el.id];
      if (next.length === 0) {
        selectedObjectRef.current = null;
        selectedAnchorRef.current = null;
        setSelectedObject(null);
        setObjectBarPos(null);
        setShowLayerPanel(false);
      } else {
        const primaryId = exists ? next[next.length - 1] : el.id;
        const primaryEl = (canvasObjectsRef.current || []).find((item) => item.id === primaryId) || el;
        const nextObj: SelectedSlideObject = {
          kind: 'element',
          label: getElementKindLabel(primaryEl.kind),
          elementId: primaryEl.id,
          element: primaryEl,
        };
        selectedObjectRef.current = nextObj;
        if (anchorEl && !exists) selectedAnchorRef.current = anchorEl;
        setSelectedObject(nextObj);
      }
      return next;
    });
  }, []);

  const clearSelectedObject = useCallback(() => {
    selectedObjectRef.current = null;
    setSelectedObject(null);
    setSelectedElementIds([]);
    setShowLayerPanel(false);
    setEditingElementId(null);
    selectedAnchorRef.current = null;
    setObjectBarPos(null);
  }, []);

  const handleAnchorUpdated = useCallback((anchorEl: HTMLElement | null) => {
    if (anchorEl) {
      selectedAnchorRef.current = anchorEl;
    }
    updateObjectBarPosition();
  }, [updateObjectBarPosition]);

  const handleCanvasAnchorMoved = useCallback(
    (_id: string, anchorEl: HTMLElement | null) => {
      handleAnchorUpdated(anchorEl);
    },
    [handleAnchorUpdated]
  );

  // Clear selection automatically if the selected object no longer exists on this slide
  useEffect(() => {
    if (!selectedObject) return;
    if (selectedObject.kind === 'element') {
      const exists = Boolean(
        selectedObject.elementId &&
          (slide.canvasObjects || []).some((el) => el.id === selectedObject.elementId)
      );
      if (!exists) {
        clearSelectedObject();
      }
      return;
    }
    if (selectedObject.kind === 'table' && !slide.table) {
      clearSelectedObject();
      return;
    }
    if (selectedObject.kind === 'image') {
      const imgUrl = selectedObject.image?.url;
      const stillInSlide = Boolean(
        imgUrl &&
          ((slide.images || []).some((img) => img.url === imgUrl) ||
            slide.rawText.includes(imgUrl))
      );
      if (!stillInSlide) {
        clearSelectedObject();
      }
    }
  }, [selectedObject, slide.canvasObjects, slide.table, slide.images, slide.rawText, clearSelectedObject]);

  // Auto-select newly inserted/pasted/duplicated canvas element (once per token)
  useEffect(() => {
    if (!editable || !pendingSelectElementToken?.id) return;
    if (lastHandledSelectTokenTsRef.current === pendingSelectElementToken.ts) return;
    const matched = (slide.canvasObjects || []).find((el) => el.id === pendingSelectElementToken.id);
    if (!matched) return;

    lastHandledSelectTokenTsRef.current = pendingSelectElementToken.ts;
    onConsumePendingSelectElement?.(pendingSelectElementToken.ts);

    const rafId = requestAnimationFrame(() => {
      const slideEl = slideRendererRef.current;
      let boxEl: HTMLElement | null = null;
      if (slideEl) {
        const nodes = slideEl.querySelectorAll<HTMLElement>('[data-element-id]');
        for (let i = 0; i < nodes.length; i += 1) {
          if (nodes[i].getAttribute('data-element-id') === matched.id) {
            boxEl = nodes[i];
            break;
          }
        }
      }
      handleSelectObject(
        {
          kind: 'element',
          label: getElementKindLabel(matched.kind),
          elementId: matched.id,
          element: matched,
        },
        boxEl
      );
    });
    return () => cancelAnimationFrame(rafId);
  }, [
    editable,
    pendingSelectElementToken,
    slide.canvasObjects,
    handleSelectObject,
    onConsumePendingSelectElement,
  ]);

  // Keyboard shortcuts & arrow-key nudging while a canvas object is selected
  useEffect(() => {
    if (!editable || !selectedObject) return;
    const handleObjectKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl instanceof HTMLInputElement ||
        targetEl instanceof HTMLTextAreaElement ||
        targetEl?.isContentEditable ||
        targetEl?.closest('[data-inline-slide-editor]')
      ) {
        return;
      }
      const domSel = window.getSelection();
      if (domSel && !domSel.isCollapsed && domSel.toString().trim().length > 0) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        clearSelectedObject();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedObject.kind === 'element' && selectedElementIds.length > 1 && onDeleteMultipleCanvasElements) {
          onDeleteMultipleCanvasElements(selectedElementIds);
        } else {
          onDeleteObject?.(selectedObject);
        }
        clearSelectedObject();
        return;
      }

      // Arrow-key precision nudging (8px default, 24px with Shift)
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        const step = e.shiftKey ? 24 : 8;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;

        if (selectedObject.kind === 'element' && selectedObject.elementId) {
          if (selectedElementIds.length > 1 && onBatchUpdateCanvasElements) {
            const group = (slide.canvasObjects || []).filter((el) => selectedElementIds.includes(el.id));
            if (group.length > 0) {
              e.preventDefault();
              e.stopPropagation();
              const patches: Record<string, Partial<SlideCanvasElement>> = {};
              for (const el of group) {
                const patch: Partial<SlideCanvasElement> = {
                  x: Math.round(el.x + dx),
                  y: Math.round(el.y + dy),
                };
                if (el.x2 !== undefined) patch.x2 = Math.round(el.x2 + dx);
                if (el.y2 !== undefined) patch.y2 = Math.round(el.y2 + dy);
                patches[el.id] = patch;
              }
              onBatchUpdateCanvasElements(patches);
              requestAnimationFrame(() => updateObjectBarPosition());
              return;
            }
          }
          const liveEl = (slide.canvasObjects || []).find((el) => el.id === selectedObject.elementId);
          if (liveEl) {
            e.preventDefault();
            e.stopPropagation();
            const patch: Partial<SlideCanvasElement> = {
              x: Math.round(liveEl.x + dx),
              y: Math.round(liveEl.y + dy),
            };
            if (liveEl.x2 !== undefined) patch.x2 = Math.round(liveEl.x2 + dx);
            if (liveEl.y2 !== undefined) patch.y2 = Math.round(liveEl.y2 + dy);
            onUpdateCanvasElement?.(liveEl.id, patch);
            requestAnimationFrame(() => updateObjectBarPosition());
            return;
          }
        } else if (selectedObject.transformKey && onUpdateObjectLayout) {
          e.preventDefault();
          e.stopPropagation();
          const cur = slide.objectLayouts?.[selectedObject.transformKey] || {};
          onUpdateObjectLayout(selectedObject.transformKey, {
            ...cur,
            dx: (cur.dx ?? 0) + dx,
            dy: (cur.dy ?? 0) + dy,
          });
          requestAnimationFrame(() => updateObjectBarPosition());
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'c') {
          e.preventDefault();
          e.stopPropagation();
          onCopyObject?.(selectedObject);
        } else if (lower === 'x') {
          e.preventDefault();
          e.stopPropagation();
          onCutObject?.(selectedObject);
          clearSelectedObject();
        } else if (lower === 'v' && copiedObject) {
          e.preventDefault();
          e.stopPropagation();
          onPasteObject?.();
        } else if (lower === 'd') {
          e.preventDefault();
          e.stopPropagation();
          onDuplicateObject?.(selectedObject);
        }
      }
    };
    window.addEventListener('keydown', handleObjectKeyDown, true);
    return () => window.removeEventListener('keydown', handleObjectKeyDown, true);
  }, [
    editable,
    selectedObject,
    selectedElementIds,
    copiedObject,
    slide.canvasObjects,
    slide.objectLayouts,
    onCopyObject,
    onCutObject,
    onPasteObject,
    onDuplicateObject,
    onDeleteObject,
    onDeleteMultipleCanvasElements,
    onUpdateCanvasElement,
    onBatchUpdateCanvasElements,
    onUpdateObjectLayout,
    updateObjectBarPosition,
    clearSelectedObject,
  ]);

  const handleStartTableCellEdit = useCallback((rowIdx: number, colIdx: number) => {
    clearSelectedObject();
    setEditingTableCell({ rowIdx, colIdx });
  }, [clearSelectedObject]);

  const handleStopTableCellEdit = useCallback((rowIdx: number, colIdx: number) => {
    setEditingTableCell((prev) =>
      prev && prev.rowIdx === rowIdx && prev.colIdx === colIdx ? null : prev
    );
  }, []);

  const handleNavigateTableCell = useCallback((nextRow: number, nextCol: number) => {
    setEditingTableCell({ rowIdx: nextRow, colIdx: nextCol });
  }, []);
  // Slide canvas text is strictly read-only — all text editing happens in the left editor panel.
  const wrapEditable = (
    rawText: string,
    node: React.ReactNode,
    opts?: { fieldHint?: SlideTextFieldHint; singleLine?: boolean; className?: string; scaleKey?: string }
  ) => (
    <InlineEditableText
      rawText={rawText}
      fieldHint={opts?.fieldHint}
      scaleKey={opts?.scaleKey}
      editable={false}
      singleLine={opts?.singleLine}
      className={opts?.className}
      onCommit={onInlineEdit}
      onNotify={onNotify}
    >
      {node}
    </InlineEditableText>
  );

  // 슬라이드 내 텍스트 밀도 자동 감지 (가독성 유지 완만한 스케일)
  const totalCharCount = (slide.title + (slide.subtitle || '') + slide.content.join(' ') + slide.items.join(' ')).length;
  const totalItems = slide.items.length + slide.content.length;
  const densityFactor = 
    totalCharCount > 520 || totalItems > 9 ? 0.88 :
    totalCharCount > 340 || totalItems > 6 ? 0.93 :
    totalCharCount > 220 ? 0.97 :
    1.0;

  const getFontSize = (baseSize: number, scaleKey?: string) => {
    const mult =
      slide.fontSize === 'large'
      ? 1.18
      : slide.fontSize === 'xl'
      ? 1.38
      : slide.fontSize === 'xxl'
      ? 1.6
      : 1.0;
    const elementScale = scaleKey && slide.textScales?.[scaleKey] ? slide.textScales[scaleKey] : 1;
    const scaledBase = Math.round(baseSize * mult * densityFactor * slideFontScale * elementScale);
    return `${Math.max(12, scaledBase)}px`;
  };

  const slideAlign = slide.align || 'left';
  const alignClass = 
    slideAlign === 'center' ? 'text-center items-center' :
    slideAlign === 'right' ? 'text-right items-end' :
    'text-left items-start';

  const badgeText = getSlideCategory(slide) || currentTheme.categoryBadge;
  const showBadge = badgeText && badgeText !== '없음' && badgeText !== 'none';
  const hasIcon = Boolean(slide.icon);

  const renderBadge = (isCover: boolean = false) => {
    if (!showBadge && !hasIcon) return null;
    return (
      <div className={`flex items-center gap-3 mb-7 shrink-0 ${slideAlign === 'center' ? 'self-center justify-center' : slideAlign === 'right' ? 'self-end justify-end' : 'self-start justify-start'}`}>
        {hasIcon && (
          <div className={`flex items-center justify-center transition-transform ${currentTheme.accent}`}>
            <SlideIconSvg id={slide.icon!} size={isCover ? 34 : 26} strokeWidth={1.4} />
          </div>
        )}
        {showBadge && (
          <div
            className={`flex items-center gap-2.5 tracking-[0.18em] uppercase font-medium opacity-85 ${currentTheme.accent}`}
            style={{ fontFamily: bodyFontFamily, fontSize: `${Math.max(14, Math.round(17 * slideFontScale))}px` }}
          >
            <span
              className="w-6 h-[2px] inline-block shrink-0"
              style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
              aria-hidden="true"
            />
            <span>{badgeText}</span>
          </div>
        )}
      </div>
    );
  };

  const masterFont = masterConfig?.globalFontFamily && masterConfig.globalFontFamily !== 'default'
    ? getMasterFontFamilyCss(masterConfig.globalFontFamily)
    : null;
  const customSlideFont = slide.fontFamily ? getFontFamilyValue(slide.fontFamily) : null;
  const activeFontSet = fontSetId ? getCuratedFontSet(fontSetId) : undefined;

  const currentFontFamily = masterFont || customSlideFont || (activeFontSet ? activeFontSet.fontFamily : 'var(--slide-font-family, sans-serif)');
  const headingFontFamily = masterFont || customSlideFont || (activeFontSet ? activeFontSet.headingFont : 'var(--slide-heading-font, var(--slide-font-family, serif))');
  const bodyFontFamily = masterFont || customSlideFont || (activeFontSet ? activeFontSet.bodyFont : 'var(--slide-body-font, var(--slide-font-family, sans-serif))');

  const renderEditorialTable = (table: SlideTableData, compact: boolean = false) => {
    if (!table || table.headers.length === 0) return null;
    const isDense = compact || table.headers.length >= 5 || table.rows.length >= 6;
    const headerPy = isDense ? 'py-3' : 'py-4';
    const cellPy = isDense ? 'py-3' : 'py-4';
    const cellPx = isDense ? 'px-4' : 'px-5';
    const headerTextSize = isDense ? 'text-[18px]' : 'text-[21px]';
    const cellTextSize = isDense ? 'text-[22px]' : 'text-[25px]';
    const isTableSelected = editable && selectedObject?.kind === 'table';

    const isNumericCell = (val: string) =>
      /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:\s*(?:%|명|개국|위|배|만|억|천|원|달러|개|곳|회|건|점))?$/.test(val.trim());

    return (
      <FreeTransformObjectWrapper
        objectKey="table"
        transform={slide.objectLayouts?.['table']}
        selected={isTableSelected}
        editable={editable}
        dragMode="handle"
        minWidth={320}
        minHeight={120}
        className="w-full my-2"
        onSelect={(anchorEl) =>
          handleSelectObject({ kind: 'table', label: '데이터 표', transformKey: 'table' }, anchorEl)
        }
        onCommitTransform={(key, nextTransform) => onUpdateObjectLayout?.(key, nextTransform)}
        onAnchorUpdated={handleAnchorUpdated}
        onInteractionEnd={handleObjectInteractionEnd}
        onSnapGuidesChange={setActiveSnapGuides}
      >
        {({ startHandleDrag }) => (
          <div
            data-slide-object="table"
            className={`relative group/table w-full h-full overflow-x-auto rounded-[3px] transition-all ${
              isTableSelected
                ? 'bg-current/[0.025]'
                : editable
                ? 'hover:ring-1 hover:ring-[var(--studio-accent)]/35'
                : ''
            }`}
          >
            {editable && (
              <button
                type="button"
                onPointerDown={startHandleDrag}
                onClick={(e) => {
                  e.stopPropagation();
                  window.getSelection()?.removeAllRanges();
                  const anchor =
                    (e.currentTarget.closest('[data-transform-key="table"]') as HTMLElement | null) ||
                    (e.currentTarget.closest('[data-slide-object="table"]') as HTMLElement | null);
                  handleSelectObject({ kind: 'table', label: '데이터 표', transformKey: 'table' }, anchor);
                }}
                title="클릭하여 선택 · 드래그하여 표 이동"
                aria-label="표 객체 선택 및 이동"
                className={`absolute top-1 right-1 z-20 h-6 px-1.5 rounded-[3px] flex items-center gap-1 text-[11px] font-medium border transition-opacity cursor-move ${
                  isTableSelected
                    ? 'opacity-100 bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] border-[var(--studio-accent)]'
                    : 'opacity-0 group-hover/table:opacity-90 bg-[var(--studio-surface-elevated)] text-[var(--studio-ink-secondary)] border-[var(--studio-border-strong)] hover:text-[var(--studio-ink)]'
                }`}
              >
                <GripHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>표</span>
              </button>
            )}
            <table
              className="w-full border-collapse text-left tabular-nums"
              style={{ fontFamily: bodyFontFamily }}
            >
          <thead>
            <tr className="border-y border-current/15">
              {table.headers.map((header, hIdx) => {
                const canSort = Boolean((tableSortable || slide.tableSortable) && onSortTable && editable);
                const isSortedCol = canSort && tableSortState?.colIdx === hIdx;
                return (
                  <th
                    key={hIdx}
                    className={`${headerPy} ${cellPx} first:pl-0 last:pr-0 ${headerTextSize} font-semibold tracking-[0.04em] uppercase opacity-80 ${currentTheme.accent} align-bottom whitespace-nowrap`}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSortTable?.(hIdx);
                        }}
                        title={`클릭하여 '${header}' 열 기준 정렬`}
                        className="group/sort inline-flex items-center gap-1.5 rounded-[2px] px-1.5 -mx-1.5 py-0.5 hover:bg-current/[0.06] transition-colors cursor-pointer text-left uppercase"
                      >
                        <span>{renderContentWithLinks(header, currentTheme, onNavigateToSlide)}</span>
                        {isSortedCol ? (
                          tableSortState?.direction === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 opacity-95 shrink-0" strokeWidth={2} />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 opacity-95 shrink-0" strokeWidth={2} />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-35 group-hover/sort:opacity-80 transition-opacity shrink-0" strokeWidth={1.6} />
                        )}
                      </button>
                    ) : (
                      renderContentWithLinks(header, currentTheme, onNavigateToSlide)
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="border-b border-current/15 transition-colors hover:bg-current/[0.025]"
              >
                {row.map((cell, cIdx) => {
                  const isFirstCol = cIdx === 0;
                  const numeric = isNumericCell(cell);
                  // Table cell text editing is disabled on the canvas — edit via the left editor panel.
                  const canEditCells = false;
                  const isCellEditing = false;
                  return (
                    <React.Fragment key={cIdx}>
                      <InlineTableCell
                        value={cell}
                        rowIdx={rIdx}
                        colIdx={cIdx}
                        totalRows={table.rows.length}
                        totalCols={table.headers.length}
                        isEditing={isCellEditing}
                        editable={canEditCells}
                        className={`${cellPy} ${cellPx} first:pl-0 last:pr-0 ${cellTextSize} leading-[1.6] align-top tabular-nums ${
                          isFirstCol ? 'font-medium opacity-95' : numeric ? 'font-medium opacity-90' : 'opacity-84'
                        }`}
                        onStartEdit={handleStartTableCellEdit}
                        onStopEdit={handleStopTableCellEdit}
                        onNavigateCell={handleNavigateTableCell}
                        onChangeValue={(rowI, colI, nextVal) => onEditTableCell?.(rowI, colI, nextVal)}
                      >
                        {renderContentWithLinks(cell, currentTheme, onNavigateToSlide)}
                      </InlineTableCell>
                    </React.Fragment>
                  );
                })}
              </tr>
            ))}
          </tbody>
            </table>
          </div>
        )}
      </FreeTransformObjectWrapper>
    );
  };

  const renderSlideBody = () => {
    const accentColor = currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor';
    const layoutCtx: SlideLayoutRenderContext = {
      slide,
      currentTheme,
      editable,
      alignClass,
      slideAlign,
      headingFontFamily,
      bodyFontFamily,
      accentColor,
      showBadge: Boolean(showBadge),
      hasIcon,
      selectedObject,
      getFontSize,
      renderBadge,
      renderEditorialTable,
      wrapEditable,
      handleSelectObject,
      onUpdateObjectLayout,
      handleAnchorUpdated,
      handleObjectInteractionEnd,
      setActiveSnapGuides,
      onChangeChartType,
      onNavigateToSlide,
    };

    return (
      renderStructuredLayout(layoutCtx) ??
      renderDiagramLayout(layoutCtx) ??
      renderMissionLayout(layoutCtx) ??
      renderEditorialLayout(layoutCtx) ??
      renderDataAndCoverLayout(layoutCtx) ??
      renderContentAndGalleryLayout(layoutCtx)
    );
  };

  const themeColors = currentTheme.previewColors;
  const activeCanvasElement =
    selectedObject?.kind === 'element' && selectedObject.elementId
      ? (slide.canvasObjects || []).find((el) => el.id === selectedObject.elementId) ||
        selectedObject.element ||
        null
      : null;

  const hasCustomTransform = Boolean(
    selectedObject?.transformKey && slide.objectLayouts?.[selectedObject.transformKey]
  );

  const backgroundLayers = resolveSlideBackgroundLayers({
    background: slide.background,
    backgroundPattern: slide.backgroundPattern,
    backgroundOpacity: slide.backgroundOpacity,
    backgroundLegibilityGuard: slide.backgroundLegibilityGuard,
    backgroundImage: slide.backgroundImage,
    backgroundImageFit: slide.backgroundImageFit,
    backgroundImageOpacity: slide.backgroundImageOpacity,
    backgroundImagePosition: slide.backgroundImagePosition,
    backgroundImageBrightness: slide.backgroundImageBrightness,
    backgroundImageContrast: slide.backgroundImageContrast,
    backgroundImageBlur: slide.backgroundImageBlur,
    backgroundImageGrayscale: slide.backgroundImageGrayscale,
    backgroundImageScale: slide.backgroundImageScale,
    bgHex: themeColors?.bg || currentTheme.previewColors?.bg || '#FFFFFF',
    accentHex: themeColors?.accent || currentTheme.previewColors?.accent || currentTheme.accentHex || '#B81D24',
    textHex: themeColors?.text || currentTheme.previewColors?.text || '#111111',
  });

  return (
    <SlideCursorContext.Provider
      value={{
        slideIndex: slideIndex ?? 0,
        onCursorTargetChange,
        textScales: slide.textScales,
        onUpdateTextScale,
      }}
    >
      <SlideObjectInteractionContext.Provider
        value={{
          editable,
          selectedObject,
          onSelectObject: handleSelectObject,
          objectLayouts: slide.objectLayouts,
          onUpdateObjectLayout,
          onAnchorUpdated: handleAnchorUpdated,
          onInteractionEnd: handleObjectInteractionEnd,
          onSnapGuidesChange: setActiveSnapGuides,
        }}
      >
      <div
        ref={slideRendererRef}
        data-slide-renderer
        onClick={(e) => {
          if (!selectedObject) return;
          if (performance.now() < suppressNextSlideClickUntilRef.current) return;
          const target = e.target as HTMLElement | null;
          if (
            target?.closest(
              '[data-inline-slide-editor], [data-slide-object], [data-element-id], [data-transform-key]'
            )
          ) {
            return;
          }
          clearSelectedObject();
        }}
        className={`w-full h-full px-[96px] py-[82px] md:px-[124px] md:py-[96px] flex flex-col justify-center relative select-text cursor-default break-keep ${currentTheme.bg} ${currentTheme.text} transition-all duration-300 overflow-hidden`}
        style={{ 
          fontFamily: currentFontFamily,
          overflowWrap: 'break-word',
          ['--slide-font-family' as any]: currentFontFamily,
          ['--slide-heading-font' as any]: headingFontFamily,
          ['--slide-body-font' as any]: bodyFontFamily,
          ...(themeColors ? {
            backgroundColor: themeColors.bg,
            color: themeColors.text,
            ['--slide-bg' as any]: themeColors.bg,
            ['--slide-text' as any]: themeColors.text,
            ['--slide-card-bg' as any]: themeColors.card,
            ['--accent-color' as any]: themeColors.accent,
            ['--accent-bg' as any]: hexToRgba(themeColors.accent, 0.14),
            ['--accent-border' as any]: hexToRgba(themeColors.accent, 0.35),
          } : {})
        }}
      >
        {/* Slide Background Layers (Custom Image + Gradient/Mesh + Pattern/Texture + Auto Legibility Scrim) */}
        {backgroundLayers.imageStyle && (
          <div
            aria-hidden="true"
            data-slide-bg-layer="image"
            className="absolute pointer-events-none z-0 transition-opacity duration-150"
            style={backgroundLayers.imageStyle}
          />
        )}
        {backgroundLayers.gradientStyle && (
          <div
            aria-hidden="true"
            data-slide-bg-layer="gradient"
            className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-200"
            style={backgroundLayers.gradientStyle}
          />
        )}
        {backgroundLayers.patternStyle && (
          <div
            aria-hidden="true"
            data-slide-bg-layer="pattern"
            className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-200"
            style={backgroundLayers.patternStyle}
          />
        )}
        {backgroundLayers.scrimStyle && (
          <div
            aria-hidden="true"
            data-slide-bg-layer="scrim"
            className="absolute inset-0 pointer-events-none z-[1] transition-opacity duration-200"
            style={backgroundLayers.scrimStyle}
          />
        )}

        {/* Master Layout Elements Overlay (Logo, Page Number, Header/Footer) */}
        {masterConfig && typeof slideIndex === 'number' && (
          <SlideMasterOverlay
            masterConfig={masterConfig}
            slideIndex={slideIndex}
            totalSlides={totalSlides ?? 1}
            isCover={slide.type === 'cover'}
            currentTheme={currentTheme}
          />
        )}

        {/* Main Slide Content */}
        <div className="relative z-10 w-full h-full flex flex-col">
          {renderSlideBody()}
        </div>

        {/* Freeform Shapes, Connectors, Callouts & Text Boxes Layer */}
        {(slide.canvasObjects?.length ?? 0) > 0 && (
          <CanvasObjectsLayer
            elements={slide.canvasObjects || []}
            currentTheme={currentTheme}
            bodyFontFamily={bodyFontFamily}
            headingFontFamily={headingFontFamily}
            editable={editable}
            selectedElementId={selectedObject?.kind === 'element' ? selectedObject.elementId || null : null}
            selectedElementIds={selectedElementIds}
            editingElementId={editingElementId}
            onRequestEditElement={setEditingElementId}
            onSelectObject={handleSelectObject}
            onToggleSelectElement={handleToggleSelectElement}
            onUpdateElement={(id, patch) => onUpdateCanvasElement?.(id, patch)}
            onBatchUpdateElements={onBatchUpdateCanvasElements}
            onAnchorMoved={handleCanvasAnchorMoved}
            onInteractionEnd={handleObjectInteractionEnd}
            onSnapGuidesChange={setActiveSnapGuides}
          />
        )}

        {/* Magnetic Snap Alignment Guides Overlay */}
        <SnapGuidesOverlay guides={editable ? activeSnapGuides : null} />

        {/* Floating Object Context Toolbar for Selected Canvas Element / Image / Table / Chart */}
        {editable &&
          selectedObject &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={objectBarRef}
              data-inline-slide-editor="true"
              role="toolbar"
              aria-label="선택 객체 편집 도구"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                top: objectBarPos ? `${objectBarPos.top}px` : '-9999px',
                left: objectBarPos ? `${objectBarPos.left}px` : '-9999px',
                visibility: objectBarPos ? 'visible' : 'hidden',
                zIndex: 9999,
              }}
              className="flex items-center gap-0.5 px-1.5 py-1 rounded-[3px] bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] shadow-[0_10px_28px_-8px_rgba(0,0,0,0.24)] select-none whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1 px-1.5 text-[11px] font-medium text-[var(--studio-ink-muted)]">
                {selectedObject.kind === 'image' ? (
                  <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : selectedObject.kind === 'table' ? (
                  <TableIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : selectedObject.kind === 'chart' ? (
                  <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : (
                  <Square className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                <span>
                  {selectedObject.kind === 'image'
                    ? '이미지'
                    : selectedObject.kind === 'table'
                    ? '표'
                    : selectedObject.kind === 'chart'
                    ? '차트'
                    : selectedElementIds.length > 1
                    ? `${selectedElementIds.length}개 선택`
                    : activeCanvasElement
                    ? getElementKindLabel(activeCanvasElement.kind)
                    : '도형'}
                </span>
              </span>

              {/* Multi-Select Align & Even Distribute Controls (2+ Elements) */}
              {selectedObject.kind === 'element' && selectedElementIds.length >= 2 && (
                <>
                  <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                  {(
                    [
                      { mode: 'left', title: '좌측 정렬', icon: <AlignStartVertical className="w-3.5 h-3.5" strokeWidth={1.5} /> },
                      { mode: 'center-x', title: '가로 중앙 정렬', icon: <AlignCenterVertical className="w-3.5 h-3.5" strokeWidth={1.5} /> },
                      { mode: 'right', title: '우측 정렬', icon: <AlignEndVertical className="w-3.5 h-3.5" strokeWidth={1.5} /> },
                      { mode: 'top', title: '상단 정렬', icon: <AlignStartHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} /> },
                      { mode: 'center-y', title: '세로 중앙 정렬', icon: <AlignCenterHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} /> },
                      { mode: 'bottom', title: '하단 정렬', icon: <AlignEndHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} /> },
                    ] as Array<{ mode: CanvasAlignMode; title: string; icon: React.ReactNode }>
                  ).map((item) => (
                    <button
                      key={item.mode}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        const group = (slide.canvasObjects || []).filter((el) =>
                          selectedElementIds.includes(el.id)
                        );
                        const patches = computeAlignElementsPatches(group, item.mode);
                        if (Object.keys(patches).length > 0) {
                          onBatchUpdateCanvasElements?.(patches);
                        }
                      }}
                      title={item.title}
                      aria-label={item.title}
                      className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                    >
                      {item.icon}
                    </button>
                  ))}
                  {selectedElementIds.length >= 3 && (
                    <>
                      <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const group = (slide.canvasObjects || []).filter((el) =>
                            selectedElementIds.includes(el.id)
                          );
                          const patches = computeDistributeElementsPatches(group, 'horizontal');
                          if (Object.keys(patches).length > 0) {
                            onBatchUpdateCanvasElements?.(patches);
                          }
                        }}
                        title="가로 균등 분배"
                        aria-label="가로 균등 분배"
                        className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                      >
                        <AlignHorizontalSpaceAround className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const group = (slide.canvasObjects || []).filter((el) =>
                            selectedElementIds.includes(el.id)
                          );
                          const patches = computeDistributeElementsPatches(group, 'vertical');
                          if (Object.keys(patches).length > 0) {
                            onBatchUpdateCanvasElements?.(patches);
                          }
                        }}
                        title="세로 균등 분배"
                        aria-label="세로 균등 분배"
                        className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                      >
                        <AlignVerticalSpaceAround className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </>
                  )}
                </>
              )}

              {/* Canvas Element Style Controls (Color, Fill/Stroke, Arrows, Z-order) */}
              {selectedObject.kind === 'element' && activeCanvasElement && (
                <>
                  <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex items-center gap-1 px-0.5">
                    {SHAPE_COLOR_SWATCHES.map((swatch) => {
                      const dotColor =
                        swatch.value === 'accent'
                          ? currentTheme.accentHex || currentTheme.previewColors?.accent || '#B81D24'
                          : swatch.value === 'ink'
                          ? currentTheme.previewColors?.text || '#111111'
                          : swatch.value;
                      const isActiveColor = (activeCanvasElement.color || 'accent') === swatch.value;
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => onUpdateCanvasElement?.(activeCanvasElement.id, { color: swatch.value })}
                          title={swatch.label}
                          aria-label={swatch.label}
                          className={`w-4 h-4 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                            isActiveColor ? 'ring-2 ring-[var(--studio-accent)] ring-offset-1 scale-110' : 'hover:scale-110'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/15"
                            style={{ backgroundColor: dotColor }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {!isConnectorElementKind(activeCanvasElement.kind) &&
                  activeCanvasElement.kind !== 'divider' ? (
                    <>
                      <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                      {(['tinted', 'filled', 'outline'] as SlideCanvasElementFillStyle[]).map((fs) => {
                        const isFs = (activeCanvasElement.fillStyle || 'tinted') === fs;
                        const label = fs === 'tinted' ? '반투명' : fs === 'filled' ? '채움' : '윤곽선';
                        return (
                          <button
                            key={fs}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => onUpdateCanvasElement?.(activeCanvasElement.id, { fillStyle: fs })}
                            className={`h-6 px-1.5 rounded-[3px] text-[11px] font-medium transition-colors cursor-pointer ${
                              isFs
                                ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setEditingElementId(activeCanvasElement.id)}
                        title="도형 텍스트 편집 (더블클릭)"
                        aria-label="도형 텍스트 편집"
                        className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const cur = activeCanvasElement.strokeWidth ?? 3;
                          const next = cur <= 2 ? 3 : cur <= 4 ? 5 : 1.5;
                          onUpdateCanvasElement?.(activeCanvasElement.id, { strokeWidth: next });
                        }}
                        title="선 굵기 변경"
                        className="h-6 px-1.5 rounded-[3px] text-[11px] font-mono text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                      >
                        {activeCanvasElement.strokeWidth ?? 3}px
                      </button>
                      {isConnectorElementKind(activeCanvasElement.kind) && (
                        <>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() =>
                              onUpdateCanvasElement?.(activeCanvasElement.id, {
                                dashed: !activeCanvasElement.dashed,
                              })
                            }
                            title="실선/점선 전환"
                            className={`h-6 px-1.5 rounded-[3px] text-[11px] font-medium transition-colors cursor-pointer ${
                              activeCanvasElement.dashed
                                ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
                            }`}
                          >
                            점선
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              const hasStart = Boolean(activeCanvasElement.arrowStart);
                              const hasEnd = Boolean(activeCanvasElement.arrowEnd);
                              if (!hasStart && !hasEnd) {
                                onUpdateCanvasElement?.(activeCanvasElement.id, {
                                  arrowStart: false,
                                  arrowEnd: true,
                                });
                              } else if (!hasStart && hasEnd) {
                                onUpdateCanvasElement?.(activeCanvasElement.id, {
                                  arrowStart: true,
                                  arrowEnd: true,
                                });
                              } else {
                                onUpdateCanvasElement?.(activeCanvasElement.id, {
                                  arrowStart: false,
                                  arrowEnd: false,
                                });
                              }
                            }}
                            title="화살표 방향 전환 (없음 → 단방향 → 양방향)"
                            aria-label="화살표 방향 전환"
                            className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                          >
                            {activeCanvasElement.arrowStart && activeCanvasElement.arrowEnd ? (
                              <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                            ) : activeCanvasElement.arrowEnd || activeCanvasElement.arrowStart ? (
                              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                            ) : (
                              <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            )}
                          </button>
                        </>
                      )}
                    </>
                  )}

                  {(slide.canvasObjects?.length ?? 0) > 1 && (
                    <div className="relative flex items-center gap-0.5">
                      <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onReorderCanvasElement?.(activeCanvasElement.id, 'forward')}
                        title="한 단계 앞으로"
                        aria-label="한 단계 앞으로"
                        className="w-6 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onReorderCanvasElement?.(activeCanvasElement.id, 'backward')}
                        title="한 단계 뒤로"
                        aria-label="한 단계 뒤로"
                        className="w-6 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowLayerPanel((prev) => !prev)}
                        title="레이어 순서 패널"
                        aria-label="레이어 순서 패널 열기"
                        aria-expanded={showLayerPanel}
                        className={`w-7 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
                          showLayerPanel
                            ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                            : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>

                      {showLayerPanel && (
                        <div className="absolute top-full right-0 mt-2 w-60 rounded-[3px] bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.3)] p-1.5 z-50 text-[var(--studio-ink)]">
                          <div className="px-2 py-1 border-b border-[var(--studio-border)] flex items-center justify-between text-[11px] font-medium text-[var(--studio-ink-muted)] mb-1">
                            <span>레이어 순서 (위 → 아래)</span>
                            <span className="font-mono tabular-nums">{slide.canvasObjects?.length || 0}</span>
                          </div>
                          <div className="max-h-52 overflow-y-auto space-y-0.5 custom-scrollbar">
                            {[...(slide.canvasObjects || [])].reverse().map((layerEl, revIdx, arr) => {
                              const isCurrent = selectedElementIds.includes(layerEl.id);
                              const isTop = revIdx === 0;
                              const isBottom = revIdx === arr.length - 1;
                              const displayLabel =
                                (layerEl.text || '').trim().slice(0, 14) ||
                                getElementKindLabel(layerEl.kind);
                              return (
                                <div
                                  key={layerEl.id}
                                  className={`flex items-center justify-between gap-1 px-1.5 py-1 rounded-[3px] text-[12px] ${
                                    isCurrent
                                      ? 'bg-current/10 text-[var(--studio-accent)] font-medium'
                                      : 'hover:bg-current/6'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={(e) => {
                                      const anchor = document.querySelector(
                                        `[data-element-id="${layerEl.id}"]`
                                      ) as HTMLElement | null;
                                      if (e.shiftKey) {
                                        handleToggleSelectElement(layerEl, anchor);
                                      } else {
                                        handleSelectObject(
                                          {
                                            kind: 'element',
                                            label: getElementKindLabel(layerEl.kind),
                                            elementId: layerEl.id,
                                            element: layerEl,
                                          },
                                          anchor
                                        );
                                      }
                                    }}
                                    className="flex-1 min-w-0 text-left truncate cursor-pointer"
                                    title="클릭하여 선택 (Shift+클릭으로 다중 선택)"
                                  >
                                    {displayLabel}
                                  </button>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={isTop}
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => onReorderCanvasElement?.(layerEl.id, 'front')}
                                      title="맨 앞으로"
                                      className="w-5 h-5 rounded-[2px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/8 disabled:opacity-20 cursor-pointer"
                                    >
                                      <ChevronsUp className="w-3 h-3" strokeWidth={1.6} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBottom}
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => onReorderCanvasElement?.(layerEl.id, 'back')}
                                      title="맨 뒤로"
                                      className="w-5 h-5 rounded-[2px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/8 disabled:opacity-20 cursor-pointer"
                                    >
                                      <ChevronsDown className="w-3 h-3" strokeWidth={1.6} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Reset Position & Size for Free-Transformed Image / Table / Chart */}
              {hasCustomTransform && selectedObject.transformKey && (
                <>
                  <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onUpdateObjectLayout?.(selectedObject.transformKey!, null);
                      requestAnimationFrame(() => updateObjectBarPosition());
                    }}
                    title="위치·크기 초기화"
                    className="h-6 px-1.5 rounded-[3px] inline-flex items-center gap-1 text-[11px] font-medium text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                    <span>초기화</span>
                  </button>
                </>
              )}

              <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onCopyObject?.(selectedObject)}
                title="복사 (Cmd/Ctrl+C)"
                aria-label="객체 복사"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onCutObject?.(selectedObject);
                  clearSelectedObject();
                }}
                title="자르기 (Cmd/Ctrl+X)"
                aria-label="객체 자르기"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                disabled={!copiedObject}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onPasteObject?.()}
                title={copiedObject ? `붙여넣기: ${copiedObject.label} (Cmd/Ctrl+V)` : '붙여넣을 객체가 없습니다'}
                aria-label="객체 붙여넣기"
                className={`w-7 h-6 rounded-[3px] flex items-center justify-center transition-colors ${
                  copiedObject
                    ? 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] cursor-pointer'
                    : 'text-[var(--studio-ink-muted)] opacity-35 cursor-not-allowed'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onDuplicateObject?.(selectedObject)}
                title="복제 (Cmd/Ctrl+D)"
                aria-label="객체 복제"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
              >
                <CopyPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>

              <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (selectedObject.kind === 'element' && selectedElementIds.length > 1 && onDeleteMultipleCanvasElements) {
                    onDeleteMultipleCanvasElements(selectedElementIds);
                  } else {
                    onDeleteObject?.(selectedObject);
                  }
                  clearSelectedObject();
                }}
                title="삭제 (Delete)"
                aria-label="객체 삭제"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:bg-red-500/12 hover:text-red-500 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={clearSelectedObject}
                title="선택 해제 (Esc)"
                aria-label="선택 해제"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>,
            document.body
          )}
      </div>
    </SlideObjectInteractionContext.Provider>
    </SlideCursorContext.Provider>
  );
}

// 레이아웃 속성 및 내용 변경 시 불필요한 전체 재렌더링 방지 및 내용 보존 검증용 비교 함수
function areSlidePropsEqual(prev: SlideRendererProps, next: SlideRendererProps): boolean {
  if (
    prev.slide === next.slide &&
    prev.currentTheme?.id === next.currentTheme?.id &&
    prev.currentTheme?.accentHex === next.currentTheme?.accentHex &&
    prev.currentTheme?.previewColors?.bg === next.currentTheme?.previewColors?.bg &&
    prev.currentTheme?.previewColors?.card === next.currentTheme?.previewColors?.card &&
    prev.currentTheme?.previewColors?.text === next.currentTheme?.previewColors?.text &&
    prev.currentTheme?.previewColors?.accent === next.currentTheme?.previewColors?.accent &&
    prev.slideIndex === next.slideIndex &&
    prev.totalSlides === next.totalSlides &&
    prev.transitionType === next.transitionType &&
    prev.transitionDuration === next.transitionDuration &&
    prev.masterConfig === next.masterConfig &&
    prev.fontSetId === next.fontSetId &&
    prev.slideFontScale === next.slideFontScale &&
    prev.onUpdateTextScale === next.onUpdateTextScale &&
    prev.editable === next.editable &&
    prev.onInlineEdit === next.onInlineEdit &&
    prev.tableSortable === next.tableSortable &&
    prev.tableSortState?.colIdx === next.tableSortState?.colIdx &&
    prev.tableSortState?.direction === next.tableSortState?.direction &&
    prev.onSortTable === next.onSortTable &&
    prev.onEditTableCell === next.onEditTableCell &&
    prev.copiedObject === next.copiedObject &&
    prev.onDuplicateObject === next.onDuplicateObject &&
    prev.onDeleteObject === next.onDeleteObject &&
    prev.onUpdateCanvasElement === next.onUpdateCanvasElement &&
    prev.onReorderCanvasElement === next.onReorderCanvasElement &&
    prev.onUpdateObjectLayout === next.onUpdateObjectLayout &&
    prev.onChangeChartType === next.onChangeChartType &&
    prev.pendingSelectElementToken === next.pendingSelectElementToken &&
    prev.onConsumePendingSelectElement === next.onConsumePendingSelectElement &&
    prev.onCursorTargetChange === next.onCursorTargetChange &&
    prev.onNotify === next.onNotify &&
    prev.allSlides?.length === next.allSlides?.length
  ) {
    return true;
  }

  const ps = prev.slide;
  const ns = next.slide;
  if (!ps || !ns) return ps === ns;

  if (
    ps.id !== ns.id ||
    ps.rawText !== ns.rawText ||
    ps.type !== ns.type ||
    ps.layoutPreset !== ns.layoutPreset ||
    ps.chartType !== ns.chartType ||
    ps.title !== ns.title ||
    ps.subtitle !== ns.subtitle ||
    ps.align !== ns.align ||
    ps.fontSize !== ns.fontSize ||
    ps.fontFamily !== ns.fontFamily ||
    ps.category !== ns.category ||
    ps.icon !== ns.icon ||
    ps.activeItemIndex !== ns.activeItemIndex ||
    ps.tableSortable !== ns.tableSortable ||
    ps.quoteText !== ns.quoteText ||
    ps.quoteAuthor !== ns.quoteAuthor ||
    ps.metaLine !== ns.metaLine ||
    ps.bigStatValue !== ns.bigStatValue ||
    ps.bigStatUnit !== ns.bigStatUnit ||
    ps.bigStatLabel !== ns.bigStatLabel ||
    ps.bigStatNote !== ns.bigStatNote ||
    ps.profileRole !== ns.profileRole ||
    ps.profileContact !== ns.profileContact ||
    ps.speakerNotes !== ns.speakerNotes ||
    ps.background !== ns.background ||
    ps.backgroundPattern !== ns.backgroundPattern ||
    ps.backgroundOpacity !== ns.backgroundOpacity ||
    ps.backgroundLegibilityGuard !== ns.backgroundLegibilityGuard ||
    ps.backgroundImage !== ns.backgroundImage ||
    ps.backgroundImageFit !== ns.backgroundImageFit ||
    ps.backgroundImageOpacity !== ns.backgroundImageOpacity ||
    ps.backgroundImagePosition !== ns.backgroundImagePosition ||
    ps.backgroundImageBrightness !== ns.backgroundImageBrightness ||
    ps.backgroundImageContrast !== ns.backgroundImageContrast ||
    ps.backgroundImageBlur !== ns.backgroundImageBlur ||
    ps.backgroundImageGrayscale !== ns.backgroundImageGrayscale ||
    ps.backgroundImageScale !== ns.backgroundImageScale
  ) {
    return false;
  }

  if (JSON.stringify(ps.bodyParagraphs || []) !== JSON.stringify(ns.bodyParagraphs || [])) return false;
  if (JSON.stringify(ps.pairItems || []) !== JSON.stringify(ns.pairItems || [])) return false;
  if (JSON.stringify(ps.columns || []) !== JSON.stringify(ns.columns || [])) return false;

  if (ps.content.length !== ns.content.length) return false;
  for (let i = 0; i < ps.content.length; i++) {
    if (ps.content[i] !== ns.content[i]) return false;
  }

  if (ps.items.length !== ns.items.length) return false;
  for (let i = 0; i < ps.items.length; i++) {
    if (ps.items[i] !== ns.items[i]) return false;
  }

  const pImgs = ps.images || [];
  const nImgs = ns.images || [];
  if (pImgs.length !== nImgs.length) return false;
  for (let i = 0; i < pImgs.length; i++) {
    if (pImgs[i].url !== nImgs[i].url || pImgs[i].alt !== nImgs[i].alt) return false;
  }

  if (Boolean(ps.chart) !== Boolean(ns.chart)) return false;
  if (ps.chart && ns.chart) {
    if (ps.chart.type !== ns.chart.type) return false;
    if (ps.chart.title !== ns.chart.title) return false;
    const pPts = ps.chart.dataPoints || [];
    const nPts = ns.chart.dataPoints || [];
    if (pPts.length !== nPts.length) return false;
    for (let i = 0; i < pPts.length; i++) {
      if (pPts[i].label !== nPts[i].label || pPts[i].value !== nPts[i].value) return false;
    }
  }

  if (Boolean(ps.table) !== Boolean(ns.table)) return false;
  if (ps.table && ns.table) {
    if (ps.table.headers.length !== ns.table.headers.length) return false;
    for (let i = 0; i < ps.table.headers.length; i++) {
      if (ps.table.headers[i] !== ns.table.headers[i]) return false;
    }
    if (ps.table.rows.length !== ns.table.rows.length) return false;
    for (let r = 0; r < ps.table.rows.length; r++) {
      if (ps.table.rows[r].length !== ns.table.rows[r].length) return false;
      for (let c = 0; c < ps.table.rows[r].length; c++) {
        if (ps.table.rows[r][c] !== ns.table.rows[r][c]) return false;
      }
    }
  }

  if (JSON.stringify(ps.canvasObjects || []) !== JSON.stringify(ns.canvasObjects || [])) return false;
  if (JSON.stringify(ps.objectLayouts || {}) !== JSON.stringify(ns.objectLayouts || {})) return false;
  if (JSON.stringify(ps.textScales || {}) !== JSON.stringify(ns.textScales || {})) return false;

  if (prev.currentTheme?.id !== next.currentTheme?.id) return false;
  if (prev.currentTheme?.accentHex !== next.currentTheme?.accentHex) return false;
  if (
    prev.currentTheme?.previewColors?.bg !== next.currentTheme?.previewColors?.bg ||
    prev.currentTheme?.previewColors?.card !== next.currentTheme?.previewColors?.card ||
    prev.currentTheme?.previewColors?.text !== next.currentTheme?.previewColors?.text ||
    prev.currentTheme?.previewColors?.accent !== next.currentTheme?.previewColors?.accent
  ) {
    return false;
  }
  if (prev.fontSetId !== next.fontSetId) return false;
  if (prev.slideFontScale !== next.slideFontScale) return false;
  if (prev.onUpdateTextScale !== next.onUpdateTextScale) return false;
  if (prev.editable !== next.editable) return false;
  if (prev.onInlineEdit !== next.onInlineEdit) return false;
  if (prev.copiedObject !== next.copiedObject) return false;
  if (prev.onCopyObject !== next.onCopyObject) return false;
  if (prev.onCutObject !== next.onCutObject) return false;
  if (prev.onPasteObject !== next.onPasteObject) return false;
  if (prev.onDuplicateObject !== next.onDuplicateObject) return false;
  if (prev.onDeleteObject !== next.onDeleteObject) return false;
  if (prev.onUpdateCanvasElement !== next.onUpdateCanvasElement) return false;
  if (prev.onReorderCanvasElement !== next.onReorderCanvasElement) return false;
  if (prev.onUpdateObjectLayout !== next.onUpdateObjectLayout) return false;
  if (prev.onChangeChartType !== next.onChangeChartType) return false;
  if (prev.pendingSelectElementToken !== next.pendingSelectElementToken) return false;
  if (prev.onConsumePendingSelectElement !== next.onConsumePendingSelectElement) return false;
  if (prev.onCursorTargetChange !== next.onCursorTargetChange) return false;
  if (prev.onNotify !== next.onNotify) return false;
  if (prev.tableSortable !== next.tableSortable) return false;
  if (prev.onSortTable !== next.onSortTable) return false;
  if (prev.onEditTableCell !== next.onEditTableCell) return false;
  if (
    prev.tableSortState?.colIdx !== next.tableSortState?.colIdx ||
    prev.tableSortState?.direction !== next.tableSortState?.direction
  ) {
    return false;
  }
  if (prev.slideIndex !== next.slideIndex) return false;
  if (prev.totalSlides !== next.totalSlides) return false;
  if (prev.transitionType !== next.transitionType) return false;
  if (prev.transitionDuration !== next.transitionDuration) return false;
  if (prev.allSlides?.length !== next.allSlides?.length) return false;

  if (prev.masterConfig !== next.masterConfig) {
    const pm = prev.masterConfig;
    const nm = next.masterConfig;
    if (Boolean(pm) !== Boolean(nm)) return false;
    if (pm && nm) {
      if (
        pm.enabled !== nm.enabled ||
        pm.logoType !== nm.logoType ||
        pm.logoUrl !== nm.logoUrl ||
        pm.logoText !== nm.logoText ||
        pm.logoPosition !== nm.logoPosition ||
        pm.pageNumberPosition !== nm.pageNumberPosition ||
        pm.pageNumberFormat !== nm.pageNumberFormat ||
        pm.headerText !== nm.headerText ||
        pm.footerText !== nm.footerText ||
        pm.globalFontFamily !== nm.globalFontFamily
      ) {
        return false;
      }
    }
  }

  return true;
}

export const SlideRenderer = React.memo(SlideRendererComponent, areSlidePropsEqual);
