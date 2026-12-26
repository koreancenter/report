import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Minimize2,
  BookOpen,
  ClipboardPaste,
  PanelLeft,
  Monitor,
  Smartphone,
  MessageCircle
} from 'lucide-react';
import { Header } from './components/Header';
import { LeftSidebar, SidebarViewMode } from './components/LeftSidebar';
import { EditorInsertTool } from './components/EditorInsertTray';
import { ScrollToSlideToken } from './components/RetroTiptapEditor';
import { DetachedSubPanelWindow } from './components/DetachedSubPanelWindow';
import {
  ALL_SIDEBAR_MODES,
  clampDetachedRect,
  useDetachedSubPanels,
} from './hooks/useDetachedSubPanels';
import { SlideRenderer } from './components/SlideRenderer';
import { MobileCardRenderer } from './components/MobileCardRenderer';
import { Viewer } from './components/Viewer';
import { BottomDock, TransitionVisualIcon } from './components/BottomDock';
import { ModalHub } from './components/ModalHub';
import { ProjectLibraryModal } from './components/ProjectLibraryModal';
import { ToastMessage, ToastContainer } from './components/Toast';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { LegalNoticeModal, LegalTabKey } from './components/LegalNoticeModal';
import { FullscreenPresenterHUD } from './components/FullscreenPresenterHUD';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { SlideSorterModal } from './components/SlideSorterModal';
import { OfflineBanner } from './components/OfflineBanner';
import { useExportHandlers } from './hooks/useExportHandlers';
import { useSwipeNavigation } from './hooks/useSwipeNavigation';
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
import { ExporterConfig, ThemeId, CuratedFontSetId, SlideTheme, ActiveTextCursorTarget } from './types';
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
  insertTokenInSlideFieldAtOffset,
  insertTokenInMarkdownTableCell,
} from './utils/slideUtils';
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
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [isSlideSorterOpen, setIsSlideSorterOpen] = useState<boolean>(false);

  const hasAccountOrPin = Boolean(localAccountState) || isPinSetState;
  const isAuthenticated = (hasAccountOrPin && !isVaultLockedState) || isGuestSession;
  const isSandboxMode = !isAuthenticated || isGuestSession;

  // 2. Floating Outline / Editor Window, Focus Mode, Active Editing Dimming
  const DEFAULT_FLOATING_POS = { x: 16, y: 14 };
  const DEFAULT_FLOATING_SIZE = { width: 416, height: 620 };

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [sidebarMode, setSidebarMode] = useState<SidebarViewMode>('tiptap');
  const [activeInsertTool, setActiveInsertTool] = useState<EditorInsertTool>(null);
  const [scrollToSlideToken, setScrollToSlideToken] = useState<ScrollToSlideToken | null>(null);
  const [isFocusReadMode, setIsFocusReadMode] = useState<boolean>(false);
  const [isEditingText, setIsEditingText] = useState<boolean>(false);

  const mainWorkspaceRef = useRef<HTMLElement | null>(null);
  const [mainWorkspaceBounds, setMainWorkspaceBounds] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? Math.max(360, window.innerHeight - 104) : 720,
  });

  const [floatingPanelPos, setFloatingPanelPos] = useState<{ x: number; y: number }>(() => {
    if (isSandboxMode) return DEFAULT_FLOATING_POS;
    try {
      const saved = localStorage.getItem('reportm_floating_panel_pos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
          return { x: parsed.x, y: parsed.y };
        }
      }
    } catch (_) {}
    return DEFAULT_FLOATING_POS;
  });

  const [floatingPanelSize, setFloatingPanelSize] = useState<{ width: number; height: number }>(() => {
    if (isSandboxMode) return DEFAULT_FLOATING_SIZE;
    try {
      const saved = localStorage.getItem('reportm_floating_panel_size');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.width === 'number' && typeof parsed?.height === 'number') {
          return {
            width: Math.min(640, Math.max(340, parsed.width)),
            height: Math.min(960, Math.max(300, parsed.height)),
          };
        }
      }
    } catch (_) {}
    return DEFAULT_FLOATING_SIZE;
  });

  const [isFloatingPanelMinimized, setIsFloatingPanelMinimized] = useState<boolean>(() => {
    if (isSandboxMode) return false;
    try {
      return localStorage.getItem('reportm_floating_panel_minimized') === 'true';
    } catch (_) {
      return false;
    }
  });

  const [isPanelDocked, setIsPanelDocked] = useState<boolean>(() => {
    if (isSandboxMode) return true;
    try {
      const saved = localStorage.getItem('reportm_panel_dock_mode');
      return saved ? saved === 'docked' : true;
    } catch (_) {
      return true;
    }
  });

  const [isInteractingFloatingPanel, setIsInteractingFloatingPanel] = useState<boolean>(false);

  const clampedFloatingPanel = useMemo(() => {
    const pad = 8;
    const mainW = Math.max(360, mainWorkspaceBounds.width);
    const mainH = Math.max(320, mainWorkspaceBounds.height);
    const maxW = Math.max(340, Math.min(640, mainW - pad * 2));
    const width = Math.round(Math.min(maxW, Math.max(340, floatingPanelSize.width)));
    const maxH = Math.max(260, mainH - 24);
    const height = Math.round(Math.min(maxH, Math.max(260, floatingPanelSize.height)));
    const effectiveHeight = isFloatingPanelMinimized ? 34 : height;
    const maxX = Math.max(pad, mainW - width - pad);
    const maxY = Math.max(pad, mainH - effectiveHeight - pad);
    const x = Math.round(Math.min(maxX, Math.max(pad, floatingPanelPos.x)));
    const y = Math.round(Math.min(maxY, Math.max(pad, floatingPanelPos.y)));
    return { x, y, width, height };
  }, [mainWorkspaceBounds, floatingPanelSize, floatingPanelPos, isFloatingPanelMinimized]);

  const {
    detachedModes,
    rects: detachedRects,
    interactingMode: interactingDetachedMode,
    highlightedMode: highlightedDetachedMode,
    bringToFront: bringFloatingPanelToFront,
    getZIndex: getFloatingPanelZIndex,
    detachPanel,
    redockPanel,
    redockAllPanels,
    focusDetachedPanel,
    toggleMinimizeDetached,
    resetDetachedRect,
    startDragDetached,
    startResizeDetached,
    reloadDetachedFromStorage,
    resetDetachedToSandbox,
  } = useDetachedSubPanels({
    isSandbox: isSandboxMode,
    bounds: mainWorkspaceBounds,
    workspaceRef: mainWorkspaceRef,
    onToast: addToast,
  });

  const attachedModes = useMemo(
    () => ALL_SIDEBAR_MODES.filter((m) => !detachedModes.includes(m)),
    [detachedModes]
  );

  // Keep active main-panel tab pointing at an attached mode when another mode is detached
  useEffect(() => {
    if (detachedModes.includes(sidebarMode) && attachedModes.length > 0) {
      setSidebarMode(attachedModes[0]);
    }
  }, [detachedModes, sidebarMode, attachedModes]);

  const handleSelectSidebarMode = useCallback(
    (mode: SidebarViewMode) => {
      if (detachedModes.includes(mode)) {
        focusDetachedPanel(mode);
        return;
      }
      setIsSidebarOpen(true);
      setIsFloatingPanelMinimized(false);
      setSidebarMode(mode);
      bringFloatingPanelToFront('main');
    },
    [detachedModes, focusDetachedPanel, bringFloatingPanelToFront]
  );

  const handleRedockSubPanel = useCallback(
    (mode: SidebarViewMode) => {
      redockPanel(mode);
      setSidebarMode(mode);
      setIsSidebarOpen(true);
      setIsFloatingPanelMinimized(false);
      bringFloatingPanelToFront('main');
    },
    [redockPanel, bringFloatingPanelToFront]
  );

  const handleRedockAllSubPanels = useCallback(() => {
    redockAllPanels();
    setIsSidebarOpen(true);
    setIsFloatingPanelMinimized(false);
    bringFloatingPanelToFront('main');
  }, [redockAllPanels, bringFloatingPanelToFront]);

  const handleResetFloatingPanel = useCallback(() => {
    setFloatingPanelPos(DEFAULT_FLOATING_POS);
    setFloatingPanelSize(DEFAULT_FLOATING_SIZE);
    setIsFloatingPanelMinimized(false);
    if (!isSandboxMode) {
      try {
        localStorage.removeItem('reportm_floating_panel_pos');
        localStorage.removeItem('reportm_floating_panel_size');
        localStorage.removeItem('reportm_floating_panel_minimized');
      } catch (_) {}
    }
  }, [isSandboxMode]);

  const handleToggleFloatingMinimize = useCallback(() => {
    setIsFloatingPanelMinimized((prev) => {
      const next = !prev;
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_floating_panel_minimized', String(next));
        } catch (_) {}
      }
      return next;
    });
  }, [isSandboxMode]);

  const handleTogglePanelDockMode = useCallback(() => {
    setIsPanelDocked((prev) => {
      const next = !prev;
      if (next) {
        setIsFloatingPanelMinimized(false);
      }
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_panel_dock_mode', next ? 'docked' : 'floating');
          if (next) {
            localStorage.setItem('reportm_floating_panel_minimized', 'false');
          }
        } catch (_) {}
      }
      return next;
    });
  }, [isSandboxMode]);

  const handleStartFloatingDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    bringFloatingPanelToFront('main');
    const startX = e.clientX;
    const startY = e.clientY;
    const originX = clampedFloatingPanel.x;
    const originY = clampedFloatingPanel.y;
    const panelW = clampedFloatingPanel.width;
    const panelH = isFloatingPanelMinimized ? 34 : clampedFloatingPanel.height;

    const mainEl = mainWorkspaceRef.current;
    const rect = mainEl?.getBoundingClientRect();
    const mainW = rect ? rect.width : mainWorkspaceBounds.width;
    const mainH = rect ? rect.height : mainWorkspaceBounds.height;
    const pad = 8;
    const maxX = Math.max(pad, mainW - panelW - pad);
    const maxY = Math.max(pad, mainH - panelH - pad);

    setIsInteractingFloatingPanel(true);
    let latestPos = { x: originX, y: originY };

    const onMove = (ev: PointerEvent) => {
      const nextX = Math.round(Math.min(maxX, Math.max(pad, originX + (ev.clientX - startX))));
      const nextY = Math.round(Math.min(maxY, Math.max(pad, originY + (ev.clientY - startY))));
      latestPos = { x: nextX, y: nextY };
      setFloatingPanelPos(latestPos);
    };

    const onUp = () => {
      setIsInteractingFloatingPanel(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (!isSandboxMode) {
        try {
          localStorage.setItem('reportm_floating_panel_pos', JSON.stringify(latestPos));
        } catch (_) {}
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }, [clampedFloatingPanel, isFloatingPanelMinimized, mainWorkspaceBounds, isSandboxMode]);

  const handleStartFloatingResize = useCallback(
    (edge: 'right' | 'bottom' | 'corner') => (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const originW = clampedFloatingPanel.width;
      const originH = clampedFloatingPanel.height;
      const originX = clampedFloatingPanel.x;
      const originY = clampedFloatingPanel.y;

      const mainEl = mainWorkspaceRef.current;
      const rect = mainEl?.getBoundingClientRect();
      const mainW = rect ? rect.width : mainWorkspaceBounds.width;
      const mainH = rect ? rect.height : mainWorkspaceBounds.height;
      const maxW = Math.max(340, Math.min(640, mainW - originX - 8));
      const maxH = Math.max(260, mainH - originY - 8);

      setIsInteractingFloatingPanel(true);
      let latestSize = { width: originW, height: originH };

      const onMove = (ev: PointerEvent) => {
        const nextW =
          edge === 'right' || edge === 'corner'
            ? Math.round(Math.min(maxW, Math.max(340, originW + (ev.clientX - startX))))
            : originW;
        const nextH =
          edge === 'bottom' || edge === 'corner'
            ? Math.round(Math.min(maxH, Math.max(260, originH + (ev.clientY - startY))))
            : originH;
        latestSize = { width: nextW, height: nextH };
        setFloatingPanelSize(latestSize);
      };

      const onUp = () => {
        setIsInteractingFloatingPanel(false);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (!isSandboxMode) {
          try {
            localStorage.setItem('reportm_floating_panel_size', JSON.stringify(latestSize));
          } catch (_) {}
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [clampedFloatingPanel, mainWorkspaceBounds, isSandboxMode]
  );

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
    handleUpdateChartTypeToCurrentSlide,
    onSortTable,
    onEditTableCell,
    tableSortState,
    handleApplyLayoutToCurrent,
    handleChangeSlideAlign,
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

  const [isTableSortable, setIsTableSortable] = useState<boolean>(false);
  const [isProjectLibraryOpen, setIsProjectLibraryOpen] = useState<boolean>(false);

  // Transition Animation Duration state (seconds)
  const [transitionDuration, setTransitionDuration] = useState<number>(() => {
    if (isSandboxMode) return 0.3;
    try {
      const saved = localStorage.getItem('reportm_slide_transition_duration');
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
        localStorage.setItem('reportm_slide_transition_duration', String(clamped));
      } catch (_) {}
    }
  }, [isSandboxMode]);

  // App-wide UI Font Scale (60+ accessibility zoom slider: 0.90 ~ 1.45)
  const [uiFontScale, setUiFontScale] = useState<number>(() => {
    if (isSandboxMode) return 1;
    try {
      const saved = localStorage.getItem('reportm_ui_font_scale');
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
        localStorage.setItem('reportm_ui_font_scale', String(clamped));
      } catch (_) {}
    }
  }, [isSandboxMode]);

  useEffect(() => {
    document.documentElement.style.setProperty('--ui-font-scale', String(uiFontScale));
  }, [uiFontScale]);

  // Global Slide Content Font Scale (applies across all slides: 0.75 ~ 1.50)
  const [slideFontScale, setSlideFontScale] = useState<number>(() => {
    if (isSandboxMode) return 1;
    try {
      const saved = localStorage.getItem('reportm_slide_font_scale');
      if (saved) {
        const parsed = parseFloat(saved);
        if (!Number.isNaN(parsed)) {
          return Math.min(1.5, Math.max(0.75, parsed));
        }
      }
    } catch (_) {}
    return 1;
  });

  const handleChangeSlideFontScale = useCallback((nextScale: number) => {
    const clamped = Math.round(Math.min(1.5, Math.max(0.75, nextScale)) * 100) / 100;
    setSlideFontScale(clamped);
    if (!isSandboxMode) {
      try {
        localStorage.setItem('reportm_slide_font_scale', String(clamped));
      } catch (_) {}
    }
  }, [isSandboxMode]);

  // Active Dynamic Color Accent (Palette Harmony Selector)
  const [customAccentColor, setCustomAccentColor] = useState<string | null>(() => {
    if (isSandboxMode) return null;
    try {
      return localStorage.getItem('reportm_slide_accent_color') || null;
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
      savedTheme = (localStorage.getItem('reportm_slide_theme_id') as ThemeId) || initialStudioTheme.slideThemeId;
      savedAccent = localStorage.getItem('reportm_slide_accent_color') || undefined;
      const d = localStorage.getItem('reportm_slide_transition_duration');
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
      return (localStorage.getItem('reportm_slide_font_set') as CuratedFontSetId) || 'editorial-minimal';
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
    verticalScaleFactor,
    isFullscreen,
    isEdgeToEdge,
    toggleEdgeToEdge,
    syncEdgeToEdgeFromStorage,
    showFullscreenHud,
    handleStageMouseMove,
    toggleFullscreen,
    resizeSlides
  } = useResponsiveViewport({
    isSidebarOpen: isSidebarOpen && isPanelDocked && attachedModes.length > 0 && !isFocusReadMode,
    isSandbox: isSandboxMode,
    onToast: addToast
  });

  useEffect(() => {
    const el = mainWorkspaceRef.current;
    if (!el) return;
    const updateBounds = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setMainWorkspaceBounds({ width: rect.width, height: rect.height });
      }
    };
    updateBounds();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateBounds);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateBounds);
    return () => window.removeEventListener('resize', updateBounds);
  }, [isAuthenticated, isFullscreen, isFocusReadMode]);

  // Re-scale canvas when Focus Read Mode, Dock Mode, or UI Font Scale changes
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
  }, [isFocusReadMode, isPanelDocked, uiFontScale, resizeSlides]);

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
  const [exportModalInitialTab, setExportModalInitialTab] = useState<'standard' | 'kakao'>('standard');
  const [viewerOrientation, setViewerOrientation] = useState<'16:9' | '9:16'>(() => {
    try {
      const saved = localStorage.getItem('reportm_viewer_orientation');
      return saved === '9:16' ? '9:16' : '16:9';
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
        } catch (_) {}
      }
      requestAnimationFrame(() => resizeSlides());
    },
    [isSandboxMode, resizeSlides]
  );

  useEffect(() => {
    const handleOpenImageDrawer = () => {
      setIsSidebarOpen(true);
      setIsFloatingPanelMinimized(false);
      setSidebarMode('tiptap');
      setActiveInsertTool('image');
      if (detachedModes.includes('tiptap')) {
        focusDetachedPanel('tiptap');
      }
    };
    window.addEventListener('atelier-open-image-drawer', handleOpenImageDrawer);
    return () => window.removeEventListener('atelier-open-image-drawer', handleOpenImageDrawer);
  }, [detachedModes, focusDetachedPanel]);

  const handleNavigateSlideWithEditorScroll = useCallback(
    (next: number | ((prev: number) => number)) => {
      const resolved = typeof next === 'function' ? next(currentSlideIdx) : next;
      changeSlideIdx(resolved);
      setScrollToSlideToken({ idx: resolved, ts: Date.now() });
    },
    [changeSlideIdx, currentSlideIdx]
  );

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

  const activeTextCursorRef = useRef<ActiveTextCursorTarget | null>(null);
  const tiptapInsertFnRef = useRef<((token: string) => boolean) | null>(null);
  const markdownRef = useRef(markdown);
  markdownRef.current = markdown;
  const currentSlideIdxRef = useRef(currentSlideIdx);
  currentSlideIdxRef.current = currentSlideIdx;

  useEffect(() => {
    if (activeTextCursorRef.current && activeTextCursorRef.current.slideIdx !== currentSlideIdx) {
      activeTextCursorRef.current = null;
    }
  }, [currentSlideIdx]);

  const handleCursorTargetChange = useCallback((target: ActiveTextCursorTarget | null) => {
    activeTextCursorRef.current = target;
  }, []);

  const handleRegisterTiptapInsert = useCallback(
    (fn: ((token: string) => boolean) | null) => {
      tiptapInsertFnRef.current = fn;
    },
    []
  );

  const handleInsertIconAtCursor = useCallback(
    (iconId: string) => {
      const token = `:${iconId}: `;
      const ev = new CustomEvent('atelier-insert-symbol', {
        detail: { token },
        cancelable: true,
      });
      if (!window.dispatchEvent(ev)) {
        return;
      }

      const target = activeTextCursorRef.current;
      const activeIdx = currentSlideIdxRef.current;

      if (target && target.slideIdx === activeIdx) {
        if (target.source === 'tiptap') {
          if (tiptapInsertFnRef.current?.(token)) {
            return;
          }
        } else if (target.source === 'markdown') {
          const currentMd = markdownRef.current;
          const safeStart = Math.max(0, Math.min(currentMd.length, target.start));
          const safeEnd = Math.max(safeStart, Math.min(currentMd.length, target.end));
          const updated =
            currentMd.slice(0, safeStart) + token + currentMd.slice(safeEnd);
          setMarkdown(updated);
          const nextCursor = safeStart + token.length;
          activeTextCursorRef.current = {
            ...target,
            start: nextCursor,
            end: nextCursor,
          };
          return;
        } else if (target.source === 'canvas-field') {
          const res = insertTokenInSlideFieldAtOffset(
            markdownRef.current,
            activeIdx,
            target.rawText,
            target.start,
            target.end,
            token,
            target.fieldHint
          );
          if (res) {
            setMarkdown(res.updatedMarkdown);
            activeTextCursorRef.current = {
              ...target,
              rawText: res.nextRawText,
              start: res.nextCursorOffset,
              end: res.nextCursorOffset,
            };
            return;
          }
        } else if (target.source === 'canvas-table-cell') {
          const res = insertTokenInMarkdownTableCell(
            markdownRef.current,
            activeIdx,
            target.rowIdx,
            target.colIdx,
            target.cellRaw,
            target.start,
            target.end,
            token
          );
          if (res) {
            setMarkdown(res.updatedMarkdown);
            activeTextCursorRef.current = {
              ...target,
              cellRaw: res.nextCellRaw,
              start: res.nextCursorOffset,
              end: res.nextCursorOffset,
            };
            return;
          }
        }
      }

      handleInsertIconToCurrentSlide(iconId);
    },
    [setMarkdown, handleInsertIconToCurrentSlide]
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
    setFloatingPanelPos(DEFAULT_FLOATING_POS);
    setFloatingPanelSize(DEFAULT_FLOATING_SIZE);
    setIsFloatingPanelMinimized(false);
    setIsPanelDocked(true);
    setActiveInsertTool(null);
    resetDetachedToSandbox();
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
      const savedPos = localStorage.getItem('reportm_floating_panel_pos');
      if (savedPos) {
        const p = JSON.parse(savedPos);
        setFloatingPanelPos(
          typeof p?.x === 'number' && typeof p?.y === 'number'
            ? { x: p.x, y: p.y }
            : DEFAULT_FLOATING_POS
        );
      } else {
        setFloatingPanelPos(DEFAULT_FLOATING_POS);
      }
      const savedSize = localStorage.getItem('reportm_floating_panel_size');
      if (savedSize) {
        const s = JSON.parse(savedSize);
        setFloatingPanelSize(
          typeof s?.width === 'number' && typeof s?.height === 'number'
            ? { width: Math.min(640, Math.max(340, s.width)), height: Math.min(960, Math.max(300, s.height)) }
            : DEFAULT_FLOATING_SIZE
        );
      } else {
        setFloatingPanelSize(DEFAULT_FLOATING_SIZE);
      }
      setIsFloatingPanelMinimized(localStorage.getItem('reportm_floating_panel_minimized') === 'true');
      const savedDock = localStorage.getItem('reportm_panel_dock_mode');
      setIsPanelDocked(savedDock ? savedDock === 'docked' : true);
    } catch {
      setFloatingPanelPos(DEFAULT_FLOATING_POS);
      setFloatingPanelSize(DEFAULT_FLOATING_SIZE);
      setIsFloatingPanelMinimized(false);
      setIsPanelDocked(true);
    }
    reloadDetachedFromStorage();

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
  }, [isAuthenticated, isFocusReadMode, uiFontScale, resizeSlides]);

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
      localStorage.setItem('reportm_welcome_completed', 'true');
      localStorage.setItem('reportm_has_seen_onboarding', 'true');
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
        localStorage.setItem('reportm_slide_font_set', fontSetId);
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
    addToast('info', `${def.displayName} 워크스페이스 테마가 적용되었습니다. (슬라이드 색상은 유지됩니다)`, '워크스페이스 테마');
  }, [isSandboxMode, addToast]);

  const handleChangeTheme = useCallback((themeId: ThemeId) => {
    setCustomAccentColor(null);
    setExportConfig(prev => ({
      ...prev,
      themeId,
      customAccentColor: undefined,
    }));
    if (!isSandboxMode) {
      try {
        localStorage.setItem('reportm_slide_theme_id', themeId);
        localStorage.removeItem('reportm_slide_accent_color');
      } catch (_) {}
    }
    const targetTheme = allThemes[themeId] || SLIDE_THEMES[themeId];
    if (targetTheme) {
      const cleanName = targetTheme.name.split('(')[0].trim();
      addToast('info', `'${cleanName}' 테마가 슬라이드에 적용되었습니다.`, '슬라이드 테마');
    }
  }, [isSandboxMode, allThemes, addToast]);

  const handleChangeAccentColor = useCallback((hex: string) => {
    const nextVal = hex && hex.trim() ? hex.trim() : null;
    setCustomAccentColor(nextVal);
    setExportConfig(prev => ({ ...prev, customAccentColor: nextVal || undefined }));
    try {
      if (nextVal) {
        if (!isSandboxMode) {
          localStorage.setItem('reportm_slide_accent_color', nextVal);
        }
        addToast('info', `슬라이드 강조 톤이 '${nextVal}'(으)로 적용되었습니다.`, '컬러 팔레트');
      } else {
        if (!isSandboxMode) {
          localStorage.removeItem('reportm_slide_accent_color');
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
    setIsImageGalleryOpen: (value) => {
      setIsImageGalleryOpen((prev) => {
        const next = typeof value === 'function' ? value(prev) : value;
        if (next) {
          setIsSidebarOpen(true);
          setIsFloatingPanelMinimized(false);
          setSidebarMode('tiptap');
          setActiveInsertTool('image');
        } else {
          setActiveInsertTool((cur) => (cur === 'image' ? null : cur));
        }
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
    onOpenCommandPalette: () => setIsCommandPaletteOpen(prev => !prev),
    onPasteCopiedObject:
      copiedSlideObject && !isFullscreen && !isPlaying && !securityConfig.enabled
        ? () => handlePasteSlideObject()
        : undefined,
  });

  // Quick 'G' hotkey to toggle visual Slide Sorter overview outside fullscreen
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

  // 13. Standalone HTML & PDF compilation (slide theme stays independent from studio workspace theme)
  const activeCanvasThemeId = exportConfig.themeId;
  const baseTheme = allThemes[activeCanvasThemeId] || SLIDE_THEMES['studio-bw'];
  const currentTheme = useMemo(() => {
    return customAccentColor
      ? createThemeWithCustomAccent(baseTheme, customAccentColor)
      : baseTheme;
  }, [baseTheme, customAccentColor]);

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
        currentTheme,
        slideFontScale
      ),
    [displaySlides, displayExportConfig, displayDocTitle, activeFontSetId, currentTheme, slideFontScale]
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

  // Mobile/Tablet swipe & edge-tap navigation during fullscreen presentation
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

  const isViewerMode = window.location.pathname.startsWith('/view');
  if (isViewerMode) {
    return (
      <Viewer
        markdown={markdown}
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
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={() => { handleUndo(); }}
                onRedo={() => { handleRedo(); }}
                onOpenProjectLibrary={() => setIsProjectLibraryOpen(true)}
                decksCount={decks.length || 1}
                onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
              />
            )}

            {/* 2. Workspace: Full-Bleed Stage + Floating Outline/Editor Window */}
            <main
              ref={mainWorkspaceRef}
              className="flex flex-1 overflow-hidden relative bg-[var(--studio-bg)] select-none"
            >

          {/* Docked or Draggable Floating Outline/Editor Panel */}
          {isSidebarOpen && attachedModes.length > 0 && !isFocusReadMode && !isFullscreen && (
            isPanelDocked ? (
              <aside
                aria-label="탐색 및 원고 편집 좌측 고정 패널"
                style={{ width: `${clampedFloatingPanel.width}px` }}
                className="no-print relative h-full shrink-0 flex flex-col bg-[var(--studio-surface)] border-r border-[var(--studio-border)] z-20"
              >
                <LeftSidebar
                  markdown={markdown}
                  setMarkdown={setMarkdown}
                  slides={slides}
                  previewSlides={displaySlides}
                  currentSlideIdx={currentSlideIdx}
                  setCurrentSlideIdx={changeSlideIdx}
                  scrollToSlideToken={scrollToSlideToken}
                  currentThemeId={activeCanvasThemeId}
                  currentTheme={currentTheme}
                  activeAccentHex={activeAccentHex}
                  currentFontSetId={activeFontSetId}
                  onChangeFontSet={handleChangeFontSet}
                  slideFontScale={slideFontScale}
                  onChangeSlideFontScale={handleChangeSlideFontScale}
                  viewMode={sidebarMode}
                  onChangeViewMode={setSidebarMode}
                  onAddSlide={() => handleAddSlide()}
                  onDuplicateSlide={(idx) => handleDuplicateSlide(idx)}
                  onDeleteSlide={(idx) => handleDeleteSlide(idx)}
                  onOpenSlideSorter={() => setIsSlideSorterOpen(true)}
                  onMoveSlide={moveSlide}
                  onEditingFocusChange={setIsEditingText}
                  onCursorTargetChange={handleCursorTargetChange}
                  onRegisterTiptapInsert={handleRegisterTiptapInsert}
                  detachedModes={detachedModes}
                  onDetachMode={detachPanel}
                  onRedockMode={handleRedockSubPanel}
                  onRedockAll={handleRedockAllSubPanels}
                  onFocusDetachedMode={focusDetachedPanel}
                  activeInsertTool={activeInsertTool}
                  onChangeActiveInsertTool={setActiveInsertTool}
                  isGuestSession={isGuestSession}
                  onInsertIcon={handleInsertIconAtCursor}
                  onInsertImage={handleInsertImageToCurrentSlide}
                  onInsertCanvasElement={handleInsertCanvasElement}
                  onInsertTable={handleInsertTableToCurrentSlide}
                  onInsertChart={handleInsertChartToCurrentSlide}
                  isTableSortable={isTableSortable}
                  onToggleTableSortable={setIsTableSortable}
                  onSortTable={onSortTable}
                  tableSortState={activeSlideSortState}
                  onRequestEditSlide={(idx) => {
                    handleNavigateSlideWithEditorScroll(idx);
                    if (detachedModes.includes('tiptap')) {
                      focusDetachedPanel('tiptap');
                    } else {
                      setIsSidebarOpen(true);
                      setIsFloatingPanelMinimized(false);
                      setSidebarMode('tiptap');
                    }
                  }}
                  floatingControls={{
                    isDocked: true,
                    onToggleDockMode: handleTogglePanelDockMode,
                    isMinimized: false,
                    onToggleMinimize: handleToggleFloatingMinimize,
                    onResetPosition: handleResetFloatingPanel,
                    onClose: () => setIsSidebarOpen(false),
                    onStartDrag: handleStartFloatingDrag,
                  }}
                />
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="고정 패널 가로 크기 조절"
                  onPointerDown={handleStartFloatingResize('right')}
                  onDoubleClick={handleResetFloatingPanel}
                  title="드래그하여 패널 너비 조절 · 더블클릭 시 초기화"
                  className="absolute top-0 right-0 bottom-0 w-1.5 z-20 cursor-ew-resize hover:bg-[var(--studio-accent)]/35 transition-colors"
                />
              </aside>
            ) : (
              <div
                role="dialog"
                aria-label="탐색 및 원고 편집 플로팅 패널"
                onPointerDown={() => bringFloatingPanelToFront('main')}
                style={{
                  left: `${clampedFloatingPanel.x}px`,
                  top: `${clampedFloatingPanel.y}px`,
                  width: `${clampedFloatingPanel.width}px`,
                  height: isFloatingPanelMinimized ? 'auto' : `${clampedFloatingPanel.height}px`,
                  zIndex: getFloatingPanelZIndex('main'),
                }}
                className={`no-print absolute flex flex-col rounded-[4px] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.28)] overflow-hidden ${
                  isInteractingFloatingPanel ? '' : 'transition-[box-shadow] duration-150'
                }`}
              >
                <LeftSidebar
                  markdown={markdown}
                  setMarkdown={setMarkdown}
                  slides={slides}
                  previewSlides={displaySlides}
                  currentSlideIdx={currentSlideIdx}
                  setCurrentSlideIdx={changeSlideIdx}
                  scrollToSlideToken={scrollToSlideToken}
                  currentThemeId={activeCanvasThemeId}
                  currentTheme={currentTheme}
                  activeAccentHex={activeAccentHex}
                  currentFontSetId={activeFontSetId}
                  onChangeFontSet={handleChangeFontSet}
                  slideFontScale={slideFontScale}
                  onChangeSlideFontScale={handleChangeSlideFontScale}
                  viewMode={sidebarMode}
                  onChangeViewMode={setSidebarMode}
                  onAddSlide={() => handleAddSlide()}
                  onDuplicateSlide={(idx) => handleDuplicateSlide(idx)}
                  onDeleteSlide={(idx) => handleDeleteSlide(idx)}
                  onOpenSlideSorter={() => setIsSlideSorterOpen(true)}
                  onMoveSlide={moveSlide}
                  onEditingFocusChange={setIsEditingText}
                  onCursorTargetChange={handleCursorTargetChange}
                  onRegisterTiptapInsert={handleRegisterTiptapInsert}
                  detachedModes={detachedModes}
                  onDetachMode={detachPanel}
                  onRedockMode={handleRedockSubPanel}
                  onRedockAll={handleRedockAllSubPanels}
                  onFocusDetachedMode={focusDetachedPanel}
                  activeInsertTool={activeInsertTool}
                  onChangeActiveInsertTool={setActiveInsertTool}
                  isGuestSession={isGuestSession}
                  onInsertIcon={handleInsertIconAtCursor}
                  onInsertImage={handleInsertImageToCurrentSlide}
                  onInsertCanvasElement={handleInsertCanvasElement}
                  onInsertTable={handleInsertTableToCurrentSlide}
                  onInsertChart={handleInsertChartToCurrentSlide}
                  isTableSortable={isTableSortable}
                  onToggleTableSortable={setIsTableSortable}
                  onSortTable={onSortTable}
                  tableSortState={activeSlideSortState}
                  onRequestEditSlide={(idx) => {
                    handleNavigateSlideWithEditorScroll(idx);
                    if (detachedModes.includes('tiptap')) {
                      focusDetachedPanel('tiptap');
                    } else {
                      setIsSidebarOpen(true);
                      setIsFloatingPanelMinimized(false);
                      setSidebarMode('tiptap');
                      bringFloatingPanelToFront('main');
                    }
                  }}
                  floatingControls={{
                    isDocked: false,
                    onToggleDockMode: handleTogglePanelDockMode,
                    isMinimized: isFloatingPanelMinimized,
                    onToggleMinimize: handleToggleFloatingMinimize,
                    onResetPosition: handleResetFloatingPanel,
                    onClose: () => setIsSidebarOpen(false),
                    onStartDrag: handleStartFloatingDrag,
                  }}
                />

                {/* Interactive Edge & Corner Resize Handles */}
                {!isFloatingPanelMinimized && (
                  <>
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      aria-label="패널 가로 크기 조절"
                      onPointerDown={handleStartFloatingResize('right')}
                      onDoubleClick={handleResetFloatingPanel}
                      title="드래그하여 패널 너비 조절 · 더블클릭 시 초기화"
                      className="absolute top-8 right-0 bottom-3 w-1.5 z-20 cursor-ew-resize hover:bg-[var(--studio-accent)]/35 transition-colors"
                    />
                    <div
                      role="separator"
                      aria-orientation="horizontal"
                      aria-label="패널 세로 크기 조절"
                      onPointerDown={handleStartFloatingResize('bottom')}
                      onDoubleClick={handleResetFloatingPanel}
                      title="드래그하여 패널 높이 조절 · 더블클릭 시 초기화"
                      className="absolute left-0 right-3 bottom-0 h-1.5 z-20 cursor-ns-resize hover:bg-[var(--studio-accent)]/35 transition-colors"
                    />
                    <div
                      onPointerDown={handleStartFloatingResize('corner')}
                      onDoubleClick={handleResetFloatingPanel}
                      title="드래그하여 패널 크기 조절 · 더블클릭 시 초기화"
                      aria-label="패널 크기 조절 핸들"
                      className="absolute right-0 bottom-0 w-3.5 h-3.5 z-30 cursor-nwse-resize flex items-end justify-end p-0.5 text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent)] transition-colors"
                    >
                      <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" aria-hidden="true">
                        <path
                          d="M2 9L9 2M5.5 9L9 5.5"
                          stroke="currentColor"
                          strokeWidth="1.25"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </>
                )}
              </div>
            )
          )}

          {/* Detached Independent Floating Sub-Panel Windows (목차 / 원고 편집 / 마크다운) */}
          {!isFocusReadMode && !isFullscreen && detachedModes.map((mode) => {
            const clampedRect = clampDetachedRect(detachedRects[mode], mainWorkspaceBounds);
            return (
              <DetachedSubPanelWindow
                key={mode}
                mode={mode}
                rect={clampedRect}
                zIndex={getFloatingPanelZIndex(mode)}
                isInteracting={interactingDetachedMode === mode}
                isHighlighted={highlightedDetachedMode === mode}
                onBringToFront={() => bringFloatingPanelToFront(mode)}
                onRedock={() => handleRedockSubPanel(mode)}
                onToggleMinimize={() => toggleMinimizeDetached(mode)}
                onResetPosition={() => resetDetachedRect(mode)}
                onStartDrag={startDragDetached(mode)}
                onStartResize={(edge) => startResizeDetached(mode, edge)}
                markdown={markdown}
                setMarkdown={setMarkdown}
                slides={slides}
                previewSlides={displaySlides}
                currentSlideIdx={currentSlideIdx}
                setCurrentSlideIdx={changeSlideIdx}
                scrollToSlideToken={scrollToSlideToken}
                currentThemeId={activeCanvasThemeId}
                currentTheme={currentTheme}
                activeAccentHex={activeAccentHex}
                currentFontSetId={activeFontSetId}
                onChangeFontSet={handleChangeFontSet}
                slideFontScale={slideFontScale}
                onChangeSlideFontScale={handleChangeSlideFontScale}
                onAddSlide={() => handleAddSlide()}
                onDuplicateSlide={(idx) => handleDuplicateSlide(idx)}
                onDeleteSlide={(idx) => handleDeleteSlide(idx)}
                onOpenSlideSorter={() => setIsSlideSorterOpen(true)}
                onMoveSlide={moveSlide}
                onEditingFocusChange={setIsEditingText}
                onCursorTargetChange={handleCursorTargetChange}
                onRegisterTiptapInsert={handleRegisterTiptapInsert}
                activeInsertTool={activeInsertTool}
                onChangeActiveInsertTool={setActiveInsertTool}
                isGuestSession={isGuestSession}
                onInsertIcon={handleInsertIconAtCursor}
                onInsertImage={handleInsertImageToCurrentSlide}
                onInsertCanvasElement={handleInsertCanvasElement}
                onInsertTable={handleInsertTableToCurrentSlide}
                onInsertChart={handleInsertChartToCurrentSlide}
                isTableSortable={isTableSortable}
                onToggleTableSortable={setIsTableSortable}
                onSortTable={onSortTable}
                tableSortState={activeSlideSortState}
                onRequestEditSlide={(idx) => {
                  handleNavigateSlideWithEditorScroll(idx);
                  if (detachedModes.includes('tiptap')) {
                    focusDetachedPanel('tiptap');
                  } else {
                    setIsSidebarOpen(true);
                    setIsFloatingPanelMinimized(false);
                    setSidebarMode('tiptap');
                    bringFloatingPanelToFront('main');
                  }
                }}
              />
            );
          })}

          {/* Subtle Floating Reopen / Merge-All Trigger when Main Panel is Closed or All Tabs Detached */}
          {!isFullscreen && !isFocusReadMode && (!isSidebarOpen || attachedModes.length === 0) && (
            <button
              type="button"
              onClick={() => {
                if (attachedModes.length === 0) {
                  handleRedockAllSubPanels();
                } else {
                  setIsSidebarOpen(true);
                  bringFloatingPanelToFront('main');
                }
              }}
              className="no-print absolute top-[54px] left-3 z-40 h-8 px-2.5 rounded-[3px] bg-[var(--studio-surface)]/95 backdrop-blur-sm border border-[var(--studio-border-strong)] text-[var(--studio-ink)] hover:border-[var(--studio-accent)] flex items-center gap-1.5 text-[12px] font-medium shadow-[0_6px_18px_rgba(0,0,0,0.14)] cursor-pointer transition-colors"
              title={
                attachedModes.length === 0
                  ? '분리된 패널을 모두 왼쪽 패널로 합체'
                  : '목차 · 원고 패널 열기 (Ctrl+\\ / Ctrl+B)'
              }
              aria-label={attachedModes.length === 0 ? '패널 모두 합체' : '목차 패널 열기'}
            >
              <PanelLeft className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.6} />
              <span>{attachedModes.length === 0 ? '패널 모두 합체' : '목차 패널'}</span>
            </button>
          )}

          {/* Center / Right Editorial Slide Stage */}
          <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative bg-[var(--studio-bg)]">

            {/* Exhibition Folio Context Strip (Unobstructed Stage Metadata & 16:9 ↔ 9:16 Toggle) */}
            {!isFullscreen && !isFocusReadMode && (
              <div className="min-h-11 py-1.5 px-4 sm:px-6 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center justify-between gap-3 shrink-0 text-[14px] select-none">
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

                {/* Live Single-Source Layout Orientation Switcher */}
                <div className="flex items-center gap-2 shrink-0">
                  {viewerOrientation === '9:16' && (
                    <button
                      type="button"
                      onClick={() => {
                        setExportModalInitialTab('kakao');
                        setIsExportModalOpen(true);
                      }}
                      className="hidden sm:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[2px] border border-[var(--studio-border)] hover:border-[var(--studio-accent)] text-[12px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                      title="카카오톡 모바일 배포 패널 열기"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.6} />
                      <span>카톡 배포</span>
                    </button>
                  )}

                  <div
                    role="group"
                    aria-label="예배 가로형 · 카카오톡 세로형 자동 재배치 전환"
                    className="inline-flex items-center rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleChangeViewerOrientation('16:9')}
                      aria-pressed={viewerOrientation === '16:9'}
                      title="예배용 16:9 가로 슬라이드 보기"
                      className={`h-7 px-2 sm:px-2.5 rounded-[1px] inline-flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewerOrientation === '16:9'
                          ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)]'
                          : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                      <span className="hidden md:inline">예배 16:9</span>
                      <span className="md:hidden">16:9</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChangeViewerOrientation('9:16')}
                      aria-pressed={viewerOrientation === '9:16'}
                      title="카카오톡 공유용 9:16 세로 카드뉴스 자동 재배치 보기"
                      className={`h-7 px-2 sm:px-2.5 rounded-[1px] inline-flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewerOrientation === '9:16'
                          ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                          : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                      <span className="hidden md:inline">카톡 9:16</span>
                      <span className="md:hidden">9:16</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 16:9 Presentation Stage */}
            <div 
              ref={previewContainerRef}
              className={`group/stage flex-1 flex items-center justify-center relative select-none overflow-hidden transition-colors duration-200 ${
                isFullscreen
                  ? 'fixed inset-0 z-50 bg-[#050506] p-0 m-0 w-screen h-screen'
                  : isFocusReadMode
                  ? 'bg-[var(--studio-stage-bg)] p-8 sm:p-12 lg:p-16'
                  : 'bg-[var(--studio-stage-bg)] p-4 sm:p-6 lg:p-8'
              }`}
              style={{
                backgroundImage: isFullscreen ? undefined : 'var(--studio-stage-vignette)',
                touchAction: isFullscreen ? 'pan-y' : undefined,
              }}
              id="slide-stage-preview"
              onMouseMove={handleStageMouseMove}
              {...fullscreenSwipeHandlers}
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

              {/* Fullscreen Interactive HUD & Live Presenter Tools */}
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

              {/* Slide Viewport: Live Auto-Reflow between 16:9 Worship Horizontal & 9:16 KakaoTalk Vertical */}
              {activeSlide ? (
                viewerOrientation === '9:16' ? (
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <div
                      id="slide-presentation-canvas"
                      className={`relative flex items-center justify-center pointer-events-auto select-text overflow-hidden transition-[border-radius,box-shadow] duration-200 ${
                        isFullscreen
                          ? (isEdgeToEdge ? 'rounded-none shadow-none' : 'rounded-[4px] ring-1 ring-white/15')
                          : 'rounded-[4px] ring-1 ring-[var(--studio-border-strong)]'
                      }`}
                      style={{
                        width: isFullscreen
                          ? 'min(100vw, calc(100vh * (9 / 16)))'
                          : `${1080 * verticalScaleFactor}px`,
                        height: isFullscreen
                          ? 'min(100vh, calc(100vw * (16 / 9)))'
                          : `${1920 * verticalScaleFactor}px`,
                        boxShadow: isFullscreen && isEdgeToEdge ? 'none' : 'var(--studio-canvas-shadow)',
                        backgroundColor: currentTheme.previewColors?.bg,
                      }}
                    >
                      <div
                        style={{
                          width: '1080px',
                          height: '1920px',
                          transform: `scale(${verticalScaleFactor})`,
                          transformOrigin: 'center center',
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          marginLeft: '-540px',
                          marginTop: '-960px',
                        }}
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={`mobile-card-${currentSlideIdx}`}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="w-full h-full"
                          >
                            <MobileCardRenderer
                              slide={activeSlide}
                              currentTheme={currentTheme}
                              cardIndex={currentSlideIdx}
                              totalCards={displaySlides.length}
                              ratio="9:16"
                              masterConfig={displayMasterConfig}
                              fontSetId={activeFontSetId}
                              activeAccentHex={activeAccentHex}
                            />
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>
                    {!isFullscreen && !isFocusReadMode && (
                      <div className="text-[11.5px] text-[var(--studio-ink-muted)] font-mono tabular-nums flex items-center gap-2 select-none">
                        <span>9:16 (1080×1920)</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">원고 1벌 실시간 자동 재배치</span>
                      </div>
                    )}
                  </div>
                ) : (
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
                    backgroundColor: currentTheme.previewColors?.bg,
                    color: currentTheme.previewColors?.text,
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
                          slideFontScale={slideFontScale}
                          onUpdateTextScale={handleUpdateTextScale}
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
                          onUpdateCanvasElement={handleUpdateCanvasElement}
                          onBatchUpdateCanvasElements={handleBatchUpdateCanvasElements}
                          onDeleteMultipleCanvasElements={handleRemoveMultipleCanvasElements}
                          onReorderCanvasElement={handleReorderCanvasElement}
                          onUpdateObjectLayout={handleUpdateObjectLayout}
                          onChangeChartType={handleUpdateChartTypeToCurrentSlide}
                          pendingSelectElementToken={pendingSelectElementToken}
                          onConsumePendingSelectElement={consumePendingSelectElement}
                          onNotify={addToast}
                          onCursorTargetChange={handleCursorTargetChange}
                        />
                        {(isFullscreen || isFocusReadMode) && !exportConfig.masterConfig?.enabled && (
                          <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-end text-[16px] opacity-45 tracking-[0.22em] font-mono tabular-nums pointer-events-none select-none">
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
                            slideFontScale={slideFontScale}
                            onUpdateTextScale={handleUpdateTextScale}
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
                            onUpdateCanvasElement={handleUpdateCanvasElement}
                            onBatchUpdateCanvasElements={handleBatchUpdateCanvasElements}
                            onDeleteMultipleCanvasElements={handleRemoveMultipleCanvasElements}
                            onReorderCanvasElement={handleReorderCanvasElement}
                            onUpdateObjectLayout={handleUpdateObjectLayout}
                            onChangeChartType={handleUpdateChartTypeToCurrentSlide}
                            pendingSelectElementToken={pendingSelectElementToken}
                            onConsumePendingSelectElement={consumePendingSelectElement}
                            onNotify={addToast}
                            onCursorTargetChange={handleCursorTargetChange}
                          />
                          {(isFullscreen || isFocusReadMode) && !exportConfig.masterConfig?.enabled && (
                            <div className="absolute bottom-[28px] left-[80px] right-[80px] flex items-center justify-end text-[16px] opacity-45 tracking-[0.22em] font-mono tabular-nums pointer-events-none select-none">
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
                )
              ) : (
                <div className="text-center text-[var(--studio-ink-muted)] text-[15px] font-medium font-sans">
                  슬라이드가 없습니다. 새 슬라이드를 추가해 주세요.
                </div>
              )}

              {/* Subtle Floating Clipboard Paste Button when a Canvas Object is Copied */}
              {viewerOrientation === '16:9' && copiedSlideObject && !isFullscreen && !isPlaying && !isFocusReadMode && !securityConfig.enabled && (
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
                      : copiedSlideObject.kind === 'chart'
                      ? '차트'
                      : copiedSlideObject.label}{' '}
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
                    onClick={() =>
                      handleChangeViewerOrientation(
                        viewerOrientation === '16:9' ? '9:16' : '16:9'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-[2px] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-[12px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="16:9 가로형 ↔ 9:16 세로형 전환"
                  >
                    {viewerOrientation === '16:9' ? (
                      <>
                        <Smartphone className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.6} />
                        <span>9:16</span>
                      </>
                    ) : (
                      <>
                        <Monitor className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.6} />
                        <span>16:9</span>
                      </>
                    )}
                  </button>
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
                onAddSlide={handleAddSlide}
                onAddSlideAfter={handleAddSlideAfter}
                onDuplicateSlide={handleDuplicateSlide}
                onDeleteSlide={handleDeleteSlide}
                currentFontSetId={activeFontSetId}
                onChangeFontSet={handleChangeFontSet}
                studioThemeId={studioThemeId}
                onChangeStudioTheme={handleChangeStudioTheme}
                onPreviewStudioTheme={setPreviewStudioThemeId}
                currentThemeId={activeCanvasThemeId}
                currentTheme={currentTheme}
                onChangeTheme={handleChangeTheme}
                customAccentColor={customAccentColor || undefined}
                onChangeAccentColor={handleChangeAccentColor}
                customThemes={customThemes}
                onOpenCustomThemeModal={handleOpenCustomThemeModal}
                onDeleteCustomTheme={handleDeleteCustomTheme}
                activeSlide={activeSlide}
                onApplyLayoutToCurrent={handleApplyLayoutToCurrent}
                onChangeSlideAlign={handleChangeSlideAlign}
                onUpdateSlideBackground={handleUpdateSlideBackground}
                onApplyBackgroundToAllSlides={handleApplyBackgroundToAllSlides}
                onResetAllBackgrounds={handleResetAllBackgrounds}
                onAutoOptimizeAll={handleAutoOptimizeAllSlides}
                currentSlideIdx={currentSlideIdx}
                slidesCount={slides.length}
                onPrevSlide={() => handleNavigateSlideWithEditorScroll(prev => Math.max(0, prev - 1))}
                onNextSlide={() => handleNavigateSlideWithEditorScroll(prev => Math.min(slides.length - 1, prev + 1))}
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
                slideFontScale={slideFontScale}
                onChangeSlideFontScale={handleChangeSlideFontScale}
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
          onDownloadMarkdown={handleDownloadRawMarkdown}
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

            {/* Multi-Project Deck Library Modal */}
            <ProjectLibraryModal
              isOpen={isProjectLibraryOpen}
              onClose={() => setIsProjectLibraryOpen(false)}
              decks={decks}
              activeDeckId={activeDeckId}
              isGuestSession={isGuestSession}
              onSelectDeck={handleSelectDeck}
              onCreateDeck={handleCreateDeck}
              onDuplicateDeck={handleDuplicateDeck}
              onRenameDeck={handleRenameDeck}
              onDeleteDeck={handleDeleteDeck}
            />

            {/* Command Palette & Deck-Wide Find/Replace (Cmd/Ctrl + K) */}
            <CommandPaletteModal
              isOpen={isCommandPaletteOpen}
              onClose={() => setIsCommandPaletteOpen(false)}
              slides={displaySlides}
              currentSlideIdx={currentSlideIdx}
              markdown={markdown}
              onUpdateMarkdown={setMarkdown}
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
              onOpenImageGallery={() => setIsImageGalleryOpen(true)}
              onToggleFocusReadMode={toggleFocusReadMode}
              onOpenShortcuts={() => setIsShortcutsOpen(true)}
              onUndo={() => { handleUndo(); }}
              onRedo={() => { handleRedo(); }}
              canUndo={canUndo}
              canRedo={canRedo}
              onToast={addToast}
            />

            {/* Visual Drag-and-Drop Slide Sorter Overview Modal */}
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
                slideFontScale={slideFontScale}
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
                slideFontScale={slideFontScale}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
