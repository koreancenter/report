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
  Redo, 
  PenLine
} from 'lucide-react';
import { SlideData } from '../types';

interface RetroTiptapEditorProps {
  activeSlide?: SlideData;
  onUpdateSlideContent: (updatedSlideMarkdown: string) => void;
  currentThemeId: string;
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
  currentThemeId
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
        class: 'tiptap prose prose-invert focus:outline-none min-h-[220px] px-3.5 py-3 font-sans text-xs leading-relaxed select-text text-slate-200',
      },
    },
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
      <div className="p-4 text-center text-xs font-sans text-slate-500">
        에디터를 로딩 중입니다...
      </div>
    );
  }

  const isButtonActive = (name: string, opts?: any) => editor.isActive(name, opts);

  return (
    <div className="flex flex-col h-full bg-[#090B10] border border-[#1C2331] rounded-lg overflow-hidden font-sans">
      {/* Sleek Hairline Formatting Toolbar (Single Source of Formatting) */}
      <div className="h-8 px-2 bg-[#0E121A] border-b border-[#1C2331] flex items-center justify-between select-none shrink-0">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isButtonActive('bold')
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Bold (Ctrl+B)"
          >
            <Bold className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isButtonActive('italic')
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Italic (Ctrl+I)"
          >
            <Italic className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isButtonActive('strike')
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Strikethrough"
          >
            <Strikethrough className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCode().run()}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isButtonActive('code')
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Inline Code (`)"
          >
            <Code className="w-3 h-3" />
          </button>

          <div className="w-px h-3 bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`w-6 h-6 flex items-center justify-center rounded text-[11px] font-bold transition-colors cursor-pointer ${
              isButtonActive('heading', { level: 1 })
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Heading 1 (# Title)"
          >
            H1
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`w-6 h-6 flex items-center justify-center rounded text-[11px] font-bold transition-colors cursor-pointer ${
              isButtonActive('heading', { level: 2 })
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Heading 2 (## Subtitle)"
          >
            H2
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`w-6 h-6 flex items-center justify-center rounded text-[11px] font-bold transition-colors cursor-pointer ${
              isButtonActive('heading', { level: 3 })
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Heading 3 (### Section)"
          >
            H3
          </button>

          <div className="w-px h-3 bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isButtonActive('bulletList')
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Bullet List (-)"
          >
            <List className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isButtonActive('orderedList')
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Numbered List (1.)"
          >
            <ListOrdered className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors cursor-pointer ${
              isButtonActive('blockquote')
                ? 'bg-[#162133] text-[#8EC5FC] border border-[#8EC5FC]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
            }`}
            title="Quote Block (>)"
          >
            <Quote className="w-3 h-3" />
          </button>

          <div className="w-px h-3 bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-slate-100 hover:bg-white/5 disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer border border-transparent"
            title="Undo (Ctrl+Z)"
          >
            <Undo className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-slate-100 hover:bg-white/5 disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer border border-transparent"
            title="Redo (Ctrl+Y)"
          >
            <Redo className="w-3 h-3" />
          </button>
        </div>

        {/* Quiet Auto-Sync Label */}
        <div className="flex items-center gap-1.5 px-1.5 text-[10px] text-slate-400 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-[#8EC5FC]" />
          <span className="hidden sm:inline">동기화</span>
        </div>
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 overflow-y-auto bg-[#080A0F] p-3 custom-scrollbar text-slate-200">
        <EditorContent editor={editor} />
      </div>

      {/* Speaker Notes Drawer if any */}
      {metaRef.current.speakerNotes && (
        <div className="px-3 py-1.5 bg-[#0E121A] border-t border-[#1C2331] text-[10px] text-slate-400 font-mono flex items-center gap-2">
          <span className="font-semibold text-[#8EC5FC] shrink-0">발표자 메모:</span>
          <span className="truncate">{metaRef.current.speakerNotes}</span>
        </div>
      )}
    </div>
  );
};
