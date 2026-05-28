"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Card, LearningStatus } from "@/lib/types";

// ============================================================
// CardFlip — 3D flip card with swipe animations
// ============================================================

interface CardFlipProps {
  card: Card;
  chapterTitle?: string;
  relatedCards?: Card[];
  onStatus: (status: LearningStatus) => void;
  onFlip?: (isFlipped: boolean) => void;
}

type SwipeDirection = "fuzzy" | "remember" | "mastered" | null;

const springConfig = { stiffness: 200, damping: 20 };

const swipeVariants: Record<string, { x?: number; y?: number; opacity: number; transition: { duration: number; ease: "easeOut" } }> = {
  fuzzy: {
    x: -400,
    opacity: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
  remember: {
    x: 400,
    opacity: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
  mastered: {
    y: -400,
    opacity: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

const swipeOverlayColors: Record<string, string> = {
  fuzzy: "bg-amber-400/30",
  remember: "bg-emerald-400/30",
  mastered: "bg-indigo-400/30",
};

export default function CardFlip({
  card,
  chapterTitle,
  relatedCards,
  onStatus,
  onFlip,
}: CardFlipProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [swipeDir, setSwipeDir] = useState<SwipeDirection>(null);

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => {
      const next = !prev;
      onFlip?.(next);
      return next;
    });
  }, [onFlip]);

  const handleStatus = useCallback(
    (status: LearningStatus) => {
      setSwipeDir(status as SwipeDirection);
      // Wait for exit animation, then reset
      setTimeout(() => {
        onStatus(status);
        setIsFlipped(false);
        setSwipeDir(null);
        onFlip?.(false);
      }, 350);
    },
    [onStatus, onFlip],
  );

  // Expose handleStatus and handleFlip via ref-like pattern
  // Parent can use the imperative handle below
  React.useEffect(() => {
    // Store handlers on window for keyboard integration
    (window as unknown as Record<string, unknown>).__cardFlipHandlers = {
      flip: handleFlip,
      fuzzy: () => handleStatus("fuzzy"),
      remember: () => handleStatus("remember"),
      mastered: () => handleStatus("mastered"),
    };
    return () => {
      delete (window as unknown as Record<string, unknown>).__cardFlipHandlers;
    };
  }, [handleFlip, handleStatus]);

  if (!card) return null;

  return (
    <div className="flex items-center justify-center" style={{ perspective: 1000 }}>
      <AnimatePresence mode="wait">
        {!swipeDir ? (
          <motion.div
            key={card.id}
            className="relative cursor-pointer select-none"
            style={{ width: 320, height: 450 }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.25 }}
          >
            {/* Color overlay during swipe-out (visible on the frame before exit) */}
            <motion.div
              className="absolute inset-0 rounded-2xl z-10 pointer-events-none"
              animate={
                swipeDir
                  ? { opacity: 1 }
                  : { opacity: 0 }
              }
              style={{ borderRadius: 16 }}
            />

            <motion.div
              className="w-full h-full"
              style={{ transformStyle: "preserve-3d" }}
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ type: "spring", ...springConfig }}
              onClick={handleFlip}
            >
              {/* ---- Front ---- */}
              <div
                className="absolute inset-0 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl p-6 flex flex-col"
                style={{ backfaceVisibility: "hidden" }}
              >
                {/* Type badge */}
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                    {card.type === "concept"
                      ? "概念卡"
                      : card.type === "qa"
                        ? "问答卡"
                        : card.type === "relation"
                          ? "关联卡"
                          : card.type === "quote"
                            ? "金句卡"
                            : "应用卡"}
                  </span>
                  {chapterTitle && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                      {chapterTitle}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex-1 leading-relaxed">
                  {card.front_text}
                </h3>

                {/* Keyword tags */}
                <div className="flex flex-wrap gap-2 mt-4">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200 dark:border-amber-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Flip hint */}
                <p className="text-xs text-gray-400 dark:text-gray-500 text-center mt-4">
                  点击或按空格键翻转
                </p>
              </div>

              {/* ---- Back ---- */}
              <div
                className="absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-50 to-white dark:from-gray-800 dark:to-gray-900 border border-indigo-200 dark:border-indigo-700 shadow-xl p-6 flex flex-col overflow-y-auto"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                {/* Explanation */}
                <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed flex-1">
                  {card.back_text}
                </p>

                {/* Source page */}
                {card.source_page > 0 && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-3">
                    P.{card.source_page}
                  </p>
                )}

                {/* Related cards */}
                {relatedCards && relatedCards.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-indigo-100 dark:border-indigo-800">
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-2">
                      关联卡片
                    </p>
                    {relatedCards.map((rc) => (
                      <p
                        key={rc.id}
                        className="text-xs text-gray-500 dark:text-gray-400 truncate mb-1"
                      >
                        {rc.front_text}
                      </p>
                    ))}
                  </div>
                )}

                {/* Flip hint */}
                <p className="text-xs text-gray-400 dark:text-gray-500 text-center mt-3">
                  点击翻回正面
                </p>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key={`${card.id}-exit`}
            className="relative rounded-2xl overflow-hidden"
            style={{ width: 320, height: 450 }}
            initial={{ opacity: 1, scale: 1 }}
            animate={swipeVariants[swipeDir]}
          >
            {/* Color overlay */}
            <div
              className={`absolute inset-0 ${swipeOverlayColors[swipeDir]} z-10`}
            />
            <div className="w-full h-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
