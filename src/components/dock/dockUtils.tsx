import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { TransitionType } from '../../types';

export interface ToolbarIconButtonProps {
  icon: React.ReactNode;
  tooltip: string;
  ariaLabel: string;
  isActive?: boolean;
  isPrimary?: boolean;
  disabled?: boolean;
  role?: 'switch' | 'button';
  ariaChecked?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  badgeDot?: boolean;
}

export const ToolbarIconButton: React.FC<ToolbarIconButtonProps> = ({
  icon,
  tooltip,
  ariaLabel,
  isActive = false,
  isPrimary = false,
  disabled = false,
  role,
  ariaChecked,
  onClick,
  className = '',
  badgeDot = false,
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideTooltip = useCallback(() => {
    clearTimer();
    setTooltipPos(null);
  }, [clearTimer]);

  const scheduleTooltip = useCallback(() => {
    if (disabled) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      const el = btnRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const clampedLeft = Math.max(56, Math.min(rect.left + rect.width / 2, window.innerWidth - 56));
      setTooltipPos({
        top: rect.top - 6,
        left: clampedLeft,
      });
    }, 100);
  }, [clearTimer, disabled]);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        role={role}
        aria-checked={ariaChecked}
        aria-label={ariaLabel}
        aria-pressed={role !== 'switch' ? (isActive || undefined) : undefined}
        disabled={disabled}
        onClick={(e) => {
          hideTooltip();
          onClick?.(e);
        }}
        onMouseEnter={scheduleTooltip}
        onMouseLeave={hideTooltip}
        onFocus={scheduleTooltip}
        onBlur={hideTooltip}
        onPointerDown={hideTooltip}
        className={`relative w-8 h-8 rounded-[3px] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-30 disabled:pointer-events-none ${
          isPrimary
            ? 'bg-[var(--studio-accent)] text-[var(--studio-accent-ink)] hover:opacity-90'
            : isActive
            ? 'bg-current/8 text-[var(--studio-accent)] opacity-100'
            : 'text-[var(--studio-ink)] opacity-60 hover:opacity-100 hover:bg-current/6'
        } ${className}`}
      >
        {icon}
        {badgeDot && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[var(--studio-accent)]"
          />
        )}
      </button>

      {typeof document !== 'undefined' &&
        tooltipPos &&
        !disabled &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: `${tooltipPos.top}px`,
              left: `${tooltipPos.left}px`,
              transform: 'translate(-50%, -100%)',
              zIndex: 9999,
            }}
            className="px-2 py-1 rounded-[3px] bg-[var(--studio-ink)] text-[var(--studio-bg)] text-[11px] font-mono leading-tight tracking-[-0.01em] shadow-[0_6px_16px_-4px_rgba(0,0,0,0.28)] whitespace-nowrap pointer-events-none select-none"
          >
            {tooltip}
          </div>,
          document.body
        )}
    </>
  );
};

export type DrawerType =
  | 'typography'
  | 'theme'
  | 'palette'
  | 'background'
  | 'layout'
  | 'transition'
  | null;

export const TRANSITION_LABEL_MAP: Record<TransitionType, string> = {
  fade: '부드러운 페이드',
  slide: '가로 슬라이드',
  zoom: '줌 디졸브',
  rise: '수직 상승',
  flip: '3D 플립',
  blur: '시네마틱 블러',
  stack: '카드 스택',
  'slide-vertical': '수직 슬라이드',
  none: '효과 없음'
};

export interface TransitionGalleryOption {
  id: TransitionType;
  name: string;
  badge: string;
}

