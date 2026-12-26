import React, { useEffect, useRef } from 'react';
import {
  useEditor,
  EditorContent,
  Node as TiptapNode,
  mergeAttributes,
  ReactNodeViewRenderer,
  NodeViewWrapper,
  NodeViewProps,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { DOMSerializer } from '@tiptap/pm/model';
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
  Image as ImageIcon,
  X,
  SeparatorHorizontal,
  Minus,
  Plus,
} from 'lucide-react';
import { CuratedFontSetId, SlideData } from '../types';
import { resizeImageFile } from '../utils/imageUtils';
import { CURATED_FONT_SETS, getCuratedFontSet } from '../utils/typography';

interface RetroTiptapEditorProps {
  activeSlide?: SlideData;
  onUpdateSlideContent: (updatedSlideMarkdown: string) => void;
  currentThemeId: string;
  currentFontSetId?: CuratedFontSetId;
  onChangeFontSet?: (fontSetId: CuratedFontSetId) => void;
  slideFontScale?: number;
  onChangeSlideFontScale?: (scale: number) => void;
  onSplitSlide?: (beforeSlideMarkdown: string, afterSlideMarkdown: string) => void;
  onFocusChange?: (focused: boolean) => void;
  onCursorFocus?: () => void;
  onRegisterInsertToken?: (fn: ((token: string) => boolean) | null) => void;
}

const SlideImageNodeView: React.FC<NodeViewProps> = ({ node, selected, deleteNode }) => {
  const src = String(node.attrs.src || '');
  const alt = String(node.attrs.alt || '');

  return (
    <NodeViewWrapper
      as="div"
      className={`my-2 rounded-[2px] border bg-[var(--studio-surface-alt)] p-2 flex items-center gap-3 select-none transition-colors ${
        selected
          ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]/40'
          : 'border-[var(--studio-border-strong)]'
      }`}
      data-drag-handle=""
    >
      <div className="w-16 h-11 rounded-[2px] overflow-hidden bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] shrink-0 flex items-center justify-center">
        {src ? (
          <img
            src={src}
            alt={alt || 'Slide image'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <ImageIcon className="w-4 h-4 text-[var(--studio-ink-muted)]" strokeWidth={1.5} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[14px] font-medium text-[var(--studio-ink)] truncate">
          {alt || '첨부 이미지'}
        </div>
        <div className="text-[13px] font-mono font-medium text-[var(--studio-ink-muted)] truncate">
          {src.startsWith('data:') ? '로컬 첨부 이미지 (임베디드)' : src}
        </div>
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          deleteNode();
        }}
        className="w-6 h-6 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
        title="이미지 제거"
        aria-label="이미지 제거"
      >
        <X className="w-3.5 h-3.5" strokeWidth={1.7} />
      </button>
    </NodeViewWrapper>
  );
};

const SlideImageExtension = TiptapNode.create({
  name: 'slideImage',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-src') || element.getAttribute('src') || '',
      },
      alt: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-alt') || element.getAttribute('alt') || '',
      },
    };
  },

  parseHTML() {
    return [
      { tag: 'div[data-slide-image="true"]' },
      { tag: 'img[src]' },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes({
        'data-slide-image': 'true',
        'data-src': HTMLAttributes.src || '',
        'data-alt': HTMLAttributes.alt || '',
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SlideImageNodeView);
  },
});

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatInline(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      return `<a href="${escapeHtmlAttr(url)}">${label}</a>`;
    })
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
}

