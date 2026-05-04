import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const requisition = await prisma.requisition.findFirst({
    where: { id, orgId: ctx.orgId },
    include: {
      workflowRuns: {
        include: { template: { select: { name: true } } },
        orderBy: { startedAt: "desc" },
      },
    },
  });

  if (!requisition) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(requisition);
}
