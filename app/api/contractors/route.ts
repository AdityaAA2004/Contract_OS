import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { z } from "zod";

export async function GET(request: NextRequest) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { searchParams } = new URL(request.url);
  const skill = searchParams.get("skill");

  const contractors = await prisma.contractor.findMany({
    where: {
      orgId: ctx.orgId,
      ...(skill ? { skills: { has: skill } } : {}),
    },
    include: {
      _count: { select: { assignments: true } },
      talentPools: { include: { talentPool: { select: { name: true } } } },
    },
    orderBy: { lastName: "asc" },
  });

  return NextResponse.json(contractors);
}

const CreateContractorSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  title: z.string().optional(),
  skills: z.array(z.string()).default([]),
  rateMin: z.number().positive().optional(),
  rateMax: z.number().positive().optional(),
  notes: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const body = await request.json();
  const result = CreateContractorSchema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: result.error.flatten() }, { status: 400 });

  const contractor = await prisma.contractor.create({
    data: { ...result.data, orgId: ctx.orgId },
  });

  return NextResponse.json(contractor, { status: 201 });
}
