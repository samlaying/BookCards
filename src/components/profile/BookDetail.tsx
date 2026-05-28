"use client";

import React, { useState, useMemo } from "react";
import type { Book, Chapter, Card, LearningStatus } from "@/lib/types";
import { CARD_TYPE_LABELS, LEARNING_STATUS_LABELS } from "@/lib/types";
import { ProgressBar } from "@/components/ui";

// Status color mapping
const STATUS_COLORS: Record<LearningStatus, string> = {
  new: "bg-gray-300 dark:bg-gray-600",
  fuzzy: "bg-amber-400 dark:bg-amber-500",
  remember: "bg-emerald-400 dark:bg-emerald-500",
  mastered: "bg-blue-500 dark:bg-blue-400",
};

interface ChapterWithStats extends Chapter {
  cardCount: number;
  statusBreakdown: Record<LearningStatus, number>;
}

interface CardWithStatus extends Card {
  learningStatus?: LearningStatus;
  chapterTitle?: string;
}

interface BookDetailProps {
  book: Book;
  chapters: Chapter[];
  cards: Card[];
  learningStatusMap?: Record<string, LearningStatus>;
  onEditCard?: (cardId: string, updates: Partial<Card>) => void;
  onDeleteCard?: (cardId: string) => void;
}

export default function BookDetail({
  book,
  chapters,
  cards,
  learningStatusMap = {},
  onEditCard,
  onDeleteCard,
}: BookDetailProps) {
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set()
  );
  const [filterChapter, setFilterChapter] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());

  // Build chapter stats
  const chapterStats = useMemo((): ChapterWithStats[] => {
    return chapters
      .sort((a, b) => a.order_index - b.order_index)
      .map((ch) => {
        const chCards = cards.filter((c) => c.chapter_id === ch.id);
        const statusBreakdown: Record<LearningStatus, number> = {
          new: 0,
          fuzzy: 0,
          remember: 0,
          mastered: 0,
        };
        chCards.forEach((c) => {
          const status = learningStatusMap[c.id] || "new";
          statusBreakdown[status]++;
        });
        return {
          ...ch,
          cardCount: chCards.length,
          statusBreakdown,
        };
      });
  }, [chapters, cards, learningStatusMap]);

  // Cards with status + chapter title
  const enrichedCards: CardWithStatus[] = useMemo(() => {
    return cards.map((c) => ({
      ...c,
      learningStatus: learningStatusMap[c.id] || "new",
      chapterTitle:
        chapters.find((ch) => ch.id === c.chapter_id)?.title ?? "未知章节",
    }));
  }, [cards, chapters, learningStatusMap]);

  // Filtered cards
  const filteredCards = useMemo(() => {
    return enrichedCards.filter((c) => {
      if (filterChapter !== "all" && c.chapter_id !== filterChapter)
        return false;
      if (filterStatus !== "all" && c.learningStatus !== filterStatus)
        return false;
      return true;
    });
  }, [enrichedCards, filterChapter, filterStatus]);

  // Book-level stats
  const totalCards = cards.length;
  const learnedCards = cards.filter(
    (c) =>
      learningStatusMap[c.id] === "remember" ||
      learningStatusMap[c.id] === "mastered"
  ).length;
  const progressPercent = totalCards > 0 ? Math.round((learnedCards / totalCards) * 100) : 0;

  const masteredCards = cards.filter(
    (c) => learningStatusMap[c.id] === "mastered"
  ).length;
  const avgMastery =
    totalCards > 0
      ? Math.round((masteredCards / totalCards) * 100)
      : 0;

  const toggleChapter = (id: string) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const statusFilterOptions = [
    { value: "all", label: "全部" },
    { value: "new", label: "未学" },
    { value: "fuzzy", label: "模糊" },
    { value: "remember", label: "记住" },
    { value: "mastered", label: "精通" },
  ];

  return (
    <div className="space-y-6">
      {/* Book Header */}
      <div className="flex flex-col sm:flex-row gap-5">
        <div className="flex-shrink-0">
          {book.cover_url ? (
            <img
              src={book.cover_url}
              alt={book.title}
              className="w-28 h-40 object-cover rounded-lg shadow-md"
            />
          ) : (
            <div className="w-28 h-40 bg-gradient-to-br from-indigo-100 to-indigo-200 dark:from-indigo-900 dark:to-indigo-800 rounded-lg shadow-md flex items-center justify-center">
              <svg className="w-10 h-10 text-indigo-400 dark:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">
            {book.title}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {book.author}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {book.category_tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 text-xs font-medium rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
            拆解日期: {new Date(book.created_at).toLocaleDateString("zh-CN")}
          </p>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "总卡片数", value: totalCards },
          { label: "已学卡片", value: learnedCards },
          { label: "复习进度", value: `${progressPercent}%` },
          { label: "平均掌握度", value: `${avgMastery}%` },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center"
          >
            <div className="text-lg font-bold text-gray-900 dark:text-white">
              {stat.value}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
            学习进度
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {learnedCards}/{totalCards}
          </span>
        </div>
        <ProgressBar progress={progressPercent} />
      </div>

      {/* Chapter Tree */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
          章节目录
        </h3>
        <div className="space-y-1">
          {chapterStats.map((ch) => (
            <div key={ch.id}>
              <button
                onClick={() => toggleChapter(ch.id)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
              >
                {/* Chevron */}
                <svg
                  className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 ${
                    expandedChapters.has(ch.id) ? "rotate-90" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
                <span className="flex-1 font-medium text-gray-700 dark:text-gray-300 truncate">
                  {ch.title}
                </span>
                {/* Status color dots */}
                <div className="flex items-center gap-1">
                  {(["new", "fuzzy", "remember", "mastered"] as LearningStatus[]).map(
                    (status) => {
                      const count = ch.statusBreakdown[status];
                      if (count === 0) return null;
                      return (
                        <span
                          key={status}
                          className={`inline-block w-2 h-2 rounded-full ${STATUS_COLORS[status]}`}
                          title={`${LEARNING_STATUS_LABELS[status]}: ${count}`}
                        />
                      );
                    }
                  )}
                </div>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {ch.cardCount} 张
                </span>
              </button>
              {expandedChapters.has(ch.id) && (
                <div className="ml-6 pl-3 border-l-2 border-gray-200 dark:border-gray-700 space-y-1 pb-1">
                  {cards
                    .filter((c) => c.chapter_id === ch.id)
                    .slice(0, 5)
                    .map((card) => (
                      <div
                        key={card.id}
                        className="text-xs text-gray-500 dark:text-gray-400 py-1 truncate"
                      >
                        <span
                          className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${STATUS_COLORS[learningStatusMap[card.id] || "new"]}`}
                        />
                        {card.front_text}
                      </div>
                    ))}
                  {cards.filter((c) => c.chapter_id === ch.id).length > 5 && (
                    <div className="text-xs text-indigo-500 dark:text-indigo-400 py-1">
                      还有{" "}
                      {cards.filter((c) => c.chapter_id === ch.id).length - 5}{" "}
                      张卡片...
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Card List */}
      <div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 mb-3">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            卡片列表
          </h3>
          <div className="flex gap-2 flex-wrap">
            {/* Chapter filter */}
            <select
              value={filterChapter}
              onChange={(e) => setFilterChapter(e.target.value)}
              className="text-xs px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
            >
              <option value="all">全部章节</option>
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
            {/* Status filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-xs px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
            >
              {statusFilterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredCards.length === 0 ? (
          <div className="text-sm text-gray-400 dark:text-gray-500 text-center py-8">
            暂无匹配的卡片
          </div>
        ) : (
          <div className="space-y-2">
            {filteredCards.map((card) => {
              const isExpanded = expandedCards.has(card.id);
              return (
                <div
                  key={card.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
                >
                  <button
                    onClick={() => toggleCard(card.id)}
                    className="w-full flex items-start gap-3 p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <span
                      className={`mt-0.5 flex-shrink-0 inline-block w-2.5 h-2.5 rounded-full ${STATUS_COLORS[card.learningStatus!]}`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                        {card.front_text}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                          {card.chapterTitle}
                        </span>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                          {CARD_TYPE_LABELS[card.type]}
                        </span>
                      </div>
                    </div>
                    <svg
                      className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 mt-1 ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-3 pt-1 border-t border-gray-100 dark:border-gray-700/50">
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                            正面
                          </p>
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            {card.front_text}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                            背面
                          </p>
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            {card.back_text}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              const newText = prompt(
                                "编辑正面内容:",
                                card.front_text
                              );
                              if (newText !== null)
                                onEditCard?.(card.id, {
                                  front_text: newText,
                                });
                            }}
                            className="text-xs px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                          >
                            编辑
                          </button>
                          <button
                            onClick={() => {
                              if (
                                window.confirm("确定删除这张卡片？")
                              ) {
                                onDeleteCard?.(card.id);
                              }
                            }}
                            className="text-xs px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                          >
                            删除
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
