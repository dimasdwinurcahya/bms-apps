import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const facilityId = searchParams.get("facilityId");
    const date = searchParams.get("date");

    if (!facilityId || !date) {
      return NextResponse.json({ error: "Missing facilityId or date" }, { status: 400 });
    }

    const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!facility) {
      return NextResponse.json({ error: "Facility not found" }, { status: 404 });
    }
    if (user.assignedBuildingId && facility.buildingId !== user.assignedBuildingId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const bookings = await prisma.facilityBooking.findMany({
      where: {
        facilityId,
        date,
        status: { not: "Cancelled" },
      },
      select: {
        timeSlot: true,
        status: true,
      },
    });

    return NextResponse.json({
      allowOverlap: facility.allowOverlap,
      bookedSlots: bookings.map((b) => ({
        timeSlot: b.timeSlot,
        status: b.status,
      })),
    });
  } catch (err) {
    console.error("Availability check error:", err);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}
