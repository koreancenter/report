import { useState, useEffect, useRef, useCallback } from 'react';
import { calculateSlide16x9Scale, calculateSlide9x16Scale } from '../utils/slideUtils';

export interface UseResponsiveViewportOptions {
  isSidebarOpen: boolean;
  isSandbox?: boolean;
  onToast?: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export function useResponsiveViewport({
  isSidebarOpen,
  isSandbox = false,
  onToast
}: UseResponsiveViewportOptions) {
  const isSandboxRef = useRef<boolean>(isSandbox);
  isSandboxRef.current = isSandbox;

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [scaleFactor, setScaleFactor] = useState<number>(0.5);
  const [verticalScaleFactor, setVerticalScaleFactor] = useState<number>(0.35);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isEdgeToEdge, setIsEdgeToEdge] = useState<boolean>(() => {
    if (isSandbox) return true;
    try {
      return localStorage.getItem('reportm_edge_to_edge') !== 'false';
    } catch {
      return true;
    }
  });
  const [showFullscreenHud, setShowFullscreenHud] = useState<boolean>(false);
  const hudTimerRef = useRef<NodeJS.Timeout | null>(null);

  const syncEdgeToEdgeFromStorage = useCallback((sandbox: boolean) => {
    if (sandbox) {
      setIsEdgeToEdge(true);
      return;
    }
    try {
      setIsEdgeToEdge(localStorage.getItem('reportm_edge_to_edge') !== 'false');
    } catch {
      setIsEdgeToEdge(true);
    }
  }, []);

  const toggleEdgeToEdge = useCallback(() => {
    setIsEdgeToEdge(prev => {
      const next = !prev;
      if (!isSandboxRef.current) {
        try {
          localStorage.setItem('reportm_edge_to_edge', String(next));
        } catch (_) {}
      }
      if (onToast) {
        onToast(
          'info',
          next
            ? '엣지 투 엣지 영사판 모드: 테두리 및 그림자가 제거되어 화면에 밀착됩니다.'
            : '카드 프레임 모드: 플로팅 라운드 카드와 그림자가 적용됩니다.',
          '화면 모드'
        );
      }
      return next;
    });
  }, [onToast]);

  const resizeSlides = useCallback(() => {
    const isFs = !!document.fullscreenElement || isFullscreen;
    let containerWidth: number;
    let containerHeight: number;

    if (isFs) {
      containerWidth = window.innerWidth;
      containerHeight = window.innerHeight;
    } else {
      if (!previewContainerRef.current) return;
      const padX = window.innerWidth < 640 ? 20 : 44;
      const padY = window.innerWidth < 640 ? 20 : 44;
      containerWidth = Math.max(260, previewContainerRef.current.clientWidth - padX);
      containerHeight = Math.max(150, previewContainerRef.current.clientHeight - padY);
    }

    const bestScale = calculateSlide16x9Scale(containerWidth, containerHeight);
    const bestVerticalScale = calculateSlide9x16Scale(containerWidth, containerHeight);
    setScaleFactor(bestScale);
    setVerticalScaleFactor(bestVerticalScale);
  }, [isFullscreen]);

  // Synchronize canvas scale during sidebar width transitions
  useEffect(() => {
    resizeSlides();
    const t1 = setTimeout(resizeSlides, 60);
    const t2 = setTimeout(resizeSlides, 160);
    const t3 = setTimeout(resizeSlides, 310);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isSidebarOpen, resizeSlides]);

  const handleStageMouseMove = useCallback(() => {
    if (!document.fullscreenElement && !isFullscreen) return;
    setShowFullscreenHud(true);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => {
      setShowFullscreenHud(false);
    }, 2800);
  }, [isFullscreen]);

  const toggleFullscreen = useCallback(() => {
    const stage = document.getElementById('slide-stage-preview');
    if (!document.fullscreenElement && !isFullscreen) {
      if (stage && stage.requestFullscreen) {
        stage.requestFullscreen().then(() => {
          setIsFullscreen(true);
        }).catch(() => {
          setIsFullscreen(true);
        });
      } else {
        setIsFullscreen(true);
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  }, [isFullscreen]);

  // Mount listeners for Resize and Fullscreenchange
  useEffect(() => {
    resizeSlides();
    const handleResize = () => resizeSlides();
    window.addEventListener('resize', handleResize);

    const container = previewContainerRef.current;
    let observer: ResizeObserver | null = null;
    if (container) {
      observer = new ResizeObserver(() => {
        resizeSlides();
      });
      observer.observe(container);
    }

    const handleFullscreenChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      if (!isFs) setShowFullscreenHud(false);
      resizeSlides();
      requestAnimationFrame(resizeSlides);
      setTimeout(resizeSlides, 60);
      setTimeout(resizeSlides, 160);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (observer) observer.disconnect();
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    };
  }, [resizeSlides]);

  return {
    previewContainerRef,
    scaleFactor,
    verticalScaleFactor,
    isFullscreen,
    isEdgeToEdge,
    toggleEdgeToEdge,
    syncEdgeToEdgeFromStorage,
    showFullscreenHud,
    handleStageMouseMove,
    toggleFullscreen,
    resizeSlides
  };
}
