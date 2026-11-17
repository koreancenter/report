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
  FileDown,
  Tv,
  Printer,
  Keyboard,
  Save,
  X,
  FileText,
  SlidersHorizontal,
  Scan,
  ShieldCheck,
  Lock,
  KeyRound,
  Sparkles,
  Image as ImageIcon,
  Check,
  Loader2,
  BookOpen
} from 'lucide-react';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { SlideData } from '../types';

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
  onOpenImageGallery?: () => void;
  isFocusReadMode?: boolean;
  onToggleFocusReadMode?: () => void;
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
  onExportPdf,
  onPrintVectorPdf,
  isPlaying: _isPlaying,
  onTogglePlay: _onTogglePlay,
  onToggleFullscreen: _onToggleFullscreen,
  onOpenExporter: _onOpenExporter,
  onOpenPrompter,
  onManualSave,
  onOpenShortcuts,
  isEdgeToEdge,
  onToggleEdgeToEdge,
  onOpenLegalNotice,
  onOpenVaultSetup,
  onOpenOnboarding,
  onLockSession,
  isPinSet,
  onOpenImageGallery,
  isFocusReadMode = false,
  onToggleFocusReadMode,
  activeSlide,
  onApplyLayout
}: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // AutoSave Visual Pulse State
  const [isPulsing, setIsPulsing] = useState(false);
  const prevSaveStatusRef = useRef(saveStatus);

  useEffect(() => {
    // When debounced AutoSave finishes ('saving' -> 'saved'), trigger visual pulse animation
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
    <header className="h-13 px-3 sm:px-4 bg-[#0B0D12] border-b border-[#1A202C] flex items-center justify-between shrink-0 z-40 select-none shadow-xs font-sans text-slate-100">
      
      {/* ================= Zone 1: Brand Wordmark & Save Status Indicator ================= */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Sidebar Collapse/Expand Toggle */}
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg border border-[#1E2634] bg-[#10141D] text-slate-400 hover:text-white hover:bg-[#171E2C] transition-colors cursor-pointer"
          title={isSidebarOpen ? "사이드바 접기 (Ctrl+\\ / Ctrl+B)" : "사이드바 열기 (Ctrl+\\ / Ctrl+B)"}
          aria-label="사이드바 토글"
        >
          {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
        </button>

        {/* Brand Wordmark */}
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-slate-100 font-mono">
          MISSION REPORT
        </span>

        {/* Divider */}
        <div className="h-4 w-px bg-[#1E2634] hidden sm:block" />

        {/* Debounced AutoSave Status Indicator */}
        <button
          onClick={onManualSave}
          title={
            saveStatus === 'saving'
              ? "변경사항 입력 중... (3초간 멈추면 자동 저장됩니다)"
              : "모든 변경사항이 안전하게 자동 저장되었습니다 (클릭 시 즉시 저장 / Ctrl+S)"
          }
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors duration-200 cursor-pointer select-none ${
            saveStatus === 'saving'
              ? 'bg-[#8EC5FC]/10 text-[#8EC5FC] border-[#8EC5FC]/35'
              : isPulsing
              ? 'bg-[#8EC5FC]/15 text-[#BAE6FD] border-[#8EC5FC]/45'
              : 'bg-[#10141D] hover:bg-[#161C28] text-slate-400 hover:text-slate-200 border-[#1E2634] hover:border-[#2A3548]'
          }`}
        >
          <span className="relative flex h-2 w-2 items-center justify-center">
            {saveStatus === 'saving' ? (
              <Loader2 className="w-2.5 h-2.5 animate-spin text-[#8EC5FC]" />
            ) : isPulsing ? (
              <Check className="w-2.5 h-2.5 text-[#8EC5FC]" />
            ) : (
              <span className="inline-flex rounded-full h-1.5 w-1.5 bg-[#8EC5FC]/70"></span>
            )}
          </span>

          <span className="tracking-wider">
            {saveStatus === 'saving' ? '저장 중...' : isPulsing ? '저장 완료' : '저장됨'}
          </span>
        </button>
      </div>

      {/* ================= Actions: Main Menu ================= */}
      <div className="flex items-center gap-2">
        {/* Consolidated Main Dropdown Menu Trigger: [ ☰ 메인 메뉴 ] */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setIsMenuOpen(prev => !prev)}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              isMenuOpen
                ? 'bg-[#171E2C] text-white border-[#8EC5FC]/40 shadow-xs'
                : 'bg-[#10141D] hover:bg-[#171E2C] border-[#1E2634] text-slate-300 hover:text-white'
            }`}
            title="메인 메뉴 (···)"
            aria-label="메인 메뉴 (···) 열기"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Consolidated Dropdown Menu Panel (AppMainMenu) */}
          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 bg-[#0D1017]/95 backdrop-blur-xl border border-[#1E2634] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150 text-xs">
              
              {/* Category 1: 슬라이드 & 파일 */}
              <div className="px-2 py-1 text-[10px] font-mono tracking-widest text-[#8EC5FC]/90 uppercase font-medium">
                슬라이드 편집 & 파일
              </div>

              {/* 새 프로젝트 */}
              <button
                onClick={() => {
                  onNewProject?.();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
              >
                <FilePlus className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
                <span>새 프로젝트</span>
              </button>

              <button
                onClick={() => {
                  onAddSlide();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>새 슬라이드 추가</span>
              </button>

              {/* 성경 & 선교 이미지 갤러리 */}
              {onOpenImageGallery && (
                <button
                  onClick={() => {
                    onOpenImageGallery();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
                  <span>성경 & 선교 이미지 갤러리</span>
                </button>
              )}

              <button
                onClick={() => {
                  onOpenFileImport();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>프로젝트 열기 / 가져오기</span>
              </button>

              <button
                onClick={() => {
                  onDownloadMarkdown();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>마크다운 대본 다운로드</span>
              </button>

              {onManualSave && (
                <button
                  onClick={() => {
                    onManualSave();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Save className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>대본 즉시 저장</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">Ctrl+S</span>
                </button>
              )}

              <div className="h-px bg-[#1E2634] my-1.5" />

              {/* Category 2: 발표 도구 */}
              <div className="px-2 py-1 text-[10px] font-mono tracking-widest text-[#8EC5FC]/90 uppercase font-medium">
                발표 도구
              </div>

              {onToggleFocusReadMode && (
                <button
                  onClick={() => {
                    onToggleFocusReadMode();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
                  <span>집중 읽기 모드</span>
                </button>
              )}

              {onOpenPrompter && (
                <button
                  onClick={() => {
                    onOpenPrompter();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Tv className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
                    <span>발표자 프롬프터 모드</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">P</span>
                </button>
              )}

              <button
                onClick={() => {
                  onPrintVectorPdf();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Printer className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>고선명 벡터 PDF 인쇄</span>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">Ctrl+P</span>
              </button>

              <button
                onClick={() => {
                  onExportPdf();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>래스터 PDF 일괄 추출</span>
              </button>

              <div className="h-px bg-[#1E2634] my-1.5" />

              {/* Category 3: 환경설정 & 가이드 */}
              <div className="px-2 py-1 text-[10px] font-mono tracking-widest text-[#8EC5FC]/90 uppercase font-medium">
                환경설정 & 가이드
              </div>

              <button
                onClick={() => {
                  if (onOpenShortcuts) {
                    onOpenShortcuts();
                  } else {
                    setIsShortcutsOpen(true);
                  }
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Keyboard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>단축키 가이드</span>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">?</span>
              </button>

              {onToggleEdgeToEdge && (
                <button
                  onClick={() => {
                    onToggleEdgeToEdge();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
                >
                  <Scan className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>전체화면 엣지 투 엣지 모드</span>
                </button>
              )}

              {/* Local Session Vault Lock */}
              {isPinSet && onLockSession && (
                <button
                  onClick={() => {
                    onLockSession();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-[#BAE6FD] hover:text-white hover:bg-[#8EC5FC]/10 flex items-center gap-2.5 cursor-pointer border border-[#8EC5FC]/25"
                >
                  <Lock className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
                  <span className="font-semibold">스튜디오 지금 잠금</span>
                </button>
              )}

              {onOpenVaultSetup && (
                <button
                  onClick={() => {
                    onOpenVaultSetup();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
                >
                  {isPinSet ? (
                    <KeyRound className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span>{isPinSet ? '로컬 PIN 보안 관리' : '공용 PC PIN 잠금 설정'}</span>
                </button>
              )}

              {/* Studio Info & Legal Notice Modal Trigger */}
              {onOpenLegalNotice && (
                <button
                  onClick={() => {
                    onOpenLegalNotice();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>법적 고지 및 라이선스 전문</span>
                </button>
              )}

              {/* Studio Welcome & Legal Onboarding Trigger */}
              {onOpenOnboarding && (
                <button
                  onClick={() => {
                    onOpenOnboarding();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
                  <span>스튜디오 소개 및 법적 고지</span>
                </button>
              )}

              <div className="h-px bg-[#1E2634] my-1" />

              <button
                onClick={() => {
                  onResetMarkdown(DEFAULT_MARKDOWN);
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#161E2E] flex items-center gap-2.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>선교 보고 기본 템플릿 복원</span>
              </button>

            </div>
          )}
        </div>
      </div>

      {/* ================= Keyboard Shortcuts Guide Modal ================= */}
      {isShortcutsOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150"
          onClick={() => setIsShortcutsOpen(false)}
        >
          <div 
            className="w-full max-w-md bg-[#0D1017] border border-[#1E2634] rounded-2xl p-5 shadow-2xl relative select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-[#1E2634]">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#8EC5FC]" />
                <h3 className="text-sm font-semibold text-slate-100">키보드 단축키 가이드</h3>
              </div>
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-3 space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-[#181F2C]">
                <span className="text-slate-300">이전 / 다음 슬라이드</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  ← / →, PgUp / PgDn, K / J
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#181F2C]">
                <span className="text-slate-300">슬라이드쇼 재생 / 정지</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  Space
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#181F2C]">
                <span className="text-slate-300">전체화면 프레젠테이션</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  F, Ctrl + Enter
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#181F2C]">
                <span className="text-slate-300">발표자 프롬프터 모드</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  P
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#181F2C]">
                <span className="text-slate-300">슬라이드 배포 및 내보내기 모달</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  E
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#181F2C]">
                <span className="text-slate-300">사이드바 접기 / 열기</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  Ctrl + B
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-[#181F2C]">
                <span className="text-slate-300">대본 즉시 저장</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  Ctrl + S
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-slate-300">고선명 벡터 PDF 인쇄</span>
                <span className="font-mono text-[11px] text-[#8EC5FC] bg-[#10141D] px-2 py-0.5 rounded border border-[#1E2634]">
                  Ctrl + P
                </span>
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="px-3 py-1.5 bg-[#161C28] hover:bg-[#1E2634] text-slate-200 text-xs rounded-lg border border-[#232D3F] transition-colors cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

    </header>
  );
});
