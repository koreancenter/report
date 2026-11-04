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
  MoreHorizontal,
  RotateCcw,
  FileDown,
  Tv,
  Printer,
  Sliders,
  ListOrdered,
  Check,
  Loader2,
  Save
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
  onOpenMasterModal?: () => void;
  onGenerateTocSlide?: () => void;
  onManualSave?: () => void;
  autoSyncToc?: boolean;
  onToggleAutoSyncToc?: (enabled: boolean) => void;
}

interface LuxuryIconButtonProps {
  onClick?: () => void;
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  isActive?: boolean;
  isPrimary?: boolean;
  ariaLabel: string;
  className?: string;
  badge?: string;
}

/**
 * Ultra-Luxury Minimalist Icon Button with Floating Micro-Tooltip
 */
function LuxuryIconButton({
  onClick,
  icon,
  label,
  shortcut,
  isActive = false,
  isPrimary = false,
  ariaLabel,
  className = '',
  badge
}: LuxuryIconButtonProps) {
  return (
    <div className="relative group/btn flex items-center justify-center">
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer select-none ${
          isPrimary
            ? 'bg-gradient-to-b from-[#2b3345] to-[#1c2230] text-stone-100 hover:text-white border border-[#3e4a63] hover:border-[#607194] shadow-sm hover:shadow-[0_0_12px_rgba(110,135,178,0.25)]'
            : isActive
            ? 'bg-[#1e2533] text-amber-300 border border-amber-400/40 shadow-[0_0_8px_rgba(245,158,11,0.15)]'
            : 'text-stone-400 hover:text-stone-100 hover:bg-[#181d26] border border-transparent hover:border-[#273040]'
        } ${className}`}
      >
        {icon}
        {badge && (
          <span className="absolute -top-1 -right-1 px-1 min-w-[14px] h-3.5 bg-amber-400/90 text-stone-950 text-[9px] font-mono font-bold rounded-full flex items-center justify-center pointer-events-none">
            {badge}
          </span>
        )}
      </button>

      {/* Floating Precision Micro-Tooltip */}
      <div 
        role="tooltip"
        className="absolute top-[calc(100%+8px)] left-1/2 -translate-x-1/2 hidden group-hover/btn:flex items-center gap-1.5 px-2 py-1 bg-[#12161f]/95 backdrop-blur-md border border-[#273042] rounded-md shadow-2xl pointer-events-none z-50 whitespace-nowrap animate-in fade-in zoom-in-95 duration-100"
      >
        <span className="text-[11px] font-medium tracking-tight text-stone-200">{label}</span>
        {shortcut && (
          <kbd className="text-[9px] font-mono font-medium px-1.5 py-0.5 rounded bg-white/10 text-stone-300 border border-white/10">
            {shortcut}
          </kbd>
        )}
      </div>
    </div>
  );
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
  onOpenMasterModal,
  onGenerateTocSlide,
  onManualSave,
  autoSyncToc = true,
  onToggleAutoSyncToc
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

  const isSaving = saveStatus === 'saving';

  return (
    <header className="h-12 px-4 bg-[#0b0e14] border-b border-[#1b212c] flex items-center justify-between shrink-0 z-40 select-none font-sans relative">
      
      {/* ========================================================
          Zone 1 (Left): Brand Identity, Sidebar & Minimal Save Status
          ======================================================== */}
      <div className="flex items-center gap-3">
        {/* Sidebar Toggle */}
        <LuxuryIconButton
          onClick={onToggleSidebar}
          icon={isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
          label={isSidebarOpen ? "사이드바 접기" : "사이드바 열기"}
          shortcut="Ctrl+B"
          ariaLabel="사이드바 토글"
        />

        {/* Brand Wordmark: Elegant Architectural Letterspacing */}
        <div className="flex items-center gap-2 pl-1">
          <span className="text-[13px] font-semibold tracking-[0.14em] text-stone-100 uppercase select-none">
            Slide Studio
          </span>
          <span className="hidden sm:inline-block text-[9px] font-mono tracking-widest text-stone-500 uppercase px-1.5 py-0.5 rounded border border-white/5 bg-white/[0.02]">
            Editorial
          </span>
        </div>

        {/* Integrated Luxury Save Status & Trigger */}
        <div className="flex items-center pl-2 border-l border-[#1f2634]">
          <div className="relative group/save flex items-center">
            <button
              type="button"
              onClick={onManualSave}
              className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-[#161c26] text-stone-400 hover:text-stone-200 transition-colors cursor-pointer"
              aria-label="저장 상태 및 수동 저장"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 text-emerald-400/90" />
              )}
              <span className="text-[11px] font-mono tracking-tight text-stone-400 hidden md:inline">
                {isSaving ? '동기화 중' : '저장됨'}
              </span>
            </button>

            {/* Save Micro-Tooltip */}
            <div 
              role="tooltip"
              className="absolute top-[calc(100%+8px)] left-0 hidden group-hover/save:flex items-center gap-1.5 px-2 py-1 bg-[#12161f]/95 backdrop-blur-md border border-[#273042] rounded-md shadow-2xl pointer-events-none z-50 whitespace-nowrap animate-in fade-in zoom-in-95 duration-100"
            >
              <span className="text-[11px] font-medium text-stone-200">
                {isSaving ? '브라우저 저장소 동기화 중...' : '로컬 스토리지 보존 완료'}
              </span>
              <kbd className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-stone-300 border border-white/10">
                Ctrl+S
              </kbd>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          Zone 2 (Center): Expansive Editorial Negative Space
          ======================================================== */}
      <div className="flex-1" />

      {/* ========================================================
          Zone 3 (Right): Ultra-Luxury Precision Icon Toolbar
          ======================================================== */}
      <div className="flex items-center gap-1.5">
        
        {/* Cluster 1: Authoring & Structure (제작 & 구조) */}
        <div className="flex items-center gap-1">
          <LuxuryIconButton
            onClick={() => onAddSlide()}
            icon={<Plus className="w-4 h-4" />}
            label="새 슬라이드 추가"
            ariaLabel="새 슬라이드 추가"
          />

          <LuxuryIconButton
            onClick={onOpenFileImport}
            icon={<FolderOpen className="w-4 h-4" />}
            label="마크다운 파일 열기"
            ariaLabel="마크다운 파일 열기"
          />

          {onGenerateTocSlide && (
            <LuxuryIconButton
              onClick={onGenerateTocSlide}
              icon={<ListOrdered className="w-4 h-4 text-amber-300/90" />}
              label={autoSyncToc ? "목차 슬라이드 자동 생성 (자동 갱신 활성)" : "목차 슬라이드 자동 생성"}
              shortcut="T"
              badge={autoSyncToc ? "SYNC" : undefined}
              ariaLabel="목차 슬라이드 생성"
            />
          )}

          {onOpenMasterModal && (
            <LuxuryIconButton
              onClick={onOpenMasterModal}
              icon={<Sliders className="w-4 h-4 text-amber-300/90" />}
              label="슬라이드 마스터 서식 설정"
              shortcut="M"
              ariaLabel="슬라이드 마스터 서식"
            />
          )}
        </div>

        {/* Editorial Hairline Divider */}
        <div className="h-3.5 w-px bg-[#202735] mx-0.5" />

        {/* Cluster 2: Presentation & Rehearsal (발표 도구) */}
        <div className="flex items-center gap-1">
          {onOpenPrompter && (
            <LuxuryIconButton
              onClick={onOpenPrompter}
              icon={<Tv className="w-4 h-4" />}
              label="발표자 프롬프터 모드"
              shortcut="P"
              ariaLabel="발표자 프롬프터"
            />
          )}

          <LuxuryIconButton
            onClick={onToggleFullscreen}
            icon={<Maximize2 className="w-4 h-4" />}
            label="전체화면 프레젠테이션"
            shortcut="F"
            ariaLabel="전체화면"
          />
        </div>

        {/* Editorial Hairline Divider */}
        <div className="h-3.5 w-px bg-[#202735] mx-0.5" />

        {/* Cluster 3: Output & Deployment (인쇄 & 독립 배포) */}
        <div className="flex items-center gap-1">
          <LuxuryIconButton
            onClick={onPrintVectorPdf}
            icon={<Printer className="w-4 h-4" />}
            label="고선명 벡터 PDF 네이티브 인쇄"
            shortcut="Ctrl+P"
            ariaLabel="벡터 PDF 인쇄"
          />

          {/* Primary Action: Standalone HTML Exporter */}
          <LuxuryIconButton
            onClick={onOpenExporter}
            icon={<Download className="w-4 h-4 text-stone-100" />}
            isPrimary={true}
            label="독립형 단일 HTML 배포"
            shortcut="E"
            ariaLabel="독립형 단일 HTML 배포 파일 생성"
          />

          {/* More Options Dropdown */}
          <div className="relative" ref={moreMenuRef}>
            <LuxuryIconButton
              onClick={() => setShowMoreMenu(prev => !prev)}
              icon={<MoreHorizontal className="w-4 h-4" />}
              isActive={showMoreMenu}
              label="추가 옵션 및 원본 백업"
              ariaLabel="추가 옵션 메뉴"
            />

            {showMoreMenu && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-[#121620]/95 backdrop-blur-xl border border-[#273244] rounded-xl shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs font-sans">
                <div className="px-2.5 py-1.5 border-b border-[#212938] mb-1">
                  <span className="text-[10px] font-mono tracking-wider text-stone-400 uppercase">
                    Advanced Actions
                  </span>
                </div>

                {onOpenMasterModal && (
                  <button
                    type="button"
                    onClick={() => { onOpenMasterModal(); setShowMoreMenu(false); }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-stone-200 hover:text-white hover:bg-[#1b2230] flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <Sliders className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="font-medium">슬라이드 마스터 편집</span>
                    </div>
                    <kbd className="text-[9px] font-mono text-stone-400 group-hover:text-stone-300 px-1 py-0.5 rounded bg-white/5 border border-white/10">M</kbd>
                  </button>
                )}

                {onGenerateTocSlide && (
                  <button
                    type="button"
                    onClick={() => { onGenerateTocSlide(); setShowMoreMenu(false); }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-stone-200 hover:text-white hover:bg-[#1b2230] flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <ListOrdered className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="font-medium">목차 슬라이드 생성 / 갱신</span>
                    </div>
                    <kbd className="text-[9px] font-mono text-stone-400 group-hover:text-stone-300 px-1 py-0.5 rounded bg-white/5 border border-white/10">T</kbd>
                  </button>
                )}

                {onToggleAutoSyncToc && (
                  <div className="px-2.5 py-2 rounded-lg bg-[#151c27] border border-[#253245] my-1 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ListOrdered className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <div>
                        <div className="font-medium text-stone-200 text-xs">자동 목차 갱신</div>
                        <div className="text-[10px] text-stone-400">제목 변경 시 목차 자동 동기화</div>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer ml-2">
                      <input 
                        type="checkbox" 
                        checked={autoSyncToc} 
                        onChange={(e) => onToggleAutoSyncToc(e.target.checked)} 
                        className="sr-only peer" 
                      />
                      <div className="w-7 h-4 bg-[#232c3d] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-stone-900 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-amber-400"></div>
                    </label>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => { onPrintVectorPdf(); setShowMoreMenu(false); }}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-stone-200 hover:text-white hover:bg-[#1b2230] flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <Printer className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <div>
                      <div className="font-medium">고선명 벡터 PDF 인쇄</div>
                      <div className="text-[10px] text-stone-400">무손실 0초 네이티브 렌더링</div>
                    </div>
                  </div>
                  <kbd className="text-[9px] font-mono text-stone-400 group-hover:text-stone-300 px-1 py-0.5 rounded bg-white/5 border border-white/10">Ctrl+P</kbd>
                </button>

                <button
                  type="button"
                  onClick={() => { onExportPdf(); setShowMoreMenu(false); }}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-stone-300 hover:text-white hover:bg-[#1b2230] flex items-center gap-2 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>PNG 래스터 PDF 파일 저장</span>
                </button>

                <button
                  type="button"
                  onClick={() => { onDownloadMarkdown(); setShowMoreMenu(false); }}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-stone-300 hover:text-white hover:bg-[#1b2230] flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>마크다운 원본 다운로드 (.md)</span>
                </button>

                <div className="h-px bg-[#202736] my-1" />

                <button
                  type="button"
                  onClick={() => { onResetMarkdown(DEFAULT_MARKDOWN); setShowMoreMenu(false); }}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-rose-300/80 hover:text-rose-200 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>에디토리얼 예제 대본으로 복원</span>
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

    </header>
  );
});
