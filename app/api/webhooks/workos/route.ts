import { NextRequest, NextResponse } from "next/server";
import { getWorkOS } from "@workos-inc/authkit-nextjs";
import type { Event } from "@workos-inc/node";
import { prisma } from "@/lib/db/client";
import { UserRole } from "@prisma/client";

const VALID_ROLES: UserRole[] = ["ADMIN", "HIRING_MANAGER", "REVIEWER"];

function toRole(raw: unknown): UserRole {
  if (typeof raw === "string" && VALID_ROLES.includes(raw as UserRole)) {
    return raw as UserRole;
  }
  return UserRole.HIRING_MANAGER;
}

export async function POST(req: NextRequest) {
  const secret = process.env.WORKOS_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const payload = await req.text();
  const sigHeader = req.headers.get("workos-signature") ?? "";

  let event: Event;
  try {
    event = await getWorkOS().webhooks.constructEvent({
      payload: JSON.parse(payload) as Record<string, unknown>,
      sigHeader,
      secret,
    });
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.event === "user.created") {
    const wu = event.data;
    // Link workosUserId to any existing User row with matching email
    await prisma.user.updateMany({
      where: { email: wu.email, workosUserId: null },
      data: { workosUserId: wu.id },
    });
  }

  if (
    event.event === "organization_membership.created" ||
    event.event === "organization_membership.updated"
  ) {
    const membership = event.data;

    const contractosOrg = await prisma.organization.findUnique({
      where: { workosOrgId: membership.organizationId },
    });
    if (!contractosOrg) {
      // Org not yet onboarded — ignore silently
      return NextResponse.json({ received: true });
    }

    // Role comes from customAttributes.contractos_role set in the IdP attribute mapping
    const role = toRole((membership.customAttributes as Record<string, unknown>)?.contractos_role);

    // Fetch the full user record to get email + name
    const workosUser = await getWorkOS().userManagement.getUser(membership.userId);
    const name = [workosUser.firstName, workosUser.lastName].filter(Boolean).join(" ") || null;

    await prisma.user.upsert({
      where: { workosUserId: membership.userId },
      update: { role, name },
      create: {
        orgId: contractosOrg.id,
        email: workosUser.email,
        name,
        workosUserId: membership.userId,
        role,
      },
    });
  }

  return NextResponse.json({ received: true });
}
