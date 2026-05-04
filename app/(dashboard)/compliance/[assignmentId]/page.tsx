import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, AlertCircle, Clock, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ComplianceCheck } from "@prisma/client";

export default async function CompliancePage({ params }: { params: Promise<{ assignmentId: string }> }) {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const { assignmentId } = await params;

  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, orgId: session.user.orgId },
    include: {
      contractor: { select: { firstName: true, lastName: true } },
    },
  });

  if (!assignment) notFound();

  // Fetch workflow runs through the requisitionId (if present)
  const workflowRuns = assignment.requisitionId
    ? await prisma.workflowRun.findMany({
        where: { requisitionId: assignment.requisitionId, orgId: session.user.orgId },
        include: {
          stepRuns: {
            include: {
              complianceChecks: true,
              step: { select: { label: true } },
            },
          },
        },
      })
    : [];

  const allChecks = workflowRuns.flatMap((run) =>
    run.stepRuns.flatMap((sr) => sr.complianceChecks)
  );

  const total = allChecks.length;
  const passed = allChecks.filter((c) => c.status === "PASSED").length;
  const failed = allChecks.filter((c) => c.status === "FAILED").length;
  const remaining = allChecks.filter((c) => c.status === "PENDING").length;
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;

  const byStep: Record<string, { stepLabel: string; checks: ComplianceCheck[] }> = {};
  for (const run of workflowRuns) {
    for (const sr of run.stepRuns) {
      if (sr.complianceChecks.length > 0) {
        byStep[sr.id] = { stepLabel: sr.step.label, checks: sr.complianceChecks };
      }
    }
  }

  function checkIcon(status: string) {
    switch (status) {
      case "PASSED":  return <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />;
      case "FAILED":  return <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />;
      case "WAIVED":  return <CheckCircle2 className="h-4 w-4 text-muted-foreground shrink-0" />;
      default:        return <Clock className="h-4 w-4 text-muted-foreground shrink-0" />;
    }
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Compliance"
        subtitle={`${assignment.contractor.firstName} ${assignment.contractor.lastName} — ${assignment.title}`}
        actions={
          <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
            <Link href="/assignments"><ArrowLeft className="h-3.5 w-3.5" />Back</Link>
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-2xl">
        {total > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">{pct}% complete</span>
              <div className="flex items-center gap-2">
                {failed > 0 && (
                  <span className="text-[10px] font-medium text-red-600 dark:text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">
                    {failed} failed
                  </span>
                )}
                {remaining > 0 && (
                  <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                    {remaining} remaining
                  </span>
                )}
              </div>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        {Object.values(byStep).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-xs text-muted-foreground">
              No compliance checks found for this assignment.
            </CardContent>
          </Card>
        ) : (
          Object.entries(byStep).map(([srId, { stepLabel, checks }]) => {
            const stepPassed = checks.filter((c) => c.status === "PASSED").length;
            return (
              <Card key={srId}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-semibold">{stepLabel}</CardTitle>
                    <span className="text-[10px] text-muted-foreground">{stepPassed}/{checks.length}</span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-border">
                    {checks.map((check) => (
                      <div key={check.id} className="flex items-center justify-between px-4 py-2.5">
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          {checkIcon(check.status)}
                          <div className="flex-1 min-w-0">
                            <p className={cn(
                              "text-xs font-medium",
                              check.status === "PASSED" ? "line-through text-muted-foreground" : ""
                            )}>
                              {check.label}
                            </p>
                            {check.notes && (
                              <p className="text-[10px] text-muted-foreground mt-0.5">{check.notes}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge status={check.status} />
                          {(check.status === "FAILED" || check.status === "PENDING") && (
                            <Button variant="outline" size="sm" className="h-6 text-[10px]">
                              Resolve
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
