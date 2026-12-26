import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Keyboard, X } from 'lucide-react';

export interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutItem {
  desc: string;
  keys: string[];
}

interface ShortcutGroup {
  category: string;
  items: ShortcutItem[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    category: '슬라이드 내비게이션 & 재생',
    items: [
      { desc: '다음 슬라이드 이동', keys: ['→', 'PgDn', 'J'] },
      { desc: '이전 슬라이드 이동', keys: ['←', 'PgUp', 'K'] },
      { desc: '첫 슬라이드 / 마지막 슬라이드', keys: ['Home', 'End'] },
      { desc: '슬라이드쇼 자동 재생 / 정지', keys: ['Space'] },
      { desc: '마우스 휠 스크롤 이동', keys: ['Wheel Up / Down'] },
    ],
  },
  {
    category: '화면 및 집중 모드',
    items: [
      { desc: '사이드바 접기 / 열기', keys: ['Ctrl + \\', 'Ctrl + B'] },
      { desc: '집중 읽기 모드 토글', keys: ['R'] },
      { desc: '전체화면 프레젠테이션', keys: ['F', 'Ctrl + Enter'] },
      { desc: '엣지 투 엣지 / 카드 프레임 토글', keys: ['T'] },
      { desc: 'Report M 세션 즉시 잠금 (PIN)', keys: ['Ctrl + L'] },
      { desc: '하단 도크 서랍 닫기 / 모달 닫기', keys: ['ESC'] },
    ],
  },
  {
    category: '발표 현장 라이브 도구 (전체화면)',
    items: [
      { desc: '레이저 포인터 켜기 / 끄기', keys: ['L'] },
      { desc: '검은 화면 암전 / 흰 화면 대기', keys: ['B', 'W'] },
      { desc: '전체 슬라이드 빠른 이동 그리드', keys: ['O', 'G'] },
      { desc: '특정 번호 슬라이드로 즉시 이동', keys: ['숫자 + Enter'] },
    ],
  },
  {
    category: '도구, 테마 & 프롬프터',
    items: [
      { desc: '빠른 명령 · 전체 검색/바꾸기', keys: ['Ctrl + K'] },
      { desc: '성경 & 선교 영감 이미지 갤러리 삽입', keys: ['Ctrl + G'] },
      { desc: '발표자 프롬프터 & 대본 뷰어', keys: ['P'] },
      { desc: '배포 및 독립형 HTML 내보내기', keys: ['E'] },
      { desc: '키보드 단축키 안내 팝업', keys: ['?'] },
    ],
  },
  {
    category: '편집, 저장 & 인쇄',
    items: [
      { desc: '실행 취소 / 다시 실행', keys: ['Ctrl + Z', 'Ctrl + Shift + Z'] },
      { desc: '슬라이드 대본 수동 저장', keys: ['Ctrl + S'] },
      { desc: '고선명 벡터 PDF / 인쇄 출력', keys: ['Ctrl + P'] },
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 bg-[var(--studio-backdrop)] flex items-center justify-center p-4 select-none font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.985, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.985, opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-[2px] shadow-[var(--studio-canvas-shadow)] overflow-hidden text-[var(--studio-ink)] flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-modal-title"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 bg-[var(--studio-surface)] border-b border-[var(--studio-border)] shrink-0">
              <div className="flex items-start gap-3">
                <Keyboard className="w-5 h-5 text-[var(--studio-accent)] mt-0.5 shrink-0" strokeWidth={1.75} />
                <div>
                  <h3
                    id="shortcuts-modal-title"
                    className="font-sans text-[18px] sm:text-[19px] font-bold text-[var(--studio-ink)] tracking-[-0.02em]"
                  >
                    키보드 단축키 가이드
                  </h3>
                  <p className="text-[13px] font-medium text-[var(--studio-ink-muted)] mt-1">
                    작업 효율을 높이는 Report M 핵심 단축키 목록입니다.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 -mr-1.5 rounded-[2px] text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
                title="닫기 (ESC)"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body: Unboxed Hairline Editorial Index */}
            <div className="p-6 sm:p-7 max-h-[68vh] overflow-y-auto custom-scrollbar space-y-6">
              {SHORTCUT_GROUPS.map((group, groupIdx) => (
                <section key={groupIdx} className="space-y-2.5">
                  <div className="text-[13px] font-bold tracking-[0.04em] text-[var(--studio-accent)]">
                    {group.category}
                  </div>

                  <div className="border-t border-b border-[var(--studio-border)] divide-y divide-[var(--studio-border)]">
                    {group.items.map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        className="flex items-center justify-between py-3 px-1 hover:bg-[var(--studio-surface-hover)]/45 transition-colors gap-4"
                      >
                        <span className="text-[15px] font-medium text-[var(--studio-ink-secondary)] leading-relaxed">
                          {item.desc}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.keys.map((k, kIdx) => (
                            <kbd
                              key={kIdx}
                              className="font-mono text-[13px] font-medium text-[var(--studio-ink)] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] px-2.5 py-0.5 rounded-[2px] tracking-tight whitespace-nowrap"
                            >
                              {k}
                            </kbd>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="px-6 sm:px-7 py-4 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex items-center justify-between gap-4 text-[13px] font-medium text-[var(--studio-ink-muted)] shrink-0">
              <span>
                어디서든{' '}
                <kbd className="font-mono text-[var(--studio-ink)] bg-[var(--studio-surface)] border border-[var(--studio-border)] px-2 py-0.5 rounded-[2px] mx-0.5">
                  ?
                </kbd>{' '}
                키를 누르면 이 창이 열립니다.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-[2px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[14px] font-semibold transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                확인
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
