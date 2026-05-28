"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Slider } from "@/components/ui";
import type { DecomposeConfig as DecomposeConfigType, CardType } from "@/lib/types";
import { CARD_TYPE_LABELS } from "@/lib/types";

interface DecomposeConfigPanelProps {
  config: DecomposeConfigType;
  onChange: (config: DecomposeConfigType) => void;
}

const GRANULARITY_OPTIONS = [
  { value: "coarse" as const, label: "Coarse", description: "Per chapter, 2-5 core cards" },
  { value: "medium" as const, label: "Medium", description: "Per topic section, 1-3 cards" },
  { value: "fine" as const, label: "Fine", description: "Per concept, full knowledge coverage" },
];

const LANGUAGE_OPTIONS = [
  { value: "zh" as const, label: "Chinese", flag: "🇨🇳" },
  { value: "en" as const, label: "English", flag: "🇺🇸" },
  { value: "bilingual" as const, label: "Bilingual", flag: "🌍" },
];

const TEMPLATE_OPTIONS: { value: CardType; emoji: string }[] = [
  { value: "concept", emoji: "📖" },
  { value: "qa", emoji: "❓" },
  { value: "relation", emoji: "🔗" },
  { value: "quote", emoji: "💡" },
  { value: "application", emoji: "🧪" },
];

export default function DecomposeConfigPanel({ config, onChange }: DecomposeConfigPanelProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const update = useCallback(
    (partial: Partial<DecomposeConfigType>) => {
      onChange({ ...config, ...partial });
    },
    [config, onChange],
  );

  const toggleTemplate = (template: CardType) => {
    const templates = config.templates.includes(template)
      ? config.templates.filter((t) => t !== template)
      : [...config.templates, template];
    update({ templates });
  };

  const budgetLabel = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    return `${(val / 1000).toFixed(0)}K`;
  };

  const granularityIndex = GRANULARITY_OPTIONS.findIndex((o) => o.value === config.granularity);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-8">
      {/* Granularity Slider */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Granularity
        </label>
        <div className="space-y-3">
          <Slider
            value={granularityIndex}
            min={0}
            max={2}
            step={1}
            onChange={(val) => {
              update({ granularity: GRANULARITY_OPTIONS[val].value });
            }}
          />
          <div className="flex justify-between text-xs">
            {GRANULARITY_OPTIONS.map((opt) => (
              <span
                key={opt.value}
                className={`transition-colors ${
                  config.granularity === opt.value
                    ? "text-indigo-600 dark:text-indigo-400 font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {opt.label}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {GRANULARITY_OPTIONS[granularityIndex]?.description}
          </p>
        </div>
      </div>

      {/* Language Select */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Card Language
        </label>
        <div className="grid grid-cols-3 gap-3">
          {LANGUAGE_OPTIONS.map((lang) => (
            <motion.button
              key={lang.value}
              type="button"
              onClick={() => update({ language: lang.value })}
              className={`
                relative flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium
                transition-colors duration-200
                ${
                  config.language === lang.value
                    ? "bg-indigo-600 text-white shadow-md"
                    : "bg-white dark:bg-gray-800 text-foreground border border-gray-300 dark:border-gray-600 hover:border-indigo-300 dark:hover:border-indigo-600"
                }
              `}
              whileTap={{ scale: 0.97 }}
            >
              <span className="text-lg">{lang.flag}</span>
              {lang.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Template Multi-Select */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Card Templates
        </label>
        <div className="space-y-2">
          {TEMPLATE_OPTIONS.map((tpl) => {
            const isSelected = config.templates.includes(tpl.value);
            return (
              <motion.button
                key={tpl.value}
                type="button"
                onClick={() => toggleTemplate(tpl.value)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left
                  transition-colors duration-200
                  ${
                    isSelected
                      ? "bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-500 dark:border-indigo-400"
                      : "bg-white dark:bg-gray-800 border-2 border-transparent hover:border-gray-300 dark:hover:border-gray-600"
                  }
                `}
                whileTap={{ scale: 0.99 }}
              >
                {/* Checkbox */}
                <div
                  className={`
                    w-5 h-5 rounded flex items-center justify-center flex-shrink-0
                    transition-colors duration-200
                    ${
                      isSelected
                        ? "bg-indigo-600 text-white"
                        : "border-2 border-gray-300 dark:border-gray-600"
                    }
                  `}
                >
                  {isSelected && (
                    <motion.svg
                      className="w-3 h-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 15 }}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </motion.svg>
                  )}
                </div>
                <span className="text-lg">{tpl.emoji}</span>
                <span className="text-sm font-medium text-foreground">{CARD_TYPE_LABELS[tpl.value]}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Advanced Options */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setAdvancedOpen(!advancedOpen)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-foreground bg-surface hover:bg-surface-hover transition-colors"
        >
          <span>Advanced Options</span>
          <motion.svg
            className="w-5 h-5 text-muted-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            animate={{ rotate: advancedOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </motion.svg>
        </button>

        <AnimatePresence>
          {advancedOpen && (
            <motion.div
              className="px-4 pb-4 space-y-6 overflow-hidden"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              <div className="pt-4 space-y-6">
                {/* Budget Slider */}
                <div>
                  <Slider
                    label="Token Budget"
                    valueLabel={budgetLabel(config.budget_limit)}
                    value={config.budget_limit}
                    min={100000}
                    max={2000000}
                    step={50000}
                    onChange={(val) => update({ budget_limit: val })}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>100K</span>
                    <span>2M</span>
                  </div>
                </div>

                {/* Adversarial Review Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Adversarial Review</p>
                    <p className="text-xs text-muted-foreground">AI reviews card quality after generation</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update({ adversarial_review: !config.adversarial_review })}
                    className={`
                      relative w-11 h-6 rounded-full transition-colors duration-200
                      ${config.adversarial_review ? "bg-indigo-600" : "bg-gray-300 dark:bg-gray-600"}
                    `}
                  >
                    <motion.div
                      className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm"
                      animate={{ left: config.adversarial_review ? 22 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>

                {/* Knowledge Graph Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Knowledge Graph</p>
                    <p className="text-xs text-muted-foreground">Generate concept relationships between cards</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update({ knowledge_graph: !config.knowledge_graph })}
                    className={`
                      relative w-11 h-6 rounded-full transition-colors duration-200
                      ${config.knowledge_graph ? "bg-indigo-600" : "bg-gray-300 dark:bg-gray-600"}
                    `}
                  >
                    <motion.div
                      className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm"
                      animate={{ left: config.knowledge_graph ? 22 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>

                {/* Custom Prompt */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Custom Prompt <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <textarea
                    value={config.custom_prompt ?? ""}
                    onChange={(e) => update({ custom_prompt: e.target.value || undefined })}
                    placeholder="Add custom instructions for the AI decomposer..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm bg-white dark:bg-gray-800 placeholder-muted-foreground resize-none transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
