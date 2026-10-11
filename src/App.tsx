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
  ArrowRightLeft,
  Scan
} from 'lucide-react';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { SlideRenderer } from './components/SlideRenderer';
import { SlideActionControls } from './components/SlideActionControls';
import { Viewer } from './components/Viewer';
import { ToastContainer, ToastMessage } from './components/Toast';
import { PresenterPrompterModal } from './components/PresenterPrompterModal';
import { ExportModal } from './components/ExportModal';
import { BottomDock } from './components/BottomDock';
import { ShortcutsModal } from './components/ShortcutsModal';
import { LegalNoticeModal } from './components/LegalNoticeModal';
import { LocalVaultLock } from './components/LocalVaultLock';
import { VaultPinSetupModal } from './components/VaultPinSetupModal';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { isVaultPinSet, lockVaultSession, unlockVaultSession } from './utils/vaultCrypto';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_MARKDOWN } from './defaultMarkdown';
import { parseMarkdownToSlides } from './parser';
import { SLIDE_THEMES, generateSingleHtmlCode } from './exporter';
import { SlideData, ExporterConfig, ThemeId, CuratedFontSetId } from './types';
import { CURATED_FONT_SETS, applyCuratedTypography } from './utils/typography';
import { getSlideCategory, calculateSlide16x9Scale } from './utils/slideUtils';

const NEW_PROJECT_MARKDOWN = DEFAULT_MARKDOWN;

