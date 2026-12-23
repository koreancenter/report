import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import {
  SlideData,
  SlideTheme,
  SlideImage,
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
  Bold,
  Italic,
  Strikethrough,
  Code2,
  CornerDownLeft,
  Check,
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
import {
  SlideIconSvg,
  renderTextWithIcons,
  mapRenderedRangeToRawRange,
  mapRenderedOffsetToRawOffset,
} from '../utils/slideIcons';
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

let appTextClipboardBuffer = '';

async function writeTextToAppClipboard(text: string): Promise<void> {
  appTextClipboardBuffer = text;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }
  } catch (_) {}
}

async function readTextFromAppClipboard(): Promise<string> {
  try {
    if (navigator.clipboard?.readText) {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        appTextClipboardBuffer = clip;
        return clip;
      }
    }
  } catch (_) {}
  return appTextClipboardBuffer;
}

interface SlideObjectInteractionContextValue {
  editable: boolean;
  selectedObject: SelectedSlideObject | null;
  onSelectObject: (obj: SelectedSlideObject, anchorEl: HTMLElement | null) => void;
  objectLayouts?: Record<string, SlideObjectTransform>;
  onUpdateObjectLayout?: (key: string, transform: SlideObjectTransform | null) => void;
  onAnchorUpdated?: (anchorEl: HTMLElement | null) => void;
  onInteractionEnd?: () => void;
  onSnapGuidesChange?: (guides: SnapGuidesState | null) => void;
}

const SlideObjectInteractionContext = createContext<SlideObjectInteractionContextValue>({
  editable: false,
  selectedObject: null,
  onSelectObject: () => {},
});

interface SlideCursorContextValue {
  slideIndex: number;
  onCursorTargetChange?: (target: ActiveTextCursorTarget | null) => void;
}

const SlideCursorContext = createContext<SlideCursorContextValue>({
  slideIndex: 0,
  onCursorTargetChange: undefined,
});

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

export function parseMarkdownImageToken(str: string): SlideImage | null {
  const match = str.match(/^!\[(.*?)\]\s*\((.*?)\)$/);
  if (match) {
    return { alt: match[1]?.trim() || '', url: match[2]?.trim() || '', caption: match[1]?.trim() || undefined };
  }
  return null;
}

/**
 * 텍스트 내의 내부 슬라이드 링크([텍스트](#slide-3)) 및 웹 링크를 인터랙티브 앵커로 변환
 */
