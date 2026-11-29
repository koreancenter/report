import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lock,
  X,
  ShieldCheck,
  KeyRound,
  Check,
  ShieldAlert,
  Trash2,
  UserPlus,
  UserCheck,
  Edit3,
  ArrowRight,
  HardDrive,
  LogOut,
  Download,
} from 'lucide-react';
import {
  LocalAccountProfile,
  getLocalAccountProfile,
  saveLocalAccountProfile,
  resetLocalAccount,
  isVaultPinSet,
  setupVaultPin,
  verifyVaultPin,
  removeVaultPin,
  logoutLocalSession,
} from '../utils/vaultCrypto';

export interface VaultPinSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPinConfigured: () => void;
  onSessionLocked: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
  onOpenMissionSecurity?: () => void;
  onOpenLegalNotice?: () => void;
  onDownloadMarkdown?: () => void;
}

type ModalViewMode =
  | 'create'
  | 'manage'
  | 'editProfile'
  | 'setupPin'
  | 'change'
  | 'remove'
  | 'deleteAccount';

export const VaultPinSetupModal: React.FC<VaultPinSetupModalProps> = ({
  isOpen,
  onClose,
  onPinConfigured,
  onSessionLocked,
  onToast,
  onOpenMissionSecurity,
  onOpenLegalNotice,
  onDownloadMarkdown,
}) => {
  const [profile, setProfile] = useState<LocalAccountProfile | null>(() => getLocalAccountProfile());
  const [pinConfigured, setPinConfigured] = useState<boolean>(() => isVaultPinSet());

  const [viewMode, setViewMode] = useState<ModalViewMode>(() =>
    getLocalAccountProfile() || isVaultPinSet() ? 'manage' : 'create'
  );

  // Local account form fields
  const [accountName, setAccountName] = useState<string>('');
  const [missionLabel, setMissionLabel] = useState<string>('');
  const [enablePinOnCreate, setEnablePinOnCreate] = useState<boolean>(true);
  const [privacyChecked, setPrivacyChecked] = useState<boolean>(true);

  // PIN form fields
  const [pin, setPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [currentPin, setCurrentPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const syncFromStorage = () => {
    const latestProfile = getLocalAccountProfile();
    const latestPin = isVaultPinSet();
    setProfile(latestProfile);
    setPinConfigured(latestPin);
    return { latestProfile, latestPin };
  };

  useEffect(() => {
    if (isOpen) {
      const { latestProfile, latestPin } = syncFromStorage();
      setViewMode(latestProfile || latestPin ? 'manage' : 'create');
      setAccountName(latestProfile?.accountName || '');
      setMissionLabel(latestProfile?.missionLabel || '');
      setEnablePinOnCreate(true);
      setPrivacyChecked(true);
      setPin('');
      setConfirmPin('');
      setCurrentPin('');
      setErrorMsg('');
    }
  }, [isOpen]);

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

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = accountName.trim();
    if (!trimmedName) {
      setErrorMsg('로컬 계정 이름 또는 사역자 별칭을 입력해 주세요.');
      return;
    }
    if (!privacyChecked) {
      setErrorMsg('로컬 브라우저 전용 저장 안내를 확인해 주세요.');
      return;
    }
    if (enablePinOnCreate) {
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        setErrorMsg('잠금 PIN은 4자리 숫자여야 합니다.');
        return;
      }
      if (pin !== confirmPin) {
        setErrorMsg('확인용 PIN 번호가 일치하지 않습니다.');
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

      if (enablePinOnCreate) {
        await setupVaultPin(pin);
      }

      syncFromStorage();
      onPinConfigured();
      onToast(
        'success',
        enablePinOnCreate
          ? `'${trimmedName}' 로컬 계정과 4자리 잠금 PIN이 브라우저에 생성되었습니다.`
          : `'${trimmedName}' 로컬 계정이 브라우저에 생성되었습니다.`,
        '로컬 계정 생성'
      );
      setViewMode('manage');
      setPin('');
      setConfirmPin('');
    } catch (err: any) {
      setErrorMsg(err?.message || '로컬 계정 생성 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmedName = accountName.trim();
    if (!trimmedName) {
      setErrorMsg('로컬 계정 이름 또는 사역자 별칭을 입력해 주세요.');
      return;
    }
    try {
      saveLocalAccountProfile({
        accountName: trimmedName,
        missionLabel: missionLabel.trim(),
        privacyAcknowledged: true,
      });
      syncFromStorage();
      onPinConfigured();
      onToast('success', '로컬 계정 정보가 업데이트되었습니다.', '프로필 수정');
      setViewMode('manage');
    } catch (err: any) {
      setErrorMsg(err?.message || '프로필 저장 중 오류가 발생했습니다.');
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setErrorMsg('PIN은 4자리 숫자여야 합니다.');
      return;
    }
    if (pin !== confirmPin) {
      setErrorMsg('확인용 PIN이 일치하지 않습니다.');
      return;
    }

    setIsSubmitting(true);
    try {
      await setupVaultPin(pin);
      syncFromStorage();
      onPinConfigured();
      onToast('success', '4자리 Report M 잠금 PIN이 성공적으로 설정되었습니다.', '보안 설정');
      setViewMode('manage');
      setPin('');
      setConfirmPin('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'PIN 설정 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (currentPin.length !== 4) {
      setErrorMsg('현재 4자리 PIN을 입력해 주세요.');
      return;
    }
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setErrorMsg('새 PIN은 4자리 숫자여야 합니다.');
      return;
    }
    if (pin !== confirmPin) {
      setErrorMsg('새 확인용 PIN이 일치하지 않습니다.');
      return;
    }

    setIsSubmitting(true);
    try {
      const isValid = await verifyVaultPin(currentPin);
      if (!isValid) {
        setErrorMsg('현재 PIN 번호가 올바르지 않습니다.');
        setIsSubmitting(false);
        return;
      }

      await setupVaultPin(pin);
      syncFromStorage();
      onPinConfigured();
      onToast('success', 'PIN 번호가 성공적으로 변경되었습니다.', '보안 변경');
      setViewMode('manage');
      setPin('');
      setConfirmPin('');
      setCurrentPin('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'PIN 변경 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemovePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (currentPin.length !== 4) {
      setErrorMsg('현재 4자리 PIN을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await removeVaultPin(currentPin);
      if (!success) {
        setErrorMsg('현재 PIN 번호가 일치하지 않습니다.');
        setIsSubmitting(false);
        return;
      }

      const { latestProfile } = syncFromStorage();
      onPinConfigured();
      onToast('info', '4자리 PIN 잠금이 해제되었습니다.', '보안 해제');
      setCurrentPin('');
      if (latestProfile) {
        setViewMode('manage');
      } else {
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'PIN 해제 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (pinConfigured && currentPin.length !== 4) {
      setErrorMsg('계정 초기화를 위해 현재 4자리 PIN을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await resetLocalAccount(pinConfigured ? currentPin : undefined);
      if (!success) {
        setErrorMsg('현재 PIN 번호가 일치하지 않습니다.');
        setIsSubmitting(false);
        return;
      }

      syncFromStorage();
      onPinConfigured();
      onToast('info', '로컬 계정 프로필과 잠금 PIN 설정이 초기화되었습니다.', '로컬 계정 초기화');
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || '로컬 계정 초기화 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogoutOrLock = () => {
    logoutLocalSession();
    onSessionLocked();
    onClose();
    onToast(
      'info',
      pinConfigured
        ? '로그아웃되어 4자리 PIN 잠금 화면으로 전환되었습니다.'
        : '현재 로컬 계정에서 로그아웃되었습니다.',
      '로그아웃'
    );
  };

  const formatCreatedDate = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const headerTitle =
    viewMode === 'create'
      ? '로컬 계정 만들기'
      : viewMode === 'editProfile'
      ? '내 계정 프로필 수정'
      : viewMode === 'setupPin'
      ? '4자리 잠금 PIN 추가'
      : viewMode === 'change'
      ? '잠금 PIN 변경'
      : viewMode === 'remove'
      ? '잠금 PIN 해제'
      : viewMode === 'deleteAccount'
      ? '로컬 계정 초기화'
      : '내 계정';

  const headerSubtitle =
    viewMode === 'create'
      ? '외부 서버 전송 없이 이 브라우저에만 보관되는 개인 프로필과 선택형 잠금 PIN을 설정합니다'
      : '활성 로컬 프로필, PIN 잠금 상태, 로컬 백업 및 세션 로그아웃을 관리합니다';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 bg-[var(--studio-backdrop)] flex items-center justify-center p-4 select-none font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.985, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.985, opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden flex flex-col max-h-[90vh] text-[var(--studio-ink)]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="vault-pin-modal-title"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                {viewMode === 'create' ? (
                  <UserPlus className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
                ) : profile ? (
                  <UserCheck className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
                ) : (
                  <Lock className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
                )}
                <div>
                  <h3
                    id="vault-pin-modal-title"
                    className="font-sans text-[18px] sm:text-[19px] font-bold text-[var(--studio-ink)] tracking-[-0.02em]"
                  >
                    {headerTitle}
                  </h3>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1 leading-relaxed">
                    {headerSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 -mr-1.5 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 sm:p-7 space-y-6 overflow-y-auto custom-scrollbar flex-1">
              {/* Inline Error Notice */}
              {errorMsg && (
                <div className="py-2.5 px-3.5 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] flex items-center gap-2.5 text-[13px] text-[var(--studio-accent)] font-semibold">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-[var(--studio-accent)]" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* View 0: Create Unified Local Account */}
              {viewMode === 'create' && (
                <form onSubmit={handleCreateAccount} className="space-y-6">
                  {/* Section 01: Local Profile */}
                  <div className="space-y-3.5">
                    <div className="text-[14px] font-bold text-[var(--studio-ink)] tracking-[-0.01em]">
                      01 · 로컬 프로필 정보
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        계정 · 작성자 이름 <span className="text-[var(--studio-accent)]">*</span>
                      </label>
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="예: 김은혜 선교사 · 새벽빛 교회"
                        autoFocus
                        maxLength={48}
                        className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        사역 · 프로젝트 라벨 <span className="text-[var(--studio-ink-muted)]">(선택)</span>
                      </label>
                      <input
                        type="text"
                        value={missionLabel}
                        onChange={(e) => setMissionLabel(e.target.value)}
                        placeholder="예: 2026 동남아시아 사역 보고 / 주일 설교"
                        maxLength={64}
                        className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Section 02: Optional 4-Digit PIN */}
                  <div className="pt-5 border-t border-[var(--studio-border)] space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[14px] font-bold text-[var(--studio-ink)]">
                          02 · 4자리 브라우저 잠금 PIN (선택)
                        </div>
                        <p className="text-[13px] font-medium text-[var(--studio-ink-secondary)] mt-1 leading-relaxed">
                          공용 PC나 강연대에서 타인이 원고를 열람하지 못하도록 Web Crypto SHA-256 잠금을 적용합니다.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setEnablePinOnCreate((prev) => !prev);
                          setPin('');
                          setConfirmPin('');
                          setErrorMsg('');
                        }}
                        className={`px-3.5 py-1.5 rounded-[2px] border text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          enablePinOnCreate
                            ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                            : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink-secondary)] hover:bg-[var(--studio-surface-hover)]'
                        }`}
                      >
                        {enablePinOnCreate ? 'PIN 사용' : '나중에 설정'}
                      </button>
                    </div>

                    {enablePinOnCreate ? (
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                            4자리 PIN 번호
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            value={pin}
                            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="••••"
                            className="w-full text-center tracking-[0.45em] text-[17px] font-mono py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                          />
                        </div>

                        <div>
                          <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                            PIN 번호 확인
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            value={confirmPin}
                            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="••••"
                            className="w-full text-center tracking-[0.45em] text-[17px] font-mono py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] leading-relaxed">
                        PIN 잠금 없이 계정을 먼저 생성합니다. 상단 메뉴의 로컬 계정 관리에서 언제든 4자리 PIN을 추가할 수 있습니다.
                      </p>
                    )}
                  </div>

                  {/* Section 03: Browser-Only Storage Promise */}
                  <div className="pt-5 border-t border-[var(--studio-border)] space-y-3">
                    <label className="flex items-start gap-2.5 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={privacyChecked}
                        onChange={(e) => setPrivacyChecked(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[var(--studio-accent)] cursor-pointer shrink-0"
                      />
                      <span className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.65] group-hover:text-[var(--studio-ink)] transition-colors">
                        모든 계정 정보, 원고, 선교 보안 사전은{' '}
                        <strong className="text-[var(--studio-ink)] font-semibold">
                          외부 서버에 전송되지 않고 현재 기기 브라우저에만 저장
                        </strong>
                        됨을 확인합니다.
                      </span>
                    </label>

                    {(onOpenLegalNotice || onOpenMissionSecurity) && (
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pl-6 text-[13px]">
                        {onOpenLegalNotice && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenLegalNotice();
                            }}
                            className="text-[var(--studio-accent)] hover:underline underline-offset-4 cursor-pointer font-semibold"
                          >
                            로컬 프라이버시 · 법적 고지 보기 →
                          </button>
                        )}
                        {onOpenMissionSecurity && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenMissionSecurity();
                            }}
                            className="text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:underline underline-offset-4 cursor-pointer font-medium"
                          >
                            선교 보안 마스킹 설정 →
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Submit CTA */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={
                        !accountName.trim() ||
                        !privacyChecked ||
                        (enablePinOnCreate && (pin.length !== 4 || confirmPin.length !== 4)) ||
                        isSubmitting
                      }
                      className="w-full py-3 px-4 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed text-[var(--studio-accent-ink)] font-semibold text-[14px] flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" />
                      <span>로컬 계정 만들기 완료</span>
                    </button>
                  </div>
                </form>
              )}

              {/* View 1: My Account (내 계정) */}
              {viewMode === 'manage' && (
                <div className="space-y-6">
                  {/* Editorial Account Readout */}
                  <div className="pb-5 border-b border-[var(--studio-border)] space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--studio-accent)]">
                          <HardDrive className="w-4 h-4 shrink-0" />
                          <span>브라우저 로컬 계정 로그인 중</span>
                        </div>
                        <h4 className="mt-1.5 text-[20px] font-bold tracking-[-0.02em] text-[var(--studio-ink)] truncate">
                          {profile?.accountName || '로컬 스튜디오 사용자'}
                        </h4>
                        {profile?.missionLabel ? (
                          <p className="text-[14px] font-medium text-[var(--studio-ink-secondary)] mt-0.5 truncate">
                            {profile.missionLabel}
                          </p>
                        ) : !profile ? (
                          <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                            이름과 사역 라벨을 등록해 로컬 계정을 완성할 수 있습니다.
                          </p>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountName(profile?.accountName || '');
                          setMissionLabel(profile?.missionLabel || '');
                          setErrorMsg('');
                          setViewMode('editProfile');
                        }}
                        className="px-3 py-1.5 rounded-[2px] border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[13px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{profile ? '프로필 수정' : '이름 등록'}</span>
                      </button>
                    </div>

                    {/* Inline Editorial Status Line */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-[var(--studio-ink-muted)] pt-1">
                      <span className="text-[var(--studio-ink-secondary)] font-semibold">
                        저장 위치: 현재 브라우저 로컬 전용
                      </span>
                      {profile?.createdAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>생성일 {formatCreatedDate(profile.createdAt)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className={pinConfigured ? 'text-[var(--studio-accent)] font-semibold' : ''}>
                        {pinConfigured ? '4자리 PIN 잠금 활성 (SHA-256)' : 'PIN 잠금 미설정'}
                      </span>
                    </div>
                  </div>

                  {/* Session Logout & PIN Actions */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleLogoutOrLock}
                        className="flex-1 min-h-[42px] py-2.5 px-4 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] font-semibold text-[14px] flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{pinConfigured ? '로그아웃 · 화면 잠금' : '로그아웃'}</span>
                      </button>

                      {!pinConfigured && (
                        <button
                          type="button"
                          onClick={() => {
                            setPin('');
                            setConfirmPin('');
                            setErrorMsg('');
                            setViewMode('setupPin');
                          }}
                          className="flex-1 min-h-[42px] py-2.5 px-4 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] font-medium text-[14px] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Lock className="w-4 h-4 text-[var(--studio-accent)]" />
                          <span>4자리 잠금 PIN 추가</span>
                        </button>
                      )}
                    </div>

                    {pinConfigured ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPin('');
                            setConfirmPin('');
                            setCurrentPin('');
                            setViewMode('change');
                            setErrorMsg('');
                          }}
                          className="py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] text-[14px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <KeyRound className="w-4 h-4 text-[var(--studio-accent)]" />
                          <span>PIN 번호 변경</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCurrentPin('');
                            setViewMode('remove');
                            setErrorMsg('');
                          }}
                          className="py-2.5 px-3 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[14px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-4 h-4 text-[var(--studio-accent)]" />
                          <span>PIN 잠금 해제</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] leading-[1.7]">
                        현재 PIN 잠금이 설정되어 있지 않습니다. 공용 강연대나 방송실 사용 시 4자리 잠금 PIN을 추가해 원고를 보호할 수 있습니다.
                      </p>
                    )}
                  </div>

                  {/* Local Storage & Backup Guidance */}
                  <div className="pt-5 border-t border-[var(--studio-border)] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-bold text-[var(--studio-ink)]">
                        로컬 저장 및 백업 안내
                      </span>
                      {onDownloadMarkdown && (
                        <button
                          type="button"
                          onClick={() => {
                            onDownloadMarkdown();
                            onToast('success', '현재 원고 마크다운 백업 파일을 내려받았습니다.', '로컬 백업');
                          }}
                          className="px-3 py-1.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[13px] font-semibold text-[var(--studio-ink)] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3.5 h-3.5 text-[var(--studio-accent)]" />
                          <span>마크다운 (.md) 백업</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[13px] font-medium text-[var(--studio-ink-secondary)] leading-[1.7]">
                      모든 슬라이드 원고, 이미지 갤러리, 보안 사전은 외부 클라우드에 저장되지 않고 이 브라우저에만 보관됩니다. 브라우저 캐시를 비우거나 다른 기기로 이동할 때는 마크다운 파일로 백업해 두세요.
                    </p>
                  </div>

                  {/* Connected Security & Privacy Links */}
                  <div className="pt-4 border-t border-[var(--studio-border)] divide-y divide-[var(--studio-border)] text-[14px]">
                    {onOpenMissionSecurity && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMissionSecurity();
                        }}
                        className="w-full py-3.5 flex items-center justify-between gap-3 text-left text-[var(--studio-ink)] hover:text-[var(--studio-accent)] transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold">선교 보안 · 기독교 용어 마스킹</div>
                          <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                            내 단어장과 한/영 민감 용어 치환 규칙 관리
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" />
                      </button>
                    )}

                    {onOpenLegalNotice && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenLegalNotice();
                        }}
                        className="w-full py-3.5 flex items-center justify-between gap-3 text-left text-[var(--studio-ink)] hover:text-[var(--studio-accent)] transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold">로컬 프라이버시 및 보안 아키텍처</div>
                          <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-0.5">
                            무서버 저장 원칙, SHA-256 · AES-256-GCM 안내
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" />
                      </button>
                    )}

                    <div className="pt-3.5 flex items-center justify-between gap-3">
                      <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                        기기 반납 또는 프로필 삭제가 필요한 경우
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentPin('');
                          setErrorMsg('');
                          setViewMode('deleteAccount');
                        }}
                        className="text-[13px] font-semibold text-[var(--studio-ink-secondary)] hover:text-[var(--studio-accent)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        로컬 계정 초기화
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* View 2: Edit Profile */}
              {viewMode === 'editProfile' && (
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div>
                    <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                      계정 · 작성자 이름 <span className="text-[var(--studio-accent)]">*</span>
                    </label>
                    <input
                      type="text"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      placeholder="예: 김은혜 선교사 · 새벽빛 교회"
                      autoFocus
                      maxLength={48}
                      className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                      사역 · 프로젝트 라벨 (선택)
                    </label>
                    <input
                      type="text"
                      value={missionLabel}
                      onChange={(e) => setMissionLabel(e.target.value)}
                      placeholder="예: 2026 동남아시아 사역 보고"
                      maxLength={64}
                      className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setViewMode('manage');
                      }}
                      className="flex-1 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[14px] font-medium cursor-pointer transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={!accountName.trim()}
                      className="flex-1 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed text-[var(--studio-accent-ink)] font-semibold text-[14px] transition-opacity cursor-pointer"
                    >
                      저장
                    </button>
                  </div>
                </form>
              )}

              {/* View 3: Setup New PIN (for existing PIN-free local account) */}
              {viewMode === 'setupPin' && (
                <form onSubmit={handleSaveNewPin} className="space-y-5">
                  <p className="text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                    강연대나 방송실 공용 PC에서 설교 대본과 원고 유출을 방지하기 위해 4자리 숫자 비밀번호를 지정해 주세요.
                  </p>

                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        새 4자리 PIN 번호
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        autoFocus
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        PIN 번호 확인 (재입력)
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setViewMode('manage');
                      }}
                      className="flex-1 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[14px] font-medium cursor-pointer transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={pin.length !== 4 || confirmPin.length !== 4 || isSubmitting}
                      className="flex-1 py-2.5 px-4 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed text-[var(--studio-accent-ink)] font-semibold text-[14px] flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" />
                      <span>PIN 잠금 활성화</span>
                    </button>
                  </div>
                </form>
              )}

              {/* View 4: Change PIN */}
              {viewMode === 'change' && (
                <form onSubmit={handleChangePin} className="space-y-4">
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        현재 4자리 PIN 번호
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={currentPin}
                        onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        autoFocus
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        새로운 4자리 PIN 번호
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        새 PIN 번호 확인
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setViewMode('manage');
                      }}
                      className="flex-1 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[14px] font-medium cursor-pointer transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={currentPin.length !== 4 || pin.length !== 4 || confirmPin.length !== 4 || isSubmitting}
                      className="flex-1 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed text-[var(--studio-accent-ink)] font-semibold text-[14px] transition-opacity cursor-pointer"
                    >
                      변경 저장
                    </button>
                  </div>
                </form>
              )}

              {/* View 5: Remove PIN */}
              {viewMode === 'remove' && (
                <form onSubmit={handleRemovePin} className="space-y-4">
                  <p className="pb-4 border-b border-[var(--studio-border)] text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                    PIN 설정을 해제하면 브라우저 재접속 시 별도의 암호 입력 없이 스튜디오가 바로 열립니다. 로컬 계정 프로필과 원고 데이터는 그대로 유지됩니다.
                  </p>

                  <div>
                    <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                      해제 확인을 위해 현재 4자리 PIN을 입력하세요
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={currentPin}
                      onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      autoFocus
                      className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setViewMode('manage');
                      }}
                      className="flex-1 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[14px] font-medium cursor-pointer transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={currentPin.length !== 4 || isSubmitting}
                      className="flex-1 py-2.5 rounded-[2px] bg-[var(--studio-ink)] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed text-[var(--studio-bg)] font-semibold text-[14px] transition-opacity cursor-pointer"
                    >
                      PIN 잠금 해제
                    </button>
                  </div>
                </form>
              )}

              {/* View 6: Delete / Reset Local Account */}
              {viewMode === 'deleteAccount' && (
                <form onSubmit={handleDeleteAccount} className="space-y-4">
                  <p className="pb-4 border-b border-[var(--studio-border)] text-[14px] text-[var(--studio-ink-secondary)] leading-[1.7]">
                    로컬 계정 프로필과 잠금 PIN을 초기화합니다. 작성 중인 슬라이드 원고는 삭제되지 않지만, 브라우저 잠금 보호는 해제됩니다.
                  </p>

                  {pinConfigured && (
                    <div>
                      <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                        본인 확인을 위해 현재 4자리 PIN을 입력하세요
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={currentPin}
                        onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        autoFocus
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                      />
                    </div>
                  )}

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setViewMode('manage');
                      }}
                      className="flex-1 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[14px] font-medium cursor-pointer transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={(pinConfigured && currentPin.length !== 4) || isSubmitting}
                      className="flex-1 py-2.5 rounded-[2px] bg-[var(--studio-ink)] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed text-[var(--studio-bg)] font-semibold text-[14px] transition-opacity cursor-pointer"
                    >
                      로컬 계정 초기화 확인
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
