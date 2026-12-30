import { prisma } from "./prisma";
import type { UserNotification } from "./mock-data";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const toNotificationDTO = (row: any): UserNotification => ({
  id: row.id,
  userId: row.userId,
  buildingId: row.buildingId ?? undefined,
  type: row.type ?? "general",
  title: row.title,
  body: row.body,
  href: row.href,
  threadId: row.threadId ?? undefined,
  actorName: row.actorName ?? undefined,
  read: Boolean(row.read),
  createdAt:
    row.createdAt instanceof Date
      ? row.createdAt.toISOString()
      : String(row.createdAt ?? new Date().toISOString()),
});
/* eslint-enable @typescript-eslint/no-explicit-any */

interface CreateNotifArgs {
  actorUserId: string;
  actorName: string;
  buildingId?: string | null;
  tenantId?: string | null;
  includeStaff?: boolean;
  includeTenant?: boolean;
  type: UserNotification["type"];
  title: string;
  body: string;
  hrefForStaff: string;
  hrefForTenant?: string;
  threadId?: string;
}

/**
 * Fan-out persistent per-user notifications to all relevant recipients in the building
 * (Super Admins, Building Managers, Ops Staff, and/or the target Resident), always excluding the actor.
 */
export async function fanOutNotifications(args: CreateNotifArgs): Promise<void> {
  try {
    const recipientIds = new Map<string, string>(); // userId -> href

    if (args.includeStaff !== false) {
      const staffUsers = await prisma.user.findMany({
        where: {
          active: true,
          id: { not: args.actorUserId },
          role: { in: ["SUPER_ADMIN", "BUILDING_MANAGER", "OPS_STAFF"] },
          OR: args.buildingId
            ? [{ assignedBuildingId: null }, { assignedBuildingId: args.buildingId }]
            : undefined,
        },
        select: { id: true },
      });
      for (const u of staffUsers) {
        recipientIds.set(u.id, args.hrefForStaff);
      }
    }

    if (args.includeTenant && args.tenantId) {
      const tenantUsers = await prisma.user.findMany({
        where: {
          active: true,
          id: { not: args.actorUserId },
          role: "TENANT",
          tenantId: args.tenantId,
        },
        select: { id: true },
      });
      for (const u of tenantUsers) {
        recipientIds.set(u.id, args.hrefForTenant ?? "/resident");
      }
    }

    if (recipientIds.size === 0) return;

    await prisma.notification.createMany({
      data: Array.from(recipientIds.entries()).map(([userId, href]) => ({
        userId,
        buildingId: args.buildingId ?? null,
        type: args.type,
        title: args.title,
        body: args.body,
        href,
        threadId: args.threadId ?? null,
        actorName: args.actorName,
        read: false,
      })),
    });
  } catch (err) {
    console.error("fanOutNotifications error (non-fatal):", err);
  }
}
