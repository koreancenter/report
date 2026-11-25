import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, ShieldAlert, Delete, KeyRound } from 'lucide-react';
import {
  verifyVaultPin,
  getLocalAccountProfile,
  LocalAccountProfile,
} from '../utils/vaultCrypto';

export interface LocalVaultLockProps {
  isLocked: boolean;
  onUnlock: () => void;
  localAccount?: LocalAccountProfile | null;
}

export const LocalVaultLock: React.FC<LocalVaultLockProps> = ({
  isLocked,
  onUnlock,
  localAccount = null,
}) => {
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);
  const [storedProfile, setStoredProfile] = useState<LocalAccountProfile | null>(() =>
    getLocalAccountProfile()
  );

  useEffect(() => {
    if (isLocked) {
      setStoredProfile(getLocalAccountProfile());
    }
  }, [isLocked]);

  const effectiveAccount = localAccount || storedProfile;

  const handleDigit = useCallback(async (digit: string) => {
    if (isVerifying) return;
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
  }, [pin, isVerifying, onUnlock]);

  const handleDelete = useCallback(() => {
    if (isVerifying) return;
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  }, [isVerifying]);

  const handleClear = useCallback(() => {
    if (isVerifying) return;
    setPin('');
    setErrorMsg('');
  }, [isVerifying]);

  useEffect(() => {
    if (!isLocked) return;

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
  }, [isLocked, handleDigit, handleDelete, handleClear]);

  if (!isLocked) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[100] bg-[var(--studio-bg)] flex items-center justify-center p-6 select-none font-sans"
      >
        <motion.div
          animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.5 }}
          className="relative w-full max-w-sm bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] p-8 sm:p-10 flex flex-col items-center text-center text-[var(--studio-ink)]"
        >
          {/* Architectural Accent Rule & Lock Emblem */}
          <div className="h-[2px] w-10 bg-[var(--studio-accent)] mb-6" aria-hidden="true" />
          <Lock className="w-5 h-5 stroke-[1.6] text-[var(--studio-accent)] mb-3.5" />

          {effectiveAccount && (
            <div className="mb-2 space-y-0.5">
              <p className="text-xs font-semibold tracking-[-0.01em] text-[var(--studio-accent)]">
                {effectiveAccount.accountName}
              </p>
              {effectiveAccount.missionLabel && (
                <p className="text-[11px] text-[var(--studio-ink-muted)] truncate max-w-[260px]">
                  {effectiveAccount.missionLabel}
                </p>
              )}
            </div>
          )}

          <h2 className="font-sans text-xl font-bold tracking-[-0.025em] text-[var(--studio-ink)]">
            Report M 세션 잠금
          </h2>
          <p className="text-xs text-[var(--studio-ink-secondary)] mt-2 leading-[1.7] max-w-[260px]">
            공용 강연대 및 방송실 보호를 위해 4자리 보안 PIN 번호를 입력해 주세요.
          </p>

          {/* 4-Digit Indicator Squares */}
          <div className="flex items-center gap-4 my-7">
            {[0, 1, 2, 3].map((index) => {
              const filled = pin.length > index;
              return (
                <div
                  key={index}
                  className={`w-3.5 h-3.5 rounded-[2px] border transition-all duration-150 ${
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
              <p className="text-xs text-[var(--studio-accent)] font-medium animate-in fade-in flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            ) : (
              <span className="text-[11px] text-[var(--studio-ink-muted)]">숫자 키패드 또는 키보드 입력</span>
            )}
          </div>

          {/* Keypad Dial */}
          <div className="grid grid-cols-3 gap-2 w-full max-w-[256px] my-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-12 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] active:bg-[var(--studio-surface-alt)] text-lg font-medium text-[var(--studio-ink)] transition-colors cursor-pointer font-mono tabular-nums"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleClear}
              className="h-12 rounded-[2px] border border-transparent hover:border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-xs font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
              title="초기화 (ESC)"
            >
              초기화
            </button>

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-12 rounded-[2px] border border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] active:bg-[var(--studio-surface-alt)] text-lg font-medium text-[var(--studio-ink)] transition-colors cursor-pointer font-mono tabular-nums"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleDelete}
              className="h-12 rounded-[2px] border border-transparent hover:border-[var(--studio-border)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] flex items-center justify-center transition-colors cursor-pointer"
              title="지우기 (Backspace)"
              aria-label="지우기"
            >
              <Delete className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>

          {/* Security Note Footer */}
          <div className="mt-7 pt-5 border-t border-[var(--studio-border)] w-full flex items-center justify-center gap-1.5 text-[11px] text-[var(--studio-ink-muted)]">
            <KeyRound className="w-3.5 h-3.5 text-[var(--studio-ink-secondary)]" />
            <span>로컬 브라우저 암호화 보호 (SHA-256)</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
