import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Only Super Admins can modify system settings." },
        { status: 403 }
      );
    }

    const body = await request.json();
    await prisma.systemSetting.upsert({
      where: { id: "global" },
      update: { payloadJson: JSON.stringify(body) },
      create: { id: "global", payloadJson: JSON.stringify(body) },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Settings PUT error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
