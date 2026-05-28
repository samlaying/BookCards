"use client";

import React, { useCallback, useState } from "react";
import { motion } from "framer-motion";
import type { LearningStatus } from "@/lib/types";

// ============================================================
// ReviewControls — Bottom action bar with keyboard shortcuts
// ============================================================

interface ReviewControlsProps {
  onStatus: (status: LearningStatus) => void;
  onFlip: () => void;
  isStarred: boolean;
  onToggleStar: () => void;
  disabled?: boolean;
}

interface ActionButton {
  status: LearningStatus;
  label: string;
  shortcut: string;
  shortcutKey: string;
  color: string;
  activeColor: string;
  icon: React.ReactNode;
}

const actions: ActionButton[] = [
  {
    status: "fuzzy",
    label: "模糊",
    shortcut: "←",
    shortcutKey: "ArrowLeft",
    color: "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700",
    activeColor: "bg-amber-500 text-white border-amber-500",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
      </svg>
    ),
  },
  {
    status: "remember",
    label: "记住",
    shortcut: "→",
    shortcutKey: "ArrowRight",
    color: "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700",
    activeColor: "bg-emerald-500 text-white border-emerald-500",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
      </svg>
    ),
  },
  {
    status: "mastered",
    label: "精通",
    shortcut: "↑",
    shortcutKey: "ArrowUp",
    color: "bg-indigo-100 text-indigo-700 border-indigo-300 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700",
    activeColor: "bg-indigo-500 text-white border-indigo-500",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
      </svg>
    ),
  },
];

export default function ReviewControls({
  onStatus,
  onFlip,
  isStarred,
  onToggleStar,
  disabled = false,
}: ReviewControlsProps) {
  const [pressingKey, setPressingKey] = useState<string | null>(null);

  // Register keyboard listener
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (disabled) return;

      // Ignore if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          setPressingKey("fuzzy");
          setTimeout(() => setPressingKey(null), 150);
          onStatus("fuzzy");
          break;
        case "ArrowRight":
          e.preventDefault();
          setPressingKey("remember");
          setTimeout(() => setPressingKey(null), 150);
          onStatus("remember");
          break;
        case "ArrowUp":
          e.preventDefault();
          setPressingKey("mastered");
          setTimeout(() => setPressingKey(null), 150);
          onStatus("mastered");
          break;
        case " ":
          e.preventDefault();
          onFlip();
          break;
        case "s":
        case "S":
          e.preventDefault();
          onToggleStar();
          break;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [disabled, onStatus, onFlip, onToggleStar]);

  const handlePress = useCallback(
    (status: LearningStatus) => {
      if (disabled) return;
      setPressingKey(status);
      setTimeout(() => setPressingKey(null), 150);
      onStatus(status);
    },
    [disabled, onStatus],
  );

  return (
    <div className="flex items-center justify-center gap-3 py-4">
      {actions.map((action) => {
        const isPressed = pressingKey === action.status;
        return (
          <motion.button
            key={action.status}
            className={`
              relative flex flex-col items-center gap-1 px-5 py-3 rounded-xl border-2 font-medium text-sm
              transition-colors duration-150
              ${isPressed ? action.activeColor : action.color}
              ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
            `}
            animate={isPressed ? { scale: 0.92 } : { scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            onClick={() => handlePress(action.status)}
            disabled={disabled}
          >
            <span className="flex items-center gap-1.5">
              {action.icon}
              {action.label}
            </span>
            <span className="text-[10px] opacity-60 font-mono">
              {action.shortcut}
            </span>
          </motion.button>
        );
      })}

      {/* Star toggle */}
      <motion.button
        className={`
          relative flex flex-col items-center gap-1 px-4 py-3 rounded-xl border-2 font-medium text-sm
          transition-colors duration-150 cursor-pointer
          ${
            isStarred
              ? "bg-yellow-100 text-yellow-600 border-yellow-400 dark:bg-yellow-900/40 dark:text-yellow-300 dark:border-yellow-600"
              : "bg-gray-100 text-gray-400 border-gray-200 dark:bg-gray-800 dark:text-gray-500 dark:border-gray-600"
          }
        `}
        animate={isStarred ? { scale: [1, 1.15, 1] } : { scale: 1 }}
        transition={{ duration: 0.3 }}
        onClick={() => {
          if (!disabled) onToggleStar();
        }}
        disabled={disabled}
      >
        <span className="flex items-center gap-1.5">
          {isStarred ? (
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          )}
          收藏
        </span>
        <span className="text-[10px] opacity-60 font-mono">S</span>
      </motion.button>

      {/* Flip hint */}
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
        <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
          Space 翻转
        </span>
      </div>
    </div>
  );
}
