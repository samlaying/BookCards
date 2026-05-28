"use client";

import React, { useCallback } from "react";
import { motion } from "framer-motion";
import { useBookStore, useCardStore } from "@/stores";
import BookCard from "./BookCard";

// ---- Upload icon ----
function UploadIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
    </svg>
  );
}

export default React.memo(function BookshelfGrid() {
  const books = useBookStore((s) => s.books);
  const cards = useCardStore((s) => s.cards);
  const removeBook = useBookStore((s) => s.removeBook);

  // Compute per-book stats
  const bookStats = books.map((book) => {
    const bookCards = cards.filter((c) => c.book_id === book.id);
    const cardCount = bookCards.length;
    // Progress: use quality_score average as a rough proxy (0-100)
    const avgQuality =
      cardCount > 0
        ? bookCards.reduce((sum, c) => sum + c.quality_score, 0) / cardCount * 100
        : 0;
    return { book, cardCount, progress: avgQuality };
  });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Route to upload page
    window.location.href = "/upload";
  }, []);

  const handleReDecompose = (bookId: string) => {
    window.location.href = `/upload?reDecompose=${bookId}`;
  };

  const handleExport = (bookId: string) => {
    // TODO: trigger export flow
    console.log("Export cards for book:", bookId);
  };

  const handleDelete = (bookId: string) => {
    if (confirm("Are you sure you want to delete this book and all its cards?")) {
      removeBook(bookId);
    }
  };

  // Empty state
  if (books.length === 0) {
    return (
      <motion.div
        className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-border rounded-xl min-h-[320px] transition-colors hover:border-primary/50 hover:bg-primary/5"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div className="text-muted mb-4">
          <UploadIcon className="w-16 h-16" />
        </div>
        <h3 className="text-lg font-medium text-foreground mb-1">
          Upload your first book
        </h3>
        <p className="text-sm text-muted mb-6 text-center max-w-sm">
          Drag & drop a PDF, EPUB, TXT or MD file here, or click the button below to get started.
        </p>
        <a
          href="/upload"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-white font-medium text-sm hover:bg-primary-dark transition-colors shadow-sm"
        >
          <UploadIcon className="w-4 h-4" />
          Upload Book
        </a>
      </motion.div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">My Bookshelf</h2>
        <a
          href="/upload"
          className="text-sm text-primary hover:text-primary-dark font-medium transition-colors"
        >
          + Add book
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {bookStats.map(({ book, cardCount, progress }, i) => (
          <BookCard
            key={book.id}
            book={book}
            cardCount={cardCount}
            progress={progress}
            onReDecompose={handleReDecompose}
            onExport={handleExport}
            onDelete={handleDelete}
            index={i}
          />
        ))}
      </div>
    </div>
  );
});
