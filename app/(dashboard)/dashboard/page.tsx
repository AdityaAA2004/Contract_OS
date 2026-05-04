import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, CheckSquare } from "lucide-react";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const orgId = session.user.orgId;

  const [
    activeContractors,
    openRequisitions,
    pendingApprovals,
    complianceAlerts,
    recentRuns,
    pendingApprovalList,
  ] = await Promise.all([
    prisma.contractor.count({ where: { orgId } }),
    prisma.requisition.count({ where: { orgId } }),
    prisma.approval.count({ where: { decision: null, stepRun: { workflowRun: { orgId } } } }),
    prisma.complianceCheck.count({
      where: { status: { in: ["FAILED"] }, stepRun: { workflowRun: { orgId } } },
    }),
    prisma.workflowRun.findMany({
      where: { orgId },
      include: {
        template: { select: { name: true } },
        requisition: { select: { title: true } },
        stepRuns: { select: { status: true } },
      },
      orderBy: { startedAt: "desc" },
      take: 8,
    }),
    prisma.approval.findMany({
      where: { decision: null, stepRun: { workflowRun: { orgId } } },
      include: {
        approver: { select: { name: true } },
        stepRun: {
          include: {
            workflowRun: { include: { requisition: { select: { title: true } } } },
          },
        },
      },
      take: 6,
    }),
  ]);

  const metrics = [
    { label: "Active Contractors", value: activeContractors, delta: null },
    { label: "Open Requisitions", value: openRequisitions, delta: null },
    { label: "Pending Approvals", value: pendingApprovals, color: pendingApprovals > 0 ? "amber" : undefined },
    { label: "Compliance Alerts", value: complianceAlerts, color: complianceAlerts > 0 ? "red" : undefined },
  ] as const;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Dashboard"
        subtitle="Org overview"
        actions={
          <Button size="sm" asChild>
            <Link href="/requisitions/new"><Plus className="h-3.5 w-3.5" />New Requisition</Link>
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* 4-col metric cards */}
        <div className="grid grid-cols-4 gap-4">
          {metrics.map((m) => (
            <Card key={m.label}>
              <CardContent className="pt-4 pb-4">
                <p className="text-2xs font-medium text-muted-foreground uppercase tracking-wider">{m.label}</p>
                <p className={`text-3xl font-bold mt-1 tracking-tight ${"color" in m && m.color === "red" ? "text-red-500" : "color" in m && m.color === "amber" ? "text-amber-500 dark:text-yellow-400" : "text-foreground"}`}>
                  {m.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 2-col grid */}
        <div className="grid grid-cols-2 gap-4">
          {/* Recent workflow runs */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Recent Workflow Runs</CardTitle>
                <Button variant="ghost" size="sm" className="text-xs h-7" asChild>
                  <Link href="/workflows/runs">View all</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-2xs uppercase tracking-wider pl-4">Workflow</TableHead>
                    <TableHead className="text-2xs uppercase tracking-wider">Requisition</TableHead>
                    <TableHead className="text-2xs uppercase tracking-wider">Status</TableHead>
                    <TableHead className="text-2xs uppercase tracking-wider">Steps</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentRuns.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground text-xs py-6">
                        No runs yet
                      </TableCell>
                    </TableRow>
                  ) : recentRuns.map((run) => {
                    const completed = run.stepRuns.filter(s => s.status === "COMPLETED").length;
                    const total = run.stepRuns.length;
                    return (
                      <TableRow key={run.id} className="group">
                        <TableCell className="pl-4 font-medium text-xs">{run.template.name}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{run.requisition.title}</TableCell>
                        <TableCell><StatusBadge status={run.status} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono">{completed}/{total}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Pending approvals */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Pending Approvals</CardTitle>
                {pendingApprovals > 0 && (
                  <Button variant="ghost" size="sm" className="text-xs h-7" asChild>
                    <Link href="/approvals">View all</Link>
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {pendingApprovalList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <CheckSquare className="h-8 w-8 mb-2 opacity-30" />
                  <p className="text-xs">No pending approvals</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {pendingApprovalList.map((approval) => (
                    <div key={approval.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-xs font-medium">{approval.stepRun.workflowRun.requisition.title}</p>
                        <p className="text-2xs text-muted-foreground mt-0.5">
                          for {approval.approver.name ?? "Unknown"}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
                        <Link href={`/approvals`}>Review</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
