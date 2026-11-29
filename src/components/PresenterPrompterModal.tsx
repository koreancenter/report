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

  if (!isOpen) return null;

  const handleCopyNote = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[var(--studio-bg)] flex flex-col text-[var(--studio-ink)] select-none animate-in fade-in duration-150">

      {/* 1. Anchored Prompter Header Bar */}
      <div className="h-14 px-4 sm:px-6 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] flex items-center justify-between gap-3 shrink-0">

        {/* Left: Mode Title & Stopwatch */}
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2 text-[var(--studio-ink)] whitespace-nowrap shrink-0">
            <Tv className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.75} />
            <span className="font-sans text-[16px] font-bold tracking-[-0.02em]">발표자 프롬프터</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTimer}
              className={`flex items-center gap-2 px-3 py-1 rounded-[2px] border text-[13px] font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isTimerRunning
                  ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                  : 'bg-transparent border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] font-medium'
              }`}
              title={isTimerRunning ? '타이머 일시정지 (Space)' : '타이머 시작 (Space)'}
            >
              <Clock className={`w-4 h-4 ${isTimerRunning ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink-muted)]'}`} strokeWidth={1.6} />
              <span className="text-[15px] font-semibold">{formatTimer(timerSeconds)}</span>
              <span className="hidden sm:inline text-[13px] font-medium text-[var(--studio-ink-secondary)] font-sans">({isTimerRunning ? '진행 중' : '정지'})</span>
            </button>

            {timerSeconds > 0 && (
              <button
                type="button"
                onClick={onResetTimer}
                className="p-1.5 rounded-[2px] border border-transparent hover:border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                title="타이머 초기화"
                aria-label="타이머 초기화"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.6} />
              </button>
            )}
          </div>
        </div>

        {/* Center: Slide Pagination */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectSlide(prev => Math.max(0, (typeof prev === 'number' ? prev : currentSlideIdx) - 1))}
            disabled={currentSlideIdx === 0}
            className="w-8 h-8 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
            title="이전 슬라이드 (←)"
            aria-label="이전 슬라이드"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
          </button>

          <div className="px-3.5 py-1 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] font-mono tabular-nums text-[14px]">
            <span className="text-[var(--studio-ink)] font-semibold">{currentSlideIdx + 1}</span>
            <span className="text-[var(--studio-ink-muted)] mx-1.5">/</span>
            <span className="font-medium text-[var(--studio-ink-secondary)]">{slides.length}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectSlide(prev => Math.min(slides.length - 1, (typeof prev === 'number' ? prev : currentSlideIdx) + 1))}
            disabled={currentSlideIdx === slides.length - 1}
            className="w-8 h-8 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
            title="다음 슬라이드 (→)"
            aria-label="다음 슬라이드"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Right: Typography Scale, Auto-scroll & Close */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] rounded-[2px] p-0.5 text-[13px] text-[var(--studio-ink-secondary)]">
            <button
              type="button"
              onClick={() => setFontSize(prev => Math.max(16, prev - 2))}
              className="px-2.5 py-1 rounded-[2px] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] font-semibold cursor-pointer transition-colors"
              title="글자 작게"
            >
              A-
            </button>
            <span className="font-mono tabular-nums text-[13px] font-medium px-1.5 text-[var(--studio-ink-secondary)]">{fontSize}px</span>
            <button
              type="button"
              onClick={() => setFontSize(prev => Math.min(32, prev + 2))}
              className="px-2.5 py-1 rounded-[2px] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-ink)] font-semibold cursor-pointer transition-colors"
              title="글자 크게"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoScroll(prev => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              autoScroll
                ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)]'
            }`}
            title="핸즈프리 자동 스크롤"
          >
            <ArrowDown className={`w-4 h-4 ${autoScroll ? 'text-[var(--studio-accent-ink)]' : 'text-[var(--studio-ink-muted)]'}`} strokeWidth={1.6} />
            <span>자동 스크롤 {autoScroll ? '켜짐' : '꺼짐'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
            title="프롬프터 닫기 (ESC / P)"
            aria-label="프롬프터 닫기"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

      </div>

      {/* 2. Dual Stage & Script Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 p-4 sm:p-6 gap-5 sm:gap-6 overflow-hidden">

        {/* Left Panel: Current + Next Slide */}
        <div className="w-full lg:w-[380px] flex flex-row lg:flex-col gap-4 lg:gap-6 shrink-0 overflow-x-auto lg:overflow-y-auto custom-scrollbar pr-1">

          {/* Active Slide Card */}
          <div className="flex flex-col gap-2 min-w-[260px] lg:min-w-0 flex-1 lg:flex-initial">
            <div className="flex items-center justify-between text-[13px] text-[var(--studio-accent)] font-semibold tracking-wide">
              <span>현재 송출 중</span>
              <span className="font-mono tabular-nums text-[var(--studio-ink-secondary)]">
                {String(currentSlideIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
            </div>

            <div className="aspect-[16/9] w-full rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
              <div>
                {activeSlide?.category && (
                  <span className="text-[13px] text-[var(--studio-accent)] tracking-wider block mb-2 font-semibold">
                    {activeSlide.category}
                  </span>
                )}
                <h3 className="font-sans text-[17px] sm:text-[18px] font-bold text-[var(--studio-ink)] line-clamp-2 leading-snug tracking-[-0.02em]">
                  {activeSlide?.title || '제목 없음'}
                </h3>
                {activeSlide?.subtitle && (
                  <p className="text-[13.5px] font-medium text-[var(--studio-ink-secondary)] mt-1.5 line-clamp-1">
                    {activeSlide.subtitle}
                  </p>
                )}
              </div>

              {activeSlide?.items && activeSlide.items.length > 0 && (
                <div className="space-y-1.5 mt-3">
                  {activeSlide.items.slice(0, 3).map((it, idx) => (
                    <div key={idx} className="text-[13px] font-medium text-[var(--studio-ink-secondary)] flex items-center gap-2 truncate">
                      <span className="text-[var(--studio-accent)] shrink-0">—</span>
                      <span className="truncate">{it}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Next Slide Card */}
          <div className="flex flex-col gap-2 min-w-[260px] lg:min-w-0 flex-1 lg:flex-initial">
            <div className="flex items-center justify-between text-[13px] text-[var(--studio-ink-secondary)] font-semibold">
              <span>다음 슬라이드</span>
              <span className="font-mono tabular-nums text-[var(--studio-ink-muted)]">
                #{String(Math.min(slides.length, currentSlideIdx + 2)).padStart(2, '0')}
              </span>
            </div>

            {nextSlide ? (
              <div
                onClick={() => onSelectSlide(currentSlideIdx + 1)}
                className="aspect-[16/9] w-full rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] hover:border-[var(--studio-accent)] p-5 sm:p-6 flex flex-col justify-between cursor-pointer transition-colors"
              >
                <div>
                  {nextSlide.category && (
                    <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] tracking-wider block mb-1.5">
                      {nextSlide.category}
                    </span>
                  )}
                  <h4 className="font-sans text-[15px] sm:text-[16px] font-bold text-[var(--studio-ink)] line-clamp-2 leading-snug tracking-[-0.015em]">
                    {nextSlide.title}
                  </h4>
                  {nextSlide.subtitle && (
                    <p className="text-[13px] font-medium text-[var(--studio-ink-secondary)] mt-1.5 line-clamp-1">
                      {nextSlide.subtitle}
                    </p>
                  )}
                </div>
                <div className="text-[13px] font-medium text-[var(--studio-ink-secondary)] flex items-center justify-between">
                  <span>클릭하여 바로 이동</span>
                  <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
                </div>
              </div>
            ) : (
              <div className="aspect-[16/9] w-full rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] p-5 sm:p-6 flex flex-col items-center justify-center text-[var(--studio-ink-muted)] text-[14px] font-medium">
                <span>프레젠테이션의 마지막 슬라이드입니다.</span>
              </div>
            )}
          </div>

        </div>

        {/* Right Panel: Teleprompter Script Reader */}
        <div className="flex-1 flex flex-col min-h-0 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] p-5 sm:p-7 relative overflow-hidden">

          {/* Script Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[var(--studio-border)] shrink-0">
            <div className="flex items-center gap-2.5 text-[14px]">
              <span className="font-sans text-[16px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">발표자 강연 대본</span>
              <span aria-hidden="true" className="text-[var(--studio-ink-muted)]">·</span>
              <span className="font-medium text-[var(--studio-ink-secondary)]">
                {activeSlide?.speakerNotes ? '전용 대본 등록됨' : '슬라이드 요약 표시 중'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleCopyNote(currentNoteText)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="대본 클립보드 복사"
            >
              {copiedNote ? <Check className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.6} /> : <Copy className="w-4 h-4 text-[var(--studio-ink-muted)]" strokeWidth={1.6} />}
              <span>{copiedNote ? '복사됨' : '대본 복사'}</span>
            </button>
          </div>

          {/* Scrollable Script Body (Optimal 68ch Editorial Measure) */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto custom-scrollbar py-6 sm:py-8 px-2 sm:px-6 text-[var(--studio-ink)] leading-[1.85] tracking-[0.01em] font-sans"
            style={{ fontSize: `${fontSize}px` }}
          >
            <div className="max-w-[68ch] mx-auto w-full space-y-6">
              {currentNoteText.split('\n\n').map((paragraph, pIdx) => (
                <p key={pIdx} className="leading-[1.85] font-normal whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          {/* Footer Shortcuts */}
          <div className="pt-4 border-t border-[var(--studio-border)] flex flex-wrap items-center justify-between gap-2 text-[13px] font-medium text-[var(--studio-ink-muted)] shrink-0 font-sans">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <span>
                <kbd className="px-2 py-0.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[var(--studio-accent)] font-mono text-[13px] mr-1">← / →</kbd>
                슬라이드 전환
              </span>
              <span>
                <kbd className="px-2 py-0.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[var(--studio-accent)] font-mono text-[13px] mr-1">Space</kbd>
                타이머 토글
              </span>
              <span>
                <kbd className="px-2 py-0.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[var(--studio-accent)] font-mono text-[13px] mr-1">ESC</kbd>
                닫기
              </span>
            </div>
            <div className="text-[13px] text-[var(--studio-accent)] font-mono tabular-nums font-semibold">
              진행률 {Math.round(((currentSlideIdx + 1) / Math.max(1, slides.length)) * 100)}%
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
