import React from 'react';
import { Plus, Copy, Trash2, ChevronUp, ChevronDown, Image as ImageIcon } from 'lucide-react';
import { SlideData } from '../types';
import { ApplyLayoutDropdown } from './ApplyLayoutDropdown';

export interface SlideActionControlsProps {
  onAdd: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  onMoveUp: (e: React.MouseEvent) => void;
  onMoveDown: (e: React.MouseEvent) => void;
  onInsertImage?: (e: React.MouseEvent) => void;
  onApplyLayout?: (layoutId: string) => void;
  activeSlide?: SlideData;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  canDelete?: boolean;
  size?: 'canvas' | 'sidebar';
  className?: string;
  isSelected?: boolean;
}

/**
 * SlideActionControls:
 * 럭셔리 에디토리얼 슬라이드 퀵 액션 컨트롤러.
 * 텍스트 없이 아이콘으로만 구성되며 (추가, 복제, 위로 이동, 아래로 이동, 삭제),
 * 슬라이드가 추가되어도 항상 화면에 선명하게 노출됩니다.
 */
export const SlideActionControls: React.FC<SlideActionControlsProps> = React.memo(({
  onAdd,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onInsertImage,
  onApplyLayout,
  activeSlide,
  canMoveUp = true,
  canMoveDown = true,
  canDelete = true,
  size = 'canvas',
  className = '',
  isSelected = false
}) => {
  // 1. 메인 1920x1080 슬라이드 캔버스 상단 전용 럭셔리 스타일 (1/2 콤팩트 사이즈)
  if (size === 'canvas') {
    return (
      <div 
        className={`flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#121316]/92 backdrop-blur-2xl border border-white/[0.14] shadow-[0_12px_28px_-6px_rgba(0,0,0,0.85),0_0_0_1px_rgba(200,169,126,0.22)] select-none pointer-events-auto transition-all ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 레이아웃 적용 드롭다운 */}
        {onApplyLayout && (
          <>
            <ApplyLayoutDropdown
              activeSlide={activeSlide}
              onApplyLayout={onApplyLayout}
              variant="canvas"
            />
            <div className="w-px h-4 bg-white/[0.14] mx-0.5" />
          </>
        )}

        {/* 1. 슬라이드 추가 */}
        <button
          type="button"
          onClick={onAdd}
          title="슬라이드 추가"
          aria-label="슬라이드 추가"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-200 hover:text-[#c8a97e] hover:bg-white/[0.08] active:scale-95 transition-all duration-150 cursor-pointer group"
        >
          <Plus className="w-3.5 h-3.5 transition-transform group-hover:scale-110" strokeWidth={2.4} />
        </button>

        {/* 2. 슬라이드 복제 */}
        <button
          type="button"
          onClick={onDuplicate}
          title="슬라이드 복제"
          aria-label="슬라이드 복제"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-200 hover:text-[#c8a97e] hover:bg-white/[0.08] active:scale-95 transition-all duration-150 cursor-pointer group"
        >
          <Copy className="w-3.5 h-3.5 transition-transform group-hover:scale-110" strokeWidth={2.2} />
        </button>

        {/* 2-B. 이미지 삽입 */}
        {onInsertImage && (
          <button
            type="button"
            onClick={onInsertImage}
            title="성경 & 선교 이미지 갤러리 삽입"
            aria-label="성경 & 선교 이미지 갤러리"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-200 hover:text-[#c8a97e] hover:bg-white/[0.08] active:scale-95 transition-all duration-150 cursor-pointer group"
          >
            <ImageIcon className="w-3.5 h-3.5 transition-transform group-hover:scale-110" strokeWidth={2.2} />
          </button>
        )}

        {/* 미묘한 샴페인 골드 구분선 */}
        <div className="w-px h-4 bg-white/[0.14] mx-0.5" />

        {/* 3. 위로 이동 */}
        <button
          type="button"
          onClick={onMoveUp}
          disabled={!canMoveUp}
          title={canMoveUp ? "위로 이동" : "첫 번째 슬라이드입니다"}
          aria-label="위로 이동"
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 group ${
            canMoveUp 
              ? 'text-stone-200 hover:text-[#c8a97e] hover:bg-white/[0.08] active:scale-95 cursor-pointer' 
              : 'text-stone-600 opacity-30 cursor-not-allowed pointer-events-none'
          }`}
        >
          <ChevronUp className="w-3.5 h-3.5 transition-transform group-hover:-translate-y-0.5" strokeWidth={2.5} />
        </button>

        {/* 4. 아래로 이동 */}
        <button
          type="button"
          onClick={onMoveDown}
          disabled={!canMoveDown}
          title={canMoveDown ? "아래로 이동" : "마지막 슬라이드입니다"}
          aria-label="아래로 이동"
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 group ${
            canMoveDown 
              ? 'text-stone-200 hover:text-[#c8a97e] hover:bg-white/[0.08] active:scale-95 cursor-pointer' 
              : 'text-stone-600 opacity-30 cursor-not-allowed pointer-events-none'
          }`}
        >
          <ChevronDown className="w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5" strokeWidth={2.5} />
        </button>

        {/* 미묘한 샴페인 골드 구분선 */}
        <div className="w-px h-4 bg-white/[0.14] mx-0.5" />

        {/* 5. 슬라이드 삭제 */}
        <button
          type="button"
          onClick={onDelete}
          disabled={!canDelete}
          title={canDelete ? "슬라이드 삭제" : "최소 1개의 슬라이드가 필요합니다"}
          aria-label="슬라이드 삭제"
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 group ${
            canDelete 
              ? 'text-stone-300 hover:text-rose-400 hover:bg-rose-500/15 active:scale-95 cursor-pointer' 
              : 'text-stone-600 opacity-30 cursor-not-allowed pointer-events-none'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 transition-transform group-hover:scale-105" strokeWidth={2.2} />
        </button>
      </div>
    );
  }

  // 2. 사이드바 카드 우측 상단 전용 럭셔리 스타일 (항상 보임, 콤팩트)
  return (
    <div 
      className={`flex items-center gap-0.5 px-1 py-0.5 rounded-md transition-all duration-150 select-none pointer-events-auto ${
        isSelected
          ? 'bg-[#22211e] border border-[#FAF7EE]/35 shadow-xs text-[#FAF7EE]'
          : 'bg-[#151619]/60 border border-white/[0.05] text-stone-500'
      } ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. 슬라이드 추가 */}
      <button
        type="button"
        onClick={onAdd}
        title="슬라이드 추가"
        aria-label="슬라이드 추가"
        className={`p-1 rounded transition-colors cursor-pointer ${
          isSelected 
            ? 'text-[#FAF7EE] hover:text-white hover:bg-white/[0.12]' 
            : 'text-stone-500 hover:text-stone-300 hover:bg-white/[0.05]'
        }`}
      >
        <Plus className="w-3 h-3" strokeWidth={isSelected ? 2.5 : 2} />
      </button>

      {/* 2. 슬라이드 복제 */}
      <button
        type="button"
        onClick={onDuplicate}
        title="슬라이드 복제"
        aria-label="슬라이드 복제"
        className={`p-1 rounded transition-colors cursor-pointer ${
          isSelected 
            ? 'text-[#FAF7EE] hover:text-white hover:bg-white/[0.12]' 
            : 'text-stone-500 hover:text-stone-300 hover:bg-white/[0.05]'
        }`}
      >
        <Copy className="w-3 h-3" strokeWidth={isSelected ? 2.3 : 1.8} />
      </button>

      {/* 3. 위로 이동 */}
      <button
        type="button"
        onClick={onMoveUp}
        disabled={!canMoveUp}
        title={canMoveUp ? "위로 이동" : "첫 번째 슬라이드"}
        aria-label="위로 이동"
        className={`p-1 rounded transition-colors ${
          canMoveUp 
            ? (isSelected ? 'text-[#FAF7EE] hover:text-white hover:bg-white/[0.12] cursor-pointer' : 'text-stone-500 hover:text-stone-300 hover:bg-white/[0.05] cursor-pointer')
            : 'text-stone-600/40 opacity-20 cursor-not-allowed pointer-events-none'
        }`}
      >
        <ChevronUp className="w-3 h-3" strokeWidth={isSelected ? 2.5 : 2} />
      </button>

      {/* 4. 아래로 이동 */}
      <button
        type="button"
        onClick={onMoveDown}
        disabled={!canMoveDown}
        title={canMoveDown ? "아래로 이동" : "마지막 슬라이드"}
        aria-label="아래로 이동"
        className={`p-1 rounded transition-colors ${
          canMoveDown 
            ? (isSelected ? 'text-[#FAF7EE] hover:text-white hover:bg-white/[0.12] cursor-pointer' : 'text-stone-500 hover:text-stone-300 hover:bg-white/[0.05] cursor-pointer')
            : 'text-stone-600/40 opacity-20 cursor-not-allowed pointer-events-none'
        }`}
      >
        <ChevronDown className="w-3 h-3" strokeWidth={isSelected ? 2.5 : 2} />
      </button>

      {/* 5. 슬라이드 삭제 */}
      <button
        type="button"
        onClick={onDelete}
        disabled={!canDelete}
        title={canDelete ? "슬라이드 삭제" : "삭제 불가"}
        aria-label="슬라이드 삭제"
        className={`p-1 rounded transition-colors ${
          canDelete 
            ? (isSelected ? 'text-[#FAF7EE] hover:text-rose-300 hover:bg-rose-500/20 cursor-pointer' : 'text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer')
            : 'text-stone-600/40 opacity-20 cursor-not-allowed pointer-events-none'
        }`}
      >
        <Trash2 className="w-3 h-3" strokeWidth={isSelected ? 2.3 : 1.8} />
      </button>
    </div>
  );
});
