import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ArrowRight,
  Check,
  UserPlus,
  UserCheck,
  ShieldAlert,
  Lock,
  HardDrive,
} from 'lucide-react';
import {
  StudioThemeId,
  STUDIO_THEMES,
  STUDIO_THEME_ORDER,
} from '../utils/studioTheme';
import {
  LocalAccountProfile,
  saveLocalAccountProfile,
  setupVaultPin,
} from '../utils/vaultCrypto';

export interface WelcomeOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenVaultSetup: () => void;
  onOpenLegalNotice?: () => void;
  onAccountConfigured?: () => void;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
}

type PrefacePanelTab = 'themes' | 'account';

const EDITORIAL_SPREAD_ITEMS = [
  {
    index: '01',
    title: '로컬 우선 저장 · 완전 오프라인',
    body: '외부 AI나 클라우드 서버 연결 없이 브라우저 단독으로 즉시 열리고 편집됩니다. 선교 현장과 강단에서도 모든 원고와 보안 사전이 현재 기기 내부에만 안전하게 보관됩니다.',
  },
  {
    index: '02',
    title: '16:9 에디토리얼 포스터 프레이밍',
    body: '불필요한 시각적 장식을 덜어낸 산세리프 타이포그래피와 절제된 16:9 와이드 비율. 말씀 인용구, 사역 지표, 현장 도판이 한 권의 매거진 지면처럼 선명하게 읽힙니다.',
  },
  {
    index: '03',
    title: '웹 링크 공유 · 암호화 단일 HTML',
    body: '복잡한 가입 절차 없이 kwavemission.org 고유 링크로 바로 공유하거나, AES-256-GCM 비밀번호 잠금이 적용된 단일 HTML 및 인쇄용 PDF로 즉각 내보낼 수 있습니다.',
  },
];

