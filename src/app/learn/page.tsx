"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { useLearningStore, useCardStore, useBookStore } from "@/stores";
import type { Card, LearningStatus, StudySession } from "@/lib/types";
import { getDueCards, getNewCardsForToday, getReviewPriority } from "@/lib/sm2";
import CardFlip from "@/components/learn/CardFlip";
import ReviewControls from "@/components/learn/ReviewControls";
import QuickReview from "@/components/learn/QuickReview";
import RandomQuiz from "@/components/learn/RandomQuiz";

const StudyStats = dynamic(() => import("@/components/learn/StudyStats"), {
  ssr: false,
  loading: () => <div className="h-48 animate-pulse bg-muted rounded-xl" />,
});

// ============================================================
// Learn Page — Tabs: Flip mode, Quick Review, Random Quiz
// ============================================================

type TabId = "flip" | "review" | "quiz";

interface TabDef {
  id: TabId;
  label: string;
  icon: React.ReactNode;
}

const tabs: TabDef[] = [
  {
    id: "flip",
    label: "翻卡模式",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>
    ),
  },
  {
    id: "review",
    label: "快速复习",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: "quiz",
    label: "随机抽检",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
      </svg>
    ),
  },
];

export default function LearnPage() {
  const [activeTab, setActiveTab] = useState<TabId>("flip");

  const { records, currentSession, startSession, recordReview, endSession, fetchRecords } =
    useLearningStore();
  const { cards, fetchCards } = useCardStore();
  const { books, fetchBooks } = useBookStore();

  // Flip mode state
  const [studyQueue, setStudyQueue] = useState<Card[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [flipTimestamps, setFlipTimestamps] = useState<number[]>([]);
  const [cardStatuses, setCardStatuses] = useState<Map<string, LearningStatus>>(
    new Map(),
  );
  const [showStats, setShowStats] = useState(false);
  const [statsData, setStatsData] = useState<{
    session: StudySession;
    avgFlipTime: number;
    hardestCards: { front_text: string; status: string }[];
  } | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const cardStatusesRef = useRef<Map<string, LearningStatus>>(new Map());

  // Load data on mount
  useEffect(() => {
    fetchBooks();
    fetchCards();
    fetchRecords("user-1");
  }, [fetchBooks, fetchCards, fetchRecords]);

  // Build study queue: due cards first, then new cards to fill
  useEffect(() => {
    if (cards.length === 0) return;

    const cardMap = new Map(cards.map((c) => [c.id, c]));
    const dueRecords = getDueCards(records);
    const newRecords = getNewCardsForToday(records, 20);

    const dueCards = dueRecords
      .map((r) => cardMap.get(r.card_id))
      .filter((c): c is Card => c !== undefined);

    const newCards = newRecords
      .map((r) => cardMap.get(r.card_id))
      .filter((c): c is Card => c !== undefined);

    // Combine due + new, up to 20 cards
    const combined = [...dueCards, ...newCards].slice(0, 20);

    // If no due/new, just use all cards (for demo purposes)
    if (combined.length === 0 && cards.length > 0) {
      setStudyQueue(cards.slice(0, 20));
    } else {
      setStudyQueue(combined);
    }
  }, [cards, records]);

  // Start session on first card display
  useEffect(() => {
    if (activeTab === "flip" && studyQueue.length > 0 && !currentSession) {
      startSession("user-1");
    }
  }, [activeTab, studyQueue, currentSession, startSession]);

  const currentCard = studyQueue[currentIndex] ?? null;

  const relatedCards = currentCard
    ? currentCard.relation_ids
        .map((rid) => cards.find((c) => c.id === rid))
        .filter((c): c is Card => c !== undefined)
    : [];

  const handleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  const handleFlipStatus = async (status: LearningStatus) => {
    if (!currentCard || !currentSession) return;

    const quality =
      status === "fuzzy" ? 1 : status === "remember" ? 3 : 5;

    await recordReview(currentCard.id, status, quality);

    cardStatusesRef.current.set(currentCard.id, status);
    setCardStatuses(new Map(cardStatusesRef.current));

    // Next card or finish round
    if (currentIndex + 1 >= studyQueue.length) {
      await endSession();
      const session = useLearningStore.getState().sessions;
      const lastSession = session[session.length - 1];
      if (lastSession) {
        const avgFlip =
          flipTimestamps.length > 0
            ? flipTimestamps.reduce((a, b) => a + b, 0) /
              flipTimestamps.length
            : 3000;

        const latestStatuses = cardStatusesRef.current;
        const hardest = studyQueue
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
      }
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 2000);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
    }
  };

  const toggleStar = () => {
    if (!currentCard) return;
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentCard.id)) next.delete(currentCard.id);
      else next.add(currentCard.id);
      return next;
    });
  };

  const handleQuizOrReviewComplete = (
    _data: {
      session: StudySession;
      avgFlipTime: number;
      hardestCards: { front_text: string; status: string }[];
    },
  ) => {
    // Stats are shown within the component itself
  };

  // ---- Animated tab underline ----
  const activeIndex = tabs.findIndex((t) => t.id === activeTab);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 pt-6 pb-0">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
            学习中心
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            翻卡学习、间隔复习、随机抽检
          </p>

          {/* Tabs */}
          <div className="relative">
            <div className="flex gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={`
                    relative px-4 py-2.5 text-sm font-medium transition-colors
                    ${
                      tab.id === activeTab
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                    }
                  `}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span className="flex items-center gap-2">
                    {tab.icon}
                    {tab.label}
                  </span>
                </button>
              ))}
            </div>
            {/* Animated underline */}
            <motion.div
              className="absolute bottom-0 h-0.5 bg-indigo-600 dark:bg-indigo-400"
              layout
              transition={{ type: "spring", damping: 30, stiffness: 400 }}
              style={{
                width: tabs.length > 0 ? `${100 / tabs.length}%` : "0%",
                left: `${(activeIndex >= 0 ? activeIndex : 0) * (100 / Math.max(tabs.length, 1))}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Content area */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {/* ---- Flip Mode ---- */}
          {activeTab === "flip" && (
            <motion.div
              key="flip"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center"
            >
              {studyQueue.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mb-4">
                    <svg
                      className="w-10 h-10 text-gray-400 dark:text-gray-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-600 dark:text-gray-300 mb-2">
                    暂无学习卡片
                  </h3>
                  <p className="text-sm text-gray-400 dark:text-gray-500">
                    上传一本书并拆解后即可开始学习
                  </p>
                </div>
              ) : (
                <>
                  {/* Progress counter */}
                  <div className="w-full max-w-sm mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {currentIndex + 1} / {studyQueue.length}
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {studyQueue.length} 张卡片
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-indigo-500 rounded-full"
                        animate={{
                          width: `${((currentIndex + 1) / studyQueue.length) * 100}%`,
                        }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>

                  {/* Card */}
                  <div className="mb-6">
                    {currentCard ? (
                      <CardFlip
                        card={currentCard}
                        relatedCards={relatedCards}
                        onStatus={handleFlipStatus}
                        onFlip={(flipped) => setIsFlipped(flipped)}
                      />
                    ) : (
                      <div className="flex items-center justify-center w-[320px] h-[450px] text-gray-400 dark:text-gray-500">
                        全部完成！
                      </div>
                    )}
                  </div>

                  {/* Controls */}
                  <ReviewControls
                    onStatus={handleFlipStatus}
                    onFlip={handleFlip}
                    isStarred={currentCard ? starredIds.has(currentCard.id) : false}
                    onToggleStar={toggleStar}
                    disabled={!currentCard}
                  />
                </>
              )}
            </motion.div>
          )}

          {/* ---- Quick Review ---- */}
          {activeTab === "review" && (
            <motion.div
              key="review"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <QuickReview onComplete={handleQuizOrReviewComplete} />
            </motion.div>
          )}

          {/* ---- Random Quiz ---- */}
          {activeTab === "quiz" && (
            <motion.div
              key="quiz"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <RandomQuiz onComplete={handleQuizOrReviewComplete} />
            </motion.div>
          )}
        </AnimatePresence>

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

        {/* Stats modal for flip mode */}
        {showStats && statsData && (
          <StudyStats
            session={statsData.session}
            avgFlipTime={statsData.avgFlipTime}
            hardestCards={statsData.hardestCards}
            onContinue={() => {
              setShowStats(false);
              setCurrentIndex(0);
              setIsFlipped(false);
              setCardStatuses(new Map());
              setFlipTimestamps([]);
              startSession("user-1");
            }}
            onHome={() => {
              setShowStats(false);
              setCurrentIndex(0);
              setIsFlipped(false);
              setCardStatuses(new Map());
              setFlipTimestamps([]);
            }}
          />
        )}
      </div>
    </div>
  );
}
