import React, { useState, useRef, useEffect } from 'react';
import { Check, Copy, ChevronDown } from 'lucide-react';
import { LegalTabKey } from './LegalNoticeModal';

export interface EditorialFooterProps {
  onOpenLegalTab: (tab: LegalTabKey) => void;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

const LEGAL_MENU_ITEMS: { tab: LegalTabKey; label: string }[] = [
  { tab: 'privacy', label: '개인정보처리방침' },
  { tab: 'terms', label: '이용약관' },
  { tab: 'licenses', label: '오픈소스 라이선스' },
  { tab: 'community', label: '커뮤니티 이용 규약' },
  { tab: 'cookies', label: '쿠키 정책' },
];

const RELATED_SITES: { name: string; href: string }[] = [
  { name: '비전트립 플랫폼', href: 'https://visiontrip.kwavemission.org' },
  { name: '디지털 명함', href: 'https://eerum.goguma.app' },
  { name: 'AI Podium', href: 'https://aipodium.net' },
  { name: 'AI 앱 기획', href: 'https://goguma.app' },
  { name: 'AI 슬라이드', href: 'https://vibeslide.goguma.app' },
  { name: 'AI 자산관리', href: 'https://vibevault.goguma.app' },
  { name: 'AI 일정관리', href: 'https://vibecalendar.goguma.app' },
];

export const EditorialFooter: React.FC<EditorialFooterProps> = ({
  onOpenLegalTab,
  onToast,
}) => {
  const [copiedKakao, setCopiedKakao] = useState(false);
  const [isSitesOpen, setIsSitesOpen] = useState(false);
  const sitesDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSitesOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (sitesDropdownRef.current && !sitesDropdownRef.current.contains(e.target as Node)) {
        setIsSitesOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsSitesOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isSitesOpen]);

  const handleCopyKakao = async () => {
    try {
      await navigator.clipboard.writeText('kwavemission');
      setCopiedKakao(true);
      onToast?.('success', '카카오톡 ID (kwavemission)가 클립보드에 복사되었습니다.', '복사 완료');
      setTimeout(() => setCopiedKakao(false), 2000);
    } catch (_) {}
  };

  return (
    <footer
      aria-label="Report M Colophon"
      className="pt-12 pb-10 border-t border-[var(--studio-border)] font-[family-name:var(--font-editorial-sans)] text-[var(--studio-ink)]"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
        {/* Column 1: Organization (단체정보) */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-[13px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)] pb-2.5 border-b border-[var(--studio-border)]">
            단체정보
          </h3>

          <div className="space-y-2.5 text-[14px] leading-[1.65] text-[var(--studio-ink-secondary)]">
            <p className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--studio-ink)]">
              케이웨이브 미션 선교지원실
            </p>

            <p className="font-mono text-[13px] font-medium tabular-nums text-[var(--studio-ink-muted)]">
              고유번호: 106-82-76139
            </p>

            <div>
              <a
                href="mailto:admin@kwavemission.org"
                className="font-mono text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-accent)] hover:underline underline-offset-4 transition-colors"
              >
                admin@kwavemission.org
              </a>
            </div>

            <div>
              <button
                type="button"
                onClick={handleCopyKakao}
                className="group inline-flex items-center gap-2 text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer"
                title="클릭하여 카카오톡 ID 복사"
              >
                <span>
                  카카오톡:{' '}
                  <span className="font-mono font-semibold text-[var(--studio-ink)]">
                    kwavemission
                  </span>
                </span>
                {copiedKakao ? (
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--studio-accent)]">
                    <Check className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>복사됨</span>
                  </span>
                ) : (
                  <Copy
                    className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-accent)] transition-colors"
                    strokeWidth={1.7}
                  />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Column 2: Legal & Governance (푸터 메뉴) */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-[13px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)] pb-2.5 border-b border-[var(--studio-border)]">
            푸터 메뉴
          </h3>

          <ul className="space-y-2.5">
            {LEGAL_MENU_ITEMS.map((item) => (
              <li key={item.tab}>
                <button
                  type="button"
                  onClick={() => onOpenLegalTab(item.tab)}
                  className="group w-full text-left py-0.5 text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-accent)] hover:underline underline-offset-4 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Related Sites Dropdown (관련 사이트 — Service Names Only) */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-[13px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)] pb-2.5 border-b border-[var(--studio-border)]">
            관련 사이트
          </h3>

          <div ref={sitesDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsSitesOpen((prev) => !prev)}
              aria-expanded={isSitesOpen}
              aria-haspopup="menu"
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-[2px] border text-[14px] font-medium transition-colors cursor-pointer ${
                isSitesOpen
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
                  : 'border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink)]'
              }`}
            >
              <span className="truncate">관련 서비스 바로가기</span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--studio-ink-muted)] shrink-0 transition-transform duration-150 ${
                  isSitesOpen ? 'rotate-180 text-[var(--studio-accent)]' : ''
                }`}
                strokeWidth={1.8}
              />
            </button>

            {isSitesOpen && (
              <div
                role="menu"
                aria-label="관련 사이트 목록"
                className="absolute bottom-full left-0 right-0 mb-1.5 z-30 bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] divide-y divide-[var(--studio-border)] overflow-hidden"
              >
                {RELATED_SITES.map((site) => (
                  <a
                    key={site.href}
                    role="menuitem"
                    href={site.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsSitesOpen(false)}
                    className="group flex items-center justify-between gap-3 px-4 py-3 text-[14px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors"
                  >
                    <span className="truncate group-hover:text-[var(--studio-ink)]">
                      {site.name}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[13px] font-medium text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-accent)] transition-colors shrink-0"
                    >
                      ↗
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Column 4: Movement Banner (배너) */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-[13px] font-semibold tracking-[0.04em] text-[var(--studio-ink-muted)] pb-2.5 border-b border-[var(--studio-border)]">
            배너
          </h3>

          <a
            href="https://nettodot.org"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-3 px-4 py-3 rounded-[2px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] transition-colors"
          >
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--studio-ink)] truncate">
              Net-to-Dot Movement Member
            </span>
            <span
              aria-hidden="true"
              className="text-[14px] font-medium text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-accent)] transition-colors shrink-0"
            >
              ↗
            </span>
          </a>
        </div>
      </div>

      {/* Quiet Colophon Baseline */}
      <div className="mt-10 pt-5 border-t border-[var(--studio-border)] text-[13px] font-medium text-[var(--studio-ink-muted)]">
        <span>Report M · 케이웨이브 미션 선교지원실</span>
      </div>
    </footer>
  );
};
