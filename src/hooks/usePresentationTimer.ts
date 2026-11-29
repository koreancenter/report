import { useState, useEffect, useRef, useCallback } from 'react';

export interface UsePresentationTimerOptions {
  slidesCount: number;
  currentSlideIdx: number;
  onNextSlide: () => void;
  autoPlayIntervalSec?: number;
}

export function usePresentationTimer({
  slidesCount,
  currentSlideIdx,
  onNextSlide,
  autoPlayIntervalSec = 4
}: UsePresentationTimerOptions) {
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const playTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Stopwatch timer (runs when timer is active or autoplay is playing)
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning || isPlaying) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, isPlaying]);

  // Autoplay cycle
  useEffect(() => {
    if (isPlaying) {
      playTimerRef.current = setInterval(() => {
        if (currentSlideIdx < slidesCount - 1) {
          onNextSlide();
        } else {
          setIsPlaying(false);
        }
      }, autoPlayIntervalSec * 1000);
    } else {
      if (playTimerRef.current) clearInterval(playTimerRef.current);
    }

    return () => {
      if (playTimerRef.current) clearInterval(playTimerRef.current);
    };
  }, [isPlaying, currentSlideIdx, slidesCount, autoPlayIntervalSec, onNextSlide]);

  const togglePlay = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  const toggleTimer = useCallback(() => {
    setIsTimerRunning(prev => !prev);
  }, []);

  const resetTimer = useCallback(() => {
    setTimerSeconds(0);
    setIsTimerRunning(false);
  }, []);

  const formatTimer = useCallback((totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, []);

  return {
    timerSeconds,
    isTimerRunning,
    isPlaying,
    setIsPlaying,
    togglePlay,
    toggleTimer,
    resetTimer,
    formatTimer
  };
}
