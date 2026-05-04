import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { z } from "zod";

export async function GET() {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const pools = await prisma.talentPool.findMany({
    where: { orgId: ctx.orgId },
    include: { _count: { select: { members: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(pools);
}

const CreatePoolSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const body = await request.json();
  const result = CreatePoolSchema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: result.error.flatten() }, { status: 400 });

  const pool = await prisma.talentPool.create({
    data: { ...result.data, orgId: ctx.orgId },
  });

  return NextResponse.json(pool, { status: 201 });
}
