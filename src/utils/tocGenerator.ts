import { SlideData } from '../types';

export interface TocItem {
  id: number;
  originalIndex: number; // 0-based
  slideNumber: number; // 1-based original
  title: string;
  subtitle?: string;
  category?: string;
  included: boolean;
}

export interface TocGeneratorConfig {
  title: string;
  subtitle: string;
  numberingStyle: 'padded' | 'chapter' | 'none'; // '01. Title' | 'CHAPTER 01 : Title' | 'Title'
  includeSubnotes: boolean;
  insertionPosition: 'after-cover' | 'at-current' | 'replace-current' | 'at-start';
  categoryBadge?: string;
}

export const DEFAULT_TOC_CONFIG: TocGeneratorConfig = {
  title: 'AGENDA & INDEX',
  subtitle: '전체 프레젠테이션 핵심 순서 및 바로가기',
  numberingStyle: 'padded',
  includeSubnotes: true,
  insertionPosition: 'after-cover',
  categoryBadge: 'AGENDA'
};

/**
 * Checks if a slide is an existing agenda or TOC slide
 */
export function isSlideAgendaOrToc(slide?: SlideData | null): boolean {
  if (!slide) return false;
  return (
    slide.type === 'agenda' ||
    slide.type === 'toc' ||
    slide.layoutPreset === 'agenda' ||
    slide.layoutPreset === 'toc' ||
    slide.layoutPreset === 'index' ||
    slide.category?.toUpperCase() === 'AGENDA' ||
    slide.category?.toUpperCase() === 'INDEX' ||
    /^(목차|아젠다|AGENDA|INDEX|TABLE OF CONTENTS)/i.test(slide.title?.trim() || '')
  );
}

/**
 * Checks if a slide is a cover / title slide
 */
export function isSlideCover(slide?: SlideData | null, index: number = 0): boolean {
  if (!slide) return false;
  return (
    index === 0 ||
    slide.type === 'cover' ||
    slide.layoutPreset === 'cover' ||
    slide.layoutPreset === 'title' ||
    /^(표지|TITLE|COVER)/i.test(slide.title?.trim() || '')
  );
}

/**
 * Extracts clean, presentable title from slide
 */
export function getCleanSlideTitle(slide: SlideData, fallbackIndex: number): string {
  let title = (slide.title || '').trim();
  // Strip leading markdown tags like #, **, :icon:
  title = title.replace(/^#+\s*/, '');
  title = title.replace(/^\*\*|\*\*$/g, '');
  title = title.replace(/^:[a-z0-9_-]+:\s*/i, '');
  title = title.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s]|\[\d+\])\s*/, ''); // strip leading numbering
  return title || `슬라이드 ${fallbackIndex + 1}`;
}

/**
 * Parses all slides in the deck to produce candidate TOC items
 */
export function parseDeckForToc(
  slides: SlideData[],
  options: { skipCover?: boolean; skipExistingToc?: boolean } = { skipCover: true, skipExistingToc: true }
): TocItem[] {
  const result: TocItem[] = [];

  slides.forEach((slide, idx) => {
    const isAgenda = isSlideAgendaOrToc(slide);
    const isCover = isSlideCover(slide, idx);

    // Skip existing Agenda slide so it doesn't index itself
    if (options.skipExistingToc && isAgenda) {
      return;
    }

    const cleanTitle = getCleanSlideTitle(slide, idx);

    // Subtitle extraction: prefer slide.subtitle, or first content line / bullet
    let cleanSubtitle = (slide.subtitle || '').trim();
    if (!cleanSubtitle && slide.items.length > 0) {
      const firstItem = slide.items[0].trim();
      const colonIdx = firstItem.indexOf(':');
      if (colonIdx !== -1) {
        cleanSubtitle = firstItem.slice(colonIdx + 1).trim();
      } else if (firstItem.length < 40) {
        cleanSubtitle = firstItem;
      }
    }

    // Strip markdown formatting from subtitle
    cleanSubtitle = cleanSubtitle.replace(/^\*\*|\*\*$/g, '').replace(/^:[a-z0-9_-]+:\s*/i, '');

    const shouldInclude = !(options.skipCover && isCover);

    result.push({
      id: slide.id || idx,
      originalIndex: idx,
      slideNumber: idx + 1,
      title: cleanTitle,
      subtitle: cleanSubtitle || undefined,
      category: slide.category,
      included: shouldInclude
    });
  });

  return result;
}

