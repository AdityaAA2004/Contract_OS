"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

interface Template {
  id: string;
  name: string;
  steps: { stepId: string; label: string; type: string; order: number }[];
}

interface WorkflowRun {
  id: string;
  status: string;
  template: { name: string };
  startedAt: string;
  stepRuns: { status: string; step: { label: string; order: number } }[];
}

interface Requisition {
  id: string;
  title: string;
  description?: string | null;
  department?: string | null;
  rateMax?: string | null;
  currency?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  workflowRuns: WorkflowRun[];
}

function formatDate(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const STEP_TYPE_COLORS: Record<string, string> = {
  FORM:       "border-blue-500/60 bg-blue-500/10 text-blue-400",
  APPROVAL:   "border-amber-500/60 bg-amber-500/10 text-amber-400",
  MATCH:      "border-violet-500/60 bg-violet-500/10 text-violet-400",
  CONTRACT:   "border-cyan-500/60 bg-cyan-500/10 text-cyan-400",
  COMPLIANCE: "border-red-500/60 bg-red-500/10 text-red-400",
  CHECKLIST:  "border-green-500/60 bg-green-500/10 text-green-400",
  ASSIGNMENT: "border-emerald-500/60 bg-emerald-500/10 text-emerald-400",
};

export default function RequisitionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [requisition, setRequisition] = useState<Requisition | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [starting, setStarting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id === "new") return;
    Promise.all([
      fetch(`/api/requisitions/${id}`).then((r) => { if (!r.ok) throw new Error("Not found"); return r.json(); }),
      fetch("/api/workflow-templates").then((r) => r.json()),
    ])
      .then(([req, tmpls]) => {
        setRequisition(req);
        const tList = Array.isArray(tmpls) ? tmpls : [];
        setTemplates(tList);
        if (tList.length > 0) setSelectedTemplate(tList[0].id);
      })
      .catch(() => toast.error("Requisition not found"))
      .finally(() => setLoading(false));
  }, [id]);

  async function startWorkflow() {
    if (!selectedTemplate) return;
    setStarting(true);
    try {
      const res = await fetch("/api/workflow-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requisitionId: id, templateId: selectedTemplate }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to start workflow");
        return;
      }
      const run = await res.json();
      toast.success("Workflow started");
      router.push(`/workflows/runs/${run.id}`);
    } catch {
      toast.error("Failed to start workflow");
    } finally {
      setStarting(false);
    }
  }

  const activeRun = requisition?.workflowRuns.find((r) => r.status === "ACTIVE");
  const hasActiveRun = !!activeRun;
  const selectedTpl = templates.find((t) => t.id === selectedTemplate);
  const activeStepLabel = activeRun?.stepRuns.find((sr) => sr.status === "ACTIVE")?.step.label;

  if (loading) {
    return (
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card shrink-0">
          <div className="h-4 w-48 bg-muted rounded animate-pulse" />
          <div className="h-7 w-28 bg-muted rounded animate-pulse" />
        </div>
        <div className="flex-1 p-6 grid grid-cols-[1fr_300px] gap-6">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-muted/50 rounded-md animate-pulse" />)}
          </div>
          <div className="h-48 bg-muted/50 rounded-md animate-pulse" />
        </div>
      </div>
    );
  }

  if (!requisition) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center gap-3 text-center p-6">
        <p className="text-sm font-medium">Requisition not found</p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/requisitions">Back to Requisitions</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Page header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card shrink-0">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1">
            <Link href="/requisitions" className="hover:text-foreground transition-colors">Requisitions</Link>
            <ChevronRight className="h-2.5 w-2.5" />
            <span className="text-blue-400">{requisition.id.slice(0, 12)}</span>
          </div>
          <h1 className="text-base font-semibold">{requisition.title}</h1>
          {requisition.department && (
            <p className="text-xs text-muted-foreground mt-0.5">{requisition.department}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasActiveRun ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/15 text-blue-400">In Progress</span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-400">Draft</span>
          )}
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
            <Link href="/requisitions"><ArrowLeft className="h-3.5 w-3.5" />Back</Link>
          </Button>
        </div>
      </div>

      {/* 2-col layout */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-[1fr_300px] gap-6 p-6 max-w-5xl items-start">

          {/* ── Left column ── */}
          <div className="space-y-5">

            {/* Metadata grid */}
            <div className="rounded-md border border-border bg-card p-4">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-3">Requisition Details</p>
              <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                {[
                  ["Requester", requisition.department ?? "—"],
                  ["Team", requisition.department ?? "—"],
                  ["Rate Max", requisition.rateMax ? `$${Number(requisition.rateMax).toFixed(0)}/hr` : "—"],
                  ["Currency", requisition.currency ?? "USD"],
                  ["Start Date", formatDate(requisition.startDate)],
                  ["End Date", formatDate(requisition.endDate)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
                    <p className={cn("text-xs font-medium mt-0.5", label.toLowerCase().includes("rate") ? "font-mono" : "")}>{value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            {requisition.description && (
              <div className="rounded-md border border-border bg-card p-4">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{requisition.description}</p>
              </div>
            )}

            {/* Workflow template preview */}
            <div className="rounded-md border border-border bg-card p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Workflow Template{selectedTpl ? ` · ${selectedTpl.name}` : ""}
                </p>
                {!hasActiveRun && templates.length > 1 && (
                  <select
                    value={selectedTemplate}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                    className="text-[10px] font-mono bg-transparent border border-border rounded px-1.5 py-0.5 text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                )}
              </div>
              {!selectedTpl ? (
                <p className="text-xs text-muted-foreground">
                  No workflow templates yet.{" "}
                  <Link href="/workflows/new" className="text-blue-400 hover:underline">Create one →</Link>
                </p>
              ) : (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {selectedTpl.steps.map((step, i) => (
                    <div key={step.stepId} className="flex items-center gap-1.5">
                      <div className={cn(
                        "px-2 py-1 rounded text-[10px] font-medium border",
                        hasActiveRun
                          ? activeRun?.stepRuns.find(sr => sr.step.label === step.label)?.status === "COMPLETED"
                            ? "border-green-500/60 bg-green-500/10 text-green-400"
                            : activeRun?.stepRuns.find(sr => sr.step.label === step.label)?.status === "ACTIVE"
                              ? "border-blue-500 bg-blue-500/15 text-blue-300"
                              : "border-border text-muted-foreground"
                          : STEP_TYPE_COLORS[step.type] ?? "border-border text-muted-foreground"
                      )}>
                        {i + 1}. {step.label}
                      </div>
                      {i < selectedTpl.steps.length - 1 && (
                        <ArrowRight className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Existing runs */}
            {requisition.workflowRuns.length > 0 && (
              <div className="rounded-md border border-border bg-card">
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Workflow Runs</p>
                </div>
                <div className="divide-y divide-border">
                  {requisition.workflowRuns.map((run) => {
                    const completed = run.stepRuns.filter((sr) => sr.status === "COMPLETED").length;
                    const total = run.stepRuns.length;
                    const activeStep = run.stepRuns.find((sr) => sr.status === "ACTIVE")?.step.label;
                    return (
                      <div key={run.id} className="flex items-center justify-between px-4 py-3">
                        <div>
                          <p className="text-xs font-medium">{run.template.name}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {activeStep ? `Step: ${activeStep}` : `${completed}/${total} steps`} · {formatDate(run.startedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={run.status} />
                          <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                            <Link href={`/workflows/runs/${run.id}`}>Open Run →</Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ── Right column: Next Action ── */}
          <div className="space-y-4 sticky top-6">
            {hasActiveRun ? (
              /* In-progress state */
              <div className="rounded-md border border-blue-500/40 bg-blue-500/5 p-4">
                <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider mb-2">Next Action</p>
                <p className="text-sm font-semibold text-foreground mb-1.5">
                  {activeStepLabel ? `${activeStepLabel} waiting on you` : "Workflow in progress"}
                </p>
                <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                  Open the run to take the next action. All step actions live in one place.
                </p>
                <Button className="w-full h-9 text-xs" asChild>
                  <Link href={`/workflows/runs/${activeRun!.id}`}>
                    Open Run{activeStepLabel ? ` · ${activeStepLabel}` : ""} →
                  </Link>
                </Button>
              </div>
            ) : templates.length > 0 ? (
              /* Draft state */
              <div className="rounded-md border border-blue-500/40 bg-blue-500/5 p-4">
                <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider mb-2">Next Action</p>
                <p className="text-sm font-semibold text-foreground mb-1.5">Start the workflow</p>
                <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                  Clicking "Start Workflow" creates a run and takes you to the run page. Every step action lives at one URL.
                </p>
                <Button
                  className="w-full h-9 text-xs"
                  onClick={startWorkflow}
                  disabled={starting || !selectedTemplate}
                >
                  {starting ? "Starting…" : "Start Workflow →"}
                </Button>
                <p className="text-[10px] text-muted-foreground text-center mt-2">
                  Goes to <span className="font-mono text-blue-400">/workflows/runs/[id]</span>
                </p>
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-border p-4">
                <p className="text-xs text-muted-foreground">
                  No workflow templates yet.{" "}
                  <Link href="/workflows/new" className="text-blue-400 hover:underline">Create one →</Link>
                </p>
              </div>
            )}

            {/* Meta info card */}
            <div className="rounded-md border border-border bg-card p-4 space-y-3">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Created</p>
              <p className="text-xs font-mono text-muted-foreground">{formatDate(requisition.createdAt)}</p>

              {requisition.workflowRuns.length > 0 && (
                <>
                  <div className="h-px bg-border" />
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Runs</p>
                  <p className="text-xs text-muted-foreground">{requisition.workflowRuns.length} workflow run{requisition.workflowRuns.length !== 1 ? "s" : ""}</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
