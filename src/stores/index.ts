import { create } from "zustand";
import type {
  Book,
  Card,
  LearningRecord,
  LearningStatus,
  StudySession,
  CardFilter,
} from "@/lib/types";
import {
  getBooks as fetchBooksFromDB,
  getCards as fetchCardsFromDB,
  getLearningRecords,
  upsertLearningRecord,
  createStudySession,
} from "@/lib/supabase";
import { applyReviewToRecord } from "@/lib/sm2";

// ============================================================
// Book Store
// ============================================================

interface BookState {
  books: Book[];
  currentBook: Book | null;
  loading: boolean;
  error: string | null;
  fetchBooks: () => Promise<void>;
  setCurrentBook: (book: Book | null) => void;
  addBook: (book: Book) => void;
  removeBook: (id: string) => void;
}

export const useBookStore = create<BookState>((set, get) => ({
  books: [],
  currentBook: null,
  loading: false,
  error: null,

  fetchBooks: async () => {
    set({ loading: true, error: null });
    try {
      const books = await fetchBooksFromDB();
      set({ books, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to fetch books",
        loading: false,
      });
    }
  },

  setCurrentBook: (book) => set({ currentBook: book }),

  addBook: (book) => {
    const { books } = get();
    set({ books: [book, ...books] });
  },

  removeBook: (id) => {
    const { books, currentBook } = get();
    set({
      books: books.filter((b) => b.id !== id),
      currentBook: currentBook?.id === id ? null : currentBook,
    });
  },
}));

// ============================================================
// Card Store
// ============================================================

interface CardState {
  cards: Card[];
  currentCard: Card | null;
  filter: CardFilter | null;
  loading: boolean;
  error: string | null;
  fetchCards: (filter?: CardFilter) => Promise<void>;
  setCurrentCard: (card: Card | null) => void;
  setFilter: (filter: CardFilter | null) => void;
  updateCard: (id: string, updates: Partial<Card>) => void;
  deleteCards: (ids: string[]) => void;
  addCards: (cards: Card[]) => void;
}

export const useCardStore = create<CardState>((set, get) => ({
  cards: [],
  currentCard: null,
  filter: null,
  loading: false,
  error: null,

  fetchCards: async (filter?: CardFilter) => {
    set({ loading: true, error: null, filter: filter ?? null });
    try {
      const cards = await fetchCardsFromDB(filter);
      set({ cards, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to fetch cards",
        loading: false,
      });
    }
  },

  setCurrentCard: (card) => set({ currentCard: card }),

  setFilter: (filter) => {
    const { fetchCards } = get();
    fetchCards(filter ?? undefined);
  },

  updateCard: (id, updates) => {
    const { cards, currentCard } = get();
    set({
      cards: cards.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      currentCard:
        currentCard?.id === id
          ? { ...currentCard, ...updates }
          : currentCard,
    });
  },

  deleteCards: (ids) => {
    const { cards, currentCard } = get();
    const idSet = new Set(ids);
    set({
      cards: cards.filter((c) => !idSet.has(c.id)),
      currentCard: currentCard && idSet.has(currentCard.id) ? null : currentCard,
    });
  },

  addCards: (newCards) => {
    const { cards } = get();
    set({ cards: [...cards, ...newCards] });
  },
}));

// ============================================================
// Learning Store
// ============================================================

interface LearningState {
  records: LearningRecord[];
  sessions: StudySession[];
  currentSession: StudySession | null;
  loading: boolean;
  error: string | null;
  fetchRecords: (userId: string) => Promise<void>;
  startSession: (userId: string) => void;
  recordReview: (
    cardId: string,
    status: LearningStatus,
    quality: number,
  ) => Promise<void>;
  endSession: () => Promise<void>;
}

export const useLearningStore = create<LearningState>((set, get) => ({
  records: [],
  sessions: [],
  currentSession: null,
  loading: false,
  error: null,

  fetchRecords: async (userId: string) => {
    set({ loading: true, error: null });
    try {
      const records = await getLearningRecords(userId);
      set({ records, loading: false });
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to fetch records",
        loading: false,
      });
    }
  },

  startSession: (userId: string) => {
    const session: StudySession = {
      id: `ss-${Date.now()}`,
      user_id: userId,
      started_at: new Date().toISOString(),
      ended_at: null,
      cards_reviewed: 0,
      cards_remembered: 0,
      cards_fuzzy: 0,
      cards_mastered: 0,
    };
    set({ currentSession: session });
  },

  recordReview: async (cardId: string, status: LearningStatus, quality: number) => {
    const { records, currentSession } = get();
    if (!currentSession) return;

    const existingRecord = records.find((r) => r.card_id === cardId);
    let updatedRecord: LearningRecord;

    if (existingRecord) {
      updatedRecord = applyReviewToRecord(existingRecord, quality);
    } else {
      const newRecord: LearningRecord = {
        id: `lr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        card_id: cardId,
        user_id: currentSession.user_id,
        status: "new",
        easiness_factor: 2.5,
        interval_days: 0,
        repetitions: 0,
        next_review_date: new Date().toISOString(),
        last_reviewed_at: null,
        review_count: 0,
      };
      updatedRecord = applyReviewToRecord(newRecord, quality);
    }

    // Update local state immediately
    const otherRecords = records.filter((r) => r.card_id !== cardId);
    set({ records: [...otherRecords, updatedRecord] });

    // Update session counters
    const sessionUpdate = { ...currentSession };
    sessionUpdate.cards_reviewed += 1;
    if (status === "fuzzy") sessionUpdate.cards_fuzzy += 1;
    else if (status === "remember") sessionUpdate.cards_remembered += 1;
    else if (status === "mastered") sessionUpdate.cards_mastered += 1;
    set({ currentSession: sessionUpdate });

    // Persist to Supabase
    try {
      await upsertLearningRecord(updatedRecord);
    } catch (err) {
      console.error("Failed to persist learning record:", err);
    }
  },

  endSession: async () => {
    const { currentSession, sessions } = get();
    if (!currentSession) return;

    const endedSession: StudySession = {
      ...currentSession,
      ended_at: new Date().toISOString(),
    };

    set({
      currentSession: null,
      sessions: [...sessions, endedSession],
    });

    try {
      await createStudySession(endedSession);
    } catch (err) {
      console.error("Failed to persist study session:", err);
    }
  },
}));

// ============================================================
// UI Store
// ============================================================

type Theme = "light" | "dark";
type FontSize = "S" | "M" | "L";

interface UIState {
  theme: Theme;
  fontSize: FontSize;
  sidebarOpen: boolean;
  setTheme: (theme: Theme) => void;
  setFontSize: (size: FontSize) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: "light",
  fontSize: "M",
  sidebarOpen: true,

  setTheme: (theme) => {
    set({ theme });
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", theme === "dark");
    }
  },

  setFontSize: (fontSize) => set({ fontSize }),

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
