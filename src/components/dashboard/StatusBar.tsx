"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { useBookStore, useCardStore, useLearningStore } from "@/stores";

// ---- Fire icon (streak) ----
function FireIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 23c-4.97 0-9-3.58-9-8 0-2.52 1.17-5.13 2.5-7.07A1 1 0 0 1 7.2 8.3l.6 2.4c.12.46.68.66 1.06.38l.1-.08c.54-.43.66-1.2.3-1.78C8.08 7.35 7 4.44 7 3a1 1 0 0 1 1-1c3.07 0 5.63 2.13 7.15 4.28.78 1.1 1.85 3.72 1.85 3.72a1 1 0 0 0 1.72.1C19.54 8.4 20 6.2 20 4a1 1 0 0 1 2 0c0 5.47-3.94 10-10 13 0 0-2.5-1.3-3-3.5-.37-1.63.5-3.5.5-3.5" />
      <path d="M12 23c-1.66 0-3-1.12-3-2.5 0-1.03.67-2.34 1.5-3.5 0 0 1.5 1 1.5 3.5 0 0 0 .5 0 .5" />
    </svg>
  );
}

// ---- Clock icon (weekly hours) ----
function ClockIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="10" />
      <path strokeLinecap="round" d="M12 6v6l4 2" />
    </svg>
  );
}

// ---- Book icon (learned count) ----
function BookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

// ---- Review icon ----
function ReviewIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}

// ---- Mock user profile (placeholder until auth is wired) ----
const MOCK_USER = {
  nickname: "Reader",
  avatar_url: "",
  streak_days: 7,
};

export default React.memo(function StatusBar() {
  const books = useBookStore((s) => s.books);
  const cards = useCardStore((s) => s.cards);
  const records = useLearningStore((s) => s.records);

  const today = new Date().toISOString().slice(0, 10);
  const todayRecords = useMemo(() =>
    records.filter((r) => r.last_reviewed_at && r.last_reviewed_at.slice(0, 10) === today),
    [records, today]
  );
  const learnedToday = todayRecords.length;

  const dueCount = useMemo(() =>
    records.filter((r) => {
      if (!r.next_review_date) return false;
      return r.next_review_date.slice(0, 10) <= today && r.status !== "mastered";
    }).length,
    [records, today]
  );

  const weeklyHours = 2.5;
  const user = MOCK_USER;

  return (
    <motion.div
      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 py-3 rounded-xl bg-surface border border-border"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Left: avatar + nickname + streak */}
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden flex-shrink-0">
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.nickname}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-primary font-bold text-lg">
              {user.nickname.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {/* Nickname + streak */}
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-foreground">
            {user.nickname}
          </span>
          <div className="flex items-center gap-1">
            <FireIcon className="w-3.5 h-3.5 text-orange-500" />
            <span className="text-xs text-orange-600 dark:text-orange-400 font-medium">
              {user.streak_days} day streak
            </span>
          </div>
        </div>
      </div>

      {/* Right: today stats */}
      <div className="flex items-center gap-4 sm:gap-6">
        {/* Learned today */}
        <div className="flex items-center gap-1.5">
          <BookIcon className="w-4 h-4 text-secondary" />
          <span className="text-sm text-foreground">
            <span className="font-semibold">{learnedToday}</span>
            <span className="text-muted ml-1">learned</span>
          </span>
        </div>

        {/* Due review */}
        <div className="flex items-center gap-1.5 relative">
          <ReviewIcon className="w-4 h-4 text-warning" />
          <span className="text-sm text-foreground">
            <span className="font-semibold">{dueCount}</span>
            <span className="text-muted ml-1">due</span>
          </span>
          {dueCount > 0 && (
            <span className="absolute -top-2 -right-3 min-w-[18px] h-[18px] rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center px-1">
              {dueCount}
            </span>
          )}
        </div>

        {/* Weekly hours */}
        <div className="flex items-center gap-1.5">
          <ClockIcon className="w-4 h-4 text-info" />
          <span className="text-sm text-foreground">
            <span className="font-semibold">{weeklyHours}h</span>
            <span className="text-muted ml-1">this week</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
});
