import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Square, 
  Clock, 
  RotateCcw, 
  Sparkles, 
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
  markdown,
  onUpdateMarkdown,
  timerSeconds,
  isTimerRunning,
  onToggleTimer,
  onResetTimer,
  formatTimer
}) => {
  const [fontSize, setFontSize] = useState<number>(20); // 16 to 32px
  const [autoScroll, setAutoScroll] = useState<boolean>(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(1);
  const [loadingAiNote, setLoadingAiNote] = useState<boolean>(false);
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

  // AI 슬라이드 강연 대본 실시간 생성
  const handleGenerateAiSpeakerNotes = async () => {
    if (!activeSlide) return;
    setLoadingAiNote(true);

    try {
      const slideContent = `제목: ${activeSlide.title}\n부제목: ${activeSlide.subtitle || ''}\n항목: ${activeSlide.items.join(', ')}\n본문: ${activeSlide.content.join(' ')}`;
      const prompt = `당신은 청중의 마음을 움직이는 명강사이자 설교자입니다.
아래 슬라이드를 발표할 때 발표자가 자연스럽고 설득력 있게 구두로 말할 수 있는 '발표 대본(Speaker Notes)'을 작성하십시오.
호흡 조절 팁, 강조할 핵심 어조, 청중과의 공감 멘트를 포함하여 약 30~50초 분량으로 정갈하게 작성하십시오.`;

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, context: slideContent })
      });

      const data = await res.json();
      const generatedNote = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (generatedNote) {
        // 현재 슬라이드의 마크다운 블록에 <!-- note: ... --> 주석 주입
        const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/);
        if (blocks[currentSlideIdx] !== undefined) {
          let blk = blocks[currentSlideIdx].trim();
          // 기존 note 주석이 있으면 교체, 없으면 맨 앞에 추가
          if (blk.includes('<!-- note:') || blk.includes('<!-- notes:')) {
            blk = blk.replace(/<!--\s*notes?\s*:[\s\S]*?-->/, `<!-- note: ${generatedNote} -->`);
          } else {
            blk = `<!-- note: ${generatedNote} -->\n\n` + blk;
          }
          blocks[currentSlideIdx] = blk;
          onUpdateMarkdown(blocks.join('\n\n---\n\n'));
        }
      }
    } catch (err) {
      console.error('Failed to generate AI speaker note:', err);
    } finally {
      setLoadingAiNote(false);
    }
  };

  const handleCopyNote = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 2000);
  };

  // 대본 텍스트 (명시적 speakerNotes 또는 슬라이드 본문 요약)
  const currentNoteText = activeSlide?.speakerNotes || 
    (activeSlide ? `${activeSlide.title}${activeSlide.subtitle ? ' - ' + activeSlide.subtitle : ''}\n\n${activeSlide.items.map(item => `• ${item}`).join('\n')}\n\n${activeSlide.content.join('\n')}` : '작성된 대본이 없습니다.');

  return (
    <div className="fixed inset-0 z-50 bg-[#0c0d0f]/95 backdrop-blur-2xl flex flex-col text-stone-100 select-none animate-in fade-in duration-200">
      
      {/* 1. 상단 프롬프터 헤더 바 */}
      <div className="h-14 px-6 bg-[#121316] border-b border-white/[0.07] flex items-center justify-between shrink-0">
        
        {/* 좌측: 모드 명칭 & 타이머 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-stone-200 font-medium text-xs">
            <Tv className="w-3.5 h-3.5 text-[#c8a97e]" />
            <span className="tracking-wide">발표자 프롬프터 모드</span>
          </div>

          <div className="h-4 w-px bg-white/[0.08]" />

          {/* 대형 발표자 스톱워치 */}
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleTimer}
              className={`flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-mono transition-colors ${
                isTimerRunning 
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-medium' 
                  : 'bg-white/[0.05] hover:bg-white/[0.08] text-stone-300 border border-white/[0.08]'
              }`}
              title={isTimerRunning ? "타이머 일시정지 (Space)" : "타이머 시작 (Space)"}
            >
              <Clock className={`w-3.5 h-3.5 ${isTimerRunning ? 'text-rose-400 animate-pulse' : 'text-[#c8a97e]'}`} />
              <span className="text-sm font-semibold">{formatTimer(timerSeconds)}</span>
              <span className="text-[10px] text-stone-400 font-sans">({isTimerRunning ? '진행 중' : '정지'})</span>
            </button>

            {timerSeconds > 0 && (
              <button
                onClick={onResetTimer}
                className="p-1 rounded-md hover:bg-white/10 text-stone-400 hover:text-stone-200 transition-colors"
                title="타이머 초기화"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* 중앙: 슬라이드 페이징 인디케이터 */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onSelectSlide(prev => Math.max(0, (typeof prev === 'number' ? prev : currentSlideIdx) - 1))}
            disabled={currentSlideIdx === 0}
            className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] disabled:opacity-30 border border-white/[0.08] flex items-center justify-center transition-colors"
            title="이전 슬라이드 (◀)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-4 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] font-mono text-sm">
            <span className="text-[#c8a97e] font-semibold">{currentSlideIdx + 1}</span>
            <span className="text-stone-500 mx-1">/</span>
            <span className="text-stone-400">{slides.length}</span>
          </div>

          <button
            onClick={() => onSelectSlide(prev => Math.min(slides.length - 1, (typeof prev === 'number' ? prev : currentSlideIdx) + 1))}
            disabled={currentSlideIdx === slides.length - 1}
            className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] disabled:opacity-30 border border-white/[0.08] flex items-center justify-center transition-colors"
            title="다음 슬라이드 (▶)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 우측: 폰트 조절 & 닫기 */}
        <div className="flex items-center gap-3">
          {/* 폰트 크기 조절 */}
          <div className="flex items-center gap-1 bg-white/[0.05] border border-white/[0.08] rounded-lg p-1 text-xs text-stone-300">
            <button
              onClick={() => setFontSize(prev => Math.max(16, prev - 2))}
              className="px-2 py-0.5 rounded hover:bg-white/10 font-medium"
              title="글자 작게"
            >
              A-
            </button>
            <span className="font-mono text-[11px] px-1 text-stone-400">{fontSize}px</span>
            <button
              onClick={() => setFontSize(prev => Math.min(32, prev + 2))}
              className="px-2 py-0.5 rounded hover:bg-white/10 font-medium"
              title="글자 크게"
            >
              A+
            </button>
          </div>

          {/* 자동 스크롤 토글 */}
          <button
            onClick={() => setAutoScroll(prev => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs transition-colors ${
              autoScroll 
                ? 'bg-[#c8a97e]/20 text-[#f5ede0] border-[#c8a97e]/40 font-semibold' 
                : 'bg-white/[0.05] hover:bg-white/[0.08] text-stone-300 border-white/[0.08]'
            }`}
            title="핸즈프리 자동 스크롤"
          >
            <ArrowDown className={`w-3.5 h-3.5 ${autoScroll ? 'animate-bounce text-[#c8a97e]' : ''}`} />
            <span>자동 스크롤 {autoScroll ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-stone-400 hover:text-white border border-white/[0.08] transition-colors"
            title="프롬프터 닫기 (ESC / P)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      </div>

      {/* 2. 본문 듀얼 화면 (좌: 현재 + 다음 슬라이드 미리보기 / 우: 대형 프롬프터 대본) */}
      <div className="flex-1 flex min-h-0 p-6 gap-6 overflow-hidden">
        
        {/* 좌측 패널: 슬라이드 듀얼 모니터링 (현재 슬라이드 + 다음 슬라이드) */}
        <div className="w-[420px] flex flex-col gap-4 shrink-0 overflow-y-auto custom-scrollbar pr-1">
          
          {/* 현재 슬라이드 카드 */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-stone-300 font-medium tracking-wider">
              <span>현재 송출 중 (#{currentSlideIdx + 1})</span>
              <span className="text-[10px] text-[#c8a97e] font-mono tracking-widest uppercase">
                LIVE STAGE
              </span>
            </div>
            
            <div className="aspect-[16/9] w-full rounded-2xl bg-[#16171b] border border-[#c8a97e]/60 p-5 flex flex-col justify-between shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#c8a97e]" />
              <div>
                {activeSlide?.category && (
                  <span className="text-[10px] text-stone-400 font-mono tracking-widest uppercase block mb-1.5">
                    {activeSlide.category}
                  </span>
                )}
                <h3 className="text-base font-semibold text-white line-clamp-2 leading-snug">
                  {activeSlide?.title || '제목 없음'}
                </h3>
                {activeSlide?.subtitle && (
                  <p className="text-xs text-stone-400 mt-1 line-clamp-1">
                    {activeSlide.subtitle}
                  </p>
                )}
              </div>

              {activeSlide?.items && activeSlide.items.length > 0 && (
                <div className="space-y-1 mt-2">
                  {activeSlide.items.slice(0, 3).map((it, idx) => (
                    <div key={idx} className="text-[11px] text-stone-300 flex items-center gap-1.5 truncate">
                      <span className="w-1 h-1 rounded-full bg-[#c8a97e] shrink-0" />
                      <span className="truncate">{it}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 다음 슬라이드 카드 (발표자가 다음 말을 미리 준비하도록 지원) */}
          <div className="flex flex-col gap-2 opacity-80 hover:opacity-100 transition-opacity">
            <div className="flex items-center justify-between text-xs text-stone-400 font-medium">
              <span>다음 슬라이드 (#{currentSlideIdx + 2})</span>
              <span className="text-[10px] text-stone-500 font-mono tracking-widest uppercase">NEXT STAGE</span>
            </div>

            {nextSlide ? (
              <div 
                onClick={() => onSelectSlide(currentSlideIdx + 1)}
                className="aspect-[16/9] w-full rounded-2xl bg-[#141518] border border-white/[0.08] p-5 flex flex-col justify-between cursor-pointer hover:border-white/[0.2] transition-all"
              >
                <div>
                  {nextSlide.category && (
                    <span className="text-[10px] text-stone-500 font-mono tracking-widest uppercase block mb-1.5">
                      {nextSlide.category}
                    </span>
                  )}
                  <h4 className="text-sm font-semibold text-stone-300 line-clamp-2">
                    {nextSlide.title}
                  </h4>
                  {nextSlide.subtitle && (
                    <p className="text-[11px] text-stone-500 mt-1 line-clamp-1">
                      {nextSlide.subtitle}
                    </p>
                  )}
                </div>
                <div className="text-[10px] text-stone-500 flex items-center justify-between">
                  <span>클릭하여 바로 넘어가기</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            ) : (
              <div className="aspect-[16/9] w-full rounded-2xl bg-[#141518] border border-dashed border-white/[0.08] p-5 flex flex-col items-center justify-center text-stone-500 text-xs">
                <span>프레젠테이션의 마지막 슬라이드입니다.</span>
              </div>
            )}
          </div>

        </div>

        {/* 우측 패널: 대형 텔레프롬프터 대본 리더기 */}
        <div className="flex-1 flex flex-col min-h-0 bg-[#141518] border border-white/[0.08] rounded-2xl p-6 shadow-2xl relative overflow-hidden">
          
          {/* 대본 도구 모음 헤더 */}
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.08] shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-300">발표자 강연 대본 (Speaker Script)</span>
              {activeSlide?.speakerNotes ? (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-stone-300 border border-white/[0.08] font-mono">
                  전용 대본 등록됨
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] text-stone-400 border border-white/[0.06] font-mono">
                  슬라이드 요약 표시 중
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopyNote(currentNoteText)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] text-stone-300 hover:text-white text-xs border border-white/[0.08] transition-colors"
                title="대본 클립보드 복사"
              >
                {copiedNote ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-stone-400" />}
                <span>{copiedNote ? '복사됨' : '대본 복사'}</span>
              </button>

              <button
                onClick={handleGenerateAiSpeakerNotes}
                disabled={loadingAiNote}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ece5d8] hover:bg-[#f5efe6] text-[#121316] font-semibold text-xs shadow-sm transition-all disabled:opacity-50"
                title="슬라이드 내용을 분석하여 자연스러운 30~50초 강연 구어체 대본을 생성합니다."
              >
                <Sparkles className={`w-3.5 h-3.5 ${loadingAiNote ? 'animate-spin' : ''}`} />
                <span>{loadingAiNote ? 'AI 대본 작성 중...' : 'AI 대본 생성'}</span>
              </button>
            </div>
          </div>

          {/* 대형 스크롤 가능한 대본 본문 */}
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto custom-scrollbar py-6 px-4 space-y-6 text-stone-200 leading-relaxed font-sans"
            style={{ fontSize: `${fontSize}px` }}
          >
            {currentNoteText.split('\n\n').map((paragraph, pIdx) => (
              <p key={pIdx} className="leading-relaxed tracking-normal font-normal">
                {paragraph}
              </p>
            ))}
          </div>

          {/* 하단 진행 안내 바 */}
          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-stone-400 shrink-0 font-sans">
            <div className="flex items-center gap-4">
              <span>단축키: <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-stone-300 font-mono text-[10px]">← / →</kbd> 슬라이드 전환</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-stone-300 font-mono text-[10px]">Space</kbd> 타이머 토글</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] text-stone-300 font-mono text-[10px]">ESC</kbd> 닫기</span>
            </div>
            <div className="text-[11px] text-[#c8a97e] font-mono">
              진행률 {Math.round(((currentSlideIdx + 1) / slides.length) * 100)}%
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
