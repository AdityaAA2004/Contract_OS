import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const run = await prisma.workflowRun.findFirst({
    where: { id, orgId: ctx.orgId },
    include: {
      template: { include: { steps: { orderBy: { order: "asc" } } } },
      requisition: true,
      stepRuns: {
        include: {
          approvals: { include: { approver: { select: { id: true, name: true, email: true } } } },
          complianceChecks: true,
          offboardingTasks: true,
        },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!run) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(run);
}
