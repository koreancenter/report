import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Square, 
  Clock, 
  RotateCcw, 
  Type, 
  ArrowDown, 
  Layers, 
  Tv, 
  Check, 
  Copy
} from 'lucide-react';
import { SlideData } from '../types';

interface PresenterPrompterModalProps {
  isOpen: boolean;
  onClose: () => void;
  slides: SlideData[];
  currentSlideIdx: number;
  onSelectSlide: (idx: number | ((prev: number) => number)) => void;
  markdown: string;
  onUpdateMarkdown: (newMd: string) => void;
  timerSeconds: number;
  isTimerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  formatTimer: (seconds: number) => string;
}

export const PresenterPrompterModal: React.FC<PresenterPrompterModalProps> = ({
  isOpen,
  onClose,
  slides,
  currentSlideIdx,
  onSelectSlide,
  markdown: _markdown,
  onUpdateMarkdown: _onUpdateMarkdown,
  timerSeconds,
  isTimerRunning,
  onToggleTimer,
  onResetTimer,
  formatTimer
}) => {
  const [fontSize, setFontSize] = useState<number>(20); // 16 to 32px
  const [autoScroll, setAutoScroll] = useState<boolean>(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(1);
  const [copiedNote, setCopiedNote] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeSlide = slides[currentSlideIdx];
  const nextSlide = slides[currentSlideIdx + 1];

  // 자동 스크롤 엔진
  useEffect(() => {
    let animId: number;
    if (autoScroll && scrollRef.current) {
      const step = () => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop += scrollSpeed * 0.7;
        }
        animId = requestAnimationFrame(step);
      };
      animId = requestAnimationFrame(step);
    }
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [autoScroll, scrollSpeed]);

  // 슬라이드 변경 시 스크롤 상단 복귀
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [currentSlideIdx]);

  // 키보드 방향키 바인딩
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        onSelectSlide(prev => Math.min(slides.length - 1, (typeof prev === 'number' ? prev : currentSlideIdx) + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        onSelectSlide(prev => Math.max(0, (typeof prev === 'number' ? prev : currentSlideIdx) - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        onToggleTimer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, slides.length, currentSlideIdx, onClose, onSelectSlide, onToggleTimer]);

  if (!isOpen) return null;

  const handleCopyNote = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 2000);
  };

  // 슬라이드 내용을 기반으로 로컬에서 정갈한 구조화 개요 대본 생성 (오프라인 0ms)
  const currentNoteText = React.useMemo(() => {
    if (!activeSlide) return '작성된 대본이 없습니다.';
    if (activeSlide.speakerNotes && activeSlide.speakerNotes.trim()) {
      return activeSlide.speakerNotes.trim();
    }
    const sections: string[] = [];
    sections.push(`[슬라이드 개요] ${activeSlide.title}${activeSlide.subtitle ? ' — ' + activeSlide.subtitle : ''}`);
    if (activeSlide.items && activeSlide.items.length > 0) {
      sections.push(`[핵심 요점]\n` + activeSlide.items.map((it, idx) => `  ${idx + 1}. ${it}`).join('\n'));
    }
    if (activeSlide.content && activeSlide.content.length > 0) {
      sections.push(`[상세 본문]\n` + activeSlide.content.map(c => `  • ${c}`).join('\n'));
    }
    return sections.join('\n\n') || '슬라이드 본문 내용이 없습니다.';
  }, [activeSlide]);

  return (
    <div className="fixed inset-0 z-50 bg-[#09090A]/96 backdrop-blur-2xl flex flex-col text-[#F2EFE9] select-none animate-in fade-in duration-200">

      {/* 1. Top Prompter Header Bar */}
      <div className="h-14 px-6 bg-[#111114] flex items-center justify-between shrink-0">

        {/* Left: Mode Title & Stopwatch */}
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2 text-[#F2EFE9] font-medium text-xs whitespace-nowrap shrink-0">
            <Tv className="w-3.5 h-3.5 text-[#DFD6C7]" />
            <span className="tracking-wide">발표자 프롬프터</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTimer}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isTimerRunning
                  ? 'bg-rose-950/60 text-rose-200 font-medium'
                  : 'bg-[#18181D] hover:bg-[#22222A] text-[#D6D2CA]'
              }`}
              title={isTimerRunning ? '타이머 일시정지 (Space)' : '타이머 시작 (Space)'}
            >
              <Clock className={`w-3.5 h-3.5 ${isTimerRunning ? 'text-rose-400' : 'text-[#DFD6C7]'}`} />
              <span className="text-sm font-medium">{formatTimer(timerSeconds)}</span>
              <span className="text-[10px] text-[#9E9A92] font-sans">({isTimerRunning ? '진행 중' : '정지'})</span>
            </button>

            {timerSeconds > 0 && (
              <button
                type="button"
                onClick={onResetTimer}
                className="p-1.5 rounded-lg hover:bg-[#1E1E24] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors cursor-pointer"
                title="타이머 초기화"
                aria-label="타이머 초기화"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Center: Slide Pagination */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectSlide(prev => Math.max(0, (typeof prev === 'number' ? prev : currentSlideIdx) - 1))}
            disabled={currentSlideIdx === 0}
            className="w-8 h-8 rounded-lg bg-[#18181D] hover:bg-[#22222A] disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
            title="이전 슬라이드 (←)"
            aria-label="이전 슬라이드"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-4 py-1.5 rounded-lg bg-[#16161B] font-mono tabular-nums text-sm">
            <span className="text-[#F2EFE9] font-medium">{currentSlideIdx + 1}</span>
            <span className="text-[#6A665F] mx-1.5">/</span>
            <span className="text-[#9E9A92]">{slides.length}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectSlide(prev => Math.min(slides.length - 1, (typeof prev === 'number' ? prev : currentSlideIdx) + 1))}
            disabled={currentSlideIdx === slides.length - 1}
            className="w-8 h-8 rounded-lg bg-[#18181D] hover:bg-[#22222A] disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
            title="다음 슬라이드 (→)"
            aria-label="다음 슬라이드"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Typography Scale, Auto-scroll & Close */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 bg-[#18181D] rounded-lg p-1 text-xs text-[#D6D2CA]">
            <button
              type="button"
              onClick={() => setFontSize(prev => Math.max(16, prev - 2))}
              className="px-2 py-0.5 rounded hover:bg-[#24242B] font-medium cursor-pointer"
              title="글자 작게"
            >
              A-
            </button>
            <span className="font-mono tabular-nums text-[11px] px-1.5 text-[#9E9A92]">{fontSize}px</span>
            <button
              type="button"
              onClick={() => setFontSize(prev => Math.min(32, prev + 2))}
              className="px-2 py-0.5 rounded hover:bg-[#24242B] font-medium cursor-pointer"
              title="글자 크게"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoScroll(prev => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              autoScroll
                ? 'bg-[#F2EFE9] text-[#09090A] font-medium'
                : 'bg-[#18181D] hover:bg-[#22222A] text-[#D6D2CA]'
            }`}
            title="핸즈프리 자동 스크롤"
          >
            <ArrowDown className={`w-3.5 h-3.5 ${autoScroll ? 'animate-bounce' : 'text-[#DFD6C7]'}`} />
            <span>자동 스크롤 {autoScroll ? '켜짐' : '꺼짐'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#18181D] hover:bg-[#22222A] text-[#9E9A92] hover:text-[#F2EFE9] transition-colors cursor-pointer"
            title="프롬프터 닫기 (ESC / P)"
            aria-label="프롬프터 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* 2. Dual Stage & Script Workspace */}
      <div className="flex-1 flex min-h-0 p-7 gap-7 overflow-hidden">

        {/* Left Panel: Current + Next Slide */}
        <div className="w-[400px] flex flex-col gap-6 shrink-0 overflow-y-auto custom-scrollbar pr-1">

          {/* Active Slide Card */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs text-[#DFD6C7] font-medium tracking-wide">
              <span>현재 송출 중</span>
              <span className="font-mono tabular-nums text-[#9E9A92]">
                {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
            </div>

            <div className="aspect-[16/9] w-full rounded-2xl bg-[#16161B] p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative overflow-hidden">
              <div>
                {activeSlide?.category && (
                  <span className="text-[11px] text-[#DFD6C7] tracking-wider block mb-2">
                    {activeSlide.category}
                  </span>
                )}
                <h3 className="text-base font-medium text-[#F2EFE9] line-clamp-2 leading-snug">
                  {activeSlide?.title || '제목 없음'}
                </h3>
                {activeSlide?.subtitle && (
                  <p className="text-xs text-[#9E9A92] mt-1.5 line-clamp-1">
                    {activeSlide.subtitle}
                  </p>
                )}
              </div>

              {activeSlide?.items && activeSlide.items.length > 0 && (
                <div className="space-y-1.5 mt-3">
                  {activeSlide.items.slice(0, 3).map((it, idx) => (
                    <div key={idx} className="text-[11px] text-[#D6D2CA] flex items-center gap-2 truncate">
                      <span className="text-[#DFD6C7] shrink-0">—</span>
                      <span className="truncate">{it}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Next Slide Card */}
          <div className="flex flex-col gap-2.5 opacity-80 hover:opacity-100 transition-opacity">
            <div className="flex items-center justify-between text-xs text-[#9E9A92] font-medium">
              <span>다음 슬라이드</span>
              <span className="font-mono tabular-nums text-[#6A665F]">
                #{String(Math.min(slides.length, currentSlideIdx + 2)).padStart(2, '0')}
              </span>
            </div>

            {nextSlide ? (
              <div
                onClick={() => onSelectSlide(currentSlideIdx + 1)}
                className="aspect-[16/9] w-full rounded-2xl bg-[#121215] hover:bg-[#16161B] p-6 flex flex-col justify-between cursor-pointer transition-colors"
              >
                <div>
                  {nextSlide.category && (
                    <span className="text-[11px] text-[#6A665F] tracking-wider block mb-1.5">
                      {nextSlide.category}
                    </span>
                  )}
                  <h4 className="text-sm font-medium text-[#D6D2CA] line-clamp-2 leading-snug">
                    {nextSlide.title}
                  </h4>
                  {nextSlide.subtitle && (
                    <p className="text-[11px] text-[#6A665F] mt-1.5 line-clamp-1">
                      {nextSlide.subtitle}
                    </p>
                  )}
                </div>
                <div className="text-[11px] text-[#9E9A92] flex items-center justify-between">
                  <span>클릭하여 바로 이동</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            ) : (
              <div className="aspect-[16/9] w-full rounded-2xl bg-[#121215] p-6 flex flex-col items-center justify-center text-[#6A665F] text-xs">
                <span>프레젠테이션의 마지막 슬라이드입니다.</span>
              </div>
            )}
          </div>

        </div>

        {/* Right Panel: Teleprompter Script Reader */}
        <div className="flex-1 flex flex-col min-h-0 bg-[#121215] rounded-2xl p-7 shadow-[0_24px_64px_rgba(0,0,0,0.6)] relative overflow-hidden">

          {/* Script Header */}
          <div className="flex items-center justify-between pb-4 shrink-0">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-medium text-[#F2EFE9]">발표자 강연 대본</span>
              <span aria-hidden="true" className="text-[#6A665F]">·</span>
              <span className="text-[#9E9A92]">
                {activeSlide?.speakerNotes ? '전용 대본 등록됨' : '슬라이드 요약 표시 중'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleCopyNote(currentNoteText)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1A20] hover:bg-[#22222A] text-[#D6D2CA] hover:text-[#F2EFE9] text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="대본 클립보드 복사"
            >
              {copiedNote ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#DFD6C7]" />}
              <span>{copiedNote ? '복사됨' : '대본 복사'}</span>
            </button>
          </div>

          {/* Scrollable Script Body */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto custom-scrollbar py-6 px-4 space-y-6 text-[#F2EFE9] leading-[1.85] tracking-[0.01em] font-sans"
            style={{ fontSize: `${fontSize}px` }}
          >
            {currentNoteText.split('\n\n').map((paragraph, pIdx) => (
              <p key={pIdx} className="leading-[1.85] font-normal whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>

          {/* Footer Shortcuts */}
          <div className="pt-4 flex items-center justify-between text-xs text-[#6A665F] shrink-0 font-sans">
            <div className="flex items-center gap-4">
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#1A1A20] text-[#DFD6C7] font-mono text-[10px] mr-1">← / →</kbd>
                슬라이드 전환
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#1A1A20] text-[#DFD6C7] font-mono text-[10px] mr-1">Space</kbd>
                타이머 토글
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#1A1A20] text-[#DFD6C7] font-mono text-[10px] mr-1">ESC</kbd>
                닫기
              </span>
            </div>
            <div className="text-[11px] text-[#DFD6C7] font-mono tabular-nums">
              진행률 {Math.round(((currentSlideIdx + 1) / Math.max(1, slides.length)) * 100)}%
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
