import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { completeStep } from "@/lib/engine/state-machine";
import { z } from "zod";

const Schema = z.object({
  stepRunId: z.string(),
  contractorId: z.string(),
  title: z.string().min(1),
  rate: z.number().positive().optional(),
  currency: z.string().default("USD"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id: runId } = await params;
  const run = await prisma.workflowRun.findFirst({
    where: { id: runId, orgId: ctx.orgId },
    include: { requisition: true },
  });
  if (!run) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const result = Schema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: result.error.flatten() }, { status: 400 });

  const { stepRunId, contractorId, title, rate, currency, startDate, endDate } = result.data;

  const assignment = await prisma.assignment.create({
    data: {
      orgId: ctx.orgId,
      contractorId,
      requisitionId: run.requisitionId,
      title,
      rate: rate ?? null,
      currency,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      status: "ACTIVE",
    },
  });

  await completeStep(stepRunId, ctx.orgId, { assignmentId: assignment.id }, ctx.userId);

  return NextResponse.json({ ok: true, assignmentId: assignment.id });
}
