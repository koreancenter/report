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
  Copy,
  Building2,
  Sparkles,
  FileText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { StudioThemeId, isLightHex } from '../utils/studioTheme';
import { ThemeId, SlideTheme } from '../types';
import { SLIDE_THEMES } from '../exporter';
import {
  LocalAccountProfile,
  saveLocalAccountProfile,
  setupVaultPin,
  verifyVaultPin,
} from '../utils/vaultCrypto';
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
type FooterModalKind = 'features' | 'org' | null;

const CURATED_PREVIEW_THEME_IDS: ThemeId[] = [
  'sacred-ivory',
  'sumi-azure',
  'sejong-editorial',
  'sacred-burgundy',
  'forest-sage',
];

function extractTailwindColorValue(token?: string): string | null {
  if (!token) return null;
  const match = token.match(/\[(#?[0-9A-Fa-f]{3,8})\](?:\/(\d{1,3}))?/);
  if (!match) return null;
  const hex = match[1];
  const opacityStr = match[2];
  if (!opacityStr) return hex;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const alpha = Math.max(0, Math.min(1, parseInt(opacityStr, 10) / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface ResolvedSlidePreviewTheme {
  id: ThemeId;
  name: string;
  bg: string;
  text: string;
  muted: string;
  accent: string;
  isDark: boolean;
}

function resolveSlidePreviewTheme(themeId: ThemeId): ResolvedSlidePreviewTheme {
  const fallbackTheme: SlideTheme =
    SLIDE_THEMES['sejong-editorial'] || Object.values(SLIDE_THEMES)[0];
  const theme: SlideTheme = SLIDE_THEMES[themeId] || fallbackTheme;

  const bg = theme.previewColors?.bg || extractTailwindColorValue(theme.bg) || '#FAF7F0';
  const text = theme.previewColors?.text || extractTailwindColorValue(theme.text) || '#2A2723';
  const accent =
    theme.previewColors?.accent ||
    theme.accentHex ||
    extractTailwindColorValue(theme.accent) ||
    '#B45309';
  const isDark = !isLightHex(bg);
  const muted =
    extractTailwindColorValue(theme.muted) ||
    (isDark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(28, 25, 23, 0.62)');

  return {
    id: theme.id,
    name: theme.name,
    bg,
    text,
    muted,
    accent,
    isDark,
  };
}

const FEATURE_SUMMARY_ITEMS = [
  {
    index: '01',
    title: '로컬 우선 오프라인',
    bullets: [
      '외부 서버나 AI 연결 없이 브라우저만으로 즉시 실행 및 편집',
      '모든 원고와 설정은 현재 기기의 로컬 저장소에만 안전하게 보관',
    ],
  },
  {
    index: '02',
    title: '16:9 에디토리얼 프레이밍',
    bullets: [
      '여백과 활자 중심의 16:9 와이드 슬라이드 레이아웃',
      '말씀 인용, 사역 지표, 현장 도판을 매거진 지면처럼 선명하게 구성',
    ],
  },
  {
    index: '03',
    title: '링크 공유 및 암호화 내보내기',
    bullets: [
      '별도 가입 없이 kwavemission.org 웹 링크로 간편하게 공유',
      '열람 비밀번호 잠금이 적용된 단일 HTML 및 인쇄용 PDF 내보내기 지원',
    ],
  },
];

const LEGAL_MENU_ITEMS: { tab: LegalTabKey; label: string }[] = [
  { tab: 'privacy', label: '개인정보처리방침' },
  { tab: 'terms', label: '이용약관' },
  { tab: 'licenses', label: '오픈소스 라이선스' },
  { tab: 'community', label: '커뮤니티 이용 규약' },
  { tab: 'cookies', label: '쿠키 정책' },
];

const RELATED_SITES: { name: string; href: string }[] = [
  { name: '비전트립 플랫폼', href: 'https://visiontrip.kwavemission.org' },
  { name: '디지털 명함', href: 'https://eerum.goguma.app' },
  { name: 'AI Podium', href: 'https://aipodium.net' },
  { name: 'AI 앱 기획', href: 'https://goguma.app' },
  { name: 'AI 슬라이드', href: 'https://vibeslide.goguma.app' },
  { name: 'AI 자산관리', href: 'https://vibevault.goguma.app' },
  { name: 'AI 일정관리', href: 'https://vibecalendar.goguma.app' },
];

/**
 * Calm, fixed editorial ivory/paper palette so the Welcome Shell
 * never shifts with workspace themes or clashes with the 16:9 slide preview.
 */
const WELCOME_IVORY_SHELL_VARS = {
  '--studio-bg': '#FBF9F5',
  '--studio-surface': '#F4EFE6',
  '--studio-surface-elevated': '#FFFFFF',
  '--studio-surface-alt': '#ECE5D8',
  '--studio-surface-hover': '#E5DDD0',
  '--studio-ink': '#1C1917',
  '--studio-ink-secondary': '#443D37',
  '--studio-ink-muted': '#6B6258',
  '--studio-border': 'rgba(28, 25, 23, 0.12)',
  '--studio-border-strong': 'rgba(28, 25, 23, 0.25)',
  '--studio-accent': '#1C1917',
  '--studio-accent-ink': '#FBF9F5',
  '--studio-accent-soft': 'rgba(28, 25, 23, 0.06)',
  '--studio-backdrop': 'rgba(28, 25, 23, 0.42)',
  '--studio-canvas-shadow': '0 22px 48px -18px rgba(28, 25, 23, 0.14)',
} as React.CSSProperties;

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
  const [copiedKakao, setCopiedKakao] = useState(false);
  const [previewThemeId, setPreviewThemeId] = useState<ThemeId>('sacred-ivory');
  const [previewSlideIdx, setPreviewSlideIdx] = useState<number>(0);

  const previewThemes = CURATED_PREVIEW_THEME_IDS.map((id) => resolveSlidePreviewTheme(id));
  const activePreviewTheme =
    previewThemes.find((t) => t.id === previewThemeId) || previewThemes[0];
  const totalPreviewSlides = 3;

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

  const handleCopyKakao = async () => {
    try {
      await navigator.clipboard.writeText('kwavemission');
      setCopiedKakao(true);
      onToast?.('success', '카카오톡 ID (kwavemission)가 클립보드에 복사되었습니다.', '복사 완료');
      setTimeout(() => setCopiedKakao(false), 2000);
    } catch (_) {}
  };

  const handleOpenLegalFromFooter = (tab: LegalTabKey) => {
    setActiveFooterModal(null);
    if (!isGateMode) {
      handleCloseModalOnly();
    }
    onOpenLegalNotice?.(tab);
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
          } bg-[#FBF9F5] text-[#1C1917] font-[family-name:var(--font-editorial-sans)] overflow-y-auto lg:h-screen lg:overflow-hidden select-none`}
          role={isGateMode ? 'region' : 'dialog'}
          aria-modal={isGateMode ? undefined : true}
          aria-labelledby="welcome-masthead-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen lg:h-screen w-full max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-14 flex flex-col justify-between"
          >
            {/* 1. Minimal Single-Row Header */}
            <header className="h-14 flex items-center justify-between gap-4 border-b border-[rgba(28,25,23,0.12)] shrink-0">
              <span className="text-[18px] font-bold tracking-[-0.03em] text-[#1C1917] whitespace-nowrap shrink-0">
                Report M
              </span>

              {!isGateMode && (
                <button
                  type="button"
                  onClick={handleCloseModalOnly}
                  className="min-h-[36px] px-3 py-1.5 -mr-2 rounded-[2px] inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#443D37] hover:text-[#1C1917] hover:bg-[#ECE5D8]/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                    className="h-[2px] w-10 bg-[#1C1917] mb-4 lg:mb-5"
                    aria-hidden="true"
                  />

                  <h1
                    id="welcome-masthead-title"
                    className="text-3xl sm:text-4xl lg:text-[36px] xl:text-[42px] font-bold tracking-[-0.03em] leading-[1.18] text-[#1C1917] text-balance"
                  >
                    말씀과 사역의 기록을
                    <br />
                    가장 고요한 지면으로.
                  </h1>

                  <p className="mt-3 text-[14.5px] xl:text-[15px] leading-[1.6] text-[#443D37] max-w-md font-normal line-clamp-2">
                    외부 AI나 서버 연결 없이 브라우저에서 즉시 작동하는 오프라인 스튜디오. 16:9 여백과 명료한 활자만으로 사역의 본질을 전하세요.
                  </p>

                  {/* Account / PIN Entry Area */}
                  <div className="mt-5 lg:mt-6 pt-5 border-t border-[rgba(28,25,23,0.12)]">
                    {/* Case 1: Gate Mode with PIN Lock Active (Keyboard-First) */}
                    {isGateMode && hasAccountOrPin && isPinSet && (
                      <div className="space-y-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#6B6258]">
                            <span className="inline-flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-[#1C1917] shrink-0" />
                              <span>이 브라우저에 안전하게 보관됨</span>
                            </span>
                          </div>
                          <p className="text-[17px] font-bold tracking-[-0.02em] text-[#1C1917] truncate">
                            {localAccount?.accountName || '내 작업 공간'}
                            {localAccount?.missionLabel && (
                              <span className="ml-2 text-[13.5px] font-medium text-[#6B6258]">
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
                                className="absolute bottom-full left-0 mb-2.5 z-30 w-[236px] rounded-[2px] border border-[rgba(28,25,23,0.22)] bg-[#FBF9F5] p-3 shadow-[0_16px_36px_-12px_rgba(28,25,23,0.22)]"
                              >
                                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[rgba(28,25,23,0.1)]">
                                  <span className="text-[12px] font-semibold tracking-[-0.01em] text-[#443D37]">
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
                                    className="w-6 h-6 -mr-1 rounded-[2px] inline-flex items-center justify-center text-[#6B6258] hover:text-[#1C1917] hover:bg-[#ECE5D8] transition-colors cursor-pointer"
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
                                      className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.14)] bg-[#FFFFFF] hover:bg-[#F4EFE6] hover:border-[rgba(28,25,23,0.3)] active:bg-[#ECE5D8] text-[15px] font-mono tabular-nums font-semibold text-[#1C1917] transition-colors cursor-pointer disabled:opacity-40"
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
                                    className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-transparent hover:bg-[#F4EFE6] text-[12.5px] font-medium text-[#6B6258] hover:text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
                                  >
                                    지우기
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isVerifyingPin}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleLoginDigit('0')}
                                    className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.14)] bg-[#FFFFFF] hover:bg-[#F4EFE6] hover:border-[rgba(28,25,23,0.3)] active:bg-[#ECE5D8] text-[15px] font-mono tabular-nums font-semibold text-[#1C1917] transition-colors cursor-pointer disabled:opacity-40"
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
                                    className="h-9 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-transparent hover:bg-[#F4EFE6] flex items-center justify-center text-[#6B6258] hover:text-[#1C1917] transition-colors cursor-pointer disabled:opacity-40"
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
                                className="font-medium text-[#443D37] cursor-pointer"
                              >
                                4자리 비밀번호로 잠금 해제
                              </label>
                              <span className="text-[12px] text-[#6B6258]">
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
                                        ? 'border-[#9A3412] bg-[#9A3412]/5'
                                        : filled
                                        ? 'border-[#1C1917] bg-[#ECE5D8]'
                                        : isCurrent && isPinInputFocused
                                        ? 'border-[#1C1917] ring-1 ring-[#1C1917]/20 bg-[#FFFFFF]'
                                        : isCurrent
                                        ? 'border-[rgba(28,25,23,0.35)] bg-[#FFFFFF]'
                                        : 'border-[rgba(28,25,23,0.15)] bg-[#FFFFFF]'
                                    }`}
                                  >
                                    {filled ? (
                                      <div className="w-2.5 h-2.5 rounded-full bg-[#1C1917] transition-transform duration-150 scale-100" />
                                    ) : isCurrent && isPinInputFocused ? (
                                      <div className="w-px h-5 bg-[#1C1917]/70" />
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
                          <div className="py-2 px-3 border border-[#9A3412]/30 bg-[#9A3412]/5 rounded-[2px] flex items-center gap-2 text-[13px] text-[#9A3412] font-medium max-w-sm">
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
                            className="text-[12.5px] font-medium text-[#6B6258] hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {showKeypad ? '키패드 닫기' : '키패드로 입력'}
                          </button>
                          {onEnterGuest && (
                            <>
                              <span aria-hidden="true" className="text-[#A89F94] text-[12px]">·</span>
                              <button
                                type="button"
                                onClick={handleEnterGuestMode}
                                className="text-[12.5px] font-medium text-[#6B6258] hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                게스트로 둘러보기
                              </button>
                            </>
                          )}
                          {loginPin.length > 0 && (
                            <>
                              <span aria-hidden="true" className="text-[#A89F94] text-[12px]">·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setLoginPin('');
                                  setLoginError('');
                                  loginPinInputRef.current?.focus();
                                }}
                                className="text-[12.5px] font-medium text-[#6B6258] hover:text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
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
                            <div className="p-3.5 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-[#F4EFE6]/70 space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#6B6258]">
                                <span className="inline-flex items-center gap-1.5">
                                  <HardDrive className="w-3.5 h-3.5 text-[#1C1917]" />
                                  <span>이 브라우저에 안전하게 보관됨</span>
                                </span>
                                <span>잠금 없이 바로 열기</span>
                              </div>
                              <p className="text-[17px] font-bold tracking-[-0.02em] text-[#1C1917]">
                                {localAccount?.accountName || '내 작업 공간'}
                              </p>
                              {localAccount?.missionLabel && (
                                <p className="text-[13.5px] text-[#443D37]">
                                  {localAccount.missionLabel}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              autoFocus
                              onClick={handleLoginNoPin}
                              className="w-full min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#1C1917] hover:bg-[#2F2A26] text-[#FBF9F5] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <LogIn className="w-4 h-4 shrink-0" />
                              <span className="truncate">
                                {localAccount?.accountName
                                  ? `${localAccount.accountName}(으)로 시작하기`
                                  : '스튜디오로 들어가기'}
                              </span>
                              <ArrowRight className="w-4 h-4 shrink-0" />
                            </button>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#6B6258]">
                              <button
                                type="button"
                                onClick={handleFocusCreateAccount}
                                className="hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                새 계정 만들기
                              </button>
                              {onEnterGuest && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <button
                                    type="button"
                                    onClick={handleEnterGuestMode}
                                    className="inline-flex items-center gap-1 hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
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
                                  className="flex-1 min-h-[46px] px-5 py-3 rounded-[2px] bg-[#1C1917] hover:bg-[#2F2A26] text-[#FBF9F5] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>로컬 스튜디오 시작하기</span>
                                  <ArrowRight className="w-4 h-4 shrink-0" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={handleFocusCreateAccount}
                                  className="flex-1 min-h-[46px] px-5 py-3 rounded-[2px] bg-[#1C1917] hover:bg-[#2F2A26] text-[#FBF9F5] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>계정 만들기</span>
                                  <ArrowRight className="w-4 h-4 shrink-0" />
                                </button>
                              )}

                              {onEnterGuest && (
                                <button
                                  type="button"
                                  onClick={handleFocusCreateAccount}
                                  className="min-h-[46px] px-5 py-3 rounded-[2px] border border-[rgba(28,25,23,0.24)] bg-transparent hover:bg-[#F4EFE6] text-[#1C1917] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <UserPlus className="w-4 h-4 text-[#443D37] shrink-0" />
                                  <span>계정 만들기</span>
                                </button>
                              )}
                            </div>

                            <p className="text-[13px] leading-[1.6] text-[#6B6258]">
                              가입이나 로그인 없이 바로 시작할 수 있으며, 원할 때 브라우저 전용 계정과 4자리 잠금 비밀번호를 설정할 수 있습니다.
                            </p>
                          </div>
                        ) : (
                          <form onSubmit={handleCreateInlineAccount} className="space-y-3">
                            {hasAccountOrPin && (
                              <p className="text-[12.5px] text-[#6B6258]">
                                새 계정을 만들면 기존 이름({localAccount?.accountName})이 새 정보로 바뀝니다.
                              </p>
                            )}

                            {formError && (
                              <div className="py-2 px-3 border border-[#9A3412]/30 bg-[#9A3412]/5 rounded-[2px] flex items-center gap-2 text-[13px] text-[#9A3412] font-medium">
                                <ShieldAlert className="w-4 h-4 shrink-0" />
                                <span>{formError}</span>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
                              <div>
                                <label
                                  htmlFor="welcome-account-name-input"
                                  className="block text-[12.5px] font-semibold text-[#443D37] mb-1"
                                >
                                  작성자 · 계정 이름 <span className="text-[#9A3412]">*</span>
                                </label>
                                <input
                                  id="welcome-account-name-input"
                                  ref={accountNameInputRef}
                                  type="text"
                                  value={accountName}
                                  onChange={(e) => setAccountName(e.target.value)}
                                  placeholder="예: 김은혜 선교사"
                                  maxLength={48}
                                  className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[#FFFFFF] text-[14px] text-[#1C1917] placeholder-[#8A8075] focus:outline-none focus:border-[#1C1917] transition-colors"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="welcome-mission-label-input"
                                  className="block text-[12.5px] font-semibold text-[#443D37] mb-1"
                                >
                                  사역 · 보고서 라벨{' '}
                                  <span className="text-[#6B6258] font-normal">(선택)</span>
                                </label>
                                <input
                                  id="welcome-mission-label-input"
                                  type="text"
                                  value={missionLabel}
                                  onChange={(e) => setMissionLabel(e.target.value)}
                                  placeholder="예: 2026 사역 보고"
                                  maxLength={64}
                                  className="w-full px-3 py-2 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[#FFFFFF] text-[14px] text-[#1C1917] placeholder-[#8A8075] focus:outline-none focus:border-[#1C1917] transition-colors"
                                />
                              </div>
                            </div>

                            <div className="pt-2 border-t border-[rgba(28,25,23,0.1)] space-y-2.5">
                              <div className="flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#1C1917]">
                                  <Lock className="w-3.5 h-3.5 text-[#443D37] shrink-0" />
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
                                      ? 'bg-[#1C1917] border-[#1C1917] text-[#FBF9F5]'
                                      : 'bg-transparent border-[rgba(28,25,23,0.2)] text-[#443D37] hover:bg-[#F4EFE6]'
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
                                    className="w-full text-center tracking-[0.3em] text-[14px] font-mono py-2 px-3 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[#FFFFFF] text-[#1C1917] placeholder-[#8A8075] focus:outline-none focus:border-[#1C1917] transition-colors"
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
                                    className="w-full text-center tracking-[0.3em] text-[14px] font-mono py-2 px-3 rounded-[2px] border border-[rgba(28,25,23,0.18)] bg-[#FFFFFF] text-[#1C1917] placeholder-[#8A8075] focus:outline-none focus:border-[#1C1917] transition-colors"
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
                                className="w-full min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#1C1917] hover:bg-[#2F2A26] disabled:opacity-40 disabled:cursor-not-allowed text-[#FBF9F5] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-4 h-4 shrink-0" />
                                <span>계정 만들고 시작하기</span>
                              </button>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#6B6258]">
                                {hasAccountOrPin ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFormError('');
                                      setRightTab('login');
                                    }}
                                    className="hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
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
                                    className="hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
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
                                      className="inline-flex items-center gap-1 hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.25)] hover:decoration-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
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
                          <div className="p-3.5 rounded-[2px] border border-[rgba(28,25,23,0.12)] bg-[#F4EFE6]/70 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#6B6258]">
                              <span className="inline-flex items-center gap-1.5">
                                {isPinSet ? (
                                  <Lock className="w-3.5 h-3.5 text-[#1C1917]" />
                                ) : (
                                  <HardDrive className="w-3.5 h-3.5 text-[#1C1917]" />
                                )}
                                <span>이 브라우저에 안전하게 보관됨</span>
                              </span>
                              <span>{isPinSet ? '비밀번호 잠금 중' : '잠금 없음'}</span>
                            </div>
                            <p className="text-[17px] font-bold tracking-[-0.02em] text-[#1C1917]">
                              {localAccount?.accountName || '내 작업 공간'}
                            </p>
                            {localAccount?.missionLabel && (
                              <p className="text-[13.5px] text-[#443D37]">
                                {localAccount.missionLabel}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-[14px] leading-[1.6] text-[#443D37]">
                            현재 게스트 상태로 열려 있습니다. 원할 때 계정을 만들어 사역 프로필과 4자리 잠금 비밀번호를 설정할 수 있습니다.
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={handleCloseModalOnly}
                            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-[2px] bg-[#1C1917] hover:bg-[#2F2A26] text-[#FBF9F5] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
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
                            className="min-h-[44px] px-4 py-2.5 rounded-[2px] border border-[rgba(28,25,23,0.24)] bg-transparent hover:bg-[#F4EFE6] text-[#1C1917] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {hasAccountOrPin ? (
                              <UserCheck className="w-4 h-4 text-[#443D37]" />
                            ) : (
                              <UserPlus className="w-4 h-4 text-[#443D37]" />
                            )}
                            <span>{hasAccountOrPin ? '내 계정 관리' : '계정 만들기'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* Right Column (lg:col-span-7): 16:9 Live Interactive Slide Preview */}
                <section
                  aria-label="16:9 라이브 슬라이드 미리보기"
                  className={`lg:col-span-7 flex flex-col justify-center min-w-0 transition-opacity duration-200 ${
                    isGateMode && hasAccountOrPin
                      ? 'opacity-85 hover:opacity-100 focus-within:opacity-100'
                      : 'opacity-100'
                  }`}
                >
                  <div className="w-full max-w-[calc((100vh-230px)*16/9)] mx-auto">
                    {isGateMode && hasAccountOrPin && isPreviewHidden ? (
                      <div className="w-full aspect-video rounded-[2px] border border-dashed border-[rgba(28,25,23,0.16)] bg-[#F4EFE6]/45 flex flex-col items-center justify-center text-center px-6 py-8">
                        <span className="text-[13px] font-medium text-[#6B6258]">
                          잠금 해제에 집중할 수 있도록 미리보기를 접었습니다
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPreviewHidden(false)}
                          className="mt-3 px-4 py-2 rounded-[2px] border border-[rgba(28,25,23,0.2)] bg-[#FFFFFF] hover:bg-[#F4EFE6] text-[13px] font-semibold text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          16:9 슬라이드 미리보기 열기
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* 16:9 Live Slide Canvas */}
                        <article
                          style={{
                            backgroundColor: activePreviewTheme.bg,
                            color: activePreviewTheme.text,
                            borderColor: activePreviewTheme.isDark
                              ? 'rgba(255, 255, 255, 0.14)'
                              : 'rgba(28, 25, 23, 0.16)',
                          }}
                          className="w-full aspect-video rounded-[2px] border p-5 sm:p-8 lg:p-9 xl:p-11 relative overflow-hidden transition-[background-color,color,border-color] duration-200 ease-out"
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                              key={`${activePreviewTheme.id}-${previewSlideIdx}`}
                              initial={{ opacity: 0, x: 12 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -12 }}
                              transition={{ duration: 0.2, ease: 'easeOut' }}
                              className="w-full h-full flex flex-col justify-between"
                            >
                              {/* Slide Top Header Bar */}
                              <div className="flex items-center justify-between gap-4">
                                <span
                                  style={{ color: activePreviewTheme.accent }}
                                  className="font-mono text-[10px] sm:text-[11.5px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap truncate"
                                >
                                  {previewSlideIdx === 0
                                    ? '2 TIMOTHY 4:2 · SERMON EDITORIAL'
                                    : previewSlideIdx === 1
                                    ? '2026 FIELD REPORT · KEY METRICS'
                                    : 'ANNUAL MINISTRY ARCHIVE · 2026'}
                                </span>

                                <div
                                  style={{ color: activePreviewTheme.muted }}
                                  className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums tracking-[0.06em] whitespace-nowrap shrink-0"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewSlideIdx(
                                        (prev) => (prev - 1 + totalPreviewSlides) % totalPreviewSlides
                                      );
                                      if (isGateMode && isPinSet && rightTab === 'login') {
                                        loginPinInputRef.current?.focus();
                                      }
                                    }}
                                    aria-label="이전 샘플 슬라이드"
                                    title="이전 샘플 슬라이드"
                                    className="w-5 h-5 rounded-[2px] inline-flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-current/10 transition-opacity cursor-pointer"
                                  >
                                    <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
                                  </button>
                                  <span>
                                    0{previewSlideIdx + 1} / 0{totalPreviewSlides}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewSlideIdx((prev) => (prev + 1) % totalPreviewSlides);
                                      if (isGateMode && isPinSet && rightTab === 'login') {
                                        loginPinInputRef.current?.focus();
                                      }
                                    }}
                                    aria-label="다음 샘플 슬라이드"
                                    title="다음 샘플 슬라이드"
                                    className="w-5 h-5 rounded-[2px] inline-flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-current/10 transition-opacity cursor-pointer"
                                  >
                                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                                  </button>
                                </div>
                              </div>

                              {/* Slide Center Body */}
                              {previewSlideIdx === 0 && (
                                <div className="my-auto py-2 sm:py-4">
                                  <div
                                    style={{ backgroundColor: activePreviewTheme.accent }}
                                    className="w-8 sm:w-10 h-[2px] mb-3 sm:mb-5"
                                    aria-hidden="true"
                                  />

                                  <blockquote className="m-0">
                                    <p
                                      style={{ color: activePreviewTheme.text }}
                                      className="font-[family-name:var(--font-serif)] text-lg sm:text-2xl lg:text-3xl font-semibold tracking-[-0.025em] leading-[1.42] break-keep"
                                    >
                                      너는 말씀을 전파하라
                                      <br />
                                      때를 얻든지 못 얻든지{' '}
                                      <span style={{ color: activePreviewTheme.accent }}>
                                        항상 힘쓰라
                                      </span>
                                    </p>
                                  </blockquote>

                                  <p
                                    style={{ color: activePreviewTheme.muted }}
                                    className="mt-2.5 sm:mt-4 text-[12px] sm:text-[13.5px] font-medium tracking-[-0.01em] break-keep"
                                  >
                                    디모데후서 4장 2절 · 사역과 강단을 위한 에디토리얼 인용 지면
                                  </p>
                                </div>
                              )}

                              {previewSlideIdx === 1 && (
                                <div className="my-auto py-2 sm:py-4 space-y-3.5 sm:space-y-5">
                                  <div className="grid grid-cols-3 gap-3 sm:gap-5">
                                    {[
                                      { value: '12개국', label: '협력 현지 선교지' },
                                      { value: '1,480+', label: '말씀·제자 양육 수료' },
                                      { value: '100%', label: '로컬 오프라인 보관' },
                                    ].map((metric, mIdx) => (
                                      <div
                                        key={mIdx}
                                        style={{
                                          borderColor: activePreviewTheme.isDark
                                            ? 'rgba(255, 255, 255, 0.16)'
                                            : 'rgba(28, 25, 23, 0.16)',
                                        }}
                                        className="pt-2 sm:pt-3 border-t space-y-1"
                                      >
                                        <div
                                          style={{
                                            color:
                                              mIdx === 0
                                                ? activePreviewTheme.accent
                                                : activePreviewTheme.text,
                                          }}
                                          className="font-mono text-lg sm:text-2xl lg:text-3xl font-bold tracking-[-0.03em] tabular-nums leading-none"
                                        >
                                          {metric.value}
                                        </div>
                                        <div
                                          style={{ color: activePreviewTheme.muted }}
                                          className="text-[11px] sm:text-[12.5px] font-medium leading-snug break-keep"
                                        >
                                          {metric.label}
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  <p
                                    style={{ color: activePreviewTheme.muted }}
                                    className="text-[12px] sm:text-[13.5px] font-medium tracking-[-0.01em] break-keep"
                                  >
                                    현장의 결실과 주요 지표를 과장 없이 명료한 수치와 여백으로 정리합니다
                                  </p>
                                </div>
                              )}

                              {previewSlideIdx === 2 && (
                                <div className="my-auto py-2 sm:py-4">
                                  <div
                                    style={{ color: activePreviewTheme.accent }}
                                    className="font-mono text-[10px] sm:text-[11.5px] font-semibold tracking-[0.16em] uppercase mb-2 sm:mb-3"
                                  >
                                    KWAVE MISSION EDITORIAL
                                  </div>

                                  <h3
                                    style={{ color: activePreviewTheme.text }}
                                    className="font-[family-name:var(--font-serif)] text-lg sm:text-2xl lg:text-3xl font-semibold tracking-[-0.03em] leading-[1.34] break-keep"
                                  >
                                    어둠을 비추는
                                    <br />
                                    <span style={{ color: activePreviewTheme.accent }}>
                                      2026 현장 사역 결산
                                    </span>
                                  </h3>

                                  <p
                                    style={{ color: activePreviewTheme.muted }}
                                    className="mt-2.5 sm:mt-4 text-[12px] sm:text-[13px] font-medium tracking-[0.01em] break-keep"
                                  >
                                    2026년 11월 · 케이웨이브 미션 선교지원실
                                  </p>
                                </div>
                              )}

                              {/* Slide Bottom Framing Caption */}
                              <div
                                style={{
                                  borderColor: activePreviewTheme.isDark
                                    ? 'rgba(255, 255, 255, 0.12)'
                                    : 'rgba(28, 25, 23, 0.12)',
                                  color: activePreviewTheme.muted,
                                }}
                                className="pt-2.5 sm:pt-3.5 border-t flex items-center justify-between gap-4 text-[11px] sm:text-[12px] font-medium tracking-[0.02em]"
                              >
                                <span className="truncate">
                                  {previewSlideIdx === 0
                                    ? 'Report M · 16:9 Editorial Framing'
                                    : previewSlideIdx === 1
                                    ? 'Report M · Ministry Summary Layout'
                                    : 'Report M · Editorial Cover Layout'}
                                </span>
                                <span className="font-mono text-[10.5px] sm:text-[11px] opacity-80 whitespace-nowrap shrink-0">
                                  16 : 9
                                </span>
                              </div>
                            </motion.div>
                          </AnimatePresence>
                        </article>

                        {/* Interactive Real Slide Theme Switcher */}
                        {(() => {
                          const themeNameMatch = activePreviewTheme.name.match(/^(.*?)\s*(\([^)]+\))\s*$/);
                          const themePrimaryName = themeNameMatch ? themeNameMatch[1] : activePreviewTheme.name;
                          const themeEnglishSubtitle = themeNameMatch ? themeNameMatch[2] : '';

                          return (
                            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
                                <div
                                  role="radiogroup"
                                  aria-label="슬라이드 테마 미리보기 선택"
                                  className="flex items-center gap-2 shrink-0"
                                >
                                  {previewThemes.map((themeItem) => {
                                    const isSelected = activePreviewTheme.id === themeItem.id;
                                    return (
                                      <button
                                        key={themeItem.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={isSelected}
                                        aria-label={themeItem.name}
                                        title={themeItem.name}
                                        onClick={() => {
                                          setPreviewThemeId(themeItem.id);
                                          if (isGateMode && isPinSet && rightTab === 'login') {
                                            loginPinInputRef.current?.focus();
                                          }
                                        }}
                                        style={{ backgroundColor: themeItem.bg }}
                                        className={`w-7 h-7 rounded-[2px] border relative overflow-hidden transition-all duration-150 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1917] ${
                                          isSelected
                                            ? 'border-[#1C1917] ring-1 ring-[#1C1917] ring-offset-2 ring-offset-[#FBF9F5]'
                                            : 'border-[rgba(28,25,23,0.22)] hover:border-[#1C1917]/60 hover:scale-105'
                                        }`}
                                      >
                                        <span
                                          aria-hidden="true"
                                          style={{ backgroundColor: themeItem.accent }}
                                          className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-[1px]"
                                        />
                                      </button>
                                    );
                                  })}
                                </div>

                                <span
                                  className="h-3.5 w-px bg-[rgba(28,25,23,0.16)] shrink-0"
                                  aria-hidden="true"
                                />

                                <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#1C1917] whitespace-nowrap">
                                  <span>{themePrimaryName}</span>
                                  {themeEnglishSubtitle && (
                                    <span className="hidden sm:inline font-medium text-[#6B6258] ml-1">
                                      {themeEnglishSubtitle}
                                    </span>
                                  )}
                                </span>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span
                                  className={`text-[12px] break-keep ${
                                    !hasAccountOrPin
                                      ? 'font-semibold text-[#443D37]'
                                      : 'font-medium text-[#6B6258]'
                                  }`}
                                >
                                  클릭하여 실제 슬라이드 테마를 미리 체험해 보세요
                                </span>
                                {isGateMode && hasAccountOrPin && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsPreviewHidden(true);
                                      if (isPinSet && rightTab === 'login') {
                                        loginPinInputRef.current?.focus();
                                      }
                                    }}
                                    className="text-[12px] font-medium text-[#6B6258] hover:text-[#1C1917] underline underline-offset-4 decoration-[rgba(28,25,23,0.22)] transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    숨기기
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </section>
              </div>
            </main>

            {/* 3. Slim Single-Line Bottom Bar */}
            <footer
              aria-label="Report M 하단 안내"
              className="py-3 lg:h-12 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-6 gap-y-2 border-t border-[rgba(28,25,23,0.12)] shrink-0 text-[13px] font-medium text-[#6B6258]"
            >
              <span className="whitespace-nowrap">
                Report M · 100% 오프라인 로컬 저장
              </span>

              <div className="flex items-center gap-5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setActiveFooterModal((prev) => (prev === 'features' ? null : 'features'))
                  }
                  aria-expanded={activeFooterModal === 'features'}
                  className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  기능 안내
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveFooterModal((prev) => (prev === 'org' ? null : 'org'))
                  }
                  aria-expanded={activeFooterModal === 'org'}
                  className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  단체정보 및 약관
                </button>
              </div>
            </footer>
          </motion.div>

          {/* Lightweight Modal / Popover for 기능 안내 & 단체정보 및 약관 */}
          <AnimatePresence>
            {activeFooterModal !== null && (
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
                  aria-label={activeFooterModal === 'features' ? '기능 안내' : '단체정보 및 약관'}
                  className="w-full max-w-xl bg-[#FBF9F5] border border-[rgba(28,25,23,0.18)] rounded-[2px] shadow-[0_24px_56px_-18px_rgba(28,25,23,0.22)] text-[#1C1917] overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Popover Header */}
                  <div className="px-6 py-4 border-b border-[rgba(28,25,23,0.12)] flex items-center justify-between gap-4 bg-[#F4EFE6]/60">
                    <div className="flex items-center gap-2">
                      {activeFooterModal === 'features' ? (
                        <Sparkles className="w-4 h-4 text-[#1C1917]" strokeWidth={1.8} />
                      ) : (
                        <Building2 className="w-4 h-4 text-[#1C1917]" strokeWidth={1.8} />
                      )}
                      <h3 className="text-[16px] font-bold tracking-[-0.015em] text-[#1C1917]">
                        {activeFooterModal === 'features' ? '기능 안내' : '단체정보 및 약관'}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveFooterModal(null)}
                      className="w-8 h-8 rounded-[2px] inline-flex items-center justify-center text-[#6B6258] hover:text-[#1C1917] hover:bg-[#ECE5D8] transition-colors cursor-pointer"
                      aria-label="닫기"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Popover Content */}
                  {activeFooterModal === 'features' ? (
                    <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                      {FEATURE_SUMMARY_ITEMS.map((item) => (
                        <article
                          key={item.index}
                          className="pb-4 last:pb-0 border-b last:border-b-0 border-[rgba(28,25,23,0.1)] space-y-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-[13px] font-semibold tabular-nums text-[#6B6258]">
                              {item.index}
                            </span>
                            <h4 className="text-[15.5px] font-bold tracking-[-0.015em] text-[#1C1917]">
                              {item.title}
                            </h4>
                          </div>
                          <ul className="space-y-1 pl-6 text-[13.5px] leading-[1.6] text-[#443D37] list-disc marker:text-[#8A8075]">
                            {item.bullets.map((bullet, bIdx) => (
                              <li key={bIdx}>{bullet}</li>
                            ))}
                          </ul>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
                      {/* Organization Info */}
                      <div className="space-y-2.5 pb-5 border-b border-[rgba(28,25,23,0.12)]">
                        <p className="text-[12.5px] font-semibold text-[#6B6258]">
                          단체정보
                        </p>
                        <p className="text-[16px] font-bold tracking-[-0.015em] text-[#1C1917]">
                          케이웨이브 미션 선교지원실
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px] text-[#443D37]">
                          <span className="font-mono tabular-nums text-[#6B6258]">
                            고유번호: 106-82-76139
                          </span>
                          <a
                            href="mailto:admin@kwavemission.org"
                            className="font-mono hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors"
                          >
                            admin@kwavemission.org
                          </a>
                          <button
                            type="button"
                            onClick={handleCopyKakao}
                            className="inline-flex items-center gap-1.5 hover:text-[#1C1917] transition-colors cursor-pointer"
                            title="클릭하여 카카오톡 ID 복사"
                          >
                            <span>
                              카카오톡:{' '}
                              <span className="font-mono font-semibold text-[#1C1917]">
                                kwavemission
                              </span>
                            </span>
                            {copiedKakao ? (
                              <Check className="w-3.5 h-3.5 text-[#1C1917]" strokeWidth={2} />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#6B6258]" strokeWidth={1.7} />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Legal Notice Triggers (Reusing onOpenLegalNotice) */}
                      <div className="space-y-2.5 pb-5 border-b border-[rgba(28,25,23,0.12)]">
                        <p className="text-[12.5px] font-semibold text-[#6B6258]">
                          약관 및 정책 문서
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {LEGAL_MENU_ITEMS.map((item) => (
                            <button
                              key={item.tab}
                              type="button"
                              onClick={() => handleOpenLegalFromFooter(item.tab)}
                              className="px-3 py-1.5 rounded-[2px] border border-[rgba(28,25,23,0.16)] bg-[#FFFFFF] hover:bg-[#F4EFE6] hover:border-[rgba(28,25,23,0.32)] text-[13px] font-medium text-[#1C1917] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <FileText className="w-3.5 h-3.5 text-[#6B6258]" strokeWidth={1.7} />
                              <span>{item.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Related Sites & Movement Link */}
                      <div className="space-y-2.5">
                        <p className="text-[12.5px] font-semibold text-[#6B6258]">
                          관련 사이트
                        </p>
                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13.5px]">
                          {RELATED_SITES.map((site) => (
                            <a
                              key={site.href}
                              href={site.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#443D37] hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
                            >
                              {site.name} ↗
                            </a>
                          ))}
                          <a
                            href="https://nettodot.org"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
                          >
                            Net-to-Dot Movement Member ↗
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
