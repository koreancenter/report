import { SlideData, SlideCanvasElement, SlideChartType, SlideObjectTransform } from '../types';
import { parseSlideChartType } from './chartUtils';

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
    case 'visual-split':
      return 'VISUAL STORY';
    case 'content-focus':
      return 'ESSAY & READING';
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

function upsertStyleCommentKeysInBlock(
  block: string,
  replacements: Record<string, string | null>,
  stripKeys: string[] = []
): string {
  const lineEnding = block.includes('\r\n') ? '\r\n' : '\n';
  const allComments = Array.from(block.matchAll(/<!--([\s\S]*?)-->/g));
  const styleComment = allComments.find(
    (m) => !/^\s*(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(m[1])
  );

  const stripSet = new Set(stripKeys.map((k) => k.toLowerCase()));
  const replacementKeys = new Set(Object.keys(replacements).map((k) => k.toLowerCase()));

  if (styleComment) {
    const full = styleComment[0];
    const parts = styleComment[1]
      .split(/[,;]/)
      .map((p) => p.trim())
      .filter(Boolean)
      .filter((p) => {
        const colonIdx = p.indexOf(':');
        if (colonIdx === -1) return false;
        const key = p.slice(0, colonIdx).trim().toLowerCase();
        return !stripSet.has(key) && !replacementKeys.has(key);
      });

    const nextEntries: string[] = [];
    for (const [k, v] of Object.entries(replacements)) {
      if (v !== null && v.trim() !== '') {
        nextEntries.push(`${k}: ${v.trim()}`);
      }
    }
    const merged = [...nextEntries, ...parts].join(', ');
    if (!merged) {
      return block.replace(full, '').replace(/^(?:\r?\n)+/, '');
    }
    return block.replace(full, `<!-- ${merged} -->`);
  }

  const nextEntries: string[] = [];
  for (const [k, v] of Object.entries(replacements)) {
    if (v !== null && v.trim() !== '') {
      nextEntries.push(`${k}: ${v.trim()}`);
    }
  }
  if (nextEntries.length === 0) return block;
  return `<!-- ${nextEntries.join(', ')} -->${lineEnding}${block.trimStart()}`;
}

/**
 * 특정 마크다운 문자열에서 대상 슬라이드의 <!-- layout: ... --> 또는 <!-- type: ... --> 디렉티브를
 * 지정한 layoutId로 안전하게 갱신하거나 삽입합니다.
 */
export function applyLayoutDirectiveToMarkdown(
  markdown: string,
  slideIndex: number,
  layoutId: string
): string {
  const range = findSlideRangeInMarkdown(markdown, slideIndex);
  const currentBlock = markdown.slice(range.start, range.end);
  if (!currentBlock.trim()) return markdown;

  const isDiagramType = layoutId === 'process' || layoutId === 'timeline' || layoutId === 'matrix';
  const replacements: Record<string, string | null> = isDiagramType
    ? { type: layoutId }
    : { layout: layoutId };
  const stripKeys = ['layout', 'layout-preset', 'preset', 'type', 'style', 'chart', 'charttype', 'chart-type'];

  const updatedBlock = upsertStyleCommentKeysInBlock(currentBlock, replacements, stripKeys);
  return markdown.slice(0, range.start) + updatedBlock + markdown.slice(range.end);
}

/**
 * 특정 슬라이드의 정렬/배치 방향(left | center | right) 주석 디렉티브를 업데이트합니다.
 */
export function updateSlideAlignInMarkdown(
  fullMarkdown: string,
  slideIndex: number,
  align: 'left' | 'center' | 'right'
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const currentBlock = fullMarkdown.slice(range.start, range.end);
  if (!currentBlock.trim()) return fullMarkdown;

  const updatedBlock = upsertStyleCommentKeysInBlock(
    currentBlock,
    { align },
    ['align', 'alignment']
  );
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
}

export interface SlideBackgroundPatch {
  background?: string | null;
  backgroundPattern?: string | null;
  backgroundOpacity?: number | null;
  backgroundLegibilityGuard?: boolean | null;
  backgroundImage?: string | null;
  backgroundImageFit?: 'cover' | 'contain' | 'center' | null;
  backgroundImageOpacity?: number | null;
  backgroundImagePosition?:
    | 'center'
    | 'top'
    | 'bottom'
    | 'left'
    | 'right'
    | 'top-left'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-right'
    | null;
  backgroundImageBrightness?: number | null;
  backgroundImageContrast?: number | null;
  backgroundImageBlur?: number | null;
  backgroundImageGrayscale?: boolean | null;
  backgroundImageScale?: number | null;
}

function buildBackgroundDirectiveUpdates(patch: SlideBackgroundPatch): {
  replacements: Record<string, string | null>;
  stripKeys: string[];
} {
  const replacements: Record<string, string | null> = {};
  const stripKeys: string[] = [];

  if ('background' in patch) {
    stripKeys.push('bg', 'background');
    replacements.bg = patch.background ? patch.background.trim() : null;
  }
  if ('backgroundPattern' in patch) {
    stripKeys.push('pattern', 'background-pattern');
    replacements.pattern = patch.backgroundPattern ? patch.backgroundPattern.trim() : null;
  }
  if ('backgroundOpacity' in patch) {
    stripKeys.push('bg-opacity', 'background-opacity');
    if (typeof patch.backgroundOpacity === 'number' && Number.isFinite(patch.backgroundOpacity)) {
      const clamped = Math.max(10, Math.min(100, Math.round(patch.backgroundOpacity)));
      replacements['bg-opacity'] = clamped === 70 ? null : String(clamped);
    } else {
      replacements['bg-opacity'] = null;
    }
  }
  if ('backgroundLegibilityGuard' in patch) {
    stripKeys.push('bg-guard', 'background-guard');
    if (patch.backgroundLegibilityGuard === false) {
      replacements['bg-guard'] = 'off';
    } else {
      replacements['bg-guard'] = null;
    }
  }

  return { replacements, stripKeys };
}

/**
 * 특정 슬라이드의 배경/패턴/강도/가독성 보호 주석 디렉티브를 업데이트합니다.
 */
export function updateSlideBackgroundInMarkdown(
  fullMarkdown: string,
  slideIndex: number,
  patch: SlideBackgroundPatch
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const currentBlock = fullMarkdown.slice(range.start, range.end);
  if (!currentBlock.trim()) return fullMarkdown;

  const { replacements, stripKeys } = buildBackgroundDirectiveUpdates(patch);
  if (stripKeys.length === 0) return fullMarkdown;

  const updatedBlock = upsertStyleCommentKeysInBlock(currentBlock, replacements, stripKeys);
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
}

/**
 * 모든 슬라이드에 배경/패턴/강도/가독성 보호 설정을 일괄 적용하거나 초기화합니다.
 */
export function updateAllSlidesBackgroundInMarkdown(
  fullMarkdown: string,
  patch: SlideBackgroundPatch
): string {
  const { replacements, stripKeys } = buildBackgroundDirectiveUpdates(patch);
  if (stripKeys.length === 0) return fullMarkdown;

  const separatorRegex = /((?:\r?\n|^)\\?---(?:\r?\n|$))/;
  const segments = fullMarkdown.split(separatorRegex);
  return segments
    .map((segment, idx) => {
      if (idx % 2 === 1) return segment; // preserve separator verbatim
      if (!segment.trim()) return segment;
      return upsertStyleCommentKeysInBlock(segment, replacements, stripKeys);
    })
    .join('');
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

export function calculateSlide9x16Scale(
  containerWidth: number,
  containerHeight: number,
  designWidth: number = 1080,
  designHeight: number = 1920,
  minScale: number = 0.1
): number {
  if (containerWidth <= 0 || containerHeight <= 0) return 0.35;
  const fitHeight = Math.min(containerHeight, containerWidth * (designHeight / designWidth));
  const scale = fitHeight / designHeight;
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

export type SlideCanvasObjectKind = 'image' | 'table' | 'chart' | 'element';

export interface SlideCanvasObjectPayload {
  kind: SlideCanvasObjectKind;
  label: string;
  markdown: string;
  image?: { url: string; alt: string };
  chartType?: SlideChartType;
  element?: SlideCanvasElement;
  sourceSlideIdx?: number;
}

export interface SelectedSlideObject {
  kind: SlideCanvasObjectKind;
  label: string;
  image?: { url: string; alt: string };
  imageIndex?: number;
  chartType?: SlideChartType;
  elementId?: string;
  element?: SlideCanvasElement;
  transformKey?: string;
}

const CANVAS_OBJECTS_DIRECTIVE_REGEX = /^<!--\s*canvas-objects\s*:\s*(\[[\s\S]*\])\s*-->$/im;
const OBJECT_LAYOUTS_DIRECTIVE_REGEX = /^<!--\s*object-layouts\s*:\s*(\{[\s\S]*\})\s*-->$/im;
const TEXT_SCALES_DIRECTIVE_REGEX = /^<!--\s*text-scales\s*:\s*(\{[\s\S]*\})\s*-->$/im;

export function parseCanvasObjectsFromBlock(block: string): SlideCanvasElement[] {
  const match = block.match(CANVAS_OBJECTS_DIRECTIVE_REGEX);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[1]);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (el): el is SlideCanvasElement =>
        Boolean(el && typeof el === 'object' && typeof el.id === 'string' && typeof el.kind === 'string')
    );
  } catch {
    return [];
  }
}

