import React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { TransitionType } from '../../types';
import {
  HorizontalScrollShelf,
  TRANSITION_GALLERY_OPTIONS,
  TransitionVisualIcon
} from './dockUtils';

export interface TransitionDrawerProps {
  transitionEffect: TransitionType;
  onChangeTransitionEffect: (effect: TransitionType) => void;
}

export const TransitionDrawer: React.FC<TransitionDrawerProps> = ({
  transitionEffect,
  onChangeTransitionEffect
}) => {
  return (
    <HorizontalScrollShelf className="pt-1 pb-1 gap-2.5">
      {TRANSITION_GALLERY_OPTIONS.map((item) => {
        const isSelected = transitionEffect === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeTransitionEffect(item.id)}
            className={`flex-1 min-w-[132px] p-2.5 rounded-[2px] text-left transition-colors duration-150 cursor-pointer flex flex-col justify-between group h-full border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isSelected
                ? 'bg-[var(--studio-surface-hover)] border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title={`${item.name} (${item.badge})`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <TransitionVisualIcon
                  type={item.id}
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected
                      ? 'text-[var(--studio-accent)]'
                      : 'text-[var(--studio-ink-secondary)] group-hover:text-[var(--studio-ink)]'
                  }`}
                />
                <span
                  className={`text-[14px] font-semibold truncate ${
                    isSelected
                      ? 'text-[var(--studio-ink)]'
                      : 'text-[var(--studio-ink-secondary)] group-hover:text-[var(--studio-ink)]'
                  }`}
                >
                  {item.name}
                </span>
              </div>
              {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--studio-accent)]" />}
            </div>

            <div className="w-full h-16 rounded-[2px] bg-[var(--studio-bg)] border border-[var(--studio-border)] flex items-center justify-center overflow-hidden my-auto relative">
              {item.id === 'slide' && (
                <div className="w-full h-full flex items-center justify-center relative">
                  <div className="absolute inset-x-3 h-px bg-[var(--studio-border-strong)]" />
                  <motion.div
                    animate={{ x: [-16, 16, -16] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex items-center gap-1.5 relative z-10"
                  >
                    <div className="w-6 h-6 rounded-[2px] bg-[var(--studio-accent)]/25" />
                    <div className="w-6 h-6 rounded-[2px] bg-[var(--studio-accent)] flex items-center justify-center">
                      <div className="w-2 h-2 bg-[var(--studio-accent-ink)]" />
                    </div>
                  </motion.div>
                </div>
              )}

              {item.id === 'zoom' && (
                <div className="w-full h-full flex items-center justify-center">
                  <motion.div
                    animate={{ scale: [0.72, 1.15, 0.72], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex items-center justify-center"
                  >
                    <div className="w-10 h-10 rounded-[2px] bg-[var(--studio-accent)]/25 flex items-center justify-center">
                      <div className="w-4 h-4 rounded-[2px] bg-[var(--studio-accent)]" />
                    </div>
                  </motion.div>
                </div>
              )}

              {item.id === 'fade' && (
                <motion.div
                  animate={{ opacity: [0.25, 1, 0.25] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex items-center gap-2"
                >
                  <div className="w-8 h-6 rounded-[2px] bg-[var(--studio-accent)]/30" />
                  <div className="w-8 h-6 rounded-[2px] bg-[var(--studio-accent)]" />
                </motion.div>
              )}

              {item.id === 'rise' && (
                <motion.div
                  animate={{ y: [7, -7, 7], opacity: [0.35, 1, 0.35] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-10 h-5 rounded-[2px] bg-[var(--studio-accent)]/30 flex items-center justify-center">
                    <div className="w-4 h-1.5 bg-[var(--studio-accent)]" />
                  </div>
                  <div className="w-8 h-1 bg-[var(--studio-accent)]/60" />
                </motion.div>
              )}

              {item.id === 'flip' && (
                <div className="w-full h-full flex items-center justify-center" style={{ perspective: '400px' }}>
                  <motion.div
                    animate={{ rotateY: [-36, 36, -36], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-10 h-7 rounded-[2px] bg-[var(--studio-accent)]/30 flex items-center justify-center"
                  >
                    <div className="w-5 h-3 bg-[var(--studio-accent)]" />
                  </motion.div>
                </div>
              )}

              {item.id === 'blur' && (
                <motion.div
                  animate={{ filter: ['blur(5px)', 'blur(0px)', 'blur(5px)'], scale: [0.92, 1.05, 0.92], opacity: [0.35, 1, 0.35] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex items-center justify-center"
                >
                  <div className="w-9 h-9 rounded-[2px] bg-[var(--studio-accent)]/25 flex items-center justify-center">
                    <div className="w-3.5 h-3.5 rounded-[2px] bg-[var(--studio-accent)]" />
                  </div>
                </motion.div>
              )}

              {item.id === 'stack' && (
                <motion.div
                  animate={{ y: [4, -4, 4], scale: [0.92, 1, 0.92] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative w-10 h-7"
                >
                  <div className="absolute inset-0 translate-x-1.5 translate-y-1 rounded-[2px] bg-[var(--studio-accent)]/25" />
                  <div className="absolute inset-0 rounded-[2px] bg-[var(--studio-accent)]/55 flex items-center justify-center">
                    <div className="w-4 h-2 bg-[var(--studio-accent-ink)]/85" />
                  </div>
                </motion.div>
              )}

              {item.id === 'none' && (
                <div className="flex flex-col items-center justify-center gap-1">
                  <div className="w-10 h-6 rounded-[2px] flex items-center justify-center bg-[var(--studio-surface-alt)] border border-[var(--studio-border)]">
                    <RotateCcw className="w-3.5 h-3.5 text-[var(--studio-ink-secondary)]" />
                  </div>
                  <span className="text-[13px] font-medium text-[var(--studio-ink-muted)]">직접 전환</span>
                </div>
              )}
            </div>

            <div className="mt-1 flex items-center justify-between text-[13px] font-medium text-[var(--studio-ink-muted)]">
              <span>{item.badge}</span>
            </div>
          </button>
        );
      })}
    </HorizontalScrollShelf>
  );
};
