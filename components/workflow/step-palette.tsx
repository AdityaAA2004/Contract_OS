"use client";

import type { StepType } from "./workflow-step-node";
import {
  ClipboardList, UserCheck, CheckSquare, FileSignature,
  ShieldCheck, ListChecks, Briefcase,
} from "lucide-react";

const PALETTE_ITEMS: { type: StepType; label: string; icon: React.ElementType; description: string }[] = [
  { type: "form",       label: "Form",        icon: ClipboardList, description: "Collect data" },
  { type: "match",      label: "Match",       icon: UserCheck,     description: "Select contractor" },
  { type: "approval",   label: "Approval",    icon: CheckSquare,   description: "Human sign-off" },
  { type: "contract",   label: "Contract",    icon: FileSignature, description: "Send contract" },
  { type: "compliance", label: "Compliance",  icon: ShieldCheck,   description: "Gate on checks" },
  { type: "checklist",  label: "Checklist",   icon: ListChecks,    description: "Task list" },
  { type: "assignment", label: "Assignment",  icon: Briefcase,     description: "Activate role" },
];

const TYPE_COLORS: Record<StepType, string> = {
  form:       "text-blue-500",
  match:      "text-violet-500",
  approval:   "text-amber-500",
  contract:   "text-cyan-500",
  compliance: "text-red-500",
  checklist:  "text-green-500",
  assignment: "text-emerald-500",
};

interface StepPaletteProps {
  onDragStart: (type: StepType) => void;
}

export function StepPalette({ onDragStart }: StepPaletteProps) {
  return (
    <div className="w-[190px] shrink-0 border-r border-border bg-card flex flex-col overflow-hidden">
      <div className="px-3 py-2.5 border-b border-border">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Step Types</p>
        <p className="text-[10px] text-muted-foreground mt-0.5">Drag onto canvas</p>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {PALETTE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.type}
              draggable
              onDragStart={() => onDragStart(item.type)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-md border border-border bg-background hover:bg-muted cursor-grab active:cursor-grabbing transition-colors select-none"
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${TYPE_COLORS[item.type]}`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium">{item.label}</p>
                <p className="text-[10px] text-muted-foreground">{item.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
