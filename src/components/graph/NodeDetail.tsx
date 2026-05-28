"use client";

import React, { useEffect, useCallback } from "react";
import type { Card, LearningRecord, LearningStatus, CardType } from "@/lib/types";
import { CARD_TYPE_LABELS, LEARNING_STATUS_LABELS } from "@/lib/types";
import { Badge } from "@/components/ui/index";

// --------------- Status color map ---------------

type BadgeColor = "default" | "primary" | "success" | "warning" | "danger" | "info";

const STATUS_COLORS: Record<LearningStatus, BadgeColor> = {
  new: "default",
  fuzzy: "warning",
  remember: "info",
  mastered: "success",
};

const TYPE_COLORS: Record<CardType, BadgeColor> = {
  concept: "primary",
  qa: "info",
  relation: "success",
  quote: "warning",
  application: "danger",
};

interface NodeDetailProps {
  card: Card;
  relatedCards: Card[];
  learningRecord: LearningRecord | null;
  chapters: { id: string; title: string }[];
  onClose: () => void;
  onCardClick: (cardId: string) => void;
  onEdit?: (cardId: string) => void;
}

export default function NodeDetail({
  card,
  relatedCards,
  learningRecord,
  chapters,
  onClose,
  onCardClick,
  onEdit,
}: NodeDetailProps) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const chapterTitle = chapters.find((c) => c.id === card.chapter_id)?.title ?? "未知章节";

  const status: LearningStatus = learningRecord?.status ?? "new";

  const formatDate = useCallback((isoStr: string | null) => {
    if (!isoStr) return "未复习";
    const d = new Date(isoStr);
    return d.toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  return (
    <div
      className="h-full w-80 bg-surface border-l border-border flex flex-col animate-slide-in-right"
      style={{ minWidth: 320 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-shrink-0">
        <h3 className="text-sm font-semibold text-foreground truncate">卡片详情</h3>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Title */}
        <div>
          <h2 className="text-base font-bold text-foreground leading-snug">
            {card.front_text}
          </h2>
        </div>

        {/* Type badge */}
        <div className="flex items-center gap-2">
          <Badge color={TYPE_COLORS[card.type]}>
            {CARD_TYPE_LABELS[card.type]}
          </Badge>
        </div>

        {/* Content: Front + Back */}
        <div className="space-y-3">
          <div>
            <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
              正面
            </h4>
            <div className="text-sm text-foreground bg-background rounded-lg p-3 border border-border">
              {card.front_text}
            </div>
          </div>
          <div>
            <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
              背面
            </h4>
            <div className="text-sm text-foreground bg-background rounded-lg p-3 border border-border">
              {card.back_text}
            </div>
          </div>
        </div>

        {/* Tags */}
        {card.tags.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
              标签
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {card.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Chapter source */}
        <div>
          <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
            来源章节
          </h4>
          <p className="text-sm text-foreground">{chapterTitle}</p>
          {card.source_page > 0 && (
            <p className="text-xs text-muted mt-0.5">第 {card.source_page} 页</p>
          )}
        </div>

        {/* Learning status */}
        <div>
          <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
            学习状态
          </h4>
          <div className="flex items-center gap-2">
            <Badge color={STATUS_COLORS[status]}>
              {LEARNING_STATUS_LABELS[status]}
            </Badge>
          </div>
          <div className="mt-2 text-xs text-muted space-y-0.5">
            {learningRecord && (
              <>
                <p>复习次数: {learningRecord.review_count}</p>
                <p>
                  上次复习: {formatDate(learningRecord.last_reviewed_at)}
                </p>
                <p>
                  下次复习: {formatDate(learningRecord.next_review_date)}
                </p>
              </>
            )}
            {!learningRecord && <p>尚未学习</p>}
          </div>
        </div>

        {/* Related cards */}
        {relatedCards.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
              关联卡片 ({relatedCards.length})
            </h4>
            <div className="space-y-1">
              {relatedCards.map((rc) => (
                <button
                  key={rc.id}
                  onClick={() => onCardClick(rc.id)}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm bg-background border border-border hover:bg-surface-hover hover:border-primary/30 transition-colors"
                >
                  <div className="text-foreground truncate">{rc.front_text}</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Badge color={TYPE_COLORS[rc.type]}>{CARD_TYPE_LABELS[rc.type]}</Badge>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer with edit button */}
      {onEdit && (
        <div className="px-4 py-3 border-t border-border flex-shrink-0">
          <button
            onClick={() => onEdit(card.id)}
            className="w-full px-4 py-2 text-sm font-medium rounded-lg bg-primary text-white hover:bg-primary-dark transition-colors"
          >
            编辑卡片
          </button>
        </div>
      )}
    </div>
  );
}
