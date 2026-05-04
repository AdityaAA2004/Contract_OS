"use client";

import type { Node } from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { X, Trash2 } from "lucide-react";

interface StepConfigPanelProps {
  node: Node;
  allNodes: Node[];
  onClose: () => void;
  onLabelChange: (id: string, label: string) => void;
  onDelete: (id: string) => void;
}


export function StepConfigPanel({ node, allNodes, onClose, onLabelChange, onDelete }: StepConfigPanelProps) {
  const otherNodes = allNodes.filter((n) => n.id !== node.id);
  const stepId = String(node.data.stepId ?? "");
  const label = String(node.data.label ?? "");
  const type = String(node.data.type ?? "");

  return (
    <div className="w-[280px] shrink-0 border-l border-border bg-card flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <p className="text-xs font-semibold">Step Config</p>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Step ID */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Step ID
          </label>
          <div className="px-2.5 py-1.5 rounded-md border border-border bg-muted text-xs font-mono text-muted-foreground select-all">
            {stepId}
          </div>
        </div>

        {/* Label */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Label
          </label>
          <input
            value={label}
            onChange={(e) => onLabelChange(node.id, e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        {/* Type (read-only after creation) */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Type
          </label>
          <div className="px-2.5 py-1.5 rounded-md border border-border bg-muted text-xs text-muted-foreground capitalize">
            {type}
          </div>
        </div>

        {/* Depends on */}
        {otherNodes.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Depends On
            </label>
            <p className="text-[10px] text-muted-foreground">
              Connect edges on the canvas to define dependencies.
            </p>
          </div>
        )}
      </div>

      <div className="px-4 py-3 border-t border-border">
        <Button
          variant="destructive"
          size="sm"
          className="w-full h-7 text-xs"
          onClick={() => onDelete(node.id)}
        >
          <Trash2 className="h-3.5 w-3.5 mr-1.5" />
          Delete Step
        </Button>
      </div>
    </div>
  );
}