function upsertSingleLineDirectiveInBlock(
  block: string,
  lineRegex: RegExp,
  nextDirectiveLine: string | null
): string {
  const lineEnding = block.includes('\r\n') ? '\r\n' : '\n';
  const lines = block.split(/\r?\n/).filter((line) => !lineRegex.test(line.trim()));
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
    lines.pop();
  }
  if (nextDirectiveLine) {
    lines.push(nextDirectiveLine);
  }
  return lines.join(lineEnding);
}

export function upsertCanvasObjectsInSlide(
  fullMarkdown: string,
  slideIndex: number,
  objects: SlideCanvasElement[]
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim() && objects.length === 0) return fullMarkdown;

  const directiveLine =
    objects.length > 0 ? `<!-- canvas-objects: ${JSON.stringify(objects)} -->` : null;
  const updatedBlock = upsertSingleLineDirectiveInBlock(
    targetBlock,
    /^<!--\s*canvas-objects\s*:[\s\S]*-->$/i,
    directiveLine
  );
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
}

export function addCanvasElementToSlide(
  fullMarkdown: string,
  slideIndex: number,
  element: SlideCanvasElement
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  const existing = parseCanvasObjectsFromBlock(targetBlock);
  return upsertCanvasObjectsInSlide(fullMarkdown, slideIndex, [...existing, element]);
}

