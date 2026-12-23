import React from 'react';
import { LeftSidebar, LeftSidebarProps, SidebarViewMode } from './LeftSidebar';
import { DetachedWindowRect } from '../hooks/useDetachedSubPanels';

const ARIA_LABELS: Record<SidebarViewMode, string> = {
  outline: '목차 플로팅 창',
  tiptap: '원고 편집 플로팅 창',
  markdown: '마크다운 플로팅 창',
};

export interface DetachedSubPanelWindowProps
  extends Omit<
    LeftSidebarProps,
    | 'standaloneMode'
    | 'viewMode'
    | 'onChangeViewMode'
    | 'floatingControls'
    | 'detachedModes'
    | 'onDetachMode'
    | 'onRedockMode'
    | 'onRedockAll'
    | 'onFocusDetachedMode'
  > {
  mode: SidebarViewMode;
  rect: DetachedWindowRect;
  zIndex: number;
  isInteracting: boolean;
  isHighlighted: boolean;
  onBringToFront: () => void;
  onRedock: () => void;
  onToggleMinimize: () => void;
  onResetPosition: () => void;
  onStartDrag: (e: React.PointerEvent<HTMLElement>) => void;
  onStartResize: (edge: 'right' | 'bottom' | 'corner') => (e: React.PointerEvent<HTMLDivElement>) => void;
}

export const DetachedSubPanelWindow: React.FC<DetachedSubPanelWindowProps> = ({
  mode,
  rect,
  zIndex,
  isInteracting,
  isHighlighted,
  onBringToFront,
  onRedock,
  onToggleMinimize,
  onResetPosition,
  onStartDrag,
  onStartResize,
  ...sidebarProps
}) => {
  return (
    <div
      role="dialog"
      aria-label={ARIA_LABELS[mode]}
      onPointerDown={onBringToFront}
      style={{
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: `${rect.width}px`,
        height: rect.minimized ? 'auto' : `${rect.height}px`,
        zIndex,
      }}
      className={`no-print absolute flex flex-col rounded-[4px] bg-[var(--studio-surface)] border overflow-hidden ${
        isHighlighted
          ? 'border-[var(--studio-accent)] ring-2 ring-[var(--studio-accent)]/30 shadow-[0_22px_54px_-12px_rgba(0,0,0,0.34)]'
          : 'border-[var(--studio-border-strong)] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.28)]'
      } ${isInteracting ? '' : 'transition-[box-shadow,border-color] duration-150'}`}
    >
      <LeftSidebar
        {...sidebarProps}
        standaloneMode={mode}
        viewMode={mode}
        floatingControls={{
          isDocked: false,
          isMinimized: rect.minimized,
          onToggleMinimize,
          onResetPosition,
          onClose: onRedock,
          onStartDrag,
        }}
        onRedockMode={onRedock}
      />

      {!rect.minimized && (
        <>
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={`${ARIA_LABELS[mode]} 가로 크기 조절`}
            onPointerDown={onStartResize('right')}
            onDoubleClick={onResetPosition}
            title="드래그하여 패널 너비 조절 · 더블클릭 시 초기화"
            className="absolute top-8 right-0 bottom-3 w-1.5 z-20 cursor-ew-resize hover:bg-[var(--studio-accent)]/35 transition-colors"
          />
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label={`${ARIA_LABELS[mode]} 세로 크기 조절`}
            onPointerDown={onStartResize('bottom')}
            onDoubleClick={onResetPosition}
            title="드래그하여 패널 높이 조절 · 더블클릭 시 초기화"
            className="absolute left-0 right-3 bottom-0 h-1.5 z-20 cursor-ns-resize hover:bg-[var(--studio-accent)]/35 transition-colors"
          />
          <div
            onPointerDown={onStartResize('corner')}
            onDoubleClick={onResetPosition}
            title="드래그하여 패널 크기 조절 · 더블클릭 시 초기화"
            aria-label={`${ARIA_LABELS[mode]} 크기 조절 핸들`}
            className="absolute right-0 bottom-0 w-3.5 h-3.5 z-30 cursor-nwse-resize flex items-end justify-end p-0.5 text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent)] transition-colors"
          >
            <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" aria-hidden="true">
              <path
                d="M2 9L9 2M5.5 9L9 5.5"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </>
      )}
    </div>
  );
};
