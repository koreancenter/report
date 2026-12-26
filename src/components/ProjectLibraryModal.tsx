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
} from 'lucide-react';
import { DeckProjectRecord } from '../utils/deckLibrary';
import {
  MISSION_DECK_TEMPLATES,
  MISSION_TEMPLATE_GROUPS,
  MissionTemplateGroup,
} from '../data/missionDeckTemplates';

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

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setEditingId(null);
      setConfirmDeleteId(null);
      setNewTitle('');
      setActiveTab('decks');
      setTemplateFilter('all');
      setTemplateQuery('');
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) setEditingId(null);
        else if (confirmDeleteId) setConfirmDeleteId(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, editingId, confirmDeleteId, onClose]);

  const filteredDecks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.markdown.toLowerCase().includes(q)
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

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--studio-backdrop)] p-4"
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
            className="w-full max-w-2xl bg-[var(--studio-surface)] border border-[var(--studio-border-strong)] rounded-[3px] shadow-[var(--studio-canvas-shadow)] flex flex-col overflow-hidden max-h-[82vh] text-[var(--studio-ink)]"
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
                onClick={() => setActiveTab('decks')}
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

                {/* Template Rows */}
                <div className="flex-1 overflow-y-auto divide-y divide-[var(--studio-border)] custom-scrollbar">
                  {filteredTemplates.length === 0 ? (
                    <div className="py-14 px-6 text-center text-[13px] text-[var(--studio-ink-muted)]">
                      조건에 맞는 선교 · 사역 템플릿이 없습니다.
                    </div>
                  ) : (
                    filteredTemplates.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="px-6 py-4 flex items-center justify-between gap-6 hover:bg-current/[0.025] transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[var(--studio-ink-muted)] tabular-nums">
                            <span>{tpl.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>슬라이드 {tpl.slideCount}장</span>
                          </div>
                          <div className="text-[15px] font-semibold text-[var(--studio-ink)] tracking-[-0.01em]">
                            {tpl.title}
                          </div>
                          <p className="text-[13px] text-[var(--studio-ink-secondary)] leading-relaxed break-keep">
                            {tpl.description}
                          </p>
                          <div className="text-[11px] text-[var(--studio-ink-muted)] pt-0.5">
                            {tpl.featuredLayouts.join(' · ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onCreateDeck(tpl.title, tpl.markdown);
                            onClose();
                          }}
                          className="h-8 px-3.5 rounded-[3px] border border-[var(--studio-border-strong)] bg-[var(--studio-surface-alt)] hover:bg-[var(--studio-accent)] hover:text-[var(--studio-accent-ink)] hover:border-[var(--studio-accent)] text-[12px] font-medium text-[var(--studio-ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          템플릿 사용
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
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
