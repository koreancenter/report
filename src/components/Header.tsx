import React, { useState, useRef, useEffect } from 'react';
import {
  FilePlus,
  FolderOpen,
  Download,
  Menu,
  RotateCcw,
  Tv,
  Printer,
  Keyboard,
  X,
  Scan,
  ShieldCheck,
  Check,
  Loader2,
  Maximize2,
  Play,
  UserPlus,
  UserCheck,
  LogOut,
  Undo2,
  Redo2,
  Search,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Grid2x2,
} from 'lucide-react';
import { CuratedFontSetId, SlideData, SlideTheme, ThemeId } from '../types';
import { STUDIO_THEMES, STUDIO_THEME_ORDER, StudioThemeId } from '../utils/studioTheme';
import { LocalAccountProfile } from '../utils/vaultCrypto';
import { SlideThumbnail } from './SlideThumbnail';
import { getLayoutSpec } from '../data/layoutFieldSchemas';
import { PWAInstallButton } from './PWAInstallButton';

export interface HeaderProps {
  activeSlide?: SlideData;
  onApplyLayout?: (layoutId: string) => void;
  slidesCount?: number;
  currentSlideIdx?: number;
  setCurrentSlideIdx?: (val: number | ((prev: number) => number)) => void;
  onNewProject?: () => void;
  onResetTemplate: () => void;
  docTitle?: string;
  setDocTitle?: (title: string) => void;
  saveStatus?: string;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onAddSlide: (templateId?: string) => void;
  onOpenFileImport: () => void;
  onDownloadMarkdown: () => void;
  onExportPdf: () => void;
  onPrintVectorPdf: () => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onToggleFullscreen?: () => void;
  onOpenExporter?: () => void;
  onOpenKakaoShare?: () => void;
  onOpenPrompter?: () => void;
  onManualSave?: () => void;
  onOpenShortcuts?: () => void;
  isEdgeToEdge?: boolean;
  onToggleEdgeToEdge?: () => void;
  onOpenLegalNotice?: () => void;
  onOpenVaultSetup?: () => void;
  onOpenOnboarding?: () => void;
  onLockSession?: () => void;
  isPinSet?: boolean;
  localAccount?: LocalAccountProfile | null;
  isGuestSession?: boolean;
  canCreateAccountInGuest?: boolean;
  onOpenImageGallery?: () => void;
  isFocusReadMode?: boolean;
  onToggleFocusReadMode?: () => void;
  isDimmed?: boolean;
  sidebarMode?: 'outline' | 'tiptap';
  onSelectSidebarMode?: (mode: 'outline' | 'tiptap') => void;
  onOpenMissionSecurity?: () => void;
  isMissionSecurityEnabled?: boolean;
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  onPreviewStudioTheme?: (themeId: StudioThemeId | null) => void;
  uiFontScale?: number;
  onChangeUiFontScale?: (scale: number) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onOpenProjectLibrary?: () => void;
  decksCount?: number;
  onOpenCommandPalette?: () => void;
  // Integrated Slide Navigator Props
  slides?: SlideData[];
  previewSlides?: SlideData[];
  currentThemeId?: ThemeId;
  currentTheme?: SlideTheme;
  currentFontSetId?: CuratedFontSetId;
  onSelectSlide?: (idx: number) => void;
  onAddSlideAfter?: (idx: number) => void;
  onDuplicateSlide?: (idx: number) => void;
  onDeleteSlide?: (idx: number) => void;
  onMoveSlideUp?: (idx: number) => void;
  onMoveSlideDown?: (idx: number) => void;
  onOpenSlideSorter?: () => void;
}