export const TRANSITION_GALLERY_OPTIONS: TransitionGalleryOption[] = [
  { id: 'none', name: '효과 없음', badge: 'Direct Cut' },
  { id: 'fade', name: '부드러운 페이드', badge: 'Cross Dissolve' },
  { id: 'slide', name: '가로 슬라이드', badge: 'Horizontal Glide' },
  { id: 'zoom', name: '줌 디졸브', badge: 'Optical Scale' },
  { id: 'rise', name: '수직 상승', badge: 'Vertical Rise' },
  { id: 'flip', name: '3D 플립', badge: 'Spatial Turn' },
  { id: 'blur', name: '시네마틱 블러', badge: 'Soft Focus' },
  { id: 'stack', name: '카드 스택', badge: 'Layered Folio' }
];

/**
 * Architectural wireframe miniature SVG for each editorial layout
 */
export function LayoutWireframe({ id, active }: { id: string; active?: boolean }) {
  const stroke = active ? 'var(--studio-accent)' : 'var(--studio-ink-muted)';
  const fill = active ? 'var(--studio-border-strong)' : 'var(--studio-border)';

  switch (id) {
    case 'cover':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="8" y="9" width="24" height="3" rx="0.5" fill={stroke} />
          <rect x="12" y="15" width="16" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'quote':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <path d="M10 8c-1.5 1-2 2.5-2 4h3v4H8v-2c0-3 1.5-5 3-6l-1 0zm6 0c-1.5 1-2 2.5-2 4h3v4h-3v-2c0-3 1.5-5 3-6l-1 0z" fill={stroke} />
          <rect x="18" y="11" width="16" height="2" rx="0.5" fill={fill} />
          <rect x="18" y="15" width="12" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'split':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="6" width="12" height="14" rx="0.5" fill={fill} />
          <rect x="20" y="7" width="16" height="2" rx="0.5" fill={stroke} />
          <rect x="20" y="11" width="16" height="1.5" rx="0.5" fill={fill} />
          <rect x="20" y="14.5" width="13" height="1.5" rx="0.5" fill={fill} />
          <rect x="20" y="18" width="15" height="1.5" rx="0.5" fill={fill} />
        </svg>
      );
    case 'lookbook':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="6" width="8" height="14" rx="0.5" fill={fill} />
          <rect x="16" y="6" width="8" height="14" rx="0.5" fill={fill} />
          <rect x="27" y="6" width="8" height="14" rx="0.5" fill={fill} />
        </svg>
      );
    case 'content-focus':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="6" y="5" width="16" height="2.5" rx="0.5" fill={stroke} />
          <rect x="6" y="9" width="8" height="1" rx="0.5" fill={stroke} />
          <rect x="6" y="12" width="28" height="1.8" rx="0.5" fill={fill} />
          <rect x="6" y="15" width="26" height="1.8" rx="0.5" fill={fill} />
          <rect x="6" y="18" width="22" height="1.8" rx="0.5" fill={fill} />
        </svg>
      );
    case 'visual-split':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="5" width="14" height="16" rx="0.5" fill={fill} stroke={stroke} strokeWidth="0.8" />
          <rect x="22" y="8" width="14" height="2" rx="0.5" fill={stroke} />
          <rect x="22" y="13" width="13" height="1.5" rx="0.5" fill={fill} />
          <rect x="22" y="17" width="10" height="1.5" rx="0.5" fill={fill} />
        </svg>
      );
    case 'gallery':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="5" width="13" height="7" rx="0.5" fill={fill} />
          <rect x="22" y="5" width="13" height="7" rx="0.5" fill={fill} />
          <rect x="5" y="14" width="13" height="7" rx="0.5" fill={fill} />
          <rect x="22" y="14" width="13" height="7" rx="0.5" fill={fill} />
        </svg>
      );
    case 'two-column':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="5" y="6" width="13" height="14" rx="0.5" fill={fill} />
          <rect x="22" y="6" width="13" height="14" rx="0.5" fill={fill} />
          <line x1="20" y1="5" x2="20" y2="21" stroke={stroke} strokeWidth="0.8" strokeDasharray="1 1" />
        </svg>
      );
    case 'stats':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="6" y="6" width="12" height="6" rx="0.5" fill={fill} />
          <rect x="22" y="6" width="12" height="6" rx="0.5" fill={fill} />
          <rect x="6" y="14" width="12" height="6" rx="0.5" fill={fill} />
          <rect x="22" y="14" width="12" height="6" rx="0.5" fill={fill} />
        </svg>
      );
    case 'list':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <circle cx="7" cy="8" r="1.5" fill={stroke} />
          <rect x="11" y="7" width="22" height="2" rx="0.5" fill={fill} />
          <circle cx="7" cy="13" r="1.5" fill={stroke} />
          <rect x="11" y="12" width="18" height="2" rx="0.5" fill={fill} />
          <circle cx="7" cy="18" r="1.5" fill={stroke} />
          <rect x="11" y="17" width="24" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'terminal':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <path d="M6 8l3 3-3 3" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="12" y1="14" x2="18" y2="14" stroke={fill} strokeWidth="1.2" />
          <rect x="6" y="17" width="26" height="1.5" rx="0.5" fill={fill} />
        </svg>
      );
    case 'process':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="8" width="7.5" height="10" rx="0.5" fill={fill} />
          <path d="M12.5 13h3m-1.2-1.2L15.5 13l-1.2 1.2" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="16.2" y="8" width="7.5" height="10" rx="0.5" fill={fill} />
          <path d="M24.7 13h3m-1.2-1.2L27.7 13l-1.2 1.2" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="28.5" y="8" width="7.5" height="10" rx="0.5" fill={fill} />
        </svg>
      );
    case 'timeline':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <line x1="5" y1="11" x2="35" y2="11" stroke={stroke} strokeWidth="0.9" />
          <circle cx="9" cy="11" r="1.6" fill={stroke} />
          <circle cx="20" cy="11" r="1.6" fill={stroke} />
          <circle cx="31" cy="11" r="1.6" fill={stroke} />
          <rect x="6" y="15" width="6" height="4" rx="0.5" fill={fill} />
          <rect x="17" y="15" width="6" height="4" rx="0.5" fill={fill} />
          <rect x="28" y="15" width="6" height="4" rx="0.5" fill={fill} />
        </svg>
      );
    case 'matrix':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <line x1="20" y1="5" x2="20" y2="21" stroke={stroke} strokeWidth="0.9" />
          <line x1="6" y1="13" x2="34" y2="13" stroke={stroke} strokeWidth="0.9" />
          <rect x="8" y="7" width="9" height="4" rx="0.5" fill={fill} />
          <rect x="23" y="7" width="9" height="4" rx="0.5" fill={fill} />
          <rect x="8" y="15" width="9" height="4" rx="0.5" fill={fill} />
          <rect x="23" y="15" width="9" height="4" rx="0.5" fill={fill} />
        </svg>
      );
    case 'scripture':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <line x1="7" y1="7" x2="33" y2="7" stroke={stroke} strokeWidth="0.8" />
          <rect x="8" y="10.5" width="24" height="2" rx="0.5" fill={stroke} />
          <rect x="11" y="14" width="18" height="1.8" rx="0.5" fill={fill} />
          <line x1="7" y1="19" x2="33" y2="19" stroke={stroke} strokeWidth="0.8" />
        </svg>
      );
    case 'prayer':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="6" width="9" height="14" rx="0.5" fill={fill} />
          <line x1="15.5" y1="5" x2="15.5" y2="21" stroke={stroke} strokeWidth="0.8" />
          <rect x="18" y="6.5" width="3" height="2" rx="0.5" fill={stroke} />
          <rect x="22.5" y="6.5" width="13.5" height="2" rx="0.5" fill={fill} />
          <rect x="18" y="12" width="3" height="2" rx="0.5" fill={stroke} />
          <rect x="22.5" y="12" width="12" height="2" rx="0.5" fill={fill} />
          <rect x="18" y="17.5" width="3" height="2" rx="0.5" fill={stroke} />
          <rect x="22.5" y="17.5" width="13.5" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'field-report':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="4" width="18" height="2" rx="0.5" fill={stroke} />
          <line x1="4" y1="7.5" x2="36" y2="7.5" stroke={fill} strokeWidth="0.8" />
          <rect x="4" y="10" width="15" height="11" rx="0.5" fill={fill} stroke={stroke} strokeWidth="0.7" />
          <rect x="22" y="10.5" width="14" height="1.8" rx="0.5" fill={fill} />
          <rect x="22" y="14" width="12" height="1.8" rx="0.5" fill={fill} />
          <rect x="22" y="17.5" width="14" height="1.8" rx="0.5" fill={fill} />
        </svg>
      );
    case 'stewardship':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="7" width="12" height="2.2" rx="0.5" fill={stroke} />
          <rect x="4" y="11" width="9" height="2.2" rx="0.5" fill={fill} />
          <rect x="4" y="15" width="6" height="2.2" rx="0.5" fill={fill} />
          <rect x="20" y="6" width="16" height="14" rx="0.5" fill="none" stroke={stroke} strokeWidth="0.8" />
          <line x1="20" y1="10.5" x2="36" y2="10.5" stroke={stroke} strokeWidth="0.7" />
          <line x1="20" y1="15" x2="36" y2="15" stroke={fill} strokeWidth="0.7" />
        </svg>
      );
    case 'testimony':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="4.5" width="11" height="17" rx="0.5" fill={fill} stroke={stroke} strokeWidth="0.7" />
          <rect x="18" y="6" width="17" height="2.2" rx="0.5" fill={stroke} />
          <line x1="18" y1="10.5" x2="35" y2="10.5" stroke={fill} strokeWidth="0.8" />
          <rect x="18" y="13" width="16" height="1.8" rx="0.5" fill={fill} />
          <rect x="18" y="16.5" width="13" height="1.8" rx="0.5" fill={fill} />
        </svg>
      );
    case 'partnership':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="4.5" width="19" height="2.8" rx="0.5" fill={stroke} />
          <line x1="4" y1="10" x2="36" y2="10" stroke={stroke} strokeWidth="0.8" />
          <rect x="4" y="12.5" width="9" height="8" rx="0.5" fill={fill} />
          <rect x="15.5" y="12.5" width="9" height="8" rx="0.5" fill={fill} />
          <rect x="27" y="12.5" width="9" height="8" rx="0.5" fill={fill} />
        </svg>
      );
    case 'section-divider':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="14" y="6" width="12" height="1.8" rx="0.5" fill={stroke} opacity="0.65" />
          <line x1="16" y1="10" x2="24" y2="10" stroke={stroke} strokeWidth="1.2" />
          <rect x="7" y="13" width="26" height="3.2" rx="0.5" fill={stroke} />
          <rect x="12" y="18.5" width="16" height="1.6" rx="0.5" fill={fill} />
        </svg>
      );
    case 'big-number':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="12" y="4" width="16" height="1.6" rx="0.5" fill={fill} />
          <rect x="11" y="8" width="18" height="9" rx="1" fill={stroke} />
          <rect x="9" y="19.5" width="22" height="2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'kpi-triple':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="4" width="16" height="2" rx="0.5" fill={stroke} />
          <rect x="4" y="10" width="9" height="10" rx="0.5" fill={fill} />
          <rect x="15.5" y="10" width="9" height="10" rx="0.5" fill={fill} />
          <rect x="27" y="10" width="9" height="10" rx="0.5" fill={fill} />
          <line x1="4" y1="10" x2="13" y2="10" stroke={stroke} strokeWidth="1.2" />
          <line x1="15.5" y1="10" x2="24.5" y2="10" stroke={stroke} strokeWidth="1.2" />
          <line x1="27" y1="10" x2="36" y2="10" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'three-column':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="4" width="14" height="2" rx="0.5" fill={stroke} />
          <rect x="4" y="9" width="9" height="1.5" rx="0.5" fill={stroke} opacity="0.8" />
          <rect x="4" y="12.5" width="9" height="8" rx="0.5" fill={fill} />
          <rect x="15.5" y="9" width="9" height="1.5" rx="0.5" fill={stroke} opacity="0.8" />
          <rect x="15.5" y="12.5" width="9" height="8" rx="0.5" fill={fill} />
          <rect x="27" y="9" width="9" height="1.5" rx="0.5" fill={stroke} opacity="0.8" />
          <rect x="27" y="12.5" width="9" height="8" rx="0.5" fill={fill} />
        </svg>
      );
    case 'four-grid':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="4" width="15" height="8" rx="0.5" fill={fill} stroke={stroke} strokeWidth="0.6" />
          <rect x="21" y="4" width="15" height="8" rx="0.5" fill={fill} stroke={stroke} strokeWidth="0.6" />
          <rect x="4" y="14" width="15" height="8" rx="0.5" fill={fill} stroke={stroke} strokeWidth="0.6" />
          <rect x="21" y="14" width="15" height="8" rx="0.5" fill={fill} stroke={stroke} strokeWidth="0.6" />
        </svg>
      );
    case 'before-after':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="7" width="12" height="14" rx="0.5" fill={fill} />
          <path d="M18 14h4m-1.5-2l1.8 2-1.8 2" stroke={stroke} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="24" y="7" width="12" height="14" rx="0.5" fill={fill} stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'faq-qa':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="5" width="11" height="3" rx="0.5" fill={stroke} />
          <rect x="18" y="5" width="18" height="3" rx="0.5" fill={fill} />
          <line x1="4" y1="10.5" x2="36" y2="10.5" stroke={fill} strokeWidth="0.8" />
          <rect x="4" y="13" width="11" height="3" rx="0.5" fill={stroke} />
          <rect x="18" y="13" width="18" height="3" rx="0.5" fill={fill} />
          <line x1="4" y1="18.5" x2="36" y2="18.5" stroke={fill} strokeWidth="0.8" />
          <rect x="4" y="20.5" width="11" height="2.2" rx="0.5" fill={stroke} />
          <rect x="18" y="20.5" width="15" height="2.2" rx="0.5" fill={fill} />
        </svg>
      );
    case 'profile-team':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="4" width="12" height="18" rx="1" fill={fill} stroke={stroke} strokeWidth="0.7" />
          <rect x="19" y="6" width="10" height="1.8" rx="0.5" fill={stroke} />
          <rect x="19" y="10" width="16" height="3" rx="0.5" fill={stroke} />
          <rect x="19" y="15.5" width="17" height="1.8" rx="0.5" fill={fill} />
          <rect x="19" y="19" width="13" height="1.8" rx="0.5" fill={fill} />
        </svg>
      );
    case 'schedule-table':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="4" y="6" width="32" height="4" rx="0.5" fill={stroke} />
          <rect x="4" y="11" width="32" height="3" fill={fill} opacity="0.6" />
          <rect x="4" y="15" width="32" height="3" fill={fill} opacity="0.4" />
          <rect x="4" y="19" width="32" height="3" fill={fill} opacity="0.6" />
          <line x1="15" y1="6" x2="15" y2="22" stroke={stroke} strokeWidth="0.6" opacity="0.6" />
          <line x1="27" y1="6" x2="27" y2="22" stroke={stroke} strokeWidth="0.6" opacity="0.6" />
        </svg>
      );
    case 'image-full':
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" fill={fill} />
          <rect x="4" y="14" width="24" height="3" rx="0.5" fill={stroke} />
          <rect x="4" y="18.5" width="16" height="2" rx="0.5" fill={stroke} opacity="0.65" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 26" className="w-10 h-6 shrink-0" fill="none">
          <rect x="0.5" y="0.5" width="39" height="25" rx="1" stroke={stroke} strokeWidth="1" />
          <rect x="6" y="6" width="28" height="14" rx="0.5" fill={fill} />
        </svg>
      );
  }
}

