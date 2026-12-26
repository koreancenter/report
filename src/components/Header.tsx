import React, { useState, useRef, useEffect } from 'react';
import {
  PanelLeftClose,
  PanelLeft,
  Plus,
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
  Grid2x2,
  Image as ImageIcon,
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
  MessageCircle
} from 'lucide-react';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { SlideData } from '../types';
import { STUDIO_THEMES, STUDIO_THEME_ORDER, StudioThemeId } from '../utils/studioTheme';
import { LocalAccountProfile } from '../utils/vaultCrypto';
import { PWAInstallButton } from './PWAInstallButton';

export interface HeaderProps {
  activeSlide?: SlideData;
  onApplyLayout?: (layoutId: string) => void;
  slidesCount?: number;
  currentSlideIdx?: number;
  setCurrentSlideIdx?: (val: number | ((prev: number) => number)) => void;
  onNewProject?: () => void;
  onResetMarkdown: (markdown: string) => void;
  docTitle?: string;
  setDocTitle?: (title: string) => void;
  saveStatus?: string;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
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
  sidebarMode?: 'outline' | 'tiptap' | 'markdown';
  onSelectSidebarMode?: (mode: 'outline' | 'tiptap' | 'markdown') => void;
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
  onOpenSlideSorter?: () => void;
}

