"use client";

import React, { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { useBookStore, useCardStore } from "@/stores";

// ---- Distinct book segment colors ----
const SEGMENT_COLORS = [
  "#6366f1", // indigo
  "#10b981", // emerald
  "#f59e0b", // amber
  "#ef4444", // red
  "#3b82f6", // blue
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f97316", // orange
  "#06b6d4", // cyan
];

interface TooltipData {
  bookTitle: string;
  cardCount: number;
  color: string;
  x: number;
  y: number;
}

export default React.memo(function RingProgress() {
  const books = useBookStore((s) => s.books);
  const cards = useCardStore((s) => s.cards);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  // Ring dimensions
  const size = 200;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  // Compute per-book card counts
  const bookSegments = useMemo(() => {
    if (books.length === 0) return [];
    return books.map((book, i) => {
      const count = cards.filter((c) => c.book_id === book.id).length;
      return {
        id: book.id,
        title: book.title,
        cardCount: count,
        color: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
      };
    });
  }, [books, cards]);

  const totalCards = cards.length;

  // Monthly reading goal (mock: goal = 4 books, completed = ready books)
  const monthlyGoal = 4;
  const completedBooks = books.filter((b) => b.status === "ready").length;
  const goalProgress = monthlyGoal > 0 ? Math.min(completedBooks / monthlyGoal, 1) : 0;

  // Build arc segments for the outer ring
  const segments = useMemo(() => {
    if (totalCards === 0) return [];
    let accumulated = 0;
    return bookSegments.map((seg) => {
      const fraction = seg.cardCount / totalCards;
      const startFraction = accumulated;
      accumulated += fraction;
      return {
        ...seg,
        startFraction,
        endFraction: accumulated,
        dashArray: circumference,
        dashOffset: circumference * (1 - fraction),
        rotate: startFraction * 360,
      };
    });
  }, [bookSegments, totalCards, circumference]);

  const handleSegmentHover = (
    seg: (typeof segments)[0],
    e: React.MouseEvent
  ) => {
    const rect = (e.currentTarget as SVGGElement).closest("svg")!.getBoundingClientRect();
    setTooltip({
      bookTitle: seg.title,
      cardCount: seg.cardCount,
      color: seg.color,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <h3 className="text-sm font-medium text-muted">Monthly Reading Goal</h3>

      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          {/* Background ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={strokeWidth}
          />

          {/* Goal progress ring (inner visual cue) */}
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{
              strokeDashoffset: circumference * (1 - goalProgress),
            }}
            transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
            style={{ opacity: 0.15 }}
          />

          {/* Segmented book arcs */}
          {segments.map((seg, i) => (
            <g
              key={seg.id}
              style={{ transform: `rotate(${seg.rotate}deg)`, transformOrigin: "center" }}
              onMouseMove={(e) => handleSegmentHover(seg, e)}
              onMouseLeave={() => setTooltip(null)}
              className="cursor-pointer"
            >
              <motion.circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeLinecap="butt"
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: seg.dashOffset }}
                transition={{
                  duration: 1,
                  ease: "easeOut",
                  delay: 0.2 + i * 0.1,
                }}
              />
            </g>
          ))}
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-3xl font-bold text-foreground"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.5, ease: "easeOut" }}
          >
            {totalCards}
          </motion.span>
          <span className="text-xs text-muted">total cards</span>
        </div>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute pointer-events-none z-10 px-3 py-2 rounded-lg bg-foreground text-background text-xs shadow-lg whitespace-nowrap"
            style={{
              left: Math.min(tooltip.x, size - 140),
              top: tooltip.y - 40,
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: tooltip.color }}
              />
              <span className="font-medium">{tooltip.bookTitle}</span>
            </div>
            <div className="mt-0.5 text-background/70">
              {tooltip.cardCount} cards
            </div>
          </div>
        )}
      </div>

      {/* Goal summary */}
      <div className="text-xs text-muted">
        <span className="font-semibold text-foreground">{completedBooks}</span>
        {" / "}
        {monthlyGoal} books this month
      </div>
    </div>
  );
});
