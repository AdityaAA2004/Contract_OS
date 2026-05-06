import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { recordApproval } from "@/lib/engine/state-machine";
import { z } from "zod";

const DecideSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().optional(),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;

  // Any authenticated org member can decide on approvals in their org.
  // approverId tracks who was designated to approve (routing/display only — not an authz gate).
  const approval = await prisma.approval.findFirst({
    where: {
      id,
      stepRun: { workflowRun: { orgId: ctx.orgId } },
    },
  });

  if (!approval) {
    return NextResponse.json(
      { error: "Approval not found", detail: `No approval with id '${id}' exists in your organization.` },
      { status: 404 }
    );
  }

  if (approval.decision) {
    return NextResponse.json(
      { error: "Approval already decided", detail: `This approval was already ${approval.decision.toLowerCase()} and cannot be changed.` },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid request body", detail: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const result = DecideSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", detail: result.error.flatten() },
      { status: 400 }
    );
  }

  await recordApproval(id, result.data.decision, ctx.orgId, ctx.userId, result.data.note);
  return NextResponse.json({ ok: true });
}
