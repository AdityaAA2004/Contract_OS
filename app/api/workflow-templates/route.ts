import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { Prisma } from "@prisma/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { WorkflowTemplateFileSchema, validateTemplateDag } from "@/lib/engine/workflow-schema";
import { z } from "zod";

export async function GET() {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const templates = await prisma.workflowTemplate.findMany({
    where: { orgId: ctx.orgId },
    include: { steps: { orderBy: { order: "asc" } }, _count: { select: { runs: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(templates);
}

const CreateTemplateSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  steps: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum(["form", "approval", "match", "contract", "compliance", "checklist", "assignment"]),
      label: z.string().min(1),
      dependsOn: z.array(z.string()).default([]),
      config: z.record(z.unknown()).optional(),
    })
  ).min(1),
});

export async function POST(request: NextRequest) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const body = await request.json();
  const result = CreateTemplateSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const { name, description, steps } = result.data;
  const dagErrors = validateTemplateDag(steps);
  if (dagErrors.length > 0) {
    return NextResponse.json({ error: dagErrors.join("; ") }, { status: 400 });
  }

  const template = await prisma.workflowTemplate.create({
    data: {
      orgId: ctx.orgId,
      name,
      description,
      source: "UI",
      rawConfig: { name, description, steps } as object,
      steps: {
        create: steps.map((step, index) => ({
          stepId: step.id,
          type: step.type.toUpperCase() as "FORM" | "APPROVAL" | "MATCH" | "CONTRACT" | "COMPLIANCE" | "CHECKLIST" | "ASSIGNMENT",
          label: step.label,
          dependsOn: step.dependsOn,
          config: step.config ? (step.config as Prisma.InputJsonValue) : undefined,
          order: index,
        })),
      },
    },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  return NextResponse.json(template, { status: 201 });
}
