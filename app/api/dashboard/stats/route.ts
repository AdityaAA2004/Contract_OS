import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";

export async function GET() {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const [activeContractors, openRequisitions, pendingApprovals, complianceAlerts] = await Promise.all([
    prisma.contractor.count({ where: { orgId: ctx.orgId } }),
    prisma.requisition.count({ where: { orgId: ctx.orgId } }),
    prisma.approval.count({
      where: { decision: null, stepRun: { workflowRun: { orgId: ctx.orgId } } },
    }),
    prisma.complianceCheck.count({
      where: {
        status: { in: ["FAILED"] },
        stepRun: { workflowRun: { orgId: ctx.orgId } },
      },
    }),
  ]);

  return NextResponse.json({ activeContractors, openRequisitions, pendingApprovals, complianceAlerts });
}
