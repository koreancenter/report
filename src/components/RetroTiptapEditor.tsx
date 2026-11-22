import React, { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { 
  Bold, 
  Italic, 
  Strikethrough, 
  Code, 
  Heading1, 
  Heading2, 
  Heading3, 
  List, 
  ListOrdered, 
  Quote, 
  Undo, 
  Redo
} from 'lucide-react';
import { SlideData } from '../types';

interface RetroTiptapEditorProps {
  activeSlide?: SlideData;
  onUpdateSlideContent: (updatedSlideMarkdown: string) => void;
  currentThemeId: string;
  onFocusChange?: (focused: boolean) => void;
}

// Convert a slide's raw markdown block into clean HTML for Tiptap
function markdownToHtml(block: string): { html: string; metaComment?: string; speakerNotes?: string } {
  const lines = block.split(/\r?\n/);
  let metaComment = '';
  let speakerNotes = '';
  const contentLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('<!--') && !trimmed.toLowerCase().includes('note:') && !trimmed.toLowerCase().includes('대본:')) {
      metaComment = trimmed;
      continue;
    }
    const noteMatch = trimmed.match(/^<!--\s*(?:notes?|대본|스크립트|메모)\s*:\s*([\s\S]+?)\s*-->/i) ||
                      trimmed.match(/^(?:notes?|대본|스크립트|메모)\s*:\s*([\s\S]+)$/i);
    if (noteMatch) {
      speakerNotes = noteMatch[1].trim();
      continue;
    }
    contentLines.push(line);
  }

  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  for (let i = 0; i < contentLines.length; i++) {
    const line = contentLines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
      continue;
    }

    if (trimmed.startsWith('# ')) {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
      htmlParts.push(`<h1>${formatInline(trimmed.replace(/^#\s+/, ''))}</h1>`);
    } else if (trimmed.startsWith('## ')) {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
      htmlParts.push(`<h2>${formatInline(trimmed.replace(/^##\s+/, ''))}</h2>`);
    } else if (trimmed.startsWith('### ')) {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
      htmlParts.push(`<h3>${formatInline(trimmed.replace(/^###\s+/, ''))}</h3>`);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!inUl) { htmlParts.push('<ul>'); inUl = true; }
      htmlParts.push(`<li>${formatInline(trimmed.replace(/^[-*]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(trimmed)) {
      if (!inOl) { htmlParts.push('<ol>'); inOl = true; }
      htmlParts.push(`<li>${formatInline(trimmed.replace(/^\d+\.\s+/, ''))}</li>`);
    } else if (trimmed.startsWith('> ')) {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
      htmlParts.push(`<blockquote><p>${formatInline(trimmed.replace(/^>\s+/, ''))}</p></blockquote>`);
    } else {
      if (inUl) { htmlParts.push('</ul>'); inUl = false; }
      if (inOl) { htmlParts.push('</ol>'); inOl = false; }
      htmlParts.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }

  if (inUl) htmlParts.push('</ul>');
  if (inOl) htmlParts.push('</ol>');

  return {
    html: htmlParts.join('\n') || '<p>새로운 슬라이드 내용을 입력하세요</p>',
    metaComment,
    speakerNotes
  };
}

function formatInline(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

// Convert Tiptap DOM / HTML back into clean Markdown lines
function htmlToMarkdown(html: string): string {
  if (typeof document === 'undefined') return '';
  const div = document.createElement('div');
  div.innerHTML = html;

  const lines: string[] = [];

  function processNode(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'h1') {
      lines.push(`# ${el.textContent?.trim()}`);
      return;
    }
    if (tag === 'h2') {
      lines.push(`## ${el.textContent?.trim()}`);
      return;
    }
    if (tag === 'h3') {
      lines.push(`### ${el.textContent?.trim()}`);
      return;
    }
    if (tag === 'ul') {
      Array.from(el.children).forEach(li => {
        lines.push(`- ${li.textContent?.trim()}`);
      });
      return;
    }
    if (tag === 'ol') {
      Array.from(el.children).forEach((li, idx) => {
        lines.push(`${idx + 1}. ${li.textContent?.trim()}`);
      });
      return;
    }
    if (tag === 'blockquote') {
      lines.push(`> ${el.textContent?.trim()}`);
      return;
    }
    if (tag === 'pre') {
      lines.push(`\`\`\`\n${el.textContent?.trim()}\n\`\`\``);
      return;
    }
    if (tag === 'p') {
      const text = el.textContent?.trim();
      if (text) lines.push(text);
      return;
    }

    // Default traverse
    Array.from(el.childNodes).forEach(child => processNode(child));
  }

  Array.from(div.children).forEach(child => processNode(child));
  return lines.join('\n\n');
}

