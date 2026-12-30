import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Minimize2,
  BookOpen,
  ClipboardPaste,
  Monitor,
  Smartphone,
  MessageCircle,
  LayoutGrid,
  FileEdit,
  Eye,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Wand2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from './components/Header';
import { LayoutPickerPane } from './components/builder/LayoutPickerPane';
import { SlideFieldEditorPane } from './components/builder/SlideFieldEditorPane';
import { InsertMiniDock, InsertMiniDockTool } from './components/builder/InsertMiniDock';
import { SmartLayoutBar } from './components/builder/SmartLayoutBar';
import {
  SmartLayoutCandidate,
  getSmartLayoutCandidates,
  buildSmartLayoutPreviewSlide,
} from './utils/smartLayoutRecommender';
import { SlideRenderer } from './components/SlideRenderer';
import { MobileCardRenderer } from './components/MobileCardRenderer';
import { Viewer } from './components/Viewer';
import { ModalHub } from './components/ModalHub';
import { ProjectLibraryModal } from './components/ProjectLibraryModal';
import { ToastMessage, ToastContainer } from './components/Toast';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { LegalNoticeModal, LegalTabKey } from './components/LegalNoticeModal';
import { FullscreenPresenterHUD } from './components/FullscreenPresenterHUD';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { SlideSorterModal } from './components/SlideSorterModal';
import { OfflineBanner } from './components/OfflineBanner';
import { CustomThemeModal } from './components/CustomThemeModal';
import { useExportHandlers } from './hooks/useExportHandlers';
import { useSwipeNavigation } from './hooks/useSwipeNavigation';
import { usePresentationTimer } from './hooks/usePresentationTimer';
import { useResponsiveViewport } from './hooks/useResponsiveViewport';
import { useSlideDeck } from './hooks/useSlideDeck';
import { useStudioModals } from './hooks/useStudioModals';
import { useSlideHotkeys } from './hooks/useSlideHotkeys';
import {
  isVaultPinSet,
  isLocalSessionLoggedOut,
  lockVaultSession,
  logoutLocalSession,
  unlockVaultSession,
  getLocalAccountProfile,
  LocalAccountProfile,
} from './utils/vaultCrypto';
import { SLIDE_THEMES, generateSingleHtmlCode } from './exporter';
import {
  ExporterConfig,
  ThemeId,
  CuratedFontSetId,
  SlideTheme,
  SlideData,
} from './types';
import { applyCuratedTypography, CURATED_FONT_SETS } from './utils/typography';
import { createThemeWithCustomAccent, hexToRgba } from './utils/themePalettes';
import {
  loadCustomThemes,
  saveCustomTheme,
  deleteCustomTheme,
  customThemeToSlideTheme,
  CustomThemeData,
} from './utils/customThemes';
import {
  importLegacyMarkdownToSlides,
  findAndReplaceInSlidesJson,
} from './utils/slideJsonUtils';
import { SlideTextFieldHint } from './utils/slideUtils';
import {
  StudioThemeId,
  STUDIO_THEMES,
  loadStudioTheme,
  saveStudioTheme,
  applyStudioThemeToRoot,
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
  ExportPasscodeConfig,
  encryptHtmlForPasscode,
} from './utils/missionSecurity';

type MobilePaneTab = 'layout' | 'edit' | 'preview';

