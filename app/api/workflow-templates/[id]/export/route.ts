import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { stringify } from "yaml";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const template = await prisma.workflowTemplate.findFirst({
    where: { id, orgId: ctx.orgId },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const yamlData = {
    id: template.fileKey ?? template.id,
    name: template.name,
    version: template.version,
    ...(template.description ? { description: template.description } : {}),
    steps: template.steps.map((step) => ({
      id: step.stepId,
      type: step.type.toLowerCase(),
      label: step.label,
      ...(step.dependsOn.length > 0 ? { dependsOn: step.dependsOn } : {}),
      ...(step.config ? { config: step.config } : {}),
    })),
  };

  const yamlString = stringify(yamlData);
  const filename = `${template.fileKey ?? template.id}.yaml`;

  return new NextResponse(yamlString, {
    headers: {
      "Content-Type": "application/yaml",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
