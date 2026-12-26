import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 left-5 z-50 pointer-events-none select-none flex items-center gap-2 px-3 py-1.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-ink)] text-[var(--studio-bg)] text-[12px] font-medium shadow-[0_8px_24px_rgba(0,0,0,0.22)]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0 opacity-85" strokeWidth={1.7} />
      <span>오프라인 모드 · 로컬 캐시로 계속 편집할 수 있습니다</span>
    </div>
  );
};
