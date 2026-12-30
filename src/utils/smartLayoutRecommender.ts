import { SlideData, SlideType } from '../types';
import {
  ALL_LAYOUT_SPECS,
  convertSlideToLayout,
  getLayoutSpec,
  hydrateStructuredFields,
  syncSlideDerivedFields,
} from '../data/layoutFieldSchemas';

export interface SmartLayoutCandidate {
  id: SlideType;
  nameKo: string;
  score: number;
}

export interface SmartLayoutFieldSignals {
  hasTitle: boolean;
  hasSubtitle: boolean;
  hasQuote: boolean;
  hasMeta: boolean;
  paragraphCount: number;
  totalBodyChars: number;
  itemCount: number;
  pairCount: number;
  columnCount: number;
  nonEmptyColumnItems: number;
  imageCount: number;
  hasTable: boolean;
  hasChart: boolean;
  hasBigStat: boolean;
  hasProfileMeta: boolean;
  isShortMinimal: boolean;
}

/**
 * Shallow-clones mutable collections on a SlideData record so preview conversions
 * never mutate the original snapshot.
 */
function cloneSlideSnapshot(slide: SlideData): SlideData {
  return {
    ...slide,
    items: [...(slide.items || [])],
    content: [...(slide.content || [])],
    bodyParagraphs: slide.bodyParagraphs ? [...slide.bodyParagraphs] : undefined,
    pairItems: slide.pairItems ? slide.pairItems.map((p) => ({ ...p })) : undefined,
    columns: slide.columns
      ? slide.columns.map((c) => ({ title: c.title, items: [...(c.items || [])] }))
      : undefined,
    images: slide.images ? slide.images.map((img) => ({ ...img })) : undefined,
    highlightWords: slide.highlightWords ? [...slide.highlightWords] : undefined,
    canvasObjects: slide.canvasObjects ? slide.canvasObjects.map((o) => ({ ...o })) : undefined,
    objectLayouts: slide.objectLayouts ? { ...slide.objectLayouts } : undefined,
    textScales: slide.textScales ? { ...slide.textScales } : undefined,
    table: slide.table
      ? { headers: [...slide.table.headers], rows: slide.table.rows.map((r) => [...r]) }
      : undefined,
    chart: slide.chart
      ? {
          ...slide.chart,
          dataPoints: slide.chart.dataPoints.map((d) => ({ ...d })),
        }
      : undefined,
  };
}

export function extractSmartLayoutSignals(slide: SlideData): SmartLayoutFieldSignals {
  const h = hydrateStructuredFields(slide);
  const title = (h.title || '').trim();
  const subtitle = (h.subtitle || '').trim();
  const quote = (h.quoteText || '').trim();
  const meta = (h.metaLine || '').trim();

  const bodyParagraphs = (h.bodyParagraphs || []).filter((p) => p.trim().length > 0);
  const items = (h.items || []).filter((it) => it.trim().length > 0);
  const pairItems = (h.pairItems || []).filter((p) => p.left.trim() || p.right.trim());
  const columns = (h.columns || []).filter((c) => c.title.trim() || (c.items || []).some((i) => i.trim()));
  const nonEmptyColumnItems = columns.reduce(
    (sum, c) => sum + (c.items || []).filter((i) => i.trim().length > 0).length,
    0
  );

  const imageCount = (h.images || []).filter((img) => Boolean(img?.url?.trim())).length;
  const hasTable = Boolean(h.table && h.table.headers.length > 0 && h.table.rows.length > 0);
  const hasChart = Boolean(h.chart && h.chart.dataPoints && h.chart.dataPoints.length > 0);
  const hasBigStat = Boolean((h.bigStatValue || '').trim());
  const hasProfileMeta = Boolean((h.profileRole || '').trim() || (h.profileContact || '').trim());

  const totalBodyChars =
    bodyParagraphs.join(' ').length +
    items.join(' ').length +
    pairItems.map((p) => `${p.left} ${p.right}`).join(' ').length +
    quote.length;

  const isShortMinimal =
    totalBodyChars <= 90 &&
    items.length <= 2 &&
    pairItems.length === 0 &&
    columns.length === 0 &&
    !hasTable &&
    !hasChart &&
    !hasBigStat;

  return {
    hasTitle: title.length > 0,
    hasSubtitle: subtitle.length > 0,
    hasQuote: quote.length > 0,
    hasMeta: meta.length > 0,
    paragraphCount: bodyParagraphs.length,
    totalBodyChars,
    itemCount: items.length,
    pairCount: pairItems.length,
    columnCount: columns.length,
    nonEmptyColumnItems,
    imageCount,
    hasTable,
    hasChart,
    hasBigStat,
    hasProfileMeta,
    isShortMinimal,
  };
}

