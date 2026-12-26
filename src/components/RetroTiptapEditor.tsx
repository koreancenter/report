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
  Table2,
  BarChart3,
  FileCode2,
} from 'lucide-react';
import { CuratedFontSetId } from '../types';
import { resizeImageFile } from '../utils/imageUtils';
import { getCuratedFontSet } from '../utils/typography';

export interface ScrollToSlideToken {
  idx: number;
  ts: number;
}

export interface RetroTiptapEditorProps {
  markdown: string;
  onUpdateMarkdown: (updatedMarkdown: string) => void;
  currentSlideIdx: number;
  onActiveSlideChange?: (idx: number) => void;
  scrollToSlideToken?: ScrollToSlideToken | null;
  currentThemeId?: string;
  currentFontSetId?: CuratedFontSetId;
  slideFontScale?: number;
  onFocusChange?: (focused: boolean) => void;
  onCursorFocus?: () => void;
  onRegisterInsertToken?: (fn: ((token: string) => boolean) | null) => void;
}

interface SectionMeta {
  metaComments: string[];
  speakerNotes: string[];
}

function generateMetaId(): string {
  return `sm-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------- Custom Node 1: Slide Image Card ----------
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
        <div className="text-[13px] font-medium text-[var(--studio-ink)] truncate">
          {alt || '첨부 이미지'}
        </div>
        <div className="text-[11px] font-mono text-[var(--studio-ink-muted)] truncate">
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

// ---------- Custom Node 2: Preserved Raw Markdown Block (Table / Chart / Code) ----------
function summarizeRawBlock(kind: string, raw: string): { title: string; detail: string } {
  if (kind === 'table') {
    const lines = raw.split(/\r?\n/).filter((l) => l.trim().startsWith('|'));
    const dataRows = Math.max(0, lines.length - 2);
    const cols = lines[0]
      ? lines[0].split('|').filter((c) => c.trim().length > 0).length
      : 0;
    return {
      title: '데이터 표',
      detail: `${cols}열 · ${dataRows}행`,
    };
  }
  if (kind === 'chart') {
    const typeMatch = raw.match(/^\s*type\s*:\s*(\S+)/im);
    const chartType = typeMatch ? typeMatch[1] : 'bar';
    return {
      title: '데이터 차트',
      detail: chartType,
    };
  }
  const firstLine = raw.split(/\r?\n/)[0]?.replace(/^```/, '').trim();
  return {
    title: '코드 블록',
    detail: firstLine || 'code',
  };
}

const RawMarkdownBlockNodeView: React.FC<NodeViewProps> = ({ node, selected, deleteNode }) => {
  const kind = String(node.attrs.kind || 'code');
  const raw = String(node.attrs.raw || '');
  const summary = summarizeRawBlock(kind, raw);

  return (
    <NodeViewWrapper
      as="div"
      className={`my-2 rounded-[2px] border bg-[var(--studio-surface-alt)] px-3 py-2 flex items-center gap-2.5 select-none transition-colors ${
        selected
          ? 'border-[var(--studio-accent)] ring-1 ring-[var(--studio-accent)]/35'
          : 'border-[var(--studio-border-strong)]'
      }`}
    >
      {kind === 'table' ? (
        <Table2 className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
      ) : kind === 'chart' ? (
        <BarChart3 className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
      ) : (
        <FileCode2 className="w-4 h-4 text-[var(--studio-ink-muted)] shrink-0" strokeWidth={1.6} />
      )}
      <div className="flex-1 min-w-0 flex items-center gap-2 text-[12px]">
        <span className="font-medium text-[var(--studio-ink)] whitespace-nowrap">
          {summary.title}
        </span>
        <span className="opacity-35" aria-hidden="true">·</span>
        <span className="font-mono text-[11px] text-[var(--studio-ink-muted)] truncate">
          {summary.detail}
        </span>
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          deleteNode();
        }}
        className="w-6 h-6 rounded-[2px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer shrink-0"
        title="블록 삭제"
        aria-label="블록 삭제"
      >
        <X className="w-3.5 h-3.5" strokeWidth={1.7} />
      </button>
    </NodeViewWrapper>
  );
};