export default function App() {
  // 1. Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = useCallback((type: 'success' | 'error' | 'info', message: string, title?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => {
      if (prev.some((t) => t.message === message && t.title === title)) return prev;
      return [...prev.slice(-1), { id, type, message, title }];
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // 2. Auth / Vault / Guest Session Gating
  const isPinSetInitial = isVaultPinSet();
  const [isVaultLockedState, setIsVaultLockedState] = useState<boolean>(
    () => isPinSetInitial || isLocalSessionLoggedOut()
  );
  const [isPinSetState, setIsPinSetState] = useState<boolean>(isPinSetInitial);
  const [localAccountState, setLocalAccountState] = useState<LocalAccountProfile | null>(() =>
    getLocalAccountProfile()
  );
  const [isGuestSession, setIsGuestSession] = useState<boolean>(false);
  const [gateRequestedTab, setGateRequestedTab] = useState<'login' | 'create' | null>(null);
  const [legalInitialTab, setLegalInitialTab] = useState<LegalTabKey>('privacy');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [isSlideSorterOpen, setIsSlideSorterOpen] = useState<boolean>(false);
  const [isProjectLibraryOpen, setIsProjectLibraryOpen] = useState<boolean>(false);
  const [activeInsertTool, setActiveInsertTool] = useState<InsertMiniDockTool>(null);
  const [isFocusReadMode, setIsFocusReadMode] = useState<boolean>(false);
  const [mobilePaneTab, setMobilePaneTab] = useState<MobilePaneTab>('edit');
  const [isTableSortable, setIsTableSortable] = useState<boolean>(false);
  const [, setDummySidebarOpen] = useState<boolean>(false);

  const hasAccountOrPin = Boolean(localAccountState) || isPinSetState;
  const isAuthenticated = (hasAccountOrPin && !isVaultLockedState) || isGuestSession;
  const isSandboxMode = !isAuthenticated || isGuestSession;

  // Registered cursor-aware icon insertion handler from SlideFieldEditorPane
  const fieldEditorInsertIconRef = useRef<((iconId: string) => void) | null>(null);
  const handleRegisterFieldIconHandler = useCallback(
    (fn: ((iconId: string) => void) | null) => {
      fieldEditorInsertIconRef.current = fn;
    },
    []
  );

  // 3. Structured JSON Slide Deck Hook (Single Source of Truth)
  const {
    slides,
    setSlides,
    updateCurrentSlide,
    getMarkdownBackup,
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
    handleAddSlideAfter,
    handleAddSlide,
    handleDuplicateSlide,
    handleDeleteSlide,
    handleMoveSlideUp,
    handleMoveSlideDown,
    handleInsertIconToCurrentSlide,
    handleInsertTableToCurrentSlide,
    handleInsertChartToCurrentSlide,
    handleUpdateChartTypeToCurrentSlide,
    onSortTable,
    onEditTableCell,
    tableSortState,
    handleApplyLayoutToCurrent,
    handleUpdateSlideBackground,
    handleApplyBackgroundToAllSlides,
    handleResetAllBackgrounds,
    handleInsertImageToCurrentSlide,
    handleInsertCanvasElement,
    handleUpdateCanvasElement,
    handleBatchUpdateCanvasElements,
    handleRemoveMultipleCanvasElements,
    handleReorderCanvasElement,
    handleUpdateObjectLayout,
    pendingSelectElementToken,
    consumePendingSelectElement,
    copiedSlideObject,
    handleCopySlideObject,
    handleCutSlideObject,
    handlePasteSlideObject,
    handleDuplicateSlideObject,
    handleDeleteSlideObject,
    decks,
    activeDeckId,
    handleCreateDeck,
    handleSelectDeck,
    handleDuplicateDeck,
    handleRenameDeck,
    handleDeleteDeck,
    canUndo,
    canRedo,
    handleUndo,
    handleRedo,
    handleUpdateTextScale,
  } = useSlideDeck({ onToast: addToast, isSandbox: isSandboxMode });

  const handleInsertIconFromDock = useCallback(
    (iconId: string) => {
      if (fieldEditorInsertIconRef.current) {
        fieldEditorInsertIconRef.current(iconId);
      } else {
        handleInsertIconToCurrentSlide(iconId);
      }
    },
    [handleInsertIconToCurrentSlide]
  );

  // Inline text edit on preview stage directly updates structured JSON slide
  const handleInlineEditSlideText = useCallback(
    (oldText: string, newText: string, _fieldHint?: SlideTextFieldHint) => {
      const trimmedOld = (oldText || '').trim();
      if (!trimmedOld) return;
      updateCurrentSlide((prev) => {
        const { nextSlides, totalReplaced } = findAndReplaceInSlidesJson(
          [prev],
          trimmedOld,
          newText,
          true
        );
        return totalReplaced > 0 ? nextSlides[0] : prev;
      });
    },
    [updateCurrentSlide]
  );

  // 4. Visual / Theme / Font / Scale States
  const [transitionDuration, setTransitionDuration] = useState<number>(() => {
    if (isSandboxMode) return 0.3;
    try {
      const saved = localStorage.getItem('reportm_slide_transition_duration');
      return saved ? parseFloat(saved) : 0.3;
    } catch {
      return 0.3;
    }
  });

  const handleChangeTransitionDuration = useCallback(
    (duration: number) => {
      const clamped = Math.round(Math.min(1.0, Math.max(0.1, duration)) * 100) / 100;
      setTransitionDuration(clamped);
      setExportConfig((prev) => ({ ...prev, transitionDuration: clamped }));
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_slide_transition_duration', String(clamped));
        } catch {}
      }
    },
    [isSandboxMode]
  );

  const [uiFontScale, setUiFontScale] = useState<number>(() => {
    if (isSandboxMode) return 1;
    try {
      const saved = localStorage.getItem('reportm_ui_font_scale');
      if (saved) {
        const parsed = parseFloat(saved);
        if (!Number.isNaN(parsed)) return Math.min(1.45, Math.max(0.9, parsed));
      }
    } catch {}
    return 1;
  });

  const handleChangeUiFontScale = useCallback(
    (nextScale: number) => {
      const clamped = Math.round(Math.min(1.45, Math.max(0.9, nextScale)) * 100) / 100;
      setUiFontScale(clamped);
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_ui_font_scale', String(clamped));
        } catch {}
      }
    },
    [isSandboxMode]
  );

  useEffect(() => {
    document.documentElement.style.setProperty('--ui-font-scale', String(uiFontScale));
  }, [uiFontScale]);

  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const handleZoomOut = useCallback(() => {
    setPreviewZoom((prev) => Math.max(0.5, Math.round((prev - 0.1) * 10) / 10));
  }, []);
  const handleZoomIn = useCallback(() => {
    setPreviewZoom((prev) => Math.min(2, Math.round((prev + 0.1) * 10) / 10));
  }, []);
  const handleZoomReset = useCallback(() => {
    setPreviewZoom(1);
  }, []);

  const [slideFontScale, setSlideFontScale] = useState<number>(() => {
    if (isSandboxMode) return 1;
    try {
      const saved = localStorage.getItem('reportm_slide_font_scale');
      if (saved) {
        const parsed = parseFloat(saved);
        if (!Number.isNaN(parsed)) return Math.min(1.5, Math.max(0.75, parsed));
      }
    } catch {}
    return 1;
  });

  const handleChangeSlideFontScale = useCallback(
    (nextScale: number) => {
      const clamped = Math.round(Math.min(1.5, Math.max(0.75, nextScale)) * 100) / 100;
      setSlideFontScale(clamped);
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_slide_font_scale', String(clamped));
        } catch {}
      }
    },
    [isSandboxMode]
  );

  const [customAccentColor, setCustomAccentColor] = useState<string | null>(() => {
    if (isSandboxMode) return null;
    try {
      return localStorage.getItem('reportm_slide_accent_color') || null;
    } catch {
      return null;
    }
  });

  const [studioThemeId, setStudioThemeId] = useState<StudioThemeId>(() =>
    isSandboxMode ? 'bw' : loadStudioTheme()
  );
  const [previewStudioThemeId, setPreviewStudioThemeId] = useState<StudioThemeId | null>(null);
  const effectiveStudioThemeId = previewStudioThemeId || studioThemeId;
  const effectiveStudioThemeDef = STUDIO_THEMES[effectiveStudioThemeId] || STUDIO_THEMES.bw;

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
        presenterNotes: false,
      };
    }
    const initialStudioTheme = STUDIO_THEMES[loadStudioTheme()] || STUDIO_THEMES.bw;
    let savedTheme: ThemeId = initialStudioTheme.slideThemeId;
    let savedAccent: string | undefined = undefined;
    let savedDuration = 0.3;
    try {
      savedTheme = (localStorage.getItem('reportm_slide_theme_id') as ThemeId) || initialStudioTheme.slideThemeId;
      savedAccent = localStorage.getItem('reportm_slide_accent_color') || undefined;
      const d = localStorage.getItem('reportm_slide_transition_duration');
      if (d) savedDuration = parseFloat(d);
    } catch {}
    return {
      themeId: savedTheme,
      customAccentColor: savedAccent,
      fontSetId: 'editorial-minimal',
      transition: 'none',
      transitionDuration: savedDuration,
      animationSpeed: 'normal',
      includeNavigation: true,
      slideIndicator: true,
      presenterNotes: false,
    };
  });

  const [activeFontSetId, setActiveFontSetId] = useState<CuratedFontSetId>(() => {
    if (isSandboxMode) return 'editorial-minimal';
    try {
      return (localStorage.getItem('reportm_slide_font_set') as CuratedFontSetId) || 'editorial-minimal';
    } catch {
      return 'editorial-minimal';
    }
  });

  useEffect(() => {
    applyCuratedTypography(activeFontSetId);
  }, [activeFontSetId]);

  const [customThemes, setCustomThemes] = useState<CustomThemeData[]>(() =>
    isSandboxMode ? [] : loadCustomThemes()
  );
  const [isCustomThemeModalOpen, setIsCustomThemeModalOpen] = useState(false);
  const [editingCustomTheme, setEditingCustomTheme] = useState<CustomThemeData | null>(null);

  const [securityConfig, setSecurityConfig] = useState<MissionSecurityConfig>(() =>
    isSandboxMode ? { ...DEFAULT_MISSION_SECURITY_CONFIG } : loadMissionSecurityConfig()
  );
  const [exportPasscodeConfig, setExportPasscodeConfig] = useState<ExportPasscodeConfig>({
    enabled: false,
    passcode: '',
    hint: '',
  });

  const allThemes = useMemo<Record<string, SlideTheme>>(() => {
    const customMap: Record<string, SlideTheme> = {};
    customThemes.forEach((ct) => {
      customMap[ct.id] = customThemeToSlideTheme(ct);
    });
    return { ...SLIDE_THEMES, ...customMap };
  }, [customThemes]);

  // 5. Presentation Timer & Responsive Viewport
  const {
    timerSeconds,
    isTimerRunning,
    isPlaying,
    togglePlay,
    toggleTimer,
    resetTimer,
    formatTimer,
  } = usePresentationTimer({
    slidesCount: slides.length,
    currentSlideIdx,
    onNextSlide: () => changeSlideIdx((prev) => Math.min(slides.length - 1, prev + 1)),
  });

  const {
    previewContainerRef,
    scaleFactor,
    verticalScaleFactor,
    isFullscreen,
    isEdgeToEdge,
    toggleEdgeToEdge,
    syncEdgeToEdgeFromStorage,
    showFullscreenHud,
    handleStageMouseMove,
    toggleFullscreen,
    resizeSlides,
  } = useResponsiveViewport({
    isSidebarOpen: !isFocusReadMode,
    isSandbox: isSandboxMode,
    onToast: addToast,
  });

  const effectiveScaleFactor = isFullscreen ? scaleFactor : scaleFactor * previewZoom;
  const effectiveVerticalScaleFactor = isFullscreen
    ? verticalScaleFactor
    : verticalScaleFactor * previewZoom;

  useEffect(() => {
    if (!isAuthenticated) return;
    resizeSlides();
    const t1 = setTimeout(resizeSlides, 60);
    const t2 = setTimeout(resizeSlides, 180);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isAuthenticated, isFocusReadMode, uiFontScale, mobilePaneTab, resizeSlides]);

  const toggleFocusReadMode = useCallback(() => {
    const nextMode = !isFocusReadMode;
    setIsFocusReadMode(nextMode);
    addToast(
      'info',
      nextMode
        ? '미리보기 집중 모드입니다. (ESC 또는 R로 복귀)'
        : '집중 모드가 종료되었습니다.',
      '집중 모드'
    );
  }, [isFocusReadMode, addToast]);

  // 6. Transition Indicator
  const [showTransitionIndicator, setShowTransitionIndicator] = useState<boolean>(false);
  const transitionIndicatorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
      }, 1200);
    }
    return () => {
      if (transitionIndicatorTimerRef.current) clearTimeout(transitionIndicatorTimerRef.current);
    };
  }, [currentSlideIdx, exportConfig.transition]);

  // 7. Modals
  const {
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
    setIsImageGalleryOpen,
    isMissionSecurityOpen,
    setIsMissionSecurityOpen,
    isOnboardingOpen,
    setIsOnboardingOpen,
    closeAllModals,
  } = useStudioModals();

  const [exportModalInitialTab, setExportModalInitialTab] = useState<'standard' | 'kakao'>('standard');
  const [viewerOrientation, setViewerOrientation] = useState<'16:9' | '9:16'>(() => {
    try {
      return localStorage.getItem('reportm_viewer_orientation') === '9:16' ? '9:16' : '16:9';
    } catch {
      return '16:9';
    }
  });

  const handleChangeViewerOrientation = useCallback(
    (next: '16:9' | '9:16') => {
      setViewerOrientation(next);
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_viewer_orientation', next);
        } catch {}
      }
      requestAnimationFrame(() => resizeSlides());
    },
    [isSandboxMode, resizeSlides]
  );

  // Listen for slide-slot "내 사진" triggers anywhere in the app
  useEffect(() => {
    const handleOpenImageDrawer = () => {
      setActiveInsertTool('image');
    };
    window.addEventListener('atelier-open-image-drawer', handleOpenImageDrawer);
    return () => window.removeEventListener('atelier-open-image-drawer', handleOpenImageDrawer);
  }, []);

  // 8. Session / Auth Transitions
  const handleOpenLegalNotice = useCallback(
    (tab: LegalTabKey = 'privacy') => {
      setLegalInitialTab(tab);
      setIsLegalModalOpen(true);
    },
    [setIsLegalModalOpen]
  );

  const resetWorkspaceToSandbox = useCallback(() => {
    enterGuestSandbox();
    setActiveInsertTool(null);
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
      savedSlideTheme = (localStorage.getItem('reportm_slide_theme_id') as ThemeId) || studioDef.slideThemeId;
      savedAccent = localStorage.getItem('reportm_slide_accent_color') || null;
      const d = localStorage.getItem('reportm_slide_transition_duration');
      if (d) savedDuration = parseFloat(d);
      savedFontSet = (localStorage.getItem('reportm_slide_font_set') as CuratedFontSetId) || 'editorial-minimal';
      const s = localStorage.getItem('reportm_ui_font_scale');
      if (s) {
        const parsedScale = parseFloat(s);
        if (!Number.isNaN(parsedScale)) savedFontScale = Math.min(1.45, Math.max(0.9, parsedScale));
      }
    } catch {}

    setTransitionDuration(savedDuration);
    setUiFontScale(savedFontScale);
    setCustomAccentColor(savedAccent);
    setActiveFontSetId(savedFontSet);
    setExportConfig((prev) => ({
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

  const handleEnterGuest = useCallback(() => {
    closeAllModals();
    setIsCustomThemeModalOpen(false);
    resetWorkspaceToSandbox();
    setIsGuestSession(true);
    addToast('info', '게스트 체험 모드로 입장했습니다. 편집 내용은 저장되지 않습니다.', '게스트 체험 모드');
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
    addToast('info', wasGuest ? '게스트 체험을 종료했습니다.' : '로그아웃되었습니다.', '세션 안내');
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
      localStorage.setItem('reportm_welcome_completed', 'true');
      localStorage.setItem('reportm_has_seen_onboarding', 'true');
    } catch {}
    setIsVaultLockedState(false);
    hydrateWorkspaceFromStorage();
  }, [closeAllModals, resetWorkspaceToSandbox, hydrateWorkspaceFromStorage]);

  const handleSafeOpenVaultSetup = useCallback(() => {
    if (isGuestSession && hasAccountOrPin) {
      addToast('info', '기존 로컬 계정이 있습니다. 시작 화면에서 잠금을 해제해 주세요.', '시작 화면으로 이동');
      handleLockSession();
      return;
    }
    setIsVaultSetupModalOpen(true);
  }, [isGuestSession, hasAccountOrPin, addToast, handleLockSession, setIsVaultSetupModalOpen]);

  // 9. Theme / Font / Accent Handlers
  const handleChangeFontSet = useCallback(
    (fontSetId: CuratedFontSetId) => {
      setActiveFontSetId(fontSetId);
      setExportConfig((prev) => ({ ...prev, fontSetId }));
      applyCuratedTypography(fontSetId);
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_slide_font_set', fontSetId);
        } catch {}
      }
    },
    [isSandboxMode]
  );

  const handleChangeStudioTheme = useCallback(
    (nextThemeId: StudioThemeId) => {
      setStudioThemeId(nextThemeId);
      setPreviewStudioThemeId(null);
      if (!isSandboxMode) saveStudioTheme(nextThemeId);
      const def = applyStudioThemeToRoot(nextThemeId);
      addToast('info', `${def.displayName} 화면 테마가 적용되었습니다.`, '화면 테마');
    },
    [isSandboxMode, addToast]
  );

  const handleChangeTheme = useCallback(
    (themeId: ThemeId) => {
      setCustomAccentColor(null);
      setExportConfig((prev) => ({ ...prev, themeId, customAccentColor: undefined }));
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_slide_theme_id', themeId);
          localStorage.removeItem('reportm_slide_accent_color');
        } catch {}
      }
      const targetTheme = allThemes[themeId] || SLIDE_THEMES[themeId];
      if (targetTheme) {
        addToast('info', `'${targetTheme.name.split('(')[0].trim()}' 테마가 적용되었습니다.`, '슬라이드 테마');
      }
    },
    [isSandboxMode, allThemes, addToast]
  );

  const handleChangeAccentColor = useCallback(
    (hex: string) => {
      const nextVal = hex && hex.trim() ? hex.trim() : null;
      setCustomAccentColor(nextVal);
      setExportConfig((prev) => ({ ...prev, customAccentColor: nextVal || undefined }));
      try {
        if (nextVal) {
          if (!isSandboxMode) localStorage.setItem('reportm_slide_accent_color', nextVal);
          addToast('info', `강조색이 적용되었습니다.`, '강조색');
        } else {
          if (!isSandboxMode) localStorage.removeItem('reportm_slide_accent_color');
          addToast('info', '테마 기본 강조색으로 복원되었습니다.', '기본 강조색');
        }
      } catch {}
    },
    [isSandboxMode, addToast]
  );

  // 10. Hotkeys
  useSlideHotkeys({
    enabled: isAuthenticated,
    slidesLength: slides.length,
    isFullscreen,
    isSidebarOpen: false,
    previewContainerRef,
    changeSlideIdx,
    togglePlay,
    toggleFullscreen,
    toggleEdgeToEdge,
    handleManualSave,
    handleLockSession,
    setIsSidebarOpen: setDummySidebarOpen,
    setIsImageGalleryOpen: (value) => {
      setIsImageGalleryOpen((prev) => {
        const next = typeof value === 'function' ? value(prev) : value;
        setActiveInsertTool(next ? 'image' : null);
        return next;
      });
    },
    setShowPrompterModal,
    setIsExportModalOpen,
    setIsShortcutsOpen,
    isFocusReadMode,
    toggleFocusReadMode,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onOpenCommandPalette: () => setIsCommandPaletteOpen((prev) => !prev),
    onPasteCopiedObject:
      copiedSlideObject && !isFullscreen && !isPlaying && !securityConfig.enabled
        ? () => handlePasteSlideObject()
        : undefined,
  });

  useEffect(() => {
    if (!isAuthenticated || isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable ||
        target?.closest('[role="dialog"]')
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setIsSlideSorterOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated, isFullscreen]);

  // 11. File Import (JSON or legacy .md backup) & One-way .md Backup Download
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;
      try {
        if (file.name.toLowerCase().endsWith('.json')) {
          const parsed = JSON.parse(text);
          const list = Array.isArray(parsed) ? parsed : parsed?.slides;
          if (Array.isArray(list) && list.length > 0) {
            setSlides(list as SlideData[]);
            changeSlideIdx(0);
            addToast('success', `'${file.name}' 보고서를 불러왔습니다.`, '파일 불러오기');
            return;
          }
        }
        const importedSlides = importLegacyMarkdownToSlides(text);
        setSlides(importedSlides);
        changeSlideIdx(0);
        addToast('success', `'${file.name}' 백업 파일을 슬라이드로 변환해 불러왔습니다.`, '파일 불러오기');
      } catch {
        addToast('error', '파일을 읽는 중 오류가 발생했습니다.', '불러오기 실패');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleDownloadBackupMarkdown = useCallback(() => {
    try {
      const mdBackup = getMarkdownBackup();
      const blob = new Blob([mdBackup], { type: 'text/markdown;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${(docTitle || 'report_m_backup').replace(/\s+/g, '_')}.md`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      addToast('success', '백업 파일(.md) 다운로드가 시작되었습니다.', '백업 저장');
    } catch {
      addToast('error', '백업 파일 생성 중 오류가 발생했습니다.');
    }
  }, [getMarkdownBackup, docTitle, addToast]);

  // 12. Custom Theme Handlers
  const handleOpenCustomThemeModal = useCallback((themeToEdit?: CustomThemeData | null) => {
    setEditingCustomTheme(themeToEdit || null);
    setIsCustomThemeModalOpen(true);
  }, []);

  const handleSaveCustomTheme = useCallback(
    (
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
          ...data,
          createdAt: Date.now(),
        };
        setCustomThemes((prev) =>
          prev.some((t) => t.id === guestTheme.id)
            ? prev.map((t) => (t.id === guestTheme.id ? guestTheme : t))
            : [guestTheme, ...prev]
        );
        handleChangeTheme(guestTheme.id as ThemeId);
        if (applyFontSet && data.recommendedFontSetId) handleChangeFontSet(data.recommendedFontSetId);
        return;
      }
      const saved = saveCustomTheme(data, existingId);
      setCustomThemes(loadCustomThemes());
      handleChangeTheme(saved.id as ThemeId);
      if (applyFontSet && data.recommendedFontSetId) {
        handleChangeFontSet(data.recommendedFontSetId);
        const fontInfo = CURATED_FONT_SETS[data.recommendedFontSetId];
        addToast('success', `'${saved.name}' 테마와 '${fontInfo?.shortName || ''}' 서체가 적용되었습니다.`, '테마 저장');
      } else {
        addToast('success', `'${saved.name}' 테마가 저장되었습니다.`, '테마 저장');
      }
    },
    [isSandboxMode, handleChangeTheme, handleChangeFontSet, addToast]
  );

  const handleDeleteCustomTheme = useCallback(
    (id: string) => {
      if (isSandboxMode) {
        setCustomThemes((prev) => prev.filter((t) => t.id !== id));
        if (exportConfig.themeId === id) handleChangeTheme('sejong-editorial');
        return;
      }
      deleteCustomTheme(id);
      setCustomThemes(loadCustomThemes());
      if (exportConfig.themeId === id) handleChangeTheme('sejong-editorial');
      addToast('info', '커스텀 테마가 삭제되었습니다.', '테마 삭제');
    },
    [isSandboxMode, exportConfig.themeId, handleChangeTheme, addToast]
  );

  // 13. Export & Mission Security Compilation
  const activeCanvasThemeId = exportConfig.themeId;
  const baseTheme = allThemes[activeCanvasThemeId] || SLIDE_THEMES['studio-bw'];
  const currentTheme = useMemo(
    () => (customAccentColor ? createThemeWithCustomAccent(baseTheme, customAccentColor) : baseTheme),
    [baseTheme, customAccentColor]
  );

  useEffect(() => {
    applyStudioThemeToRoot(effectiveStudioThemeId);
  }, [effectiveStudioThemeId]);

  const handleChangeSecurityConfig = useCallback(
    (next: MissionSecurityConfig) => {
      setSecurityConfig(next);
      if (!isSandboxMode) saveMissionSecurityConfig(next);
    },
    [isSandboxMode]
  );

  const securityScanResult = useMemo(
    () => scanSecurityMatches(slides, docTitle, securityConfig),
    [slides, docTitle, securityConfig]
  );

  const handleToggleSecurityEnabled = useCallback(() => {
    setSecurityConfig((prev) => {
      const nextEnabled = !prev.enabled;
      const next = { ...prev, enabled: nextEnabled };
      if (!isSandboxMode) saveMissionSecurityConfig(next);
      addToast(
        nextEnabled ? 'success' : 'info',
        nextEnabled
          ? `선교 보안 마스킹이 켜졌습니다. (${securityScanResult.totalMatches}곳 보호)`
          : '선교 보안 마스킹이 해제되었습니다.',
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
    const mdBackup = getMarkdownBackup();
    const { updatedMarkdown, scrubbedCount } = await scrubEmbeddedImagesExifInMarkdown(mdBackup);
    if (scrubbedCount > 0) {
      setSlides(importLegacyMarkdownToSlides(updatedMarkdown));
      addToast('success', `이미지 ${scrubbedCount}장의 메타데이터가 제거되었습니다.`, 'EXIF 보안 점검');
    } else {
      addToast('info', '모든 삽입 이미지가 안전한 상태입니다.', 'EXIF 점검 완료');
    }
    return scrubbedCount;
  }, [getMarkdownBackup, setSlides, addToast]);

  const activeAccentHex = customAccentColor || currentTheme.previewColors?.accent || '#B81D24';
  const activeSlide = displaySlides[currentSlideIdx];
  const rawActiveSlide = slides[currentSlideIdx];
  const activeSlideSortState =
    tableSortState && tableSortState.slideIdx === currentSlideIdx
      ? { colIdx: tableSortState.colIdx, direction: tableSortState.direction }
      : null;

  // Smart Layout non-destructive preview session (always converts from immutable original snapshot)
  const [smartLayoutSession, setSmartLayoutSession] = useState<{
    slideIdx: number;
    originalSlide: SlideData;
    candidates: SmartLayoutCandidate[];
    candidateIdx: number;
  } | null>(null);

  const isSmartLayoutActive = Boolean(
    smartLayoutSession &&
      smartLayoutSession.slideIdx === currentSlideIdx &&
      !isFullscreen &&
      !isFocusReadMode &&
      smartLayoutSession.candidates.length > 0
  );

  const smartLayoutCandidate = isSmartLayoutActive
    ? smartLayoutSession!.candidates[smartLayoutSession!.candidateIdx]
    : null;

  const smartLayoutPreviewRawSlide = useMemo(() => {
    if (!isSmartLayoutActive || !smartLayoutSession || !smartLayoutCandidate) return null;
    return buildSmartLayoutPreviewSlide(
      smartLayoutSession.originalSlide,
      smartLayoutCandidate.id
    );
  }, [isSmartLayoutActive, smartLayoutSession, smartLayoutCandidate]);

  const effectiveActiveSlide = useMemo(() => {
    if (!smartLayoutPreviewRawSlide) return activeSlide;
    return applyMissionSecurityToSlides([smartLayoutPreviewRawSlide], securityConfig)[0] || activeSlide;
  }, [smartLayoutPreviewRawSlide, activeSlide, securityConfig]);

  // Cancel Smart Layout session safely if user navigates away or enters fullscreen/focus mode
  useEffect(() => {
    if (!smartLayoutSession) return;
    const currentSlideAtIdx = slides[smartLayoutSession.slideIdx];
    if (
      currentSlideIdx !== smartLayoutSession.slideIdx ||
      isFullscreen ||
      isFocusReadMode ||
      !currentSlideAtIdx ||
      currentSlideAtIdx.id !== smartLayoutSession.originalSlide.id
    ) {
      setSmartLayoutSession(null);
    }
  }, [smartLayoutSession, currentSlideIdx, isFullscreen, isFocusReadMode, slides]);

  const handleSmartLayoutCancel = useCallback(() => {
    setSmartLayoutSession(null);
  }, []);

  const handleSmartLayoutNext = useCallback(() => {
    setSmartLayoutSession((prev) =>
      prev && prev.candidates.length > 0
        ? { ...prev, candidateIdx: (prev.candidateIdx + 1) % prev.candidates.length }
        : prev
    );
  }, []);

  const handleSmartLayoutPrev = useCallback(() => {
    setSmartLayoutSession((prev) =>
      prev && prev.candidates.length > 0
        ? {
            ...prev,
            candidateIdx: (prev.candidateIdx - 1 + prev.candidates.length) % prev.candidates.length,
          }
        : prev
    );
  }, []);

  const handleSmartLayoutTrigger = useCallback(() => {
    if (!rawActiveSlide) return;
    if (isSmartLayoutActive) {
      handleSmartLayoutNext();
      return;
    }
    const candidates = getSmartLayoutCandidates(rawActiveSlide);
    if (candidates.length === 0) {
      addToast('info', '현재 내용에 더 잘 맞는 다른 레이아웃을 찾지 못했습니다.', '스마트 레이아웃');
      return;
    }
    setMobilePaneTab('preview');
    setSmartLayoutSession({
      slideIdx: currentSlideIdx,
      originalSlide: rawActiveSlide,
      candidates,
      candidateIdx: 0,
    });
  }, [rawActiveSlide, isSmartLayoutActive, handleSmartLayoutNext, addToast, currentSlideIdx]);

  const handleSmartLayoutConfirm = useCallback(() => {
    if (!smartLayoutPreviewRawSlide || !smartLayoutCandidate) {
      setSmartLayoutSession(null);
      return;
    }
    const chosenName = smartLayoutCandidate.nameKo;
    const finalSlide = smartLayoutPreviewRawSlide;
    setSmartLayoutSession(null);
    updateCurrentSlide(() => finalSlide);
    addToast('success', `'${chosenName}' 레이아웃으로 확정되었습니다.`, '스마트 레이아웃');
  }, [smartLayoutPreviewRawSlide, smartLayoutCandidate, updateCurrentSlide, addToast]);

  // Keyboard shortcuts while Smart Layout preview bar is active
  useEffect(() => {
    if (!isSmartLayoutActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        handleSmartLayoutNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        handleSmartLayoutPrev();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleSmartLayoutConfirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleSmartLayoutCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    isSmartLayoutActive,
    handleSmartLayoutNext,
    handleSmartLayoutPrev,
    handleSmartLayoutConfirm,
    handleSmartLayoutCancel,
  ]);

  const generatedHtml = useMemo(
    () =>
      generateSingleHtmlCode(
        displaySlides,
        displayExportConfig,
        displayDocTitle || 'Report M Presentation',
        activeFontSetId,
        currentTheme,
        slideFontScale
      ),
    [displaySlides, displayExportConfig, displayDocTitle, activeFontSetId, currentTheme, slideFontScale]
  );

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
      } catch {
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

  const {
    copied,
    isExportingPdf,
    pdfProgress,
    isExportingPng,
    pngProgress,
    isExportingPptx,
    pptxProgress,
    handleCopyCode,
    handleDownloadFile,
    handleExportToPdf,
    handleExportPngZip,
    handleExportPptx,
    handlePrintVectorPdf,
  } = useExportHandlers({
    displaySlides,
    displayDocTitle,
    currentTheme,
    activeAccentHex,
    slideFontScale,
    effectiveExportHtml,
    isPasscodeEnabled: exportPasscodeConfig.enabled,
    isPasscodeEncryptionActive,
    isEncryptingHtml,
    encryptedHtml,
    isSecurityEnabled: securityConfig.enabled,
    addToast,
  });

  const fullscreenSwipeHandlers = useSwipeNavigation({
    enabled: isFullscreen && displaySlides.length > 0,
    onSwipeLeft: () => {
      changeSlideIdx((prev) => Math.min(displaySlides.length - 1, prev + 1));
      handleStageMouseMove();
    },
    onSwipeRight: () => {
      changeSlideIdx((prev) => Math.max(0, prev - 1));
      handleStageMouseMove();
    },
    onTapLeftEdge: () => {
      changeSlideIdx((prev) => Math.max(0, prev - 1));
      handleStageMouseMove();
    },
    onTapRightEdge: () => {
      changeSlideIdx((prev) => Math.min(displaySlides.length - 1, prev + 1));
      handleStageMouseMove();
    },
    onTapCenter: () => handleStageMouseMove(),
    onSwipeDown: () => toggleFullscreen(),
  });

  // Adapter for ProjectLibraryModal templates (supports legacy template markdown conversion)
  const handleCreateDeckAdapter = useCallback(
    (title?: string, initialMarkdown?: string) => {
      const initialSlides = initialMarkdown
        ? importLegacyMarkdownToSlides(initialMarkdown)
        : undefined;
      handleCreateDeck(title, initialSlides);
    },
    [handleCreateDeck]
  );

  if (window.location.pathname.startsWith('/view')) {
    return (
      <Viewer
        slides={displaySlides}
        themeId={exportConfig.themeId}
        exportConfig={{ ...exportConfig, fontSetId: activeFontSetId }}
      />
    );
  }

  return (
    <>
      <div
        data-studio-theme={effectiveStudioThemeId}
        data-studio-tone={effectiveStudioThemeDef.tone}
        className="relative app-workspace-layout flex flex-col h-screen w-full bg-[var(--studio-bg)] text-[var(--studio-ink)] overflow-hidden font-sans transition-colors duration-200"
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
            {/* Hidden File Input (supports .json & legacy .md backup) */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileImport}
              accept=".json,.md,.txt,.markdown"
              className="hidden"
            />

            {/* 1. Top Header */}
            {!isFocusReadMode && !isFullscreen && (
              <Header
                activeSlide={activeSlide}
                onApplyLayout={handleApplyLayoutToCurrent}
                slidesCount={slides.length}
                currentSlideIdx={currentSlideIdx}
                setCurrentSlideIdx={changeSlideIdx}
                onNewProject={handleNewProject}
                onResetTemplate={handleResetTemplate}
                docTitle={docTitle}
                setDocTitle={handleUpdateDocTitle}
                saveStatus={saveStatus}
                onAddSlide={handleAddSlide}
                onOpenFileImport={() => fileInputRef.current?.click()}
                onDownloadMarkdown={handleDownloadBackupMarkdown}
                onExportPdf={handleExportToPdf}
                onPrintVectorPdf={handlePrintVectorPdf}
                isPlaying={isPlaying}
                onTogglePlay={togglePlay}
                onToggleFullscreen={toggleFullscreen}
                onOpenExporter={() => {
                  setExportModalInitialTab('standard');
                  setIsExportModalOpen(true);
                }}
                onOpenKakaoShare={() => {
                  setExportModalInitialTab('kakao');
                  setIsExportModalOpen(true);
                }}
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
                onOpenImageGallery={() => setActiveInsertTool('image')}
                isFocusReadMode={isFocusReadMode}
                onToggleFocusReadMode={toggleFocusReadMode}
                onOpenMissionSecurity={() => setIsMissionSecurityOpen(true)}
                isMissionSecurityEnabled={securityConfig.enabled}
                studioThemeId={studioThemeId}
                onChangeStudioTheme={handleChangeStudioTheme}
                onPreviewStudioTheme={setPreviewStudioThemeId}
                uiFontScale={uiFontScale}
                onChangeUiFontScale={handleChangeUiFontScale}
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={() => {
                  handleUndo();
                }}
                onRedo={() => {
                  handleRedo();
                }}
                onOpenProjectLibrary={() => setIsProjectLibraryOpen(true)}
                decksCount={decks.length || 1}
                onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
                slides={slides}
                previewSlides={displaySlides}
                currentThemeId={activeCanvasThemeId}
                currentTheme={currentTheme}
                currentFontSetId={activeFontSetId}
                onSelectSlide={changeSlideIdx}
                onAddSlideAfter={handleAddSlideAfter}
                onDuplicateSlide={handleDuplicateSlide}
                onDeleteSlide={handleDeleteSlide}
                onMoveSlideUp={handleMoveSlideUp}
                onMoveSlideDown={handleMoveSlideDown}
                onOpenSlideSorter={() => setIsSlideSorterOpen(true)}
              />
            )}

            {/* Mobile / Tablet Pane Switcher (< 1024px) */}
            {!isFocusReadMode && !isFullscreen && (
              <div className="lg:hidden flex items-center border-b border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 py-1 gap-1 shrink-0">
                {(
                  [
                    { id: 'layout', label: '레이아웃', icon: <LayoutGrid className="w-4 h-4" /> },
                    { id: 'edit', label: '편집', icon: <FileEdit className="w-4 h-4" /> },
                    { id: 'preview', label: '미리보기', icon: <Eye className="w-4 h-4" /> },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMobilePaneTab(t.id)}
                    className={`flex-1 h-10 rounded-[4px] text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      mobilePaneTab === t.id
                        ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                        : 'text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                    }`}
                  >
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* 3. Main 3-Split Workspace: Layouts 156px | Field Editor 45% | Live Preview 55% */}
            <main
              className={`flex-1 min-h-0 overflow-hidden ${
                isFullscreen || isFocusReadMode
                  ? 'flex'
                  : 'grid grid-cols-1 lg:grid-cols-[156px_minmax(0,9fr)_minmax(0,11fr)]'
              }`}
            >
              {/* Pane 1 (156px): Slide Layout Picker (Single Column) */}
              {!isFullscreen && !isFocusReadMode && (
                <div
                  className={`min-h-0 min-w-0 h-full overflow-hidden ${
                    mobilePaneTab === 'layout' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <LayoutPickerPane
                    activeLayoutId={rawActiveSlide?.layoutPreset || rawActiveSlide?.type}
                    onSelectLayout={(layoutId) => {
                      setSmartLayoutSession(null);
                      handleApplyLayoutToCurrent(layoutId);
                      setMobilePaneTab('edit');
                    }}
                  />
                </div>
              )}

              {/* Pane 2 (45%): MS Access–Style Structured Field Form Editor */}
              {!isFullscreen && !isFocusReadMode && (
                <div
                  className={`min-h-0 min-w-0 h-full overflow-hidden ${
                    mobilePaneTab === 'edit' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <SlideFieldEditorPane
                    slide={rawActiveSlide}
                    slideIndex={currentSlideIdx}
                    totalSlides={slides.length}
                    onUpdateSlide={(updater) => {
                      if (smartLayoutSession) setSmartLayoutSession(null);
                      updateCurrentSlide(updater);
                    }}
                    onOpenImageDock={() => setActiveInsertTool('image')}
                    onRegisterInsertIconHandler={handleRegisterFieldIconHandler}
                  />
                </div>
              )}

              {/* Pane 3 (55%): Live Slide Preview Stage */}
              <div
                className={`min-h-0 min-w-0 h-full flex-col overflow-hidden relative bg-[var(--studio-stage-bg)] ${
                  isFullscreen || isFocusReadMode
                    ? 'flex flex-1'
                    : mobilePaneTab === 'preview'
                    ? 'flex'
                    : 'hidden lg:flex'
                }`}
              >
                {/* Compact Preview Toolbar (44px aligned across all 3 panes) */}
                {!isFullscreen && !isFocusReadMode && (
                  <div className="h-[44px] px-3 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center justify-between gap-2 shrink-0 select-none">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[13px] font-bold text-[var(--studio-ink)] truncate hidden sm:inline">
                        미리보기
                      </span>
                      <button
                        type="button"
                        onClick={handleSmartLayoutTrigger}
                        disabled={!rawActiveSlide}
                        aria-pressed={isSmartLayoutActive}
                        title="현재 내용을 유지하며 잘 맞는 레이아웃을 순서대로 미리 봅니다"
                        className={`h-8 px-2.5 rounded-[4px] border text-[12px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                          isSmartLayoutActive
                            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                            : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        <Wand2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>스마트 레이아웃</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                      {/* Preview Zoom Controls */}
                      <div
                        role="group"
                        aria-label="미리보기 확대/축소"
                        className="inline-flex items-center rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] p-0.5"
                      >
                        <button
                          type="button"
                          onClick={handleZoomOut}
                          disabled={previewZoom <= 0.5}
                          title="미리보기 축소 (-10%)"
                          aria-label="미리보기 축소"
                          className="w-7 h-7 rounded-[3px] inline-flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-current/8 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <ZoomOut className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={handleZoomReset}
                          title="화면 맞춤(100%)으로 초기화"
                          aria-label={`현재 확대 비율 ${Math.round(previewZoom * 100)}%, 클릭하여 100%로 초기화`}
                          className={`h-7 min-w-[46px] px-1.5 rounded-[3px] font-mono text-[11.5px] font-semibold tabular-nums cursor-pointer transition-colors ${
                            previewZoom !== 1
                              ? 'text-[var(--studio-accent)] hover:bg-current/8'
                              : 'text-[var(--studio-ink)] hover:bg-current/8'
                          }`}
                        >
                          {Math.round(previewZoom * 100)}%
                        </button>
                        <button
                          type="button"
                          onClick={handleZoomIn}
                          disabled={previewZoom >= 2}
                          title="미리보기 확대 (+10%)"
                          aria-label="미리보기 확대"
                          className="w-7 h-7 rounded-[3px] inline-flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-current/8 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <ZoomIn className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      </div>

                      {viewerOrientation === '9:16' && (
                        <button
                          type="button"
                          onClick={() => {
                            setExportModalInitialTab('kakao');
                            setIsExportModalOpen(true);
                          }}
                          className="h-8 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] hover:border-[var(--studio-accent)] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                          <span className="hidden sm:inline">카톡 공유</span>
                        </button>
                      )}
                      <div
                        role="group"
                        aria-label="화면 비율 선택"
                        className="inline-flex items-center rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] p-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleChangeViewerOrientation('16:9')}
                          aria-pressed={viewerOrientation === '16:9'}
                          className={`h-7 px-2.5 rounded-[3px] inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer ${
                            viewerOrientation === '16:9'
                              ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                              : 'text-[var(--studio-ink-secondary)]'
                          }`}
                        >
                          <Monitor className="w-3.5 h-3.5" />
                          <span>16:9</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChangeViewerOrientation('9:16')}
                          aria-pressed={viewerOrientation === '9:16'}
                          className={`h-7 px-2.5 rounded-[3px] inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer ${
                            viewerOrientation === '9:16'
                              ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                              : 'text-[var(--studio-ink-secondary)]'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>9:16</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Smart Layout Confirm / Cancel Mini Bar (docked above stage, clears bottom floating dock) */}
                {isSmartLayoutActive && smartLayoutSession && smartLayoutCandidate && (
                  <SmartLayoutBar
                    currentIndex={smartLayoutSession.candidateIdx}
                    totalCount={smartLayoutSession.candidates.length}
                    layoutName={smartLayoutCandidate.nameKo}
                    onPrev={handleSmartLayoutPrev}
                    onNext={handleSmartLayoutNext}
                    onConfirm={handleSmartLayoutConfirm}
                    onCancel={handleSmartLayoutCancel}
                  />
                )}

                {/* Stage Area */}
                <div
                  ref={previewContainerRef}
                  className={`group/stage flex-1 flex relative select-none transition-colors duration-200 ${
                    isFullscreen
                      ? 'fixed inset-0 z-50 bg-[#050506] p-0 m-0 w-screen h-screen items-center justify-center overflow-hidden'
                      : isFocusReadMode
                      ? `bg-[var(--studio-stage-bg)] p-8 sm:p-12 ${
                          previewZoom > 1 ? 'overflow-auto custom-scrollbar' : 'items-center justify-center overflow-hidden'
                        }`
                      : `bg-[var(--studio-stage-bg)] p-3 sm:p-4 ${
                          previewZoom > 1 ? 'overflow-auto custom-scrollbar' : 'items-center justify-center overflow-hidden'
                        }`
                  }`}
                  style={{
                    backgroundImage: isFullscreen ? undefined : 'var(--studio-stage-vignette)',
                    touchAction: isFullscreen ? 'pan-y' : undefined,
                  }}
                  id="slide-stage-preview"
                  onMouseMove={handleStageMouseMove}
                  {...fullscreenSwipeHandlers}
                >
                  {isFocusReadMode && !isFullscreen && (
                    <button
                      type="button"
                      onClick={toggleFocusReadMode}
                      className="absolute top-5 right-6 z-40 px-3.5 py-2 rounded-[4px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg"
                    >
                      <Minimize2 className="w-4 h-4 text-[var(--studio-accent)]" />
                      <span>집중 모드 종료</span>
                    </button>
                  )}

                  <FullscreenPresenterHUD
                    isFullscreen={isFullscreen}
                    showHud={showFullscreenHud}
                    slides={displaySlides}
                    currentSlideIdx={currentSlideIdx}
                    isPlaying={isPlaying}
                    isEdgeToEdge={isEdgeToEdge}
                    timerSeconds={timerSeconds}
                    formatTimer={formatTimer}
                    onChangeSlideIdx={changeSlideIdx}
                    onTogglePlay={togglePlay}
                    onToggleEdgeToEdge={toggleEdgeToEdge}
                    onExitFullscreen={toggleFullscreen}
                  />

                  {effectiveActiveSlide ? (
                    viewerOrientation === '9:16' ? (
                      <div className="m-auto shrink-0 flex flex-col items-center justify-center gap-2">
                        <div
                          id="slide-presentation-canvas"
                          className="relative flex items-center justify-center overflow-hidden rounded-[4px] ring-1 ring-[var(--studio-border-strong)]"
                          style={{
                            width: isFullscreen
                              ? 'min(100vw, calc(100vh * (9 / 16)))'
                              : `${1080 * effectiveVerticalScaleFactor}px`,
                            height: isFullscreen
                              ? 'min(100vh, calc(100vw * (16 / 9)))'
                              : `${1920 * effectiveVerticalScaleFactor}px`,
                            boxShadow: 'var(--studio-canvas-shadow)',
                            backgroundColor: currentTheme.previewColors?.bg,
                          }}
                        >
                          <div
                            style={{
                              width: '1080px',
                              height: '1920px',
                              transform: `scale(${effectiveVerticalScaleFactor})`,
                              transformOrigin: 'center center',
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              marginLeft: '-540px',
                              marginTop: '-960px',
                            }}
                          >
                            <MobileCardRenderer
                              slide={effectiveActiveSlide}
                              currentTheme={currentTheme}
                              cardIndex={currentSlideIdx}
                              totalCards={displaySlides.length}
                              ratio="9:16"
                              masterConfig={displayMasterConfig}
                              fontSetId={activeFontSetId}
                              activeAccentHex={activeAccentHex}
                              slideFontScale={slideFontScale}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        id="slide-presentation-canvas"
                        className={`m-auto shrink-0 relative flex items-center justify-center pointer-events-auto select-text overflow-hidden ${
                          isFullscreen
                            ? isEdgeToEdge
                              ? 'rounded-none shadow-none'
                              : 'rounded-[2px] ring-1 ring-white/15'
                            : 'rounded-[3px] ring-1 ring-[var(--studio-border-strong)]'
                        } ${currentTheme.bg} ${currentTheme.text}`}
                        style={{
                          width: isFullscreen
                            ? 'min(100vw, calc(100vh * (16 / 9)))'
                            : `${1920 * effectiveScaleFactor}px`,
                          height: isFullscreen
                            ? 'min(100vh, calc(100vw * (9 / 16)))'
                            : `${1080 * effectiveScaleFactor}px`,
                          maxWidth: 'none',
                          maxHeight: 'none',
                          backgroundColor: currentTheme.previewColors?.bg,
                          color: currentTheme.previewColors?.text,
                          boxShadow: isFullscreen && isEdgeToEdge ? 'none' : 'var(--studio-canvas-shadow)',
                          fontFamily: 'var(--slide-font-family)',
                          ['--accent-color' as any]: activeAccentHex,
                          ['--accent-bg' as any]: hexToRgba(activeAccentHex, 0.12),
                          ['--accent-border' as any]: hexToRgba(activeAccentHex, 0.24),
                        }}
                      >
                        <div
                          style={{
                            width: '1920px',
                            height: '1080px',
                            transform: `scale(${effectiveScaleFactor})`,
                            transformOrigin: 'center center',
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            marginLeft: '-960px',
                            marginTop: '-540px',
                          }}
                        >
                          {exportConfig.transition === 'none' ? (
                            <div key={currentSlideIdx} className="absolute inset-0">
                              <SlideRenderer
                                slide={effectiveActiveSlide}
                                currentTheme={currentTheme}
                                slideIndex={currentSlideIdx}
                                totalSlides={displaySlides.length}
                                allSlides={displaySlides}
                                masterConfig={displayMasterConfig}
                                onNavigateToSlide={changeSlideIdx}
                                transitionType="none"
                                transitionDuration={transitionDuration}
                                fontSetId={activeFontSetId}
                                slideFontScale={slideFontScale}
                                onUpdateTextScale={handleUpdateTextScale}
                                editable={!isFullscreen && !isPlaying && !securityConfig.enabled && !isSmartLayoutActive}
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
                                onUpdateCanvasElement={handleUpdateCanvasElement}
                                onBatchUpdateCanvasElements={handleBatchUpdateCanvasElements}
                                onDeleteMultipleCanvasElements={handleRemoveMultipleCanvasElements}
                                onReorderCanvasElement={handleReorderCanvasElement}
                                onUpdateObjectLayout={handleUpdateObjectLayout}
                                onChangeChartType={handleUpdateChartTypeToCurrentSlide}
                                pendingSelectElementToken={pendingSelectElementToken}
                                onConsumePendingSelectElement={consumePendingSelectElement}
                                onNotify={addToast}
                              />
                            </div>
                          ) : (
                            <AnimatePresence mode="wait" custom={slideDirection}>
                              <motion.div
                                key={currentSlideIdx}
                                custom={slideDirection}
                                initial={{ opacity: 0, x: slideDirection > 0 ? 48 : -48 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: slideDirection > 0 ? -48 : 48 }}
                                transition={{ duration: transitionDuration, ease: [0.16, 1, 0.3, 1] }}
                                className="absolute inset-0"
                              >
                                <SlideRenderer
                                  slide={effectiveActiveSlide}
                                  currentTheme={currentTheme}
                                  slideIndex={currentSlideIdx}
                                  totalSlides={displaySlides.length}
                                  allSlides={displaySlides}
                                  masterConfig={displayMasterConfig}
                                  onNavigateToSlide={changeSlideIdx}
                                  transitionType={exportConfig.transition}
                                  transitionDuration={transitionDuration}
                                  fontSetId={activeFontSetId}
                                  slideFontScale={slideFontScale}
                                  onUpdateTextScale={handleUpdateTextScale}
                                  editable={!isFullscreen && !isPlaying && !securityConfig.enabled && !isSmartLayoutActive}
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
                                  onUpdateCanvasElement={handleUpdateCanvasElement}
                                  onBatchUpdateCanvasElements={handleBatchUpdateCanvasElements}
                                  onDeleteMultipleCanvasElements={handleRemoveMultipleCanvasElements}
                                  onReorderCanvasElement={handleReorderCanvasElement}
                                  onUpdateObjectLayout={handleUpdateObjectLayout}
                                  onChangeChartType={handleUpdateChartTypeToCurrentSlide}
                                  pendingSelectElementToken={pendingSelectElementToken}
                                  onConsumePendingSelectElement={consumePendingSelectElement}
                                  onNotify={addToast}
                                />
                              </motion.div>
                            </AnimatePresence>
                          )}

                          <AnimatePresence>
                            {showTransitionIndicator && exportConfig.transition !== 'none' && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="absolute bottom-[40px] left-1/2 -translate-x-1/2 z-40 pointer-events-none"
                              >
                                <div className="flex items-center gap-2 px-4 py-1.5 rounded-[4px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] font-mono text-[13px] text-[var(--studio-ink)] shadow-lg">
                                  <Sparkles className="w-4 h-4 text-[var(--studio-accent)]" />
                                  <span className="uppercase">{exportConfig.transition}</span>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    )
                  ) : (
                    <p className="text-[15px] text-[var(--studio-ink-muted)]">
                      새 슬라이드를 추가해 주세요.
                    </p>
                  )}

                  {viewerOrientation === '16:9' && copiedSlideObject && !isFullscreen && !isPlaying && !isFocusReadMode && !securityConfig.enabled && (
                    <button
                      type="button"
                      onClick={() => handlePasteSlideObject()}
                      className="absolute bottom-3 right-3 z-30 h-9 px-3 rounded-[4px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                      <span>{copiedSlideObject.label} 붙여넣기</span>
                    </button>
                  )}

                  {isFocusReadMode && !isFullscreen && (
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 rounded-[6px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] shadow-xl">
                      <BookOpen className="w-4 h-4 text-[var(--studio-accent)]" />
                      <span className="font-mono text-[13px] tabular-nums">
                        {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => changeSlideIdx((p) => Math.max(0, p - 1))}
                        disabled={currentSlideIdx === 0}
                        className="w-8 h-8 rounded-[4px] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => changeSlideIdx((p) => Math.min(slides.length - 1, p + 1))}
                        disabled={currentSlideIdx === slides.length - 1}
                        className="w-8 h-8 rounded-[4px] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleFocusReadMode}
                        className="h-8 px-3 rounded-[4px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border-strong)] text-[13px] font-semibold cursor-pointer"
                      >
                        종료
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </main>

            {/* 4. Icon-Only Bottom Dock (4 Insert Tools + 6 Style Tools) */}
            {!isFullscreen && !isFocusReadMode && (
              <InsertMiniDock
                activeTool={activeInsertTool}
                onChangeActiveTool={setActiveInsertTool}
                activeSlide={activeSlide}
                slidesCount={slides.length}
                currentThemeId={activeCanvasThemeId}
                currentTheme={currentTheme}
                customThemes={customThemes}
                onChangeTheme={handleChangeTheme}
                onOpenCustomThemeModal={handleOpenCustomThemeModal}
                onDeleteCustomTheme={handleDeleteCustomTheme}
                currentFontSetId={activeFontSetId}
                onChangeFontSet={handleChangeFontSet}
                customAccentColor={customAccentColor || undefined}
                activeAccentHex={activeAccentHex}
                onChangeAccentColor={handleChangeAccentColor}
                onUpdateSlideBackground={handleUpdateSlideBackground}
                onApplyBackgroundToAllSlides={handleApplyBackgroundToAllSlides}
                onResetAllBackgrounds={handleResetAllBackgrounds}
                transitionEffect={exportConfig.transition}
                onChangeTransitionEffect={(effect) =>
                  setExportConfig((prev) => ({ ...prev, transition: effect }))
                }
                transitionDuration={transitionDuration}
                onChangeTransitionDuration={handleChangeTransitionDuration}
                slideFontScale={slideFontScale}
                onChangeSlideFontScale={handleChangeSlideFontScale}
                uiFontScale={uiFontScale}
                onChangeUiFontScale={handleChangeUiFontScale}
                isGuestSession={isGuestSession}
                onInsertIcon={handleInsertIconFromDock}
                onInsertImage={handleInsertImageToCurrentSlide}
                onInsertCanvasElement={handleInsertCanvasElement}
                onInsertTable={handleInsertTableToCurrentSlide}
                onInsertChart={handleInsertChartToCurrentSlide}
                isTableSortable={isTableSortable}
                onToggleTableSortable={setIsTableSortable}
                onSortTable={onSortTable}
                tableSortState={activeSlideSortState}
              />
            )}

            {/* Modals */}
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
              timerSeconds={timerSeconds}
              isTimerRunning={isTimerRunning}
              onToggleTimer={toggleTimer}
              onResetTimer={resetTimer}
              formatTimer={formatTimer}
              isExportModalOpen={isExportModalOpen}
              onCloseExportModal={() => {
                setIsExportModalOpen(false);
                setExportModalInitialTab('standard');
              }}
              onCopyHtml={handleCopyCode}
              isCopiedHtml={copied}
              onOpenSimulator={() => setShowHtmlPreview(true)}
              onExportPdf={handleExportToPdf}
              isExportingPdf={isExportingPdf}
              pdfProgress={pdfProgress}
              onExportPngZip={handleExportPngZip}
              isExportingPng={isExportingPng}
              pngProgress={pngProgress}
              onExportPptx={handleExportPptx}
              isExportingPptx={isExportingPptx}
              pptxProgress={pptxProgress}
              onPrintVectorPdf={handlePrintVectorPdf}
              onDownloadMarkdown={handleDownloadBackupMarkdown}
              docTitle={displayDocTitle}
              exportInitialTab={exportModalInitialTab}
              currentTheme={currentTheme}
              exportConfig={displayExportConfig}
              masterConfig={displayMasterConfig}
              fontSetId={activeFontSetId}
              activeAccentHex={activeAccentHex}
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

            <ProjectLibraryModal
              isOpen={isProjectLibraryOpen}
              onClose={() => setIsProjectLibraryOpen(false)}
              decks={decks}
              activeDeckId={activeDeckId}
              isGuestSession={isGuestSession}
              onSelectDeck={handleSelectDeck}
              onCreateDeck={handleCreateDeckAdapter}
              onDuplicateDeck={handleDuplicateDeck}
              onRenameDeck={handleRenameDeck}
              onDeleteDeck={handleDeleteDeck}
            />

            <CommandPaletteModal
              isOpen={isCommandPaletteOpen}
              onClose={() => setIsCommandPaletteOpen(false)}
              slides={displaySlides}
              currentSlideIdx={currentSlideIdx}
              onReplaceSlides={setSlides}
              onSelectSlide={changeSlideIdx}
              onAddSlide={() => handleAddSlide()}
              onDuplicateSlide={() => handleDuplicateSlide(currentSlideIdx)}
              onToggleFullscreen={toggleFullscreen}
              onOpenPrompter={() => setShowPrompterModal(true)}
              onOpenExporter={() => {
                setExportModalInitialTab('standard');
                setIsExportModalOpen(true);
              }}
              onOpenProjectLibrary={() => setIsProjectLibraryOpen(true)}
              onOpenSlideSorter={() => setIsSlideSorterOpen(true)}
              onOpenImageGallery={() => setActiveInsertTool('image')}
              onToggleFocusReadMode={toggleFocusReadMode}
              onOpenShortcuts={() => setIsShortcutsOpen(true)}
              onUndo={() => {
                handleUndo();
              }}
              onRedo={() => {
                handleRedo();
              }}
              canUndo={canUndo}
              canRedo={canRedo}
              onToast={addToast}
            />

            <SlideSorterModal
              isOpen={isSlideSorterOpen}
              onClose={() => setIsSlideSorterOpen(false)}
              slides={displaySlides}
              currentSlideIdx={currentSlideIdx}
              currentTheme={currentTheme}
              masterConfig={displayMasterConfig}
              fontSetId={activeFontSetId}
              slideFontScale={slideFontScale}
              activeAccentHex={activeAccentHex}
              onSelectSlide={changeSlideIdx}
              onMoveSlide={moveSlide}
              onDuplicateSlide={handleDuplicateSlide}
              onDeleteSlide={handleDeleteSlide}
              onAddSlide={() => handleAddSlide()}
            />
          </>
        )}
      </div>

      <OfflineBanner />

      {/* PDF & PNG Offscreen Render Canvas */}
      {isAuthenticated && (isExportingPdf || isExportingPng) && (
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
                overflow: 'hidden',
              }}
            >
              <SlideRenderer
                slide={slide}
                currentTheme={currentTheme}
                slideIndex={sIdx}
                totalSlides={displaySlides.length}
                masterConfig={displayMasterConfig}
                fontSetId={activeFontSetId}
                slideFontScale={slideFontScale}
              />
            </div>
          ))}
        </div>
      )}

      {/* Vector Print Deck */}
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
                slideFontScale={slideFontScale}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
