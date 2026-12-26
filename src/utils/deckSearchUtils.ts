export interface DeckSlideSegment {
  slideIdx: number;
  start: number;
  end: number;
  raw: string;
  title: string;
}

export interface DeckSearchMatch {
  slideIdx: number;
  slideTitle: string;
  matchCount: number;
  snippet: string;
}

export interface DeckReplaceResult {
  updatedMarkdown: string;
  replacedCount: number;
  affectedSlides: number;
}

export function escapeRegExpLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Splits markdown into slide segments using standalone `---` delimiters
 * while ignoring horizontal rules inside fenced code blocks.
 */
export function splitMarkdownIntoSlideSegments(markdown: string): DeckSlideSegment[] {
  const lines = markdown.split('\n');
  const segments: DeckSlideSegment[] = [];
  let currentStart = 0;
  let cursor = 0;
  let inFence = false;
  let segLines: string[] = [];

  const flushSegment = (endOffset: number) => {
    const raw = segLines.join('\n');
    const headingMatch = raw.match(/^\s*#{1,3}\s+(.+)$/m);
    const firstNonComment = segLines.find(
      (line) => line.trim() && !line.trim().startsWith('<!--')
    );
    const title = (headingMatch?.[1] || firstNonComment || '제목 없는 장면')
      .replace(/[*_`~]/g, '')
      .trim()
      .slice(0, 60);

    segments.push({
      slideIdx: segments.length,
      start: currentStart,
      end: endOffset,
      raw,
      title: title || '제목 없는 장면',
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const isFenceToggle = trimmed.startsWith('```') || trimmed.startsWith('~~~');
    if (isFenceToggle) {
      inFence = !inFence;
    }

    if (!inFence && /^-{3,}\s*$/.test(trimmed)) {
      const segEnd = cursor > 0 ? cursor - 1 : 0;
      flushSegment(segEnd);
      segLines = [];
      currentStart = cursor + line.length + 1;
    } else {
      segLines.push(line);
    }

    cursor += line.length + (i < lines.length - 1 ? 1 : 0);
  }

  flushSegment(markdown.length);
  return segments;
}

function buildMatchSnippet(text: string, query: string, caseSensitive: boolean): string {
  const haystack = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  const pos = haystack.indexOf(needle);
  if (pos === -1) return '';

  const start = Math.max(0, pos - 24);
  const end = Math.min(text.length, pos + query.length + 36);
  const slice = text.slice(start, end).replace(/\s+/g, ' ').trim();
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${slice}${suffix}`;
}

export function findMatchesInDeck(
  markdown: string,
  query: string,
  options: { caseSensitive?: boolean } = {}
): { matches: DeckSearchMatch[]; totalMatches: number } {
  const needle = query;
  if (!needle) {
    return { matches: [], totalMatches: 0 };
  }
  const caseSensitive = Boolean(options.caseSensitive);
  const flags = caseSensitive ? 'g' : 'gi';
  const regex = new RegExp(escapeRegExpLiteral(needle), flags);
  const segments = splitMarkdownIntoSlideSegments(markdown);

  const matches: DeckSearchMatch[] = [];
  let totalMatches = 0;

  for (const seg of segments) {
    const found = seg.raw.match(regex);
    if (found && found.length > 0) {
      totalMatches += found.length;
      matches.push({
        slideIdx: seg.slideIdx,
        slideTitle: seg.title,
        matchCount: found.length,
        snippet: buildMatchSnippet(seg.raw, needle, caseSensitive),
      });
    }
  }

  return { matches, totalMatches };
}

export function findAndReplaceInDeck(
  markdown: string,
  query: string,
  replacement: string,
  options: { caseSensitive?: boolean; targetSlideIdx?: number | null } = {}
): DeckReplaceResult {
  if (!query) {
    return { updatedMarkdown: markdown, replacedCount: 0, affectedSlides: 0 };
  }

  const caseSensitive = Boolean(options.caseSensitive);
  const flags = caseSensitive ? 'g' : 'gi';
  const regex = new RegExp(escapeRegExpLiteral(query), flags);
  const targetIdx =
    typeof options.targetSlideIdx === 'number' ? options.targetSlideIdx : null;

  if (targetIdx === null) {
    const allMatches = markdown.match(regex);
    if (!allMatches || allMatches.length === 0) {
      return { updatedMarkdown: markdown, replacedCount: 0, affectedSlides: 0 };
    }
    const { matches } = findMatchesInDeck(markdown, query, { caseSensitive });
    const updatedMarkdown = markdown.replace(regex, () => replacement);
    return {
      updatedMarkdown,
      replacedCount: allMatches.length,
      affectedSlides: matches.length,
    };
  }

  const segments = splitMarkdownIntoSlideSegments(markdown);
  const target = segments[targetIdx];
  if (!target) {
    return { updatedMarkdown: markdown, replacedCount: 0, affectedSlides: 0 };
  }

  const slideMatches = target.raw.match(regex);
  if (!slideMatches || slideMatches.length === 0) {
    return { updatedMarkdown: markdown, replacedCount: 0, affectedSlides: 0 };
  }

  const replacedSegment = target.raw.replace(regex, () => replacement);
  const updatedMarkdown =
    markdown.slice(0, target.start) + replacedSegment + markdown.slice(target.end);

  return {
    updatedMarkdown,
    replacedCount: slideMatches.length,
    affectedSlides: 1,
  };
}