/**
 * Formats individual TOC item title based on numbering style
 */
export function formatTocItemTitle(title: string, index: number, style: 'padded' | 'chapter' | 'none'): string {
  const numStr = String(index + 1).padStart(2, '0');
  switch (style) {
    case 'padded':
      return `${numStr}. ${title}`;
    case 'chapter':
      return `CHAPTER ${numStr} : ${title}`;
    case 'none':
    default:
      return title;
  }
}

/**
 * Computes the target slide number for a TOC item taking into account whether a new slide was inserted
 */
export function computeTargetSlideNumber(
  itemOriginalIndex: number,
  insertionPosition: 'after-cover' | 'at-current' | 'replace-current' | 'at-start',
  currentSlideIdx: number,
  deckLength: number
): number {
  if (insertionPosition === 'replace-current') {
    return itemOriginalIndex + 1;
  }

  let insertIdx = 1; // default after-cover (index 1)
  if (insertionPosition === 'at-start') {
    insertIdx = 0;
  } else if (insertionPosition === 'at-current') {
    insertIdx = Math.min(deckLength, currentSlideIdx + 1);
  } else if (insertionPosition === 'after-cover') {
    insertIdx = Math.min(deckLength, 1);
  }

  // If item original index is at or after the inserted slide's index, it shifts forward by 1
  if (itemOriginalIndex >= insertIdx) {
    return itemOriginalIndex + 2;
  }
  return itemOriginalIndex + 1;
}

/**
 * Generates the full markdown block for the Agenda/TOC slide
 */
export function generateTocMarkdown(
  items: TocItem[],
  config: TocGeneratorConfig = DEFAULT_TOC_CONFIG,
  currentSlideIdx: number = 0,
  deckLength: number = items.length
): string {
  const includedItems = items.filter(it => it.included);

  const commentParts = ['layout: agenda'];
  if (config.categoryBadge) {
    commentParts.push(`category: ${config.categoryBadge}`);
  }
  const commentTag = `<!-- ${commentParts.join(', ')} -->`;

  const lines: string[] = [
    commentTag,
    `# ${config.title.trim() || 'AGENDA & INDEX'}`
  ];

  if (config.subtitle.trim()) {
    lines.push(`## ${config.subtitle.trim()}`);
  }

  lines.push(''); // blank line

  includedItems.forEach((item, displayIdx) => {
    const formattedTitle = formatTocItemTitle(item.title, displayIdx, config.numberingStyle);
    const targetSlideNumber = computeTargetSlideNumber(
      item.originalIndex,
      config.insertionPosition,
      currentSlideIdx,
      deckLength
    );

    let itemLine = `- [${formattedTitle}](#slide-${targetSlideNumber})`;
    if (config.includeSubnotes && item.subtitle) {
      itemLine += ` : ${item.subtitle}`;
    }

    lines.push(itemLine);
  });

  return lines.join('\n');
}

/**
 * Inserts or replaces the generated TOC slide into the deck's full markdown string
 */
export function insertOrUpdateTocSlide(
  markdown: string,
  tocMarkdown: string,
  insertionPosition: 'after-cover' | 'at-current' | 'replace-current' | 'at-start',
  currentSlideIdx: number = 0
): { updatedMarkdown: string; targetIndex: number } {
  const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
  const cleanTocBlock = tocMarkdown.trim();

  let targetIndex = 1;

  switch (insertionPosition) {
    case 'replace-current': {
      if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
        blocks[currentSlideIdx] = cleanTocBlock;
        targetIndex = currentSlideIdx;
      } else {
        blocks.push(cleanTocBlock);
        targetIndex = blocks.length - 1;
      }
      break;
    }

    case 'at-start': {
      blocks.unshift(cleanTocBlock);
      targetIndex = 0;
      break;
    }

    case 'at-current': {
      const pos = Math.min(blocks.length, currentSlideIdx + 1);
      blocks.splice(pos, 0, cleanTocBlock);
      targetIndex = pos;
      break;
    }

    case 'after-cover':
    default: {
      const pos = blocks.length > 0 ? 1 : 0;
      blocks.splice(pos, 0, cleanTocBlock);
      targetIndex = pos;
      break;
    }
  }

  const updatedMarkdown = blocks.join('\n\n---\n\n');
  return { updatedMarkdown, targetIndex };
}
