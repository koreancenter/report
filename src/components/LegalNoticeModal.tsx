import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  X,
  FileText,
  Scale,
  Code2,
  Users,
  Cookie,
  UserCheck,
  UserPlus,
  Lock,
} from 'lucide-react';
import {
  LocalAccountProfile,
  getLocalAccountProfile,
  isVaultPinSet,
} from '../utils/vaultCrypto';
import {
  LegalTabKey,
  LEGAL_NOTICE_SLIDES,
  ORGANIZATION_INFO,
} from '../data/legalNotices';

export type { LegalTabKey };

export interface LegalNoticeModalProps {
  isOpen: boolean;
  initialTab?: LegalTabKey;
  onClose: () => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
  isGuestSession?: boolean;
  isUnlocked?: boolean;
  onOpenLocalAccount?: () => void;
}

const TAB_ICON_MAP: Record<LegalTabKey, React.FC<{ className?: string; strokeWidth?: number }>> = {
  privacy: Lock,
  terms: FileText,
  licenses: Scale,
  community: Users,
  cookies: Cookie,
};

export const LegalNoticeModal: React.FC<LegalNoticeModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  onClose,
  localAccount,
  isPinSet,
  isGuestSession = false,
  isUnlocked = true,
  onOpenLocalAccount,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTabKey>(initialTab);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const effectiveAccount = isGuestSession
    ? null
    : localAccount !== undefined
    ? localAccount
    : isOpen
    ? getLocalAccountProfile()
    : null;
  const effectivePinSet = isGuestSession
    ? false
    : isPinSet !== undefined
    ? isPinSet
    : isOpen
    ? isVaultPinSet()
    : false;

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [isOpen, initialTab]);

  const handleSelectTab = (key: LegalTabKey) => {
    setActiveTab(key);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activeSlide =
    LEGAL_NOTICE_SLIDES.find((slide) => slide.key === activeTab) || LEGAL_NOTICE_SLIDES[0];
  const ActiveIcon = TAB_ICON_MAP[activeSlide.key];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-[var(--studio-backdrop)] flex items-center justify-center p-3 sm:p-6 select-none font-[family-name:var(--font-editorial-sans)]"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.985, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.985, opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-3xl h-[min(680px,90vh)] bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden flex flex-col text-[var(--studio-ink)]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-8 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0"
                  strokeWidth={1.75}
                />
                <div>
                  <h3
                    id="legal-modal-title"
                    className="text-[18px] sm:text-[19px] font-bold text-[var(--studio-ink)] tracking-[-0.02em]"
                  >
                    Report M 정책 및 법적 고지
                  </h3>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1">
                    개인정보 수집 없음 · 쿠키 미사용 · MIT 오픈소스 라이선스
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 -mr-1.5 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Editorial Underline Tab Rail */}
            <nav
              role="tablist"
              aria-label="법적 고지 항목"
              className="flex items-center px-6 sm:px-8 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] gap-6 overflow-x-auto scrollbar-none shrink-0"
            >
              {LEGAL_NOTICE_SLIDES.map(({ key, label }) => {
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectTab(key)}
                    className={`py-3.5 border-b-2 -mb-px text-[14px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                        : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Fixed-Frame Scrollable Content rendered from shared LEGAL_NOTICE_SLIDES */}
            <div
              ref={scrollContainerRef}
              className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-8 py-6 sm:py-7 text-[var(--studio-ink-secondary)] text-[15px] leading-[1.75] custom-scrollbar select-text"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeSlide.key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  role="tabpanel"
                  className="space-y-6"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--studio-accent)]">
                        <ActiveIcon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                        <span>
                          {activeSlide.label} · {activeSlide.headline}
                        </span>
                      </div>
                      <span className="font-mono text-[12px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap">
                        {activeSlide.badge}
                      </span>
                    </div>
                    <p className="text-[15px] text-[var(--studio-ink-secondary)] leading-[1.75] break-keep">
                      {activeSlide.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 pt-6 border-t border-[var(--studio-border)]">
                    {activeSlide.clauses.map((clause) => (
                      <div key={clause.code} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <h4 className="text-[14px] font-semibold text-[var(--studio-ink)] flex items-center gap-1.5 min-w-0">
                            {activeSlide.key === 'licenses' && (
                              <Code2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            )}
                            <span className="font-mono text-[12px] tabular-nums text-[var(--studio-ink-muted)] shrink-0">
                              {clause.code}
                            </span>
                            <span className="truncate">{clause.title}</span>
                          </h4>
                          {clause.meta && (
                            <span className="font-mono text-[11.5px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap shrink-0">
                              {clause.meta}
                            </span>
                          )}
                        </div>
                        <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7] break-keep">
                          {clause.body}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Unified Local Account Readout on Privacy Tab */}
                  {activeSlide.key === 'privacy' && (
                    <div className="pt-6 border-t border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {effectiveAccount || effectivePinSet ? (
                          <UserCheck className="w-4 h-4 text-[var(--studio-accent)] mt-0.5 shrink-0" />
                        ) : (
                          <UserPlus className="w-4 h-4 text-[var(--studio-ink-muted)] mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-[var(--studio-ink)] truncate">
                            {effectiveAccount
                              ? `활성 로컬 계정: ${effectiveAccount.accountName}`
                              : effectivePinSet
                              ? '로컬 PIN 잠금 활성화됨'
                              : '아직 로컬 계정이 설정되지 않았습니다'}
                          </div>
                          <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                            {effectivePinSet
                              ? 'PBKDF2-SHA256 4자리 브라우저 잠금 PIN 보호 중'
                              : '원할 때 브라우저 전용 로컬 계정과 선택형 잠금 PIN을 만들 수 있습니다'}
                          </div>
                        </div>
                      </div>

                      {isUnlocked && onOpenLocalAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenLocalAccount();
                          }}
                          className="text-[14px] font-semibold text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                        >
                          {effectiveAccount || effectivePinSet
                            ? '내 계정 관리 →'
                            : '로컬 계정 만들기 →'}
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-8 py-3.5 sm:py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 shrink-0">
              <div className="text-[12.5px] sm:text-[13px] font-medium text-[var(--studio-ink-muted)] flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                <span className="whitespace-nowrap">{ORGANIZATION_INFO.legalLine}</span>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline font-mono text-[var(--studio-ink-secondary)]">
                  {ORGANIZATION_INFO.email}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto shrink-0">
                {isUnlocked && onOpenLocalAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLocalAccount();
                    }}
                    className="px-4 py-2 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {effectiveAccount || effectivePinSet ? '내 계정' : '로컬 계정 만들기'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14px] font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                >
                  닫기
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
