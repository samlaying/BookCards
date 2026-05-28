"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useParams } from "next/navigation";
import { Tabs, Skeleton } from "@/components/ui";
import BookDetail from "@/components/profile/BookDetail";
import ExportPanel from "@/components/profile/ExportPanel";
import { useBookStore, useCardStore, useLearningStore } from "@/stores/index";
import type { Chapter, LearningStatus } from "@/lib/types";

// ---- Demo data for development ----
const DEMO_CHAPTERS: Chapter[] = [
  { id: "ch-1", book_id: "demo", title: "第一章 基础概念", order_index: 1 },
  { id: "ch-2", book_id: "demo", title: "第二章 核心方法", order_index: 2 },
  { id: "ch-3", book_id: "demo", title: "第三章 实践应用", order_index: 3 },
  { id: "ch-4", book_id: "demo", title: "第四章 案例分析", order_index: 4 },
];

export default function BookDetailPage() {
  const params = useParams();
  const bookId = params.id as string;
  const [activeTab, setActiveTab] = useState("detail");
  const [loaded, setLoaded] = useState(false);

  const bookStore = useBookStore();
  const cardStore = useCardStore();
  const learningStore = useLearningStore();

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => setLoaded(true), 600);
    return () => clearTimeout(timer);
  }, []);

  // Find book from store or use demo
  const book = useMemo(() => {
    if (bookStore.books.length > 0) {
      return bookStore.books.find((b) => b.id === bookId) ?? null;
    }
    // Demo fallback
    return {
      id: bookId,
      title: "原子习惯",
      author: "James Clear",
      cover_url: "",
      category_tags: ["商业", "心理"],
      total_pages: 320,
      total_chars: 180000,
      created_at: "2025-03-15T08:00:00Z",
      status: "ready" as const,
    };
  }, [bookStore.books, bookId]);

  // Demo cards
  const demoCards = useMemo(() => {
    if (cardStore.cards.length > 0 && bookStore.books.length > 0) {
      return cardStore.cards;
    }
    return [
      {
        id: "c-1",
        book_id: bookId,
        chapter_id: "ch-1",
        type: "concept" as const,
        front_text: "什么是习惯回路？",
        back_text: "习惯回路由提示、渴求、反应、奖励四个步骤组成。提示触发行为，渴求提供动力，反应是实际行为，奖励满足渴求并强化回路。",
        tags: ["习惯", "行为心理学"],
        source_page: 25,
        relation_ids: ["c-2"],
        quality_score: 0.92,
        created_at: "2025-03-16T10:00:00Z",
      },
      {
        id: "c-2",
        book_id: bookId,
        chapter_id: "ch-1",
        type: "qa" as const,
        front_text: "如何利用习惯堆叠建立新习惯？",
        back_text: "习惯堆叠公式：在 [当前习惯] 之后，我将 [新习惯]。例如：每天早上喝完咖啡后，我将冥想5分钟。关键是让新习惯紧跟已有习惯。",
        tags: ["习惯堆叠", "实践方法"],
        source_page: 42,
        relation_ids: [],
        quality_score: 0.88,
        created_at: "2025-03-16T10:05:00Z",
      },
      {
        id: "c-3",
        book_id: bookId,
        chapter_id: "ch-2",
        type: "quote" as const,
        front_text: "你不会达到目标的高度，只会落到系统的水平。",
        back_text: "这句金句强调了系统比目标更重要的理念。设定目标只是确定方向，真正决定成败的是你日常运行的系统。改进系统，结果自然会改善。",
        tags: ["金句", "系统思维"],
        source_page: 56,
        relation_ids: [],
        quality_score: 0.95,
        created_at: "2025-03-16T10:10:00Z",
      },
      {
        id: "c-4",
        book_id: bookId,
        chapter_id: "ch-2",
        type: "application" as const,
        front_text: "如何应用两分钟规则克服拖延？",
        back_text: "两分钟规则：当开始培养新习惯时，它不应超过两分钟。例如：每晚阅读 -> 读一页，做30分钟瑜伽 -> 拿出瑜伽垫。目标是将习惯标准化，然后再优化。",
        tags: ["两分钟规则", "拖延"],
        source_page: 78,
        relation_ids: ["c-2"],
        quality_score: 0.90,
        created_at: "2025-03-16T10:15:00Z",
      },
      {
        id: "c-5",
        book_id: bookId,
        chapter_id: "ch-3",
        type: "relation" as const,
        front_text: "环境设计与习惯回路的关系",
        back_text: "环境设计是习惯回路中「提示」环节的优化策略。通过改变环境（如把水果放桌面、手机放抽屉），你可以减少好习惯的阻力、增加坏习惯的阻力，从而自然引导行为。",
        tags: ["环境设计", "提示"],
        source_page: 110,
        relation_ids: ["c-1"],
        quality_score: 0.87,
        created_at: "2025-03-16T10:20:00Z",
      },
      {
        id: "c-6",
        book_id: bookId,
        chapter_id: "ch-3",
        type: "concept" as const,
        front_text: "身份认同与习惯的关系",
        back_text: "真正的行为改变不是关于达到目标的，而是关于成为什么样的人。每次重复一个习惯，你都在为那种身份投一票。重点是改变身份认同，而非仅仅是改变结果。",
        tags: ["身份认同", "行为改变"],
        source_page: 130,
        relation_ids: [],
        quality_score: 0.93,
        created_at: "2025-03-16T10:25:00Z",
      },
      {
        id: "c-7",
        book_id: bookId,
        chapter_id: "ch-4",
        type: "qa" as const,
        front_text: "如何追踪习惯并保持动力？",
        back_text: "使用习惯追踪器，视觉化连续打卡记录。关键原则：不要中断两次。如果偶尔错过一天，立即恢复。追踪本身也是一种奖励，能增强习惯回路中的奖励环节。",
        tags: ["习惯追踪", "动机"],
        source_page: 160,
        relation_ids: ["c-1"],
        quality_score: 0.85,
        created_at: "2025-03-16T10:30:00Z",
      },
    ];
  }, [cardStore.cards, bookStore.books, bookId]);

  // Demo learning status map
  const learningStatusMap: Record<string, LearningStatus> = useMemo(() => {
    if (learningStore.records.length > 0 && bookStore.books.length > 0) {
      const map: Record<string, LearningStatus> = {};
      for (const r of learningStore.records) {
        map[r.card_id] = r.status;
      }
      return map;
    }
    return {
      "c-1": "mastered",
      "c-2": "remember",
      "c-3": "mastered",
      "c-4": "fuzzy",
      "c-5": "new",
      "c-6": "remember",
      "c-7": "new",
    };
  }, [learningStore.records, bookStore.books]);

  const chapters =
    bookStore.books.length > 0
      ? bookStore.books.find((b) => b.id === bookId)
        ? []
        : DEMO_CHAPTERS
      : DEMO_CHAPTERS;

  const tabDefs = [
    { id: "detail", label: "书籍详情" },
    { id: "export", label: "导出卡片" },
  ];

  if (!loaded) {
    return (
      <div className="space-y-6 animate-fade-in">
        {/* Breadcrumb skeleton */}
        <Skeleton width={200} height={20} />
        {/* Book header skeleton */}
        <div className="flex gap-5">
          <Skeleton width={112} height={160} />
          <div className="flex-1 space-y-2">
            <Skeleton width={200} height={28} />
            <Skeleton width={140} height={16} />
            <Skeleton width={300} height={16} />
          </div>
        </div>
        {/* Stats skeleton */}
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height={72} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
        <a
          href="/"
          className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          首页
        </a>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span className="text-gray-700 dark:text-gray-200 font-medium truncate">
          {book?.title ?? "书籍详情"}
        </span>
      </nav>

      {/* Tabs */}
      <Tabs
        tabs={tabDefs}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "detail" && book && (
          <BookDetail
            book={book}
            chapters={chapters}
            cards={demoCards}
            learningStatusMap={learningStatusMap}
            onEditCard={(cardId, updates) => {
              cardStore.updateCard(cardId, updates);
            }}
            onDeleteCard={(cardId) => {
              cardStore.deleteCards([cardId]);
            }}
          />
        )}

        {activeTab === "export" && book && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
            <ExportPanel
              bookTitle={book.title}
              cards={demoCards}
              chapters={chapters}
              learningStatusMap={learningStatusMap}
            />
          </div>
        )}
      </div>
    </div>
  );
}
