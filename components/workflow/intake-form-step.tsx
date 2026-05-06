"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";

interface Requisition {
  id: string;
  title: string;
  department?: string | null;
  rateMax?: string | null;
  currency: string;
  startDate?: Date | null;
  endDate?: Date | null;
}

interface IntakeFormStepProps {
  stepRunId: string;
  requisition: Requisition;
}

function Field({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">{label}</p>
      <p className="text-xs font-medium mt-0.5">{value}</p>
    </div>
  );
}

export function IntakeFormStep({ stepRunId, requisition }: IntakeFormStepProps) {
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function completeIntake() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/step-runs/${stepRunId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: { intakeConfirmed: true } }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to complete intake");
        return;
      }
      toast.success("Intake confirmed — moving to talent matching");
      router.refresh();
    } catch {
      toast.error("Failed to complete intake");
    } finally {
      setSubmitting(false);
    }
  }

  const formatDate = (d?: Date | null) =>
    d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;

  const rateLabel = requisition.rateMax
    ? `$${Number(requisition.rateMax).toFixed(0)} / hr ${requisition.currency}`
    : null;

  return (
    <div className="space-y-4">
      {/* Requisition summary */}
      <div className="rounded-md border border-border bg-muted/30 p-4">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Requisition Details
        </p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-3">
          <Field label="Role" value={requisition.title} />
          <Field label="Team" value={requisition.department} />
          <Field label="Max Rate" value={rateLabel} />
          <Field label="Start Date" value={formatDate(requisition.startDate)} />
          <Field label="End Date" value={formatDate(requisition.endDate)} />
        </div>
      </div>

      {/* Confirm */}
      <div className="flex items-start gap-3 rounded-md border border-blue-500/30 bg-blue-500/5 px-4 py-3">
        <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-xs font-medium text-blue-300">Review and confirm intake</p>
          <p className="text-[11px] text-blue-400/70 mt-0.5">
            Confirming advances the run to Talent Pool Matching.
          </p>
        </div>
      </div>

      <Button
        size="sm"
        className="h-8 text-xs"
        onClick={completeIntake}
        disabled={submitting}
      >
        {submitting ? "Confirming…" : "Confirm Intake & Continue →"}
      </Button>
    </div>
  );
}
