"use client";

import React, { useState, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCardStore, useLearningStore, useBookStore } from "@/stores";
import type { Card, LearningStatus, StudySession } from "@/lib/types";
import CardFlip from "./CardFlip";
import ReviewControls from "./ReviewControls";
import StudyStats from "./StudyStats";

// ============================================================
// RandomQuiz — Random 10-card quiz from learned pool
// ============================================================

type QuizRange = "all" | "fuzzy" | string; // string = bookId

interface QuizResult {
  session: StudySession;
  avgFlipTime: number;
  hardestCards: { front_text: string; status: LearningStatus }[];
}

interface RandomQuizProps {
  onComplete: (result: QuizResult) => void;
}

export default function RandomQuiz({ onComplete }: RandomQuizProps) {
  const { cards } = useCardStore();
  const { records, startSession, recordReview, endSession, currentSession } =
    useLearningStore();
  const { books } = useBookStore();

  const [quizRange, setQuizRange] = useState<QuizRange>("all");
  const [isStarted, setIsStarted] = useState(false);
  const [quizCards, setQuizCards] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [flipTimes, setFlipTimes] = useState<number[]>([]);
  const [cardStatuses, setCardStatuses] = useState<
    Map<string, LearningStatus>
  >(new Map());
  const [startTime, setStartTime] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [statsData, setStatsData] = useState<QuizResult | null>(null);

  const cardStatusesRef = useRef<Map<string, LearningStatus>>(new Map());

  // Build quiz pool
  const learnedCardIds = useMemo(() => {
    return new Set(
      records
        .filter((r) => r.status !== "new" && r.review_count > 0)
        .map((r) => r.card_id),
    );
  }, [records]);

  const getQuizPool = useCallback((): Card[] => {
    let pool = cards.filter((c) => learnedCardIds.has(c.id));

    if (quizRange === "fuzzy") {
      const fuzzyIds = new Set(
        records.filter((r) => r.status === "fuzzy").map((r) => r.card_id),
      );
      pool = pool.filter((c) => fuzzyIds.has(c.id));
    } else if (quizRange !== "all") {
      // book ID
      pool = pool.filter((c) => c.book_id === quizRange);
    }

    return pool;
  }, [cards, learnedCardIds, quizRange, records]);

  const shuffleAndPick = useCallback(
    (pool: Card[], count: number): Card[] => {
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, count);
    },
    [],
  );

  const startQuiz = useCallback(() => {
    const pool = getQuizPool();
    if (pool.length === 0) return;

    const picked = shuffleAndPick(pool, 10);
    setQuizCards(picked);
    setCurrentIndex(0);
    setIsRevealed(false);
    setIsFlipped(false);
    setFlipTimes([]);
    setCardStatuses(new Map());
    setStarredIds(new Set());
    setStartTime(Date.now());
    startSession("user-1");
    setIsStarted(true);
  }, [getQuizPool, shuffleAndPick, startSession]);

  const currentCard = quizCards[currentIndex] ?? null;
  const relatedCards = currentCard
    ? currentCard.relation_ids
        .map((rid) => cards.find((c) => c.id === rid))
        .filter((c): c is Card => c !== undefined)
    : [];

  const handleReveal = useCallback(() => {
    setIsRevealed(true);
  }, []);

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleStatus = useCallback(
    async (status: LearningStatus) => {
      if (!currentCard || !currentSession) return;

      const quality =
        status === "fuzzy" ? 1 : status === "remember" ? 3 : 5;

      await recordReview(currentCard.id, status, quality);

      cardStatusesRef.current.set(currentCard.id, status);
      setCardStatuses(new Map(cardStatusesRef.current));

      // Next card or finish
      if (currentIndex + 1 >= quizCards.length) {
        await endSession();
        const session = useLearningStore.getState().sessions;
        const lastSession = session[session.length - 1];

        const elapsed = Date.now() - startTime;
        const avgFlip =
          flipTimes.length > 0
            ? flipTimes.reduce((a, b) => a + b, 0) / flipTimes.length
            : elapsed / quizCards.length;

        const latestStatuses = cardStatusesRef.current;
        const hardest = quizCards
          .filter((c) => latestStatuses.get(c.id) === "fuzzy")
          .map((c) => ({
            front_text: c.front_text,
            status: latestStatuses.get(c.id) || "fuzzy" as const,
          }));

        if (lastSession) {
          const data: QuizResult = {
            session: lastSession,
            avgFlipTime: avgFlip,
            hardestCards: hardest.slice(0, 3),
          };
          setStatsData(data);
          setShowResults(true);
          onComplete(data);
        }
      } else {
        setCurrentIndex((prev) => prev + 1);
        setIsRevealed(false);
        setIsFlipped(false);
      }
    },
    [
      currentCard,
      currentSession,
      currentIndex,
      quizCards,
      recordReview,
      endSession,
      startTime,
      flipTimes,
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

  // ---- Setup screen ----
  if (!isStarted) {
    const pool = getQuizPool();
    return (
      <motion.div
        className="flex flex-col items-center justify-center py-16"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="w-20 h-20 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-6">
          <svg
            className="w-10 h-10 text-indigo-600 dark:text-indigo-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z"
            />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          随机抽检
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          从 {pool.length} 张已学卡片中随机抽取 10 张
        </p>

        {/* Range selector */}
        <div className="w-full max-w-xs mb-6">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
            抽检范围
          </label>
          <select
            value={quizRange}
            onChange={(e) => setQuizRange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">全部已学</option>
            <option value="fuzzy">仅模糊标记</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={startQuiz}
          disabled={pool.length === 0}
          className="px-8 py-3 rounded-xl text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {pool.length === 0 ? "暂无已学卡片" : "开始抽检"}
        </button>
      </motion.div>
    );
  }

  // ---- Quiz in progress ----
  const progress =
    quizCards.length > 0
      ? ((currentIndex + 1) / quizCards.length) * 100
      : 0;

  const correctCount = Array.from(cardStatuses.values()).filter(
    (s) => s === "remember" || s === "mastered",
  ).length;

  return (
    <div className="flex flex-col items-center">
      {/* Progress header */}
      <div className="w-full max-w-sm mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            抽检 {currentIndex + 1}/{quizCards.length}
          </span>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            正确 {correctCount}
          </span>
        </div>
        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-indigo-500 rounded-full"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Keyword-only hint or card */}
      {!isRevealed && currentCard ? (
        <motion.div
          key={`keywords-${currentCard.id}`}
          className="w-[320px] h-[450px] rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl p-6 flex flex-col items-center justify-center cursor-pointer"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          onClick={handleReveal}
        >
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-6">
            关键词提示
          </p>
          <div className="flex flex-wrap gap-2 justify-center mb-8">
            {currentCard.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200 dark:border-amber-700"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            先在脑中回忆，然后点击翻牌
          </p>
        </motion.div>
      ) : currentCard ? (
        <CardFlip
          card={currentCard}
          relatedCards={relatedCards}
          onStatus={handleStatus}
          onFlip={handleFlip}
        />
      ) : null}

      {/* Controls */}
      <div className="mt-6">
        {isRevealed ? (
          <ReviewControls
            onStatus={handleStatus}
            onFlip={handleFlip}
            isStarred={currentCard ? starredIds.has(currentCard.id) : false}
            onToggleStar={toggleStar}
            disabled={!currentCard}
          />
        ) : (
          <button
            onClick={handleReveal}
            className="px-8 py-3 rounded-xl text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            翻牌验证
          </button>
        )}
      </div>

      {/* Results modal */}
      {showResults && statsData && (
        <StudyStats
          session={statsData.session}
          avgFlipTime={statsData.avgFlipTime}
          hardestCards={statsData.hardestCards}
          onContinue={() => {
            setShowResults(false);
            setIsStarted(false);
          }}
          onHome={() => {
            setShowResults(false);
            setIsStarted(false);
          }}
        />
      )}
    </div>
  );
}
