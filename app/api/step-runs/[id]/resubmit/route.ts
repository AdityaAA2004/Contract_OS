import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { writeEvent } from "@/lib/utils/event-log";
import { Prisma, StepRunStatus, WorkflowRunStatus } from "@prisma/client";
import { z } from "zod";

const ResubmitSchema = z.object({
  resolutionNote: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;

  const stepRun = await prisma.stepRun.findFirst({
    where: { id, workflowRun: { orgId: ctx.orgId } },
    include: { workflowRun: true, step: true },
  });

  if (!stepRun) {
    return NextResponse.json(
      { error: "Step run not found", detail: `No step run with id '${id}' exists in your organization.` },
      { status: 404 }
    );
  }

  if (stepRun.status !== StepRunStatus.BLOCKED) {
    return NextResponse.json(
      { error: "Step is not blocked", detail: `Cannot re-submit a step that is in '${stepRun.status}' state. Only BLOCKED steps can be re-submitted.` },
      { status: 409 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const result = ResubmitSchema.safeParse(body);
  const resolutionNote = result.success ? result.data.resolutionNote : undefined;

  // Merge resolution note into existing step data
  const existingData = (stepRun.data as Record<string, unknown> | null) ?? {};
  const updatedData = resolutionNote
    ? { ...existingData, resolutionNote }
    : existingData;

  await prisma.$transaction([
    prisma.stepRun.update({
      where: { id },
      data: { status: StepRunStatus.ACTIVE, data: updatedData as Prisma.InputJsonValue },
    }),
    prisma.workflowRun.update({
      where: { id: stepRun.workflowRunId },
      data: { status: WorkflowRunStatus.ACTIVE },
    }),
  ]);

  // For APPROVAL steps, create a fresh approval record (prior record stays for audit trail)
  if (stepRun.step.type === "APPROVAL") {
    await prisma.approval.create({
      data: { stepRunId: id, approverId: ctx.userId },
    });
  }

  await writeEvent({
    orgId: ctx.orgId,
    entityType: "StepRun",
    entityId: id,
    eventType: "STEP_RESUBMITTED",
    actorId: ctx.userId,
    data: { stepKey: stepRun.stepKey, resolutionNote },
  });

  return NextResponse.json({ ok: true });
}
