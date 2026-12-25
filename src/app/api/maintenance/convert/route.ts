import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role === "TENANT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { requestId, workOrderId, workOrderCode } = body;
    if (!requestId) {
      return NextResponse.json({ error: "Missing requestId" }, { status: 400 });
    }

    const req = await prisma.maintenanceRequest.findUnique({ where: { id: requestId } });
    if (!req) return NextResponse.json({ error: "Maintenance request not found" }, { status: 404 });

    const woCount = await prisma.workOrder.count();
    const code = workOrderCode ?? `WO-2612-${String(woCount + 1).padStart(2, "0")}`;
    const id = workOrderId ?? `wo-${Date.now()}`;

    const [, workOrder] = await prisma.$transaction([
      prisma.maintenanceRequest.update({
        where: { id: requestId },
        data: { status: "Converted to WO" },
      }),
      prisma.workOrder.create({
        data: {
          id,
          code,
          buildingId: req.buildingId,
          unitNumber: req.unitNumber,
          title: req.title,
          assignee: "Kenji Sato",
          priority: req.priority,
          status: "Scheduled",
          estimatedCost: 25000,
          scheduledDate: "2026-12-20",
        },
      }),
    ]);

    return NextResponse.json({ workOrder }, { status: 201 });
  } catch (err) {
    console.error("Convert request error:", err);
    return NextResponse.json({ error: "Failed to convert maintenance request" }, { status: 500 });
  }
}
