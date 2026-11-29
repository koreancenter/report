import React, { useRef, useState } from 'react';
import { CheckCircle2, Bold, Italic, Heading1, Heading2, List, Plus, PenLine, Code2, Pencil, Copy, Trash2 } from 'lucide-react';
import { SlideData, ThemeId } from '../types';
import { findSlideRangeInMarkdown } from '../utils/slideUtils';
import { resizeImageFile } from '../utils/imageUtils';
import { RetroTiptapEditor } from './RetroTiptapEditor';

export type SidebarViewMode = 'outline' | 'tiptap' | 'markdown';

export interface LeftSidebarProps {
  markdown: string;
  setMarkdown: React.Dispatch<React.SetStateAction<string>>;
  slides: SlideData[];
  currentSlideIdx: number;
  setCurrentSlideIdx: (val: number) => void;
  currentThemeId?: ThemeId;
  viewMode?: SidebarViewMode;
  onChangeViewMode?: (mode: SidebarViewMode) => void;
  onAddSlide?: () => void;
  onDuplicateSlide?: (idx: number) => void;
  onDeleteSlide?: (idx: number) => void;
  onEditingFocusChange?: (isEditing: boolean) => void;
}

const SLIDE_TYPE_LABEL_MAP: Record<string, string> = {
  cover: '표지',
  quote: '인용문',
  stats: '핵심 지표',
  split: '이미지 분할',
  'content-focus': '본문 집중',
  gallery: '갤러리',
  chart: '데이터 차트',
  'two-column': '2단 구성',
  list: '목록',
  text: '아티클',
  lookbook: '룩북',
  terminal: '코드',
  process: '프로세스',
  timeline: '타임라인',
  matrix: '2x2 매트릭스'
};

