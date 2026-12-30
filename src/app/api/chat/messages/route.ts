import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toChatThreadDTO } from "@/lib/serializers";
import { fanOutNotifications } from "@/lib/notifications";
import { ROLE_META } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const text = String(body.text ?? "").trim();
    if (!text) return NextResponse.json({ error: "Message text is required" }, { status: 400 });

    const isTenant = user.role === "TENANT";
    const sender: "tenant" | "admin" = isTenant ? "tenant" : "admin";
    let threadId = body.threadId as string | undefined;

    if (isTenant && user.tenantId) {
      let thread = await prisma.chatThread.findFirst({
        where: { tenantId: user.tenantId },
      });
      if (!thread) {
        const tenant = await prisma.tenant.findUnique({ where: { id: user.tenantId } });
        const unit = tenant ? await prisma.unit.findUnique({ where: { id: tenant.unitId } }) : null;
        thread = await prisma.chatThread.create({
          data: {
            id: `ch-${Date.now()}`,
            buildingId: tenant?.buildingId ?? user.assignedBuildingId ?? "bld-4",
            tenantId: user.tenantId,
            tenantName: tenant?.name ?? user.name,
            unitNumber: unit?.unitNumber ?? "108",
            status: "Open",
            aiHandover: true,
            unreadCount: 1,
            updatedAt: "Just now",
          },
        });
      }
      threadId = thread.id;
    }

    if (!threadId) {
      return NextResponse.json({ error: "Missing threadId" }, { status: 400 });
    }

    const nowLabel = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    await prisma.$transaction([
      prisma.chatMessage.create({
        data: {
          id: body.messageId ?? `m-${Date.now()}`,
          threadId,
          sender,
          text,
          timestamp: nowLabel,
        },
      }),
      prisma.chatThread.update({
        where: { id: threadId },
        data: {
          status: "Open",
          updatedAt: "Just now",
          aiHandover: isTenant ? true : false,
          unreadCount: isTenant ? { increment: 1 } : 0,
        },
      }),
    ]);

    const updatedThread = await prisma.chatThread.findUnique({
      where: { id: threadId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    // Fan-out persistent unread notifications to all other users in the building (Manager <-> Ops <-> Admin <-> Resident)
    if (updatedThread) {
      const snippet = text.length > 90 ? `${text.slice(0, 90)}…` : text;
      const roleShort = ROLE_META[user.role]?.shortLabel ?? user.role;
      await fanOutNotifications({
        actorUserId: user.id,
        actorName: user.name,
        buildingId: updatedThread.buildingId,
        tenantId: updatedThread.tenantId,
        includeStaff: true,
        includeTenant: !isTenant,
        type: "chat",
        title: isTenant
          ? `New message from ${updatedThread.tenantName} (Unit ${updatedThread.unitNumber})`
          : `${user.name} (${roleShort}) sent a message`,
        body: isTenant
          ? snippet
          : `Unit ${updatedThread.unitNumber} · ${updatedThread.tenantName}: ${snippet}`,
        hrefForStaff: "/communications",
        hrefForTenant: "/resident?tab=chat",
        threadId: updatedThread.id,
      });
    }

    return NextResponse.json({ thread: toChatThreadDTO(updatedThread) }, { status: 201 });
  } catch (err) {
    console.error("Chat POST error:", err);
    return NextResponse.json({ error: "Failed to send chat message" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role === "TENANT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { threadId, status } = body;
    if (!threadId || !status) {
      return NextResponse.json({ error: "Missing threadId or status" }, { status: 400 });
    }

    const updated = await prisma.chatThread.update({
      where: { id: threadId },
      data: { status, unreadCount: 0 },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    return NextResponse.json({ thread: toChatThreadDTO(updated) });
  } catch (err) {
    console.error("Chat PATCH error:", err);
    return NextResponse.json({ error: "Failed to update chat status" }, { status: 500 });
  }
}
