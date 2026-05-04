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
  // ADMINs can act on any org approval; non-admins are restricted to their own
  const approval = await prisma.approval.findFirst({
    where: {
      id,
      ...(ctx.role !== "ADMIN" ? { approverId: ctx.userId } : {}),
      stepRun: { workflowRun: { orgId: ctx.orgId } },
    },
  });

  if (!approval) return NextResponse.json({ error: "Not found or not authorized" }, { status: 404 });
  if (approval.decision) return NextResponse.json({ error: "Already decided" }, { status: 409 });

  const body = await request.json();
  const result = DecideSchema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: result.error.flatten() }, { status: 400 });

  await recordApproval(id, result.data.decision, ctx.orgId, ctx.userId, result.data.note);
  return NextResponse.json({ ok: true });
}
