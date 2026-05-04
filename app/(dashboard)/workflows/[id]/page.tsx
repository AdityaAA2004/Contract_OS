import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, Download, ArrowRight } from "lucide-react";
import Link from "next/link";

export default async function WorkflowTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const template = await prisma.workflowTemplate.findFirst({
    where: { id, orgId: session.user.orgId },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  if (!template) notFound();

  const isFile = template.source === "FILE";

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-2xl font-bold">{template.name}</h2>
            {isFile ? (
              <Badge variant="secondary" className="gap-1">
                <Lock className="h-3 w-3" />
                Synced from file
              </Badge>
            ) : (
              <Badge variant="outline">UI-managed</Badge>
            )}
          </div>
          {template.description && <p className="text-muted-foreground">{template.description}</p>}
          {isFile && (
            <p className="text-xs text-muted-foreground mt-1">
              This template is controlled by{" "}
              <code className="bg-muted px-1 rounded">workflows/{template.fileKey}.yaml</code>.
              Edit the file and re-sync to make changes.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`/api/workflow-templates/${template.id}/export`} download>
              <Download className="h-3.5 w-3.5" />
              Export YAML
            </a>
          </Button>
          {!isFile && (
            <Button size="sm" asChild>
              <Link href={`/workflow-templates/${template.id}/edit`}>Edit</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Step list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Steps ({template.steps.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {template.steps.map((step, i) => (
              <div key={step.id} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{step.label}</span>
                    <Badge variant="outline" className="text-xs capitalize">
                      {step.type.toLowerCase()}
                    </Badge>
                  </div>
                  {step.dependsOn.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      depends on: {step.dependsOn.join(", ")}
                    </p>
                  )}
                </div>
                {i < template.steps.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button asChild>
          <Link href={`/requisitions?startRun=${template.id}`}>Start a Run</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/workflow-templates">Back</Link>
        </Button>
      </div>
    </div>
  );
}
