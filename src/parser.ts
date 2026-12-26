import { SlideData, SlideType, SlideImage, SlideBodyBlock, SlideTableData, SlideCanvasElement, SlideObjectTransform, SlideChartType } from './types';
import { extractChartData, parseSlideChartType } from './utils/chartUtils';
import { resolveIconId } from './utils/slideIcons';

// Ultra-fast LRU parse cache
let lastMarkdownInput = '';
let cachedParsedSlides: SlideData[] = [];

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  const cells = inner.split('|').map(c => c.trim());
  if (cells.length === 0) return false;
  return cells.every(c => /^:?-{2,}:?$/.test(c));
}

function parseTableRowCells(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map(c => c.trim());
}

/**
 * 마크다운 원본 문서를 슬라이드 데이터 배열로 초고속 파싱합니다.
 * 동일한 마크다운 입력에 대해서는 0ms 메모이제이션 캐시를 반환합니다.
 */
export function parseMarkdownToSlides(markdown: string): SlideData[] {
  if (!markdown || markdown.trim() === '') {
    return [];
  }

  // 캐시 적중 시 즉시 반환
  if (markdown === lastMarkdownInput && cachedParsedSlides.length > 0) {
    return cachedParsedSlides;
  }

  // '\n---' 이나 '---' 개행을 기준으로 슬라이드 분리
  const rawBlocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
  
  const slides: SlideData[] = [];
  let idCounter = 1;

  for (let block of rawBlocks) {
    block = block.trim();
    if (block === '') continue;

    // 줄바꿈으로 쪼개진 이미지 마크다운 문법 (![alt]\n(url)) 정규화
    const normalizedBlock = block.replace(/!\[([^\]]*)\]\s*\r?\n\s*\(([^)\r\n]+)\)/g, '![$1]($2)');
    const lines = normalizedBlock.split(/\r?\n/).map(line => line.trim()).filter(line => line !== '');
    
    let title = '';
    let subtitle: string | undefined = undefined;
    const items: string[] = [];
    const content: string[] = [];
    const bodyBlocks: SlideBodyBlock[] = [];
    let align: 'left' | 'center' | 'right' = 'left';
    let fontSize: 'normal' | 'large' | 'xl' | 'xxl' = 'normal';
    let category: string | undefined = undefined;
    let explicitType: SlideType | undefined = undefined;
    let background: string | undefined = undefined;
    let backgroundPattern: string | undefined = undefined;
    let backgroundOpacity: number | undefined = undefined;
    let backgroundLegibilityGuard: boolean | undefined = undefined;
    let layoutPreset: string | undefined = undefined;
    let fontFamily: string | undefined = undefined;
    let chartType: SlideChartType | undefined = undefined;
    let speakerNotes: string | undefined = undefined;
    let icon: string | undefined = undefined;
    let activeItemIndex: number | undefined = undefined;
    let table: SlideTableData | undefined = undefined;
    let tableSortable: boolean | undefined = undefined;
    const images: SlideImage[] = [];
    let canvasObjects: SlideCanvasElement[] = [];
    let objectLayouts: Record<string, SlideObjectTransform> | undefined = undefined;
    let textScales: Record<string, number> | undefined = undefined;
    
    // 첫 패스로 제목, 부제목, 리스트, 일반 본문 분리 및 스타일 주석 파싱
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // 마크다운 스타일 주석 지시자 파싱 (<!-- ... -->)
      const commentMatch = line.match(/^<!--\s*([\s\S]*?)(?:-->|→|$)/);
      if (commentMatch) {
        const commentBody = commentMatch[1];
        const trimmedComment = commentBody.trim();

        // 자유 캔버스 도형/연결선 객체 파싱 (JSON 내부 콤마 보호)
        const canvasObjMatch = trimmedComment.match(/^canvas-objects\s*:\s*(\[[\s\S]*\])$/i);
        if (canvasObjMatch) {
          try {
            const parsed = JSON.parse(canvasObjMatch[1]);
            if (Array.isArray(parsed)) {
              canvasObjects = parsed.filter(
                (el): el is SlideCanvasElement =>
                  Boolean(el && typeof el === 'object' && typeof el.id === 'string' && typeof el.kind === 'string')
              );
            }
          } catch (_) {}
          continue;
        }

        // 기존 객체(이미지/표/차트) 자유 위치·크기 변환 맵 파싱
        const objLayoutMatch = trimmedComment.match(/^object-layouts\s*:\s*(\{[\s\S]*\})$/i);
        if (objLayoutMatch) {
          try {
            const parsed = JSON.parse(objLayoutMatch[1]);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              objectLayouts = parsed as Record<string, SlideObjectTransform>;
            }
          } catch (_) {}
          continue;
        }

        // 개별 텍스트 요소 글자 크기 배율 맵 파싱
        const textScalesMatch = trimmedComment.match(/^text-scales\s*:\s*(\{[\s\S]*\})$/i);
        if (textScalesMatch) {
          try {
            const parsed = JSON.parse(textScalesMatch[1]);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              const cleaned: Record<string, number> = {};
              for (const [k, v] of Object.entries(parsed)) {
                if (typeof v === 'number' && Number.isFinite(v) && v >= 0.5 && v <= 2.5) {
                  cleaned[k] = v;
                }
              }
              if (Object.keys(cleaned).length > 0) {
                textScales = cleaned;
              }
            }
          } catch (_) {}
          continue;
        }

        // 대본 / 노트 주석 검출
        const noteMatch = commentBody.match(/^(?:notes?|대본|스크립트|메모)\s*:\s*([\s\S]+)$/i);
        if (noteMatch) {
          speakerNotes = noteMatch[1].trim();
          continue;
        }

        const parts = commentBody.split(/[,;]/);
        for (const part of parts) {
          const colonIdx = part.indexOf(':');
          if (colonIdx !== -1) {
            const key = part.substring(0, colonIdx).trim().toLowerCase();
            const val = part.substring(colonIdx + 1).trim();
            if (key === 'align' || key === 'alignment') {
              const lowerVal = val.toLowerCase();
              if (lowerVal === 'left' || lowerVal === 'center' || lowerVal === 'right') {
                align = lowerVal as any;
              }
            } else if (key === 'size' || key === 'fontsize' || key === 'font-size') {
              const lowerVal = val.toLowerCase();
              if (lowerVal === 'normal' || lowerVal === 'large' || lowerVal === 'xl' || lowerVal === 'xxl') {
                fontSize = lowerVal as any;
              }
            } else if (key === 'category' || key === 'badge' || key === 'tag') {
              category = val;
            } else if (key === 'bg' || key === 'background') {
              background = val;
            } else if (key === 'pattern' || key === 'background-pattern') {
              backgroundPattern = val;
            } else if (key === 'bg-opacity' || key === 'background-opacity') {
              const parsedOpacity = parseInt(val, 10);
              if (!Number.isNaN(parsedOpacity)) {
                backgroundOpacity = Math.max(10, Math.min(100, parsedOpacity));
              }
            } else if (key === 'bg-guard' || key === 'background-guard') {
              const lowerVal = val.toLowerCase();
              if (lowerVal === 'off' || lowerVal === 'false' || lowerVal === '0') {
                backgroundLegibilityGuard = false;
              } else if (lowerVal === 'on' || lowerVal === 'true' || lowerVal === '1') {
                backgroundLegibilityGuard = true;
              }
            } else if (key === 'font' || key === 'font-family') {
              fontFamily = val;
            } else if (key === 'layout' || key === 'layout-preset' || key === 'preset') {
              layoutPreset = val;
              const valLower = val.toLowerCase();
              const detectedPresetChart = parseSlideChartType(valLower);
              if (detectedPresetChart) {
                chartType = detectedPresetChart;
              }
              if (valLower === 'chart' || Boolean(detectedPresetChart)) {
                explicitType = 'chart';
              } else if (valLower.includes('content-focus') || valLower.includes('text-focus') || valLower.includes('reading') || valLower.includes('본문집중') || valLower.includes('본문-집중')) {
                explicitType = 'content-focus';
              } else if (valLower.includes('visual-split') || valLower.includes('image-split') || valLower.includes('이미지분할') || valLower.includes('이미지-분할')) {
                explicitType = 'visual-split';
              } else if (valLower.includes('gallery') || valLower.includes('갤러리')) {
                explicitType = 'gallery';
              } else if (valLower.includes('terminal') || valLower.includes('dos') || valLower.includes('cli') || valLower.includes('spec')) {
                explicitType = 'terminal';
              } else if (valLower.includes('quote') || valLower.includes('statement') || valLower.includes('manifesto')) {
                explicitType = 'quote';
              } else if (valLower.includes('lookbook') || valLower.includes('grid') || valLower.includes('catalog')) {
                explicitType = 'lookbook';
              } else if (valLower.includes('split') || valLower.includes('narrative')) {
                explicitType = 'split';
              } else if (valLower.includes('two-column') || valLower.includes('column') || valLower.includes('compare')) {
                explicitType = 'two-column';
              } else if (valLower.includes('cover')) {
                explicitType = 'cover';
              } else if (valLower.includes('stats') || valLower.includes('metric')) {
                explicitType = 'stats';
              } else if (valLower.includes('list')) {
                explicitType = 'list';
              } else if (valLower.includes('process') || valLower.includes('flow') || valLower.includes('step')) {
                explicitType = 'process';
              } else if (valLower.includes('timeline') || valLower.includes('history') || valLower.includes('roadmap')) {
                explicitType = 'timeline';
              } else if (valLower.includes('matrix') || valLower.includes('quadrant') || valLower.includes('2x2')) {
                explicitType = 'matrix';
              } else if (valLower.includes('scripture') || valLower.includes('verse') || valLower.includes('bible') || valLower.includes('말씀') || valLower.includes('성구')) {
                explicitType = 'scripture';
              } else if (valLower.includes('prayer') || valLower.includes('intercession') || valLower.includes('기도') || valLower.includes('중보')) {
                explicitType = 'prayer';
              } else if (valLower.includes('field-report') || valLower.includes('fieldreport') || valLower.includes('dispatch') || valLower.includes('현장보고') || valLower.includes('현장-보고') || valLower.includes('사역보고')) {
                explicitType = 'field-report';
              } else if (valLower.includes('stewardship') || valLower.includes('finance') || valLower.includes('budget') || valLower.includes('funding') || valLower.includes('재정') || valLower.includes('후원보고')) {
                explicitType = 'stewardship';
              } else if (valLower.includes('testimony') || valLower.includes('story') || valLower.includes('portrait') || valLower.includes('간증')) {
                explicitType = 'testimony';
              } else if (valLower.includes('partnership') || valLower.includes('commissioning') || valLower.includes('benediction') || valLower.includes('파송') || valLower.includes('동역')) {
                explicitType = 'partnership';
              }
            } else if (key === 'chart' || key === 'charttype' || key === 'chart-type') {
              const parsedChart = parseSlideChartType(val);
              if (parsedChart) {
                chartType = parsedChart;
              }
            } else if (key === 'type' || key === 'style') {
              const lowerVal = val.toLowerCase();
              if (['cover', 'stats', 'list', 'text', 'content-focus', 'gallery', 'chart', 'two-column', 'terminal', 'quote', 'lookbook', 'split', 'visual-split', 'process', 'timeline', 'matrix', 'scripture', 'prayer', 'field-report', 'stewardship', 'testimony', 'partnership'].includes(lowerVal)) {
                explicitType = lowerVal as SlideType;
              }
            } else if (key === 'icon' || key === '아이콘' || key === 'svg') {
              const cleanVal = val.toLowerCase().replace(/^:|:$/g, '').trim();
              icon = resolveIconId(cleanVal) || cleanVal;
            } else if (key === 'active' || key === 'current' || key === 'active-index' || key === 'current-index' || key === 'highlight') {
              const num = parseInt(val, 10);
              if (!isNaN(num)) {
                activeItemIndex = num;
              }
            } else if (key === 'sortable' || key === 'tablesortable' || key === 'table-sortable' || key === 'sort') {
              const lowerVal = val.toLowerCase();
              tableSortable = lowerVal === 'true' || lowerVal === '1' || lowerVal === 'yes' || lowerVal === 'on';
            }
          }
        }
        continue;
      }
      
      // 마크다운 이미지 태그 감지 및 추출: ![설명](url)
      const imageRegex = /!\[(.*?)\]\s*\((.*?)\)/g;
      let imgMatch: RegExpExecArray | null;
      while ((imgMatch = imageRegex.exec(line)) !== null) {
        const alt = imgMatch[1]?.trim() || '';
        const url = imgMatch[2]?.trim() || '';
        if (url) {
          images.push({ alt, url, caption: alt || undefined });
        }
      }

      const standaloneImageMatch = line.match(/^!\[(.*?)\]\s*\((.*?)\)$/);
      if (standaloneImageMatch) {
        const alt = standaloneImageMatch[1]?.trim() || '';
        const url = standaloneImageMatch[2]?.trim() || '';
        const canonicalToken = `![${alt}](${url})`;
        content.push(canonicalToken);
        if (url) {
          bodyBlocks.push({ kind: 'image', text: canonicalToken, image: { alt, url, caption: alt || undefined } });
        }
        continue;
      }

      // 표준 마크다운 파이프 표 감지 (| Col 1 | Col 2 | + | --- | --- |)
      if (
        !table &&
        i + 1 < lines.length &&
        line.includes('|') &&
        !/^#{1,4}\s/.test(line) &&
        !line.startsWith('<!--') &&
        isTableSeparatorLine(lines[i + 1])
      ) {
        const headers = parseTableRowCells(line);
        const rows: string[][] = [];
        let cursor = i + 2;
        while (cursor < lines.length) {
          const rowLine = lines[cursor];
          if (
            rowLine.startsWith('<!--') ||
            /^#{1,4}\s/.test(rowLine) ||
            !rowLine.includes('|') ||
            isTableSeparatorLine(rowLine)
          ) {
            break;
          }
          const rawCells = parseTableRowCells(rowLine);
          rows.push(headers.map((_, colIdx) => rawCells[colIdx] ?? ''));
          cursor++;
        }
        table = { headers, rows };
        i = cursor - 1;
        continue;
      }

      if (line.startsWith('# ')) {
        if (!title) {
          title = line.replace('# ', '').trim();
          if (!icon) {
            const titleIconMatch = title.match(/^:([a-zA-Z0-9가-힣_-]+):\s*/);
            if (titleIconMatch) {
              const resolved = resolveIconId(titleIconMatch[1]);
              if (resolved) {
                icon = resolved;
              }
            }
          }
        } else {
          const textVal = line.replace('# ', '').trim();
          content.push(textVal);
          bodyBlocks.push({ kind: 'heading', text: textVal });
        }
      } else if (line.startsWith('## ')) {
        if (!subtitle) {
          subtitle = line.replace('## ', '').trim();
        } else {
          const textVal = line.replace('## ', '').trim();
          content.push(textVal);
          bodyBlocks.push({ kind: 'heading', text: textVal });
        }
      } else if (line.startsWith('### ') || line.startsWith('#### ')) {
        const headingText = line.replace(/^#{3,4}\s+/, '').trim();
        const headingLine = `### ${headingText}`;
        content.push(headingLine);
        bodyBlocks.push({ kind: 'heading', text: headingLine });
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        const itemText = line.substring(2).trim();
        items.push(itemText);
        bodyBlocks.push({ kind: 'item', text: itemText });
      } else if (/^\d+\.\s+/.test(line)) {
        const itemText = line.trim();
        items.push(itemText);
        bodyBlocks.push({ kind: 'item', text: itemText });
      } else if (line.startsWith('-') && line.length > 1) {
        const itemText = line.substring(1).trim();
        items.push(itemText);
        bodyBlocks.push({ kind: 'item', text: itemText });
      } else {
        content.push(line);
        const noteMatch = line.match(/^(?:notes?|대본|스크립트|메모)\s*:\s*([\s\S]+)$/i);
        if (noteMatch && !speakerNotes) {
          speakerNotes = noteMatch[1].trim();
        } else if (line.startsWith('> ')) {
          bodyBlocks.push({ kind: 'quote', text: line });
        } else {
          bodyBlocks.push({ kind: 'text', text: line });
        }
      }
    }

    if (!title && content.length > 0) {
      title = content[0];
      content.shift();
      const firstNonImgIdx = bodyBlocks.findIndex(b => b.kind === 'text' && b.text === title);
      if (firstNonImgIdx !== -1) {
        bodyBlocks.splice(firstNonImgIdx, 1);
      }
    }

    // 슬라이드 형태(Type) 판단
    let type: SlideType = 'text';
    
    if (explicitType) {
      type = explicitType;
    } else {
      const isFirstSlide = idCounter === 1;

      const isQuoteContext = 
        content.some(c => c.startsWith('> ')) ||
        (content.length === 1 && content[0].startsWith('"') && content[0].endsWith('"'));

      const isSplitContext =
        content.some(c => c.startsWith('### ')) && (content.length >= 2 || items.length >= 2);

      const itemsWithStatsCount = items.filter(l => /%|[\d,]+\s*(?:명|개국|위|배|KB|MB|ms|fps)/i.test(l)).length;
      const contentWithStatsCount = content.filter(l => /%|[\d,]+\s*(?:명|개국|위|배|KB|MB|ms|fps)/i.test(l)).length;
      const statsCount = itemsWithStatsCount + contentWithStatsCount;

      const hasPercentagesOrStats = 
        title.includes('확률') || 
        title.includes('순위') || 
        title.includes('통계') || 
        title.includes('지표') || 
        title.includes('수치') ||
        title.includes('METRIC') ||
        title.includes('BENCHMARK') ||
        (statsCount >= 2 && (items.length + content.length) <= statsCount * 2);

      const hasTwoColumns = content.some(c => c.startsWith('### ')) && (items.length >= 2 || content.length >= 3);
      const isTerminalLike = content.some(c => c.includes('C:\\') || c.includes('>') || c.includes('—') || c.includes('SPECIFICATION'));

      if (isFirstSlide) {
        type = 'cover';
      } else if (isQuoteContext) {
        type = 'quote';
      } else if (isTerminalLike) {
        type = 'terminal';
      } else if (hasTwoColumns) {
        type = 'two-column';
      } else if (hasPercentagesOrStats) {
        type = 'stats';
      } else if (items.length >= 2) {
        type = 'list';
      } else {
        type = 'text';
      }
    }

    // 하이라이트할 핵심 수치 또는 단어 추출 (통계 슬라이드 전용)
    const highlightWords: string[] = [];
    if (type === 'stats' || type === 'chart') {
      const allText = [title, subtitle || '', ...items, ...content].join(' ');
      const statMatches = allText.match(/\b\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|배|ms|fps|KB|MB)\b|\b\d+-FILE\b/gi);
      if (statMatches) {
        highlightWords.push(...Array.from(new Set(statMatches)));
      }
    }

    const slideObj: SlideData = {
      id: idCounter++,
      type,
      title,
      subtitle,
      items,
      content,
      bodyBlocks: bodyBlocks.length > 0 ? bodyBlocks : undefined,
      rawText: block,
      highlightWords,
      align,
      fontSize,
      category,
      background,
      backgroundPattern,
      backgroundOpacity,
      backgroundLegibilityGuard,
      layoutPreset,
      fontFamily,
      chartType,
      table,
      tableSortable,
      speakerNotes,
      icon,
      images: images.length > 0 ? images : undefined,
      activeItemIndex,
      canvasObjects: canvasObjects.length > 0 ? canvasObjects : undefined,
      objectLayouts: objectLayouts && Object.keys(objectLayouts).length > 0 ? objectLayouts : undefined,
      textScales: textScales && Object.keys(textScales).length > 0 ? textScales : undefined,
    };

    const detectedChart = extractChartData(slideObj);
    if (detectedChart) {
      slideObj.chart = detectedChart;
      if (
        layoutPreset === 'chart' ||
        Boolean(parseSlideChartType(layoutPreset)) ||
        explicitType === 'chart'
      ) {
        slideObj.type = 'chart';
      }
    }

    slides.push(slideObj);
  }

  // 캐시 갱신
  lastMarkdownInput = markdown;
  cachedParsedSlides = slides;

  return slides;
}
