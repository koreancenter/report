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
  Image as ImageIcon,
  Check,
  Loader2,
  Maximize2,
  Play,
  UserPlus,
  UserCheck,
  ChevronDown,
  LogOut
} from 'lucide-react';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { SlideData } from '../types';
import { STUDIO_THEMES, STUDIO_THEME_ORDER, StudioThemeId } from '../utils/studioTheme';
import { LocalAccountProfile } from '../utils/vaultCrypto';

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
  onPreviewStudioTheme
}: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);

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
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setIsThemeMenuOpen(false);
        onPreviewStudioTheme?.(null);
      }
    };
    if (isMenuOpen || isThemeMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen, isThemeMenuOpen, onPreviewStudioTheme]);

  // Close menu and modals on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMenuOpen) setIsMenuOpen(false);
        if (isThemeMenuOpen) {
          setIsThemeMenuOpen(false);
          onPreviewStudioTheme?.(null);
        }
        if (isShortcutsOpen) setIsShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, isThemeMenuOpen, isShortcutsOpen, onPreviewStudioTheme]);

  const activeStudioTheme = STUDIO_THEMES[studioThemeId] || STUDIO_THEMES.bw;

  return (
    <header
      className={`min-h-14 py-1 px-4 sm:px-6 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center justify-between gap-4 shrink-0 z-40 select-none font-[family-name:var(--font-editorial-sans)] text-[var(--studio-ink)] transition-opacity duration-200 ${
        isMenuOpen || isThemeMenuOpen
          ? 'opacity-100'
          : isDimmed
          ? 'opacity-65 hover:opacity-100 focus-within:opacity-100'
          : 'opacity-100'
      }`}
    >
      {/* Zone 1 (Left): Sidebar Toggle & Single-Line Editorial Sans-Serif Wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="w-8 h-8 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] transition-colors cursor-pointer shrink-0"
          title={isSidebarOpen ? '사이드바 접기 (Ctrl+\\ / Ctrl+B)' : '사이드바 열기 (Ctrl+\\ / Ctrl+B)'}
          aria-label="사이드바 토글"
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <PanelLeft className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>

        <span className="h-4 w-px bg-[var(--studio-border)] shrink-0" aria-hidden="true" />

        <span className="font-sans text-[17px] font-bold tracking-[-0.03em] text-[var(--studio-ink)] whitespace-nowrap shrink-0 leading-none">
          Report M
        </span>
      </div>

      {/* Zone 3 (Right): Quiet Save Status, Compact Menu Trigger & 1 Primary CTA */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onManualSave}
          title={
            saveStatus === 'saving'
              ? '변경사항 입력 중... (3초간 멈추면 자동 저장됩니다)'
              : '모든 변경사항이 안전하게 자동 저장되었습니다 (클릭 시 즉시 저장 / Ctrl+S)'
          }
          className={`hidden sm:flex items-center gap-1.5 px-2 h-8 rounded-[2px] text-[11.5px] tracking-wide transition-colors cursor-pointer select-none whitespace-nowrap focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
            saveStatus === 'saving' || isPulsing
              ? 'text-[var(--studio-accent)] font-medium'
              : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
          }`}
        >
          {saveStatus === 'saving' && <Loader2 className="w-3 h-3 animate-spin" strokeWidth={1.5} />}
          {isPulsing && saveStatus !== 'saving' && <Check className="w-3 h-3" strokeWidth={1.5} />}
          <span>
            {saveStatus === 'saving' ? '저장 중' : isPulsing ? '저장 완료' : '저장됨'}
          </span>
        </button>

        {/* Quiet Local Account / My Account / Login Trigger */}
        {onOpenVaultSetup && (
          <button
            type="button"
            onClick={onOpenVaultSetup}
            className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[2px] text-[12px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer whitespace-nowrap max-w-[168px]"
            title={
              localAccount || isPinSet
                ? `내 계정 (${localAccount?.accountName || 'PIN 활성'})`
                : '로컬 계정 만들기 · 로그인'
            }
          >
            {localAccount || isPinSet ? (
              <UserCheck className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
            ) : (
              <UserPlus className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
            )}
            <span className="truncate">
              {localAccount ? localAccount.accountName : isPinSet ? '내 계정' : '로그인'}
            </span>
          </button>
        )}

        {/* Global 5-Theme Switcher (Spring / Summer / Autumn / Winter / Black & White) */}
        {onChangeStudioTheme && (
          <div className="relative" ref={themeMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                setIsThemeMenuOpen((prev) => {
                  const next = !prev;
                  if (!next) onPreviewStudioTheme?.(null);
                  return next;
                });
              }}
              className={`h-8 px-2.5 sm:px-3 rounded-[2px] flex items-center gap-2 text-[12.5px] whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                isThemeMenuOpen
                  ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                  : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] border border-transparent'
              }`}
              title={`스튜디오 테마: ${activeStudioTheme.displayName}`}
              aria-label="스튜디오 테마 선택"
              aria-expanded={isThemeMenuOpen}
            >
              <span className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                <span
                  className="w-2.5 h-2.5 rounded-[1px] border border-[var(--studio-border-strong)]"
                  style={{ backgroundColor: activeStudioTheme.swatches.bg }}
                />
                <span
                  className="w-2.5 h-2.5 rounded-[1px]"
                  style={{ backgroundColor: activeStudioTheme.swatches.accent }}
                />
              </span>
              <span className="hidden md:inline font-medium tracking-[-0.01em] whitespace-nowrap">
                {activeStudioTheme.displayName}
              </span>
              <span className="md:hidden font-medium whitespace-nowrap">
                {activeStudioTheme.shortLabel}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--studio-ink-muted)] transition-transform duration-150 shrink-0 ${
                  isThemeMenuOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.6}
              />
            </button>

            {isThemeMenuOpen && (
              <div
                onMouseLeave={() => onPreviewStudioTheme?.(null)}
                className="absolute right-0 top-full mt-2 w-[336px] sm:w-[364px] bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] p-2.5 z-50"
              >
                <div className="px-3 pt-1 pb-2.5 border-b border-[var(--studio-border)] flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)] whitespace-nowrap">
                    스튜디오 테마
                  </span>
                  <span className="text-[11px] text-[var(--studio-ink-muted)] whitespace-nowrap">
                    마우스를 올려 미리보기
                  </span>
                </div>

                <div className="pt-1.5 divide-y divide-[var(--studio-border)]/60">
                  {STUDIO_THEME_ORDER.map((id) => {
                    const item = STUDIO_THEMES[id];
                    const isSelected = studioThemeId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onMouseEnter={() => onPreviewStudioTheme?.(id)}
                        onFocus={() => onPreviewStudioTheme?.(id)}
                        onClick={() => {
                          onPreviewStudioTheme?.(null);
                          onChangeStudioTheme(id);
                          setIsThemeMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-[2px] flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-ink)]'
                            : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-7 h-7 rounded-[2px] border border-[var(--studio-border-strong)] flex flex-col justify-between p-1 shrink-0 overflow-hidden"
                            style={{ backgroundColor: item.swatches.bg }}
                            aria-hidden="true"
                          >
                            <span
                              className="w-3 h-[2px]"
                              style={{ backgroundColor: item.swatches.accent }}
                            />
                            <span
                              className="w-full h-2 rounded-[1px] border border-black/10"
                              style={{ backgroundColor: item.swatches.surface }}
                            />
                          </span>

                          <div className="min-w-0">
                            <div
                              className={`text-[13px] leading-snug tracking-[-0.01em] whitespace-nowrap ${
                                isSelected
                                  ? 'font-semibold text-[var(--studio-ink)]'
                                  : 'font-medium text-[var(--studio-ink)]'
                              }`}
                            >
                              {item.displayName}
                            </div>
                            <div className="text-[11.5px] leading-[1.45] text-[var(--studio-ink-muted)] mt-0.5 whitespace-nowrap">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <Check
                            className="w-4 h-4 text-[var(--studio-accent)] shrink-0"
                            strokeWidth={2}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Studio Menu (High Readability, Grouped & Pruned, No Legal/About Items) */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setIsThemeMenuOpen(false);
              onPreviewStudioTheme?.(null);
              setIsMenuOpen((prev) => !prev);
            }}
            className={`h-8 px-2.5 sm:px-3 rounded-[2px] flex items-center gap-1.5 text-[12.5px] whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isMenuOpen
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] border border-transparent'
            }`}
            title="전체 메뉴"
            aria-label="전체 메뉴 열기"
            aria-expanded={isMenuOpen}
          >
            <Menu className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
            <span className="hidden sm:inline font-medium">메뉴</span>
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] p-3 z-50 space-y-3.5 max-h-[82vh] overflow-y-auto custom-scrollbar">
              {/* Group 1: Document & Draft */}
              <div className="space-y-0.5">
                <div className="px-3 pt-0.5 pb-1.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)]">
                  문서 · 원고
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNewProject?.();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <FilePlus className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                  <span>새 프로젝트</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onAddSlide();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" strokeWidth={1.6} />
                  <span>새 슬라이드 추가</span>
                </button>

                {onOpenImageGallery && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenImageGallery();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-3 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                    <span>성경 · 선교 이미지 갤러리</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onOpenFileImport();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <FolderOpen className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" strokeWidth={1.6} />
                  <span>파일 열기 · 가져오기</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDownloadMarkdown();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" strokeWidth={1.6} />
                  <span>마크다운 (.md) 다운로드</span>
                </button>
              </div>

              <div className="h-px bg-[var(--studio-border)]" />

              {/* Group 2: Present & Export */}
              <div className="space-y-0.5">
                <div className="px-3 pt-0.5 pb-1.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)]">
                  발표 · 배포
                </div>

                {onOpenPrompter && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPrompter();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Tv className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      <span>발표자 프롬프터</span>
                    </div>
                    <span className="text-[11px] text-[var(--studio-ink-muted)]/80 font-mono">P</span>
                  </button>
                )}

                {onToggleFocusReadMode && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleFocusReadMode();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Maximize2 className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" strokeWidth={1.6} />
                      <span>집중 읽기 모드</span>
                    </div>
                    <span className="text-[11px] text-[var(--studio-ink-muted)]/80 font-mono">R</span>
                  </button>
                )}

                {onOpenExporter && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenExporter();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Download className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      <span>HTML · 웹 링크 배포</span>
                    </div>
                    <span className="text-[11px] text-[var(--studio-ink-muted)]/80 font-mono">E</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onPrintVectorPdf();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Printer className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" strokeWidth={1.6} />
                    <span>고선명 PDF 인쇄</span>
                  </div>
                  <span className="text-[11px] text-[var(--studio-ink-muted)]/80 font-mono">Ctrl+P</span>
                </button>
              </div>

              <div className="h-px bg-[var(--studio-border)]" />

              {/* Group 3: Account, Security & View */}
              <div className="space-y-0.5">
                <div className="px-3 pt-0.5 pb-1.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)]">
                  계정 · 보안 · 화면
                </div>

                {onOpenVaultSetup && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenVaultSetup();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {localAccount || isPinSet ? (
                        <UserCheck className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      ) : (
                        <UserPlus className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                      )}
                      <span className="truncate">
                        {localAccount
                          ? `내 계정 · ${localAccount.accountName}`
                          : isPinSet
                          ? '내 계정 · PIN 보안 관리'
                          : '로컬 계정 만들기 · 로그인'}
                      </span>
                    </div>
                    {isPinSet && (
                      <span className="text-[11px] font-mono text-[var(--studio-ink-muted)] shrink-0">
                        PIN
                      </span>
                    )}
                  </button>
                )}

                {(isPinSet || localAccount) && onLockSession && (
                  <button
                    type="button"
                    onClick={() => {
                      onLockSession();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                      <span>{isPinSet ? '로그아웃 · 화면 잠금' : '로그아웃'}</span>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--studio-ink-muted)]/80 shrink-0">
                      {isPinSet ? 'PIN' : '세션'}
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
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <ShieldCheck
                        className={`w-4 h-4 shrink-0 ${
                          isMissionSecurityEnabled
                            ? 'text-[var(--studio-accent)]'
                            : 'text-[var(--studio-ink-secondary)]'
                        }`}
                        strokeWidth={1.6}
                      />
                      <span>선교 보안 · 용어 마스킹</span>
                    </div>
                    <span
                      className={`text-[11px] font-mono ${
                        isMissionSecurityEnabled
                          ? 'text-[var(--studio-accent)]'
                          : 'text-[var(--studio-ink-muted)]/75'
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
                    className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-3 cursor-pointer transition-colors"
                  >
                    <Scan className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" strokeWidth={1.6} />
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
                  className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Keyboard className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" strokeWidth={1.6} />
                    <span>단축키 가이드</span>
                  </div>
                  <span className="text-[11px] text-[var(--studio-ink-muted)]/80 font-mono">?</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onResetMarkdown(DEFAULT_MARKDOWN);
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-[2px] text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.6} />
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
            className="h-8 px-3.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[12px] font-medium tracking-[0.01em] whitespace-nowrap shrink-0 transition-opacity cursor-pointer flex items-center gap-1.5 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--studio-accent)]"
            title="전체화면 발표 시작 (F)"
          >
            <Play className="w-3 h-3 fill-current shrink-0" strokeWidth={1.5} />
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
            className="w-full max-w-md bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] relative select-none text-[var(--studio-ink)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 sm:px-7 py-5 border-b border-[var(--studio-border)]">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.5} />
                <h3 className="font-sans text-[17px] font-semibold tracking-[-0.02em] text-[var(--studio-ink)]">키보드 단축키 가이드</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsShortcutsOpen(false)}
                className="p-2 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                aria-label="닫기"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-6 sm:px-7 py-2 divide-y divide-[var(--studio-border)] text-xs">
              {[
                ['이전 / 다음 슬라이드', '← / →, PgUp / PgDn, K / J'],
                ['슬라이드쇼 재생 / 정지', 'Space'],
                ['전체화면 프레젠테이션', 'F, Ctrl + Enter'],
                ['발표자 프롬프터 모드', 'P'],
                ['슬라이드 배포 및 내보내기 모달', 'E'],
                ['사이드바 접기 / 열기', 'Ctrl + B'],
                ['대본 즉시 저장', 'Ctrl + S'],
                ['고선명 벡터 PDF 인쇄', 'Ctrl + P']
              ].map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between py-2.5">
                  <span className="text-[var(--studio-ink-secondary)]">{label}</span>
                  <span className="font-mono text-[11px] text-[var(--studio-ink)] bg-[var(--studio-surface-alt)]/60 border border-[var(--studio-border)] px-2 py-0.5 rounded-[2px]">
                    {keys}
                  </span>
                </div>
              ))}
            </div>

            <div className="px-6 sm:px-7 py-4 bg-[var(--studio-surface-alt)]/60 border-t border-[var(--studio-border)] text-right">
              <button
                type="button"
                onClick={() => setIsShortcutsOpen(false)}
                className="px-5 py-2 bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-xs font-medium rounded-[2px] transition-opacity cursor-pointer"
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
