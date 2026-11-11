import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  Play, 
  Square, 
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  Minimize2,
  Clock,
  Sparkles,
  ArrowRightLeft,
  Scan,
  ArrowUp,
  RotateCw,
  Eye,
  Layers,
  BookOpen
} from 'lucide-react';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { SlideRenderer } from './components/SlideRenderer';
import { SlideActionControls } from './components/SlideActionControls';
import { Viewer } from './components/Viewer';
import { BottomDock, TransitionVisualIcon } from './components/BottomDock';
import { ModalHub } from './components/ModalHub';
import { ToastMessage } from './components/Toast';
import { isVaultPinSet, lockVaultSession, unlockVaultSession } from './utils/vaultCrypto';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_MARKDOWN } from './defaultMarkdown';
import { parseMarkdownToSlides } from './parser';
import { SLIDE_THEMES, generateSingleHtmlCode } from './exporter';
import { SlideData, ExporterConfig, ThemeId, CuratedFontSetId, InsertImageOptions, SlideTheme } from './types';
import { applyCuratedTypography, CURATED_FONT_SETS } from './utils/typography';
import { createThemeWithCustomAccent, hexToRgba } from './utils/themePalettes';
import { CustomThemeModal } from './components/CustomThemeModal';
import { 
  loadCustomThemes, 
  saveCustomTheme, 
  deleteCustomTheme, 
  customThemeToSlideTheme, 
  CustomThemeData 
} from './utils/customThemes';
import { usePresentationTimer } from './hooks/usePresentationTimer';
import { useResponsiveViewport } from './hooks/useResponsiveViewport';
import { useSlideDeck } from './hooks/useSlideDeck';
import { useStudioModals } from './hooks/useStudioModals';
import { useSlideHotkeys } from './hooks/useSlideHotkeys';
import { 
  insertOrUpdateTocSlide, 
  parseDeckForToc, 
  generateTocMarkdown, 
  DEFAULT_TOC_CONFIG 
} from './utils/tocGenerator';
import { 
  analyzeSlideContent, 
  autoOptimizeAllSlides 
} from './utils/slideContentAnalyzer';

