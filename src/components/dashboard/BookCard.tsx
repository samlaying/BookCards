"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Dropdown } from "@/components/ui";
import type { Book } from "@/lib/types";

// ---- Placeholder cover ----
function PlaceholderCover({ title }: { title: string }) {
  return (
    <div className="w-full h-48 bg-gradient-to-br from-primary/20 via-primary/10 to-secondary/20 flex items-center justify-center">
      <span className="text-2xl font-bold text-primary/40">
        {title.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}

// ---- Icons ----
function MoreIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="19" r="1" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}

function ExportIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}

interface BookCardProps {
  book: Book;
  cardCount: number;
  progress: number; // 0-100
  onReDecompose?: (bookId: string) => void;
  onExport?: (bookId: string) => void;
  onDelete?: (bookId: string) => void;
  index?: number;
}

export default React.memo(function BookCard({
  book,
  cardCount,
  progress,
  onReDecompose,
  onExport,
  onDelete,
  index = 0,
}: BookCardProps) {
  const router = useRouter();

  const menuItems = [
    {
      label: "Re-decompose",
      icon: <RefreshIcon />,
      onClick: () => onReDecompose?.(book.id),
    },
    {
      label: "Export Cards",
      icon: <ExportIcon />,
      onClick: () => onExport?.(book.id),
    },
    {
      label: "Delete",
      icon: <TrashIcon />,
      danger: true,
      onClick: () => onDelete?.(book.id),
    },
  ];

  return (
    <motion.div
      className="group relative bg-surface rounded-xl border border-border shadow-sm overflow-hidden cursor-pointer transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-gray-200/50 dark:hover:shadow-black/20"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: index * 0.08,
        ease: "easeOut",
      }}
      onClick={() => router.push(`/books/${book.id}`)}
    >
      {/* Cover thumbnail */}
      <div className="relative w-full h-48 overflow-hidden">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <PlaceholderCover title={book.title} />
        )}

        {/* Card count badge */}
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-foreground/80 text-background text-xs font-semibold backdrop-blur-sm">
          {cardCount} cards
        </div>

        {/* Top-right menu */}
        <div
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <Dropdown
            trigger={
              <button className="p-1.5 rounded-lg bg-foreground/70 text-background hover:bg-foreground/90 backdrop-blur-sm transition-colors">
                <MoreIcon />
              </button>
            }
            items={menuItems}
            align="right"
          />
        </div>
      </div>

      {/* Info section */}
      <div className="p-4">
        <h3 className="text-sm font-semibold text-foreground truncate" title={book.title}>
          {book.title}
        </h3>
        <p className="text-xs text-muted mt-0.5 truncate" title={book.author}>
          {book.author}
        </p>

        {/* Progress bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-muted">Progress</span>
            <span className="text-[10px] font-medium text-foreground">
              {Math.round(progress)}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(progress, 100)}%` }}
              transition={{ duration: 0.8, delay: 0.3 + index * 0.08, ease: "easeOut" }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
});
