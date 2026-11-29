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
    <div className="toast-container fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-md pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-[2px] border shadow-[var(--studio-canvas-shadow)] ${
              toast.type === 'error'
                ? 'bg-[var(--studio-surface)] border-[var(--studio-accent)] text-[var(--studio-ink)]'
                : 'bg-[var(--studio-surface)] border-[var(--studio-border)] text-[var(--studio-ink)]'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[var(--studio-accent)]" />}
              {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-[var(--studio-accent)]" />}
              {toast.type === 'info' && <Info className="w-4 h-4 text-[var(--studio-accent)]" />}
            </div>

            <div className="flex-1 text-[14px] leading-relaxed font-normal tracking-wide">
              {toast.title && (
                <div className={`font-semibold mb-0.5 ${toast.type === 'error' ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'}`}>
                  {toast.title}
                </div>
              )}
              <div className={`font-medium ${toast.type === 'error' ? 'text-[var(--studio-ink)]' : 'text-[var(--studio-ink-secondary)]'}`}>
                {toast.message}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="shrink-0 transition-colors p-0.5 cursor-pointer rounded-[2px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--studio-accent)] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]"
              aria-label="닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
});
