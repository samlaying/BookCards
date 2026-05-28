"use client";

import React from "react";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import type { StudySession } from "@/lib/types";

// ============================================================
// StudyStats — Post-round stats modal with donut chart
// ============================================================

interface StudyStatsProps {
  session: StudySession;
  avgFlipTime: number; // ms
  hardestCards: { front_text: string; status: string }[];
  onContinue: () => void;
  onHome: () => void;
}

const COLORS = {
  fuzzy: "#f59e0b",    // amber-500
  remember: "#10b981", // emerald-500
  mastered: "#6366f1", // indigo-500
};

const encouragingMessages = [
  "每一张卡片都在加固你的记忆！",
  "坚持就是胜利，你做得很棒！",
  "知识正在一点一滴积累！",
  "今天的努力，明天的收获！",
  "你已经比昨天更强了！",
];

function getEncouragingMessage(rememberRate: number): string {
  if (rememberRate >= 0.8) return "太棒了！记忆力惊人！";
  if (rememberRate >= 0.6) return "表现不错，继续保持！";
  if (rememberRate >= 0.4) return encouragingMessages[Math.floor(Math.random() * encouragingMessages.length)];
  return "没关系，多复习几次就会记住的！";
}

export default function StudyStats({
  session,
  avgFlipTime,
  hardestCards,
  onContinue,
  onHome,
}: StudyStatsProps) {
  const total = session.cards_reviewed || 1;
  const rememberRate =
    Math.round(
      ((session.cards_remembered + session.cards_mastered) / total) * 100,
    );

  const donutData = [
    { name: "模糊", value: session.cards_fuzzy, color: COLORS.fuzzy },
    { name: "记住", value: session.cards_remembered, color: COLORS.remember },
    { name: "精通", value: session.cards_mastered, color: COLORS.mastered },
  ].filter((d) => d.value > 0);

  // If all values are 0 (edge case), show placeholder
  const hasData = donutData.length > 0;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 w-full max-w-md overflow-hidden"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-2">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white text-center">
            学习完成
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center mt-1">
            {getEncouragingMessage(rememberRate / 100)}
          </p>
        </div>

        <div className="px-6 py-4">
          {/* Donut chart */}
          {hasData && (
            <div className="flex items-center justify-center mb-4">
              <div className="relative" style={{ width: 180, height: 180 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="none"
                      animationBegin={200}
                      animationDuration={800}
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                {/* Center label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-gray-900 dark:text-white">
                    {total}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    卡片
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="ml-4 flex flex-col gap-2">
                {donutData.map((d) => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                      {d.name}
                    </span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {total}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                已复习卡片
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {rememberRate}%
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                记住率
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {(avgFlipTime / 1000).toFixed(1)}s
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                平均翻牌时间
              </p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {session.cards_mastered}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                已精通
              </p>
            </div>
          </div>

          {/* Hardest cards */}
          {hardestCards.length > 0 && (
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                最难概念 Top 3
              </p>
              <div className="space-y-1.5">
                {hardestCards.slice(0, 3).map((hc, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400"
                  >
                    <span className="text-xs font-medium text-amber-500">
                      #{i + 1}
                    </span>
                    <span className="truncate">{hc.front_text}</span>
                    <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                      {hc.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 pb-6 flex gap-3">
          <button
            onClick={onHome}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            返回首页
          </button>
          <button
            onClick={onContinue}
            className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            继续学习
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
