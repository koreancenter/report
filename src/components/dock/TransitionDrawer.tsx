import React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { TransitionType } from '../../types';
import { TRANSITION_GALLERY_OPTIONS } from './dockUtils';

export interface TransitionDrawerProps {
  transitionEffect: TransitionType;
  onChangeTransitionEffect: (effect: TransitionType) => void;
}

export const TransitionDrawer: React.FC<TransitionDrawerProps> = ({
  transitionEffect,
  onChangeTransitionEffect
}) => {
  return (
    <div className="grid grid-cols-4 gap-2 w-full">
      {TRANSITION_GALLERY_OPTIONS.map((item) => {
        const isSelected = transitionEffect === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeTransitionEffect(item.id)}
            className={`p-2 rounded-[3px] text-center transition-colors duration-150 cursor-pointer flex flex-col items-center gap-1.5 group border focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)] ${
              isSelected
                ? 'bg-current/8 border-[var(--studio-accent)]'
                : 'bg-[var(--studio-surface-alt)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-current/6'
            }`}
          >
            <div className="w-full h-12 rounded-[3px] bg-[var(--studio-bg)] border border-[var(--studio-border)] flex items-center justify-center overflow-hidden relative">
              {isSelected && (
                <Check
                  className="w-3 h-3 text-[var(--studio-accent)] absolute top-1 right-1 z-20"
                  strokeWidth={1.5}
                />
              )}

              {item.id === 'slide' && (
                <div className="w-full h-full flex items-center justify-center relative">
                  <div className="absolute inset-x-3 h-px bg-[var(--studio-border-strong)]" />
                  <motion.div
                    animate={{ x: [-12, 12, -12] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex items-center gap-1.5 relative z-10"
                  >
                    <div className="w-5 h-5 rounded-[3px] bg-[var(--studio-accent)]/25" />
                    <div className="w-5 h-5 rounded-[3px] bg-[var(--studio-accent)] flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-[var(--studio-accent-ink)]" />
                    </div>
                  </motion.div>
                </div>
              )}

              {item.id === 'zoom' && (
                <div className="w-full h-full flex items-center justify-center">
                  <motion.div
                    animate={{ scale: [0.75, 1.12, 0.75], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex items-center justify-center"
                  >
                    <div className="w-8 h-8 rounded-[3px] bg-[var(--studio-accent)]/25 flex items-center justify-center">
                      <div className="w-3.5 h-3.5 rounded-[3px] bg-[var(--studio-accent)]" />
                    </div>
                  </motion.div>
                </div>
              )}

              {item.id === 'fade' && (
                <motion.div
                  animate={{ opacity: [0.25, 1, 0.25] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex items-center gap-1.5"
                >
                  <div className="w-7 h-5 rounded-[3px] bg-[var(--studio-accent)]/30" />
                  <div className="w-7 h-5 rounded-[3px] bg-[var(--studio-accent)]" />
                </motion.div>
              )}

              {item.id === 'rise' && (
                <motion.div
                  animate={{ y: [5, -5, 5], opacity: [0.35, 1, 0.35] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-8 h-4 rounded-[3px] bg-[var(--studio-accent)]/30 flex items-center justify-center">
                    <div className="w-3.5 h-1 bg-[var(--studio-accent)]" />
                  </div>
                  <div className="w-6 h-1 bg-[var(--studio-accent)]/60" />
                </motion.div>
              )}

              {item.id === 'flip' && (
                <div className="w-full h-full flex items-center justify-center" style={{ perspective: '400px' }}>
                  <motion.div
                    animate={{ rotateY: [-36, 36, -36], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-8 h-6 rounded-[3px] bg-[var(--studio-accent)]/30 flex items-center justify-center"
                  >
                    <div className="w-4 h-2.5 bg-[var(--studio-accent)]" />
                  </motion.div>
                </div>
              )}

              {item.id === 'blur' && (
                <motion.div
                  animate={{ filter: ['blur(4px)', 'blur(0px)', 'blur(4px)'], scale: [0.92, 1.05, 0.92], opacity: [0.35, 1, 0.35] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex items-center justify-center"
                >
                  <div className="w-8 h-8 rounded-[3px] bg-[var(--studio-accent)]/25 flex items-center justify-center">
                    <div className="w-3 h-3 rounded-[3px] bg-[var(--studio-accent)]" />
                  </div>
                </motion.div>
              )}

              {item.id === 'stack' && (
                <motion.div
                  animate={{ y: [3, -3, 3], scale: [0.92, 1, 0.92] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative w-8 h-6"
                >
                  <div className="absolute inset-0 translate-x-1 translate-y-1 rounded-[3px] bg-[var(--studio-accent)]/25" />
                  <div className="absolute inset-0 rounded-[3px] bg-[var(--studio-accent)]/55 flex items-center justify-center">
                    <div className="w-3.5 h-1.5 bg-[var(--studio-accent-ink)]/85" />
                  </div>
                </motion.div>
              )}

              {item.id === 'none' && (
                <RotateCcw className="w-4 h-4 text-[var(--studio-ink)] opacity-60" strokeWidth={1.5} />
              )}
            </div>

            <span
              className={`text-[12px] font-medium leading-tight whitespace-nowrap ${
                isSelected ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink)]'
              }`}
            >
              {item.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};
