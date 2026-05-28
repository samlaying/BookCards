"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useBookStore, useCardStore } from "@/stores";
import StatusBar from "@/components/dashboard/StatusBar";
import RingProgress from "@/components/dashboard/RingProgress";
import QuickActions from "@/components/dashboard/QuickActions";
import BookshelfGrid from "@/components/dashboard/BookshelfGrid";
import { Skeleton } from "@/components/ui";

// ---- Skeleton loader for the dashboard ----
function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      {/* StatusBar skeleton */}
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface border border-border">
        <div className="flex items-center gap-3">
          <Skeleton width={40} height={40} rounded />
          <div className="flex flex-col gap-1.5">
            <Skeleton width={80} height={14} />
            <Skeleton width={60} height={10} />
          </div>
        </div>
        <div className="flex items-center gap-6">
          <Skeleton width={70} height={14} />
          <Skeleton width={60} height={14} />
          <Skeleton width={80} height={14} />
        </div>
      </div>

      {/* Ring + Quick Actions skeleton */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        <div className="flex flex-col items-center gap-2">
          <Skeleton width={200} height={200} rounded />
        </div>
        <div className="flex-1 w-full grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={90} />
          ))}
        </div>
      </div>

      {/* Bookshelf skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-xl border border-border overflow-hidden">
            <Skeleton height={192} />
            <div className="p-4 flex flex-col gap-2">
              <Skeleton width="70%" height={14} />
              <Skeleton width="50%" height={10} />
              <Skeleton width="100%" height={6} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Mock data to seed stores when empty ----
function seedMockDataIfEmpty() {
  const { books, addBook } = useBookStore.getState();
  const { cards, addCards } = useCardStore.getState();

  if (books.length > 0) return;

  const mockBooks = [
    {
      id: "book-1",
      title: "Atomic Habits",
      author: "James Clear",
      cover_url: "",
      category_tags: ["self-help"],
      total_pages: 320,
      total_chars: 0,
      created_at: new Date().toISOString(),
      status: "ready" as const,
    },
    {
      id: "book-2",
      title: "Thinking, Fast and Slow",
      author: "Daniel Kahneman",
      cover_url: "",
      category_tags: ["psychology"],
      total_pages: 499,
      total_chars: 0,
      created_at: new Date().toISOString(),
      status: "ready" as const,
    },
    {
      id: "book-3",
      title: "Deep Work",
      author: "Cal Newport",
      cover_url: "",
      category_tags: ["productivity"],
      total_pages: 296,
      total_chars: 0,
      created_at: new Date().toISOString(),
      status: "ready" as const,
    },
    {
      id: "book-4",
      title: "The Design of Everyday Things",
      author: "Don Norman",
      cover_url: "",
      category_tags: ["design"],
      total_pages: 368,
      total_chars: 0,
      created_at: new Date().toISOString(),
      status: "processing" as const,
    },
  ];

  mockBooks.forEach(addBook);

  const mockCards = [
    { id: "c-1", book_id: "book-1", chapter_id: "ch-1", type: "concept" as const, front_text: "Habit Loop", back_text: "Cue + Craving + Response + Reward", tags: ["habits"], source_page: 15, relation_ids: [], quality_score: 0.85, created_at: new Date().toISOString() },
    { id: "c-2", book_id: "book-1", chapter_id: "ch-1", type: "qa" as const, front_text: "What is the 1% rule?", back_text: "Getting 1% better every day leads to remarkable results over time.", tags: ["habits"], source_page: 22, relation_ids: [], quality_score: 0.7, created_at: new Date().toISOString() },
    { id: "c-3", book_id: "book-1", chapter_id: "ch-2", type: "quote" as const, front_text: "You do not rise to the level of your goals...", back_text: "You fall to the level of your systems.", tags: ["habits", "systems"], source_page: 27, relation_ids: [], quality_score: 0.9, created_at: new Date().toISOString() },
    { id: "c-4", book_id: "book-2", chapter_id: "ch-1", type: "concept" as const, front_text: "System 1 vs System 2", back_text: "System 1 is fast, intuitive. System 2 is slow, deliberate.", tags: ["psychology"], source_page: 20, relation_ids: [], quality_score: 0.8, created_at: new Date().toISOString() },
    { id: "c-5", book_id: "book-2", chapter_id: "ch-2", type: "application" as const, front_text: "Anchoring effect", back_text: "The tendency to rely too heavily on the first piece of information offered.", tags: ["bias"], source_page: 45, relation_ids: [], quality_score: 0.6, created_at: new Date().toISOString() },
    { id: "c-6", book_id: "book-3", chapter_id: "ch-1", type: "concept" as const, front_text: "Deep Work", back_text: "Professional activities performed in a state of distraction-free concentration.", tags: ["focus"], source_page: 3, relation_ids: [], quality_score: 0.75, created_at: new Date().toISOString() },
    { id: "c-7", book_id: "book-3", chapter_id: "ch-1", type: "qa" as const, front_text: "Why is deep work valuable?", back_text: "It allows you to learn hard things quickly and produce at an elite level.", tags: ["focus"], source_page: 12, relation_ids: [], quality_score: 0.88, created_at: new Date().toISOString() },
    { id: "c-8", book_id: "book-4", chapter_id: "ch-1", type: "concept" as const, front_text: "Affordance", back_text: "The perceived and actual properties of an object that suggest how it should be used.", tags: ["design"], source_page: 9, relation_ids: [], quality_score: 0.5, created_at: new Date().toISOString() },
  ];

  addCards(mockCards);
}

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  const fetchBooks = useBookStore((s) => s.fetchBooks);
  const fetchCards = useCardStore((s) => s.fetchCards);

  useEffect(() => {
    // Try to fetch from Supabase; if it fails, mock data will be seeded
    seedMockDataIfEmpty();

    // Attempt real fetches (non-blocking; stores will update if successful)
    fetchBooks().catch(() => {});
    fetchCards().catch(() => {});

    setMounted(true);
  }, [fetchBooks, fetchCards]);

  if (!mounted) {
    return <DashboardSkeleton />;
  }

  return (
    <motion.div
      className="flex flex-col gap-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Top status bar */}
      <StatusBar />

      {/* Ring progress + Quick Actions row */}
      <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
        <div className="flex-shrink-0">
          <RingProgress />
        </div>
        <div className="flex-1 w-full">
          <QuickActions />
        </div>
      </div>

      {/* Bookshelf grid */}
      <BookshelfGrid />
    </motion.div>
  );
}
