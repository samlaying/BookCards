"use client";

import React, { useMemo, useState } from "react";

interface DayData {
  date: Date;
  count: number;
}

interface HeatmapProps {
  data?: Record<string, number>; // "YYYY-MM-DD" -> count
}

function getIntensityClass(count: number): string {
  if (count === 0) return "bg-gray-100 dark:bg-gray-800";
  if (count <= 5) return "bg-emerald-200 dark:bg-emerald-900";
  if (count <= 15) return "bg-emerald-400 dark:bg-emerald-700";
  return "bg-emerald-600 dark:bg-emerald-500";
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${year}年${month}月${day}日`;
}

const MONTH_LABELS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
const DAY_LABELS = ["一", "", "三", "", "五", "", "日"];

export default function Heatmap({ data = {} }: HeatmapProps) {
  const [tooltip, setTooltip] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);

  const { weeks, monthLabels } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - 364);
    // Go back to the nearest Monday
    const dayOfWeek = startDate.getDay();
    const offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startDate.setDate(startDate.getDate() - offset);

    const allDays: DayData[] = [];
    const current = new Date(startDate);
    while (current <= today) {
      const key = formatDate(current);
      allDays.push({
        date: new Date(current),
        count: data[key] || 0,
      });
      current.setDate(current.getDate() + 1);
    }

    // Group into weeks (columns)
    const weeks: DayData[][] = [];
    for (let i = 0; i < allDays.length; i += 7) {
      weeks.push(allDays.slice(i, i + 7));
    }
    // Pad the last week if incomplete
    const lastWeek = weeks[weeks.length - 1];
    if (lastWeek && lastWeek.length < 7) {
      while (lastWeek.length < 7) {
        const nextDate = new Date(lastWeek[lastWeek.length - 1].date);
        nextDate.setDate(nextDate.getDate() + 1);
        lastWeek.push({ date: nextDate, count: 0 });
      }
    }

    // Calculate month label positions
    const monthLabels: { label: string; colIndex: number }[] = [];
    let lastMonth = -1;
    weeks.forEach((week, colIdx) => {
      const month = week[0].date.getMonth();
      if (month !== lastMonth) {
        monthLabels.push({ label: MONTH_LABELS[month], colIndex: colIdx });
        lastMonth = month;
      }
    });

    return { weeks, monthLabels };
  }, [data]);

  const handleMouseEnter = (
    e: React.MouseEvent<HTMLDivElement>,
    day: DayData
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      text: `${formatDisplayDate(day.date)}: ${day.count} 张卡片`,
      x: rect.left + rect.width / 2,
      y: rect.top - 8,
    });
  };

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  const cellSize = 13;
  const gap = 3;
  const totalCellWithGap = cellSize + gap;

  return (
    <div className="w-full">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        学习热力图（近 365 天）
      </h3>
      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-fit">
          {/* Month labels row */}
          <div
            className="relative mb-1"
            style={{ height: 18, paddingLeft: 28 }}
          >
            {monthLabels.map(({ label, colIndex }) => (
              <span
                key={`${label}-${colIndex}`}
                className="absolute text-xs text-gray-400 dark:text-gray-500"
                style={{ left: 28 + colIndex * totalCellWithGap }}
              >
                {label}
              </span>
            ))}
          </div>

          {/* Grid */}
          <div className="flex">
            {/* Day labels */}
            <div
              className="flex flex-col flex-shrink-0"
              style={{ gap: gap, width: 24 }}
            >
              {DAY_LABELS.map((label, i) => (
                <span
                  key={i}
                  className="text-xs text-gray-400 dark:text-gray-500 flex items-center justify-end pr-1"
                  style={{ height: cellSize }}
                >
                  {label}
                </span>
              ))}
            </div>

            {/* Cells */}
            <div className="flex" style={{ gap: gap }}>
              {weeks.map((week, colIdx) => (
                <div
                  key={colIdx}
                  className="flex flex-col"
                  style={{ gap: gap }}
                >
                  {week.map((day, rowIdx) => (
                    <div
                      key={rowIdx}
                      className={`rounded-sm cursor-pointer transition-colors duration-150 ${getIntensityClass(day.count)}`}
                      style={{ width: cellSize, height: cellSize }}
                      onMouseEnter={(e) => handleMouseEnter(e, day)}
                      onMouseLeave={handleMouseLeave}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
        <span>少</span>
        <div className="flex gap-1">
          <div className={`w-3 h-3 rounded-sm ${getIntensityClass(0)}`} />
          <div className={`w-3 h-3 rounded-sm ${getIntensityClass(1)}`} />
          <div className={`w-3 h-3 rounded-sm ${getIntensityClass(6)}`} />
          <div className={`w-3 h-3 rounded-sm ${getIntensityClass(16)}`} />
        </div>
        <span>多</span>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 px-2.5 py-1.5 text-xs font-medium bg-gray-900 text-white rounded-lg shadow-lg pointer-events-none"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: "translate(-50%, -100%)",
          }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
