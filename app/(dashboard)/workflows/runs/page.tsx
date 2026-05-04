import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline" | "success" | "warning"> = {
  ACTIVE: "default",
  COMPLETED: "success",
  BLOCKED: "destructive",
  CANCELLED: "secondary",
};

export default async function WorkflowRunsPage() {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const runs = await prisma.workflowRun.findMany({
    where: { orgId: session.user.orgId },
    include: {
      template: { select: { name: true } },
      requisition: { select: { title: true } },
      stepRuns: true,
    },
    orderBy: { startedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Workflow Runs</h2>
        <p className="text-muted-foreground">Active and completed hiring workflow executions</p>
      </div>

      {runs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No runs yet. Start one from a requisition.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {runs.map((run) => {
            const completed = run.stepRuns.filter((s) => s.status === "COMPLETED").length;
            const total = run.stepRuns.length;
            return (
              <Card key={run.id}>
                <CardContent className="flex items-center justify-between py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{run.template.name}</span>
                      <Badge variant={statusVariant[run.status] ?? "outline"}>{run.status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{run.requisition.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {completed}/{total} steps complete · Started {new Date(run.startedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/workflow-runs/${run.id}`}>View Run</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