/**
 * Visual Geometric Icon representing each Transition Animation Style
 */
export function TransitionVisualIcon({
  type,
  className = 'w-4 h-4',
  strokeWidth = 1.5
}: {
  type: TransitionType;
  className?: string;
  strokeWidth?: number;
}) {
  switch (type) {
    case 'slide':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="가로 슬라이드">
          <path d="M2.5 8.5h4M1.5 12h5M3 15.5h3.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" opacity="0.65" />
          <rect x="8.5" y="4.5" width="12" height="15" rx="1" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'zoom':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="줌 디졸브">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray="3 2" opacity="0.6" />
          <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.25" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'fade':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="부드러운 페이드">
          <rect x="4" y="4" width="16" height="16" rx="1" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray="2.5 2" opacity="0.5" />
          <rect x="7" y="7" width="10" height="10" rx="1" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth={strokeWidth * 0.8} />
        </svg>
      );
    case 'rise':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="수직 상승">
          <rect x="5.5" y="4" width="13" height="11" rx="1" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.2" />
          <path d="M12 21v-4m-3.5 2.5l3.5-3 3.5 3" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'flip':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="3D 플립">
          <path d="M7 4h10c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H7c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth={strokeWidth * 0.9} fill="currentColor" fillOpacity="0.15" />
          <path d="M12 3.5v17M3.5 9l2.5-2.5-2.5-2.5M20.5 15l-2.5 2.5 2.5 2.5" stroke="currentColor" strokeWidth={strokeWidth * 0.85} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'blur':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="시네마틱 블러">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth={1} strokeDasharray="1.5 2.5" opacity="0.5" />
          <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth={strokeWidth * 0.9} fill="currentColor" fillOpacity="0.3" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" fillOpacity="0.8" />
        </svg>
      );
    case 'stack':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="카드 스택">
          <rect x="7.5" y="3.5" width="12" height="12" rx="1" stroke="currentColor" strokeWidth={strokeWidth * 0.8} opacity="0.4" />
          <rect x="4.5" y="7.5" width="12" height="12" rx="1" stroke="currentColor" strokeWidth={strokeWidth} fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'none':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-label="즉각 전환">
          <rect x="4.5" y="4.5" width="15" height="15" rx="1" stroke="currentColor" strokeWidth={strokeWidth} />
          <line x1="4.5" y1="19.5" x2="19.5" y2="4.5" stroke="currentColor" strokeWidth={strokeWidth * 0.8} strokeDasharray="3 2" opacity="0.5" />
        </svg>
      );
  }
}

