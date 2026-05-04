import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export interface AuthContext {
  userId: string;
  orgId: string;
  role: string;
}

// Resolves the current session or returns a 401 response.
export async function requireAuth(): Promise<AuthContext | NextResponse> {
  const session = await auth();
  if (!session?.user?.orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return {
    userId: session.user.id,
    orgId: session.user.orgId,
    role: session.user.role,
  };
}

export function isAuthContext(value: unknown): value is AuthContext {
  return typeof value === "object" && value !== null && "orgId" in value;
}

const ROLE_ORDER: Record<string, number> = {
  REVIEWER: 0,
  HIRING_MANAGER: 1,
  ADMIN: 2,
};

// Returns a 403 NextResponse if ctx.role is below minRole, otherwise null (allowed).
export function requireRole(
  ctx: AuthContext,
  minRole: "REVIEWER" | "HIRING_MANAGER" | "ADMIN"
): NextResponse | null {
  const userLevel = ROLE_ORDER[ctx.role] ?? -1;
  const requiredLevel = ROLE_ORDER[minRole];
  if (userLevel < requiredLevel) {
    return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
  }
  return null;
}