export function updateCanvasElementInSlide(
  fullMarkdown: string,
  slideIndex: number,
  elementId: string,
  patch: Partial<SlideCanvasElement>
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  const existing = parseCanvasObjectsFromBlock(targetBlock);
  let changed = false;
  const updated = existing.map((el) => {
    if (el.id !== elementId) return el;
    changed = true;
    return { ...el, ...patch };
  });
  if (!changed) return fullMarkdown;
  return upsertCanvasObjectsInSlide(fullMarkdown, slideIndex, updated);
}

export function batchUpdateCanvasElementsInSlide(
  fullMarkdown: string,
  slideIndex: number,
  patchesById: Record<string, Partial<SlideCanvasElement>>
): string {
  const ids = Object.keys(patchesById);
  if (ids.length === 0) return fullMarkdown;
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  const existing = parseCanvasObjectsFromBlock(targetBlock);
  let changed = false;
  const updated = existing.map((el) => {
    const patch = patchesById[el.id];
    if (!patch) return el;
    changed = true;
    return { ...el, ...patch };
  });
  if (!changed) return fullMarkdown;
  return upsertCanvasObjectsInSlide(fullMarkdown, slideIndex, updated);
}

export function removeCanvasElementInSlide(
  fullMarkdown: string,
  slideIndex: number,
  elementId: string
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  const existing = parseCanvasObjectsFromBlock(targetBlock);
  const filtered = existing.filter((el) => el.id !== elementId);
  if (filtered.length === existing.length) return fullMarkdown;
  return upsertCanvasObjectsInSlide(fullMarkdown, slideIndex, filtered);
}

export function removeMultipleCanvasElementsInSlide(
  fullMarkdown: string,
  slideIndex: number,
  elementIds: string[]
): string {
  if (elementIds.length === 0) return fullMarkdown;
  const removeSet = new Set(elementIds);
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  const existing = parseCanvasObjectsFromBlock(targetBlock);
  const filtered = existing.filter((el) => !removeSet.has(el.id));
  if (filtered.length === existing.length) return fullMarkdown;
  return upsertCanvasObjectsInSlide(fullMarkdown, slideIndex, filtered);
}

