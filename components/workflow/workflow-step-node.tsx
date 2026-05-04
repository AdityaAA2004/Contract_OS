"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "@/lib/utils/cn";
import {
  ClipboardList, UserCheck, CheckSquare, FileSignature,
  ShieldCheck, ListChecks, Briefcase,
} from "lucide-react";

export type StepType = "form" | "approval" | "match" | "contract" | "compliance" | "checklist" | "assignment";

const STEP_CONFIG: Record<StepType, { label: string; color: string; icon: React.ElementType }> = {
  form:       { label: "Form",        color: "bg-blue-500/15 border-blue-500/40 text-blue-600 dark:text-blue-400",     icon: ClipboardList },
  match:      { label: "Match",       color: "bg-violet-500/15 border-violet-500/40 text-violet-600 dark:text-violet-400", icon: UserCheck },
  approval:   { label: "Approval",    color: "bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400",  icon: CheckSquare },
  contract:   { label: "Contract",    color: "bg-cyan-500/15 border-cyan-500/40 text-cyan-600 dark:text-cyan-400",     icon: FileSignature },
  compliance: { label: "Compliance",  color: "bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-400",        icon: ShieldCheck },
  checklist:  { label: "Checklist",   color: "bg-green-500/15 border-green-500/40 text-green-600 dark:text-green-400", icon: ListChecks },
  assignment: { label: "Assignment",  color: "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400", icon: Briefcase },
};

export interface WorkflowStepNodeData extends Record<string, unknown> {
  stepId: string;
  label: string;
  type: StepType;
}

function WorkflowStepNodeInner({ data, selected }: NodeProps & { data: WorkflowStepNodeData }) {
  const cfg = STEP_CONFIG[data.type] ?? STEP_CONFIG.form;
  const Icon = cfg.icon;

  return (
    <div
      className={cn(
        "w-[170px] h-16 rounded-md border-2 flex items-center gap-2.5 px-3 transition-shadow",
        cfg.color,
        selected ? "ring-2 ring-primary ring-offset-1 shadow-lg" : "shadow-sm"
      )}
    >
      <Handle type="target" position={Position.Top} className="!w-2 !h-2 !border-2 !border-current !bg-background" />

      <div className="shrink-0 h-7 w-7 rounded flex items-center justify-center bg-white/20 dark:bg-black/20">
        <Icon className="h-3.5 w-3.5" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wider opacity-70">{cfg.label}</p>
        <p className="text-xs font-semibold truncate leading-snug">{data.label}</p>
      </div>

      <Handle type="source" position={Position.Bottom} className="!w-2 !h-2 !border-2 !border-current !bg-background" />
    </div>
  );
}

export const WorkflowStepNode = memo(WorkflowStepNodeInner);
