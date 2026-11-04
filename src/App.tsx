import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, 
  Square, 
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  Minimize2,
  Eye,
  X,
  ExternalLink,
  Clock,
  Save,
  Sparkles,
  ChevronDown,
  Layers
} from 'lucide-react';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { SlideRenderer } from './components/SlideRenderer';
import { Viewer } from './components/Viewer';
import { ToastContainer, ToastMessage } from './components/Toast';
import { PresenterPrompterModal } from './components/PresenterPrompterModal';
import { SlideMasterModal } from './components/SlideMasterModal';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_MARKDOWN } from './defaultMarkdown';
import { parseMarkdownToSlides } from './parser';
import { SLIDE_THEMES, generateSingleHtmlCode } from './exporter';
import { SlideData, ExporterConfig, ThemeId, SlideMasterConfig, DEFAULT_MASTER_CONFIG, SlideTransitionType, AnimationSpeed } from './types';
import { getSlideCategory } from './utils/slideUtils';
import { 
  TRANSITION_PRESETS, 
  SPEED_PRESETS, 
  createSlideVariants, 
  getSlideTransitionConfig 
} from './utils/transitionVariants';

export default function App() {
  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = (type: 'success' | 'error' | 'info', message: string, title?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, type, message, title }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3200);
  };
  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Sidebar visibility
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

  // Markdown state
  const [markdown, setMarkdown] = useState<string>(() => {
    const saved = localStorage.getItem('atelier_slide_markdown') || localStorage.getItem('retro_slide_markdown');
    return saved !== null ? saved : DEFAULT_MARKDOWN;
  });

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

  // Dedicated order state for TOC (Agenda) slide items
  const [tocCustomOrder, setTocCustomOrder] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('atelier_slide_toc_order');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persist TOC custom order state
  useEffect(() => {
    if (tocCustomOrder && tocCustomOrder.length > 0) {
      localStorage.setItem('atelier_slide_toc_order', JSON.stringify(tocCustomOrder));
    }
  }, [tocCustomOrder]);

  // Auto-sync Table of Contents state (Persisted)
  const [autoSyncToc, setAutoSyncToc] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('atelier_auto_sync_toc');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const handleToggleAutoSyncToc = useCallback((val: boolean) => {
    setAutoSyncToc(val);
    try {
      localStorage.setItem('atelier_auto_sync_toc', String(val));
    } catch (_) {}
    addToast('info', val ? '목차 자동 갱신이 활성화되었습니다.' : '목차 자동 갱신이 비활성화되었습니다.', '자동 목차 갱신');
  }, [addToast]);

  const [activeTab, setActiveTab] = useState<string>('editor');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<string>('');

  // Export & Theme config (Persisted)
  const [exportConfig, setExportConfig] = useState<ExporterConfig>(() => {
    try {
      const saved = localStorage.getItem('atelier_slide_export_config');
      if (saved) {
        return {
          themeId: 'sacred-ivory',
          transition: 'slide',
          animationSpeed: 'normal',
          transitionMode: 'popLayout',
          includeNavigation: true,
          slideIndicator: true,
          presenterNotes: false,
          ...JSON.parse(saved)
        };
      }
    } catch (_) {}
    return {
      themeId: 'sacred-ivory',
      transition: 'slide',
      animationSpeed: 'normal',
      transitionMode: 'popLayout',
      includeNavigation: true,
      slideIndicator: true,
      presenterNotes: false
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('atelier_slide_export_config', JSON.stringify(exportConfig));
    } catch (_) {}
  }, [exportConfig]);

  // Transition dropdown menu state
  const [showTransitionMenu, setShowTransitionMenu] = useState<boolean>(false);
  const transitionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (transitionMenuRef.current && !transitionMenuRef.current.contains(e.target as Node)) {
        setShowTransitionMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Slide Master Configuration (Persisted)
  const [masterConfig, setMasterConfig] = useState<SlideMasterConfig>(() => {
    try {
      const saved = localStorage.getItem('atelier_slide_master_config');
      if (saved) {
        return { ...DEFAULT_MASTER_CONFIG, ...JSON.parse(saved) };
      }
    } catch (_) {}
    return DEFAULT_MASTER_CONFIG;
  });

  useEffect(() => {
    try {
      localStorage.setItem('atelier_slide_master_config', JSON.stringify(masterConfig));
    } catch (_) {}
  }, [masterConfig]);

  const [showMasterModal, setShowMasterModal] = useState<boolean>(false);

  const [copied, setCopied] = useState<boolean>(false);
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(false);

  // Layout applicator
  const handleApplyLayoutToCurrent = (layoutId: string, sampleMarkdown?: string) => {
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      if (sampleMarkdown) {
        blocks[currentSlideIdx] = sampleMarkdown.trim();
      } else {
        let currentBlock = blocks[currentSlideIdx];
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
        blocks[currentSlideIdx] = currentBlock;
      }
      setMarkdown(blocks.join('\n\n---\n\n'));
      addToast('success', `'${layoutId}' 레이아웃이 적용되었습니다.`, '레이아웃 변경');
    }
  };

  // Instant save
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('saved');

  const handleManualSave = () => {
    setSaveStatus('saving');
    localStorage.setItem('atelier_slide_markdown', markdown);
    setTimeout(() => {
      setSaveStatus('saved');
      addToast('success', '대본이 안전하게 저장되었습니다.', '저장 완료');
    }, 150);
  };

  const handleDownloadRawMarkdown = () => {
    try {
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'retro_presentation.md');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to download markdown:', err);
    }
  };

  // Autoplay
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const autoPlayIntervalSec = 4;
  const playTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Slide scaling
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [scaleFactor, setScaleFactor] = useState<number>(0.5);

  // Drag and drop
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const moveSlide = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= slides.length) return;
    const updatedSlides = [...slides];
    const [movedItem] = updatedSlides.splice(fromIdx, 1);
    updatedSlides.splice(toIdx, 0, movedItem);
    const newMarkdown = updatedSlides.map(s => s.rawText.trim()).join('\n\n---\n\n');
    setMarkdown(newMarkdown);
    changeSlideIdx(toIdx);
  };

  const handleDragStart = (_: React.DragEvent, idx: number) => {
    setDraggedIdx(idx);
  };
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
    const updatedSlides = [...slides];
    const [draggedItem] = updatedSlides.splice(draggedIdx, 1);
    updatedSlides.splice(targetIdx, 0, draggedItem);
    const newMarkdown = updatedSlides.map(s => s.rawText.trim()).join('\n\n---\n\n');
    setMarkdown(newMarkdown);
    changeSlideIdx(targetIdx);
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  // Ultra-fast markdown parse and autosave
  useEffect(() => {
    const parsed = parseMarkdownToSlides(markdown);
    setSlides(parsed);
    changeSlideIdx(prev => prev >= parsed.length ? Math.max(0, parsed.length - 1) : prev);

    // Save to local storage asynchronously
    const timer = setTimeout(() => {
      localStorage.setItem('retro_slide_markdown', markdown);
      setSaveStatus('saved');
    }, 150);

    return () => clearTimeout(timer);
  }, [markdown, changeSlideIdx]);

  // Autoplay cycle
  useEffect(() => {
    if (isPlaying) {
      playTimerRef.current = setInterval(() => {
        changeSlideIdx(prev => {
          if (prev < slides.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, autoPlayIntervalSec * 1000);
    } else {
      if (playTimerRef.current) clearInterval(playTimerRef.current);
    }

    return () => {
      if (playTimerRef.current) clearInterval(playTimerRef.current);
    };
  }, [isPlaying, slides.length, autoPlayIntervalSec, changeSlideIdx]);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showFullscreenHud, setShowFullscreenHud] = useState<boolean>(false);
  const hudTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Stopwatch timer
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning || isPlaying) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, isPlaying]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleResetTimer = () => {
    setTimerSeconds(0);
    setIsTimerRunning(false);
  };

  // Prompter modal
  const [showPrompterModal, setShowPrompterModal] = useState<boolean>(false);

  const handleChangeTheme = (themeId: ThemeId) => {
    setExportConfig(prev => ({ ...prev, themeId }));
    addToast('success', `테마가 '${themeId}'(으)로 변경되었습니다.`, 'THEME SWITCH');
  };

  // 16:9 responsive scaler
  const resizeSlides = () => {
    const isFs = !!document.fullscreenElement;
    let containerWidth: number;
    let containerHeight: number;

    if (isFs) {
      containerWidth = window.innerWidth;
      containerHeight = window.innerHeight;
    } else {
      if (!previewContainerRef.current) return;
      containerWidth = previewContainerRef.current.clientWidth - 40;
      containerHeight = previewContainerRef.current.clientHeight - 80;
    }
    
    const designWidth = 1920;
    const designHeight = 1080;
    const scaleX = containerWidth / designWidth;
    const scaleY = containerHeight / designHeight;
    const bestScale = Math.min(scaleX, scaleY);
    setScaleFactor(bestScale > 0 ? bestScale : 0.5);
  };

  const handleStageMouseMove = () => {
    if (!document.fullscreenElement) return;
    setShowFullscreenHud(true);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => {
      setShowFullscreenHud(false);
    }, 2800);
  };

  const toggleFullscreen = () => {
    const stage = document.getElementById('slide-stage-preview');
    if (stage) {
      if (!document.fullscreenElement) {
        stage.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen();
      }
    }
  };

  // Helper: Align generated TOC items to the user's custom order state
  const alignTocItemsWithCustomOrder = (newItems: string[], customOrder: string[]): string[] => {
    if (!customOrder || customOrder.length === 0) return newItems;

    const getItemKey = (item: string) => {
      const matchHref = item.match(/\((#[^)]+)\)/);
      if (matchHref) return matchHref[1].toLowerCase();
      const matchTitle = item.match(/\[([^\]]+)\]/);
      if (matchTitle) return matchTitle[1].trim().toLowerCase();
      return item.replace(/^[-*]\s*/, '').trim().toLowerCase();
    };

    const customKeys = customOrder.map(getItemKey);

    return [...newItems].sort((a, b) => {
      const keyA = getItemKey(a);
      const keyB = getItemKey(b);
      const idxA = customKeys.indexOf(keyA);
      const idxB = customKeys.indexOf(keyB);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
  };

  // Helper: Check if a slide is an agenda/TOC slide
  const isTocSlide = useCallback((s: SlideData) => 
    s.type === 'agenda' || 
    s.type === 'toc' || 
    s.layoutPreset === 'agenda' || 
    s.layoutPreset === 'toc' || 
    s.category?.toUpperCase() === 'AGENDA' ||
    /^(목차|AGENDA|INDEX|TABLE OF CONTENTS)/i.test(s.title?.trim() || ''), []);

  const isBlockToc = useCallback((blk: string) => 
    /layout:\s*(?:agenda|toc|index)/i.test(blk) ||
    /category:\s*(?:agenda|toc)/i.test(blk) ||
    /^#+\s*(?:목차|AGENDA|INDEX|TABLE OF CONTENTS)/im.test(blk), []);

  // Shared Helper: Format TOC items list from slides
  const buildTocItemsFromSlides = useCallback((
    allSlides: SlideData[],
    hasExistingTocAt1: boolean,
    customOrder: string[]
  ): string[] => {
    let targetSlides = allSlides.filter((s, idx) => {
      if (isTocSlide(s)) return false;
      if (idx === 0 && allSlides.length > 1) return false;
      return true;
    });

    if (targetSlides.length === 0) {
      targetSlides = allSlides.filter(s => !isTocSlide(s));
    }
    if (targetSlides.length === 0 && allSlides.length > 0) {
      targetSlides = [allSlides[0]];
    }

    let items = targetSlides.map((s, idx) => {
      let rawTitle = s.title?.trim() || `슬라이드 #${idx + 1}`;
      rawTitle = rawTitle.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s])\s*/, '').trim() || rawTitle;
      
      let rawSub = s.subtitle?.trim();
      if (rawSub) {
        rawSub = rawSub.replace(/^(\d+[\.\)]|\b[0-9]{2}\b[\.\:\s])\s*/, '').trim();
      }

      const originalIdx = allSlides.indexOf(s);
      const targetSlideNumber = hasExistingTocAt1 
        ? originalIdx + 1 
        : (originalIdx >= 1 ? originalIdx + 2 : originalIdx + 1);

      if (rawSub) {
        return `- [${rawTitle}](#slide-${targetSlideNumber}) : ${rawSub}`;
      }
      return `- [${rawTitle}](#slide-${targetSlideNumber})`;
    });

    if (customOrder && customOrder.length > 0) {
      items = alignTocItemsWithCustomOrder(items, customOrder);
    }
    return items;
  }, [alignTocItemsWithCustomOrder, isTocSlide]);

  // Table of Contents (목차) Generator
  const handleGenerateTocSlide = useCallback((forceResetOrder: boolean = false) => {
    if (slides.length === 0) {
      addToast('error', '파싱할 슬라이드가 없습니다.');
      return;
    }

    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim()).filter(b => b.length > 0);
    const hasExistingTocAt1 = blocks.length > 1 && isBlockToc(blocks[1]);

    const activeOrder = forceResetOrder ? [] : tocCustomOrder;
    const tocItems = buildTocItemsFromSlides(slides, hasExistingTocAt1, activeOrder);
    setTocCustomOrder(tocItems);

    const tocBlock = [
      '<!-- layout: agenda, category: AGENDA -->',
      '# 목차 (Agenda)',
      '## 전체 프레젠테이션 핵심 목차 및 진행 순서',
      '',
      ...tocItems,
      '',
      '<!-- note: 모든 슬라이드 제목을 기반으로 자동 생성된 아젠다(목차) 슬라이드입니다. 각 항목을 클릭하면 해당 슬라이드로 즉시 이동하며, 항목을 드래그 앤 드롭하여 순서를 자유롭게 변경할 수 있습니다. -->'
    ].join('\n');

    if (blocks.length <= 1) {
      const newMarkdown = `${blocks[0] || ''}\n\n---\n\n${tocBlock}\n`;
      setMarkdown(newMarkdown);
      setTimeout(() => changeSlideIdx(1), 50);
      addToast('success', `슬라이드 제목을 기반으로 하이퍼링크 목차 슬라이드가 1번 슬라이드 뒤에 생성되었습니다. (총 ${tocItems.length}개 항목)`, '목차 슬라이드 생성');
      return;
    }

    let updatedMsg = '';
    if (isBlockToc(blocks[1])) {
      blocks[1] = tocBlock;
      updatedMsg = `기존 목차 슬라이드가 최신 슬라이드 정보로 갱신되었습니다. (총 ${tocItems.length}개 항목)`;
    } else {
      blocks.splice(1, 0, tocBlock);
      updatedMsg = `모든 슬라이드 제목을 파싱하여 1번 슬라이드 뒤에 목차가 자동 삽입되었습니다. (총 ${tocItems.length}개 항목)`;
    }

    const newMarkdown = blocks.join('\n\n---\n\n');
    setMarkdown(newMarkdown);
    setTimeout(() => changeSlideIdx(1), 50);
    addToast('success', updatedMsg, '목차 슬라이드 생성');
  }, [slides, markdown, changeSlideIdx, tocCustomOrder, isBlockToc, buildTocItemsFromSlides]);

  // Automatic Table of Contents (Agenda) Synchronization
  useEffect(() => {
    if (!autoSyncToc || slides.length === 0) return;

    const timer = setTimeout(() => {
      const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim()).filter(b => b.length > 0);
      const tocBlockIdx = blocks.findIndex(isBlockToc);

      // Only auto-sync if an agenda/TOC slide already exists in the presentation
      if (tocBlockIdx === -1) return;

      const freshTocItems = buildTocItemsFromSlides(slides, true, tocCustomOrder);
      const currentBlock = blocks[tocBlockIdx];
      const currentLines = currentBlock.split('\n');
      const currentListLines = currentLines.filter(line => /^\s*[-*]\s+\[/.test(line));

      // Fast equality check to prevent infinite re-render loops
      const hasChanged = 
        currentListLines.length !== freshTocItems.length ||
        currentListLines.some((line, i) => line.trim() !== freshTocItems[i].trim());

      if (!hasChanged) return;

      // Extract non-list header lines and notes from existing TOC block
      const nonListHeaderLines: string[] = [];
      const footerLines: string[] = [];
      let foundListSection = false;

      for (const line of currentLines) {
        if (/^\s*[-*]\s+\[/.test(line)) {
          foundListSection = true;
        } else if (foundListSection) {
          if (line.trim().length > 0) {
            footerLines.push(line);
          }
        } else {
          nonListHeaderLines.push(line);
        }
      }

      if (nonListHeaderLines.filter(l => l.trim().length > 0).length === 0) {
        nonListHeaderLines.push(
          '<!-- layout: agenda, category: AGENDA -->',
          '# 목차 (Agenda)',
          '## 전체 프레젠테이션 핵심 목차 및 진행 순서',
          ''
        );
      }

      if (footerLines.length === 0) {
        footerLines.push(
          '',
          '<!-- note: 모든 슬라이드 제목을 기반으로 자동 생성된 아젠다(목차) 슬라이드입니다. 각 항목을 클릭하면 해당 슬라이드로 즉시 이동하며, 항목을 드래그 앤 드롭하여 순서를 자유롭게 변경할 수 있습니다. -->'
        );
      }

      const updatedTocBlock = [
        ...nonListHeaderLines,
        ...freshTocItems,
        ...footerLines
      ].join('\n');

      if (updatedTocBlock.trim() === blocks[tocBlockIdx].trim()) return;

      blocks[tocBlockIdx] = updatedTocBlock;
      setMarkdown(blocks.join('\n\n---\n\n'));
    }, 450);

    return () => clearTimeout(timer);
  }, [markdown, slides, autoSyncToc, tocCustomOrder, isBlockToc, buildTocItemsFromSlides]);

  // 목차 슬라이드 내 항목 순서 변경 (드래그 앤 드롭 및 상/하 이동 반영)
  const handleReorderTocItems = useCallback((newItems: string[]) => {
    // 1. 목차 슬라이드 전용 독립 순서 상태 업데이트
    setTocCustomOrder(newItems);

    // 2. 마크다운 내 해당 목차 슬라이드 블록의 리스트 항목 갱신
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim()).filter(b => b.length > 0);
    
    const isBlockToc = (blk: string) => 
      /layout:\s*(?:agenda|toc|index)/i.test(blk) ||
      /category:\s*(?:agenda|toc)/i.test(blk) ||
      /^#+\s*(?:목차|AGENDA|INDEX|TABLE OF CONTENTS)/im.test(blk);

    let tocBlockIdx = currentSlideIdx;
    if (!blocks[tocBlockIdx] || !isBlockToc(blocks[tocBlockIdx])) {
      tocBlockIdx = blocks.findIndex(isBlockToc);
    }

    if (tocBlockIdx === -1) {
      return;
    }

    const targetBlock = blocks[tocBlockIdx];
    const blockLines = targetBlock.split(/\r?\n/);
    const newBlockLines: string[] = [];
    let itemsReplaced = false;

    for (let i = 0; i < blockLines.length; i++) {
      const line = blockLines[i];
      const isItemLine = /^[-*]\s+/.test(line.trim());
      if (isItemLine) {
        if (!itemsReplaced) {
          for (const itm of newItems) {
            const clean = itm.trim().startsWith('- ') || itm.trim().startsWith('* ') 
              ? itm.trim() 
              : `- ${itm.trim()}`;
            newBlockLines.push(clean);
          }
          itemsReplaced = true;
        }
        continue;
      } else {
        newBlockLines.push(line);
      }
    }

    if (!itemsReplaced) {
      newBlockLines.push('');
      for (const itm of newItems) {
        const clean = itm.trim().startsWith('- ') || itm.trim().startsWith('* ') 
          ? itm.trim() 
          : `- ${itm.trim()}`;
        newBlockLines.push(clean);
      }
    }

    blocks[tocBlockIdx] = newBlockLines.join('\n');
    setMarkdown(blocks.join('\n\n---\n\n'));
    addToast('info', '목차 슬라이드 내 항목 순서가 업데이트되었습니다.', '목차 순서 변경');
  }, [markdown, currentSlideIdx]);

  // 목차 항목을 슬라이드 기본 순서로 초기화
  const handleResetTocOrder = useCallback(() => {
    setTocCustomOrder([]);
    localStorage.removeItem('atelier_slide_toc_order');
    handleGenerateTocSlide(true);
    addToast('info', '목차가 원래 슬라이드 번호 순서로 초기화되었습니다.', '목차 순서 초기화');
  }, [handleGenerateTocSlide]);

  // 목차 슬라이드 내 선택된 항목 제거
  const handleDeleteTocItems = useCallback((selectedIndices: number[]) => {
    if (!selectedIndices || selectedIndices.length === 0) return;

    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim()).filter(b => b.length > 0);
    
    const isBlockToc = (blk: string) => 
      /layout:\s*(?:agenda|toc|index)/i.test(blk) ||
      /category:\s*(?:agenda|toc)/i.test(blk) ||
      /^#+\s*(?:목차|AGENDA|INDEX|TABLE OF CONTENTS)/im.test(blk);

    let tocBlockIdx = currentSlideIdx;
    if (!blocks[tocBlockIdx] || !isBlockToc(blocks[tocBlockIdx])) {
      tocBlockIdx = blocks.findIndex(isBlockToc);
    }

    if (tocBlockIdx === -1) {
      return;
    }

    const targetBlock = blocks[tocBlockIdx];
    const blockLines = targetBlock.split(/\r?\n/);
    const existingItems: string[] = [];

    for (const line of blockLines) {
      if (/^[-*]\s+/.test(line.trim())) {
        existingItems.push(line.trim());
      }
    }

    const remainingItems = existingItems.filter((_, idx) => !selectedIndices.includes(idx));

    // 목차 순서 상태 업데이트
    setTocCustomOrder(remainingItems);

    const newBlockLines: string[] = [];
    let itemsReplaced = false;

    for (let i = 0; i < blockLines.length; i++) {
      const line = blockLines[i];
      const isItemLine = /^[-*]\s+/.test(line.trim());
      if (isItemLine) {
        if (!itemsReplaced) {
          for (const itm of remainingItems) {
            newBlockLines.push(itm);
          }
          itemsReplaced = true;
        }
        continue;
      } else {
        newBlockLines.push(line);
      }
    }

    blocks[tocBlockIdx] = newBlockLines.join('\n');
    setMarkdown(blocks.join('\n\n---\n\n'));
    addToast('info', `선택된 ${selectedIndices.length}개 목차 항목이 제거되었습니다.`, '목차 항목 제거');
  }, [markdown, currentSlideIdx]);

  // 목차 슬라이드 내 선택된 항목들만으로 별도 슬라이드 생성
  const handleCreateSlideFromTocItems = useCallback((selectedItems: string[]) => {
    if (!selectedItems || selectedItems.length === 0) {
      addToast('error', '선택된 항목이 없습니다.');
      return;
    }

    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim()).filter(b => b.length > 0);

    const formattedItems = selectedItems.map(item => {
      const clean = item.trim();
      return clean.startsWith('- ') || clean.startsWith('* ') ? clean : `- ${clean}`;
    });

    const newSlideBlock = [
      '<!-- layout: agenda, category: KEY TOPICS -->',
      '# 주요 발췌 목차 (Key Topics)',
      '## 선택된 핵심 주제 및 세부 내용 요약',
      '',
      ...formattedItems,
      '',
      '<!-- note: 목차 슬라이드에서 선택된 핵심 주제들로 생성된 세부 발췌 슬라이드입니다. 각 항목을 클릭하여 해당 슬라이드로 즉시 이동할 수 있습니다. -->'
    ].join('\n');

    // 현재 슬라이드 바로 뒤에 새 슬라이드 삽입
    const insertIdx = Math.min(blocks.length, currentSlideIdx + 1);
    blocks.splice(insertIdx, 0, newSlideBlock);

    const updatedMarkdown = blocks.join('\n\n---\n\n');
    setMarkdown(updatedMarkdown);
    setTimeout(() => changeSlideIdx(insertIdx), 50);
    addToast('success', `선택된 ${selectedItems.length}개 항목으로 새 목차 슬라이드가 생성되었습니다. (${insertIdx + 1}번 슬라이드)`, '별도 슬라이드 생성');
  }, [markdown, currentSlideIdx, changeSlideIdx]);

  // 목차 슬라이드 내 현재 진행 위치(active) 지정 및 해제
  const handleSetActiveSection = useCallback((itemNumber: number) => {
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim()).filter(b => b.length > 0);
    
    const isBlockToc = (blk: string) => 
      /layout:\s*(?:agenda|toc|index)/i.test(blk) ||
      /category:\s*(?:agenda|toc)/i.test(blk) ||
      /^#+\s*(?:목차|AGENDA|INDEX|TABLE OF CONTENTS)/im.test(blk);

    let tocBlockIdx = currentSlideIdx;
    if (!blocks[tocBlockIdx] || !isBlockToc(blocks[tocBlockIdx])) {
      tocBlockIdx = blocks.findIndex(isBlockToc);
    }

    if (tocBlockIdx === -1) return;

    let block = blocks[tocBlockIdx];
    
    // Update or insert comment <!-- layout: agenda, ... -->
    if (/<!--[\s\S]*?-->/.test(block)) {
      block = block.replace(/<!--([\s\S]*?)-->/, (_, inner) => {
        let updatedInner = inner;
        if (/active:\s*\d+/i.test(updatedInner)) {
          if (itemNumber > 0) {
            updatedInner = updatedInner.replace(/active:\s*\d+/i, `active: ${itemNumber}`);
          } else {
            updatedInner = updatedInner.replace(/,?\s*active:\s*\d+/i, '');
          }
        } else if (itemNumber > 0) {
          updatedInner = `${updatedInner.trim()}, active: ${itemNumber}`;
        }
        return `<!-- ${updatedInner.trim()} -->`;
      });
    } else if (itemNumber > 0) {
      block = `<!-- layout: agenda, active: ${itemNumber} -->\n` + block;
    }

    blocks[tocBlockIdx] = block;
    setMarkdown(blocks.join('\n\n---\n\n'));
    
    if (itemNumber > 0) {
      addToast('info', `목차 ${itemNumber}번 항목이 현재 진행 위치(NOW)로 지정되었습니다.`, '진행 위치 설정');
    } else {
      addToast('info', '현재 진행 위치 지정이 해제되었습니다.', '진행 위치 해제');
    }
  }, [markdown, currentSlideIdx]);

  // Mount keyboard shortcuts
  useEffect(() => {
    resizeSlides();
    const handleResize = () => resizeSlides();
    window.addEventListener('resize', handleResize);

    const handleFullscreenChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      if (!isFs) setShowFullscreenHud(false);
      setTimeout(resizeSlides, 60);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow shortcuts inside editor only if modifier is pressed
      const isInput = e.target instanceof HTMLTextAreaElement || 
                      e.target instanceof HTMLInputElement || 
                      (e.target as HTMLElement)?.isContentEditable;

      // Ctrl + S: Manual save
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        handleManualSave();
        return;
      }

      // Ctrl + Enter: Fullscreen presentation
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      // Ctrl + B: Toggle sidebar
      if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        setIsSidebarOpen(prev => !prev);
        return;
      }

      // Ctrl + P: Native Vector Print
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        window.print();
        return;
      }

      if (isInput) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        changeSlideIdx(prev => Math.max(0, prev - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying(prev => !prev);
      } else if (e.key === 'Home') {
        e.preventDefault();
        changeSlideIdx(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        changeSlideIdx(slides.length - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setShowPrompterModal(prev => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setShowMasterModal(prev => !prev);
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        handleGenerateTocSlide();
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        setActiveTab('exporter');
        setShowHtmlPreview(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    };
  }, [slides.length, changeSlideIdx]);

  // Mouse wheel navigation
  const lastWheelTimeRef = useRef<number>(0);
  useEffect(() => {
    const container = previewContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (Math.abs(e.deltaY) < 15) return;

      const now = Date.now();
      if (now - lastWheelTimeRef.current < 350) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      lastWheelTimeRef.current = now;

      if (e.deltaY > 0) {
        changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1));
      } else if (e.deltaY < 0) {
        changeSlideIdx(prev => Math.max(0, prev - 1));
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [slides.length, changeSlideIdx]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textImportRef = useRef<HTMLInputElement>(null);

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text) {
        setMarkdown(text);
        addToast('success', `'${file.name}' 파일을 불러왔습니다.`, '대본 로드');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleAddSlide = () => {
    const newSlidePattern = `\n\n---\n# 새로운 슬라이드 제목\n## 부제목을 입력하세요\n- 첫 번째 핵심 요점\n- 두 번째 핵심 요점\n- 세 번째 핵심 요점\n`;
    setMarkdown(prev => prev + newSlidePattern);
    setTimeout(() => {
      changeSlideIdx(slides.length);
    }, 40);
  };

  const handleDuplicateSlide = () => {
    if (!slides[currentSlideIdx]) return;
    const target = slides[currentSlideIdx];
    const slideTexts = slides.map(s => s.rawText.trim());
    slideTexts.splice(currentSlideIdx + 1, 0, target.rawText.trim());
    setMarkdown(slideTexts.join('\n\n---\n\n'));
    changeSlideIdx(currentSlideIdx + 1);
    addToast('success', `슬라이드 #${currentSlideIdx + 1}이(가) 복제되었습니다.`, '복제 완료');
  };

  const handleDeleteSlide = (idx = currentSlideIdx) => {
    if (slides.length <= 1) {
      addToast('info', '최소 1개의 슬라이드가 유지되어야 합니다.', '삭제 불가');
      return;
    }
    const updated = slides.filter((_, i) => i !== idx);
    setMarkdown(updated.map(s => s.rawText.trim()).join('\n\n---\n\n'));
    if (currentSlideIdx >= updated.length) {
      changeSlideIdx(updated.length - 1);
    }
    addToast('info', `슬라이드가 삭제되었습니다.`, '삭제 완료');
  };

  const currentTheme = SLIDE_THEMES[exportConfig.themeId] || SLIDE_THEMES['sacred-ivory'];
  const activeSlide = slides[currentSlideIdx];

  // Standalone HTML compilation
  const effectiveExportConfig = { ...exportConfig, masterConfig };
  const generatedHtml = generateSingleHtmlCode(slides, effectiveExportConfig, "Editorial Slide Deck");

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedHtml);
      setCopied(true);
      addToast('success', '단일 배포용 HTML 코드가 클립보드에 복사되었습니다.', '코드 복사');
      setTimeout(() => setCopied(false), 2400);
    } catch (_) {
      addToast('error', '클립보드 복사 중 오류가 발생했습니다.');
    }
  };

  const handleDownloadFile = () => {
    try {
      const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'index.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      addToast('success', 'index.html 다운로드가 시작되었습니다.', '배포 파일 생성');
    } catch (_) {
      addToast('error', '다운로드 생성 중 오류가 발생했습니다.');
    }
  };

  // High-resolution PDF export
  const handleExportToPdf = async () => {
    if (slides.length === 0) return;
    try {
      setIsExportingPdf(true);
      setPdfProgress('PDF 엔진 로딩 중...');
      await new Promise(r => setTimeout(r, 600));

      const { jsPDF } = await import('jspdf');
      const html2canvasModule = await import('html2canvas');
      const html2canvas = (html2canvasModule.default || html2canvasModule) as any;

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [297, 167.06]
      });

      for (let i = 0; i < slides.length; i++) {
        setPdfProgress(`슬라이드 캡처 렌더링 중... (${i + 1}/${slides.length})`);
        const slideEl = document.getElementById(`pdf-slide-page-${i}`);
        if (!slideEl) continue;

        const canvas = await html2canvas(slideEl, {
          scale: 1.5,
          useCORS: true,
          logging: false
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.9);
        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, 297, 167.06, undefined, 'FAST');
      }

      setPdfProgress('PDF 파일 패키징 중...');
      const cleanTitle = (slides[0]?.title || 'Editorial_Slide_Deck').replace(/[\s\/:*?"<>|]/g, '_');
      pdf.save(`${cleanTitle}.pdf`);

      setPdfProgress('✨ PDF 문서 저장이 완료되었습니다!');
      setTimeout(() => {
        setPdfProgress('');
        setIsExportingPdf(false);
      }, 1200);
    } catch (err) {
      console.error(err);
      setIsExportingPdf(false);
      setPdfProgress('');
      addToast('error', 'PDF 추출 중 오류가 발생했습니다.');
    }
  };

  // Native Vector Print (0s lossless PDF)
  const handlePrintVectorPdf = useCallback(() => {
    window.print();
  }, []);

  const isViewerMode = window.location.pathname.startsWith('/view');
  if (isViewerMode) {
    return <Viewer markdown={markdown} themeId={exportConfig.themeId} exportConfig={exportConfig} />;
  }

  return (
    <>
      <div className="app-workspace-layout flex flex-col h-screen w-full bg-[#0a0d12] text-[#f1f5f9] overflow-hidden font-sans">
        
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileImport}
          accept=".md,.txt,.markdown"
          className="hidden"
        />

        {/* 1. Main Header */}
        <Header
          slidesCount={slides.length}
          currentSlideIdx={currentSlideIdx}
          setCurrentSlideIdx={changeSlideIdx}
          onResetMarkdown={(val) => {
            setMarkdown(val);
            addToast('success', '에디토리얼 예제 대본으로 복원되었습니다.');
          }}
          saveStatus={saveStatus}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
          onAddSlide={handleAddSlide}
          onOpenFileImport={() => fileInputRef.current?.click()}
          onDownloadMarkdown={handleDownloadRawMarkdown}
          onExportPdf={handleExportToPdf}
          onPrintVectorPdf={handlePrintVectorPdf}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying(prev => !prev)}
          onToggleFullscreen={toggleFullscreen}
          onOpenExporter={() => {
            setActiveTab('exporter');
            setShowHtmlPreview(true);
          }}
          onOpenPrompter={() => setShowPrompterModal(true)}
          onOpenMasterModal={() => setShowMasterModal(true)}
          onGenerateTocSlide={handleGenerateTocSlide}
          onManualSave={handleManualSave}
          autoSyncToc={autoSyncToc}
          onToggleAutoSyncToc={handleToggleAutoSyncToc}
        />

      {/* 2. Workspace: Left Sidebar + Center Stage */}
      <main className="flex flex-1 overflow-hidden relative bg-[#07090d] select-none">
        
        {/* Left Sidebar */}
        {isSidebarOpen && (
          <aside className="w-[380px] xl:w-[420px] h-full shrink-0 border-r border-[#1c2432] bg-[#0c1017] z-20 flex flex-col overflow-hidden">
            <LeftSidebar
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              markdown={markdown}
              setMarkdown={setMarkdown}
              slides={slides}
              currentSlideIdx={currentSlideIdx}
              setCurrentSlideIdx={changeSlideIdx}
              handleAddSlide={handleAddSlide}
              saveStatus={saveStatus}
              textImportRef={textImportRef}
              handleTextImport={handleFileImport}
              moveSlide={moveSlide}
              draggedIdx={draggedIdx}
              dragOverIdx={dragOverIdx}
              handleDragStart={handleDragStart}
              handleDragOver={handleDragOver}
              handleDragEnd={handleDragEnd}
              handleDrop={handleDrop}
              setShowHtmlPreview={setShowHtmlPreview}
              handleExportToPdf={handleExportToPdf}
              isExportingPdf={isExportingPdf}
              pdfProgress={pdfProgress}
              handleCopyCode={handleCopyCode}
              copied={copied}
              handleDownloadFile={handleDownloadFile}
              onApplyLayoutToCurrent={handleApplyLayoutToCurrent}
              currentThemeId={exportConfig.themeId}
              onChangeTheme={handleChangeTheme}
              masterConfig={masterConfig}
              setMasterConfig={setMasterConfig}
              onOpenMasterModal={() => setShowMasterModal(true)}
              onGenerateTocSlide={handleGenerateTocSlide}
              exportConfig={exportConfig}
              setExportConfig={setExportConfig}
              autoSyncToc={autoSyncToc}
              onToggleAutoSyncToc={handleToggleAutoSyncToc}
            />
          </aside>
        )}

        {/* Center / Right Slide Stage */}
        <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative bg-[#05070a]">
          
          {/* Top Status Bar */}
          {/* Top Status Bar (Stage HUD) */}
          {!isFullscreen && (
            <div className="h-10 px-4 bg-[#0a0d13] border-b border-[#181f2b] flex items-center justify-between shrink-0 select-none text-xs">
              
              {/* Left: Slide Meta & Layout Indicator */}
              <div className="flex items-center gap-2 min-w-0 max-w-[38%]">
                <div className="flex items-center gap-1 font-mono text-[11px] font-medium text-stone-300 shrink-0">
                  <span className="font-semibold text-amber-300">
                    {String(currentSlideIdx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-stone-600">/</span>
                  <span className="text-stone-500">
                    {String(slides.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="h-3 w-px bg-white/10 shrink-0 mx-0.5" />

                <span className="font-medium text-stone-200 truncate tracking-tight text-xs">
                  {activeSlide?.title || 'Slide'}
                </span>

                {getSlideCategory(activeSlide || slides[0]) && (
                  <span className="hidden lg:inline px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10 text-[10px] text-stone-400 font-mono tracking-wider shrink-0 uppercase">
                    {getSlideCategory(activeSlide || slides[0])}
                  </span>
                )}
              </div>

              {/* Center: Slide Stepper & Playback Capsule (Single Source of Truth) */}
              <div className="flex items-center bg-[#11151e] border border-[#202736] rounded-lg p-0.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => {
                    changeSlideIdx(prev => Math.max(0, prev - 1));
                  }}
                  disabled={currentSlideIdx === 0}
                  className="w-7 h-7 flex items-center justify-center rounded text-stone-400 hover:text-white hover:bg-[#1a2130] disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                  title="이전 슬라이드 (← / PgUp)"
                  aria-label="이전 슬라이드"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="px-2 text-[11px] font-mono font-medium text-stone-300 tabular-nums select-none">
                  <span className="font-semibold text-white">{currentSlideIdx + 1}</span>
                  <span className="text-stone-600 mx-1">/</span>
                  <span className="text-stone-400">{slides.length}</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1));
                  }}
                  disabled={currentSlideIdx >= slides.length - 1}
                  className="w-7 h-7 flex items-center justify-center rounded text-stone-400 hover:text-white hover:bg-[#1a2130] disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                  title="다음 슬라이드 (→ / PgDn)"
                  aria-label="다음 슬라이드"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="h-3.5 w-px bg-[#262f40] mx-1" />

                {/* Autoplay Play/Stop */}
                <button
                  type="button"
                  onClick={() => setIsPlaying(prev => !prev)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    isPlaying 
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' 
                      : 'text-stone-300 hover:text-white hover:bg-[#1a2130]'
                  }`}
                  title={isPlaying ? "슬라이드쇼 정지 (Space)" : "자동 슬라이드쇼 재생 (Space)"}
                >
                  {isPlaying ? (
                    <Square className="w-3 h-3 text-rose-400 fill-rose-400" />
                  ) : (
                    <Play className="w-3 h-3 text-emerald-400 fill-emerald-400" />
                  )}
                  <span className="text-[10px] hidden sm:inline">{isPlaying ? '정지' : '재생'}</span>
                </button>
              </div>

              {/* Right: Framer Motion Transition Effect Selector & Aspect Tag */}
              <div className="flex items-center gap-2">
                <div className="relative" ref={transitionMenuRef}>
                  <button
                    onClick={() => setShowTransitionMenu(prev => !prev)}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#11151e] hover:bg-[#1a2130] border border-[#202736] text-[11px] text-stone-300 hover:text-white transition-colors cursor-pointer"
                    title="화면 전환 효과 설정"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300/90 shrink-0" />
                    <span className="hidden sm:inline text-stone-400">전환:</span>
                    <span className="font-semibold text-amber-300">
                      {TRANSITION_PRESETS.find(p => p.id === exportConfig.transition)?.shortLabel || '슬라이드'}
                    </span>
                    <ChevronDown className="w-3 h-3 text-stone-400 shrink-0" />
                  </button>

                  {/* Transition Dropdown Popover */}
                  {showTransitionMenu && (
                    <div className="absolute right-0 top-full mt-1.5 w-72 bg-[#0f141d] border border-[#263347] rounded-xl shadow-2xl p-2.5 z-50 text-xs font-sans">
                      <div className="flex items-center justify-between pb-2 border-b border-[#1f2838] mb-2">
                        <span className="font-bold text-white flex items-center gap-1.5 text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          화면 전환 애니메이션 설정
                        </span>
                        <span className="text-[10px] text-amber-400 font-mono">AnimatePresence</span>
                      </div>

                      {/* Transition Effect Options */}
                      <div className="space-y-1 mb-2.5">
                        <span className="text-[10px] text-slate-400 block px-1">전환 효과 (Style)</span>
                        {TRANSITION_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            onClick={() => {
                              setExportConfig(prev => ({ ...prev, transition: preset.id }));
                              setShowTransitionMenu(false);
                              addToast('info', `'${preset.shortLabel}' 전환 효과가 적용되었습니다.`);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                              exportConfig.transition === preset.id
                                ? 'bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30'
                                : 'text-slate-300 hover:bg-[#1a2332] hover:text-white border border-transparent'
                            }`}
                          >
                            <div>
                              <div className="text-[11px] font-medium">{preset.label}</div>
                              <div className="text-[9px] text-slate-400">{preset.description}</div>
                            </div>
                            {exportConfig.transition === preset.id && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 ml-2 shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Animation Speed Options */}
                      <div className="pt-2 border-t border-[#1f2838] mb-2">
                        <span className="text-[10px] text-slate-400 block px-1 mb-1">전환 속도</span>
                        <div className="grid grid-cols-3 gap-1">
                          {SPEED_PRESETS.filter(s => s.id !== 'none').map((spd) => (
                            <button
                              key={spd.id}
                              onClick={() => {
                                setExportConfig(prev => ({ ...prev, animationSpeed: spd.id }));
                                addToast('info', `속도: ${spd.label} (${spd.durationLabel})`);
                              }}
                              className={`py-1 px-1.5 rounded text-[10px] font-mono border text-center transition-colors cursor-pointer ${
                                (exportConfig.animationSpeed || 'normal') === spd.id
                                   ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                                   : 'bg-[#151c27] text-slate-400 hover:text-white border-[#243042]'
                              }`}
                            >
                              <div>{spd.label}</div>
                              <div className="text-[8px] opacity-60">{spd.durationLabel}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Transition Mode (PopLayout vs Wait) */}
                      <div className="pt-2 border-t border-[#1f2838] flex items-center justify-between px-1 text-[10px] text-slate-400">
                        <span>전환 모드:</span>
                        <div className="flex items-center gap-1 font-mono">
                          <button
                            onClick={() => setExportConfig(prev => ({ ...prev, transitionMode: 'popLayout' }))}
                            className={`px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                              (exportConfig.transitionMode || 'popLayout') === 'popLayout'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                                : 'bg-[#151c27] text-slate-500 hover:text-slate-300 border-[#243042]'
                            }`}
                            title="이전 슬라이드가 밀려나며 새 슬라이드가 동시에 들어옵니다 (추천)"
                          >
                            동시 (Push)
                          </button>
                          <button
                            onClick={() => setExportConfig(prev => ({ ...prev, transitionMode: 'wait' }))}
                            className={`px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                              exportConfig.transitionMode === 'wait'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                                : 'bg-[#151c27] text-slate-500 hover:text-slate-300 border-[#243042]'
                            }`}
                            title="이전 슬라이드가 사라진 후 새 슬라이드가 나타납니다"
                          >
                            순차 (Wait)
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <span className="hidden xl:inline-block px-1.5 py-0.5 rounded border border-white/5 bg-white/[0.02] text-[10px] font-mono text-stone-500">
                  16:9
                </span>
              </div>

            </div>
          )}

          {/* 16:9 Presentation Stage */}
          <div 
            ref={previewContainerRef}
            className={`flex-1 flex items-center justify-center relative select-none overflow-hidden ${
              isFullscreen ? 'bg-black p-0' : 'bg-[#05070a] p-4'
            }`} 
            id="slide-stage-preview"
            onMouseMove={handleStageMouseMove}
          >
            {/* Fullscreen Interactive HUD */}
            {isFullscreen && (
              <div 
                className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 pointer-events-auto ${
                  showFullscreenHud ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
                }`}
              >
                <div className="flex items-center gap-3 px-5 py-2.5 bg-[#0e131b]/95 backdrop-blur-md border border-amber-500/30 rounded-xl shadow-2xl text-white font-mono">
                  <div className="flex items-center gap-2 pr-3 border-r border-white/10 text-xs font-bold">
                    <span className="text-amber-400">#{currentSlideIdx + 1}</span>
                    <span className="text-white/40">/</span>
                    <span>{slides.length}</span>
                    <span className="text-white/20">|</span>
                    <span className="text-amber-300 text-[11px] flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-400" />
                      {formatTimer(timerSeconds)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        changeSlideIdx(prev => Math.max(0, prev - 1));
                      }}
                      disabled={currentSlideIdx === 0}
                      className="w-8 h-8 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setIsPlaying(prev => !prev)}
                      className={`flex items-center gap-1.5 px-3 h-8 rounded text-xs font-bold cursor-pointer ${
                        isPlaying ? 'bg-rose-600' : 'bg-emerald-600'
                      }`}
                    >
                      {isPlaying ? <Square className="w-3 h-3 fill-white" /> : <Play className="w-3 h-3 fill-white" />}
                      <span>{isPlaying ? '정지' : '재생'}</span>
                    </button>

                    <button
                      onClick={() => {
                        changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1));
                      }}
                      disabled={currentSlideIdx === slides.length - 1}
                      className="w-8 h-8 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="pl-3 border-l border-white/10 flex items-center gap-2">
                    {/* Quick Fullscreen Transition Switcher */}
                    <button
                      onClick={() => {
                        const types: SlideTransitionType[] = ['slide', 'fade', 'zoom', 'slide-vertical'];
                        const currIdx = types.indexOf(exportConfig.transition);
                        const nextType = types[(currIdx + 1) % types.length];
                        setExportConfig(prev => ({ ...prev, transition: nextType }));
                        addToast('info', `전환 효과: ${TRANSITION_PRESETS.find(p => p.id === nextType)?.shortLabel}`);
                      }}
                      className="flex items-center gap-1.5 px-2.5 h-8 rounded bg-white/10 hover:bg-white/20 text-xs font-mono text-slate-200 cursor-pointer"
                      title="클릭하여 전환 효과 변경 (슬라이드 → 크로스페이드 → 줌 → 수직)"
                    >
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>{TRANSITION_PRESETS.find(p => p.id === exportConfig.transition)?.shortLabel || '슬라이드'}</span>
                    </button>

                    <button
                      onClick={toggleFullscreen}
                      className="flex items-center gap-1.5 px-3 h-8 rounded bg-white/10 hover:bg-white/20 text-xs font-bold text-amber-400 cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>복귀</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Slide Viewport with Optimized Framer Motion AnimatePresence */}
            {activeSlide ? (
              <div 
                className="absolute shadow-[0_25px_80px_rgba(0,0,0,0.95)] rounded-lg pointer-events-auto select-text overflow-hidden transition-all duration-300 ring-1 ring-white/10"
                style={{
                  width: '1920px',
                  height: '1080px',
                  transform: `translate(-50%, -50%) scale(${scaleFactor})`,
                  left: '50%',
                  top: '50%',
                  transformOrigin: 'center center'
                }}
              >
                <AnimatePresence 
                  mode={exportConfig.transitionMode || 'popLayout'} 
                  custom={slideDirection}
                  initial={false}
                >
                  <motion.div
                    key={currentSlideIdx}
                    custom={slideDirection}
                    variants={createSlideVariants(exportConfig.transition)}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={getSlideTransitionConfig(exportConfig.transition, exportConfig.animationSpeed)}
                    className="absolute inset-0 w-full h-full will-change-transform"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transformStyle: 'preserve-3d'
                    }}
                  >
                    <SlideRenderer 
                      slide={activeSlide} 
                      currentTheme={currentTheme}
                      slideIndex={currentSlideIdx}
                      totalSlides={slides.length}
                      masterConfig={masterConfig}
                      onNavigateToSlide={changeSlideIdx}
                      allSlides={slides}
                      onReorderTocItems={handleReorderTocItems}
                      onResetTocOrder={handleResetTocOrder}
                      onDeleteTocItems={handleDeleteTocItems}
                      onCreateSlideFromTocItems={handleCreateSlideFromTocItems}
                      onSetActiveSection={handleSetActiveSection}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            ) : (
              <div className="text-center text-slate-500 text-sm font-sans">
                [슬라이드가 없습니다. 새 슬라이드를 추가해 주세요.]
              </div>
            )}

          </div>

          {/* Progress bar */}
          <div className="w-full h-1 bg-[#121822] relative overflow-hidden shrink-0">
            <div 
              className="h-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all duration-200 ease-out"
              style={{ width: `${slides.length > 0 ? ((currentSlideIdx + 1) / slides.length) * 100 : 0}%` }}
            />
          </div>

          {/* Bottom Bar: Timer, Controls & Status */}
          <div className="h-8 px-4 bg-[#0e131b] border-t border-[#1c2432] flex items-center justify-between z-10 shrink-0 select-none text-[11px] font-mono text-slate-400">
            {/* Left: Stopwatch */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsTimerRunning(prev => !prev)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded cursor-pointer ${
                  isTimerRunning ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'hover:text-white'
                }`}
                title={isTimerRunning ? "발표 타이머 일시정지" : "발표 타이머 시작"}
              >
                <Clock className="w-3 h-3 text-amber-400" />
                <span>{formatTimer(timerSeconds)}</span>
              </button>
              {timerSeconds > 0 && (
                <button
                  onClick={handleResetTimer}
                  className="text-[10px] text-slate-500 hover:text-rose-400 cursor-pointer"
                >
                  리셋
                </button>
              )}
            </div>

            {/* Center: Slide indicator */}
            <div className="flex items-center gap-1 font-bold text-amber-400">
              <span>SLIDE #{currentSlideIdx + 1} OF {slides.length}</span>
            </div>

            {/* Right: Keyboard navigation prompt */}
            <div className="hidden sm:flex items-center gap-2 text-[10px] text-slate-500">
              <span>[←/→] 넘김</span>
              <span>[CTRL+ENTER] 전체화면</span>
              <span>[CTRL+S] 저장</span>
            </div>
          </div>

        </div>

      </main>

      {/* Standalone Live Simulator Modal */}
      <AnimatePresence>
        {showHtmlPreview && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 md:p-8"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="w-full max-w-5xl bg-[#0f141d] rounded-xl border border-[#263246] shadow-2xl flex flex-col overflow-hidden max-h-[92vh] font-mono"
            >
              {/* Simulator Header */}
              <div className="flex items-center justify-between px-5 py-3 bg-[#131a26] border-b border-[#263246] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                    <Eye className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold text-white flex items-center gap-2">
                      독립형 단일 HTML 실시간 시뮬레이터
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1 py-0.2 rounded border border-emerald-500/30 font-bold uppercase">
                        ZERO-DEPENDENCY
                      </span>
                    </h2>
                    <p className="text-[10px] text-slate-400">외부 서버 없이 브라우저 단독으로 구동되는 배포 빌드입니다.</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      try {
                        const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        window.open(url, '_blank');
                      } catch (_) {}
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1c2534] hover:bg-[#253246] border border-amber-500/30 text-amber-400 text-xs font-bold transition-all cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>새 탭에서 열기</span>
                  </button>

                  <button 
                    onClick={() => setShowHtmlPreview(false)}
                    className="p-1.5 rounded bg-[#1c2534] hover:bg-[#253246] border border-[#263246] text-slate-400 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Iframe Sandbox */}
              <div className="flex-1 min-h-[340px] bg-[#07090d] flex items-center justify-center p-4 overflow-auto">
                <div className="w-full max-w-[960px] aspect-video rounded-lg overflow-hidden shadow-2xl border border-[#263246] bg-black">
                  <iframe 
                    srcDoc={generatedHtml} 
                    className="w-full h-full border-0 select-none" 
                    sandbox="allow-scripts allow-same-origin"
                    title="Live Presentation Simulator"
                  />
                </div>
              </div>

              {/* Simulator Footer */}
              <div className="px-5 py-2.5 bg-[#131a26] border-t border-[#263246] flex items-center justify-between text-[11px] text-slate-400 shrink-0">
                <span>파일 크기: <strong className="text-amber-400 font-bold">{(new Blob([generatedHtml]).size / 1024).toFixed(1)} KB</strong> (초고속 로딩 0초 준수)</span>
                <button
                  onClick={handleDownloadFile}
                  className="px-3 py-1 rounded bg-amber-400 text-black font-bold text-xs hover:bg-amber-300 transition-all cursor-pointer"
                >
                  지금 다운로드
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PDF Offscreen Render Canvas */}
      {isExportingPdf && (
        <div 
          id="pdf-offscreen-stage" 
          style={{
            position: 'fixed',
            left: '-10000px',
            top: '-10000px',
            width: '1920px',
            height: '1080px',
            overflow: 'hidden',
            zIndex: -99999,
            pointerEvents: 'none'
          }}
        >
          {slides.map((slide, sIdx) => (
            <div 
              key={sIdx}
              id={`pdf-slide-page-${sIdx}`}
              style={{
                width: '1920px',
                height: '1080px',
                position: 'absolute',
                top: 0,
                left: 0,
                overflow: 'hidden'
              }}
            >
              <SlideRenderer 
                slide={slide} 
                currentTheme={currentTheme} 
                slideIndex={sIdx}
                totalSlides={slides.length}
                masterConfig={masterConfig}
              />
            </div>
          ))}
        </div>
      )}

      {/* Presenter Prompter Modal */}
      <PresenterPrompterModal
        isOpen={showPrompterModal}
        onClose={() => setShowPrompterModal(false)}
        slides={slides}
        currentSlideIdx={currentSlideIdx}
        onSelectSlide={changeSlideIdx}
        markdown={markdown}
        onUpdateMarkdown={setMarkdown}
        timerSeconds={timerSeconds}
        isTimerRunning={isTimerRunning}
        onToggleTimer={() => setIsTimerRunning(prev => !prev)}
        onResetTimer={handleResetTimer}
        formatTimer={formatTimer}
      />

      {/* Slide Master Configuration Modal */}
      <SlideMasterModal
        isOpen={showMasterModal}
        onClose={() => setShowMasterModal(false)}
        masterConfig={masterConfig}
        onUpdateConfig={setMasterConfig}
        currentTheme={currentTheme}
        totalSlides={slides.length}
      />

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      </div>

      {/* Vector Print Deck (Active only during native browser print via CSS @media print) */}
      <div className="vector-print-stage hidden" aria-hidden="true">
        {slides.map((slide, sIdx) => (
          <div key={sIdx} className="vector-print-slide">
            <SlideRenderer 
              slide={slide} 
              currentTheme={currentTheme} 
              slideIndex={sIdx}
              totalSlides={slides.length}
              masterConfig={masterConfig}
            />
          </div>
        ))}
      </div>
    </>
  );
}
