"use client";

import React, { useState, useMemo, useCallback } from "react";
import type { Card, LearningStatus } from "@/lib/types";
import { LEARNING_STATUS_LABELS, CATEGORY_OPTIONS } from "@/lib/types";
import type { GraphFilters } from "./ForceGraph";

interface GraphFilterProps {
  cards: Card[];
  books: { id: string; title: string }[];
  chapters: { id: string; book_id: string; title: string; order_index: number }[];
  filters: GraphFilters;
  onFiltersChange: (filters: GraphFilters) => void;
}

const ALL_STATUSES: LearningStatus[] = ["new", "fuzzy", "remember", "mastered"];

export default function GraphFilter({
  cards,
  books,
  chapters,
  filters,
  onFiltersChange,
}: GraphFilterProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);

  // Gather all unique tags from cards
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const card of cards) {
      for (const tag of card.tags) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort();
  }, [cards]);

  // Filtered tag suggestions
  const tagSuggestions = useMemo(() => {
    if (!tagInput.trim()) return allTags.slice(0, 20);
    const input = tagInput.toLowerCase();
    return allTags.filter((t) => t.toLowerCase().includes(input)).slice(0, 20);
  }, [allTags, tagInput]);

  // Group chapters by book
  const chaptersByBook = useMemo(() => {
    const map = new Map<string, { id: string; title: string; order_index: number }[]>();
    for (const ch of chapters) {
      const list = map.get(ch.book_id) || [];
      list.push({ id: ch.id, title: ch.title, order_index: ch.order_index });
      map.set(ch.book_id, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => a.order_index - b.order_index);
    }
    return map;
  }, [chapters]);

  const updateFilters = useCallback(
    (partial: Partial<GraphFilters>) => {
      onFiltersChange({ ...filters, ...partial });
    },
    [filters, onFiltersChange]
  );

  const toggleBook = useCallback(
    (bookId: string) => {
      const next = filters.bookIds.includes(bookId)
        ? filters.bookIds.filter((id) => id !== bookId)
        : [...filters.bookIds, bookId];
      updateFilters({ bookIds: next });
    },
    [filters.bookIds, updateFilters]
  );

  const toggleChapter = useCallback(
    (chapterId: string) => {
      const next = filters.chapterIds.includes(chapterId)
        ? filters.chapterIds.filter((id) => id !== chapterId)
        : [...filters.chapterIds, chapterId];
      updateFilters({ chapterIds: next });
    },
    [filters.chapterIds, updateFilters]
  );

  const toggleStatus = useCallback(
    (status: LearningStatus) => {
      const next = filters.statuses.includes(status)
        ? filters.statuses.filter((s) => s !== status)
        : [...filters.statuses, status];
      updateFilters({ statuses: next });
    },
    [filters.statuses, updateFilters]
  );

  const toggleTag = useCallback(
    (tag: string) => {
      const next = filters.tags.includes(tag)
        ? filters.tags.filter((t) => t !== tag)
        : [...filters.tags, tag];
      updateFilters({ tags: next });
      setTagInput("");
      setShowTagSuggestions(false);
    },
    [filters.tags, updateFilters]
  );

  const removeTag = useCallback(
    (tag: string) => {
      updateFilters({ tags: filters.tags.filter((t) => t !== tag) });
    },
    [filters.tags, updateFilters]
  );

  const [expandedBooks, setExpandedBooks] = useState<Set<string>>(new Set());

  const toggleExpandedBook = useCallback((bookId: string) => {
    setExpandedBooks((prev) => {
      const next = new Set(prev);
      if (next.has(bookId)) next.delete(bookId);
      else next.add(bookId);
      return next;
    });
  }, []);

  return (
    <div
      className={`h-full bg-surface border-r border-border flex flex-col transition-all duration-300 ${
        collapsed ? "w-12" : "w-64"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-border flex-shrink-0">
        {!collapsed && (
          <h2 className="text-sm font-semibold text-foreground">筛选</h2>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
          title={collapsed ? "展开筛选" : "收起筛选"}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {collapsed ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            )}
          </svg>
        </button>
      </div>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {/* Keyword search */}
          <div>
            <label className="text-xs font-medium text-muted uppercase tracking-wide mb-1.5 block">
              关键词搜索
            </label>
            <input
              type="text"
              value={filters.keyword}
              onChange={(e) => updateFilters({ keyword: e.target.value })}
              placeholder="搜索卡片..."
              className="w-full px-3 py-1.5 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Book multi-checkbox */}
          <div>
            <label className="text-xs font-medium text-muted uppercase tracking-wide mb-1.5 block">
              书籍
            </label>
            <div className="space-y-1">
              {books.map((book) => (
                <div key={book.id}>
                  <label className="flex items-center gap-2 px-2 py-1 rounded hover:bg-surface-hover cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={filters.bookIds.includes(book.id)}
                      onChange={() => toggleBook(book.id)}
                      className="w-3.5 h-3.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <span className="text-sm text-foreground truncate flex-1">
                      {book.title}
                    </span>
                    {(chaptersByBook.get(book.id)?.length ?? 0) > 0 && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          toggleExpandedBook(book.id);
                        }}
                        className="text-muted hover:text-foreground p-0.5"
                      >
                        <svg
                          className={`w-3 h-3 transition-transform ${expandedBooks.has(book.id) ? "rotate-90" : ""}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    )}
                  </label>

                  {/* Nested chapters */}
                  {expandedBooks.has(book.id) && chaptersByBook.has(book.id) && (
                    <div className="ml-5 space-y-0.5 mt-0.5">
                      {chaptersByBook.get(book.id)!.map((ch) => (
                        <label
                          key={ch.id}
                          className="flex items-center gap-2 px-2 py-0.5 rounded hover:bg-surface-hover cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={filters.chapterIds.includes(ch.id)}
                            onChange={() => toggleChapter(ch.id)}
                            className="w-3 h-3 rounded border-border text-primary focus:ring-primary"
                          />
                          <span className="text-xs text-muted truncate">{ch.title}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Tags autocomplete */}
          <div>
            <label className="text-xs font-medium text-muted uppercase tracking-wide mb-1.5 block">
              标签
            </label>

            {/* Selected tags */}
            {filters.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {filters.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary"
                  >
                    {tag}
                    <button onClick={() => removeTag(tag)} className="hover:text-danger">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="relative">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => {
                  setTagInput(e.target.value);
                  setShowTagSuggestions(true);
                }}
                onFocus={() => setShowTagSuggestions(true)}
                onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                placeholder="输入标签..."
                className="w-full px-3 py-1.5 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              {showTagSuggestions && tagSuggestions.length > 0 && (
                <div className="absolute z-20 w-full mt-1 max-h-40 overflow-y-auto bg-surface border border-border rounded-md shadow-lg">
                  {tagSuggestions
                    .filter((t) => !filters.tags.includes(t))
                    .map((tag) => (
                      <button
                        key={tag}
                        className="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-hover text-foreground transition-colors"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          toggleTag(tag);
                        }}
                      >
                        {tag}
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Learning status */}
          <div>
            <label className="text-xs font-medium text-muted uppercase tracking-wide mb-1.5 block">
              学习状态
            </label>
            <div className="space-y-1">
              {ALL_STATUSES.map((status) => (
                <label
                  key={status}
                  className="flex items-center gap-2 px-2 py-1 rounded hover:bg-surface-hover cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={filters.statuses.includes(status)}
                    onChange={() => toggleStatus(status)}
                    className="w-3.5 h-3.5 rounded border-border text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-foreground">{LEARNING_STATUS_LABELS[status]}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Focus mode toggle */}
          <div>
            <label className="text-xs font-medium text-muted uppercase tracking-wide mb-1.5 block">
              聚焦模式
            </label>
            <button
              onClick={() =>
                updateFilters({
                  focusNodeId: filters.focusNodeId ? null : "",
                })
              }
              className={`
                w-full px-3 py-1.5 text-sm rounded-md border transition-colors
                ${
                  filters.focusNodeId !== null
                    ? "bg-primary text-white border-primary"
                    : "bg-background text-foreground border-border hover:bg-surface-hover"
                }
              `}
            >
              {filters.focusNodeId !== null ? "聚焦模式已开启" : "开启聚焦模式"}
            </button>
            {filters.focusNodeId !== null && (
              <p className="text-xs text-muted mt-1">
                点击图谱中的节点以聚焦其关联节点
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
