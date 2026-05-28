"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProgressBar } from "@/components/ui";

// ============================================================
// Types
// ============================================================

export type PipelineStage = "parsing" | "generation" | "relation" | "review";

export interface PipelineStageInfo {
  id: PipelineStage;
  label: string;
  description: string;
}

export interface PipelineProgressState {
  currentStage: PipelineStage;
  stageProgress: Record<PipelineStage, number>;
  tokensUsed: number;
  budgetLimit: number;
  cardsGenerated: number;
  totalChapters: number;
  parsedChapters: number;
  passRate: number;
  eta: number; // seconds remaining
  isPaused: boolean;
  isComplete: boolean;
  error: string | null;
}

const STAGES: PipelineStageInfo[] = [
  { id: "parsing", label: "Content Parsing", description: "Extracting text and chapters" },
  { id: "generation", label: "Card Generation", description: "AI creating learning cards" },
  { id: "relation", label: "Relation Analysis", description: "Building concept connections" },
  { id: "review", label: "Quality Review", description: "Adversarial quality check" },
];

const STAGE_ORDER: PipelineStage[] = ["parsing", "generation", "relation", "review"];

interface PipelineProgressProps {
  state: PipelineProgressState;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}

// ============================================================
// Animated Bubble (for generation stage)
// ============================================================

function AgentBubble({
  label,
  index,
  active,
}: {
  label: string;
  index: number;
  active: boolean;
}) {
  return (
    <motion.div
      className="flex flex-col items-center gap-1"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <motion.div
        className={`
          w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold
          ${active ? "bg-indigo-500 text-white" : "bg-gray-200 dark:bg-gray-700 text-muted-foreground"}
        `}
        animate={
          active
            ? {
                scale: [1, 1.15, 1],
                y: [0, -4, 0],
              }
            : {}
        }
        transition={
          active
            ? {
                duration: 1.2,
                repeat: Infinity,
                ease: "easeInOut",
                delay: index * 0.2,
              }
            : {}
        }
      >
        {index + 1}
      </motion.div>
      <span className="text-xs text-muted-foreground truncate max-w-[80px] text-center">
        {label}
      </span>
    </motion.div>
  );
}

// ============================================================
// SVG Connecting Lines (for relation stage)
// ============================================================

function RelationLines({ active, count }: { active: boolean; count: number }) {
  const nodes = Math.min(count, 8);
  const centerX = 150;
  const centerY = 80;

  const nodePositions = Array.from({ length: nodes }, (_, i) => {
    const angle = (i / nodes) * 2 * Math.PI - Math.PI / 2;
    return {
      x: centerX + Math.cos(angle) * 55,
      y: centerY + Math.sin(angle) * 55,
    };
  });

  const pairs: [number, number][] = [];
  for (let i = 0; i < nodes; i++) {
    for (let j = i + 1; j < Math.min(i + 3, nodes); j++) {
      pairs.push([i, j]);
    }
  }

  return (
    <svg width="300" height="160" viewBox="0 0 300 160">
      {/* Lines */}
      {pairs.map(([a, b], idx) => (
        <motion.line
          key={`${a}-${b}`}
          x1={nodePositions[a].x}
          y1={nodePositions[a].y}
          x2={nodePositions[b].x}
          y2={nodePositions[b].y}
          stroke="#4f46e5"
          strokeWidth={1.5}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={
            active
              ? {
                  pathLength: [0, 1],
                  opacity: [0, 0.6],
                }
              : {}
          }
          transition={
            active
              ? {
                  duration: 1,
                  delay: idx * 0.15,
                  repeat: Infinity,
                  repeatDelay: 2,
                }
              : {}
          }
        />
      ))}
      {/* Nodes */}
      {nodePositions.map((pos, i) => (
        <motion.circle
          key={i}
          cx={pos.x}
          cy={pos.y}
          r={6}
          fill={active ? "#4f46e5" : "#9ca3af"}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: i * 0.1 }}
        />
      ))}
    </svg>
  );
}

// ============================================================
// Stage Indicator
// ============================================================