export default function App() {
  // 1. Toast notifications (capped to prevent stacked spam, deduplicated)
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = useCallback((type: 'success' | 'error' | 'info', message: string, title?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => {
      // Prevent identical duplicate toasts from appearing simultaneously
      if (prev.some(t => t.message === message && t.title === title)) {
        return prev;
      }
      return [...prev.slice(-1), { id, type, message, title }];
    });
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 2600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // 2. Sidebar visibility (Zen Focus Mode) & Focus Read Mode
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isFocusReadMode, setIsFocusReadMode] = useState<boolean>(false);

  const toggleFocusReadMode = useCallback(() => {
    const nextMode = !isFocusReadMode;
    setIsFocusReadMode(nextMode);
    addToast(
      'info',
      nextMode 
        ? '집중 읽기 모드가 활성화되었습니다. 모든 편집 도구가 숨겨집니다. (ESC로 종료)'
        : '집중 읽기 모드가 종료되었습니다.',
      '화면 모드'
    );
  }, [isFocusReadMode, addToast]);

  // 3. Slide Deck State (Modular Hook)
  const {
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
  } = useSlideDeck({ onToast: addToast });

  const [activeTab, setActiveTab] = useState<string>('visual');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<string>('');

  // Transition Animation Duration state (seconds)
  const [transitionDuration, setTransitionDuration] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('atelier_slide_transition_duration');
      return saved ? parseFloat(saved) : 0.3;
    } catch (_) {
      return 0.3;
    }
  });

  const handleChangeTransitionDuration = useCallback((duration: number) => {
    const clamped = Math.round(Math.min(1.0, Math.max(0.1, duration)) * 100) / 100;
    setTransitionDuration(clamped);
    setExportConfig(prev => ({ ...prev, transitionDuration: clamped }));
    try {
      localStorage.setItem('atelier_slide_transition_duration', String(clamped));
    } catch (_) {}
  }, []);

  // Active Dynamic Color Accent (Palette Harmony Selector)
  const [customAccentColor, setCustomAccentColor] = useState<string | null>(() => {
    try {
      return localStorage.getItem('atelier_slide_accent_color') || null;
    } catch (_) {
      return null;
    }
  });

  // 4. Export & Theme config
  const [exportConfig, setExportConfig] = useState<ExporterConfig>(() => {
    let savedTheme: ThemeId = 'sacred-ivory';
    let savedAccent: string | undefined = undefined;
    let savedDuration = 0.3;
    try {
      savedTheme = (localStorage.getItem('atelier_slide_theme_id') as ThemeId) || 'sacred-ivory';
      savedAccent = localStorage.getItem('atelier_slide_accent_color') || undefined;
      const d = localStorage.getItem('atelier_slide_transition_duration');
      if (d) savedDuration = parseFloat(d);
    } catch (_) {}
    return {
      themeId: savedTheme,
      customAccentColor: savedAccent,
      fontSetId: 'classic-serif',
      transition: 'none',
      transitionDuration: savedDuration,
      animationSpeed: 'normal',
      includeNavigation: true,
      slideIndicator: true,
      presenterNotes: false
    };
  });

  // Active Typography Font Set (Curated Pairs)
  const [activeFontSetId, setActiveFontSetId] = useState<CuratedFontSetId>(() => {
    return (localStorage.getItem('atelier_slide_font_set') as CuratedFontSetId) || 'classic-serif';
  });

  useEffect(() => {
    applyCuratedTypography(activeFontSetId);
  }, [activeFontSetId]);

  // 4-B. Custom Themes State & Storage
  const [customThemes, setCustomThemes] = useState<CustomThemeData[]>(() => loadCustomThemes());
  const [isCustomThemeModalOpen, setIsCustomThemeModalOpen] = useState(false);
  const [editingCustomTheme, setEditingCustomTheme] = useState<CustomThemeData | null>(null);

  // Combine predefined SLIDE_THEMES with all user-saved custom themes
  const allThemes = useMemo<Record<string, SlideTheme>>(() => {
    const customMap: Record<string, SlideTheme> = {};
    customThemes.forEach(ct => {
      customMap[ct.id] = customThemeToSlideTheme(ct);
    });
    return { ...SLIDE_THEMES, ...customMap };
  }, [customThemes]);

  // 5. Timer & Viewport Custom Hooks
  const {
    timerSeconds,
    isTimerRunning,
    isPlaying,
    setIsPlaying,
    togglePlay,
    toggleTimer,
    resetTimer,
    formatTimer
  } = usePresentationTimer({
    slidesCount: slides.length,
    currentSlideIdx,
    onNextSlide: () => changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1))
  });

  const {
    previewContainerRef,
    scaleFactor,
    isFullscreen,
    isEdgeToEdge,
    toggleEdgeToEdge,
    showFullscreenHud,
    handleStageMouseMove,
    toggleFullscreen,
    resizeSlides
  } = useResponsiveViewport({
    isSidebarOpen: isSidebarOpen && !isFocusReadMode,
    onToast: addToast
  });

  // Re-scale canvas when Focus Read Mode is toggled
  useEffect(() => {
    resizeSlides();
    const t1 = setTimeout(resizeSlides, 60);
    const t2 = setTimeout(resizeSlides, 180);
    const t3 = setTimeout(resizeSlides, 320);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isFocusReadMode, resizeSlides]);

  // 6. Presentation Transition Indicator
  const [showTransitionIndicator, setShowTransitionIndicator] = useState<boolean>(false);
  const transitionIndicatorTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialMountRef = useRef<boolean>(true);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    if (exportConfig.transition !== 'none') {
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

  // 7. Modals & UI States (Streamlined via useStudioModals Hook)
  const {
    copied,
    setCopied,
    showHtmlPreview,
    setShowHtmlPreview,
    isExportModalOpen,
    setIsExportModalOpen,
    showPrompterModal,
    setShowPrompterModal,
    isShortcutsOpen,
    setIsShortcutsOpen,
    isLegalModalOpen,
    setIsLegalModalOpen,
    isVaultSetupModalOpen,
    setIsVaultSetupModalOpen,
    isImageGalleryOpen,
    setIsImageGalleryOpen,
    isAgendaGeneratorOpen,
    setIsAgendaGeneratorOpen,
    isOnboardingOpen,
    setIsOnboardingOpen
  } = useStudioModals();

  const [isSlidesDrawerOpen, setIsSlidesDrawerOpen] = useState(false);

  // Agenda / TOC Slide Generation Handlers
  const handleApplyGeneratedToc = useCallback((
    tocMarkdown: string, 
    insertionPosition: 'after-cover' | 'at-current' | 'replace-current' | 'at-start'
  ) => {
    const { updatedMarkdown, targetIndex } = insertOrUpdateTocSlide(
      markdown,
      tocMarkdown,
      insertionPosition,
      currentSlideIdx
    );
    setMarkdown(updatedMarkdown);
    changeSlideIdx(targetIndex);
    addToast('success', '네비게이션 링크가 내장된 에디토리얼 목차(TOC) 슬라이드가 생성되었습니다.', '목차 슬라이드 생성');
  }, [markdown, currentSlideIdx, changeSlideIdx, setMarkdown, addToast]);

  const handleQuickGenerateToc = useCallback(() => {
    const parsedItems = parseDeckForToc(slides, { skipCover: true, skipExistingToc: true });
    if (parsedItems.length === 0) {
      addToast('info', '목차에 포함할 수 있는 슬라이드가 없습니다.', '생성 불가');
      return;
    }
    const tocMd = generateTocMarkdown(parsedItems, DEFAULT_TOC_CONFIG, currentSlideIdx, slides.length);
    handleApplyGeneratedToc(tocMd, 'after-cover');
  }, [slides, currentSlideIdx, handleApplyGeneratedToc, addToast]);

  // 슬라이드 컨텐츠 실시간 분석 (텍스트 분량 vs 이미지 밀도 ➔ 본문 집중 / 이미지 갤러리 레이아웃 추천)
  const activeSlideAnalysis = useMemo(() => {
    const current = slides[currentSlideIdx];
    if (!current) return null;
    return analyzeSlideContent(current, currentSlideIdx, slides.length);
  }, [slides, currentSlideIdx]);

  // 전체 슬라이드 덱 일괄 자동 최적화 (텍스트 과다 ➔ 본문 집중, 이미지 중심 ➔ 이미지 갤러리)
  const handleAutoOptimizeAllSlides = useCallback(() => {
    const result = autoOptimizeAllSlides(slides, markdown);
    if (result.optimizedCount > 0) {
      setMarkdown(result.updatedMarkdown);
      addToast(
        'success',
        `총 ${result.optimizedCount}개 슬라이드가 컨텐츠 특성(본문 집중 / 이미지 갤러리)에 맞춰 자동 최적화되었습니다.`,
        '컨텐츠 기반 자동 최적화 완료'
      );
    } else {
      addToast(
        'info',
        '모든 슬라이드가 이미 컨텐츠에 최적화된 레이아웃을 사용하고 있습니다.',
        '최적화 상태 유지'
      );
    }
  }, [slides, markdown, setMarkdown, addToast]);

  // 8. Vault Startup & Lock Handlers
  const isPinSetInitial = isVaultPinSet();
  const [isVaultLockedState, setIsVaultLockedState] = useState<boolean>(isPinSetInitial);
  const [isPinSetState, setIsPinSetState] = useState<boolean>(isPinSetInitial);

  const handleUnlockVault = useCallback(() => {
    unlockVaultSession();
    setIsVaultLockedState(false);
    addToast('success', '스튜디오 세션 잠금이 해제되었습니다.', '보안 해제');
    try {
      const hasSeen = localStorage.getItem('slideos_welcome_completed') === 'true' || 
                      localStorage.getItem('atelier_has_seen_onboarding') === 'true';
      if (!hasSeen) {
        setIsOnboardingOpen(true);
      }
    } catch (_) {}
  }, [addToast, setIsOnboardingOpen]);

  const handleLockSession = useCallback(() => {
    if (!isVaultPinSet()) {
      setIsVaultSetupModalOpen(true);
      return;
    }
    lockVaultSession();
    setIsVaultLockedState(true);
  }, [setIsVaultSetupModalOpen]);

  const handlePinConfigured = useCallback(() => {
    const isSet = isVaultPinSet();
    setIsPinSetState(isSet);
    try {
      localStorage.setItem('slideos_welcome_completed', 'true');
      localStorage.setItem('atelier_has_seen_onboarding', 'true');
    } catch (_) {}
    setIsVaultLockedState(false);
  }, []);

  const handleChangeFontSet = useCallback((fontSetId: CuratedFontSetId) => {
    setActiveFontSetId(fontSetId);
    setExportConfig(prev => ({ ...prev, fontSetId }));
    applyCuratedTypography(fontSetId);
    localStorage.setItem('atelier_slide_font_set', fontSetId);
  }, []);

  const handleChangeTheme = useCallback((themeId: ThemeId) => {
    setExportConfig(prev => ({ ...prev, themeId }));
    try {
      localStorage.setItem('atelier_slide_theme_id', themeId);
    } catch (_) {}
  }, []);

  const handleChangeAccentColor = useCallback((hex: string) => {
    const nextVal = hex && hex.trim() ? hex.trim() : null;
    setCustomAccentColor(nextVal);
    setExportConfig(prev => ({ ...prev, customAccentColor: nextVal || undefined }));
    try {
      if (nextVal) {
        localStorage.setItem('atelier_slide_accent_color', nextVal);
        addToast('info', `슬라이드 강조 톤이 '${nextVal}'(으)로 적용되었습니다.`, '컬러 팔레트');
      } else {
        localStorage.removeItem('atelier_slide_accent_color');
        addToast('info', '테마 고유 기본 악센트 컬러로 복원되었습니다.', '기본 톤 복원');
      }
    } catch (_) {}
  }, [addToast]);

  // 12. Keyboard Shortcuts & Wheel Listeners (Streamlined via useSlideHotkeys Hook)
  useSlideHotkeys({
    slidesLength: slides.length,
    isFullscreen,
    isSidebarOpen,
    previewContainerRef,
    changeSlideIdx,
    togglePlay,
    toggleFullscreen,
    toggleEdgeToEdge,
    handleManualSave,
    handleLockSession,
    setIsSidebarOpen,
    setIsImageGalleryOpen,
    setShowPrompterModal,
    setIsExportModalOpen,
    setIsShortcutsOpen,
    isFocusReadMode,
    toggleFocusReadMode
  });

  // File import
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

  const handleDownloadRawMarkdown = useCallback(() => {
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
  }, [markdown]);

  const handleOpenCustomThemeModal = useCallback((themeToEdit?: CustomThemeData | null) => {
    setEditingCustomTheme(themeToEdit || null);
    setIsCustomThemeModalOpen(true);
  }, []);

  const handleSaveCustomTheme = useCallback((
    data: { 
      name: string; 
      bgHex: string; 
      cardHex: string; 
      textHex: string; 
      accentHex: string;
      recommendedFontSetId?: CuratedFontSetId;
    }, 
    existingId?: string,
    applyFontSet?: boolean
  ) => {
    const saved = saveCustomTheme(data, existingId);
    const updated = loadCustomThemes();
    setCustomThemes(updated);
    handleChangeTheme(saved.id as ThemeId);
    if (applyFontSet && data.recommendedFontSetId) {
      handleChangeFontSet(data.recommendedFontSetId);
      const fontInfo = CURATED_FONT_SETS[data.recommendedFontSetId];
      addToast('success', `'${saved.name}' 테마와 어울리는 '${fontInfo?.shortName || data.recommendedFontSetId}' 서체가 함께 적용되었습니다.`, '테마 & 서체 동시 적용');
    } else {
      addToast('success', `'${saved.name}' 커스텀 테마가 저장되고 적용되었습니다.`, '테마 저장');
    }
  }, [handleChangeTheme, handleChangeFontSet, addToast]);

  const handleDeleteCustomTheme = useCallback((id: string) => {
    deleteCustomTheme(id);
    const updated = loadCustomThemes();
    setCustomThemes(updated);
    if (exportConfig.themeId === id) {
      handleChangeTheme('sacred-ivory');
    }
    addToast('info', '커스텀 테마가 삭제되었습니다.', '테마 삭제');
  }, [exportConfig.themeId, handleChangeTheme, addToast]);

  // 13. Standalone HTML & PDF compilation
  const baseTheme = allThemes[exportConfig.themeId] || SLIDE_THEMES['sacred-ivory'];
  const currentTheme = useMemo(() => {
    return customAccentColor ? createThemeWithCustomAccent(baseTheme, customAccentColor) : baseTheme;
  }, [baseTheme, customAccentColor]);
  const activeAccentHex = customAccentColor || currentTheme.previewColors?.accent || '#B88646';
  const activeSlide = slides[currentSlideIdx];
  const generatedHtml = generateSingleHtmlCode(slides, exportConfig, docTitle || "Editorial Slide Deck", activeFontSetId, baseTheme);

  const handleCopyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(generatedHtml);
      setCopied(true);
      addToast('success', '단일 배포용 HTML 코드가 클립보드에 복사되었습니다.', '코드 복사');
      setTimeout(() => setCopied(false), 2400);
    } catch (_) {
      addToast('error', '클립보드 복사 중 오류가 발생했습니다.');
    }
  }, [generatedHtml, addToast]);

  const handleDownloadFile = useCallback(() => {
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
  }, [generatedHtml, addToast]);

  const handleExportToPdf = useCallback(async () => {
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
  }, [slides, addToast]);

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
          activeSlide={activeSlide}
          onApplyLayout={handleApplyLayoutToCurrent}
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
          onTogglePlay={togglePlay}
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
          onOpenImageGallery={() => setIsImageGalleryOpen(true)}
          isFocusReadMode={isFocusReadMode}
          onToggleFocusReadMode={toggleFocusReadMode}
          onOpenAgendaGenerator={() => setIsAgendaGeneratorOpen(true)}
        />

        {/* 2. Workspace: Left Sidebar + Center Stage */}
        <main className="flex flex-1 overflow-hidden relative bg-[#0c0d0f] select-none">
          
          {/* Left Sidebar with Smooth CSS Width Transition */}
          <aside className={`h-full shrink-0 border-r border-neutral-800 bg-[#121316] z-20 flex flex-col overflow-hidden transition-all duration-300 ease-in-out ${
            (isSidebarOpen && !isFocusReadMode) ? 'w-80 md:w-[350px] lg:w-[380px] opacity-100' : 'w-0 border-r-0 opacity-0 pointer-events-none'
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
                onOpenImageGallery={() => setIsImageGalleryOpen(true)}
                onOpenAgendaGenerator={() => setIsAgendaGeneratorOpen(true)}
                onGenerateTocSlide={handleQuickGenerateToc}
                onOpenBottomSlideDrawer={() => setIsSlidesDrawerOpen(true)}
              />
            </div>
          </aside>

          {/* Subtle Boundary Toggle Trigger */}
          {!isFullscreen && !isFocusReadMode && (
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

          {/* Center / Right Slide Stage */}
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
                        onClick={() => changeSlideIdx(prev => Math.max(0, prev - 1))}
                        disabled={currentSlideIdx === 0}
                        className="w-8 h-8 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <button
                        onClick={togglePlay}
                        className={`flex items-center gap-1.5 px-3 h-8 rounded text-xs font-medium cursor-pointer ${
                          isPlaying ? 'bg-rose-600/90' : 'bg-stone-200 text-stone-950 font-semibold'
                        }`}
                      >
                        {isPlaying ? <Square className="w-3 h-3 fill-white" /> : <Play className="w-3 h-3 fill-current" />}
                        <span>{isPlaying ? '정지' : '재생'}</span>
                      </button>

                      <button
                        onClick={() => changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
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
                    fontFamily: 'var(--slide-font-family)',
                    ['--accent-color' as any]: activeAccentHex,
                    ['--accent-bg' as any]: hexToRgba(activeAccentHex, 0.12),
                    ['--accent-border' as any]: hexToRgba(activeAccentHex, 0.32),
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
                    {!isFullscreen && !isFocusReadMode && (
                      <div className="absolute top-[20px] right-[28px] z-40 pointer-events-auto flex items-center gap-2">
                        {activeSlideAnalysis?.shouldRecommendSwitch && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApplyLayoutToCurrent(activeSlideAnalysis.recommendedLayout as string);
                            }}
                            className="px-3.5 py-1.5 rounded-full bg-[#121316]/95 hover:bg-[#1a1c22] border border-[#c8a97e]/60 hover:border-[#c8a97e] text-[#c8a97e] text-xs font-semibold backdrop-blur-md shadow-xl flex items-center gap-1.5 transition-all cursor-pointer hover:scale-[1.03] active:scale-[0.98] group"
                            title={`컨텐츠 분석: ${activeSlideAnalysis.reason}\n클릭 시 '${activeSlideAnalysis.recommendedLayoutName}' 레이아웃이 즉시 적용됩니다`}
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#c8a97e] shrink-0 animate-pulse" />
                            <span>{activeSlideAnalysis.recommendedLayoutName} 추천</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#c8a97e]/20 text-[10px] font-bold group-hover:bg-[#c8a97e] group-hover:text-black transition-colors ml-0.5">
                              적용
                            </span>
                          </button>
                        )}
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
                          onInsertImage={(e) => {
                            e.stopPropagation();
                            setIsImageGalleryOpen(true);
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
                          slideIndex={currentSlideIdx}
                          totalSlides={slides.length}
                          allSlides={slides}
                          masterConfig={exportConfig.masterConfig}
                          onNavigateToSlide={changeSlideIdx}
                          transitionType="none"
                          transitionDuration={transitionDuration}
                          fontSetId={activeFontSetId}
                        />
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
                              ? { opacity: 0, x: slideDirection > 0 ? 90 : -90, y: 0, scale: 1 }
                              : exportConfig.transition === 'zoom'
                              ? { opacity: 0, scale: 0.95, x: 0, y: 0 }
                              : exportConfig.transition === 'rise'
                              ? { opacity: 0, y: 22, x: 0, scale: 1 }
                              : exportConfig.transition === 'flip'
                              ? { opacity: 0, rotateY: slideDirection > 0 ? 32 : -32, scale: 0.95 }
                              : exportConfig.transition === 'blur'
                              ? { opacity: 0, filter: 'blur(12px)', scale: 0.98 }
                              : exportConfig.transition === 'stack'
                              ? { opacity: 0, y: slideDirection > 0 ? 40 : -40, scale: 0.92 }
                              : exportConfig.transition === 'fade'
                              ? { opacity: 0, x: 0, y: 0, scale: 1 }
                              : { opacity: 1, x: 0, y: 0, scale: 1 }
                          }
                          animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotateY: 0, filter: 'blur(0px)' }}
                          exit={
                            exportConfig.transition === 'slide'
                              ? { opacity: 0, x: slideDirection > 0 ? -90 : 90, y: 0, scale: 1 }
                              : exportConfig.transition === 'zoom'
                              ? { opacity: 0, scale: 1.04, x: 0, y: 0 }
                              : exportConfig.transition === 'rise'
                              ? { opacity: 0, y: -22, x: 0, scale: 1 }
                              : exportConfig.transition === 'flip'
                              ? { opacity: 0, rotateY: slideDirection > 0 ? -32 : 32, scale: 0.95 }
                              : exportConfig.transition === 'blur'
                              ? { opacity: 0, filter: 'blur(12px)', scale: 1.02 }
                              : exportConfig.transition === 'stack'
                              ? { opacity: 0, y: slideDirection > 0 ? -24 : 24, scale: 0.88 }
                              : exportConfig.transition === 'fade'
                              ? { opacity: 0, x: 0, y: 0, scale: 1 }
                              : { opacity: 1, x: 0, y: 0, scale: 1 }
                          }
                          transition={{
                            duration: transitionDuration,
                            ease: [0.16, 1, 0.3, 1]
                          }}
                          style={{
                            perspective: '1200px',
                            transformStyle: 'preserve-3d'
                          }}
                          className="absolute inset-0"
                        >
                          <SlideRenderer 
                            slide={activeSlide} 
                            currentTheme={currentTheme}
                            slideIndex={currentSlideIdx}
                            totalSlides={slides.length}
                            allSlides={slides}
                            masterConfig={exportConfig.masterConfig}
                            onNavigateToSlide={changeSlideIdx}
                            transitionType={exportConfig.transition}
                            transitionDuration={transitionDuration}
                            fontSetId={activeFontSetId}
                          />
                          <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-end text-[14px] opacity-35 tracking-[0.25em] font-mono pointer-events-none select-none uppercase">
                            <span>{String(currentSlideIdx + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}</span>
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    )}

                    {/* Transition Indicator */}
                    <AnimatePresence>
                      {showTransitionIndicator && exportConfig.transition !== 'none' && (
                        <motion.div
                          key={`trans-indicator-${currentSlideIdx}-${exportConfig.transition}`}
                          initial={{ opacity: 0, y: 14, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.95 }}
                          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute bottom-[54px] left-1/2 -translate-x-1/2 z-40 pointer-events-none select-none"
                        >
                          <div className="flex items-center gap-3 px-5 py-2 rounded-full bg-[#0c0d10]/90 backdrop-blur-2xl border border-white/[0.14] shadow-[0_12px_36px_rgba(0,0,0,0.7),0_1px_2px_rgba(255,255,255,0.06)] font-mono text-[16px] text-stone-200">
                            <TransitionVisualIcon type={exportConfig.transition} className="w-5 h-5 text-[#c8a97e] shrink-0" />
                            {exportConfig.transition === 'fade' && (
                              <>
                                <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">FADE</span>
                                <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                                <span className="text-stone-400 text-[14px] tracking-wider">{transitionDuration.toFixed(2)}s DISSOLVE</span>
                              </>
                            )}
                            {exportConfig.transition === 'slide' && (
                              <>
                                <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">SLIDE</span>
                                <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                                <span className="text-stone-400 text-[14px] tracking-wider">
                                  {slideDirection > 0 ? 'NEXT →' : '← PREV'} {transitionDuration.toFixed(2)}s SQUARE MOTION
                                </span>
                              </>
                            )}
                            {exportConfig.transition === 'zoom' && (
                              <>
                                <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">ZOOM</span>
                                <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                                <span className="text-stone-400 text-[14px] tracking-wider">{transitionDuration.toFixed(2)}s CIRCLE SCALE</span>
                              </>
                            )}
                            {exportConfig.transition === 'rise' && (
                              <>
                                <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">RISE</span>
                                <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                                <span className="text-stone-400 text-[14px] tracking-wider">{transitionDuration.toFixed(2)}s ELEVATION</span>
                              </>
                            )}
                            {exportConfig.transition === 'flip' && (
                              <>
                                <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">3D FLIP</span>
                                <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                                <span className="text-stone-400 text-[14px] tracking-wider">{transitionDuration.toFixed(2)}s 3D REVOLVE</span>
                              </>
                            )}
                            {exportConfig.transition === 'blur' && (
                              <>
                                <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">BLUR</span>
                                <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                                <span className="text-stone-400 text-[14px] tracking-wider">{transitionDuration.toFixed(2)}s APERTURE FOCUS</span>
                              </>
                            )}
                            {exportConfig.transition === 'stack' && (
                              <>
                                <span className="font-semibold tracking-[0.2em] text-[#f5ede0]">STACK</span>
                                <span className="w-1 h-1 rounded-full bg-white/20 shrink-0" />
                                <span className="text-stone-400 text-[14px] tracking-wider">{transitionDuration.toFixed(2)}s CARD DECK</span>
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

              {/* Focus Read Mode Minimal Floating Bar */}
              {isFocusReadMode && !isFullscreen && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#121316]/90 backdrop-blur-xl border border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.6)] text-xs text-stone-200 animate-in fade-in slide-in-from-bottom-2 duration-200">
                  <span className="flex items-center gap-1.5 text-[#c8a97e] font-medium mr-1 pl-1 select-none">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>집중 읽기</span>
                  </span>
                  <div className="h-3.5 w-px bg-white/15" />
                  <div className="flex items-center gap-1 font-mono text-[11px] px-1 text-stone-400 select-none">
                    <span className="text-stone-200 font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
                    <span>/</span>
                    <span>{String(slides.length).padStart(2, '0')}</span>
                  </div>
                  <div className="h-3.5 w-px bg-white/15" />
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => changeSlideIdx(prev => Math.max(0, prev - 1))}
                      disabled={currentSlideIdx === 0}
                      className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer"
                      title="이전 슬라이드 (←)"
                      aria-label="이전 슬라이드"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
                      disabled={currentSlideIdx === slides.length - 1}
                      className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 disabled:opacity-25 flex items-center justify-center transition-colors cursor-pointer"
                      title="다음 슬라이드 (→)"
                      aria-label="다음 슬라이드"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="h-3.5 w-px bg-white/15" />
                  <button
                    onClick={toggleFocusReadMode}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-stone-300 hover:text-white transition-colors cursor-pointer"
                    title="집중 읽기 모드 종료 (ESC 또는 R)"
                  >
                    종료 (ESC)
                  </button>
                </div>
              )}

            </div>

            {/* Progress bar */}
            {!isFocusReadMode && (
              <div className="w-full h-0.5 bg-white/[0.04] relative overflow-hidden shrink-0">
                <div 
                  className="h-full bg-[#c8a97e] transition-all duration-200 ease-out"
                  style={{ width: `${slides.length > 0 ? ((currentSlideIdx + 1) / slides.length) * 100 : 0}%` }}
                />
              </div>
            )}

            {/* Persistent Bottom Control Dock */}
            {!isFullscreen && !isFocusReadMode && (
              <BottomDock
                slides={slides}
                onSelectSlide={changeSlideIdx}
                onAddSlide={handleAddSlide}
                onAddSlideAfter={handleAddSlideAfter}
                onDuplicateSlide={handleDuplicateSlide}
                onDeleteSlide={handleDeleteSlide}
                onMoveSlideUp={handleMoveSlideUp}
                onMoveSlideDown={handleMoveSlideDown}
                draggedIdx={draggedIdx}
                dragOverIdx={dragOverIdx}
                handleDragStart={handleDragStart}
                handleDragOver={handleDragOver}
                handleDragEnd={handleDragEnd}
                handleDrop={handleDrop}
                onOpenAgendaGenerator={() => setIsAgendaGeneratorOpen(true)}
                isSlidesDrawerOpen={isSlidesDrawerOpen}
                onToggleSlidesDrawer={setIsSlidesDrawerOpen}
                currentFontSetId={activeFontSetId}
                onChangeFontSet={handleChangeFontSet}
                currentThemeId={exportConfig.themeId}
                onChangeTheme={handleChangeTheme}
                customAccentColor={customAccentColor || undefined}
                onChangeAccentColor={handleChangeAccentColor}
                customThemes={customThemes}
                onOpenCustomThemeModal={handleOpenCustomThemeModal}
                onDeleteCustomTheme={handleDeleteCustomTheme}
                activeSlide={activeSlide}
                onApplyLayoutToCurrent={handleApplyLayoutToCurrent}
                onAutoOptimizeAll={handleAutoOptimizeAllSlides}
                onInsertIcon={handleInsertIconToCurrentSlide}
                onInsertImage={handleInsertImageToCurrentSlide}
                isImageDrawerOpen={isImageGalleryOpen}
                onToggleImageDrawer={setIsImageGalleryOpen}
                currentSlideIdx={currentSlideIdx}
                slidesCount={slides.length}
                onPrevSlide={() => changeSlideIdx(prev => Math.max(0, prev - 1))}
                onNextSlide={() => changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
                timerSeconds={timerSeconds}
                isTimerRunning={isTimerRunning}
                onToggleTimer={toggleTimer}
                onResetTimer={resetTimer}
                formatTimer={formatTimer}
                transitionEffect={exportConfig.transition}
                onChangeTransitionEffect={(effect) => {
                  setExportConfig(prev => ({ ...prev, transition: effect }));
                }}
                transitionDuration={transitionDuration}
                onChangeTransitionDuration={handleChangeTransitionDuration}
                saveStatus={saveStatus}
                onOpenShortcuts={() => setIsShortcutsOpen(true)}
                isPlaying={isPlaying}
                onTogglePlay={togglePlay}
                onOpenExporter={() => setIsExportModalOpen(true)}
                onToggleFullscreen={toggleFullscreen}
              />
            )}

          </div>

        </main>

        {/* Modal Hub - cleanly encapsulates all modal dialogues */}
        <ModalHub
          showHtmlPreview={showHtmlPreview}
          onCloseHtmlPreview={() => setShowHtmlPreview(false)}
          generatedHtml={generatedHtml}
          onDownloadHtmlFile={handleDownloadFile}
          showPrompterModal={showPrompterModal}
          onClosePrompter={() => setShowPrompterModal(false)}
          slides={slides}
          currentSlideIdx={currentSlideIdx}
          onSelectSlide={changeSlideIdx}
          markdown={markdown}
          onUpdateMarkdown={setMarkdown}
          timerSeconds={timerSeconds}
          isTimerRunning={isTimerRunning}
          onToggleTimer={toggleTimer}
          onResetTimer={resetTimer}
          formatTimer={formatTimer}
          isExportModalOpen={isExportModalOpen}
          onCloseExportModal={() => setIsExportModalOpen(false)}
          onCopyHtml={handleCopyCode}
          isCopiedHtml={copied}
          onOpenSimulator={() => setShowHtmlPreview(true)}
          onExportPdf={handleExportToPdf}
          isExportingPdf={isExportingPdf}
          pdfProgress={pdfProgress}
          onPrintVectorPdf={handlePrintVectorPdf}
          onDownloadMarkdown={handleDownloadRawMarkdown}
          docTitle={docTitle}
          isShortcutsOpen={isShortcutsOpen}
          onCloseShortcuts={() => setIsShortcutsOpen(false)}
          isLegalModalOpen={isLegalModalOpen}
          onCloseLegalModal={() => setIsLegalModalOpen(false)}
          isVaultSetupModalOpen={isVaultSetupModalOpen}
          onCloseVaultSetup={() => setIsVaultSetupModalOpen(false)}
          onPinConfigured={handlePinConfigured}
          onSessionLocked={handleLockSession}
          onToast={addToast}
          isOnboardingOpen={isOnboardingOpen}
          onCloseOnboarding={() => setIsOnboardingOpen(false)}
          onOpenVaultSetup={() => setIsVaultSetupModalOpen(true)}
          onOpenLegalNotice={() => setIsLegalModalOpen(true)}
          isVaultLockedState={isVaultLockedState}
          onUnlockVault={handleUnlockVault}
          isAgendaGeneratorOpen={isAgendaGeneratorOpen}
          onCloseAgendaGenerator={() => setIsAgendaGeneratorOpen(false)}
          onApplyTocSlide={handleApplyGeneratedToc}
          toasts={toasts}
          onDismissToast={dismissToast}
        />

        {/* Custom Theme Creation & Edit Modal */}
        <CustomThemeModal
          isOpen={isCustomThemeModalOpen}
          onClose={() => {
            setIsCustomThemeModalOpen(false);
            setEditingCustomTheme(null);
          }}
          onSaveTheme={handleSaveCustomTheme}
          onDeleteTheme={handleDeleteCustomTheme}
          editingTheme={editingCustomTheme}
          currentFontSetId={activeFontSetId}
          onChangeFontSet={handleChangeFontSet}
        />

      </div>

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
            pointerEvents: 'none',
            ['--accent-color' as any]: activeAccentHex,
            ['--accent-bg' as any]: hexToRgba(activeAccentHex, 0.12),
            ['--accent-border' as any]: hexToRgba(activeAccentHex, 0.32),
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
                masterConfig={exportConfig.masterConfig}
                fontSetId={activeFontSetId}
              />
            </div>
          ))}
        </div>
      )}

      {/* Vector Print Deck (Active only during native browser print via CSS @media print) */}
      <div 
        className="vector-print-stage hidden" 
        aria-hidden="true"
        style={{
          ['--accent-color' as any]: activeAccentHex,
          ['--accent-bg' as any]: hexToRgba(activeAccentHex, 0.12),
          ['--accent-border' as any]: hexToRgba(activeAccentHex, 0.32),
        }}
      >
        {slides.map((slide, sIdx) => (
          <div key={sIdx} className="vector-print-slide">
            <SlideRenderer 
              slide={slide} 
              currentTheme={currentTheme} 
              slideIndex={sIdx}
              totalSlides={slides.length}
              masterConfig={exportConfig.masterConfig}
              fontSetId={activeFontSetId}
            />
          </div>
        ))}
      </div>
    </>
  );
}
