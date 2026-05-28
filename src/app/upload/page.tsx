"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import DropZone from "@/components/upload/DropZone";
import BookMetadataForm, { type BookMetadata } from "@/components/upload/BookMetadataForm";
import DecomposeConfigPanel from "@/components/upload/DecomposeConfig";
import PipelineProgress, {
  type PipelineProgressState,
  type PipelineStage,
} from "@/components/upload/PipelineProgress";
import { Button } from "@/components/ui";
import type { DecomposeConfig as DecomposeConfigType, Card } from "@/lib/types";

const ResultPreview = dynamic(
  () => import("@/components/upload/ResultPreview").then((mod) => mod.default ? mod.default : mod),
  { ssr: false, loading: () => <div className="h-64 animate-pulse bg-muted rounded-xl" /> }
) as typeof import("@/components/upload/ResultPreview").default;
type DecomposeResult = import("@/components/upload/ResultPreview").DecomposeResult;

// ============================================================
// Step definitions
// ============================================================

const STEPS = [
  { id: "upload", label: "Upload", icon: "1" },
  { id: "metadata", label: "Metadata", icon: "2" },
  { id: "config", label: "Config", icon: "3" },
  { id: "pipeline", label: "Pipeline", icon: "4" },
  { id: "preview", label: "Preview", icon: "5" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

// ============================================================
// Default decompose config
// ============================================================

const DEFAULT_CONFIG: DecomposeConfigType = {
  granularity: "medium",
  language: "zh",
  templates: ["concept", "qa", "quote"],
  budget_limit: 800000,
  adversarial_review: true,
  knowledge_graph: true,
};

// ============================================================
// Step Indicator
// ============================================================

function StepIndicator({
  steps,
  currentStep,
}: {
  steps: typeof STEPS;
  currentStep: number;
}) {
  return (
    <div className="flex items-center justify-center mb-8">
      {steps.map((step, idx) => {
        const isActive = idx === currentStep;
        const isComplete = idx < currentStep;

        return (
          <React.Fragment key={step.id}>
            {/* Circle */}
            <div className="flex items-center">
              <motion.div
                className={`
                  w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold
                  transition-colors duration-300
                  ${
                    isComplete
                      ? "bg-emerald-500 text-white"
                      : isActive
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-200 dark:bg-gray-700 text-muted-foreground"
                  }
                `}
                animate={isActive ? { scale: [1, 1.1, 1] } : {}}
                transition={{ duration: 0.4 }}
              >
                {isComplete ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  step.icon
                )}
              </motion.div>
              <span
                className={`ml-2 text-sm font-medium hidden sm:inline ${
                  isActive ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {step.label}
              </span>
            </div>

            {/* Connecting line */}
            {idx < steps.length - 1 && (
              <div
                className={`mx-3 h-0.5 w-8 sm:w-12 rounded-full transition-colors duration-300 ${
                  isComplete ? "bg-emerald-400" : "bg-gray-200 dark:bg-gray-700"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ============================================================
// Main Upload Page
// ============================================================

export default function UploadPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<BookMetadata>({
    title: "",
    author: "",
    categoryTags: [],
    coverUrl: "",
    totalPages: 0,
    totalChars: 0,
  });
  const [config, setConfig] = useState<DecomposeConfigType>(DEFAULT_CONFIG);
  const [pipelineState, setPipelineState] = useState<PipelineProgressState>({
    currentStage: "parsing",
    stageProgress: { parsing: 0, generation: 0, relation: 0, review: 0 },
    tokensUsed: 0,
    budgetLimit: config.budget_limit,
    cardsGenerated: 0,
    totalChapters: 0,
    parsedChapters: 0,
    passRate: 0,
    eta: 0,
    isPaused: false,
    isComplete: false,
    error: null,
  });
  const [decomposeResult, setDecomposeResult] = useState<DecomposeResult | null>(null);

  const pipelineIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pausedRef = useRef(false);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (pipelineIntervalRef.current) clearInterval(pipelineIntervalRef.current);
    };
  }, []);

  // ============================================================
  // Validation
  // ============================================================

  const canGoNext = useCallback((): boolean => {
    switch (currentStep) {
      case 0:
        return !!uploadedFile;
      case 1:
        return metadata.title.trim().length > 0;
      case 2:
        return config.templates.length > 0;
      case 3:
        return pipelineState.isComplete;
      case 4:
        return true;
      default:
        return false;
    }
  }, [currentStep, uploadedFile, metadata, config, pipelineState.isComplete]);

  const goNext = useCallback(() => {
    if (!canGoNext()) return;

    if (currentStep === 2) {
      // Moving from config to pipeline -- start the pipeline
      setCurrentStep(3);
      startPipeline();
    } else if (currentStep === 3) {
      // Pipeline complete -> preview
      setCurrentStep(4);
    } else {
      setCurrentStep((s) => Math.min(s + 1, STEPS.length - 1));
    }
  }, [canGoNext, currentStep]);

  const goBack = useCallback(() => {
    if (currentStep === 3) {
      // If on pipeline, cancel and go back
      if (pipelineIntervalRef.current) clearInterval(pipelineIntervalRef.current);
    }
    setCurrentStep((s) => Math.max(s - 1, 0));
  }, [currentStep]);

  // ============================================================
  // Pipeline simulation (for demo)
  // ============================================================

  const startPipeline = useCallback(() => {
    // Simulated chapters from file
    const totalChapters = 8;
    let progress: Record<PipelineStage, number> = {
      parsing: 0,
      generation: 0,
      relation: 0,
      review: 0,
    };
    let stage: PipelineStage = "parsing";
    let parsed = 0;
    let tokens = 0;
    let cards = 0;
    let passRate = 0;

    setPipelineState({
      currentStage: "parsing",
      stageProgress: { parsing: 0, generation: 0, relation: 0, review: 0 },
      tokensUsed: 0,
      budgetLimit: config.budget_limit,
      cardsGenerated: 0,
      totalChapters,
      parsedChapters: 0,
      passRate: 0,
      eta: 60,
      isPaused: false,
      isComplete: false,
      error: null,
    });

    pausedRef.current = false;

    const stages: PipelineStage[] = ["parsing", "generation", "relation", "review"];
    const stageDurations: Record<PipelineStage, number> = {
      parsing: 15,
      generation: 40,
      relation: 15,
      review: 20,
    };

    let tick = 0;
    const totalTicks = 90;

    pipelineIntervalRef.current = setInterval(() => {
      if (pausedRef.current) return;

      tick++;
      const overallProgress = (tick / totalTicks) * 100;

      // Determine which stage we're in
      let accumulated = 0;
      let currentStageIdx = 0;
      for (let i = 0; i < stages.length; i++) {
        accumulated += stageDurations[stages[i]];
        if (overallProgress <= accumulated) {
          currentStageIdx = i;
          break;
        }
        if (i === stages.length - 1) currentStageIdx = i;
      }

      stage = stages[currentStageIdx];

      // Calculate progress for each stage
      let prevAccum = 0;
      for (let i = 0; i <= currentStageIdx; i++) {
        const stageEnd = prevAccum + stageDurations[stages[i]];
        if (i < currentStageIdx) {
          progress[stages[i]] = 100;
        } else {
          const stageStart = prevAccum;
          const stageProgress = Math.min(
            100,
            ((overallProgress - stageStart) / stageDurations[stages[i]]) * 100,
          );
          progress[stages[i]] = Math.max(0, stageProgress);
        }
        prevAccum = stageEnd;
      }

      // Update stage-specific metrics
      parsed = Math.min(totalChapters, Math.round((progress.parsing / 100) * totalChapters));
      tokens = Math.round((overallProgress / 100) * config.budget_limit * 0.6);
      cards = Math.round((progress.generation / 100) * totalChapters * 5);
      passRate = progress.review > 0 ? Math.min(92, 70 + (progress.review / 100) * 22) : 0;

      const remaining = Math.max(0, Math.round(((totalTicks - tick) / totalTicks) * 60));

      const isComplete = tick >= totalTicks;

      setPipelineState({
        currentStage: stage,
        stageProgress: { ...progress },
        tokensUsed: tokens,
        budgetLimit: config.budget_limit,
        cardsGenerated: cards,
        totalChapters,
        parsedChapters: parsed,
        passRate,
        eta: remaining,
        isPaused: false,
        isComplete,
        error: null,
      });

      if (isComplete) {
        if (pipelineIntervalRef.current) clearInterval(pipelineIntervalRef.current);

        // Generate demo result
        const demoCards: Card[] = [];
        const types: Card["type"][] = ["concept", "qa", "relation", "quote", "application"];
        for (let ch = 0; ch < totalChapters; ch++) {
          for (let c = 0; c < 5; c++) {
            const type = types[(ch + c) % types.length];
            demoCards.push({
              id: `card-demo-${ch}-${c}`,
              book_id: "book-demo",
              chapter_id: `Chapter ${ch + 1}`,
              type,
              front_text: `${type === "qa" ? "What is" : type === "quote" ? "Quote from" : type === "concept" ? "Concept" : type === "relation" ? "Relationship of" : "Application of"} topic ${ch * 5 + c + 1}`,
              back_text: `Detailed explanation for topic ${ch * 5 + c + 1} in chapter ${ch + 1}. This covers the core concepts and practical implications.`,
              tags: [`ch${ch + 1}`, `topic-${type}`],
              source_page: ch * 20 + c * 4,
              relation_ids: [],
              quality_score: Math.random() > 0.15 ? 0.7 + Math.random() * 0.3 : 0.3 + Math.random() * 0.25,
              created_at: new Date().toISOString(),
            });
          }
        }

        setDecomposeResult({
          cards: demoCards,
          concepts: totalChapters * 3,
          passRate: 92,
        });
      }
    }, 700);
  }, [config.budget_limit]);

  const handlePause = useCallback(() => {
    pausedRef.current = true;
    setPipelineState((s) => ({ ...s, isPaused: true }));
  }, []);

  const handleResume = useCallback(() => {
    pausedRef.current = false;
    setPipelineState((s) => ({ ...s, isPaused: false }));
  }, []);

  const handleCancel = useCallback(() => {
    if (pipelineIntervalRef.current) clearInterval(pipelineIntervalRef.current);
    pausedRef.current = false;
    setCurrentStep(2); // Go back to config
  }, []);

  const handleUpdateCards = useCallback((cards: Card[]) => {
    if (decomposeResult) {
      setDecomposeResult({ ...decomposeResult, cards });
    }
  }, [decomposeResult]);

  // ============================================================
  // Auto-advance from pipeline to preview
  // ============================================================

  useEffect(() => {
    if (currentStep === 3 && pipelineState.isComplete) {
      // Auto-advance after a brief pause
      const timer = setTimeout(() => {
        setCurrentStep(4);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [currentStep, pipelineState.isComplete]);

  // ============================================================
  // Render
  // ============================================================

  return (
    <div className="min-h-[calc(100vh-8rem)]">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Upload & Decompose</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload a book and let AI decompose it into learning cards
        </p>
      </div>

      <StepIndicator steps={STEPS} currentStep={currentStep} />

      <AnimatePresence mode="wait">
        <motion.div
          key={STEPS[currentStep].id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          {/* Step 0: Upload */}
          {currentStep === 0 && (
            <div className="flex flex-col items-center">
              <DropZone
                onFileAccepted={(file) => setUploadedFile(file)}
                uploadedFile={uploadedFile}
              />
            </div>
          )}

          {/* Step 1: Metadata */}
          {currentStep === 1 && (
            <BookMetadataForm
              initialMetadata={{
                title: uploadedFile?.name?.replace(/\.[^.]+$/, "") ?? "",
              }}
              onChange={setMetadata}
            />
          )}

          {/* Step 2: Config */}
          {currentStep === 2 && (
            <DecomposeConfigPanel config={config} onChange={setConfig} />
          )}

          {/* Step 3: Pipeline */}
          {currentStep === 3 && (
            <PipelineProgress
              state={pipelineState}
              onPause={handlePause}
              onResume={handleResume}
              onCancel={handleCancel}
            />
          )}

          {/* Step 4: Preview */}
          {currentStep === 4 && decomposeResult && (
            <ResultPreview
              result={decomposeResult}
              onUpdateCards={handleUpdateCards}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation buttons */}
      {currentStep !== 3 && (
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
          <div>
            {currentStep > 0 && (
              <Button variant="secondary" onClick={goBack}>
                Back
              </Button>
            )}
          </div>
          <div>
            {currentStep < 4 && (
              <Button
                variant="primary"
                onClick={goNext}
                disabled={!canGoNext()}
              >
                {currentStep === 2 ? "Start Decompose" : currentStep === 4 ? "Done" : "Next"}
              </Button>
            )}
            {currentStep === 4 && (
              <Button
                variant="primary"
                onClick={() => {
                  // Reset everything for a new upload
                  setCurrentStep(0);
                  setUploadedFile(null);
                  setMetadata({
                    title: "",
                    author: "",
                    categoryTags: [],
                    coverUrl: "",
                    totalPages: 0,
                    totalChars: 0,
                  });
                  setConfig(DEFAULT_CONFIG);
                  setDecomposeResult(null);
                }}
              >
                Upload Another Book
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