const RawMarkdownBlockExtension = TiptapNode.create({
  name: 'rawBlock',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      kind: {
        default: 'code',
        parseHTML: (el) => el.getAttribute('data-kind') || 'code',
      },
      raw: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-raw') || '',
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-raw-block="true"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes({
        'data-raw-block': 'true',
        'data-kind': HTMLAttributes.kind || 'code',
        'data-raw': HTMLAttributes.raw || '',
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(RawMarkdownBlockNodeView);
  },
});

// ---------- Custom Node 3: Visual Slide Break Divider (---) ----------
const SlideBreakNodeView: React.FC<NodeViewProps> = ({ editor, getPos, selected, deleteNode }) => {
  let nextSlideNumber = 2;
  try {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (typeof pos === 'number' && editor && !editor.isDestroyed) {
      let count = 0;
      editor.state.doc.nodesBetween(0, pos, (n) => {
        if (n.type.name === 'slideBreak') count += 1;
      });
      nextSlideNumber = count + 2;
    }
  } catch {
    nextSlideNumber = 2;
  }

  return (
    <NodeViewWrapper
      as="div"
      data-slide-break-view="true"
      className={`group my-4 py-1 flex items-center gap-2.5 select-none ${
        selected ? 'opacity-100' : 'opacity-85 hover:opacity-100'
      }`}
      contentEditable={false}
    >
      <div
        className={`flex-1 h-px transition-colors ${
          selected ? 'bg-[var(--studio-accent)]' : 'bg-[var(--studio-border-strong)] group-hover:bg-[var(--studio-accent)]/60'
        }`}
      />
      <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums tracking-[0.04em] text-[var(--studio-ink-muted)] shrink-0">
        <span className={selected ? 'text-[var(--studio-accent)] font-semibold' : ''}>
          슬라이드 {String(nextSlideNumber).padStart(2, '0')}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            deleteNode();
          }}
          title="분할선 삭제 (앞뒤 슬라이드 병합)"
          aria-label="슬라이드 분할선 삭제"
          className="w-4 h-4 rounded-[2px] flex items-center justify-center opacity-0 group-hover:opacity-100 hover:text-[var(--studio-accent)] hover:bg-[var(--studio-surface-hover)] transition-all cursor-pointer"
        >
          <X className="w-3 h-3" strokeWidth={1.8} />
        </button>
      </div>
      <div
        className={`flex-1 h-px transition-colors ${
          selected ? 'bg-[var(--studio-accent)]' : 'bg-[var(--studio-border-strong)] group-hover:bg-[var(--studio-accent)]/60'
        }`}
      />
    </NodeViewWrapper>
  );
};

const SlideBreakExtension = TiptapNode.create({
  name: 'slideBreak',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      metaId: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-meta-id') || '',
      },
    };
  },

  parseHTML() {
    return [
      { tag: 'div[data-slide-break="true"]' },
      { tag: 'hr' },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes({
        'data-slide-break': 'true',
        'data-meta-id': HTMLAttributes.metaId || '',
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SlideBreakNodeView);
  },
});

// ---------- Markdown <-> HTML Conversion Helpers ----------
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

/**
 * Splits a full markdown document by `---` lines while ignoring separators inside fenced code blocks.
 */
function splitFullMarkdownIntoBlocks(markdown: string): string[] {
  const lines = (markdown || '').split(/\r?\n/);
  const blocks: string[] = [];
  let current: string[] = [];
  let inCodeFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      current.push(line);
      continue;
    }
    if (!inCodeFence && /^\\?---\s*$/.test(trimmed)) {
      blocks.push(current.join('\n'));
      current = [];
      continue;
    }
    current.push(line);
  }
  blocks.push(current.join('\n'));

  // Drop empty leading/trailing placeholder blocks only when multiple non-empty slides exist
  const cleaned = blocks.filter((b) => b.trim().length > 0);
  return cleaned.length > 0 ? cleaned : [''];
}

