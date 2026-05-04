"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

interface Template { id: string; name: string }
interface WorkflowRun { id: string; status: string; template: { name: string }; startedAt: string }
interface Requisition {
  id: string;
  title: string;
  description?: string | null;
  department?: string | null;
  rateMax?: string | null;
  currency?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  workflowRuns: WorkflowRun[];
}

function formatDate(d?: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function RequisitionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [requisition, setRequisition] = useState<Requisition | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (id === "new") return; // handled by /requisitions/new page
    Promise.all([
      fetch(`/api/requisitions/${id}`).then((r) => { if (!r.ok) throw new Error("Not found"); return r.json(); }),
      fetch("/api/workflow-templates").then((r) => r.json()),
    ])
      .then(([req, tmpls]) => {
        setRequisition(req);
        setTemplates(Array.isArray(tmpls) ? tmpls : []);
        if (tmpls.length > 0) setSelectedTemplate(tmpls[0].id);
      })
      .catch(() => toast.error("Requisition not found"));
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

  if (!requisition) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center text-xs text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title={requisition.title}
        subtitle={requisition.department ?? ""}
        actions={
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
            <Link href="/requisitions"><ArrowLeft className="h-3.5 w-3.5" />Back</Link>
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-xl space-y-6">
          {/* Metadata */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 bg-card border border-border rounded-md p-4">
            {[
              ["Department", requisition.department ?? "—"],
              ["Max Rate", requisition.rateMax ? `$${Number(requisition.rateMax).toFixed(0)}/hr` : "—"],
              ["Start Date", formatDate(requisition.startDate)],
              ["End Date", formatDate(requisition.endDate)],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
                <p className="text-xs font-medium mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          {requisition.description && (
            <p className="text-xs text-muted-foreground">{requisition.description}</p>
          )}

          {/* Existing runs */}
          {(requisition.workflowRuns ?? []).length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold">Workflow Runs</p>
              {(requisition.workflowRuns ?? []).map((run) => (
                <div key={run.id} className="flex items-center justify-between bg-card border border-border rounded-md px-4 py-2.5">
                  <div>
                    <p className="text-xs font-medium">{run.template.name}</p>
                    <p className="text-[10px] text-muted-foreground">{formatDate(run.startedAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={run.status} />
                    <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                      <Link href={`/workflows/runs/${run.id}`}>View →</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Start new workflow */}
          <div className="border border-dashed border-border rounded-md p-5 space-y-3">
            <p className="text-xs font-semibold">Start Workflow</p>
            {templates.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No workflow templates yet.{" "}
                <Link href="/workflows/new" className="underline">Create one</Link>.
              </p>
            ) : (
              <>
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-md border border-input bg-background text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <Button size="sm" className="h-7 text-xs" onClick={startWorkflow} disabled={starting}>
                  <Play className="h-3 w-3 mr-1.5" />
                  {starting ? "Starting…" : "Start Workflow"}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
