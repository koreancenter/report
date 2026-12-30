import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Plus,
  Search,
  Copy,
  Trash2,
  Pencil,
  Check,
  FolderOpen,
  FileText,
  ChevronLeft,
  ChevronRight,
  Eye,
  ArrowLeft,
} from 'lucide-react';
import { DeckProjectRecord } from '../utils/deckLibrary';
import {
  MISSION_DECK_TEMPLATES,
  MISSION_TEMPLATE_GROUPS,
  MissionDeckTemplate,
  MissionTemplateGroup,
} from '../data/missionDeckTemplates';
import { importLegacyMarkdownToSlides } from '../utils/slideJsonUtils';
import { SlideData } from '../types';

export interface ProjectLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  decks: DeckProjectRecord[];
  activeDeckId: string | null;
  isGuestSession?: boolean;
  onSelectDeck: (deckId: string) => void;
  onCreateDeck: (title?: string, initialMarkdown?: string) => void;
  onDuplicateDeck: (deckId: string) => void;
  onRenameDeck: (deckId: string, newTitle: string) => void;
  onDeleteDeck: (deckId: string) => void;
}

const TEMPLATE_SLIDES_CACHE = new Map<string, SlideData[]>();

function getTemplateSlides(tpl: MissionDeckTemplate): SlideData[] {
  const cached = TEMPLATE_SLIDES_CACHE.get(tpl.id);
  if (cached) return cached;
  const parsed = importLegacyMarkdownToSlides(tpl.markdown);
  TEMPLATE_SLIDES_CACHE.set(tpl.id, parsed);
  return parsed;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 60) return '방금 전';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전`;
  const date = new Date(ts);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

function cleanPreviewText(text?: string): string {
  return (text || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^>\s*/, '')
    .trim();
}

const GROUP_ACCENT_GRADIENTS: Record<MissionTemplateGroup, string> = {
  annual: 'from-[#1f242d] via-[#262c36] to-[#15181e]',
  field: 'from-[#23302b] via-[#283933] to-[#17201d]',
  ministry: 'from-[#2f2523] via-[#3a2d2a] to-[#1d1715]',
  worship: 'from-[#262632] via-[#2e2d3d] to-[#191922]',
};

const MiniCoverThumbnail: React.FC<{
  tpl: MissionDeckTemplate;
  coverSlide?: SlideData;
  className?: string;
}> = ({ tpl, coverSlide, className = '' }) => {
  const coverImage = coverSlide?.images?.[0]?.url;
  const displayTitle = coverSlide?.title || tpl.title;
  const gradient = GROUP_ACCENT_GRADIENTS[tpl.categoryGroup];

  return (
    <div
      className={`relative aspect-video rounded-[2px] overflow-hidden border border-[var(--studio-border-strong)] bg-gradient-to-br ${gradient} shrink-0 select-none ${className}`}
    >
      {coverImage && (
        <img
          src={coverImage}
          alt={displayTitle}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
      )}
      <div
        className={`absolute inset-0 ${
          coverImage
            ? 'bg-gradient-to-t from-black/82 via-black/42 to-black/22'
            : 'bg-gradient-to-t from-black/35 via-transparent to-transparent'
        }`}
      />
      <div className="relative z-10 h-full w-full p-2.5 flex flex-col justify-between text-white">
        <div className="flex items-center justify-between text-[8px] font-mono tracking-[0.06em] uppercase opacity-80">
          <span className="truncate max-w-[72%]">{tpl.categoryGroup}</span>
          <span className="tabular-nums">{String(tpl.slideCount).padStart(2, '0')}P</span>
        </div>
        <div>
          <div className="w-4 h-[1.5px] bg-[#e25b60] mb-1" />
          <p className="text-[10.5px] font-semibold leading-[1.25] line-clamp-2 break-keep tracking-[-0.01em] drop-shadow-sm">
            {displayTitle}
          </p>
        </div>
      </div>
    </div>
  );
};

const SlidePreviewStage: React.FC<{
  slide: SlideData;
  slideIndex: number;
  totalSlides: number;
  template: MissionDeckTemplate;
}> = ({ slide, slideIndex, totalSlides, template }) => {
  const firstImg = slide.images?.[0]?.url;
  const isCover = slide.type === 'cover';
  const isQuoteLike = slide.type === 'scripture' || slide.type === 'quote';
  const quotes = slide.content.filter((l) => l.trim().startsWith('>')).map(cleanPreviewText);
  const paras = slide.content.filter((l) => !l.trim().startsWith('>')).map(cleanPreviewText).filter(Boolean);
  const gradient = GROUP_ACCENT_GRADIENTS[template.categoryGroup];

  if (isCover) {
    return (
      <div className={`relative w-full aspect-video rounded-[2px] overflow-hidden border border-[var(--studio-border-strong)] bg-gradient-to-br ${gradient} text-white flex flex-col justify-center px-8 py-6`}>
        {firstImg && (
          <img
            src={firstImg}
            alt={slide.title}
            className="absolute inset-0 w-full h-full object-cover opacity-75"
          />
        )}
        <div className={`absolute inset-0 ${firstImg ? 'bg-black/52' : 'bg-black/15'}`} />
        <div className={`relative z-10 max-w-lg ${slide.align === 'left' ? 'text-left' : 'text-center mx-auto'}`}>
          <div className={`w-10 h-[2px] bg-[#e25b60] mb-3 ${slide.align === 'left' ? '' : 'mx-auto'}`} />
          <h4 className="text-[20px] sm:text-[23px] font-bold tracking-[-0.02em] leading-snug break-keep">
            {slide.title}
          </h4>
          {slide.subtitle && (
            <p className="mt-2 text-[12.5px] sm:text-[13.5px] text-white/85 leading-relaxed break-keep">
              {slide.subtitle}
            </p>
          )}
          {slide.items.length > 0 && (
            <p className="mt-5 text-[11px] font-mono text-white/70">
              {slide.items.map(cleanPreviewText).join(' · ')}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-video rounded-[2px] overflow-hidden border border-[var(--studio-border-strong)] bg-[#FAF8F4] text-[#161618] flex flex-col p-5 sm:p-6">
      {/* Top Meta & Title */}
      <div className="flex items-start justify-between gap-4 pb-2.5 border-b border-black/10 shrink-0">
        <div className="min-w-0">
          <div className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-[#B81D24] font-semibold">
            {slide.type}
          </div>
          <h4 className="text-[15px] sm:text-[17px] font-bold tracking-[-0.015em] leading-snug truncate mt-0.5">
            {slide.title}
          </h4>
          {slide.subtitle && (
            <p className="text-[11px] text-[#5c5a55] truncate mt-0.5">{slide.subtitle}</p>
          )}
        </div>
        <span className="font-mono text-[10px] text-[#7a7770] tabular-nums shrink-0 mt-0.5">
          {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
        </span>
      </div>

      {/* Preview Body */}
      <div className="flex-1 min-h-0 overflow-y-auto pt-3 flex flex-col justify-center">
        {isQuoteLike ? (
          <div className="text-center max-w-lg mx-auto space-y-2.5">
            {quotes.length > 0 && (
              <p className="text-[14px] sm:text-[15px] font-serif leading-relaxed text-[#161618] break-keep">
                “{quotes.join(' ').replace(/^[“"]|[”"]$/g, '')}”
              </p>
            )}
            {paras[0] && (
              <p className="text-[11px] font-semibold text-[#B81D24]">{paras[0]}</p>
            )}
            {slide.items.length > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-black/10 text-left">
                {slide.items.slice(0, 3).map((item, idx) => (
                  <p key={idx} className="text-[10px] text-[#4a4843] leading-snug line-clamp-2 break-keep">
                    {cleanPreviewText(item)}
                  </p>
                ))}
              </div>
            )}
          </div>
        ) : slide.type === 'stats' ? (
          <div className="grid grid-cols-2 gap-2.5">
            {slide.items.slice(0, 4).map((raw, idx) => {
              const [head, ...rest] = cleanPreviewText(raw).split(' : ');
              return (
                <div key={idx} className="p-2.5 border border-black/10 bg-black/[0.025] rounded-[2px]">
                  <div className="text-[16px] font-bold text-[#B81D24] font-mono tabular-nums">
                    {rest.length > 0 ? head : String(idx + 1).padStart(2, '0')}
                  </div>
                  <div className="text-[10.5px] text-[#2e2d29] mt-0.5 leading-snug line-clamp-2">
                    {rest.length > 0 ? rest.join(' : ') : head}
                  </div>
                </div>
              );
            })}
          </div>
        ) : slide.table && slide.table.headers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            {slide.items.length > 0 && (
              <ul className="sm:col-span-5 space-y-1 text-[10.5px] text-[#2e2d29]">
                {slide.items.slice(0, 4).map((it, idx) => (
                  <li key={idx} className="flex gap-1.5 leading-snug">
                    <span className="text-[#B81D24] shrink-0">•</span>
                    <span className="line-clamp-1">{cleanPreviewText(it)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className={slide.items.length > 0 ? 'sm:col-span-7 overflow-hidden border border-black/10' : 'sm:col-span-12 overflow-hidden border border-black/10'}>
              <table className="w-full text-[9.5px] border-collapse">
                <thead className="bg-[#1e1e21] text-white">
                  <tr>
                    {slide.table.headers.map((h, hi) => (
                      <th key={hi} className="px-2 py-1 text-left font-medium truncate">
                        {cleanPreviewText(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {slide.table.rows.slice(0, 4).map((row, ri) => (
                    <tr key={ri} className={ri % 2 === 1 ? 'bg-black/[0.02]' : ''}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-2 py-1 text-[#2e2d29] truncate font-mono tabular-nums">
                          {cleanPreviewText(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-3 items-center">
            {firstImg && (
              <div className={slide.images && slide.images.length > 1 ? 'col-span-12 grid grid-cols-2 gap-2' : 'col-span-5'}>
                {(slide.images || []).slice(0, 2).map((img, i) => (
                  <img
                    key={i}
                    src={img.url}
                    alt={img.alt || slide.title}
                    className={`w-full object-cover rounded-[2px] border border-black/10 ${
                      slide.images && slide.images.length > 1 ? 'h-24' : 'h-32'
                    }`}
                  />
                ))}
              </div>
            )}
            <div className={firstImg && !(slide.images && slide.images.length > 1) ? 'col-span-7 space-y-2' : 'col-span-12 space-y-2'}>
              {quotes[0] && (
                <p className="text-[11px] font-semibold text-[#B81D24] leading-snug line-clamp-2">
                  “{quotes[0].replace(/^[“"]|[”"]$/g, '')}”
                </p>
              )}
              {paras[0] && (
                <p className="text-[10.5px] text-[#3a3834] leading-relaxed line-clamp-3 break-keep">
                  {paras[0]}
                </p>
              )}
              {slide.items.length > 0 && (
                <ul className="space-y-1 text-[10.5px] text-[#2e2d29]">
                  {slide.items.slice(0, 4).map((it, idx) => (
                    <li key={idx} className="flex gap-1.5 leading-snug">
                      <span className="text-[#B81D24] shrink-0">•</span>
                      <span className="line-clamp-1">{cleanPreviewText(it)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const ProjectLibraryModal: React.FC<ProjectLibraryModalProps> = ({
  isOpen,
  onClose,
  decks,
  activeDeckId,
  isGuestSession = false,
  onSelectDeck,
  onCreateDeck,
  onDuplicateDeck,
  onRenameDeck,
  onDeleteDeck,
}) => {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'decks' | 'templates'>('decks');
  const [templateFilter, setTemplateFilter] = useState<'all' | MissionTemplateGroup>('all');
  const [templateQuery, setTemplateQuery] = useState('');
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
  const [previewSlideIdx, setPreviewSlideIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setEditingId(null);
      setConfirmDeleteId(null);
      setNewTitle('');
      setActiveTab('decks');
      setTemplateFilter('all');
      setTemplateQuery('');
      setPreviewTemplateId(null);
      setPreviewSlideIdx(0);
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) setEditingId(null);
        else if (confirmDeleteId) setConfirmDeleteId(null);
        else if (previewTemplateId) setPreviewTemplateId(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, editingId, confirmDeleteId, previewTemplateId, onClose]);

  const filteredDecks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.slides || []).some(
          (s) =>
            (s.title || '').toLowerCase().includes(q) ||
            (s.subtitle || '').toLowerCase().includes(q)
        )
    );
  }, [decks, query]);

  const filteredTemplates = useMemo(() => {
    const q = templateQuery.trim().toLowerCase();
    return MISSION_DECK_TEMPLATES.filter((tpl) => {
      if (templateFilter !== 'all' && tpl.categoryGroup !== templateFilter) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.featuredLayouts.some((l) => l.toLowerCase().includes(q)) ||
        tpl.markdown.toLowerCase().includes(q)
      );
    });
  }, [templateFilter, templateQuery]);

  const previewTemplate = useMemo(
    () => MISSION_DECK_TEMPLATES.find((t) => t.id === previewTemplateId) || null,
    [previewTemplateId]
  );

  const previewSlides = useMemo(
    () => (previewTemplate ? getTemplateSlides(previewTemplate) : []),
    [previewTemplate]
  );

  const commitRename = (deckId: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameDeck(deckId, trimmed);
    }
    setEditingId(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateDeck(newTitle.trim() || undefined);
    setNewTitle('');
    onClose();
  };

  const openTemplatePreview = (tplId: string) => {
    setPreviewTemplateId(tplId);
    setPreviewSlideIdx(0);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--studio-backdrop)] p-3 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="프로젝트 보관함"
            className={`w-full ${
              previewTemplate && activeTab === 'templates' ? 'max-w-4xl' : 'max-w-3xl'
            } bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[3px] shadow-[var(--studio-canvas-shadow)] flex flex-col overflow-hidden max-h-[86vh] text-[var(--studio-ink)] transition-[max-width] duration-200`}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--studio-border)] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <FolderOpen className="w-4 h-4 text-[var(--studio-accent)] shrink-0" strokeWidth={1.6} />
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] truncate">
                  프로젝트 보관함
                </h2>
                <span className="text-[12px] font-mono text-[var(--studio-ink-muted)] tabular-nums shrink-0">
                  {decks.length}개
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="w-8 h-8 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/6 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>

            {isGuestSession && (
              <div className="px-6 py-2.5 bg-[var(--studio-surface-alt)] border-b border-[var(--studio-border)] text-[12px] text-[var(--studio-ink-secondary)]">
                게스트 체험 모드에서는 새로 만든 프로젝트가 브라우저에 영구 저장되지 않습니다.
              </div>
            )}

            {/* Mode Tabs: My Decks vs Mission Templates */}
            <div className="px-6 pt-3 border-b border-[var(--studio-border)] flex items-center gap-5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('decks');
                  setPreviewTemplateId(null);
                }}
                className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'decks'
                    ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                    : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                내 프로젝트
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('templates')}
                className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'templates'
                    ? 'border-[var(--studio-accent)] text-[var(--studio-ink)]'
                    : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                선교 · 사역 템플릿
                <span className="ml-1.5 text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
                  {MISSION_DECK_TEMPLATES.length}
                </span>
              </button>
            </div>

            {activeTab === 'decks' && (
              <>
                {/* Quick Create & Search Bar */}
                <div className="px-6 py-3.5 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex flex-col sm:flex-row gap-2.5 shrink-0">
                  <div className="relative flex-1 min-w-0">
                    <Search
                      className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.5}
                    />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="제목 또는 본문으로 검색..."
                      className="w-full h-8 pl-8 pr-3 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[13px] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)]"
                    />
                  </div>

                  <form onSubmit={handleCreateSubmit} className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="새 프로젝트 제목"
                      className="w-36 sm:w-44 h-8 px-2.5 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[13px] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)]"
                    />
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-[3px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[13px] font-medium inline-flex items-center gap-1.5 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.7} />
                      <span>새로 만들기</span>
                    </button>
                  </form>
                </div>

                {/* Deck List */}
                <div className="flex-1 overflow-y-auto divide-y divide-[var(--studio-border)] custom-scrollbar">
                  {filteredDecks.length === 0 ? (
                    <div className="py-14 px-6 text-center text-[13px] text-[var(--studio-ink-muted)]">
                      검색 조건과 일치하는 프로젝트가 없습니다.
                    </div>
                  ) : (
                    filteredDecks.map((deck) => {
                      const isActive = deck.id === activeDeckId;
                      const isEditing = editingId === deck.id;
                      const isConfirmingDelete = confirmDeleteId === deck.id;

                      return (
                        <div
                          key={deck.id}
                          className={`px-6 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                            isActive ? 'bg-current/[0.04]' : 'hover:bg-current/[0.025]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <FileText
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-ink-muted)]'
                              }`}
                              strokeWidth={1.6}
                            />
                            <div className="min-w-0 flex-1">
                              {isEditing ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={draftTitle}
                                    onChange={(e) => setDraftTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') commitRename(deck.id);
                                      if (e.key === 'Escape') setEditingId(null);
                                    }}
                                    onBlur={() => commitRename(deck.id)}
                                    className="flex-1 min-w-0 h-7 px-2 rounded-[3px] border border-[var(--studio-accent)] bg-[var(--studio-bg)] text-[14px] text-[var(--studio-ink)] focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => commitRename(deck.id)}
                                    className="w-7 h-7 rounded-[3px] flex items-center justify-center text-[var(--studio-accent)] hover:bg-current/8 cursor-pointer"
                                    aria-label="이름 저장"
                                  >
                                    <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectDeck(deck.id);
                                    onClose();
                                  }}
                                  className="w-full text-left group cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[14px] font-medium text-[var(--studio-ink)] group-hover:text-[var(--studio-accent)] transition-colors truncate">
                                      {deck.title}
                                    </span>
                                    {isActive && (
                                      <span className="text-[11px] font-medium text-[var(--studio-accent)] shrink-0">
                                        열림
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[12px] font-mono text-[var(--studio-ink-muted)] mt-0.5 tabular-nums">
                                    슬라이드 {deck.slideCount}장 · {formatRelativeTime(deck.updatedAt)}
                                  </div>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Row Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            {isConfirmingDelete ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteDeck(deck.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="h-7 px-2 rounded-[3px] bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium cursor-pointer whitespace-nowrap"
                                >
                                  삭제 확인
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-7 px-2 rounded-[3px] text-[11px] font-medium text-[var(--studio-ink-muted)] hover:bg-current/6 cursor-pointer whitespace-nowrap"
                                >
                                  취소
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(deck.id);
                                    setDraftTitle(deck.title);
                                  }}
                                  title="이름 변경"
                                  aria-label="프로젝트 이름 변경"
                                  className="w-7 h-7 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/6 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDuplicateDeck(deck.id)}
                                  title="사본 만들기"
                                  aria-label="프로젝트 복제"
                                  className="w-7 h-7 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)] hover:bg-current/6 transition-colors cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </button>
                                {decks.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(deck.id)}
                                    title="프로젝트 삭제"
                                    aria-label="프로젝트 삭제"
                                    className="w-7 h-7 rounded-[3px] flex items-center justify-center text-[var(--studio-ink-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {activeTab === 'templates' && (
              previewTemplate ? (
                /* Slide-by-Slide Template Preview Drawer */
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                  <div className="px-6 py-3 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex items-center justify-between gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewTemplateId(null)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.7} />
                      <span>템플릿 목록</span>
                    </button>

                    <div className="flex items-center gap-3 min-w-0">
                      <span className="hidden sm:inline text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums truncate">
                        {previewTemplate.category} · 슬라이드 {previewSlides.length}장
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onCreateDeck(previewTemplate.title, previewTemplate.markdown);
                          onClose();
                        }}
                        className="h-8 px-3.5 rounded-[3px] bg-[var(--studio-accent)] hover:opacity-90 text-[var(--studio-accent-ink)] text-[12px] font-medium transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                      >
                        이 템플릿 사용
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[var(--studio-stage-bg)] custom-scrollbar space-y-4">
                    <div className="max-w-2xl mx-auto space-y-3">
                      <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-[16px] font-semibold text-[var(--studio-ink)] tracking-[-0.015em] truncate">
                            {previewTemplate.title}
                          </h3>
                          <p className="text-[12.5px] text-[var(--studio-ink-secondary)] mt-0.5 break-keep">
                            {previewTemplate.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewSlideIdx((i) => Math.max(0, i - 1))}
                            disabled={previewSlideIdx === 0}
                            aria-label="이전 미리보기 슬라이드"
                            className="w-8 h-8 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
                          </button>
                          <span className="px-2 text-[12px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
                            {String(previewSlideIdx + 1).padStart(2, '0')} / {String(previewSlides.length).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewSlideIdx((i) => Math.min(previewSlides.length - 1, i + 1))}
                            disabled={previewSlideIdx >= previewSlides.length - 1}
                            aria-label="다음 미리보기 슬라이드"
                            className="w-8 h-8 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-35 flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
                          </button>
                        </div>
                      </div>

                      {previewSlides[previewSlideIdx] && (
                        <div className="shadow-[var(--studio-canvas-shadow)]">
                          <SlidePreviewStage
                            slide={previewSlides[previewSlideIdx]}
                            slideIndex={previewSlideIdx}
                            totalSlides={previewSlides.length}
                            template={previewTemplate}
                          />
                        </div>
                      )}

                      {/* Slide Strip */}
                      <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                        {previewSlides.map((s, idx) => {
                          const isCurrent = idx === previewSlideIdx;
                          return (
                            <button
                              key={s.id ?? idx}
                              type="button"
                              onClick={() => setPreviewSlideIdx(idx)}
                              className={`shrink-0 w-[132px] p-2 rounded-[2px] border text-left transition-all cursor-pointer ${
                                isCurrent
                                  ? 'border-[var(--studio-accent)] bg-[var(--studio-surface)] ring-1 ring-[var(--studio-accent)]/35'
                                  : 'border-[var(--studio-border)] bg-[var(--studio-surface)]/80 hover:border-[var(--studio-accent)]/60'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[9.5px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
                                <span className={isCurrent ? 'text-[var(--studio-accent)] font-semibold' : ''}>
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <span className="truncate max-w-[78px]">{s.type}</span>
                              </div>
                              <p className="text-[11px] font-medium text-[var(--studio-ink)] truncate mt-1">
                                {s.title || '슬라이드'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Template Category Filter & Search Bar */}
                  <div className="px-6 py-3 border-b border-[var(--studio-border)] bg-[var(--studio-surface-alt)] flex flex-col gap-2.5 shrink-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3.5 overflow-x-auto">
                        {MISSION_TEMPLATE_GROUPS.map((group) => {
                          const isSelected = templateFilter === group.id;
                          const count =
                            group.id === 'all'
                              ? MISSION_DECK_TEMPLATES.length
                              : MISSION_DECK_TEMPLATES.filter((t) => t.categoryGroup === group.id).length;
                          return (
                            <button
                              key={group.id}
                              type="button"
                              onClick={() => setTemplateFilter(group.id)}
                              className={`text-[12px] whitespace-nowrap shrink-0 pb-1 border-b transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-[var(--studio-accent)] text-[var(--studio-ink)] font-semibold'
                                  : 'border-transparent text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
                              }`}
                            >
                              {group.label}
                              <span className="ml-1 font-mono text-[10px] opacity-70 tabular-nums">
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="relative sm:w-48 shrink-0">
                        <Search
                          className="w-3.5 h-3.5 text-[var(--studio-ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          strokeWidth={1.5}
                        />
                        <input
                          type="text"
                          value={templateQuery}
                          onChange={(e) => setTemplateQuery(e.target.value)}
                          placeholder="템플릿 검색..."
                          className="w-full h-8 pl-8 pr-3 rounded-[3px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[12px] text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-muted)] focus:outline-none focus:border-[var(--studio-accent)]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Template Rows with Mini Cover Thumbnails */}
                  <div className="flex-1 overflow-y-auto divide-y divide-[var(--studio-border)] custom-scrollbar">
                    {filteredTemplates.length === 0 ? (
                      <div className="py-14 px-6 text-center text-[13px] text-[var(--studio-ink-muted)]">
                        조건에 맞는 선교 · 사역 템플릿이 없습니다.
                      </div>
                    ) : (
                      filteredTemplates.map((tpl) => {
                        const coverSlide = getTemplateSlides(tpl)[0];
                        return (
                          <div
                            key={tpl.id}
                            className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-current/[0.025] transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => openTemplatePreview(tpl.id)}
                              className="flex items-start sm:items-center gap-4 min-w-0 flex-1 text-left cursor-pointer group"
                            >
                              <MiniCoverThumbnail
                                tpl={tpl}
                                coverSlide={coverSlide}
                                className="w-[118px] sm:w-[136px] group-hover:border-[var(--studio-accent)] transition-colors"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
                                  <span>{tpl.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>슬라이드 {tpl.slideCount}장</span>
                                </div>
                                <div className="text-[15px] font-semibold text-[var(--studio-ink)] group-hover:text-[var(--studio-accent)] tracking-[-0.01em] transition-colors">
                                  {tpl.title}
                                </div>
                                <p className="text-[12.5px] text-[var(--studio-ink-secondary)] leading-relaxed break-keep line-clamp-2">
                                  {tpl.description}
                                </p>
                                <div className="text-[11px] text-[var(--studio-ink-muted)] pt-0.5 truncate">
                                  {tpl.featuredLayouts.join(' · ')}
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-2 sm:flex-col sm:items-stretch shrink-0">
                              <button
                                type="button"
                                onClick={() => openTemplatePreview(tpl.id)}
                                className="h-8 px-3 rounded-[3px] border border-[var(--studio-border)] bg-transparent hover:bg-current/6 text-[12px] font-medium text-[var(--studio-ink-secondary)] hover:text-[var(--studio-ink)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5" strokeWidth={1.6} />
                                <span>미리보기</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onCreateDeck(tpl.title, tpl.markdown);
                                  onClose();
                                }}
                                className="h-8 px-3.5 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-accent)] hover:text-[var(--studio-accent-ink)] hover:border-[var(--studio-accent)] text-[12px] font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                템플릿 사용
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )
            )}

            {/* Footer */}
            <div className="px-6 py-3 bg-[var(--studio-surface-alt)] border-t border-[var(--studio-border)] flex items-center justify-between text-[12px] text-[var(--studio-ink-muted)] shrink-0">
              <span>브라우저 로컬 저장소에 안전하게 보관됩니다.</span>
              <button
                type="button"
                onClick={onClose}
                className="h-7 px-3 rounded-[3px] border border-[var(--studio-border)] hover:bg-current/6 text-[12px] font-medium text-[var(--studio-ink)] cursor-pointer transition-colors"
              >
                닫기
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