// Convert a slide's raw markdown block into clean HTML for Tiptap
function markdownToHtml(block: string): { html: string; metaComment?: string; speakerNotes?: string } {
  const normalizedBlock = block.replace(/!\[([^\]]*)\]\s*\r?\n\s*\(([^)\r\n]+)\)/g, '![$1]($2)');
  const lines = normalizedBlock.split(/\r?\n/);
  let metaComment = '';
  let speakerNotes = '';
  const contentLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('<!--') &&
      !trimmed.toLowerCase().includes('note:') &&
      !trimmed.toLowerCase().includes('대본:')
    ) {
      metaComment = metaComment ? `${metaComment}\n${trimmed}` : trimmed;
      continue;
    }
    const noteMatch =
      trimmed.match(/^<!--\s*(?:notes?|대본|스크립트|메모)\s*:\s*([\s\S]+?)\s*-->/i) ||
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

  const closeLists = () => {
    if (inUl) {
      htmlParts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      htmlParts.push('</ol>');
      inOl = false;
    }
  };

  for (let i = 0; i < contentLines.length; i++) {
    const line = contentLines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      closeLists();
      continue;
    }

    const standaloneImg = trimmed.match(/^!\[(.*?)\]\s*\((.*?)\)$/);
    if (standaloneImg) {
      closeLists();
      const alt = escapeHtmlAttr(standaloneImg[1]?.trim() || '');
      const src = escapeHtmlAttr(standaloneImg[2]?.trim() || '');
      htmlParts.push(`<div data-slide-image="true" data-src="${src}" data-alt="${alt}"></div>`);
      continue;
    }

    if (trimmed.startsWith('# ')) {
      closeLists();
      htmlParts.push(`<h1>${formatInline(trimmed.replace(/^#\s+/, ''))}</h1>`);
    } else if (trimmed.startsWith('## ')) {
      closeLists();
      htmlParts.push(`<h2>${formatInline(trimmed.replace(/^##\s+/, ''))}</h2>`);
    } else if (trimmed.startsWith('### ') || trimmed.startsWith('#### ')) {
      closeLists();
      htmlParts.push(`<h3>${formatInline(trimmed.replace(/^#{3,4}\s+/, ''))}</h3>`);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (inOl) {
        htmlParts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push('<ul>');
        inUl = true;
      }
      htmlParts.push(`<li>${formatInline(trimmed.replace(/^[-*]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(trimmed)) {
      if (inUl) {
        htmlParts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push('<ol>');
        inOl = true;
      }
      htmlParts.push(`<li>${formatInline(trimmed.replace(/^\d+\.\s+/, ''))}</li>`);
    } else if (trimmed.startsWith('> ')) {
      closeLists();
      htmlParts.push(`<blockquote><p>${formatInline(trimmed.replace(/^>\s+/, ''))}</p></blockquote>`);
    } else {
      closeLists();
      // Check for inline image inside a mixed line
      const inlineImgRegex = /!\[(.*?)\]\s*\((.*?)\)/g;
      if (inlineImgRegex.test(trimmed)) {
        inlineImgRegex.lastIndex = 0;
        let lastIdx = 0;
        let match: RegExpExecArray | null;
        while ((match = inlineImgRegex.exec(trimmed)) !== null) {
          const beforeText = trimmed.slice(lastIdx, match.index).trim();
          if (beforeText) {
            htmlParts.push(`<p>${formatInline(beforeText)}</p>`);
          }
          const alt = escapeHtmlAttr(match[1]?.trim() || '');
          const src = escapeHtmlAttr(match[2]?.trim() || '');
          htmlParts.push(`<div data-slide-image="true" data-src="${src}" data-alt="${alt}"></div>`);
          lastIdx = inlineImgRegex.lastIndex;
        }
        const afterText = trimmed.slice(lastIdx).trim();
        if (afterText) {
          htmlParts.push(`<p>${formatInline(afterText)}</p>`);
        }
      } else {
        htmlParts.push(`<p>${formatInline(trimmed)}</p>`);
      }
    }
  }

  closeLists();

  return {
    html: htmlParts.join('\n') || '<p>새로운 슬라이드 내용을 입력하세요</p>',
    metaComment,
    speakerNotes,
  };
}

function serializeInlineNode(node: globalThis.Node): string {
  if (node.nodeType === globalThis.Node.TEXT_NODE) {
    return node.textContent || '';
  }
  if (node.nodeType !== globalThis.Node.ELEMENT_NODE) return '';

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') return '\n';
  if (tag === 'div' && el.getAttribute('data-slide-image') === 'true') {
    const src = el.getAttribute('data-src') || '';
    const alt = el.getAttribute('data-alt') || '';
    return src ? `![${alt}](${src})` : '';
  }
  if (tag === 'img') {
    const src = el.getAttribute('src') || '';
    const alt = el.getAttribute('alt') || '';
    return src ? `![${alt}](${src})` : '';
  }

  const inner = Array.from(el.childNodes).map(serializeInlineNode).join('');

  if (tag === 'strong' || tag === 'b') {
    return inner.trim() ? `**${inner}**` : inner;
  }
  if (tag === 'em' || tag === 'i') {
    return inner.trim() ? `*${inner}*` : inner;
  }
  if (tag === 's' || tag === 'del' || tag === 'strike') {
    return inner.trim() ? `~~${inner}~~` : inner;
  }
  if (tag === 'code') {
    return inner ? `\`${inner}\`` : '';
  }
  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    return href ? `[${inner}](${href})` : inner;
  }

  return inner;
}

