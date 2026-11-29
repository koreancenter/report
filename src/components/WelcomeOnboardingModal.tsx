import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Delete,
  LogIn,
  Compass,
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
  verifyVaultPin,
} from '../utils/vaultCrypto';
import { EditorialFooter } from './EditorialFooter';
import { LegalTabKey } from './LegalNoticeModal';

export interface WelcomeOnboardingModalProps {
  isOpen: boolean;
  mode?: 'gate' | 'modal';
  requestedTab?: 'login' | 'create' | null;
  onRequestedTabHandled?: () => void;
  onClose: () => void;
  onOpenVaultSetup: () => void;
  onOpenLegalNotice?: (tab?: LegalTabKey) => void;
  onAccountConfigured?: () => void;
  onLoginExistingAccount?: () => void;
  onEnterGuest?: () => void;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  studioThemeId?: StudioThemeId;
  onChangeStudioTheme?: (themeId: StudioThemeId) => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
  uiFontScale?: number;
  onChangeUiFontScale?: (scale: number) => void;
}

type PrefacePanelTab = 'login' | 'create';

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
  mode = 'gate',
  requestedTab = null,
  onRequestedTabHandled,
  onClose,
  onOpenVaultSetup,
  onOpenLegalNotice,
  onAccountConfigured,
  onLoginExistingAccount,
  onEnterGuest,
  onToast,
  studioThemeId = 'bw',
  onChangeStudioTheme,
  localAccount = null,
  isPinSet = false,
  uiFontScale = 1,
  onChangeUiFontScale,
}) => {
  const hasAccountOrPin = Boolean(localAccount) || isPinSet;
  const isGateMode = mode === 'gate';

  const getDefaultTab = useCallback((): PrefacePanelTab => {
    if (hasAccountOrPin) return 'login';
    return 'create';
  }, [hasAccountOrPin]);

  const [rightTab, setRightTab] = useState<PrefacePanelTab>(getDefaultTab);

  // Create Local Account form state
  const [accountName, setAccountName] = useState<string>('');
  const [missionLabel, setMissionLabel] = useState<string>('');
  const [enablePin, setEnablePin] = useState<boolean>(false);
  const [pin, setPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // PIN Login state (for gate when isPinSet === true)
  const [loginPin, setLoginPin] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');
  const [shakePin, setShakePin] = useState<boolean>(false);
  const [isVerifyingPin, setIsVerifyingPin] = useState<boolean>(false);

  const accountNameInputRef = useRef<HTMLInputElement>(null);
  const loginPinInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setRightTab(getDefaultTab());
    setAccountName(isGateMode && !hasAccountOrPin ? '' : localAccount?.accountName || '');
    setMissionLabel(isGateMode && !hasAccountOrPin ? '' : localAccount?.missionLabel || '');
    setEnablePin(false);
    setPin('');
    setConfirmPin('');
    setFormError('');
    setLoginPin('');
    setLoginError('');
    setShakePin(false);
  }, [isOpen, isGateMode, hasAccountOrPin, localAccount, getDefaultTab]);

  useEffect(() => {
    if (!isOpen || !requestedTab) return;
    if (requestedTab === 'create' && isPinSet && isGateMode) {
      setRightTab('login');
      setLoginError('보안을 위해 먼저 4자리 PIN으로 로그인한 뒤 계정을 변경해 주세요.');
    } else {
      setRightTab(requestedTab);
      if (requestedTab === 'create') {
        setTimeout(() => accountNameInputRef.current?.focus(), 60);
      }
    }
    onRequestedTabHandled?.();
  }, [isOpen, requestedTab, isPinSet, isGateMode, onRequestedTabHandled]);

  const markOnboardingSeen = useCallback(() => {
    try {
      localStorage.setItem('slideos_welcome_completed', 'true');
      localStorage.setItem('atelier_has_seen_onboarding', 'true');
    } catch (_) {}
  }, []);

  const handleCloseModalOnly = useCallback(() => {
    if (isGateMode) return;
    markOnboardingSeen();
    onClose();
  }, [isGateMode, markOnboardingSeen, onClose]);

  const handleLoginNoPin = useCallback(() => {
    markOnboardingSeen();
    if (onLoginExistingAccount) {
      onLoginExistingAccount();
    } else {
      onClose();
    }
  }, [markOnboardingSeen, onLoginExistingAccount, onClose]);

  const handleEnterGuestMode = useCallback(() => {
    if (isPinSet) return;
    markOnboardingSeen();
    onEnterGuest?.();
  }, [isPinSet, markOnboardingSeen, onEnterGuest]);

  const handleVerifyLoginPin = useCallback(
    async (entered: string) => {
      if (isVerifyingPin || entered.length !== 4) return;
      setIsVerifyingPin(true);
      setLoginError('');
      try {
        const isValid = await verifyVaultPin(entered);
        if (isValid) {
          markOnboardingSeen();
          setLoginPin('');
          if (onLoginExistingAccount) {
            onLoginExistingAccount();
          } else {
            onClose();
          }
        } else {
          setShakePin(true);
          setLoginError('PIN 번호가 일치하지 않습니다. 다시 확인해 주세요.');
          setTimeout(() => {
            setShakePin(false);
            setLoginPin('');
            loginPinInputRef.current?.focus();
          }, 420);
        }
      } finally {
        setIsVerifyingPin(false);
      }
    },
    [isVerifyingPin, markOnboardingSeen, onLoginExistingAccount, onClose]
  );

  const handleLoginDigit = useCallback(
    (digit: string) => {
      if (isVerifyingPin || loginPin.length >= 4) return;
      const next = loginPin + digit;
      setLoginPin(next);
      setLoginError('');
      if (next.length === 4) {
        void handleVerifyLoginPin(next);
      }
    },
    [isVerifyingPin, loginPin, handleVerifyLoginPin]
  );

  const handleLoginBackspace = useCallback(() => {
    if (isVerifyingPin) return;
    setLoginPin((prev) => prev.slice(0, -1));
    setLoginError('');
  }, [isVerifyingPin]);

  const handleFocusCreateAccount = useCallback(() => {
    setFormError('');
    if (hasAccountOrPin && !isPinSet) {
      setAccountName('');
      setMissionLabel('');
    }
    setRightTab('create');
    setTimeout(() => accountNameInputRef.current?.focus(), 60);
  }, [hasAccountOrPin, isPinSet]);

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

      markOnboardingSeen();
      onAccountConfigured?.();
      onToast?.(
        'success',
        enablePin
          ? `'${trimmedName}' 로컬 계정과 4자리 잠금 PIN이 생성되었습니다.`
          : `'${trimmedName}' 로컬 계정이 이 브라우저에 생성되었습니다.`,
        '로컬 계정 생성'
      );

      if (!isGateMode) {
        onClose();
      }
    } catch (err: any) {
      setFormError(err?.message || '로컬 계정 생성 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isGateMode && e.key === 'Escape') {
        e.preventDefault();
        handleCloseModalOnly();
        return;
      }

      if (isGateMode && rightTab === 'login' && isPinSet) {
        const target = e.target as HTMLElement | null;
        const isOtherInput =
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') &&
          target !== loginPinInputRef.current;
        if (isOtherInput) return;

        if (/^\d$/.test(e.key)) {
          e.preventDefault();
          handleLoginDigit(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          handleLoginBackspace();
        } else if (e.key === 'Enter' && loginPin.length === 4) {
          e.preventDefault();
          void handleVerifyLoginPin(loginPin);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOpen,
    isGateMode,
    rightTab,
    isPinSet,
    loginPin,
    handleCloseModalOnly,
    handleLoginDigit,
    handleLoginBackspace,
    handleVerifyLoginPin,
  ]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed inset-0 ${
            isGateMode ? 'z-30' : 'z-50'
          } bg-[var(--studio-bg)] text-[var(--studio-ink)] font-[family-name:var(--font-editorial-sans)] overflow-y-auto select-none`}
          role={isGateMode ? 'region' : 'dialog'}
          aria-modal={isGateMode ? undefined : true}
          aria-labelledby="welcome-masthead-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-14 flex flex-col justify-between"
          >
            {/* 1. Editorial Cover Masthead with Text Scale Toggle & 5 Top-Right Theme Icons Only */}
            <header className="flex items-center justify-between gap-4 sm:gap-6 py-5 border-b border-[var(--studio-border)]">
              <div className="flex items-center gap-3 text-[13px] font-medium text-[var(--studio-ink-muted)] min-w-0">
                <span className="text-[17px] font-bold tracking-[-0.025em] text-[var(--studio-ink)] whitespace-nowrap shrink-0">
                  Report M
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline truncate">
                  Editorial Cover &amp; Preface · report.kwavemission.org
                </span>
              </div>

              <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                {onChangeUiFontScale && (
                  <>
                    <div
                      role="group"
                      aria-label="글자 크기 선택"
                      className="flex items-center gap-2 shrink-0"
                    >
                      <span className="hidden md:inline text-[13px] font-medium text-[var(--studio-ink-muted)] whitespace-nowrap">
                        글자 크기
                      </span>
                      <div className="inline-flex items-center rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-0.5">
                        <button
                          type="button"
                          onClick={() => onChangeUiFontScale(1)}
                          aria-pressed={uiFontScale < 1.1}
                          className={`px-2.5 py-1 rounded-[1px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                            uiFontScale < 1.1
                              ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                              : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                          }`}
                        >
                          보통
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeUiFontScale(1.12)}
                          aria-pressed={uiFontScale >= 1.1}
                          className={`px-2.5 py-1 rounded-[1px] text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                            uiFontScale >= 1.1
                              ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] font-semibold'
                              : 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] font-medium'
                          }`}
                        >
                          크게
                        </button>
                      </div>
                    </div>
                    <span className="h-4 w-px bg-[var(--studio-border)] shrink-0" aria-hidden="true" />
                  </>
                )}

                {onChangeStudioTheme && (
                  <div
                    role="group"
                    aria-label="스튜디오 테마 선택"
                    className="flex items-center gap-1.5 shrink-0"
                  >
                    {STUDIO_THEME_ORDER.map((id) => {
                      const t = STUDIO_THEMES[id];
                      const isSelected = studioThemeId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onChangeStudioTheme(id)}
                          title={`${t.displayName} — ${t.subtitle}`}
                          aria-label={`${t.displayName} 테마`}
                          aria-pressed={isSelected}
                          className={`w-8 h-8 rounded-[2px] flex items-center justify-center transition-all cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
                            isSelected
                              ? 'border border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] ring-1 ring-[var(--studio-accent)]'
                              : 'border border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-[1px] border border-black/20 flex items-center justify-center overflow-hidden"
                            style={{ backgroundColor: t.swatches.bg }}
                            aria-hidden="true"
                          >
                            <span
                              className="w-2 h-2 rounded-[1px]"
                              style={{ backgroundColor: t.swatches.accent }}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {!isGateMode && (
                  <>
                    <span className="h-4 w-px bg-[var(--studio-border)] shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={handleCloseModalOnly}
                      className="min-h-[38px] px-3 py-1.5 -mr-1.5 rounded-[2px] inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title="스튜디오로 돌아가기 (ESC)"
                      aria-label="스튜디오로 돌아가기"
                    >
                      <span className="hidden sm:inline">스튜디오로 돌아가기</span>
                      <X className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                  </>
                )}
              </div>
            </header>

            {/* 2. Main Editorial Cover / Preface Spread */}
            <main className="py-10 sm:py-14 lg:py-16 space-y-14 lg:space-y-20">
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                {/* Left Column (7 cols): Cover Lead & Primary Entry Actions */}
                <div className="lg:col-span-7">
                  <div
                    className="h-[2px] w-12 bg-[var(--studio-accent)] mb-7"
                    aria-hidden="true"
                  />

                  <p className="text-[13px] font-semibold tracking-[0.04em] text-[var(--studio-accent)] mb-4">
                    PREFACE · 선교 사역 보고 · 설교 프레젠테이션 스튜디오
                  </p>

                  <h1
                    id="welcome-masthead-title"
                    className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.15] text-[var(--studio-ink)] text-balance"
                  >
                    말씀과 사역의 기록을
                    <br />
                    가장 고요한 지면으로.
                  </h1>

                  <p className="mt-6 text-[16px] sm:text-[17px] leading-[1.75] text-[var(--studio-ink-secondary)] max-w-xl font-normal">
                    외부 AI나 네트워크 연결에 의존하지 않고 브라우저만으로 즉시 작동하는 100% 오프라인 에디토리얼 스튜디오입니다. 복잡한 편집 도구를 덜어내고, 16:9 지면의 여백과 명료한 활자만으로 사역의 본질을 전하세요.
                  </p>

                  {/* State-Driven Entry Actions */}
                  {isGateMode ? (
                    hasAccountOrPin ? (
                      <div className="mt-10 space-y-4">
                        <div className="flex flex-wrap items-center gap-3.5">
                          {isPinSet ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRightTab('login');
                                if (loginPin.length === 4) {
                                  void handleVerifyLoginPin(loginPin);
                                } else {
                                  loginPinInputRef.current?.focus();
                                }
                              }}
                              className="min-h-[48px] px-7 py-3.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[15px] font-semibold tracking-[-0.01em] transition-opacity inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Lock className="w-4 h-4" strokeWidth={1.8} />
                              <span>
                                {localAccount?.accountName
                                  ? `${localAccount.accountName} · PIN 로그인`
                                  : 'PIN 입력 후 로그인'}
                              </span>
                              <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleLoginNoPin}
                              className="min-h-[48px] px-7 py-3.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[15px] font-semibold tracking-[-0.01em] transition-opacity inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <LogIn className="w-4 h-4" strokeWidth={1.8} />
                              <span>
                                {localAccount?.accountName
                                  ? `${localAccount.accountName}(으)로 로그인`
                                  : '로컬 계정으로 로그인'}
                              </span>
                              <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                            </button>
                          )}

                          {!isPinSet && (
                            <button
                              type="button"
                              onClick={handleFocusCreateAccount}
                              className={`min-h-[48px] px-6 py-3.5 rounded-[2px] border text-[15px] font-semibold tracking-[-0.01em] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                                rightTab === 'create'
                                  ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                                  : 'border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                              }`}
                            >
                              <UserPlus className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.8} />
                              <span>새 로컬 계정 만들기</span>
                            </button>
                          )}
                        </div>

                        {!isPinSet && onEnterGuest && (
                          <div>
                            <button
                              type="button"
                              onClick={handleEnterGuestMode}
                              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer"
                            >
                              <Compass className="w-4 h-4" strokeWidth={1.7} />
                              <span>게스트로 둘러보기</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-10 flex flex-wrap items-center gap-3.5">
                        <button
                          type="button"
                          onClick={handleFocusCreateAccount}
                          className="min-h-[48px] px-7 py-3.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[15px] font-semibold tracking-[-0.01em] transition-opacity inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <UserPlus className="w-4 h-4" strokeWidth={1.8} />
                          <span>로컬 계정 만들기</span>
                          <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                        </button>

                        {onEnterGuest && (
                          <button
                            type="button"
                            onClick={handleEnterGuestMode}
                            className="min-h-[48px] px-6 py-3.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-[15px] font-semibold tracking-[-0.01em] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Compass className="w-4 h-4 text-[var(--studio-ink-secondary)]" strokeWidth={1.8} />
                            <span>게스트로 둘러보기</span>
                          </button>
                        )}
                      </div>
                    )
                  ) : (
                    <div className="mt-10 flex flex-wrap items-center gap-3.5">
                      <button
                        type="button"
                        onClick={handleCloseModalOnly}
                        className="min-h-[48px] px-7 py-3.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[15px] font-semibold tracking-[-0.01em] transition-opacity inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>스튜디오로 돌아가기</span>
                        <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          handleCloseModalOnly();
                          onOpenVaultSetup();
                        }}
                        className="min-h-[48px] px-6 py-3.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-[15px] font-semibold tracking-[-0.01em] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <UserCheck className="w-4 h-4 text-[var(--studio-accent)]" strokeWidth={1.8} />
                        <span>내 계정 관리</span>
                      </button>
                    </div>
                  )}

                  {/* Quiet Browser-Only Assurance Line */}
                  <p className="mt-6 text-[14px] font-medium text-[var(--studio-ink-muted)] leading-[1.7] max-w-xl">
                    {hasAccountOrPin
                      ? `이 브라우저에 '${localAccount?.accountName || '로컬 스튜디오'}' 로컬 계정이 보관되어 있습니다.${
                          isPinSet
                            ? ' (4자리 SHA-256 PIN 잠금 활성 · 로그인 후 편집을 이어갈 수 있습니다)'
                            : ' (클릭 한 번으로 바로 로그인하거나 새 로컬 계정을 만들 수 있습니다)'
                        }`
                      : '로컬 계정은 서버 가입 없이 현재 브라우저에만 저장되는 개인 사역 프로필입니다. 계정을 만들거나 게스트 미리보기로 바로 시작할 수 있습니다.'}
                  </p>
                </div>

                {/* Right Column (5 cols): Local Account / Login Panel Only */}
                <aside className="lg:col-span-5 border-t border-[var(--studio-border)] lg:border-t-0">
                  <div className="pt-8 lg:pt-0 lg:border-t lg:border-[var(--studio-border)]">
                    {/* Hairline Panel Header / Tab Bar */}
                    {hasAccountOrPin && !isPinSet && isGateMode ? (
                      <div
                        role="tablist"
                        aria-label="로컬 계정 로그인 및 생성"
                        className="flex items-center justify-between gap-4 lg:pt-4 border-b border-[var(--studio-border)]"
                      >
                        <div className="flex items-center gap-6">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={rightTab === 'login'}
                            onClick={() => {
                              setLoginError('');
                              setRightTab('login');
                            }}
                            className={`pb-3.5 text-[15px] font-semibold tracking-[-0.01em] border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                              rightTab === 'login'
                                ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                                : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                            }`}
                          >
                            로그인
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={rightTab === 'create'}
                            onClick={handleFocusCreateAccount}
                            className={`pb-3.5 text-[15px] font-semibold tracking-[-0.01em] border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                              rightTab === 'create'
                                ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                                : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                            }`}
                          >
                            새 계정
                          </button>
                        </div>

                        <span className="hidden sm:inline pb-3.5 text-[13px] font-medium text-[var(--studio-ink-muted)] truncate shrink-0">
                          {rightTab === 'login' ? 'Local Session' : 'Browser Local'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-4 lg:pt-4 pb-3.5 border-b border-[var(--studio-border)]">
                        <span className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--studio-ink)]">
                          {hasAccountOrPin
                            ? isPinSet && isGateMode
                              ? '로그인 (PIN)'
                              : '로컬 계정 정보'
                            : '로컬 계정 만들기'}
                        </span>
                        <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] truncate shrink-0">
                          {hasAccountOrPin ? 'Local Session' : 'Browser Local'}
                        </span>
                      </div>
                    )}

                    {/* Panel 1: Existing Local Account Login / PIN Verification */}
                    {rightTab === 'login' && hasAccountOrPin && (
                      <div className="pt-5 space-y-5">
                        <div className="pb-4 border-b border-[var(--studio-border)] space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-[var(--studio-accent)]">
                            <span className="inline-flex items-center gap-1.5">
                              {isPinSet ? (
                                <Lock className="w-4 h-4 shrink-0" />
                              ) : (
                                <HardDrive className="w-4 h-4 shrink-0" />
                              )}
                              <span>
                                {isPinSet
                                  ? 'LOCAL SESSION · PIN 보호 활성'
                                  : 'BROWSER LOCAL ACCOUNT'}
                              </span>
                            </span>
                            <span className="text-[var(--studio-ink-muted)] font-medium">
                              브라우저 전용
                            </span>
                          </div>

                          <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--studio-ink)]">
                            {localAccount?.accountName || '로컬 스튜디오 계정'}
                          </h3>
                          {localAccount?.missionLabel && (
                            <p className="text-[15px] font-medium text-[var(--studio-ink-secondary)]">
                              {localAccount.missionLabel}
                            </p>
                          )}
                        </div>

                        {isGateMode ? (
                          isPinSet ? (
                            <div className="space-y-4">
                              {/* Accessible hidden numeric input + 4 clean hairline digit boxes */}
                              <div
                                onClick={() => loginPinInputRef.current?.focus()}
                                className="cursor-text space-y-2.5"
                              >
                                <div className="flex items-center justify-between text-[13px] font-medium text-[var(--studio-ink-secondary)]">
                                  <span>4자리 잠금 PIN 입력</span>
                                  <span className="text-[var(--studio-ink-muted)] font-mono font-medium">
                                    SHA-256
                                  </span>
                                </div>

                                <input
                                  ref={loginPinInputRef}
                                  type="password"
                                  inputMode="numeric"
                                  maxLength={4}
                                  value={loginPin}
                                  onChange={(e) => {
                                    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
                                    setLoginPin(cleaned);
                                    setLoginError('');
                                    if (cleaned.length === 4) {
                                      void handleVerifyLoginPin(cleaned);
                                    }
                                  }}
                                  aria-label="4자리 잠금 PIN 입력"
                                  className="sr-only"
                                />

                                <motion.div
                                  animate={shakePin ? { x: [-8, 8, -6, 6, 0] } : {}}
                                  transition={{ duration: 0.3 }}
                                  className="grid grid-cols-4 gap-2.5"
                                >
                                  {[0, 1, 2, 3].map((idx) => {
                                    const filled = idx < loginPin.length;
                                    const isCurrent = idx === loginPin.length;
                                    return (
                                      <div
                                        key={idx}
                                        className={`h-12 rounded-[2px] border flex items-center justify-center transition-colors ${
                                          loginError
                                            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]'
                                            : filled
                                            ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-alt)]'
                                            : isCurrent
                                            ? 'border-[var(--studio-border-strong)] bg-[var(--studio-surface)]'
                                            : 'border-[var(--studio-border)] bg-[var(--studio-surface)]'
                                        }`}
                                      >
                                        <div
                                          className={`w-2.5 h-2.5 rounded-full transition-transform duration-150 ${
                                            filled
                                              ? 'bg-[var(--studio-ink)] scale-100'
                                              : 'bg-[var(--studio-border-strong)] scale-75'
                                          }`}
                                        />
                                      </div>
                                    );
                                  })}
                                </motion.div>
                              </div>

                              {loginError && (
                                <div className="py-2.5 px-3 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] flex items-center gap-2 text-[14px] text-[var(--studio-accent)] font-medium">
                                  <ShieldAlert className="w-4 h-4 shrink-0" />
                                  <span>{loginError}</span>
                                </div>
                              )}

                              {/* Clean Editorial 3x4 Keypad */}
                              <div className="grid grid-cols-3 gap-2">
                                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                                  <button
                                    key={digit}
                                    type="button"
                                    disabled={isVerifyingPin}
                                    onClick={() => handleLoginDigit(digit)}
                                    className="h-11 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] hover:border-[var(--studio-border-strong)] active:bg-[var(--studio-surface-alt)] text-[16px] font-mono font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer"
                                  >
                                    {digit}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  disabled={isVerifyingPin}
                                  onClick={() => {
                                    setLoginPin('');
                                    setLoginError('');
                                    loginPinInputRef.current?.focus();
                                  }}
                                  className="h-11 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                                >
                                  지우기
                                </button>
                                <button
                                  type="button"
                                  disabled={isVerifyingPin}
                                  onClick={() => handleLoginDigit('0')}
                                  className="h-11 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] hover:border-[var(--studio-border-strong)] active:bg-[var(--studio-surface-alt)] text-[16px] font-mono font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer"
                                >
                                  0
                                </button>
                                <button
                                  type="button"
                                  disabled={isVerifyingPin}
                                  onClick={handleLoginBackspace}
                                  className="h-11 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                                  aria-label="한 글자 지우기"
                                >
                                  <Delete className="w-4 h-4" />
                                </button>
                              </div>

                              <p className="text-[13px] font-medium leading-[1.6] text-[var(--studio-ink-muted)]">
                                PIN으로 로그인한 뒤 상단 ‘내 계정’에서 계정 정보 수정, PIN 변경 및 해제를 진행할 수 있습니다.
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <p className="text-[15px] leading-[1.65] text-[var(--studio-ink-secondary)]">
                                현재 로컬 계정은 PIN 잠금 없이 바로 로그인할 수 있습니다. 로그인 후 필요하면 ‘내 계정’에서 4자리 PIN 잠금을 추가할 수 있습니다.
                              </p>

                              <div className="flex flex-col gap-2.5">
                                <button
                                  type="button"
                                  onClick={handleLoginNoPin}
                                  className="w-full min-h-[46px] px-4 py-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
                                >
                                  <LogIn className="w-4 h-4" />
                                  <span>
                                    {localAccount?.accountName
                                      ? `'${localAccount.accountName}'으로 로그인`
                                      : '로컬 계정으로 로그인'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={handleFocusCreateAccount}
                                  className="w-full min-h-[44px] px-4 py-2.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  다른 로컬 계정으로 새로 만들기
                                </button>
                              </div>
                            </div>
                          )
                        ) : (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={handleCloseModalOnly}
                              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[15px] font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                            >
                              스튜디오로 돌아가기
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleCloseModalOnly();
                                onOpenVaultSetup();
                              }}
                              className="min-h-[44px] px-4 py-2.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              프로필 · PIN 관리
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Panel 2: Create Local Account Form */}
                    {rightTab === 'create' && (
                      <div className="pt-5">
                        <form onSubmit={handleCreateInlineAccount} className="space-y-4">
                          {hasAccountOrPin && !isPinSet && (
                            <p className="text-[14px] leading-[1.6] text-[var(--studio-ink-secondary)] pb-3 border-b border-[var(--studio-border)]">
                              새 로컬 프로필을 생성하면 기존 로컬 계정 이름({localAccount?.accountName})이 새 정보로 전환됩니다.
                            </p>
                          )}

                          {formError && (
                            <div className="py-2.5 px-3 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] flex items-center gap-2 text-[14px] text-[var(--studio-accent)] font-medium">
                              <ShieldAlert className="w-4 h-4 shrink-0" />
                              <span>{formError}</span>
                            </div>
                          )}

                          <div>
                            <label
                              htmlFor="welcome-account-name-input"
                              className="block text-[14px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5"
                            >
                              계정 · 작성자 이름 <span className="text-[var(--studio-accent)]">*</span>
                            </label>
                            <input
                              id="welcome-account-name-input"
                              ref={accountNameInputRef}
                              type="text"
                              value={accountName}
                              onChange={(e) => setAccountName(e.target.value)}
                              placeholder="예: 김은혜 선교사 · 새벽빛 교회"
                              maxLength={48}
                              className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="welcome-mission-label-input"
                              className="block text-[14px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5"
                            >
                              사역 · 프로젝트 라벨{' '}
                              <span className="text-[var(--studio-ink-muted)] font-medium">(선택)</span>
                            </label>
                            <input
                              id="welcome-mission-label-input"
                              type="text"
                              value={missionLabel}
                              onChange={(e) => setMissionLabel(e.target.value)}
                              placeholder="예: 2026 동남아시아 사역 보고 / 주일 설교"
                              maxLength={64}
                              className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                            />
                          </div>

                          <div className="pt-3 border-t border-[var(--studio-border)] space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 text-[15px] font-medium text-[var(--studio-ink)]">
                                <Lock className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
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
                                className={`px-3 py-1.5 rounded-[2px] border text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
                                  className="w-full text-center tracking-[0.35em] text-[16px] font-mono py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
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
                                  className="w-full text-center tracking-[0.35em] text-[16px] font-mono py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                                />
                              </div>
                            )}

                            <p className="text-[13px] font-medium leading-[1.6] text-[var(--studio-ink-muted)]">
                              모든 정보는 외부 서버 전송 없이 이 기기의 브라우저에만 저장됩니다.
                            </p>
                          </div>

                          <div className="pt-1">
                            <button
                              type="submit"
                              disabled={
                                !accountName.trim() ||
                                (enablePin && (pin.length !== 4 || confirmPin.length !== 4)) ||
                                isSubmitting
                              }
                              className="w-full min-h-[46px] px-4 py-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-[var(--studio-accent-ink)] text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
                            >
                              <Check className="w-4 h-4" />
                              <span>로컬 계정 만들고 시작</span>
                            </button>
                          </div>
                        </form>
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
                      <div className="flex items-center gap-3 text-[14px]">
                        <span className="font-mono font-semibold tabular-nums text-[var(--studio-accent)]">
                          {item.index}
                        </span>
                        <span
                          className="h-px flex-1 bg-[var(--studio-border)]"
                          aria-hidden="true"
                        />
                      </div>

                      <h2 className="text-[19px] font-bold tracking-[-0.02em] leading-[1.4] text-[var(--studio-ink)]">
                        {item.title}
                      </h2>

                      <p className="text-[15px] leading-[1.7] text-[var(--studio-ink-secondary)] font-normal">
                        {item.body}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            </main>

            {/* 4. Minimalist Editorial Magazine Colophon Footer */}
            <EditorialFooter
              onOpenLegalTab={(tab) => {
                if (!isGateMode) {
                  handleCloseModalOnly();
                }
                onOpenLegalNotice?.(tab);
              }}
              onToast={onToast}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