function singleSlideMarkdownToHtml(block: string): {
  html: string;
  metaComments: string[];
  speakerNotes: string[];
} {
  const normalizedBlock = block.replace(/!\[([^\]]*)\]\s*\r?\n\s*\(([^)\r\n]+)\)/g, '![$1]($2)');
  const lines = normalizedBlock.split(/\r?\n/);
  const metaComments: string[] = [];
  const speakerNotes: string[] = [];
  const contentLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    const noteMatch =
      trimmed.match(/^<!--\s*(?:notes?|대본|스크립트|메모)\s*:\s*([\s\S]+?)\s*-->/i) ||
      trimmed.match(/^(?:notes?|대본|스크립트|메모)\s*:\s*([\s\S]+)$/i);
    if (noteMatch) {
      speakerNotes.push(noteMatch[1].trim());
      continue;
    }
    if (trimmed.startsWith('<!--') && trimmed.endsWith('-->')) {
      metaComments.push(trimmed);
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

    // Fenced code or chart block (preserved losslessly)
    if (trimmed.startsWith('```')) {
      closeLists();
      const fenceLines: string[] = [line];
      let j = i + 1;
      while (j < contentLines.length) {
        fenceLines.push(contentLines[j]);
        if (contentLines[j].trim().startsWith('```')) {
          break;
        }
        j++;
      }
      i = j;
      const rawFence = fenceLines.join('\n');
      const kind = /^```(?:chart|pie|bar|line|area|donut|radar)/i.test(trimmed) ? 'chart' : 'code';
      htmlParts.push(
        `<div data-raw-block="true" data-kind="${kind}" data-raw="${escapeHtmlAttr(rawFence)}"></div>`
      );
      continue;
    }

    // Markdown table block (preserved losslessly)
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeLists();
      const tableLines: string[] = [line];
      let j = i + 1;
      while (j < contentLines.length) {
        const nextTrim = contentLines[j].trim();
        if (nextTrim.startsWith('|') && nextTrim.endsWith('|')) {
          tableLines.push(contentLines[j]);
          j++;
        } else {
          break;
        }
      }
      i = j - 1;
      htmlParts.push(
        `<div data-raw-block="true" data-kind="table" data-raw="${escapeHtmlAttr(tableLines.join('\n'))}"></div>`
      );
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
    html: htmlParts.join('\n') || '<p></p>',
    metaComments,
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

function serializeFullEditorHtmlToSections(
  html: string,
  firstMetaId: string
): Array<{ metaId: string; bodyMarkdown: string }> {
  if (typeof DOMParser === 'undefined') return [{ metaId: firstMetaId, bodyMarkdown: '' }];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const root = doc.body;

  const sections: Array<{ metaId: string; lines: string[] }> = [
    { metaId: firstMetaId, lines: [] },
  ];

  const getCurrentLines = () => sections[sections.length - 1].lines;

  function processBlock(node: globalThis.Node) {
    if (node.nodeType === globalThis.Node.TEXT_NODE) {
      const t = node.textContent?.trim();
      if (t) getCurrentLines().push(t);
      return;
    }
    if (node.nodeType !== globalThis.Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if ((tag === 'div' && el.getAttribute('data-slide-break') === 'true') || tag === 'hr') {
      const nextMetaId = el.getAttribute('data-meta-id') || '';
      sections.push({ metaId: nextMetaId, lines: [] });
      return;
    }
    if (tag === 'div' && el.getAttribute('data-raw-block') === 'true') {
      const raw = (el.getAttribute('data-raw') || '').trim();
      if (raw) getCurrentLines().push(raw);
      return;
    }
    if (tag === 'div' && el.getAttribute('data-slide-image') === 'true') {
      const src = (el.getAttribute('data-src') || '').trim();
      const alt = (el.getAttribute('data-alt') || '').trim();
      if (src) getCurrentLines().push(`![${alt}](${src})`);
      return;
    }
    if (tag === 'img') {
      const src = (el.getAttribute('src') || '').trim();
      const alt = (el.getAttribute('alt') || '').trim();
      if (src) getCurrentLines().push(`![${alt}](${src})`);
      return;
    }
    if (tag === 'h1') {
      const t = serializeInlineNode(el).trim();
      if (t) getCurrentLines().push(`# ${t}`);
      return;
    }
    if (tag === 'h2') {
      const t = serializeInlineNode(el).trim();
      if (t) getCurrentLines().push(`## ${t}`);
      return;
    }
    if (tag === 'h3') {
      const t = serializeInlineNode(el).trim();
      if (t) getCurrentLines().push(`### ${t}`);
      return;
    }
    if (tag === 'ul') {
      const listLines: string[] = [];
      Array.from(el.children).forEach((li) => {
        const t = serializeInlineNode(li).trim();
        if (t) listLines.push(`- ${t}`);
      });
      if (listLines.length > 0) getCurrentLines().push(listLines.join('\n'));
      return;
    }
    if (tag === 'ol') {
      const listLines: string[] = [];
      Array.from(el.children).forEach((li, idx) => {
        const t = serializeInlineNode(li).trim();
        if (t) listLines.push(`${idx + 1}. ${t}`);
      });
      if (listLines.length > 0) getCurrentLines().push(listLines.join('\n'));
      return;
    }
    if (tag === 'blockquote') {
      const t = serializeInlineNode(el).trim();
      if (t) getCurrentLines().push(`> ${t.replace(/\n+/g, ' ')}`);
      return;
    }
    if (tag === 'pre') {
      const t = el.textContent?.trim();
      if (t) getCurrentLines().push(`\`\`\`\n${t}\n\`\`\``);
      return;
    }
    if (tag === 'p') {
      const text = serializeInlineNode(el).trim();
      if (text) getCurrentLines().push(text);
      return;
    }

    Array.from(el.childNodes).forEach((child) => processBlock(child));
  }

  Array.from(root.childNodes).forEach((child) => processBlock(child));

  return sections.map((sec) => ({
    metaId: sec.metaId,
    bodyMarkdown: sec.lines.join('\n\n'),
  }));
}

