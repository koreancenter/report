import { useState, useEffect, useCallback, useRef } from 'react';
import { SlideData, InsertImageOptions } from '../types';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { parseMarkdownToSlides } from '../parser';
import { optimizeSlideForMissionImage } from '../utils/missionLayoutOptimizer';
import { reformatSlideMarkdown, PREDEFINED_SLIDE_LAYOUTS } from '../data/slideLayouts';

interface UseSlideDeckOptions {
  onToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export function useSlideDeck({ onToast }: UseSlideDeckOptions) {
  // 1. Markdown Source State
  const [markdown, setMarkdown] = useState<string>(() => {
    const saved = localStorage.getItem('atelier_slide_markdown') || localStorage.getItem('retro_slide_markdown');
    return saved !== null ? saved : DEFAULT_MARKDOWN;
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
    return localStorage.getItem('atelier_slide_title') || '2026 동남아시아 선교 사역 보고';
  });

  const handleUpdateDocTitle = useCallback((newTitle: string) => {
    setDocTitle(newTitle);
    localStorage.setItem('atelier_slide_title', newTitle);
  }, []);

  // 4. Save Status & 3-Second Debounced Auto-Save
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('saved');
  const isFirstMountRef = useRef<boolean>(true);
  const lastSavedMarkdownRef = useRef<string>(markdown);

  const handleManualSave = useCallback(() => {
    setSaveStatus('saving');
    localStorage.setItem('atelier_slide_markdown', markdown);
    lastSavedMarkdownRef.current = markdown;
    try {
      localStorage.removeItem('retro_slide_markdown');
    } catch (_) {}
    setTimeout(() => {
      setSaveStatus('saved');
      onToast('success', '대본이 안전하게 저장되었습니다.', '저장 완료');
    }, 150);
  }, [markdown, onToast]);

  const handleNewProject = useCallback(() => {
    setMarkdown(DEFAULT_MARKDOWN);
    changeSlideIdx(0);
    handleUpdateDocTitle('2026 동남아시아 선교 사역 보고');
    localStorage.setItem('atelier_slide_markdown', DEFAULT_MARKDOWN);
    lastSavedMarkdownRef.current = DEFAULT_MARKDOWN;
    setSaveStatus('saved');
    onToast('success', '새로운 선교 보고서 프로젝트가 생성되었습니다.', '새 프로젝트');
  }, [changeSlideIdx, handleUpdateDocTitle, onToast]);

  // Fast live parser for instant canvas & layout preview
  useEffect(() => {
    const parsed = parseMarkdownToSlides(markdown);
    setSlides(parsed);
    changeSlideIdx(prev => prev >= parsed.length ? Math.max(0, parsed.length - 1) : prev);
  }, [markdown, changeSlideIdx]);

  // Debounced AutoSave: saves to localStorage after 3 seconds of user inactivity
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }

    if (markdown === lastSavedMarkdownRef.current) {
      return;
    }

    // Indicate that modifications are pending save
    setSaveStatus('saving');

    const autoSaveTimer = setTimeout(() => {
      localStorage.setItem('atelier_slide_markdown', markdown);
      lastSavedMarkdownRef.current = markdown;
      try {
        localStorage.removeItem('retro_slide_markdown');
      } catch (_) {}
      setSaveStatus('saved');
    }, 3000);

    return () => clearTimeout(autoSaveTimer);
  }, [markdown]);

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
      if (!trimmed) {
        const fallbackSample = targetLayout ? targetLayout.defaultSample : sampleMarkdown;
        blocks[currentSlideIdx] = fallbackSample ? fallbackSample.trim() : `<!-- layout: ${layoutId} -->\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2`;
        setMarkdown(blocks.join('\n\n---\n\n'));
        const layoutLabel = targetLayout ? targetLayout.nameKo : layoutId;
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

      // 3. 기존 기타 레이아웃 주석만 변경하는 경우: 기존 텍스트/이미지를 100% 보존하고 layout 주석만 업데이트
      const layoutCommentRegex = /<!--\s*([\s\S]*?)\s*-->/;
      const match = currentBlock.match(layoutCommentRegex);
      let updatedBlock = currentBlock;

      if (match) {
        const fullComment = match[0];
        const commentBody = match[1];
        const isNotesOnly = /^(?:notes?|대본|스크립트|메모)\s*:/i.test(commentBody.trim());

        if (!isNotesOnly) {
          if (/layout\s*:\s*[^,>]+/i.test(commentBody)) {
            const updatedBody = commentBody.replace(/layout\s*:\s*[^,>]+/i, `layout: ${layoutId}`);
            updatedBlock = currentBlock.replace(fullComment, `<!-- ${updatedBody.trim()} -->`);
          } else if (/type\s*:\s*[^,>]+/i.test(commentBody)) {
            const updatedBody = commentBody.replace(/type\s*:\s*[^,>]+/i, `layout: ${layoutId}`);
            updatedBlock = currentBlock.replace(fullComment, `<!-- ${updatedBody.trim()} -->`);
          } else {
            const updatedBody = `layout: ${layoutId}, ${commentBody.trim()}`;
            updatedBlock = currentBlock.replace(fullComment, `<!-- ${updatedBody} -->`);
          }
        } else {
          // 발표자 메모 주석만 있는 경우 상단에 layout 주석 추가
          updatedBlock = `<!-- layout: ${layoutId} -->\n` + currentBlock.trimStart();
        }
      } else {
        // 주석이 없는 경우 상단에 layout 주석 추가
        updatedBlock = `<!-- layout: ${layoutId} -->\n` + currentBlock.trimStart();
      }

      blocks[currentSlideIdx] = updatedBlock;
      setMarkdown(blocks.join('\n\n---\n\n'));
      onToast('success', `'${layoutId}' 레이아웃이 적용되었습니다.`, '레이아웃 변경');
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
    handleApplyLayoutToCurrent,
    handleInsertImageToCurrentSlide
  };
}
