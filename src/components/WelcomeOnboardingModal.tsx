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
  Sparkles,
  ArrowDown,
} from 'lucide-react';
import { StudioThemeId } from '../utils/studioTheme';
import { ThemeId } from '../types';
import {
  LocalAccountProfile,
  saveLocalAccountProfile,
  setupVaultPin,
  verifyVaultPin,
} from '../utils/vaultCrypto';
import { LegalTabKey } from './LegalNoticeModal';
import { EditorialFooter } from './EditorialFooter';
import {
  CURATED_PREVIEW_THEME_IDS,
  FEATURE_SUMMARY_ITEMS,
  WELCOME_IVORY_SHELL_VARS,
  WelcomeLiveSlidePreview,
  resolveSlidePreviewTheme,
} from './onboarding/WelcomeLiveSlidePreview';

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
type FooterModalKind = 'features' | null;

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
  localAccount = null,
  isPinSet = false,
}) => {
  const hasAccountOrPin = Boolean(localAccount) || isPinSet;
  const isGateMode = mode === 'gate';

  const getDefaultTab = useCallback((): PrefacePanelTab => {
    if (hasAccountOrPin) return 'login';
    return 'create';
  }, [hasAccountOrPin]);

  const [rightTab, setRightTab] = useState<PrefacePanelTab>(getDefaultTab);
  const [activeFooterModal, setActiveFooterModal] = useState<FooterModalKind>(null);
  const [previewThemeId, setPreviewThemeId] = useState<ThemeId>('sacred-ivory');
  const [previewSlideIdx, setPreviewSlideIdx] = useState<number>(0);

  const previewThemes = CURATED_PREVIEW_THEME_IDS.map((id) => resolveSlidePreviewTheme(id));
  const activePreviewTheme =
    previewThemes.find((t) => t.id === previewThemeId) || previewThemes[0];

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
  const [showKeypad, setShowKeypad] = useState<boolean>(false);
  const [isPinInputFocused, setIsPinInputFocused] = useState<boolean>(false);
  const [showFirstTimeCreateForm, setShowFirstTimeCreateForm] = useState<boolean>(false);
  const [isPreviewHidden, setIsPreviewHidden] = useState<boolean>(false);

  const accountNameInputRef = useRef<HTMLInputElement>(null);
  const loginPinInputRef = useRef<HTMLInputElement>(null);
  const keypadPopoverRef = useRef<HTMLDivElement>(null);
  const keypadToggleRef = useRef<HTMLButtonElement>(null);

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
    setShowKeypad(false);
    setShowFirstTimeCreateForm(false);
    setIsPreviewHidden(false);
    setPreviewSlideIdx(0);
    setActiveFooterModal(null);
  }, [isOpen, isGateMode, hasAccountOrPin, localAccount, getDefaultTab]);

  useEffect(() => {
    if (!isOpen || !isGateMode || !hasAccountOrPin || !isPinSet || rightTab !== 'login') return;
    if (activeFooterModal !== null) return;
    // Immediate focus on mount/frame so returning users can type 4 digits right away
    loginPinInputRef.current?.focus();
    const rafId = window.requestAnimationFrame(() => {
      loginPinInputRef.current?.focus();
    });
    const timer = window.setTimeout(() => {
      loginPinInputRef.current?.focus();
    }, 40);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, [isOpen, isGateMode, hasAccountOrPin, isPinSet, rightTab, activeFooterModal]);

  useEffect(() => {
    if (!isOpen || !requestedTab) return;
    if (requestedTab === 'create' && isPinSet && isGateMode) {
      setRightTab('login');
      setLoginError('보안을 위해 먼저 4자리 비밀번호로 잠금을 해제한 뒤 계정을 변경해 주세요.');
    } else {
      setRightTab(requestedTab);
      if (requestedTab === 'create') {
        setShowFirstTimeCreateForm(true);
        setTimeout(() => accountNameInputRef.current?.focus(), 60);
      }
    }
    onRequestedTabHandled?.();
  }, [isOpen, requestedTab, isPinSet, isGateMode, onRequestedTabHandled]);

  const markOnboardingSeen = useCallback(() => {
    try {
      localStorage.setItem('reportm_welcome_completed', 'true');
      localStorage.setItem('reportm_has_seen_onboarding', 'true');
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
    setShowKeypad(false);
    setLoginPin('');
    setLoginError('');
    onEnterGuest?.();
  }, [onEnterGuest]);

  const handleVerifyLoginPin = useCallback(
    async (entered: string) => {
      if (isVerifyingPin || entered.length !== 4) return;
      setIsVerifyingPin(true);
      setLoginError('');
      try {
        const isValid = await verifyVaultPin(entered);
        if (isValid) {
          markOnboardingSeen();
          setShowKeypad(false);
          setLoginPin('');
          if (onLoginExistingAccount) {
            onLoginExistingAccount();
          } else {
            onClose();
          }
        } else {
          setShakePin(true);
          setLoginError('비밀번호가 일치하지 않습니다. 다시 확인해 주세요.');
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
    setShowFirstTimeCreateForm(true);
    setTimeout(() => accountNameInputRef.current?.focus(), 60);
  }, [hasAccountOrPin, isPinSet]);

  const handleCreateInlineAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = accountName.trim();
    if (!trimmedName) {
      setFormError('작성자 또는 계정 이름을 입력해 주세요.');
      return;
    }

    if (enablePin) {
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        setFormError('잠금 비밀번호는 4자리 숫자여야 합니다.');
        return;
      }
      if (pin !== confirmPin) {
        setFormError('확인용 비밀번호가 일치하지 않습니다.');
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
          ? `'${trimmedName}' 계정과 4자리 잠금 비밀번호가 이 브라우저에 저장되었습니다.`
          : `'${trimmedName}' 계정이 이 브라우저에 저장되었습니다.`,
        '계정 생성 완료'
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

  const handleOpenLegalFromFooter = (tab: LegalTabKey) => {
    setActiveFooterModal(null);
    if (!isGateMode) {
      handleCloseModalOnly();
    }
    onOpenLegalNotice?.(tab);
  };

  const handleScrollToFooter = () => {
    document.getElementById('colophon-footer')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeFooterModal !== null) {
          e.preventDefault();
          e.stopPropagation();
          setActiveFooterModal(null);
          return;
        }
        if (isGateMode && isPinSet && rightTab === 'login') {
          if (showKeypad) {
            e.preventDefault();
            e.stopPropagation();
            setShowKeypad(false);
            loginPinInputRef.current?.focus();
          } else if (loginPin.length > 0 || loginError) {
            e.preventDefault();
            setLoginPin('');
            setLoginError('');
            loginPinInputRef.current?.focus();
          }
          return;
        }
        if (!isGateMode) {
          e.preventDefault();
          handleCloseModalOnly();
          return;
        }
      }

      if (activeFooterModal === null && isGateMode && rightTab === 'login' && isPinSet) {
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
    loginError,
    showKeypad,
    activeFooterModal,
    handleCloseModalOnly,
    handleLoginDigit,
    handleLoginBackspace,
    handleVerifyLoginPin,
  ]);

  useEffect(() => {
    if (!showKeypad) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        keypadPopoverRef.current?.contains(target) ||
        keypadToggleRef.current?.contains(target)
      ) {
        return;
      }
      setShowKeypad(false);
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [showKeypad]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          style={WELCOME_IVORY_SHELL_VARS}
          className={`fixed inset-0 ${
            isGateMode ? 'z-30' : 'z-50'
          } bg-[var(--studio-bg)] text-[var(--studio-ink)] font-[family-name:var(--font-editorial-sans)] overflow-y-auto scroll-smooth`}
          role={isGateMode ? 'region' : 'dialog'}
          aria-modal={isGateMode ? undefined : true}
          aria-labelledby="welcome-masthead-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-14 flex flex-col"
          >
            <div className="min-h-screen flex flex-col justify-between">
            {/* 1. Minimal Single-Row Header */}
            <header className="h-14 flex items-center justify-between gap-4 border-b border-[rgba(28,25,23,0.12)] shrink-0">
              <span className="text-[18px] font-bold tracking-[-0.03em] text-[var(--studio-ink)] whitespace-nowrap shrink-0">
                Report M
              </span>

              {!isGateMode && (
                <button
                  type="button"
                  onClick={handleCloseModalOnly}
                  className="min-h-[36px] px-3 py-1.5 -mr-2 rounded-[2px] inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-alt)]/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="스튜디오로 돌아가기 (ESC)"
                  aria-label="스튜디오로 돌아가기"
                >
                  <span className="hidden sm:inline">스튜디오로 돌아가기</span>
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              )}
            </header>

            {/* 2. Main Desktop Split Body (lg:grid-cols-12, vertically centered) */}
            <main className="flex-1 min-h-0 py-8 lg:py-4 flex items-center">
              <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-14 items-center">
                {/* Left Column (lg:col-span-5): Headline, 2-line Description, Account/PIN Entry */}
                <section className="lg:col-span-5 flex flex-col justify-center min-w-0">
                  <div
                    className="h-[2px] w-10 bg-[var(--studio-accent)] mb-4 lg:mb-5"
                    aria-hidden="true"
                  />

                  <h1
                    id="welcome-masthead-title"
                    className="text-3xl sm:text-4xl lg:text-[36px] xl:text-[42px] font-bold tracking-[-0.03em] leading-[1.18] text-[var(--studio-ink)] text-balance"
                  >
                    말씀과 사역의 기록을
                    <br />
                    가장 고요한 지면으로.
                  </h1>

                  <p className="mt-3 text-[14.5px] xl:text-[15px] leading-[1.6] text-[var(--studio-ink-secondary)] max-w-md font-normal line-clamp-2">
                    외부 AI나 서버 연결 없이 브라우저에서 즉시 작동하는 오프라인 스튜디오. 16:9 여백과 명료한 활자만으로 사역의 본질을 전하세요.
                  </p>

                  {/* Account / PIN Entry Area */}
                  <div className="mt-5 lg:mt-6 pt-5 border-t border-[rgba(28,25,23,0.12)]">
                    {/* Case 1: Gate Mode with PIN Lock Active (Keyboard-First) */}
                    {isGateMode && hasAccountOrPin && isPinSet && (
                      <div className="space-y-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[var(--studio-ink-muted)]">
                            <span className="inline-flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-[var(--studio-ink)] shrink-0" />
                              <span>이 브라우저에 안전하게 보관됨</span>
                            </span>
                          </div>
                          <p className="text-[17px] font-bold tracking-[-0.02em] text-[var(--studio-ink)] truncate">
                            {localAccount?.accountName || '내 작업 공간'}
                            {localAccount?.missionLabel && (
                              <span className="ml-2 text-[13.5px] font-medium text-[var(--studio-ink-muted)]">
                                · {localAccount.missionLabel}
                              </span>
                            )}
                          </p>
                        </div>

                        {/* Hidden keyboard input + 4 minimal digit boxes + Floating Popover Keypad */}
                        <div className="relative max-w-[280px]">
                          <AnimatePresence>
                            {showKeypad && (
                              <motion.div
                                ref={keypadPopoverRef}
                                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                                role="dialog"
                                aria-label="4자리 비밀번호 숫자 키패드"
                                className="absolute bottom-full left-0 mb-2.5 z-30 w-[236px] rounded-[2px] border border-[rgba(28,25,23,0.22)] bg-[var(--studio-bg)] p-3 shadow-[0_16px_36px_-12px_rgba(28,25,23,0.22)]"
                              >
                                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[rgba(28,25,23,0.1)]">
                                  <span className="text-[12px] font-semibold tracking-[-0.01em] text-[var(--studio-ink-secondary)]">
                                    숫자 키패드
                                  </span>
                                  <button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                      setShowKeypad(false);
                                      loginPinInputRef.current?.focus();
                                    }}
                                    aria-label="키패드 닫기"
                                    title="닫기 (ESC)"
                                    className="w-6 h-6 -mr-1 rounded-[2px] inline-flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-alt)] transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="grid grid-cols-3 gap-1.5">
                                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                                    <button
                                      key={digit}
                                      type="button"
                                      disabled={isVerifyingPin}
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() => handleLoginDigit(digit)}
                                      className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.14)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface)] hover:border-[rgba(28,25,23,0.3)] active:bg-[var(--studio-surface-alt)] text-[15px] font-mono tabular-nums font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer disabled:opacity-40"
                                    >
                                      {digit}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    disabled={isVerifyingPin}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                      setLoginPin('');
                                      setLoginError('');
                                      loginPinInputRef.current?.focus();
                                    }}
                                    className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-transparent hover:bg-[var(--studio-surface)] text-[12.5px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
                                  >
                                    지우기
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isVerifyingPin}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleLoginDigit('0')}
                                    className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.14)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface)] hover:border-[rgba(28,25,23,0.3)] active:bg-[var(--studio-surface-alt)] text-[15px] font-mono tabular-nums font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer disabled:opacity-40"
                                  >
                                    0
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isVerifyingPin}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={handleLoginBackspace}
                                    aria-label="Backspace"
                                    title="Backspace"
                                    className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-transparent hover:bg-[var(--studio-surface)] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer disabled:opacity-40"
                                  >
                                    <Delete className="w-4 h-4" />
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <div
                            onClick={() => loginPinInputRef.current?.focus()}
                            className="cursor-text space-y-2"
                          >
                            <div className="flex items-center justify-between text-[13px]">
                              <label
                                htmlFor="welcome-pin-input"
                                className="font-medium text-[var(--studio-ink-secondary)] cursor-pointer"
                              >
                                4자리 비밀번호로 잠금 해제
                              </label>
                              <span className="text-[12px] text-[var(--studio-ink-muted)]">
                                {isVerifyingPin ? '확인 중…' : '키보드 숫자 바로 입력'}
                              </span>
                            </div>

                            <input
                              id="welcome-pin-input"
                              ref={loginPinInputRef}
                              type="password"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              autoFocus={isOpen && hasAccountOrPin && isPinSet}
                              maxLength={4}
                              value={loginPin}
                              onFocus={() => setIsPinInputFocused(true)}
                              onBlur={() => setIsPinInputFocused(false)}
                              onChange={(e) => {
                                const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
                                setLoginPin(cleaned);
                                setLoginError('');
                                if (cleaned.length === 4) {
                                  void handleVerifyLoginPin(cleaned);
                                }
                              }}
                              aria-label="4자리 비밀번호 입력"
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
                                        ? 'border-[var(--studio-danger)] bg-[var(--studio-danger)]/5'
                                        : filled
                                        ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-alt)]'
                                        : isCurrent && isPinInputFocused
                                        ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]/20 bg-[var(--studio-surface-elevated)]'
                                        : isCurrent
                                        ? 'border-[rgba(28,25,23,0.35)] bg-[var(--studio-surface-elevated)]'
                                        : 'border-[rgba(28,25,23,0.15)] bg-[var(--studio-surface-elevated)]'
                                    }`}
                                  >
                                    {filled ? (
                                      <div className="w-2.5 h-2.5 rounded-full bg-[var(--studio-accent)] transition-transform duration-150 scale-100" />
                                    ) : isCurrent && isPinInputFocused ? (
                                      <div className="w-px h-5 bg-[var(--studio-accent)]/70" />
                                    ) : (
                                      <div className="w-1.5 h-1.5 rounded-full bg-[rgba(28,25,23,0.18)]" />
                                    )}
                                  </div>
                                );
                              })}
                            </motion.div>
                          </div>
                        </div>

                        {loginError && (
                          <div className="py-2 px-3 border border-[var(--studio-danger)]/30 bg-[var(--studio-danger)]/5 rounded-[2px] flex items-center gap-2 text-[13px] text-[var(--studio-danger)] font-medium max-w-sm">
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            <span>{loginError}</span>
                          </div>
                        )}

                        {/* Subtle Keypad Toggle + Guest Sandbox Entry */}
                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 pt-0.5">
                          <button
                            ref={keypadToggleRef}
                            type="button"
                            onClick={() => {
                              setShowKeypad((prev) => !prev);
                              loginPinInputRef.current?.focus();
                            }}
                            aria-expanded={showKeypad}
                            aria-haspopup="dialog"
                            className="text-[12.5px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {showKeypad ? '키패드 닫기' : '키패드로 입력'}
                          </button>
                          {onEnterGuest && (
                            <>
                              <span aria-hidden="true" className="text-[var(--studio-ink-muted)] text-[12px]">·</span>
                              <button
                                type="button"
                                onClick={handleEnterGuestMode}
                                className="text-[12.5px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                게스트로 둘러보기
                              </button>
                            </>
                          )}
                          {loginPin.length > 0 && (
                            <>
                              <span aria-hidden="true" className="text-[var(--studio-ink-muted)] text-[12px]">·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setLoginPin('');
                                  setLoginError('');
                                  loginPinInputRef.current?.focus();
                                }}
                                className="text-[12.5px] font-medium text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                모두 지우기
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Case 2: Gate Mode without PIN (Existing No-PIN Account OR First-Time Visitor) */}
                    {isGateMode && !isPinSet && (
                      <div className="space-y-4">
                        {rightTab === 'login' && hasAccountOrPin ? (
                          <div className="space-y-4">
                            <div className="p-3.5 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-[var(--studio-surface)]/70 space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[var(--studio-ink-muted)]">
                                <span className="inline-flex items-center gap-1.5">
                                  <HardDrive className="w-3.5 h-3.5 text-[var(--studio-ink)]" />
                                  <span>이 브라우저에 안전하게 보관됨</span>
                                </span>
                                <span>잠금 없이 바로 열기</span>
                              </div>
                              <p className="text-[17px] font-bold tracking-[-0.02em] text-[var(--studio-ink)]">
                                {localAccount?.accountName || '내 작업 공간'}
                              </p>
                              {localAccount?.missionLabel && (
                                <p className="text-[13.5px] text-[var(--studio-ink-secondary)]">
                                  {localAccount.missionLabel}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              autoFocus
                              onClick={handleLoginNoPin}
                              className="w-full min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                            >
                              <LogIn className="w-4 h-4 shrink-0" />
                              <span className="truncate">
                                {localAccount?.accountName
                                  ? `${localAccount.accountName}(으)로 시작하기`
                                  : '스튜디오로 들어가기'}
                              </span>
                              <ArrowRight className="w-4 h-4 shrink-0" />
                            </button>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[var(--studio-ink-muted)]">
                              <button
                                type="button"
                                onClick={handleFocusCreateAccount}
                                className="hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                새 계정 만들기
                              </button>
                              {onEnterGuest && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <button
                                    type="button"
                                    onClick={handleEnterGuestMode}
                                    className="inline-flex items-center gap-1 hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <Compass className="w-3.5 h-3.5" />
                                    <span>게스트로 둘러보기</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ) : !hasAccountOrPin && !showFirstTimeCreateForm ? (
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                              {onEnterGuest ? (
                                <button
                                  type="button"
                                  onClick={handleEnterGuestMode}
                                  className="flex-1 min-h-[46px] px-5 py-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                                >
                                  <span>로컬 스튜디오 시작하기</span>
                                  <ArrowRight className="w-4 h-4 shrink-0" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={handleFocusCreateAccount}
                                  className="flex-1 min-h-[46px] px-5 py-3 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                                >
                                  <span>계정 만들기</span>
                                  <ArrowRight className="w-4 h-4 shrink-0" />
                                </button>
                              )}

                              {onEnterGuest && (
                                <button
                                  type="button"
                                  onClick={handleFocusCreateAccount}
                                  className="min-h-[46px] px-5 py-3 rounded-[2px] border border-[rgba(28,25,23,0.24)] bg-transparent hover:bg-[var(--studio-surface)] text-[var(--studio-ink)] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <UserPlus className="w-4 h-4 text-[var(--studio-ink-secondary)] shrink-0" />
                                  <span>계정 만들기</span>
                                </button>
                              )}
                            </div>

                            <p className="text-[13px] leading-[1.6] text-[var(--studio-ink-muted)]">
                              가입이나 로그인 없이 바로 시작할 수 있으며, 원할 때 브라우저 전용 계정과 4자리 잠금 비밀번호를 설정할 수 있습니다.
                            </p>
                          </div>
                        ) : (
                          <form onSubmit={handleCreateInlineAccount} className="space-y-3">
                            {hasAccountOrPin && (
                              <p className="text-[12.5px] text-[var(--studio-ink-muted)]">
                                새 계정을 만들면 기존 이름({localAccount?.accountName})이 새 정보로 바뀝니다.
                              </p>
                            )}

                            {formError && (
                              <div className="py-2 px-3 border border-[var(--studio-danger)]/30 bg-[var(--studio-danger)]/5 rounded-[2px] flex items-center gap-2 text-[13px] text-[var(--studio-danger)] font-medium">
                                <ShieldAlert className="w-4 h-4 shrink-0" />
                                <span>{formError}</span>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
                              <div>
                                <label
                                  htmlFor="welcome-account-name-input"
                                  className="block text-[12.5px] font-semibold text-[var(--studio-ink-secondary)] mb-1"
                                >
                                  작성자 · 계정 이름 <span className="text-[var(--studio-danger)]">*</span>
                                </label>
                                <input
                                  id="welcome-account-name-input"
                                  ref={accountNameInputRef}
                                  type="text"
                                  value={accountName}
                                  onChange={(e) => setAccountName(e.target.value)}
                                  placeholder="예: 김은혜 선교사"
                                  maxLength={48}
                                  className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[var(--studio-surface-elevated)] text-[14px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="welcome-mission-label-input"
                                  className="block text-[12.5px] font-semibold text-[var(--studio-ink-secondary)] mb-1"
                                >
                                  사역 · 보고서 라벨{' '}
                                  <span className="text-[var(--studio-ink-muted)] font-normal">(선택)</span>
                                </label>
                                <input
                                  id="welcome-mission-label-input"
                                  type="text"
                                  value={missionLabel}
                                  onChange={(e) => setMissionLabel(e.target.value)}
                                  placeholder="예: 2026 사역 보고"
                                  maxLength={64}
                                  className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[var(--studio-surface-elevated)] text-[14px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                                />
                              </div>
                            </div>

                            <div className="pt-2 border-t border-[rgba(28,25,23,0.1)] space-y-2.5">
                              <div className="flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--studio-ink)]">
                                  <Lock className="w-3.5 h-3.5 text-[var(--studio-ink-secondary)] shrink-0" />
                                  <span>4자리 잠금 비밀번호 설정 (선택)</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEnablePin((prev) => !prev);
                                    setPin('');
                                    setConfirmPin('');
                                    setFormError('');
                                  }}
                                  className={`px-2.5 py-1 rounded-[2px] border text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    enablePin
                                      ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                                      : 'bg-transparent border-[rgba(28,25,23,0.2)] text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface)]'
                                  }`}
                                >
                                  {enablePin ? '잠금 사용' : '나중에'}
                                </button>
                              </div>

                              {enablePin && (
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={pin}
                                    onChange={(e) =>
                                      setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                                    }
                                    placeholder="4자리 숫자"
                                    aria-label="4자리 잠금 비밀번호"
                                    className="w-full text-center tracking-[0.3em] text-[14px] font-mono py-2 px-3 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[var(--studio-surface-elevated)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                                  />
                                  <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={confirmPin}
                                    onChange={(e) =>
                                      setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                                    }
                                    placeholder="비밀번호 확인"
                                    aria-label="잠금 비밀번호 확인"
                                    className="w-full text-center tracking-[0.3em] text-[14px] font-mono py-2 px-3 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[var(--studio-surface-elevated)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] transition-colors"
                                  />
                                </div>
                              )}
                            </div>

                            <div className="pt-1 space-y-2.5">
                              <button
                                type="submit"
                                disabled={
                                  !accountName.trim() ||
                                  (enablePin && (pin.length !== 4 || confirmPin.length !== 4)) ||
                                  isSubmitting
                                }
                                className="w-full min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-[var(--studio-accent-ink)] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-4 h-4 shrink-0" />
                                <span>계정 만들고 시작하기</span>
                              </button>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[var(--studio-ink-muted)]">
                                {hasAccountOrPin ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFormError('');
                                      setRightTab('login');
                                    }}
                                    className="hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    기존 계정으로 로그인
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFormError('');
                                      setShowFirstTimeCreateForm(false);
                                    }}
                                    className="hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    이전으로 돌아가기
                                  </button>
                                )}
                                {onEnterGuest && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <button
                                      type="button"
                                      onClick={handleEnterGuestMode}
                                      className="inline-flex items-center gap-1 hover:text-[var(--studio-ink)] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      <Compass className="w-3.5 h-3.5" />
                                      <span>로컬 스튜디오 바로 시작</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </form>
                        )}
                      </div>
                    )}

                    {/* Case 3: Modal Mode (Opened from Workspace) */}
                    {!isGateMode && (
                      <div className="space-y-4">
                        {hasAccountOrPin ? (
                          <div className="p-3.5 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-[var(--studio-surface)]/70 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[var(--studio-ink-muted)]">
                              <span className="inline-flex items-center gap-1.5">
                                {isPinSet ? (
                                  <Lock className="w-3.5 h-3.5 text-[var(--studio-ink)]" />
                                ) : (
                                  <HardDrive className="w-3.5 h-3.5 text-[var(--studio-ink)]" />
                                )}
                                <span>이 브라우저에 안전하게 보관됨</span>
                              </span>
                              <span>{isPinSet ? '비밀번호 잠금 중' : '잠금 없음'}</span>
                            </div>
                            <p className="text-[17px] font-bold tracking-[-0.02em] text-[var(--studio-ink)]">
                              {localAccount?.accountName || '내 작업 공간'}
                            </p>
                            {localAccount?.missionLabel && (
                              <p className="text-[13.5px] text-[var(--studio-ink-secondary)]">
                                {localAccount.missionLabel}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-[14px] leading-[1.6] text-[var(--studio-ink-secondary)]">
                            현재 게스트 상태로 열려 있습니다. 원할 때 계정을 만들어 사역 프로필과 4자리 잠금 비밀번호를 설정할 수 있습니다.
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={handleCloseModalOnly}
                            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                          >
                            <span>스튜디오로 돌아가기</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleCloseModalOnly();
                              onOpenVaultSetup();
                            }}
                            className="min-h-[44px] px-4 py-2.5 rounded-[2px] border border-[rgba(28,25,23,0.24)] bg-transparent hover:bg-[var(--studio-surface)] text-[var(--studio-ink)] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {hasAccountOrPin ? (
                              <UserCheck className="w-4 h-4 text-[var(--studio-ink-secondary)]" />
                            ) : (
                              <UserPlus className="w-4 h-4 text-[var(--studio-ink-secondary)]" />
                            )}
                            <span>{hasAccountOrPin ? '내 계정 관리' : '계정 만들기'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Right Column (lg:col-span-7): 16:9 Live Interactive Slide Preview */}
                <WelcomeLiveSlidePreview
                  previewThemes={previewThemes}
                  activePreviewTheme={activePreviewTheme}
                  previewSlideIdx={previewSlideIdx}
                  isGateMode={isGateMode}
                  hasAccountOrPin={hasAccountOrPin}
                  isPreviewHidden={isPreviewHidden}
                  onSelectTheme={setPreviewThemeId}
                  onChangeSlideIdx={setPreviewSlideIdx}
                  onToggleHidden={setIsPreviewHidden}
                  onRestorePinFocus={() => {
                    if (isGateMode && isPinSet && rightTab === 'login') {
                      loginPinInputRef.current?.focus();
                    }
                  }}
                />
              </div>
            </main>

            {/* 3. Slim Hero Bottom Seam (Quick jump to inline footer) */}
            <div
              aria-label="Report M 하단 바로가기"
              className="py-3 lg:h-12 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-6 gap-y-2 border-t border-[rgba(28,25,23,0.12)] shrink-0 text-[13px] font-medium text-[var(--studio-ink-muted)]"
            >
              <span className="whitespace-nowrap">
                Report M · K-WAVE MISSION · 100% 오프라인 로컬 저장
              </span>

              <div className="flex items-center gap-5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setActiveFooterModal((prev) => (prev === 'features' ? null : 'features'))
                  }
                  aria-expanded={activeFooterModal === 'features'}
                  className="hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  기능 안내
                </button>
                <button
                  type="button"
                  onClick={handleScrollToFooter}
                  className="inline-flex items-center gap-1 hover:text-[var(--studio-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>단체정보 · 법적고지 · 관련 사이트</span>
                  <ArrowDown className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                </button>
              </div>
            </div>
            </div>

            {/* 4. Full Editorial Footer (Always visible in DOM for users & Google SEO) */}
            <EditorialFooter
              id="colophon-footer"
              onToast={onToast}
              onOpenLegalTab={onOpenLegalNotice ? handleOpenLegalFromFooter : undefined}
            />
          </motion.div>

          {/* Lightweight Modal for 기능 안내 */}
          <AnimatePresence>
            {activeFooterModal === 'features' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-50 bg-[rgba(28,25,23,0.42)] flex items-end sm:items-center justify-center p-4 sm:p-6"
                onClick={() => setActiveFooterModal(null)}
              >
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.99 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  role="dialog"
                  aria-modal="true"
                  aria-label="기능 안내"
                  className="w-full max-w-xl bg-[var(--studio-bg)] border border-[rgba(28,25,23,0.18)] rounded-[2px] shadow-[0_24px_56px_-18px_rgba(28,25,23,0.22)] text-[var(--studio-ink)] overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Popover Header */}
                  <div className="px-6 py-4 border-b border-[rgba(28,25,23,0.12)] flex items-center justify-between gap-4 bg-[var(--studio-surface)]/60">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[var(--studio-ink)]" strokeWidth={1.8} />
                      <h3 className="text-[16px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                        기능 안내
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveFooterModal(null)}
                      className="w-8 h-8 rounded-[2px] inline-flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-alt)] transition-colors cursor-pointer"
                      aria-label="닫기"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Popover Content */}
                  <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                    {FEATURE_SUMMARY_ITEMS.map((item) => (
                      <article
                        key={item.index}
                        className="pb-4 last:pb-0 border-b last:border-b-0 border-[rgba(28,25,23,0.1)] space-y-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--studio-ink-muted)]">
                            {item.index}
                          </span>
                          <h4 className="text-[15.5px] font-bold tracking-[-0.015em] text-[var(--studio-ink)]">
                            {item.title}
                          </h4>
                        </div>
                        <ul className="space-y-1 pl-6 text-[13.5px] leading-[1.6] text-[var(--studio-ink-secondary)] list-disc marker:text-[var(--studio-ink-muted)]">
                          {item.bullets.map((bullet, bIdx) => (
                            <li key={bIdx}>{bullet}</li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