export const WelcomeOnboardingModal: React.FC<WelcomeOnboardingModalProps> = ({
  isOpen,
  onClose,
  onOpenVaultSetup,
  onOpenLegalNotice,
  onAccountConfigured,
  onToast,
  studioThemeId = 'bw',
  onChangeStudioTheme,
  localAccount = null,
  isPinSet = false,
}) => {
  const activeTheme = STUDIO_THEMES[studioThemeId] || STUDIO_THEMES.bw;
  const hasAccountOrPin = Boolean(localAccount) || isPinSet;

  const [rightTab, setRightTab] = useState<PrefacePanelTab>('themes');
  const [accountName, setAccountName] = useState<string>('');
  const [missionLabel, setMissionLabel] = useState<string>('');
  const [enablePin, setEnablePin] = useState<boolean>(false);
  const [pin, setPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setRightTab('themes');
    setAccountName(localAccount?.accountName || '');
    setMissionLabel(localAccount?.missionLabel || '');
    setEnablePin(false);
    setPin('');
    setConfirmPin('');
    setFormError('');
  }, [isOpen, localAccount]);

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

  const handleOpenAccountModal = useCallback(() => {
    markOnboardingSeen();
    onClose();
    onOpenVaultSetup();
  }, [markOnboardingSeen, onClose, onOpenVaultSetup]);

  const handleTriggerLocalAccount = useCallback(() => {
    if (hasAccountOrPin) {
      handleOpenAccountModal();
      return;
    }
    setFormError('');
    setRightTab('account');
  }, [hasAccountOrPin, handleOpenAccountModal]);

  const handleCreateInlineAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = accountName.trim();
    if (!trimmedName) {
      setFormError('로컬 계정 이름 또는 사역자 별칭을 입력해 주세요.');
      return;
    }

    if (enablePin) {
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        setFormError('잠금 PIN은 4자리 숫자여야 합니다.');
        return;
      }
      if (pin !== confirmPin) {
        setFormError('확인용 PIN 번호가 일치하지 않습니다.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      saveLocalAccountProfile({
        accountName: trimmedName,
        missionLabel: missionLabel.trim(),
        privacyAcknowledged: true,
      });

      if (enablePin) {
        await setupVaultPin(pin);
      }

      onAccountConfigured?.();
      onToast?.(
        'success',
        enablePin
          ? `'${trimmedName}' 로컬 계정과 4자리 잠금 PIN이 생성되었습니다.`
          : `'${trimmedName}' 로컬 계정이 이 브라우저에 생성되었습니다.`,
        '로컬 계정 생성'
      );

      markOnboardingSeen();
      onClose();
    } catch (err: any) {
      setFormError(err?.message || '로컬 계정 생성 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
          className="fixed inset-0 z-50 bg-[var(--studio-bg)] text-[var(--studio-ink)] font-[family-name:var(--font-editorial-sans)] overflow-y-auto select-none"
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
            {/* 1. Editorial Cover Masthead */}
            <header className="flex items-center justify-between gap-6 py-6 border-b border-[var(--studio-border)]">
              <div className="flex items-center gap-3 text-xs text-[var(--studio-ink-muted)] min-w-0">
                <span className="font-semibold tracking-[-0.02em] text-[var(--studio-ink)] whitespace-nowrap shrink-0">
                  Report M
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  Editorial Cover &amp; Preface · report.kwavemission.org
                </span>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline whitespace-nowrap shrink-0 text-[var(--studio-ink-secondary)]">
                  {activeTheme.displayName}
                </span>
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="min-h-[40px] px-3 py-2 -mr-2 rounded-[2px] inline-flex items-center gap-2 text-xs font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="에디터로 바로 이동 (ESC)"
                aria-label="스튜디오로 이동"
              >
                <span className="hidden sm:inline">스튜디오로 이동</span>
                <X className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </header>

            {/* 2. Main Editorial Cover / Preface Spread */}
            <main className="py-10 sm:py-14 lg:py-20 space-y-14 lg:space-y-20">
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                {/* Left Column (7 cols): Cover Lead & Preface Copy */}
                <div className="lg:col-span-7">
                  <div
                    className="h-[2px] w-12 bg-[var(--studio-accent)] mb-7"
                    aria-hidden="true"
                  />

                  <p className="text-xs font-medium tracking-[0.04em] text-[var(--studio-accent)] mb-4">
                    PREFACE · 선교 사역 보고 · 설교 프레젠테이션 스튜디오
                  </p>

                  <h1
                    id="welcome-masthead-title"
                    className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.035em] leading-[1.12] text-[var(--studio-ink)] text-balance"
                  >
                    말씀과 사역의 기록을
                    <br />
                    가장 고요한 지면으로.
                  </h1>

                  <p className="mt-6 text-[15px] sm:text-base leading-[1.85] text-[var(--studio-ink-secondary)] max-w-xl font-normal">
                    외부 AI나 네트워크 연결에 의존하지 않고 브라우저만으로 즉시 작동하는 100% 오프라인 에디토리얼 스튜디오입니다. 복잡한 편집 도구를 덜어내고, 16:9 지면의 여백과 명료한 활자만으로 사역의 본질을 전하세요.
                  </p>

                  {/* Entry Actions */}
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
                      onClick={handleTriggerLocalAccount}
                      className={`min-h-[44px] px-5 py-3 rounded-[2px] border text-sm font-medium tracking-[-0.01em] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                        !hasAccountOrPin && rightTab === 'account'
                          ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                          : 'border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                      }`}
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

                  {/* Quiet Browser-Only Assurance Line */}
                  <p className="mt-5 text-xs text-[var(--studio-ink-muted)] leading-[1.75] max-w-lg">
                    {hasAccountOrPin
                      ? `이 브라우저에 '${localAccount?.accountName || '로컬 스튜디오'}' 로컬 계정이 보관되어 있습니다.${isPinSet ? ' (4자리 SHA-256 PIN 잠금 활성)' : ' (필요 시 4자리 PIN 잠금을 추가할 수 있습니다)'}`
                      : '로컬 계정은 서버 가입 없이 현재 브라우저에만 저장되는 개인 사역 프로필입니다. 오른쪽 서문 패널에서 바로 생성하고 선택적으로 4자리 PIN 잠금을 설정할 수 있습니다.'}
                  </p>
                </div>

                {/* Right Column (5 cols): Editorial Preface Index (5 Themes | Local Account Creation) */}
                <aside className="lg:col-span-5 border-t border-[var(--studio-border)] lg:border-t-0">
                  <div className="pt-8 lg:pt-0 lg:border-t lg:border-[var(--studio-border)]">
                    {/* Hairline Tab Switcher */}
                    <div
                      role="tablist"
                      aria-label="서문 설정"
                      className="flex items-center justify-between gap-6 lg:pt-4 border-b border-[var(--studio-border)]"
                    >
                      <div className="flex items-center gap-6">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={rightTab === 'themes'}
                          onClick={() => setRightTab('themes')}
                          className={`pb-3.5 text-xs font-semibold tracking-[-0.01em] border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                            rightTab === 'themes'
                              ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                              : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                          }`}
                        >
                          스튜디오 테마 (5)
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={rightTab === 'account'}
                          onClick={() => {
                            setFormError('');
                            setRightTab('account');
                          }}
                          className={`pb-3.5 text-xs font-semibold tracking-[-0.01em] border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                            rightTab === 'account'
                              ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                              : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                          }`}
                        >
                          <span>{hasAccountOrPin ? '로컬 계정 정보' : '로컬 계정 만들기'}</span>
                        </button>
                      </div>

                      <span className="hidden sm:inline pb-3.5 text-[11px] text-[var(--studio-ink-muted)] truncate">
                        {rightTab === 'themes' ? activeTheme.labelEn : 'Browser Local'}
                      </span>
                    </div>

                    {/* Panel A: 5 Global Editorial Themes */}
                    {rightTab === 'themes' && (
                      <div className="pt-1">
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
                                      {t.labelEn}
                                    </span>
                                    {isSelected && (
                                      <Check
                                        className="w-3.5 h-3.5 text-[var(--studio-accent)]"
                                        strokeWidth={2.2}
                                      />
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

                        <div className="mt-4 flex items-center justify-between gap-4 text-xs">
                          <p className="text-[var(--studio-ink-muted)] leading-[1.7]">
                            {activeTheme.subtitle}
                          </p>
                          {!hasAccountOrPin && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormError('');
                                setRightTab('account');
                              }}
                              className="font-medium text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              로컬 계정 설정 →
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Panel B: Integrated Local Account Creation / Summary */}
                    {rightTab === 'account' && (
                      <div className="pt-5">
                        {hasAccountOrPin ? (
                          <div className="space-y-5">
                            <div className="pb-5 border-b border-[var(--studio-border)] space-y-2">
                              <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--studio-accent)]">
                                <HardDrive className="w-3.5 h-3.5 shrink-0" />
                                <span>현재 브라우저 로컬 계정 활성</span>
                              </div>
                              <h3 className="text-lg font-semibold tracking-[-0.02em] text-[var(--studio-ink)]">
                                {localAccount?.accountName || '로컬 스튜디오 사용자'}
                              </h3>
                              {localAccount?.missionLabel && (
                                <p className="text-xs text-[var(--studio-ink-secondary)]">
                                  {localAccount.missionLabel}
                                </p>
                              )}
                              <div className="pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-[var(--studio-ink-muted)]">
                                <span>저장 위치: 현재 브라우저 로컬 전용</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    isPinSet ? 'text-[var(--studio-accent)] font-medium' : ''
                                  }
                                >
                                  {isPinSet ? '4자리 PIN 잠금 활성 (SHA-256)' : 'PIN 잠금 미설정'}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <button
                                type="button"
                                onClick={handleStart}
                                className="flex-1 min-h-[40px] px-4 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                              >
                                스튜디오로 들어가기
                              </button>
                              <button
                                type="button"
                                onClick={handleOpenAccountModal}
                                className="min-h-[40px] px-4 py-2 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                              >
                                프로필 · PIN 관리
                              </button>
                            </div>
                          </div>
                        ) : (
                          <form onSubmit={handleCreateInlineAccount} className="space-y-4">
                            {formError && (
                              <div className="py-2 px-3 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] flex items-center gap-2 text-xs text-[var(--studio-accent)] font-medium">
                                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                                <span>{formError}</span>
                              </div>
                            )}

                            <div>
                              <label className="block text-[11px] font-medium text-[var(--studio-ink-secondary)] mb-1.5">
                                계정 · 작성자 이름 <span className="text-[var(--studio-accent)]">*</span>
                              </label>
                              <input
                                type="text"
                                value={accountName}
                                onChange={(e) => setAccountName(e.target.value)}
                                placeholder="예: 김은혜 선교사 · 새벽빛 교회"
                                maxLength={48}
                                autoFocus
                                className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[13px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-medium text-[var(--studio-ink-secondary)] mb-1.5">
                                사역 · 프로젝트 라벨{' '}
                                <span className="text-[var(--studio-ink-muted)]">(선택)</span>
                              </label>
                              <input
                                type="text"
                                value={missionLabel}
                                onChange={(e) => setMissionLabel(e.target.value)}
                                placeholder="예: 2026 동남아시아 사역 보고 / 주일 설교"
                                maxLength={64}
                                className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[13px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                              />
                            </div>

                            <div className="pt-3 border-t border-[var(--studio-border)] space-y-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-xs font-medium text-[var(--studio-ink)]">
                                  <Lock className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                                  <span>4자리 잠금 PIN 함께 설정 (선택)</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEnablePin((prev) => !prev);
                                    setPin('');
                                    setConfirmPin('');
                                    setFormError('');
                                  }}
                                  className={`px-2.5 py-1 rounded-[2px] border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    enablePin
                                      ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                      : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                                  }`}
                                >
                                  {enablePin ? 'PIN 사용' : '나중에'}
                                </button>
                              </div>

                              {enablePin && (
                                <div className="grid grid-cols-2 gap-2.5">
                                  <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={pin}
                                    onChange={(e) =>
                                      setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                                    }
                                    placeholder="4자리 PIN"
                                    aria-label="4자리 PIN 번호"
                                    className="w-full text-center tracking-[0.35em] text-sm font-mono py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                                  />
                                  <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={confirmPin}
                                    onChange={(e) =>
                                      setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                                    }
                                    placeholder="PIN 확인"
                                    aria-label="PIN 번호 확인"
                                    className="w-full text-center tracking-[0.35em] text-sm font-mono py-2 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                                  />
                                </div>
                              )}

                              <p className="text-[11px] leading-[1.65] text-[var(--studio-ink-muted)]">
                                모든 정보는 외부 서버 전송 없이 이 기기의 브라우저에만 저장됩니다.
                              </p>
                            </div>

                            <div className="pt-1 flex items-center gap-2.5">
                              <button
                                type="submit"
                                disabled={
                                  !accountName.trim() ||
                                  (enablePin && (pin.length !== 4 || confirmPin.length !== 4)) ||
                                  isSubmitting
                                }
                                className="flex-1 min-h-[42px] px-4 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed text-[var(--studio-accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>로컬 계정 만들고 시작</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setRightTab('themes')}
                                className="min-h-[42px] px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                              >
                                테마 보기
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </aside>
              </section>

              {/* 3. Calm 3-Column Magazine Feature Spread */}
              <section
                aria-label="핵심 가치 안내"
                className="border-t border-[var(--studio-border)] pt-10 sm:pt-12"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-14">
                  {EDITORIAL_SPREAD_ITEMS.map((item) => (
                    <article key={item.index} className="space-y-3">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-mono font-medium tabular-nums text-[var(--studio-accent)]">
                          {item.index}
                        </span>
                        <span
                          className="h-px flex-1 bg-[var(--studio-border)]"
                          aria-hidden="true"
                        />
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
                프라이버시 원칙 · 작성된 모든 설교와 사역 보고서는 외부 AI·서버로 전송되지 않고 사용자 기기에만 로컬 저장됩니다.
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