export const RetroTiptapEditor: React.FC<RetroTiptapEditorProps> = ({
  activeSlide,
  onUpdateSlideContent,
  currentThemeId: _currentThemeId,
  onFocusChange
}) => {
  const metaRef = useRef<{ metaComment?: string; speakerNotes?: string }>({});
  const isInternalChangeRef = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
    ],
    content: '<p></p>',
    editorProps: {
      attributes: {
        class: 'tiptap focus:outline-none min-h-[260px] px-1.5 py-2.5 font-sans text-[14px] leading-[1.85] tracking-[0.01em] select-text text-[var(--studio-ink)] [&_h1]:font-serif [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:mb-2 [&_h2]:font-serif [&_h2]:text-base [&_h2]:font-medium [&_h2]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--studio-border-strong)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--studio-ink-secondary)] [&_code]:font-mono [&_code]:text-xs [&_code]:px-1 [&_code]:py-0.5 [&_code]:bg-[var(--studio-surface-alt)]',
      },
    },
    onFocus: () => onFocusChange?.(true),
    onBlur: () => onFocusChange?.(false),
    onUpdate: ({ editor }) => {
      isInternalChangeRef.current = true;
      const html = editor.getHTML();
      const mdContent = htmlToMarkdown(html);

      let finalBlock = '';
      if (metaRef.current.metaComment) {
        finalBlock += `${metaRef.current.metaComment}\n`;
      }
      finalBlock += mdContent;
      if (metaRef.current.speakerNotes) {
        finalBlock += `\n\n<!-- note: ${metaRef.current.speakerNotes} -->`;
      }

      onUpdateSlideContent(finalBlock);
      setTimeout(() => {
        isInternalChangeRef.current = false;
      }, 50);
    },
  });

  // Sync editor content when the active slide changes externally
  useEffect(() => {
    if (!editor || !activeSlide) return;
    if (isInternalChangeRef.current) return;

    const { html, metaComment, speakerNotes } = markdownToHtml(activeSlide.rawText);
    metaRef.current = { metaComment, speakerNotes };

    if (editor.getHTML() !== html) {
      editor.commands.setContent(html);
    }
  }, [activeSlide?.id, activeSlide?.rawText, editor]);

  if (!editor) {
    return (
      <div className="p-4 text-center text-xs font-sans text-[var(--studio-ink-muted)]">
        에디터를 로딩 중입니다...
      </div>
    );
  }

  const isButtonActive = (name: string, opts?: any) => editor.isActive(name, opts);

  return (
    <div className="relative flex flex-col h-full bg-transparent overflow-hidden font-sans">
      {/* Stationary Minimal Formatting Toolbar */}
      <div className="mb-1 px-2 py-1.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] flex items-center justify-between select-none shrink-0">
        <div className="flex items-center gap-0.5 overflow-x-auto luxury-stealth-scroll">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('bold')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Bold (Ctrl+B)"
          >
            <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('italic')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Italic (Ctrl+I)"
          >
            <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('strike')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Strikethrough"
          >
            <Strikethrough className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCode().run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('code')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Inline Code (`)"
          >
            <Code className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer ml-1.5 shrink-0 ${
              isButtonActive('heading', { level: 1 })
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Heading 1 (# Title)"
          >
            <Heading1 className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('heading', { level: 2 })
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Heading 2 (## Subtitle)"
          >
            <Heading2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('heading', { level: 3 })
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Heading 3 (### Section)"
          >
            <Heading3 className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer ml-1.5 shrink-0 ${
              isButtonActive('bulletList')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Bullet List (-)"
          >
            <List className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('orderedList')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Numbered List (1.)"
          >
            <ListOrdered className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`w-6 h-6 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('blockquote')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="Quote Block (>)"
          >
            <Quote className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="w-6 h-6 flex items-center justify-center rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer ml-1.5 shrink-0"
            title="Undo (Ctrl+Z)"
          >
            <Undo className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="w-6 h-6 flex items-center justify-center rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer shrink-0"
            title="Redo (Ctrl+Y)"
          >
            <Redo className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Manuscript Content Area */}
      <div className="flex-1 overflow-y-auto px-1 py-2 custom-scrollbar text-[var(--studio-ink)]">
        <EditorContent editor={editor} />
      </div>

      {/* Quiet Speaker Notes Whisper */}
      {metaRef.current.speakerNotes && (
        <div className="mt-2 px-3 py-2 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-xs text-[var(--studio-ink-secondary)] font-sans flex items-center gap-2.5">
          <span className="font-medium text-[var(--studio-accent)] shrink-0">발표자 메모</span>
          <span className="truncate leading-relaxed">{metaRef.current.speakerNotes}</span>
        </div>
      )}
    </div>
  );
};
