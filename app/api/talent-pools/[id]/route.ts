import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { z } from "zod";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const pool = await prisma.talentPool.findFirst({
    where: { id, orgId: ctx.orgId },
    include: {
      members: { include: { contractor: true } },
    },
  });

  if (!pool) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(pool);
}

const AddMemberSchema = z.object({
  contractorId: z.string(),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  const { id } = await params;
  const pool = await prisma.talentPool.findFirst({ where: { id, orgId: ctx.orgId } });
  if (!pool) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const result = AddMemberSchema.safeParse(body);
  if (!result.success) return NextResponse.json({ error: result.error.flatten() }, { status: 400 });

  const member = await prisma.talentPoolMember.upsert({
    where: { talentPoolId_contractorId: { talentPoolId: id, contractorId: result.data.contractorId } },
    create: { talentPoolId: id, contractorId: result.data.contractorId },
    update: {},
  });

  return NextResponse.json(member, { status: 201 });
}
