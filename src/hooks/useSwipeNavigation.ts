import { useRef, TouchEvent as ReactTouchEvent } from 'react';

export interface SwipeNavigationOptions {
  enabled: boolean;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  onTapLeftEdge?: () => void;
  onTapRightEdge?: () => void;
  onTapCenter?: () => void;
  onSwipeDown?: () => void;
  thresholdPx?: number;
}

export interface SwipeNavigationHandlers {
  onTouchStart: (e: ReactTouchEvent<HTMLElement>) => void;
  onTouchEnd: (e: ReactTouchEvent<HTMLElement>) => void;
}

/**
 * Reusable touch gesture handler for mobile and tablet presentation views.
 * Ignores multi-touch pinch zooms, vertical scroll intent, and touches on interactive controls.
 */
export function useSwipeNavigation({
  enabled,
  onSwipeLeft,
  onSwipeRight,
  onTapLeftEdge,
  onTapRightEdge,
  onTapCenter,
  onSwipeDown,
  thresholdPx = 48,
}: SwipeNavigationOptions): SwipeNavigationHandlers {
  const touchStartRef = useRef<{ x: number; y: number; time: number; ignored: boolean } | null>(null);

  const onTouchStart = (e: ReactTouchEvent<HTMLElement>) => {
    if (!enabled || e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const target = e.target as HTMLElement | null;
    const isInteractive = Boolean(
      target?.closest('button, a, input, textarea, select, [contenteditable="true"], [role="dialog"]')
    );
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      ignored: isInteractive,
    };
  };

  const onTouchEnd = (e: ReactTouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!enabled || !start || start.ignored || e.changedTouches.length !== 1) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const elapsed = Date.now() - start.time;

    // Horizontal swipe takes precedence when clearly dominant
    if (absX >= thresholdPx && absX > absY * 1.25 && elapsed < 750) {
      if (dx < 0) {
        onSwipeLeft();
      } else {
        onSwipeRight();
      }
      return;
    }

    // Optional downward swipe to exit fullscreen
    if (onSwipeDown && dy >= Math.max(96, thresholdPx * 1.8) && absY > absX * 1.5 && elapsed < 650) {
      onSwipeDown();
      return;
    }

    // Quick tap navigation / HUD wake on left, center, or right region
    if (absX < 14 && absY < 14 && elapsed < 320) {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
      const ratio = touch.clientX / vw;
      if (ratio < 0.24 && onTapLeftEdge) {
        onTapLeftEdge();
      } else if (ratio > 0.76 && onTapRightEdge) {
        onTapRightEdge();
      } else if (onTapCenter) {
        onTapCenter();
      }
    }
  };

  return { onTouchStart, onTouchEnd };
}
