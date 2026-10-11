import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  WifiOff, 
  Type, 
  Globe, 
  ShieldCheck, 
  Lock, 
  ArrowRight, 
  FileText,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export interface WelcomeOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenVaultSetup: () => void;
  onOpenLegalNotice?: () => void;
}

export const WelcomeOnboardingModal: React.FC<WelcomeOnboardingModalProps> = ({
  isOpen,
  onClose,
  onOpenVaultSetup,
  onOpenLegalNotice
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleStart = () => {
    try {
      localStorage.setItem('atelier_has_seen_onboarding', 'true');
    } catch (_) {}
    onClose();
  };

  const handleConfigurePin = () => {
    try {
      localStorage.setItem('atelier_has_seen_onboarding', 'true');
    } catch (_) {}
    onClose();
    onOpenVaultSetup();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 select-none font-sans overflow-y-auto"
          onClick={handleStart}
        >
          {/* Subtle Hanji Gold Ambient Glow */}
          <div className="absolute inset-0 bg-radial from-[#c8a97e]/[0.05] via-transparent to-transparent pointer-events-none" />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 16 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl bg-[#131418] border border-neutral-800 rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col text-[#f3efe6] relative my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Accent Strip */}
            <div className="h-1 w-full bg-gradient-to-r from-[#9e3d3d] via-[#c8a97e] to-[#3b5b75]" />

            {/* Modal Header */}
            <div className="px-6 pt-6 pb-4 flex items-start justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#c8a97e]/10 border border-[#c8a97e]/25 text-[#c8a97e] text-[11px] font-mono tracking-wider uppercase mb-2.5">
                  <Sparkles className="w-3 h-3" />
                  <span>선교 사역 보고 & 설교 슬라이드 스튜디오</span>
                </div>
                <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-white flex items-center gap-2">
                  <span>SlideOS</span>
                  <span className="text-xs font-mono font-normal text-stone-400 bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.08]">
                    v2.5 오프라인 코어
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-stone-400 mt-1 leading-relaxed">
                  인터넷 접속이 제한된 선교지와 강단에서도 0ms 지연으로 작동하는 텍스트 중심 럭셔리 프레젠테이션 스튜디오에 오신 것을 환영합니다.
                </p>
              </div>

              <button
                onClick={handleStart}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0 ml-3"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3 Key Features & Quick Guide */}
            <div className="px-6 py-2 space-y-3">
              {/* Feature 1 */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.02] border border-neutral-800/80 hover:border-neutral-700/80 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-[#c8a97e]/10 border border-[#c8a97e]/20 flex items-center justify-center text-[#c8a97e] shrink-0 mt-0.5">
                  <WifiOff className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-stone-100">0ms 로컬 퍼스트 (완전 오프라인)</h3>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      인터넷 무관
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    선교 현장이나 오지에서도 브라우저만 켜면 즉시 동작합니다. 모든 대본과 슬라이드는 입력 즉시 사용자 기기 로컬 스토리지에 0ms로 실시간 안전 저장됩니다.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.02] border border-neutral-800/80 hover:border-neutral-700/80 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
                  <Type className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-stone-100">에디토리얼 타이포그래피 & 16:9 반응형</h3>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
                      5대 명품 테마
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    성경 구절 인용문, 사역 통계, 현장 사진을 큐레이션된 한글 서체(명조·바탕·고딕)와 16:9 프로젝터 규격으로 품격 있게 표현합니다.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.02] border border-neutral-800/80 hover:border-neutral-700/80 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-stone-100">1-Click 웹 배포 & 단일 HTML 추출</h3>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      선교 보고 최적화
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    복잡한 계정 로그인 없이 <code className="text-[#c8a97e] bg-white/[0.06] px-1 py-0.5 rounded font-mono text-[11px]">kwavemission.org/[원하는슬러그]</code> 링크로 성도와 후원자에게 즉시 공유하거나, 파일 하나로 동작하는 독립 HTML로 다운로드할 수 있습니다.
                  </p>
                </div>
              </div>
            </div>

            {/* Privacy & Legal Guarantee Box */}
            <div className="mx-6 my-3 p-3.5 rounded-xl bg-[#18191f] border border-[#c8a97e]/20 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#c8a97e] shrink-0 mt-0.5" />
              <div className="flex-1 text-xs text-stone-300 leading-relaxed">
                <span className="font-semibold text-white block mb-0.5">
                  100% 프라이버시 및 무추적 보증
                </span>
                목사님과 선교사님의 설교문 및 사역 원고는 외부 서버나 클라우드로 절대 무단 전송되지 않으며, 사용자 로컬 브라우저에만 암호화 보관됩니다. 광고 및 추적 쿠키를 일절 사용하지 않습니다.
                {onOpenLegalNotice && (
                  <button
                    onClick={() => {
                      handleStart();
                      onOpenLegalNotice();
                    }}
                    className="inline-flex items-center gap-1 text-[#c8a97e] hover:underline ml-2 font-medium cursor-pointer"
                  >
                    <FileText className="w-3 h-3" />
                    <span>법적 고지 전문 보기</span>
                  </button>
                )}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="px-6 py-4 bg-[#111215] border-t border-neutral-800 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleConfigurePin}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] text-stone-300 hover:text-white border border-neutral-700/80 transition-colors text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#c8a97e]" />
                <span>공용 PC용 PIN 설정</span>
              </button>

              <button
                type="button"
                onClick={handleStart}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#c8a97e] hover:bg-[#d8bda0] text-[#0e0f12] font-semibold text-xs tracking-wide transition-all shadow-[0_4px_16px_rgba(200,169,126,0.25)] hover:shadow-[0_4px_24px_rgba(200,169,126,0.4)] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>스튜디오 시작하기</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