// Convert Tiptap DOM / HTML back into clean Markdown lines preserving inline marks and images
function htmlToMarkdown(html: string): string {
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const div = doc.body;

  const lines: string[] = [];

  function processBlock(node: globalThis.Node) {
    if (node.nodeType === globalThis.Node.TEXT_NODE) {
      const t = node.textContent?.trim();
      if (t) lines.push(t);
      return;
    }
    if (node.nodeType !== globalThis.Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'div' && el.getAttribute('data-slide-image') === 'true') {
      const src = (el.getAttribute('data-src') || '').trim();
      const alt = (el.getAttribute('data-alt') || '').trim();
      if (src) lines.push(`![${alt}](${src})`);
      return;
    }
    if (tag === 'img') {
      const src = (el.getAttribute('src') || '').trim();
      const alt = (el.getAttribute('alt') || '').trim();
      if (src) lines.push(`![${alt}](${src})`);
      return;
    }
    if (tag === 'h1') {
      const t = serializeInlineNode(el).trim();
      if (t) lines.push(`# ${t}`);
      return;
    }
    if (tag === 'h2') {
      const t = serializeInlineNode(el).trim();
      if (t) lines.push(`## ${t}`);
      return;
    }
    if (tag === 'h3') {
      const t = serializeInlineNode(el).trim();
      if (t) lines.push(`### ${t}`);
      return;
    }
    if (tag === 'ul') {
      const listLines: string[] = [];
      Array.from(el.children).forEach((li) => {
        const t = serializeInlineNode(li).trim();
        if (t) listLines.push(`- ${t}`);
      });
      if (listLines.length > 0) lines.push(listLines.join('\n'));
      return;
    }
    if (tag === 'ol') {
      const listLines: string[] = [];
      Array.from(el.children).forEach((li, idx) => {
        const t = serializeInlineNode(li).trim();
        if (t) listLines.push(`${idx + 1}. ${t}`);
      });
      if (listLines.length > 0) lines.push(listLines.join('\n'));
      return;
    }
    if (tag === 'blockquote') {
      const t = serializeInlineNode(el).trim();
      if (t) lines.push(`> ${t.replace(/\n+/g, ' ')}`);
      return;
    }
    if (tag === 'pre') {
      const t = el.textContent?.trim();
      if (t) lines.push(`\`\`\`\n${t}\n\`\`\``);
      return;
    }
    if (tag === 'p') {
      const text = serializeInlineNode(el).trim();
      if (text) lines.push(text);
      return;
    }

    Array.from(el.childNodes).forEach((child) => processBlock(child));
  }

  Array.from(div.childNodes).forEach((child) => processBlock(child));
  return lines.join('\n\n');
}

