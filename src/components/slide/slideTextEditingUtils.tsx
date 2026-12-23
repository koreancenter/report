import React from 'react';
import { SlideImage, SlideTheme } from '../../types';
import { renderTextWithIcons } from '../../utils/slideIcons';

let appTextClipboardBuffer = '';

export async function writeTextToAppClipboard(text: string): Promise<void> {
  appTextClipboardBuffer = text;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }
  } catch (_) {}
}

export async function readTextFromAppClipboard(): Promise<string> {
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

export function parseMarkdownImageToken(str: string): SlideImage | null {
  const match = str.match(/^!\[(.*?)\]\s*\((.*?)\)$/);
  if (match) {
    return {
      alt: match[1]?.trim() || '',
      url: match[2]?.trim() || '',
      caption: match[1]?.trim() || undefined,
    };
  }
  return null;
}

/**
 * 텍스트 내의 내부 슬라이드 링크([텍스트](#slide-3)) 및 웹 링크를 인터랙티브 앵커로 변환
 * (허용 목록 스킴만 링크로 변환하고 위험 스킴은 일반 텍스트로 처리)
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
        renderTextWithIcons(
          text.substring(lastIndex, match.index),
          24,
          `${currentTheme.accent} inline-block mr-2`
        )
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
      renderTextWithIcons(
        text.substring(lastIndex),
        24,
        `${currentTheme.accent} inline-block mr-2`
      )
    );
  }

  return <>{nodes}</>;
}

export const INLINE_BREAK_DECODE_REGEX = /[ \t]*(?:<br\s*\/?>|\\\\|\\n)[ \t]*/gi;

export function toEditorDraft(raw: string): string {
  return raw.replace(INLINE_BREAK_DECODE_REGEX, '\n');
}

export type InlineWrapMarker = '**' | '*' | '~~' | '`';

export function isSelectionWrappedWith(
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

export function toggleMarkdownWrap(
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

export function insertExplicitBreakToken(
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

export function removeRawRangeCleaningEmptyMarkers(
  value: string,
  start: number,
  end: number
): string {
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

export interface CanvasTextSelectionState {
  rawStart: number;
  rawEnd: number;
  selectedPlain: string;
  anchorRect: { top: number; bottom: number; left: number; width: number };
}

export function computePopoverCoords(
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
