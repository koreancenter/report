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
  FileText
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
      localStorage.setItem('slideos_welcome_completed', 'true');
      localStorage.setItem('atelier_has_seen_onboarding', 'true');
    } catch (_) {}
    onClose();
  };

  const handleConfigurePin = () => {
    try {
      localStorage.setItem('slideos_welcome_completed', 'true');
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
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 select-none font-sans overflow-y-auto"
          onClick={handleStart}
        >
          {/* Subtle Warm Brass Ambient Vignette */}
          <div className="absolute inset-0 bg-radial from-[#c8a97e]/[0.03] via-transparent to-transparent pointer-events-none" />

          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl bg-[#131417] border border-stone-800/90 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col text-[#f3efe6] relative my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Subtle Editorial Top Border */}
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#c8a97e]/35 to-transparent" />

            {/* Modal Header */}
            <div className="px-6 pt-6 pb-4 flex items-start justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-stone-900 border border-stone-800 text-stone-300 text-[11px] font-mono tracking-wider mb-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c8a97e]" />
                  <span>선교 사역 보고 & 설교 슬라이드 스튜디오</span>
                </div>
                <h1 className="text-2xl sm:text-[25px] font-semibold tracking-tight text-stone-100 flex items-center gap-2.5 font-serif">
                  <span>SlideOS</span>
                  <span className="text-[11px] font-mono font-normal text-stone-400 bg-stone-900 px-2 py-0.5 rounded border border-stone-800">
                    v2.5 오프라인 코어
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-stone-400 mt-1.5 leading-relaxed">
                  인터넷 접속이 제한된 선교지와 강단에서도 0ms 지연으로 작동하는 텍스트 중심 럭셔리 프레젠테이션 스튜디오에 오신 것을 환영합니다.
                </p>
              </div>

              <button
                onClick={handleStart}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800/60 transition-colors cursor-pointer shrink-0 ml-3"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3 Key Features & Quick Guide */}
            <div className="px-6 py-2 space-y-2.5">
              {/* Feature 1 */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-stone-900/40 border border-stone-800/80 hover:border-stone-700/80 transition-colors group">
                <div className="w-9 h-9 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-[#c8a97e] shrink-0 mt-0.5 group-hover:border-[#c8a97e]/30 transition-colors">
                  <WifiOff className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-stone-200">0ms 로컬 퍼스트 (완전 오프라인)</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-900 text-stone-300 border border-stone-800">
                      인터넷 무관
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    선교 현장이나 오지에서도 브라우저만 켜면 즉시 동작합니다. 모든 대본과 슬라이드는 입력 즉시 사용자 기기 로컬 스토리지에 0ms로 실시간 안전 저장됩니다.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-stone-900/40 border border-stone-800/80 hover:border-stone-700/80 transition-colors group">
                <div className="w-9 h-9 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-[#c8a97e] shrink-0 mt-0.5 group-hover:border-[#c8a97e]/30 transition-colors">
                  <Type className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-stone-200">에디토리얼 타이포그래피 & 16:9 반응형</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-900 text-stone-300 border border-stone-800">
                      5대 명품 테마
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    성경 구절 인용문, 사역 통계, 현장 사진을 큐레이션된 한글 서체(명조·바탕·고딕)와 16:9 프로젝터 규격으로 품격 있게 표현합니다.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-stone-900/40 border border-stone-800/80 hover:border-stone-700/80 transition-colors group">
                <div className="w-9 h-9 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-[#c8a97e] shrink-0 mt-0.5 group-hover:border-[#c8a97e]/30 transition-colors">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-stone-200">1-Click 웹 배포 & 단일 HTML 추출</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-900 text-stone-300 border border-stone-800">
                      선교 보고 최적화
                    </span>
                  </div>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    복잡한 계정 로그인 없이 <code className="text-[#c8a97e] bg-stone-900 px-1.5 py-0.5 rounded font-mono text-[11px] border border-stone-800">kwavemission.org/[원하는슬러그]</code> 링크로 성도와 후원자에게 즉시 공유하거나, 파일 하나로 동작하는 독립 HTML로 다운로드할 수 있습니다.
                  </p>
                </div>
              </div>
            </div>

            {/* Privacy & Legal Guarantee Box */}
            <div className="mx-6 my-3 p-3.5 rounded-xl bg-stone-900/50 border border-stone-800/90 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-center text-[#c8a97e] shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="flex-1 text-xs text-stone-300 leading-relaxed">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-semibold text-stone-100">
                    100% 프라이버시 및 무추적 보증
                  </span>
                  <span className="text-[10px] font-mono text-stone-400 bg-stone-800/80 px-1.5 py-0.2 rounded border border-stone-700/50">
                    로컬 암호화
                  </span>
                </div>
                <p className="text-stone-400 text-xs">
                  목사님과 선교사님의 설교문 및 사역 원고는 외부 서버나 클라우드로 절대 무단 전송되지 않으며, 사용자 로컬 브라우저에만 암호화 보관됩니다. 광고 및 추적 쿠키를 일절 사용하지 않습니다.
                  {onOpenLegalNotice && (
                    <button
                      onClick={() => {
                        handleStart();
                        onOpenLegalNotice();
                      }}
                      className="inline-flex items-center gap-1 text-[#c8a97e] hover:text-[#dfc6a3] hover:underline ml-2 font-medium cursor-pointer"
                    >
                      <FileText className="w-3 h-3" />
                      <span>법적 고지 전문 보기</span>
                    </button>
                  )}
                </p>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="px-6 py-4 bg-[#0e0f12] border-t border-stone-800/80 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleConfigurePin}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-stone-900/80 hover:bg-stone-800 text-stone-300 hover:text-white border border-stone-800 transition-colors text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#c8a97e]" />
                <span>공용 PC용 PIN 설정</span>
              </button>

              <button
                type="button"
                onClick={handleStart}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#c8a97e] hover:bg-[#d8bda0] text-stone-950 font-semibold text-xs tracking-wide transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer"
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
