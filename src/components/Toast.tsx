import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title?: string;
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer = React.memo(function ToastContainer({ toasts, onDismiss }: ToastProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
              toast.type === 'error'
                ? 'bg-[#1C1214]/95 text-rose-200'
                : 'bg-[#141418]/95 text-[#F2EFE9]'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#DFD6C7]" />}
              {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400" />}
              {toast.type === 'info' && <Info className="w-4 h-4 text-[#DFD6C7]" />}
            </div>

            <div className="flex-1 text-xs leading-relaxed font-normal tracking-wide">
              {toast.title && <div className="font-medium text-[#F2EFE9] mb-0.5">{toast.title}</div>}
              <div className={toast.type === 'error' ? 'text-rose-200/90' : 'text-[#9E9A92]'}>{toast.message}</div>
            </div>

            <button
              onClick={() => onDismiss(toast.id)}
              className="shrink-0 text-[#6A665F] hover:text-[#F2EFE9] transition-colors p-0.5 cursor-pointer"
              aria-label="닫기"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
});
