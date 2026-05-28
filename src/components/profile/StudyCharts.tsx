"use client";

import React, { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { StudySession } from "@/lib/types";

interface DailyCount {
  date: string;
  count: number;
}

interface BookProgress {
  title: string;
  total: number;
  learned: number;
}

interface StudyChartsProps {
  sessions?: StudySession[];
  bookProgress?: BookProgress[];
}

type Range = "7d" | "30d" | "90d";

function aggregateDaily(
  sessions: StudySession[],
  range: Range
): DailyCount[] {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const now = new Date();
  const result: DailyCount[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    result.push({ date: key, count: 0 });
  }

  for (const session of sessions) {
    const sessionDate = session.started_at.slice(0, 10);
    const entry = result.find((r) => r.date === sessionDate);
    if (entry) {
      entry.count += session.cards_reviewed;
    }
  }

  return result;
}

export default function StudyCharts({
  sessions = [],
  bookProgress = [],
}: StudyChartsProps) {
  const [range, setRange] = useState<Range>("7d");

  const dailyData = useMemo(() => aggregateDaily(sessions, range), [sessions, range]);

  const formattedDailyData = useMemo(
    () =>
      dailyData.map((d) => ({
        ...d,
        label: d.date.slice(5), // "MM-DD"
      })),
    [dailyData]
  );

  const barData = useMemo(
    () =>
      bookProgress.map((b) => ({
        title: b.title.length > 8 ? b.title.slice(0, 8) + "..." : b.title,
        fullTitle: b.title,
        已学: b.learned,
        未学: b.total - b.learned,
      })),
    [bookProgress]
  );

  const rangeButtons: { key: Range; label: string }[] = [
    { key: "7d", label: "7天" },
    { key: "30d", label: "30天" },
    { key: "90d", label: "90天" },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Daily Cards Line Chart */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            每日学习卡片数
          </h3>
          <div className="flex gap-1">
            {rangeButtons.map((btn) => (
              <button
                key={btn.key}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${
                  range === btn.key
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
                onClick={() => setRange(btn.key)}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formattedDailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted)" }}
                interval={range === "7d" ? 0 : range === "30d" ? 4 : 13}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--muted)" }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--background)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelFormatter={(label) => `日期: ${label}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="count"
                name="学习卡片数"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={{ r: 3, fill: "#4f46e5" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Per-book Progress Bar Chart */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
          各书学习进度
        </h3>
        {barData.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-sm text-gray-400 dark:text-gray-500">
            暂无书籍数据
          </div>
        ) : (
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="title"
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                  width={80}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--background)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend />
                <Bar
                  dataKey="已学"
                  stackId="a"
                  fill="#4f46e5"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="未学"
                  stackId="a"
                  fill="#e5e7eb"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
