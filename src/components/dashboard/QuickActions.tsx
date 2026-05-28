"use client";

import React from "react";
import { motion } from "framer-motion";

// ---- Action icons ----
function UploadIcon() {
  return (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
    </svg>
  );
}

function ReviewIcon() {
  return (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}

function QuizIcon() {
  return (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
    </svg>
  );
}

function GraphIcon() {
  return (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
    </svg>
  );
}

interface QuickAction {
  label: string;
  href: string;
  icon: React.ReactNode;
  color: string;
}

const actions: QuickAction[] = [
  {
    label: "Upload Book",
    href: "/upload",
    icon: <UploadIcon />,
    color: "text-primary bg-primary/10 hover:bg-primary/20",
  },
  {
    label: "Today's Review",
    href: "/learn?mode=review",
    icon: <ReviewIcon />,
    color: "text-secondary bg-secondary/10 hover:bg-secondary/20",
  },
  {
    label: "Random Quiz",
    href: "/learn?mode=quiz",
    icon: <QuizIcon />,
    color: "text-warning bg-warning/10 hover:bg-warning/20",
  },
  {
    label: "Knowledge Graph",
    href: "/graph",
    icon: <GraphIcon />,
    color: "text-info bg-info/10 hover:bg-info/20",
  },
];

// Bounce animation on hover
const bounceSpring = { type: "spring" as const, stiffness: 400, damping: 10 };

export default function QuickActions() {
  return (
    <div>
      <h3 className="text-sm font-medium text-muted mb-3">Quick Actions</h3>
      <div className="grid grid-cols-4 sm:grid-cols-4 gap-3">
        {actions.map((action, i) => (
          <motion.a
            key={action.label}
            href={action.href}
            className={`
              flex flex-col items-center gap-2 p-4 rounded-xl border border-border
              bg-surface transition-colors cursor-pointer
              ${action.color}
            `}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.06, ease: "easeOut" }}
            whileHover={{ scale: 1.03 }}
          >
            <motion.div whileHover={{ scale: 1.15 }} transition={bounceSpring}>
              {action.icon}
            </motion.div>
            <span className="text-xs font-medium text-foreground whitespace-nowrap">
              {action.label}
            </span>
          </motion.a>
        ))}
      </div>
    </div>
  );
}