export function reorderCanvasElementInSlide(
  fullMarkdown: string,
  slideIndex: number,
  elementId: string,
  direction: 'front' | 'back' | 'forward' | 'backward'
): string {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  const existing = parseCanvasObjectsFromBlock(targetBlock);
  const idx = existing.findIndex((el) => el.id === elementId);
  if (idx === -1 || existing.length <= 1) return fullMarkdown;
  const next = [...existing];
  if (direction === 'front') {
    const [target] = next.splice(idx, 1);
    next.push(target);
  } else if (direction === 'back') {
    const [target] = next.splice(idx, 1);
    next.unshift(target);
  } else if (direction === 'forward') {
    if (idx >= next.length - 1) return fullMarkdown;
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
  } else if (direction === 'backward') {
    if (idx <= 0) return fullMarkdown;
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
  }
  return upsertCanvasObjectsInSlide(fullMarkdown, slideIndex, next);
}

export function parseObjectLayoutsFromBlock(block: string): Record<string, SlideObjectTransform> {
  const match = block.match(OBJECT_LAYOUTS_DIRECTIVE_REGEX);
  if (!match) return {};
  try {
    const parsed = JSON.parse(match[1]);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, SlideObjectTransform>;
  } catch {
    return {};
  }
}

export function updateObjectLayoutInSlide(
  fullMarkdown: string,
  slideIndex: number,
  key: string,
  transform: SlideObjectTransform | null
): string {
  if (!key) return fullMarkdown;
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const current = parseObjectLayoutsFromBlock(targetBlock);
  const next: Record<string, SlideObjectTransform> = { ...current };

  if (
    !transform ||
    (transform.dx === undefined &&
      transform.dy === undefined &&
      transform.width === undefined &&
      transform.height === undefined)
  ) {
    delete next[key];
  } else {
    const cleaned: SlideObjectTransform = {};
    if (typeof transform.dx === 'number' && Math.round(transform.dx) !== 0) {
      cleaned.dx = Math.round(transform.dx);
    }
    if (typeof transform.dy === 'number' && Math.round(transform.dy) !== 0) {
      cleaned.dy = Math.round(transform.dy);
    }
    if (typeof transform.width === 'number' && transform.width > 0) {
      cleaned.width = Math.round(transform.width);
    }
    if (typeof transform.height === 'number' && transform.height > 0) {
      cleaned.height = Math.round(transform.height);
    }
    if (Object.keys(cleaned).length === 0) {
      delete next[key];
    } else {
      next[key] = cleaned;
    }
  }

  const directiveLine =
    Object.keys(next).length > 0 ? `<!-- object-layouts: ${JSON.stringify(next)} -->` : null;
  const updatedBlock = upsertSingleLineDirectiveInBlock(
    targetBlock,
    /^<!--\s*object-layouts\s*:[\s\S]*-->$/i,
    directiveLine
  );
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
}

