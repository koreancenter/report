import React, { useState, useRef, useEffect } from 'react';
import { 
  PanelLeftClose, 
  PanelLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  FolderOpen,
  Download,
  Maximize2,
  Play,
  Square,
  MoreVertical,
  RotateCcw,
  FileDown,
  Tv,
  Save,
  Printer
} from 'lucide-react';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';

export interface HeaderProps {
  slidesCount: number;
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number | ((prev: number) => number)) => void;
  onResetMarkdown: (markdown: string) => void;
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
}

export const Header = React.memo(function Header({
  slidesCount,
  currentSlideIdx,
  setCurrentSlideIdx,
  onResetMarkdown,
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
  onManualSave
}: HeaderProps) {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-13 px-4 bg-[#121316] border-b border-white/[0.07] flex items-center justify-between shrink-0 z-40 select-none shadow-sm font-sans text-[#f3efe6]">
      
      {/* Zone 1: Sidebar Toggle, Brand & Auto-Save */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg border border-white/[0.08] bg-[#18191d] text-stone-300 hover:text-white hover:bg-[#202228] transition-colors cursor-pointer"
          title={isSidebarOpen ? "사이드바 접기 (Ctrl+B)" : "사이드바 열기 (Ctrl+B)"}
          aria-label="사이드바 토글"
        >
          {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
        </button>

        {/* Brand: Clean single text element wordmark */}
        <span className="text-sm font-semibold tracking-wider text-stone-100 select-none uppercase text-[13px]">
          Slide Studio
        </span>

        {/* Clean Save State */}
        <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-white/[0.07]">
          {onManualSave && (
            <button
              onClick={onManualSave}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#18191d] hover:bg-[#202228] border border-white/[0.08] text-[11px] font-medium text-stone-300 hover:text-white transition-colors cursor-pointer"
              title="저장 (Ctrl+S)"
            >
              <Save className="w-3.5 h-3.5 text-stone-400" />
              <span>저장</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 text-[11px] text-stone-400 font-sans">
            <span className={`w-1.5 h-1.5 rounded-full ${saveStatus === 'saving' ? 'bg-[#c8a97e] animate-pulse' : 'bg-emerald-400/90'}`}></span>
            <span>{saveStatus === 'saving' ? '동기화 중' : '저장됨'}</span>
          </div>
        </div>
      </div>

      {/* Zone 2: Slide Navigation & Playback */}
      <div className="flex items-center gap-1 bg-[#18191d] border border-white/[0.08] rounded-lg px-2 py-0.5">
        <button
          onClick={() => {
            setCurrentSlideIdx(prev => Math.max(0, typeof prev === 'number' ? prev - 1 : 0));
          }}
          disabled={currentSlideIdx === 0}
          className="p-1 rounded text-stone-400 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          title="이전 슬라이드 (← / PgUp)"
          aria-label="이전 슬라이드"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="px-2 text-xs font-mono font-medium text-stone-300 tabular-nums">
          <span className="font-semibold text-white">{currentSlideIdx + 1}</span>
          <span className="text-stone-500 mx-1">/</span>
          <span className="text-stone-400">{slidesCount}</span>
        </div>

        <button
          onClick={() => {
            setCurrentSlideIdx(prev => Math.min(slidesCount - 1, typeof prev === 'number' ? prev + 1 : 0));
          }}
          disabled={currentSlideIdx >= slidesCount - 1}
          className="p-1 rounded text-stone-400 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          title="다음 슬라이드 (→ / PgDn)"
          aria-label="다음 슬라이드"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="w-px h-3.5 bg-white/[0.08] mx-1"></div>

        {/* Slide Show Play/Pause */}
        <button
          onClick={onTogglePlay}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
            isPlaying 
              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' 
              : 'text-stone-300 hover:text-white hover:bg-white/[0.05]'
          }`}
          title={isPlaying ? "슬라이드쇼 정지 (Space)" : "자동 재생 (Space)"}
        >
          {isPlaying ? <Square className="w-3 h-3 text-rose-400 fill-rose-400" /> : <Play className="w-3 h-3 text-stone-300 fill-stone-300" />}
          <span className="text-[11px] hidden md:inline">{isPlaying ? '정지' : '재생'}</span>
        </button>
      </div>

      {/* Zone 3: Primary Actions */}
      <div className="flex items-center gap-2">
        {/* Add Slide */}
        <button
          onClick={() => onAddSlide()}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#18191d] hover:bg-[#202228] border border-white/[0.08] text-stone-200 hover:text-white text-xs font-medium transition-colors cursor-pointer"
          title="새 슬라이드 추가"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">슬라이드</span>
        </button>

        {/* File Open */}
        <button
          onClick={onOpenFileImport}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#18191d] hover:bg-[#202228] border border-white/[0.08] text-stone-200 hover:text-white text-xs font-medium transition-colors cursor-pointer"
          title="마크다운(.md) 파일 열기"
        >
          <FolderOpen className="w-3.5 h-3.5 text-stone-400" />
          <span className="hidden md:inline">열기</span>
        </button>

        {/* Presenter Prompter */}
        {onOpenPrompter && (
          <button
            onClick={onOpenPrompter}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#18191d] hover:bg-[#202228] border border-white/[0.08] text-stone-200 hover:text-white text-xs font-medium transition-colors cursor-pointer"
            title="발표자 프롬프터 모드 (단축키: P)"
          >
            <Tv className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span className="hidden lg:inline">프롬프터</span>
          </button>
        )}

        {/* Vector PDF Native Print */}
        <button
          onClick={onPrintVectorPdf}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#18191d] hover:bg-[#202228] border border-white/[0.08] text-stone-200 hover:text-white text-xs font-medium transition-colors cursor-pointer"
          title="고선명 벡터 PDF 인쇄 (0초 무손실 · Ctrl+P)"
        >
          <Printer className="w-3.5 h-3.5 text-stone-400" />
          <span className="hidden xl:inline">인쇄</span>
        </button>

        {/* Standalone Export CTA */}
        <button
          onClick={onOpenExporter}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#c8a97e] hover:bg-[#d4b992] text-[#0e0f12] font-semibold text-xs tracking-wide shadow-[0_2px_12px_rgba(200,169,126,0.22)] transition-all cursor-pointer"
          title="독립형 단일 HTML 배포 파일 생성 (단축키: E)"
        >
          <Download className="w-3.5 h-3.5" />
          <span>배포</span>
        </button>

        {/* Fullscreen */}
        <button
          onClick={onToggleFullscreen}
          className="p-1.5 rounded-md bg-[#18191d] hover:bg-[#202228] border border-white/[0.08] text-stone-400 hover:text-white transition-colors cursor-pointer"
          title="전체화면 프레젠테이션 (단축키: F / Ctrl+Enter)"
          aria-label="전체화면"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* More Menu */}
        <div className="relative" ref={moreMenuRef}>
          <button
            onClick={() => setShowMoreMenu(prev => !prev)}
            className="p-1.5 rounded-md bg-[#18191d] hover:bg-[#202228] border border-white/[0.08] text-stone-400 hover:text-white transition-colors cursor-pointer"
            title="추가 옵션"
            aria-label="추가 옵션"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {showMoreMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-60 bg-[#18191d] border border-white/[0.1] rounded-lg shadow-2xl p-1.5 z-50 animate-in fade-in duration-100 text-xs">
              <button
                onClick={() => { onPrintVectorPdf(); setShowMoreMenu(false); }}
                className="w-full text-left px-2.5 py-2 rounded text-stone-200 hover:text-white hover:bg-[#22242b] flex items-center gap-2.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#c8a97e] shrink-0" />
                <div className="flex flex-col">
                  <span className="font-medium">고선명 벡터 PDF 인쇄</span>
                  <span className="text-[10px] opacity-50">브라우저 네이티브 무손실 0초 (Ctrl+P)</span>
                </div>
              </button>

              <button
                onClick={() => { onExportPdf(); setShowMoreMenu(false); }}
                className="w-full text-left px-2.5 py-2 rounded text-stone-200 hover:text-white hover:bg-[#22242b] flex items-center gap-2.5 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>PNG 래스터 PDF 파일 저장</span>
              </button>

              <button
                onClick={() => { onDownloadMarkdown(); setShowMoreMenu(false); }}
                className="w-full text-left px-2.5 py-2 rounded text-stone-200 hover:text-white hover:bg-[#22242b] flex items-center gap-2.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>마크다운 원본 다운로드 (.md)</span>
              </button>

              <div className="h-px bg-white/[0.07] my-1"></div>

              <button
                onClick={() => { onResetMarkdown(DEFAULT_MARKDOWN); setShowMoreMenu(false); }}
                className="w-full text-left px-2.5 py-2 rounded text-stone-400 hover:text-stone-200 hover:bg-[#22242b] flex items-center gap-2.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>에디토리얼 예제 대본 복원</span>
              </button>
            </div>
          )}
        </div>

      </div>

    </header>
  );
});
