"use client";

import React, { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Modal, Badge } from "@/components/ui";
import type { Card, CardType } from "@/lib/types";
import { CARD_TYPE_LABELS } from "@/lib/types";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

// ============================================================
// Types
// ============================================================

export interface DecomposeResult {
  cards: Card[];
  concepts: number;
  passRate: number;
}

type ViewMode = "list" | "waterfall";

interface ResultPreviewProps {
  result: DecomposeResult;
  onUpdateCards: (cards: Card[]) => void;
}

// ============================================================
// Summary Modal
// ============================================================

function SummaryPopup({
  result,
  onClose,
}: {
  result: DecomposeResult;
  onClose: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl">
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {result.cards.length}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Cards</p>
        </div>
        <div className="text-center p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl">
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {result.concepts}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Concepts</p>
        </div>
        <div className="text-center p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
            {Math.round(result.passRate)}%
          </p>
          <p className="text-xs text-muted-foreground mt-1">Pass Rate</p>
        </div>
      </div>
      <Button variant="primary" className="w-full" onClick={onClose}>
        View Cards
      </Button>
    </div>
  );
}

// ============================================================
// Card Edit Modal (Tiptap)
// ============================================================

function CardEditModal({
  card,
  onSave,
  onClose,
}: {
  card: Card;
  onSave: (updated: Card) => void;
  onClose: () => void;
}) {
  const frontEditor = useEditor({
    extensions: [StarterKit],
    content: card.front_text,
  });
  const backEditor = useEditor({
    extensions: [StarterKit],
    content: card.back_text,
  });

  const handleSave = () => {
    onSave({
      ...card,
      front_text: frontEditor?.getText() ?? card.front_text,
      back_text: backEditor?.getText() ?? card.back_text,
    });
    onClose();
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground mb-1.5">Front</label>
        <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 min-h-[80px] prose prose-sm dark:prose-invert max-w-none">
          {frontEditor && <EditorContent editor={frontEditor} />}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-foreground mb-1.5">Back</label>
        <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 min-h-[120px] prose prose-sm dark:prose-invert max-w-none">
          {backEditor && <EditorContent editor={backEditor} />}
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSave}>
          Save
        </Button>
      </div>
    </div>
  );
}

// ============================================================
// Single Card Item (list mode)
// ============================================================

