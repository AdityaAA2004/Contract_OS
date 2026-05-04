import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle, Clock, ShieldCheck } from "lucide-react";

export default async function CompliancePage() {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const assignments = await prisma.assignment.findMany({
    where: { orgId: session.user.orgId },
    include: {
      contractor: { select: { firstName: true, lastName: true } },
      offboardingTasks: true,
    },
    orderBy: { createdAt: "desc" },
  });

  // Pull all compliance checks for the org via stepRuns → workflowRuns
  const checks = await prisma.complianceCheck.findMany({
    where: { stepRun: { workflowRun: { orgId: session.user.orgId } } },
    include: {
      stepRun: {
        include: {
          workflowRun: {
            include: {
              requisition: {
                select: { id: true },
              },
            },
          },
        },
      },
    },
  });

  const total = checks.length;
  const passed = checks.filter((c) => c.status === "PASSED").length;
  const failed = checks.filter((c) => c.status === "FAILED").length;
  const pending = checks.filter((c) => c.status === "PENDING").length;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Compliance"
        subtitle={`${total} checks across all assignments`}
      />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl space-y-6">
          {/* Summary bar */}
          {total > 0 && (
            <div className="flex items-center gap-4 bg-card border border-border rounded-md px-4 py-3">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                <span className="text-xs font-medium">{passed} passed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                <span className="text-xs font-medium">{failed} failed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-medium">{pending} pending</span>
              </div>
            </div>
          )}

          {/* Assignments with compliance */}
          {assignments.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 gap-3 text-center">
              <ShieldCheck className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-xs text-muted-foreground">No assignments yet. Compliance checks appear here once a workflow reaches the compliance step.</p>
            </div>
          ) : (
            <div className="border border-border rounded-md overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10px]">Contractor</TableHead>
                    <TableHead className="text-[10px]">Assignment</TableHead>
                    <TableHead className="text-[10px]">Status</TableHead>
                    <TableHead className="text-[10px]">Tasks</TableHead>
                    <TableHead className="text-[10px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((a) => {
                    const totalTasks = a.offboardingTasks.length;
                    const doneTasks = a.offboardingTasks.filter((t) => t.status === "COMPLETED").length;
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="text-xs font-medium">
                          {a.contractor.firstName} {a.contractor.lastName}
                        </TableCell>
                        <TableCell className="text-xs">{a.title}</TableCell>
                        <TableCell><StatusBadge status={a.status} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {totalTasks > 0 ? `${doneTasks}/${totalTasks} done` : "—"}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" className="h-6 text-[11px]" asChild>
                            <Link href={`/compliance/${a.id}`}>View →</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