function getSlideIndexAtDocPos(doc: { nodesBetween: (from: number, to: number, cb: (node: { type: { name: string } }) => void) => void }, pos: number): number {
  let idx = 0;
  try {
    doc.nodesBetween(0, Math.max(0, pos), (node) => {
      if (node.type.name === 'slideBreak') {
        idx += 1;
      }
    });
  } catch {
    return 0;
  }
  return idx;
}

export const RetroTiptapEditor: React.FC<RetroTiptapEditorProps> = ({
  markdown,
  onUpdateMarkdown,
  currentSlideIdx,
  onActiveSlideChange,
  scrollToSlideToken,
  currentThemeId: _currentThemeId,
  currentFontSetId,
  slideFontScale = 1,
  onFocusChange,
  onCursorFocus,
  onRegisterInsertToken,
}) => {
  const sectionMetaMapRef = useRef<Map<string, SectionMeta>>(new Map());
  const firstMetaIdRef = useRef<string>('sm-root');
  const lastEmittedMarkdownRef = useRef<string | null>(null);
  const currentSlideIdxRef = useRef<number>(currentSlideIdx);
  currentSlideIdxRef.current = currentSlideIdx;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const activeFontSet = getCuratedFontSet(currentFontSetId);
  const editorPreviewPx = Math.round(
    14.5 * Math.min(1.2, Math.max(0.88, slideFontScale || 1))
  );

  const buildFullHtmlFromMarkdown = (md: string): string => {
    const blocks = splitFullMarkdownIntoBlocks(md);
    const nextMetaMap = new Map<string, SectionMeta>();
    const rootId = firstMetaIdRef.current || 'sm-root';
    firstMetaIdRef.current = rootId;

    const htmlChunks: string[] = [];
    blocks.forEach((block, idx) => {
      const parsed = singleSlideMarkdownToHtml(block);
      const metaId = idx === 0 ? rootId : generateMetaId();
      nextMetaMap.set(metaId, {
        metaComments: parsed.metaComments,
        speakerNotes: parsed.speakerNotes,
      });
      if (idx > 0) {
        htmlChunks.push(`<div data-slide-break="true" data-meta-id="${metaId}"></div>`);
      }
      htmlChunks.push(parsed.html);
    });

    sectionMetaMapRef.current = nextMetaMap;
    return htmlChunks.join('\n') || '<p></p>';
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        horizontalRule: false,
      }),
      SlideImageExtension,
      RawMarkdownBlockExtension,
      SlideBreakExtension,
    ],
    content: '<p></p>',
    editorProps: {
      attributes: {
        class:
          'tiptap focus:outline-none min-h-[320px] px-2 py-2.5 font-sans leading-[1.78] tracking-[0.005em] select-text text-[var(--studio-ink)] [&_h1]:font-sans [&_h1]:text-[19px] [&_h1]:font-bold [&_h1]:tracking-[-0.025em] [&_h1]:mt-2 [&_h1]:mb-2 [&_h2]:font-sans [&_h2]:text-[16px] [&_h2]:font-semibold [&_h2]:tracking-[-0.015em] [&_h2]:mt-2 [&_h2]:mb-1.5 [&_h3]:text-[14.5px] [&_h3]:font-semibold [&_h3]:text-[var(--studio-accent)] [&_h3]:mt-2 [&_h3]:mb-1 [&_p]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_blockquote]:border-l [&_blockquote]:border-[var(--studio-border-strong)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--studio-ink-secondary)] [&_code]:font-mono [&_code]:text-[12.5px] [&_code]:px-1 [&_code]:py-0.5 [&_code]:bg-[var(--studio-surface-alt)]',
      },
      handleKeyDown: (view, event) => {
        // Pressing Enter on a paragraph containing exactly "---" turns it into a visual slide break
        if (event.key === 'Enter' && !event.shiftKey && !event.metaKey && !event.ctrlKey) {
          const { selection, schema } = view.state;
          const $from = selection.$from;
          if ($from.parent.type.name === 'paragraph' && /^---\s*$/.test($from.parent.textContent.trim())) {
            const breakType = schema.nodes.slideBreak;
            const paraType = schema.nodes.paragraph;
            if (breakType && paraType) {
              event.preventDefault();
              const start = $from.before();
              const end = $from.after();
              const breakNode = breakType.create({ metaId: generateMetaId() });
              const nextPara = paraType.create();
              const tr = view.state.tr.replaceWith(start, end, [breakNode, nextPara]);
              view.dispatch(tr);
              return true;
            }
          }
        }
        return false;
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
    onFocus: ({ editor: ed }) => {
      onFocusChange?.(true);
      onCursorFocus?.();
      const idx = getSlideIndexAtDocPos(ed.state.doc, ed.state.selection.from);
      if (idx !== currentSlideIdxRef.current) {
        onActiveSlideChange?.(idx);
      }
    },
    onSelectionUpdate: ({ editor: ed }) => {
      onCursorFocus?.();
      const idx = getSlideIndexAtDocPos(ed.state.doc, ed.state.selection.from);
      if (idx !== currentSlideIdxRef.current) {
        onActiveSlideChange?.(idx);
      }
    },
    onBlur: () => onFocusChange?.(false),
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      const sections = serializeFullEditorHtmlToSections(html, firstMetaIdRef.current);

      const finalBlocks = sections.map((sec, idx) => {
        const meta = sec.metaId ? sectionMetaMapRef.current.get(sec.metaId) : undefined;
        const parts: string[] = [];
        if (meta && meta.metaComments.length > 0) {
          parts.push(...meta.metaComments);
        }
        if (sec.bodyMarkdown.trim().length > 0) {
          parts.push(sec.bodyMarkdown.trim());
        } else if (sections.length === 1 || idx === 0) {
          parts.push('');
        }
        if (meta && meta.speakerNotes.length > 0) {
          parts.push(...meta.speakerNotes.map((n) => `<!-- note: ${n} -->`));
        }
        return parts.filter((p) => p.length > 0).join('\n\n');
      });

      const nonEmptyBlocks = finalBlocks.filter((b, i) => b.trim().length > 0 || i === 0);
      const nextMarkdown = nonEmptyBlocks.join('\n\n---\n\n');

      lastEmittedMarkdownRef.current = nextMarkdown;
      onUpdateMarkdown(nextMarkdown);

      const idx = getSlideIndexAtDocPos(ed.state.doc, ed.state.selection.from);
      if (idx !== currentSlideIdxRef.current) {
        onActiveSlideChange?.(idx);
      }
    },
  });

  // Load initial markdown or synchronize when markdown changes externally
  useEffect(() => {
    if (!editor) return;
    if (lastEmittedMarkdownRef.current === markdown) {
      return;
    }
    lastEmittedMarkdownRef.current = markdown;
    const html = buildFullHtmlFromMarkdown(markdown);
    editor.commands.setContent(html, { emitUpdate: false });
  }, [markdown, editor]);

  // Scroll editor smoothly to requested slide section when triggered from Outline / Dock
  useEffect(() => {
    if (!editor || !scrollToSlideToken) return;
    const targetIdx = scrollToSlideToken.idx;
    const container = scrollContainerRef.current;
    if (!container) return;

    if (targetIdx <= 0) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const breakElements = container.querySelectorAll('[data-slide-break-view="true"]');
    const targetEl = breakElements[targetIdx - 1] as HTMLElement | undefined;
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [scrollToSlideToken, editor]);

  // Register cursor token insertion handler for icons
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

  const isButtonActive = (name: string, opts?: Record<string, unknown>) =>
    editor.isActive(name, opts);

  const handleInsertSlideBreak = () => {
    const metaId = generateMetaId();
    editor
      .chain()
      .focus()
      .insertContent([
        { type: 'slideBreak', attrs: { metaId } },
        { type: 'paragraph' },
      ])
      .run();
    const idx = getSlideIndexAtDocPos(editor.state.doc, editor.state.selection.from);
    onActiveSlideChange?.(idx);
  };

  return (
    <div className="relative flex flex-col h-full bg-transparent overflow-hidden font-sans">
      {/* Formatting + Slide Split Toolbar */}
      <div className="mb-1.5 rounded-[2px] bg-[var(--studio-surface-alt)] border border-[var(--studio-border)] select-none shrink-0">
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
            aria-label="굵게"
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
            aria-label="기울임"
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
            aria-label="취소선"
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
            title="인라인 코드"
            aria-label="인라인 코드"
          >
            <Code className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <span className="w-px h-4 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('heading', { level: 1 })
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="제목 1 (# 제목)"
            aria-label="제목 1"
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
            aria-label="부제목"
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
            aria-label="소제목"
          >
            <Heading3 className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <span className="w-px h-4 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`w-7 h-7 flex items-center justify-center rounded-[2px] transition-colors cursor-pointer shrink-0 ${
              isButtonActive('bulletList')
                ? 'bg-[var(--studio-surface-hover)] text-[var(--studio-ink)] border border-[var(--studio-border-strong)]'
                : 'text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)]'
            }`}
            title="글머리 목록 (-)"
            aria-label="글머리 목록"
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
            aria-label="번호 목록"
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
            aria-label="인용구"
          >
            <Quote className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <span className="w-px h-4 bg-[var(--studio-border-strong)] mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="w-7 h-7 flex items-center justify-center rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer shrink-0"
            title="실행 취소 (Ctrl+Z)"
            aria-label="실행 취소"
          >
            <Undo className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="w-7 h-7 flex items-center justify-center rounded-[2px] text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer shrink-0"
            title="다시 실행 (Ctrl+Y)"
            aria-label="다시 실행"
          >
            <Redo className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={handleInsertSlideBreak}
            className="h-7 px-2 ml-auto rounded-[2px] border border-[var(--studio-border)] hover:border-[var(--studio-accent)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] text-[11.5px] font-medium text-[var(--studio-ink)] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="현재 위치에 슬라이드 분할선(---) 삽입"
          >
            <SeparatorHorizontal className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" strokeWidth={1.7} />
            <span>슬라이드 분할</span>
          </button>
        </div>
      </div>

      {/* Full Manuscript Scroll Area */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-1 py-1 custom-scrollbar text-[var(--studio-ink)]"
        style={{
          fontFamily: activeFontSet.bodyFont,
          fontSize: `${editorPreviewPx}px`,
        }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Subtle Bottom Hint Bar */}
      <div className="pt-2 mt-1 border-t border-[var(--studio-border)] flex items-center justify-between gap-2 text-[11px] text-[var(--studio-ink-muted)] select-none shrink-0">
        <span className="truncate">
          <span className="font-mono">---</span> 입력 후 Enter로 슬라이드 분할
        </span>
        <span className="font-mono tabular-nums shrink-0">
          현재 {String(currentSlideIdx + 1).padStart(2, '0')}번 구간
        </span>
      </div>
    </div>
  );
};
