"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { useCardStore, useBookStore, useLearningStore } from "@/stores/index";
import type { Card, LearningStatus, Chapter } from "@/lib/types";
import type { GraphFilters } from "@/components/graph/ForceGraph";
import GraphFilter from "@/components/graph/GraphFilter";
import { Modal } from "@/components/ui/index";

const ForceGraph = dynamic(() => import("@/components/graph/ForceGraph"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center text-muted">
      <div className="animate-pulse text-sm">Loading graph...</div>
    </div>
  ),
});

const GraphInsights = dynamic(() => import("@/components/graph/GraphInsights"), { ssr: false });
const NodeDetail = dynamic(() => import("@/components/graph/NodeDetail"), { ssr: false });

// --------------- Types ---------------

interface SimpleChapter {
  id: string;
  book_id: string;
  title: string;
  order_index: number;
}

export default function GraphPage() {
  const { cards, fetchCards } = useCardStore();
  const { books, fetchBooks } = useBookStore();
  const { records, fetchRecords } = useLearningStore();

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile viewport
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Load data on mount
  useEffect(() => {
    fetchBooks();
    fetchCards();
    fetchRecords("default-user");
  }, [fetchBooks, fetchCards, fetchRecords]);

  // Learning status map
  const learningMap = useMemo(() => {
    const map = new Map<string, LearningStatus>();
    for (const record of records) {
      map.set(record.card_id, record.status);
    }
    return map;
  }, [records]);

  // Book category map: book_id -> first category tag
  const bookCategoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const book of books) {
      const cat = book.category_tags?.[0] ?? "其他";
      map.set(book.id, cat);
    }
    return map;
  }, [books]);

  // Extract chapters from cards (deduplicate)
  const chapters: SimpleChapter[] = useMemo(() => {
    const seen = new Map<string, SimpleChapter>();
    for (const card of cards) {
      if (!seen.has(card.chapter_id)) {
        seen.set(card.chapter_id, {
          id: card.chapter_id,
          book_id: card.book_id,
          title: `章节 ${seen.size + 1}`,
          order_index: seen.size,
        });
      }
    }
    return Array.from(seen.values());
  }, [cards]);

  // Filters state
  const [filters, setFilters] = useState<GraphFilters>({
    bookIds: [],
    chapterIds: [],
    tags: [],
    statuses: [],
    focusNodeId: null,
    keyword: "",
  });

  const handleFiltersChange = useCallback((next: GraphFilters) => {
    setFilters(next);
  }, []);

  // Selected card
  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) ?? null,
    [cards, selectedCardId]
  );

  // Related cards of selected card
  const relatedCards = useMemo(() => {
    if (!selectedCard) return [];
    const ids = new Set(selectedCard.relation_ids ?? []);
    return cards.filter((c) => ids.has(c.id));
  }, [selectedCard, cards]);

  // Learning record for selected card
  const selectedRecord = useMemo(
    () => records.find((r) => r.card_id === selectedCardId) ?? null,
    [records, selectedCardId]
  );

  const handleNodeClick = useCallback(
    (cardId: string) => {
      setSelectedCardId(cardId);
      // If focus mode is active, set focus node
      if (filters.focusNodeId !== null) {
        setFilters((prev) => ({ ...prev, focusNodeId: cardId }));
      }
    },
    [filters.focusNodeId]
  );

  const handleRelatedCardClick = useCallback((cardId: string) => {
    setSelectedCardId(cardId);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedCardId(null);
  }, []);

  // Compute filtered links for insights
  const { filteredNodeIds, filteredLinks } = useMemo(() => {
    let filtered = cards;
    if (filters.bookIds.length > 0) {
      const s = new Set(filters.bookIds);
      filtered = filtered.filter((c) => s.has(c.book_id));
    }
    if (filters.chapterIds.length > 0) {
      const s = new Set(filters.chapterIds);
      filtered = filtered.filter((c) => s.has(c.chapter_id));
    }
    if (filters.tags.length > 0) {
      const s = new Set(filters.tags);
      filtered = filtered.filter((c) => c.tags.some((t) => s.has(t)));
    }
    if (filters.statuses.length > 0) {
      const s = new Set(filters.statuses);
      filtered = filtered.filter((c) => {
        const status = learningMap.get(c.id) || "new";
        return s.has(status);
      });
    }
    if (filters.keyword.trim()) {
      const kw = filters.keyword.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.front_text.toLowerCase().includes(kw) ||
          c.back_text.toLowerCase().includes(kw) ||
          c.tags.some((t) => t.toLowerCase().includes(kw))
      );
    }

    const nodeIds = filtered.map((c) => ({ id: c.id }));
    const idSet = new Set(filtered.map((c) => c.id));
    const links: { source: string; target: string; strength: number }[] = [];

    for (const card of filtered) {
      if (!card.relation_ids) continue;
      for (const relId of card.relation_ids) {
        if (!idSet.has(relId)) continue;
        if (links.some((l) => l.source === relId && l.target === card.id)) continue;
        links.push({ source: card.id, target: relId, strength: card.quality_score ?? 0.5 });
      }
    }

    return { filteredNodeIds: nodeIds, filteredLinks: links };
  }, [cards, filters, learningMap]);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-4 sm:-m-6 lg:-m-8">
      {/* Main area: filter + graph + detail */}
      <div className="flex flex-1 min-h-0">
        {/* Left filter sidebar (desktop) */}
        {!isMobile && (
          <GraphFilter
            cards={cards}
            books={books.map((b) => ({ id: b.id, title: b.title }))}
            chapters={chapters}
            filters={filters}
            onFiltersChange={handleFiltersChange}
          />
        )}

        {/* Center graph */}
        <ForceGraph
          cards={cards}
          learningMap={learningMap}
          bookCategoryMap={bookCategoryMap}
          filters={filters}
          onNodeClick={handleNodeClick}
        />

        {/* Right detail drawer (desktop only) */}
        {!isMobile && selectedCard && (
          <NodeDetail
            card={selectedCard}
            relatedCards={relatedCards}
            learningRecord={selectedRecord}
            chapters={chapters}
            onClose={handleCloseDetail}
            onCardClick={handleRelatedCardClick}
          />
        )}
      </div>

      {/* Bottom insights */}
      <GraphInsights
        cards={cards}
        nodes={filteredNodeIds}
        links={filteredLinks}
      />

      {/* Mobile: filter overlay */}
      {isMobile && (
        <>
          {/* Filter toggle button */}
          <button
            onClick={() => setShowMobileFilter(true)}
            className="fixed top-20 left-4 z-30 p-2 rounded-lg bg-surface border border-border shadow-md hover:bg-surface-hover transition-colors"
          >
            <svg className="w-5 h-5 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
          </button>

          <Modal
            open={showMobileFilter}
            onClose={() => setShowMobileFilter(false)}
            title="筛选"
          >
            <div className="max-h-[70vh] overflow-y-auto">
              <GraphFilter
                cards={cards}
                books={books.map((b) => ({ id: b.id, title: b.title }))}
                chapters={chapters}
                filters={filters}
                onFiltersChange={(f) => {
                  handleFiltersChange(f);
                }}
              />
            </div>
          </Modal>

          {/* Mobile: card detail modal */}
          {selectedCard && (
            <Modal
              open={!!selectedCard}
              onClose={handleCloseDetail}
              title="卡片详情"
            >
              <NodeDetail
                card={selectedCard}
                relatedCards={relatedCards}
                learningRecord={selectedRecord}
                chapters={chapters}
                onClose={handleCloseDetail}
                onCardClick={handleRelatedCardClick}
              />
            </Modal>
          )}
        </>
      )}
    </div>
  );
}
