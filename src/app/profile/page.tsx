"use client";

import React, { useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { Tabs, Skeleton } from "@/components/ui";
import LearningStats from "@/components/profile/LearningStats";
import Heatmap from "@/components/profile/Heatmap";
import GoalSettings from "@/components/profile/GoalSettings";
import Preferences from "@/components/profile/Preferences";
import { useLearningStore, useBookStore, useUIStore } from "@/stores/index";
import type { UserProfile } from "@/lib/types";

const StudyCharts = dynamic(() => import("@/components/profile/StudyCharts"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse bg-muted rounded-xl" />,
});

// ---- Demo data for development ----
const DEMO_HEATMAP: Record<string, number> = (() => {
  const data: Record<string, number> = {};
  const now = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    // Random but weighted toward recent days
    const probability = Math.max(0.3, 1 - i / 365);
    if (Math.random() < probability) {
      data[key] = Math.floor(Math.random() * 20) + 1;
    }
  }
  return data;
})();

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState("data");
  const [profileLoaded, setProfileLoaded] = useState(false);

  // In a real app, these come from Supabase. Use demo data for now.
  const learningStore = useLearningStore();
  const bookStore = useBookStore();
  const uiStore = useUIStore();

  // Simulate loading
  React.useEffect(() => {
    const timer = setTimeout(() => setProfileLoaded(true), 800);
    return () => clearTimeout(timer);
  }, []);

  // Demo user profile
  const profile: UserProfile = useMemo(
    () => ({
      id: "user-1",
      email: "reader@bookcards.app",
      nickname: "书虫小王",
      avatar_url: "",
      daily_goal: 30,
      monthly_goal: 4,
      review_reminder_time: "09:00",
      theme: uiStore.theme,
      font_size: uiStore.fontSize,
      default_language: "zh",
      default_granularity: "medium",
      default_templates: ["concept", "qa"],
      streak_days: 23,
      longest_streak: 45,
    }),
    [uiStore.theme, uiStore.fontSize]
  );

  // Demo stats
  const totalLearnedCards = learningStore.records.length || 156;
  const totalStudyHours = learningStore.sessions.length || 42;

  // Demo book progress
  const bookProgress = bookStore.books.map((b) => {
    const cards = bookStore.books.length; // approximate
    return {
      title: b.title,
      total: 50,
      learned: Math.floor(Math.random() * 40) + 5,
    };
  });

  // Fallback demo progress if no books
  const demoBookProgress =
    bookProgress.length > 0
      ? bookProgress
      : [
          { title: "原子习惯", total: 60, learned: 42 },
          { title: "深度工作", total: 45, learned: 28 },
          { title: "思考快与慢", total: 80, learned: 15 },
        ];

  const tabDefs = [
    { id: "data", label: "学习数据" },
    { id: "preferences", label: "偏好设置" },
  ];

  const handleGoalSave = (settings: {
    dailyGoal: number;
    monthlyGoal: number;
    reviewReminderTime: string;
    reminderEnabled: boolean;
  }) => {
    // In real app, persist to Supabase
    console.log("Goal settings saved:", settings);
  };

  const handlePreferencesSave = (prefs: Partial<UserProfile>) => {
    if (prefs.theme) {
      uiStore.setTheme(prefs.theme);
    }
    if (prefs.font_size) {
      uiStore.setFontSize(prefs.font_size);
    }
    // In real app, persist to Supabase
    console.log("Preferences saved:", prefs);
  };

  if (!profileLoaded) {
    return (
      <div className="space-y-6 animate-fade-in">
        {/* Skeleton header */}
        <div className="flex items-center gap-4">
          <Skeleton width={64} height={64} rounded />
          <div className="space-y-2">
            <Skeleton width={160} height={24} />
            <Skeleton width={200} height={16} />
          </div>
        </div>
        {/* Skeleton stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height={120} />
          ))}
        </div>
        {/* Skeleton heatmap */}
        <Skeleton height={180} />
        {/* Skeleton chart */}
        <Skeleton height={260} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* User Info Header */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-xl font-bold shadow-md flex-shrink-0">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.nickname}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            profile.nickname.charAt(0)
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-gray-900 dark:text-white truncate">
            {profile.nickname}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
            {profile.email}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={tabDefs}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "data" && (
          <div className="space-y-8">
            {/* Number cards */}
            <LearningStats
              totalLearnedCards={totalLearnedCards}
              totalStudyHours={totalStudyHours}
              streakDays={profile.streak_days}
              longestStreak={profile.longest_streak}
            />

            {/* Heatmap */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
              <Heatmap data={DEMO_HEATMAP} />
            </div>

            {/* Charts */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
              <StudyCharts
                sessions={learningStore.sessions}
                bookProgress={demoBookProgress}
              />
            </div>

            {/* Goal Settings */}
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
              <GoalSettings
                dailyGoal={profile.daily_goal}
                monthlyGoal={profile.monthly_goal}
                reviewReminderTime={profile.review_reminder_time}
                reminderEnabled={true}
                onSave={handleGoalSave}
              />
            </div>
          </div>
        )}

        {activeTab === "preferences" && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
            <Preferences profile={profile} onSave={handlePreferencesSave} />
          </div>
        )}
      </div>
    </div>
  );
}
