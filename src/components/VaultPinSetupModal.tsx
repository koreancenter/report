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
          className="fixed inset-0 z-50 bg-[#08090C]/80 backdrop-blur-md flex items-center justify-center p-4 select-none font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="w-full max-w-md bg-[#0D1017]/95 border border-[#1E2634] rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-[#1E2634] bg-[#10141D]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#8EC5FC]/15 border border-[#8EC5FC]/30 flex items-center justify-center text-[#8EC5FC]">
                  <Lock className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                    로컬 세션 PIN 잠금 관리
                    <span className="text-[10px] font-mono text-[#BAE6FD] uppercase tracking-wider bg-[#8EC5FC]/12 px-2 py-0.5 rounded border border-[#8EC5FC]/25">
                      VAULT LOCK
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    공용 PC 및 강연대 보호를 위한 4자리 암호키 설정
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#141C2B] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              {/* Error Callout */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center gap-2 text-xs text-rose-300">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* View 1: Manage Existing PIN */}
              {viewMode === 'manage' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-emerald-300">보안 PIN 잠금이 활성화되어 있습니다</h4>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        화면을 닫거나 '지금 스튜디오 잠금'을 실행하면 4자리 PIN을 입력하기 전까지 원고가 보호됩니다.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      type="button"
                      onClick={handleLockNow}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#8EC5FC] hover:bg-[#A8D4FE] text-[#08090C] font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
                    >
                      <Lock className="w-4 h-4" />
                      <span>지금 스튜디오 즉시 잠금 (Lock Studio)</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('change');
                          setErrorMsg('');
                        }}
                        className="py-2 px-3 rounded-xl bg-[#141C2B] hover:bg-[#1A2436] text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#242E40]"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#8EC5FC]" />
                        <span>PIN 번호 변경</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('remove');
                          setErrorMsg('');
                        }}
                        className="py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-rose-500/25"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                        <span>PIN 잠금 해제/삭제</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* View 2: Setup New PIN */}
              {viewMode === 'setup' && (
                <form onSubmit={handleSaveNewPin} className="space-y-4">
                  <div className="text-xs text-slate-300 leading-relaxed">
                    강연대나 방송실 공용 PC에서 설교 대본과 원고 유출을 방지하기 위해 4자리 숫자 비밀번호를 지정해 주세요.
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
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
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#090B10] border border-[#1E2634] text-white focus:outline-none focus:border-[#8EC5FC] focus:ring-1 focus:ring-[#8EC5FC]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
                        PIN 번호 확인 (재입력)
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#090B10] border border-[#1E2634] text-white focus:outline-none focus:border-[#8EC5FC] focus:ring-1 focus:ring-[#8EC5FC]"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={pin.length !== 4 || confirmPin.length !== 4 || isSubmitting}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#8EC5FC] hover:bg-[#A8D4FE] disabled:opacity-30 disabled:cursor-not-allowed text-[#08090C] font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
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
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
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
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2 px-4 rounded-xl bg-[#090B10] border border-[#1E2634] text-white focus:outline-none focus:border-[#8EC5FC]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
                        새로운 4자리 PIN 번호
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2 px-4 rounded-xl bg-[#090B10] border border-[#1E2634] text-white focus:outline-none focus:border-[#8EC5FC]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-slate-400 mb-1">
                        새 PIN 번호 확인
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        pattern="\d{4}"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full text-center tracking-[0.5em] text-lg font-mono py-2 px-4 rounded-xl bg-[#090B10] border border-[#1E2634] text-white focus:outline-none focus:border-[#8EC5FC]"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setViewMode('manage')}
                      className="flex-1 py-2 rounded-xl bg-[#141C2B] hover:bg-[#1A2436] text-slate-300 text-xs font-medium cursor-pointer border border-[#242E40]"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={currentPin.length !== 4 || pin.length !== 4 || confirmPin.length !== 4 || isSubmitting}
                      className="flex-1 py-2 rounded-xl bg-[#8EC5FC] hover:bg-[#A8D4FE] disabled:opacity-30 disabled:cursor-not-allowed text-[#08090C] font-semibold text-xs transition-all cursor-pointer"
                    >
                      변경 저장
                    </button>
                  </div>
                </form>
              )}

              {/* View 4: Remove PIN */}
              {viewMode === 'remove' && (
                <form onSubmit={handleRemovePin} className="space-y-4">
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                    PIN 설정을 해제하면 브라우저 재접속 시 별도의 암호 입력 없이 스튜디오가 바로 열립니다.
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-1">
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
                      className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 px-4 rounded-xl bg-[#090B10] border border-[#1E2634] text-white focus:outline-none focus:border-rose-400"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setViewMode('manage')}
                      className="flex-1 py-2 rounded-xl bg-[#141C2B] hover:bg-[#1A2436] text-slate-300 text-xs font-medium cursor-pointer border border-[#242E40]"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={currentPin.length !== 4 || isSubmitting}
                      className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-semibold text-xs transition-all cursor-pointer"
                    >
                      PIN 잠금 완전 해제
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
