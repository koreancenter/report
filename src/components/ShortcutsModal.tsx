import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Keyboard, X, Sparkles } from 'lucide-react';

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
      { desc: '마우스 휠 스크롤 이동', keys: ['Wheel Up / Down'] }
    ]
  },
  {
    category: '화면 및 젠 포커스 모드 (Zen Focus)',
    items: [
      { desc: '사이드바 접기 / 열기 (집중 모드)', keys: ['Ctrl + \\', 'Ctrl + B'] },
      { desc: '집중 읽기 모드 토글 (Focus Read)', keys: ['R'] },
      { desc: '전체화면 프레젠테이션', keys: ['F', 'Ctrl + Enter'] },
      { desc: '엣지 투 엣지 / 카드 프레임 토글', keys: ['T'] },
      { desc: '스튜디오 세션 즉시 잠금 (PIN)', keys: ['Ctrl + L'] },
      { desc: '하단 도크 서랍 닫기 / 모달 닫기', keys: ['ESC'] }
    ]
  },
  {
    category: '도구, 테마 & 프롬프터',
    items: [
      { desc: '성경 & 선교 영감 이미지 갤러리 삽입', keys: ['Ctrl + G'] },
      { desc: '발표자 프롬프터 & 대본 뷰어', keys: ['P'] },
      { desc: '배포 및 독립형 HTML 내보내기', keys: ['E'] },
      { desc: '키보드 단축키 안내 팝업', keys: ['?'] }
    ]
  },
  {
    category: '문서 저장 & 인쇄',
    items: [
      { desc: '슬라이드 대본 수동 저장', keys: ['Ctrl + S'] },
      { desc: '고선명 벡터 PDF / 인쇄 출력', keys: ['Ctrl + P'] }
    ]
  }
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
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 select-none"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="w-full max-w-xl bg-[#141519] border border-neutral-800 rounded-2xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.9)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-[#16171d]/90">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#c8a97e]/15 border border-[#c8a97e]/30 flex items-center justify-center text-[#c8a97e]">
                  <Keyboard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-100 flex items-center gap-2">
                    키보드 단축키 가이드
                    <span className="text-[10px] font-mono text-[#c8a97e] uppercase tracking-wider bg-[#c8a97e]/10 px-2 py-0.5 rounded border border-[#c8a97e]/20">
                      CHEATSHEET
                    </span>
                  </h3>
                  <p className="text-[11px] text-stone-400 mt-0.5 font-sans">
                    작업 효율을 극대화하는 슬라이드 스튜디오 핵심 단축키 목록입니다.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800/80 transition-colors cursor-pointer"
                title="닫기 (ESC)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-6">
              {SHORTCUT_GROUPS.map((group, groupIdx) => (
                <div key={groupIdx} className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono font-medium tracking-wider text-stone-400 uppercase">
                    <Sparkles className="w-3 h-3 text-[#c8a97e]" />
                    <span>{group.category}</span>
                  </div>

                  <div className="bg-[#101115] border border-neutral-800/80 rounded-xl divide-y divide-neutral-800/60 overflow-hidden">
                    {group.items.map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        className="flex items-center justify-between px-3.5 py-2.5 hover:bg-white/[0.02] transition-colors"
                      >
                        <span className="text-xs text-stone-300 font-sans">{item.desc}</span>
                        <div className="flex items-center gap-1.5">
                          {item.keys.map((k, kIdx) => (
                            <kbd
                              key={kIdx}
                              className="font-mono text-[11px] text-[#e6cb9f] bg-stone-900/90 px-2 py-0.5 rounded border border-neutral-700/80 shadow-xs tracking-tight"
                            >
                              {k}
                            </kbd>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-neutral-800 bg-[#16171d]/60 flex items-center justify-between text-xs text-stone-400">
              <span className="text-[11px] font-mono">Tip: 어디서든 <kbd className="text-[#c8a97e] bg-stone-900 px-1.5 py-0.5 rounded border border-neutral-800">?</kbd> 키를 누르면 이 창이 열립니다.</span>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium transition-colors cursor-pointer"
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
