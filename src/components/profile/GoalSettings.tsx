"use client";

import React, { useState } from "react";
import { Slider } from "@/components/ui";

interface GoalSettingsProps {
  dailyGoal?: number;
  monthlyGoal?: number;
  reviewReminderTime?: string;
  reminderEnabled?: boolean;
  onSave?: (settings: {
    dailyGoal: number;
    monthlyGoal: number;
    reviewReminderTime: string;
    reminderEnabled: boolean;
  }) => void;
}

export default function GoalSettings({
  dailyGoal: initialDaily = 30,
  monthlyGoal: initialMonthly = 4,
  reviewReminderTime: initialTime = "09:00",
  reminderEnabled: initialReminder = true,
  onSave,
}: GoalSettingsProps) {
  const [dailyGoal, setDailyGoal] = useState(initialDaily);
  const [monthlyGoal, setMonthlyGoal] = useState(initialMonthly);
  const [reviewReminderTime, setReviewReminderTime] = useState(initialTime);
  const [reminderEnabled, setReminderEnabled] = useState(initialReminder);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    onSave?.({
      dailyGoal,
      monthlyGoal,
      reviewReminderTime,
      reminderEnabled,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
        学习目标设置
      </h3>

      {/* Daily Goal */}
      <div>
        <Slider
          label="每日学习目标"
          valueLabel={`${dailyGoal} 张卡片`}
          min={10}
          max={100}
          step={5}
          value={dailyGoal}
          onChange={(v) => setDailyGoal(v)}
        />
      </div>

      {/* Monthly Goal */}
      <div>
        <Slider
          label="每月阅读目标"
          valueLabel={`${monthlyGoal} 本书`}
          min={1}
          max={20}
          step={1}
          value={monthlyGoal}
          onChange={(v) => setMonthlyGoal(v)}
        />
      </div>

      {/* Review Reminder */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            复习提醒时间
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            每天定时提醒你复习卡片
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="time"
            value={reviewReminderTime}
            onChange={(e) => setReviewReminderTime(e.target.value)}
            disabled={!reminderEnabled}
            className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {/* Toggle switch */}
          <button
            type="button"
            role="switch"
            aria-checked={reminderEnabled}
            onClick={() => setReminderEnabled(!reminderEnabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
              reminderEnabled ? "bg-indigo-600" : "bg-gray-300 dark:bg-gray-600"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${
                reminderEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Save button */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={handleSave}
          className="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors shadow-sm"
        >
          {saved ? "已保存" : "保存设置"}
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
