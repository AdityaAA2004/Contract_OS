import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { completeStep } from "@/lib/engine/state-machine";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; stepId: string }> }
) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id: runId, stepId: stepRunId } = await params;

  // Verify the step run belongs to this org's workflow run
  const stepRun = await prisma.stepRun.findFirst({
    where: { id: stepRunId, workflowRunId: runId, workflowRun: { orgId: ctx.orgId } },
  });

  if (!stepRun) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  await completeStep(stepRunId, ctx.orgId, body.data, ctx.userId);

  return NextResponse.json({ ok: true });
}
