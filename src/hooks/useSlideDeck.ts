import { useState, useEffect, useCallback, useRef } from 'react';
import { SlideData, InsertImageOptions } from '../types';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { parseMarkdownToSlides } from '../parser';
import { optimizeSlideForMissionImage } from '../utils/missionLayoutOptimizer';
import { reformatSlideMarkdown, PREDEFINED_SLIDE_LAYOUTS } from '../data/slideLayouts';
import {
  sortMarkdownTableInSlide,
  updateMarkdownTableCellInSlide,
  TableSortDirection,
  SlideCanvasObjectPayload,
  SelectedSlideObject,
  extractMarkdownImageInSlide,
  removeMarkdownImageInSlide,
  extractMarkdownTableInSlide,
  removeMarkdownTableInSlide,
  extractMarkdownChartInSlide,
  removeMarkdownChartInSlide,
  insertMarkdownObjectInSlide,
} from '../utils/slideUtils';

export interface TableSortState {
  slideIdx: number;
  colIdx: number;
  direction: TableSortDirection;
}

const DEFAULT_DOC_TITLE = '2026 동남아시아 선교 사역 보고';

interface UseSlideDeckOptions {
  onToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  isSandbox?: boolean;
}

export function useSlideDeck({ onToast, isSandbox = false }: UseSlideDeckOptions) {
  const isSandboxRef = useRef<boolean>(isSandbox);
  isSandboxRef.current = isSandbox;

  // 1. Markdown Source State
  const [markdown, setMarkdown] = useState<string>(() => {
    if (isSandbox) return DEFAULT_MARKDOWN;
    try {
      const saved = localStorage.getItem('atelier_slide_markdown') || localStorage.getItem('retro_slide_markdown');
      return saved !== null ? saved : DEFAULT_MARKDOWN;
    } catch {
      return DEFAULT_MARKDOWN;
    }
  });

  // 2. Parsed Slides & Active Index
  const [slides, setSlides] = useState<SlideData[]>(() => parseMarkdownToSlides(markdown));
  const [currentSlideIdx, setCurrentSlideIdx] = useState<number>(0);
  const [slideDirection, setSlideDirection] = useState<number>(1);

  const changeSlideIdx = useCallback((newIdx: number | ((prev: number) => number)) => {
    setCurrentSlideIdx((prev) => {
      const next = typeof newIdx === 'function' ? newIdx(prev) : newIdx;
      if (next > prev) setSlideDirection(1);
      else if (next < prev) setSlideDirection(-1);
      return next;
    });
  }, []);

  // 3. Document Title
  const [docTitle, setDocTitle] = useState<string>(() => {
    if (isSandbox) return DEFAULT_DOC_TITLE;
    try {
      return localStorage.getItem('atelier_slide_title') || DEFAULT_DOC_TITLE;
    } catch {
      return DEFAULT_DOC_TITLE;
    }
  });

  const handleUpdateDocTitle = useCallback((newTitle: string) => {
    setDocTitle(newTitle);
    if (!isSandboxRef.current) {
      try {
        localStorage.setItem('atelier_slide_title', newTitle);
      } catch (_) {}
    }
  }, []);

  // 4. Save Status & 3-Second Debounced Auto-Save
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('saved');
  const isFirstMountRef = useRef<boolean>(true);
  const lastSavedMarkdownRef = useRef<string>(markdown);

  const enterGuestSandbox = useCallback(() => {
    setMarkdown(DEFAULT_MARKDOWN);
    setDocTitle(DEFAULT_DOC_TITLE);
    setCurrentSlideIdx(0);
    setSlideDirection(1);
    lastSavedMarkdownRef.current = DEFAULT_MARKDOWN;
    setSaveStatus('saved');
  }, []);

  const reloadFromStorage = useCallback(() => {
    try {
      const saved = localStorage.getItem('atelier_slide_markdown') || localStorage.getItem('retro_slide_markdown');
      const nextMd = saved !== null ? saved : DEFAULT_MARKDOWN;
      const nextTitle = localStorage.getItem('atelier_slide_title') || DEFAULT_DOC_TITLE;
      setMarkdown(nextMd);
      setDocTitle(nextTitle);
      setCurrentSlideIdx(0);
      setSlideDirection(1);
      lastSavedMarkdownRef.current = nextMd;
      setSaveStatus('saved');
    } catch {
      enterGuestSandbox();
    }
  }, [enterGuestSandbox]);

  const handleManualSave = useCallback(() => {
    if (isSandboxRef.current) {
      lastSavedMarkdownRef.current = markdown;
      setSaveStatus('saved');
      onToast(
        'info',
        '게스트 체험 모드에서는 편집 내용이 저장되지 않습니다. 로컬 계정을 만들면 브라우저에 자동 저장됩니다.',
        '저장되지 않음 (게스트)'
      );
      return;
    }
    setSaveStatus('saving');
    try {
      localStorage.setItem('atelier_slide_markdown', markdown);
      localStorage.removeItem('retro_slide_markdown');
    } catch (_) {}
    lastSavedMarkdownRef.current = markdown;
    setTimeout(() => {
      setSaveStatus('saved');
      onToast('success', '대본이 안전하게 저장되었습니다.', '저장 완료');
    }, 150);
  }, [markdown, onToast]);

  const handleNewProject = useCallback(() => {
    setMarkdown(DEFAULT_MARKDOWN);
    changeSlideIdx(0);
    handleUpdateDocTitle(DEFAULT_DOC_TITLE);
    if (!isSandboxRef.current) {
      try {
        localStorage.setItem('atelier_slide_markdown', DEFAULT_MARKDOWN);
      } catch (_) {}
    }
    lastSavedMarkdownRef.current = DEFAULT_MARKDOWN;
    setSaveStatus('saved');
    onToast('success', '새로운 선교 보고서 프로젝트가 생성되었습니다.', '새 프로젝트');
  }, [changeSlideIdx, handleUpdateDocTitle, onToast]);

  const handleResetTemplate = useCallback((templateMarkdown: string) => {
    setMarkdown(templateMarkdown);
    changeSlideIdx(0);
    handleUpdateDocTitle(DEFAULT_DOC_TITLE);
    if (!isSandboxRef.current) {
      try {
        localStorage.setItem('atelier_slide_markdown', templateMarkdown);
      } catch (_) {}
    }
    lastSavedMarkdownRef.current = templateMarkdown;
    setSaveStatus('saved');
    onToast('success', '선교 사역 보고서 템플릿으로 복원되었습니다.');
  }, [changeSlideIdx, handleUpdateDocTitle, onToast]);

  // Fast live parser for instant canvas & layout preview
  useEffect(() => {
    const parsed = parseMarkdownToSlides(markdown);
    setSlides(parsed);
    changeSlideIdx(prev => prev >= parsed.length ? Math.max(0, parsed.length - 1) : prev);
  }, [markdown, changeSlideIdx]);

  // Debounced AutoSave: saves to localStorage after 3 seconds of user inactivity (skipped in sandbox)
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }

    if (isSandbox) {
      setSaveStatus('saved');
      return;
    }

    if (markdown === lastSavedMarkdownRef.current) {
      return;
    }

    // Indicate that modifications are pending save
    setSaveStatus('saving');

    const autoSaveTimer = setTimeout(() => {
      if (isSandboxRef.current) return;
      try {
        localStorage.setItem('atelier_slide_markdown', markdown);
        localStorage.removeItem('retro_slide_markdown');
      } catch (_) {}
      lastSavedMarkdownRef.current = markdown;
      setSaveStatus('saved');
    }, 3000);

    return () => clearTimeout(autoSaveTimer);
  }, [markdown, isSandbox]);

  // 5. Drag and Drop Slide Reordering
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const moveSlide = useCallback((fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= slides.length) return;
    const updatedSlides = [...slides];
    const [movedItem] = updatedSlides.splice(fromIdx, 1);
    updatedSlides.splice(toIdx, 0, movedItem);
    const newMarkdown = updatedSlides.map(s => s.rawText.trim()).join('\n\n---\n\n');
    setMarkdown(newMarkdown);
    changeSlideIdx(toIdx);
  }, [slides, changeSlideIdx]);

  const handleDragStart = (_: React.DragEvent, idx: number) => setDraggedIdx(idx);
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === idx) return;
    setDragOverIdx(idx);
  };
  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
  };
  const handleDrop = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === targetIdx) return;
    moveSlide(draggedIdx, targetIdx);
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  // 6. Slide Mutation Helpers
  const handleAddSlideAfter = useCallback((idx: number = currentSlideIdx) => {
    const newSlidePattern = `<!-- layout: split -->\n# 새로운 슬라이드\n## 부제목을 입력하세요\n\n- 첫 번째 핵심 전략\n- 두 번째 핵심 전략\n- 세 번째 핵심 전략\n`;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
    if (idx >= 0 && idx < blocks.length) {
      blocks.splice(idx + 1, 0, newSlidePattern.trim());
      setMarkdown(blocks.join('\n\n---\n\n'));
      changeSlideIdx(idx + 1);
    } else {
      setMarkdown(prev => prev.trimEnd() + `\n\n---\n\n` + newSlidePattern.trim());
      changeSlideIdx(slides.length);
    }
    onToast('success', '새 슬라이드가 추가되었습니다.', '슬라이드 추가');
  }, [markdown, currentSlideIdx, slides.length, changeSlideIdx, onToast]);

  const handleAddSlide = useCallback(() => {
    handleAddSlideAfter(slides.length - 1);
  }, [handleAddSlideAfter, slides.length]);

  const handleDuplicateSlide = useCallback((idx: number = currentSlideIdx) => {
    if (!slides[idx]) return;
    const target = slides[idx];
    const slideTexts = slides.map(s => s.rawText.trim());
    slideTexts.splice(idx + 1, 0, target.rawText.trim());
    setMarkdown(slideTexts.join('\n\n---\n\n'));
    changeSlideIdx(idx + 1);
    onToast('success', `슬라이드 #${idx + 1}이(가) 복제되었습니다.`, '복제 완료');
  }, [slides, currentSlideIdx, changeSlideIdx, onToast]);

  const handleDeleteSlide = useCallback((idx: number = currentSlideIdx) => {
    if (slides.length <= 1) {
      onToast('info', '최소 1개의 슬라이드가 유지되어야 합니다.', '삭제 불가');
      return;
    }
    const updated = slides.filter((_, i) => i !== idx);
    setMarkdown(updated.map(s => s.rawText.trim()).join('\n\n---\n\n'));
    if (currentSlideIdx >= updated.length) {
      changeSlideIdx(updated.length - 1);
    } else if (currentSlideIdx === idx && idx > 0) {
      changeSlideIdx(idx - 1);
    }
    onToast('info', '슬라이드가 삭제되었습니다.', '삭제 완료');
  }, [slides, currentSlideIdx, changeSlideIdx, onToast]);

  const handleMoveSlideUp = useCallback((idx: number = currentSlideIdx) => {
    if (idx <= 0) return;
    moveSlide(idx, idx - 1);
    onToast('info', '슬라이드가 위로 이동했습니다.', '순서 변경');
  }, [currentSlideIdx, moveSlide, onToast]);

  const handleMoveSlideDown = useCallback((idx: number = currentSlideIdx) => {
    if (idx >= slides.length - 1) return;
    moveSlide(idx, idx + 1);
    onToast('info', '슬라이드가 아래로 이동했습니다.', '순서 변경');
  }, [currentSlideIdx, slides.length, moveSlide, onToast]);

  const handleInsertIconToCurrentSlide = useCallback((iconId: string) => {
    const token = `:${iconId}: `;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      const currentBlock = blocks[currentSlideIdx];
      blocks[currentSlideIdx] = currentBlock.trimEnd() + `\n- ${token}새 아이콘 항목`;
      setMarkdown(blocks.join('\n\n---\n\n'));
    }
  }, [markdown, currentSlideIdx]);

  const handleInsertTableToCurrentSlide = useCallback((tableMarkdown: string) => {
    const cleanTable = tableMarkdown.trim();
    if (!cleanTable) return;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      const currentBlock = blocks[currentSlideIdx];
      if (!currentBlock.trim()) {
        blocks[currentSlideIdx] = `# 데이터 요약\n\n${cleanTable}`;
      } else {
        blocks[currentSlideIdx] = `${currentBlock.trimEnd()}\n\n${cleanTable}`;
      }
      setMarkdown(blocks.join('\n\n---\n\n'));
      onToast('success', '현재 슬라이드에 마크다운 표가 삽입되었습니다.', '표 삽입');
    }
  }, [markdown, currentSlideIdx, onToast]);

  const [tableSortState, setTableSortState] = useState<TableSortState | null>(null);

  const onSortTable = useCallback(
    (columnIndex: number, explicitDirection?: TableSortDirection) => {
      const active = slides[currentSlideIdx];
      if (!active?.table || columnIndex < 0 || columnIndex >= active.table.headers.length) {
        return;
      }

      const nextDirection: TableSortDirection =
        explicitDirection ??
        (tableSortState &&
        tableSortState.slideIdx === currentSlideIdx &&
        tableSortState.colIdx === columnIndex &&
        tableSortState.direction === 'asc'
          ? 'desc'
          : 'asc');

      setMarkdown((prev) =>
        sortMarkdownTableInSlide(prev, currentSlideIdx, columnIndex, nextDirection)
      );
      setTableSortState({
        slideIdx: currentSlideIdx,
        colIdx: columnIndex,
        direction: nextDirection,
      });
    },
    [slides, currentSlideIdx, tableSortState]
  );

  const onEditTableCell = useCallback(
    (rowIdx: number, colIdx: number, newValue: string) => {
      setMarkdown((prev) =>
        updateMarkdownTableCellInSlide(prev, currentSlideIdx, rowIdx, colIdx, newValue)
      );
    },
    [currentSlideIdx]
  );

  const handleInsertChartToCurrentSlide = useCallback((
    chartType: 'bar' | 'line',
    rows: Array<{ label: string; value: string }>
  ) => {
    const chartLines = rows
      .filter((r) => r.label.trim() && r.value.trim())
      .map((r) => `- ${r.label.trim()} : ${r.value.trim()}`);
    if (chartLines.length < 2) return;

    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      let currentBlock = blocks[currentSlideIdx];
      const commentRegex = /<!--\s*([\s\S]*?)\s*-->/;
      const match = currentBlock.match(commentRegex);

      if (match) {
        const fullComment = match[0];
        const commentBody = match[1];
        const isNotesOnly = /^(?:notes?|대본|스크립트|메모)\s*:/i.test(commentBody.trim());
        if (!isNotesOnly) {
          const preservedParts = commentBody
            .split(/[,;]/)
            .map((p) => p.trim())
            .filter(Boolean)
            .filter((p) => {
              const colonIdx = p.indexOf(':');
              if (colonIdx === -1) return false;
              const key = p.slice(0, colonIdx).trim().toLowerCase();
              return !['type', 'style', 'layout', 'layout-preset', 'preset', 'chart', 'charttype', 'chart-type'].includes(key);
            });
          const nextDirective = [`type: chart`, `chartType: ${chartType}`, ...preservedParts].join('; ');
          currentBlock = currentBlock.replace(fullComment, `<!-- ${nextDirective} -->`);
        } else {
          currentBlock = `<!-- type: chart; chartType: ${chartType} -->\n` + currentBlock.trimStart();
        }
      } else {
        currentBlock = `<!-- type: chart; chartType: ${chartType} -->\n` + currentBlock.trimStart();
      }

      const hasHeading = /(?:^|\n)#\s+\S/.test(currentBlock);
      if (!hasHeading) {
        currentBlock = currentBlock.replace(
          /^(<!--[\s\S]*?-->\s*)/,
          `$1\n# 주요 지표 차트\n`
        );
      }

      blocks[currentSlideIdx] = `${currentBlock.trimEnd()}\n\n${chartLines.join('\n')}`;
      setMarkdown(blocks.join('\n\n---\n\n'));
      onToast(
        'success',
        `${chartType === 'line' ? '선형' : '막대'} 차트 데이터(${chartLines.length}개 항목)가 삽입되었습니다.`,
        '차트 삽입'
      );
    }
  }, [markdown, currentSlideIdx, onToast]);

  const handleApplyLayoutToCurrent = useCallback((layoutId: string, sampleMarkdown?: string) => {
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      let currentBlock = blocks[currentSlideIdx];
      const trimmed = currentBlock.trim();

      // Find matching predefined layout definition
      const targetLayout = PREDEFINED_SLIDE_LAYOUTS.find(
        l => l.id === layoutId || l.layoutPreset === layoutId
      );

      // 1. 슬라이드가 완전히 비어있는 경우
      const isDiagramType = layoutId === 'process' || layoutId === 'timeline' || layoutId === 'matrix';
      const directive = isDiagramType ? `type: ${layoutId}` : `layout: ${layoutId}`;
      const diagramLabelMap: Record<string, string> = {
        process: '프로세스',
        timeline: '타임라인',
        matrix: '2x2 매트릭스',
      };

      if (!trimmed) {
        const fallbackSample = targetLayout ? targetLayout.defaultSample : sampleMarkdown;
        blocks[currentSlideIdx] = fallbackSample
          ? fallbackSample.trim()
          : `<!-- ${directive} -->\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2`;
        setMarkdown(blocks.join('\n\n---\n\n'));
        const layoutLabel = targetLayout ? targetLayout.nameKo : (diagramLabelMap[layoutId] || layoutId);
        onToast('success', `'${layoutLabel}' 레이아웃이 적용되었습니다.`, '레이아웃 적용');
        return;
      }

      // 2. 사전 정의된 레이아웃 라이브러리(Predefined Layouts)가 선택된 경우:
      // 기존 텍스트(제목, 부제, 본문, 글머리 기호, 이미지, 메모)를 구조화하여 해당 레이아웃 마크다운으로 깔끔하게 재서식화
      if (targetLayout) {
        const activeSlide = slides[currentSlideIdx];
        const reformatted = reformatSlideMarkdown(activeSlide, targetLayout.id, currentBlock);
        blocks[currentSlideIdx] = reformatted.trim();
        setMarkdown(blocks.join('\n\n---\n\n'));
        onToast('success', `'${targetLayout.nameKo}' (${targetLayout.name}) 레이아웃으로 서식화되었습니다.`, '레이아웃 재서식화');
        return;
      }

      // 3. 기존 기타 레이아웃/타입 주석만 변경하는 경우: 기존 텍스트/이미지를 100% 보존하고 주석만 업데이트
      const allComments = Array.from(currentBlock.matchAll(/<!--\s*([\s\S]*?)\s*-->/g));
      const styleComment = allComments.find((m) => {
        const body = m[1].trim();
        return !/^(?:notes?|대본|스크립트|메모)\s*:/i.test(body);
      });
      let updatedBlock = currentBlock;

      if (styleComment) {
        const fullComment = styleComment[0];
        const commentBody = styleComment[1];

        if (/layout\s*:\s*[^,>]+/i.test(commentBody)) {
          const updatedBody = commentBody.replace(/layout\s*:\s*[^,>]+/i, directive);
          updatedBlock = currentBlock.replace(fullComment, `<!-- ${updatedBody.trim()} -->`);
        } else if (/type\s*:\s*[^,>]+/i.test(commentBody)) {
          const updatedBody = commentBody.replace(/type\s*:\s*[^,>]+/i, directive);
          updatedBlock = currentBlock.replace(fullComment, `<!-- ${updatedBody.trim()} -->`);
        } else {
          const updatedBody = `${directive}, ${commentBody.trim()}`;
          updatedBlock = currentBlock.replace(fullComment, `<!-- ${updatedBody} -->`);
        }
      } else {
        // 스타일 주석이 없는 경우 상단에 주석 추가
        updatedBlock = `<!-- ${directive} -->\n` + currentBlock.trimStart();
      }

      blocks[currentSlideIdx] = updatedBlock;
      setMarkdown(blocks.join('\n\n---\n\n'));
      const displayLabel = diagramLabelMap[layoutId] || layoutId;
      onToast('success', `'${displayLabel}' 레이아웃이 적용되었습니다.`, '레이아웃 변경');
    }
  }, [markdown, currentSlideIdx, slides, onToast]);

  const handleInsertImageToCurrentSlide = useCallback((options: InsertImageOptions) => {
    const token = `\n\n![${options.alt}](${options.url})\n`;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      let currentBlock = blocks[currentSlideIdx];

      if (options.mode === 'new-slide') {
        const newBlock = `<!-- layout: split -->\n# ${options.alt}\n## 사역 현장 보고\n\n${token}`;
        blocks.splice(currentSlideIdx + 1, 0, newBlock);
        setMarkdown(blocks.join('\n\n---\n\n'));
        changeSlideIdx(currentSlideIdx + 1);
        onToast('success', `'${options.alt}' 새 슬라이드가 추가되었습니다.`, '이미지 슬라이드');
        return;
      }

      // 사역 맞춤 레이아웃 자동 최적화 배치 모드 (Smart Fit)
      if (options.mode === 'smart-fit' && slides[currentSlideIdx]) {
        const result = optimizeSlideForMissionImage(slides[currentSlideIdx], {
          url: options.url,
          alt: options.alt
        });
        blocks[currentSlideIdx] = result.updatedBlockMarkdown;
        setMarkdown(blocks.join('\n\n---\n\n'));
        onToast('success', result.explanation, `✨ ${result.badge}`);
        return;
      }

      if (/!\[(.*?)\]\((.*?)\)/.test(currentBlock)) {
        let replaced = false;
        const lines = currentBlock.split('\n');
        const newLines: string[] = [];
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/!\[(.*?)\]\((.*?)\)/.test(line)) {
            if (!replaced) {
              newLines.push(line.replace(/!\[(.*?)\]\((.*?)\)/, `![${options.alt}](${options.url})`));
              replaced = true;
            }
          } else {
            newLines.push(line);
          }
        }
        currentBlock = newLines.join('\n');
        blocks[currentSlideIdx] = currentBlock;
        setMarkdown(blocks.join('\n\n---\n\n'));
        onToast('success', `'${options.alt}' 이미지로 변경되었습니다.`, '이미지 변경');
        return;
      }

      if (options.mode === 'split') {
        let trimmedBlock = currentBlock.trimEnd();
        if (/<!--.*?-->/.test(trimmedBlock)) {
          trimmedBlock = trimmedBlock.replace(/<!--(.*?)-->/, (_, inner) => {
            if (/layout:\s*[^,>]+/i.test(inner)) {
              return `<!--${inner.replace(/layout:\s*[^,>]+/i, 'layout: split')}-->`;
            }
            return `<!--${inner.trim()}, layout: split-->`;
          });
        } else {
          trimmedBlock = `<!-- layout: split -->\n` + trimmedBlock;
        }
        blocks[currentSlideIdx] = trimmedBlock + token;
        setMarkdown(blocks.join('\n\n---\n\n'));
      } else {
        blocks[currentSlideIdx] = currentBlock.trimEnd() + token;
        setMarkdown(blocks.join('\n\n---\n\n'));
      }
      onToast('success', `'${options.alt}' 이미지가 슬라이드에 삽입되었습니다.`, '이미지 삽입');
    }
  }, [markdown, currentSlideIdx, changeSlideIdx, onToast]);

  const [copiedSlideObject, setCopiedSlideObject] = useState<SlideCanvasObjectPayload | null>(null);

  const buildSlideObjectPayload = useCallback(
    (target: SelectedSlideObject): SlideCanvasObjectPayload | null => {
      if (target.kind === 'image' && target.image?.url) {
        const md = extractMarkdownImageInSlide(
          markdown,
          currentSlideIdx,
          target.image.url,
          target.image.alt
        );
        if (!md) return null;
        return {
          kind: 'image',
          label: target.image.alt || target.label || '이미지',
          markdown: md,
          image: target.image,
          sourceSlideIdx: currentSlideIdx,
        };
      }
      if (target.kind === 'table') {
        const md = extractMarkdownTableInSlide(markdown, currentSlideIdx);
        if (!md) return null;
        return {
          kind: 'table',
          label: target.label || '데이터 표',
          markdown: md,
          sourceSlideIdx: currentSlideIdx,
        };
      }
      if (target.kind === 'chart') {
        const extracted = extractMarkdownChartInSlide(markdown, currentSlideIdx);
        if (!extracted) return null;
        return {
          kind: 'chart',
          label: target.label || '차트',
          markdown: extracted.markdown,
          chartType: extracted.chartType,
          sourceSlideIdx: currentSlideIdx,
        };
      }
      return null;
    },
    [markdown, currentSlideIdx]
  );

  const handleCopySlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = buildSlideObjectPayload(target);
      if (!payload) return null;
      setCopiedSlideObject(payload);
      try {
        void navigator.clipboard?.writeText(payload.markdown);
      } catch (_) {}
      const kindLabel = payload.kind === 'image' ? '이미지' : payload.kind === 'table' ? '표' : '차트';
      onToast('success', `${kindLabel} 객체가 복사되었습니다. (Cmd/Ctrl+V로 붙여넣기)`, '객체 복사');
      return payload;
    },
    [buildSlideObjectPayload, onToast]
  );

  const handleCutSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = buildSlideObjectPayload(target);
      if (!payload) return false;
      setCopiedSlideObject(payload);
      try {
        void navigator.clipboard?.writeText(payload.markdown);
      } catch (_) {}

      setMarkdown((prev) => {
        if (target.kind === 'image' && target.image?.url) {
          return removeMarkdownImageInSlide(prev, currentSlideIdx, target.image.url, target.image.alt);
        }
        if (target.kind === 'table') {
          return removeMarkdownTableInSlide(prev, currentSlideIdx);
        }
        if (target.kind === 'chart') {
          return removeMarkdownChartInSlide(prev, currentSlideIdx);
        }
        return prev;
      });
      const kindLabel = payload.kind === 'image' ? '이미지' : payload.kind === 'table' ? '표' : '차트';
      onToast('info', `${kindLabel} 객체를 잘라내어 클립보드에 저장했습니다.`, '객체 자르기');
      return true;
    },
    [buildSlideObjectPayload, currentSlideIdx, onToast]
  );

  const handleDeleteSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      setMarkdown((prev) => {
        if (target.kind === 'image' && target.image?.url) {
          return removeMarkdownImageInSlide(prev, currentSlideIdx, target.image.url, target.image.alt);
        }
        if (target.kind === 'table') {
          return removeMarkdownTableInSlide(prev, currentSlideIdx);
        }
        if (target.kind === 'chart') {
          return removeMarkdownChartInSlide(prev, currentSlideIdx);
        }
        return prev;
      });
      const kindLabel = target.kind === 'image' ? '이미지' : target.kind === 'table' ? '표' : '차트';
      onToast('info', `${kindLabel} 객체가 슬라이드에서 삭제되었습니다.`, '객체 삭제');
    },
    [currentSlideIdx, onToast]
  );

  const handlePasteSlideObject = useCallback(
    (overridePayload?: SlideCanvasObjectPayload) => {
      const payload = overridePayload ?? copiedSlideObject;
      if (!payload) return false;
      const result = insertMarkdownObjectInSlide(markdown, currentSlideIdx, payload);
      setMarkdown(result.updatedMarkdown);
      const kindLabel = payload.kind === 'image' ? '이미지' : payload.kind === 'table' ? '표' : '차트';
      onToast(
        'success',
        result.replacedExisting
          ? `슬라이드의 기존 ${kindLabel}이(가) 붙여넣은 ${kindLabel}(으)로 교체되었습니다.`
          : `슬라이드에 ${kindLabel} 객체를 붙여넣었습니다.`,
        '객체 붙여넣기'
      );
      return true;
    },
    [copiedSlideObject, markdown, currentSlideIdx, onToast]
  );

  const handleDuplicateSlideObject = useCallback(
    (target: SelectedSlideObject) => {
      const payload = buildSlideObjectPayload(target);
      if (!payload) return;
      if (payload.kind === 'image') {
        const result = insertMarkdownObjectInSlide(markdown, currentSlideIdx, payload);
        setMarkdown(result.updatedMarkdown);
        onToast('success', '이미지가 현재 슬라이드에 복제되었습니다.', '객체 복제');
        return;
      }
      setCopiedSlideObject(payload);
      try {
        void navigator.clipboard?.writeText(payload.markdown);
      } catch (_) {}
      const kindLabel = payload.kind === 'table' ? '표' : '차트';
      onToast('info', `${kindLabel}가 복사되었습니다. 다른 슬라이드에서 Cmd/Ctrl+V로 붙여넣으세요.`, '객체 복사');
    },
    [buildSlideObjectPayload, markdown, currentSlideIdx, onToast]
  );

  return {
    markdown,
    setMarkdown,
    slides,
    currentSlideIdx,
    changeSlideIdx,
    slideDirection,
    docTitle,
    handleUpdateDocTitle,
    saveStatus,
    handleManualSave,
    handleNewProject,
    handleResetTemplate,
    enterGuestSandbox,
    reloadFromStorage,
    moveSlide,
    draggedIdx,
    dragOverIdx,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDrop,
    handleAddSlideAfter,
    handleAddSlide,
    handleDuplicateSlide,
    handleDeleteSlide,
    handleMoveSlideUp,
    handleMoveSlideDown,
    handleInsertIconToCurrentSlide,
    handleInsertTableToCurrentSlide,
    handleInsertChartToCurrentSlide,
    onSortTable,
    onEditTableCell,
    tableSortState,
    handleApplyLayoutToCurrent,
    handleInsertImageToCurrentSlide,
    copiedSlideObject,
    handleCopySlideObject,
    handleCutSlideObject,
    handlePasteSlideObject,
    handleDuplicateSlideObject,
    handleDeleteSlideObject,
  };
}
