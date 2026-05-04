import { cn } from "@/lib/utils/cn";

type StatusColor = "blue" | "green" | "amber" | "red" | "purple" | "gray" | "cyan";

const colorClasses: Record<StatusColor, string> = {
  blue:   "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  green:  "bg-green-500/10 text-green-700 dark:text-green-500",
  amber:  "bg-amber-500/10 text-amber-700 dark:text-yellow-500",
  red:    "bg-red-500/10 text-red-700 dark:text-red-400",
  purple: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
  cyan:   "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400",
  gray:   "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
};

// Canonical status → color mapping
const STATUS_COLORS: Record<string, StatusColor> = {
  // WorkflowRun
  ACTIVE: "blue",
  COMPLETED: "green",
  BLOCKED: "red",
  CANCELLED: "gray",
  // StepRun
  PENDING: "gray",
  SKIPPED: "gray",
  // Approval
  APPROVED: "green",
  REJECTED: "red",
  // Assignment
  PAUSED: "amber",
  ENDED: "gray",
  // Compliance
  PASSED: "green",
  FAILED: "red",
  WAIVED: "gray",
  // Contract
  DRAFT: "amber",
  SENT: "blue",
  SIGNED: "green",
  VOIDED: "gray",
  // Offboarding
  IN_PROGRESS: "blue",
  // File-synced template
  FILE: "purple",
  // Generic
  AVAILABLE: "green",
  ON_ASSIGNMENT: "blue",
  OFFBOARDED: "gray",
  RENEWAL_DUE: "amber",
  ENDING_SOON: "red",
  OFFBOARDING: "amber",
};

interface StatusBadgeProps {
  status: string;
  color?: StatusColor;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, color, label, className }: StatusBadgeProps) {
  const resolvedColor = color ?? STATUS_COLORS[status] ?? "gray";
  const displayLabel = label ?? status.replace(/_/g, " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        colorClasses[resolvedColor],
        className
      )}
    >
      {displayLabel}
    </span>
  );
}
