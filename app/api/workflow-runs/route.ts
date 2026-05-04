import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { startWorkflowRun } from "@/lib/engine/state-machine";
import { z } from "zod";

export async function GET() {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const runs = await prisma.workflowRun.findMany({
    where: { orgId: ctx.orgId },
    include: {
      template: { select: { name: true } },
      requisition: { select: { title: true } },
      stepRuns: { orderBy: { id: "asc" } },
    },
    orderBy: { startedAt: "desc" },
  });

  return NextResponse.json(runs);
}

const StartRunSchema = z.object({
  templateId: z.string(),
  requisitionId: z.string(),
});

export async function POST(request: NextRequest) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const body = await request.json();
  const result = StartRunSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  // Verify template and requisition belong to this org
  const [template, requisition] = await Promise.all([
    prisma.workflowTemplate.findFirst({ where: { id: result.data.templateId, orgId: ctx.orgId } }),
    prisma.requisition.findFirst({ where: { id: result.data.requisitionId, orgId: ctx.orgId } }),
  ]);

  if (!template) return NextResponse.json({ error: "Template not found" }, { status: 404 });
  if (!requisition) return NextResponse.json({ error: "Requisition not found" }, { status: 404 });

  const run = await startWorkflowRun(result.data.templateId, result.data.requisitionId, ctx.orgId, ctx.userId);
  return NextResponse.json(run, { status: 201 });
}
