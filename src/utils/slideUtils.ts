import { SlideData } from '../types';

/**
 * 슬라이드의 카테고리/성격 뱃지 텍스트를 반환합니다.
 * 명시적 카테고리가 지정되어 있으면 우선 적용되며, 없으면 슬라이드 타입에 맞게 자동 산출합니다.
 */
export function getSlideCategory(slide?: SlideData | null): string {
  if (!slide) return '';
  if (slide.category) return slide.category;
  switch (slide.type) {
    case 'cover':
      return ''; // 표지 슬라이드는 뱃지 생략
    case 'quote':
      return 'MANIFESTO';
    case 'lookbook':
      return 'COLLECTION';
    case 'split':
      return 'ARCHITECTURE';
    case 'stats':
      return 'BENCHMARK METRICS';
    case 'chart':
      return 'DATA VISUALIZATION';
    case 'two-column':
      return 'CONTRAST ANALYSIS';
    case 'terminal':
      return 'SYSTEM SPECIFICATION';
    case 'list':
      return 'KEY PRINCIPLES';
    case 'process':
      return 'PROCESS FLOW';
    case 'timeline':
      return 'TIMELINE & MILESTONES';
    case 'matrix':
      return '2X2 STRATEGIC MATRIX';
    case 'text':
    default:
      return 'EDITORIAL';
  }
}

/**
 * 마크다운 원본 텍스트에서 특정 슬라이드 인덱스(0-based)의 시작/끝 문자열 위치를 계산합니다.
 */
export function findSlideRangeInMarkdown(markdown: string, targetIdx: number): { start: number; end: number } {
  if (!markdown || markdown.trim() === '') {
    return { start: 0, end: 0 };
  }

  const separatorRegex = /(?:\r?\n|^)\\?---(?:\r?\n|$)/g;
  let match: RegExpExecArray | null;
  const blocks: { start: number; end: number }[] = [];
  let lastIndex = 0;

  while ((match = separatorRegex.exec(markdown)) !== null) {
    const blockText = markdown.substring(lastIndex, match.index);
    if (blockText.trim() !== '' || blocks.length > 0) {
      blocks.push({ start: lastIndex, end: match.index });
    }
    lastIndex = match.index + match[0].length;
  }

  const tailText = markdown.substring(lastIndex);
  if (tailText.trim() !== '' || blocks.length > 0) {
    blocks.push({ start: lastIndex, end: markdown.length });
  }

  const validBlocks = blocks.filter(b => markdown.substring(b.start, b.end).trim() !== '');

  if (targetIdx >= 0 && targetIdx < validBlocks.length) {
    const blk = validBlocks[targetIdx];
    let s = blk.start;
    while (s < blk.end && /\s/.test(markdown[s])) s++;
    let e = blk.end;
    while (e > s && /\s/.test(markdown[e - 1])) e--;
    return { start: s, end: e };
  } else if (validBlocks.length > 0) {
    const blk = validBlocks[Math.min(targetIdx, validBlocks.length - 1)];
    return { start: blk.start, end: blk.end };
  }

  return { start: 0, end: markdown.length };
}

/**
 * 특정 마크다운 문자열에서 대상 슬라이드의 <!-- layout: ... --> 디렉티브를
 * 지정한 layoutId로 갱신하거나 삽입합니다.
 */
export function applyLayoutDirectiveToMarkdown(
  markdown: string,
  slideIndex: number,
  layoutId: string
): string {
  const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
  if (slideIndex < 0 || slideIndex >= blocks.length) {
    return markdown;
  }

  let currentBlock = blocks[slideIndex];
  if (/<!--.*?-->/.test(currentBlock)) {
    currentBlock = currentBlock.replace(/<!--(.*?)-->/, (_, inner) => {
      if (/layout:\s*[^,>]+/i.test(inner)) {
        return `<!--${inner.replace(/layout:\s*[^,>]+/i, `layout: ${layoutId}`)}-->`;
      }
      return `<!--${inner.trim()}, layout: ${layoutId}-->`;
    });
  } else {
    currentBlock = `<!-- layout: ${layoutId} -->\n` + currentBlock;
  }

  blocks[slideIndex] = currentBlock;
  return blocks.join('\n\n---\n\n');
}

