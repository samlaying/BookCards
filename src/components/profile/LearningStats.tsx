"use client";

import React from "react";

interface StatCardProps {
  icon: React.ReactNode;
  value: number;
  label: string;
  gradient: string;
}

function StatCard({ icon, value, label, gradient }: StatCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl p-5 ${gradient} text-white shadow-md`}
    >
      <div className="absolute top-0 right-0 w-24 h-24 opacity-10">
        <svg viewBox="0 0 100 100" fill="currentColor">
          <circle cx="80" cy="20" r="60" />
        </svg>
      </div>
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/20">
            {icon}
          </span>
        </div>
        <div className="text-3xl font-bold tracking-tight">{value.toLocaleString()}</div>
        <div className="text-sm opacity-90 mt-1">{label}</div>
      </div>
    </div>
  );
}

const BookOpenIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const ClockIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const FireIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
  </svg>
);

const TrophyIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);

interface LearningStatsProps {
  totalLearnedCards?: number;
  totalStudyHours?: number;
  streakDays?: number;
  longestStreak?: number;
}

export default function LearningStats({
  totalLearnedCards = 0,
  totalStudyHours = 0,
  streakDays = 0,
  longestStreak = 0,
}: LearningStatsProps) {
  const stats: StatCardProps[] = [
    {
      icon: <BookOpenIcon />,
      value: totalLearnedCards,
      label: "已学卡片",
      gradient: "bg-gradient-to-br from-indigo-500 to-indigo-700",
    },
    {
      icon: <ClockIcon />,
      value: totalStudyHours,
      label: "学习时长(h)",
      gradient: "bg-gradient-to-br from-emerald-500 to-emerald-700",
    },
    {
      icon: <FireIcon />,
      value: streakDays,
      label: "连续打卡",
      gradient: "bg-gradient-to-br from-orange-500 to-red-600",
    },
    {
      icon: <TrophyIcon />,
      value: longestStreak,
      label: "最长连续",
      gradient: "bg-gradient-to-br from-violet-500 to-purple-700",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
      ))}
    </div>
  );
}
