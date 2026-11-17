import React, { useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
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
  onAddSlide?: () => void;
  onDuplicateSlide?: (idx: number) => void;
  onDeleteSlide?: (idx: number) => void;
  onEditingFocusChange?: (isEditing: boolean) => void;
}

type SidebarViewMode = 'outline' | 'tiptap' | 'markdown' | 'split';

export function LeftSidebar({
  markdown,
  setMarkdown,
  slides,
  currentSlideIdx,
  setCurrentSlideIdx,
  currentThemeId = 'calm-monochrome',
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onEditingFocusChange,
}: LeftSidebarProps) {
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [editorMode, setEditorMode] = useState<SidebarViewMode>('outline');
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

  const modeTabs: { id: SidebarViewMode; label: string; title: string }[] = [
    { id: 'outline', label: '목차', title: '타이포그래피 중심 슬라이드 목차' },
    { id: 'tiptap', label: '원고 편집', title: '비주얼 위지윅 에디터' },
    { id: 'markdown', label: '마크다운', title: '마크다운 원문 에디터' },
    { id: 'split', label: '분할', title: '위지윅 · 마크다운 동시 보기' },
  ];

  return (
    <div className="relative flex-1 flex flex-col min-h-0 bg-[#0D0D10] text-[#F2EFE9] font-sans select-none">
      {/* Floating Micro-Toast */}
      {toastMsg && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18181D]/95 text-[#F2EFE9] text-xs font-sans shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#DFD6C7] shrink-0" strokeWidth={1.4} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Open, Box-Free Editorial Navigation & Writing Workspace */}
      <div className="flex-1 flex flex-col min-h-0 px-6 pt-5 pb-5 gap-4 overflow-hidden">
        {/* Minimal Typographic Mode Navigation (No box enclosure, no technical icons) */}
        <div className="flex items-center justify-between shrink-0 pb-1">
          <nav className="flex items-center gap-5" aria-label="사이드바 보기 전환">
            {modeTabs.map((tab) => {
              const isActive = editorMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setEditorMode(tab.id);
                    if (tab.id === 'outline') {
                      onEditingFocusChange?.(false);
                    }
                  }}
                  title={tab.title}
                  className={`relative pb-1.5 text-[12px] tracking-[0.02em] whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? 'text-[#F2EFE9] font-medium'
                      : 'text-[#6A665F] hover:text-[#B8B3AA]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`absolute left-0 right-0 bottom-0 h-px bg-[#DFD6C7] transition-all duration-200 ${
                      isActive ? 'opacity-90 scale-x-100' : 'opacity-0 scale-x-50'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Quiet Tabular Folio Counter */}
          <button
            type="button"
            onClick={() => setEditorMode(prev => (prev === 'outline' ? 'tiptap' : 'outline'))}
            title={editorMode === 'outline' ? '현재 슬라이드 원고 편집' : '전체 목차 보기'}
            className="text-[11px] font-mono tabular-nums text-[#6A665F] hover:text-[#DFD6C7] transition-colors cursor-pointer shrink-0"
          >
            <span className="text-[#C8C3B8]">{String(currentSlideIdx + 1).padStart(2, '0')}</span>
            <span className="mx-1 opacity-40">/</span>
            <span>{String(slides.length).padStart(2, '0')}</span>
          </button>
        </div>

        {/* View 0: Lightweight Typography-Focused Outline */}
        {editorMode === 'outline' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar pr-1">
            <div className="space-y-1 py-1">
              {slides.map((s, idx) => {
                const isActive = idx === currentSlideIdx;
                const cleanTitle = s.title?.trim() || '제목 없는 장면';
                const cleanSub = s.subtitle?.trim();

                return (
                  <div
                    key={s.id || idx}
                    className={`group relative rounded-lg transition-colors duration-200 ${
                      isActive ? 'bg-white/[0.035]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setCurrentSlideIdx(idx)}
                      onDoubleClick={() => {
                        setCurrentSlideIdx(idx);
                        setEditorMode('tiptap');
                      }}
                      className="w-full text-left px-3 py-3 flex items-baseline gap-3.5 cursor-pointer"
                    >
                      <span
                        className={`text-[11px] font-mono tabular-nums shrink-0 transition-colors duration-200 ${
                          isActive ? 'text-[#DFD6C7] font-medium' : 'text-[#55524B] group-hover:text-[#8A857C]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="flex-1 min-w-0">
                        <div
                          className={`font-serif text-[15px] leading-[1.45] tracking-[-0.01em] truncate transition-colors duration-200 ${
                            isActive
                              ? 'text-[#F2EFE9] font-medium'
                              : 'text-[#9E9A92] group-hover:text-[#E2DFD8]'
                          }`}
                        >
                          {cleanTitle}
                        </div>

                        {cleanSub && (
                          <div
                            className={`mt-0.5 text-[11.5px] leading-[1.5] truncate transition-colors duration-200 ${
                              isActive ? 'text-[#8C877E]' : 'text-[#5B574F] group-hover:text-[#78736A]'
                            }`}
                          >
                            {cleanSub}
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Hover-only ultra-quiet text affordances */}
                    <div className="absolute right-2.5 top-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 bg-[#0D0D10]/90 backdrop-blur-sm pl-2 rounded">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentSlideIdx(idx);
                          setEditorMode('tiptap');
                        }}
                        className="text-[11px] text-[#8C877E] hover:text-[#DFD6C7] transition-colors cursor-pointer"
                      >
                        편집
                      </button>
                      {onDuplicateSlide && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateSlide(idx);
                          }}
                          className="text-[11px] text-[#6A665F] hover:text-[#F2EFE9] transition-colors cursor-pointer"
                        >
                          복제
                        </button>
                      )}
                      {onDeleteSlide && slides.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSlide(idx);
                          }}
                          className="text-[11px] text-[#6A665F] hover:text-[#F2EFE9] transition-colors cursor-pointer"
                        >
                          삭제
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {onAddSlide && (
              <div className="pt-4 pb-2 px-3">
                <button
                  type="button"
                  onClick={onAddSlide}
                  className="text-[12px] tracking-[0.02em] text-[#6A665F] hover:text-[#DFD6C7] transition-colors cursor-pointer"
                >
                  + 새 장면 추가
                </button>
              </div>
            )}
          </div>
        )}

        {/* View 1: Tiptap Visual Editor */}
        {(editorMode === 'tiptap' || editorMode === 'split') && (
          <div className={`flex flex-col min-h-0 ${editorMode === 'split' ? 'h-1/2' : 'flex-1'}`}>
            <RetroTiptapEditor
              activeSlide={activeSlide}
              onUpdateSlideContent={handleUpdateActiveSlideMarkdown}
              currentThemeId={currentThemeId}
              onFocusChange={onEditingFocusChange}
            />
          </div>
        )}

        {/* View 2: Ultra-Clean Markdown Raw Editor */}
        {(editorMode === 'markdown' || editorMode === 'split') && (
          <div
            className={`group/raw flex flex-col min-h-0 ${
              editorMode === 'split' ? 'h-1/2 pt-2' : 'flex-1'
            } bg-transparent overflow-hidden`}
          >
            {/* Floating Minimal Syntax Bar — fades in softly when interacting */}
            <div className="mb-1 px-2 py-1 rounded-xl bg-[#141418]/78 backdrop-blur-md flex items-center justify-between text-xs select-none shrink-0 opacity-0 group-hover/raw:opacity-100 group-focus-within/raw:opacity-100 transition-all duration-250 ease-out">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('**', '**', '강조')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.05] text-[#8C877E] hover:text-[#F2EFE9] font-medium cursor-pointer transition-colors"
                  title="Bold (**)"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.05] text-[#8C877E] hover:text-[#F2EFE9] italic cursor-pointer transition-colors"
                  title="Italic (*)"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('# ', '', '제목')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.05] text-[#8C877E] hover:text-[#F2EFE9] font-medium text-[11px] cursor-pointer transition-colors"
                  title="H1 Title"
                >
                  H1
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.05] text-[#8C877E] hover:text-[#F2EFE9] font-medium text-[11px] cursor-pointer transition-colors"
                  title="H2 Subtitle"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                  className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/[0.05] text-[#8C877E] hover:text-[#F2EFE9] cursor-pointer transition-colors"
                  title="List (-)"
                >
                  •
                </button>

                <button
                  type="button"
                  onClick={() =>
                    applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')
                  }
                  className="ml-2 px-2 py-1 rounded-md hover:bg-white/[0.05] text-[#DFD6C7] text-[11px] font-sans cursor-pointer transition-colors"
                  title="새 슬라이드 분할 구분자 (---)"
                >
                  + 장면 분할
                </button>
              </div>

              <span className="text-[11px] text-[#5E5A54] font-mono tabular-nums">
                {markdown.length}자
              </span>
            </div>

            {/* Open Textarea */}
            <textarea
              ref={editorRef}
              value={markdown}
              onFocus={() => onEditingFocusChange?.(true)}
              onBlur={() => onEditingFocusChange?.(false)}
              onChange={(e) => {
                setMarkdown(e.target.value);
              }}
              onKeyUp={handleEditorCursorMove}
              onClick={handleEditorCursorMove}
              onPaste={handlePaste}
              placeholder="마크다운 대본을 작성하세요. '---' 로 슬라이드가 분할됩니다."
              className="flex-1 w-full bg-transparent text-[#F2EFE9] px-1 py-3 font-mono text-[13px] leading-[1.9] tracking-[0.012em] resize-none focus:outline-none custom-scrollbar select-text selection:bg-[#DFD6C7]/25 selection:text-[#F2EFE9] placeholder:text-[#55524B]"
              spellCheck={false}
            />
          </div>
        )}
      </div>
    </div>
  );
}
