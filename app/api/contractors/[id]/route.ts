import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { z } from "zod";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const contractor = await prisma.contractor.findFirst({
    where: { id, orgId: ctx.orgId },
    include: {
      talentPools: { include: { talentPool: true } },
      assignments: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!contractor) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(contractor);
}

const UpdateContractorSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
  title: z.string().optional(),
  skills: z.array(z.string()).optional(),
  rateMin: z.number().positive().optional(),
  rateMax: z.number().positive().optional(),
  notes: z.string().optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const existing = await prisma.contractor.findFirst({ where: { id, orgId: ctx.orgId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const result = UpdateContractorSchema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: result.error.flatten() }, { status: 400 });

  const updated = await prisma.contractor.update({ where: { id }, data: result.data });
  return NextResponse.json(updated);
}
