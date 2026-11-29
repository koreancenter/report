import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lock,
  ShieldAlert,
  Delete,
  KeyRound,
  LogIn,
  UserPlus,
  UserCheck,
  Check,
  ArrowLeft,
} from 'lucide-react';
import {
  verifyVaultPin,
  getLocalAccountProfile,
  isVaultPinSet,
  saveLocalAccountProfile,
  setupVaultPin,
  LocalAccountProfile,
} from '../utils/vaultCrypto';

export interface LocalVaultLockProps {
  isLocked: boolean;
  onUnlock: () => void;
  localAccount?: LocalAccountProfile | null;
  isPinSet?: boolean;
}

export const LocalVaultLock: React.FC<LocalVaultLockProps> = ({
  isLocked,
  onUnlock,
  localAccount = null,
  isPinSet,
}) => {
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);
  const [storedProfile, setStoredProfile] = useState<LocalAccountProfile | null>(() =>
    getLocalAccountProfile()
  );
  const [hasPinLock, setHasPinLock] = useState<boolean>(() => isPinSet ?? isVaultPinSet());

  // Sub-mode when PIN lock is NOT enabled (e.g. logged out of PIN-free local account)
  const [subMode, setSubMode] = useState<'login' | 'create'>('login');
  const [newName, setNewName] = useState<string>('');
  const [newMissionLabel, setNewMissionLabel] = useState<string>('');
  const [enableNewPin, setEnableNewPin] = useState<boolean>(false);
  const [newPin, setNewPin] = useState<string>('');
  const [confirmNewPin, setConfirmNewPin] = useState<string>('');

  useEffect(() => {
    if (isLocked) {
      const latestProfile = getLocalAccountProfile();
      const latestPin = isPinSet ?? isVaultPinSet();
      setStoredProfile(latestProfile);
      setHasPinLock(latestPin);
      setPin('');
      setErrorMsg('');
      setSubMode(latestProfile || latestPin ? 'login' : 'create');
      setNewName('');
      setNewMissionLabel('');
      setEnableNewPin(false);
      setNewPin('');
      setConfirmNewPin('');
    }
  }, [isLocked, isPinSet]);

  const effectiveAccount = localAccount || storedProfile;

  const handleDigit = useCallback(
    async (digit: string) => {
      if (!hasPinLock || isVerifying) return;
      if (pin.length >= 4) return;

      const nextPin = pin + digit;
      setPin(nextPin);
      setErrorMsg('');

      if (nextPin.length === 4) {
        setIsVerifying(true);
        try {
          const isValid = await verifyVaultPin(nextPin);
          if (isValid) {
            setErrorMsg('');
            setPin('');
            onUnlock();
          } else {
            setShake(true);
            setErrorMsg('PIN 번호가 일치하지 않습니다. 다시 입력해 주세요.');
            setTimeout(() => {
              setShake(false);
              setPin('');
            }, 600);
          }
        } catch (err) {
          console.error(err);
          setErrorMsg('PIN 확인 중 오류가 발생했습니다.');
          setPin('');
        } finally {
          setIsVerifying(false);
        }
      }
    },
    [hasPinLock, pin, isVerifying, onUnlock]
  );

  const handleDelete = useCallback(() => {
    if (!hasPinLock || isVerifying) return;
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  }, [hasPinLock, isVerifying]);

  const handleClear = useCallback(() => {
    if (!hasPinLock || isVerifying) return;
    setPin('');
    setErrorMsg('');
  }, [hasPinLock, isVerifying]);

  useEffect(() => {
    if (!isLocked || !hasPinLock) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked, hasPinLock, handleDigit, handleDelete, handleClear]);

  const handleCreateAndLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = newName.trim();
    if (!trimmedName) {
      setErrorMsg('로컬 계정 이름 또는 사역자 별칭을 입력해 주세요.');
      return;
    }

    if (enableNewPin) {
      if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
        setErrorMsg('잠금 PIN은 4자리 숫자여야 합니다.');
        return;
      }
      if (newPin !== confirmNewPin) {
        setErrorMsg('확인용 PIN 번호가 일치하지 않습니다.');
        return;
      }
    }

    setIsVerifying(true);
    try {
      saveLocalAccountProfile({
        accountName: trimmedName,
        missionLabel: newMissionLabel.trim(),
        privacyAcknowledged: true,
      });

      if (enableNewPin) {
        await setupVaultPin(newPin);
      }

      onUnlock();
    } catch (err: any) {
      setErrorMsg(err?.message || '로컬 계정 생성 중 오류가 발생했습니다.');
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isLocked) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[100] bg-[var(--studio-bg)] flex items-center justify-center p-6 select-none font-[family-name:var(--font-editorial-sans)]"
      >
        <motion.div
          animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.5 }}
          className="relative w-full max-w-md bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] p-8 sm:p-10 flex flex-col items-center text-center text-[var(--studio-ink)]"
        >
          {/* Architectural Accent Rule */}
          <div className="h-[2px] w-10 bg-[var(--studio-accent)] mb-6" aria-hidden="true" />

          {hasPinLock ? (
            <>
              <Lock className="w-5 h-5 stroke-[1.75] text-[var(--studio-accent)] mb-3.5" />

              {effectiveAccount && (
                <div className="mb-2 space-y-0.5">
                  <p className="text-[14px] font-bold tracking-[-0.01em] text-[var(--studio-accent)]">
                    {effectiveAccount.accountName}
                  </p>
                  {effectiveAccount.missionLabel && (
                    <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] truncate max-w-[300px]">
                      {effectiveAccount.missionLabel}
                    </p>
                  )}
                </div>
              )}

              <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--studio-ink)]">
                Report M 로그인 · 잠금 해제
              </h2>
              <p className="text-[14px] text-[var(--studio-ink-secondary)] mt-2 leading-[1.65] max-w-[300px]">
                세션을 계속하려면 설정된 4자리 보안 PIN 번호를 입력해 주세요.
              </p>

              {/* 4-Digit Indicator Squares */}
              <div className="flex items-center gap-4 my-7">
                {[0, 1, 2, 3].map((index) => {
                  const filled = pin.length > index;
                  return (
                    <div
                      key={index}
                      className={`w-4 h-4 rounded-[2px] border transition-all duration-150 ${
                        filled
                          ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] scale-110'
                          : 'bg-transparent border-[var(--studio-border-strong)]'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Error / Prompt Line */}
              <div className="h-6 flex items-center justify-center mb-3">
                {errorMsg ? (
                  <p className="text-[13px] text-[var(--studio-accent)] font-semibold animate-in fade-in flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </p>
                ) : (
                  <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">
                    숫자 키패드 또는 키보드 입력
                  </span>
                )}
              </div>

              {/* Keypad Dial */}
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-[272px] my-1">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleDigit(digit)}
                    className="h-13 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] active:bg-[var(--studio-surface-alt)] text-[20px] font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer font-mono tabular-nums"
                  >
                    {digit}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleClear}
                  className="h-13 rounded-[2px] border border-transparent hover:border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                  title="초기화 (ESC)"
                >
                  초기화
                </button>

                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  className="h-13 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] active:bg-[var(--studio-surface-alt)] text-[20px] font-semibold text-[var(--studio-ink)] transition-colors cursor-pointer font-mono tabular-nums"
                >
                  0
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  className="h-13 rounded-[2px] border border-transparent hover:border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center justify-center transition-colors cursor-pointer"
                  title="지우기 (Backspace)"
                  aria-label="지우기"
                >
                  <Delete className="w-5 h-5" strokeWidth={1.7} />
                </button>
              </div>

              <div className="mt-7 pt-5 border-t border-[var(--studio-border)] w-full flex items-center justify-center gap-1.5 text-[13px] font-medium text-[var(--studio-ink-muted)]">
                <KeyRound className="w-4 h-4 text-[var(--studio-ink-secondary)]" />
                <span>로컬 브라우저 암호화 보호 (SHA-256)</span>
              </div>
            </>
          ) : subMode === 'login' && effectiveAccount ? (
            <>
              <UserCheck className="w-5 h-5 stroke-[1.75] text-[var(--studio-accent)] mb-3.5" />

              <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--studio-ink)]">
                로컬 계정 로그인
              </h2>
              <p className="text-[14px] text-[var(--studio-ink-secondary)] mt-2 leading-[1.65] max-w-[300px]">
                이 브라우저에 저장된 로컬 프로필을 선택해 작업을 이어가세요.
              </p>

              {/* Stored Account Readout */}
              <div className="w-full my-7 py-4 border-t border-b border-[var(--studio-border)] text-left space-y-1">
                <div className="text-[13px] font-semibold text-[var(--studio-accent)]">
                  저장된 로컬 계정
                </div>
                <div className="text-[18px] font-bold tracking-[-0.015em] text-[var(--studio-ink)] truncate">
                  {effectiveAccount.accountName}
                </div>
                {effectiveAccount.missionLabel && (
                  <div className="text-[14px] font-medium text-[var(--studio-ink-secondary)] truncate">
                    {effectiveAccount.missionLabel}
                  </div>
                )}
                <div className="text-[13px] font-medium text-[var(--studio-ink-muted)] pt-1">
                  PIN 잠금 미설정 · 바로 로그인 가능
                </div>
              </div>

              <div className="w-full space-y-2.5">
                <button
                  type="button"
                  onClick={onUnlock}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  <span>이 계정으로 로그인</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setSubMode('create');
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4 text-[var(--studio-accent)]" />
                  <span>새 로컬 계정 만들기</span>
                </button>
              </div>

              <div className="mt-7 pt-5 border-t border-[var(--studio-border)] w-full text-[13px] font-medium text-[var(--studio-ink-muted)]">
                외부 서버 전송 없이 이 브라우저에만 보관됩니다.
              </div>
            </>
          ) : (
            <form onSubmit={handleCreateAndLogin} className="w-full text-left space-y-4">
              <div className="text-center space-y-1.5 mb-2">
                <UserPlus className="w-5 h-5 stroke-[1.75] text-[var(--studio-accent)] mx-auto" />
                <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--studio-ink)]">
                  새 로컬 계정 만들기
                </h2>
                <p className="text-[14px] text-[var(--studio-ink-muted)] leading-relaxed">
                  브라우저 전용 로컬 프로필을 만들고 바로 로그인합니다.
                </p>
              </div>

              {errorMsg && (
                <div className="py-2 px-3 border-t border-b border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] flex items-center gap-2 text-[13px] text-[var(--studio-accent)] font-semibold">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                  계정 · 작성자 이름 <span className="text-[var(--studio-accent)]">*</span>
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="예: 박바울 선교사"
                  maxLength={48}
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[var(--studio-ink-secondary)] mb-1.5">
                  사역 · 프로젝트 라벨 (선택)
                </label>
                <input
                  type="text"
                  value={newMissionLabel}
                  onChange={(e) => setNewMissionLabel(e.target.value)}
                  placeholder="예: 2026 현장 사역 보고"
                  maxLength={64}
                  className="w-full px-3.5 py-2.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[15px] text-[var(--studio-ink)] placeholder-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)] focus:bg-[var(--studio-surface)] transition-colors"
                />
              </div>

              <div className="pt-2 border-t border-[var(--studio-border)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-[var(--studio-ink)]">4자리 PIN 잠금 (선택)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEnableNewPin((prev) => !prev);
                      setNewPin('');
                      setConfirmNewPin('');
                    }}
                    className={`px-3 py-1.5 rounded-[2px] border text-[13px] font-semibold transition-colors cursor-pointer ${
                      enableNewPin
                        ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-[var(--studio-accent-ink)]'
                        : 'bg-transparent border-[var(--studio-border)] text-[var(--studio-ink-secondary)]'
                    }`}
                  >
                    {enableNewPin ? 'PIN 사용' : '나중에'}
                  </button>
                </div>

                {enableNewPin && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="4자리 PIN"
                      className="w-full text-center tracking-[0.35em] text-[15px] font-mono py-2.5 px-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={confirmNewPin}
                      onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="PIN 확인"
                      className="w-full text-center tracking-[0.35em] text-[15px] font-mono py-2.5 px-2 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface-alt)] text-[var(--studio-ink)] focus:outline-none focus:border-[var(--studio-accent)]"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={
                    !newName.trim() ||
                    (enableNewPin && (newPin.length !== 4 || confirmNewPin.length !== 4)) ||
                    isVerifying
                  }
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 disabled:opacity-35 text-[var(--studio-accent-ink)] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-opacity cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>로컬 계정 만들고 로그인</span>
                </button>

                {effectiveAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSubMode('login');
                    }}
                    className="w-full py-2 text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>기존 계정으로 돌아가기</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
