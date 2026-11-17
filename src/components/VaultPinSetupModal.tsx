import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  Unlock, 
  X, 
  ShieldCheck, 
  KeyRound, 
  Check, 
  AlertCircle, 
  ShieldAlert,
  Trash2
} from 'lucide-react';
import { 
  isVaultPinSet, 
  setupVaultPin, 
  verifyVaultPin, 
  removeVaultPin, 
  lockVaultSession 
} from '../utils/vaultCrypto';

export interface VaultPinSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPinConfigured: () => void;
  onSessionLocked: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export const VaultPinSetupModal: React.FC<VaultPinSetupModalProps> = ({
  isOpen,
  onClose,
  onPinConfigured,
  onSessionLocked,
  onToast
}) => {
  const pinAlreadyConfigured = isVaultPinSet();

  // Mode: 'initial_setup' | 'manage' | 'change_pin' | 'remove_pin'
  const [viewMode, setViewMode] = useState<'setup' | 'manage' | 'change' | 'remove'>(
    pinAlreadyConfigured ? 'manage' : 'setup'
  );

  // Form states
  const [pin, setPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [currentPin, setCurrentPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setViewMode(isVaultPinSet() ? 'manage' : 'setup');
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
      onToast('success', '4자리 스튜디오 잠금 PIN이 성공적으로 설정되었습니다.', '보안 설정');
      onPinConfigured();
      setViewMode('manage');
      setPin('');
      setConfirmPin('');
    } catch (err: any) {
      setErrorMsg(err.message || 'PIN 설정 중 오류가 발생했습니다.');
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
      onToast('success', 'PIN 번호가 성공적으로 변경되었습니다.', '보안 변경');
      onPinConfigured();
      setViewMode('manage');
      setPin('');
      setConfirmPin('');
      setCurrentPin('');
    } catch (err: any) {
      setErrorMsg(err.message || 'PIN 변경 중 오류가 발생했습니다.');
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

      onToast('info', 'PIN 잠금 설정이 해제되었습니다.', '보안 해제');
      onPinConfigured();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'PIN 해제 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLockNow = () => {
    lockVaultSession();
    onSessionLocked();
    onClose();
    onToast('info', '스튜디오 세션이 잠겼습니다.', '화면 잠금');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="w-full max-w-md bg-[#111114] rounded-2xl shadow-[0_32px_96px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col text-[#F2EFE9]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-7 py-5 bg-[#151519]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1C1C22] flex items-center justify-center text-[#DFD6C7]">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-[#F2EFE9] tracking-tight">
                    로컬 세션 PIN 잠금 관리
                  </h3>
                  <p className="text-[11px] text-[#9E9A92] mt-0.5">
                    공용 PC 및 강연대 보호를 위한 4자리 암호키 설정
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-[#1E1E24] transition-colors cursor-pointer"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-7 space-y-5">
              {/* Error Callout */}
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-950/40 flex items-center gap-2.5 text-xs text-rose-200">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* View 1: Manage Existing PIN */}
              {viewMode === 'manage' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-[#17171B] flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-medium text-[#F2EFE9]">보안 PIN 잠금이 활성화되어 있습니다</h4>
                      <p className="text-xs text-[#9E9A92] mt-1 leading-relaxed">
                        화면을 닫거나 지금 스튜디오 잠금을 실행하면 4자리 PIN을 입력하기 전까지 원고가 보호됩니다.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleLockNow}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#F2EFE9] hover:bg-white text-[#09090A] font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>지금 스튜디오 즉시 잠금</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('change');
                          setErrorMsg('');
                        }}
                        className="py-2.5 px-3 rounded-xl bg-[#18181D] hover:bg-[#22222A] text-[#F2EFE9] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#DFD6C7]" />
                        <span>PIN 번호 변경</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('remove');
                          setErrorMsg('');
                        }}
                        className="py-2.5 px-3 rounded-xl bg-rose-950/35 hover:bg-rose-950/55 text-rose-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                        <span>PIN 잠금 해제</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* View 2: Setup New PIN */}
              {viewMode === 'setup' && (
                <form onSubmit={handleSaveNewPin} className="space-y-4">
                  <div className="text-xs text-[#9E9A92] leading-relaxed">
                    강연대나 방송실 공용 PC에서 설교 대본과 원고 유출을 방지하기 위해 4자리 숫자 비밀번호를 지정해 주세요.
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[11px] text-[#9E9A92] mb-1.5">
                        새 4자리 PIN 번호
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        autoFocus
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#121215] text-[#F2EFE9] placeholder-[#6A665F] focus:outline-none focus:bg-[#16161B] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9E9A92] mb-1.5">
                        PIN 번호 확인 (재입력)
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#121215] text-[#F2EFE9] placeholder-[#6A665F] focus:outline-none focus:bg-[#16161B] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={pin.length !== 4 || confirmPin.length !== 4 || isSubmitting}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#F2EFE9] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed text-[#09090A] font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>PIN 설정 완료 및 잠금 활성화</span>
                    </button>
                  </div>
                </form>
              )}

              {/* View 3: Change PIN */}
              {viewMode === 'change' && (
                <form onSubmit={handleChangePin} className="space-y-4">
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[11px] text-[#9E9A92] mb-1.5">
                        현재 4자리 PIN 번호
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={currentPin}
                        onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        autoFocus
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#121215] text-[#F2EFE9] placeholder-[#6A665F] focus:outline-none focus:bg-[#16161B] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9E9A92] mb-1.5">
                        새로운 4자리 PIN 번호
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#121215] text-[#F2EFE9] placeholder-[#6A665F] focus:outline-none focus:bg-[#16161B] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#9E9A92] mb-1.5">
                        새 PIN 번호 확인
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#121215] text-[#F2EFE9] placeholder-[#6A665F] focus:outline-none focus:bg-[#16161B] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setViewMode('manage')}
                      className="flex-1 py-2.5 rounded-xl bg-[#18181D] hover:bg-[#22222A] text-[#9E9A92] hover:text-[#F2EFE9] text-xs font-medium cursor-pointer transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={currentPin.length !== 4 || pin.length !== 4 || confirmPin.length !== 4 || isSubmitting}
                      className="flex-1 py-2.5 rounded-xl bg-[#F2EFE9] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed text-[#09090A] font-medium text-xs transition-colors cursor-pointer"
                    >
                      변경 저장
                    </button>
                  </div>
                </form>
              )}

              {/* View 4: Remove PIN */}
              {viewMode === 'remove' && (
                <form onSubmit={handleRemovePin} className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-rose-950/35 text-xs text-rose-200 leading-relaxed">
                    PIN 설정을 해제하면 브라우저 재접속 시 별도의 암호 입력 없이 스튜디오가 바로 열립니다.
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#9E9A92] mb-1.5">
                      해제 확인을 위해 현재 4자리 PIN을 입력하세요
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      pattern="\d{4}"
                      value={currentPin}
                      onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      autoFocus
                      className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#121215] text-[#F2EFE9] placeholder-[#6A665F] focus:outline-none focus:bg-[#16161B] transition-colors"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setViewMode('manage')}
                      className="flex-1 py-2.5 rounded-xl bg-[#18181D] hover:bg-[#22222A] text-[#9E9A92] hover:text-[#F2EFE9] text-xs font-medium cursor-pointer transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={currentPin.length !== 4 || isSubmitting}
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-medium text-xs transition-colors cursor-pointer"
                    >
                      PIN 잠금 해제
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
