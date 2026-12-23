import React, { useCallback, useEffect, useState } from 'react';
import { SidebarViewMode } from '../components/LeftSidebar';

export type FloatingPanelId = 'main' | SidebarViewMode;

export interface DetachedWindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
}

interface PersistedDetachedState {
  detachedModes: SidebarViewMode[];
  rects: Record<SidebarViewMode, DetachedWindowRect>;
}

const STORAGE_KEY = 'slideos_detached_panels_v1';
const MIN_WIDTH = 300;
const MAX_WIDTH = 720;
const MIN_HEIGHT = 240;
const MAX_HEIGHT = 960;
const MINIMIZED_HEIGHT = 34;

export const ALL_SIDEBAR_MODES: SidebarViewMode[] = ['outline', 'tiptap', 'markdown'];

export function getDefaultDetachedRect(
  mode: SidebarViewMode,
  bounds: { width: number; height: number }
): DetachedWindowRect {
  const safeH = Math.max(360, Math.min(620, bounds.height - 40));
  const w =
    mode === 'outline' ? 320 : mode === 'tiptap' ? 430 : 470;
  const maxW = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, bounds.width - 24));
  const width = Math.min(maxW, w);

  const rawX =
    mode === 'outline'
      ? 24
      : mode === 'tiptap'
      ? Math.max(24, bounds.width - width - 28)
      : Math.max(24, Math.round((bounds.width - width) / 2));
  const rawY = mode === 'outline' ? 20 : mode === 'tiptap' ? 20 : 48;

  const x = Math.max(8, Math.min(Math.max(8, bounds.width - width - 8), rawX));
  const y = Math.max(8, Math.min(Math.max(8, bounds.height - safeH - 8), rawY));

  return { x, y, width, height: safeH, minimized: false };
}

function createInitialRects(bounds: { width: number; height: number }): Record<SidebarViewMode, DetachedWindowRect> {
  return {
    outline: getDefaultDetachedRect('outline', bounds),
    tiptap: getDefaultDetachedRect('tiptap', bounds),
    markdown: getDefaultDetachedRect('markdown', bounds),
  };
}

function loadPersistedState(
  isSandbox: boolean,
  bounds: { width: number; height: number }
): PersistedDetachedState {
  const defaults: PersistedDetachedState = {
    detachedModes: [],
    rects: createInitialRects(bounds),
  };
  if (isSandbox) return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const detachedModes: SidebarViewMode[] = Array.isArray(parsed?.detachedModes)
      ? parsed.detachedModes.filter((m: unknown): m is SidebarViewMode =>
          m === 'outline' || m === 'tiptap' || m === 'markdown'
        )
      : [];
    const rects = createInitialRects(bounds);
    for (const mode of ALL_SIDEBAR_MODES) {
      const r = parsed?.rects?.[mode];
      if (r && typeof r.x === 'number' && typeof r.y === 'number' && typeof r.width === 'number' && typeof r.height === 'number') {
        rects[mode] = {
          x: r.x,
          y: r.y,
          width: Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, r.width)),
          height: Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, r.height)),
          minimized: Boolean(r.minimized),
        };
      }
    }
    return { detachedModes: Array.from(new Set(detachedModes)), rects };
  } catch {
    return defaults;
  }
}

export function clampDetachedRect(
  rect: DetachedWindowRect,
  bounds: { width: number; height: number }
): DetachedWindowRect {
  const pad = 8;
  const mainW = Math.max(360, bounds.width);
  const mainH = Math.max(320, bounds.height);
  const maxW = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, mainW - pad * 2));
  const width = Math.round(Math.min(maxW, Math.max(MIN_WIDTH, rect.width)));
  const maxH = Math.max(MIN_HEIGHT, mainH - 24);
  const height = Math.round(Math.min(maxH, Math.max(MIN_HEIGHT, rect.height)));
  const effectiveH = rect.minimized ? MINIMIZED_HEIGHT : height;
  const maxX = Math.max(pad, mainW - width - pad);
  const maxY = Math.max(pad, mainH - effectiveH - pad);
  const x = Math.round(Math.min(maxX, Math.max(pad, rect.x)));
  const y = Math.round(Math.min(maxY, Math.max(pad, rect.y)));
  return { x, y, width, height, minimized: rect.minimized };
}

