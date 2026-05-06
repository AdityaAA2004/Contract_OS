"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertCircle, RotateCcw } from "lucide-react";

interface BlockedStepActionsProps {
  stepRunId: string;
  rejectionNote?: string | null;
}

export function BlockedStepActions({ stepRunId, rejectionNote }: BlockedStepActionsProps) {
  const [resolutionNote, setResolutionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function resubmit() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/step-runs/${stepRunId}/resubmit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolutionNote: resolutionNote.trim() || undefined }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to re-submit");
        return;
      }
      toast.success("Re-submitted for approval");
      router.refresh();
    } catch {
      toast.error("Failed to re-submit");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Rejection reason */}
      <div className="flex items-start gap-3 rounded-md border border-red-500/40 bg-red-500/5 px-4 py-3">
        <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-medium text-red-300">This step was rejected</p>
          {rejectionNote && (
            <p className="text-[11px] text-red-400/80 mt-1 italic">"{rejectionNote}"</p>
          )}
        </div>
      </div>

      {/* Resolution note */}
      <div>
        <label className="block text-xs font-medium mb-1.5">
          Resolution note
          <span className="text-muted-foreground font-normal ml-1">(optional — shown to the approver)</span>
        </label>
        <textarea
          value={resolutionNote}
          onChange={(e) => setResolutionNote(e.target.value)}
          placeholder="Describe what changed or was resolved…"
          rows={2}
          className="w-full px-2.5 py-2 rounded-md border border-input bg-background text-xs resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
        />
      </div>

      <Button
        size="sm"
        variant="outline"
        className="h-8 text-xs gap-1.5"
        onClick={resubmit}
        disabled={submitting}
      >
        <RotateCcw className="h-3 w-3" />
        {submitting ? "Re-submitting…" : "Re-submit for Approval"}
      </Button>
    </div>
  );
}
