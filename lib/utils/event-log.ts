import { prisma } from "@/lib/db/client";
import { Prisma } from "@prisma/client";

interface WriteEventParams {
  orgId: string;
  entityType: string;
  entityId: string;
  eventType: string;
  actorId?: string;
  data?: Record<string, unknown> | null;
}

// Appends an immutable audit event. Called on every meaningful state change.
export async function writeEvent(params: WriteEventParams) {
  await prisma.eventLog.create({
    data: {
      orgId: params.orgId,
      entityType: params.entityType,
      entityId: params.entityId,
      eventType: params.eventType,
      actorId: params.actorId ?? null,
      data: params.data ? (params.data as Prisma.InputJsonValue) : Prisma.DbNull,
    },
  });
}
