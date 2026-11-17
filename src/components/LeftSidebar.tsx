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
  currentThemeId = 'sumi-azure',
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
    <div className="relative flex-1 flex flex-col min-h-0 bg-[#0B0D12] text-slate-200 font-mono select-none">
      {/* Floating Micro-Toast */}
      {toastMsg && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10141D]/95 border border-[#8EC5FC]/35 text-slate-100 text-xs font-sans shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#8EC5FC] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Clean Single-Panel Editor Workspace (No Sidebar Tabs) */}
      <div className="flex-1 flex flex-col min-h-0 p-2.5 gap-2 overflow-hidden bg-[#0B0D12]">
        {/* Editor Sub-mode Switcher */}
        <div className="flex items-center justify-between p-1 bg-[#0E121A] border border-[#1A202C] rounded-lg text-xs select-none shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setEditorMode('tiptap')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer font-sans ${
                editorMode === 'tiptap'
                  ? 'bg-[#141C2B] text-[#F1F5F9] font-semibold shadow-sm border border-[#8EC5FC]/35'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#121722] border border-transparent'
              }`}
              title="비주얼 위지윅 에디터"
            >
              비주얼 편집
            </button>

            <button
              type="button"
              onClick={() => setEditorMode('markdown')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer font-sans ${
                editorMode === 'markdown'
                  ? 'bg-[#141C2B] text-[#F1F5F9] font-semibold shadow-sm border border-[#8EC5FC]/35'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#121722] border border-transparent'
              }`}
              title="초고속 원시 마크다운 텍스트 에디터"
            >
              <FileCode className="w-3 h-3 text-[#8EC5FC]" />
              <span>마크다운 소스</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorMode('split')}
              className={`p-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                editorMode === 'split'
                  ? 'bg-[#141C2B] text-[#8EC5FC] font-semibold shadow-sm border border-[#8EC5FC]/35'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#121722] border border-transparent'
              }`}
              title="위지윅 & 마크다운 동시 분할 뷰"
              aria-label="분할 뷰"
            >
              <SplitSquareVertical className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Current Slide Indicator */}
          <div className="flex items-center gap-1.5 px-2 text-[10px] text-slate-400 font-mono">
            <span className="font-semibold text-[#8EC5FC]">#{currentSlideIdx + 1}</span>
            <span className="text-slate-600">/</span>
            <span>{slides.length}</span>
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
            } bg-[#090B10] border border-[#1A202C] rounded-lg overflow-hidden`}
          >
            {/* Fast Syntax Quick Bar */}
            <div className="h-8 px-2 bg-[#0E121A] border-b border-[#1A202C] flex items-center justify-between text-[11px] select-none shrink-0">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('**', '**', '강조')}
                  className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#141C2B] text-slate-400 hover:text-[#8EC5FC] font-bold cursor-pointer transition-colors"
                  title="Bold (**)"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                  className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#141C2B] text-slate-400 hover:text-[#8EC5FC] italic cursor-pointer transition-colors"
                  title="Italic (*)"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('# ', '', '제목')}
                  className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#141C2B] text-slate-400 hover:text-[#8EC5FC] font-bold text-[11px] cursor-pointer transition-colors"
                  title="H1 Title"
                >
                  H1
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                  className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#141C2B] text-slate-400 hover:text-[#8EC5FC] font-bold text-[11px] cursor-pointer transition-colors"
                  title="H2 Subtitle"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                  className="w-6 h-6 flex items-center justify-center rounded hover:bg-[#141C2B] text-slate-400 hover:text-[#8EC5FC] cursor-pointer transition-colors"
                  title="List (-)"
                >
                  •
                </button>

                <div className="w-px h-3 bg-[#1E2634] mx-0.5" />

                <button
                  type="button"
                  onClick={() =>
                    applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')
                  }
                  className="px-2 py-0.5 rounded bg-[#141C2B] hover:bg-[#1B263B] text-[#BAE6FD] text-[10px] font-mono border border-[#8EC5FC]/20 cursor-pointer transition-colors"
                  title="새 슬라이드 분할 구분자 (---)"
                >
                  + 구분자 (---)
                </button>
              </div>

              <span className="text-[10px] text-slate-500 font-mono tabular-nums">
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
              className="flex-1 w-full bg-[#080A0F] text-slate-200 p-3.5 font-mono text-xs leading-relaxed resize-none focus:outline-none custom-scrollbar select-text selection:bg-[#8EC5FC]/25 selection:text-slate-100"
              spellCheck={false}
            />
          </div>
        )}
      </div>
    </div>
  );
}
