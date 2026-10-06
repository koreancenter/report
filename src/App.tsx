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
  Save
} from 'lucide-react';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { SlideRenderer } from './components/SlideRenderer';
import { Viewer } from './components/Viewer';
import { ToastContainer, ToastMessage } from './components/Toast';
import { PresenterPrompterModal } from './components/PresenterPrompterModal';
import { ExportModal } from './components/ExportModal';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_MARKDOWN } from './defaultMarkdown';
import { parseMarkdownToSlides } from './parser';
import { SLIDE_THEMES, generateSingleHtmlCode } from './exporter';
import { SlideData, ExporterConfig, ThemeId } from './types';
import { getSlideCategory } from './utils/slideUtils';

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

  const [activeTab, setActiveTab] = useState<string>('editor');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<string>('');

  // Export & Theme config
  const [exportConfig, setExportConfig] = useState<ExporterConfig>({
    themeId: 'sacred-ivory',
    transition: 'fade',
    animationSpeed: 'normal',
    includeNavigation: true,
    slideIndicator: true,
    presenterNotes: false
  });

  const [copied, setCopied] = useState<boolean>(false);
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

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
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        setIsExportModalOpen(prev => !prev);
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
  const generatedHtml = generateSingleHtmlCode(slides, exportConfig, "Editorial Slide Deck");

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
          onOpenExporter={() => setIsExportModalOpen(true)}
          onOpenPrompter={() => setShowPrompterModal(true)}
          onManualSave={handleManualSave}
        />

      {/* 2. Workspace: Left Sidebar + Center Stage */}
      <main className="flex flex-1 overflow-hidden relative bg-[#0c0d0f] select-none">
        
        {/* Left Sidebar */}
        {isSidebarOpen && (
          <aside className="w-80 md:w-[350px] lg:w-[380px] h-full shrink-0 border-r border-neutral-800 bg-[#121316] z-20 flex flex-col overflow-hidden">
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
              onToggleSidebar={() => setIsSidebarOpen(false)}
            />
          </aside>
        )}

        {/* Center / Right Slide Stage */}
        <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative bg-[#0c0d0f]">
          
          {/* Top Status Bar */}
          {!isFullscreen && (
            <div className="h-10 px-4 bg-[#121316]/90 backdrop-blur-sm border-b border-white/[0.07] flex items-center justify-between shrink-0 select-none text-xs text-stone-300">
              <div className="flex items-center gap-2 truncate">
                <span className="font-mono text-xs tabular-nums text-[#c8a97e] font-medium tracking-wider">
                  PLATE {String(currentSlideIdx + 1).padStart(2, '0')}
                </span>
                <span className="text-white/20 select-none">·</span>
                <span className="font-medium text-[#f3efe6] tracking-tight truncate max-w-sm sm:max-w-md">
                  {activeSlide?.title || '무제 슬라이드'}
                </span>
                {getSlideCategory(activeSlide || slides[0]) && (
                  <>
                    <span className="hidden sm:inline text-white/20 select-none">·</span>
                    <span className="hidden sm:inline text-stone-400 font-mono text-[10px] tracking-[0.16em] uppercase">
                      {getSlideCategory(activeSlide || slides[0])}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    changeSlideIdx(prev => Math.max(0, prev - 1));
                  }}
                  disabled={currentSlideIdx === 0}
                  className="p-1 rounded hover:bg-white/[0.06] disabled:opacity-25 text-stone-400 hover:text-white transition-colors cursor-pointer"
                  title="이전 슬라이드 (←)"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono text-[#c8a97e] px-1 font-semibold tabular-nums">
                  {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
                <button
                  onClick={() => {
                    changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1));
                  }}
                  disabled={currentSlideIdx === slides.length - 1}
                  className="p-1 rounded hover:bg-white/[0.06] disabled:opacity-25 text-stone-400 hover:text-white transition-colors cursor-pointer"
                  title="다음 슬라이드 (→)"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                
                <button
                  onClick={toggleFullscreen}
                  className="p-1 rounded hover:bg-white/[0.06] text-stone-400 hover:text-white transition-colors ml-1 cursor-pointer"
                  title="전체화면 발표 (Ctrl+Enter / F)"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 16:9 Presentation Stage */}
          <div 
            ref={previewContainerRef}
            className={`flex-1 flex items-center justify-center relative select-none overflow-hidden ${
              isFullscreen ? 'bg-black p-0' : 'bg-[#0c0d0f] p-4'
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

                  <div className="pl-3 border-l border-white/10">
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

            {/* Slide Viewport */}
            {activeSlide ? (
              <div 
                className="absolute shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9),0_20px_40px_-15px_rgba(0,0,0,0.7)] rounded-xl pointer-events-auto select-text overflow-hidden transition-all duration-300 ring-1 ring-white/[0.1] border border-white/[0.06]"
                style={{
                  width: '1920px',
                  height: '1080px',
                  transform: `translate(-50%, -50%) scale(${scaleFactor})`,
                  left: '50%',
                  top: '50%',
                  transformOrigin: 'center center'
                }}
              >
                <AnimatePresence mode="wait" custom={slideDirection}>
                  <motion.div
                    key={currentSlideIdx}
                    custom={slideDirection}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute inset-0"
                  >
                    <SlideRenderer 
                      slide={activeSlide} 
                      currentTheme={currentTheme}
                    />

                    {/* Master Footer */}
                    <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-between text-[14px] opacity-35 tracking-[0.25em] font-mono pointer-events-none select-none uppercase">
                      <span>SLIDE STUDIO · ATELIER</span>
                      <span>{String(currentSlideIdx + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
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

          {/* Bottom Bar: Timer, Controls & Status */}
          <div className="h-8 px-4 bg-[#121316] border-t border-white/[0.07] flex items-center justify-between z-10 shrink-0 select-none text-[11px] font-mono text-stone-400">
            {/* Left: Stopwatch */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsTimerRunning(prev => !prev)}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition-colors cursor-pointer ${
                  isTimerRunning ? 'bg-[#c8a97e]/15 text-[#f5ede0] border border-[#c8a97e]/30' : 'hover:text-white'
                }`}
                title={isTimerRunning ? "발표 타이머 일시정지" : "발표 타이머 시작"}
              >
                <Clock className="w-3 h-3 text-[#c8a97e]" />
                <span className="tabular-nums">{formatTimer(timerSeconds)}</span>
              </button>
              {timerSeconds > 0 && (
                <button
                  onClick={handleResetTimer}
                  className="text-[10px] text-stone-500 hover:text-stone-300 transition-colors cursor-pointer"
                >
                  리셋
                </button>
              )}
            </div>

            {/* Center: Slide indicator */}
            <div className="flex items-center gap-1.5 tracking-[0.18em] text-[10px] text-stone-400">
              <span>PLATE</span>
              <span className="text-[#c8a97e] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
              <span className="text-stone-600">/</span>
              <span>{String(slides.length).padStart(2, '0')}</span>
            </div>

            {/* Right: Keyboard navigation prompt */}
            <div className="hidden sm:flex items-center gap-2 text-[10px] text-stone-500 font-sans tracking-wide">
              <span>[←/→] 이동</span>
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
