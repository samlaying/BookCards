"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLearningStore, useCardStore, useBookStore } from "@/stores";
import { getDueCards, getReviewPriority } from "@/lib/sm2";
import type { Card, LearningRecord, LearningStatus, StudySession } from "@/lib/types";
import CardFlip from "./CardFlip";
import ReviewControls from "./ReviewControls";
import StudyStats from "./StudyStats";

// ============================================================
// QuickReview — Due cards sorted by priority
// ============================================================

interface QuickReviewResult {
  session: StudySession;
  avgFlipTime: number;
  hardestCards: { front_text: string; status: string }[];
}

interface QuickReviewProps {
  onComplete: (result: QuickReviewResult) => void;
}

export default function QuickReview({ onComplete }: QuickReviewProps) {
  const { records, startSession, recordReview, endSession, currentSession } =
    useLearningStore();
  const { cards, fetchCards } = useCardStore();
  const { books } = useBookStore();

  const [dailyGoal, setDailyGoal] = useState(20);
  const [reviewQueue, setReviewQueue] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [flipTimestamps, setFlipTimestamps] = useState<number[]>([]);
  const [cardStatuses, setCardStatuses] = useState<
    Map<string, LearningStatus>
  >(new Map());
  const [showCelebration, setShowCelebration] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsData, setStatsData] = useState<QuickReviewResult | null>(null);

  const lastFlipTime = useRef<number>(0);
  const cardStatusesRef = useRef<Map<string, LearningStatus>>(new Map());

  // Build review queue from due records
  useEffect(() => {
    const dueRecords = getDueCards(records);
    const cardMap = new Map(cards.map((c) => [c.id, c]));

    const dueCards = dueRecords
      .map((r) => cardMap.get(r.card_id))
      .filter((c): c is Card => c !== undefined);

    setReviewQueue(dueCards.slice(0, dailyGoal));
  }, [records, cards, dailyGoal]);

  // Start session
  const startReview = useCallback(() => {
    startSession("user-1");
    setIsStarted(true);
    setCurrentIndex(0);
    setIsFlipped(false);
    setFlipTimestamps([]);
    cardStatusesRef.current = new Map();
    setCardStatuses(new Map());
  }, [startSession]);

  const currentCard = reviewQueue[currentIndex] ?? null;

  // Get related cards
  const relatedCards = currentCard
    ? currentCard.relation_ids
        .map((rid) => cards.find((c) => c.id === rid))
        .filter((c): c is Card => c !== undefined)
    : [];

  // Get chapter title
  const chapterTitle = currentCard
    ? (() => {
        // Best-effort: look in books for chapter info (mock)
        return undefined;
      })()
    : undefined;

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => {
      if (!prev) {
        // Just flipped to back — record timestamp
        const now = Date.now();
        setFlipTimestamps((ts) => [...ts, now - (lastFlipTime.current || now)]);
        lastFlipTime.current = now;
      }
      return !prev;
    });
  }, []);

  const handleStatus = useCallback(
    async (status: LearningStatus) => {
      if (!currentCard || !currentSession) return;

      const quality =
        status === "fuzzy" ? 1 : status === "remember" ? 3 : 5;

      await recordReview(currentCard.id, status, quality);

      cardStatusesRef.current.set(currentCard.id, status);
      setCardStatuses(new Map(cardStatusesRef.current));

      // Next card
      if (currentIndex + 1 >= reviewQueue.length) {
        // Round complete
        await endSession();
        const session = useLearningStore.getState().sessions;
        const lastSession = session[session.length - 1];
        if (lastSession) {
          const avgFlip =
            flipTimestamps.length > 0
              ? flipTimestamps.reduce((a, b) => a + b, 0) /
                flipTimestamps.length
              : 3000;

          // Compute hardest cards from ref (always fresh)
          const latestStatuses = cardStatusesRef.current;
          const hardest = reviewQueue
            .filter((c) => latestStatuses.get(c.id) === "fuzzy")
            .map((c) => ({
              front_text: c.front_text,
              status: latestStatuses.get(c.id) || "fuzzy",
            }));

          setStatsData({
            session: lastSession,
            avgFlipTime: avgFlip,
            hardestCards: hardest.slice(0, 3),
          });
          setShowStats(true);
          onComplete({
            session: lastSession,
            avgFlipTime: avgFlip,
            hardestCards: hardest.slice(0, 3),
          });
        }
        setShowCelebration(true);
        setTimeout(() => setShowCelebration(false), 2000);
      } else {
        setCurrentIndex((prev) => prev + 1);
        setIsFlipped(false);
      }
    },
    [
      currentCard,
      currentSession,
      currentIndex,
      reviewQueue,
      recordReview,
      endSession,
      flipTimestamps,
      onComplete,
    ],
  );

  const toggleStar = useCallback(() => {
    if (!currentCard) return;
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentCard.id)) next.delete(currentCard.id);
      else next.add(currentCard.id);
      return next;
    });
  }, [currentCard]);

  // Not started yet — show setup screen
  if (!isStarted) {
    const dueCount = reviewQueue.length;
    return (
      <motion.div
        className="flex flex-col items-center justify-center py-16"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-6">
          <svg
            className="w-10 h-10 text-amber-600 dark:text-amber-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          快速复习
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
          今日待复习：{dueCount} 张卡片
        </p>

        {/* Daily goal slider */}
        <div className="w-full max-w-xs mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600 dark:text-gray-300">
              每日目标
            </span>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {dailyGoal} 张
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={50}
            step={5}
            value={dailyGoal}
            onChange={(e) => setDailyGoal(Number(e.target.value))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer bg-gray-200 dark:bg-gray-700"
            style={{
              background: `linear-gradient(to right, #f59e0b 0%, #f59e0b ${((dailyGoal - 5) / 45) * 100}%, #e5e7eb ${((dailyGoal - 5) / 45) * 100}%, #e5e7eb 100%)`,
            }}
          />
        </div>

        <button
          onClick={startReview}
          disabled={dueCount === 0}
          className="px-8 py-3 rounded-xl text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {dueCount === 0 ? "暂无待复习卡片" : "开始复习"}
        </button>
      </motion.div>
    );
  }

  // Reviewing
  const progress =
    reviewQueue.length > 0
      ? ((currentIndex + 1) / reviewQueue.length) * 100
      : 0;

  return (
    <div className="flex flex-col items-center">
      {/* Progress header */}
      <div className="w-full max-w-sm mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            今日 {currentIndex + 1}/{reviewQueue.length}
          </span>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            目标 {dailyGoal} 张
          </span>
        </div>
        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-amber-500 rounded-full"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Card */}
      <div className="mb-6">
        {currentCard ? (
          <CardFlip
            card={currentCard}
            chapterTitle={chapterTitle}
            relatedCards={relatedCards}
            onStatus={handleStatus}
            onFlip={(flipped) => {
              setIsFlipped(flipped);
              if (flipped) {
                const now = Date.now();
                if (lastFlipTime.current > 0) {
                  setFlipTimestamps((ts) => [...ts, now - lastFlipTime.current]);
                }
                lastFlipTime.current = now;
              }
            }}
          />
        ) : (
          <div className="flex items-center justify-center w-[320px] h-[450px] text-gray-400 dark:text-gray-500">
            全部复习完成！
          </div>
        )}
      </div>

      {/* Controls */}
      <ReviewControls
        onStatus={handleStatus}
        onFlip={handleFlip}
        isStarred={currentCard ? starredIds.has(currentCard.id) : false}
        onToggleStar={toggleStar}
        disabled={!currentCard}
      />

      {/* Celebration overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="text-4xl font-bold text-indigo-600 dark:text-indigo-400"
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 2, opacity: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
            >
              全部完成！
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats modal */}
      {showStats && statsData && (
        <StudyStats
          session={statsData.session}
          avgFlipTime={statsData.avgFlipTime}
          hardestCards={statsData.hardestCards}
          onContinue={() => {
            setShowStats(false);
            setIsStarted(false);
          }}
          onHome={() => {
            setShowStats(false);
            setIsStarted(false);
          }}
        />
      )}
    </div>
  );
}
