import React, { useState, useRef, useEffect } from 'react';
import { 
  PanelLeftClose, 
  PanelLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  FilePlus,
  FolderOpen,
  Download,
  Maximize2,
  Play,
  Square,
  Menu,
  RotateCcw,
  FileDown,
  Tv,
  Printer,
  Keyboard,
  Save,
  X,
  FileText,
  SlidersHorizontal
} from 'lucide-react';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';

export interface HeaderProps {
  slidesCount: number;
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number | ((prev: number) => number)) => void;
  onNewProject?: () => void;
  onResetMarkdown: (markdown: string) => void;
  docTitle?: string;
  setDocTitle?: (title: string) => void;
  saveStatus: string;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onAddSlide: (templateId?: string) => void;
  onOpenFileImport: () => void;
  onDownloadMarkdown: () => void;
  onExportPdf: () => void;
  onPrintVectorPdf: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onToggleFullscreen: () => void;
  onOpenExporter: () => void;
  onOpenPrompter?: () => void;
  onManualSave?: () => void;
  onOpenShortcuts?: () => void;
}

export const Header = React.memo(function Header({
  slidesCount,
  currentSlideIdx,
  setCurrentSlideIdx,
  onNewProject,
  onResetMarkdown,
  docTitle: externalDocTitle,
  setDocTitle: externalSetDocTitle,
  saveStatus,
  isSidebarOpen,
  onToggleSidebar,
  onAddSlide,
  onOpenFileImport,
  onDownloadMarkdown,
  onExportPdf,
  onPrintVectorPdf,
  isPlaying,
  onTogglePlay,
  onToggleFullscreen,
  onOpenExporter,
  onOpenPrompter,
  onManualSave,
  onOpenShortcuts
}: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [internalDocTitle, setInternalDocTitle] = useState('에디토리얼 슬라이드');
  const menuRef = useRef<HTMLDivElement>(null);

  const docTitle = externalDocTitle !== undefined ? externalDocTitle : internalDocTitle;
  const setDocTitle = externalSetDocTitle || setInternalDocTitle;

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
    <header className="h-13 px-3 sm:px-4 bg-[#121316] border-b border-neutral-800 flex items-center justify-between shrink-0 z-40 select-none shadow-xs font-sans text-[#f3efe6]">
      
      {/* ================= Zone 1: Brand & Status ================= */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Sidebar Collapse/Expand Toggle */}
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg border border-neutral-800 bg-[#16171b] text-stone-400 hover:text-white hover:bg-stone-800/60 cursor-pointer"
          title={isSidebarOpen ? "사이드바 접기 (Ctrl+\\ / Ctrl+B)" : "사이드바 열기 (Ctrl+\\ / Ctrl+B)"}
          aria-label="사이드바 토글"
        >
          {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
        </button>

        {/* Brand Wordmark & Document Title */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-[0.2em] uppercase text-stone-100 font-mono">
            SLIDE STUDIO
          </span>
          <span className="hidden sm:inline text-white/20 select-none">·</span>
          <input
            type="text"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="문서 제목"
            className="hidden sm:inline-block bg-transparent text-xs text-stone-400 hover:text-stone-200 focus:text-white focus:bg-stone-900/90 px-1.5 py-0.5 rounded border border-transparent focus:border-neutral-800 focus:outline-none max-w-[140px] md:max-w-[180px] truncate"
            title="문서 제목 클릭하여 변경"
          />
        </div>

        {/* Compact Auto-Save Indicator */}
        <div className="hidden md:flex items-center gap-1.5 text-[11px] text-stone-400 font-sans pl-2.5 border-l border-neutral-800">
          <span 
            className={`w-1.5 h-1.5 rounded-full transition-colors ${
              saveStatus === 'saving' ? 'bg-[#c8a97e] animate-pulse' : 'bg-emerald-400/80'
            }`} 
          />
          <span className="opacity-80">
            {saveStatus === 'saving' ? '동기화 중' : '저장됨'}
          </span>
        </div>
      </div>

      {/* ================= Zone 2: Slide Navigation & Playback ================= */}
      <div className="flex items-center gap-1 bg-[#16171b] border border-neutral-800 rounded-lg px-2 py-0.5 shadow-xs">
        {/* Previous Slide */}
        <button
          onClick={() => {
            setCurrentSlideIdx(prev => Math.max(0, typeof prev === 'number' ? prev - 1 : 0));
          }}
          disabled={currentSlideIdx === 0}
          className="p-1 rounded text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
          title="이전 슬라이드 (← / PgUp)"
          aria-label="이전 슬라이드"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {/* Slide Counter */}
        <div className="px-1.5 text-xs font-mono font-medium text-stone-300 tabular-nums select-none">
          <span className="text-[#c8a97e] font-semibold">{currentSlideIdx + 1}</span>
          <span className="text-stone-600 mx-1">/</span>
          <span className="text-stone-400">{slidesCount}</span>
        </div>

        {/* Next Slide */}
        <button
          onClick={() => {
            setCurrentSlideIdx(prev => Math.min(slidesCount - 1, typeof prev === 'number' ? prev + 1 : 0));
          }}
          disabled={currentSlideIdx >= slidesCount - 1}
          className="p-1 rounded text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
          title="다음 슬라이드 (→ / PgDn)"
          aria-label="다음 슬라이드"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-3.5 bg-neutral-800 mx-1" />

        {/* Primary Presentation Trigger: [ ▶ 재생 (Present) ] */}
        <button
          onClick={onTogglePlay}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
            isPlaying 
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-xs' 
              : 'text-stone-300 hover:text-white hover:bg-stone-800/60'
          }`}
          title={isPlaying ? "슬라이드쇼 정지 (Space)" : "슬라이드쇼 재생 (Space)"}
        >
          {isPlaying ? (
            <Square className="w-3 h-3 text-rose-400 fill-rose-400" />
          ) : (
            <Play className="w-3 h-3 text-[#c8a97e] fill-[#c8a97e]" />
          )}
          <span className="text-[11px] font-sans">{isPlaying ? '정지' : '재생'}</span>
        </button>
      </div>

      {/* ================= Zone 3: Essential Controls + Main Menu ================= */}
      <div className="flex items-center gap-2">
        {/* Primary Highlighted Action: [ 배포 (Share / Export) ] */}
        <button
          onClick={onOpenExporter}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c8a97e] hover:bg-[#d4b992] text-[#0e0f12] font-semibold text-xs tracking-wide shadow-[0_2px_12px_rgba(200,169,126,0.22)] cursor-pointer"
          title="슬라이드 내보내기 & 영구 배포 (단축키: E)"
        >
          <Download className="w-3.5 h-3.5" />
          <span>배포</span>
        </button>

        {/* Subtle Icon-Only: [ ⛶ 전체화면 (Fullscreen) ] */}
        <button
          onClick={onToggleFullscreen}
          className="p-2 rounded-lg bg-[#16171b] hover:bg-[#202228] border border-neutral-800 text-stone-400 hover:text-white cursor-pointer"
          title="전체화면 프레젠테이션 (F / Ctrl+Enter)"
          aria-label="전체화면"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Consolidated Main Dropdown Menu Trigger: [ ☰ 메인 메뉴 ] */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setIsMenuOpen(prev => !prev)}
            className={`p-2 rounded-lg border cursor-pointer ${
              isMenuOpen
                ? 'bg-stone-800 text-white border-neutral-700 shadow-xs'
                : 'bg-[#16171b] hover:bg-[#202228] border-neutral-800 text-stone-300 hover:text-white'
            }`}
            title="메인 메뉴 (설정, 도구, 단축키)"
            aria-label="메인 메뉴 열기"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Consolidated Dropdown Menu Panel (AppMainMenu) */}
          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-[#141519]/95 backdrop-blur-xl border border-neutral-800 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150 text-xs">
              
              {/* Category 1: 슬라이드 & 파일 (Slides & File) */}
              <div className="px-2 py-1 text-[10px] font-mono tracking-widest text-[#c8a97e]/90 uppercase font-medium">
                슬라이드 편집 & 파일
              </div>

              {/* 새 프로젝트 추가 */}
              <button
                onClick={() => {
                  onNewProject?.();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center gap-2.5 cursor-pointer"
              >
                <FilePlus className="w-3.5 h-3.5 text-[#c8a97e] shrink-0" />
                <span>새 프로젝트 추가</span>
              </button>

              <button
                onClick={() => {
                  onAddSlide();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center gap-2.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>새 슬라이드 추가</span>
              </button>

              <button
                onClick={() => {
                  onOpenFileImport();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center gap-2.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>프로젝트 열기 / 가져오기 (.md)</span>
              </button>

              <button
                onClick={() => {
                  onDownloadMarkdown();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center gap-2.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>마크다운 대본 다운로드 (.md)</span>
              </button>

              {onManualSave && (
                <button
                  onClick={() => {
                    onManualSave();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Save className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span>대본 즉시 저장</span>
                  </div>
                  <span className="text-[10px] text-stone-500 font-mono">Ctrl+S</span>
                </button>
              )}

              <div className="h-px bg-neutral-800 my-1.5" />

              {/* Category 2: 발표 도구 (Presentation Tools) */}
              <div className="px-2 py-1 text-[10px] font-mono tracking-widest text-[#c8a97e]/90 uppercase font-medium">
                발표 도구
              </div>

              {onOpenPrompter && (
                <button
                  onClick={() => {
                    onOpenPrompter();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Tv className="w-3.5 h-3.5 text-[#c8a97e] shrink-0" />
                    <span>발표자 프롬프터 모드</span>
                  </div>
                  <span className="text-[10px] text-stone-500 font-mono">P</span>
                </button>
              )}

              <button
                onClick={() => {
                  onPrintVectorPdf();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Printer className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>고선명 벡터 PDF 인쇄</span>
                </div>
                <span className="text-[10px] text-stone-500 font-mono">Ctrl+P</span>
              </button>

              <button
                onClick={() => {
                  onExportPdf();
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center gap-2.5 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>래스터 PDF 일괄 추출</span>
              </button>

              <div className="h-px bg-neutral-800 my-1.5" />

              {/* Category 3: 환경설정 및 가이드 (Preferences & Info) */}
              <div className="px-2 py-1 text-[10px] font-mono tracking-widest text-[#c8a97e]/90 uppercase font-medium">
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
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-200 hover:text-white hover:bg-stone-800/60 flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Keyboard className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>단축키 가이드</span>
                </div>
                <span className="text-[10px] text-stone-500 font-mono">?</span>
              </button>

              <button
                onClick={() => {
                  onResetMarkdown(DEFAULT_MARKDOWN);
                  setIsMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-stone-400 hover:text-stone-200 hover:bg-stone-800/60 flex items-center gap-2.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>에디토리얼 예제 대본 복원</span>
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
            className="w-full max-w-md bg-[#141519] border border-neutral-800 rounded-2xl p-5 shadow-2xl relative select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#c8a97e]" />
                <h3 className="text-sm font-semibold text-stone-100">키보드 단축키 가이드</h3>
              </div>
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="p-1 rounded-md text-stone-400 hover:text-stone-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-3 space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-neutral-800/60">
                <span className="text-stone-300">이전 / 다음 슬라이드</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  ← / →, PgUp / PgDn, K / J
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-neutral-800/60">
                <span className="text-stone-300">슬라이드쇼 재생 / 정지</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  Space
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-neutral-800/60">
                <span className="text-stone-300">전체화면 프레젠테이션</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  F, Ctrl + Enter
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-neutral-800/60">
                <span className="text-stone-300">발표자 프롬프터 모드</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  P
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-neutral-800/60">
                <span className="text-stone-300">슬라이드 배포 및 내보내기 모달</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  E
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-neutral-800/60">
                <span className="text-stone-300">사이드바 접기 / 열기</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  Ctrl + B
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-neutral-800/60">
                <span className="text-stone-300">대본 즉시 저장</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  Ctrl + S
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-stone-300">고선명 벡터 PDF 인쇄</span>
                <span className="font-mono text-[11px] text-[#c8a97e] bg-stone-900 px-2 py-0.5 rounded border border-neutral-800">
                  Ctrl + P
                </span>
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs rounded-lg transition-colors cursor-pointer"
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