/**
 * 16:9 캔버스 종횡비에 맞추어 주어진 컨테이너 너비/높이에 최적화된 스케일 배율을 계산합니다.
 * App.tsx, Viewer.tsx 및 미리보기 전반에서 일관된 뷰포트 맞춤을 보장합니다.
 */
export function calculateSlide16x9Scale(
  containerWidth: number,
  containerHeight: number,
  designWidth: number = 1920,
  minScale: number = 0.1
): number {
  if (containerWidth <= 0 || containerHeight <= 0) return 0.5;
  const fitWidth = Math.min(containerWidth, containerHeight * (16 / 9));
  const scale = fitWidth / designWidth;
  return scale > minScale ? scale : minScale;
}

export type SlideTextFieldHint = 'title' | 'subtitle' | 'heading' | 'quote' | 'item' | 'content';

interface ParsedMarkdownLine {
  leadingWs: string;
  prefix: string;
  prefixKind: 'title' | 'subtitle' | 'heading' | 'quote' | 'item' | 'plain' | 'skip';
  body: string;
  raw: string;
}

function parseMarkdownLineForSync(rawLine: string): ParsedMarkdownLine {
  const leadingMatch = rawLine.match(/^(\s*)(.*)$/);
  const leadingWs = leadingMatch ? leadingMatch[1] : '';
  const trimmed = leadingMatch ? leadingMatch[2].trimEnd() : rawLine.trim();

  if (!trimmed) {
    return { leadingWs, prefix: '', prefixKind: 'skip', body: '', raw: rawLine };
  }
  if (/^<!--/.test(trimmed) || /^!\[.*\]\s*\(.*\)$/.test(trimmed)) {
    return { leadingWs, prefix: '', prefixKind: 'skip', body: '', raw: rawLine };
  }
  if (trimmed.includes('|') && /^\|/.test(trimmed)) {
    return { leadingWs, prefix: '', prefixKind: 'skip', body: '', raw: rawLine };
  }

  const h1Match = trimmed.match(/^(#\s+)(.*)$/);
  if (h1Match) {
    return { leadingWs, prefix: h1Match[1], prefixKind: 'title', body: h1Match[2].trim(), raw: rawLine };
  }

  const h2Match = trimmed.match(/^(##\s+)(.*)$/);
  if (h2Match) {
    return { leadingWs, prefix: h2Match[1], prefixKind: 'subtitle', body: h2Match[2].trim(), raw: rawLine };
  }

  const h3Match = trimmed.match(/^(#{3,4}\s+)(.*)$/);
  if (h3Match) {
    return { leadingWs, prefix: h3Match[1], prefixKind: 'heading', body: h3Match[2].trim(), raw: rawLine };
  }

  const quoteMatch = trimmed.match(/^(>\s*)(.*)$/);
  if (quoteMatch) {
    return { leadingWs, prefix: quoteMatch[1], prefixKind: 'quote', body: quoteMatch[2].trim(), raw: rawLine };
  }

  const bulletMatch = trimmed.match(/^([-*]\s+)(.*)$/);
  if (bulletMatch) {
    return { leadingWs, prefix: bulletMatch[1], prefixKind: 'item', body: bulletMatch[2].trim(), raw: rawLine };
  }

  const orderedMatch = trimmed.match(/^(\d+\.\s+)(.*)$/);
  if (orderedMatch) {
    return { leadingWs, prefix: orderedMatch[1], prefixKind: 'item', body: orderedMatch[2].trim(), raw: rawLine };
  }

  if (trimmed.startsWith('-') && trimmed.length > 1 && !trimmed.startsWith('--')) {
    return { leadingWs, prefix: '- ', prefixKind: 'item', body: trimmed.slice(1).trim(), raw: rawLine };
  }

  return { leadingWs, prefix: '', prefixKind: 'plain', body: trimmed, raw: rawLine };
}

function doesHintMatchKind(hint: SlideTextFieldHint | undefined, kind: ParsedMarkdownLine['prefixKind']): boolean {
  if (!hint) return true;
  if (hint === 'title') return kind === 'title' || kind === 'plain';
  if (hint === 'subtitle') return kind === 'subtitle';
  if (hint === 'heading') return kind === 'heading';
  if (hint === 'quote') return kind === 'quote' || kind === 'plain';
  if (hint === 'item') return kind === 'item';
  return kind === 'plain' || kind === 'heading' || kind === 'quote';
}

/**
 * 전체 마크다운에서 지정된 슬라이드 블록(--- 구분)만 찾아
 * 주석·이미지·표를 건드리지 않고 일치하는 줄의 텍스트를 접두어(#, ##, -, >)를 보존한 채 안전하게 갱신합니다.
 */
export function updateSlideTextInMarkdown(
  fullMarkdown: string,
  slideIndex: number,
  oldText: string,
  newText: string,
  fieldHint?: SlideTextFieldHint
): string {
  const normalizedOld = oldText.trim();
  const normalizedNew = newText.replace(/[ \t]*\r?\n[ \t]*/g, ' <br> ').trim();
  if (!normalizedOld || !normalizedNew || normalizedOld === newText.trim()) {
    return fullMarkdown;
  }

  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const lines = targetBlock.split(/\r?\n/);
  const parsedLines = lines.map(parseMarkdownLineForSync);

  const findAndReplaceSingleLine = (enforceHint: boolean): number => {
    for (let i = 0; i < parsedLines.length; i++) {
      const p = parsedLines[i];
      if (p.prefixKind === 'skip') continue;
      if (enforceHint && !doesHintMatchKind(fieldHint, p.prefixKind)) continue;

      // 1) 접두어를 제외한 본문과 일치하는 경우 (# 제목, ## 부제, - 항목, > 인용 등)
      if (p.body === normalizedOld) {
        let cleanBody = normalizedNew;
        if (p.prefix && p.prefixKind !== 'plain') {
          // 사용자가 실수로 접두어를 함께 입력한 경우 중복 방지
          if (p.prefixKind === 'title' && cleanBody.startsWith('# ')) cleanBody = cleanBody.slice(2).trim();
          else if (p.prefixKind === 'subtitle' && cleanBody.startsWith('## ')) cleanBody = cleanBody.slice(3).trim();
          else if (p.prefixKind === 'heading' && /^#{3,4}\s+/.test(cleanBody)) cleanBody = cleanBody.replace(/^#{3,4}\s+/, '').trim();
          else if (p.prefixKind === 'quote' && /^>\s*/.test(cleanBody)) cleanBody = cleanBody.replace(/^>\s*/, '').trim();
          else if (p.prefixKind === 'item' && /^[-*]\s+/.test(cleanBody)) cleanBody = cleanBody.replace(/^[-*]\s+/, '').trim();
        }
        lines[i] = `${p.leadingWs}${p.prefix}${cleanBody}`;
        return i;
      }

      // 2) 번호 목록("1. 항목")이나 접두어 포함 문자열 전체가 일치한 경우
      if (p.raw.trim() === normalizedOld) {
        if (/^\d+\.\s+/.test(p.prefix) && /^\d+\.\s+/.test(normalizedNew)) {
          lines[i] = `${p.leadingWs}${normalizedNew}`;
        } else {
          lines[i] = `${p.leadingWs}${p.prefix}${normalizedNew}`;
        }
        return i;
      }
    }
    return -1;
  };

  let replacedIdx = findAndReplaceSingleLine(true);
  if (replacedIdx === -1 && fieldHint) {
    replacedIdx = findAndReplaceSingleLine(false);
  }

  // 3) 다중 행 인용구(> line 1\n> line 2) 치환 지원
  if (replacedIdx === -1 && oldText.includes('\n')) {
    const oldQuoteLines = oldText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (oldQuoteLines.length > 1) {
      for (let i = 0; i <= parsedLines.length - oldQuoteLines.length; i++) {
        let allMatch = true;
        for (let k = 0; k < oldQuoteLines.length; k++) {
          if (parsedLines[i + k].prefixKind !== 'quote' || parsedLines[i + k].body !== oldQuoteLines[k]) {
            allMatch = false;
            break;
          }
        }
        if (allMatch) {
          const newQuoteLines = newText
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(Boolean);
          const leading = parsedLines[i].leadingWs;
          const prefix = parsedLines[i].prefix || '> ';
          const formatted = (newQuoteLines.length > 0 ? newQuoteLines : [normalizedNew]).map(
            l => `${leading}${prefix}${l.replace(/^>\s*/, '')}`
          );
          lines.splice(i, oldQuoteLines.length, ...formatted);
          replacedIdx = i;
          break;
        }
      }
    }
  }

  if (replacedIdx === -1) {
    return fullMarkdown;
  }

  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';
  const updatedBlock = lines.join(lineEnding);
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
}

export interface DiagramEntry {
  raw: string;
  label: string;
  body: string;
  fromItem: boolean;
}

/**
 * 프로세스 / 타임라인 / 2x2 매트릭스 다이어그램용 항목 파싱 헬퍼
 * (`제목 : 설명`, `시기 : 내용`, `제목 — 설명`, 또는 일반 불릿 텍스트 지원)
 */
export function parseDiagramEntries(
  items: string[],
  content: string[],
  maxCount?: number
): DiagramEntry[] {
  const splitPair = (text: string): { label: string; body: string } => {
    const trimmed = text.trim();
    const iconPrefixMatch = trimmed.match(/^(:[a-zA-Z0-9가-힣_-]+:\s*)(.*)$/);
    const prefix = iconPrefixMatch ? iconPrefixMatch[1] : '';
    const rest = iconPrefixMatch ? iconPrefixMatch[2] : trimmed;

    const colonMatch = rest.match(/^([^:]+?)\s*:\s*(.+)$/);
    if (colonMatch && !/^https?$/i.test(colonMatch[1].trim())) {
      return { label: `${prefix}${colonMatch[1].trim()}`.trim(), body: colonMatch[2].trim() };
    }
    const dashMatch = rest.match(/^(.+?)\s+[—\-]\s+(.+)$/);
    if (dashMatch) {
      return { label: `${prefix}${dashMatch[1].trim()}`.trim(), body: dashMatch[2].trim() };
    }
    return { label: trimmed, body: '' };
  };

  let entries: DiagramEntry[] = [];

  if (items.length > 0) {
    entries = items
      .filter(it => it.trim() !== '' && !/^!\[.*\]\s*\(.*\)$/.test(it.trim()))
      .map(it => {
        const { label, body } = splitPair(it);
        return { raw: it, label, body, fromItem: true };
      });
  } else {
    const cleanContent = content.filter(
      c => c.trim() !== '' && !/^!\[.*\]\s*\(.*\)$/.test(c.trim()) && !c.trim().startsWith('<!--')
    );
    const hasHeadings = cleanContent.some(c => c.startsWith('### '));
    if (hasHeadings) {
      let currentHeading: { raw: string; label: string; bodyParts: string[] } | null = null;
      for (const line of cleanContent) {
        if (line.startsWith('### ')) {
          if (currentHeading) {
            entries.push({
              raw: currentHeading.raw,
              label: currentHeading.label,
              body: currentHeading.bodyParts.join(' '),
              fromItem: false,
            });
          }
          const headingText = line.replace(/^###\s+/, '').trim();
          currentHeading = { raw: headingText, label: headingText, bodyParts: [] };
        } else if (currentHeading) {
          currentHeading.bodyParts.push(line.replace(/^[-*]\s*/, '').trim());
        }
      }
      if (currentHeading) {
        entries.push({
          raw: currentHeading.raw,
          label: currentHeading.label,
          body: currentHeading.bodyParts.join(' '),
          fromItem: false,
        });
      }
    } else {
      entries = cleanContent.map(line => {
        const cleaned = line.replace(/^[-*—]\s*/, '').trim();
        const { label, body } = splitPair(cleaned);
        return { raw: line, label, body, fromItem: false };
      });
    }
  }

  return typeof maxCount === 'number' ? entries.slice(0, maxCount) : entries;
}

export type TableSortDirection = 'asc' | 'desc';

const alphanumericCollator = new Intl.Collator('ko', {
  numeric: true,
  sensitivity: 'base',
});

function stripMarkdownInlineForSort(value: string): string {
  return value
    .replace(/:([a-zA-Z0-9가-힣_-]+):/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .trim();
}

function parseSortableNumber(cleaned: string): number | null {
  const match = cleaned.match(
    /^([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(?:\s*(?:%|명|개국|위|배|만|억|천|원|달러|개|곳|회|건|점|년|분기|월|일))?$/
  );
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(num) ? num : null;
}

/**
 * 테이블 셀 값을 숫자 및 가나다/알파벳 복합 기준(alphanumeric)으로 비교합니다.
 */
export function compareAlphanumericValues(
  a: string,
  b: string,
  direction: TableSortDirection = 'asc'
): number {
  const cleanA = stripMarkdownInlineForSort(a);
  const cleanB = stripMarkdownInlineForSort(b);
  const factor = direction === 'asc' ? 1 : -1;

  const isBlankA = cleanA === '' || cleanA === '-' || cleanA === '—';
  const isBlankB = cleanB === '' || cleanB === '-' || cleanB === '—';
  if (isBlankA && isBlankB) return 0;
  if (isBlankA) return 1;
  if (isBlankB) return -1;

  const numA = parseSortableNumber(cleanA);
  const numB = parseSortableNumber(cleanB);
  if (numA !== null && numB !== null) {
    if (numA !== numB) return (numA - numB) * factor;
    return alphanumericCollator.compare(cleanA, cleanB) * factor;
  }

  return alphanumericCollator.compare(cleanA, cleanB) * factor;
}

function isMarkdownTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  const cells = inner.split('|').map((c) => c.trim());
  if (cells.length === 0) return false;
  return cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseMarkdownTableCells(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((c) => c.trim());
}

/**
 * 지정된 슬라이드 블록 내 마크다운 표의 데이터 행(row)만 알파벳/숫자순(alphanumeric)으로 재정렬합니다.
 * 헤더, 구분선, 주석, 이미지 및 주변 텍스트는 100% 보존됩니다.
 */
export function sortMarkdownTableInSlide(
  fullMarkdown: string,
  slideIndex: number,
  columnIndex: number,
  direction: TableSortDirection = 'asc'
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';
  const lines = targetBlock.split(/\r?\n/);

  for (let i = 0; i < lines.length - 1; i++) {
    const trimmed = lines[i].trim();
    if (
      !trimmed ||
      !trimmed.includes('|') ||
      /^#{1,4}\s/.test(trimmed) ||
      trimmed.startsWith('<!--')
    ) {
      continue;
    }

    if (!isMarkdownTableSeparatorLine(lines[i + 1])) {
      continue;
    }

    const headerCells = parseMarkdownTableCells(lines[i]);
    if (columnIndex < 0 || columnIndex >= headerCells.length) {
      return fullMarkdown;
    }

    const rowStart = i + 2;
    let rowEnd = rowStart;
    while (rowEnd < lines.length) {
      const rowTrimmed = lines[rowEnd].trim();
      if (
        !rowTrimmed ||
        rowTrimmed.startsWith('<!--') ||
        /^#{1,4}\s/.test(rowTrimmed) ||
        !rowTrimmed.includes('|') ||
        isMarkdownTableSeparatorLine(rowTrimmed)
      ) {
        break;
      }
      rowEnd++;
    }

    if (rowEnd - rowStart <= 1) {
      return fullMarkdown;
    }

    const indexedRows = lines.slice(rowStart, rowEnd).map((rawLine, originalIdx) => {
      const cells = parseMarkdownTableCells(rawLine);
      return {
        rawLine,
        cellVal: cells[columnIndex] ?? '',
        originalIdx,
      };
    });

    indexedRows.sort((a, b) => {
      const cmp = compareAlphanumericValues(a.cellVal, b.cellVal, direction);
      return cmp !== 0 ? cmp : a.originalIdx - b.originalIdx;
    });

    const sortedLines = indexedRows.map((entry) => entry.rawLine);
    lines.splice(rowStart, rowEnd - rowStart, ...sortedLines);
    const updatedBlock = lines.join(lineEnding);
    return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
  }

  return fullMarkdown;
}

/**
 * 지정된 슬라이드 블록 내 마크다운 표의 특정 데이터 셀(rowIdx, colIdx) 텍스트를 즉시 업데이트합니다.
 * 개행 문자는 <br>로, 파이프(|)는 전각 문자(｜)로 안전하게 치환하여 표 구문을 보존합니다.
 */
export function updateMarkdownTableCellInSlide(
  fullMarkdown: string,
  slideIndex: number,
  rowIdx: number,
  colIdx: number,
  newValue: string
): string {
  if (rowIdx < 0 || colIdx < 0) return fullMarkdown;

  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';
  const lines = targetBlock.split(/\r?\n/);

  for (let i = 0; i < lines.length - 1; i++) {
    const trimmed = lines[i].trim();
    if (
      !trimmed ||
      !trimmed.includes('|') ||
      /^#{1,4}\s/.test(trimmed) ||
      trimmed.startsWith('<!--')
    ) {
      continue;
    }

    if (!isMarkdownTableSeparatorLine(lines[i + 1])) {
      continue;
    }

    const headerCells = parseMarkdownTableCells(lines[i]);
    const colCount = headerCells.length;
    if (colIdx >= colCount) {
      return fullMarkdown;
    }

    const rowStart = i + 2;
    let rowEnd = rowStart;
    while (rowEnd < lines.length) {
      const rowTrimmed = lines[rowEnd].trim();
      if (
        !rowTrimmed ||
        rowTrimmed.startsWith('<!--') ||
        /^#{1,4}\s/.test(rowTrimmed) ||
        !rowTrimmed.includes('|') ||
        isMarkdownTableSeparatorLine(rowTrimmed)
      ) {
        break;
      }
      rowEnd++;
    }

    const targetLineIdx = rowStart + rowIdx;
    if (targetLineIdx >= rowEnd) {
      return fullMarkdown;
    }

    const existingLine = lines[targetLineIdx];
    const leadingWs = existingLine.match(/^[ \t]*/)?.[0] || '';
    const cells = parseMarkdownTableCells(existingLine);
    while (cells.length < colCount) {
      cells.push('');
    }

    const sanitized = newValue
      .replace(/\|/g, '｜')
      .replace(/[ \t]*\r?\n[ \t]*/g, ' <br> ')
      .trim();

    if (cells[colIdx] === sanitized) {
      return fullMarkdown;
    }

    cells[colIdx] = sanitized;
    lines[targetLineIdx] = `${leadingWs}| ${cells.slice(0, colCount).join(' | ')} |`;

    const updatedBlock = lines.join(lineEnding);
    return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
  }

  return fullMarkdown;
}

export type SlideCanvasObjectKind = 'image' | 'table' | 'chart';

export interface SlideCanvasObjectPayload {
  kind: SlideCanvasObjectKind;
  label: string;
  markdown: string;
  image?: { url: string; alt: string };
  chartType?: 'bar' | 'line';
  sourceSlideIdx?: number;
}

export interface SelectedSlideObject {
  kind: SlideCanvasObjectKind;
  label: string;
  image?: { url: string; alt: string };
  imageIndex?: number;
  chartType?: 'bar' | 'line';
}

function findTableLineRangeInLines(lines: string[]): { startLine: number; endLine: number } | null {
  for (let i = 0; i < lines.length - 1; i++) {
    const trimmed = lines[i].trim();
    if (
      !trimmed ||
      !trimmed.includes('|') ||
      /^#{1,4}\s/.test(trimmed) ||
      trimmed.startsWith('<!--')
    ) {
      continue;
    }
    if (!isMarkdownTableSeparatorLine(lines[i + 1])) {
      continue;
    }
    const rowStart = i + 2;
    let rowEnd = rowStart;
    while (rowEnd < lines.length) {
      const rowTrimmed = lines[rowEnd].trim();
      if (
        !rowTrimmed ||
        rowTrimmed.startsWith('<!--') ||
        /^#{1,4}\s/.test(rowTrimmed) ||
        !rowTrimmed.includes('|') ||
        isMarkdownTableSeparatorLine(rowTrimmed)
      ) {
        break;
      }
      rowEnd++;
    }
    return { startLine: i, endLine: rowEnd };
  }
  return null;
}

export function extractMarkdownTableInSlide(fullMarkdown: string, slideIndex: number): string | null {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return null;

  const lines = targetBlock.split(/\r?\n/);
  const tableRange = findTableLineRangeInLines(lines);
  if (!tableRange) return null;
  return lines.slice(tableRange.startLine, tableRange.endLine).join('\n').trim();
}

export function removeMarkdownTableInSlide(fullMarkdown: string, slideIndex: number): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';
  const lines = targetBlock.split(/\r?\n/);
  const tableRange = findTableLineRangeInLines(lines);
  if (!tableRange) return fullMarkdown;

  lines.splice(tableRange.startLine, tableRange.endLine - tableRange.startLine);
  const updatedBlock = lines.join(lineEnding).replace(/(?:\r?\n){3,}/g, `${lineEnding}${lineEnding}`).trim();
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
}

export function extractMarkdownImageInSlide(
  fullMarkdown: string,
  slideIndex: number,
  imageUrl: string,
  imageAlt?: string
): string | null {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return null;

  const imgRegex = /!\[(.*?)\]\s*\((.*?)\)/g;
  let match: RegExpExecArray | null;
  while ((match = imgRegex.exec(targetBlock)) !== null) {
    const url = (match[2] || '').trim();
    const alt = (match[1] || '').trim();
    if (url === imageUrl.trim() && (imageAlt === undefined || alt === imageAlt.trim())) {
      return `![${alt}](${url})`;
    }
  }
  return imageUrl ? `![${imageAlt || '이미지'}](${imageUrl})` : null;
}

export function removeMarkdownImageInSlide(
  fullMarkdown: string,
  slideIndex: number,
  imageUrl: string,
  imageAlt?: string
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';
  let removed = false;
  const imgRegex = /!\[(.*?)\]\s*\((.*?)\)/g;
  const updated = targetBlock.replace(imgRegex, (full, alt, url) => {
    if (removed) return full;
    const matchesUrl = String(url || '').trim() === imageUrl.trim();
    const matchesAlt = imageAlt === undefined || String(alt || '').trim() === imageAlt.trim();
    if (matchesUrl && matchesAlt) {
      removed = true;
      return '';
    }
    return full;
  });

  if (!removed) return fullMarkdown;
  const cleanedBlock = updated
    .split(/\r?\n/)
    .filter((line, idx, arr) => !(line.trim() === '' && arr[idx - 1]?.trim() === ''))
    .join(lineEnding)
    .trim();

  return fullMarkdown.slice(0, range.start) + cleanedBlock + fullMarkdown.slice(range.end);
}

const CHART_DATA_LINE_REGEX = /^[-*]?\s*([^:\n]+?)\s*[:—\-]\s*(\d+(?:\.\d+)?)(?:\s*[%a-zA-Z가-힣]*)?$/;

export function extractMarkdownChartInSlide(
  fullMarkdown: string,
  slideIndex: number
): { markdown: string; chartType: 'bar' | 'line' } | null {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return null;

  const isLineChart = /chartType\s*:\s*line|layout\s*:\s*line-chart|type\s*:\s*line-chart/i.test(targetBlock);
  const chartType: 'bar' | 'line' = isLineChart ? 'line' : 'bar';

  const lines = targetBlock.split(/\r?\n/);
  const dataLines = lines.filter((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('<!--') || trimmed.startsWith('![')) {
      return false;
    }
    return CHART_DATA_LINE_REGEX.test(trimmed);
  });

  if (dataLines.length < 2) return null;
  return { markdown: dataLines.map((l) => l.trim()).join('\n'), chartType };
}

export function removeMarkdownChartInSlide(fullMarkdown: string, slideIndex: number): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';
  let updatedBlock = targetBlock.replace(/<!--\s*([\s\S]*?)\s*-->/, (full, body) => {
    if (/^(?:notes?|대본|스크립트|메모)\s*:/i.test(String(body).trim())) {
      return full;
    }
    const keptParts = String(body)
      .split(/[,;]/)
      .map((p) => p.trim())
      .filter(Boolean)
      .filter((p) => {
        const colonIdx = p.indexOf(':');
        if (colonIdx === -1) return false;
        const key = p.slice(0, colonIdx).trim().toLowerCase();
        const val = p.slice(colonIdx + 1).trim().toLowerCase();
        if (key === 'charttype' || key === 'chart-type' || key === 'chart') return false;
        if ((key === 'type' || key === 'layout' || key === 'layout-preset' || key === 'preset') &&
            ['chart', 'bar-chart', 'line-chart', 'bar', 'line'].includes(val)) {
          return false;
        }
        return true;
      });
    return keptParts.length > 0 ? `<!-- ${keptParts.join('; ')} -->` : '';
  });

  const filteredLines = updatedBlock.split(/\r?\n/).filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) return true;
    if (trimmed.startsWith('#') || trimmed.startsWith('<!--') || trimmed.startsWith('![')) return true;
    return !CHART_DATA_LINE_REGEX.test(trimmed);
  });

  updatedBlock = filteredLines.join(lineEnding).replace(/(?:\r?\n){3,}/g, `${lineEnding}${lineEnding}`).trim();
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
}

export function insertMarkdownObjectInSlide(
  fullMarkdown: string,
  slideIndex: number,
  payload: SlideCanvasObjectPayload
): { updatedMarkdown: string; replacedExisting: boolean } {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  let targetBlock = fullMarkdown.slice(range.start, range.end);
  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';
  const cleanSnippet = payload.markdown.trim();
  if (!cleanSnippet) {
    return { updatedMarkdown: fullMarkdown, replacedExisting: false };
  }

  if (payload.kind === 'image') {
    const nextBlock = targetBlock.trim()
      ? `${targetBlock.trimEnd()}${lineEnding}${lineEnding}${cleanSnippet}`
      : `# 이미지 슬라이드${lineEnding}${lineEnding}${cleanSnippet}`;
    return {
      updatedMarkdown: fullMarkdown.slice(0, range.start) + nextBlock + fullMarkdown.slice(range.end),
      replacedExisting: false,
    };
  }

  if (payload.kind === 'table') {
    const lines = targetBlock.split(/\r?\n/);
    const existingTable = findTableLineRangeInLines(lines);
    if (existingTable) {
      const replacementLines = cleanSnippet.split(/\r?\n/);
      lines.splice(existingTable.startLine, existingTable.endLine - existingTable.startLine, ...replacementLines);
      const nextBlock = lines.join(lineEnding);
      return {
        updatedMarkdown: fullMarkdown.slice(0, range.start) + nextBlock + fullMarkdown.slice(range.end),
        replacedExisting: true,
      };
    }
    const nextBlock = targetBlock.trim()
      ? `${targetBlock.trimEnd()}${lineEnding}${lineEnding}${cleanSnippet}`
      : `# 데이터 표${lineEnding}${lineEnding}${cleanSnippet}`;
    return {
      updatedMarkdown: fullMarkdown.slice(0, range.start) + nextBlock + fullMarkdown.slice(range.end),
      replacedExisting: false,
    };
  }

  // payload.kind === 'chart'
  const chartType = payload.chartType || 'bar';
  const hadExistingChart = Boolean(extractMarkdownChartInSlide(fullMarkdown, slideIndex));
  if (hadExistingChart) {
    targetBlock = targetBlock
      .split(/\r?\n/)
      .filter((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('<!--') || trimmed.startsWith('![')) return true;
        return !CHART_DATA_LINE_REGEX.test(trimmed);
      })
      .join(lineEnding);
  }

  const commentMatch = targetBlock.match(/<!--\s*([\s\S]*?)\s*-->/);
  if (commentMatch && !/^(?:notes?|대본|스크립트|메모)\s*:/i.test(commentMatch[1].trim())) {
    const preserved = commentMatch[1]
      .split(/[,;]/)
      .map((p) => p.trim())
      .filter(Boolean)
      .filter((p) => {
        const key = p.split(':')[0]?.trim().toLowerCase();
        return !['type', 'style', 'layout', 'layout-preset', 'preset', 'chart', 'charttype', 'chart-type'].includes(key);
      });
    const directive = [`type: chart`, `chartType: ${chartType}`, ...preserved].join('; ');
    targetBlock = targetBlock.replace(commentMatch[0], `<!-- ${directive} -->`);
  } else {
    targetBlock = `<!-- type: chart; chartType: ${chartType} -->${lineEnding}${targetBlock.trimStart()}`;
  }

  if (!/(?:^|\n)#\s+\S/.test(targetBlock)) {
    targetBlock = targetBlock.replace(/^(<!--[\s\S]*?-->\s*)/, `$1${lineEnding}# 주요 지표 차트${lineEnding}`);
  }

  const nextBlock = `${targetBlock.trimEnd()}${lineEnding}${lineEnding}${cleanSnippet}`;
  return {
    updatedMarkdown: fullMarkdown.slice(0, range.start) + nextBlock + fullMarkdown.slice(range.end),
    replacedExisting: hadExistingChart,
  };
}





