import { createBrowserClient } from "@supabase/ssr";
import type {
  Book,
  Chapter,
  Card,
  LearningRecord,
  StudySession,
} from "./types";

// ============================================================
// Supabase Browser Client (Next.js App Router)
// ============================================================

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

const isSupabaseConfigured =
  SUPABASE_URL.length > 0 &&
  SUPABASE_ANON_KEY.length > 0 &&
  SUPABASE_URL !== "http://localhost:54321" &&
  SUPABASE_ANON_KEY !== "your-anon-key";

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// ============================================================
// Mock Data (fallback when Supabase is not configured)
// ============================================================

const MOCK_BOOKS: Book[] = [
  {
    id: "b1",
    title: "思考，快与慢",
    author: "丹尼尔·卡尼曼",
    cover_url: "",
    category_tags: ["心理"],
    total_pages: 418,
    total_chars: 320000,
    created_at: "2025-01-15T08:00:00Z",
    status: "ready",
  },
  {
    id: "b2",
    title: "原则",
    author: "瑞·达利欧",
    cover_url: "",
    category_tags: ["商业"],
    total_pages: 560,
    total_chars: 410000,
    created_at: "2025-02-20T10:30:00Z",
    status: "ready",
  },
];

const MOCK_CHAPTERS: Record<string, Chapter[]> = {
  b1: [
    { id: "c1-1", book_id: "b1", title: "两个系统", order_index: 1 },
    { id: "c1-2", book_id: "b1", title: "启发与偏见", order_index: 2 },
    { id: "c1-3", book_id: "b1", title: "过度自信", order_index: 3 },
  ],
  b2: [
    { id: "c2-1", book_id: "b2", title: "我最重要的原则", order_index: 1 },
    { id: "c2-2", book_id: "b2", title: "生活原则", order_index: 2 },
    { id: "c2-3", book_id: "b2", title: "工作原则", order_index: 3 },
  ],
};

const MOCK_CARDS: Card[] = [
  {
    id: "card-1",
    book_id: "b1",
    chapter_id: "c1-1",
    type: "concept",
    front_text: "系统1和系统2的区别是什么？",
    back_text: "系统1是快速、自动、直觉的思考模式；系统2是缓慢、刻意、逻辑的思考模式。系统1占据了我们大部分日常决策，而系统2在复杂问题中被激活。",
    tags: ["系统1", "系统2", "双系统理论"],
    source_page: 20,
    relation_ids: ["card-2"],
    quality_score: 0.85,
    created_at: "2025-01-16T09:00:00Z",
  },
  {
    id: "card-2",
    book_id: "b1",
    chapter_id: "c1-1",
    type: "qa",
    front_text: "为什么系统1会产生认知偏见？",
    back_text: "系统1依赖启发式规则（heuristics）做快速判断，这些规则在大多数情况下有效，但在特定场景下会导致系统性错误，即认知偏见。",
    tags: ["认知偏见", "启发式"],
    source_page: 25,
    relation_ids: ["card-1"],
    quality_score: 0.9,
    created_at: "2025-01-16T09:05:00Z",
  },
  {
    id: "card-3",
    book_id: "b1",
    chapter_id: "c1-2",
    type: "quote",
    front_text: "「我们对我们所知甚少的事实视而不见」",
    back_text: "这句话揭示了过度自信偏见的本质——人们倾向于高估自己知道的，低估自己不知道的。这种「所知幻觉」是决策失误的重要根源。",
    tags: ["金句", "过度自信"],
    source_page: 201,
    relation_ids: ["card-1"],
    quality_score: 0.95,
    created_at: "2025-01-17T10:00:00Z",
  },
  {
    id: "card-4",
    book_id: "b2",
    chapter_id: "c2-1",
    type: "concept",
    front_text: "什么是「极度透明」原则？",
    back_text: "极度透明意味着在组织中，每个人都应该看到一切信息，包括错误和弱点。这能加速学习，减少政治行为，促进更好的集体决策。",
    tags: ["透明", "原则"],
    source_page: 45,
    relation_ids: [],
    quality_score: 0.8,
    created_at: "2025-02-21T08:00:00Z",
  },
];

const MOCK_LEARNING_RECORDS: LearningRecord[] = [
  {
    id: "lr-1",
    card_id: "card-1",
    user_id: "user-1",
    status: "remember",
    easiness_factor: 2.5,
    interval_days: 3,
    repetitions: 2,
    next_review_date: new Date(Date.now() + 86400000).toISOString(),
    last_reviewed_at: new Date(Date.now() - 86400000).toISOString(),
    review_count: 2,
  },
  {
    id: "lr-2",
    card_id: "card-2",
    user_id: "user-1",
    status: "fuzzy",
    easiness_factor: 2.2,
    interval_days: 1,
    repetitions: 1,
    next_review_date: new Date(Date.now() - 86400000).toISOString(),
    last_reviewed_at: new Date(Date.now() - 172800000).toISOString(),
    review_count: 1,
  },
];

