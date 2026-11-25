import React, { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowRight, Check, UserPlus, UserCheck } from 'lucide-react';
import {
  StudioThemeId,
  STUDIO_THEMES,
  STUDIO_THEME_ORDER,
} from '../utils/studioTheme';
import { LocalAccountProfile } from '../utils/vaultCrypto';

export interface WelcomeOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenVaultSetup: () => void;
  onOpenLegalNotice?: () => void;
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
}

const EDITORIAL_SPREAD_ITEMS = [
  {
    index: '01',
    title: '로컬 우선 저장 · 완전 오프라인',
    body: '네트워크 연결이 불안정한 선교 현장과 강단에서도 브라우저만으로 즉시 열리고 편집됩니다. 모든 원고와 슬라이드 데이터는 외부 서버 전송 없이 기기 내부에만 안전하게 보관됩니다.',
  },
  {
    index: '02',
    title: '에디토리얼 16:9 타이포그래피',
    body: '불필요한 장식을 걷어낸 산세리프 타이포그래피와 균형 잡힌 16:9 와이드 프레임. 인용문, 사역 통계, 현장 도판이 한 권의 매거진처럼 정갈하고 선명하게 읽힙니다.',
  },
  {
    index: '03',
    title: '웹 링크 공유 · 암호화 단일 HTML',
    body: '복잡한 가입 없이 kwavemission.org 고유 링크로 바로 공유하거나, 비밀번호 잠금이 적용된 독립 실행형 단일 HTML 및 인쇄용 PDF로 즉각 내보낼 수 있습니다.',
  },
];

