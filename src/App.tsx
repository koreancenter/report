import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  Play, 
  Square, 
  ChevronLeft, 
  ChevronRight, 
  Minimize2,
  Clock,
  Scan,
  BookOpen,
  ClipboardPaste
} from 'lucide-react';
import { Header } from './components/Header';
import { LeftSidebar, SidebarViewMode } from './components/LeftSidebar';
import { SlideRenderer } from './components/SlideRenderer';
import { Viewer } from './components/Viewer';
import { BottomDock, TransitionVisualIcon } from './components/BottomDock';
import { ModalHub } from './components/ModalHub';
import { ToastMessage, ToastContainer } from './components/Toast';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { LegalNoticeModal, LegalTabKey } from './components/LegalNoticeModal';
import {
  isVaultPinSet,
  isLocalSessionLoggedOut,
  lockVaultSession,
  logoutLocalSession,
  unlockVaultSession,
  getLocalAccountProfile,
  LocalAccountProfile,
} from './utils/vaultCrypto';
import { motion, AnimatePresence } from 'motion/react';
import { SLIDE_THEMES, generateSingleHtmlCode } from './exporter';
import { ExporterConfig, ThemeId, CuratedFontSetId, SlideTheme } from './types';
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
import { autoOptimizeAllSlides } from './utils/slideContentAnalyzer';
import {
  updateSlideTextInMarkdown,
  SlideTextFieldHint,
} from './utils/slideUtils';
import {
  StudioThemeId,
  STUDIO_THEMES,
  loadStudioTheme,
  saveStudioTheme,
  applyStudioThemeToRoot,
  getStudioThemeFromSlideThemeId,
} from './utils/studioTheme';
import {
  MissionSecurityConfig,
  DEFAULT_MISSION_SECURITY_CONFIG,
  loadMissionSecurityConfig,
  saveMissionSecurityConfig,
  applyMissionSecurityToSlides,
  applyMissionSecurityToText,
  applyMissionSecurityToMasterConfig,
  scanSecurityMatches,
  scrubEmbeddedImagesExifInMarkdown,
  generateNeutralSlug,
  ExportPasscodeConfig,
  encryptHtmlForPasscode,
} from './utils/missionSecurity';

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

  // 1-B. Vault Startup, Login, Guest & Logout Session Gating (evaluated first for strict storage isolation)
  const isPinSetInitial = isVaultPinSet();
  const [isVaultLockedState, setIsVaultLockedState] = useState<boolean>(
    () => isPinSetInitial || isLocalSessionLoggedOut()
  );
  const [isPinSetState, setIsPinSetState] = useState<boolean>(isPinSetInitial);
  const [localAccountState, setLocalAccountState] = useState<LocalAccountProfile | null>(() =>
    getLocalAccountProfile()
  );
  // Strictly in-memory Guest Mode (never persisted to sessionStorage/localStorage)
  const [isGuestSession, setIsGuestSession] = useState<boolean>(false);
  const [gateRequestedTab, setGateRequestedTab] = useState<'login' | 'create' | null>(null);
  const [legalInitialTab, setLegalInitialTab] = useState<LegalTabKey>('privacy');

  const hasAccountOrPin = Boolean(localAccountState) || isPinSetState;
  const isAuthenticated = (hasAccountOrPin && !isVaultLockedState) || isGuestSession;
  const isSandboxMode = !isAuthenticated || isGuestSession;

  // 2. Sidebar visibility (Zen Focus Mode), Focus Mode, Active Editing Dimming & Resizable Width (+20% expanded base)
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [sidebarMode, setSidebarMode] = useState<SidebarViewMode>('outline');
  const [isFocusReadMode, setIsFocusReadMode] = useState<boolean>(false);
  const [isEditingText, setIsEditingText] = useState<boolean>(false);
  const [sidebarCustomWidth, setSidebarCustomWidth] = useState<number | null>(() => {
    if (isSandboxMode) return null;
    try {
      const saved = localStorage.getItem('slideos_sidebar_width');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed) && parsed >= 384 && parsed <= 640) {
          return parsed;
        }
      }
    } catch (_) {}
    return null;
  });
  const [isResizingSidebar, setIsResizingSidebar] = useState<boolean>(false);

  const handleSelectSidebarMode = useCallback((mode: SidebarViewMode) => {
    setIsSidebarOpen(true);
    setSidebarMode(mode);
  }, []);

  const handleStartSidebarResize = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const asideEl = (e.currentTarget.parentElement as HTMLElement | null);
    const startWidth = asideEl ? asideEl.getBoundingClientRect().width : (sidebarCustomWidth ?? 428);
    setIsResizingSidebar(true);

    const onMouseMove = (moveEvt: MouseEvent) => {
      const maxAllowed = Math.min(640, Math.max(460, Math.floor(window.innerWidth * 0.48)));
      const nextWidth = Math.round(Math.min(maxAllowed, Math.max(384, startWidth + (moveEvt.clientX - startX))));
      setSidebarCustomWidth(nextWidth);
    };

    const onMouseUp = () => {
      setIsResizingSidebar(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      setSidebarCustomWidth((latest) => {
        if (latest !== null && !isSandboxMode) {
          try {
            localStorage.setItem('slideos_sidebar_width', String(latest));
          } catch (_) {}
        }
        return latest;
      });
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [sidebarCustomWidth, isSandboxMode]);

  const handleResetSidebarWidth = useCallback(() => {
    setSidebarCustomWidth(null);
    if (!isSandboxMode) {
      try {
        localStorage.removeItem('slideos_sidebar_width');
      } catch (_) {}
    }
  }, [isSandboxMode]);

  const toggleFocusReadMode = useCallback(() => {
    const nextMode = !isFocusReadMode;
    setIsFocusReadMode(nextMode);
    if (nextMode) {
      setIsEditingText(false);
    }
    addToast(
      'info',
      nextMode 
        ? '집중 모드가 활성화되었습니다. 캔버스 외 도구가 숨겨집니다. (ESC 또는 R로 복귀)'
        : '집중 모드가 종료되었습니다.',
      '집중 모드'
    );
  }, [isFocusReadMode, addToast]);

  // 3. Slide Deck State (Modular Hook - strictly sandboxed unless authenticated & non-guest)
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
  } = useSlideDeck({ onToast: addToast, isSandbox: isSandboxMode });

  const [isTableSortable, setIsTableSortable] = useState<boolean>(false);

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<string>('');

  // Transition Animation Duration state (seconds)
  const [transitionDuration, setTransitionDuration] = useState<number>(() => {
    if (isSandboxMode) return 0.3;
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
    if (!isSandboxMode) {
      try {
        localStorage.setItem('atelier_slide_transition_duration', String(clamped));
      } catch (_) {}
    }
  }, [isSandboxMode]);

  // App-wide UI Font Scale (60+ accessibility zoom slider: 0.90 ~ 1.45)
  const [uiFontScale, setUiFontScale] = useState<number>(() => {
    if (isSandboxMode) return 1;
    try {
      const saved = localStorage.getItem('slideos_ui_font_scale');
      if (saved) {
        const parsed = parseFloat(saved);
        if (!Number.isNaN(parsed)) {
          return Math.min(1.45, Math.max(0.9, parsed));
        }
      }
    } catch (_) {}
    return 1;
  });

  const handleChangeUiFontScale = useCallback((nextScale: number) => {
    const clamped = Math.round(Math.min(1.45, Math.max(0.9, nextScale)) * 100) / 100;
    setUiFontScale(clamped);
    if (!isSandboxMode) {
      try {
        localStorage.setItem('slideos_ui_font_scale', String(clamped));
      } catch (_) {}
    }
  }, [isSandboxMode]);

  useEffect(() => {
    document.documentElement.style.setProperty('--ui-font-scale', String(uiFontScale));
  }, [uiFontScale]);

  // Active Dynamic Color Accent (Palette Harmony Selector)
  const [customAccentColor, setCustomAccentColor] = useState<string | null>(() => {
    if (isSandboxMode) return null;
    try {
      return localStorage.getItem('atelier_slide_accent_color') || null;
    } catch (_) {
      return null;
    }
  });

  // Global 5-Theme Editorial State (spring | summer | autumn | winter | bw)
  const [studioThemeId, setStudioThemeId] = useState<StudioThemeId>(() =>
    isSandboxMode ? 'bw' : loadStudioTheme()
  );
  const [previewStudioThemeId, setPreviewStudioThemeId] = useState<StudioThemeId | null>(null);
  const effectiveStudioThemeId = previewStudioThemeId || studioThemeId;
  const effectiveStudioThemeDef = STUDIO_THEMES[effectiveStudioThemeId] || STUDIO_THEMES.bw;

  // 4. Export & Theme config
  const [exportConfig, setExportConfig] = useState<ExporterConfig>(() => {
    if (isSandboxMode) {
      return {
        themeId: STUDIO_THEMES.bw.slideThemeId,
        customAccentColor: undefined,
        fontSetId: 'editorial-minimal',
        transition: 'none',
        transitionDuration: 0.3,
        animationSpeed: 'normal',
        includeNavigation: true,
        slideIndicator: true,
        presenterNotes: false
      };
    }
    const initialStudioTheme = STUDIO_THEMES[loadStudioTheme()] || STUDIO_THEMES.bw;
    let savedTheme: ThemeId = initialStudioTheme.slideThemeId;
    let savedAccent: string | undefined = undefined;
    let savedDuration = 0.3;
    try {
      savedTheme = (localStorage.getItem('atelier_slide_theme_id') as ThemeId) || initialStudioTheme.slideThemeId;
      savedAccent = localStorage.getItem('atelier_slide_accent_color') || undefined;
      const d = localStorage.getItem('atelier_slide_transition_duration');
      if (d) savedDuration = parseFloat(d);
    } catch (_) {}
    return {
      themeId: savedTheme,
      customAccentColor: savedAccent,
      fontSetId: 'editorial-minimal',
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
    if (isSandboxMode) return 'editorial-minimal';
    try {
      return (localStorage.getItem('atelier_slide_font_set') as CuratedFontSetId) || 'editorial-minimal';
    } catch {
      return 'editorial-minimal';
    }
  });

  useEffect(() => {
    applyCuratedTypography(activeFontSetId);
  }, [activeFontSetId]);

  // 4-B. Custom Themes State & Storage (strictly empty & in-memory in sandbox)
  const [customThemes, setCustomThemes] = useState<CustomThemeData[]>(() =>
    isSandboxMode ? [] : loadCustomThemes()
  );
  const [isCustomThemeModalOpen, setIsCustomThemeModalOpen] = useState(false);
  const [editingCustomTheme, setEditingCustomTheme] = useState<CustomThemeData | null>(null);

  // 4-C. Mission Security Masking State & Passcode State (strictly default in sandbox)
  const [securityConfig, setSecurityConfig] = useState<MissionSecurityConfig>(() =>
    isSandboxMode ? { ...DEFAULT_MISSION_SECURITY_CONFIG } : loadMissionSecurityConfig()
  );
  const [exportPasscodeConfig, setExportPasscodeConfig] = useState<ExportPasscodeConfig>({
    enabled: false,
    passcode: '',
    hint: '',
  });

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
    syncEdgeToEdgeFromStorage,
    showFullscreenHud,
    handleStageMouseMove,
    toggleFullscreen,
    resizeSlides
  } = useResponsiveViewport({
    isSidebarOpen: isSidebarOpen && !isFocusReadMode,
    isSandbox: isSandboxMode,
    onToast: addToast
  });

  // Re-scale canvas when Focus Read Mode, UI Font Scale, or Sidebar Width changes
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
  }, [isFocusReadMode, uiFontScale, sidebarCustomWidth, resizeSlides]);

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
    isMissionSecurityOpen,
    setIsMissionSecurityOpen,
    isOnboardingOpen,
    setIsOnboardingOpen,
    closeAllModals
  } = useStudioModals();

  const [isSlidesDrawerOpen, setIsSlidesDrawerOpen] = useState(false);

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

  const handleInlineEditSlideText = useCallback(
    (oldText: string, newText: string, fieldHint?: SlideTextFieldHint) => {
      setMarkdown((prev) =>
        updateSlideTextInMarkdown(prev, currentSlideIdx, oldText, newText, fieldHint)
      );
    },
    [currentSlideIdx, setMarkdown]
  );

  // 8. Session Transition Helpers (Sandbox Isolation vs Hydrated Owner Storage)
  const handleOpenLegalNotice = useCallback(
    (tab: LegalTabKey = 'privacy') => {
      setLegalInitialTab(tab);
      setIsLegalModalOpen(true);
    },
    [setIsLegalModalOpen]
  );

  const resetWorkspaceToSandbox = useCallback(() => {
    enterGuestSandbox();
    setSidebarCustomWidth(null);
    setTransitionDuration(0.3);
    setUiFontScale(1);
    setCustomAccentColor(null);
    setStudioThemeId('bw');
    setPreviewStudioThemeId(null);
    setActiveFontSetId('editorial-minimal');
    setExportConfig({
      themeId: STUDIO_THEMES.bw.slideThemeId,
      customAccentColor: undefined,
      fontSetId: 'editorial-minimal',
      transition: 'none',
      transitionDuration: 0.3,
      animationSpeed: 'normal',
      includeNavigation: true,
      slideIndicator: true,
      presenterNotes: false,
    });
    setCustomThemes([]);
    setSecurityConfig({ ...DEFAULT_MISSION_SECURITY_CONFIG });
    setExportPasscodeConfig({ enabled: false, passcode: '', hint: '' });
    syncEdgeToEdgeFromStorage(true);
  }, [enterGuestSandbox, syncEdgeToEdgeFromStorage]);

  const hydrateWorkspaceFromStorage = useCallback(() => {
    reloadFromStorage();
    try {
      const savedWidth = localStorage.getItem('slideos_sidebar_width');
      if (savedWidth) {
        const parsed = parseInt(savedWidth, 10);
        setSidebarCustomWidth(!Number.isNaN(parsed) && parsed >= 384 && parsed <= 640 ? parsed : null);
      } else {
        setSidebarCustomWidth(null);
      }
    } catch {
      setSidebarCustomWidth(null);
    }

    const loadedStudioTheme = loadStudioTheme();
    const studioDef = STUDIO_THEMES[loadedStudioTheme] || STUDIO_THEMES.bw;
    setStudioThemeId(loadedStudioTheme);
    setPreviewStudioThemeId(null);

    let savedSlideTheme: ThemeId = studioDef.slideThemeId;
    let savedAccent: string | null = null;
    let savedDuration = 0.3;
    let savedFontSet: CuratedFontSetId = 'editorial-minimal';
    let savedFontScale = 1;
    try {
      savedSlideTheme = (localStorage.getItem('atelier_slide_theme_id') as ThemeId) || studioDef.slideThemeId;
      savedAccent = localStorage.getItem('atelier_slide_accent_color') || null;
      const d = localStorage.getItem('atelier_slide_transition_duration');
      if (d) savedDuration = parseFloat(d);
      savedFontSet = (localStorage.getItem('atelier_slide_font_set') as CuratedFontSetId) || 'editorial-minimal';
      const s = localStorage.getItem('slideos_ui_font_scale');
      if (s) {
        const parsedScale = parseFloat(s);
        if (!Number.isNaN(parsedScale)) {
          savedFontScale = Math.min(1.45, Math.max(0.9, parsedScale));
        }
      }
    } catch (_) {}

    setTransitionDuration(savedDuration);
    setUiFontScale(savedFontScale);
    setCustomAccentColor(savedAccent);
    setActiveFontSetId(savedFontSet);
    setExportConfig(prev => ({
      ...prev,
      themeId: savedSlideTheme,
      customAccentColor: savedAccent || undefined,
      fontSetId: savedFontSet,
      transitionDuration: savedDuration,
    }));
    setCustomThemes(loadCustomThemes());
    setSecurityConfig(loadMissionSecurityConfig());
    setExportPasscodeConfig({ enabled: false, passcode: '', hint: '' });
    syncEdgeToEdgeFromStorage(false);
  }, [reloadFromStorage, syncEdgeToEdgeFromStorage]);

  // Re-scale canvas when workspace mounts or layout parameters change
  useEffect(() => {
    if (!isAuthenticated) return;
    resizeSlides();
    const t1 = setTimeout(resizeSlides, 60);
    const t2 = setTimeout(resizeSlides, 180);
    const t3 = setTimeout(resizeSlides, 320);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isAuthenticated, isFocusReadMode, uiFontScale, sidebarCustomWidth, resizeSlides]);

  const handleEnterGuest = useCallback(() => {
    closeAllModals();
    setIsCustomThemeModalOpen(false);
    resetWorkspaceToSandbox();
    setIsGuestSession(true);
    addToast(
      'info',
      '게스트 체험 모드로 입장했습니다. 편집 내용은 브라우저에 저장되지 않습니다.',
      '게스트 체험 모드'
    );
  }, [closeAllModals, resetWorkspaceToSandbox, addToast]);

  const handleUnlockVault = useCallback(() => {
    unlockVaultSession();
    setIsGuestSession(false);
    setIsVaultLockedState(false);
    const nextPinSet = isVaultPinSet();
    const nextProfile = getLocalAccountProfile();
    setIsPinSetState(nextPinSet);
    setLocalAccountState(nextProfile);
    hydrateWorkspaceFromStorage();
    addToast(
      'success',
      nextProfile
        ? `'${nextProfile.accountName}' 로컬 계정으로 로그인되었습니다.`
        : 'Report M 세션 잠금이 해제되었습니다.',
      '로그인 완료'
    );
  }, [hydrateWorkspaceFromStorage, addToast]);

  const handleLockSession = useCallback(() => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    const wasGuest = isGuestSession;
    closeAllModals();
    setIsCustomThemeModalOpen(false);
    const pinWasSet = isVaultPinSet();
    const hadAccount = Boolean(getLocalAccountProfile());

    if (!wasGuest) {
      if (pinWasSet) {
        lockVaultSession();
        setIsVaultLockedState(true);
      } else if (hadAccount) {
        logoutLocalSession();
        setIsVaultLockedState(true);
      }
    } else {
      setIsVaultLockedState(true);
    }

    setIsGuestSession(false);
    resetWorkspaceToSandbox();
    addToast(
      'info',
      wasGuest
        ? '게스트 체험이 종료되어 시작 화면으로 이동했습니다.'
        : pinWasSet
        ? '로그아웃되어 세션이 잠겼습니다. 다시 로그인해 주세요.'
        : hadAccount
        ? '로컬 계정에서 로그아웃되어 시작 화면으로 이동했습니다.'
        : '시작 화면으로 이동했습니다.',
      wasGuest ? '시작 화면 이동' : '로그아웃'
    );
  }, [isGuestSession, closeAllModals, resetWorkspaceToSandbox, addToast]);

  const handlePinConfigured = useCallback(() => {
    const nextPinSet = isVaultPinSet();
    const nextProfile = getLocalAccountProfile();
    setIsPinSetState(nextPinSet);
    setLocalAccountState(nextProfile);
    setIsGuestSession(false);

    if (!nextPinSet && !nextProfile) {
      closeAllModals();
      setIsVaultLockedState(true);
      resetWorkspaceToSandbox();
      return;
    }

    unlockVaultSession();
    try {
      localStorage.setItem('slideos_welcome_completed', 'true');
      localStorage.setItem('atelier_has_seen_onboarding', 'true');
    } catch (_) {}
    setIsVaultLockedState(false);
    hydrateWorkspaceFromStorage();
  }, [closeAllModals, resetWorkspaceToSandbox, hydrateWorkspaceFromStorage]);

  const handleSafeOpenVaultSetup = useCallback(() => {
    if (isGuestSession && hasAccountOrPin) {
      addToast(
        'info',
        '이 브라우저에 보관된 기존 로컬 계정이 있습니다. 시작 화면에서 잠금을 해제해 주세요.',
        '시작 화면으로 이동'
      );
      handleLockSession();
      return;
    }
    setIsVaultSetupModalOpen(true);
  }, [isGuestSession, hasAccountOrPin, addToast, handleLockSession, setIsVaultSetupModalOpen]);

  const handleChangeFontSet = useCallback((fontSetId: CuratedFontSetId) => {
    setActiveFontSetId(fontSetId);
    setExportConfig(prev => ({ ...prev, fontSetId }));
    applyCuratedTypography(fontSetId);
    if (!isSandboxMode) {
      try {
        localStorage.setItem('atelier_slide_font_set', fontSetId);
      } catch (_) {}
    }
  }, [isSandboxMode]);

  const handleChangeStudioTheme = useCallback((nextThemeId: StudioThemeId) => {
    setStudioThemeId(nextThemeId);
    setPreviewStudioThemeId(null);
    if (!isSandboxMode) {
      saveStudioTheme(nextThemeId);
    }
    const def = applyStudioThemeToRoot(nextThemeId);
    setCustomAccentColor(null);
    setExportConfig((prev) => ({
      ...prev,
      themeId: def.slideThemeId,
      customAccentColor: undefined,
    }));
    if (!isSandboxMode) {
      try {
        localStorage.setItem('atelier_slide_theme_id', def.slideThemeId);
        localStorage.removeItem('atelier_slide_accent_color');
      } catch (_) {}
    }
    addToast('info', `${def.displayName} 테마가 적용되었습니다.`, '스튜디오 테마');
  }, [isSandboxMode, addToast]);

  const handleChangeTheme = useCallback((themeId: ThemeId) => {
    setExportConfig(prev => ({ ...prev, themeId }));
    const matchedStudio = getStudioThemeFromSlideThemeId(themeId);
    if (matchedStudio) {
      setStudioThemeId(matchedStudio);
      if (!isSandboxMode) {
        saveStudioTheme(matchedStudio);
      }
      applyStudioThemeToRoot(matchedStudio);
    }
    if (!isSandboxMode) {
      try {
        localStorage.setItem('atelier_slide_theme_id', themeId);
      } catch (_) {}
    }
  }, [isSandboxMode]);

  const handleChangeAccentColor = useCallback((hex: string) => {
    const nextVal = hex && hex.trim() ? hex.trim() : null;
    setCustomAccentColor(nextVal);
    setExportConfig(prev => ({ ...prev, customAccentColor: nextVal || undefined }));
    try {
      if (nextVal) {
        if (!isSandboxMode) {
          localStorage.setItem('atelier_slide_accent_color', nextVal);
        }
        addToast('info', `슬라이드 강조 톤이 '${nextVal}'(으)로 적용되었습니다.`, '컬러 팔레트');
      } else {
        if (!isSandboxMode) {
          localStorage.removeItem('atelier_slide_accent_color');
        }
        addToast('info', '테마 고유 기본 악센트 컬러로 복원되었습니다.', '기본 톤 복원');
      }
    } catch (_) {}
  }, [isSandboxMode, addToast]);

  // 12. Keyboard Shortcuts & Wheel Listeners (Streamlined via useSlideHotkeys Hook)
  useSlideHotkeys({
    enabled: isAuthenticated,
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
    toggleFocusReadMode,
    onPasteCopiedObject:
      copiedSlideObject && !isFullscreen && !isPlaying && !securityConfig.enabled
        ? () => handlePasteSlideObject()
        : undefined,
  });

  // File import
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    if (isSandboxMode) {
      const guestTheme: CustomThemeData = {
        id: existingId || `guest-theme-${Date.now()}`,
        name: data.name,
        bgHex: data.bgHex,
        cardHex: data.cardHex,
        textHex: data.textHex,
        accentHex: data.accentHex,
        recommendedFontSetId: data.recommendedFontSetId,
        createdAt: Date.now(),
      };
      setCustomThemes((prev) => {
        const exists = prev.some((t) => t.id === guestTheme.id);
        return exists ? prev.map((t) => (t.id === guestTheme.id ? guestTheme : t)) : [guestTheme, ...prev];
      });
      handleChangeTheme(guestTheme.id as ThemeId);
      if (applyFontSet && data.recommendedFontSetId) {
        handleChangeFontSet(data.recommendedFontSetId);
      }
      addToast('info', `'${guestTheme.name}' 테마가 게스트 체험 세션에 임시 적용되었습니다.`, '임시 테마 적용');
      return;
    }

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
  }, [isSandboxMode, handleChangeTheme, handleChangeFontSet, addToast]);

  const handleDeleteCustomTheme = useCallback((id: string) => {
    if (isSandboxMode) {
      setCustomThemes((prev) => prev.filter((t) => t.id !== id));
      if (exportConfig.themeId === id) {
        handleChangeTheme('sejong-editorial');
      }
      addToast('info', '임시 커스텀 테마가 삭제되었습니다.', '테마 삭제');
      return;
    }
    deleteCustomTheme(id);
    const updated = loadCustomThemes();
    setCustomThemes(updated);
    if (exportConfig.themeId === id) {
      handleChangeTheme('sejong-editorial');
    }
    addToast('info', '커스텀 테마가 삭제되었습니다.', '테마 삭제');
  }, [isSandboxMode, exportConfig.themeId, handleChangeTheme, addToast]);

  // 13. Standalone HTML & PDF compilation (supports live hover preview when switching global 5-theme)
  const previewSlideThemeId = previewStudioThemeId
    ? STUDIO_THEMES[previewStudioThemeId]?.slideThemeId
    : undefined;
  const activeCanvasThemeId = previewSlideThemeId || exportConfig.themeId;
  const baseTheme = allThemes[activeCanvasThemeId] || SLIDE_THEMES['studio-bw'];
  const currentTheme = useMemo(() => {
    return !previewStudioThemeId && customAccentColor
      ? createThemeWithCustomAccent(baseTheme, customAccentColor)
      : baseTheme;
  }, [baseTheme, customAccentColor, previewStudioThemeId]);

  useEffect(() => {
    applyStudioThemeToRoot(effectiveStudioThemeId);
  }, [effectiveStudioThemeId]);

  const handleChangeSecurityConfig = useCallback((next: MissionSecurityConfig) => {
    setSecurityConfig(next);
    if (!isSandboxMode) {
      saveMissionSecurityConfig(next);
    }
  }, [isSandboxMode]);

  const securityScanResult = useMemo(
    () => scanSecurityMatches(slides, docTitle, securityConfig),
    [slides, docTitle, securityConfig]
  );

  const handleToggleSecurityEnabled = useCallback(() => {
    setSecurityConfig((prev) => {
      const nextEnabled = !prev.enabled;
      const next = { ...prev, enabled: nextEnabled };
      if (!isSandboxMode) {
        saveMissionSecurityConfig(next);
      }
      addToast(
        nextEnabled ? 'success' : 'info',
        nextEnabled
          ? `선교 보안 마스킹이 켜졌습니다. (${securityScanResult.totalMatches}곳 보호 적용)`
          : '선교 보안 마스킹이 해제되었습니다. 원본 원고 그대로 표시됩니다.',
        nextEnabled ? '선교 보안 ON' : '선교 보안 OFF'
      );
      return next;
    });
  }, [isSandboxMode, addToast, securityScanResult.totalMatches]);

  const displaySlides = useMemo(
    () => applyMissionSecurityToSlides(slides, securityConfig),
    [slides, securityConfig]
  );

  const displayDocTitle = useMemo(
    () => applyMissionSecurityToText(docTitle, securityConfig),
    [docTitle, securityConfig]
  );

  const displayMasterConfig = useMemo(
    () => applyMissionSecurityToMasterConfig(exportConfig.masterConfig, securityConfig),
    [exportConfig.masterConfig, securityConfig]
  );

  const displayExportConfig = useMemo(
    () => ({
      ...exportConfig,
      masterConfig: displayMasterConfig,
      preventSearchIndexing: securityConfig.enabled && securityConfig.preventSearchIndexing,
    }),
    [exportConfig, displayMasterConfig, securityConfig.enabled, securityConfig.preventSearchIndexing]
  );

  const handleScrubEmbeddedExif = useCallback(async (): Promise<number> => {
    const { updatedMarkdown, scrubbedCount } = await scrubEmbeddedImagesExifInMarkdown(markdown);
    if (scrubbedCount > 0) {
      setMarkdown(updatedMarkdown);
      addToast(
        'success',
        `삽입된 이미지 ${scrubbedCount}장의 EXIF 위치·기기 메타데이터가 제거되었습니다.`,
        'EXIF 보안 세정 완료'
      );
    } else {
      addToast('info', '모든 삽입 이미지가 이미 안전한 상태입니다.', 'EXIF 점검 완료');
    }
    return scrubbedCount;
  }, [markdown, setMarkdown, addToast]);

  const activeAccentHex = customAccentColor || currentTheme.previewColors?.accent || '#B81D24';
  const activeSlide = displaySlides[currentSlideIdx];
  const activeSlideSortState =
    tableSortState && tableSortState.slideIdx === currentSlideIdx
      ? { colIdx: tableSortState.colIdx, direction: tableSortState.direction }
      : null;
  const generatedHtml = useMemo(
    () =>
      generateSingleHtmlCode(
        displaySlides,
        displayExportConfig,
        displayDocTitle || "Report M Presentation",
        activeFontSetId,
        baseTheme
      ),
    [displaySlides, displayExportConfig, displayDocTitle, activeFontSetId, baseTheme]
  );

  // Mission Security Phase 3: Zero-Knowledge Export Passcode Encryption (memory-only state declared above)
  const [encryptedHtml, setEncryptedHtml] = useState<string>('');
  const [isEncryptingHtml, setIsEncryptingHtml] = useState<boolean>(false);

  useEffect(() => {
    const cleanPass = exportPasscodeConfig.passcode.trim();
    if (!exportPasscodeConfig.enabled || cleanPass.length < 4) {
      setEncryptedHtml('');
      setIsEncryptingHtml(false);
      return;
    }

    let cancelled = false;
    setIsEncryptingHtml(true);

    const timer = window.setTimeout(async () => {
      try {
        const cipherHtml = await encryptHtmlForPasscode(generatedHtml, cleanPass, {
          hint: exportPasscodeConfig.hint,
        });
        if (!cancelled) {
          setEncryptedHtml(cipherHtml);
          setIsEncryptingHtml(false);
        }
      } catch (err) {
        console.error('Export encryption error:', err);
        if (!cancelled) {
          setEncryptedHtml('');
          setIsEncryptingHtml(false);
        }
      }
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [exportPasscodeConfig.enabled, exportPasscodeConfig.passcode, exportPasscodeConfig.hint, generatedHtml]);

  const isPasscodeEncryptionActive =
    exportPasscodeConfig.enabled && exportPasscodeConfig.passcode.trim().length >= 4;
  const effectiveExportHtml =
    isPasscodeEncryptionActive && encryptedHtml ? encryptedHtml : generatedHtml;

  const handleCopyCode = useCallback(async () => {
    if (exportPasscodeConfig.enabled && (!isPasscodeEncryptionActive || isEncryptingHtml || !encryptedHtml)) {
      addToast('error', '열람 비밀번호(4자 이상) 암호화가 완료된 뒤 복사할 수 있습니다.');
      return;
    }
    try {
      await navigator.clipboard.writeText(effectiveExportHtml);
      setCopied(true);
      addToast(
        'success',
        isPasscodeEncryptionActive
          ? 'AES-256-GCM 암호화가 적용된 HTML 코드가 복사되었습니다.'
          : '단일 배포용 HTML 코드가 클립보드에 복사되었습니다.',
        '코드 복사'
      );
      setTimeout(() => setCopied(false), 2400);
    } catch (_) {
      addToast('error', '클립보드 복사 중 오류가 발생했습니다.');
    }
  }, [effectiveExportHtml, exportPasscodeConfig.enabled, isPasscodeEncryptionActive, isEncryptingHtml, encryptedHtml, addToast]);

  const handleDownloadFile = useCallback(() => {
    if (exportPasscodeConfig.enabled && (!isPasscodeEncryptionActive || isEncryptingHtml || !encryptedHtml)) {
      addToast('error', '열람 비밀번호(4자 이상) 암호화가 완료된 뒤 다운로드할 수 있습니다.');
      return;
    }
    try {
      const blob = new Blob([effectiveExportHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const downloadFilename =
        securityConfig.enabled || isPasscodeEncryptionActive
          ? `${generateNeutralSlug(displayDocTitle)}.html`
          : 'index.html';
      link.href = url;
      link.download = downloadFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      addToast(
        'success',
        isPasscodeEncryptionActive
          ? `${downloadFilename} (AES-256-GCM 암호화 적용) 다운로드가 시작되었습니다.`
          : `${downloadFilename} 다운로드가 시작되었습니다.`,
        '배포 파일 생성'
      );
    } catch (_) {
      addToast('error', '다운로드 생성 중 오류가 발생했습니다.');
    }
  }, [
    effectiveExportHtml,
    exportPasscodeConfig.enabled,
    isPasscodeEncryptionActive,
    isEncryptingHtml,
    encryptedHtml,
    securityConfig.enabled,
    displayDocTitle,
    addToast,
  ]);

  const handleExportToPdf = useCallback(async () => {
    if (displaySlides.length === 0) return;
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

      for (let i = 0; i < displaySlides.length; i++) {
        setPdfProgress(`슬라이드 캡처 렌더링 중... (${i + 1}/${displaySlides.length})`);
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
      const cleanTitle = (displaySlides[0]?.title || 'Report_M_Presentation').replace(/[\s\/:*?"<>|]/g, '_');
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
  }, [displaySlides, addToast]);

  const handlePrintVectorPdf = useCallback(() => {
    window.print();
  }, []);

  const isViewerMode = window.location.pathname.startsWith('/view');
  if (isViewerMode) {
    return <Viewer markdown={markdown} themeId={exportConfig.themeId} exportConfig={exportConfig} />;
  }

  return (
    <>
      <div
        data-studio-theme={effectiveStudioThemeId}
        data-studio-tone={effectiveStudioThemeDef.tone}
        style={{
          ['--studio-sidebar-lg-w' as any]:
            sidebarCustomWidth !== null
              ? `clamp(384px, ${sidebarCustomWidth}px, min(640px, 48vw))`
              : 'clamp(428px, calc(428px * max(1, var(--ui-font-scale, 1) * 0.92)), 538px)'
        }}
        className="app-workspace-layout flex flex-col h-screen w-full bg-[var(--studio-bg)] text-[var(--studio-ink)] overflow-hidden font-sans transition-colors duration-200"
      >
        {!isAuthenticated ? (
          <>
            <WelcomeOnboardingModal
              isOpen={true}
              mode="gate"
              requestedTab={gateRequestedTab}
              onRequestedTabHandled={() => setGateRequestedTab(null)}
              onClose={() => {}}
              onOpenVaultSetup={() => setGateRequestedTab('create')}
              onOpenLegalNotice={handleOpenLegalNotice}
              onAccountConfigured={handlePinConfigured}
              onLoginExistingAccount={handleUnlockVault}
              onEnterGuest={handleEnterGuest}
              onToast={addToast}
              studioThemeId={studioThemeId}
              onChangeStudioTheme={handleChangeStudioTheme}
              localAccount={localAccountState}
              isPinSet={isPinSetState}
              uiFontScale={uiFontScale}
              onChangeUiFontScale={handleChangeUiFontScale}
            />

            <LegalNoticeModal
              isOpen={isLegalModalOpen}
              initialTab={legalInitialTab}
              onClose={() => setIsLegalModalOpen(false)}
              localAccount={localAccountState}
              isPinSet={isPinSetState}
              isUnlocked={false}
              onOpenLocalAccount={() => {
                setIsLegalModalOpen(false);
                setGateRequestedTab('create');
              }}
            />

            <ToastContainer toasts={toasts} onDismiss={dismissToast} />
          </>
        ) : (
          <>
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileImport}
              accept=".md,.txt,.markdown"
              className="hidden"
            />

            {/* 1. Main Header (hidden in Focus Mode for complete canvas immersion) */}
            {!isFocusReadMode && (
              <Header
                activeSlide={activeSlide}
                onApplyLayout={handleApplyLayoutToCurrent}
                slidesCount={slides.length}
                currentSlideIdx={currentSlideIdx}
                setCurrentSlideIdx={changeSlideIdx}
                onNewProject={handleNewProject}
                onResetMarkdown={handleResetTemplate}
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
                onOpenLegalNotice={() => handleOpenLegalNotice('privacy')}
                onOpenVaultSetup={handleSafeOpenVaultSetup}
                onOpenOnboarding={() => setIsOnboardingOpen(true)}
                onLockSession={handleLockSession}
                isPinSet={isGuestSession ? false : isPinSetState}
                localAccount={isGuestSession ? null : localAccountState}
                isGuestSession={isGuestSession}
                canCreateAccountInGuest={!hasAccountOrPin}
                onOpenImageGallery={() => setIsImageGalleryOpen(true)}
                isFocusReadMode={isFocusReadMode}
                onToggleFocusReadMode={toggleFocusReadMode}
                isDimmed={isEditingText}
                sidebarMode={sidebarMode}
                onSelectSidebarMode={handleSelectSidebarMode}
                onOpenMissionSecurity={() => setIsMissionSecurityOpen(true)}
                isMissionSecurityEnabled={securityConfig.enabled}
                studioThemeId={studioThemeId}
                onChangeStudioTheme={handleChangeStudioTheme}
                onPreviewStudioTheme={setPreviewStudioThemeId}
                uiFontScale={uiFontScale}
                onChangeUiFontScale={handleChangeUiFontScale}
              />
            )}

            {/* 2. Workspace: Left Sidebar + Center Stage */}
            <main className="flex flex-1 overflow-hidden relative bg-[var(--studio-bg)] select-none">
          
          {/* Left Sidebar with Crisp 1px Hairline Separation & Min Width (>=384px) */}
          <aside className={`relative h-full shrink-0 bg-[var(--studio-surface)] z-20 flex flex-col overflow-hidden ${
            isResizingSidebar ? '' : 'transition-all duration-300 ease-in-out'
          } ${
            (isSidebarOpen && !isFocusReadMode)
              ? 'w-[min(86vw,384px)] md:w-[384px] lg:w-[var(--studio-sidebar-lg-w)] opacity-100'
              : 'w-0 opacity-0 pointer-events-none'
          }`}>
            <div className="w-[min(86vw,384px)] md:w-[384px] lg:w-[var(--studio-sidebar-lg-w)] h-full flex flex-col overflow-hidden shrink-0">
              <LeftSidebar
                markdown={markdown}
                setMarkdown={setMarkdown}
                slides={slides}
                currentSlideIdx={currentSlideIdx}
                setCurrentSlideIdx={changeSlideIdx}
                currentThemeId={exportConfig.themeId}
                viewMode={sidebarMode}
                onChangeViewMode={setSidebarMode}
                onAddSlide={() => handleAddSlide()}
                onDuplicateSlide={(idx) => handleDuplicateSlide(idx)}
                onDeleteSlide={(idx) => handleDeleteSlide(idx)}
                onEditingFocusChange={setIsEditingText}
              />
            </div>

            {/* Interactive Sidebar Width Drag Handle (Desktop) */}
            {isSidebarOpen && !isFocusReadMode && !isFullscreen && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="사이드바 폭 조절"
                onMouseDown={handleStartSidebarResize}
                onDoubleClick={handleResetSidebarWidth}
                title="드래그하여 패널 폭 조절 (최소 384px ~ 최대 640px · 더블클릭 시 기본 폭 복원)"
                className={`hidden lg:block absolute top-0 right-0 bottom-0 w-1.5 z-20 cursor-col-resize transition-colors ${
                  isResizingSidebar
                    ? 'bg-[var(--studio-accent)]/60'
                    : 'hover:bg-[var(--studio-accent)]/35'
                }`}
              />
            )}
          </aside>

          {/* Legible Editorial Boundary Toggle Trigger */}
          {!isFullscreen && !isFocusReadMode && (
            <button
              type="button"
              onClick={() => setIsSidebarOpen(prev => !prev)}
              className={`absolute top-1/2 -translate-y-1/2 z-30 w-5 h-14 bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] border border-l-0 border-[var(--studio-border-strong)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center justify-center rounded-r-[2px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--studio-accent)] cursor-pointer group ${
                isResizingSidebar ? '' : 'transition-all duration-200'
              } ${
                isSidebarOpen ? 'left-[min(86vw,384px)] md:left-[384px] lg:left-[var(--studio-sidebar-lg-w)]' : 'left-0'
              }`}
              title={isSidebarOpen ? "사이드바 접기 (Ctrl+\\ / Cmd+\\)" : "사이드바 열기 (Ctrl+\\ / Cmd+\\)"}
              aria-label="사이드바 토글"
            >
              {isSidebarOpen ? (
                <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" strokeWidth={1.7} />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.7} />
              )}
            </button>
          )}

          {/* Center / Right Editorial Slide Stage */}
          <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative bg-[var(--studio-bg)]">

            {/* Exhibition Folio Context Strip (Unobstructed Stage Metadata & Controls) */}
            {!isFullscreen && !isFocusReadMode && (
              <div className="min-h-11 py-1.5 px-4 sm:px-6 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center justify-between gap-4 shrink-0 text-[14px] select-none">
                <div className="flex items-center gap-2.5 min-w-0 text-[var(--studio-ink-secondary)]">
                  <span className="font-mono tabular-nums text-[var(--studio-ink)] font-semibold shrink-0">
                    {String(currentSlideIdx + 1).padStart(2, '0')}
                    <span className="text-[var(--studio-ink-muted)] font-medium mx-1">/</span>
                    <span className="text-[var(--studio-ink-muted)] font-medium">{String(slides.length).padStart(2, '0')}</span>
                  </span>
                  <span className="text-[var(--studio-ink-muted)]" aria-hidden="true">·</span>
                  <span className="truncate font-semibold text-[var(--studio-ink)]">
                    {activeSlide?.title?.trim() || '제목 없는 장면'}
                  </span>
                </div>
              </div>
            )}

            {/* 16:9 Presentation Stage */}
            <div 
              ref={previewContainerRef}
              className={`group/stage flex-1 flex items-center justify-center relative select-none overflow-hidden ${
                isFullscreen
                  ? 'fixed inset-0 z-50 bg-[#050506] p-0 m-0 w-screen h-screen'
                  : isFocusReadMode
                  ? 'bg-[var(--studio-bg)] p-8 sm:p-12 lg:p-16'
                  : 'bg-[var(--studio-bg)] p-4 sm:p-6 lg:p-8'
              }`}
              style={{
                backgroundImage: isFullscreen ? undefined : 'var(--studio-stage-vignette)'
              }}
              id="slide-stage-preview"
              onMouseMove={handleStageMouseMove}
            >
              {/* Focus Mode Subtle Top-Right Exit Affordance */}
              {isFocusReadMode && !isFullscreen && (
                <button
                  type="button"
                  onClick={toggleFocusReadMode}
                  className="absolute top-5 right-6 z-40 px-3.5 py-2 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-accent)] flex items-center gap-1.5 opacity-0 group-hover/stage:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
                  title="집중 모드 종료 (ESC 또는 R)"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.7} />
                  <span>집중 모드 종료</span>
                  <span className="font-mono text-[13px] font-medium text-[var(--studio-ink-muted)] ml-0.5">ESC</span>
                </button>
              )}

              {/* Fullscreen Interactive HUD (Sejong Editorial Projection Console) */}
              {isFullscreen && (
                <div 
                  className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 pointer-events-auto ${
                    showFullscreenHud ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
                  }`}
                >
                  <div className="flex items-center gap-4 px-5 py-2.5 bg-[#0e0e10]/95 border border-white/20 rounded-[2px] shadow-[0_14px_36px_rgba(0,0,0,0.65)] text-[#F5F2EC] font-sans">
                    <div className="flex items-center gap-2.5 pr-3 border-r border-white/20 text-[13px] font-mono tabular-nums tracking-wider text-[#D6D1C7]">
                      <span className="text-[#FFFFFF] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
                      <span>/</span>
                      <span>{String(slides.length).padStart(2, '0')}</span>
                      <span className="mx-0.5">·</span>
                      <span className="text-[13px] font-medium flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#e25b60]" strokeWidth={1.6} />
                        {formatTimer(timerSeconds)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => changeSlideIdx(prev => Math.max(0, prev - 1))}
                        disabled={currentSlideIdx === 0}
                        className="w-9 h-9 rounded-[2px] border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
                        title="이전 슬라이드 (←)"
                        aria-label="이전 슬라이드"
                      >
                        <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
                      </button>

                      <button
                        type="button"
                        onClick={togglePlay}
                        className={`flex items-center gap-1.5 px-3.5 h-9 rounded-[2px] border text-[13px] font-medium cursor-pointer transition-colors ${
                          isPlaying
                            ? 'bg-[#b81d24] text-white border-[#b81d24] hover:opacity-90'
                            : 'bg-white/[0.08] hover:bg-white/[0.16] text-[#FFFFFF] border-white/20'
                        }`}
                      >
                        {isPlaying ? <Square className="w-3.5 h-3.5" strokeWidth={1.6} /> : <Play className="w-3.5 h-3.5" strokeWidth={1.6} />}
                        <span>{isPlaying ? '정지' : '재생'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
                        disabled={currentSlideIdx === slides.length - 1}
                        className="w-9 h-9 rounded-[2px] border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
                        title="다음 슬라이드 (→)"
                        aria-label="다음 슬라이드"
                      >
                        <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 pl-3 border-l border-white/20">
                      <button
                        type="button"
                        onClick={toggleEdgeToEdge}
                        className={`flex items-center gap-1.5 px-3 h-9 rounded-[2px] border text-[13px] font-medium cursor-pointer transition-colors ${
                          isEdgeToEdge
                            ? 'bg-white/[0.16] text-[#FFFFFF] border-[#e25b60]/80'
                            : 'bg-white/[0.06] hover:bg-white/[0.14] text-[#DFDBD2] hover:text-[#FFFFFF] border-white/15'
                        }`}
                        title={isEdgeToEdge ? "현재: 엣지 투 엣지 영사판 모드 (T)" : "현재: 포스터 프레임 모드 (T)"}
                      >
                        <Scan className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>{isEdgeToEdge ? '엣지 투 엣지' : '포스터 프레임'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="flex items-center gap-1.5 px-3 h-9 rounded-[2px] border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] text-[13px] font-medium text-[#DFDBD2] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                      >
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>복귀</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Slide Viewport: Dynamic 16:9 Editorial Poster Canvas */}
              {activeSlide ? (
                <div 
                  id="slide-presentation-canvas"
                  className={`relative flex items-center justify-center pointer-events-auto select-text overflow-hidden transition-[border-radius,box-shadow] duration-200 ${
                    isFullscreen
                      ? (isEdgeToEdge 
                          ? 'rounded-none shadow-none' 
                          : 'rounded-[2px] ring-1 ring-white/15')
                      : 'rounded-[2px] ring-1 ring-[var(--studio-border)]'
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
                    boxShadow: isFullscreen && isEdgeToEdge ? 'none' : 'var(--studio-canvas-shadow)',
                    fontFamily: 'var(--slide-font-family)',
                    ['--accent-color' as any]: activeAccentHex,
                    ['--accent-bg' as any]: hexToRgba(activeAccentHex, 0.12),
                    ['--accent-border' as any]: hexToRgba(activeAccentHex, 0.24),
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
                    {exportConfig.transition === 'none' ? (
                      <div key={currentSlideIdx} className="absolute inset-0 duration-0">
                        <SlideRenderer 
                          slide={activeSlide} 
                          currentTheme={currentTheme}
                          slideIndex={currentSlideIdx}
                          totalSlides={displaySlides.length}
                          allSlides={displaySlides}
                          masterConfig={displayMasterConfig}
                          onNavigateToSlide={changeSlideIdx}
                          transitionType="none"
                          transitionDuration={transitionDuration}
                          fontSetId={activeFontSetId}
                          editable={!isFullscreen && !isPlaying && !securityConfig.enabled}
                          onInlineEdit={handleInlineEditSlideText}
                          tableSortable={isTableSortable || Boolean(activeSlide?.tableSortable)}
                          tableSortState={activeSlideSortState}
                          onSortTable={onSortTable}
                          onEditTableCell={onEditTableCell}
                          copiedObject={copiedSlideObject}
                          onCopyObject={handleCopySlideObject}
                          onCutObject={handleCutSlideObject}
                          onPasteObject={handlePasteSlideObject}
                          onDuplicateObject={handleDuplicateSlideObject}
                          onDeleteObject={handleDeleteSlideObject}
                          onNotify={addToast}
                        />
                        {(isFullscreen || isFocusReadMode) && !exportConfig.masterConfig?.enabled && (
                          <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-end text-[14px] opacity-40 tracking-[0.22em] font-mono tabular-nums pointer-events-none select-none">
                            <span>{String(currentSlideIdx + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}</span>
                          </div>
                        )}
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
                            totalSlides={displaySlides.length}
                            allSlides={displaySlides}
                            masterConfig={displayMasterConfig}
                            onNavigateToSlide={changeSlideIdx}
                            transitionType={exportConfig.transition}
                            transitionDuration={transitionDuration}
                            fontSetId={activeFontSetId}
                            editable={!isFullscreen && !isPlaying && !securityConfig.enabled}
                            onInlineEdit={handleInlineEditSlideText}
                            tableSortable={isTableSortable || Boolean(activeSlide?.tableSortable)}
                            tableSortState={activeSlideSortState}
                            onSortTable={onSortTable}
                            onEditTableCell={onEditTableCell}
                            copiedObject={copiedSlideObject}
                            onCopyObject={handleCopySlideObject}
                            onCutObject={handleCutSlideObject}
                            onPasteObject={handlePasteSlideObject}
                            onDuplicateObject={handleDuplicateSlideObject}
                            onDeleteObject={handleDeleteSlideObject}
                            onNotify={addToast}
                          />
                          {(isFullscreen || isFocusReadMode) && !exportConfig.masterConfig?.enabled && (
                            <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-end text-[14px] opacity-40 tracking-[0.22em] font-mono tabular-nums pointer-events-none select-none">
                              <span>{String(currentSlideIdx + 1).padStart(2, '0')} — {String(slides.length).padStart(2, '0')}</span>
                            </div>
                          )}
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
                          <div className="flex items-center gap-3 px-5 py-2 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] shadow-[0_10px_28px_rgba(0,0,0,0.28)] font-mono text-[14px] text-[var(--studio-ink)]">
                            <TransitionVisualIcon type={exportConfig.transition} className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                            <span className="tracking-[0.2em] uppercase text-[var(--studio-ink)]">{exportConfig.transition}</span>
                            <span className="text-[var(--studio-ink-muted)]">·</span>
                            <span className="text-[var(--studio-ink-secondary)] tracking-wider">{transitionDuration.toFixed(2)}s</span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              ) : (
                <div className="text-center text-[var(--studio-ink-muted)] text-[15px] font-medium font-sans">
                  슬라이드가 없습니다. 새 슬라이드를 추가해 주세요.
                </div>
              )}

              {/* Subtle Floating Clipboard Paste Button when a Canvas Object is Copied */}
              {copiedSlideObject && !isFullscreen && !isPlaying && !isFocusReadMode && !securityConfig.enabled && (
                <button
                  type="button"
                  onClick={() => handlePasteSlideObject()}
                  title={`현재 슬라이드에 ${copiedSlideObject.label} 붙여넣기 (Cmd/Ctrl+V)`}
                  className="absolute bottom-4 right-5 z-30 pointer-events-auto h-8 px-2.5 rounded-[3px] flex items-center gap-1.5 text-[12px] font-medium bg-[var(--studio-surface-elevated)]/95 backdrop-blur-sm border border-[var(--studio-border-strong)] text-[var(--studio-ink)] shadow-[0_6px_18px_rgba(0,0,0,0.12)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.5} />
                  <span>
                    {copiedSlideObject.kind === 'image'
                      ? '이미지'
                      : copiedSlideObject.kind === 'table'
                      ? '표'
                      : '차트'}{' '}
                    붙여넣기
                  </span>
                  <span className="text-[11px] font-mono opacity-55">⌘V</span>
                </button>
              )}

              {/* Focus Mode Floating Console */}
              {isFocusReadMode && !isFullscreen && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] shadow-[0_10px_28px_rgba(0,0,0,0.22)] text-[14px] text-[var(--studio-ink)]">
                  <span className="flex items-center gap-1.5 text-[var(--studio-accent)] font-semibold pl-0.5 select-none">
                    <BookOpen className="w-4 h-4" strokeWidth={1.7} />
                    <span>집중 모드</span>
                  </span>
                  <div className="flex items-center gap-1.5 font-mono tabular-nums text-[13px] px-2 text-[var(--studio-ink-muted)] select-none">
                    <span className="text-[var(--studio-ink)] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
                    <span>/</span>
                    <span>{String(slides.length).padStart(2, '0')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => changeSlideIdx(prev => Math.max(0, prev - 1))}
                      disabled={currentSlideIdx === 0}
                      className="w-8 h-8 rounded-[2px] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
                      title="이전 슬라이드 (←)"
                      aria-label="이전 슬라이드"
                    >
                      <ChevronLeft className="w-4 h-4" strokeWidth={1.7} />
                    </button>
                    <button
                      type="button"
                      onClick={() => changeSlideIdx(prev => Math.min(slides.length - 1, prev + 1))}
                      disabled={currentSlideIdx === slides.length - 1}
                      className="w-8 h-8 rounded-[2px] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
                      title="다음 슬라이드 (→)"
                      aria-label="다음 슬라이드"
                    >
                      <ChevronRight className="w-4 h-4" strokeWidth={1.7} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={toggleFocusReadMode}
                    className="px-3 py-1.5 rounded-[2px] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-[13px] font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer"
                    title="집중 모드 종료 (ESC 또는 R)"
                  >
                    종료
                  </button>
                </div>
              )}

            </div>

            {/* Anchored Bottom Control Dock */}
            {!isFullscreen && !isFocusReadMode && (
              <BottomDock
                slides={displaySlides}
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
                isSlidesDrawerOpen={isSlidesDrawerOpen}
                onToggleSlidesDrawer={setIsSlidesDrawerOpen}
                currentFontSetId={activeFontSetId}
                onChangeFontSet={handleChangeFontSet}
                studioThemeId={studioThemeId}
                onChangeStudioTheme={handleChangeStudioTheme}
                onPreviewStudioTheme={setPreviewStudioThemeId}
                currentThemeId={activeCanvasThemeId}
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
                onInsertTable={handleInsertTableToCurrentSlide}
                onInsertChart={handleInsertChartToCurrentSlide}
                isTableSortable={isTableSortable}
                onToggleTableSortable={setIsTableSortable}
                onSortTable={onSortTable}
                tableSortState={activeSlideSortState}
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
                uiFontScale={uiFontScale}
                onChangeUiFontScale={handleChangeUiFontScale}
                isDimmed={isEditingText}
                isGuestSession={isGuestSession}
              />
            )}

          </div>

        </main>

        {/* Modal Hub - cleanly encapsulates all modal dialogues */}
        <ModalHub
          showHtmlPreview={showHtmlPreview}
          onCloseHtmlPreview={() => setShowHtmlPreview(false)}
          generatedHtml={effectiveExportHtml}
          onDownloadHtmlFile={handleDownloadFile}
          showPrompterModal={showPrompterModal}
          onClosePrompter={() => setShowPrompterModal(false)}
          slides={displaySlides}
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
          docTitle={displayDocTitle}
          isMissionSecurityOpen={isMissionSecurityOpen}
          onCloseMissionSecurity={() => setIsMissionSecurityOpen(false)}
          securityConfig={securityConfig}
          onChangeSecurityConfig={handleChangeSecurityConfig}
          securityScanResult={securityScanResult}
          onToggleSecurityEnabled={handleToggleSecurityEnabled}
          onOpenMissionSecurity={() => setIsMissionSecurityOpen(true)}
          onScrubEmbeddedExif={handleScrubEmbeddedExif}
          exportPasscodeConfig={exportPasscodeConfig}
          onChangeExportPasscodeConfig={setExportPasscodeConfig}
          isEncryptingHtml={isEncryptingHtml}
          isShortcutsOpen={isShortcutsOpen}
          onCloseShortcuts={() => setIsShortcutsOpen(false)}
          isLegalModalOpen={isLegalModalOpen}
          legalInitialTab={legalInitialTab}
          onCloseLegalModal={() => setIsLegalModalOpen(false)}
          isVaultSetupModalOpen={isVaultSetupModalOpen && !(isGuestSession && hasAccountOrPin)}
          onCloseVaultSetup={() => setIsVaultSetupModalOpen(false)}
          onPinConfigured={handlePinConfigured}
          onSessionLocked={handleLockSession}
          onToast={addToast}
              isOnboardingOpen={isOnboardingOpen}
              onCloseOnboarding={() => setIsOnboardingOpen(false)}
              onOpenVaultSetup={handleSafeOpenVaultSetup}
              onOpenLegalNotice={handleOpenLegalNotice}
              localAccount={isGuestSession ? null : localAccountState}
              isPinSet={isGuestSession ? false : isPinSetState}
              isGuestSession={isGuestSession}
              studioThemeId={studioThemeId}
              onChangeStudioTheme={handleChangeStudioTheme}
              uiFontScale={uiFontScale}
              onChangeUiFontScale={handleChangeUiFontScale}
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
          </>
        )}

      </div>

      {/* PDF Offscreen Render Canvas */}
      {isAuthenticated && isExportingPdf && (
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
          {displaySlides.map((slide, sIdx) => (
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
                totalSlides={displaySlides.length}
                masterConfig={displayMasterConfig}
                fontSetId={activeFontSetId}
              />
            </div>
          ))}
        </div>
      )}

      {/* Vector Print Deck (Active only during native browser print via CSS @media print) */}
      {isAuthenticated && (
        <div 
          className="vector-print-stage hidden" 
          aria-hidden="true"
          style={{
            ['--accent-color' as any]: activeAccentHex,
            ['--accent-bg' as any]: hexToRgba(activeAccentHex, 0.12),
            ['--accent-border' as any]: hexToRgba(activeAccentHex, 0.32),
          }}
        >
          {displaySlides.map((slide, sIdx) => (
            <div key={sIdx} className="vector-print-slide">
              <SlideRenderer 
                slide={slide} 
                currentTheme={currentTheme} 
                slideIndex={sIdx}
                totalSlides={displaySlides.length}
                masterConfig={displayMasterConfig}
                fontSetId={activeFontSetId}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