export default function App() {
  // Toast notifications (capped to prevent annoying stacked popups)
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = (type: 'success' | 'error' | 'info', message: string, title?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev.slice(-1), { id, type, message, title }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 2600);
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

  const [activeTab, setActiveTab] = useState<string>('visual');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<string>('');

  // Export & Theme config
  const [exportConfig, setExportConfig] = useState<ExporterConfig>({
    themeId: 'sacred-ivory',
    fontSetId: 'classic-serif',
    transition: 'none',
    animationSpeed: 'normal',
    includeNavigation: true,
    slideIndicator: true,
    presenterNotes: false
  });

  // Active Typography Font Set (Curated Pairs)
  const [activeFontSetId, setActiveFontSetId] = useState<CuratedFontSetId>(() => {
    return (localStorage.getItem('atelier_slide_font_set') as CuratedFontSetId) || 'classic-serif';
  });

  useEffect(() => {
    applyCuratedTypography(activeFontSetId);
  }, [activeFontSetId]);

  const [copied, setCopied] = useState<boolean>(false);
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  // Icon inserter into active slide markdown (silent insert without stacked toasts)
  const handleInsertIconToCurrentSlide = (iconId: string) => {
    const token = `:${iconId}: `;
    const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
    if (currentSlideIdx >= 0 && currentSlideIdx < blocks.length) {
      const currentBlock = blocks[currentSlideIdx];
      blocks[currentSlideIdx] = currentBlock.trimEnd() + `\n- ${token}새 아이콘 항목`;
      setMarkdown(blocks.join('\n\n---\n\n'));
    }
  };

  // Layout applicator (silent application without stacked toasts)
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

  // Document Title
  const [docTitle, setDocTitle] = useState<string>(() => {
    return localStorage.getItem('atelier_slide_title') || '2026 동남아시아 선교 사역 보고';
  });

  const handleUpdateDocTitle = (newTitle: string) => {
    setDocTitle(newTitle);
    localStorage.setItem('atelier_slide_title', newTitle);
  };

  const handleNewProject = () => {
    setMarkdown(DEFAULT_MARKDOWN);
    changeSlideIdx(0);
    handleUpdateDocTitle('2026 동남아시아 선교 사역 보고');
    localStorage.setItem('atelier_slide_markdown', DEFAULT_MARKDOWN);
    addToast('success', '새로운 선교 보고서 프로젝트가 생성되었습니다.', '새 프로젝트');
  };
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
  const [isEdgeToEdge, setIsEdgeToEdge] = useState<boolean>(() => {
    return localStorage.getItem('atelier_edge_to_edge') !== 'false';
  });
  const [showFullscreenHud, setShowFullscreenHud] = useState<boolean>(false);
  const hudTimerRef = useRef<NodeJS.Timeout | null>(null);

  const toggleEdgeToEdge = useCallback(() => {
    setIsEdgeToEdge(prev => {
      const next = !prev;
      localStorage.setItem('atelier_edge_to_edge', String(next));
      addToast('info', next ? '엣지 투 엣지 영사판 모드: 테두리 및 그림자가 제거되어 화면에 밀착됩니다.' : '카드 프레임 모드: 플로팅 라운드 카드와 그림자가 적용됩니다.', '화면 모드');
      return next;
    });
  }, []);

  // Ephemeral transition indicator state
  const [showTransitionIndicator, setShowTransitionIndicator] = useState<boolean>(false);
  const transitionIndicatorTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialMountRef = useRef<boolean>(true);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    if (exportConfig.transition === 'slide' || exportConfig.transition === 'fade') {
      setShowTransitionIndicator(true);
      if (transitionIndicatorTimerRef.current) clearTimeout(transitionIndicatorTimerRef.current);
      transitionIndicatorTimerRef.current = setTimeout(() => {
        setShowTransitionIndicator(false);
      }, 1300);
    }
    return () => {
      if (transitionIndicatorTimerRef.current) clearTimeout(transitionIndicatorTimerRef.current);
    };
  }, [currentSlideIdx, exportConfig.transition]);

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

  // Prompter & Shortcuts modal state
  const [showPrompterModal, setShowPrompterModal] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);

  // Legal Notice & Local Session Vault Lock & Onboarding state
  const [isLegalModalOpen, setIsLegalModalOpen] = useState<boolean>(false);
  const [isVaultSetupModalOpen, setIsVaultSetupModalOpen] = useState<boolean>(false);
  
  // 1. Startup Priority: If local PIN is configured, lock immediately on page load to shield all slide content
  const [isVaultLockedState, setIsVaultLockedState] = useState<boolean>(() => isVaultPinSet());
  const [isPinSetState, setIsPinSetState] = useState<boolean>(() => isVaultPinSet());

  // 2. Onboarding Modal: If no PIN is locking the screen and first visit, display onboarding
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    try {
      const hasSeen = localStorage.getItem('atelier_has_seen_onboarding');
      return !hasSeen && !isVaultPinSet();
    } catch {
      return false;
    }
  });

  const handleUnlockVault = useCallback(() => {
    unlockVaultSession();
    setIsVaultLockedState(false);
    addToast('success', '스튜디오 세션 잠금이 해제되었습니다.', '보안 해제');
    
    // If first-time user hasn't seen onboarding yet, reveal it after unlocking
    try {
      const hasSeen = localStorage.getItem('atelier_has_seen_onboarding');
      if (!hasSeen) {
        setIsOnboardingOpen(true);
      }
    } catch (_) {}
  }, []);

  const handleLockSession = useCallback(() => {
    if (!isVaultPinSet()) {
      setIsVaultSetupModalOpen(true);
      return;
    }
    lockVaultSession();
    setIsVaultLockedState(true);
  }, []);

  const handlePinConfigured = useCallback(() => {
    setIsPinSetState(isVaultPinSet());
  }, []);

  const handleChangeFontSet = (fontSetId: CuratedFontSetId) => {
    setActiveFontSetId(fontSetId);
    setExportConfig(prev => ({ ...prev, fontSetId }));
    applyCuratedTypography(fontSetId);
    localStorage.setItem('atelier_slide_font_set', fontSetId);
  };

  const handleChangeTheme = (themeId: ThemeId) => {
    setExportConfig(prev => ({ ...prev, themeId }));
    try {
      localStorage.setItem('atelier_slide_theme_id', themeId);
    } catch (_) {}
  };

  // 16:9 dynamic responsive scaler with strict viewport fit
  const resizeSlides = useCallback(() => {
    const isFs = !!document.fullscreenElement || isFullscreen;
    let containerWidth: number;
    let containerHeight: number;

    if (isFs) {
      containerWidth = window.innerWidth;
      containerHeight = window.innerHeight;
    } else {
      if (!previewContainerRef.current) return;
      // Generous breathing room so canvas floats with elegant elevation in workspace
      const padX = window.innerWidth < 640 ? 20 : 44;
      const padY = window.innerWidth < 640 ? 20 : 44;
      containerWidth = Math.max(260, previewContainerRef.current.clientWidth - padX);
      containerHeight = Math.max(150, previewContainerRef.current.clientHeight - padY);
    }
    
    const bestScale = calculateSlide16x9Scale(containerWidth, containerHeight);
    setScaleFactor(bestScale);
  }, [isFullscreen]);

  // Sync canvas scale during sidebar width transition (Zen Focus Mode)
  useEffect(() => {
    resizeSlides();
    const t1 = setTimeout(resizeSlides, 60);
    const t2 = setTimeout(resizeSlides, 160);
    const t3 = setTimeout(resizeSlides, 310);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isSidebarOpen, resizeSlides]);

  const handleStageMouseMove = () => {
    if (!document.fullscreenElement && !isFullscreen) return;
    setShowFullscreenHud(true);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => {
      setShowFullscreenHud(false);
    }, 2800);
  };

  const toggleFullscreen = () => {
    const stage = document.getElementById('slide-stage-preview');
    if (!document.fullscreenElement && !isFullscreen) {
      if (stage && stage.requestFullscreen) {
        stage.requestFullscreen().then(() => {
          setIsFullscreen(true);
        }).catch(() => {
          // Fallback when requestFullscreen is rejected by browser/iframe environment
          setIsFullscreen(true);
        });
      } else {
        setIsFullscreen(true);
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  // Mount keyboard shortcuts & ResizeObserver for dynamic canvas fitting
  useEffect(() => {
    resizeSlides();
    const handleResize = () => resizeSlides();
    window.addEventListener('resize', handleResize);

    // Dynamic resize observer for instant responsive canvas scaling
    const container = previewContainerRef.current;
    let observer: ResizeObserver | null = null;
    if (container) {
      observer = new ResizeObserver(() => {
        resizeSlides();
      });
      observer.observe(container);
    }

    const handleFullscreenChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      if (!isFs) setShowFullscreenHud(false);
      resizeSlides();
      requestAnimationFrame(resizeSlides);
      setTimeout(resizeSlides, 60);
      setTimeout(resizeSlides, 160);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow shortcuts inside editor only if modifier is pressed
      const isInput = e.target instanceof HTMLTextAreaElement || 
                      e.target instanceof HTMLInputElement || 
                      (e.target as HTMLElement)?.isContentEditable;

      // Escape: Exit presentation / fullscreen
      if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullscreen(false);
        return;
      }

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

      // Ctrl + \ or Ctrl + B: Toggle sidebar (Zen Focus Mode)
      if ((e.ctrlKey || e.metaKey) && (e.key === '\\' || e.key === 'b' || e.key === 'B')) {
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

      // Ctrl + L: Studio Session Lock
      if ((e.ctrlKey || e.metaKey) && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        handleLockSession();
        return;
      }

      if (isInput) return;

      // T / t: Toggle Edge-to-Edge Projector Plate in presentation
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        toggleEdgeToEdge();
        return;
      }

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
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        setIsExportModalOpen(prev => !prev);
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
      if (observer) observer.disconnect();
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    };
  }, [slides.length, changeSlideIdx, resizeSlides]);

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

  const handleAddSlideAfter = (idx: number = currentSlideIdx) => {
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
    addToast('success', '새 슬라이드가 추가되었습니다.', '슬라이드 추가');
  };

  const handleAddSlide = () => {
    handleAddSlideAfter(slides.length - 1);
  };

  const handleDuplicateSlide = (idx: number = currentSlideIdx) => {
    if (!slides[idx]) return;
    const target = slides[idx];
    const slideTexts = slides.map(s => s.rawText.trim());
    slideTexts.splice(idx + 1, 0, target.rawText.trim());
    setMarkdown(slideTexts.join('\n\n---\n\n'));
    changeSlideIdx(idx + 1);
    addToast('success', `슬라이드 #${idx + 1}이(가) 복제되었습니다.`, '복제 완료');
  };

  const handleDeleteSlide = (idx: number = currentSlideIdx) => {
    if (slides.length <= 1) {
      addToast('info', '최소 1개의 슬라이드가 유지되어야 합니다.', '삭제 불가');
      return;
    }
    const updated = slides.filter((_, i) => i !== idx);
    setMarkdown(updated.map(s => s.rawText.trim()).join('\n\n---\n\n'));
    if (currentSlideIdx >= updated.length) {
      changeSlideIdx(updated.length - 1);
    } else if (currentSlideIdx === idx && idx > 0) {
      changeSlideIdx(idx - 1);
    }
    addToast('info', '슬라이드가 삭제되었습니다.', '삭제 완료');
  };

  const handleMoveSlideUp = (idx: number = currentSlideIdx) => {
    if (idx <= 0) return;
    moveSlide(idx, idx - 1);
    addToast('info', '슬라이드가 위로 이동했습니다.', '순서 변경');
  };

  const handleMoveSlideDown = (idx: number = currentSlideIdx) => {
    if (idx >= slides.length - 1) return;
    moveSlide(idx, idx + 1);
    addToast('info', '슬라이드가 아래로 이동했습니다.', '순서 변경');
  };

  const currentTheme = SLIDE_THEMES[exportConfig.themeId] || SLIDE_THEMES['sacred-ivory'];
  const activeSlide = slides[currentSlideIdx];

  // Standalone HTML compilation
  const generatedHtml = generateSingleHtmlCode(slides, exportConfig, docTitle || "Editorial Slide Deck", activeFontSetId);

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
      <div className="app-workspace-layout flex flex-col h-screen w-full bg-[#0c0d0f] text-[#f3efe6] overflow-hidden font-sans">
        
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
          onNewProject={handleNewProject}
          onResetMarkdown={(val) => {
            setMarkdown(val);
            changeSlideIdx(0);
            handleUpdateDocTitle('2026 동남아시아 선교 사역 보고');
            localStorage.setItem('atelier_slide_markdown', val);
            addToast('success', '선교 사역 보고서 템플릿으로 복원되었습니다.');
          }}
          docTitle={docTitle}
          setDocTitle={handleUpdateDocTitle}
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
          onOpenExporter={() => setIsExportModalOpen(true)}
          onOpenPrompter={() => setShowPrompterModal(true)}
          onManualSave={handleManualSave}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
          isEdgeToEdge={isEdgeToEdge}
          onToggleEdgeToEdge={toggleEdgeToEdge}
          onOpenLegalNotice={() => setIsLegalModalOpen(true)}
          onOpenVaultSetup={() => setIsVaultSetupModalOpen(true)}
          onOpenOnboarding={() => setIsOnboardingOpen(true)}
          onLockSession={handleLockSession}
          isPinSet={isPinSetState}
        />

      {/* 2. Workspace: Left Sidebar + Center Stage */}
      <main className="flex flex-1 overflow-hidden relative bg-[#0c0d0f] select-none">
        
        {/* Left Sidebar with Smooth CSS Width Transition (Zen Canvas Mode) */}
        <aside className={`h-full shrink-0 border-r border-neutral-800 bg-[#121316] z-20 flex flex-col overflow-hidden transition-all duration-300 ease-in-out ${
          isSidebarOpen ? 'w-80 md:w-[350px] lg:w-[380px] opacity-100' : 'w-0 border-r-0 opacity-0 pointer-events-none'
        }`}>
          <div className="w-80 md:w-[350px] lg:w-[380px] h-full flex flex-col overflow-hidden shrink-0">
            <LeftSidebar
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              markdown={markdown}
              setMarkdown={setMarkdown}
              slides={slides}
              currentSlideIdx={currentSlideIdx}
              setCurrentSlideIdx={changeSlideIdx}
              handleAddSlide={handleAddSlide}
              onAddSlideAfter={handleAddSlideAfter}
              onDuplicateSlide={handleDuplicateSlide}
              onDeleteSlide={handleDeleteSlide}
              onMoveSlideUp={handleMoveSlideUp}
              onMoveSlideDown={handleMoveSlideDown}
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
              onToggleSidebar={() => setIsSidebarOpen(false)}
            />
          </div>
        </aside>

        {/* Subtle Boundary Toggle Trigger (Zen Focus Mode) */}
        {!isFullscreen && (
          <button
            onClick={() => setIsSidebarOpen(prev => !prev)}
            className={`absolute top-1/2 -translate-y-1/2 z-30 w-4.5 h-14 bg-[#141519]/95 hover:bg-[#1f2027] border border-l-0 border-neutral-800/80 text-stone-400 hover:text-[#c8a97e] flex items-center justify-center rounded-r-lg transition-all duration-300 shadow-xl cursor-pointer group backdrop-blur-md ${
              isSidebarOpen ? 'left-80 md:left-[350px] lg:left-[380px]' : 'left-0'
            }`}
            title={isSidebarOpen ? "사이드바 접기 (Ctrl+\\ / Cmd+\\)" : "사이드바 열기 (Ctrl+\\ / Cmd+\\)"}
            aria-label="사이드바 토글"
          >
            {isSidebarOpen ? (
              <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            )}
          </button>
        )}

        {/* Center / Right Slide Stage (Zen Presentation Canvas) */}
        <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative bg-[#0a0b0d]">

          {/* 16:9 Presentation Stage */}
          <div 
            ref={previewContainerRef}
            className={`flex-1 flex items-center justify-center relative select-none overflow-hidden ${
              isFullscreen ? 'fixed inset-0 z-50 bg-black p-0 m-0 w-screen h-screen' : 'bg-[#0a0b0d] p-4 sm:p-6 lg:p-8'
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
                <div className="flex items-center gap-3 px-5 py-2.5 bg-[#141519]/95 backdrop-blur-md border border-white/[0.1] rounded-xl shadow-2xl text-white font-mono">
                  <div className="flex items-center gap-2 pr-3 border-r border-white/10 text-xs font-medium">
                    <span className="text-[#c8a97e]">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
                    <span className="text-white/40">/</span>
                    <span>{String(slides.length).padStart(2, '0')}</span>
                    <span className="text-white/20">|</span>
                    <span className="text-stone-300 text-[11px] flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#c8a97e]" />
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
                      className={`flex items-center gap-1.5 px-3 h-8 rounded text-xs font-medium cursor-pointer ${
                        isPlaying ? 'bg-rose-600/90' : 'bg-stone-200 text-stone-950 font-semibold'
                      }`}
                    >
                      {isPlaying ? <Square className="w-3 h-3 fill-white" /> : <Play className="w-3 h-3 fill-current" />}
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

                  <div className="pl-3 border-l border-white/10 flex items-center gap-1.5">
                    <button
                      onClick={toggleEdgeToEdge}
                      className={`flex items-center gap-1.5 px-3 h-8 rounded text-xs font-medium cursor-pointer transition-colors ${
                        isEdgeToEdge
                          ? 'bg-[#c8a97e]/20 text-[#c8a97e] border border-[#c8a97e]/40 hover:bg-[#c8a97e]/30'
                          : 'bg-white/10 hover:bg-white/20 text-stone-200'
                      }`}
                      title={isEdgeToEdge ? "현재: 엣지 투 엣지 영사판 모드 (T)" : "현재: 카드 프레임 모드 (T)"}
                    >
                      <Scan className="w-3.5 h-3.5" />
                      <span>{isEdgeToEdge ? '엣지 투 엣지' : '카드 프레임'}</span>
                    </button>

                    <button
                      onClick={toggleFullscreen}
                      className="flex items-center gap-1.5 px-3 h-8 rounded bg-white/10 hover:bg-white/20 text-xs font-medium text-stone-200 cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>복귀</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Slide Viewport: Dynamic 16:9 Screen-Maximizing Canvas Plate */}
            {activeSlide ? (
              <div 
                id="slide-presentation-canvas"
                className={`relative flex items-center justify-center pointer-events-auto select-text overflow-hidden transition-[border-radius,box-shadow] duration-200 ${
                  isFullscreen
                    ? (isEdgeToEdge 
                        ? 'rounded-none shadow-none ring-0 border-0' 
                        : 'rounded-2xl shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9),0_20px_40px_-15px_rgba(0,0,0,0.7)] ring-1 ring-white/10 border ' + (currentTheme.accentBorder || 'border-amber-900/20'))
                    : `rounded-xl shadow-[0_40px_100px_-20px_rgba(0,0,0,0.85),0_20px_50px_-15px_rgba(0,0,0,0.7)] ring-1 ring-black/[0.08] border ${currentTheme.accentBorder || 'border-amber-900/20'}`
                } ${currentTheme.bg} ${currentTheme.text}`}
                style={{
                  width: isFullscreen 
                    ? 'min(100vw, calc(100vh * (16 / 9)))' 
                    : `${1920 * scaleFactor}px`,
                  height: isFullscreen 
                    ? 'min(100vh, calc(100vw * (9 / 16)))' 
                    : `${1080 * scaleFactor}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  fontFamily: 'var(--slide-font-family)'
                }}
              >
                {/* 1920x1080 Design Canvas scaled seamlessly into the 16:9 plate */}
                <div
                  style={{
                    width: '1920px',
                    height: '1080px',
                    transform: `scale(${scaleFactor})`,
                    transformOrigin: 'center center',
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    marginLeft: '-960px',
                    marginTop: '-540px',
                  }}
                >
                  {/* 각 슬라이드 우측 상단 럭셔리 퀵 액션 컨트롤러 (슬라이드 전체보기 상태일 때는 숨김) */}
                  {!isFullscreen && (
                    <div className="absolute top-[20px] right-[28px] z-40 pointer-events-auto">
                      <SlideActionControls
                        size="canvas"
                        onAdd={(e) => {
                          e.stopPropagation();
                          handleAddSlideAfter(currentSlideIdx);
                        }}
                        onDuplicate={(e) => {
                          e.stopPropagation();
                          handleDuplicateSlide(currentSlideIdx);
                        }}
                        onMoveUp={(e) => {
                          e.stopPropagation();
                          handleMoveSlideUp(currentSlideIdx);
                        }}
                        onMoveDown={(e) => {
                          e.stopPropagation();
                          handleMoveSlideDown(currentSlideIdx);
                        }}
                        onDelete={(e) => {
                          e.stopPropagation();
                          handleDeleteSlide(currentSlideIdx);
                        }}
                        canMoveUp={currentSlideIdx > 0}
                        canMoveDown={currentSlideIdx < slides.length - 1}
                        canDelete={slides.length > 1}
                      />
                    </div>
                  )}

                  {exportConfig.transition === 'none' ? (
                    <div key={currentSlideIdx} className="absolute inset-0 duration-0">
                      <SlideRenderer 
                        slide={activeSlide} 
                        currentTheme={currentTheme}
                      />

                      {/* Master Footer */}
                      <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-end text-[14px] opacity-35 tracking-[0.25em] font-mono pointer-events-none select-none uppercase">
                        <span>{String(currentSlideIdx + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}</span>
                      </div>
                    </div>
                  ) : (
                    <AnimatePresence mode="wait" custom={slideDirection}>
                      <motion.div
                        key={currentSlideIdx}
                        custom={slideDirection}
                        initial={
                          exportConfig.transition === 'slide'
                            ? { opacity: 0, x: slideDirection > 0 ? 80 : -80 }
                            : { opacity: 0, x: 0 }
                        }
                        animate={{ opacity: 1, x: 0 }}
                        exit={
                          exportConfig.transition === 'slide'
                            ? { opacity: 0, x: slideDirection > 0 ? -80 : 80 }
                            : { opacity: 0, x: 0 }
                        }
                        transition={{
                          duration: 0.22,
                          ease: exportConfig.transition === 'slide' ? [0.16, 1, 0.3, 1] : "easeInOut"
                        }}
                        className="absolute inset-0"
                      >
                        <SlideRenderer 
                          slide={activeSlide} 
                          currentTheme={currentTheme}
                        />

                        {/* Master Footer */}
                        <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-end text-[14px] opacity-35 tracking-[0.25em] font-mono pointer-events-none select-none uppercase">
                          <span>{String(currentSlideIdx + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}</span>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  )}

                  {/* Ephemeral Luxury Transition Motion Indicator */}
                  <AnimatePresence>
                    {showTransitionIndicator && (exportConfig.transition === 'slide' || exportConfig.transition === 'fade') && (
                      <motion.div
                        key={`trans-indicator-${currentSlideIdx}-${exportConfig.transition}`}
                        initial={{ opacity: 0, y: 14, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.95 }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute bottom-[54px] left-1/2 -translate-x-1/2 z-40 pointer-events-none select-none"
                      >
                        <div className="flex items-center gap-3 px-5 py-2 rounded-full bg-[#0c0d10]/90 backdrop-blur-2xl border border-white/[0.14] shadow-[0_12px_36px_rgba(0,0,0,0.7),0_1px_2px_rgba(255,255,255,0.06)] font-mono text-[16px] text-stone-200">
                          {exportConfig.transition === 'fade' ? (
                            <>
                              <Sparkles className="w-4.5 h-4.5 text-[#c8a97e] shrink-0" />
                              <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">FADE</span>
                              <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                              <span className="text-stone-400 text-[14px] tracking-wider">0.20s DISSOLVE</span>
                            </>
                          ) : (
                            <>
                              <ArrowRightLeft className="w-4.5 h-4.5 text-[#c8a97e] shrink-0" />
                              <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">SLIDE</span>
                              <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                              <span className="text-stone-400 text-[14px] tracking-wider">
                                {slideDirection > 0 ? 'NEXT →' : '← PREV'} 0.22s FLOW
                              </span>
                            </>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="text-center text-stone-500 text-sm font-sans">
                [슬라이드가 없습니다. 새 슬라이드를 추가해 주세요.]
              </div>
            )}

          </div>

          {/* Progress bar */}
          <div className="w-full h-0.5 bg-white/[0.04] relative overflow-hidden shrink-0">
            <div 
              className="h-full bg-[#c8a97e] transition-all duration-200 ease-out"
              style={{ width: `${slides.length > 0 ? ((currentSlideIdx + 1) / slides.length) * 100 : 0}%` }}
            />
          </div>

          {/* Persistent Bottom Control Dock & Expandable Drawer */}
          {!isFullscreen && (
            <BottomDock
              currentFontSetId={activeFontSetId}
              onChangeFontSet={handleChangeFontSet}
              currentThemeId={exportConfig.themeId}
              onChangeTheme={handleChangeTheme}
              activeSlide={activeSlide}
              onApplyLayoutToCurrent={handleApplyLayoutToCurrent}
              onInsertIcon={handleInsertIconToCurrentSlide}
              currentSlideIdx={currentSlideIdx}
              slidesCount={slides.length}
              onPrevSlide={() => changeSlideIdx(prev => Math.max(0, prev - 1))}
              onNextSlide={() => changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
              timerSeconds={timerSeconds}
              isTimerRunning={isTimerRunning}
              onToggleTimer={() => setIsTimerRunning(prev => !prev)}
              onResetTimer={handleResetTimer}
              formatTimer={formatTimer}
              transitionEffect={(exportConfig.transition === 'slide' || exportConfig.transition === 'fade') ? exportConfig.transition : 'none'}
              onChangeTransitionEffect={(effect) => {
                setExportConfig(prev => ({ ...prev, transition: effect }));
              }}
              saveStatus={saveStatus}
              onOpenShortcuts={() => setIsShortcutsOpen(true)}
              isPlaying={isPlaying}
              onTogglePlay={() => setIsPlaying(prev => !prev)}
              onOpenExporter={() => setIsExportModalOpen(true)}
              onToggleFullscreen={toggleFullscreen}
            />
          )}

        </div>

      </main>

      {/* Standalone Live Simulator Modal */}
      <AnimatePresence>
        {showHtmlPreview && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 md:p-8"
          >
            <motion.div 
              initial={{ scale: 0.96, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 12, opacity: 0 }}
              className="w-full max-w-5xl bg-[#141519] rounded-xl border border-white/[0.1] shadow-2xl flex flex-col overflow-hidden max-h-[92vh] font-sans"
            >
              {/* Simulator Header */}
              <div className="flex items-center justify-between px-5 py-3.5 bg-[#18191e] border-b border-white/[0.08] shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded bg-white/[0.06] border border-white/[0.08] flex items-center justify-center">
                    <Eye className="w-3.5 h-3.5 text-[#c8a97e]" />
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold text-white flex items-center gap-2">
                      <span>단일 HTML 실시간 시뮬레이터</span>
                      <span className="text-[10px] text-stone-400 font-mono tracking-widest uppercase">
                        · STANDALONE
                      </span>
                    </h2>
                    <p className="text-[10px] text-stone-400 mt-0.5">외부 서버 없이 브라우저 단독으로 구동되는 독립형 배포 빌드입니다.</p>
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
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-stone-200 hover:text-white text-xs font-medium transition-all cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#c8a97e]" />
                    <span>새 탭에서 열기</span>
                  </button>

                  <button 
                    onClick={() => setShowHtmlPreview(false)}
                    className="p-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-stone-400 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Iframe Sandbox */}
              <div className="flex-1 min-h-[340px] bg-[#0c0d0f] flex items-center justify-center p-4 overflow-auto">
                <div className="w-full max-w-[960px] aspect-video rounded-lg overflow-hidden shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] border border-white/[0.08] bg-black">
                  <iframe 
                    srcDoc={generatedHtml} 
                    className="w-full h-full border-0 select-none" 
                    sandbox="allow-scripts allow-same-origin"
                    title="Live Presentation Simulator"
                  />
                </div>
              </div>

              {/* Simulator Footer */}
              <div className="px-5 py-2.5 bg-[#18191e] border-t border-white/[0.08] flex items-center justify-between text-[11px] text-stone-400 shrink-0 font-mono">
                <span>파일 크기: <strong className="text-[#c8a97e] font-semibold">{(new Blob([generatedHtml]).size / 1024).toFixed(1)} KB</strong></span>
                <button
                  onClick={handleDownloadFile}
                  className="px-3.5 py-1.5 rounded-md bg-[#c8a97e] hover:bg-[#d4b992] text-[#0e0f12] font-semibold text-xs tracking-wide shadow-[0_2px_12px_rgba(200,169,126,0.22)] transition-all cursor-pointer font-sans"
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
              <SlideRenderer slide={slide} currentTheme={currentTheme} />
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

      {/* Unified Export & Share Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onDownloadHtml={handleDownloadFile}
        onCopyHtml={handleCopyCode}
        isCopiedHtml={copied}
        onOpenSimulator={() => setShowHtmlPreview(true)}
        onExportPdf={handleExportToPdf}
        isExportingPdf={isExportingPdf}
        pdfProgress={pdfProgress}
        onPrintVectorPdf={handlePrintVectorPdf}
        onDownloadMarkdown={handleDownloadRawMarkdown}
        htmlSizeKb={new Blob([generatedHtml]).size / 1024}
        htmlContent={generatedHtml}
        docTitle={docTitle}
      />

      {/* Keyboard Shortcuts Cheatsheet Modal */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* Studio Info & Legal Notice Modal */}
      <LegalNoticeModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
      />

      {/* Vault PIN Setup & Manage Modal */}
      <VaultPinSetupModal
        isOpen={isVaultSetupModalOpen}
        onClose={() => setIsVaultSetupModalOpen(false)}
        onPinConfigured={handlePinConfigured}
        onSessionLocked={handleLockSession}
        onToast={addToast}
      />

      {/* Welcome Onboarding Modal (Hanji Obsidian 1st-time Gate) */}
      <WelcomeOnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onOpenVaultSetup={() => setIsVaultSetupModalOpen(true)}
        onOpenLegalNotice={() => setIsLegalModalOpen(true)}
      />

      {/* Local Session Passcode Lock Screen (Full Shield) */}
      <LocalVaultLock
        isLocked={isVaultLockedState}
        onUnlock={handleUnlockVault}
      />

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      </div>

      {/* Vector Print Deck (Active only during native browser print via CSS @media print) */}
      <div className="vector-print-stage hidden" aria-hidden="true">
        {slides.map((slide, sIdx) => (
          <div key={sIdx} className="vector-print-slide">
            <SlideRenderer slide={slide} currentTheme={currentTheme} />
          </div>
        ))}
      </div>
    </>
  );
}
