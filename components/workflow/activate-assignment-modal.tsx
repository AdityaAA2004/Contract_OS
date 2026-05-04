"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Briefcase, X } from "lucide-react";

interface Contractor {
  id: string;
  firstName: string;
  lastName: string;
  title?: string | null;
}

interface ActivateAssignmentModalProps {
  workflowRunId: string;
  stepRunId: string;
  requisition: {
    title: string;
    rateMax?: string | null;
    currency?: string | null;
    startDate?: Date | null;
    endDate?: Date | null;
  };
}

function toInputDate(d?: Date | null) {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}

export function ActivateAssignmentModal({ workflowRunId, stepRunId, requisition }: ActivateAssignmentModalProps) {
  const [open, setOpen] = useState(false);
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [contractorId, setContractorId] = useState("");
  const [title, setTitle] = useState(requisition.title);
  const [rate, setRate] = useState(requisition.rateMax ? String(Number(requisition.rateMax)) : "");
  const [currency, setCurrency] = useState(requisition.currency ?? "USD");
  const [startDate, setStartDate] = useState(toInputDate(requisition.startDate));
  const [endDate, setEndDate] = useState(toInputDate(requisition.endDate));
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    fetch("/api/contractors")
      .then((r) => r.json())
      .then((data: Contractor[]) => {
        setContractors(data);
        if (data.length > 0) setContractorId(data[0].id);
      })
      .catch(() => toast.error("Failed to load contractors"));
  }, [open]);

  async function activate() {
    if (!contractorId || !title.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/workflow-runs/${workflowRunId}/activate-assignment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stepRunId,
          contractorId,
          title: title.trim(),
          rate: rate ? Number(rate) : undefined,
          currency,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to activate assignment");
        return;
      }
      toast.success("Assignment activated");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Failed to activate assignment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button size="sm" className="h-7 text-xs" onClick={() => setOpen(true)}>
        <Briefcase className="h-3 w-3 mr-1.5" />
        Activate Assignment
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />

          {/* Modal */}
          <div className="relative z-10 w-full max-w-md bg-card border border-border rounded-lg shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Activate Assignment</h2>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Contractor */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Contractor</label>
                <select
                  value={contractorId}
                  onChange={(e) => setContractorId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {contractors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName}{c.title ? ` — ${c.title}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              {/* Rate + Currency */}
              <div className="flex gap-3">
                <div className="flex-1 space-y-1.5">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Rate ($/hr)</label>
                  <input
                    type="number"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    placeholder="e.g. 150"
                    className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs font-mono focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
                <div className="w-20 space-y-1.5">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Currency</label>
                  <input
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs font-mono focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              </div>

              {/* Dates */}
              <div className="flex gap-3">
                <div className="flex-1 space-y-1.5">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs" onClick={activate} disabled={submitting || !contractorId}>
                {submitting ? "Activating…" : "Activate"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