function StageIndicator({
  stage,
  progress,
  isActive,
  isComplete,
}: {
  stage: PipelineStageInfo;
  progress: number;
  isActive: boolean;
  isComplete: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`
          w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
          transition-colors duration-300
          ${
            isComplete
              ? "bg-emerald-500 text-white"
              : isActive
                ? "bg-indigo-500 text-white ring-4 ring-indigo-100 dark:ring-indigo-900"
                : "bg-gray-200 dark:bg-gray-700 text-muted-foreground"
          }
        `}
      >
        {isComplete ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <span>{STAGE_ORDER.indexOf(stage.id) + 1}</span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${isActive || isComplete ? "text-foreground" : "text-muted-foreground"}`}>
          {stage.label}
        </p>
        {isActive && (
          <p className="text-xs text-muted-foreground">{stage.description}</p>
        )}
      </div>
      {isActive && (
        <span className="text-sm font-mono text-indigo-600 dark:text-indigo-400">
          {Math.round(progress)}%
        </span>
      )}
      {isComplete && (
        <span className="text-sm font-mono text-emerald-600 dark:text-emerald-400">
          Done
        </span>
      )}
    </div>
  );
}

// ============================================================
// Main PipelineProgress Component
// ============================================================

export default function PipelineProgress({
  state,
  onPause,
  onResume,
  onCancel,
}: PipelineProgressProps) {
  const currentStageIdx = STAGE_ORDER.indexOf(state.currentStage);

  const formatETA = (seconds: number) => {
    if (seconds <= 0) return "--";
    if (seconds < 60) return `~${Math.round(seconds)}s`;
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return `~${mins}m ${secs}s`;
  };

  const formatTokens = (t: number) => {
    if (t >= 1000000) return `${(t / 1000000).toFixed(1)}M`;
    if (t >= 1000) return `${(t / 1000).toFixed(1)}K`;
    return String(t);
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {/* 4-Stage Vertical Pipeline */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 space-y-1">
        {STAGES.map((stage, idx) => {
          const isActive = state.currentStage === stage.id;
          const isComplete = STAGE_ORDER.indexOf(state.currentStage) > idx || state.isComplete;

          return (
            <React.Fragment key={stage.id}>
              <StageIndicator
                stage={stage}
                progress={state.stageProgress[stage.id]}
                isActive={isActive}
                isComplete={isComplete}
              />

              {/* Active stage detail */}
              <AnimatePresence>
                {isActive && !state.isComplete && (
                  <motion.div
                    className="ml-11 mt-2 mb-3"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* Stage 1: Parsing - progress bar */}
                    {stage.id === "parsing" && (
                      <div className="space-y-2">
                        <ProgressBar
                          progress={state.stageProgress.parsing}
                          color="bg-indigo-500"
                          height={6}
                        />
                        <p className="text-xs text-muted-foreground">
                          Parsed {state.parsedChapters} / {state.totalChapters} chapters
                        </p>
                      </div>
                    )}

                    {/* Stage 2: Generation - animated bubbles */}
                    {stage.id === "generation" && (
                      <div className="flex flex-wrap gap-3 mt-1">
                        {Array.from({ length: Math.min(state.totalChapters, 6) }, (_, i) => (
                          <AgentBubble
                            key={i}
                            label={`Ch. ${i + 1}`}
                            index={i}
                            active={state.stageProgress.generation > (i / state.totalChapters) * 100}
                          />
                        ))}
                        {state.totalChapters > 6 && (
                          <div className="flex items-center text-xs text-muted-foreground">
                            +{state.totalChapters - 6} more
                          </div>
                        )}
                      </div>
                    )}

                    {/* Stage 3: Relation - SVG connecting lines */}
                    {stage.id === "relation" && (
                      <div className="flex justify-center py-2">
                        <RelationLines
                          active={true}
                          count={Math.min(state.cardsGenerated, 8)}
                        />
                      </div>
                    )}

                    {/* Stage 4: Review - pass rate */}
                    {stage.id === "review" && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <ProgressBar
                              progress={state.passRate}
                              color={state.passRate < 80 ? "bg-amber-500" : "bg-emerald-500"}
                              height={8}
                            />
                          </div>
                          <span
                            className={`text-lg font-bold font-mono ${
                              state.passRate < 80
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {Math.round(state.passRate)}%
                          </span>
                        </div>
                        {state.passRate < 100 && (
                          <p className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            Some cards flagged for review (highlighted in results)
                          </p>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Connector line between stages */}
              {idx < STAGES.length - 1 && (
                <div
                  className={`ml-[15px] w-0.5 h-4 transition-colors duration-300 ${
                    isComplete ? "bg-emerald-400" : "bg-gray-200 dark:bg-gray-700"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Bottom Stats Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Token counter */}
          <div className="flex items-center gap-2 text-sm">
            <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="text-muted-foreground">Tokens:</span>
            <span className="font-mono font-medium text-foreground">
              {formatTokens(state.tokensUsed)} / {formatTokens(state.budgetLimit)}
            </span>
          </div>

          {/* Cards generated */}
          <div className="flex items-center gap-2 text-sm">
            <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <span className="font-mono font-medium text-foreground">{state.cardsGenerated}</span>
            <span className="text-muted-foreground">cards</span>
          </div>

          {/* ETA */}
          <div className="flex items-center gap-2 text-sm">
            <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-muted-foreground">ETA:</span>
            <span className="font-mono font-medium text-foreground">{formatETA(state.eta)}</span>
          </div>
        </div>

        {/* Budget progress bar */}
        <div className="mt-3">
          <ProgressBar
            progress={(state.tokensUsed / state.budgetLimit) * 100}
            color={
              state.tokensUsed / state.budgetLimit > 0.9
                ? "bg-red-500"
                : state.tokensUsed / state.budgetLimit > 0.7
                  ? "bg-amber-500"
                  : "bg-indigo-500"
            }
            height={4}
          />
        </div>
      </div>

      {/* Action buttons */}
      {!state.isComplete && (
        <div className="flex items-center justify-center gap-3">
          <motion.button
            type="button"
            onClick={state.isPaused ? onResume : onPause}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-foreground hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {state.isPaused ? (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                Resume
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Pause
              </>
            )}
          </motion.button>
          <motion.button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 bg-white dark:bg-gray-800 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Cancel
          </motion.button>
        </div>
      )}
    </div>
  );
}
