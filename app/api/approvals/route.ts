import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";

export async function GET() {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const approvals = await prisma.approval.findMany({
    where: { stepRun: { workflowRun: { orgId: ctx.orgId } } },
    include: {
      approver: { select: { name: true, email: true } },
      stepRun: {
        select: {
          id: true,
          data: true,
          step: { select: { label: true, type: true } },
          workflowRun: {
            select: {
              id: true,
              status: true,
              template: { select: { name: true } },
              requisition: {
                select: { id: true, title: true, department: true, startDate: true, rateMax: true },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(approvals);
}
