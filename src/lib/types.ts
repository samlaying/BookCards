// ============================================================
// BookCards — Core Type Definitions
// ============================================================

// --------------- Book ---------------
export interface Book {
  id: string;
  title: string;
  author: string;
  cover_url: string;
  category_tags: string[];
  total_pages: number;
  total_chars: number;
  created_at: string; // ISO-8601
  status: "processing" | "ready" | "error";
}

// --------------- Chapter ---------------
export interface Chapter {
  id: string;
  book_id: string;
  title: string;
  order_index: number;
}

// --------------- Card Types ---------------
export type CardType = "concept" | "qa" | "relation" | "quote" | "application";

export interface Card {
  id: string;
  book_id: string;
  chapter_id: string;
  type: CardType;
  front_text: string;
  back_text: string;
  tags: string[];
  source_page: number;
  relation_ids: string[];
  quality_score: number; // 0-1
  created_at: string; // ISO-8601
}

// --------------- Learning ---------------
export type LearningStatus = "new" | "fuzzy" | "remember" | "mastered";

export interface LearningRecord {
  id: string;
  card_id: string;
  user_id: string;
  status: LearningStatus;
  easiness_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_date: string; // ISO-8601 date
  last_reviewed_at: string | null; // ISO-8601
  review_count: number;
}

// --------------- Study Session ---------------
export interface StudySession {
  id: string;
  user_id: string;
  started_at: string; // ISO-8601
  ended_at: string | null; // ISO-8601
  cards_reviewed: number;
  cards_remembered: number;
  cards_fuzzy: number;
  cards_mastered: number;
}

// --------------- Decompose Config ---------------
export interface DecomposeConfig {
  granularity: "coarse" | "medium" | "fine";
  language: "zh" | "en" | "bilingual";
  templates: CardType[];
  budget_limit: number; // token budget
  adversarial_review: boolean;
  knowledge_graph: boolean;
  custom_prompt?: string;
}

// --------------- User Profile ---------------
export interface UserProfile {
  id: string;
  email: string;
  nickname: string;
  avatar_url: string;
  daily_goal: number;
  monthly_goal: number;
  review_reminder_time: string; // "HH:mm"
  theme: "light" | "dark";
  font_size: "S" | "M" | "L";
  default_language: "zh" | "en" | "bilingual";
  default_granularity: "coarse" | "medium" | "fine";
  default_templates: CardType[];
  streak_days: number;
  longest_streak: number;
}

// --------------- Card Filter ---------------
export interface CardFilter {
  bookId?: string;
  chapterId?: string;
  type?: string;
  tags?: string[];
}

// --------------- Helpers ---------------
export const CARD_TYPE_LABELS: Record<CardType, string> = {
  concept: "概念卡",
  qa: "问答卡",
  relation: "关联卡",
  quote: "金句卡",
  application: "应用卡",
};

export const LEARNING_STATUS_LABELS: Record<LearningStatus, string> = {
  new: "未学",
  fuzzy: "模糊",
  remember: "记住",
  mastered: "精通",
};

export const CATEGORY_OPTIONS: string[] = [
  "文学",
  "科技",
  "商业",
  "心理",
  "哲学",
  "其他",
];