export function renderContentWithLinks(
  text: string,
  currentTheme: SlideTheme,
  onNavigateToSlide?: (slideIndex: number) => void
): React.ReactNode {
  if (!text || typeof text !== 'string') return text;

  const linkRegex = /\[([^\]]+)\]\((#[^)]+|https?:\/\/[^\s)]+)\)/g;
  if (!linkRegex.test(text)) {
    return renderTextWithIcons(text, 24, `${currentTheme.accent} inline-block mr-2`);
  }

  linkRegex.lastIndex = 0;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        renderTextWithIcons(text.substring(lastIndex, match.index), 24, `${currentTheme.accent} inline-block mr-2`)
      );
    }

    const linkText = match[1];
    const linkUrl = match[2];

    const slideNumMatch = linkUrl.match(/^#(?:slide-)?(\d+)$/i);
    if (slideNumMatch) {
      const targetIdx = parseInt(slideNumMatch[1], 10) - 1;
      nodes.push(
        <a
          key={`anchor-${match.index}`}
          href={linkUrl}
          onClick={(e) => {
            e.preventDefault();
            if (targetIdx >= 0 && onNavigateToSlide) {
              onNavigateToSlide(targetIdx);
            }
          }}
          className={`underline underline-offset-4 decoration-current/40 hover:decoration-current font-semibold transition-all cursor-pointer ${currentTheme.accent}`}
          title={`클릭하여 ${targetIdx + 1}번 슬라이드로 이동`}
        >
          {renderTextWithIcons(linkText, 22, 'inline-block mr-1')}
        </a>
      );
    } else if (/^https?:\/\//i.test(linkUrl)) {
      nodes.push(
        <a
          key={`ext-${match.index}`}
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline underline-offset-4 decoration-current/40 hover:decoration-current font-semibold transition-all ${currentTheme.accent}`}
        >
          {renderTextWithIcons(linkText, 22, 'inline-block mr-1')}
        </a>
      );
    } else if (/^(?:mailto:|\/(?!\/)|#)/i.test(linkUrl)) {
      nodes.push(
        <a
          key={`link-${match.index}`}
          href={linkUrl}
          className={`underline underline-offset-4 decoration-current/40 hover:decoration-current font-semibold transition-all ${currentTheme.accent}`}
        >
          {renderTextWithIcons(linkText, 22, 'inline-block mr-1')}
        </a>
      );
    } else {
      nodes.push(
        <span key={`text-link-${match.index}`} className="font-medium">
          {renderTextWithIcons(linkText, 22, 'inline-block mr-1')}
        </span>
      );
    }

    lastIndex = linkRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(
      renderTextWithIcons(text.substring(lastIndex), 24, `${currentTheme.accent} inline-block mr-2`)
    );
  }

  return <>{nodes}</>;
}

interface InlineEditableTextProps {
  rawText: string;
  fieldHint?: SlideTextFieldHint;
  editable?: boolean;
  singleLine?: boolean;
  className?: string;
  onCommit?: (oldText: string, newText: string, fieldHint?: SlideTextFieldHint) => void;
  onNotify?: (type: 'success' | 'info' | 'error', message: string, title?: string) => void;
  children: React.ReactNode;
}

const INLINE_BREAK_DECODE_REGEX = /[ \t]*(?:<br\s*\/?>|\\\\|\\n)[ \t]*/gi;

function toEditorDraft(raw: string): string {
  return raw.replace(INLINE_BREAK_DECODE_REGEX, '\n');
}

type InlineWrapMarker = '**' | '*' | '~~' | '`';

function isSelectionWrappedWith(
  value: string,
  start: number,
  end: number,
  marker: InlineWrapMarker
): 'inside' | 'around' | null {
  const selected = value.slice(start, end);
  const before = value.slice(0, start);
  const after = value.slice(end);

  if (marker === '*') {
    const selStartsSingle =
      selected.startsWith('***') || (selected.startsWith('*') && !selected.startsWith('**'));
    const selEndsSingle =
      selected.endsWith('***') || (selected.endsWith('*') && !selected.endsWith('**'));
    if (selected.length >= 2 && selStartsSingle && selEndsSingle) {
      return 'inside';
    }
    const beforeSingle =
      before.endsWith('***') || (before.endsWith('*') && !before.endsWith('**'));
    const afterSingle =
      after.startsWith('***') || (after.startsWith('*') && !after.startsWith('**'));
    if (beforeSingle && afterSingle) {
      return 'around';
    }
    return null;
  }

  if (selected.length >= marker.length * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
    return 'inside';
  }
  if (before.endsWith(marker) && after.startsWith(marker)) {
    return 'around';
  }
  return null;
}

function toggleMarkdownWrap(
  value: string,
  start: number,
  end: number,
  marker: InlineWrapMarker
): { nextValue: string; nextStart: number; nextEnd: number } {
  const mLen = marker.length;
  const before = value.slice(0, start);
  const selected = value.slice(start, end);
  const after = value.slice(end);
  const wrapState = isSelectionWrappedWith(value, start, end, marker);

  if (wrapState === 'inside' && selected.length >= mLen * 2) {
    const unwrapped = selected.slice(mLen, selected.length - mLen);
    return {
      nextValue: before + unwrapped + after,
      nextStart: start,
      nextEnd: end - mLen * 2,
    };
  }

  if (wrapState === 'around') {
    return {
      nextValue: before.slice(0, before.length - mLen) + selected + after.slice(mLen),
      nextStart: start - mLen,
      nextEnd: end - mLen,
    };
  }

  if (start === end) {
    return {
      nextValue: before + marker + marker + after,
      nextStart: start + mLen,
      nextEnd: start + mLen,
    };
  }

  const leadSpace = selected.match(/^[ \t]*/)?.[0] ?? '';
  const trailSpace = selected.match(/[ \t]*$/)?.[0] ?? '';
  const core = selected.slice(leadSpace.length, selected.length - trailSpace.length);

  if (!core) {
    return {
      nextValue: before + marker + marker + after,
      nextStart: start + mLen,
      nextEnd: start + mLen,
    };
  }

  const wrapped = `${leadSpace}${marker}${core}${marker}${trailSpace}`;
  return {
    nextValue: before + wrapped + after,
    nextStart: start + leadSpace.length + mLen,
    nextEnd: start + leadSpace.length + mLen + core.length,
  };
}

function insertExplicitBreakToken(
  value: string,
  start: number,
  end: number
): { nextValue: string; nextStart: number; nextEnd: number } {
  const rawBefore = value.slice(0, start).replace(/[ \t]+$/, '');
  const rawAfter = value.slice(end).replace(/^[ \t]+/, '');
  const token = rawBefore.length > 0 ? ' <br> ' : '<br> ';
  const nextValue = rawBefore + token + rawAfter;
  const cursor = rawBefore.length + token.length;
  return { nextValue, nextStart: cursor, nextEnd: cursor };
}

function removeRawRangeCleaningEmptyMarkers(value: string, start: number, end: number): string {
  let next = value.slice(0, start) + value.slice(end);
  next = next
    .replace(/\*\*\*\*\*\*/g, '')
    .replace(/\*\*\*\*/g, '')
    .replace(/~~~~/g, '')
    .replace(/``/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
  return next;
}

interface CanvasTextSelectionState {
  rawStart: number;
  rawEnd: number;
  selectedPlain: string;
  anchorRect: { top: number; bottom: number; left: number; width: number };
}

function computePopoverCoords(
  anchorRect: { top: number; bottom: number; left: number; width: number },
  barWidth: number,
  barHeight: number,
  slideRect: DOMRect | null,
  textAlign?: string,
  topExtraGap: number = 0
): { top: number; left: number; placement: 'top' | 'bottom' } {
  const gap = 8;
  const topGap = gap + topExtraGap;
  const topBoundary = slideRect ? Math.max(slideRect.top, 8) : 8;
  const roomAbove = anchorRect.top - topBoundary;
  const placeBelow = roomAbove < barHeight + topGap + 6;

  let top = placeBelow ? anchorRect.bottom + gap : anchorRect.top - barHeight - topGap;
  top = Math.max(8, Math.min(top, window.innerHeight - barHeight - 8));

  let idealLeft = anchorRect.left + (anchorRect.width - barWidth) / 2;
  if (textAlign === 'left') {
    idealLeft = anchorRect.left;
  } else if (textAlign === 'right') {
    idealLeft = anchorRect.left + anchorRect.width - barWidth;
  }
  const left = Math.max(8, Math.min(idealLeft, window.innerWidth - barWidth - 8));
  return { top, left, placement: placeBelow ? 'bottom' : 'top' };
}

function InlineEditableText({
  rawText,
  fieldHint,
  editable = false,
  singleLine = false,
  className = '',
  onCommit,
  onNotify,
  children,
}: InlineEditableTextProps) {
  const { slideIndex, onCursorTargetChange } = useContext(SlideCursorContext);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(() => toEditorDraft(rawText));
  const [selectionRange, setSelectionRange] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
  const [barPos, setBarPos] = useState<{ top: number; left: number; placement: 'top' | 'bottom' } | null>(null);
  const [canvasSelection, setCanvasSelection] = useState<CanvasTextSelectionState | null>(null);
  const [selectionBarPos, setSelectionBarPos] = useState<{ top: number; left: number; placement: 'top' | 'bottom' } | null>(null);

  const spanRef = useRef<HTMLSpanElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const miniBarRef = useRef<HTMLDivElement>(null);
  const selectionBarRef = useRef<HTMLDivElement>(null);
  const skipBlurRef = useRef(false);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(toEditorDraft(rawText));
    }
  }, [rawText, isEditing]);

  const updateMiniBarPosition = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const taRect = ta.getBoundingClientRect();
    const slideEl = ta.closest('[data-slide-renderer]') as HTMLElement | null;
    const slideRect = slideEl?.getBoundingClientRect() ?? null;
    const barWidth = miniBarRef.current?.offsetWidth || 260;
    const barHeight = miniBarRef.current?.offsetHeight || 34;
    const computedAlign = window.getComputedStyle(ta).textAlign;
    setBarPos(computePopoverCoords(taRect, barWidth, barHeight, slideRect, computedAlign));
  }, []);

  useLayoutEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${el.scrollHeight}px`;

    const pending = pendingSelectionRef.current;
    if (pending) {
      pendingSelectionRef.current = null;
      el.focus({ preventScroll: true });
      try {
        el.setSelectionRange(pending.start, pending.end);
      } catch (_) {}
      setSelectionRange(pending);
    }

    updateMiniBarPosition();
  }, [isEditing, draft, updateMiniBarPosition]);

  useEffect(() => {
    if (!isEditing) {
      setBarPos(null);
      return;
    }
    setCanvasSelection(null);
    setSelectionBarPos(null);

    const el = textareaRef.current;
    if (el) {
      el.focus({ preventScroll: true });
      const len = el.value.length;
      try {
        el.setSelectionRange(len, len);
      } catch (_) {}
      setSelectionRange({ start: len, end: len });
    }

    const handleReposition = () => updateMiniBarPosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isEditing, updateMiniBarPosition]);

  // Mouse / keyboard DOM text selection detection while NOT in textarea edit mode
  const syncCanvasSelection = useCallback(() => {
    if (!editable || isEditing) return;
    const span = spanRef.current;
    if (!span) return;

    const activeEl = document.activeElement as HTMLElement | null;
    if (
      activeEl &&
      (activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl.isContentEditable)
    ) {
      setCanvasSelection(null);
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      setCanvasSelection(null);
      return;
    }

    const anchorNode = sel.anchorNode;
    const focusNode = sel.focusNode;
    if (!anchorNode || !focusNode || !span.contains(anchorNode) || !span.contains(focusNode)) {
      setCanvasSelection(null);
      return;
    }

    if (sel.isCollapsed) {
      try {
        const caretRange = sel.getRangeAt(0);
        const preRange = document.createRange();
        preRange.selectNodeContents(span);
        preRange.setEnd(caretRange.startContainer, caretRange.startOffset);
        const plainOffset = preRange.toString().length;
        const rawOffset = mapRenderedOffsetToRawOffset(rawText, plainOffset);
        onCursorTargetChange?.({
          source: 'canvas-field',
          slideIdx: slideIndex,
          rawText,
          fieldHint,
          start: rawOffset,
          end: rawOffset,
        });
      } catch (_) {}
      setCanvasSelection(null);
      return;
    }

    const selectedPlain = sel.toString();
    if (!selectedPlain || !selectedPlain.trim()) {
      setCanvasSelection(null);
      return;
    }

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setCanvasSelection(null);
      return;
    }

    const preRange = document.createRange();
    preRange.selectNodeContents(span);
    preRange.setEnd(range.startContainer, range.startOffset);
    const plainStart = preRange.toString().length;
    const plainEnd = plainStart + selectedPlain.length;

    const mapped = mapRenderedRangeToRawRange(rawText, plainStart, plainEnd);
    if (!mapped) {
      setCanvasSelection(null);
      return;
    }

    onCursorTargetChange?.({
      source: 'canvas-field',
      slideIdx: slideIndex,
      rawText,
      fieldHint,
      start: mapped.start,
      end: mapped.end,
    });

    setCanvasSelection({
      rawStart: mapped.start,
      rawEnd: mapped.end,
      selectedPlain,
      anchorRect: {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
      },
    });
  }, [editable, isEditing, rawText, slideIndex, fieldHint, onCursorTargetChange]);

  useEffect(() => {
    if (!editable || isEditing) {
      setCanvasSelection(null);
      setSelectionBarPos(null);
      return;
    }
    const handleSync = () => syncCanvasSelection();
    document.addEventListener('selectionchange', handleSync);
    document.addEventListener('mouseup', handleSync);
    document.addEventListener('keyup', handleSync);
    return () => {
      document.removeEventListener('selectionchange', handleSync);
      document.removeEventListener('mouseup', handleSync);
      document.removeEventListener('keyup', handleSync);
    };
  }, [editable, isEditing, syncCanvasSelection]);

  useLayoutEffect(() => {
    if (!canvasSelection || isEditing) {
      setSelectionBarPos(null);
      return;
    }
    const span = spanRef.current;
    const slideEl = span?.closest('[data-slide-renderer]') as HTMLElement | null;
    const slideRect = slideEl?.getBoundingClientRect() ?? null;
    const barWidth = selectionBarRef.current?.offsetWidth || 260;
    const barHeight = selectionBarRef.current?.offsetHeight || 34;
    setSelectionBarPos(computePopoverCoords(canvasSelection.anchorRect, barWidth, barHeight, slideRect));
  }, [canvasSelection, isEditing]);

  // Direct symbol insertion inside an open inline textarea
  useEffect(() => {
    if (!editable || !isEditing) return;
    const handleInsertSymbolEvent = (ev: Event) => {
      const customEv = ev as CustomEvent<{ token?: string }>;
      const token = customEv.detail?.token;
      const ta = textareaRef.current;
      if (!token || !ta) return;
      ev.preventDefault();
      const start = ta.selectionStart ?? selectionRange.start;
      const end = ta.selectionEnd ?? selectionRange.end;
      const nextValue = draft.slice(0, start) + token + draft.slice(end);
      const nextCursor = start + token.length;
      pendingSelectionRef.current = { start: nextCursor, end: nextCursor };
      setDraft(nextValue);
      onCursorTargetChange?.({
        source: 'canvas-field',
        slideIdx: slideIndex,
        rawText: nextValue,
        fieldHint,
        start: nextCursor,
        end: nextCursor,
      });
    };
    window.addEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
    return () => window.removeEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
  }, [editable, isEditing, draft, selectionRange, slideIndex, fieldHint, onCursorTargetChange]);

  const applyFormatOnCanvasSelection = useCallback(
    (marker: InlineWrapMarker) => {
      if (!canvasSelection || !onCommit) return;
      const { nextValue } = toggleMarkdownWrap(
        rawText,
        canvasSelection.rawStart,
        canvasSelection.rawEnd,
        marker
      );
      window.getSelection()?.removeAllRanges();
      setCanvasSelection(null);
      if (nextValue.trim() && nextValue.trim() !== rawText.trim()) {
        onCommit(rawText, nextValue, fieldHint);
      }
    },
    [canvasSelection, onCommit, rawText, fieldHint]
  );

  const handleCopyCanvasSelection = useCallback(async () => {
    if (!canvasSelection) return;
    await writeTextToAppClipboard(canvasSelection.selectedPlain);
    onNotify?.('success', '선택한 텍스트가 클립보드에 복사되었습니다.', '텍스트 복사');
  }, [canvasSelection, onNotify]);

  const handleCutCanvasSelection = useCallback(async () => {
    if (!canvasSelection || !onCommit) return;
    await writeTextToAppClipboard(canvasSelection.selectedPlain);
    const nextRaw = removeRawRangeCleaningEmptyMarkers(
      rawText,
      canvasSelection.rawStart,
      canvasSelection.rawEnd
    );
    window.getSelection()?.removeAllRanges();
    setCanvasSelection(null);
    if (!nextRaw) {
      onNotify?.('info', '텍스트가 복사되었습니다. 제목이나 본문 전체를 비울 수 없어 직접 편집으로 변경하세요.', '텍스트 복사');
      return;
    }
    onCommit(rawText, nextRaw, fieldHint);
    onNotify?.('info', '선택한 텍스트를 잘라내었습니다.', '텍스트 자르기');
  }, [canvasSelection, onCommit, rawText, fieldHint, onNotify]);

  const handlePasteCanvasSelection = useCallback(async () => {
    if (!canvasSelection || !onCommit) return;
    const clipText = await readTextFromAppClipboard();
    if (!clipText) {
      onNotify?.('info', '붙여넣을 텍스트가 클립보드에 없습니다.', '클립보드 비어 있음');
      return;
    }
    const cleanInsert = singleLine ? clipText.replace(/\r?\n/g, ' ') : clipText.replace(/\r?\n/g, ' <br> ');
    const nextRaw =
      rawText.slice(0, canvasSelection.rawStart) +
      cleanInsert +
      rawText.slice(canvasSelection.rawEnd);
    window.getSelection()?.removeAllRanges();
    setCanvasSelection(null);
    if (nextRaw.trim() && nextRaw.trim() !== rawText.trim()) {
      onCommit(rawText, nextRaw, fieldHint);
      onNotify?.('success', '클립보드 텍스트를 붙여넣었습니다.', '붙여넣기');
    }
  }, [canvasSelection, onCommit, singleLine, rawText, fieldHint, onNotify]);

  // Keyboard shortcuts when canvas text is selected without opening textarea
  useEffect(() => {
    if (!canvasSelection || isEditing) return;
    const handleSelectionKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        window.getSelection()?.removeAllRanges();
        setCanvasSelection(null);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'b') {
          e.preventDefault();
          e.stopPropagation();
          applyFormatOnCanvasSelection('**');
        } else if (lower === 'i') {
          e.preventDefault();
          e.stopPropagation();
          applyFormatOnCanvasSelection('*');
        } else if (lower === 'c') {
          void writeTextToAppClipboard(canvasSelection.selectedPlain);
        } else if (lower === 'x') {
          e.preventDefault();
          e.stopPropagation();
          void handleCutCanvasSelection();
        } else if (lower === 'v') {
          e.preventDefault();
          e.stopPropagation();
          void handlePasteCanvasSelection();
        }
      }
    };
    window.addEventListener('keydown', handleSelectionKeyDown, true);
    return () => window.removeEventListener('keydown', handleSelectionKeyDown, true);
  }, [
    canvasSelection,
    isEditing,
    applyFormatOnCanvasSelection,
    handleCutCanvasSelection,
    handlePasteCanvasSelection,
  ]);

  if (!editable || !onCommit || !rawText.trim()) {
    return <>{children}</>;
  }

  const syncSelectionFromTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    setSelectionRange({ start, end });
    onCursorTargetChange?.({
      source: 'canvas-field',
      slideIdx: slideIndex,
      rawText: el.value,
      fieldHint,
      start,
      end,
    });
    updateMiniBarPosition();
  };

  const applyWrapFormat = (marker: InlineWrapMarker) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const { nextValue, nextStart, nextEnd } = toggleMarkdownWrap(draft, start, end, marker);
    pendingSelectionRef.current = { start: nextStart, end: nextEnd };
    setDraft(nextValue);
  };

  const applyLineBreakInsert = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const { nextValue, nextStart, nextEnd } = insertExplicitBreakToken(draft, start, end);
    pendingSelectionRef.current = { start: nextStart, end: nextEnd };
    setDraft(nextValue);
  };

  const handleCopyInTextarea = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const targetText = end > start ? draft.slice(start, end) : draft;
    await writeTextToAppClipboard(targetText);
    onNotify?.('success', '텍스트가 복사되었습니다.', '복사');
  };

  const handleCutInTextarea = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    if (end <= start) {
      await writeTextToAppClipboard(draft);
      pendingSelectionRef.current = { start: 0, end: 0 };
      setDraft('');
      onNotify?.('info', '텍스트 전체를 잘라내었습니다.', '자르기');
      return;
    }
    const targetText = draft.slice(start, end);
    await writeTextToAppClipboard(targetText);
    const nextValue = draft.slice(0, start) + draft.slice(end);
    pendingSelectionRef.current = { start, end: start };
    setDraft(nextValue);
    onNotify?.('info', '선택한 텍스트를 잘라내었습니다.', '자르기');
  };

  const handlePasteInTextarea = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const clipText = await readTextFromAppClipboard();
    if (!clipText) {
      onNotify?.('info', '붙여넣을 텍스트가 클립보드에 없습니다.', '클립보드 비어 있음');
      return;
    }
    const start = el.selectionStart ?? selectionRange.start;
    const end = el.selectionEnd ?? selectionRange.end;
    const normalizedClip = singleLine ? clipText.replace(/\r?\n/g, ' ') : clipText;
    const nextValue = draft.slice(0, start) + normalizedClip + draft.slice(end);
    const nextCursor = start + normalizedClip.length;
    pendingSelectionRef.current = { start: nextCursor, end: nextCursor };
    setDraft(nextValue);
  };

  const commitEdit = (explicitDraftValue?: string) => {
    const sourceVal = explicitDraftValue !== undefined ? explicitDraftValue : draft;
    const trimmedNext = sourceVal.trim();
    const initialDraft = toEditorDraft(rawText).trim();
    setIsEditing(false);
    if (trimmedNext && trimmedNext !== initialDraft) {
      const breakToken = /\\\\/.test(rawText) && !/<br/i.test(rawText) ? ' \\\\ ' : ' <br> ';
      const shouldConvertNewlines = singleLine || fieldHint !== 'quote';
      const normalized = shouldConvertNewlines
        ? trimmedNext.replace(/[ \t]*\r?\n[ \t]*/g, breakToken)
        : trimmedNext;
      onCommit(rawText, normalized, fieldHint);
    } else {
      setDraft(toEditorDraft(rawText));
    }
  };

  const cancelEdit = () => {
    skipBlurRef.current = true;
    setDraft(toEditorDraft(rawText));
    setIsEditing(false);
  };

  const activeSource = isEditing ? draft : rawText;
  const activeStart = isEditing ? selectionRange.start : (canvasSelection?.rawStart ?? 0);
  const activeEnd = isEditing ? selectionRange.end : (canvasSelection?.rawEnd ?? 0);
  const hasRangeForCheck = isEditing || Boolean(canvasSelection);

  const isBoldActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '**') !== null;
  const isItalicActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '*') !== null;
  const isStrikeActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '~~') !== null;
  const isCodeActive = hasRangeForCheck && isSelectionWrappedWith(activeSource, activeStart, activeEnd, '`') !== null;

  const bubbleBtnCls = (active: boolean = false) =>
    `w-7 h-6 rounded-[3px] flex items-center justify-center transition-colors cursor-pointer ${
      active
        ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
        : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)]'
    }`;

  if (isEditing) {
    return (
      <>
        <textarea
          ref={textareaRef}
          data-inline-slide-editor="true"
          rows={1}
          value={draft}
          onFocus={() => syncSelectionFromTextarea()}
          onChange={(e) => {
            const nextVal = e.target.value;
            const start = e.target.selectionStart ?? 0;
            const end = e.target.selectionEnd ?? 0;
            setDraft(nextVal);
            setSelectionRange({ start, end });
            onCursorTargetChange?.({
              source: 'canvas-field',
              slideIdx: slideIndex,
              rawText: nextVal,
              fieldHint,
              start,
              end,
            });
          }}
          onSelect={syncSelectionFromTextarea}
          onKeyUp={syncSelectionFromTextarea}
          onMouseUp={syncSelectionFromTextarea}
          onClick={(e) => {
            e.stopPropagation();
            syncSelectionFromTextarea();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onBlur={(e) => {
            if (skipBlurRef.current) {
              skipBlurRef.current = false;
              return;
            }
            const nextTarget = e.relatedTarget as Node | null;
            if (nextTarget && miniBarRef.current?.contains(nextTarget)) {
              return;
            }
            commitEdit();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.nativeEvent.isComposing) return;
            if ((e.metaKey || e.ctrlKey) && !e.altKey) {
              const lower = e.key.toLowerCase();
              if (lower === 'b') {
                e.preventDefault();
                applyWrapFormat('**');
                return;
              }
              if (lower === 'i') {
                e.preventDefault();
                applyWrapFormat('*');
                return;
              }
              if (lower === 'e') {
                e.preventDefault();
                applyWrapFormat('`');
                return;
              }
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              cancelEdit();
              return;
            }
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              skipBlurRef.current = true;
              commitEdit();
              return;
            }
            if (singleLine && e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              skipBlurRef.current = true;
              commitEdit();
            }
          }}
          style={{
            font: 'inherit',
            fontSize: 'inherit',
            fontFamily: 'inherit',
            fontWeight: 'inherit',
            fontStyle: 'inherit',
            lineHeight: 'inherit',
            letterSpacing: 'inherit',
            textAlign: 'inherit',
            color: 'inherit',
            overflowWrap: 'break-word',
          }}
          className={`w-full block bg-transparent border-0 p-0 m-0 resize-none overflow-hidden focus:outline-none ring-1 ring-current/25 rounded-[3px] break-keep whitespace-pre-wrap ${className}`}
          aria-label="슬라이드 텍스트 직접 편집"
        />
        {typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={miniBarRef}
              data-inline-slide-editor="true"
              role="toolbar"
              aria-label="슬라이드 텍스트 인라인 서식 도구"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                top: barPos ? `${barPos.top}px` : '-9999px',
                left: barPos ? `${barPos.left}px` : '-9999px',
                visibility: barPos ? 'visible' : 'hidden',
                zIndex: 9999,
              }}
              className="flex items-center gap-0.5 px-1.5 py-1 rounded-[3px] bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.22)] select-none whitespace-nowrap"
            >
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('**')}
                title="굵게 (**...**, Cmd/Ctrl+B)"
                aria-label="굵게"
                aria-pressed={isBoldActive}
                className={bubbleBtnCls(isBoldActive)}
              >
                <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('*')}
                title="기울임 (*...*, Cmd/Ctrl+I)"
                aria-label="기울임"
                aria-pressed={isItalicActive}
                className={bubbleBtnCls(isItalicActive)}
              >
                <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('~~')}
                title="취소선 (~~...~~)"
                aria-label="취소선"
                aria-pressed={isStrikeActive}
                className={bubbleBtnCls(isStrikeActive)}
              >
                <Strikethrough className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyWrapFormat('`')}
                title="인라인 코드 (`...`, Cmd/Ctrl+E)"
                aria-label="인라인 코드"
                aria-pressed={isCodeActive}
                className={bubbleBtnCls(isCodeActive)}
              >
                <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={applyLineBreakInsert}
                title="줄바꿈 (<br>, Shift+Enter)"
                aria-label="줄바꿈 삽입"
                className={bubbleBtnCls(false)}
              >
                <CornerDownLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>

              <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleCopyInTextarea()}
                title="복사 (Cmd/Ctrl+C)"
                aria-label="텍스트 복사"
                className={bubbleBtnCls(false)}
              >
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleCutInTextarea()}
                title="자르기 (Cmd/Ctrl+X)"
                aria-label="텍스트 자르기"
                className={bubbleBtnCls(false)}
              >
                <Scissors className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handlePasteInTextarea()}
                title="붙여넣기 (Cmd/Ctrl+V)"
                aria-label="텍스트 붙여넣기"
                className={bubbleBtnCls(false)}
              >
                <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>

              <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  skipBlurRef.current = true;
                  commitEdit();
                }}
                title={singleLine ? '적용 (Enter)' : '적용 (Cmd/Ctrl+Enter)'}
                aria-label="적용"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-accent)] hover:bg-[var(--studio-accent-soft)] transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={cancelEdit}
                title="취소 (Esc)"
                aria-label="편집 취소"
                className="w-7 h-6 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>,
            document.body
          )}
      </>
    );
  }

  return (
    <>
      <span
        ref={spanRef}
        data-inline-text-span="true"
        onMouseUp={() => syncCanvasSelection()}
        onClick={() => syncCanvasSelection()}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement)?.closest('a')) return;
          e.stopPropagation();
          window.getSelection()?.removeAllRanges();
          setCanvasSelection(null);
          skipBlurRef.current = false;
          setDraft(toEditorDraft(rawText));
          setIsEditing(true);
        }}
        title="클릭/드래그 선택 또는 더블클릭하여 직접 편집"
        className={`cursor-text rounded-[3px] transition-colors hover:bg-current/[0.04] hover:ring-1 hover:ring-current/20 break-keep ${className}`}
      >
        {children}
      </span>
      {canvasSelection &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={selectionBarRef}
            data-inline-slide-editor="true"
            role="toolbar"
            aria-label="선택 텍스트 빠른 서식 및 편집 도구"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: selectionBarPos ? `${selectionBarPos.top}px` : '-9999px',
              left: selectionBarPos ? `${selectionBarPos.left}px` : '-9999px',
              visibility: selectionBarPos ? 'visible' : 'hidden',
              zIndex: 9999,
            }}
            className="flex items-center gap-0.5 px-1.5 py-1 rounded-[3px] bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.22)] select-none whitespace-nowrap"
          >
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('**')}
              title="굵게 (**...**, Cmd/Ctrl+B)"
              aria-label="굵게"
              aria-pressed={isBoldActive}
              className={bubbleBtnCls(isBoldActive)}
            >
              <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('*')}
              title="기울임 (*...*, Cmd/Ctrl+I)"
              aria-label="기울임"
              aria-pressed={isItalicActive}
              className={bubbleBtnCls(isItalicActive)}
            >
              <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('~~')}
              title="취소선 (~~...~~)"
              aria-label="취소선"
              aria-pressed={isStrikeActive}
              className={bubbleBtnCls(isStrikeActive)}
            >
              <Strikethrough className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyFormatOnCanvasSelection('`')}
              title="인라인 코드 (`...`)"
              aria-label="인라인 코드"
              aria-pressed={isCodeActive}
              className={bubbleBtnCls(isCodeActive)}
            >
              <Code2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>

            <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void handleCopyCanvasSelection()}
              title="복사 (Cmd/Ctrl+C)"
              aria-label="텍스트 복사"
              className={bubbleBtnCls(false)}
            >
              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void handleCutCanvasSelection()}
              title="자르기 (Cmd/Ctrl+X)"
              aria-label="텍스트 자르기"
              className={bubbleBtnCls(false)}
            >
              <Scissors className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void handlePasteCanvasSelection()}
              title="붙여넣기 (Cmd/Ctrl+V)"
              aria-label="텍스트 붙여넣기"
              className={bubbleBtnCls(false)}
            >
              <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>

            <span className="w-px h-3.5 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                window.getSelection()?.removeAllRanges();
                setCanvasSelection(null);
                skipBlurRef.current = false;
                setDraft(toEditorDraft(rawText));
                setIsEditing(true);
              }}
              title="전체 텍스트 편집"
              aria-label="직접 편집"
              className={bubbleBtnCls(false)}
            >
              <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                window.getSelection()?.removeAllRanges();
                setCanvasSelection(null);
              }}
              title="선택 해제 (Esc)"
              aria-label="선택 해제"
              className={bubbleBtnCls(false)}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>,
          document.body
        )}
    </>
  );
}