export const RetroTiptapEditor: React.FC<RetroTiptapEditorProps> = ({
  activeSlide,
  onUpdateSlideContent,
  currentThemeId: _currentThemeId,
  currentFontSetId,
  onChangeFontSet,
  slideFontScale = 1,
  onChangeSlideFontScale,
  onSplitSlide,
  onFocusChange,
  onCursorFocus,
  onRegisterInsertToken,
}) => {
  const metaRef = useRef<{ metaComment?: string; speakerNotes?: string }>({});
  const isInternalChangeRef = useRef(false);
  const prevSlideIdRef = useRef<number | undefined>(activeSlide?.id);
  const [sizeDraft, setSizeDraft] = React.useState<string>(() =>
    String(Math.round((slideFontScale || 1) * 100))
  );

  useEffect(() => {
    setSizeDraft(String(Math.round((slideFontScale || 1) * 100)));
  }, [slideFontScale]);

  const activeFontSet = getCuratedFontSet(currentFontSetId);
  const fontScalePercent = Math.round((slideFontScale || 1) * 100);
  const editorPreviewPx = Math.round(
    15 * Math.min(1.25, Math.max(0.85, slideFontScale || 1))
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      SlideImageExtension,
    ],
    content: '<p></p>',
    editorProps: {
      attributes: {
        class:
          'tiptap focus:outline-none min-h-[260px] px-1.5 py-2.5 font-sans text-[15px] leading-[1.8] tracking-[0.005em] select-text text-[var(--studio-ink)] [&_h1]:font-sans [&_h1]:text-xl [&_h1]:font-bold [&_h1]:tracking-[-0.025em] [&_h1]:mb-2 [&_h2]:font-sans [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-[-0.015em] [&_h2]:mb-1.5 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:text-[var(--studio-accent)] [&_h3]:mt-2 [&_h3]:mb-1 [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_blockquote]:border-l [&_blockquote]:border-[var(--studio-border-strong)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--studio-ink-secondary)] [&_code]:font-mono [&_code]:text-[13px] [&_code]:px-1 [&_code]:py-0.5 [&_code]:bg-[var(--studio-surface-alt)]',
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            const file = items[i].getAsFile();
            if (file) {
              event.preventDefault();
              resizeImageFile(file, 1200)
                .then((dataUrl) => {
                  const nodeType = view.state.schema.nodes.slideImage;
                  if (!nodeType) return;
                  const tr = view.state.tr.replaceSelectionWith(
                    nodeType.create({ src: dataUrl, alt: '첨부 이미지' })
                  );
                  view.dispatch(tr);
                })
                .catch((err) => console.error('Editor image paste failed:', err));
              return true;
            }
          }
        }
        return false;
      },
    },
    onFocus: () => {
      onFocusChange?.(true);
      onCursorFocus?.();
    },
    onSelectionUpdate: () => {
      onCursorFocus?.();
    },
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
      }, 60);
    },
  });

  // Sync editor content when the active slide changes externally or slide selection switches
  useEffect(() => {
    if (!editor || !activeSlide) return;
    const isSlideSwitch = prevSlideIdRef.current !== activeSlide.id;
    prevSlideIdRef.current = activeSlide.id;

    if (isSlideSwitch) {
      isInternalChangeRef.current = false;
    } else if (isInternalChangeRef.current) {
      return;
    }

    const { html, metaComment, speakerNotes } = markdownToHtml(activeSlide.rawText);
    metaRef.current = { metaComment, speakerNotes };

    if (isSlideSwitch || editor.getHTML() !== html) {
      editor.commands.setContent(html);
    }
  }, [activeSlide?.id, activeSlide?.rawText, editor]);

  useEffect(() => {
    if (!onRegisterInsertToken) return;
    if (!editor) {
      onRegisterInsertToken(null);
      return;
    }
    const insertFn = (token: string) => {
      if (!editor || editor.isDestroyed) return false;
      return editor.chain().focus().insertContent(token).run();
    };
    onRegisterInsertToken(insertFn);
    return () => onRegisterInsertToken(null);
  }, [editor, onRegisterInsertToken]);

  if (!editor) {
    return (
      <div className="p-4 text-center text-[13px] font-medium font-sans text-[var(--studio-ink-muted)]">
        에디터를 로딩 중입니다...
      </div>
    );
  }

  const isButtonActive = (name: string, opts?: Record<string, unknown>) => editor.isActive(name, opts);

  const commitFontSizePercent = (rawValue: string | number) => {
    if (!onChangeSlideFontScale) return;
    const numeric = typeof rawValue === 'number' ? rawValue : parseFloat(rawValue);
    if (!Number.isFinite(numeric)) {
      setSizeDraft(String(fontScalePercent));
      return;
    }
    const clampedPct = Math.round(Math.min(150, Math.max(75, numeric)));
    setSizeDraft(String(clampedPct));
    onChangeSlideFontScale(clampedPct / 100);
  };

  const handleSplitAtCursor = () => {
    if (!onSplitSlide || !editor) return;
    const { doc, selection, schema } = editor.state;
    const serializer = DOMSerializer.fromSchema(schema);

    const serializeRangeToMd = (from: number, to: number): string => {
      if (to <= from) return '';
      const sliceDoc = doc.cut(from, to);
      const wrap = document.createElement('div');
      wrap.appendChild(serializer.serializeFragment(sliceDoc.content));
      return htmlToMarkdown(wrap.innerHTML).trim();
    };

    let splitPos = selection.from;
    let beforeMd = '';
    let afterMd = '';
    try {
      beforeMd = serializeRangeToMd(0, splitPos);
      afterMd = serializeRangeToMd(splitPos, doc.content.size);
    } catch {
      const $from = selection.$from;
      const safeBoundary = $from.depth >= 1 ? $from.end(1) : doc.content.size;
      beforeMd = serializeRangeToMd(0, safeBoundary);
      afterMd = serializeRangeToMd(safeBoundary, doc.content.size);
    }

    const parts: string[] = [];
    if (metaRef.current.metaComment) {
      parts.push(metaRef.current.metaComment);
    }
    parts.push(beforeMd || '# 새로운 슬라이드');
    if (metaRef.current.speakerNotes) {
      parts.push(`\n<!-- note: ${metaRef.current.speakerNotes} -->`);
    }

    const finalBefore = parts.join('\n').trim();
    const finalAfter =
      afterMd || '# 새로운 슬라이드\n\n## 부제목\n\n- 핵심 내용을 입력하세요';

    onSplitSlide(finalBefore, finalAfter);
  };

  return (
    <div className="relative flex flex-col h-full bg-transparent overflow-hidden font-sans">
      {/* Stationary Minimal Formatting + Typography Toolbar */}
      <div className="mb-1.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] select-none shrink-0 divide-y divide-[var(--studio-border)]">
        {/* Row 1: Formatting & Slide Split */}
        <div className="px-2 py-1.5 flex flex-wrap items-center gap-0.5 w-full">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('bold')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="굵게 (Ctrl+B)"
          >
            <Bold className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('italic')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="기울임 (Ctrl+I)"
          >
            <Italic className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('strike')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="취소선"
          >
            <Strikethrough className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCode().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('code')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="인라인 코드 (`)"
          >
            <Code className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <span className="w-px h-4 bg-[var(--studio-border-strong)] mx-1 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('heading', { level: 1 })
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="제목 1 (# 제목)"
          >
            <Heading1 className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('heading', { level: 2 })
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="부제목 (## 부제)"
          >
            <Heading2 className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('heading', { level: 3 })
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="소제목 (### 섹션)"
          >
            <Heading3 className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <span className="w-px h-4 bg-[var(--studio-border-strong)] mx-1 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('bulletList')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="글머리 목록 (-)"
          >
            <List className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('orderedList')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="번호 목록 (1.)"
          >
            <ListOrdered className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('blockquote')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="인용구 (>)"
          >
            <Quote className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <span className="w-px h-4 bg-[var(--studio-border-strong)] mx-1 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="w-7 h-7 flex items-center justify-center rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer shrink-0"
            title="실행 취소 (Ctrl+Z)"
          >
            <Undo className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="w-7 h-7 flex items-center justify-center rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer shrink-0"
            title="다시 실행 (Ctrl+Y)"
          >
            <Redo className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          {onSplitSlide && (
            <>
              <span className="w-px h-4 bg-[var(--studio-border-strong)] mx-1 shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={handleSplitAtCursor}
                className="h-7 px-2 ml-auto rounded-[2px] border border-[var(--studio-border)] hover:border-[var(--studio-accent)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[11.5px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="현재 커서 위치에서 슬라이드를 두 장으로 분할합니다"
              >
                <SeparatorHorizontal className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.7} />
                <span>원고 분할</span>
              </button>
            </>
          )}
        </div>

        {/* Row 2: Direct Font Family & Font Size Controls */}
        {(onChangeFontSet || onChangeSlideFontScale) && (
          <div className="px-2 py-1.5 flex items-center gap-2 w-full">
            {onChangeFontSet && (
              <label className="flex items-center gap-1.5 flex-1 min-w-0">
                <span className="text-[11px] font-medium text-[var(--studio-ink-muted)] shrink-0">
                  폰트
                </span>
                <select
                  aria-label="폰트 종류 직접 선택"
                  value={activeFontSet.id}
                  onChange={(e) => onChangeFontSet(e.target.value as CuratedFontSetId)}
                  className="flex-1 min-w-0 h-7 px-1.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-[var(--studio-border-strong)] focus:outline-none focus:border-[var(--studio-accent)] text-[12px] font-medium text-[var(--studio-ink)] cursor-pointer truncate"
                >
                  {Object.values(CURATED_FONT_SETS).map((font) => (
                    <option key={font.id} value={font.id}>
                      {font.shortName}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {onChangeSlideFontScale && (
              <div className="flex items-center gap-1 shrink-0" role="group" aria-label="폰트 크기 직접 조절">
                <span className="text-[11px] font-medium text-[var(--studio-ink-muted)] mr-0.5 shrink-0">
                  크기
                </span>
                <button
                  type="button"
                  onClick={() => commitFontSizePercent(fontScalePercent - 5)}
                  disabled={fontScalePercent <= 75}
                  aria-label="글자 크기 축소"
                  title="글자 크기 -5%"
                  className="w-6 h-7 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors"
                >
                  <Minus className="w-3 h-3" strokeWidth={1.7} />
                </button>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min={75}
                    max={150}
                    step={5}
                    aria-label="폰트 크기 퍼센트 직접 입력"
                    value={sizeDraft}
                    onChange={(e) => setSizeDraft(e.target.value)}
                    onBlur={() => commitFontSizePercent(sizeDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-12 h-7 pl-1.5 pr-3.5 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] focus:outline-none focus:border-[var(--studio-accent)] text-[12px] font-mono tabular-nums text-right text-[var(--studio-ink)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="pointer-events-none absolute right-1 text-[10px] font-mono text-[var(--studio-ink-muted)]">
                    %
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => commitFontSizePercent(fontScalePercent + 5)}
                  disabled={fontScalePercent >= 150}
                  aria-label="글자 크기 확대"
                  title="글자 크기 +5%"
                  className="w-6 h-7 rounded-[2px] border border-[var(--studio-border)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] cursor-pointer transition-colors"
                >
                  <Plus className="w-3 h-3" strokeWidth={1.7} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manuscript Content Area */}
      <div
        className="flex-1 overflow-y-auto px-1 py-2 custom-scrollbar text-[var(--studio-ink)]"
        style={{
          fontFamily: activeFontSet.bodyFont,
          fontSize: `${editorPreviewPx}px`,
        }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Quiet Speaker Notes Whisper */}
      {metaRef.current.speakerNotes && (
        <div className="mt-2 px-3 py-2 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] text-[13px] text-[var(--studio-ink-secondary)] font-sans flex items-center gap-2.5">
          <span className="font-semibold text-[var(--studio-accent)] shrink-0">발표자 메모</span>
          <span className="truncate font-medium leading-relaxed">{metaRef.current.speakerNotes}</span>
        </div>
      )}
    </div>
  );
};
