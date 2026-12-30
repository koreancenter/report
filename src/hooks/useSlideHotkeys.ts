import { useEffect, useRef } from 'react';

interface UseSlideHotkeysOptions {
  enabled?: boolean;
  slidesLength: number;
  isFullscreen: boolean;
  isSidebarOpen: boolean;
  previewContainerRef: React.RefObject<HTMLDivElement | null>;
  changeSlideIdx: (newIdx: number | ((prev: number) => number)) => void;
  togglePlay: () => void;
  toggleFullscreen: () => void;
  toggleEdgeToEdge: () => void;
  handleManualSave: () => void;
  handleLockSession: () => void;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setIsImageGalleryOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPrompterModal: React.Dispatch<React.SetStateAction<boolean>>;
  setIsExportModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setIsShortcutsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isFocusReadMode?: boolean;
  toggleFocusReadMode?: () => void;
  onPasteCopiedObject?: () => boolean;
  onUndo?: () => boolean;
  onRedo?: () => boolean;
  onOpenCommandPalette?: () => void;
}

export function useSlideHotkeys({
  enabled = true,
  slidesLength,
  isFullscreen,
  previewContainerRef,
  changeSlideIdx,
  togglePlay,
  toggleFullscreen,
  toggleEdgeToEdge,
  handleManualSave,
  handleLockSession,
  setIsSidebarOpen,
  setIsImageGalleryOpen,
  setShowPrompterModal,
  setIsExportModalOpen,
  setIsShortcutsOpen,
  isFocusReadMode = false,
  toggleFocusReadMode,
  onPasteCopiedObject,
  onUndo,
  onRedo,
  onOpenCommandPalette,
}: UseSlideHotkeysOptions) {
  // 1. Keyboard Shortcuts Listener
  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const isInput = e.target instanceof HTMLTextAreaElement || 
                      e.target instanceof HTMLInputElement || 
                      targetEl?.isContentEditable;
      const isInlineSlideEditor = Boolean(targetEl?.closest('[data-inline-slide-editor]'));

      if (isInlineSlideEditor) {
        return;
      }

      if (e.key === 'Escape') {
        if (isFullscreen) {
          e.preventDefault();
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
          return;
        }
        if (isFocusReadMode && toggleFocusReadMode) {
          e.preventDefault();
          toggleFocusReadMode();
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        handleManualSave();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === '\\' || e.key === 'b' || e.key === 'B')) {
        const domSel = window.getSelection();
        const anchorEl = domSel?.anchorNode instanceof Element ? domSel.anchorNode : domSel?.anchorNode?.parentElement;
        const hasCanvasTextSelection = Boolean(
          domSel &&
            !domSel.isCollapsed &&
            domSel.toString().trim().length > 0 &&
            anchorEl?.closest('[data-slide-renderer]')
        );
        if ((e.key === 'b' || e.key === 'B') && hasCanvasTextSelection) {
          return;
        }
        e.preventDefault();
        setIsSidebarOpen(prev => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        window.print();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        handleLockSession();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        setIsImageGalleryOpen(prev => !prev);
        return;
      }

      if (
        onOpenCommandPalette &&
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        (e.key === 'k' || e.key === 'K')
      ) {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      if (isInput) return;

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'z' && !e.shiftKey && onUndo) {
          e.preventDefault();
          onUndo();
          return;
        }
        if (((lower === 'z' && e.shiftKey) || lower === 'y') && onRedo) {
          e.preventDefault();
          onRedo();
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V')) {
        const domSel = window.getSelection();
        const hasTextSel = Boolean(domSel && !domSel.isCollapsed && domSel.toString().trim().length > 0);
        if (!hasTextSel && onPasteCopiedObject) {
          const pasted = onPasteCopiedObject();
          if (pasted) {
            e.preventDefault();
            return;
          }
        }
      }

      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        toggleEdgeToEdge();
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        changeSlideIdx(prev => Math.min(slidesLength - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        changeSlideIdx(prev => Math.max(0, prev - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'Home') {
        e.preventDefault();
        changeSlideIdx(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        changeSlideIdx(slidesLength - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setShowPrompterModal(prev => !prev);
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        setIsExportModalOpen(prev => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        if (toggleFocusReadMode) {
          e.preventDefault();
          toggleFocusReadMode();
        }
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    enabled,
    isFullscreen,
    handleManualSave,
    toggleFullscreen,
    handleLockSession,
    toggleEdgeToEdge,
    changeSlideIdx,
    slidesLength,
    togglePlay,
    setIsSidebarOpen,
    setIsImageGalleryOpen,
    setShowPrompterModal,
    setIsExportModalOpen,
    setIsShortcutsOpen,
    isFocusReadMode,
    toggleFocusReadMode,
    onPasteCopiedObject,
    onUndo,
    onRedo,
    onOpenCommandPalette,
  ]);

  // 2. Mouse Wheel Navigation (scroll through zoomed slide before switching)
  const lastWheelTimeRef = useRef<number>(0);
  const lastScrollPanTimeRef = useRef<number>(0);
  const lastEdgeDirRef = useRef<'down' | 'up' | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const container = previewContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      // Let horizontal panning work freely without triggering slide changes
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaY) < 15) return;

      const now = Date.now();
      const maxScrollTop = container.scrollHeight - container.clientHeight;
      const hasVerticalOverflow = maxScrollTop > 2;

      if (hasVerticalOverflow) {
        const atTop = container.scrollTop <= 2;
        const atBottom = container.scrollTop >= maxScrollTop - 2;
        const scrollingDown = e.deltaY > 0;
        const scrollingUp = e.deltaY < 0;

        // If the container can still scroll in this direction, let native scrolling run
        if ((scrollingDown && !atBottom) || (scrollingUp && !atTop)) {
          lastScrollPanTimeRef.current = now;
          lastEdgeDirRef.current = null;
          return;
        }

        // Brief pause after reaching the top/bottom edge so a single fast flick doesn't skip slides
        const dir = scrollingDown ? 'down' : 'up';
        if (lastEdgeDirRef.current !== dir) {
          lastEdgeDirRef.current = dir;
          lastScrollPanTimeRef.current = now;
          lastWheelTimeRef.current = now;
          return;
        }
        if (now - lastScrollPanTimeRef.current < 260) {
          return;
        }
      }

      if (now - lastWheelTimeRef.current < 350) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      lastWheelTimeRef.current = now;
      lastEdgeDirRef.current = null;

      if (e.deltaY > 0) {
        changeSlideIdx(prev => {
          const next = Math.min(slidesLength - 1, prev + 1);
          if (next !== prev && hasVerticalOverflow) {
            requestAnimationFrame(() => {
              container.scrollTop = 0;
            });
          }
          return next;
        });
      } else if (e.deltaY < 0) {
        changeSlideIdx(prev => {
          const next = Math.max(0, prev - 1);
          if (next !== prev && hasVerticalOverflow) {
            requestAnimationFrame(() => {
              container.scrollTop = container.scrollHeight - container.clientHeight;
            });
          }
          return next;
        });
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [enabled, previewContainerRef, slidesLength, changeSlideIdx]);
}
