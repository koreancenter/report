import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[12.5px] font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        title="Report M을 기기에 오프라인 앱으로 설치"
        aria-label="Report M 앱 설치"
      >
        <Download className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
        <span>앱 설치</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[2px] border border-[var(--studio-border-strong)] bg-transparent hover:bg-[var(--studio-surface-hover)] text-[12.5px] font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="iPhone / iPad 홈 화면에 앱으로 추가"
        >
          <Download className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
          <span>앱 설치</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--studio-backdrop)] p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-elevated)] p-6 text-[var(--studio-ink)] shadow-[var(--studio-canvas-shadow)] space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 id="ios-install-title" className="text-[16px] font-bold tracking-[-0.02em]">
                  iPhone / iPad 앱 설치 안내
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="닫기"
                  className="p-1 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-[13.5px] leading-[1.65] text-[var(--studio-ink-secondary)] list-decimal pl-5">
                <li>Safari 하단 또는 상단의 <strong>공유</strong> 버튼을 누릅니다.</li>
                <li>메뉴에서 <strong>홈 화면에 추가</strong>를 선택합니다.</li>
                <li>오른쪽 상단 <strong>추가</strong>를 누르면 오프라인 앱으로 바로 실행됩니다.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-9 rounded-[2px] bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] text-[13.5px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                확인
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
