import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { completeStep } from "@/lib/engine/state-machine";
import { z } from "zod";

const Schema = z.object({
  data: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const stepRun = await prisma.stepRun.findFirst({
    where: { id, workflowRun: { orgId: ctx.orgId } },
  });

  if (!stepRun) {
    return NextResponse.json(
      { error: "Step run not found", detail: `No step run with id '${id}' exists in your organization.` },
      { status: 404 }
    );
  }

  if (stepRun.status !== "ACTIVE") {
    return NextResponse.json(
      { error: "Step cannot be completed", detail: `Step is in '${stepRun.status}' state. Only ACTIVE steps can be completed.` },
      { status: 409 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const result = Schema.safeParse(body);
  const data = result.success ? result.data.data : undefined;

  await completeStep(id, ctx.orgId, data, ctx.userId);
  return NextResponse.json({ ok: true });
}
