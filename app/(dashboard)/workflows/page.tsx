import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Lock, Plus, Download, Pencil, Play } from "lucide-react";

export default async function WorkflowTemplatesPage() {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const templates = await prisma.workflowTemplate.findMany({
    where: { orgId: session.user.orgId },
    include: {
      steps: { orderBy: { order: "asc" } },
      _count: { select: { runs: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Workflow Templates"
        subtitle={`${templates.length} templates`}
        actions={
          <Button size="sm" asChild>
            <Link href="/workflows/new"><Plus className="h-3.5 w-3.5 mr-1" />New Template</Link>
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {templates.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-xs text-muted-foreground">
              No templates yet. Create one via the UI or add a YAML file to{" "}
              <code className="bg-muted px-1 py-0.5 rounded font-mono">/workflows/</code> and sync.
            </CardContent>
          </Card>
        ) : (
          templates.map((template) => (
            <Card key={template.id}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold">{template.name}</span>
                      {template.source === "FILE" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded">
                          <Lock className="h-2.5 w-2.5" />
                          File-synced
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-[10px] font-medium text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded">
                          UI
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground">{template._count.runs} run{template._count.runs !== 1 ? "s" : ""}</span>
                    </div>
                    {template.description && (
                      <p className="text-xs text-muted-foreground mt-1">{template.description}</p>
                    )}
                    {/* Step chips */}
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {template.steps.map((step, i) => (
                        <span key={step.id} className="text-[10px] bg-muted text-muted-foreground rounded px-1.5 py-0.5">
                          {i + 1}. {step.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
                      <a href={`/api/workflow-templates/${template.id}/export`} download>
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                    {template.source !== "FILE" && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
                        <Link href={`/workflows/${template.id}/edit`}>
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                      </Button>
                    )}
                    {template.source === "FILE" && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" asChild>
                        <Link href={`/workflows/${template.id}/edit`}>
                          View
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