// ============================================================
// Helper — safe query wrapper
// ============================================================

async function queryOrMock<T>(
  queryFn: () => Promise<{ data: T | null; error: { message: string } | null }>,
  mockData: T,
): Promise<T> {
  if (!isSupabaseConfigured) return mockData;

  const { data, error } = await queryFn();
  if (error) {
    console.error("Supabase query error:", error.message);
    return mockData;
  }
  return data ?? mockData;
}

// ============================================================
// Public API
// ============================================================

export async function getBooks(): Promise<Book[]> {
  return queryOrMock(async () => {
    const sb = createClient();
    return sb.from("books").select("*").order("created_at", { ascending: false });
  }, MOCK_BOOKS);
}

export async function getBookById(id: string): Promise<Book | null> {
  if (!isSupabaseConfigured) return MOCK_BOOKS.find((b) => b.id === id) ?? null;

  const sb = createClient();
  const { data, error } = await sb.from("books").select("*").eq("id", id).single();
  if (error) {
    console.error("getBookById error:", error.message);
    return MOCK_BOOKS.find((b) => b.id === id) ?? null;
  }
  return data;
}

export async function getChapters(bookId: string): Promise<Chapter[]> {
  return queryOrMock(async () => {
    const sb = createClient();
    return sb
      .from("chapters")
      .select("*")
      .eq("book_id", bookId)
      .order("order_index", { ascending: true });
  }, MOCK_CHAPTERS[bookId] ?? []);
}

export interface CardFilter {
  bookId?: string;
  chapterId?: string;
  type?: string;
  tags?: string[];
}

export async function getCards(filter?: CardFilter): Promise<Card[]> {
  if (!isSupabaseConfigured) {
    let result = [...MOCK_CARDS];
    if (filter?.bookId) result = result.filter((c) => c.book_id === filter.bookId);
    if (filter?.chapterId)
      result = result.filter((c) => c.chapter_id === filter.chapterId);
    if (filter?.type) result = result.filter((c) => c.type === filter.type);
    if (filter?.tags?.length) {
      result = result.filter((c) =>
        filter.tags!.some((t) => c.tags.includes(t)),
      );
    }
    return result;
  }

  const sb = createClient();
  let query = sb.from("cards").select("*");

  if (filter?.bookId) query = query.eq("book_id", filter.bookId);
  if (filter?.chapterId) query = query.eq("chapter_id", filter.chapterId);
  if (filter?.type) query = query.eq("type", filter.type);

  // tags filtering — overlap (any match)
  if (filter?.tags?.length) {
    query = query.overlaps("tags", filter.tags);
  }

  query = query.order("created_at", { ascending: true });

  const { data, error } = await query;
  if (error) {
    console.error("getCards error:", error.message);
    return MOCK_CARDS;
  }
  return data ?? [];
}

export async function getLearningRecords(
  userId: string,
): Promise<LearningRecord[]> {
  return queryOrMock(async () => {
    const sb = createClient();
    return sb.from("learning_records").select("*").eq("user_id", userId);
  }, MOCK_LEARNING_RECORDS);
}

export async function upsertLearningRecord(
  record: Partial<LearningRecord> & { id?: string },
): Promise<LearningRecord | null> {
  if (!isSupabaseConfigured) {
    const now = new Date().toISOString();
    const existing = MOCK_LEARNING_RECORDS.find((r) => r.id === record.id);
    if (existing) {
      Object.assign(existing, record);
      return existing;
    }
    const newRecord: LearningRecord = {
      id: record.id ?? `lr-${Date.now()}`,
      card_id: record.card_id ?? "",
      user_id: record.user_id ?? "user-1",
      status: record.status ?? "new",
      easiness_factor: record.easiness_factor ?? 2.5,
      interval_days: record.interval_days ?? 0,
      repetitions: record.repetitions ?? 0,
      next_review_date: record.next_review_date ?? now,
      last_reviewed_at: record.last_reviewed_at ?? now,
      review_count: record.review_count ?? 0,
    };
    MOCK_LEARNING_RECORDS.push(newRecord);
    return newRecord;
  }

  const sb = createClient();
  const { data, error } = await sb
    .from("learning_records")
    .upsert(record)
    .select()
    .single();
  if (error) {
    console.error("upsertLearningRecord error:", error.message);
    return null;
  }
  return data;
}

export async function createStudySession(
  session: Omit<StudySession, "id">,
): Promise<StudySession | null> {
  if (!isSupabaseConfigured) {
    const newSession: StudySession = {
      ...session,
      id: `ss-${Date.now()}`,
    };
    return newSession;
  }

  const sb = createClient();
  const { data, error } = await sb
    .from("study_sessions")
    .insert(session)
    .select()
    .single();
  if (error) {
    console.error("createStudySession error:", error.message);
    return null;
  }
  return data;
}
