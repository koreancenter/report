import React, { useRef, useState } from 'react';
import {
  SplitSquareVertical,
  CheckCircle2,
  FileCode
} from 'lucide-react';
import { SlideData, ThemeId } from '../types';
import { findSlideRangeInMarkdown } from '../utils/slideUtils';
import { resizeImageFile } from '../utils/imageUtils';
import { RetroTiptapEditor } from './RetroTiptapEditor';

export interface LeftSidebarProps {
  markdown: string;
  setMarkdown: React.Dispatch<React.SetStateAction<string>>;
  slides: SlideData[];
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number) => void;
  currentThemeId?: ThemeId;
}

export function LeftSidebar({
  markdown,
  setMarkdown,
  slides,
  currentSlideIdx,
  setCurrentSlideIdx,
  currentThemeId = 'calm-monochrome',
}: LeftSidebarProps) {
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [editorMode, setEditorMode] = useState<'tiptap' | 'markdown' | 'split'>('tiptap');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeSlide = slides[currentSlideIdx];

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
    const numSlidesBefore = textBeforeCursor.split(/(?:\r?\n|^)\\?---(?:\r?\n|$)/).length - 1;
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

    const newText =
      currentText.substring(0, start) + prefix + textToInsert + suffix + currentText.substring(end);
    setMarkdown(newText);

    setTimeout(() => {
      textarea.focus();
      const newCursorStart = start + prefix.length;
      const newCursorEnd = newCursorStart + textToInsert.length;
      textarea.setSelectionRange(selectedText ? newCursorStart : newCursorEnd, newCursorEnd);
      handleEditorCursorMove();
    }, 0);
  };

  // Paste image upload in markdown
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

  return (
    <div className="relative flex-1 flex flex-col min-h-0 bg-[#0E0E11] text-[#F2EFE9] font-sans select-none">
      {/* Floating Micro-Toast */}
      {toastMsg && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18181D]/95 text-[#F2EFE9] text-xs font-sans shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Spacious Borderless Editor Workspace */}
      <div className="flex-1 flex flex-col min-h-0 px-4 pt-3 pb-4 gap-3 overflow-hidden bg-[#0E0E11]">
        {/* Editor Sub-mode Switcher */}
        <div className="flex items-center justify-between px-1 py-1 rounded-xl bg-[#141418] text-xs select-none shrink-0">
          <div className="flex items-center gap-1 p-0.5">
            <button
              type="button"
              onClick={() => setEditorMode('tiptap')}
              className={`px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer font-sans ${
                editorMode === 'tiptap'
                  ? 'bg-[#222228] text-[#F2EFE9] font-medium'
                  : 'text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-white/[0.04]'
              }`}
              title="비주얼 위지윅 에디터"
            >
              비주얼 편집
            </button>

            <button
              type="button"
              onClick={() => setEditorMode('markdown')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer font-sans ${
                editorMode === 'markdown'
                  ? 'bg-[#222228] text-[#F2EFE9] font-medium'
                  : 'text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-white/[0.04]'
              }`}
              title="원시 마크다운 텍스트 에디터"
            >
              <FileCode className="w-3.5 h-3.5 text-[#DFD6C7]" />
              <span>마크다운 소스</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorMode('split')}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                editorMode === 'split'
                  ? 'bg-[#222228] text-[#DFD6C7]'
                  : 'text-[#9E9A92] hover:text-[#F2EFE9] hover:bg-white/[0.04]'
              }`}
              title="위지윅 & 마크다운 동시 분할 뷰"
              aria-label="분할 뷰"
            >
              <SplitSquareVertical className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Current Slide Indicator */}
          <div className="flex items-center gap-1 px-2.5 text-[11px] text-[#9E9A92] font-mono">
            <span className="font-medium text-[#F2EFE9]">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
            <span className="opacity-35">/</span>
            <span>{String(slides.length).padStart(2, '0')}</span>
          </div>
        </div>

        {/* Sub-mode 1: Tiptap Visual Editor */}
        {(editorMode === 'tiptap' || editorMode === 'split') && (
          <div className={`flex flex-col min-h-0 ${editorMode === 'split' ? 'h-1/2' : 'flex-1'}`}>
            <RetroTiptapEditor
              activeSlide={activeSlide}
              onUpdateSlideContent={handleUpdateActiveSlideMarkdown}
              currentThemeId={currentThemeId}
            />
          </div>
        )}

        {/* Sub-mode 2: Ultra-Fast Markdown Raw Editor */}
        {(editorMode === 'markdown' || editorMode === 'split') && (
          <div
            className={`flex flex-col min-h-0 ${
              editorMode === 'split' ? 'h-1/2' : 'flex-1'
            } bg-[#121215] rounded-xl overflow-hidden`}
          >
            {/* Minimal Syntax Quick Bar */}
            <div className="h-10 px-3 bg-[#16161A] flex items-center justify-between text-xs select-none shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('**', '**', '강조')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.06] text-[#9E9A92] hover:text-[#F2EFE9] font-medium cursor-pointer transition-colors"
                  title="Bold (**)"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.06] text-[#9E9A92] hover:text-[#F2EFE9] italic cursor-pointer transition-colors"
                  title="Italic (*)"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('# ', '', '제목')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.06] text-[#9E9A92] hover:text-[#F2EFE9] font-medium text-[11px] cursor-pointer transition-colors"
                  title="H1 Title"
                >
                  H1
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.06] text-[#9E9A92] hover:text-[#F2EFE9] font-medium text-[11px] cursor-pointer transition-colors"
                  title="H2 Subtitle"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.06] text-[#9E9A92] hover:text-[#F2EFE9] cursor-pointer transition-colors"
                  title="List (-)"
                >
                  •
                </button>

                <button
                  type="button"
                  onClick={() =>
                    applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')
                  }
                  className="ml-1.5 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-[#DFD6C7] text-[11px] font-sans cursor-pointer transition-colors"
                  title="새 슬라이드 분할 구분자 (---)"
                >
                  + 슬라이드 분할
                </button>
              </div>

              <span className="text-[11px] text-[#6A665F] font-mono tabular-nums">
                {markdown.length}자
              </span>
            </div>

            {/* Textarea */}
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
              className="flex-1 w-full bg-[#121215] text-[#F2EFE9] p-5 font-mono text-[13px] leading-[1.85] tracking-[0.012em] resize-none focus:outline-none custom-scrollbar select-text selection:bg-[#DFD6C7]/25 selection:text-[#F2EFE9] placeholder:text-[#6A665F]"
              spellCheck={false}
            />
          </div>
        )}
      </div>
    </div>
  );
}
