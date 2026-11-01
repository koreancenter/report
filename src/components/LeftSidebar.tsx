import React, { useRef, useState, useEffect } from 'react';
import { 
  SquarePen,
  Code2,
  Layers,
  Image as ImageIcon,
  ArrowUpDown
} from 'lucide-react';
import { SlideData, ExporterConfig, ThemeId } from '../types';
import { findSlideRangeInMarkdown } from '../utils/slideUtils';
import { resizeImageFile } from '../utils/imageUtils';
import { SlideThumbnail } from './SlideThumbnail';
import { RetroTiptapEditor } from './RetroTiptapEditor';
import { SlideActionControls } from './SlideActionControls';
import { SmartSortModal } from './SmartSortModal';
import { EditorialLayoutPreset, EDITORIAL_LAYOUTS } from '../constants/layouts';
export type { EditorialLayoutPreset };
export { EDITORIAL_LAYOUTS };


export interface LeftSidebarProps {
  activeTab: string;
  setActiveTab: (val: string) => void;
  markdown: string;
  setMarkdown: React.Dispatch<React.SetStateAction<string>>;
  slides: SlideData[];
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number) => void;
  handleAddSlide: (templateId?: string) => void;
  onAddSlideAfter?: (idx: number) => void;
  onDuplicateSlide?: (idx: number) => void;
  onDeleteSlide?: (idx: number) => void;
  onMoveSlideUp?: (idx: number) => void;
  onMoveSlideDown?: (idx: number) => void;
  saveStatus: string;
  fileInputRef?: React.RefObject<HTMLInputElement | null>;
  textImportRef: React.RefObject<HTMLInputElement | null>;
  handleFileImport?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleTextImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  moveSlide: (from: number, to: number) => void;
  activeSlide?: SlideData;
  draggedIdx: number | null;
  dragOverIdx: number | null;
  handleDragStart: (e: React.DragEvent, idx: number) => void;
  handleDragOver: (e: React.DragEvent, idx: number) => void;
  handleDragEnd: () => void;
  handleDrop: (e: React.DragEvent, idx: number) => void;
  exportConfig?: ExporterConfig;
  setExportConfig?: React.Dispatch<React.SetStateAction<ExporterConfig>>;
  setShowHtmlPreview?: (val: boolean) => void;
  handleExportToPdf?: () => void;
  isExportingPdf?: boolean;
  pdfProgress?: string;
  handleCopyCode?: () => void;
  copied?: boolean;
  handleDownloadFile?: () => void;
  downloadMsg?: string;
  onApplyLayoutToCurrent?: (layoutId: string, sampleMarkdown?: string) => void;
  currentThemeId?: ThemeId;
  onChangeTheme?: (themeId: ThemeId) => void;
  onToggleSidebar?: () => void;
  onOpenImageGallery?: () => void;
}

