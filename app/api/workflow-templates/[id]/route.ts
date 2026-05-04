import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { Prisma } from "@prisma/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { validateTemplateDag } from "@/lib/engine/workflow-schema";
import { z } from "zod";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const template = await prisma.workflowTemplate.findFirst({
    where: { id, orgId: ctx.orgId },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(template);
}

const UpdateTemplateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  steps: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum(["form", "approval", "match", "contract", "compliance", "checklist", "assignment"]),
      label: z.string().min(1),
      dependsOn: z.array(z.string()).default([]),
      config: z.record(z.unknown()).optional(),
    })
  ).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const template = await prisma.workflowTemplate.findFirst({
    where: { id, orgId: ctx.orgId },
  });

  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // FILE-sourced templates are read-only — edits must go through the YAML file
  if (template.source === "FILE") {
    return NextResponse.json(
      { error: "This template is managed by a config file. Edit the YAML file and re-sync." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const result = UpdateTemplateSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const { name, description, steps } = result.data;

  if (steps) {
    const dagErrors = validateTemplateDag(steps);
    if (dagErrors.length > 0) {
      return NextResponse.json({ error: dagErrors.join("; ") }, { status: 400 });
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (steps) {
      await tx.workflowStep.deleteMany({ where: { templateId: id } });
      await tx.workflowStep.createMany({
        data: steps.map((step, index) => ({
          templateId: id,
          stepId: step.id,
          type: step.type.toUpperCase() as "FORM" | "APPROVAL" | "MATCH" | "CONTRACT" | "COMPLIANCE" | "CHECKLIST" | "ASSIGNMENT",
          label: step.label,
          dependsOn: step.dependsOn,
          config: step.config ? (step.config as Prisma.InputJsonValue) : undefined,
          order: index,
        })),
      });
    }

    return tx.workflowTemplate.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        rawConfig: { name: name ?? template.name, description, steps } as object,
      },
      include: { steps: { orderBy: { order: "asc" } } },
    });
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const template = await prisma.workflowTemplate.findFirst({
    where: { id, orgId: ctx.orgId },
  });

  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (template.source === "FILE") {
    return NextResponse.json(
      { error: "This template is managed by a config file. Remove the YAML file and re-sync to delete." },
      { status: 403 }
    );
  }

  await prisma.workflowTemplate.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
