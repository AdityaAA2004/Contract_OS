import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { EventLog } from "@/components/shared/event-log";
import {
  CheckCircle2, Circle, AlertCircle, ChevronRight,
  ClipboardList, Users, CheckSquare, FileText, ShieldAlert, List, Zap,
} from "lucide-react";
import { ComplianceChecks } from "@/components/workflow/compliance-checks";
import { ChecklistTasks } from "@/components/workflow/checklist-tasks";
import { ActivateAssignmentModal } from "@/components/workflow/activate-assignment-modal";
import { TalentMatch } from "@/components/workflow/talent-match";
import { IntakeFormStep } from "@/components/workflow/intake-form-step";
import { BlockedStepActions } from "@/components/workflow/blocked-step-actions";
import { cn } from "@/lib/utils/cn";

const STEP_COLORS: Record<string, { border: string; bg: string; text: string; icon: string }> = {
  FORM:       { border: "border-blue-500",    bg: "bg-blue-500/15",    text: "text-blue-400",    icon: "text-blue-400" },
  APPROVAL:   { border: "border-amber-500",   bg: "bg-amber-500/15",   text: "text-amber-400",   icon: "text-amber-400" },
  MATCH:      { border: "border-violet-500",  bg: "bg-violet-500/15",  text: "text-violet-400",  icon: "text-violet-400" },
  CONTRACT:   { border: "border-cyan-500",    bg: "bg-cyan-500/15",    text: "text-cyan-400",    icon: "text-cyan-400" },
  COMPLIANCE: { border: "border-red-500",     bg: "bg-red-500/15",     text: "text-red-400",     icon: "text-red-400" },
  CHECKLIST:  { border: "border-green-500",   bg: "bg-green-500/15",   text: "text-green-400",   icon: "text-green-400" },
  ASSIGNMENT: { border: "border-emerald-500", bg: "bg-emerald-500/15", text: "text-emerald-400", icon: "text-emerald-400" },
};

function StepTypeIcon({ type, className }: { type: string; className?: string }) {
  const props = { className: cn("h-4 w-4", className) };
  switch (type) {
    case "FORM":       return <ClipboardList {...props} />;
    case "APPROVAL":   return <CheckSquare {...props} />;
    case "MATCH":      return <Users {...props} />;
    case "CONTRACT":   return <FileText {...props} />;
    case "COMPLIANCE": return <ShieldAlert {...props} />;
    case "CHECKLIST":  return <List {...props} />;
    case "ASSIGNMENT": return <Zap {...props} />;
    default:           return <Circle {...props} />;
  }
}

