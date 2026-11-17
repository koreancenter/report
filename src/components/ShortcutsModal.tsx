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
            className="w-full max-w-xl bg-[#0D1017] border border-[#1E2634] rounded-2xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.9)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1E2634] bg-[#10141D]/95">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#8EC5FC]/12 border border-[#8EC5FC]/30 flex items-center justify-center text-[#8EC5FC]">
                  <Keyboard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                    키보드 단축키 가이드
                    <span className="text-[10px] font-mono text-[#8EC5FC] uppercase tracking-wider bg-[#8EC5FC]/10 px-2 py-0.5 rounded border border-[#8EC5FC]/25">
                      CHEATSHEET
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                    작업 효율을 극대화하는 슬라이드 스튜디오 핵심 단축키 목록입니다.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#161C28] transition-colors cursor-pointer"
                title="닫기 (ESC)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-6">
              {SHORTCUT_GROUPS.map((group, groupIdx) => (
                <div key={groupIdx} className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono font-medium tracking-wider text-slate-400 uppercase">
                    <Sparkles className="w-3 h-3 text-[#8EC5FC]" />
                    <span>{group.category}</span>
                  </div>

                  <div className="bg-[#090B10] border border-[#1E2634] rounded-xl divide-y divide-[#1A202C] overflow-hidden">
                    {group.items.map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        className="flex items-center justify-between px-3.5 py-2.5 hover:bg-white/[0.02] transition-colors"
                      >
                        <span className="text-xs text-slate-300 font-sans">{item.desc}</span>
                        <div className="flex items-center gap-1.5">
                          {item.keys.map((k, kIdx) => (
                            <kbd
                              key={kIdx}
                              className="font-mono text-[11px] text-[#BAE6FD] bg-[#141C2B] px-2 py-0.5 rounded border border-[#242E40] shadow-xs tracking-tight"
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
            <div className="px-6 py-3 border-t border-[#1E2634] bg-[#10141D]/80 flex items-center justify-between text-xs text-slate-400">
              <span className="text-[11px] font-mono">Tip: 어디서든 <kbd className="text-[#8EC5FC] bg-[#141C2B] px-1.5 py-0.5 rounded border border-[#242E40]">?</kbd> 키를 누르면 이 창이 열립니다.</span>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-[#161C28] hover:bg-[#1E2638] border border-[#242E40] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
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
