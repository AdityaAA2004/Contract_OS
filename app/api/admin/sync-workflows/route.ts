import { NextResponse } from "next/server";
import { requireAuth, isAuthContext } from "@/lib/utils/api";
import { syncWorkflowFiles } from "@/lib/engine/file-sync";

export async function POST() {
  const ctx = await requireAuth();
  if (!isAuthContext(ctx)) return ctx;

  if (ctx.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await syncWorkflowFiles(ctx.orgId);
  return NextResponse.json(result);
}
