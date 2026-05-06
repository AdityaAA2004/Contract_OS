import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { completeStep } from "@/lib/engine/state-machine";
import { z } from "zod";

const PatchSchema = z.object({
  status: z.enum(["PASSED", "FAILED", "WAIVED"]),
  notes: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const check = await prisma.complianceCheck.findFirst({
    where: { id, stepRun: { workflowRun: { orgId: ctx.orgId } } },
    include: { stepRun: true },
  });

  if (!check) {
    return NextResponse.json(
      { error: "Compliance check not found", detail: `No compliance check with id '${id}' exists in your organization.` },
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

  await prisma.complianceCheck.update({
    where: { id },
    data: {
      status: result.data.status,
      notes: result.data.notes,
      resolvedAt: new Date(),
    },
  });

  // Check if all checks for this step are now resolved (PASSED or WAIVED)
  const allChecks = await prisma.complianceCheck.findMany({
    where: { stepRunId: check.stepRunId },
  });

  const allResolved = allChecks.every(
    (c) => c.id === id
      ? result.data.status === "PASSED" || result.data.status === "WAIVED"
      : c.status === "PASSED" || c.status === "WAIVED"
  );

  if (allResolved && check.stepRun.status === "ACTIVE") {
    await completeStep(check.stepRunId, ctx.orgId, { complianceCleared: true }, ctx.userId);
  }

  return NextResponse.json({ ok: true });
}