export const Header = React.memo(function Header({
  slidesCount: _slidesCount,
  currentSlideIdx: _currentSlideIdx,
  setCurrentSlideIdx: _setCurrentSlideIdx,
  onNewProject,
  onResetTemplate,
  docTitle: _docTitle,
  setDocTitle: _setDocTitle,
  saveStatus = 'saved',
  onAddSlide,
  onOpenFileImport,
  onDownloadMarkdown,
  onExportPdf: _onExportPdf,
  onPrintVectorPdf,
  isPlaying: _isPlaying,
  onTogglePlay: _onTogglePlay,
  onToggleFullscreen,
  onOpenExporter,
  onOpenKakaoShare,
  onOpenPrompter,
  onManualSave,
  onOpenShortcuts,
  isEdgeToEdge,
  onToggleEdgeToEdge,
  onOpenLegalNotice: _onOpenLegalNotice,
  onOpenVaultSetup,
  onOpenOnboarding: _onOpenOnboarding,
  onLockSession,
  isPinSet,
  localAccount = null,
  isGuestSession = false,
  canCreateAccountInGuest = false,
  onOpenImageGallery,
  isFocusReadMode: _isFocusReadMode = false,
  onToggleFocusReadMode,
  isDimmed = false,
  sidebarMode: _sidebarMode = 'outline',
  onSelectSidebarMode: _onSelectSidebarMode,
  activeSlide: _activeSlide,
  onApplyLayout: _onApplyLayout,
  onOpenMissionSecurity,
  isMissionSecurityEnabled = false,
  studioThemeId = 'bw',
  onChangeStudioTheme,
  onPreviewStudioTheme,
  uiFontScale: _uiFontScale = 1,
  onChangeUiFontScale: _onChangeUiFontScale,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onOpenProjectLibrary,
  decksCount = 1,
  onOpenCommandPalette,
  slides,
  previewSlides,
  currentThemeId,
  currentTheme,
  currentFontSetId,
  onSelectSlide,
  onAddSlideAfter,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlideUp,
  onMoveSlideDown,
  onOpenSlideSorter,
}: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSlideListOpen, setIsSlideListOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const slideDropdownRef = useRef<HTMLDivElement>(null);

  // AutoSave Visual Pulse State
  const [isPulsing, setIsPulsing] = useState(false);
  const prevSaveStatusRef = useRef(saveStatus);

  useEffect(() => {
    if (prevSaveStatusRef.current === 'saving' && saveStatus === 'saved') {
      setIsPulsing(true);
      const timer = setTimeout(() => {
        setIsPulsing(false);
      }, 1600);
      return () => clearTimeout(timer);
    }
    prevSaveStatusRef.current = saveStatus;
  }, [saveStatus]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
      if (slideDropdownRef.current && !slideDropdownRef.current.contains(e.target as Node)) {
        setIsSlideListOpen(false);
      }
    };
    if (isMenuOpen || isSlideListOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen, isSlideListOpen]);

  // Close menus and modals on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMenuOpen) setIsMenuOpen(false);
        if (isSlideListOpen) setIsSlideListOpen(false);
        if (isShortcutsOpen) setIsShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, isSlideListOpen, isShortcutsOpen]);

  const activeSlideIdx = _currentSlideIdx ?? 0;
  const totalSlidesCount = slides?.length ?? _slidesCount ?? 0;
  const currentSlideItem = slides?.[activeSlideIdx];
  const currentSlideTitle = currentSlideItem?.title?.trim() || '제목 없는 슬라이드';
  const showIntegratedNav = Boolean(slides && onSelectSlide && currentTheme && currentThemeId);

  return (
    <header
      className="h-[48px] px-2.5 sm:px-3.5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center justify-between gap-2 shrink-0 z-40 select-none font-[family-name:var(--font-editorial-sans)] text-[var(--studio-ink)]"
    >
      {/* Zone 1 (Left): Wordmark + Project Library + Undo/Redo */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
        <span className="font-sans text-[16px] font-bold tracking-[-0.03em] text-[var(--studio-ink)] whitespace-nowrap shrink-0 leading-none">
          Report M
        </span>

        {onOpenProjectLibrary && (
          <>
            <span className="hidden md:inline-block h-3.5 w-[1px] bg-current/15 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={onOpenProjectLibrary}
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2 rounded-[4px] text-[12.5px] font-medium opacity-75 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer whitespace-nowrap shrink-0 max-w-[148px]"
              title="프로젝트 보관함 열기"
              aria-label="프로젝트 보관함 열기"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
              <span className="truncate">{_docTitle || '보관함'}</span>
            </button>
          </>
        )}

        {(onUndo || onRedo) && (
          <div className="hidden lg:flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="실행 취소 (Ctrl+Z)"
              aria-label="실행 취소"
              className="w-7 h-7 rounded-[4px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="다시 실행 (Ctrl+Shift+Z)"
              aria-label="다시 실행"
              className="w-7 h-7 rounded-[4px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" strokeWidth={1.7} />
            </button>
          </div>
        )}
      </div>

      {/* Zone 2 (Center): Integrated Slide Navigator & Actions */}
      {showIntegratedNav && slides && onSelectSlide && currentTheme && currentThemeId && (
        <div
          role="navigation"
          aria-label="슬라이드 이동 및 관리"
          className="flex items-center gap-1 min-w-0 justify-center flex-1 max-w-[600px]"
        >
          <button
            type="button"
            onClick={() => onSelectSlide(Math.max(0, activeSlideIdx - 1))}
            disabled={activeSlideIdx <= 0}
            className="w-8 h-8 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] inline-flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors shrink-0"
            title="이전 슬라이드 (←)"
            aria-label="이전 슬라이드"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={2} />
          </button>

          <div className="relative min-w-0" ref={slideDropdownRef}>
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                setIsSlideListOpen((prev) => !prev);
              }}
              aria-expanded={isSlideListOpen}
              aria-label="슬라이드 목록 열기"
              className={`h-8 px-2.5 rounded-[4px] border inline-flex items-center gap-1.5 text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap max-w-[160px] sm:max-w-[230px] md:max-w-[270px] ${
                isSlideListOpen
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)]'
                  : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:border-[var(--studio-accent)] text-[var(--studio-ink)]'
              }`}
            >
              <span className="font-mono tabular-nums text-[var(--studio-accent)] shrink-0 text-[12.5px]">
                {String(activeSlideIdx + 1).padStart(2, '0')}/{String(totalSlidesCount).padStart(2, '0')}
              </span>
              <span aria-hidden="true" className="opacity-30 shrink-0 hidden sm:inline">·</span>
              <span className="truncate font-medium text-[12.5px] hidden sm:inline">{currentSlideTitle}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-65 shrink-0 transition-transform ${
                  isSlideListOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={2}
              />
            </button>

            {isSlideListOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-[320px] sm:w-[390px] max-h-[70vh] bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[6px] shadow-[0_18px_48px_rgba(0,0,0,0.22)] flex flex-col overflow-hidden z-50">
                <div className="px-3.5 py-2 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-center justify-between gap-2 shrink-0">
                  <span className="text-[13px] font-semibold text-[var(--studio-ink)]">
                    전체 슬라이드 ({totalSlidesCount}장)
                  </span>
                  {onOpenSlideSorter && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsSlideListOpen(false);
                        onOpenSlideSorter();
                      }}
                      className="h-7 px-2 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Grid2x2 className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={1.8} />
                      <span>한눈에 보기</span>
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[var(--studio-border)]">
                  {slides.map((s, idx) => {
                    const isActive = idx === activeSlideIdx;
                    const thumb = previewSlides?.[idx] ?? s;
                    const spec = getLayoutSpec(thumb.layoutPreset || thumb.type);
                    return (
                      <div
                        key={s.id || idx}
                        className={`px-2.5 py-1.5 flex items-center gap-2 transition-colors ${
                          isActive
                            ? 'bg-[var(--studio-surface-hover)]'
                            : 'hover:bg-[var(--studio-surface-alt)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSlide(idx);
                            setIsSlideListOpen(false);
                          }}
                          className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                        >
                          <div className="w-[68px] aspect-video rounded-[3px] overflow-hidden border border-[var(--studio-border-strong)] shrink-0 bg-[var(--studio-bg)]">
                            <SlideThumbnail
                              slide={thumb}
                              themeId={currentThemeId}
                              currentTheme={currentTheme}
                              isActive={isActive}
                              fontSetId={currentFontSetId}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 text-[11.5px] font-mono">
                              <span
                                className={`tabular-nums font-bold ${
                                  isActive ? 'text-[var(--studio-accent)]' : 'opacity-60'
                                }`}
                              >
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="opacity-35">·</span>
                              <span className="font-sans opacity-65 truncate">{spec.nameKo}</span>
                            </div>
                            <div className="text-[13px] font-semibold text-[var(--studio-ink)] truncate mt-0.5">
                              {thumb.title?.trim() || '제목 없는 슬라이드'}
                            </div>
                          </div>
                        </button>

                        {(onMoveSlideUp || onMoveSlideDown) && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onMoveSlideUp?.(idx)}
                              disabled={idx === 0}
                              title="위로 이동"
                              aria-label="슬라이드 위로 이동"
                              className="w-7 h-7 rounded-[3px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/8 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveSlideDown?.(idx)}
                              disabled={idx === slides.length - 1}
                              title="아래로 이동"
                              aria-label="슬라이드 아래로 이동"
                              className="w-7 h-7 rounded-[3px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/8 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectSlide(Math.min(totalSlidesCount - 1, activeSlideIdx + 1))}
            disabled={activeSlideIdx >= totalSlidesCount - 1}
            className="w-8 h-8 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] inline-flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors shrink-0"
            title="다음 슬라이드 (→)"
            aria-label="다음 슬라이드"
          >
            <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={2} />
          </button>

          <span className="hidden sm:inline-block h-4 w-[1px] bg-current/15 mx-0.5 shrink-0" aria-hidden="true" />

          {onAddSlideAfter && (
            <button
              type="button"
              onClick={() => onAddSlideAfter(activeSlideIdx)}
              className="h-8 px-2.5 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:border-[var(--studio-accent)] text-[12.5px] font-semibold text-[var(--studio-ink)] inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              title="현재 슬라이드 뒤에 새 장 추가"
              aria-label="새 슬라이드 추가"
            >
              <Plus className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={2.4} />
              <span className="hidden sm:inline">새 장</span>
            </button>
          )}

          {onDuplicateSlide && (
            <button
              type="button"
              onClick={() => onDuplicateSlide(activeSlideIdx)}
              className="hidden sm:inline-flex w-8 h-8 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:border-[var(--studio-accent)] items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors shrink-0"
              title="현재 슬라이드 복제"
              aria-label="현재 슬라이드 복제"
            >
              <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
            </button>
          )}

          {onDeleteSlide && (
            <button
              type="button"
              onClick={() => onDeleteSlide(activeSlideIdx)}
              disabled={totalSlidesCount <= 1}
              className="hidden sm:inline-flex w-8 h-8 rounded-[4px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:border-red-500/60 hover:text-red-600 items-center justify-center text-[var(--studio-ink-secondary)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors shrink-0"
              title={totalSlidesCount <= 1 ? '최소 1장은 유지되어야 합니다' : '현재 슬라이드 삭제'}
              aria-label="현재 슬라이드 삭제"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
            </button>
          )}
        </div>
      )}

      {/* Zone 3 (Right): Quiet Save/Guest Status, Search Icon, Menu (includes Themes) & Primary CTA */}
      <div className="flex items-center gap-1 shrink-0">
        {isGuestSession ? (
          <span
            className="hidden xl:inline-flex items-center h-7 px-2 text-[11.5px] font-medium text-[var(--studio-ink-muted)] select-none whitespace-nowrap shrink-0"
            title="게스트 체험 모드에서는 편집 내용이 브라우저에 저장되지 않습니다."
          >
            게스트
          </span>
        ) : (
          <button
            type="button"
            onClick={onManualSave}
            title={
              saveStatus === 'saving'
                ? '변경사항 입력 중... (잠시 멈추면 자동 저장됩니다)'
                : '자동 저장됨 (클릭 시 즉시 저장 / Ctrl+S)'
            }
            className={`hidden xl:inline-flex items-center gap-1 px-2 h-7 rounded-[3px] text-[11.5px] font-medium transition-all cursor-pointer select-none whitespace-nowrap ${
              saveStatus === 'saving' || isPulsing
                ? 'text-[var(--studio-accent)] opacity-100'
                : 'opacity-55 hover:opacity-100 hover:bg-current/6'
            }`}
          >
            {saveStatus === 'saving' && <Loader2 className="w-3 h-3 animate-spin" strokeWidth={1.6} />}
            {isPulsing && saveStatus !== 'saving' && <Check className="w-3 h-3" strokeWidth={1.8} />}
            <span>{saveStatus === 'saving' ? '저장 중' : isPulsing ? '저장됨' : '저장됨'}</span>
          </button>
        )}

        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="빠른 명령 · 전체 검색/바꾸기 (Ctrl+K)"
            aria-label="빠른 명령 및 전체 검색 열기"
            className="w-8 h-8 rounded-[4px] inline-flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4 shrink-0" strokeWidth={1.7} />
          </button>
        )}

        <PWAInstallButton />

        {/* Main Studio Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              onPreviewStudioTheme?.(null);
              setIsSlideListOpen(false);
              setIsMenuOpen((prev) => !prev);
            }}
            className={`h-8 px-2.5 rounded-[4px] flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap transition-all cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isMenuOpen
                ? 'bg-current/8 opacity-100 text-[var(--studio-ink)]'
                : 'opacity-75 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]'
            }`}
            title="전체 메뉴"
            aria-label="전체 메뉴 열기"
            aria-expanded={isMenuOpen}
          >
            <Menu className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span className="hidden md:inline">메뉴</span>
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] rounded-[6px] shadow-[var(--studio-canvas-shadow)] p-2 z-50 space-y-2 max-h-[82vh] overflow-y-auto custom-scrollbar">
              {/* Group 1: Document & File (no duplicate add-slide / gallery) */}
              <div className="space-y-0.5">
                <div className="px-2.5 pt-1 pb-0.5 text-[11px] font-semibold text-[var(--studio-ink-muted)]">
                  문서 · 파일
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNewProject?.();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <FilePlus className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                  <span>새 프로젝트</span>
                </button>

                {onOpenProjectLibrary && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProjectLibrary();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <FolderOpen className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      <span>프로젝트 보관함</span>
                    </div>
                    <span className="text-[11px] font-mono opacity-55 tabular-nums">{decksCount}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onOpenFileImport();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <FolderOpen className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.5} />
                  <span>파일 열기 · 가져오기</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDownloadMarkdown();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.5} />
                  <span>백업 파일 (.md) 다운로드</span>
                </button>
              </div>

              <div className="h-px bg-[var(--studio-border)]" />

              {/* Group 2: Present & Share */}
              <div className="space-y-0.5">
                <div className="px-2.5 pt-1 pb-0.5 text-[11px] font-semibold text-[var(--studio-ink-muted)]">
                  발표 · 공유
                </div>

                {onOpenPrompter && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPrompter();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Tv className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      <span>발표자 프롬프터</span>
                    </div>
                    <span className="text-[11px] font-mono opacity-55">P</span>
                  </button>
                )}

                {onToggleFocusReadMode && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleFocusReadMode();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Maximize2 className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.6} />
                      <span>집중 읽기 모드</span>
                    </div>
                    <span className="text-[11px] font-mono opacity-55">R</span>
                  </button>
                )}

                {onOpenExporter && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenExporter();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Download className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      <span>HTML · 웹 링크 배포</span>
                    </div>
                    <span className="text-[11px] font-mono opacity-55">E</span>
                  </button>
                )}

                {onOpenKakaoShare && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenKakaoShare();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <MessageCircle className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      <span>카카오톡 모바일 배포</span>
                    </div>
                    <span className="text-[11px] font-mono opacity-55">4:5</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onPrintVectorPdf();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[4px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Printer className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.6} />
                    <span>고선명 PDF 인쇄</span>
                  </div>
                  <span className="text-[11px] font-mono opacity-55">Ctrl+P</span>
                </button>
              </div>

              <div className="h-px bg-[var(--studio-border)]" />

              {/* Group 3: Workspace Theme, Account & Security */}
              <div className="space-y-0.5">
                <div className="px-2.5 pt-1 pb-0.5 text-[11px] font-semibold text-[var(--studio-ink-muted)]">
                  화면 · 보안 · 계정
                </div>

                {onChangeStudioTheme && (
                  <div
                    className="px-2.5 py-2 flex items-center justify-between gap-2"
                    onMouseLeave={() => onPreviewStudioTheme?.(null)}
                  >
                    <span className="text-[13px] font-medium text-[var(--studio-ink)] whitespace-nowrap">
                      작업 화면 색상
                    </span>
                    <div role="group" aria-label="스튜디오 테마 선택" className="flex items-center gap-1">
                      {STUDIO_THEME_ORDER.map((id) => {
                        const item = STUDIO_THEMES[id];
                        const isSelected = studioThemeId === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onMouseEnter={() => onPreviewStudioTheme?.(id)}
                            onFocus={() => onPreviewStudioTheme?.(id)}
                            onBlur={() => onPreviewStudioTheme?.(null)}
                            onClick={() => {
                              onPreviewStudioTheme?.(null);
                              onChangeStudioTheme(id);
                            }}
                            title={`${item.displayName} 워크스페이스`}
                            aria-label={`${item.displayName} 워크스페이스 테마`}
                            aria-pressed={isSelected}
                            className={`w-6 h-6 rounded-[4px] flex items-center justify-center transition-all cursor-pointer ${
                              isSelected
                                ? 'ring-1.5 ring-[var(--studio-accent)] opacity-100'
                                : 'opacity-75 hover:opacity-100 hover:bg-current/6'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-[2px] border border-black/20 flex items-center justify-center overflow-hidden"
                              style={{ backgroundColor: item.stageBg }}
                              aria-hidden="true"
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-[1px]"
                                style={{ backgroundColor: item.swatches.accent }}
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {onOpenVaultSetup && (!isGuestSession || canCreateAccountInGuest) && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenVaultSetup();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {!isGuestSession && (localAccount || isPinSet) ? (
                        <UserCheck className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                      ) : (
                        <UserPlus className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                      )}
                      <span className="truncate">
                        {isGuestSession
                          ? '로컬 계정 만들기'
                          : localAccount
                          ? `내 계정 · ${localAccount.accountName}`
                          : isPinSet
                          ? '내 계정 · PIN 보안 관리'
                          : '로컬 계정 만들기'}
                      </span>
                    </div>
                    {!isGuestSession && isPinSet && (
                      <span className="text-[11px] font-mono opacity-55 shrink-0">
                        PIN
                      </span>
                    )}
                  </button>
                )}

                {onLockSession && (isPinSet || localAccount || isGuestSession) && (
                  <button
                    type="button"
                    onClick={() => {
                      onLockSession();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-accent)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      <span>
                        {isGuestSession
                          ? '시작 화면으로 돌아가기'
                          : isPinSet
                          ? '로그아웃 · 화면 잠금'
                          : '로그아웃'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono opacity-55 shrink-0">
                      {isGuestSession ? '게스트' : isPinSet ? 'PIN' : '세션'}
                    </span>
                  </button>
                )}

                {onOpenMissionSecurity && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenMissionSecurity();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck
                        className={`w-4 h-4 shrink-0 ${
                          isMissionSecurityEnabled
                            ? 'text-[var(--studio-accent)]'
                            : 'opacity-60'
                        }`}
                        strokeWidth={1.5}
                      />
                      <span>선교 보안 · 용어 마스킹</span>
                    </div>
                    <span
                      className={`text-[11px] font-mono ${
                        isMissionSecurityEnabled
                          ? 'text-[var(--studio-accent)] font-medium'
                          : 'opacity-55'
                      }`}
                    >
                      {isMissionSecurityEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                )}

                {onToggleEdgeToEdge && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleEdgeToEdge();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <Scan className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.5} />
                    <span>{isEdgeToEdge ? '포스터 프레임 모드로 전환' : '전체화면 엣지 투 엣지'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (onOpenShortcuts) {
                      onOpenShortcuts();
                    } else {
                      setIsShortcutsOpen(true);
                    }
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Keyboard className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.5} />
                    <span>단축키 가이드</span>
                  </div>
                  <span className="text-[11px] font-mono opacity-55">?</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onResetTemplate();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] opacity-70 hover:opacity-100 hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-all"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>기본 템플릿으로 복원</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="h-8 px-3.5 rounded-[3px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[13px] font-medium tracking-[0.01em] whitespace-nowrap shrink-0 transition-opacity cursor-pointer flex items-center gap-1.5 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--studio-accent)]"
            title="전체화면 발표 시작 (F)"
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" strokeWidth={1.5} />
            <span>발표 시작</span>
          </button>
        )}
      </div>

      {/* Fallback Keyboard Shortcuts Guide Modal */}
      {isShortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--studio-backdrop)] p-4"
          onClick={() => setIsShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[3px] shadow-[var(--studio-canvas-shadow)] relative select-none text-[var(--studio-ink)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--studio-border)]">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.5} />
                <h3 className="font-sans text-[13px] font-medium tracking-[-0.01em] text-[var(--studio-ink)]">키보드 단축키 가이드</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsShortcutsOpen(false)}
                className="w-8 h-8 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer"
                aria-label="닫기"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-6 py-2 divide-y divide-[var(--studio-border)]">
              {[
                ['빠른 명령 · 전체 검색/바꾸기', 'Ctrl + K'],
                ['이전 / 다음 슬라이드', '← / →, PgUp / PgDn, K / J'],
                ['슬라이드쇼 재생 / 정지', 'Space'],
                ['전체화면 프레젠테이션', 'F, Ctrl + Enter'],
                ['발표 현장 레이저 / 암전 / 흰 화면', 'L / B / W (전체화면)'],
                ['발표 중 빠른 이동 / 번호 점프', 'O·G / 숫자+Enter'],
                ['발표자 프롬프터 모드', 'P'],
                ['슬라이드 배포 및 내보내기 모달', 'E'],
                ['사이드바 접기 / 열기', 'Ctrl + B'],
                ['실행 취소 / 다시 실행', 'Ctrl + Z / Ctrl + Shift + Z'],
                ['대본 즉시 저장', 'Ctrl + S'],
                ['고선명 벡터 PDF 인쇄', 'Ctrl + P']
              ].map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between py-2.5 gap-3">
                  <span className="text-[13px] font-medium text-[var(--studio-ink-secondary)]">{label}</span>
                  <span className="font-mono text-[11px] opacity-75 bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] px-2 py-0.5 rounded-[3px] shrink-0">
                    {keys}
                  </span>
                </div>
              ))}
            </div>

            <div className="px-6 py-3.5 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] text-right">
              <button
                type="button"
                onClick={() => setIsShortcutsOpen(false)}
                className="h-8 px-4 bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[13px] font-medium rounded-[3px] transition-opacity cursor-pointer"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
});
