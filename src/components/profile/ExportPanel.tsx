"use client";

import React, { useState, useMemo, useCallback } from "react";
import type { Card, Chapter } from "@/lib/types";

type ExportFormat = "anki" | "markdown" | "json" | "pdf";
type ExportRange = "all" | "chapter" | "favorites" | "unmastered";

interface ExportPanelProps {
  bookTitle: string;
  cards: Card[];
  chapters: Chapter[];
  learningStatusMap?: Record<string, string>;
  favoriteCardIds?: Set<string>;
}

function exportAsMarkdown(cards: Card[], chapters: Chapter[]): void {
  // Group cards by chapter
  const chapterMap = new Map(chapters.map((ch) => [ch.id, ch]));
  const grouped = new Map<string, Card[]>();
  for (const card of cards) {
    const list = grouped.get(card.chapter_id) || [];
    list.push(card);
    grouped.set(card.chapter_id, list);
  }

  // Create a single .md file with all cards, YAML front matter per card
  let content = `---\ntitle: Exported Cards\ncount: ${cards.length}\ndate: ${new Date().toISOString()}\n---\n\n`;

  for (const [chapterId, chapterCards] of grouped) {
    const chapter = chapterMap.get(chapterId);
    content += `## ${chapter?.title ?? "Unknown Chapter"}\n\n`;
    for (const card of chapterCards) {
      content += `### ${card.front_text}\n\n`;
      content += `---\n`;
      content += `type: ${card.type}\n`;
      content += `tags: [${card.tags.join(", ")}]\n`;
      content += `source_page: ${card.source_page}\n`;
      content += `---\n\n`;
      content += `${card.back_text}\n\n`;
    }
  }

  downloadText(content, "cards.md", "text/markdown");
}

function exportAsJSON(cards: Card[], chapters: Chapter[]): void {
  const chapterMap = new Map(chapters.map((ch) => [ch.id, ch]));
  const structured = cards.map((card) => ({
    id: card.id,
    type: card.type,
    chapter: chapterMap.get(card.chapter_id)?.title ?? "Unknown",
    front: card.front_text,
    back: card.back_text,
    tags: card.tags,
    source_page: card.source_page,
    quality_score: card.quality_score,
    created_at: card.created_at,
  }));

  const json = JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      total_cards: cards.length,
      cards: structured,
    },
    null,
    2
  );

  downloadText(json, "cards.json", "application/json");
}

function downloadText(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ExportPanel({
  bookTitle,
  cards,
  chapters,
  learningStatusMap = {},
  favoriteCardIds = new Set(),
}: ExportPanelProps) {
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const [range, setRange] = useState<ExportRange>("all");
  const [selectedChapters, setSelectedChapters] = useState<Set<string>>(
    new Set()
  );
  const [exporting, setExporting] = useState(false);

  const rangeOptions: { value: ExportRange; label: string }[] = [
    { value: "all", label: "全部卡片" },
    { value: "chapter", label: "按章节" },
    { value: "favorites", label: "仅收藏" },
    { value: "unmastered", label: "仅未掌握" },
  ];

  const formatOptions: {
    value: ExportFormat;
    label: string;
    desc: string;
  }[] = [
    {
      value: "anki",
      label: "Anki (.apkg)",
      desc: "导入 Anki 进行复习",
    },
    {
      value: "markdown",
      label: "Markdown (.md)",
      desc: "带 YAML front matter 的 Markdown 文件",
    },
    {
      value: "json",
      label: "JSON",
      desc: "结构化 JSON 数据",
    },
    {
      value: "pdf",
      label: "PDF",
      desc: "排版精美的可打印版本",
    },
  ];

  const toggleChapter = (id: string) => {
    setSelectedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredCards = useMemo(() => {
    switch (range) {
      case "all":
        return cards;
      case "chapter":
        return selectedChapters.size > 0
          ? cards.filter((c) => selectedChapters.has(c.chapter_id))
          : cards;
      case "favorites":
        return cards.filter((c) => favoriteCardIds.has(c.id));
      case "unmastered":
        return cards.filter(
          (c) =>
            !learningStatusMap[c.id] ||
            learningStatusMap[c.id] === "new" ||
            learningStatusMap[c.id] === "fuzzy"
        );
      default:
        return cards;
    }
  }, [cards, range, selectedChapters, favoriteCardIds, learningStatusMap]);

  const handleExport = useCallback(() => {
    setExporting(true);
    try {
      if (format === "markdown") {
        exportAsMarkdown(filteredCards, chapters);
      } else if (format === "json") {
        exportAsJSON(filteredCards, chapters);
      } else if (format === "anki") {
        // Placeholder - Anki .apkg generation requires a library like anki-apkg-export
        const placeholder = JSON.stringify(
          {
            message: "Anki export is a placeholder. Use the JSON format and convert with anki-apkg-export.",
            cards: filteredCards.length,
          },
          null,
          2
        );
        downloadText(placeholder, "anki-export-placeholder.json", "application/json");
      } else if (format === "pdf") {
        // Placeholder - PDF generation requires a library like jsPDF or puppeteer
        const placeholder = JSON.stringify(
          {
            message: "PDF export is a placeholder. Use the Markdown format and convert with a PDF renderer.",
            cards: filteredCards.length,
          },
          null,
          2
        );
        downloadText(placeholder, "pdf-export-placeholder.json", "application/json");
      }
    } finally {
      setTimeout(() => setExporting(false), 500);
    }
  }, [format, filteredCards, chapters]);

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
        导出卡片
      </h3>

      {/* Format Selection */}
      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
          导出格式
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {formatOptions.map((opt) => (
            <label
              key={opt.value}
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                format === opt.value
                  ? "border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-900/30"
                  : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <input
                type="radio"
                name="format"
                value={opt.value}
                checked={format === opt.value}
                onChange={() => setFormat(opt.value)}
                className="mt-0.5 accent-indigo-600"
              />
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  {opt.label}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {opt.desc}
                </p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Range Selection */}
      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
          导出范围
        </label>
        <div className="flex flex-wrap gap-2">
          {rangeOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={`px-3 py-1.5 text-sm rounded-lg border font-medium transition-colors ${
                range === opt.value
                  ? "bg-indigo-100 dark:bg-indigo-900 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                  : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chapter Multi-Checkbox */}
      {range === "chapter" && (
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
            选择章节
          </label>
          <div className="space-y-1 max-h-48 overflow-y-auto p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            {chapters.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-500">
                暂无章节数据
              </p>
            ) : (
              chapters.map((ch) => (
                <label
                  key={ch.id}
                  className="flex items-center gap-2 py-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedChapters.has(ch.id)}
                    onChange={() => toggleChapter(ch.id)}
                    className="accent-indigo-600"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {ch.title}
                  </span>
                </label>
              ))
            )}
          </div>
        </div>
      )}

      {/* Summary & Export Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex-1">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            将导出{" "}
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {filteredCards.length}
            </span>{" "}
            张卡片
            {range === "chapter" && selectedChapters.size > 0 && (
              <span className="text-gray-500 dark:text-gray-400">
                {" "}
                (已选 {selectedChapters.size} 个章节)
              </span>
            )}
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting || filteredCards.length === 0}
          className="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {exporting ? "导出中..." : "导出"}
        </button>
      </div>
    </div>
  );
}
