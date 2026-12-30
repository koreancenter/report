import { SlideData, SlideType } from '../types';
import { parseMarkdownToSlides } from '../parser';
import { hydrateStructuredFields, syncSlideDerivedFields, createSlideForLayout } from '../data/layoutFieldSchemas';

/**
 * One-time read-only converter for legacy markdown strings stored in localStorage
 * or imported from .md backup files into structured JSON SlideData[].
 */
export function importLegacyMarkdownToSlides(markdown: string): SlideData[] {
  if (!markdown || !markdown.trim()) {
    return [createSlideForLayout('cover', 1)];
  }
  try {
    const parsed = parseMarkdownToSlides(markdown);
    if (!parsed || parsed.length === 0) {
      return [createSlideForLayout('cover', 1)];
    }
    return parsed.map((slide, idx) =>
      syncSlideDerivedFields(
        hydrateStructuredFields({
          ...slide,
          id: slide.id || idx + 1,
        })
      )
    );
  } catch {
    return [createSlideForLayout('cover', 1)];
  }
}

/**
 * One-way markdown serializer solely for optional .md backup file download.
 */
export function serializeSlidesToMarkdownBackup(slides: SlideData[]): string {
  return slides
    .map((s) => {
      const synced = syncSlideDerivedFields(s);
      const meta: string[] = [`layout: ${synced.layoutPreset || synced.type}`];
      if (synced.align && synced.align !== 'left') meta.push(`align: ${synced.align}`);
      if (synced.fontSize && synced.fontSize !== 'normal') meta.push(`size: ${synced.fontSize}`);
      if (synced.category) meta.push(`category: ${synced.category}`);
      if (synced.background) meta.push(`bg: ${synced.background}`);
      if (synced.backgroundPattern) meta.push(`pattern: ${synced.backgroundPattern}`);
      if (synced.icon) meta.push(`icon: ${synced.icon}`);

      const lines: string[] = [`<!-- ${meta.join(', ')} -->`];
      lines.push(`# ${synced.title || ''}`);
      if (synced.subtitle) lines.push(`## ${synced.subtitle}`);
      if (synced.content && synced.content.length > 0) {
        lines.push('');
        lines.push(...synced.content);
      }
      if (synced.items && synced.items.length > 0) {
        lines.push('');
        lines.push(...synced.items.map((it) => `- ${it}`));
      }
      if (synced.images && synced.images.length > 0) {
        lines.push('');
        lines.push(...synced.images.map((img) => `![${img.alt || synced.title}](${img.url})`));
      }
      if (synced.table && synced.table.headers.length > 0) {
        lines.push('');
        lines.push(`| ${synced.table.headers.join(' | ')} |`);
        lines.push(`| ${synced.table.headers.map(() => '---').join(' | ')} |`);
        synced.table.rows.forEach((row) => {
          lines.push(`| ${synced.table!.headers.map((_, idx) => row[idx] ?? '').join(' | ')} |`);
        });
      }
      if (synced.speakerNotes) {
        lines.push('');
        lines.push(`<!-- notes: ${synced.speakerNotes} -->`);
      }
      return lines.join('\n');
    })
    .join('\n\n---\n\n');
}

/**
 * Pure JSON find & replace across all slide structured fields.
 */
export function findAndReplaceInSlidesJson(
  slides: SlideData[],
  query: string,
  replacement: string,
  caseSensitive = false
): { nextSlides: SlideData[]; totalReplaced: number } {
  const cleanQuery = query.trim();
  if (!cleanQuery) return { nextSlides: slides, totalReplaced: 0 };

  const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escapeRegex(cleanQuery), caseSensitive ? 'g' : 'gi');
  let totalReplaced = 0;

  const replaceStr = (val?: string): string => {
    if (!val) return val ?? '';
    return val.replace(regex, () => {
      totalReplaced += 1;
      return replacement;
    });
  };

  const nextSlides = slides.map((s) => {
    const updated: SlideData = {
      ...s,
      title: replaceStr(s.title),
      subtitle: replaceStr(s.subtitle),
      category: replaceStr(s.category),
      metaLine: replaceStr(s.metaLine),
      quoteText: replaceStr(s.quoteText),
      quoteAuthor: replaceStr(s.quoteAuthor),
      bigStatValue: replaceStr(s.bigStatValue),
      bigStatUnit: replaceStr(s.bigStatUnit),
      bigStatLabel: replaceStr(s.bigStatLabel),
      bigStatNote: replaceStr(s.bigStatNote),
      profileRole: replaceStr(s.profileRole),
      profileContact: replaceStr(s.profileContact),
      speakerNotes: replaceStr(s.speakerNotes),
      bodyParagraphs: s.bodyParagraphs?.map(replaceStr),
      items: (s.items || []).map(replaceStr),
      pairItems: s.pairItems?.map((p) => ({
        left: replaceStr(p.left),
        right: replaceStr(p.right),
      })),
      columns: s.columns?.map((c) => ({
        title: replaceStr(c.title),
        items: c.items.map(replaceStr),
      })),
      table: s.table
        ? {
            headers: s.table.headers.map(replaceStr),
            rows: s.table.rows.map((r) => r.map(replaceStr)),
          }
        : undefined,
    };
    return syncSlideDerivedFields(updated);
  });

  return { nextSlides, totalReplaced };
}

/**
 * Generates a fresh starter deck in pure JSON (no markdown string dependency).
 */
export function createStarterJsonDeck(): SlideData[] {
  const layouts: SlideType[] = ['cover', 'scripture', 'field-report', 'prayer', 'partnership'];
  return layouts.map((layout, idx) => createSlideForLayout(layout, idx + 1));
}
