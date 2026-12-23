import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import { parseMarkdownToSlides } from '../parser';

export interface DeckProjectRecord {
  id: string;
  title: string;
  markdown: string;
  slideCount: number;
  updatedAt: number;
  createdAt: number;
}

const LIBRARY_STORAGE_KEY = 'report_m_deck_library_v1';
const ACTIVE_DECK_ID_KEY = 'report_m_active_deck_id_v1';
const DEFAULT_DOC_TITLE = '2026 동남아시아 선교 사역 보고';

function generateDeckId(): string {
  return `deck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function countSlidesSafe(markdown: string): number {
  try {
    return Math.max(1, parseMarkdownToSlides(markdown).length);
  } catch {
    return 1;
  }
}

function persistLibrary(decks: DeckProjectRecord[]): void {
  try {
    localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(decks));
  } catch {
    // ignore quota errors gracefully
  }
}

export function getActiveDeckId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_DECK_ID_KEY);
  } catch {
    return null;
  }
}

export function setActiveDeckId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_DECK_ID_KEY, id);
  } catch {}
}

export function loadDeckLibrary(): DeckProjectRecord[] {
  try {
    const raw = localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter(
            (item): item is DeckProjectRecord =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.title === 'string' &&
              typeof item.markdown === 'string'
          )
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }
    }
  } catch {}
  return [];
}

/**
 * Ensures the library always contains at least the user's current/legacy deck.
 */
export function ensureDeckLibraryInitialized(
  fallbackMarkdown?: string,
  fallbackTitle?: string
): { decks: DeckProjectRecord[]; activeDeck: DeckProjectRecord } {
  const existing = loadDeckLibrary();
  const savedActiveId = getActiveDeckId();

  if (existing.length > 0) {
    const matched = existing.find((d) => d.id === savedActiveId) || existing[0];
    setActiveDeckId(matched.id);
    return { decks: existing, activeDeck: matched };
  }

  let initialMd = fallbackMarkdown ?? DEFAULT_MARKDOWN;
  let initialTitle = fallbackTitle ?? DEFAULT_DOC_TITLE;
  try {
    const legacyMd =
      localStorage.getItem('atelier_slide_markdown') ||
      localStorage.getItem('retro_slide_markdown');
    if (legacyMd !== null && fallbackMarkdown === undefined) {
      initialMd = legacyMd;
    }
    const legacyTitle = localStorage.getItem('atelier_slide_title');
    if (legacyTitle && fallbackTitle === undefined) {
      initialTitle = legacyTitle;
    }
  } catch {}

  const now = Date.now();
  const migrated: DeckProjectRecord = {
    id: generateDeckId(),
    title: initialTitle.trim() || DEFAULT_DOC_TITLE,
    markdown: initialMd,
    slideCount: countSlidesSafe(initialMd),
    createdAt: now,
    updatedAt: now,
  };
  persistLibrary([migrated]);
  setActiveDeckId(migrated.id);
  return { decks: [migrated], activeDeck: migrated };
}

export function syncDeckInLibrary(
  deckId: string,
  title: string,
  markdown: string
): DeckProjectRecord[] {
  const decks = loadDeckLibrary();
  const now = Date.now();
  const idx = decks.findIndex((d) => d.id === deckId);
  const slideCount = countSlidesSafe(markdown);
  const nextTitle = title.trim() || '제목 없는 프로젝트';

  let updated: DeckProjectRecord[];
  if (idx >= 0) {
    updated = [...decks];
    updated[idx] = {
      ...updated[idx],
      title: nextTitle,
      markdown,
      slideCount,
      updatedAt: now,
    };
  } else {
    updated = [
      {
        id: deckId,
        title: nextTitle,
        markdown,
        slideCount,
        createdAt: now,
        updatedAt: now,
      },
      ...decks,
    ];
  }
  updated.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  persistLibrary(updated);
  setActiveDeckId(deckId);
  return updated;
}

export function createDeckRecord(
  title: string,
  markdown: string
): { created: DeckProjectRecord; decks: DeckProjectRecord[] } {
  const decks = loadDeckLibrary();
  const now = Date.now();
  const created: DeckProjectRecord = {
    id: generateDeckId(),
    title: title.trim() || '새 프레젠테이션',
    markdown,
    slideCount: countSlidesSafe(markdown),
    createdAt: now,
    updatedAt: now,
  };
  const next = [created, ...decks];
  persistLibrary(next);
  setActiveDeckId(created.id);
  return { created, decks: next };
}

export function duplicateDeckRecord(
  deckId: string
): { created: DeckProjectRecord | null; decks: DeckProjectRecord[] } {
  const decks = loadDeckLibrary();
  const target = decks.find((d) => d.id === deckId);
  if (!target) return { created: null, decks };
  const now = Date.now();
  const created: DeckProjectRecord = {
    id: generateDeckId(),
    title: `${target.title} (사본)`,
    markdown: target.markdown,
    slideCount: countSlidesSafe(target.markdown),
    createdAt: now,
    updatedAt: now,
  };
  const next = [created, ...decks];
  persistLibrary(next);
  return { created, decks: next };
}

export function renameDeckRecord(deckId: string, newTitle: string): DeckProjectRecord[] {
  const trimmed = newTitle.trim();
  if (!trimmed) return loadDeckLibrary();
  const decks = loadDeckLibrary();
  const next = decks.map((d) =>
    d.id === deckId ? { ...d, title: trimmed, updatedAt: Date.now() } : d
  );
  next.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  persistLibrary(next);
  return next;
}

export function deleteDeckRecord(deckId: string): {
  decks: DeckProjectRecord[];
  nextActiveDeck: DeckProjectRecord | null;
} {
  const decks = loadDeckLibrary();
  if (decks.length <= 1) {
    return { decks, nextActiveDeck: decks[0] || null };
  }
  const filtered = decks.filter((d) => d.id !== deckId);
  persistLibrary(filtered);
  const activeId = getActiveDeckId();
  const nextActive =
    activeId === deckId ? filtered[0] || null : filtered.find((d) => d.id === activeId) || filtered[0] || null;
  if (nextActive) {
    setActiveDeckId(nextActive.id);
  }
  return { decks: filtered, nextActiveDeck: nextActive };
}