function CardListItem({
  card,
  selected,
  onToggleSelect,
  onDoubleClick,
  failed,
}: {
  card: Card;
  selected: boolean;
  onToggleSelect: () => void;
  onDoubleClick: () => void;
  failed: boolean;
}) {
  const typeColor: Record<CardType, string> = {
    concept: "primary",
    qa: "info",
    relation: "warning",
    quote: "success",
    application: "danger",
  };

  return (
    <motion.div
      layout
      className={`
        flex items-start gap-3 px-4 py-3 rounded-xl cursor-pointer
        border transition-colors duration-200
        ${
          failed
            ? "border-red-300 dark:border-red-700 bg-red-50/50 dark:bg-red-900/10"
            : selected
              ? "border-indigo-300 dark:border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/10"
              : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600"
        }
      `}
      whileHover={{ y: -1 }}
      onDoubleClick={onDoubleClick}
    >
      <input
        type="checkbox"
        checked={selected}
        onChange={onToggleSelect}
        className="mt-1 w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        onClick={(e) => e.stopPropagation()}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Badge color={typeColor[card.type] as "primary" | "info" | "warning" | "success" | "danger"}>
            {CARD_TYPE_LABELS[card.type]}
          </Badge>
          {failed && (
            <Badge color="danger">
              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              Low Quality
            </Badge>
          )}
        </div>
        <p className="text-sm font-medium text-foreground truncate">{card.front_text}</p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">{card.back_text}</p>
        {card.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {card.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="px-1.5 py-0.5 text-[10px] bg-gray-100 dark:bg-gray-700 text-muted-foreground rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex-shrink-0 text-xs text-muted-foreground mt-0.5">
        Score: {(card.quality_score * 100).toFixed(0)}%
      </div>
    </motion.div>
  );
}

// ============================================================
// Waterfall Card (masonry mode)
// ============================================================

function WaterfallCard({
  card,
  selected,
  onToggleSelect,
  onDoubleClick,
  failed,
}: {
  card: Card;
  selected: boolean;
  onToggleSelect: () => void;
  onDoubleClick: () => void;
  failed: boolean;
}) {
  const isQuote = card.type === "quote";
  const isConcept = card.type === "concept";

  return (
    <motion.div
      layout
      className={`
        relative rounded-xl p-4 cursor-pointer
        border transition-colors duration-200
        ${
          failed
            ? "border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10"
            : isQuote
              ? "border-amber-300 dark:border-amber-600 bg-amber-50 dark:bg-amber-900/10"
              : isConcept
                ? "border-indigo-200 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-900/10"
                : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
        }
      `}
      whileHover={{ y: -2, boxShadow: "0 8px 25px -5px rgba(0,0,0,0.1)" }}
      onDoubleClick={onDoubleClick}
    >
      <div className="absolute top-2 right-2">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="w-3.5 h-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
      </div>

      <span className="text-xs font-medium text-muted-foreground uppercase mb-2 block">
        {CARD_TYPE_LABELS[card.type]}
      </span>

      <p className={`text-sm text-foreground ${isQuote ? "italic" : ""} mb-2`}>
        {card.front_text}
      </p>

      <p className="text-xs text-muted-foreground line-clamp-3">{card.back_text}</p>

      {card.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {card.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 text-[10px] bg-white/60 dark:bg-gray-700/60 text-muted-foreground rounded"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ============================================================
// Main ResultPreview
// ============================================================

export default function ResultPreview({ result, onUpdateCards }: ResultPreviewProps) {
  const [showSummary, setShowSummary] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set());
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [filterType, setFilterType] = useState<CardType | "all">("all");

  // Group cards by chapter
  const cardsByChapter = useMemo(() => {
    const map = new Map<string, Card[]>();
    for (const card of result.cards) {
      const ch = card.chapter_id;
      if (!map.has(ch)) map.set(ch, []);
      map.get(ch)!.push(card);
    }
    return map;
  }, [result.cards]);

  const filteredCards = useMemo(() => {
    if (filterType === "all") return result.cards;
    return result.cards.filter((c) => c.type === filterType);
  }, [result.cards, filterType]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(filteredCards.map((c) => c.id)));
  }, [filteredCards]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const toggleChapter = useCallback((chapterId: string) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  }, []);

  const handleDeleteSelected = useCallback(() => {
    const updated = result.cards.filter((c) => !selectedIds.has(c.id));
    onUpdateCards(updated);
    setSelectedIds(new Set());
  }, [result.cards, selectedIds, onUpdateCards]);

  const handleSaveCard = useCallback(
    (updated: Card) => {
      const newCards = result.cards.map((c) => (c.id === updated.id ? updated : c));
      onUpdateCards(newCards);
    },
    [result.cards, onUpdateCards],
  );

  const handleExportSelected = useCallback(() => {
    const toExport = result.cards.filter((c) => selectedIds.has(c.id));
    const json = JSON.stringify(toExport, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bookcards-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }, [result.cards, selectedIds]);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      {/* Summary Popup */}
      <Modal
        open={showSummary}
        onClose={() => setShowSummary(false)}
        title="Decomposition Complete"
      >
        <SummaryPopup result={result} onClose={() => setShowSummary(false)} />
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={!!editingCard}
        onClose={() => setEditingCard(null)}
        title="Edit Card"
      >
        {editingCard && (
          <CardEditModal
            card={editingCard}
            onSave={handleSaveCard}
            onClose={() => setEditingCard(null)}
          />
        )}
      </Modal>

      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          {/* View mode toggle */}
          <div className="flex items-center bg-surface rounded-lg p-0.5 border border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setViewMode("list")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === "list"
                  ? "bg-white dark:bg-gray-700 text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              List
            </button>
            <button
              onClick={() => setViewMode("waterfall")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === "waterfall"
                  ? "bg-white dark:bg-gray-700 text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Waterfall
            </button>
          </div>

          {/* Type filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as CardType | "all")}
            className="px-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-foreground"
          >
            <option value="all">All Types</option>
            {Object.entries(CARD_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={selectAll}>
            Select All
          </Button>
          {selectedIds.size > 0 && (
            <>
              <span className="text-xs text-muted-foreground">
                {selectedIds.size} selected
              </span>
              <Button variant="ghost" size="sm" onClick={clearSelection}>
                Clear
              </Button>
              <Button variant="secondary" size="sm" onClick={handleExportSelected}>
                Export
              </Button>
              <Button variant="danger" size="sm" onClick={handleDeleteSelected}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      {/* List Mode */}
      {viewMode === "list" && (
        <div className="space-y-3">
          {Array.from(cardsByChapter.entries()).map(([chapterId, chapterCards]) => {
            const filtered = chapterCards.filter(
              (c) => filterType === "all" || c.type === filterType,
            );
            if (filtered.length === 0) return null;

            const isExpanded = expandedChapters.has(chapterId);

            return (
              <div
                key={chapterId}
                className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden"
              >
                {/* Chapter header */}
                <button
                  className="w-full flex items-center justify-between px-4 py-3 bg-surface hover:bg-surface-hover transition-colors"
                  onClick={() => toggleChapter(chapterId)}
                >
                  <span className="text-sm font-medium text-foreground">
                    {chapterId}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge>{filtered.length} cards</Badge>
                    <motion.svg
                      className="w-4 h-4 text-muted-foreground"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </motion.svg>
                  </div>
                </button>

                {/* Cards */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      className="p-2 space-y-2"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      {filtered.map((card) => (
                        <CardListItem
                          key={card.id}
                          card={card}
                          selected={selectedIds.has(card.id)}
                          onToggleSelect={() => toggleSelect(card.id)}
                          onDoubleClick={() => setEditingCard(card)}
                          failed={card.quality_score < 0.6}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {/* Waterfall Mode */}
      {viewMode === "waterfall" && (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-3 space-y-3">
          {filteredCards.map((card) => (
            <WaterfallCard
              key={card.id}
              card={card}
              selected={selectedIds.has(card.id)}
              onToggleSelect={() => toggleSelect(card.id)}
              onDoubleClick={() => setEditingCard(card)}
              failed={card.quality_score < 0.6}
            />
          ))}
        </div>
      )}
    </div>
  );
}