interface UseDetachedSubPanelsOptions {
  isSandbox: boolean;
  bounds: { width: number; height: number };
  workspaceRef: React.RefObject<HTMLElement | null>;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

const MODE_LABELS: Record<SidebarViewMode, string> = {
  outline: '목차',
  tiptap: '원고 편집',
  markdown: '마크다운',
};

export function useDetachedSubPanels({
  isSandbox,
  bounds,
  workspaceRef,
  onToast,
}: UseDetachedSubPanelsOptions) {
  const [detachedModes, setDetachedModes] = useState<SidebarViewMode[]>(
    () => loadPersistedState(isSandbox, bounds).detachedModes
  );
  const [rects, setRects] = useState<Record<SidebarViewMode, DetachedWindowRect>>(
    () => loadPersistedState(isSandbox, bounds).rects
  );
  const [zOrder, setZOrder] = useState<FloatingPanelId[]>(['main', 'outline', 'tiptap', 'markdown']);
  const [interactingMode, setInteractingMode] = useState<SidebarViewMode | null>(null);
  const [highlightedMode, setHighlightedMode] = useState<SidebarViewMode | null>(null);

  const persist = useCallback(
    (nextDetached: SidebarViewMode[], nextRects: Record<SidebarViewMode, DetachedWindowRect>) => {
      if (isSandbox) return;
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ detachedModes: nextDetached, rects: nextRects })
        );
      } catch (_) {}
    },
    [isSandbox]
  );

  // Sync when sandbox status flips (login/logout/guest)
  useEffect(() => {
    const next = loadPersistedState(isSandbox, bounds);
    setDetachedModes(next.detachedModes);
    setRects(next.rects);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSandbox]);

  const reloadDetachedFromStorage = useCallback(() => {
    const next = loadPersistedState(isSandbox, bounds);
    setDetachedModes(next.detachedModes);
    setRects(next.rects);
  }, [isSandbox, bounds]);

  const resetDetachedToSandbox = useCallback(() => {
    setDetachedModes([]);
    setRects(createInitialRects(bounds));
    setZOrder(['main', 'outline', 'tiptap', 'markdown']);
  }, [bounds]);

  const bringToFront = useCallback((id: FloatingPanelId) => {
    setZOrder((prev) => {
      if (prev[prev.length - 1] === id) return prev;
      return [...prev.filter((item) => item !== id), id];
    });
  }, []);

  const getZIndex = useCallback(
    (id: FloatingPanelId) => {
      const idx = zOrder.indexOf(id);
      return idx === -1 ? 30 : 30 + idx;
    },
    [zOrder]
  );

  const focusDetachedPanel = useCallback(
    (mode: SidebarViewMode) => {
      bringToFront(mode);
      setRects((prev) => {
        if (!prev[mode].minimized) return prev;
        const nextRects = {
          ...prev,
          [mode]: { ...prev[mode], minimized: false },
        };
        persist(detachedModes, nextRects);
        return nextRects;
      });
      setHighlightedMode(mode);
      window.setTimeout(() => {
        setHighlightedMode((curr) => (curr === mode ? null : curr));
      }, 650);
    },
    [bringToFront, detachedModes, persist]
  );

  const detachPanel = useCallback(
    (mode: SidebarViewMode) => {
      setDetachedModes((prev) => {
        if (prev.includes(mode)) {
          focusDetachedPanel(mode);
          return prev;
        }
        const nextDetached = [...prev, mode];
        setRects((prevRects) => {
          const currentRect = prevRects[mode];
          const clamped = clampDetachedRect(
            { ...currentRect, minimized: false },
            bounds
          );
          const nextRects = { ...prevRects, [mode]: clamped };
          persist(nextDetached, nextRects);
          return nextRects;
        });
        bringToFront(mode);
        onToast?.('info', `'${MODE_LABELS[mode]}' 패널이 별도 플로팅 창으로 분리되었습니다.`, '패널 분리');
        return nextDetached;
      });
    },
    [bounds, bringToFront, focusDetachedPanel, onToast, persist]
  );

  const redockPanel = useCallback(
    (mode: SidebarViewMode) => {
      setDetachedModes((prev) => {
        if (!prev.includes(mode)) return prev;
        const nextDetached = prev.filter((m) => m !== mode);
        persist(nextDetached, rects);
        onToast?.('info', `'${MODE_LABELS[mode]}' 패널이 왼쪽 패널에 합체되었습니다.`, '패널 합체');
        return nextDetached;
      });
    },
    [onToast, persist, rects]
  );

  const redockAllPanels = useCallback(() => {
    setDetachedModes((prev) => {
      if (prev.length === 0) return prev;
      persist([], rects);
      onToast?.('info', '분리된 모든 패널이 왼쪽 패널에 합체되었습니다.', '패널 모두 합체');
      return [];
    });
  }, [onToast, persist, rects]);

  const toggleMinimizeDetached = useCallback(
    (mode: SidebarViewMode) => {
      setRects((prev) => {
        const nextRects = {
          ...prev,
          [mode]: { ...prev[mode], minimized: !prev[mode].minimized },
        };
        persist(detachedModes, nextRects);
        return nextRects;
      });
    },
    [detachedModes, persist]
  );

  const resetDetachedRect = useCallback(
    (mode: SidebarViewMode) => {
      const fresh = getDefaultDetachedRect(mode, bounds);
      setRects((prev) => {
        const nextRects = { ...prev, [mode]: fresh };
        persist(detachedModes, nextRects);
        return nextRects;
      });
    },
    [bounds, detachedModes, persist]
  );

  const startDragDetached = useCallback(
    (mode: SidebarViewMode) => (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      bringToFront(mode);

      const clamped = clampDetachedRect(rects[mode], bounds);
      const startX = e.clientX;
      const startY = e.clientY;
      const originX = clamped.x;
      const originY = clamped.y;
      const panelW = clamped.width;
      const panelH = clamped.minimized ? MINIMIZED_HEIGHT : clamped.height;

      const wsRect = workspaceRef.current?.getBoundingClientRect();
      const mainW = wsRect ? wsRect.width : bounds.width;
      const mainH = wsRect ? wsRect.height : bounds.height;
      const pad = 8;
      const maxX = Math.max(pad, mainW - panelW - pad);
      const maxY = Math.max(pad, mainH - panelH - pad);

      setInteractingMode(mode);
      let latestRect = clamped;

      const onMove = (ev: PointerEvent) => {
        const nextX = Math.round(Math.min(maxX, Math.max(pad, originX + (ev.clientX - startX))));
        const nextY = Math.round(Math.min(maxY, Math.max(pad, originY + (ev.clientY - startY))));
        latestRect = { ...latestRect, x: nextX, y: nextY };
        setRects((prev) => ({ ...prev, [mode]: latestRect }));
      };

      const onUp = () => {
        setInteractingMode(null);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        setRects((prev) => {
          const nextRects = { ...prev, [mode]: latestRect };
          persist(detachedModes, nextRects);
          return nextRects;
        });
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [bounds, bringToFront, detachedModes, persist, rects, workspaceRef]
  );

  const startResizeDetached = useCallback(
    (mode: SidebarViewMode, edge: 'right' | 'bottom' | 'corner') =>
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        bringToFront(mode);

        const clamped = clampDetachedRect(rects[mode], bounds);
        const startX = e.clientX;
        const startY = e.clientY;
        const originW = clamped.width;
        const originH = clamped.height;

        const wsRect = workspaceRef.current?.getBoundingClientRect();
        const mainW = wsRect ? wsRect.width : bounds.width;
        const mainH = wsRect ? wsRect.height : bounds.height;
        const maxW = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, mainW - clamped.x - 8));
        const maxH = Math.max(MIN_HEIGHT, mainH - clamped.y - 8);

        setInteractingMode(mode);
        let latestRect = clamped;

        const onMove = (ev: PointerEvent) => {
          const nextW =
            edge === 'right' || edge === 'corner'
              ? Math.round(Math.min(maxW, Math.max(MIN_WIDTH, originW + (ev.clientX - startX))))
              : originW;
          const nextH =
            edge === 'bottom' || edge === 'corner'
              ? Math.round(Math.min(maxH, Math.max(MIN_HEIGHT, originH + (ev.clientY - startY))))
              : originH;
          latestRect = { ...latestRect, width: nextW, height: nextH };
          setRects((prev) => ({ ...prev, [mode]: latestRect }));
        };

        const onUp = () => {
          setInteractingMode(null);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          setRects((prev) => {
            const nextRects = { ...prev, [mode]: latestRect };
            persist(detachedModes, nextRects);
            return nextRects;
          });
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      },
    [bounds, bringToFront, detachedModes, persist, rects, workspaceRef]
  );

  return {
    detachedModes,
    rects,
    interactingMode,
    highlightedMode,
    bringToFront,
    getZIndex,
    detachPanel,
    redockPanel,
    redockAllPanels,
    focusDetachedPanel,
    toggleMinimizeDetached,
    resetDetachedRect,
    startDragDetached,
    startResizeDetached,
    reloadDetachedFromStorage,
    resetDetachedToSandbox,
  };
}
