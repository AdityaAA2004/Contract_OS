"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { WorkflowStepper } from "@/components/shared/workflow-stepper";
import { Plus, Search, Building2, Calendar, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface StepRunDetail {
  id: string;
  status: string;
  stepKey: string;
  step: { label: string; type: string; order: number };
}

interface WorkflowRunDetail {
  id: string;
  status: string;
  startedAt: string;
  template: { name: string };
  stepRuns: StepRunDetail[];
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
  _count: { workflowRuns: number };
  workflowRuns: WorkflowRunDetail[];
}

function formatDate(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function stepRunsToStepper(stepRuns: StepRunDetail[]) {
  return stepRuns.map((sr) => ({
    id: sr.id,
    label: sr.step.label,
    status: sr.status.toLowerCase() as "completed" | "active" | "pending" | "blocked" | "skipped",
  }));
}

export default function RequisitionsPage() {
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [selected, setSelected] = useState<Requisition | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/requisitions")
      .then((r) => r.json())
      .then((data: Requisition[]) => {
        setRequisitions(data);
        if (data.length > 0) setSelected(data[0]);
      })
      .catch(console.error);
  }, []);

  const filtered = requisitions.filter((r) =>
    !search ||
    r.title.toLowerCase().includes(search.toLowerCase()) ||
    (r.department ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const activeRun = selected?.workflowRuns[0] ?? null;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Requisitions"
        subtitle={`${requisitions.length} total`}
        actions={
          <Button size="sm" asChild>
            <Link href="/requisitions/new">
              <Plus className="h-3.5 w-3.5 mr-1" />
              New Requisition
            </Link>
          </Button>
        }
      />

      <div className="flex flex-1 overflow-hidden">
        {/* List panel — 380px */}
        <div className="w-[380px] shrink-0 border-r border-border flex flex-col overflow-hidden">
          <div className="px-3 py-2.5 border-b border-border flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search requisitions…"
              className="flex-1 bg-transparent text-xs placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                {requisitions.length === 0 ? "No requisitions yet." : "No results."}
              </div>
            ) : (
              filtered.map((req) => {
                const isSelected = selected?.id === req.id;
                const run = req.workflowRuns[0];
                return (
                  <button
                    key={req.id}
                    onClick={() => setSelected(req)}
                    className={cn(
                      "w-full text-left px-4 py-3 border-b border-border transition-colors",
                      isSelected ? "bg-accent" : "hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium leading-snug flex-1 min-w-0 truncate">
                        {req.title}
                      </p>
                      <StatusBadge status={run?.status ?? "DRAFT"} />
                    </div>
                    <div className="flex items-center gap-3 mt-1.5">
                      {req.department && (
                        <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                          {req.department}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">{formatDate(req.createdAt)}</span>
                    </div>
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
              Select a requisition
            </div>
          ) : (
            <div className="p-6 space-y-6 max-w-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold">{selected.title}</h2>
                  {selected.description && (
                    <p className="text-xs text-muted-foreground mt-1">{selected.description}</p>
                  )}
                </div>
                <Button variant="outline" size="sm" className="shrink-0 h-7 text-xs" asChild>
                  <Link href={`/requisitions/${selected.id}`}>Edit</Link>
                </Button>
              </div>

              {/* Metadata grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 bg-card border border-border rounded-md p-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Department</p>
                    <p className="text-xs font-medium">{selected.department ?? "—"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Max Rate</p>
                    <p className="text-xs font-medium font-mono">
                      {selected.rateMax
                        ? `$${Number(selected.rateMax).toFixed(0)}/hr ${selected.currency ?? "USD"}`
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Start Date</p>
                    <p className="text-xs font-medium">{formatDate(selected.startDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">End Date</p>
                    <p className="text-xs font-medium">{formatDate(selected.endDate)}</p>
                  </div>
                </div>
              </div>

              {/* Workflow run */}
              {activeRun ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold">Workflow Run</p>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={activeRun.status} />
                      <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                        <Link href={`/workflows/runs/${activeRun.id}`}>View run →</Link>
                      </Button>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground">{activeRun.template.name}</p>
                  <WorkflowStepper steps={stepRunsToStepper(activeRun.stepRuns)} className="pl-1" />
                </div>
              ) : (
                <div className="border border-dashed border-border rounded-md p-6 text-center space-y-2">
                  <p className="text-xs text-muted-foreground">No workflow run started</p>
                  <Button size="sm" className="h-7 text-xs" asChild>
                    <Link href={`/requisitions/${selected.id}`}>Start Workflow</Link>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
