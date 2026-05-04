"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { CheckSquare, Building2, Calendar } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

interface ApprovalItem {
  id: string;
  note?: string | null;
  decision?: string | null;
  decidedAt?: string | null;
  createdAt: string;
  approver: { name?: string | null; email: string };
  stepRun: {
    id: string;
    step: { label: string; type: string };
    workflowRun: {
      id: string;
      status: string;
      template: { name: string };
      requisition: { id: string; title: string; department?: string | null; startDate?: string | null; rateMax?: string | null };
    };
  };
}

const TABS = ["All", "Hiring", "Budget", "Legal"] as const;
type Tab = typeof TABS[number];

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [selected, setSelected] = useState<ApprovalItem | null>(null);
  const [tab, setTab] = useState<Tab>("All");
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/approvals")
      .then((r) => r.json())
      .then((data: ApprovalItem[]) => {
        setApprovals(data);
        if (data.length > 0) setSelected(data[0]);
      })
      .catch(() => toast.error("Failed to load approvals"));
  }, []);

  async function decide(approvalId: string, decision: "APPROVED" | "REJECTED") {
    if (decision === "REJECTED" && !rejectionReason.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/approvals/${approvalId}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: rejectionReason.trim() || undefined }),
      });
      if (res.ok) {
        setApprovals((prev) =>
          prev.map((a) =>
            a.id === approvalId ? { ...a, decision, decidedAt: new Date().toISOString() } : a
          )
        );
        setSelected((prev) =>
          prev?.id === approvalId ? { ...prev, decision, decidedAt: new Date().toISOString() } : prev
        );
        setRejectionReason("");
        toast.success(decision === "APPROVED" ? "Approved" : "Rejected");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to submit decision");
      }
    } catch {
      toast.error("Failed to submit decision");
    } finally {
      setSubmitting(false);
    }
  }

  const pending = approvals.filter((a) => !a.decision);

  function isSlaUrgent(createdAt: string) {
    const hrs = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
    return hrs > 20;
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Approval Queue"
        subtitle={`${pending.length} pending`}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* List panel — 400px */}
        <div className="w-[400px] shrink-0 border-r border-border flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="px-3 py-2.5 border-b border-border flex items-center gap-1.5">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                  tab === t ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {approvals.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <CheckSquare className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-xs">No pending approvals</p>
              </div>
            ) : (
              approvals.map((approval) => {
                const isSelected = selected?.id === approval.id;
                const urgent = isSlaUrgent(approval.createdAt) && !approval.decision;
                return (
                  <button
                    key={approval.id}
                    onClick={() => { setSelected(approval); setRejectionReason(""); }}
                    className={cn(
                      "w-full text-left px-4 py-3 border-b border-border transition-colors",
                      isSelected ? "bg-accent" : "hover:bg-muted/50",
                      urgent ? "border-l-2 border-l-red-500" : ""
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium truncate flex-1">
                        {approval.stepRun.workflowRun.requisition.title}
                      </p>
                      {approval.decision ? (
                        <StatusBadge status={approval.decision} />
                      ) : (
                        <span className="text-[10px] text-amber-500 font-medium">Pending</span>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {approval.stepRun.step.label} · for {approval.approver.name ?? approval.approver.email}
                    </p>
                    {urgent && (
                      <p className="text-[10px] text-red-500 mt-0.5">SLA &lt; 4h</p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Detail panel */}
        <div className="flex-1 overflow-y-auto">
          {!selected ? (
            <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
              Select an approval
            </div>
          ) : (
            <div className="p-6 space-y-5 max-w-lg">
              <div>
                <h2 className="text-sm font-semibold">{selected.stepRun.step.label}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selected.stepRun.workflowRun.template.name}
                </p>
              </div>

              {/* Requisition context */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 bg-card border border-border rounded-md p-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Role</p>
                    <p className="text-xs font-medium">
                      {selected.stepRun.workflowRun.requisition.title}
                    </p>
                  </div>
                </div>
                {selected.stepRun.workflowRun.requisition.department && (
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Department</p>
                    <p className="text-xs font-medium">{selected.stepRun.workflowRun.requisition.department}</p>
                  </div>
                )}
                {selected.stepRun.workflowRun.requisition.startDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Start Date</p>
                      <p className="text-xs font-medium">
                        {new Date(selected.stepRun.workflowRun.requisition.startDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}
                {selected.stepRun.workflowRun.requisition.rateMax && (
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Max Rate</p>
                    <p className="text-xs font-medium font-mono">
                      ${Number(selected.stepRun.workflowRun.requisition.rateMax).toFixed(0)}/hr
                    </p>
                  </div>
                )}
              </div>

              {/* Approver */}
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Approver</p>
                <p className="text-xs font-medium">
                  {selected.approver.name ?? selected.approver.email}
                </p>
              </div>

              {selected.decision ? (
                <div className="flex items-center gap-2 p-3 rounded-md bg-card border border-border">
                  <StatusBadge status={selected.decision} />
                  <p className="text-xs text-muted-foreground">
                    {selected.decidedAt ? `on ${new Date(selected.decidedAt).toLocaleDateString()}` : ""}
                    {selected.note ? ` — "${selected.note}"` : ""}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                      Rejection Reason
                    </label>
                    <textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Required if rejecting…"
                      rows={3}
                      className="w-full px-2.5 py-2 rounded-md border border-input bg-background text-xs resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      className="flex-1 h-8 text-xs"
                      onClick={() => decide(selected.id, "APPROVED")}
                      disabled={submitting}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1 h-8 text-xs"
                      onClick={() => decide(selected.id, "REJECTED")}
                      disabled={submitting || !rejectionReason.trim()}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
