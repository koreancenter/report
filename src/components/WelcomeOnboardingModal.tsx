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
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-5 select-none font-sans overflow-y-auto"
          onClick={handleStart}
        >
          <motion.div
            initial={{ scale: 0.98, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[2px] shadow-[0_24px_64px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col text-[var(--studio-ink)] relative my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-7 pt-7 pb-5 border-b border-[var(--studio-border)] flex items-start justify-between">
              <div>
                <p className="text-[11px] text-[var(--studio-accent)] tracking-wider mb-2 font-medium">
                  선교 사역 보고 · 설교 슬라이드 스튜디오
                </p>
                <h1 className="text-2xl sm:text-[26px] font-medium tracking-tight text-[var(--studio-ink)] font-serif">
                  SlideOS
                </h1>
                <p className="text-xs sm:text-sm text-[var(--studio-ink-secondary)] mt-2 leading-relaxed">
                  인터넷 접속이 제한된 현장과 강단에서도 즉각적으로 작동하는 텍스트 중심 에디토리얼 프레젠테이션 스튜디오입니다.
                </p>
              </div>

              <button
                onClick={handleStart}
                className="p-2 rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0 ml-3"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3 Key Features & Quick Guide */}
            <div className="px-7 pt-5 pb-2 space-y-3">
              {/* Feature 1 */}
              <div className="flex items-start gap-4 p-4 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] transition-colors">
                <div className="w-9 h-9 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-accent)] shrink-0 mt-0.5">
                  <WifiOff className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-[var(--studio-ink)]">
                    로컬 우선 저장 · 완전 오프라인
                  </h3>
                  <p className="text-xs text-[var(--studio-ink-secondary)] mt-1 leading-relaxed">
                    네트워크 환경과 무관하게 브라우저만 열면 즉시 작동하며, 모든 대본과 슬라이드는 사용자 기기에 실시간 안전 보관됩니다.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="flex items-start gap-4 p-4 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] transition-colors">
                <div className="w-9 h-9 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-accent)] shrink-0 mt-0.5">
                  <Type className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-[var(--studio-ink)]">
                    에디토리얼 타이포그래피 · 16:9 포스터 프레임
                  </h3>
                  <p className="text-xs text-[var(--studio-ink-secondary)] mt-1 leading-relaxed">
                    인용문, 사역 통계, 현장 기록 사진을 큐레이션된 한글 서체와 16:9 와이드 규격으로 차분하고 품격 있게 표현합니다.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="flex items-start gap-4 p-4 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] transition-colors">
                <div className="w-9 h-9 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-accent)] shrink-0 mt-0.5">
                  <Globe className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-[var(--studio-ink)]">
                    웹 링크 즉시 공유 · 단일 HTML 추출
                  </h3>
                  <p className="text-xs text-[var(--studio-ink-secondary)] mt-1 leading-relaxed">
                    복잡한 로그인 없이 <code className="text-[var(--studio-accent)] bg-[var(--studio-surface)] border border-[var(--studio-border)] px-1.5 py-0.5 rounded-[2px] font-mono text-[11px]">kwavemission.org/[슬러그]</code> 주소로 공유하거나, 독립 실행형 HTML 파일로 내려받을 수 있습니다.
                  </p>
                </div>
              </div>
            </div>

            {/* Privacy & Legal Guarantee Box */}
            <div className="mx-7 my-4 p-4 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] flex items-center justify-center text-[var(--studio-accent)] shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="flex-1 text-xs text-[var(--studio-ink-secondary)] leading-relaxed">
                <div className="font-medium text-[var(--studio-ink)] mb-1">
                  프라이버시 보호 · 로컬 암호화 보관
                </div>
                <p className="text-xs text-[var(--studio-ink-secondary)]">
                  설교문과 사역 원고는 외부 서버로 무단 전송되지 않으며, 사용자 로컬 브라우저에만 보관됩니다.
                  {onOpenLegalNotice && (
                    <button
                      onClick={() => {
                        handleStart();
                        onOpenLegalNotice();
                      }}
                      className="inline-flex items-center gap-1 text-[var(--studio-accent)] hover:text-[var(--studio-ink)] hover:underline ml-2 font-medium cursor-pointer"
                    >
                      <FileText className="w-3 h-3" />
                      <span>법적 고지 전문 보기</span>
                    </button>
                  )}
                </p>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="px-7 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleConfigurePin}
                className="w-full sm:w-auto px-4 py-2 rounded-[2px] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border-strong)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors text-xs font-medium flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                <span>공용 PC용 PIN 설정</span>
              </button>

              <button
                type="button"
                onClick={handleStart}
                className="w-full sm:w-auto px-6 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-medium text-xs tracking-wide transition-opacity flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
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