interface InlineTableCellProps {
  value: string;
  rowIdx: number;
  colIdx: number;
  totalRows: number;
  totalCols: number;
  isEditing: boolean;
  editable: boolean;
  className: string;
  onStartEdit: (rowIdx: number, colIdx: number) => void;
  onStopEdit: (rowIdx: number, colIdx: number) => void;
  onNavigateCell: (nextRow: number, nextCol: number) => void;
  onChangeValue: (rowIdx: number, colIdx: number, nextValue: string) => void;
  children: React.ReactNode;
}

function InlineTableCell({
  value,
  rowIdx,
  colIdx,
  totalRows,
  totalCols,
  isEditing,
  editable,
  className,
  onStartEdit,
  onStopEdit,
  onNavigateCell,
  onChangeValue,
  children,
}: InlineTableCellProps) {
  const { slideIndex, onCursorTargetChange } = useContext(SlideCursorContext);
  const [draft, setDraft] = useState(() => toEditorDraft(value));
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const initialValueRef = useRef(value);
  const skipBlurRef = useRef(false);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(null);

  useEffect(() => {
    if (isEditing) {
      initialValueRef.current = value;
      setDraft(toEditorDraft(value));
      skipBlurRef.current = false;
    } else {
      setDraft(toEditorDraft(value));
    }
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) {
      setDraft(toEditorDraft(value));
    }
  }, [value, isEditing]);

  useLayoutEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
    onCursorTargetChange?.({
      source: 'canvas-table-cell',
      slideIdx: slideIndex,
      rowIdx,
      colIdx,
      cellRaw: el.value,
      start: len,
      end: len,
    });
  }, [isEditing]);

  useLayoutEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (!el) return;
    if (pendingSelectionRef.current) {
      const p = pendingSelectionRef.current;
      pendingSelectionRef.current = null;
      el.focus();
      try {
        el.setSelectionRange(p.start, p.end);
      } catch (_) {}
    }
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, isEditing]);

  useEffect(() => {
    if (!editable || !isEditing) return;
    const handleInsertSymbolEvent = (ev: Event) => {
      const customEv = ev as CustomEvent<{ token?: string }>;
      const token = customEv.detail?.token;
      const el = textareaRef.current;
      if (!token || !el) return;
      ev.preventDefault();
      const start = el.selectionStart ?? draft.length;
      const end = el.selectionEnd ?? draft.length;
      const nextVal = draft.slice(0, start) + token + draft.slice(end);
      const nextCursor = start + token.length;
      pendingSelectionRef.current = { start: nextCursor, end: nextCursor };
      setDraft(nextVal);
      onChangeValue(rowIdx, colIdx, nextVal);
      onCursorTargetChange?.({
        source: 'canvas-table-cell',
        slideIdx: slideIndex,
        rowIdx,
        colIdx,
        cellRaw: nextVal,
        start: nextCursor,
        end: nextCursor,
      });
    };
    window.addEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
    return () => window.removeEventListener('atelier-insert-symbol', handleInsertSymbolEvent);
  }, [editable, isEditing, draft, slideIndex, rowIdx, colIdx, onChangeValue, onCursorTargetChange]);

  const reportCellCursor = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    onCursorTargetChange?.({
      source: 'canvas-table-cell',
      slideIdx: slideIndex,
      rowIdx,
      colIdx,
      cellRaw: el.value,
      start,
      end,
    });
  };

  return (
    <td
      onClick={(e) => {
        if (!editable) return;
        if ((e.target as HTMLElement)?.closest('a')) return;
        e.stopPropagation();
        if (!isEditing) {
          onStartEdit(rowIdx, colIdx);
        }
      }}
      title={editable && !isEditing ? '클릭하여 셀 직접 편집 (Tab: 다음 셀, Enter: 완료)' : undefined}
      className={`${className} ${
        editable && !isEditing
          ? 'cursor-text hover:bg-current/[0.04] hover:ring-1 hover:ring-inset hover:ring-current/20 rounded-[2px] transition-colors'
          : isEditing
          ? 'bg-current/[0.05] ring-1 ring-inset ring-current/40 rounded-[2px]'
          : ''
      }`}
    >
      {isEditing ? (
        <textarea
          ref={textareaRef}
          data-inline-slide-editor="true"
          rows={1}
          value={draft}
          onChange={(e) => {
            const nextVal = e.target.value;
            setDraft(nextVal);
            onChangeValue(rowIdx, colIdx, nextVal);
            onCursorTargetChange?.({
              source: 'canvas-table-cell',
              slideIdx: slideIndex,
              rowIdx,
              colIdx,
              cellRaw: nextVal,
              start: e.target.selectionStart ?? nextVal.length,
              end: e.target.selectionEnd ?? nextVal.length,
            });
          }}
          onSelect={reportCellCursor}
          onKeyUp={reportCellCursor}
          onMouseUp={reportCellCursor}
          onClick={(e) => {
            e.stopPropagation();
            reportCellCursor();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onBlur={() => {
            if (skipBlurRef.current) {
              skipBlurRef.current = false;
              return;
            }
            onStopEdit(rowIdx, colIdx);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Escape') {
              e.preventDefault();
              skipBlurRef.current = true;
              onChangeValue(rowIdx, colIdx, initialValueRef.current);
              onStopEdit(rowIdx, colIdx);
              return;
            }
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              skipBlurRef.current = true;
              onStopEdit(rowIdx, colIdx);
              return;
            }
            if (e.key === 'Tab') {
              e.preventDefault();
              skipBlurRef.current = true;
              if (!e.shiftKey) {
                if (colIdx + 1 < totalCols) {
                  onNavigateCell(rowIdx, colIdx + 1);
                } else if (rowIdx + 1 < totalRows) {
                  onNavigateCell(rowIdx + 1, 0);
                } else {
                  onStopEdit(rowIdx, colIdx);
                }
              } else {
                if (colIdx - 1 >= 0) {
                  onNavigateCell(rowIdx, colIdx - 1);
                } else if (rowIdx - 1 >= 0) {
                  onNavigateCell(rowIdx - 1, totalCols - 1);
                } else {
                  onStopEdit(rowIdx, colIdx);
                }
              }
            }
          }}
          style={{
            font: 'inherit',
            fontSize: 'inherit',
            fontFamily: 'inherit',
            fontWeight: 'inherit',
            lineHeight: 'inherit',
            letterSpacing: 'inherit',
            color: 'inherit',
            overflowWrap: 'break-word',
          }}
          className="w-full block bg-transparent border-0 p-0 m-0 resize-none overflow-hidden focus:outline-none break-keep whitespace-pre-wrap"
          aria-label={`${rowIdx + 1}행 ${colIdx + 1}열 데이터 셀 편집`}
        />
      ) : value.trim() ? (
        children
      ) : editable ? (
        <span className="opacity-25 select-none">—</span>
      ) : null}
    </td>
  );
}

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
  const wrapEditable = (
    rawText: string,
    node: React.ReactNode,
    opts?: { fieldHint?: SlideTextFieldHint; singleLine?: boolean; className?: string }
  ) => (
    <InlineEditableText
      rawText={rawText}
      fieldHint={opts?.fieldHint}
      editable={editable}
      singleLine={opts?.singleLine}
      className={opts?.className}
      onCommit={onInlineEdit}
      onNotify={onNotify}
    >
      {node}
    </InlineEditableText>
  );

  // 슬라이드 내 텍스트 밀도 자동 감지 (오버플로우 방지)
  const totalCharCount = (slide.title + (slide.subtitle || '') + slide.content.join(' ') + slide.items.join(' ')).length;
  const totalItems = slide.items.length + slide.content.length;
  const densityFactor = 
    totalCharCount > 500 || totalItems > 8 ? 0.76 :
    totalCharCount > 320 || totalItems > 5 ? 0.86 :
    totalCharCount > 200 ? 0.94 :
    1.0;

  const getFontSize = (baseSize: number) => {
    const mult =
      slide.fontSize === 'large'
      ? 1.18
      : slide.fontSize === 'xl'
      ? 1.38
      : slide.fontSize === 'xxl'
      ? 1.6
      : 1.0;
    const scaledBase = Math.round(baseSize * mult * densityFactor);
    return `clamp(${Math.round(scaledBase * 0.5)}px, ${scaledBase}px, ${Math.round(scaledBase * 1.5)}px)`;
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
            <SlideIconSvg id={slide.icon!} size={isCover ? 30 : 22} strokeWidth={1.4} />
          </div>
        )}
        {showBadge && (
          <div className={`flex items-center gap-2.5 text-[13px] tracking-[0.18em] uppercase font-medium opacity-85 ${currentTheme.accent}`} style={{ fontFamily: bodyFontFamily }}>
            <span
              className="w-5 h-[2px] inline-block shrink-0"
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
    const headerTextSize = isDense ? 'text-[16px]' : 'text-[18px]';
    const cellTextSize = isDense ? 'text-[19px]' : 'text-[22px]';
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
                  const canEditCells = Boolean(editable && onEditTableCell);
                  const isCellEditing = Boolean(
                    canEditCells &&
                      editingTableCell?.rowIdx === rIdx &&
                      editingTableCell?.colIdx === cIdx
                  );
                  return (
                    <InlineTableCell
                      key={cIdx}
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

    // 0-0A. 구조화된 프로세스 다이어그램 (process: 단계별 흐름 3~5단계)
    if (slide.type === 'process' || slide.layoutPreset === 'process') {
      const steps = parseDiagramEntries(slide.items, slide.content, 5);
      const extraNotes = slide.items.length > 0
        ? slide.content.filter(c => !c.match(/^!\[(.*?)\]\s*\((.*?)\)$/) && !c.startsWith('<!--'))
        : [];

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-68 font-normal leading-[1.72] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(25), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true }
                )}
              </p>
            )}
          </div>

          <div className="flex-1 w-full flex flex-col justify-center my-auto py-4 text-left">
            {steps.length === 0 ? (
              <div className="border-y border-current/15 py-12 text-center opacity-60 text-[20px]" style={{ fontFamily: bodyFontFamily }}>
                <code className="font-mono text-[17px] border-b border-current/25 px-1.5 py-0.5">- 단계명 : 핵심 설명</code> 형식으로 3~5개 항목을 입력하면 단계별 흐름이 생성됩니다.
              </div>
            ) : (
              <div className="w-full flex items-stretch gap-3">
                {steps.map((step, sIdx) => (
                  <React.Fragment key={sIdx}>
                    <div className="flex-1 min-w-0 border-t border-current/20 pt-6 flex flex-col justify-start">
                      <div className="flex items-center justify-between mb-4">
                        <span className={`font-mono text-[13px] tracking-[0.2em] tabular-nums font-semibold opacity-80 ${currentTheme.accent}`}>
                          STEP {String(sIdx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="w-1.5 h-1.5 rounded-full opacity-75 shrink-0"
                          style={{ backgroundColor: accentColor }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="min-w-0">
                        {wrapEditable(
                          step.raw,
                          <div>
                            <h3
                              className={`font-semibold tracking-[-0.015em] leading-[1.32] mb-3 slide-heading ${steps.length >= 5 ? 'text-[23px]' : 'text-[26px]'}`}
                              style={{ fontFamily: headingFontFamily }}
                            >
                              {renderTextWithIcons(step.label, 22, `${currentTheme.accent} inline-block mr-1.5`)}
                            </h3>
                            {step.body && (
                              <p
                                className={`opacity-80 leading-[1.74] tracking-[0.008em] ${steps.length >= 5 ? 'text-[17px]' : 'text-[19px]'}`}
                                style={{ fontFamily: bodyFontFamily }}
                              >
                                {renderContentWithLinks(step.body, currentTheme, onNavigateToSlide)}
                              </p>
                            )}
                          </div>,
                          { fieldHint: step.fromItem ? 'item' : 'content' }
                        )}
                      </div>
                    </div>
                    {sIdx < steps.length - 1 && (
                      <div
                        className={`shrink-0 flex items-start pt-[22px] px-1 opacity-45 select-none ${currentTheme.accent}`}
                        aria-hidden="true"
                      >
                        <svg width="24" height="16" viewBox="0 0 24 16" fill="none">
                          <path d="M2 8h18m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
            {slide.table && <div className="mt-6">{renderEditorialTable(slide.table, true)}</div>}
          </div>

          {extraNotes.length > 0 && (
            <div className="w-full pt-5 border-t border-current/12 flex flex-wrap gap-x-8 gap-y-2 opacity-68 text-[18px] leading-[1.65]" style={{ fontFamily: bodyFontFamily }}>
              {extraNotes.map((n, nIdx) => (
                <p key={nIdx}>
                  {wrapEditable(n, renderContentWithLinks(n, currentTheme, onNavigateToSlide), { fieldHint: 'content' })}
                </p>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 0-0B. 구조화된 타임라인 다이어그램 (timeline: 연혁/일정 `시기: 내용`)
    if (slide.type === 'timeline' || slide.layoutPreset === 'timeline') {
      const entries = parseDiagramEntries(slide.items, slide.content);
      const isHorizontal = entries.length > 0 && entries.length <= 4;

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-68 font-normal leading-[1.72] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(25), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true }
                )}
              </p>
            )}
          </div>

          <div className="flex-1 w-full flex flex-col justify-center my-auto py-4 text-left">
            {entries.length === 0 ? (
              <div className="border-y border-current/15 py-12 text-center opacity-60 text-[20px]" style={{ fontFamily: bodyFontFamily }}>
                <code className="font-mono text-[17px] border-b border-current/25 px-1.5 py-0.5">- 2024 : 발리 센터 개소</code> 형식으로 항목을 입력하면 타임라인이 생성됩니다.
              </div>
            ) : isHorizontal ? (
              <div className="w-full relative pt-2">
                {/* Continuous horizontal hairline axis passing cleanly through the milestone dots */}
                <div className="absolute left-0 right-0 top-[50px] h-px bg-current/20" aria-hidden="true" />
                <div
                  className="w-full grid gap-10"
                  style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }}
                >
                  {entries.map((entry, eIdx) => {
                    const period = entry.body ? entry.label : String(eIdx + 1).padStart(2, '0');
                    const detail = entry.body || entry.label;
                    return (
                      <div key={eIdx} className="min-w-0 flex flex-col">
                        <div className="h-[36px] flex items-end pb-2">
                          <span className={`font-mono text-[16px] font-semibold tracking-[0.06em] tabular-nums truncate ${currentTheme.accent}`}>
                            {period}
                          </span>
                        </div>
                        <div className="relative z-10 h-[14px] flex items-center mb-5">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: accentColor }}
                            aria-hidden="true"
                          />
                        </div>
                        <div className="w-px h-5 bg-current/18 mb-4" aria-hidden="true" />
                        <div className="min-w-0 text-[21px] leading-[1.72] opacity-88 font-normal" style={{ fontFamily: bodyFontFamily }}>
                          {wrapEditable(
                            entry.raw,
                            renderContentWithLinks(detail, currentTheme, onNavigateToSlide),
                            { fieldHint: entry.fromItem ? 'item' : 'content' }
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="w-full max-w-5xl relative pl-9 border-l border-current/20 space-y-6">
                {entries.slice(0, 7).map((entry, eIdx) => {
                  const period = entry.body ? entry.label : String(eIdx + 1).padStart(2, '0');
                  const detail = entry.body || entry.label;
                  return (
                    <div key={eIdx} className="relative grid grid-cols-12 gap-8 items-baseline">
                      <span
                        className="absolute -left-[41.5px] top-[9px] w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: accentColor }}
                        aria-hidden="true"
                      />
                      <div className={`col-span-3 font-mono text-[17px] font-semibold tracking-[0.05em] tabular-nums ${currentTheme.accent}`}>
                        {period}
                      </div>
                      <div className="col-span-9 text-[21px] leading-[1.68] opacity-88 min-w-0" style={{ fontFamily: bodyFontFamily }}>
                        {wrapEditable(
                          entry.raw,
                          renderContentWithLinks(detail, currentTheme, onNavigateToSlide),
                          { fieldHint: entry.fromItem ? 'item' : 'content' }
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {slide.table && <div className="mt-6">{renderEditorialTable(slide.table, true)}</div>}
          </div>
        </div>
      );
    }

    // 0-0C. 구조화된 2x2 매트릭스 다이어그램 (matrix: 2x2 핵심 비교)
    if (slide.type === 'matrix' || slide.layoutPreset === 'matrix') {
      const quadrants = parseDiagramEntries(slide.items, slide.content, 4);

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full mb-4">
            {renderBadge()}
            <h2 className="font-semibold mb-2 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(56), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 48, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-68 font-normal leading-[1.7] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(24), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 22, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true }
                )}
              </p>
            )}
          </div>

          <div className="flex-1 w-full grid grid-cols-2 grid-rows-2 text-left my-auto pt-2">
            {[0, 1, 2, 3].map((qIdx) => {
              const q = quadrants[qIdx];
              const borderClasses =
                qIdx === 0
                  ? 'border-r border-b border-current/15 pr-12 pb-8'
                  : qIdx === 1
                  ? 'border-b border-current/15 pl-12 pb-8'
                  : qIdx === 2
                  ? 'border-r border-current/15 pr-12 pt-8'
                  : 'pl-12 pt-8';

              return (
                <div key={qIdx} className={`flex flex-col justify-start min-w-0 ${borderClasses}`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`font-mono text-[12px] tracking-[0.22em] tabular-nums opacity-70 ${currentTheme.accent}`}>
                      {String(qIdx + 1).padStart(2, '0')} · QUADRANT
                    </span>
                  </div>
                  {q ? (
                    <div className="min-w-0">
                      {wrapEditable(
                        q.raw,
                        <div>
                          <h3
                            className="text-[28px] font-semibold tracking-[-0.015em] leading-[1.3] mb-3 slide-heading"
                            style={{ fontFamily: headingFontFamily }}
                          >
                            {renderTextWithIcons(q.label, 24, `${currentTheme.accent} inline-block mr-1.5`)}
                          </h3>
                          {q.body && (
                            <p
                              className="text-[20px] opacity-80 leading-[1.74] tracking-[0.008em]"
                              style={{ fontFamily: bodyFontFamily }}
                            >
                              {renderContentWithLinks(q.body, currentTheme, onNavigateToSlide)}
                            </p>
                          )}
                        </div>,
                        { fieldHint: q.fromItem ? 'item' : 'content' }
                      )}
                    </div>
                  ) : (
                    <span className="opacity-25 text-[20px]">—</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 0-A. 에디토리얼 매니페스토 / 대형 인용문 레이아웃 (quote / statement)
    if (slide.type === 'quote' || slide.layoutPreset === 'quote' || slide.layoutPreset === 'statement' || slide.layoutPreset === 'manifesto') {
      let quoteText = '';
      let author = '';
      const normalLines: string[] = [];
      const nonImgQuoteContent = slide.content.filter(l => !l.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgQuoteItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const quoteImages = slide.images || [];

      nonImgQuoteContent.forEach(line => {
        if (line.startsWith('> ')) {
          quoteText = (quoteText ? quoteText + '\n' : '') + line.replace(/^>\s*/, '');
        } else if (line.startsWith('— ') || line.startsWith('-- ') || line.startsWith('- ')) {
          if (!author) {
            author = line.replace(/^[—\-\s]+/, '');
          } else {
            normalLines.push(line);
          }
        } else {
          normalLines.push(line);
        }
      });

      if (!quoteText && nonImgQuoteContent.length > 0) {
        quoteText = nonImgQuoteContent.join('\n');
      }
      if (!author && nonImgQuoteItems.length > 0) {
        author = nonImgQuoteItems[0];
        if (nonImgQuoteItems.length > 1) {
          normalLines.push(...nonImgQuoteItems.slice(1));
        }
      } else if (nonImgQuoteItems.length > 0) {
        normalLines.push(...nonImgQuoteItems);
      }

      if (!quoteText && author) {
        quoteText = author;
        author = '';
      }

      const hasQuoteImage = quoteImages.length > 0;
      const quoteBodyNode = (
        <>
          {slide.category && (
            <div className="mb-10">
              <span className={`text-[14px] tracking-[0.26em] uppercase opacity-50 ${currentTheme.accent}`} style={{ fontFamily: bodyFontFamily }}>
                {slide.category}
              </span>
            </div>
          )}

          <div className="relative py-2">
            <div
              className={`w-12 h-[2px] mb-11 ${!hasQuoteImage && slideAlign === 'center' ? 'mx-auto' : !hasQuoteImage && slideAlign === 'right' ? 'ml-auto' : ''}`}
              style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
            />
            <p
              className={`italic leading-[1.42] tracking-[-0.005em] text-balance break-keep whitespace-pre-line slide-heading ${currentTheme.text}`}
              style={{ fontSize: getFontSize(hasQuoteImage ? 44 : 50), fontFamily: headingFontFamily }}
            >
              {(() => {
                const rawQuote = quoteText || slide.title;
                const cleanQuote = rawQuote.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim();
                return (
                  <>
                    “{wrapEditable(
                      rawQuote,
                      renderTextWithIcons(cleanQuote, 44, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: quoteText ? 'quote' : 'title', singleLine: !quoteText }
                    )}”
                  </>
                );
              })()}
            </p>

            {author && (
              <div className="mt-12 flex flex-wrap items-baseline gap-4">
                <span className={`text-[24px] font-sans font-medium tracking-[0.03em] break-keep ${currentTheme.accent}`}>
                  {wrapEditable(
                    author,
                    renderTextWithIcons(author, 22, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'item', singleLine: true }
                  )}
                </span>
                {slide.subtitle && (
                  <span className="text-[18px] opacity-50 font-sans tracking-[0.02em] break-keep whitespace-pre-line slide-desc">
                    — {wrapEditable(
                      slide.subtitle,
                      renderTextWithIcons(slide.subtitle, 18, `${currentTheme.accent} inline-block mr-1.5`),
                      { fieldHint: 'subtitle', singleLine: true }
                    )}
                  </span>
                )}
              </div>
            )}
          </div>

          {normalLines.length > 0 && (
            <div className="mt-12 pt-8 border-t border-current/12 space-y-3 text-[21px] leading-[1.85] opacity-72 font-sans max-w-3xl">
              {normalLines.map((nl, nIdx) => {
                if (nl.startsWith('### ')) {
                  const headingBody = nl.replace(/^###\s+/, '');
                  return (
                    <h3
                      key={nIdx}
                      className={`font-semibold text-[24px] tracking-[-0.01em] ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily }}
                    >
                      {wrapEditable(
                        headingBody,
                        renderTextWithIcons(headingBody, 22, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'heading', singleLine: true }
                      )}
                    </h3>
                  );
                }
                return (
                  <p key={nIdx}>
                    {wrapEditable(
                      nl,
                      renderTextWithIcons(nl, 20, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: 'content' }
                    )}
                  </p>
                );
              })}
            </div>
          )}
        </>
      );

      if (hasQuoteImage) {
        const isReverse = slideAlign === 'right';
        return (
          <div className={`w-full h-full flex items-center gap-16 text-left ${isReverse ? 'flex-row-reverse' : ''}`}>
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              {quoteBodyNode}
            </div>
            <div className="w-[38%] h-full max-h-[520px] flex items-center justify-center shrink-0">
              <SlideImageView
                image={quoteImages[0]}
                currentTheme={currentTheme}
                maxHeight="max-h-[500px]"
                imageClassName="object-cover"
              />
            </div>
          </div>
        );
      }

      return (
        <div className={`w-full h-full flex flex-col justify-center ${alignClass} max-w-5xl mx-auto`}>
          {quoteBodyNode}
        </div>
      );
    }

    // 0-B. 비대칭 에디토리얼 매거진 스프레드 / 룩북 컬렉션 (lookbook / grid / catalog)
    if (slide.type === 'lookbook' || slide.layoutPreset === 'lookbook' || slide.layoutPreset === 'grid' || slide.layoutPreset === 'catalog') {
      const cards: { title: string; desc: string; indexStr: string }[] = [];
      let currentCard: { title: string; desc: string; indexStr: string } | null = null;
      let cardIdx = 1;

      slide.content.forEach(line => {
        if (line.match(/^!\[(.*?)\]\s*\((.*?)\)$/)) return;
        if (line.startsWith('### ')) {
          if (currentCard) cards.push(currentCard);
          currentCard = {
            title: line.replace(/^###\s+/, ''),
            desc: '',
            indexStr: String(cardIdx++).padStart(2, '0')
          };
        } else if (currentCard) {
          currentCard.desc = (currentCard.desc ? currentCard.desc + ' ' : '') + line;
        }
      });
      if (currentCard) cards.push(currentCard);

      if (cards.length === 0) {
        slide.items.forEach((it, i) => {
          const colonIdx = it.indexOf(':');
          if (colonIdx !== -1) {
            cards.push({
              title: it.slice(0, colonIdx).trim(),
              desc: it.slice(colonIdx + 1).trim(),
              indexStr: String(i + 1).padStart(2, '0')
            });
          } else {
            cards.push({
              title: it,
              desc: '',
              indexStr: String(i + 1).padStart(2, '0')
            });
          }
        });
      }

      // 텍스트 문단만 존재하고 ### 헤더가 없던 경우에도 모든 내용을 항목 목록으로 보존
      if (cards.length === 0 && slide.content.length > 0) {
        slide.content.forEach((line) => {
          const cleanLine = line.replace(/^[-*]\s*/, '').trim();
          if (!cleanLine || cleanLine.match(/^!\[(.*?)\]\((.*?)\)$/)) return;
          const colonIdx = cleanLine.indexOf(':');
          if (colonIdx !== -1) {
            cards.push({
              title: cleanLine.slice(0, colonIdx).trim(),
              desc: cleanLine.slice(colonIdx + 1).trim(),
              indexStr: String(cards.length + 1).padStart(2, '0')
            });
          } else {
            cards.push({
              title: cleanLine.length > 36 ? cleanLine.slice(0, 36) + '...' : cleanLine,
              desc: cleanLine.length > 36 ? cleanLine : '',
              indexStr: String(cards.length + 1).padStart(2, '0')
            });
          }
        });
      }

      const leadCard = cards[0];
      const restCards = cards.slice(1);

      return (
        <div className="w-full h-full grid grid-cols-12 gap-x-16 items-stretch text-left">
          {/* Left Editorial Anchor (4/12): Title & Lead Context */}
          <div className="col-span-4 flex flex-col justify-between pr-4">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-5 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 48, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-65 font-normal leading-[1.78] tracking-[0.01em] text-[24px] break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 22, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </p>
              )}
            </div>

            <div className="pt-8 border-t border-current/14 flex items-baseline justify-between opacity-55">
              <span className="font-sans text-[12px] tracking-[0.12em]">목차 색인</span>
              <span className="font-mono text-[13px] tabular-nums">{String(cards.length).padStart(2, '0')} 항목</span>
            </div>
          </div>

          {/* Right Asymmetric Editorial Spread (8/12): Zero card boxes */}
          <div className="col-span-8 flex flex-col justify-center">
            {cards.length === 3 && leadCard ? (
              <div className="w-full flex flex-col gap-10">
                {/* Lead Feature (01) */}
                <div className="border-t border-current/18 pt-7 pb-2 grid grid-cols-12 gap-8 items-start">
                  <div className="col-span-2">
                    <span className={`font-mono text-[42px] leading-none font-light tabular-nums opacity-75 ${currentTheme.accent}`}>
                      {leadCard.indexStr}
                    </span>
                  </div>
                  <div className="col-span-10">
                    <h3 className="text-[34px] font-semibold tracking-[-0.015em] leading-[1.28] mb-3.5 slide-heading" style={{ fontFamily: headingFontFamily }}>
                      {wrapEditable(
                        leadCard.title,
                        renderTextWithIcons(leadCard.title, 28, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'heading', singleLine: true }
                      )}
                    </h3>
                    {leadCard.desc && (
                      <p className="text-[22px] opacity-80 leading-[1.8] tracking-[0.01em] max-w-3xl" style={{ fontFamily: bodyFontFamily }}>
                        {wrapEditable(
                          leadCard.desc,
                          renderTextWithIcons(leadCard.desc, 20, `${currentTheme.accent} inline-block mr-1`),
                          { fieldHint: 'content' }
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Staggered Two-Column Pair (02 & 03) */}
                <div className="grid grid-cols-2 gap-x-14">
                  {restCards.map((card, rIdx) => (
                    <div
                      key={rIdx}
                      className={`border-t border-current/12 pt-7 flex flex-col ${rIdx === 1 ? 'mt-8' : ''}`}
                    >
                      <span className={`font-mono text-[13px] tracking-[0.22em] tabular-nums opacity-60 mb-4 ${currentTheme.accent}`}>
                        {card.indexStr}
                      </span>
                      <h3 className="text-[27px] font-semibold tracking-[-0.01em] leading-[1.32] mb-3.5 slide-heading" style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          card.title,
                          renderTextWithIcons(card.title, 24, `${currentTheme.accent} inline-block mr-1`),
                          { fieldHint: 'heading', singleLine: true }
                        )}
                      </h3>
                      {card.desc && (
                        <p className="text-[19px] opacity-78 leading-[1.82] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                          {wrapEditable(
                            card.desc,
                            renderTextWithIcons(card.desc, 18, `${currentTheme.accent} inline-block mr-1`),
                            { fieldHint: 'content' }
                          )}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : cards.length === 2 ? (
              <div className="grid grid-cols-12 gap-x-12 items-start">
                <div className="col-span-7 border-t border-current/18 pt-8">
                  <span className={`font-mono text-[14px] tracking-[0.22em] tabular-nums opacity-65 block mb-5 ${currentTheme.accent}`}>
                    {cards[0].indexStr}
                  </span>
                  <h3 className="text-[36px] font-semibold tracking-[-0.015em] leading-[1.28] mb-5 slide-heading" style={{ fontFamily: headingFontFamily }}>
                    {wrapEditable(
                      cards[0].title,
                      renderTextWithIcons(cards[0].title, 30, `${currentTheme.accent} inline-block mr-1`),
                      { fieldHint: 'heading', singleLine: true }
                    )}
                  </h3>
                  {cards[0].desc && (
                    <p className="text-[22px] opacity-82 leading-[1.85] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                      {wrapEditable(
                        cards[0].desc,
                        renderTextWithIcons(cards[0].desc, 20, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  )}
                </div>
                <div className="col-span-5 border-t border-current/12 pt-8 mt-14">
                  <span className={`font-mono text-[13px] tracking-[0.22em] tabular-nums opacity-55 block mb-5 ${currentTheme.accent}`}>
                    {cards[1].indexStr}
                  </span>
                  <h3 className="text-[28px] font-semibold tracking-[-0.01em] leading-[1.32] mb-4 slide-heading" style={{ fontFamily: headingFontFamily }}>
                    {wrapEditable(
                      cards[1].title,
                      renderTextWithIcons(cards[1].title, 24, `${currentTheme.accent} inline-block mr-1`),
                      { fieldHint: 'heading', singleLine: true }
                    )}
                  </h3>
                  {cards[1].desc && (
                    <p className="text-[19px] opacity-76 leading-[1.82] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                      {wrapEditable(
                        cards[1].desc,
                        renderTextWithIcons(cards[1].desc, 18, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className={`w-full grid ${cards.length === 1 ? 'grid-cols-1 max-w-2xl' : 'grid-cols-2 gap-x-14 gap-y-10'}`}>
                {cards.map((card, cIdx) => (
                  <div
                    key={cIdx}
                    className={`border-t border-current/12 pt-6 flex flex-col ${cIdx % 2 === 1 && cards.length >= 4 ? 'mt-4' : ''}`}
                  >
                    <span className={`font-mono text-[13px] tracking-[0.2em] tabular-nums opacity-60 mb-3.5 ${currentTheme.accent}`}>
                      {card.indexStr}
                    </span>
                    <h3 className="text-[27px] font-semibold tracking-[-0.01em] leading-[1.32] mb-3 slide-heading" style={{ fontFamily: headingFontFamily }}>
                      {wrapEditable(
                        card.title,
                        renderTextWithIcons(card.title, 24, `${currentTheme.accent} inline-block mr-1`),
                        { fieldHint: 'heading', singleLine: true }
                      )}
                    </h3>
                    {card.desc && (
                      <p className="text-[19px] opacity-78 leading-[1.8] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                        {wrapEditable(
                          card.desc,
                          renderTextWithIcons(card.desc, 18, `${currentTheme.accent} inline-block mr-1`),
                          { fieldHint: 'content' }
                        )}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 0-B2. 비주얼 분할 레이아웃 (visual-split / image-split)
    if (slide.type === 'visual-split' || slide.layoutPreset === 'visual-split' || slide.layoutPreset === 'image-split') {
      const visualImages = slide.images || [];
      const nonImgContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const isReverse = slideAlign === 'right';

      return (
        <div className={`w-full h-full flex items-center gap-16 text-left ${isReverse ? 'flex-row-reverse' : ''}`}>
          {/* 텍스트/목록 컬럼 */}
          <div className="flex-1 min-w-0 flex flex-col justify-center space-y-6">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-68 mb-6 font-normal leading-[1.75] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(26), fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </p>
              )}
              <div className="w-12 h-px bg-current opacity-20" />
            </div>

            {nonImgContent.length > 0 && (
              <div className="space-y-5">
                {nonImgContent.map((p, pIdx) => {
                  if (p.startsWith('### ')) {
                    const headingBody = p.replace(/^###\s+/, '');
                    return (
                      <h3 key={pIdx} className={`font-semibold text-[28px] tracking-[-0.01em] slide-heading ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 26, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true }
                        )}
                      </h3>
                    );
                  }
                  if (p.startsWith('> ')) {
                    const quoteBody = p.replace(/^>\s*/, '');
                    return (
                      <blockquote key={pIdx} className="py-4 border-y border-current/12 text-[24px] italic leading-[1.8] opacity-92" style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          quoteBody,
                          renderTextWithIcons(quoteBody, 22, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'quote' }
                        )}
                      </blockquote>
                    );
                  }
                  return (
                    <p key={pIdx} className="leading-[1.86] tracking-[0.012em] opacity-90 text-[24px] font-sans" style={{ fontFamily: bodyFontFamily }}>
                      {wrapEditable(
                        p,
                        renderContentWithLinks(p, currentTheme, onNavigateToSlide),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  );
                })}
              </div>
            )}

            {nonImgItems.length > 0 && (
              <div className="space-y-4 pt-1">
                {nonImgItems.map((itm, iIdx) => (
                  <p key={iIdx} className="leading-[1.82] tracking-[0.01em] opacity-86 text-[23px] flex items-baseline gap-4 font-sans" style={{ fontFamily: bodyFontFamily }}>
                    <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        itm,
                        renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                        { fieldHint: 'item' }
                      )}
                    </span>
                  </p>
                ))}
              </div>
            )}

            {slide.table && renderEditorialTable(slide.table, true)}
          </div>

          {/* 이미지 컬럼 */}
          <div className="w-[46%] h-full max-h-[580px] flex items-center justify-center shrink-0">
            {visualImages.length > 0 ? (
              <SlideImageView
                image={visualImages[0]}
                currentTheme={currentTheme}
                maxHeight="max-h-[580px]"
                imageClassName="object-cover"
              />
            ) : (
              <div className="w-full h-[460px] rounded-[3px] border border-dashed border-current/22 flex flex-col items-center justify-center p-8 text-center">
                <ImageIcon className={`w-8 h-8 mb-4 opacity-40 ${currentTheme.accent}`} strokeWidth={1.3} />
                <p className="text-[20px] font-medium opacity-75 mb-2" style={{ fontFamily: headingFontFamily }}>
                  비주얼 이미지 영역
                </p>
                <p className="text-[15px] opacity-55 mb-5 max-w-xs break-keep" style={{ fontFamily: bodyFontFamily }}>
                  이미지를 삽입하면 이 영역에 고해상도 비주얼이 배치됩니다.
                </p>
                {editable && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.dispatchEvent(new CustomEvent('atelier-open-image-drawer'));
                    }}
                    className="h-8 px-3.5 rounded-[3px] border border-current/25 text-[13px] font-medium opacity-85 hover:opacity-100 hover:bg-current/6 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    이미지 추가
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 0-C. 4:6 비대칭 분할 내러티브 레이아웃 (split / narrative / feature)
    if (slide.type === 'split' || slide.layoutPreset === 'split' || slide.layoutPreset === 'narrative') {
      const nonImgSplitContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgSplitItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const splitImages = slide.images || [];
      const isReverse = slideAlign === 'right';

      return (
        <div className={`w-full h-full flex items-stretch gap-20 ${isReverse ? 'flex-row-reverse text-right' : 'text-left'}`}>
          {/* Left Column (40%): Typographic Focal Point */}
          <div className={`w-[40%] flex flex-col justify-center ${isReverse ? 'pl-4' : 'pr-4'}`}>
            <div>
              {renderBadge()}
              <h2 className="font-semibold leading-[1.16] tracking-[-0.02em] mb-7 text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(66), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 58, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h2>
              <div className={`w-12 h-px bg-current opacity-20 mb-7 ${isReverse ? 'ml-auto' : ''}`} />
              {slide.subtitle && (
                <p className="opacity-70 leading-[1.78] tracking-[0.01em] text-[25px] font-sans break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </p>
              )}
              {splitImages.length > 0 && (
                <div className="mt-8 w-full max-h-[260px]">
                  <SlideImageView
                    image={splitImages[0]}
                    currentTheme={currentTheme}
                    maxHeight="max-h-[250px]"
                    imageClassName="object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Column (60%): Spacious Narrative Body & Points */}
          <div className="flex-1 min-w-0 flex flex-col justify-center space-y-8 text-left">
            {nonImgSplitContent.map((p, pIdx) => {
              if (p.startsWith('### ')) {
                const headingBody = p.replace(/^###\s+/, '');
                return (
                  <h3 key={pIdx} className={`text-[30px] font-semibold tracking-[-0.01em] leading-[1.32] pt-2 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                    {wrapEditable(
                      headingBody,
                      renderTextWithIcons(headingBody, 26, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: 'heading', singleLine: true }
                    )}
                  </h3>
                );
              }
              if (p.startsWith('> ')) {
                const quoteBody = p.replace(/^>\s*/, '');
                return (
                  <blockquote key={pIdx} className="py-4 border-y border-current/12 text-[24px] italic leading-[1.8] opacity-92" style={{ fontFamily: headingFontFamily }}>
                    {wrapEditable(
                      quoteBody,
                      renderTextWithIcons(quoteBody, 22, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: 'quote' }
                    )}
                  </blockquote>
                );
              }
              return (
                <p key={pIdx} className="text-[25px] leading-[1.86] tracking-[0.012em] opacity-90 font-sans" style={{ fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    p,
                    renderContentWithLinks(p, currentTheme, onNavigateToSlide),
                    { fieldHint: 'content' }
                  )}
                </p>
              );
            })}

            {nonImgSplitItems.length > 0 && (
              <div className="space-y-5 pt-2">
                {nonImgSplitItems.map((itm, iIdx) => (
                  <div key={iIdx} className="flex items-baseline gap-6 text-[24px] leading-[1.82] tracking-[0.01em] opacity-88 font-sans border-t border-current/10 pt-5 first:border-t-0 first:pt-0" style={{ fontFamily: bodyFontFamily }}>
                    <span className={`font-mono text-xs tracking-[0.18em] opacity-55 tabular-nums shrink-0 ${currentTheme.accent}`}>0{iIdx + 1}</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        itm,
                        renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                        { fieldHint: 'item' }
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {slide.table && renderEditorialTable(slide.table, true)}
          </div>
        </div>
      );
    }

    // 1. 모던 에디토리얼 명세서 레이아웃 (terminal / specification)
    if (slide.type === 'terminal' || slide.layoutPreset === 'terminal') {
      const nonImgTermContent = slide.content.filter(l => !l.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgTermItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));

      return (
        <div className="w-full h-full flex flex-col justify-center text-left max-w-5xl">
          <div className="w-full flex items-baseline justify-between pb-5 mb-8 border-b border-current/15">
            <div className="flex-1 min-w-0 pr-6">
              {renderBadge()}
              <h2 className="text-[44px] font-semibold tracking-[-0.015em] leading-[1.2] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontFamily: headingFontFamily }}>
                {slide.title
                  ? wrapEditable(
                      slide.title,
                      renderTextWithIcons(slide.title, 36, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: 'title', singleLine: true }
                    )
                  : '명세 및 기록'}
              </h2>
            </div>
            <span className="font-sans text-[12px] tracking-[0.12em] opacity-55 shrink-0">세부 명세</span>
          </div>

          {slide.subtitle && (
            <div className={`text-[22px] opacity-75 mb-8 leading-[1.7] break-keep whitespace-pre-line slide-desc ${currentTheme.accent}`} style={{ fontFamily: bodyFontFamily }}>
              {wrapEditable(
                slide.subtitle,
                renderTextWithIcons(slide.subtitle, 20, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'subtitle', singleLine: true }
              )}
            </div>
          )}

          <div className="py-8 border-y border-current/12 flex flex-col justify-start gap-5 overflow-hidden font-mono">
            {nonImgTermContent.map((line, lIdx) => {
              const isHeading = line.startsWith('### ');
              const cleanLine = isHeading ? line.replace(/^###\s+/, '') : line;
              return (
                <div key={lIdx} className={`text-[22px] leading-[1.8] flex items-baseline gap-5 ${isHeading ? currentTheme.accent + ' font-semibold' : ''}`}>
                  <span className={`text-xs opacity-45 tabular-nums select-none ${currentTheme.accent}`}>{String(lIdx + 1).padStart(2, '0')}</span>
                  <span className="opacity-92 flex-1 min-w-0">
                    {wrapEditable(
                      cleanLine,
                      renderTextWithIcons(cleanLine, 22, `${currentTheme.accent} inline-block mr-2`),
                      { fieldHint: isHeading ? 'heading' : 'content' }
                    )}
                  </span>
                </div>
              );
            })}
            {nonImgTermItems.map((it, iIdx) => (
              <div key={iIdx} className="text-[22px] leading-[1.8] flex items-baseline gap-5">
                <span className={`text-xs opacity-45 tabular-nums select-none ${currentTheme.accent}`}>{String(nonImgTermContent.length + iIdx + 1).padStart(2, '0')}</span>
                <span className="opacity-88 flex-1 min-w-0">
                  {wrapEditable(
                    it,
                    renderTextWithIcons(it, 22, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'item' }
                  )}
                </span>
              </div>
            ))}
          </div>
          {slide.table && <div className="mt-6">{renderEditorialTable(slide.table, false)}</div>}
        </div>
      );
    }


    // 2. 비대칭 2열 에디토리얼 대조 레이아웃 (two-column)
    if (slide.type === 'two-column' || slide.layoutPreset === 'two-column' || slide.layoutPreset === '2-column' || slide.layoutPreset === 'compare' || slide.layoutPreset === 'comparison') {
      const h3Indices: number[] = [];
      slide.content.forEach((line, idx) => {
        if (line.startsWith('### ')) h3Indices.push(idx);
      });

      let col1Title = 'OVERVIEW';
      let col2Title = 'DETAILS';
      let col1Content: string[] = [];
      let col2Content: string[] = [];

      const nonH3Content = slide.content.filter(l => !l.startsWith('### '));
      const allTextEntries = [
        ...nonH3Content.map(l => l.replace(/^[-*]\s*/, '')),
        ...slide.items
      ].filter(Boolean);

      if (h3Indices.length >= 2) {
        col1Title = slide.content[h3Indices[0]].replace(/^###\s+/, '');
        col2Title = slide.content[h3Indices[1]].replace(/^###\s+/, '');
        col1Content = slide.content.slice(h3Indices[0] + 1, h3Indices[1]);
        col2Content = slide.content.slice(h3Indices[1] + 1);
      } else if (slide.items.length > 0 && nonH3Content.length > 0) {
        col1Title = 'OVERVIEW';
        col2Title = 'KEY POINTS';
        col1Content = nonH3Content;
        col2Content = slide.items.map(i => `- ${i}`);
      } else if (allTextEntries.length > 0) {
        const half = Math.ceil(allTextEntries.length / 2);
        col1Content = allTextEntries.slice(0, half).map(i => `- ${i}`);
        col2Content = allTextEntries.slice(half).map(i => `- ${i}`);
      }

      return (
        <div className={`w-full h-full flex flex-col justify-between ${alignClass}`}>
          <div className="w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(60), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-65 mb-10 font-normal leading-[1.75] tracking-[0.01em] max-w-4xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(26), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true }
                )}
              </p>
            )}
          </div>

          {allTextEntries.length === 0 && slide.table ? (
            <div className="flex-1 w-full flex flex-col justify-center text-left my-auto pt-4">
              {renderEditorialTable(slide.table)}
            </div>
          ) : (
            <div className="flex-1 w-full flex flex-col justify-center gap-6 my-auto pt-4 text-left">
              <div className="w-full grid grid-cols-12 gap-x-16 items-start">
                <div className="col-span-5 border-t border-current/15 pt-7 flex flex-col gap-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className={`text-[28px] font-semibold tracking-[-0.01em] break-keep whitespace-pre-line slide-heading flex-1 min-w-0 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                      {h3Indices.length >= 2
                        ? wrapEditable(
                            col1Title,
                            renderTextWithIcons(col1Title, 24, `${currentTheme.accent} inline-block mr-1.5`),
                            { fieldHint: 'heading', singleLine: true }
                          )
                        : col1Title}
                    </h3>
                    <span className="font-mono text-[12px] opacity-40 tabular-nums shrink-0">01</span>
                  </div>
                  <div className="space-y-5">
                    {col1Content.map((c, cIdx) => {
                      const cleanText = c.replace(/^[-*]\s*/, '');
                      const img = parseMarkdownImageToken(cleanText);
                      if (img) {
                        return (
                          <div key={cIdx} className="my-2">
                            <SlideImageView image={img} currentTheme={currentTheme} maxHeight="max-h-[280px]" />
                          </div>
                        );
                      }
                      const isItem = /^[-*]\s*/.test(c);
                      return (
                        <div key={cIdx} className="text-[22px] leading-[1.82] tracking-[0.01em] opacity-85 flex items-baseline gap-4 break-keep" style={{ fontFamily: bodyFontFamily }}>
                          <span className={`${currentTheme.accent} opacity-45 shrink-0`}>—</span>
                          <span className="flex-1 min-w-0 break-keep">
                            {wrapEditable(
                              cleanText,
                              renderTextWithIcons(cleanText, 22, `${currentTheme.accent} inline-block mr-2`),
                              { fieldHint: isItem ? 'item' : 'content' }
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="col-span-7 border-t border-current/25 pt-7 mt-6 flex flex-col gap-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className={`text-[30px] font-semibold tracking-[-0.01em] break-keep whitespace-pre-line slide-heading flex-1 min-w-0 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                      {h3Indices.length >= 2
                        ? wrapEditable(
                            col2Title,
                            renderTextWithIcons(col2Title, 26, `${currentTheme.accent} inline-block mr-1.5`),
                            { fieldHint: 'heading', singleLine: true }
                          )
                        : col2Title}
                    </h3>
                    <span className="font-mono text-[12px] opacity-40 tabular-nums shrink-0">02</span>
                  </div>
                  <div className="space-y-5">
                    {col2Content.map((c, cIdx) => {
                      const cleanText = c.replace(/^[-*]\s*/, '');
                      const img = parseMarkdownImageToken(cleanText);
                      if (img) {
                        return (
                          <div key={cIdx} className="my-2">
                            <SlideImageView image={img} currentTheme={currentTheme} maxHeight="max-h-[280px]" />
                          </div>
                        );
                      }
                      const isItem = /^[-*]\s*/.test(c);
                      return (
                        <div key={cIdx} className="text-[24px] leading-[1.82] tracking-[0.01em] opacity-92 flex items-baseline gap-4" style={{ fontFamily: bodyFontFamily }}>
                          <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
                          <span className="flex-1 min-w-0">
                            {wrapEditable(
                              cleanText,
                              renderTextWithIcons(cleanText, 24, `${currentTheme.accent} inline-block mr-2`),
                              { fieldHint: isItem ? 'item' : 'content' }
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              {slide.table && renderEditorialTable(slide.table, true)}
            </div>
          )}
        </div>
      );
    }

    // 3. 차트 레이아웃
    const presetChartType = parseSlideChartType(slide.layoutPreset);
    if (Boolean(presetChartType) || slide.layoutPreset === 'chart' || slide.type === 'chart') {
      let activeChart = slide.chart;
      if (!activeChart) {
        // 기존 텍스트나 항목에서 숫자 쌍 자동 추출 시도 (예: "매출: 120", "Q1 - 45%")
        const candidateLines = [...slide.items, ...slide.content];
        const parsedLabels: string[] = [];
        const parsedValues: number[] = [];

        candidateLines.forEach(line => {
          const match = line.match(/^[-*]?\s*([^:]+)\s*[:—\-]\s*(\d+(?:\.\d+)?)/);
          if (match) {
            parsedLabels.push(match[1].trim());
            parsedValues.push(parseFloat(match[2]));
          }
        });

        if (parsedLabels.length >= 2) {
          activeChart = {
            type: slide.chartType || presetChartType || 'bar',
            title: slide.subtitle || slide.title || '지표',
            dataPoints: parsedLabels.map((lbl, idx) => ({
              label: lbl,
              value: parsedValues[idx]
            }))
          };
        }
      }

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-bold mb-2 tracking-tight text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(65), fontFamily: headingFontFamily }}>
            {wrapEditable(
              slide.title,
              renderTextWithIcons(slide.title, 55, `${currentTheme.accent} inline-block mr-2`),
              { fieldHint: 'title', singleLine: true }
            )}
          </h2>
          {slide.subtitle && (
            <p className="opacity-65 mb-6 font-normal text-balance break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(32), fontFamily: bodyFontFamily }}>
              {wrapEditable(
                slide.subtitle,
                renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'subtitle', singleLine: true }
              )}
            </p>
          )}
          {activeChart ? (
            <FreeTransformObjectWrapper
              objectKey="chart"
              transform={slide.objectLayouts?.['chart']}
              selected={Boolean(editable && selectedObject?.kind === 'chart')}
              editable={editable}
              dragMode="body"
              minWidth={360}
              minHeight={240}
              className="flex-1 w-full flex flex-col items-center justify-center rounded-[3px]"
              onSelect={(anchorEl) =>
                handleSelectObject(
                  {
                    kind: 'chart',
                    label: activeChart?.title || '차트',
                    chartType: activeChart?.type || 'bar',
                    transformKey: 'chart',
                  },
                  anchorEl
                )
              }
              onCommitTransform={(key, nextTransform) => onUpdateObjectLayout?.(key, nextTransform)}
              onAnchorUpdated={handleAnchorUpdated}
              onInteractionEnd={handleObjectInteractionEnd}
              onSnapGuidesChange={setActiveSnapGuides}
            >
              {() => (
                <div
                  data-slide-object="chart"
                  onClick={(e) => {
                    if (!editable) return;
                    e.stopPropagation();
                    window.getSelection()?.removeAllRanges();
                    const anchor =
                      (e.currentTarget.closest('[data-transform-key="chart"]') as HTMLElement | null) ||
                      e.currentTarget;
                    handleSelectObject(
                      {
                        kind: 'chart',
                        label: activeChart?.title || '차트',
                        chartType: activeChart?.type || 'bar',
                        transformKey: 'chart',
                      },
                      anchor
                    );
                  }}
                  title={editable ? '드래그하여 이동 · 모서리 핸들로 크기 조절' : undefined}
                  className={`w-full h-full flex flex-col items-center justify-center rounded-[3px] transition-all ${
                    editable ? 'cursor-move' : ''
                  } ${
                    editable && selectedObject?.kind !== 'chart'
                      ? 'hover:ring-1 hover:ring-[var(--studio-accent)]/40'
                      : ''
                  }`}
                >
                  <SlideChart
                    chart={activeChart}
                    currentTheme={currentTheme}
                    getFontSize={getFontSize}
                    onChangeType={editable ? onChangeChartType : undefined}
                  />
                </div>
              )}
            </FreeTransformObjectWrapper>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              <div className="py-10 px-12 border-y border-current/12 max-w-xl text-center">
                <p className="opacity-85 text-lg font-sans mb-3 font-medium">
                  수치 데이터 시각화 차트
                </p>
                <p className="opacity-60 text-sm font-sans leading-[1.8]">
                  슬라이드 본문에 <code className="px-2 py-0.5 font-mono border-b border-current/25">항목명: 85</code> 형식으로 데이터를 입력하면 실시간 차트가 생성됩니다.
                </p>
              </div>
              {(slide.items.length > 0 || slide.content.length > 0) && (
                <div className="w-full max-w-2xl space-y-2 opacity-75 text-[20px] font-sans">
                  {slide.items.map((it, iIdx) => (
                    <div key={iIdx} className="flex items-center gap-2">
                      <span className="opacity-40">—</span>
                      <span className="flex-1 min-w-0">{wrapEditable(it, it, { fieldHint: 'item' })}</span>
                    </div>
                  ))}
                  {slide.content.map((c, cIdx) => {
                    if (c.startsWith('### ')) {
                      const headingBody = c.replace(/^###\s+/, '');
                      return (
                        <h3 key={cIdx} className={`font-semibold text-[22px] ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                          {wrapEditable(
                            headingBody,
                            renderTextWithIcons(headingBody, 20, `${currentTheme.accent} inline-block mr-2`),
                            { fieldHint: 'heading', singleLine: true }
                          )}
                        </h3>
                      );
                    }
                    return (
                      <p key={cIdx}>
                        {wrapEditable(
                          c,
                          renderTextWithIcons(c, 20, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'content' }
                        )}
                      </p>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    // 4. 커버 표지 슬라이드 (Editorial Poster Cover)
    if (slide.type === 'cover' || slide.layoutPreset === 'cover' || slide.layoutPreset === 'title') {
      const coverImages = slide.images || [];
      const hasCoverImage = coverImages.length > 0;
      const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const orderedNonImageBlocks = (slide.bodyBlocks || []).filter(b => b.kind !== 'image');

      const renderCoverTextSection = (compact: boolean) => {
        if (orderedNonImageBlocks.length > 0) {
          // Group consecutive 'item' blocks so numbered agenda items stay together cleanly
          const groups: Array<{ type: 'items'; items: string[] } | { type: 'block'; block: (typeof orderedNonImageBlocks)[number] }> = [];
          for (const b of orderedNonImageBlocks) {
            if (b.kind === 'item') {
              const last = groups[groups.length - 1];
              if (last && last.type === 'items') {
                last.items.push(b.text);
              } else {
                groups.push({ type: 'items', items: [b.text] });
              }
            } else {
              groups.push({ type: 'block', block: b });
            }
          }

          return (
            <div className="space-y-4">
              {groups.map((grp, gIdx) => {
                if (grp.type === 'items') {
                  return (
                    <div
                      key={`grp-${gIdx}`}
                      className={`pt-5 border-t border-current/12 space-y-2.5 opacity-80 ${compact ? 'text-[19px]' : 'text-[20px]'} leading-[1.72] font-sans`}
                      style={{ fontFamily: bodyFontFamily }}
                    >
                      {grp.items.map((it, iIdx) => (
                        <div key={iIdx} className="flex items-baseline gap-4">
                          <span className="font-mono text-xs opacity-45 tabular-nums shrink-0">0{iIdx + 1}</span>
                          <span className="flex-1 min-w-0">
                            {wrapEditable(
                              it,
                              renderContentWithLinks(it, currentTheme, onNavigateToSlide),
                              { fieldHint: 'item' }
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }

                const b = grp.block;
                if (b.kind === 'heading' || b.text.startsWith('### ')) {
                  const headingTitle = b.text.replace(/^###\s+/, '');
                  return (
                    <h3
                      key={`grp-${gIdx}`}
                      className={`font-semibold tracking-[-0.01em] leading-[1.35] pt-2 ${compact ? 'text-[23px]' : 'text-[26px]'} ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily }}
                    >
                      {wrapEditable(
                        headingTitle,
                        renderTextWithIcons(headingTitle, 22, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'heading', singleLine: true }
                      )}
                    </h3>
                  );
                }
                if (b.kind === 'quote' || b.text.startsWith('> ')) {
                  const quoteBody = b.text.replace(/^>\s*/, '');
                  return (
                    <blockquote
                      key={`grp-${gIdx}`}
                      className="py-3 border-y border-current/12 text-[21px] leading-[1.75] italic opacity-88"
                      style={{ fontFamily: headingFontFamily }}
                    >
                      {wrapEditable(
                        quoteBody,
                        renderTextWithIcons(quoteBody, 20, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'quote' }
                      )}
                    </blockquote>
                  );
                }
                return (
                  <p
                    key={`grp-${gIdx}`}
                    className={`opacity-82 ${compact ? 'text-[20px]' : 'text-[22px]'} leading-[1.78] font-sans`}
                    style={{ fontFamily: bodyFontFamily }}
                  >
                    {wrapEditable(
                      b.text,
                      renderContentWithLinks(b.text, currentTheme, onNavigateToSlide),
                      { fieldHint: 'content' }
                    )}
                  </p>
                );
              })}
            </div>
          );
        }

        return (
          <>
            {nonImageContent.length > 0 && (
              <div className="mb-5 space-y-3 opacity-82 text-[21px] leading-[1.78] font-sans" style={{ fontFamily: bodyFontFamily }}>
                {nonImageContent.map((c, cIdx) => {
                  if (c.startsWith('### ')) {
                    const headingBody = c.replace(/^###\s+/, '');
                    return (
                      <h3 key={cIdx} className={`font-semibold text-[24px] tracking-[-0.01em] ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 22, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true }
                        )}
                      </h3>
                    );
                  }
                  return (
                    <p key={cIdx}>
                      {wrapEditable(
                        c,
                        renderContentWithLinks(c, currentTheme, onNavigateToSlide),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  );
                })}
              </div>
            )}
            {slide.items.length > 0 && (
              <div className="pt-6 border-t border-current/12 space-y-2.5 opacity-78 text-[20px] leading-[1.75] font-sans" style={{ fontFamily: bodyFontFamily }}>
                {slide.items.map((it, iIdx) => (
                  <div key={iIdx} className="flex items-baseline gap-4">
                    <span className="font-mono text-xs opacity-45 tabular-nums">0{iIdx + 1}</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        it,
                        renderContentWithLinks(it, currentTheme, onNavigateToSlide),
                        { fieldHint: 'item' }
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        );
      };

      if (hasCoverImage) {
        return (
          <div className="w-full h-full grid grid-cols-12 gap-14 items-center text-left">
            {/* Left Column (7/12): Editorial Display Typography */}
            <div className="col-span-7 min-w-0 flex flex-col justify-center pr-2">
              {renderBadge(true)}
              {!showBadge && !hasIcon && (
                <div
                  className="w-16 h-[2px] mb-8"
                  style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
                />
              )}
              <h1
                className="font-semibold leading-[1.12] mb-6 tracking-[-0.025em] text-balance break-keep whitespace-pre-line slide-heading"
                style={{ fontSize: getFontSize(70), fontFamily: headingFontFamily }}
              >
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 62, `${currentTheme.accent} inline-block mr-3`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h1>
              {slide.subtitle && (
                <h2
                  className="font-normal opacity-78 leading-[1.68] tracking-[0.01em] max-w-2xl mb-7 break-keep whitespace-pre-line slide-desc"
                  style={{ fontSize: getFontSize(26), fontFamily: bodyFontFamily }}
                >
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </h2>
              )}
              {renderCoverTextSection(true)}
              {slide.table && <div className="mt-5 w-full">{renderEditorialTable(slide.table, true)}</div>}
            </div>

            {/* Right Column (5/12): Single or Multi-Plate Editorial Gallery */}
            <div className="col-span-5 min-w-0 h-full max-h-[680px] flex flex-col justify-center">
              {coverImages.length === 1 ? (
                <SlideImageView
                  image={coverImages[0]}
                  currentTheme={currentTheme}
                  maxHeight="max-h-[620px]"
                  imageClassName="object-cover"
                />
              ) : coverImages.length === 2 ? (
                <div className="w-full h-full flex flex-col gap-5 justify-center">
                  <div className="flex-1 min-h-0">
                    <SlideImageView
                      image={coverImages[0]}
                      currentTheme={currentTheme}
                      maxHeight="max-h-[290px]"
                      imageClassName="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-h-0">
                    <SlideImageView
                      image={coverImages[1]}
                      currentTheme={currentTheme}
                      maxHeight="max-h-[290px]"
                      imageClassName="object-cover"
                    />
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col gap-4 justify-center">
                  <div className="min-h-0">
                    <SlideImageView
                      image={coverImages[0]}
                      currentTheme={currentTheme}
                      maxHeight="max-h-[340px]"
                      imageClassName="object-cover"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4 min-h-0">
                    <div className="min-w-0 min-h-0">
                      <SlideImageView
                        image={coverImages[1]}
                        currentTheme={currentTheme}
                        maxHeight="max-h-[220px]"
                        imageClassName="object-cover"
                      />
                    </div>
                    <div className="min-w-0 min-h-0 relative">
                      <SlideImageView
                        image={coverImages[2]}
                        currentTheme={currentTheme}
                        maxHeight="max-h-[220px]"
                        imageClassName="object-cover"
                      />
                      {coverImages.length > 3 && (
                        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-[2px] bg-black/75 text-white font-mono text-[12px]">
                          +{coverImages.length - 3}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      return (
        <div className={`flex flex-col justify-between h-full ${alignClass}`}>
          <div className={`my-auto max-w-5xl ${slideAlign === 'center' ? 'mx-auto' : ''}`}>
            {renderBadge(true)}
            {!showBadge && !hasIcon && (
              <div
                className={`w-16 h-[2px] mb-12 ${slideAlign === 'center' ? 'mx-auto' : slideAlign === 'right' ? 'ml-auto' : ''}`}
                style={{ backgroundColor: currentTheme.accentHex || currentTheme.previewColors?.accent || 'currentColor' }}
              />
            )}
            <h1
              className="font-semibold leading-[1.12] mb-8 tracking-[-0.025em] text-balance break-keep whitespace-pre-line slide-heading"
              style={{ fontSize: getFontSize(92), fontFamily: headingFontFamily }}
            >
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 76, `${currentTheme.accent} inline-block mr-3`),
                { fieldHint: 'title', singleLine: true }
              )}
            </h1>
            {slide.subtitle && (
              <h2
                className={`font-normal opacity-78 leading-[1.72] tracking-[0.01em] max-w-3xl break-keep whitespace-pre-line slide-desc ${slideAlign === 'center' ? 'mx-auto' : ''}`}
                style={{ fontSize: getFontSize(30), fontFamily: bodyFontFamily }}
              >
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 28, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true }
                )}
              </h2>
            )}
            {nonImageContent.length > 0 && (
              <div className="mt-8 space-y-3 opacity-78 text-[23px] leading-[1.8] font-sans max-w-3xl" style={{ fontFamily: bodyFontFamily }}>
                {nonImageContent.map((c, cIdx) => {
                  if (c.startsWith('### ')) {
                    const headingBody = c.replace(/^###\s+/, '');
                    return (
                      <h3 key={cIdx} className={`font-semibold text-[28px] tracking-[-0.01em] pt-2 ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 24, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true }
                        )}
                      </h3>
                    );
                  }
                  return (
                    <p key={cIdx}>
                      {wrapEditable(
                        c,
                        renderContentWithLinks(c, currentTheme, onNavigateToSlide),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  );
                })}
              </div>
            )}
            {slide.table && <div className="mt-8 w-full text-left">{renderEditorialTable(slide.table, true)}</div>}
          </div>

          {slide.items.length > 0 && (
            <div
              className={`w-full pt-7 border-t border-current/12 flex flex-wrap gap-x-12 gap-y-3 opacity-68 text-[18px] tracking-[0.02em] font-sans ${
                slideAlign === 'center' ? 'justify-center' : slideAlign === 'right' ? 'justify-end' : 'justify-start'
              }`}
              style={{ fontFamily: bodyFontFamily }}
            >
              {slide.items.map((it, iIdx) => (
                <div key={iIdx} className="flex items-baseline gap-2.5">
                  <span className="font-mono text-[11px] opacity-45 tabular-nums">0{iIdx + 1}</span>
                  <span>
                    {wrapEditable(
                      it,
                      renderContentWithLinks(it, currentTheme, onNavigateToSlide),
                      { fieldHint: 'item', singleLine: true }
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 5. 비대칭 연차보고서형 통계/지표 스프레드 (stats / metrics)
    if (slide.type === 'stats' || slide.layoutPreset === 'stats' || slide.layoutPreset === 'stat' || slide.layoutPreset === 'metrics' || slide.layoutPreset === 'metric' || slide.layoutPreset === 'numbers') {
      const statItemEntries = slide.items.map((val) => ({ val, fromItem: true }));
      const statContentEntries = slide.content
        .filter((p) => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/))
        .map((val) => ({ val, fromItem: false }));
      const combinedEntries = [...statItemEntries, ...statContentEntries];
      const displayEntries =
        combinedEntries.length > 0
          ? combinedEntries
          : [{ val: slide.subtitle || '100%: 완료', fromItem: false, isSynthetic: true }];

      const parsedMetrics = displayEntries.map((entry: { val: string; fromItem: boolean; isSynthetic?: boolean }, idx) => {
        const val = entry.val;
        const colonIdx = val.indexOf(':');
        let num = '';
        let label = val;

        if (colonIdx !== -1) {
          num = val.slice(0, colonIdx).trim().replace(/^[-*]\s*/, '');
          label = val.slice(colonIdx + 1).trim();
        } else {
          const match = val.match(/(\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|개처|개교|가정|배|ms|fps|KB|MB)\b|\b\d+-FILE\b)/i);
          if (match) {
            num = match[1];
            label = val.replace(num, '').trim().replace(/^[-*:\s]+/, '');
          } else {
            num = String(idx + 1).padStart(2, '0');
            label = val.replace(/^[-*]\s*/, '');
          }
        }
        return {
          num: num || '01',
          label,
          raw: entry.isSynthetic ? '' : val,
          fromItem: entry.fromItem,
        };
      });

      const heroMetric = parsedMetrics[0];
      const secondaryMetrics = parsedMetrics.slice(1);

      return (
        <div className="w-full h-full grid grid-cols-12 gap-x-16 items-stretch text-left">
          {/* Left Focal Column (5/12): Title + Oversized Hero Metric */}
          <div className="col-span-5 flex flex-col justify-between pr-4">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 48, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-65 font-normal leading-[1.75] tracking-[0.01em] text-[24px] break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 22, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </p>
              )}
            </div>

            {heroMetric && (
              <div className="border-t border-current/18 pt-8 mt-6">
                <span className="font-mono text-[12px] tracking-[0.16em] opacity-55 tabular-nums block mb-4">
                  01 · 주요 지표
                </span>
                {heroMetric.raw
                  ? wrapEditable(
                      heroMetric.raw,
                      <div>
                        <div
                          className={`font-semibold tabular-nums leading-[0.95] tracking-[-0.03em] mb-4 ${currentTheme.accent}`}
                          style={{ fontSize: getFontSize(102), fontFamily: headingFontFamily }}
                        >
                          {heroMetric.num}
                        </div>
                        <div className="text-[24px] opacity-85 leading-[1.6] tracking-[0.01em] max-w-md" style={{ fontFamily: bodyFontFamily }}>
                          {renderTextWithIcons(heroMetric.label, 22, `${currentTheme.accent} inline-block mr-1`)}
                        </div>
                      </div>,
                      { fieldHint: heroMetric.fromItem ? 'item' : 'content' }
                    )
                  : (
                    <div>
                      <div
                        className={`font-semibold tabular-nums leading-[0.95] tracking-[-0.03em] mb-4 ${currentTheme.accent}`}
                        style={{ fontSize: getFontSize(102), fontFamily: headingFontFamily }}
                      >
                        {heroMetric.num}
                      </div>
                      <div className="text-[24px] opacity-85 leading-[1.6] tracking-[0.01em] max-w-md" style={{ fontFamily: bodyFontFamily }}>
                        {renderTextWithIcons(heroMetric.label, 22, `${currentTheme.accent} inline-block mr-1`)}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>

          {/* Right Unboxed Editorial Ledger (7/12) */}
          <div className="col-span-7 flex flex-col justify-center">
            {secondaryMetrics.length === 0 ? (
              <div className="border-t border-current/12 pt-8 opacity-50 text-[20px]">
                핵심 성과 지표 요약
              </div>
            ) : secondaryMetrics.length <= 3 ? (
              <div className="w-full flex flex-col">
                {secondaryMetrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="border-t border-current/12 py-8 first:border-t-0 first:pt-0"
                  >
                    {m.raw
                      ? wrapEditable(
                          m.raw,
                          <div className="grid grid-cols-12 gap-8 items-baseline">
                            <div
                              className={`col-span-5 text-[54px] font-semibold tabular-nums leading-none tracking-[-0.02em] ${currentTheme.accent}`}
                              style={{ fontFamily: headingFontFamily }}
                            >
                              {m.num}
                            </div>
                            <div className="col-span-7 text-[22px] opacity-84 leading-[1.68] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                              {renderTextWithIcons(m.label, 20, `${currentTheme.accent} inline-block mr-1`)}
                            </div>
                          </div>,
                          { fieldHint: m.fromItem ? 'item' : 'content' }
                        )
                      : (
                        <div className="grid grid-cols-12 gap-8 items-baseline">
                          <div
                            className={`col-span-5 text-[54px] font-semibold tabular-nums leading-none tracking-[-0.02em] ${currentTheme.accent}`}
                            style={{ fontFamily: headingFontFamily }}
                          >
                            {m.num}
                          </div>
                          <div className="col-span-7 text-[22px] opacity-84 leading-[1.68] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                            {renderTextWithIcons(m.label, 20, `${currentTheme.accent} inline-block mr-1`)}
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="w-full grid grid-cols-2 gap-x-12 gap-y-9">
                {secondaryMetrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="border-t border-current/12 pt-6 flex flex-col justify-between"
                  >
                    {m.raw
                      ? wrapEditable(
                          m.raw,
                          <div>
                            <div
                              className={`text-[48px] font-semibold tabular-nums leading-none tracking-[-0.02em] mb-3.5 ${currentTheme.accent}`}
                              style={{ fontFamily: headingFontFamily }}
                            >
                              {m.num}
                            </div>
                            <div className="text-[19px] opacity-82 leading-[1.65] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                              {renderTextWithIcons(m.label, 18, `${currentTheme.accent} inline-block mr-1`)}
                            </div>
                          </div>,
                          { fieldHint: m.fromItem ? 'item' : 'content' }
                        )
                      : (
                        <div>
                          <div
                            className={`text-[48px] font-semibold tabular-nums leading-none tracking-[-0.02em] mb-3.5 ${currentTheme.accent}`}
                            style={{ fontFamily: headingFontFamily }}
                          >
                            {m.num}
                          </div>
                          <div className="text-[19px] opacity-82 leading-[1.65] tracking-[0.01em]" style={{ fontFamily: bodyFontFamily }}>
                            {renderTextWithIcons(m.label, 18, `${currentTheme.accent} inline-block mr-1`)}
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 6. 비대칭 에디토리얼 넘버드 리스트 (list) - 박스/배지 제거
    if (slide.type === 'list' || slide.layoutPreset === 'list' || slide.layoutPreset === 'bullets' || slide.layoutPreset === 'bullet') {
      const nonImgItems = slide.items.filter(it => !it.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const nonImgContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\s*\((.*?)\)$/));
      const listItems = nonImgItems.length > 0 ? nonImgItems : nonImgContent;
      const remainingContent = nonImgItems.length > 0 ? nonImgContent : [];

      return (
        <div className="w-full h-full grid grid-cols-12 gap-x-16 items-stretch text-left">
          {/* Left Anchor Column (4/12) */}
          <div className="col-span-4 flex flex-col justify-between pr-4">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 48, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h2>
              <div className="w-12 h-px bg-current opacity-20 my-6" />
              {slide.subtitle && (
                <p className="opacity-68 font-normal leading-[1.78] tracking-[0.01em] text-[24px] break-keep whitespace-pre-line slide-desc" style={{ fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 22, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </p>
              )}
            </div>

            {remainingContent.length > 0 && (
              <div className="border-t border-current/12 pt-6 opacity-75 text-[18px] leading-[1.8] space-y-2" style={{ fontFamily: bodyFontFamily }}>
                {remainingContent.map((c, cIdx) => {
                  if (c.startsWith('### ')) {
                    const headingBody = c.replace(/^###\s+/, '');
                    return (
                      <h3 key={cIdx} className={`font-semibold text-[21px] ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 20, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true }
                        )}
                      </h3>
                    );
                  }
                  return (
                    <p key={cIdx}>
                      {wrapEditable(
                        c,
                        renderContentWithLinks(c, currentTheme, onNavigateToSlide),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Ruled List Column (8/12) */}
          <div className="col-span-8 min-w-0 flex flex-col justify-center gap-6">
            {listItems.length > 0 && (
              <div className="w-full flex flex-col">
                {listItems.map((itm, iIdx) => (
                  <div
                    key={iIdx}
                    className="border-t border-current/12 py-6 first:border-t-0 first:pt-0 last:pb-0 flex items-baseline gap-8"
                  >
                    <span className={`font-mono text-[14px] tracking-[0.18em] tabular-nums opacity-55 shrink-0 ${currentTheme.accent}`}>
                      {String(iIdx + 1).padStart(2, '0')}
                    </span>
                    <div className="text-[26px] leading-[1.72] tracking-[0.01em] flex-1 min-w-0 opacity-92 font-sans" style={{ fontFamily: bodyFontFamily }}>
                      {wrapEditable(
                        itm,
                        renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                        { fieldHint: slide.items.length > 0 ? 'item' : 'content' }
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {slide.table && renderEditorialTable(slide.table, true)}
          </div>
        </div>
      );
    }

    // 6-B. 본문 집중 레이아웃 (content-focus) - 긴 호흡의 글을 위한 서적형 에디토리얼 스프레드
    if (slide.type === 'content-focus' || slide.layoutPreset === 'content-focus' || slide.layoutPreset === 'reading' || slide.layoutPreset === 'text-focus') {
      const readingImages = slide.images || [];
      const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));
      const hasImage = readingImages.length > 0;

      return (
        <div className={`w-full h-full flex flex-col justify-center ${alignClass} max-w-5xl mx-auto`}>
          {/* Header */}
          <div className="mb-10 w-full">
            {renderBadge()}
            <h2 className="font-semibold mb-4 tracking-[-0.02em] slide-heading leading-[1.18] text-balance break-keep whitespace-pre-line" style={{ fontSize: getFontSize(56), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 48, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-68 mb-7 font-normal leading-[1.75] tracking-[0.01em] max-w-3xl break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(25), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true }
                )}
              </p>
            )}
            <div
              className="w-14 h-px opacity-25"
              style={{ backgroundColor: currentTheme.accentHex || 'currentColor' }}
            />
          </div>

          {/* Reading Column & Optional Inset Illustration */}
          <div className="flex-1 w-full grid grid-cols-12 gap-14 items-center my-auto overflow-hidden">
            <div className={`${hasImage ? 'col-span-7' : 'col-span-11'} flex flex-col justify-center space-y-6 text-left`}>
              {nonImageContent.map((para, pIdx) => {
                if (para.startsWith('### ')) {
                  const headingBody = para.replace(/^###\s+/, '');
                  return (
                    <h3
                      key={pIdx}
                      className={`font-semibold text-[28px] tracking-[-0.01em] leading-[1.32] slide-heading pt-2 ${currentTheme.accent}`}
                      style={{ fontFamily: headingFontFamily }}
                    >
                      {wrapEditable(
                        headingBody,
                        renderTextWithIcons(headingBody, 26, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'heading', singleLine: true }
                      )}
                    </h3>
                  );
                }
                if (para.startsWith('> ')) {
                  const quoteBody = para.replace(/^>\s*/, '');
                  return (
                    <blockquote
                      key={pIdx}
                      className="py-4 my-2 border-y border-current/12 text-[24px] leading-[1.8] italic opacity-92"
                      style={{ fontFamily: headingFontFamily }}
                    >
                      {wrapEditable(
                        quoteBody,
                        renderTextWithIcons(quoteBody, 22, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'quote' }
                      )}
                    </blockquote>
                  );
                }
                const isFirst = pIdx === 0;
                const useDropCap = isFirst && para.trim().length > 32 && !para.startsWith('![');
                return (
                  <p
                    key={pIdx}
                    className={`max-w-[70ch] leading-[1.92] tracking-[0.012em] font-sans ${
                      isFirst ? 'opacity-95 text-[26px] font-medium' : 'opacity-82 text-[23px]'
                    } ${
                      useDropCap
                        ? 'first-letter:float-left first-letter:text-[64px] first-letter:leading-[0.86] first-letter:mr-4 first-letter:mt-1 first-letter:font-sans first-letter:font-bold first-letter:tracking-[-0.03em]'
                        : ''
                    }`}
                    style={{ fontFamily: bodyFontFamily }}
                  >
                    {wrapEditable(
                      para,
                      renderContentWithLinks(para, currentTheme, onNavigateToSlide),
                      { fieldHint: 'content' }
                    )}
                  </p>
                );
              })}

              {slide.items.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-current/10">
                  {slide.items.map((it, iIdx) => (
                    <div
                      key={iIdx}
                      className="leading-[1.82] tracking-[0.01em] opacity-85 text-[22px] flex items-baseline gap-4 font-sans"
                      style={{ fontFamily: bodyFontFamily }}
                    >
                      <span className={`${currentTheme.accent} opacity-55 select-none`}>—</span>
                      <span className="flex-1 min-w-0">
                        {wrapEditable(
                          it,
                          renderContentWithLinks(it, currentTheme, onNavigateToSlide),
                          { fieldHint: 'item' }
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {slide.table && <div className="pt-2 w-full">{renderEditorialTable(slide.table, hasImage)}</div>}
            </div>

            {/* Optional elegant editorial inset image */}
            {hasImage && (
              <div className="col-span-5 h-full max-h-[460px] flex items-center justify-center">
                <SlideImageView
                  image={readingImages[0]}
                  currentTheme={currentTheme}
                  maxHeight="max-h-[440px]"
                  imageClassName="object-cover"
                />
              </div>
            )}
          </div>
        </div>
      );
    }

    // 7. 비대칭 이미지 갤러리 및 자동 반응형 레이아웃 배치
    const isExplicitGallery = slide.type === 'gallery' || slide.layoutPreset === 'gallery' || slide.layoutPreset === 'image-gallery';
    const slideImages = slide.images || [];
    const nonImageContent = slide.content.filter(p => !p.match(/^!\[(.*?)\]\((.*?)\)$/));

    // 7-A. 갤러리 레이아웃 (명시적 gallery 또는 2장 이상의 이미지 감지)
    if (isExplicitGallery || slideImages.length >= 2) {
      if (slideImages.length === 0) {
        return (
          <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
            {renderBadge()}
            <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
              {wrapEditable(
                slide.title,
                renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'title', singleLine: true }
              )}
            </h2>
            {slide.subtitle && (
              <p className="opacity-65 mb-8 font-normal leading-[1.7] tracking-[0.01em] break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(26), fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  slide.subtitle,
                  renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'subtitle', singleLine: true }
                )}
              </p>
            )}
            <div className="flex-1 w-full rounded-[2px] border border-current/12 flex flex-col items-center justify-center p-10 my-auto">
              <ImageIcon className={`w-8 h-8 mb-5 opacity-40 ${currentTheme.accent}`} strokeWidth={1.3} />
              <h3 className="text-[26px] font-semibold mb-3 break-keep" style={{ fontFamily: headingFontFamily }}>
                이미지 갤러리 레이아웃
              </h3>
              <p className="opacity-65 text-[18px] leading-[1.78] max-w-md text-center font-sans break-keep" style={{ fontFamily: bodyFontFamily }}>
                이미지를 추가하면 비대칭 에디토리얼 비율로 자동 배치됩니다.
              </p>
            </div>
          </div>
        );
      }

      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          <div className="w-full flex items-end justify-between mb-8 gap-12">
            <div className="flex-1 min-w-0">
              {renderBadge()}
              <h2 className="font-semibold mb-2 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(54), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 48, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-65 font-normal leading-[1.7] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(25), fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </p>
              )}
            </div>
            <span className="font-mono text-[12px] tracking-[0.14em] opacity-50 tabular-nums shrink-0 pb-1">
              {String(slideImages.length).padStart(2, '0')} 도판
            </span>
          </div>

          {/* 비대칭 에디토리얼 갤러리 */}
          {slideImages.length === 1 ? (
            <div className="flex-1 w-full max-w-4xl mx-auto flex items-center justify-center my-auto">
              <SlideImageView image={slideImages[0]} currentTheme={currentTheme} maxHeight="max-h-[520px]" imageClassName="object-cover" />
            </div>
          ) : slideImages.length === 2 ? (
            <div className="flex-1 w-full grid grid-cols-12 gap-12 my-auto items-center">
              <div className="col-span-7 h-full max-h-[520px]">
                <SlideImageView image={slideImages[0]} currentTheme={currentTheme} maxHeight="max-h-[480px]" imageClassName="object-cover" />
              </div>
              <div className="col-span-5 h-full max-h-[440px] pt-10">
                <SlideImageView image={slideImages[1]} currentTheme={currentTheme} maxHeight="max-h-[390px]" imageClassName="object-cover" />
              </div>
            </div>
          ) : slideImages.length === 3 ? (
            <div className="flex-1 w-full grid grid-cols-12 gap-8 my-auto items-stretch">
              <div className="col-span-7 h-full max-h-[540px]">
                <SlideImageView image={slideImages[0]} currentTheme={currentTheme} maxHeight="max-h-[500px]" imageClassName="object-cover" />
              </div>
              <div className="col-span-5 flex flex-col gap-6 justify-between max-h-[540px]">
                <div className="flex-1 min-h-0">
                  <SlideImageView image={slideImages[1]} currentTheme={currentTheme} maxHeight="max-h-[225px]" imageClassName="object-cover" />
                </div>
                <div className="flex-1 min-h-0">
                  <SlideImageView image={slideImages[2]} currentTheme={currentTheme} maxHeight="max-h-[225px]" imageClassName="object-cover" />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-4 gap-8 my-auto items-stretch">
              {slideImages.map((img, idx) => (
                <div key={idx} className={idx % 2 === 1 ? 'pt-6' : ''}>
                  <SlideImageView
                    image={img}
                    currentTheme={currentTheme}
                    maxHeight="max-h-[400px]"
                    imageClassName="object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {(nonImageContent.length > 0 || slide.items.length > 0) && (
            <div className="mt-6 pt-4 border-t border-current/10 flex flex-wrap items-center gap-6 opacity-78 text-[19px] leading-[1.7] font-sans" style={{ fontFamily: bodyFontFamily }}>
              {nonImageContent.map((c, cIdx) => {
                const isHeading = c.startsWith('### ');
                const clean = isHeading ? c.replace(/^###\s+/, '') : c;
                return (
                  <span key={cIdx} className={isHeading ? `font-semibold ${currentTheme.accent}` : ''}>
                    {wrapEditable(
                      clean,
                      renderTextWithIcons(clean, 20, `${currentTheme.accent} inline-block mr-1`),
                      { fieldHint: isHeading ? 'heading' : 'content', singleLine: true }
                    )}
                  </span>
                );
              })}
              {slide.items.map((it, iIdx) => (
                <span key={iIdx} className="flex items-center gap-2.5">
                  <span className={`${currentTheme.accent} opacity-50`}>—</span>
                  <span>
                    {wrapEditable(
                      it,
                      renderTextWithIcons(it, 20, `${currentTheme.accent} inline-block mr-1`),
                      { fieldHint: 'item', singleLine: true }
                    )}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 7-B. 단일 이미지 + 텍스트/목록/표 -> 비대칭 분할 에디토리얼 레이아웃 (Split Image-Text)
    if (slideImages.length === 1 && (slide.items.length > 0 || nonImageContent.length > 0 || Boolean(slide.table))) {
      const isReverse = slide.align === 'right';

      return (
        <div className={`w-full h-full flex items-center gap-20 text-left ${isReverse ? 'flex-row-reverse' : ''}`}>
          {/* 텍스트/목록 컬럼 (52%) */}
          <div className="flex-1 flex flex-col justify-center space-y-6">
            <div>
              {renderBadge()}
              <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.16] text-balance break-keep whitespace-pre-line slide-heading" style={{ fontSize: getFontSize(58), fontFamily: headingFontFamily }}>
                {wrapEditable(
                  slide.title,
                  renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`),
                  { fieldHint: 'title', singleLine: true }
                )}
              </h2>
              {slide.subtitle && (
                <p className="opacity-68 mb-6 font-normal leading-[1.75] tracking-[0.01em] break-keep whitespace-pre-line slide-desc" style={{ fontSize: getFontSize(26), fontFamily: bodyFontFamily }}>
                  {wrapEditable(
                    slide.subtitle,
                    renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'subtitle', singleLine: true }
                  )}
                </p>
              )}
              <div className="w-12 h-px bg-current opacity-20" />
            </div>

            {nonImageContent.length > 0 && (
              <div className="space-y-5">
                {nonImageContent.map((p, pIdx) => {
                  if (p.startsWith('### ')) {
                    const headingBody = p.replace(/^###\s+/, '');
                    return (
                      <h3 key={pIdx} className={`font-semibold text-[28px] tracking-[-0.01em] slide-heading ${currentTheme.accent}`} style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          headingBody,
                          renderTextWithIcons(headingBody, 26, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'heading', singleLine: true }
                        )}
                      </h3>
                    );
                  }
                  if (p.startsWith('> ')) {
                    const quoteBody = p.replace(/^>\s*/, '');
                    return (
                      <blockquote key={pIdx} className="py-4 border-y border-current/12 text-[24px] italic leading-[1.8] opacity-92" style={{ fontFamily: headingFontFamily }}>
                        {wrapEditable(
                          quoteBody,
                          renderTextWithIcons(quoteBody, 22, `${currentTheme.accent} inline-block mr-2`),
                          { fieldHint: 'quote' }
                        )}
                      </blockquote>
                    );
                  }
                  return (
                    <p key={pIdx} className="leading-[1.86] tracking-[0.012em] opacity-90 text-[24px] font-sans" style={{ fontFamily: bodyFontFamily }}>
                      {wrapEditable(
                        p,
                        renderTextWithIcons(p, 22, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'content' }
                      )}
                    </p>
                  );
                })}
              </div>
            )}

            {slide.items.length > 0 && (
              <div className="space-y-4 pt-1">
                {slide.items.map((itm, iIdx) => (
                  <p key={iIdx} className="leading-[1.82] tracking-[0.01em] opacity-86 text-[23px] flex items-baseline gap-4 font-sans" style={{ fontFamily: bodyFontFamily }}>
                    <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
                    <span className="flex-1 min-w-0">
                      {wrapEditable(
                        itm,
                        renderTextWithIcons(itm, 22, `${currentTheme.accent} inline-block mr-2`),
                        { fieldHint: 'item' }
                      )}
                    </span>
                  </p>
                ))}
              </div>
            )}

            {slide.table && renderEditorialTable(slide.table, true)}
          </div>

          {/* 이미지 컬럼 (46%) */}
          <div className="w-[46%] h-full max-h-[580px] flex items-center justify-center">
            <SlideImageView
              image={slideImages[0]}
              currentTheme={currentTheme}
              maxHeight="max-h-[580px]"
              imageClassName="object-cover"
            />
          </div>
        </div>
      );
    }

    // 7-C. 단일 이미지 히어로 슬라이드 (설명 최소)
    if (slideImages.length === 1 && slide.items.length === 0 && nonImageContent.length <= 1) {
      return (
        <div className={`w-full h-full flex flex-col justify-start ${alignClass}`}>
          {renderBadge()}
          <h2 className="font-semibold mb-3 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(56), fontFamily: headingFontFamily }}>
            {wrapEditable(
              slide.title,
              renderTextWithIcons(slide.title, 50, `${currentTheme.accent} inline-block mr-2`),
              { fieldHint: 'title', singleLine: true }
            )}
          </h2>
          {slide.subtitle && (
            <p className="opacity-65 mb-6 font-normal leading-[1.7] tracking-[0.01em] break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(26), fontFamily: bodyFontFamily }}>
              {wrapEditable(
                slide.subtitle,
                renderTextWithIcons(slide.subtitle, 24, `${currentTheme.accent} inline-block mr-2`),
                { fieldHint: 'subtitle', singleLine: true }
              )}
            </p>
          )}

          <div className="flex-1 w-full max-w-[880px] aspect-video max-h-[520px] my-auto mx-auto flex items-center justify-center">
            <SlideImageView
              image={slideImages[0]}
              currentTheme={currentTheme}
              maxHeight="max-h-[520px]"
              imageClassName="object-cover"
            />
          </div>

          {nonImageContent.length > 0 && (
            <p className="mt-5 text-center opacity-70 text-[20px] leading-[1.75] font-sans w-full" style={{ fontFamily: bodyFontFamily }}>
              {wrapEditable(
                nonImageContent[0],
                renderTextWithIcons(nonImageContent[0], 20, `${currentTheme.accent} inline-block mr-1`),
                { fieldHint: 'content' }
              )}
            </p>
          )}
        </div>
      );
    }

    // 7-D. 기본 텍스트 / 에디토리얼 슬라이드 (인라인 이미지 및 표 파싱 포함)
    return (
      <div className={`w-full h-full flex flex-col justify-start ${alignClass} ${slide.table ? 'max-w-6xl' : 'max-w-5xl'}`}>
        {renderBadge()}
        <h2 className="font-semibold mb-4 tracking-[-0.02em] leading-[1.18] text-balance break-keep whitespace-pre-line slide-heading w-full" style={{ fontSize: getFontSize(62), fontFamily: headingFontFamily }}>
          {wrapEditable(
            slide.title,
            renderTextWithIcons(slide.title, 54, `${currentTheme.accent} inline-block mr-2`),
            { fieldHint: 'title', singleLine: true }
          )}
        </h2>
        {slide.subtitle && (
          <p className="opacity-65 mb-10 font-normal leading-[1.72] tracking-[0.01em] break-keep whitespace-pre-line slide-desc w-full" style={{ fontSize: getFontSize(28), fontFamily: bodyFontFamily }}>
            {wrapEditable(
              slide.subtitle,
              renderTextWithIcons(slide.subtitle, 26, `${currentTheme.accent} inline-block mr-2`),
              { fieldHint: 'subtitle', singleLine: true }
            )}
          </p>
        )}

        <div className="flex-1 w-full flex flex-col justify-center space-y-6">
          {slide.content.map((p, pIdx) => {
            const inlineImg = parseMarkdownImageToken(p);
            if (inlineImg) {
              return (
                <div key={pIdx} className="my-4 w-full max-w-[640px] mx-auto aspect-video max-h-[360px] flex items-center justify-center">
                  <SlideImageView image={inlineImg} currentTheme={currentTheme} maxHeight="max-h-[360px]" imageClassName="object-cover" />
                </div>
              );
            }
            if (p.startsWith('### ')) {
              const headingBody = p.replace(/^###\s+/, '');
              return (
                <h3
                  key={pIdx}
                  className={`font-semibold mt-4 mb-2 tracking-[-0.01em] leading-[1.32] ${currentTheme.accent}`}
                  style={{ fontSize: getFontSize(32), fontFamily: headingFontFamily }}
                >
                  {wrapEditable(
                    headingBody,
                    renderTextWithIcons(headingBody, 30, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'heading', singleLine: true }
                  )}
                </h3>
              );
            }
            if (p.startsWith('> ')) {
              const quoteBody = p.replace(/^>\s*/, '');
              return (
                <blockquote
                  key={pIdx}
                  className="py-5 my-3 border-y border-current/12 text-[30px] leading-[1.68] italic opacity-92"
                  style={{ fontFamily: headingFontFamily }}
                >
                  {wrapEditable(
                    quoteBody,
                    renderTextWithIcons(quoteBody, 28, `${currentTheme.accent} inline-block mr-2`),
                    { fieldHint: 'quote' }
                  )}
                </blockquote>
              );
            }
            return (
              <p key={pIdx} className="leading-[1.88] tracking-[0.012em] opacity-90 text-[27px]" style={{ fontFamily: bodyFontFamily }}>
                {wrapEditable(
                  p,
                  renderContentWithLinks(p, currentTheme, onNavigateToSlide),
                  { fieldHint: 'content' }
                )}
              </p>
            );
          })}
          {slide.table && renderEditorialTable(slide.table)}
          {slide.items.map((itm, iIdx) => {
            const inlineItemImg = parseMarkdownImageToken(itm);
            if (inlineItemImg) {
              return (
                <div key={iIdx} className="my-2 w-full max-w-[440px] aspect-video max-h-[240px]">
                  <SlideImageView image={inlineItemImg} currentTheme={currentTheme} maxHeight="max-h-[240px]" imageClassName="object-cover" />
                </div>
              );
            }
            return (
              <p key={iIdx} className="leading-[1.84] tracking-[0.01em] opacity-86 text-[26px] flex items-baseline gap-4" style={{ fontFamily: bodyFontFamily }}>
                <span className={`${currentTheme.accent} opacity-55 shrink-0`}>—</span>
                <span className="flex-1 min-w-0">
                  {wrapEditable(
                    itm,
                    renderContentWithLinks(itm, currentTheme, onNavigateToSlide),
                    { fieldHint: 'item' }
                  )}
                </span>
              </p>
            );
          })}
        </div>
      </div>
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
    bgHex: themeColors?.bg || currentTheme.previewColors?.bg || '#FFFFFF',
    accentHex: themeColors?.accent || currentTheme.previewColors?.accent || currentTheme.accentHex || '#B81D24',
    textHex: themeColors?.text || currentTheme.previewColors?.text || '#111111',
  });

  return (
    <SlideCursorContext.Provider
      value={{
        slideIndex: slideIndex ?? 0,
        onCursorTargetChange,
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
        {/* Slide Background Layers (Gradient/Mesh + Pattern/Texture + Auto Legibility Scrim) */}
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
    ps.tableSortable !== ns.tableSortable
  ) {
    return false;
  }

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