/**
 * Deterministic content-fit scoring for all 31 layouts.
 * Returns only genuinely well-fitting alternatives (excluding current layout and
 * avoiding empty dummy chart/table/big-number/gallery shells when data is absent).
 */
export function getSmartLayoutCandidates(
  slide: SlideData,
  maxCount = 8
): SmartLayoutCandidate[] {
  const currentId = getLayoutSpec(slide.layoutPreset || slide.type).id;
  const sig = extractSmartLayoutSignals(slide);

  const totalListLike =
    sig.itemCount + sig.pairCount + sig.nonEmptyColumnItems;
  const hasNarrative = sig.paragraphCount > 0 || sig.hasQuote || sig.totalBodyChars >= 40;

  const candidates: SmartLayoutCandidate[] = [];

  for (const spec of ALL_LAYOUT_SPECS) {
    if (spec.id === currentId) continue;

    let score = 0;

    switch (spec.id) {
      // Strictly gated data/media layouts: never recommend empty placeholders
      case 'chart':
        if (!sig.hasChart) continue;
        score = 100;
        break;
      case 'schedule-table':
        if (!sig.hasTable) continue;
        score = 100;
        break;
      case 'big-number':
        if (!sig.hasBigStat) continue;
        score = 98;
        break;
      case 'gallery':
        if (sig.imageCount < 2) continue;
        score = 96 + Math.min(sig.imageCount, 4);
        break;
      case 'image-full':
        if (sig.imageCount < 1) continue;
        score = sig.isShortMinimal ? 90 : 72;
        break;
      case 'visual-split':
        if (sig.imageCount < 1) continue;
        score = hasNarrative || totalListLike > 0 ? 94 : 68;
        break;
      case 'profile-team':
        if (!sig.hasProfileMeta && sig.imageCount < 1) continue;
        score = sig.hasProfileMeta ? 92 : 66;
        break;

      // Quote / Scripture / Testimony / Focus / Editorial
      case 'quote':
        if (sig.hasQuote) score = 90;
        else if (sig.isShortMinimal && sig.hasTitle) score = 62;
        else if (sig.paragraphCount === 1 && sig.totalBodyChars <= 160) score = 58;
        break;
      case 'scripture':
        if (sig.hasQuote) score = 88;
        else if (sig.isShortMinimal && sig.hasTitle) score = 56;
        break;
      case 'testimony':
        if (sig.hasQuote || sig.paragraphCount >= 1) score = 74;
        if (sig.imageCount >= 1) score += 16;
        break;
      case 'content-focus':
        if (sig.paragraphCount >= 1 || sig.totalBodyChars >= 80) score = 82;
        else if (sig.hasQuote) score = 68;
        else if (totalListLike >= 2) score = 52;
        break;
      case 'terminal':
        if (sig.itemCount >= 1 || sig.paragraphCount >= 1) score = 46;
        break;

      // Basic / Cover / Section Divider
      case 'cover':
        if (sig.isShortMinimal && sig.hasTitle) score = 84;
        if (sig.imageCount >= 1 && sig.isShortMinimal) score += 10;
        break;
      case 'section-divider':
        if (sig.isShortMinimal && sig.hasTitle) score = 80;
        break;

      // Mission domain layouts
      case 'field-report':
        if (sig.paragraphCount >= 1 || totalListLike >= 2) score = 76;
        if (sig.imageCount >= 1) score += 14;
        if (sig.hasMeta) score += 6;
        break;
      case 'prayer':
        if (totalListLike >= 2 && totalListLike <= 6) score = 72;
        else if (sig.paragraphCount >= 1) score = 52;
        break;
      case 'stewardship':
        if (sig.pairCount >= 2 || sig.itemCount >= 2 || sig.hasTable) score = 68;
        if (sig.pairCount >= 2) score += 16;
        break;
      case 'partnership':
        if (sig.columnCount >= 2 || totalListLike >= 2) score = 70;
        if (sig.columnCount === 2) score += 14;
        break;

      // Split / Column / Comparison layouts
      case 'split':
        if (hasNarrative && (totalListLike >= 1 || sig.hasSubtitle)) score = 78;
        else if (sig.paragraphCount >= 2 || totalListLike >= 2) score = 64;
        break;
      case 'two-column':
        if (sig.columnCount === 2) score = 92;
        else if (totalListLike >= 2) score = 74;
        break;
      case 'before-after':
        if (sig.columnCount === 2) score = 84;
        else if (totalListLike >= 2) score = 62;
        break;
      case 'three-column':
        if (sig.columnCount >= 3) score = 92;
        else if (totalListLike >= 3) score = 76;
        break;

      // Lists / Cards / Structured grids
      case 'list':
        if (sig.itemCount >= 2) score = 84;
        else if (totalListLike >= 2) score = 72;
        else if (sig.paragraphCount >= 2) score = 54;
        break;
      case 'lookbook':
        if (sig.pairCount >= 2 || sig.itemCount >= 2) score = 78;
        if (sig.imageCount >= 1) score += 12;
        break;
      case 'four-grid':
        if (totalListLike >= 4) score = 88;
        else if (totalListLike >= 3) score = 64;
        break;
      case 'faq-qa':
        if (sig.pairCount >= 2) score = 82;
        else if (sig.itemCount >= 2) score = 58;
        break;

      // KPI / Diagram / Flow layouts (require structured pairs/items)
      case 'kpi-triple':
        if (sig.pairCount >= 3) score = 84;
        else if (sig.pairCount === 2) score = 62;
        break;
      case 'stats':
        if (sig.pairCount >= 2) score = 82;
        else if (sig.itemCount >= 2) score = 54;
        break;
      case 'process':
        if (sig.pairCount >= 2 || sig.itemCount >= 2) score = 78;
        break;
      case 'timeline':
        if (sig.pairCount >= 2 || sig.itemCount >= 2) score = 76;
        break;
      case 'matrix':
        if (totalListLike >= 4) score = 80;
        else if (sig.columnCount >= 2) score = 60;
        break;
    }

    if (score >= 52) {
      candidates.push({ id: spec.id, nameKo: spec.nameKo, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, maxCount);
}

/**
 * Generates a non-destructive preview slide converted from an immutable original snapshot:
 * - Never injects dummy chart/table/big-number placeholders.
 * - Preserves all user style & non-layout properties (background, custom image, filters,
 *   fontSize, align, fontFamily, canvasObjects, objectLayouts, textScales, speakerNotes).
 */
export function buildSmartLayoutPreviewSlide(
  originalSlide: SlideData,
  targetLayoutId: SlideType
): SlideData {
  const snapshot = cloneSlideSnapshot(originalSlide);
  const converted = convertSlideToLayout(snapshot, targetLayoutId);

  // Remove any synthetic dummy placeholders convertSlideToLayout creates for empty slides
  const preservedTable = originalSlide.table
    ? {
        headers: [...originalSlide.table.headers],
        rows: originalSlide.table.rows.map((r) => [...r]),
      }
    : undefined;

  const preservedChart = originalSlide.chart
    ? {
        ...originalSlide.chart,
        dataPoints: originalSlide.chart.dataPoints.map((d) => ({ ...d })),
      }
    : undefined;

  const hadBigStat = Boolean((originalSlide.bigStatValue || '').trim());

  const merged: SlideData = {
    ...converted,
    // Keep strictly original data-only slots (no fake defaults)
    table: preservedTable,
    chart: preservedChart,
    chartType: preservedChart?.type ?? originalSlide.chartType,
    bigStatValue: hadBigStat ? originalSlide.bigStatValue : '',
    bigStatUnit: hadBigStat ? originalSlide.bigStatUnit : '',
    bigStatLabel: hadBigStat ? originalSlide.bigStatLabel : '',
    bigStatNote: hadBigStat ? originalSlide.bigStatNote : '',
    // Explicitly preserve all user style & auxiliary properties
    align: originalSlide.align,
    fontSize: originalSlide.fontSize,
    fontFamily: originalSlide.fontFamily,
    background: originalSlide.background,
    backgroundPattern: originalSlide.backgroundPattern,
    backgroundOpacity: originalSlide.backgroundOpacity,
    backgroundLegibilityGuard: originalSlide.backgroundLegibilityGuard,
    backgroundImage: originalSlide.backgroundImage,
    backgroundImageFit: originalSlide.backgroundImageFit,
    backgroundImageOpacity: originalSlide.backgroundImageOpacity,
    backgroundImagePosition: originalSlide.backgroundImagePosition,
    backgroundImageBrightness: originalSlide.backgroundImageBrightness,
    backgroundImageContrast: originalSlide.backgroundImageContrast,
    backgroundImageBlur: originalSlide.backgroundImageBlur,
    backgroundImageGrayscale: originalSlide.backgroundImageGrayscale,
    backgroundImageScale: originalSlide.backgroundImageScale,
    tableSortable: originalSlide.tableSortable,
    speakerNotes: originalSlide.speakerNotes,
    icon: originalSlide.icon,
    canvasObjects: originalSlide.canvasObjects
      ? originalSlide.canvasObjects.map((o) => ({ ...o }))
      : undefined,
    objectLayouts: originalSlide.objectLayouts ? { ...originalSlide.objectLayouts } : undefined,
    textScales: originalSlide.textScales ? { ...originalSlide.textScales } : undefined,
  };

  return syncSlideDerivedFields(merged);
}
