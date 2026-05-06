import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { completeStep } from "@/lib/engine/state-machine";
import { z } from "zod";

const PatchSchema = z.object({
  status: z.enum(["COMPLETED", "SKIPPED"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const task = await prisma.offboardingTask.findFirst({
    where: {
      id,
      stepRun: { workflowRun: { orgId: ctx.orgId } },
    },
    include: { stepRun: true },
  });

  if (!task) {
    return NextResponse.json(
      { error: "Task not found", detail: `No checklist task with id '${id}' exists in your organization.` },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid request body", detail: "Request body must be valid JSON." }, { status: 400 });
  }

  const result = PatchSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: "Validation failed", detail: result.error.flatten() }, { status: 400 });
  }

  await prisma.offboardingTask.update({
    where: { id },
    data: { status: result.data.status, completedAt: new Date() },
  });

  // Auto-complete the step when all tasks are done
  const allTasks = await prisma.offboardingTask.findMany({
    where: { stepRunId: task.stepRunId },
  });

  const allDone = allTasks.every((t) =>
    t.id === id
      ? true
      : t.status === "COMPLETED" || t.status === "SKIPPED"
  );

  if (allDone && task.stepRun?.status === "ACTIVE") {
    await completeStep(task.stepRunId!, ctx.orgId, { checklistCompleted: true }, ctx.userId);
  }

  return NextResponse.json({ ok: true });
}