export const WelcomeOnboardingModal: React.FC<WelcomeOnboardingModalProps> = ({
  isOpen,
  onClose,
  onOpenVaultSetup,
  onOpenLegalNotice,
  studioThemeId = 'bw',
  onChangeStudioTheme,
  localAccount = null,
  isPinSet = false,
}) => {
  const activeTheme = STUDIO_THEMES[studioThemeId] || STUDIO_THEMES.bw;
  const hasAccountOrPin = Boolean(localAccount) || isPinSet;

  const markOnboardingSeen = useCallback(() => {
    try {
      localStorage.setItem('slideos_welcome_completed', 'true');
      localStorage.setItem('atelier_has_seen_onboarding', 'true');
    } catch (_) {}
  }, []);

  const handleStart = useCallback(() => {
    markOnboardingSeen();
    onClose();
  }, [markOnboardingSeen, onClose]);

  const handleConfigurePin = useCallback(() => {
    markOnboardingSeen();
    onClose();
    onOpenVaultSetup();
  }, [markOnboardingSeen, onClose, onOpenVaultSetup]);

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
  }, [isOpen, handleStart]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 bg-[var(--studio-bg)] text-[var(--studio-ink)] font-sans overflow-y-auto select-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-masthead-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-14 flex flex-col justify-between"
          >
            {/* 1. Top Masthead Bar */}
            <header className="flex items-center justify-between gap-6 py-6 border-b border-[var(--studio-border)]">
              <div className="flex items-center gap-3 text-xs text-[var(--studio-ink-muted)] min-w-0">
                <span className="font-semibold tracking-[-0.02em] text-[var(--studio-ink)] whitespace-nowrap shrink-0">
                  Report M
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">선교 사역 보고 · 설교 프레젠테이션 에디션</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline whitespace-nowrap shrink-0 text-[var(--studio-ink-secondary)]">
                  {activeTheme.displayName}
                </span>
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="min-h-[40px] px-3 py-2 -mr-2 rounded-[2px] inline-flex items-center gap-2 text-xs font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="에디터로 바로 이동 (ESC)"
                aria-label="닫기"
              >
                <span className="hidden sm:inline">스튜디오로 이동</span>
                <X className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </header>

            {/* 2. Main Editorial Opening Spread */}
            <main className="py-12 sm:py-16 lg:py-20 space-y-14 lg:space-y-20">
              {/* Hero Two-Column Magazine Opening */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                {/* Left Column: Dominant Display Lead */}
                <div className="lg:col-span-7">
                  <div className="h-[2px] w-12 bg-[var(--studio-accent)] mb-7" aria-hidden="true" />

                  <p className="text-xs font-medium tracking-[0.04em] text-[var(--studio-accent)] mb-4">
                    Editorial Slide Studio for Ministry & Sermons
                  </p>

                  <h1
                    id="welcome-masthead-title"
                    className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.035em] leading-[1.12] text-[var(--studio-ink)] text-balance"
                  >
                    말씀과 사역의 기록을
                    <br />
                    가장 고요한 지면으로.
                  </h1>

                  <p className="mt-6 text-[15px] sm:text-base leading-[1.82] text-[var(--studio-ink-secondary)] max-w-xl font-normal">
                    인터넷 접속이 제한된 현장과 강단에서도 흔들림 없이 작동하는 텍스트 중심 에디토리얼 스튜디오입니다. 불필요한 시각적 소음을 덜어내고, 오직 메시지와 여백의 품격만으로 청중과 마주하세요.
                  </p>

                  {/* Primary & Secondary Actions */}
                  <div className="mt-10 flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={handleStart}
                      className="min-h-[44px] px-7 py-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-sm font-semibold tracking-[-0.01em] transition-opacity inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Report M 시작하기</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                    </button>

                    <button
                      type="button"
                      onClick={handleConfigurePin}
                      className="min-h-[44px] px-5 py-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-sm font-medium tracking-[-0.01em] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {hasAccountOrPin ? (
                        <UserCheck className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.7} />
                      ) : (
                        <UserPlus className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.7} />
                      )}
                      <span>
                        {hasAccountOrPin
                          ? `로컬 계정 · ${localAccount?.accountName || 'PIN 활성'}`
                          : '로컬 계정 만들기'}
                      </span>
                    </button>
                  </div>

                  <p className="mt-4 text-xs text-[var(--studio-ink-muted)] leading-[1.7] max-w-lg">
                    {hasAccountOrPin
                      ? `이 브라우저에 '${localAccount?.accountName || '로컬 스튜디오'}' 로컬 계정이 저장되어 있습니다.${isPinSet ? ' (4자리 PIN 잠금 활성)' : ''}`
                      : '로컬 계정을 만들면 사역 프로필과 선택형 4자리 잠금 PIN이 외부 서버 없이 이 브라우저에만 보관됩니다.'}
                  </p>
                </div>

                {/* Right Column: Curatorial Studio Theme Index (Hairline Divided, Unboxed) */}
                <aside className="lg:col-span-5 lg:pt-2 border-t border-[var(--studio-border)] lg:border-t-0">
                  <div className="pt-8 lg:pt-0 lg:border-t lg:border-[var(--studio-border)]">
                    <div className="flex items-baseline justify-between gap-4 pt-0 lg:pt-5 pb-4 border-b border-[var(--studio-border)]">
                      <span className="text-xs font-semibold tracking-[-0.01em] text-[var(--studio-ink)] whitespace-nowrap shrink-0">
                        스튜디오 글로벌 테마
                      </span>
                      <span className="text-xs text-[var(--studio-ink-muted)] truncate">
                        {activeTheme.subtitle}
                      </span>
                    </div>

                    {onChangeStudioTheme ? (
                      <div className="divide-y divide-[var(--studio-border)] border-b border-[var(--studio-border)]">
                        {STUDIO_THEME_ORDER.map((id, idx) => {
                          const t = STUDIO_THEMES[id];
                          const isSelected = studioThemeId === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => onChangeStudioTheme(id)}
                              className={`w-full min-h-[44px] py-3 px-2 -mx-2 rounded-[2px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--studio-surface-hover)]'
                                  : 'hover:bg-[var(--studio-surface-hover)]/60'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="font-mono text-[11px] tabular-nums text-[var(--studio-ink-muted)] w-5 shrink-0">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <span
                                  className="w-3.5 h-3.5 rounded-[2px] border border-[var(--studio-border-strong)] shrink-0 flex items-center justify-center"
                                  style={{ backgroundColor: t.swatches.bg }}
                                >
                                  <span
                                    className="w-1.5 h-1.5 rounded-[1px]"
                                    style={{ backgroundColor: t.swatches.accent }}
                                  />
                                </span>
                                <span
                                  className={`text-sm tracking-[-0.01em] truncate ${
                                    isSelected
                                      ? 'font-semibold text-[var(--studio-ink)]'
                                      : 'font-medium text-[var(--studio-ink-secondary)]'
                                  }`}
                                >
                                  {t.displayName}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="hidden sm:inline text-[11px] text-[var(--studio-ink-muted)]">
                                  {t.tone === 'dark' ? '야간 서재' : '주간 지면'}
                                </span>
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-[var(--studio-accent)]" strokeWidth={2.2} />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-4 border-b border-[var(--studio-border)] text-sm text-[var(--studio-ink-secondary)]">
                        {activeTheme.displayName} · {activeTheme.subtitle}
                      </div>
                    )}

                    <p className="mt-5 text-xs leading-[1.75] text-[var(--studio-ink-muted)]">
                      선택한 테마는 환영 화면과 에디터, 모달, 슬라이드 캔버스 전체에 즉시 반영되며 브라우저에 저장됩니다.
                    </p>
                  </div>
                </aside>
              </section>

              {/* 3. Calm 3-Column Magazine Feature Spread */}
              <section
                aria-label="핵심 기능 안내"
                className="border-t border-[var(--studio-border)] pt-10 sm:pt-12"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-14">
                  {EDITORIAL_SPREAD_ITEMS.map((item) => (
                    <article key={item.index} className="space-y-3">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-mono font-medium tabular-nums text-[var(--studio-accent)]">
                          {item.index}
                        </span>
                        <span className="h-px flex-1 bg-[var(--studio-border)]" aria-hidden="true" />
                      </div>

                      <h2 className="text-[17px] font-semibold tracking-[-0.02em] leading-snug text-[var(--studio-ink)]">
                        {item.title}
                      </h2>

                      <p className="text-[13.5px] leading-[1.82] text-[var(--studio-ink-secondary)] font-normal">
                        {item.body}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            </main>

            {/* 4. Quiet Editorial Colophon Footer */}
            <footer className="py-6 border-t border-[var(--studio-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--studio-ink-muted)]">
              <p className="leading-relaxed">
                프라이버시 원칙 · 작성된 모든 설교와 사역 보고서는 외부로 전송되지 않고 사용자 기기에만 로컬 저장됩니다.
              </p>

              <div className="flex items-center gap-5 shrink-0">
                {onOpenLegalNotice && (
                  <button
                    type="button"
                    onClick={() => {
                      handleStart();
                      onOpenLegalNotice();
                    }}
                    className="text-xs font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    법적 고지 및 개인정보 안내
                  </button>
                )}
                <span className="hidden sm:inline text-[var(--studio-ink-muted)] whitespace-nowrap">
                  ESC 키로 바로 시작
                </span>
              </div>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
