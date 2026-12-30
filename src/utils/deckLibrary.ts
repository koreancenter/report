import { SlideData } from '../types';
import { DEFAULT_MARKDOWN } from '../defaultMarkdown';
import {
  importLegacyMarkdownToSlides,
  createStarterJsonDeck,
  serializeSlidesToMarkdownBackup,
} from './slideJsonUtils';
import { hydrateStructuredFields, syncSlideDerivedFields } from '../data/layoutFieldSchemas';
import { REPORTM_STORAGE_KEYS } from './storageKeys';

export interface DeckProjectRecord {
  id: string;
  title: string;
  slides: SlideData[];
  /** Optional legacy fallback for backward compatibility in exports/display */
  markdown?: string;
  slideCount: number;
  updatedAt: number;
  createdAt: number;
}

const LIBRARY_STORAGE_KEY = REPORTM_STORAGE_KEYS.DECK_LIBRARY_V2_JSON;
const LEGACY_LIBRARY_KEY = REPORTM_STORAGE_KEYS.DECK_LIBRARY;
const ACTIVE_DECK_ID_KEY = REPORTM_STORAGE_KEYS.ACTIVE_DECK_ID;
const DEFAULT_DOC_TITLE = '2026 동남아시아 선교 사역 보고';

function generateDeckId(): string {
  return `deck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeSlideList(rawSlides: unknown): SlideData[] {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    return createStarterJsonDeck();
  }
  return rawSlides.map((s, idx) =>
    syncSlideDerivedFields(
      hydrateStructuredFields({
        ...(s as SlideData),
        id: typeof (s as SlideData)?.id === 'number' ? (s as SlideData).id : idx + 1,
      })
    )
  );
}

function persistLibrary(decks: DeckProjectRecord[]): void {
  try {
    localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(decks));
  } catch {
    // gracefully ignore storage quota errors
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
              Array.isArray(item.slides)
          )
          .map((item) => ({
            ...item,
            slides: normalizeSlideList(item.slides),
            slideCount: Math.max(1, item.slides.length),
          }))
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }
    }
  } catch {}
  return [];
}

/**
 * Ensures the JSON library always exists, performing a seamless one-time
 * read-only migration from legacy v1 markdown library / localStorage keys.
 */
export function ensureDeckLibraryInitialized(
  fallbackSlides?: SlideData[],
  fallbackTitle?: string
): { decks: DeckProjectRecord[]; activeDeck: DeckProjectRecord } {
  const existing = loadDeckLibrary();
  const savedActiveId = getActiveDeckId();

  if (existing.length > 0) {
    const matched = existing.find((d) => d.id === savedActiveId) || existing[0];
    setActiveDeckId(matched.id);
    return { decks: existing, activeDeck: matched };
  }

  // One-time migration from legacy v1 markdown library
  try {
    const legacyLibRaw = localStorage.getItem(LEGACY_LIBRARY_KEY);
    if (legacyLibRaw) {
      const legacyParsed = JSON.parse(legacyLibRaw);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        const migratedList: DeckProjectRecord[] = legacyParsed
          .filter((item: any) => item && typeof item.id === 'string' && typeof item.markdown === 'string')
          .map((item: any) => {
            const convertedSlides = importLegacyMarkdownToSlides(item.markdown);
            return {
              id: item.id,
              title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : DEFAULT_DOC_TITLE,
              slides: convertedSlides,
              slideCount: Math.max(1, convertedSlides.length),
              createdAt: item.createdAt || Date.now(),
              updatedAt: item.updatedAt || Date.now(),
            };
          });
        if (migratedList.length > 0) {
          persistLibrary(migratedList);
          const matched = migratedList.find((d) => d.id === savedActiveId) || migratedList[0];
          setActiveDeckId(matched.id);
          return { decks: migratedList, activeDeck: matched };
        }
      }
    }
  } catch {}

  let initialSlides = fallbackSlides ? normalizeSlideList(fallbackSlides) : null;
  let initialTitle = fallbackTitle ?? DEFAULT_DOC_TITLE;
  try {
    if (!initialSlides) {
      const legacyMd = localStorage.getItem(REPORTM_STORAGE_KEYS.SLIDE_MARKDOWN);
      initialSlides = importLegacyMarkdownToSlides(legacyMd !== null ? legacyMd : DEFAULT_MARKDOWN);
    }
    const legacyTitle = localStorage.getItem(REPORTM_STORAGE_KEYS.SLIDE_TITLE);
    if (legacyTitle && fallbackTitle === undefined) {
      initialTitle = legacyTitle;
    }
  } catch {
    initialSlides = createStarterJsonDeck();
  }

  const now = Date.now();
  const migrated: DeckProjectRecord = {
    id: generateDeckId(),
    title: initialTitle.trim() || DEFAULT_DOC_TITLE,
    slides: initialSlides,
    slideCount: Math.max(1, initialSlides.length),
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
  slides: SlideData[]
): DeckProjectRecord[] {
  const decks = loadDeckLibrary();
  const now = Date.now();
  const idx = decks.findIndex((d) => d.id === deckId);
  const nextTitle = title.trim() || '제목 없는 프로젝트';
  const safeSlides = normalizeSlideList(slides);

  let updated: DeckProjectRecord[];
  if (idx >= 0) {
    updated = [...decks];
    updated[idx] = {
      ...updated[idx],
      title: nextTitle,
      slides: safeSlides,
      slideCount: Math.max(1, safeSlides.length),
      updatedAt: now,
    };
  } else {
    updated = [
      {
        id: deckId,
        title: nextTitle,
        slides: safeSlides,
        slideCount: Math.max(1, safeSlides.length),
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
  slides: SlideData[]
): { created: DeckProjectRecord; decks: DeckProjectRecord[] } {
  const decks = loadDeckLibrary();
  const now = Date.now();
  const safeSlides = normalizeSlideList(slides);
  const created: DeckProjectRecord = {
    id: generateDeckId(),
    title: title.trim() || '새 프레젠테이션',
    slides: safeSlides,
    slideCount: Math.max(1, safeSlides.length),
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
  const clonedSlides = JSON.parse(JSON.stringify(target.slides)) as SlideData[];
  const created: DeckProjectRecord = {
    id: generateDeckId(),
    title: `${target.title} (사본)`,
    slides: clonedSlides,
    slideCount: Math.max(1, clonedSlides.length),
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
    activeId === deckId
      ? filtered[0] || null
      : filtered.find((d) => d.id === activeId) || filtered[0] || null;
  if (nextActive) {
    setActiveDeckId(nextActive.id);
  }
  return { decks: filtered, nextActiveDeck: nextActive };
}

export { serializeSlidesToMarkdownBackup };