export const Header = React.memo(function Header({
  slidesCount: _slidesCount,
  currentSlideIdx: _currentSlideIdx,
  setCurrentSlideIdx: _setCurrentSlideIdx,
  onNewProject,
  onResetMarkdown,
  docTitle: _docTitle,
  setDocTitle: _setDocTitle,
  saveStatus = 'saved',
  isSidebarOpen,
  onToggleSidebar,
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
  onOpenSlideSorter,
}: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  // Close menu and modals on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMenuOpen) setIsMenuOpen(false);
        if (isShortcutsOpen) setIsShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, isShortcutsOpen]);

  return (
    <header
      className="min-h-14 py-1.5 px-4 sm:px-6 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center justify-between gap-3 sm:gap-4 shrink-0 z-40 select-none font-[family-name:var(--font-editorial-sans)] text-[var(--studio-ink)]"
    >
      {/* Zone 1 (Left): Sidebar Toggle & Single-Line Editorial Sans-Serif Wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="w-8 h-8 rounded-[3px] flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/6 focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] transition-all cursor-pointer shrink-0"
          title={isSidebarOpen ? '목차 패널 닫기 (Ctrl+\\ / Ctrl+B)' : '목차 패널 열기 (Ctrl+\\ / Ctrl+B)'}
          aria-label="목차 패널 토글"
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <PanelLeft className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>

        <span className="h-3.5 w-[1px] bg-current/15 shrink-0" aria-hidden="true" />

        <span className="font-sans text-[18px] font-bold tracking-[-0.03em] text-[var(--studio-ink)] whitespace-nowrap shrink-0 leading-none">
          Report M
        </span>

        {onOpenProjectLibrary && (
          <>
            <span className="hidden sm:inline-block h-3.5 w-[1px] bg-current/15 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={onOpenProjectLibrary}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[3px] text-[13px] font-medium opacity-70 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer whitespace-nowrap shrink-0 max-w-[200px]"
              title="프로젝트 보관함 열기"
              aria-label="프로젝트 보관함 열기"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
              <span className="truncate">{_docTitle || '보관함'}</span>
              {decksCount > 1 && (
                <span className="text-[11px] font-mono opacity-55 tabular-nums shrink-0">
                  {decksCount}
                </span>
              )}
            </button>
          </>
        )}

        {(onUndo || onRedo) && (
          <div className="hidden md:flex items-center gap-0.5 shrink-0 ml-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="실행 취소 (Ctrl+Z)"
              aria-label="실행 취소"
              className="w-7 h-7 rounded-[3px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="다시 실행 (Ctrl+Shift+Z)"
              aria-label="다시 실행"
              className="w-7 h-7 rounded-[3px] flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-current/6 disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
          </div>
        )}

        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="빠른 명령 · 전체 검색/바꾸기 (Ctrl+K)"
            aria-label="빠른 명령 및 전체 검색 열기"
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[3px] border border-[var(--studio-border)] bg-transparent hover:bg-current/6 text-[12.5px] font-medium opacity-70 hover:opacity-100 transition-all cursor-pointer whitespace-nowrap shrink-0 ml-0.5"
          >
            <Search className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
            <span className="hidden lg:inline">검색 · 명령</span>
            <kbd className="font-mono text-[10.5px] opacity-65 tracking-tight">⌘K</kbd>
          </button>
        )}

        {onOpenSlideSorter && (
          <button
            type="button"
            onClick={onOpenSlideSorter}
            title="슬라이드 정렬 개요 (G)"
            aria-label="슬라이드 정렬 개요 열기"
            className="inline-flex items-center justify-center w-8 h-8 rounded-[3px] border border-[var(--studio-border)] bg-transparent hover:bg-current/6 opacity-70 hover:opacity-100 transition-all cursor-pointer shrink-0 ml-0.5"
          >
            <Grid2x2 className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
        )}
      </div>

      {/* Zone 3 (Right): Quiet Save Status or Guest Badge, Minimal Theme Swatches, Menu & Primary CTA */}
      <div className="flex items-center gap-1.5 shrink-0">
        {isGuestSession ? (
          <>
            <div
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[3px] text-[12px] text-[var(--studio-ink)] opacity-70 select-none whitespace-nowrap shrink-0"
              title="게스트 체험 모드에서는 편집 내용이 브라우저에 저장되지 않습니다."
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--studio-accent)] shrink-0"
                aria-hidden="true"
              />
              <span>게스트 체험 모드 · 저장되지 않음</span>
            </div>

            {canCreateAccountInGuest && onOpenVaultSetup && (
              <button
                type="button"
                onClick={onOpenVaultSetup}
                className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[3px] border border-[var(--studio-border)] bg-transparent hover:bg-current/6 text-[13px] font-medium opacity-80 hover:opacity-100 transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="브라우저 전용 로컬 계정 만들기"
              >
                <UserPlus className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                <span>계정 만들기</span>
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onManualSave}
              title={
                saveStatus === 'saving'
                  ? '변경사항 입력 중... (3초간 멈추면 자동 저장됩니다)'
                  : '모든 변경사항이 안전하게 자동 저장되었습니다 (클릭 시 즉시 저장 / Ctrl+S)'
              }
              className={`hidden sm:flex items-center gap-1.5 px-2.5 h-8 rounded-[3px] text-[13px] font-medium transition-all cursor-pointer select-none whitespace-nowrap focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                saveStatus === 'saving' || isPulsing
                  ? 'text-[var(--studio-accent)] opacity-100'
                  : 'opacity-60 hover:opacity-100 hover:bg-current/6'
              }`}
            >
              {saveStatus === 'saving' && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
              {isPulsing && saveStatus !== 'saving' && <Check className="w-3.5 h-3.5" strokeWidth={1.5} />}
              <span>
                {saveStatus === 'saving' ? '저장 중' : isPulsing ? '저장 완료' : '저장됨'}
              </span>
            </button>

            {/* Quiet Local Account / My Account Status Trigger */}
            {onOpenVaultSetup && (
              <button
                type="button"
                onClick={onOpenVaultSetup}
                className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[3px] text-[13px] font-medium opacity-75 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer whitespace-nowrap max-w-[180px]"
                title={
                  localAccount || isPinSet
                    ? `내 계정 (${localAccount?.accountName || 'PIN 활성'})`
                    : '로컬 계정 만들기 · 로그인'
                }
              >
                {localAccount || isPinSet ? (
                  <UserCheck className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                ) : (
                  <UserPlus className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                )}
                <span className="truncate">
                  {localAccount
                    ? localAccount.accountName
                    : isPinSet
                    ? '내 계정'
                    : '로그인'}
                </span>
              </button>
            )}

            {/* Quiet Logout / Return to Welcome Gate Trigger */}
            {onLockSession && (localAccount || isPinSet) && (
              <button
                type="button"
                onClick={onLockSession}
                className="hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[3px] text-[13px] font-medium opacity-60 hover:opacity-100 hover:bg-current/6 transition-all cursor-pointer whitespace-nowrap shrink-0"
                title={
                  isPinSet
                    ? '로그아웃하고 세션 잠금 (Ctrl+L)'
                    : '로그아웃 · 시작 화면으로 이동 (Ctrl+L)'
                }
              >
                <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span>로그아웃</span>
              </button>
            )}
          </>
        )}

        <span className="hidden sm:inline-block h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

        {/* Minimal 5-Theme Swatches (Spring / Summer / Autumn / Winter / Black & White) */}
        {onChangeStudioTheme && (
          <div
            role="group"
            aria-label="스튜디오 테마 선택"
            onMouseLeave={() => onPreviewStudioTheme?.(null)}
            className="flex items-center gap-1 px-0.5 shrink-0"
          >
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
                  title={`${item.displayName} 워크스페이스 — ${item.subtitle}`}
                  aria-label={`${item.displayName} 워크스페이스 테마`}
                  aria-pressed={isSelected}
                  className={`w-6 h-6 rounded-[3px] flex items-center justify-center transition-all cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                    isSelected
                      ? 'ring-1 ring-[var(--studio-accent)] opacity-100'
                      : 'opacity-75 hover:opacity-100 hover:bg-current/6'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-[2px] border border-black/20 flex items-center justify-center overflow-hidden"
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
        )}

        <span className="h-3.5 w-[1px] bg-current/15 mx-1 shrink-0" aria-hidden="true" />

        <PWAInstallButton />

        {/* Main Studio Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              onPreviewStudioTheme?.(null);
              setIsMenuOpen((prev) => !prev);
            }}
            className={`h-8 px-2.5 rounded-[3px] flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isMenuOpen
                ? 'bg-current/8 opacity-100 text-[var(--studio-ink)]'
                : 'opacity-65 hover:opacity-100 hover:bg-current/6 text-[var(--studio-ink)]'
            }`}
            title="전체 메뉴"
            aria-label="전체 메뉴 열기"
            aria-expanded={isMenuOpen}
          >
            <Menu className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span className="hidden sm:inline">메뉴</span>
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] rounded-[3px] shadow-[var(--studio-canvas-shadow)] p-2.5 z-50 space-y-2.5 max-h-[82vh] overflow-y-auto custom-scrollbar">
              {/* Group 1: Document & Draft */}
              <div className="space-y-0.5">
                <div className="px-2.5 pt-1 pb-1 text-[11px] font-mono opacity-55 tracking-[0.04em]">
                  문서 · 원고
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNewProject?.();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <FilePlus className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                  <span>새 프로젝트</span>
                </button>

                {onOpenProjectLibrary && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProjectLibrary();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <FolderOpen className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                      <span>프로젝트 보관함</span>
                    </div>
                    <span className="text-[11px] font-mono opacity-55 tabular-nums">{decksCount}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onAddSlide();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.5} />
                  <span>새 슬라이드 추가</span>
                </button>

                {onOpenImageGallery && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenImageGallery();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
                    <span>성경 · 선교 이미지 갤러리</span>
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
                  <span>마크다운 (.md) 다운로드</span>
                </button>
              </div>

              <div className="h-px bg-[var(--studio-border)]" />

              {/* Group 2: Present & Export */}
              <div className="space-y-0.5">
                <div className="px-2.5 pt-1 pb-1 text-[11px] font-mono opacity-55 tracking-[0.04em]">
                  발표 · 배포
                </div>

                {onOpenPrompter && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPrompter();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Tv className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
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
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Maximize2 className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.5} />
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
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Download className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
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
                    className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <MessageCircle className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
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
                  className="w-full text-left px-2.5 py-2 rounded-[3px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-current/6 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Printer className="w-4 h-4 opacity-60 shrink-0" strokeWidth={1.5} />
                    <span>고선명 PDF 인쇄</span>
                  </div>
                  <span className="text-[11px] font-mono opacity-55">Ctrl+P</span>
                </button>
              </div>

              <div className="h-px bg-[var(--studio-border)]" />

              {/* Group 3: Account, Security & View */}
              <div className="space-y-0.5">
                <div className="px-2.5 pt-1 pb-1 text-[11px] font-mono opacity-55 tracking-[0.04em]">
                  계정 · 보안 · 화면
                </div>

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
                    onResetMarkdown(DEFAULT_MARKDOWN);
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
