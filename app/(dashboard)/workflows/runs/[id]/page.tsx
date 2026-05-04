import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { EventLog } from "@/components/shared/event-log";
import { CheckCircle2, Circle, AlertCircle, Clock, ArrowLeft } from "lucide-react";
import { ComplianceChecks } from "@/components/workflow/compliance-checks";
import { ChecklistTasks } from "@/components/workflow/checklist-tasks";
import { ActivateAssignmentModal } from "@/components/workflow/activate-assignment-modal";
import { TalentMatch } from "@/components/workflow/talent-match";
import { cn } from "@/lib/utils/cn";

export default async function WorkflowRunPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const run = await prisma.workflowRun.findFirst({
    where: { id, orgId: session.user.orgId },
    include: {
      template: { include: { steps: { orderBy: { order: "asc" } } } },
      requisition: { select: { id: true, title: true, department: true, rateMax: true, currency: true, startDate: true, endDate: true } },
      stepRuns: {
        include: {
          approvals: { include: { approver: { select: { name: true, email: true } } } },
          complianceChecks: true,
          offboardingTasks: true,
          step: { select: { label: true, type: true, order: true } },
        },
        orderBy: { step: { order: "asc" } },
      },
    },
  });

  if (!run) notFound();

  const events = await prisma.eventLog.findMany({
    where: { entityId: run.id, orgId: run.orgId },
    include: { actor: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const stepRunsByKey = new Map(run.stepRuns.map((sr) => [sr.stepKey, sr]));
  const activeStepRun = run.stepRuns.find((sr) => sr.status === "ACTIVE");

  function stepIcon(status: string) {
    switch (status) {
      case "COMPLETED": return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case "ACTIVE":    return <div className="h-4 w-4 rounded-full bg-primary flex items-center justify-center"><div className="h-1.5 w-1.5 rounded-full bg-primary-foreground" /></div>;
      case "BLOCKED":   return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:          return <div className="h-4 w-4 rounded-full border-2 border-border" />;
    }
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title={run.template.name}
        subtitle={run.requisition.title}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={run.status} />
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
              <Link href="/workflows/runs"><ArrowLeft className="h-3.5 w-3.5" />All runs</Link>
            </Button>
          </div>
        }
      />

      {/* Req context bar */}
      <div className="shrink-0 border-b border-border bg-card px-6 py-2 flex items-center gap-4">
        {run.requisition.department && (
          <span className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{run.requisition.department}</span>
          </span>
        )}
        <span className="text-xs text-muted-foreground">
          Started <span className="font-mono">{new Date(run.startedAt).toLocaleDateString()}</span>
        </span>
        {run.completedAt && (
          <span className="text-xs text-muted-foreground">
            Completed <span className="font-mono">{new Date(run.completedAt).toLocaleDateString()}</span>
          </span>
        )}
        <span className="text-xs font-mono text-muted-foreground ml-auto">{run.id}</span>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Step sidebar — 240px */}
        <div className="w-[240px] shrink-0 border-r border-border bg-card overflow-y-auto">
          <div className="p-3 space-y-0.5">
            {run.template.steps.map((step, index) => {
              const stepRun = stepRunsByKey.get(step.stepId);
              const isActive = stepRun?.status === "ACTIVE";
              const isLast = index === run.template.steps.length - 1;

              return (
                <div key={step.id}>
                  <div
                    className={cn(
                      "flex items-center gap-2.5 px-2.5 py-2 rounded-md transition-colors",
                      isActive ? "bg-primary/10" : "hover:bg-muted/50"
                    )}
                  >
                    <div className="shrink-0">{stepRun ? stepIcon(stepRun.status) : <Circle className="h-4 w-4 text-muted-foreground" />}</div>
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-xs font-medium truncate", isActive && "text-primary")}>{step.label}</p>
                      <p className="text-[10px] text-muted-foreground capitalize">{step.type}</p>
                    </div>
                  </div>
                  {!isLast && (
                    <div className={cn(
                      "ml-[19px] w-px h-3 my-0.5",
                      stepRun?.status === "COMPLETED" ? "bg-green-500/40" : "bg-border"
                    )} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Main area */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-xl space-y-5">
            {run.stepRuns.map((sr) => {
              const isActive = sr.status === "ACTIVE";
              return (
                <div
                  key={sr.id}
                  className={cn(
                    "rounded-md border border-border p-4 space-y-3",
                    isActive ? "border-primary/40 bg-primary/5" : sr.status === "COMPLETED" ? "opacity-60" : ""
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {stepIcon(sr.status)}
                      <span className="text-xs font-semibold">{sr.step.label}</span>
                    </div>
                    <StatusBadge status={sr.status} />
                  </div>

                  {/* Approvals */}
                  {sr.approvals.map((approval) => (
                    <div key={approval.id} className="bg-card rounded border border-border p-3 space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Approval requested from{" "}
                        <span className="font-medium text-foreground">
                          {approval.approver.name ?? approval.approver.email}
                        </span>
                      </p>
                      {approval.decision ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge status={approval.decision} />
                          {approval.note && (
                            <p className="text-xs text-muted-foreground">"{approval.note}"</p>
                          )}
                        </div>
                      ) : approval.approverId === session.user?.id ? (
                        <div className="flex gap-2">
                          <form action={`/api/approvals/${approval.id}/decide`} method="POST">
                            <input type="hidden" name="decision" value="APPROVED" />
                            <Button size="sm" className="h-7 text-xs">Approve</Button>
                          </form>
                          <form action={`/api/approvals/${approval.id}/decide`} method="POST">
                            <input type="hidden" name="decision" value="REJECTED" />
                            <Button size="sm" variant="destructive" className="h-7 text-xs">Reject</Button>
                          </form>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">Waiting for decision…</p>
                      )}
                    </div>
                  ))}

                  {/* Talent match */}
                  {sr.step.type === "MATCH" && sr.status === "ACTIVE" && (
                    <TalentMatch stepRunId={sr.id} />
                  )}

                  {/* Compliance checks */}
                  {sr.complianceChecks.length > 0 && (
                    <ComplianceChecks
                      checks={sr.complianceChecks.map((c) => ({
                        id: c.id,
                        label: c.label,
                        status: c.status,
                        notes: c.notes,
                      }))}
                      stepRunActive={sr.status === "ACTIVE"}
                    />
                  )}

                  {/* Checklist tasks */}
                  {sr.offboardingTasks.length > 0 && (
                    <ChecklistTasks
                      tasks={sr.offboardingTasks.map((t) => ({
                        id: t.id,
                        label: t.label,
                        description: t.description,
                        status: t.status,
                      }))}
                      stepRunActive={sr.status === "ACTIVE"}
                    />
                  )}

                  {/* Activate Assignment */}
                  {sr.step.type === "ASSIGNMENT" && sr.status === "ACTIVE" && (
                    <ActivateAssignmentModal
                      workflowRunId={run.id}
                      stepRunId={sr.id}
                      requisition={{
                        title: run.requisition.title,
                        rateMax: run.requisition.rateMax?.toString() ?? null,
                        currency: run.requisition.currency,
                        startDate: run.requisition.startDate,
                        endDate: run.requisition.endDate,
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Event log — 280px */}
        <div className="w-[280px] shrink-0 border-l border-border bg-card flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <p className="text-xs font-semibold">Event Log</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            <EventLog
              entries={events.map((e) => ({
                id: e.id,
                createdAt: e.createdAt,
                eventType: e.eventType,
                entityId: e.entityId,
                entityType: e.entityType,
                actor: e.actor,
              }))}
              mode="sidebar"
              className="p-3"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
