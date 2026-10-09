import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Unlock, ShieldAlert, Delete, RefreshCw, KeyRound, Sparkles } from 'lucide-react';
import { verifyVaultPin } from '../utils/vaultCrypto';

export interface LocalVaultLockProps {
  isLocked: boolean;
  onUnlock: () => void;
}

export const LocalVaultLock: React.FC<LocalVaultLockProps> = ({ isLocked, onUnlock }) => {
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);

  // Auto-verify when 4 digits entered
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
    setPin(prev => prev.slice(0, -1));
    setErrorMsg('');
  }, [isVerifying]);

  const handleClear = useCallback(() => {
    if (isVerifying) return;
    setPin('');
    setErrorMsg('');
  }, [isVerifying]);

  // Keyboard support for numeric typing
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
        className="fixed inset-0 z-[100] bg-[#0c0d10] flex items-center justify-center p-4 select-none font-sans"
      >
        {/* Subtle Luxury Hanji Background Glow */}
        <div className="absolute inset-0 bg-radial from-[#c8a97e]/[0.04] via-transparent to-transparent pointer-events-none" />

        <motion.div
          animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
          transition={{ duration: 0.5 }}
          className="relative w-full max-w-sm bg-[#141519]/95 border border-stone-800 rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.95)] p-6 sm:p-8 flex flex-col items-center text-center text-[#f3efe6]"
        >
          {/* Lock Icon Emblem */}
          <div className="w-14 h-14 rounded-2xl bg-[#c8a97e]/15 border border-[#c8a97e]/30 flex items-center justify-center text-[#c8a97e] shadow-[0_4px_24px_rgba(200,169,126,0.2)] mb-4">
            <Lock className="w-7 h-7 stroke-[1.8]" />
          </div>

          <h2 className="text-lg font-bold tracking-tight text-stone-100 flex items-center gap-2">
            <span>스튜디오 세션 잠금</span>
            <span className="text-[10px] font-mono text-[#c8a97e] bg-[#c8a97e]/10 px-2 py-0.5 rounded border border-[#c8a97e]/20">
              VAULT
            </span>
          </h2>
          <p className="text-xs text-stone-400 mt-1.5 leading-relaxed max-w-[280px]">
            공용 강연대 및 방송실 보호를 위해 4자리 보안 PIN 번호를 입력해 주세요.
          </p>

          {/* 4-Digit Indicator Dots */}
          <div className="flex items-center gap-4 my-6">
            {[0, 1, 2, 3].map((index) => {
              const filled = pin.length > index;
              return (
                <div
                  key={index}
                  className={`w-4 h-4 rounded-full transition-all duration-200 ${
                    filled
                      ? 'bg-[#c8a97e] ring-4 ring-[#c8a97e]/25 scale-110 shadow-[0_0_12px_rgba(200,169,126,0.6)]'
                      : 'bg-neutral-800 border border-neutral-700'
                  }`}
                />
              );
            })}
          </div>

          {/* Error Message */}
          <div className="h-6 flex items-center justify-center mb-2">
            {errorMsg ? (
              <p className="text-xs text-rose-400 font-medium animate-in fade-in flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            ) : (
              <span className="text-[11px] text-stone-500 font-mono">숫자 키패드 또는 키보드 입력</span>
            )}
          </div>

          {/* Keypad Dial */}
          <div className="grid grid-cols-3 gap-2.5 w-full max-w-[260px] my-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-12 rounded-xl bg-neutral-800/60 hover:bg-neutral-700/80 active:bg-[#c8a97e]/20 active:text-[#c8a97e] border border-neutral-700/60 text-lg font-semibold text-stone-200 transition-all cursor-pointer font-mono shadow-xs"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleClear}
              className="h-12 rounded-xl bg-neutral-900/60 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-stone-400 hover:text-stone-200 transition-all cursor-pointer"
              title="초기화 (ESC)"
            >
              초기화
            </button>

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-12 rounded-xl bg-neutral-800/60 hover:bg-neutral-700/80 active:bg-[#c8a97e]/20 active:text-[#c8a97e] border border-neutral-700/60 text-lg font-semibold text-stone-200 transition-all cursor-pointer font-mono shadow-xs"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleDelete}
              className="h-12 rounded-xl bg-neutral-900/60 hover:bg-neutral-800 border border-neutral-800 text-stone-400 hover:text-stone-200 flex items-center justify-center transition-all cursor-pointer"
              title="지우기 (Backspace)"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Security Note Footer */}
          <div className="mt-5 pt-4 border-t border-neutral-800/80 w-full flex items-center justify-center gap-1.5 text-[11px] text-stone-500 font-mono">
            <KeyRound className="w-3.5 h-3.5 text-[#c8a97e]/70" />
            <span>로컬 브라우저 암호화 보호 (Web Crypto SHA-256)</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
