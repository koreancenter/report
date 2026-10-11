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
    case 'agenda':
      return 'CATALOGUE';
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

