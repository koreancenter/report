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
        class: 'tiptap prose prose-invert focus:outline-none min-h-[220px] px-3.5 py-3 font-sans text-xs leading-relaxed select-text text-stone-200',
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
      <div className="p-4 text-center text-xs font-sans text-stone-500">
        에디터를 로딩 중입니다...
      </div>
    );
  }

  const isButtonActive = (name: string, opts?: any) => editor.isActive(name, opts);

  return (
    <div className="flex flex-col h-full bg-[#121316] border border-white/[0.07] rounded-lg overflow-hidden font-sans">
      {/* Editor Header / Status Bar */}
      <div className="h-8 px-3 bg-[#16171b] border-b border-white/[0.07] flex items-center justify-between text-[11px] text-stone-300 select-none">
        <div className="flex items-center gap-2">
          <PenLine className="w-3.5 h-3.5 text-stone-400" />
          <span className="font-medium text-stone-200">비주얼 서식 편집</span>
          <span className="text-[10px] px-1.5 py-0.2 bg-white/[0.06] border border-white/[0.08] rounded text-stone-300 font-mono">
            슬라이드 #{activeSlide?.id || 1}
          </span>
        </div>
        <div className="text-[10px] text-stone-400 font-sans flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400/90"></span>
          <span>동기화됨</span>
        </div>
      </div>

      {/* Clean Minimalist Toolbar */}
      <div className="p-1.5 bg-[#18191d] border-b border-white/[0.07] flex flex-wrap gap-1 items-center select-none">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`px-2 py-1 rounded text-[11px] font-bold border transition-all cursor-pointer ${
            isButtonActive('bold')
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Bold (Ctrl+B)"
        >
          <Bold className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`px-2 py-1 rounded text-[11px] italic border transition-all cursor-pointer ${
            isButtonActive('italic')
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Italic (Ctrl+I)"
        >
          <Italic className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`px-2 py-1 rounded text-[11px] border transition-all cursor-pointer ${
            isButtonActive('strike')
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Strikethrough"
        >
          <Strikethrough className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`px-2 py-1 rounded text-[11px] border transition-all cursor-pointer ${
            isButtonActive('code')
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Inline Code (`)"
        >
          <Code className="w-3 h-3" />
        </button>

        <div className="w-px h-4 bg-white/[0.08] mx-0.5"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`px-2 py-1 rounded text-[11px] font-bold border transition-all cursor-pointer ${
            isButtonActive('heading', { level: 1 })
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Heading 1 (# Title)"
        >
          H1
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`px-2 py-1 rounded text-[11px] font-bold border transition-all cursor-pointer ${
            isButtonActive('heading', { level: 2 })
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Heading 2 (## Subtitle)"
        >
          H2
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`px-2 py-1 rounded text-[11px] font-bold border transition-all cursor-pointer ${
            isButtonActive('heading', { level: 3 })
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Heading 3 (### Section)"
        >
          H3
        </button>

        <div className="w-px h-4 bg-white/[0.08] mx-0.5"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`px-2 py-1 rounded text-[11px] border transition-all cursor-pointer ${
            isButtonActive('bulletList')
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Bullet List (-)"
        >
          <List className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`px-2 py-1 rounded text-[11px] border transition-all cursor-pointer ${
            isButtonActive('orderedList')
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Numbered List (1.)"
        >
          <ListOrdered className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`px-2 py-1 rounded text-[11px] border transition-all cursor-pointer ${
            isButtonActive('blockquote')
              ? 'bg-[#c8a97e] text-[#121316] border-[#c8a97e] font-semibold shadow-sm'
              : 'bg-[#1c1d22] text-stone-300 border-white/[0.07] hover:bg-[#24262d] hover:text-white'
          }`}
          title="Quote Block (>)"
        >
          <Quote className="w-3 h-3" />
        </button>

        <div className="w-px h-4 bg-white/[0.08] mx-0.5"></div>

        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className="px-2 py-1 rounded text-[11px] bg-[#1c1d22] text-stone-400 border border-white/[0.07] hover:bg-[#24262d] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
          title="Undo (Ctrl+Z)"
        >
          <Undo className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className="px-2 py-1 rounded text-[11px] bg-[#1c1d22] text-stone-400 border border-white/[0.07] hover:bg-[#24262d] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
          title="Redo (Ctrl+Y)"
        >
          <Redo className="w-3 h-3" />
        </button>
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 overflow-y-auto bg-[#0c0d0f] p-2 custom-scrollbar">
        <EditorContent editor={editor} />
      </div>

      {/* Speaker Notes Drawer if any */}
      {metaRef.current.speakerNotes && (
        <div className="p-2 bg-[#16171b] border-t border-white/[0.07] text-[10px] text-[#c8a97e]/80 font-mono">
          <span className="font-semibold text-[#c8a97e]">[발표자 대본]: </span>
          <span>{metaRef.current.speakerNotes}</span>
        </div>
      )}
    </div>
  );
};
