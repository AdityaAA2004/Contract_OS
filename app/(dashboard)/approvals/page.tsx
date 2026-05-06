"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { CheckSquare, Clock, ExternalLink } from "lucide-react";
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
    data?: Record<string, unknown> | null;
    step: { label: string; type: string };
    workflowRun: {
      id: string;
      status: string;
      template: { name: string };
      requisition: { id: string; title: string; department?: string | null; startDate?: string | null; rateMax?: string | null };
    };
  };
}

const TABS = ["All", "Pending", "Decided"] as const;
type Tab = typeof TABS[number];

function slaInfo(createdAt: string): { hoursLeft: number; label: string; urgent: boolean } {
  const elapsed = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
  const hoursLeft = Math.max(0, 24 - elapsed);
  const urgent = hoursLeft < 6;
  const label = hoursLeft < 1 ? "<1h left" : `${Math.floor(hoursLeft)}h left`;
  return { hoursLeft, label, urgent };
}

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [selected, setSelected] = useState<ApprovalItem | null>(null);
  const [tab, setTab] = useState<Tab>("All");
  const [decisionNote, setDecisionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [rejectError, setRejectError] = useState(false);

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
    if (decision === "REJECTED" && !decisionNote.trim()) {
      setRejectError(true);
      return;
    }
    setRejectError(false);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/approvals/${approvalId}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: decisionNote.trim() || undefined }),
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
        setDecisionNote("");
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

  const filtered = approvals.filter((a) => {
    if (tab === "Pending") return !a.decision;
    if (tab === "Decided") return !!a.decision;
    return true;
  });

  const pendingCount = approvals.filter((a) => !a.decision).length;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Page header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card shrink-0">
        <div>
          <h1 className="text-base font-semibold">Approval Queue</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{pendingCount} pending</p>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── List panel ── */}
        <div className="w-[380px] shrink-0 border-r border-border flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="px-3 py-2 border-b border-border flex items-center gap-1">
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
                {t === "Pending" && pendingCount > 0 && (
                  <span className="ml-1.5 h-4 min-w-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold inline-flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <CheckSquare className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-xs">No approvals in this view</p>
              </div>
            ) : (
              filtered.map((approval) => {
                const isSelected = selected?.id === approval.id;
                const isPending = !approval.decision;
                const sla = isPending ? slaInfo(approval.createdAt) : null;
                return (
                  <button
                    key={approval.id}
                    onClick={() => { setSelected(approval); setDecisionNote(""); setRejectError(false); }}
                    className={cn(
                      "w-full text-left px-4 py-3 border-b border-border transition-colors",
                      isSelected ? "bg-muted/60" : "hover:bg-muted/30",
                      sla?.urgent ? "border-l-2 border-l-red-500" : ""
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium truncate flex-1 leading-tight">
                        {approval.stepRun.step.label}
                      </p>
                      {approval.decision ? (
                        <StatusBadge status={approval.decision} />
                      ) : (
                        <span className={cn(
                          "text-[10px] font-medium",
                          sla?.urgent ? "text-red-400" : "text-amber-400"
                        )}>
                          {sla?.label}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                      {approval.stepRun.workflowRun.requisition.title}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      for {approval.approver.name ?? approval.approver.email}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ── Detail panel ── */}
        <div className="flex-1 overflow-y-auto">
          {!selected ? (
            <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
              Select an approval to review
            </div>
          ) : (
            <div className="p-6 max-w-2xl">
              {/* Header */}
              <div className="mb-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{selected.stepRun.step.label}</h2>
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1" asChild>
                    <Link href={`/workflows/runs/${selected.stepRun.workflowRun.id}`}>
                      <ExternalLink className="h-3 w-3" />Open Run
                    </Link>
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selected.stepRun.workflowRun.template.name}
                </p>
              </div>

              <div className="grid grid-cols-[1fr_200px] gap-4">
                {/* Left: context + decision */}
                <div className="space-y-4">
                  {/* Resolution note from requester (if re-submitted after rejection) */}
                  {typeof selected.stepRun.data?.resolutionNote === "string" && (
                    <div className="flex items-start gap-3 rounded-md border border-amber-500/40 bg-amber-500/5 px-4 py-3">
                      <p className="text-xs">
                        <span className="font-medium text-amber-300">Requester note: </span>
                        <span className="text-amber-400/80">{selected.stepRun.data.resolutionNote}</span>
                      </p>
                    </div>
                  )}

                  {/* Decision context */}
                  <div className="rounded-md border border-border bg-card p-4">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-3">Decision Context</p>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Requisition</p>
                        <p className="text-xs font-medium mt-0.5">{selected.stepRun.workflowRun.requisition.title}</p>
                      </div>
                      {selected.stepRun.workflowRun.requisition.department && (
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Team</p>
                          <p className="text-xs font-medium mt-0.5">{selected.stepRun.workflowRun.requisition.department}</p>
                        </div>
                      )}
                      {selected.stepRun.workflowRun.requisition.rateMax && (
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Max Rate</p>
                          <p className="text-xs font-medium font-mono mt-0.5">
                            ${Number(selected.stepRun.workflowRun.requisition.rateMax).toFixed(0)}/hr
                          </p>
                        </div>
                      )}
                      {selected.stepRun.workflowRun.requisition.startDate && (
                        <div>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Start Date</p>
                          <p className="text-xs font-medium font-mono mt-0.5">
                            {new Date(selected.stepRun.workflowRun.requisition.startDate).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Decision or action */}
                  {selected.decision ? (
                    <div className={cn(
                      "rounded-md border p-4",
                      selected.decision === "APPROVED" ? "border-green-500/40 bg-green-500/5" : "border-red-500/40 bg-red-500/5"
                    )}>
                      <div className="flex items-center gap-2 mb-2">
                        <StatusBadge status={selected.decision} />
                        {selected.decidedAt && (
                          <p className="text-xs text-muted-foreground">
                            {new Date(selected.decidedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                      {selected.note && (
                        <p className="text-xs text-muted-foreground italic">"{selected.note}"</p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-md border border-blue-500/40 bg-blue-500/5 p-4 space-y-3">
                      <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">Your Decision</p>
                      <div>
                        <label className="text-xs font-medium text-foreground block mb-1.5">
                          Decision note
                          <span className="text-muted-foreground font-normal ml-1">(required if rejecting)</span>
                        </label>
                        <textarea
                          value={decisionNote}
                          onChange={(e) => { setDecisionNote(e.target.value); setRejectError(false); }}
                          placeholder="Add a note for the requester…"
                          rows={3}
                          className={cn(
                            "w-full px-2.5 py-2 rounded-md border bg-background text-xs resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground",
                            rejectError ? "border-red-500" : "border-input"
                          )}
                        />
                        {rejectError && (
                          <p className="text-[10px] text-red-500 mt-1">A note is required when rejecting.</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="destructive"
                          className="flex-1 h-8 text-xs"
                          onClick={() => decide(selected.id, "REJECTED")}
                          disabled={submitting}
                        >
                          Reject
                        </Button>
                        <Button
                          className="flex-1 h-8 text-xs"
                          onClick={() => decide(selected.id, "APPROVED")}
                          disabled={submitting}
                        >
                          Approve →
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        Approving advances the run to the next step. Rejecting halts the run and notifies the requester.
                      </p>
                    </div>
                  )}
                </div>

                {/* Right rail: SLA + approver */}
                <div className="space-y-4">
                  {!selected.decision && (
                    <div className="rounded-md border border-border bg-card p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">SLA</p>
                      <div className="flex items-center gap-1.5 mb-1">
                        <Clock className={cn("h-3.5 w-3.5", slaInfo(selected.createdAt).urgent ? "text-red-400" : "text-amber-400")} />
                        <span className={cn(
                          "text-xs font-medium",
                          slaInfo(selected.createdAt).urgent ? "text-red-400" : "text-amber-400"
                        )}>
                          {slaInfo(selected.createdAt).label}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">24h SLA · auto-escalates on timeout</p>
                    </div>
                  )}

                  <div className="rounded-md border border-border bg-card p-3">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Approver</p>
                    <p className="text-xs font-medium">{selected.approver.name ?? selected.approver.email}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{selected.approver.email}</p>
                  </div>

                  <div className="rounded-md border border-border bg-card p-3">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Run</p>
                    <p className="text-[10px] font-mono text-blue-400 break-all">{selected.stepRun.workflowRun.id.slice(0, 16)}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      <StatusBadge status={selected.stepRun.workflowRun.status} />
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