export function LeftSidebar({
  markdown,
  setMarkdown,
  slides,
  currentSlideIdx,
  setCurrentSlideIdx,
  currentThemeId = 'sejong-editorial',
  viewMode,
  onChangeViewMode,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onEditingFocusChange,
}: LeftSidebarProps) {
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [internalMode, setInternalMode] = useState<SidebarViewMode>('outline');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const editorMode = viewMode ?? internalMode;
  const setEditorMode = (next: SidebarViewMode | ((prev: SidebarViewMode) => SidebarViewMode)) => {
    const resolved = typeof next === 'function' ? next(editorMode) : next;
    setInternalMode(resolved);
    onChangeViewMode?.(resolved);
  };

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

  const modeTabs: { id: SidebarViewMode; label: string; title: string; icon: React.ReactNode }[] = [
    { id: 'outline', label: '목차', title: '타이포그래피 중심 프로그램 목차', icon: <List className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} /> },
    { id: 'tiptap', label: '원고 편집', title: '비주얼 위지윅 에디터', icon: <PenLine className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} /> },
    { id: 'markdown', label: '마크다운', title: '마크다운 원문 에디터', icon: <Code2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} /> },
  ];

  return (
    <div className="relative flex-1 flex flex-col min-h-0 bg-[var(--studio-surface)] text-[var(--studio-ink)] border-r border-[var(--studio-border)] font-sans select-none">
      {/* Floating Micro-Toast */}
      {toastMsg && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-3.5 py-2 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border-strong)] text-[var(--studio-ink)] text-xs font-sans shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.5} />
          <span className="whitespace-nowrap">{toastMsg}</span>
        </div>
      )}

      {/* Equal 3-Column Navigation Header Rail */}
      <nav
        className="grid grid-cols-3 divide-x divide-[var(--studio-border)] border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] shrink-0"
        aria-label="사이드바 보기 전환"
      >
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
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex items-center justify-center gap-1.5 py-2.5 px-2 text-[14px] tracking-[0.005em] whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-1 focus-visible:outline-inset focus-visible:outline-[var(--studio-accent)] ${
                isActive
                  ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)] font-semibold'
                  : 'text-[var(--studio-ink-secondary)] font-medium hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]/65'
              }`}
            >
              <span className={isActive ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink-secondary)]'}>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--studio-accent)] transition-opacity duration-150 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Workspace Content */}
      <div className="flex-1 flex flex-col min-h-0 px-4 pt-3 pb-4 gap-3 overflow-hidden">
        {/* View 0: Sejong Editorial Program Index */}
        {editorMode === 'outline' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar pr-1">
            <div className="flex items-center justify-between px-3 pb-2.5 mb-1 border-b border-[var(--studio-border)] text-[13px] font-semibold tracking-[0.02em] text-[var(--studio-ink-muted)] shrink-0">
              <span>프로그램 목차</span>
              <span className="font-mono tabular-nums font-medium">총 {String(slides.length).padStart(2, '0')}장</span>
            </div>

            <div className="divide-y divide-[var(--studio-border)]">
              {slides.map((s, idx) => {
                const isActive = idx === currentSlideIdx;
                const cleanTitle = s.title?.trim() || '제목 없는 장면';
                const cleanSub = s.subtitle?.trim();
                const typeLabel = SLIDE_TYPE_LABEL_MAP[s.type] || '장면';

                return (
                  <div
                    key={s.id || idx}
                    className={`group relative rounded-[2px] transition-colors duration-150 ${
                      isActive ? 'bg-[var(--studio-surface-alt)]' : 'hover:bg-[var(--studio-surface-alt)]/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setCurrentSlideIdx(idx)}
                      onDoubleClick={() => {
                        setCurrentSlideIdx(idx);
                        setEditorMode('tiptap');
                      }}
                      className="w-full text-left px-3 py-3.5 flex items-baseline gap-3 cursor-pointer focus-visible:outline-1 focus-visible:outline-[var(--studio-accent)]"
                    >
                      <span
                        className={`text-[13px] font-mono tabular-nums shrink-0 transition-colors ${
                          isActive
                            ? 'text-[var(--studio-accent)] font-bold'
                            : 'text-[var(--studio-ink-muted)] font-medium group-hover:text-[var(--studio-ink-secondary)]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[13px] font-medium tracking-[0.01em] text-[var(--studio-ink-muted)] mb-0.5">
                          <span className={isActive ? 'text-[var(--studio-accent)] font-semibold' : ''}>
                            {typeLabel}
                          </span>
                        </div>

                        <div
                          className={`font-sans text-[15px] leading-[1.5] tracking-[-0.015em] truncate transition-colors ${
                            isActive
                              ? 'text-[var(--studio-ink)] font-semibold'
                              : 'text-[var(--studio-ink)] font-medium'
                          }`}
                        >
                          {cleanTitle}
                        </div>

                        {cleanSub && (
                          <div
                            className={`mt-0.5 text-[13.5px] leading-[1.55] truncate transition-colors ${
                              isActive
                                ? 'text-[var(--studio-ink-secondary)] font-medium'
                                : 'text-[var(--studio-ink-muted)] group-hover:text-[var(--studio-ink-secondary)]'
                            }`}
                          >
                            {cleanSub}
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Visible on active row or hover/focus */}
                    <div
                      className={`absolute right-2.5 top-2.5 flex items-center divide-x divide-[var(--studio-border)] rounded-[2px] bg-[var(--studio-surface)] border border-[var(--studio-border)] overflow-hidden transition-opacity duration-150 ${
                        isActive
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentSlideIdx(idx);
                          setEditorMode('tiptap');
                        }}
                        title="편집"
                        aria-label="슬라이드 편집"
                        className="w-6 h-6 flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" strokeWidth={1.7} />
                      </button>
                      {onDuplicateSlide && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateSlide(idx);
                          }}
                          title="복제"
                          aria-label="슬라이드 복제"
                          className="w-6 h-6 flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                        >
                          <Copy className="w-3 h-3" strokeWidth={1.7} />
                        </button>
                      )}
                      {onDeleteSlide && slides.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSlide(idx);
                          }}
                          title="삭제"
                          aria-label="슬라이드 삭제"
                          className="w-6 h-6 flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" strokeWidth={1.7} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {onAddSlide && (
              <div className="pt-4 pb-2 px-1">
                <button
                  type="button"
                  onClick={onAddSlide}
                  className="w-full py-2.5 px-3 rounded-[2px] border border-dashed border-[var(--studio-border-strong)] text-[14px] font-medium tracking-[0.01em] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:border-[var(--studio-accent)] hover:bg-[var(--studio-surface-alt)] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.6} />
                  <span>새 장면 추가</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* View 1: Tiptap Visual Editor */}
        {editorMode === 'tiptap' && (
          <div className="flex flex-col min-h-0 flex-1">
            <RetroTiptapEditor
              activeSlide={activeSlide}
              onUpdateSlideContent={handleUpdateActiveSlideMarkdown}
              currentThemeId={currentThemeId}
              onFocusChange={onEditingFocusChange}
            />
          </div>
        )}

        {/* View 2: Stationary-Toolbar Markdown Raw Editor */}
        {editorMode === 'markdown' && (
          <div className="flex flex-col min-h-0 flex-1 bg-transparent overflow-hidden">
            {/* Stationary Clean Formatting Bar */}
            <div className="mb-1 px-2 py-1.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] flex flex-wrap items-center justify-between gap-1 text-xs select-none shrink-0">
              <div className="flex flex-wrap items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('**', '**', '강조')}
                  className="w-6 h-6 flex items-center justify-center rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors"
                  title="Bold (**)"
                >
                  <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('*', '*', '기울임')}
                  className="w-6 h-6 flex items-center justify-center rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors"
                  title="Italic (*)"
                >
                  <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('# ', '', '제목')}
                  className="w-6 h-6 flex items-center justify-center rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors"
                  title="H1 Title"
                >
                  <Heading1 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('## ', '', '부제목')}
                  className="w-6 h-6 flex items-center justify-center rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors"
                  title="H2 Subtitle"
                >
                  <Heading2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('- ', '', '리스트 항목')}
                  className="w-6 h-6 flex items-center justify-center rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors"
                  title="List (-)"
                >
                  <List className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    applyMarkdownFormat('\n---\n# 새로운 슬라이드\n## 부제목\n- 내용 1\n- 내용 2\n', '')
                  }
                  className="ml-1.5 px-2 py-1 rounded-[2px] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] text-[13px] font-medium font-sans flex items-center gap-1 cursor-pointer transition-colors"
                  title="새 슬라이드 분할 구분자 (---)"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>장면 분할</span>
                </button>
              </div>

              <span className="text-[13px] font-medium text-[var(--studio-ink-muted)] font-mono tabular-nums shrink-0">
                {markdown.length}자
              </span>
            </div>

            {/* Textarea */}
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
              className="flex-1 w-full bg-transparent text-[var(--studio-ink)] px-1.5 py-2.5 font-mono text-[15px] leading-[1.8] tracking-[0.005em] resize-none focus:outline-none custom-scrollbar select-text selection:bg-[var(--studio-accent)]/25 selection:text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)]"
              spellCheck={false}
            />
          </div>
        )}
      </div>
    </div>
  );
}