export default async function WorkflowRunPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const run = await prisma.workflowRun.findFirst({
    where: { id, orgId: session.user.orgId },
    include: {
      template: { include: { steps: { orderBy: { order: "asc" } } } },
      requisition: {
        select: {
          id: true, title: true, department: true,
          rateMax: true, currency: true, startDate: true, endDate: true,
        },
      },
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
  const activeStep = run.template.steps.find((s) => s.stepId === activeStepRun?.stepKey);
  const completedCount = run.stepRuns.filter((sr) => sr.status === "COMPLETED").length;
  const totalSteps = run.template.steps.length;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">

      {/* ── Page header ── */}
      <div className="flex items-center justify-between px-6 py-3.5 border-b border-border bg-card shrink-0">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1">
            <Link href="/requisitions" className="hover:text-foreground transition-colors">Requisitions</Link>
            <ChevronRight className="h-2.5 w-2.5" />
            <Link href={`/requisitions/${run.requisition.id}`} className="hover:text-foreground transition-colors">
              {run.requisition.title}
            </Link>
            <ChevronRight className="h-2.5 w-2.5" />
            <span className="text-blue-400">
              Run · {activeStep?.label ?? (run.status === "COMPLETED" ? "Completed" : "In Progress")}
            </span>
          </div>
          <h1 className="text-sm font-semibold">{run.requisition.title}</h1>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            Template: {run.template.name} · {totalSteps} steps · {completedCount} done
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={run.status} />
        </div>
      </div>

      {/* ── Context bar ── */}
      <div className="shrink-0 border-b border-border bg-muted/30 px-6 py-2 flex items-center gap-6 text-xs overflow-x-auto">
        {run.requisition.department && (
          <div>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Team </span>
            <span className="font-medium">{run.requisition.department}</span>
          </div>
        )}
        {run.requisition.rateMax && (
          <div>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Rate </span>
            <span className="font-mono">${Number(run.requisition.rateMax).toFixed(0)}/hr</span>
          </div>
        )}
        {run.requisition.startDate && (
          <div>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Start </span>
            <span className="font-mono">{new Date(run.requisition.startDate).toLocaleDateString()}</span>
          </div>
        )}
        {run.requisition.endDate && (
          <div>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">End </span>
            <span className="font-mono">{new Date(run.requisition.endDate).toLocaleDateString()}</span>
          </div>
        )}
        <div className="ml-auto">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Run ID </span>
          <span className="font-mono text-blue-400">{run.id.slice(0, 16)}</span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* ── Step rail ── */}
        <aside className="w-[240px] shrink-0 border-r border-border bg-card overflow-y-auto">
          <div className="p-3 pt-4">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-2.5 mb-3">
              {totalSteps} Steps · {completedCount} Done
            </p>
            <div className="space-y-0.5">
              {run.template.steps.map((step, index) => {
                const stepRun = stepRunsByKey.get(step.stepId);
                const status = stepRun?.status ?? "PENDING";
                const isActive = status === "ACTIVE";
                const isDone = status === "COMPLETED";
                const isBlocked = status === "BLOCKED";
                const colors = STEP_COLORS[step.type] ?? STEP_COLORS.FORM;
                const isLast = index === run.template.steps.length - 1;

                return (
                  <div key={step.id}>
                    <div
                      className={cn(
                        "flex items-center gap-2.5 px-2.5 py-2 rounded-md transition-colors",
                        isActive ? `${colors.bg} border ${colors.border}` : "hover:bg-muted/50"
                      )}
                    >
                      {/* Status marker */}
                      <div className="shrink-0 h-5 w-5 rounded-full flex items-center justify-center">
                        {isDone ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-green-500" />
                        ) : isBlocked ? (
                          <AlertCircle className="h-4.5 w-4.5 text-red-500" />
                        ) : isActive ? (
                          <div className={cn("h-4 w-4 rounded-full border-2 flex items-center justify-center", colors.border)}>
                            <div className={cn("h-1.5 w-1.5 rounded-full", colors.text.replace("text-", "bg-"))} />
                          </div>
                        ) : (
                          <div className="h-4 w-4 rounded-full border-2 border-border" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={cn("text-xs font-medium truncate", isActive ? colors.text : isDone ? "text-foreground/70" : "text-muted-foreground")}>
                          {step.label}
                        </p>
                        <p className={cn("text-[9px] uppercase tracking-wider font-mono mt-0.5", isActive ? colors.text : "text-muted-foreground/60")}>
                          {step.type}
                        </p>
                      </div>
                    </div>
                    {!isLast && (
                      <div className={cn(
                        "ml-[19px] w-px h-3 my-0.5",
                        isDone ? "bg-green-500/40" : "bg-border"
                      )} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* ── Step stage ── */}
        <main className="flex-1 overflow-y-auto flex flex-col">
          <div className="flex-1 p-6 space-y-5">
            {run.stepRuns.map((sr) => {
              const isActive = sr.status === "ACTIVE";
              const isDone = sr.status === "COMPLETED";
              const isBlocked = sr.status === "BLOCKED";
              const colors = STEP_COLORS[sr.step.type] ?? STEP_COLORS.FORM;

              if (!isActive && !isDone && !isBlocked) return null;

              return (
                <div
                  key={sr.id}
                  className={cn(
                    "rounded-md border p-5 space-y-4",
                    isActive
                      ? `${colors.border} bg-card`
                      : isBlocked
                      ? "border-red-500/60 bg-card"
                      : "border-border bg-card opacity-60"
                  )}
                >
                  {/* Step header */}
                  <div className="flex items-center gap-3 pb-3 border-b border-border">
                    <div className={cn("h-8 w-8 rounded-md flex items-center justify-center shrink-0 border", colors.bg, colors.border)}>
                      <StepTypeIcon type={sr.step.type} className={colors.icon} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{sr.step.label}</p>
                      <p className={cn("text-[10px] uppercase tracking-wider font-mono mt-0.5", colors.text)}>
                        {sr.step.type}
                      </p>
                    </div>
                    <StatusBadge status={sr.status} />
                  </div>

                  {/* Approvals */}
                  {sr.approvals.map((approval) => (
                    <div key={approval.id} className="space-y-3">
                      <div className="rounded-md border border-border bg-muted/30 p-3">
                        <p className="text-xs text-muted-foreground">
                          Approval requested from{" "}
                          <span className="font-medium text-foreground">
                            {approval.approver.name ?? approval.approver.email}
                          </span>
                        </p>
                      </div>
                      {approval.decision ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge status={approval.decision} />
                          {approval.note && <p className="text-xs text-muted-foreground">"{approval.note}"</p>}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <form action={`/api/approvals/${approval.id}/decide`} method="POST">
                            <input type="hidden" name="decision" value="APPROVED" />
                            <Button size="sm" className="h-8 text-xs">Approve</Button>
                          </form>
                          <form action={`/api/approvals/${approval.id}/decide`} method="POST">
                            <input type="hidden" name="decision" value="REJECTED" />
                            <Button size="sm" variant="destructive" className="h-8 text-xs">Reject</Button>
                          </form>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Blocked state: show rejection reason + re-submit */}
                  {isBlocked && (
                    <BlockedStepActions
                      stepRunId={sr.id}
                      rejectionNote={
                        sr.approvals.find((a) => a.decision === "REJECTED")?.note ?? null
                      }
                    />
                  )}

                  {/* Intake form */}
                  {sr.step.type === "FORM" && sr.status === "ACTIVE" && (
                    <IntakeFormStep
                      stepRunId={sr.id}
                      requisition={{
                        id: run.requisition.id,
                        title: run.requisition.title,
                        department: run.requisition.department,
                        rateMax: run.requisition.rateMax?.toString() ?? null,
                        currency: run.requisition.currency ?? "USD",
                        startDate: run.requisition.startDate,
                        endDate: run.requisition.endDate,
                      }}
                    />
                  )}

                  {/* Talent match */}
                  {sr.step.type === "MATCH" && sr.status === "ACTIVE" && (
                    <TalentMatch stepRunId={sr.id} />
                  )}

                  {/* Compliance checks */}
                  {sr.complianceChecks.length > 0 && (
                    <ComplianceChecks
                      checks={sr.complianceChecks.map((c) => ({
                        id: c.id, label: c.label, status: c.status, notes: c.notes,
                      }))}
                      stepRunActive={sr.status === "ACTIVE"}
                    />
                  )}

                  {/* Checklist tasks */}
                  {sr.offboardingTasks.length > 0 && (
                    <ChecklistTasks
                      tasks={sr.offboardingTasks.map((t) => ({
                        id: t.id, label: t.label, description: t.description, status: t.status,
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
                        currency: run.requisition.currency ?? "USD",
                        startDate: run.requisition.startDate,
                        endDate: run.requisition.endDate,
                      }}
                    />
                  )}
                </div>
              );
            })}

            {/* Completed state */}
            {run.status === "COMPLETED" && (
              <div className="rounded-md border border-green-500/40 bg-green-500/5 p-6 text-center">
                <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
                <p className="text-sm font-semibold">Workflow completed</p>
                <p className="text-xs text-muted-foreground mt-1">All {totalSteps} steps have been completed.</p>
                <Button variant="outline" size="sm" className="mt-4 text-xs h-8" asChild>
                  <Link href="/assignments">View Assignments →</Link>
                </Button>
              </div>
            )}

            {/* Empty active steps state */}
            {run.status === "ACTIVE" && !activeStepRun && (
              <div className="rounded-md border border-dashed border-border p-8 text-center">
                <p className="text-xs text-muted-foreground">Initializing workflow steps…</p>
              </div>
            )}
          </div>
        </main>

        {/* ── Event rail ── */}
        <aside className="w-[260px] shrink-0 border-l border-border bg-card flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-border shrink-0">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Run Activity</p>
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
        </aside>
      </div>
    </div>
  );
}