export function LeftSidebar({
  activeTab, setActiveTab,
  markdown, setMarkdown,
  slides, currentSlideIdx, setCurrentSlideIdx,
  handleAddSlide: _handleAddSlide,
  onAddSlideAfter,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlideUp,
  onMoveSlideDown,
  saveStatus: _saveStatus,
  moveSlide,
  draggedIdx, dragOverIdx, handleDragStart, handleDragOver, handleDragEnd, handleDrop,
  currentThemeId = 'sacred-ivory',
  onApplyLayoutToCurrent,
  onToggleSidebar: _onToggleSidebar,
  onOpenImageGallery,
}: LeftSidebarProps) {

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const activeCardRef = useRef<HTMLDivElement | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isSmartSortOpen, setIsSmartSortOpen] = useState<boolean>(false);

  const activeSlide = slides[currentSlideIdx];

  // Guarantee that activeTab is restricted to the 3 primary tabs
  useEffect(() => {
    if (activeTab === 'editor') {
      setActiveTab('visual');
    } else if (activeTab !== 'visual' && activeTab !== 'markdown' && activeTab !== 'slides' && activeTab !== 'navigation') {
      setActiveTab('visual');
    }
  }, [activeTab, setActiveTab]);

  // Auto-scroll to selected slide card
  useEffect(() => {
    if ((activeTab === 'slides' || activeTab === 'navigation') && activeCardRef.current) {
      activeCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [currentSlideIdx, activeTab]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  // Update only the current active slide's block in the full markdown text
  const handleUpdateActiveSlideMarkdown = (newSlideBlock: string) => {
    const range = findSlideRangeInMarkdown(markdown, currentSlideIdx);
    const before = markdown.substring(0, range.start);
    const after = markdown.substring(range.end);
    const updated = before + newSlideBlock.trim() + after;
    setMarkdown(updated);
  };

  // Cursor tracking in raw markdown editor
  const handleEditorCursorMove = () => {
    if (!editorRef.current) return;
    const cursor = editorRef.current.selectionStart;
    const textBeforeCursor = markdown.substring(0, cursor);
    const numSlidesBefore = (textBeforeCursor.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/)).length - 1;
    setCurrentSlideIdx(Math.max(0, Math.min(slides.length - 1, numSlidesBefore)));
  };

  // Format insertion in raw markdown
  const applyMarkdownFormat = (prefix: string, suffix: string = '', defaultText: string = '') => {
    const textarea = editorRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = textarea.value;
    const selectedText = currentText.substring(start, end);
    const textToInsert = selectedText || defaultText;

    const newText = currentText.substring(0, start) + prefix + textToInsert + suffix + currentText.substring(end);
    setMarkdown(newText);

    setTimeout(() => {
      textarea.focus();
      const newCursorStart = start + prefix.length;
      const newCursorEnd = newCursorStart + textToInsert.length;
      textarea.setSelectionRange(
        selectedText ? newCursorStart : newCursorEnd,
        newCursorEnd
      );
      handleEditorCursorMove();
    }, 0);
  };

  // Drag and drop image upload in markdown
  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const tempText = '\n![이미지 처리 중...]()\n';
    applyMarkdownFormat(tempText, '', '');
    try {
      const dataUrl = await resizeImageFile(file, 1200);
      const textarea = editorRef.current;
      if (!textarea) return;
      const currentText = textarea.value;
      const newText = currentText.replace(tempText, `\n![업로드된 이미지](${dataUrl})\n`);
      setMarkdown(newText);
      showToast('이미지가 마크다운에 삽입되었습니다.');
    } catch (error) {
      console.error('Image processing failed:', error);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
          break;
        }
      }
    }
  };

  // Insert new slide immediately after idx
  const handleInsertSlideAfter = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddSlideAfter) {
      onAddSlideAfter(idx);
    } else {
      const newSlidePattern = `<!-- layout: split -->\n# 새로운 슬라이드\n## 부제목을 입력하세요\n\n- 첫 번째 핵심 전략\n- 두 번째 핵심 전략\n- 세 번째 핵심 전략\n`;
      const blocks = markdown.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).map(b => b.trim());
      blocks.splice(idx + 1, 0, newSlidePattern.trim());
      setMarkdown(blocks.join('\n\n---\n\n'));
      setCurrentSlideIdx(idx + 1);
      showToast('새 슬라이드가 추가되었습니다.');
    }
  };

  // Duplicate slide
  const handleDuplicateSlide = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDuplicateSlide) {
      onDuplicateSlide(idx);
    } else {
      if (!slides[idx]) return;
      const slideToCopy = slides[idx].rawText.trim();
      const blocks = slides.map(s => s.rawText.trim());
      blocks.splice(idx + 1, 0, slideToCopy);
      setMarkdown(blocks.join('\n\n---\n\n'));
      setCurrentSlideIdx(idx + 1);
      showToast(`슬라이드 #${idx + 1}이(가) 복제되었습니다.`);
    }
  };

  // Delete slide
  const handleDeleteSlide = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDeleteSlide) {
      onDeleteSlide(idx);
    } else {
      if (slides.length <= 1) {
        showToast('최소 1개의 슬라이드가 유지되어야 합니다.');
        return;
      }
      const updated = slides.filter((_, i) => i !== idx);
      setMarkdown(updated.map(s => s.rawText.trim()).join('\n\n---\n\n'));
      if (currentSlideIdx >= updated.length) {
        setCurrentSlideIdx(updated.length - 1);
      } else if (currentSlideIdx === idx && idx > 0) {
        setCurrentSlideIdx(idx - 1);
      }
      showToast('슬라이드가 삭제되었습니다.');
    }
  };

  // Move slide up
  const handleMoveSlideUp = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMoveSlideUp) {
      onMoveSlideUp(idx);
    } else if (moveSlide && idx > 0) {
      moveSlide(idx, idx - 1);
      showToast('슬라이드가 위로 이동했습니다.');
    }
  };

  // Move slide down
  const handleMoveSlideDown = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onMoveSlideDown) {
      onMoveSlideDown(idx);
    } else if (moveSlide && idx < slides.length - 1) {
      moveSlide(idx, idx + 1);
      showToast('슬라이드가 아래로 이동했습니다.');
    }
  };

  // Smart Sort apply handler
  const handleApplySmartSort = (reorderedSlides: SlideData[], newSelectedIdx: number) => {
    const newMarkdown = reorderedSlides.map(s => s.rawText.trim()).join('\n\n---\n\n');
    setMarkdown(newMarkdown);
    setCurrentSlideIdx(newSelectedIdx);
    showToast(`슬라이드 ${reorderedSlides.length}장의 순서가 스마트 정렬되었습니다.`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#121316] text-[#a6a199] font-sans select-none">
      
      {/* Toast Alert Banner */}
      {toastMsg && (
        <div className="bg-[#18191d] border-b border-neutral-800 text-[#c8a97e] px-3 py-1.5 text-center text-[11px] font-mono tracking-wider animate-in fade-in slide-in-from-top duration-150 flex items-center justify-center gap-1.5 shrink-0">
          <span className="w-1 h-1 rounded-full bg-[#c8a97e]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. Left Navigation Tab Bar: [비주얼 편집] [마크다운 소스] [슬라이드] (Icon-only Minimalist Buttons) */}
      <div className="flex items-center justify-between border-b border-neutral-800 bg-[#0e0f12] px-2.5 py-1.5 shrink-0 gap-2">
        <div className="flex items-center gap-1 bg-neutral-900/90 p-0.5 rounded-lg border border-neutral-800">
          {/* Tab 1: 비주얼 편집 (Visual Editor) */}
          <button
            type="button"
            onClick={() => setActiveTab('visual')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              activeTab === 'visual'
                ? 'bg-stone-800 text-[#c8a97e] shadow-xs border border-stone-700/50'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40 border border-transparent'
            }`}
            title="비주얼 편집"
            aria-label="비주얼 편집"
          >
            <SquarePen className="w-4 h-4" />
          </button>

          {/* Tab 2: 마크다운 소스 (Markdown Source) */}
          <button
            type="button"
            onClick={() => setActiveTab('markdown')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              activeTab === 'markdown'
                ? 'bg-stone-800 text-[#c8a97e] shadow-xs border border-stone-700/50'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40 border border-transparent'
            }`}
            title="마크다운 소스"
            aria-label="마크다운 소스"
          >
            <Code2 className="w-4 h-4" />
          </button>

          {/* Tab 3: 슬라이드 (Slides) */}
          <button
            type="button"
            onClick={() => setActiveTab('slides')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              activeTab === 'slides' || activeTab === 'navigation'
                ? 'bg-stone-800 text-[#c8a97e] shadow-xs border border-stone-700/50'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/40 border border-transparent'
            }`}
            title="슬라이드"
            aria-label="슬라이드"
          >
            <Layers className="w-4 h-4" />
          </button>
        </div>

        {/* Current Slide Indicator */}
        <div className="flex items-center gap-1 px-1.5 text-[11px] text-stone-400 font-mono tabular-nums">
          <span className="text-[#c8a97e] font-semibold">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
          <span className="text-stone-600">/</span>
          <span>{String(slides.length).padStart(2, '0')}</span>
        </div>
      </div>

      {/* 2. Tab Contents */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#121316]">
        
        {/* ===================== TAB 1: Visual Editor (비주얼 편집) ===================== */}
        {activeTab === 'visual' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            <div className="flex-1 flex flex-col min-h-0 rounded-lg border border-neutral-800 overflow-hidden bg-neutral-900/30">
              <RetroTiptapEditor
                activeSlide={activeSlide}
                onUpdateSlideContent={handleUpdateActiveSlideMarkdown}
                currentThemeId={currentThemeId}
                onOpenImageGallery={onOpenImageGallery}
              />
            </div>
          </div>
        )}

        {/* ===================== TAB 2: Markdown Source (마크다운 소스) ===================== */}
        {activeTab === 'markdown' && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            <div className="flex-1 flex flex-col min-h-0 bg-[#111111] border border-neutral-800 rounded-lg overflow-hidden">
              
              {/* Fast Syntax Quick Bar */}
              <div className="h-7 px-2.5 bg-neutral-900/80 border-b border-neutral-800 flex items-center justify-between text-[11px] select-none shrink-0">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('**', '**', '강조')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white font-bold cursor-pointer"
                    title="굵게 (Bold)"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white italic cursor-pointer"
                    title="기울임 (Italic)"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('# ', '', '제목')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white cursor-pointer font-medium"
                    title="H1 대제목"
                  >
                    H1
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white cursor-pointer font-medium"
                    title="H2 중제목"
                  >
                    H2
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                    className="px-1.5 py-0.5 rounded hover:bg-stone-800 text-stone-300 hover:text-white cursor-pointer"
                    title="글머리 기호 (List)"
                  >
                    •
                  </button>

                  {/* 성경/선교 이미지 갤러리 삽입 버튼 */}
                  {onOpenImageGallery && (
                    <button
                      type="button"
                      onClick={onOpenImageGallery}
                      className="px-1.5 py-0.5 rounded bg-[#c8a97e]/15 hover:bg-[#c8a97e]/25 text-[#c8a97e] hover:text-[#f5ede0] border border-[#c8a97e]/30 cursor-pointer flex items-center gap-1 font-medium transition-colors"
                      title="성경 & 선교 이미지 갤러리 삽입 (CC0/생성)"
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>이미지 삽입</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')}
                    className="px-2 py-0.5 rounded bg-stone-800/90 hover:bg-stone-700 text-stone-200 border border-neutral-700 text-[10px] cursor-pointer font-mono"
                    title="새 슬라이드 분할 구분자 (---)"
                  >
                    + 구분자 (---)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-stone-500 font-mono">
                    {markdown.length}자
                  </span>
                </div>
              </div>

              {/* Markdown Source Textarea */}
              <textarea
                ref={editorRef}
                value={markdown}
                onChange={(e) => {
                  setMarkdown(e.target.value);
                }}
                onKeyUp={handleEditorCursorMove}
                onClick={handleEditorCursorMove}
                onPaste={handlePaste}
                placeholder="마크다운 대본을 작성하세요. '---' 로 슬라이드가 분할됩니다."
                className="flex-1 w-full bg-[#111111] text-[#f3efe6] p-3 font-mono text-xs leading-relaxed resize-none focus:outline-none custom-scrollbar select-text selection:bg-[#c8a97e]/30 selection:text-white"
                spellCheck={false}
              />
            </div>
          </div>
        )}

        {/* ===================== TAB 3: SlideListPane (슬라이드) ===================== */}
        {(activeTab === 'slides' || activeTab === 'navigation') && (
          <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2">
            
            {/* Header: Slide Count & Smart Sort Button */}
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800 shrink-0">
              <div className="flex items-center gap-1.5 text-xs text-stone-400 font-mono">
                <span className="text-stone-300 font-medium tracking-wider">SLIDES</span>
                <span className="text-[#c8a97e] font-semibold">({slides.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setIsSmartSortOpen(true)}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-stone-300 hover:text-[#c8a97e] bg-stone-900/90 hover:bg-stone-800 border border-neutral-800 hover:border-[#c8a97e]/40 transition-colors cursor-pointer group shadow-xs"
                title="슬라이드 스마트 자동 정렬 대화상자 열기"
              >
                <ArrowUpDown className="w-3 h-3 text-[#c8a97e] group-hover:scale-110 transition-transform" />
                <span>스마트 정렬</span>
              </button>
            </div>

            {/* Slide Item Cards List */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
              {slides.map((s, idx) => {
                const isSelected = idx === currentSlideIdx;
                const isDragging = draggedIdx === idx;
                const isOver = dragOverIdx === idx;

                return (
                  <div
                    key={s.id || idx}
                    ref={isSelected ? activeCardRef : null}
                    draggable
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDragEnd={handleDragEnd}
                    onDrop={(e) => handleDrop(e, idx)}
                    onClick={() => setCurrentSlideIdx(idx)}
                    className={`p-1.5 rounded-lg cursor-pointer relative group transition-colors ${
                      isDragging ? 'opacity-30' : ''
                    }`}
                  >
                    {/* Slide Header: Index + Action Controls */}
                    <div className="flex items-center justify-between text-[11px] mb-1.5 px-0.5">
                      <span className={`text-xs tabular-nums font-mono font-semibold tracking-wide transition-colors ${
                        isSelected 
                          ? 'text-[#FAF7EE] font-bold drop-shadow-[0_0_8px_rgba(250,247,238,0.25)]' 
                          : 'text-stone-500'
                      }`}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <SlideActionControls
                        size="sidebar"
                        isSelected={isSelected}
                        onAdd={(e) => handleInsertSlideAfter(idx, e)}
                        onDuplicate={(e) => handleDuplicateSlide(idx, e)}
                        onMoveUp={(e) => handleMoveSlideUp(idx, e)}
                        onMoveDown={(e) => handleMoveSlideDown(idx, e)}
                        onDelete={(e) => handleDeleteSlide(idx, e)}
                        canMoveUp={idx > 0}
                        canMoveDown={idx < slides.length - 1}
                        canDelete={slides.length > 1}
                      />
                    </div>

                    <SlideThumbnail slide={s} themeId={currentThemeId} isActive={isSelected} />
                  </div>
                );
              })}
            </div>

          </div>
        )}

      </div>

      {/* Smart Sort Modal */}
      <SmartSortModal
        isOpen={isSmartSortOpen}
        onClose={() => setIsSmartSortOpen(false)}
        slides={slides}
        currentSlideIdx={currentSlideIdx}
        onApplySort={handleApplySmartSort}
      />
    </div>
  );
}