interface HorizontalScrollShelfProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  enableVignette?: boolean;
}

export const HorizontalScrollShelf: React.FC<HorizontalScrollShelfProps> = ({
  children,
  className = '',
  enableVignette = true,
  ...props
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 6);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    checkScroll();

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 0) {
          e.preventDefault();
          el.scrollLeft += e.deltaY * 0.95;
          checkScroll();
        }
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => checkScroll())
        : null;
    if (observer) {
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
      observer?.disconnect();
    };
  }, [checkScroll, children]);

  return (
    <div className="relative flex-1 min-h-0 w-full overflow-hidden flex flex-col justify-center">
      {enableVignette && canScrollLeft && (
        <div
          className="absolute left-0 top-0 bottom-0 w-8 z-20 pointer-events-none"
          style={{ background: 'linear-gradient(to right, var(--studio-surface), transparent)' }}
        />
      )}
      {enableVignette && canScrollRight && (
        <div
          className="absolute right-0 top-0 bottom-0 w-8 z-20 pointer-events-none"
          style={{ background: 'linear-gradient(to left, var(--studio-surface), transparent)' }}
        />
      )}

      <div
        ref={scrollRef}
        className={`w-full flex items-center gap-3 overflow-x-auto flex-1 min-h-0 luxury-stealth-scroll ${className}`}
        {...props}
      >
        {children}
      </div>
    </div>
  );
};
