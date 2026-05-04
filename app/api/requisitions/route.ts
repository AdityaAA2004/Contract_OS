import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { z } from "zod";

export async function GET() {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const requisitions = await prisma.requisition.findMany({
    where: { orgId: ctx.orgId },
    include: {
      _count: { select: { workflowRuns: true } },
      workflowRuns: {
        orderBy: { startedAt: "desc" },
        take: 1,
        include: {
          template: { select: { name: true } },
          stepRuns: {
            include: { step: { select: { label: true, type: true, order: true } } },
            orderBy: { step: { order: "asc" } },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(requisitions);
}

const CreateRequisitionSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  department: z.string().optional(),
  rateMax: z.number().positive().optional(),
  currency: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const body = await request.json();
  const result = CreateRequisitionSchema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: result.error.flatten() }, { status: 400 });

  const { startDate, endDate, ...rest } = result.data;
  const requisition = await prisma.requisition.create({
    data: {
      ...rest,
      orgId: ctx.orgId,
      ...(startDate ? { startDate: new Date(startDate) } : {}),
      ...(endDate ? { endDate: new Date(endDate) } : {}),
    },
  });

  return NextResponse.json(requisition, { status: 201 });
}