export function parseTextScalesFromBlock(block: string): Record<string, number> {
  const match = block.match(TEXT_SCALES_DIRECTIVE_REGEX);
  if (!match) return {};
  try {
    const parsed = JSON.parse(match[1]);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0.5 && v <= 2.5) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function updateTextScaleInSlide(
  fullMarkdown: string,
  slideIndex: number,
  key: string,
  scale: number | null
): string {
  if (!key) return fullMarkdown;
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return fullMarkdown;

  const current = parseTextScalesFromBlock(targetBlock);
  const next: Record<string, number> = { ...current };

  if (scale === null || !Number.isFinite(scale) || Math.abs(scale - 1) < 0.01) {
    delete next[key];
  } else {
    next[key] = Math.round(Math.min(2.2, Math.max(0.6, scale)) * 100) / 100;
  }

  const directiveLine =
    Object.keys(next).length > 0 ? `<!-- text-scales: ${JSON.stringify(next)} -->` : null;
  const updatedBlock = upsertSingleLineDirectiveInBlock(
    targetBlock,
    /^<!--\s*text-scales\s*:[\s\S]*-->$/i,
    directiveLine
  );
  return fullMarkdown.slice(0, range.start) + updatedBlock + fullMarkdown.slice(range.end);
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
): { markdown: string; chartType: SlideChartType } | null {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  const targetBlock = fullMarkdown.slice(range.start, range.end);
  if (!targetBlock.trim()) return null;

  const explicitChartMatch = targetBlock.match(/(?:chartType|chart-type|chart|layout|layout-preset|preset|type)\s*:\s*([a-z0-9-]+)/i);
  const chartType: SlideChartType = parseSlideChartType(explicitChartMatch?.[1]) || 'bar';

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
  let updatedBlock = targetBlock.replace(/<!--\s*([\s\S]*?)\s*-->/g, (full, body) => {
    if (/^(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(String(body).trim())) {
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
        if (
          (key === 'type' || key === 'layout' || key === 'layout-preset' || key === 'preset') &&
          (val === 'chart' || Boolean(parseSlideChartType(val)))
        ) {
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
): { updatedMarkdown: string; replacedExisting: boolean; insertedElementId?: string } {
  const range = findSlideRangeInMarkdown(fullMarkdown, slideIndex);
  let targetBlock = fullMarkdown.slice(range.start, range.end);
  const lineEnding = targetBlock.includes('\r\n') ? '\r\n' : '\n';

  if (payload.kind === 'element' && payload.element) {
    const newId = `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const cloned: SlideCanvasElement = {
      ...payload.element,
      id: newId,
      x: Math.round(payload.element.x + 24),
      y: Math.round(payload.element.y + 24),
      ...(payload.element.x2 !== undefined ? { x2: Math.round(payload.element.x2 + 24) } : {}),
      ...(payload.element.y2 !== undefined ? { y2: Math.round(payload.element.y2 + 24) } : {}),
    };
    return {
      updatedMarkdown: addCanvasElementToSlide(fullMarkdown, slideIndex, cloned),
      replacedExisting: false,
      insertedElementId: newId,
    };
  }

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

  const allComments = Array.from(targetBlock.matchAll(/<!--\s*([\s\S]*?)\s*-->/g));
  const styleCommentMatch = allComments.find(
    (m) => !/^(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(m[1].trim())
  );
  if (styleCommentMatch) {
    const preserved = styleCommentMatch[1]
      .split(/[,;]/)
      .map((p) => p.trim())
      .filter(Boolean)
      .filter((p) => {
        const key = p.split(':')[0]?.trim().toLowerCase();
        return !['type', 'style', 'layout', 'layout-preset', 'preset', 'chart', 'charttype', 'chart-type'].includes(key);
      });
    const directive = [`type: chart`, `chartType: ${chartType}`, ...preserved].join('; ');
    targetBlock = targetBlock.replace(styleCommentMatch[0], `<!-- ${directive} -->`);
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

/**
 * 특정 슬라이드 텍스트 필드 내 지정 오프셋(start, end)에 심볼/텍스트 토큰을 삽입합니다.
 */
export function insertTokenInSlideFieldAtOffset(
  fullMarkdown: string,
  slideIndex: number,
  oldRawText: string,
  start: number,
  end: number,
  token: string,
  fieldHint?: SlideTextFieldHint
): { updatedMarkdown: string; nextRawText: string; nextCursorOffset: number } | null {
  if (!oldRawText || !token) return null;
  const clampedStart = Math.max(0, Math.min(start, oldRawText.length));
  const clampedEnd = Math.max(clampedStart, Math.min(end, oldRawText.length));
  const nextRawText =
    oldRawText.slice(0, clampedStart) + token + oldRawText.slice(clampedEnd);
  const updatedMarkdown = updateSlideTextInMarkdown(
    fullMarkdown,
    slideIndex,
    oldRawText,
    nextRawText,
    fieldHint
  );
  if (updatedMarkdown === fullMarkdown) {
    return null;
  }
  return {
    updatedMarkdown,
    nextRawText,
    nextCursorOffset: clampedStart + token.length,
  };
}

/**
 * 표 데이터 셀의 지정 오프셋에 심볼/텍스트 토큰을 삽입합니다.
 */
export function insertTokenInMarkdownTableCell(
  fullMarkdown: string,
  slideIndex: number,
  rowIdx: number,
  colIdx: number,
  currentCellRaw: string,
  start: number,
  end: number,
  token: string
): { updatedMarkdown: string; nextCellRaw: string; nextCursorOffset: number } | null {
  if (rowIdx < 0 || colIdx < 0 || !token) return null;
  const clampedStart = Math.max(0, Math.min(start, currentCellRaw.length));
  const clampedEnd = Math.max(clampedStart, Math.min(end, currentCellRaw.length));
  const nextCellRaw =
    currentCellRaw.slice(0, clampedStart) + token + currentCellRaw.slice(clampedEnd);
  const updatedMarkdown = updateMarkdownTableCellInSlide(
    fullMarkdown,
    slideIndex,
    rowIdx,
    colIdx,
    nextCellRaw
  );
  if (updatedMarkdown === fullMarkdown) {
    return null;
  }
  return {
    updatedMarkdown,
    nextCellRaw,
    nextCursorOffset: clampedStart + token.length,
  };
}






