"use client";

import React, { useState } from "react";
import type { CardType, UserProfile } from "@/lib/types";
import { CARD_TYPE_LABELS } from "@/lib/types";

interface PreferencesProps {
  profile?: Partial<UserProfile>;
  onSave?: (prefs: Partial<UserProfile>) => void;
}

const LANGUAGE_OPTIONS = [
  { value: "zh", label: "中文" },
  { value: "en", label: "English" },
  { value: "bilingual", label: "中英双语" },
] as const;

const GRANULARITY_OPTIONS = [
  { value: "coarse", label: "粗粒度（按章节）" },
  { value: "medium", label: "中粒度（按主题段落）" },
  { value: "fine", label: "细粒度（每个核心概念）" },
] as const;

const FONT_SIZE_OPTIONS = [
  { value: "S" as const, label: "小", sample: "14px" },
  { value: "M" as const, label: "中", sample: "16px" },
  { value: "L" as const, label: "大", sample: "18px" },
];

const ALL_TEMPLATES: CardType[] = [
  "concept",
  "qa",
  "relation",
  "quote",
  "application",
];

export default function Preferences({
  profile,
  onSave,
}: PreferencesProps) {
  const [language, setLanguage] = useState<string>(
    profile?.default_language ?? "zh"
  );
  const [granularity, setGranularity] = useState<string>(
    profile?.default_granularity ?? "medium"
  );
  const [templates, setTemplates] = useState<CardType[]>(
    profile?.default_templates ?? ["concept", "qa"]
  );
  const [theme, setTheme] = useState<"light" | "dark">(
    profile?.theme ?? "light"
  );
  const [fontSize, setFontSize] = useState<"S" | "M" | "L">(
    profile?.font_size ?? "M"
  );
  const [saved, setSaved] = useState(false);

  const toggleTemplate = (t: CardType) => {
    setTemplates((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );
  };

  const handleSave = () => {
    onSave?.({
      default_language: language as UserProfile["default_language"],
      default_granularity: granularity as UserProfile["default_granularity"],
      default_templates: templates,
      theme,
      font_size: fontSize,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Default Language */}
      <div>
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
          默认卡片语言
        </label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="w-full max-w-xs px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Default Granularity */}
      <div>
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
          默认拆解粒度
        </label>
        <select
          value={granularity}
          onChange={(e) => setGranularity(e.target.value)}
          className="w-full max-w-xs px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          {GRANULARITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Default Templates */}
      <div>
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
          默认卡片模板
        </label>
        <div className="flex flex-wrap gap-2">
          {ALL_TEMPLATES.map((t) => {
            const active = templates.includes(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => toggleTemplate(t)}
                className={`px-3 py-1.5 text-sm rounded-lg border font-medium transition-colors ${
                  active
                    ? "bg-indigo-100 dark:bg-indigo-900 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                    : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                {CARD_TYPE_LABELS[t]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme Toggle */}
      <div>
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
          主题模式
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
              theme === "light"
                ? "bg-indigo-100 dark:bg-indigo-900 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
            }`}
          >
            {/* Sun icon */}
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            浅色
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
              theme === "dark"
                ? "bg-indigo-100 dark:bg-indigo-900 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
            }`}
          >
            {/* Moon icon */}
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
            深色
          </button>
        </div>
      </div>

      {/* Font Size */}
      <div>
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
          字体大小
        </label>
        <div className="flex gap-2">
          {FONT_SIZE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFontSize(opt.value)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                fontSize === opt.value
                  ? "bg-indigo-100 dark:bg-indigo-900 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                  : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              <span style={{ fontSize: opt.sample }}>{opt.label}</span>
              <span className="text-xs opacity-60">{opt.sample}</span>
            </button>
          ))}
        </div>
        {/* Preview */}
        <div className="mt-3 p-4 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <p style={{ fontSize: FONT_SIZE_OPTIONS.find((o) => o.value === fontSize)?.sample }}>
            预览文字：书籍是人类进步的阶梯。
          </p>
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={handleSave}
          className="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors shadow-sm"
        >
          {saved ? "已保存" : "保存偏好"}
        </button>
        {saved && (
          <span className="text-sm text-emerald-600 dark:text-emerald-400">
            <svg className="w-4 h-4 inline-block mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            保存成功
          </span>
        )}
      </div>
    </div>
  );
}
