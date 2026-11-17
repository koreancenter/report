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
  Scan,
  ShieldCheck,
  Lock,
  KeyRound,
  Sparkles,
  Image as ImageIcon,
  Check,
  Loader2,
  Maximize2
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
  isDimmed?: boolean;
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
  isDimmed = false,
  activeSlide: _activeSlide,
  onApplyLayout: _onApplyLayout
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
    <header
      className={`h-13 px-5 sm:px-7 bg-transparent flex items-center justify-between shrink-0 z-40 select-none font-sans text-[#F2EFE9] transition-all duration-300 ${
        isMenuOpen
          ? 'opacity-100'
          : isDimmed
          ? 'opacity-25 hover:opacity-100 focus-within:opacity-100'
          : 'opacity-70 hover:opacity-100 focus-within:opacity-100'
      }`}
    >
      
      {/* ================= Floating Left Brand & Sidebar Pill ================= */}
      <div className="flex items-center gap-3 px-2.5 py-1 rounded-2xl bg-[#111114]/65 hover:bg-[#141418]/90 backdrop-blur-xl ring-1 ring-white/[0.05] transition-all duration-300">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-xl text-[#8C877E] hover:text-[#F2EFE9] hover:bg-white/[0.05] transition-all duration-200 cursor-pointer"
          title={isSidebarOpen ? "사이드바 접기 (Ctrl+\\ / Ctrl+B)" : "사이드바 열기 (Ctrl+\\ / Ctrl+B)"}
          aria-label="사이드바 토글"
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.4} />
          ) : (
            <PanelLeft className="w-4 h-4" strokeWidth={1.4} />
          )}
        </button>

        <span className="font-serif text-[13.5px] tracking-[0.22em] uppercase text-[#E6E2DA] whitespace-nowrap shrink-0">
          MISSION REPORT
        </span>

        <button
          onClick={onManualSave}
          title={
            saveStatus === 'saving'
              ? "변경사항 입력 중... (3초간 멈추면 자동 저장됩니다)"
              : "모든 변경사항이 안전하게 자동 저장되었습니다 (클릭 시 즉시 저장 / Ctrl+S)"
          }
          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] tracking-wide transition-all duration-200 cursor-pointer select-none ${
            saveStatus === 'saving'
              ? 'text-[#DFD6C7]'
              : isPulsing
              ? 'text-[#F2EFE9]'
              : 'text-[#55524B] hover:text-[#9E9A92]'
          }`}
        >
          {saveStatus === 'saving' && <Loader2 className="w-3 h-3 animate-spin text-[#DFD6C7]" strokeWidth={1.4} />}
          {isPulsing && saveStatus !== 'saving' && <Check className="w-3 h-3 text-[#DFD6C7]" strokeWidth={1.4} />}
          <span>
            {saveStatus === 'saving' ? '저장 중' : isPulsing ? '저장 완료' : '저장됨'}
          </span>
        </button>
      </div>

      {/* ================= Floating Right Action Capsule ================= */}
      <div className="flex items-center gap-1 px-2 py-1 rounded-2xl bg-[#111114]/65 hover:bg-[#141418]/90 backdrop-blur-xl ring-1 ring-white/[0.05] transition-all duration-300">
        {onToggleFocusReadMode && (
          <button
            type="button"
            onClick={onToggleFocusReadMode}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] tracking-[0.02em] transition-all duration-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              isFocusReadMode
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#8C877E] hover:text-[#F2EFE9] hover:bg-white/[0.05]'
            }`}
            title="집중 모드 전환 (R)"
            aria-label="집중 모드 전환"
          >
            <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.4} />
            <span className="hidden sm:inline">집중 모드</span>
          </button>
        )}

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setIsMenuOpen(prev => !prev)}
            className={`p-1.5 rounded-xl transition-all duration-200 cursor-pointer ${
              isMenuOpen
                ? 'bg-white/[0.1] text-[#F2EFE9]'
                : 'text-[#8C877E] hover:text-[#F2EFE9] hover:bg-white/[0.05]'
            }`}
            title="메인 메뉴"
            aria-label="메인 메뉴 열기"
          >
            <Menu className="w-4 h-4" strokeWidth={1.4} />
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 top-full mt-3 w-64 bg-[#141418]/98 backdrop-blur-2xl rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-3 z-50 animate-in fade-in slide-in-from-top-1 duration-150 text-xs space-y-4">
              
              {/* Category 1 */}
              <div className="space-y-0.5">
                <div className="px-3 py-1 text-[11px] tracking-wider text-[#6A665F]">
                  슬라이드 편집 및 파일
                </div>

                <button
                  onClick={() => {
                    onNewProject?.();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <FilePlus className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
                  <span>새 프로젝트</span>
                </button>

                <button
                  onClick={() => {
                    onAddSlide();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                  <span>새 슬라이드 추가</span>
                </button>

                {onOpenImageGallery && (
                  <button
                    onClick={() => {
                      onOpenImageGallery();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
                    <span>성경 · 선교 이미지 갤러리</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    onOpenFileImport();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                  <span>프로젝트 열기 / 가져오기</span>
                </button>

                <button
                  onClick={() => {
                    onDownloadMarkdown();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                  <span>마크다운 대본 다운로드</span>
                </button>

                {onManualSave && (
                  <button
                    onClick={() => {
                      onManualSave();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Save className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                      <span>대본 즉시 저장</span>
                    </div>
                    <span className="text-[10px] text-[#6A665F] font-mono">Ctrl+S</span>
                  </button>
                )}
              </div>

              {/* Category 2 */}
              <div className="space-y-0.5">
                <div className="px-3 py-1 text-[11px] tracking-wider text-[#6A665F]">
                  발표 도구
                </div>

                {onToggleFocusReadMode && (
                  <button
                    onClick={() => {
                      onToggleFocusReadMode();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Maximize2 className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
                      <span>집중 모드</span>
                    </div>
                    <span className="text-[10px] text-[#6A665F] font-mono">R</span>
                  </button>
                )}

                {onOpenPrompter && (
                  <button
                    onClick={() => {
                      onOpenPrompter();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Tv className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
                      <span>발표자 프롬프터 모드</span>
                    </div>
                    <span className="text-[10px] text-[#6A665F] font-mono">P</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    onPrintVectorPdf();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Printer className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                    <span>고선명 벡터 PDF 인쇄</span>
                  </div>
                  <span className="text-[10px] text-[#6A665F] font-mono">Ctrl+P</span>
                </button>

                <button
                  onClick={() => {
                    onExportPdf();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                  <span>래스터 PDF 일괄 추출</span>
                </button>
              </div>

              {/* Category 3 */}
              <div className="space-y-0.5">
                <div className="px-3 py-1 text-[11px] tracking-wider text-[#6A665F]">
                  환경설정 및 안내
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
                  className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Keyboard className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                    <span>단축키 가이드</span>
                  </div>
                  <span className="text-[10px] text-[#6A665F] font-mono">?</span>
                </button>

                {onToggleEdgeToEdge && (
                  <button
                    onClick={() => {
                      onToggleEdgeToEdge();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <Scan className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                    <span>전체화면 엣지 투 엣지 모드</span>
                  </button>
                )}

                {isPinSet && onLockSession && (
                  <button
                    onClick={() => {
                      onLockSession();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#DFD6C7] hover:text-[#F2EFE9] bg-white/[0.04] hover:bg-white/[0.08] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
                    <span className="font-medium">스튜디오 지금 잠금</span>
                  </button>
                )}

                {onOpenVaultSetup && (
                  <button
                    onClick={() => {
                      onOpenVaultSetup();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    {isPinSet ? (
                      <KeyRound className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                    )}
                    <span>{isPinSet ? '로컬 PIN 보안 관리' : '공용 PC PIN 잠금 설정'}</span>
                  </button>
                )}

                {onOpenLegalNotice && (
                  <button
                    onClick={() => {
                      onOpenLegalNotice();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#9E9A92] shrink-0" strokeWidth={1.4} />
                    <span>법적 고지 및 라이선스 전문</span>
                  </button>
                )}

                {onOpenOnboarding && (
                  <button
                    onClick={() => {
                      onOpenOnboarding();
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-[#F2EFE9]/90 hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
                    <span>스튜디오 소개 및 법적 고지</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    onResetMarkdown(DEFAULT_MARKDOWN);
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.4} />
                  <span>선교 보고 기본 템플릿 복원</span>
                </button>
              </div>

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
            className="w-full max-w-md bg-[#121215] rounded-2xl p-7 shadow-[0_32px_90px_rgba(0,0,0,0.85)] relative select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-5">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-4 h-4 text-[#DFD6C7]" strokeWidth={1.4} />
                <h3 className="font-serif text-lg text-[#F2EFE9]">키보드 단축키 가이드</h3>
              </div>
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="p-1.5 rounded-lg text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.4} />
              </button>
            </div>

            <div className="space-y-1 text-xs">
              {[
                ['이전 / 다음 슬라이드', '← / →, PgUp / PgDn, K / J'],
                ['슬라이드쇼 재생 / 정지', 'Space'],
                ['전체화면 프레젠테이션', 'F, Ctrl + Enter'],
                ['발표자 프롬프터 모드', 'P'],
                ['슬라이드 배포 및 내보내기 모달', 'E'],
                ['사이드바 접기 / 열기', 'Ctrl + B'],
                ['대본 즉시 저장', 'Ctrl + S'],
                ['고선명 벡터 PDF 인쇄', 'Ctrl + P'],
              ].map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-white/[0.03] transition-colors">
                  <span className="text-[#F2EFE9]/85">{label}</span>
                  <span className="font-mono text-[11px] text-[#DFD6C7] bg-[#19191D] px-2.5 py-1 rounded-md">
                    {keys}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-5 text-right">
              <button
                onClick={() => setIsShortcutsOpen(false)}
                className="px-4 py-2 bg-[#1D1D22] hover:bg-[#26262C] text-[#F2EFE9] text-xs rounded-lg transition-colors cursor-pointer"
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
